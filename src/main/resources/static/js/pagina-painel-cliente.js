/* Painel do cliente (W06/M06) e confirmacao de conclusao (W07/M07).
   Esta e a tela onde a regra do produto vira interface: antes de clicar, o
   cliente le quanto sera a comissao, ate quando pode responder, e tem as duas
   acoes lado a lado. "Contestar" tem peso visual menor que "Confirmar", mas
   nunca fica escondido — esconder a protecao esvaziaria o requisito. */
(function () {
  'use strict';

  var lista, abas, filtroAtual = 'todas', solicitacoes = [];
  // Paginacao: ultima pagina carregada e se a API tem mais.
  var paginaAtual = 0, temMais = false;
  // Percentual e prazo vem do servidor (/catalogo), nunca escritos aqui.
  var regras = null;

  var GRUPOS = {
    todas:      function () { return true; },
    // Contestada depende do profissional, que registra a conclusao de novo.
    andamento:  function (s) { return ['ACEITA', 'EM_EXECUCAO', 'CONTESTADA'].indexOf(s.status) !== -1; },
    aguardando: function (s) { return s.status === 'AGUARDANDO_CONFIRMACAO'; },
    concluidas: function (s) { return s.status === 'CONCLUIDA'; },
    canceladas: function (s) { return ['CANCELADA', 'RECUSADA'].indexOf(s.status) !== -1; }
  };

  UI.iniciarPagina({ exigeSessao: true, perfil: 'CLIENTE' }).then(function (inicio) {
    if (!inicio.sessao) return;

    lista = document.getElementById('lista');
    abas = document.getElementById('abas');

    UI.ligarAbas(abas, lista, function (filtro) {
      filtroAtual = filtro;
      desenhar();
    });

    // Delegacao de evento: os cartoes sao redesenhados a cada acao, entao o
    // ouvinte fica no container e nunca precisa ser religado.
    lista.addEventListener('click', aoClicar);

    return carregar();
  }).catch(UI.erro);

  function carregar() {
    UI.segurarFoco(lista);
    lista.innerHTML = '<p class="painel-apoio">Carregando...</p>';
    return Promise.all([Api.minhasSolicitacoes(0), regras || Api.regras()]).then(function (r) {
      var pagina = r[0];
      regras = r[1];
      solicitacoes = (pagina && pagina.itens) || [];
      paginaAtual = 0;
      temMais = !!(pagina && pagina.temMais);
      desenhar();
    });
  }

  /** "Carregar mais": a proxima pagina, somada ao que ja esta na tela. */
  function carregarMais(botao) {
    UI.ocupado(botao, true, 'Carregando...');
    Api.minhasSolicitacoes(paginaAtual + 1).then(function (pagina) {
      paginaAtual += 1;
      solicitacoes = solicitacoes.concat(pagina.itens || []);
      temMais = !!pagina.temMais;
      desenhar();
    }).catch(function (e) { UI.ocupado(botao, false); UI.erro(e); });
  }

  function desenhar() {
    UI.segurarFoco(lista);
    atualizarContadorDaAba();

    var filtradas = aguardandoPrimeiro(solicitacoes.filter(GRUPOS[filtroAtual]));
    var mais = UI.botaoCarregarMais(temMais);
    if (!filtradas.length) {
      lista.innerHTML = '<div class="vazio">' +
        (solicitacoes.length
          ? 'Nenhuma solicitação neste filtro.'
          : 'Você ainda não solicitou nenhum serviço. <br><a href="index.html">Buscar um profissional</a>') +
        '</div>' + mais;
      return;
    }
    lista.innerHTML = filtradas.map(cartao).join('') + mais;
  }

  /** O que espera uma acao da pessoa vem antes; no resto, vale a ordem da API. */
  function aguardandoPrimeiro(itens) {
    return itens.filter(GRUPOS.aguardando)
      .concat(itens.filter(function (s) { return !GRUPOS.aguardando(s); }));
  }

  function atualizarContadorDaAba() {
    // O mesmo filtro da aba: o numero e sempre o de cartoes que ela mostra.
    var pendentes = solicitacoes.filter(GRUPOS.aguardando).length;
    var aba = abas.querySelector('[data-filtro="aguardando"]');
    aba.innerHTML = 'Aguardando você' +
      (pendentes ? ' <span class="contador">' + pendentes + '</span>' : '');
  }

  function cartao(s) {
    var destacar = s.status === 'AGUARDANDO_CONFIRMACAO';

    // Confirmacao as cegas: antes de concluir, o cliente nao ve o valor do
    // profissional (a API nem o envia). Ele informa quanto pagou ao confirmar.
    var valor = '';
    if (s.status === 'AGUARDANDO_CONFIRMACAO' || s.status === 'CONTESTADA') {
      valor =
        '<div class="valor-bloco">' +
          '<div class="valor-rotulo">Valor: você informa ao confirmar</div>' +
          (s.prazoConfirmacao && destacar
            ? '<div class="prazo">Responda até ' + UI.escapar(s.prazoConfirmacao) + '</div>'
            : '') +
        '</div>';
    } else if (s.status === 'CONCLUIDA' && s.valorFinal !== null && s.valorFinal !== undefined) {
      valor =
        '<div class="valor-bloco">' +
          '<div class="valor-rotulo">Valor do serviço</div>' +
          '<div class="valor-numero">' + UI.moeda(s.valorFinal) + '</div>' +
        '</div>';
    }

    return '' +
      '<article class="cartao cartao-servico' + (destacar ? ' cartao-destaque' : '') + '">' +
        '<div>' +
          '<div class="cabecalho">' +
            UI.selo(s.status, s.statusRotulo) +
            '<span class="meta">Criada em ' + UI.escapar(s.dataCriacao) + '</span>' +
          '</div>' +
          '<h3>' + UI.escapar(s.descricao) + '</h3>' +
          '<p class="sub">' + UI.escapar(s.prestador.nome) + ' &middot; ' +
            UI.escapar(s.categoria) + ' &middot; ' + UI.escapar(s.regiao) + '</p>' +
          contato(s) +
          (s.status === 'CONTESTADA'
            ? '<p class="nota-contestada">Nenhuma cobrança foi gerada. Resolva a divergência ' +
              'direto com o profissional; ele registrará a conclusão de novo.</p>'
            : '') +
          (s.motivo && ['RECUSADA', 'CANCELADA', 'CONTESTADA'].indexOf(s.status) !== -1
            ? '<p class="nota-contestada">Motivo: ' + UI.escapar(s.motivo) + '</p>'
            : '') +
          (s.status === 'CONCLUIDA' && s.cobranca
            ? '<p class="nota-contestada">Comissão de ' + UI.moeda(s.cobranca.valorComissao) +
              ' registrada ao profissional' +
              (s.confirmacaoAutomatica
                ? ', por decurso do prazo de ' + UI.dias(regras.prazoConfirmacaoDias) + '.' : '.') + '</p>'
            : '') +
          (s.notaAvaliacao ? '<p class="nota-contestada">Você avaliou com ' +
            s.notaAvaliacao + ' estrelas.</p>' : '') +
        '</div>' +
        valor +
        acoes(s) +
      '</article>';
  }

  /* RF14: telefone e e-mail so aparecem depois do aceite. */
  function contato(s) {
    if (!s.prestador || !s.prestador.telefone) return '';
    return '<p class="sub">Contato liberado: ' + UI.escapar(s.prestador.telefone) +
           ' &middot; ' + UI.escapar(s.prestador.email) + '</p>';
  }

  function acoes(s) {
    if (!s.acoesDisponiveis.length) return '<div></div>';

    var botoes = s.acoesDisponiveis.map(function (acao) {
      var classe = acao === 'confirmar' ? 'btn-primario'
                 : acao === 'avaliar'   ? 'btn-escuro'
                 : acao === 'cancelar'  ? 'btn-perigo'
                 : 'btn-secundario';
      var rotulo = { confirmar: 'Confirmar conclusão', contestar: 'Contestar',
                     cancelar: 'Cancelar solicitação', avaliar: 'Avaliar profissional' }[acao] || acao;
      return '<button type="button" class="btn ' + classe + '" ' +
             'data-acao="' + acao + '" data-id="' + s.id + '">' + rotulo + '</button>';
    }).join('');

    return '<div class="acoes">' + botoes + '</div>';
  }

  /* ------------------------------------------------------------- acoes */

  function aoClicar(ev) {
    var mais = ev.target.closest('[data-carregar-mais]');
    if (mais) { carregarMais(mais); return; }

    var botao = ev.target.closest('[data-acao]');
    if (!botao) return;

    var id = Number(botao.dataset.id);
    var s = solicitacoes.filter(function (x) { return x.id === id; })[0];
    if (!s) return;

    switch (botao.dataset.acao) {
      case 'confirmar': abrirConfirmacao(s); break;
      case 'contestar': abrirContestacao(s); break;
      case 'cancelar':  abrirCancelamento(s); break;
      case 'avaliar':   abrirAvaliacao(s); break;
    }
  }

  /** A tela que define o produto. Tudo o que acontece ao confirmar fica visivel antes do clique. */
  function abrirConfirmacao(s) {
    // Confirmacao as cegas: nada aqui mostra o valor do profissional, nem a
    // comissao em reais (que o revelaria por conta simples).
    UI.abrirModal({
      titulo: 'Confirmar a conclusão do serviço',
      rotuloConfirmar: 'Confirmar conclusão',
      rotuloCancelar: 'Voltar',
      corpo:
        '<p class="valor-rotulo">Serviço</p>' +
        '<h3>' + UI.escapar(s.descricao) + '</h3>' +
        '<p class="sub" style="color:var(--texto-2);font-size:14px">' +
          UI.escapar(s.prestador.nome) + ' &middot; ' + UI.escapar(s.categoria) +
          ' &middot; execução registrada em ' + UI.escapar(s.dataRegistroConclusao || '—') + '</p>' +

        '<div class="aviso aviso-ok" style="margin-top:16px;display:block">' +
          '<div style="font-size:13.5px">O serviço não saiu como combinado? ' +
            'Use "Contestar" e descreva a divergência.</div>' +
        '</div>' +

        // Campo vazio de proposito: o cliente informa o que pagou, sem copiar o
        // valor do profissional. E isso que fecha a brecha de subdeclaracao.
        '<div class="campo" style="margin-top:16px">' +
          '<label for="valor-pago">Quanto você pagou pelo serviço? — obrigatório</label>' +
          '<input type="text" inputmode="decimal" autocomplete="off" id="valor-pago" name="valorPago" required aria-required="true" ' +
            'placeholder="0,00">' +
          '<span class="ajuda">Informe o valor que você pagou. Se for diferente do valor ' +
            'registrado pelo profissional, a conclusão volta para ele revisar e nenhuma ' +
            'comissão é cobrada.</span>' +
        '</div>' +

        '<h3 style="margin-top:16px">Ao confirmar com o mesmo valor</h3>' +
        '<ul class="lista-efeitos">' +
          '<li>O serviço passa para o status Concluída e você poderá avaliar o profissional.</li>' +
          '<li>A plataforma registra ao profissional a comissão de <strong>' +
            UI.percentual(regras.percentualComissao) + '</strong> sobre o valor do serviço.</li>' +
        '</ul>' +

        (s.prazoConfirmacao
          ? '<div class="aviso aviso-alerta" style="margin-top:16px">' +
            'Você tem até <strong>' + UI.escapar(s.prazoConfirmacao) + '</strong> para responder. ' +
            'Sem confirmação nem contestação até essa data, a conclusão é confirmada automaticamente.' +
            '</div>'
          : '') +

        '<p style="margin-top:14px;font-size:13px;color:var(--texto-3)">' +
          'Nenhuma das duas ações envolve pagamento pela plataforma. ' +
          'O valor do serviço é acertado direto com o profissional.</p>',

      aoConfirmar: function (fundo) {
        var campo = fundo.querySelector('#valor-pago');
        var valorPago = UI.lerValor(campo.value);
        var invalido = !(valorPago > 0); // NaN tambem cai aqui
        if (UI.mostrarErros(fundo, invalido
          ? [{ campo: 'valorPago', mensagem: 'Informe quanto você pagou, com valor maior que zero. Exemplo: 280,50.' }]
          : [])) return false;
        // O resultado depende do valor: igual conclui, diferente contesta.
        return Api.acao(s.id, 'confirmar', { valorPago: valorPago });
      },
      aoConcluir: function (r) {
        concluirAcao(r && r.status === 'CONTESTADA'
          ? 'O valor informado é diferente do registrado pelo profissional. ' +
            'A conclusão voltou para ele revisar e nenhuma comissão foi cobrada.'
          : 'Serviço confirmado. Comissão registrada ao profissional.');
      }
    });
  }

  /** Contestar e protecao permanente: avisa que o prazo automatico deixa de valer. */
  function abrirContestacao(s) {
    var modal = UI.abrirModal({
      titulo: 'Contestar a conclusão',
      rotuloConfirmar: 'Enviar contestação',
      classeConfirmar: 'btn-escuro',
      corpo:
        '<p class="painel-apoio">Use esta opção se o serviço não corresponde ao que foi combinado.</p>' +
        '<div class="cartao" style="box-shadow:none;margin-top:12px">' +
          '<h3>' + UI.escapar(s.descricao) + '</h3>' +
          '<p class="sub" style="color:var(--texto-2);font-size:14px">' +
            UI.escapar(s.prestador.nome) + ' &middot; ' + UI.escapar(s.categoria) + '</p>' +
        '</div>' +
        '<div class="campo" style="margin-top:16px">' +
          '<label for="motivo-contestacao">Motivo da contestação — obrigatório</label>' +
          '<textarea id="motivo-contestacao" name="motivo" maxlength="500" required aria-required="true" ' +
            'placeholder="Descreva o que não corresponde ao combinado."></textarea>' +
        '</div>' +
        '<div class="aviso aviso-alerta" style="display:block">' +
          '<strong>O que acontece ao contestar</strong>' +
          '<ul class="lista-efeitos">' +
            '<li>O serviço passa para o status Contestada.</li>' +
            '<li>Nenhuma cobrança é gerada ao profissional.</li>' +
            '<li>A confirmação automática deixa de valer para este serviço — ' +
              'contestar é proteção permanente, não adiamento de ' +
              UI.dias(regras.prazoConfirmacaoDias) + '.</li>' +
            '<li>Resolvida a divergência, ele registra uma nova conclusão para você confirmar.</li>' +
          '</ul>' +
        '</div>',

      aoConfirmar: function (fundo) {
        var motivo = fundo.querySelector('#motivo-contestacao').value.trim();
        if (!motivo) {
          UI.mostrarErros(fundo, [{ campo: 'motivo', mensagem: 'O motivo é obrigatório para contestar.' }]);
          return false;
        }
        return Api.acao(s.id, 'contestar', { motivo: motivo });
      },
      aoConcluir: function () { concluirAcao('Contestação enviada. Nenhuma cobrança foi gerada.'); }
    });
    return modal;
  }

  function abrirCancelamento(s) {
    UI.abrirModal({
      titulo: 'Cancelar solicitação',
      rotuloConfirmar: 'Cancelar solicitação',
      classeConfirmar: 'btn-perigo',
      rotuloCancelar: 'Voltar',
      corpo:
        '<p class="painel-apoio">O cancelamento só é permitido enquanto o serviço ainda ' +
        'não começou.</p>' +
        '<div class="campo" style="margin-top:12px">' +
          '<label for="motivo-cancelamento">Motivo — obrigatório</label>' +
          '<textarea id="motivo-cancelamento" name="motivo" maxlength="500" required aria-required="true"></textarea>' +
        '</div>',
      aoConfirmar: function (fundo) {
        var motivo = fundo.querySelector('#motivo-cancelamento').value.trim();
        if (!motivo) {
          UI.mostrarErros(fundo, [{ campo: 'motivo', mensagem: 'Informe o motivo do cancelamento.' }]);
          return false;
        }
        return Api.acao(s.id, 'cancelar', { motivo: motivo });
      },
      aoConcluir: function () { concluirAcao('Solicitação cancelada.'); }
    });
  }

  function abrirAvaliacao(s) {
    var estrelas = [1, 2, 3, 4, 5].map(function (n) {
      // Nenhuma nota vem marcada: enviar sem escolher daria nota maxima sem querer.
      return '<label><input type="radio" name="nota" value="' + n + '" required> ' + n + '</label>';
    }).join('');

    UI.abrirModal({
      titulo: 'Avaliar o profissional',
      rotuloConfirmar: 'Enviar avaliação',
      classeConfirmar: 'btn-escuro',
      rotuloCancelar: 'Agora não',
      corpo:
        '<p class="painel-apoio">' + UI.escapar(s.prestador.nome) + ' &middot; ' +
          UI.escapar(s.descricao) + '</p>' +
        '<fieldset class="campo" style="margin-top:14px">' +
          '<legend>Sua nota, de 1 a 5 — obrigatório</legend>' +
          '<div class="caixa-selecao" id="notas">' + estrelas + '</div>' +
        '</fieldset>' +
        '<div class="campo">' +
          '<label for="comentario">Comentário</label>' +
          '<textarea id="comentario" maxlength="500" ' +
            'placeholder="Conte como foi o atendimento para ajudar outros clientes."></textarea>' +
        '</div>' +
        '<p style="font-size:13px;color:var(--texto-3)">A avaliação é pública e única para cada serviço.</p>',

      aoConfirmar: function (fundo) {
        var marcada = fundo.querySelector('input[name="nota"]:checked');
        if (UI.mostrarErros(fundo, marcada ? [] : [{ campo: 'nota', mensagem: 'Escolha uma nota de 1 a 5.' }])) {
          return false;
        }
        return Api.acao(s.id, 'avaliar', {
          nota: Number(marcada.value),
          comentario: fundo.querySelector('#comentario').value.trim()
        });
      },
      aoConcluir: function () { concluirAcao('Avaliação enviada. Obrigado!'); }
    });
  }

  /** Depois do sucesso: avisa e traz a lista atualizada. */
  function concluirAcao(mensagem) {
    UI.toast(mensagem, 'ok');
    UI.atualizarSino();
    carregar().catch(UI.erro);
  }
})();
