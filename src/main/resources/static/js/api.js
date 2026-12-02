/* ==========================================================================
   Obrix — camada de acesso a dados
   ==========================================================================
   Toda a comunicacao do front-end passa por aqui. As telas chamam Api.algo()
   e nao sabem de onde veio a resposta.

   Dois modos, mesma assinatura:

     servidor      — fetch para /api/v1, com a sessao no cookie. E o normal,
                     quando a pagina e servida pelo Spring Boot.
     demonstracao  — resolve no navegador (js/demo.js). Entra em acao SO quando
                     a pagina e aberta direto do disco (file:), para que as
                     telas possam ser vistas sem servidor. Servida pelo
                     servidor, uma falha da API vira erro de conexao (codigo
                     SEM_CONEXAO), nunca demonstracao.

   Isolar o acesso a dados tem um ganho pratico: trocar a origem nao toca em
   nenhuma tela.
   ========================================================================== */
(function (global) {
  'use strict';

  var BASE = '/api/v1';
  var modo = null;            // definido por Api.iniciar()
  var ouvintesDeModo = [];

  /* ------------------------------------------------------------- utilitarios */

  function ErroApi(codigo, mensagem, campos) {
    var e = new Error(mensagem);
    e.codigo = codigo;
    e.mensagem = mensagem;
    e.campos = campos || [];
    return e;
  }

  function semConexao() {
    return ErroApi('SEM_CONEXAO',
      'Não foi possível conectar ao servidor. Verifique sua conexão e tente de novo.');
  }

  function naoServidoPorHttp() {
    return global.location.protocol === 'file:';
  }

  /** Uma chamada ao back-end. Converte o corpo de erro padronizado em excecao. */
  function requisitar(caminho, opcoes) {
    opcoes = opcoes || {};
    var config = {
      method: opcoes.method || 'GET',
      headers: { 'Accept': 'application/json' },
      credentials: 'same-origin'
    };
    if (opcoes.corpo !== undefined) {
      config.headers['Content-Type'] = 'application/json';
      config.body = JSON.stringify(opcoes.corpo);
    }

    return fetch(BASE + caminho, config)
      // fetch so rejeita quando nem chega resposta: servidor fora do ar ou sem rede.
      .catch(function () { throw semConexao(); })
      .then(function (resposta) {
      if (resposta.status === 204) return null;

      return resposta.text().then(function (texto) {
        var dados = null;
        if (texto) {
          try { dados = JSON.parse(texto); } catch (e) { dados = null; }
        }
        if (resposta.ok) return dados;

        if (resposta.status === 401) {
          throw ErroApi('NAO_AUTENTICADO', 'Faça login para continuar.');
        }
        throw ErroApi(
          (dados && dados.codigo) || 'ERRO_' + resposta.status,
          (dados && dados.mensagem) || 'Não foi possível completar a operação.',
          dados && dados.campos
        );
      });
    });
  }

  /* ------------------------------------------------------- deteccao do modo */

  /**
   * Decide o modo uma vez, no carregamento da pagina. A sessao ja volta junto,
   * para a tela nao precisar de uma segunda ida ao servidor.
   */
  function iniciar() {
    if (naoServidoPorHttp()) {
      modo = 'demonstracao';
      avisarModo();
      return Promise.resolve({ modo: modo, sessao: global.ObrixDemo.sessao() });
    }

    // Servida pelo servidor, a pagina nunca cai na demonstracao: se a API
    // falhar, o modo continua 'servidor' e a tela mostra o erro de conexao.
    // Cair na demonstracao aqui faria o usuario agir sobre dados falsos.
    modo = 'servidor';
    avisarModo();
    return requisitar('/auth/sessao')
      .then(function (sessao) {
        return { modo: modo, sessao: sessao };
      })
      .catch(function (e) {
        throw (e && e.codigo === 'SEM_CONEXAO') ? e : semConexao();
      });
  }

  function avisarModo() {
    ouvintesDeModo.forEach(function (fn) {
      try { fn(modo); } catch (e) { /* um ouvinte com defeito nao derruba a pagina */ }
    });
  }

  function emDemonstracao() { return modo === 'demonstracao'; }

  /**
   * A demonstracao devolve listas soltas; aqui elas ganham o mesmo formato de
   * pagina da API ({ itens, pagina, tamanho, total, temMais }), numa pagina so.
   */
  function paginaUnica(itens) {
    itens = itens || [];
    return { itens: itens, pagina: 0, tamanho: itens.length, total: itens.length, temMais: false };
  }

  /**
   * Comissao igual a do back-end (Cobranca.calcularComissao): valor x percentual
   * / 100, duas casas, HALF_UP. A conta e feita em inteiros (centavos e
   * centesimos de ponto percentual) para nao sofrer com o ponto flutuante.
   * Exato enquanto valor em centavos x percentual em centesimos ficar abaixo
   * de 2^53 (com 10%, valores ate R$ 90 bilhoes).
   */
  function calcularComissao(valor, percentual) {
    var centavos = Math.round(Number(valor) * 100);
    var centesimos = Math.round(Number(percentual) * 100);
    var produto = centavos * centesimos;              // comissao em centavos x 10000
    var sinal = produto < 0 ? -1 : 1;
    var comissaoCentavos = Math.floor((Math.abs(produto) + 5000) / 10000) * sinal; // HALF_UP
    return comissaoCentavos / 100;
  }

  /**
   * Mesma comparacao do back-end (BigDecimal.compareTo): 280 e 280.00 sao
   * iguais. Compara em centavos para nao depender do ponto flutuante.
   */
  function mesmoValor(a, b) {
    return Math.round(Number(a) * 100) === Math.round(Number(b) * 100);
  }

  /** "R$ 1.500,50", no formato do motivo gravado pelo back-end. */
  function reais(valor) {
    return 'R$ ' + Number(valor).toFixed(2).replace('.', ',')
      .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  /**
   * Motivo da contestacao automatica, identico ao de Solicitacao.informarValorPago.
   * Nao traz o valor do profissional: o cliente le este texto no historico.
   */
  function motivoDivergencia(valorPago) {
    return 'Divergência de valor: o valor informado pelo cliente (' + reais(valorPago) +
           ') não confere com o registrado pelo profissional.';
  }

  function parametroPagina(pagina) {
    return pagina ? '?pagina=' + encodeURIComponent(pagina) : '';
  }

  /** Executa a versao de demonstracao dentro de uma Promise, para a assinatura nao mudar. */
  function demo(fn) {
    try { return Promise.resolve(fn()); }
    catch (e) { return Promise.reject(e); }
  }

  /* ------------------------------------------------------------ superficie */

  var Api = {

    iniciar: iniciar,
    get modo() { return modo; },
    emDemonstracao: emDemonstracao,
    aoDefinirModo: function (fn) { ouvintesDeModo.push(fn); if (modo) fn(modo); },

    sessao: function () {
      if (emDemonstracao()) return demo(function () { return global.ObrixDemo.sessao(); });
      return requisitar('/auth/sessao');
    },

    login: function (email, senha) {
      if (emDemonstracao()) return demo(function () { return global.ObrixDemo.login(email, senha); });
      return requisitar('/auth/login', { method: 'POST', corpo: { email: email, senha: senha } });
    },

    sair: function () {
      if (emDemonstracao()) return demo(function () { return global.ObrixDemo.sair(); });
      return requisitar('/auth/sair', { method: 'POST' });
    },

    cadastrarCliente: function (dados) {
      if (emDemonstracao()) return demo(function () { return global.ObrixDemo.cadastrarCliente(dados); });
      return requisitar('/cadastro/cliente', { method: 'POST', corpo: dados })
        .then(function (sessao) {
          // Cadastro nao autentica: o login entra logo em seguida.
          return Api.login(dados.email, dados.senha).then(function () { return sessao; });
        });
    },

    cadastrarPrestador: function (dados) {
      if (emDemonstracao()) return demo(function () { return global.ObrixDemo.cadastrarPrestador(dados); });
      return requisitar('/cadastro/prestador', { method: 'POST', corpo: dados })
        .then(function (sessao) {
          return Api.login(dados.email, dados.senha).then(function () { return sessao; });
        });
    },

    catalogo: function () {
      if (emDemonstracao()) return demo(function () { return global.ObrixDemo.catalogo(); });
      return requisitar('/catalogo');
    },

    /**
     * Regras que aparecem nos textos e na previa da comissao:
     * { percentualComissao, prazoConfirmacaoDias }. Vem do /catalogo (ou da
     * demonstracao, com os mesmos padroes do servidor).
     */
    regras: function () {
      return Api.catalogo().then(function (c) {
        return { percentualComissao: c.percentualComissao, prazoConfirmacaoDias: c.prazoConfirmacaoDias };
      });
    },

    calcularComissao: calcularComissao,
    mesmoValor: mesmoValor,
    motivoDivergencia: motivoDivergencia,
    reais: reais,

    /** Devolve uma pagina: { itens, pagina, tamanho, total, temMais }. */
    buscarPrestadores: function (filtro) {
      if (emDemonstracao()) {
        return demo(function () { return paginaUnica(global.ObrixDemo.buscarPrestadores(filtro)); });
      }
      var q = '?categoriaId=' + encodeURIComponent(filtro.categoriaId);
      if (filtro.regiaoId) q += '&regiaoId=' + encodeURIComponent(filtro.regiaoId);
      return requisitar('/prestadores/busca' + q);
    },

    perfilPublico: function (id) {
      if (emDemonstracao()) return demo(function () { return global.ObrixDemo.perfilPublico(id); });
      return requisitar('/prestadores/' + encodeURIComponent(id) + '/publico');
    },

    criarSolicitacao: function (dados) {
      if (emDemonstracao()) return demo(function () { return global.ObrixDemo.criarSolicitacao(dados); });
      return requisitar('/solicitacoes', { method: 'POST', corpo: dados });
    },

    /**
     * Devolve uma pagina: { itens, pagina, tamanho, total, temMais }.
     * @param {number} [pagina] comeca em 0
     */
    minhasSolicitacoes: function (pagina) {
      if (emDemonstracao()) {
        return demo(function () {
          return pagina ? paginaUnica([]) : paginaUnica(global.ObrixDemo.minhasSolicitacoes());
        });
      }
      return requisitar('/solicitacoes' + parametroPagina(pagina));
    },

    solicitacao: function (id) {
      if (emDemonstracao()) return demo(function () { return global.ObrixDemo.solicitacao(id); });
      return requisitar('/solicitacoes/' + encodeURIComponent(id));
    },

    /**
     * Transicao de estado. O nome da acao e o proprio sub-recurso no back-end:
     * POST /solicitacoes/{id}/confirmar, /contestar, /aceitar, e assim por diante.
     * Confirmar exige { valorPago }: igual ao valor final conclui; diferente
     * devolve a solicitacao CONTESTADA, sem cobranca.
     */
    acao: function (id, nome, corpo) {
      if (emDemonstracao()) return demo(function () { return global.ObrixDemo.acao(id, nome, corpo); });
      return requisitar('/solicitacoes/' + encodeURIComponent(id) + '/' + nome,
                        { method: 'POST', corpo: corpo || {} });
    },

    /**
     * Devolve { pagina: { itens, ... }, totalComissao, totalServicos }.
     * @param {number} [pagina] comeca em 0
     */
    extrato: function (pagina) {
      if (emDemonstracao()) {
        return demo(function () {
          var e = global.ObrixDemo.extrato();
          return { pagina: paginaUnica(pagina ? [] : e.itens), totalComissao: e.totalComissao,
                   totalServicos: e.totalServicos };
        });
      }
      return requisitar('/solicitacoes/extrato' + parametroPagina(pagina));
    },

    /**
     * Avisos de quem esta logado. Devolve uma pagina: { itens, ... }.
     * @param {number} [pagina] comeca em 0
     */
    notificacoes: function (pagina) {
      if (emDemonstracao()) {
        return demo(function () { return paginaUnica(pagina ? [] : global.ObrixDemo.notificacoes()); });
      }
      return requisitar('/notificacoes' + parametroPagina(pagina));
    },

    /** Devolve { total }. */
    totalNaoLidas: function () {
      if (emDemonstracao()) return demo(function () { return global.ObrixDemo.totalNaoLidas(); });
      return requisitar('/notificacoes/nao-lidas/total');
    },

    marcarNotificacaoLida: function (id) {
      if (emDemonstracao()) return demo(function () { return global.ObrixDemo.marcarNotificacaoLida(id); });
      return requisitar('/notificacoes/' + encodeURIComponent(id) + '/lida', { method: 'POST' });
    },

    marcarTodasLidas: function () {
      if (emDemonstracao()) return demo(function () { return global.ObrixDemo.marcarTodasLidas(); });
      return requisitar('/notificacoes/todas-lidas', { method: 'POST' });
    },

    conta: function () {
      if (emDemonstracao()) return demo(function () { return global.ObrixDemo.conta(); });
      return requisitar('/conta');
    },

    atualizarConta: function (dados) {
      if (emDemonstracao()) return demo(function () { return global.ObrixDemo.atualizarConta(dados); });
      return requisitar('/conta', { method: 'PUT', corpo: dados });
    },

    /** Codigo SENHA_INCORRETA quando a senha atual nao confere. */
    alterarSenha: function (senhaAtual, novaSenha) {
      if (emDemonstracao()) {
        return demo(function () { return global.ObrixDemo.alterarSenha(senhaAtual, novaSenha); });
      }
      return requisitar('/conta/senha',
                        { method: 'POST', corpo: { senhaAtual: senhaAtual, novaSenha: novaSenha } });
    },

    /** O back-end encerra a sessao ao desativar; entrar de novo reativa a conta. */
    desativarConta: function () {
      if (emDemonstracao()) return demo(function () { return global.ObrixDemo.sair(); });
      return requisitar('/conta/desativar', { method: 'POST' });
    },

    /** O back-end encerra a sessao ao registrar a exclusao. */
    excluirConta: function () {
      if (emDemonstracao()) return demo(function () { return global.ObrixDemo.sair(); });
      return requisitar('/conta/excluir', { method: 'POST' });
    },

    reiniciarDemonstracao: function () {
      if (global.ObrixDemo) global.ObrixDemo.reiniciar();
    }
  };

  global.Api = Api;

})(window);
