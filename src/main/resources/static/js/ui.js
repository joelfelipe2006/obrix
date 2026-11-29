/* ==========================================================================
   Obrix — componentes e utilitarios de interface
   ==========================================================================
   O que se repete em mais de uma tela mora aqui: cabecalho, selo de status,
   estrelas, modal, aviso flutuante e formatacao.
   ========================================================================== */
(function (global) {
  'use strict';

  var UI = {};

  /* ----------------------------------------------------------- formatacao */

  UI.moeda = function (valor) {
    if (valor === null || valor === undefined || valor === '') return '—';
    var n = Number(valor);
    return 'R$ ' + n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  };

  /**
   * Le um valor digitado em reais: "280,50", "1.500,50", "R$ 280" ou "280.50".
   * Ponto seguido de exatamente tres digitos e separador de milhar, como se
   * escreve no Brasil: "1.500" e mil e quinhentos. Devolve NaN no que nao for
   * um valor com ate dois centavos, em vez de adivinhar.
   */
  UI.lerValor = function (texto) {
    var t = String(texto === null || texto === undefined ? '' : texto)
      .replace(/^\s*R\$/i, '').trim();
    if (/^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(t)) {
      return Number(t.replace(/\./g, '').replace(',', '.'));
    }
    return /^\d+\.\d{1,2}$/.test(t) ? Number(t) : NaN;
  };

  /** 10 -> "10%", 12.5 -> "12,5%". */
  UI.percentual = function (valor) {
    var n = Number(valor);
    var texto = (Math.round(n * 100) / 100).toString().replace('.', ',');
    return texto + '%';
  };

  /** 1 -> "1 dia", 7 -> "7 dias". */
  UI.dias = function (n) {
    return n + (Number(n) === 1 ? ' dia' : ' dias');
  };

  UI.iniciais = function (nome) {
    if (!nome) return '?';
    var partes = String(nome).trim().split(/\s+/);
    var primeira = partes[0] ? partes[0][0] : '';
    var ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
    return (primeira + ultima).toUpperCase();
  };

  /** Escapa texto que veio de dados, nunca interpolado cru no HTML. */
  UI.escapar = function (texto) {
    if (texto === null || texto === undefined) return '';
    return String(texto)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  UI.parametro = function (nome) {
    return new URLSearchParams(global.location.search).get(nome);
  };

  /* -------------------------------------------------------- selo de status */

  /**
   * O status nunca e comunicado so pela cor: o texto vem junto, sempre.
   * Quem nao distingue cores continua entendendo a tela.
   */
  UI.selo = function (status, rotulo) {
    return '<span class="selo selo-' + UI.escapar(String(status).toLowerCase()) + '">' +
           UI.escapar(rotulo || status) + '</span>';
  };

  UI.estrelas = function (nota, quantidade) {
    var n = Math.round(Number(nota) || 0);
    var html = '<span class="estrelas" aria-hidden="true">';
    for (var i = 1; i <= 5; i++) {
      html += '<span class="' + (i <= n ? '' : 'apagada') + '">★</span>';
    }
    html += '</span>';

    if (!quantidade) {
      return html + ' <span class="sem-avaliacao">Ainda sem avaliação</span>';
    }
    return html + ' <span class="nota-numero">' + Number(nota).toFixed(1).replace('.', ',') +
           '</span> <span class="sem-avaliacao">(' + quantidade +
           (quantidade === 1 ? ' avaliação)' : ' avaliações)') + '</span>';
  };

  /* --------------------------------------------------------------- avisos */

  /** Tempo em tela dos avisos de sucesso. Os de erro so saem quando fechados. */
  UI.TEMPO_AVISO = 10000;

  /**
   * Area dos avisos. A regiao de status existe antes do primeiro aviso, porque
   * o leitor de tela so anuncia o que muda numa regiao que ele ja conhece.
   * Os erros ficam fora dela: cada um tem o proprio role="alert".
   */
  function areaDeAvisos() {
    var area = document.querySelector('.avisos-flutuantes');
    if (!area) {
      area = document.createElement('div');
      area.className = 'avisos-flutuantes';
      var status = document.createElement('div');
      status.className = 'avisos-status';
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      area.appendChild(status);
      document.body.appendChild(area);
    }
    return area;
  }

  UI.toast = function (mensagem, tipo) {
    var area = areaDeAvisos();
    var caixa = document.createElement('div');
    caixa.className = 'toast' + (tipo ? ' toast-' + tipo : '');

    if (tipo !== 'erro') {
      caixa.textContent = mensagem;
      area.querySelector('.avisos-status').appendChild(caixa);
      setTimeout(function () { caixa.remove(); }, UI.TEMPO_AVISO);
      return;
    }

    // Como o erro nao some sozinho, repetir a mesma mensagem empilharia copias:
    // a antiga sai, e a nova entra para ser anunciada de novo.
    area.querySelectorAll('.toast-erro').forEach(function (antiga) {
      if (antiga.querySelector('.toast-texto').textContent === mensagem) antiga.remove();
    });

    var texto = document.createElement('span');
    texto.className = 'toast-texto';
    texto.setAttribute('role', 'alert');
    texto.textContent = mensagem;

    var fechar = document.createElement('button');
    fechar.className = 'toast-fechar';
    fechar.setAttribute('type', 'button');
    fechar.setAttribute('aria-label', 'Fechar aviso');
    fechar.textContent = '×';

    var origem = document.activeElement;
    fechar.addEventListener('click', function () {
      caixa.remove();
      focarDepoisDoAviso(origem);
    });

    caixa.appendChild(texto);
    caixa.appendChild(fechar);
    area.appendChild(caixa);
  };

  /**
   * O botao de fechar sai da pagina com o aviso e levaria o foco junto. O foco
   * vai para o proximo aviso; sem outro, volta para onde estava quando o erro
   * apareceu; se esse lugar nao existe mais, vai para o modal ou o conteudo.
   */
  function focarDepoisDoAviso(origem) {
    var origemValida = origem && origem !== document.body &&
      document.body.contains(origem) && !origem.closest('[inert]');
    var alvo = document.querySelector('.toast-fechar') ||
      (origemValida ? origem : null) ||
      document.querySelector('.modal-fechar') ||
      document.getElementById('conteudo');
    if (alvo) alvo.focus();
  }

  /** O texto de um erro da API, com os campos recusados, se houver. */
  UI.mensagemDeErro = function (e) {
    var msg = (e && (e.mensagem || e.message)) || 'Ocorreu um erro inesperado.';
    if (e && e.campos && e.campos.length) msg += ' (' + e.campos.join('; ') + ')';
    return msg;
  };

  UI.erro = function (e) {
    if (e && e.jaExibido) return;
    UI.toast(UI.mensagemDeErro(e), 'erro');
    if (e && e.codigo === 'NAO_AUTENTICADO') {
      setTimeout(function () { global.location.href = 'entrar.html'; }, 1200);
    }
  };

  /* ---------------------------------------------------------------- modal */

  /**
   * Botao "Carregar mais" para o fim de uma lista paginada. So aparece quando
   * a API disse que ha mais itens (temMais). A tela trata o clique pelo
   * atributo data-carregar-mais.
   */
  UI.botaoCarregarMais = function (temMais) {
    if (!temMais) return '';
    return '<div class="carregar-mais">' +
             '<button type="button" class="btn btn-secundario" data-carregar-mais>Carregar mais</button>' +
           '</div>';
  };

  var FOCAVEIS = 'a[href], button:not([disabled]), input:not([disabled]), ' +
    'select:not([disabled]), textarea:not([disabled])';

  /**
   * Modal acessivel: prende o foco, deixa o resto da pagina inerte, fecha no
   * Esc, devolve o foco ao elemento que o abriu e nao deixa o fundo rolar.
   *
   * A area de avisos fica de fora do inert e entra na volta do Tab: um erro
   * pode aparecer por cima do modal, e so sai quando alguem o fecha.
   *
   * aoConfirmar(fundo) decide o que acontece ao confirmar:
   *   - devolve false: o modal continua aberto (erro de preenchimento);
   *   - devolve uma Promise (a chamada a API): o modal espera a resposta, com
   *     os botoes travados. No sucesso, fecha e chama aoConcluir(resposta). No
   *     erro, continua aberto, com o erro dentro dele e o que foi digitado;
   *   - devolve qualquer outra coisa: fecha na hora.
   */
  UI.abrirModal = function (opcoes) {
    var anterior = document.activeElement;
    var avisos = areaDeAvisos();

    var fundo = document.createElement('div');
    fundo.className = 'modal-fundo';
    fundo.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-titulo" tabindex="-1">' +
        '<div class="modal-cabecalho">' +
          '<h2 id="modal-titulo">' + UI.escapar(opcoes.titulo) + '</h2>' +
          '<button type="button" class="modal-fechar" aria-label="Fechar">&times;</button>' +
        '</div>' +
        '<div class="modal-corpo">' + (opcoes.corpo || '') + '</div>' +
        '<div class="modal-erro" role="alert"></div>' +
        '<div class="modal-rodape">' +
          '<button type="button" class="btn btn-secundario" data-acao="cancelar">' +
            UI.escapar(opcoes.rotuloCancelar || 'Voltar') + '</button>' +
          '<button type="button" class="btn ' + (opcoes.classeConfirmar || 'btn-primario') +
            '" data-acao="confirmar">' + UI.escapar(opcoes.rotuloConfirmar || 'Confirmar') + '</button>' +
        '</div>' +
      '</div>';

    // So entra na lista o que este modal tornou inerte: ao fechar, o que ja
    // estava inerte por outro motivo continua assim.
    var inertes = Array.prototype.filter.call(document.body.children, function (el) {
      return el !== avisos && !el.hasAttribute('inert');
    });
    inertes.forEach(function (el) { el.setAttribute('inert', ''); });

    document.body.appendChild(fundo);
    document.body.style.overflow = 'hidden';

    var primeiroCampo = fundo.querySelector('input, textarea, select');
    if (primeiroCampo && primeiroCampo.type === 'radio') {
      // Num grupo de opcoes, o foco comeca na que esta marcada.
      primeiroCampo = fundo.querySelector('input[name="' + primeiroCampo.name + '"]:checked') || primeiroCampo;
    }
    (primeiroCampo || fundo.querySelector('[data-acao="confirmar"]')).focus();

    function fechar() {
      document.removeEventListener('keydown', aoTeclar);
      inertes.forEach(function (el) { el.removeAttribute('inert'); });
      fundo.remove();
      document.body.style.overflow = '';
      // Depois de tirar o inert: elemento inerte nao recebe foco.
      if (anterior && anterior.focus) anterior.focus();
    }

    function aoTeclar(ev) {
      if (ev.key === 'Escape') desistir();
      if (ev.key === 'Tab') prenderFoco(ev);
    }
    document.addEventListener('keydown', aoTeclar);

    /** So as pontas sao tratadas; no meio do caminho, o Tab e o do navegador. */
    function prenderFoco(ev) {
      // A area de avisos vem antes do modal na pagina, e a ordem aqui e a mesma.
      var itens = Array.prototype.slice.call(avisos.querySelectorAll(FOCAVEIS))
        .concat(Array.prototype.slice.call(fundo.querySelectorAll(FOCAVEIS)));
      var atual = itens.indexOf(document.activeElement);
      var ultimo = itens.length - 1;

      // Durante o envio, um modal sem campos nao tem nada focavel.
      if (!itens.length) { ev.preventDefault(); return; }

      if (ev.shiftKey ? atual <= 0 : atual === -1 || atual === ultimo) {
        ev.preventDefault();
        itens[ev.shiftKey ? ultimo : 0].focus();
      }
    }

    var botaoX = fundo.querySelector('.modal-fechar');
    var botaoCancelar = fundo.querySelector('[data-acao="cancelar"]');
    var botaoConfirmar = fundo.querySelector('[data-acao="confirmar"]');
    var areaErro = fundo.querySelector('.modal-erro');
    var enviando = false;

    /** Fechar por vontade da pessoa. Com a acao em andamento, espera a resposta. */
    function desistir() { if (!enviando) fechar(); }

    function travar(sim) {
      enviando = sim;
      botaoX.disabled = sim;
      botaoCancelar.disabled = sim;
      UI.ocupado(botaoConfirmar, sim, 'Enviando...');
      // O botao desabilitado perde o foco: ele fica no modal e volta no erro.
      (sim ? fundo.querySelector('.modal') : botaoConfirmar).focus();
    }

    botaoX.addEventListener('click', desistir);
    botaoCancelar.addEventListener('click', desistir);
    fundo.addEventListener('mousedown', function (ev) { if (ev.target === fundo) desistir(); });

    botaoConfirmar.addEventListener('click', function () {
      if (enviando) return;
      areaErro.textContent = '';
      var resultado = opcoes.aoConfirmar ? opcoes.aoConfirmar(fundo) : true;
      if (resultado === false) return;
      if (!resultado || typeof resultado.then !== 'function') { fechar(); return; }

      travar(true);
      resultado.then(function (resposta) {
        fechar();
        if (opcoes.aoConcluir) opcoes.aoConcluir(resposta);
      }, function (e) {
        travar(false);
        areaErro.textContent = UI.mensagemDeErro(e);
      }).catch(UI.erro);
    });

    return { fechar: fechar, elemento: fundo };
  };

  /* ------------------------------------------------------------- cabecalho */

  /**
   * Monta o cabecalho de acordo com a sessao: visitante ve "Entrar" e
   * "Criar conta"; quem entrou ve o painel do seu perfil e o nome.
   */
  UI.montarTopo = function (sessao) {
    var topo = document.querySelector('[data-topo]');
    if (!topo) return;
    topo.classList.add('topo');

    var acoes;
    if (!sessao) {
      acoes =
        '<a class="topo-link" href="index.html#como-funciona">Como funciona</a>' +
        '<a class="topo-link" href="entrar.html">Entrar</a>' +
        '<a class="btn btn-primario btn-pequeno" href="criar-conta.html">Criar conta</a>';
    } else {
      var painel = sessao.perfil === 'CLIENTE' ? 'painel-cliente.html' : 'painel-prestador.html';
      acoes =
        '<a class="topo-link" href="index.html">Buscar profissional</a>' +
        '<a class="topo-link" href="' + painel + '">Meu painel</a>' +
        '<a class="topo-link" href="minha-conta.html">Minha conta</a>' +
        HTML_NOTIFICACOES +
        '<span class="avatar" title="' + UI.escapar(sessao.nome) + '">' +
          UI.escapar(UI.iniciais(sessao.nome)) + '</span>' +
        '<button type="button" class="btn-texto" data-sair>Sair</button>';
    }

    topo.innerHTML =
      '<div class="container topo-interno">' +
        '<a class="marca" href="index.html">' +
          '<span class="marca-icone">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" ' +
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<path d="M4 12.5l5.5 5.5L20 7"/></svg>' +
          '</span>' +
          '<span class="marca-nome">OBRIX</span>' +
        '</a>' +
        '<nav class="topo-acoes" aria-label="Navegação principal">' + acoes + '</nav>' +
      '</div>';

    var botaoSair = topo.querySelector('[data-sair]');
    if (botaoSair) {
      botaoSair.addEventListener('click', function () {
        global.Api.sair().then(function () { global.location.href = 'index.html'; });
      });
    }
    if (sessao) ligarNotificacoes(topo);
  };

  /* --------------------------------------------------------- notificacoes */

  var HTML_NOTIFICACOES =
    '<div class="sino-area">' +
      '<button type="button" class="sino" data-sino aria-label="Notificações" ' +
        'aria-expanded="false" aria-controls="painel-notificacoes">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" ' +
        'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"></path>' +
        '<path d="M10.5 20a1.8 1.8 0 0 0 3 0"></path></svg>' +
        '<span class="sino-contador" aria-hidden="true" hidden></span>' +
      '</button>' +
      '<div class="painel-notificacoes" id="painel-notificacoes" role="region" ' +
        'aria-labelledby="titulo-notificacoes" tabindex="0" hidden>' +
        '<div class="painel-notificacoes-topo">' +
          '<strong id="titulo-notificacoes">Notificações</strong>' +
          '<button type="button" class="btn-texto" data-todas-lidas hidden>Marcar todas como lidas</button>' +
        '</div>' +
        '<div data-lista-notificacoes></div>' +
      '</div>' +
    '</div>';

  /**
   * Atualiza o numero do sino. Chamado ao abrir a pagina, ao voltar para ela e
   * depois de cada acao. Nao ha consulta periodica de proposito: ela renovaria
   * a sessao sozinha, e a expiracao por inatividade deixaria de funcionar.
   */
  UI.atualizarSino = function () {
    var sino = document.querySelector('[data-sino]');
    if (!sino) return Promise.resolve();
    return global.Api.totalNaoLidas().then(function (r) {
      var contador = sino.querySelector('.sino-contador');
      contador.textContent = r.total > 99 ? '99+' : String(r.total);
      contador.hidden = r.total === 0;
      sino.setAttribute('aria-label', 'Notificações' +
        (r.total ? ': ' + r.total + (r.total === 1 ? ' não lida' : ' não lidas') : ''));
    }).catch(function () {
      // O sino e acessorio: se o total falhar, a pagina segue sem incomodar. Ao
      // abrir o painel, a falha aparece la.
    });
  };

  function ligarNotificacoes(topo) {
    var area = topo.querySelector('.sino-area');
    var sino = area.querySelector('[data-sino]');
    var painel = area.querySelector('.painel-notificacoes');
    var lista = area.querySelector('[data-lista-notificacoes]');
    var botaoTodas = area.querySelector('[data-todas-lidas]');
    var itens = [], paginaAtual = 0, temMais = false;

    function abrir() {
      painel.hidden = false;
      sino.setAttribute('aria-expanded', 'true');
      painel.focus();
      lista.innerHTML = '<p class="notificacoes-vazio">Carregando...</p>';
      carregar(0).catch(function (e) {
        lista.innerHTML = '<p class="notificacoes-vazio">' + UI.escapar(UI.mensagemDeErro(e)) + '</p>';
      });
      UI.atualizarSino();
    }

    function fechar() {
      painel.hidden = true;
      sino.setAttribute('aria-expanded', 'false');
    }

    function carregar(pagina) {
      return global.Api.notificacoes(pagina).then(function (r) {
        itens = pagina ? itens.concat(r.itens) : r.itens;
        paginaAtual = pagina;
        temMais = r.temMais;
        desenhar();
      });
    }

    function desenhar() {
      UI.segurarFoco(painel);
      botaoTodas.hidden = !itens.some(function (n) { return !n.lida; });
      lista.innerHTML = itens.length
        ? '<ul class="notificacoes">' + itens.map(item).join('') + '</ul>' + UI.botaoCarregarMais(temMais)
        : '<p class="notificacoes-vazio">Você ainda não tem notificações.</p>';
    }

    function item(n) {
      return '<li class="notificacao' + (n.lida ? '' : ' nao-lida') + '">' +
          '<p>' + UI.escapar(n.mensagem) + '</p>' +
          '<p class="meta">' + (n.lida ? '' : '<strong>Não lida</strong> &middot; ') +
            UI.escapar(n.dataHora) + '</p>' +
          (n.lida ? '' :
            '<button type="button" class="btn-texto" data-lida="' + n.id + '" ' +
              'aria-label="Marcar como lida: ' + UI.escapar(n.mensagem) + '">Marcar como lida</button>') +
        '</li>';
    }

    /** So muda a tela depois que o servidor confirma. */
    function marcar(pedido, quais) {
      pedido.then(function () {
        itens.filter(quais).forEach(function (n) { n.lida = true; });
        desenhar();
        return UI.atualizarSino();
      }).catch(UI.erro);
    }

    sino.addEventListener('click', function () {
      if (painel.hidden) abrir(); else fechar();
    });

    painel.addEventListener('click', function (ev) {
      var mais = ev.target.closest('[data-carregar-mais]');
      if (mais) {
        UI.ocupado(mais, true, 'Carregando...');
        carregar(paginaAtual + 1).catch(function (e) { UI.ocupado(mais, false); UI.erro(e); });
        return;
      }
      if (ev.target.closest('[data-todas-lidas]')) {
        marcar(global.Api.marcarTodasLidas(), function () { return true; });
        return;
      }
      var botao = ev.target.closest('[data-lida]');
      if (botao) {
        var id = Number(botao.dataset.lida);
        marcar(global.Api.marcarNotificacaoLida(id), function (n) { return n.id === id; });
      }
    });

    area.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape' || painel.hidden) return;
      fechar();
      sino.focus();
    });

    // Sair do painel, com clique ou com Tab, fecha: aberto, ele cobriria a pagina.
    function fecharSeSaiu(ev) {
      if (!painel.hidden && !area.contains(ev.target)) fechar();
    }
    document.addEventListener('click', fecharSeSaiu);
    document.addEventListener('focusin', fecharSeSaiu);

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) UI.atualizarSino();
    });
    UI.atualizarSino();
  }

  /**
   * Faixa que explica de onde vem o dado nesta execucao.
   *
   * <p>Nao e um aviso de defeito: a mesma camada de API conversa com a API REST
   * quando ela esta disponivel, e resolve no navegador quando nao esta.</p>
   */
  /** Erro de conexao com a API: fica visivel ate a pessoa tentar de novo. */
  UI.montarFaixaSemConexao = function (mensagem) {
    if (document.querySelector('.faixa-erro')) return;
    var faixa = document.createElement('div');
    faixa.className = 'faixa-erro';
    faixa.setAttribute('role', 'alert');
    faixa.innerHTML = '<div class="container"><strong>Sem conexão com o servidor.</strong> ' +
      UI.escapar(mensagem || '') +
      ' <button type="button" class="btn-texto" data-tentar-de-novo>Tentar de novo</button></div>';
    faixa.querySelector('[data-tentar-de-novo]').addEventListener('click', function () {
      global.location.reload();
    });
    inserirNoTopo(faixa);
  };

  /** Acima do cabecalho, mas depois de "Pular para o conteudo", que e o primeiro no Tab. */
  function inserirNoTopo(faixa) {
    document.body.insertBefore(faixa, document.querySelector('[data-topo]') || document.body.firstChild);
  }

  UI.montarFaixaDemo = function () {
    if (document.querySelector('.faixa-demo')) return;
    var faixa = document.createElement('div');
    faixa.className = 'faixa-demo';
    faixa.innerHTML = '<div class="container"><strong>Dados de demonstração</strong> — ' +
      'rodando sem back-end, com um módulo local no navegador. ' +
      'Entre com <strong>ana@exemplo.com</strong> ou <strong>carlos@exemplo.com</strong>, ' +
      'senha <strong>obrix123</strong>.</div>';
    inserirNoTopo(faixa);
  };

  /**
   * Preenche nos textos o percentual e o prazo vigentes. O HTML traz os valores
   * padrao, que ficam se a resposta nao tiver as regras.
   */
  UI.preencherRegras = function (regras) {
    function preencher(seletor, texto) {
      document.querySelectorAll(seletor).forEach(function (el) { el.textContent = texto; });
    }
    if (regras.percentualComissao !== undefined) {
      preencher('[data-percentual-comissao]', UI.percentual(regras.percentualComissao));
    }
    if (regras.prazoConfirmacaoDias !== undefined) {
      preencher('[data-prazo-dias]', UI.dias(regras.prazoConfirmacaoDias));
    }
  };

  /* ---------------------------------------------------------------- abas */

  /**
   * Liga um grupo de abas ao painel que elas filtram. So a aba selecionada
   * entra na ordem do Tab; as setas, Home e End andam entre elas e ja trocam
   * o filtro, porque os dados estao na tela e a troca e imediata.
   */
  UI.ligarAbas = function (grupo, painel, aoEscolher) {
    var abas = Array.prototype.slice.call(grupo.querySelectorAll('[role="tab"]'));

    function marcar(escolhida) {
      abas.forEach(function (a) {
        a.setAttribute('aria-selected', String(a === escolhida));
        a.setAttribute('tabindex', a === escolhida ? '0' : '-1');
      });
      painel.setAttribute('aria-labelledby', escolhida.id);
    }

    function escolher(aba) {
      marcar(aba);
      aoEscolher(aba.dataset.filtro);
    }

    marcar(grupo.querySelector('[aria-selected="true"]'));

    grupo.addEventListener('click', function (ev) {
      var aba = ev.target.closest('[role="tab"]');
      if (aba) escolher(aba);
    });

    grupo.addEventListener('keydown', function (ev) {
      var i = abas.indexOf(ev.target.closest('[role="tab"]'));
      var destinos = {
        ArrowRight: (i + 1) % abas.length,
        ArrowLeft: (i - 1 + abas.length) % abas.length,
        Home: 0,
        End: abas.length - 1
      };
      if (i === -1 || destinos[ev.key] === undefined) return;
      if (ev.altKey || ev.ctrlKey || ev.metaKey) return; // atalhos do navegador, como Alt+seta
      ev.preventDefault();
      abas[destinos[ev.key]].focus();
      escolher(abas[destinos[ev.key]]);
    });
  };

  /**
   * Chamar antes de redesenhar uma lista. Se o foco esta num botao que vai
   * sair da tela, ele passa para a propria lista, em vez de voltar ao inicio
   * da pagina.
   */
  UI.segurarFoco = function (lista) {
    var atual = document.activeElement;
    if (atual !== lista && lista.contains(atual)) lista.focus({ preventScroll: true });
  };

  /* ------------------------------------------------------------ mascaras */

  /* Nenhuma mascara termina em pontuacao: apagar a ultima letra sempre avanca. */
  UI.MASCARAS = {
    /** "(62) 3000-0000" ou "(62) 90000-0000". */
    telefone: function (texto) {
      var d = String(texto).replace(/\D/g, '');
      if (d.length > 11 && d.indexOf('55') === 0) d = d.slice(2); // codigo do pais, do preenchimento automatico
      d = d.slice(0, 11);
      if (d.length < 3) return d;
      var fim = d.length > 10 ? 7 : 6;
      return '(' + d.slice(0, 2) + ') ' + d.slice(2, fim) + (d.length > fim ? '-' + d.slice(fim) : '');
    },
    /** "74000-000". */
    cep: function (texto) {
      var d = String(texto).replace(/\D/g, '').slice(0, 8);
      return d.slice(0, 5) + (d.length > 5 ? '-' + d.slice(5) : '');
    }
  };

  /**
   * Aplica a mascara dos campos com data-mascara. Durante a digitacao, so com o
   * cursor no fim: corrigindo um numero no meio, o cursor pularia. Ao sair do
   * campo, o valor inteiro e acertado.
   */
  function ligarMascaras() {
    function aplicar(ev) {
      var campo = ev.target;
      var mascara = campo.dataset && UI.MASCARAS[campo.dataset.mascara];
      if (!mascara) return;
      if (ev.type === 'input' && campo.selectionStart !== campo.value.length) return;
      var novo = mascara(campo.value);
      if (novo !== campo.value) campo.value = novo;
    }
    document.addEventListener('input', aplicar);
    document.addEventListener('change', aplicar);
  }

  /* --------------------------------------------------------- formularios */

  UI.lerFormulario = function (form) {
    var dados = {};
    new FormData(form).forEach(function (valor, chave) {
      if (dados[chave] === undefined) {
        dados[chave] = valor;
      } else {
        if (!Array.isArray(dados[chave])) dados[chave] = [dados[chave]];
        dados[chave].push(valor);
      }
    });
    return dados;
  };

  /**
   * Mostra o erro junto do campo e o liga a ele: aria-invalid diz que ha erro,
   * e aria-describedby faz o leitor de tela ler a mensagem com o campo. Num
   * grupo de caixas de selecao (mesmo name), vale para todas.
   */
  UI.marcarErro = function (form, nome, mensagem) {
    var campos = form.querySelectorAll('[name="' + nome + '"]');
    if (!campos.length) return;
    var envolvente = campos[0].closest('.campo, fieldset');
    if (!envolvente) return;
    envolvente.classList.add('invalido');
    var alvo = envolvente.querySelector('.erro');
    if (!alvo) {
      alvo = document.createElement('span');
      alvo.className = 'erro';
      alvo.id = 'erro-' + nome;
      envolvente.appendChild(alvo);
    }
    alvo.textContent = mensagem;
    campos.forEach(function (campo) {
      campo.setAttribute('aria-invalid', 'true');
      definirDescricoes(campo, descricoesSem(campo, alvo.id).concat(alvo.id));
    });
  };

  UI.limparErros = function (form) {
    form.querySelectorAll('.erro').forEach(function (erro) {
      form.querySelectorAll('[aria-invalid="true"]').forEach(function (campo) {
        definirDescricoes(campo, descricoesSem(campo, erro.id));
      });
      erro.remove();
    });
    form.querySelectorAll('[aria-invalid="true"]').forEach(function (c) { c.removeAttribute('aria-invalid'); });
    form.querySelectorAll('.invalido').forEach(function (c) { c.classList.remove('invalido'); });
  };

  /* O campo pode ja ter outra descricao (um texto de ajuda): ela e preservada. */
  function descricoesSem(campo, id) {
    return (campo.getAttribute('aria-describedby') || '').split(/\s+/)
      .filter(function (d) { return d && d !== id; });
  }

  function definirDescricoes(campo, ids) {
    if (ids.length) campo.setAttribute('aria-describedby', ids.join(' '));
    else campo.removeAttribute('aria-describedby');
  }

  /**
   * Campos obrigatorios vazios, no formato de UI.mostrarErros. A obrigacao vem
   * do atributo required do HTML. Blocos escondidos (do outro perfil) e campos
   * somente leitura nao contam: a pessoa nao tem como preenche-los.
   */
  UI.obrigatoriosVazios = function (form, mensagens) {
    var erros = [];
    form.querySelectorAll('[required]').forEach(function (campo) {
      if (campo.readOnly || campo.closest('[hidden]')) return;
      var vazio = campo.type === 'checkbox' ? !campo.checked : !campo.value.trim();
      if (!vazio) return;
      erros.push({
        campo: campo.name,
        mensagem: (mensagens && mensagens[campo.name]) || 'Preencha este campo.'
      });
    });
    return erros;
  };

  /**
   * Troca os erros do formulario pelos da lista [{ campo, mensagem }] e leva o
   * foco ao primeiro campo invalido, na ordem da tela. Devolve true se ha erro.
   */
  UI.mostrarErros = function (form, erros) {
    UI.limparErros(form);
    erros.forEach(function (e) { UI.marcarErro(form, e.campo, e.mensagem); });
    var primeiro = form.querySelector('[aria-invalid="true"]');
    if (primeiro) primeiro.focus();
    return erros.length > 0;
  };

  /** Mesma exigencia do cadastro no back-end: 8 caracteres, com letras e numeros. */
  UI.senhaFraca = function (senha) {
    return String(senha).length < 8 || !/[A-Za-z]/.test(senha) || !/\d/.test(senha);
  };

  UI.ocupado = function (botao, ocupado, textoOcupado) {
    if (!botao) return;
    if (ocupado) {
      botao.dataset.textoOriginal = botao.textContent;
      botao.textContent = textoOcupado || 'Aguarde...';
      botao.disabled = true;
    } else {
      if (botao.dataset.textoOriginal) botao.textContent = botao.dataset.textoOriginal;
      botao.disabled = false;
    }
  };

  /* ------------------------------------------------------------- inicio */

  /**
   * Toda pagina comeca por aqui: define o modo, monta o cabecalho e entrega
   * a sessao para o script da tela.
   */
  UI.iniciarPagina = function (opcoes) {
    opcoes = opcoes || {};
    areaDeAvisos();
    ligarMascaras();
    return global.Api.iniciar().catch(function (e) {
      // Sem conexao com a API: faixa fixa no topo, e a pagina para por aqui.
      // A rejeicao segue adiante, mas marcada, para o UI.erro nao repetir a mensagem.
      if (e && e.codigo === 'SEM_CONEXAO') {
        UI.montarFaixaSemConexao(e.mensagem);
        e.jaExibido = true;
      }
      throw e;
    }).then(function (inicio) {
      if (inicio.modo === 'demonstracao') UI.montarFaixaDemo();
      UI.montarTopo(inicio.sessao);

      if (opcoes.exigeSessao && !inicio.sessao) {
        var destino = global.location.pathname.split('/').pop() + global.location.search;
        global.location.href = 'entrar.html?destino=' + encodeURIComponent(destino);
        return inicio;
      }
      if (opcoes.perfil && inicio.sessao && inicio.sessao.perfil !== opcoes.perfil) {
        var painel = inicio.sessao.perfil === 'CLIENTE' ? 'painel-cliente.html' : 'painel-prestador.html';
        global.location.href = painel;
        return inicio;
      }
      return inicio;
    });
  };

  global.UI = UI;

})(window);
