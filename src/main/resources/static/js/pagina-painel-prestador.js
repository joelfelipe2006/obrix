/* Painel do profissional e extrato de cobrancas (W08/M08, W14/M14).
   Cada cartao mostra apenas as acoes permitidas naquele status — a lista vem
   do back-end, para a regra nao ficar duplicada aqui. */
(function () {
  'use strict';

  var lista, abas, indicadores, filtroAtual = 'aguardando';
  var solicitacoes = [], extrato = null;
  // Paginacao: ultima pagina carregada de cada lista e se a API tem mais.
  var paginaSolicitacoes = 0, temMaisSolicitacoes = false;
  var itensExtrato = [], paginaExtrato = 0;
  // Percentual e prazo vem do servidor (/catalogo), nunca escritos aqui.
  var regras = null;

  var GRUPOS = {
    // O que depende do profissional: responder um pedido ou rever uma contestacao.
    aguardando: function (s) { return ['SOLICITADA', 'CONTESTADA'].indexOf(s.status) !== -1; },
    andamento:  function (s) {
      return ['ACEITA', 'EM_EXECUCAO', 'AGUARDANDO_CONFIRMACAO'].indexOf(s.status) !== -1;
    },
    concluidas: function (s) { return s.status === 'CONCLUIDA'; }
  };

  UI.iniciarPagina({ exigeSessao: true, perfil: 'PRESTADOR' }).then(function (inicio) {
    if (!inicio.sessao) return;

    lista = document.getElementById('lista');
    abas = document.getElementById('abas');
    indicadores = document.getElementById('indicadores');

    UI.ligarAbas(abas, lista, function (filtro) {
      filtroAtual = filtro;
      desenhar();
    });

    lista.addEventListener('click', aoClicar);
    return carregar();
  }).catch(UI.erro);

  function carregar() {
    UI.segurarFoco(lista);
    lista.innerHTML = '<p class="painel-apoio">Carregando...</p>';
    return Promise.all([Api.minhasSolicitacoes(0), Api.extrato(0), regras || Api.regras()]).then(function (r) {
      regras = r[2];
      var pagina = r[0] || { itens: [], temMais: false };
      solicitacoes = pagina.itens || [];
      paginaSolicitacoes = 0;
      temMaisSolicitacoes = !!pagina.temMais;

      extrato = r[1] || { pagina: { itens: [], total: 0, temMais: false }, totalComissao: 0, totalServicos: 0 };
      itensExtrato = extrato.pagina.itens || [];
      paginaExtrato = 0;

      desenharIndicadores();
      desenhar();
    });
  }

  /** "Carregar mais": a proxima pagina da lista que esta na tela, somada ao que ja foi carregado. */
  function carregarMais(botao) {
    UI.ocupado(botao, true, 'Carregando...');
    var pedido = filtroAtual === 'extrato'
      ? Api.extrato(paginaExtrato + 1).then(function (e) {
          paginaExtrato += 1;
          itensExtrato = itensExtrato.concat(e.pagina.itens || []);
          extrato.pagina = e.pagina;
        })
      : Api.minhasSolicitacoes(paginaSolicitacoes + 1).then(function (pagina) {
          paginaSolicitacoes += 1;
          solicitacoes = solicitacoes.concat(pagina.itens || []);
          temMaisSolicitacoes = !!pagina.temMais;
        });
    pedido.then(desenhar).catch(function (e) { UI.ocupado(botao, false); UI.erro(e); });
  }

  function desenharIndicadores() {
    // Cada cobranca e um servico confirmado: o total da pagina do extrato conta
    // todos, inclusive os que ainda nao foram carregados na lista.
    var concluidos = extrato.pagina.total !== undefined
      ? extrato.pagina.total
      : solicitacoes.filter(function (s) { return s.status === 'CONCLUIDA'; }).length;
    var notas = solicitacoes.filter(function (s) { return s.notaAvaliacao; })
                            .map(function (s) { return s.notaAvaliacao; });
    var media = notas.length
      ? (notas.reduce(function (a, b) { return a + b; }, 0) / notas.length).toFixed(1).replace('.', ',')
      : '—';

    var apoioNota = notas.length
      ? notas.length + (notas.length === 1 ? ' avaliação' : ' avaliações')
      : 'Sem avaliações ainda';

    indicadores.innerHTML =
      bloco('Nota média', media, apoioNota) +
      bloco('Serviços concluídos', String(concluidos), 'Confirmados pelo cliente') +
      bloco('Comissões registradas', UI.moeda(extrato.totalComissao),
            'Sobre ' + UI.moeda(extrato.totalServicos) + ' em serviços');
  }

  function bloco(rotulo, numero, apoio) {
    return '<article class="cartao indicador">' +
             '<div class="rotulo">' + UI.escapar(rotulo) + '</div>' +
             '<div class="numero">' + UI.escapar(numero) + '</div>' +
             '<div class="apoio">' + UI.escapar(apoio) + '</div>' +
           '</article>';
  }

  function desenhar() {
    UI.segurarFoco(lista);
    var pendentes = solicitacoes.filter(GRUPOS.aguardando).length;
    abas.querySelector('[data-filtro="aguardando"]').innerHTML =
      'Aguardando você' + (pendentes ? ' <span class="contador">' + pendentes + '</span>' : '');

    if (filtroAtual === 'extrato') { desenharExtrato(); return; }

    var filtradas = solicitacoes.filter(GRUPOS[filtroAtual]);
    var mais = UI.botaoCarregarMais(temMaisSolicitacoes);
    if (!filtradas.length) {
      lista.innerHTML = '<div class="vazio">Nenhum serviço neste filtro.</div>' + mais;
      return;
    }
    lista.innerHTML = filtradas.map(cartao).join('') + mais;
  }

  function cartao(s) {
    var valor = '';
    if (s.valorFinal !== null && s.valorFinal !== undefined) {
      valor = '<div class="valor-bloco">' +
                '<div class="valor-rotulo">Valor do serviço</div>' +
                '<div class="valor-numero">' + UI.moeda(s.valorFinal) + '</div>' +
                (s.status === 'AGUARDANDO_CONFIRMACAO' && s.prazoConfirmacao
                  ? '<div class="nota">Cliente tem até ' + UI.escapar(s.prazoConfirmacao) +
                    ' para confirmar</div>' : '') +
              '</div>';
    }

    return '' +
      '<article class="cartao cartao-servico' +
        (s.status === 'CONTESTADA' ? ' cartao-destaque' : '') + '">' +
        '<div>' +
          '<div class="cabecalho">' +
            UI.selo(s.status, s.statusRotulo) +
            '<span class="meta">Recebida em ' + UI.escapar(s.dataCriacao) + '</span>' +
            (s.status === 'SOLICITADA'
              ? '<span class="meta">sem nenhum custo para você</span>' : '') +
          '</div>' +
          '<h3>' + UI.escapar(s.descricao) + '</h3>' +
          '<p class="sub">' + UI.escapar(s.categoria) + ' &middot; ' +
            UI.escapar(s.regiao) + ' &middot; para ' + UI.escapar(s.dataDesejada) + '</p>' +
          contato(s) +
          (s.status === 'CONTESTADA'
            ? '<p class="nota"><strong>Nenhuma cobrança foi gerada.</strong> ' +
              'Motivo informado pelo cliente: ' + UI.escapar(s.motivo || '—') +
              '. Resolva a divergência e registre a conclusão novamente.</p>'
            : '') +
          (s.status === 'CONCLUIDA' && s.cobranca
            ? '<p class="nota">Comissão de ' + UI.moeda(s.cobranca.valorComissao) +
              ' sobre ' + UI.moeda(s.cobranca.valorServico) +
              (s.confirmacaoAutomatica ? ' — confirmação automática por prazo.' : '.') + '</p>'
            : '') +
          (s.status === 'EM_EXECUCAO'
            ? '<p class="nota">Ao registrar a conclusão, o cliente terá ' +
              UI.dias(regras.prazoConfirmacaoDias) + ' para confirmar. ' +
              'A comissão só é gerada na confirmação.</p>'
            : '') +
        '</div>' +
        valor +
        acoes(s) +
      '</article>';
  }

  function contato(s) {
    if (!s.cliente || !s.cliente.telefone) return '';
    return '<p class="sub">Contato liberado: ' + UI.escapar(s.cliente.nome) + ' &middot; ' +
           UI.escapar(s.cliente.telefone) + ' &middot; ' + UI.escapar(s.cliente.email) + '</p>';
  }

  function acoes(s) {
    if (!s.acoesDisponiveis.length) return '<div></div>';

    var botoes = s.acoesDisponiveis.map(function (acao) {
      var classe = (acao === 'aceitar' || acao === 'concluir') ? 'btn-primario'
                 : acao === 'cancelar' ? 'btn-perigo'
                 : acao === 'iniciar' ? 'btn-escuro' : 'btn-secundario';
      var rotulo = { aceitar: 'Aceitar', recusar: 'Recusar', iniciar: 'Iniciar execução',
                     concluir: 'Registrar conclusão', cancelar: 'Cancelar solicitação' }[acao] || acao;
      return '<button type="button" class="btn ' + classe + '" ' +
             'data-acao="' + acao + '" data-id="' + s.id + '">' + rotulo + '</button>';
    }).join('');

    return '<div class="acoes">' + botoes + '</div>';
  }

  /* ---------------------------------------------------------- extrato */

  function desenharExtrato() {
    if (!itensExtrato.length) {
      lista.innerHTML = '<div class="vazio">Nenhuma cobrança ainda. ' +
        'Toda linha deste extrato corresponde a um serviço que o cliente confirmou como concluído.</div>';
      return;
    }

    lista.innerHTML =
      '<div class="aviso aviso-info" style="margin-bottom:16px">' +
        'Nenhuma linha deste extrato nasce de um contato recebido: toda cobrança ' +
        'corresponde a um serviço confirmado pelo cliente.' +
      '</div>' +
      '<div class="tabela-envolvente" role="region" aria-label="Extrato de comissões" tabindex="0"><table class="extrato">' +
        '<thead><tr>' +
          '<th>Serviço de origem</th><th>Cliente</th><th>Data</th>' +
          '<th style="text-align:right">Valor do serviço</th>' +
          '<th style="text-align:right">Comissão (' + UI.percentual(regras.percentualComissao) + ')</th>' +
        '</tr></thead>' +
        '<tbody>' +
          itensExtrato.map(function (i) {
            return '<tr>' +
              '<td>' + UI.escapar(i.servico) + '</td>' +
              '<td>' + UI.escapar(i.cliente) + '</td>' +
              '<td>' + UI.escapar(i.data) + '</td>' +
              '<td class="valor">' + UI.moeda(i.valorServico) + '</td>' +
              '<td class="valor">' + UI.moeda(i.valorComissao) + '</td>' +
            '</tr>';
          }).join('') +
        '</tbody>' +
        '<tfoot><tr>' +
          '<td colspan="3">Total</td>' +
          '<td class="valor">' + UI.moeda(extrato.totalServicos) + '</td>' +
          '<td class="valor">' + UI.moeda(extrato.totalComissao) + '</td>' +
        '</tr></tfoot>' +
      '</table></div>' +
      UI.botaoCarregarMais(extrato.pagina.temMais);
  }

  /* ------------------------------------------------------------ acoes */

  function aoClicar(ev) {
    var mais = ev.target.closest('[data-carregar-mais]');
    if (mais) { carregarMais(mais); return; }

    var botao = ev.target.closest('[data-acao]');
    if (!botao) return;

    var id = Number(botao.dataset.id);
    var s = solicitacoes.filter(function (x) { return x.id === id; })[0];
    if (!s) return;

    switch (botao.dataset.acao) {
      case 'aceitar':  aceitar(s); break;
      case 'iniciar':  iniciar(s); break;
      case 'recusar':  pedirMotivo(s, 'recusar', 'Recusar solicitação', 'Solicitação recusada.'); break;
      case 'cancelar': pedirMotivo(s, 'cancelar', 'Cancelar solicitação', 'Solicitação cancelada.'); break;
      case 'concluir': abrirConclusao(s); break;
    }
  }

  function aceitar(s) {
    UI.abrirModal({
      titulo: 'Aceitar solicitação',
      rotuloConfirmar: 'Aceitar',
      corpo:
        '<h3>' + UI.escapar(s.descricao) + '</h3>' +
        '<p class="painel-apoio" style="margin-top:6px">' + UI.escapar(s.categoria) +
          ' &middot; ' + UI.escapar(s.regiao) + '</p>' +
        '<div class="aviso aviso-ok" style="margin-top:14px">' +
          'Ao aceitar, telefone e e-mail são liberados para os dois lados, sem nenhum custo. ' +
          'A comissão só existe depois que o cliente confirmar a conclusão.' +
        '</div>',
      aoConfirmar: function () { return Api.acao(s.id, 'aceitar'); },
      aoConcluir: function () { concluirAcao('Solicitação aceita. Contatos liberados.'); }
    });
  }

  /** Iniciar nao tem volta: sem esta pergunta, um toque acidental tiraria o cancelamento dos dois. */
  function iniciar(s) {
    UI.abrirModal({
      titulo: 'Iniciar execução',
      rotuloConfirmar: 'Iniciar execução',
      classeConfirmar: 'btn-escuro',
      corpo:
        '<h3>' + UI.escapar(s.descricao) + '</h3>' +
        '<p class="painel-apoio" style="margin-top:6px">' + UI.escapar(s.categoria) +
          ' &middot; ' + UI.escapar(s.regiao) + '</p>' +
        '<div class="aviso aviso-alerta">' +
          '<strong>Depois de iniciar, não é mais possível cancelar</strong>, nem por você nem ' +
          'pelo cliente. Inicie só quando for começar o serviço.' +
        '</div>',
      aoConfirmar: function () { return Api.acao(s.id, 'iniciar'); },
      aoConcluir: function () { concluirAcao('Execução iniciada.'); }
    });
  }

  function pedirMotivo(s, acao, titulo, mensagem) {
    UI.abrirModal({
      titulo: titulo,
      rotuloConfirmar: titulo,
      classeConfirmar: 'btn-perigo',
      corpo:
        '<p class="painel-apoio">' + UI.escapar(s.descricao) + '</p>' +
        '<div class="campo" style="margin-top:12px">' +
          '<label for="motivo">Motivo — obrigatório</label>' +
          '<textarea id="motivo" name="motivo" maxlength="500" required aria-required="true"></textarea>' +
        '</div>',
      aoConfirmar: function (fundo) {
        var motivo = fundo.querySelector('#motivo').value.trim();
        if (!motivo) {
          UI.mostrarErros(fundo, [{ campo: 'motivo', mensagem: 'Informe o motivo.' }]);
          return false;
        }
        return Api.acao(s.id, acao, { motivo: motivo });
      },
      aoConcluir: function () { concluirAcao(mensagem); }
    });
  }

  /** Registrar a conclusao nao gera cobranca: so inicia o prazo do cliente. */
  function abrirConclusao(s) {
    UI.abrirModal({
      titulo: 'Registrar conclusão',
      rotuloConfirmar: 'Registrar conclusão',
      corpo:
        '<h3>' + UI.escapar(s.descricao) + '</h3>' +
        '<p class="painel-apoio" style="margin-top:6px">' +
          UI.escapar(s.cliente ? s.cliente.nome : '') + '</p>' +
        '<div class="campo" style="margin-top:14px">' +
          '<label for="valor-final">Valor do serviço — obrigatório</label>' +
          '<input type="text" inputmode="decimal" autocomplete="off" id="valor-final" name="valorFinal" required aria-required="true" ' +
            'value="' + (s.valorFinal ? UI.moeda(s.valorFinal).replace('R$ ', '') : '') + '" placeholder="0,00">' +
          '<span class="ajuda">É sobre este valor que a comissão de ' +
            UI.percentual(regras.percentualComissao) + ' será calculada.</span>' +
        '</div>' +
        '<div class="aviso aviso-alerta" style="display:block">' +
          '<strong>O que acontece agora</strong>' +
          '<p style="margin-top:6px;font-size:14px">O cliente terá ' +
            UI.dias(regras.prazoConfirmacaoDias) + ' para confirmar ou contestar. ' +
          'A cobrança da comissão só é gerada na confirmação — e, se ele contestar, ' +
          'a confirmação automática deixa de valer para este serviço.</p>' +
        '</div>',
      aoConfirmar: function (fundo) {
        var valor = UI.lerValor(fundo.querySelector('#valor-final').value);
        if (!valor || valor <= 0) {
          UI.mostrarErros(fundo, [{ campo: 'valorFinal', mensagem: 'Informe um valor maior que zero. Exemplo: 280,50.' }]);
          return false;
        }
        return Api.acao(s.id, 'concluir', { valorFinal: valor });
      },
      aoConcluir: function () { concluirAcao('Conclusão registrada. Aguardando a confirmação do cliente.'); }
    });
  }

  /** Depois do sucesso: avisa e traz a lista atualizada. */
  function concluirAcao(mensagem) {
    UI.toast(mensagem, 'ok');
    UI.atualizarSino();
    carregar().catch(UI.erro);
  }
})();
