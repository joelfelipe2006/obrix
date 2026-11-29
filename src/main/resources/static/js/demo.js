/* ==========================================================================
   Obrix — modo demonstracao
   ==========================================================================
   Implementa a mesma superficie da API do back-end, mas resolvendo tudo no
   navegador. Serve para abrir o front-end sem servidor nenhum — e para provar
   que a camada de dados esta isolada do resto do codigo: nenhuma tela sabe
   se a resposta veio daqui ou do Spring Boot.

   As regras replicadas abaixo sao as mesmas de SolicitacaoService.java.
   ========================================================================== */
(function (global) {
  'use strict';

  // v2: textos acentuados e notificacoes. Estados salvos antes sao descartados.
  var CHAVE = 'obrix.demo.v2';
  // Mesmos padroes do servidor: obrix.comissao.percentual e obrix.confirmacao.prazo-dias.
  var PERCENTUAL_COMISSAO = 10;
  var PRAZO_CONFIRMACAO_DIAS = 7;

  /* As transicoes permitidas. Mesmo mapa da entidade Solicitacao. */
  var TRANSICOES = {
    SOLICITADA:             ['ACEITA', 'RECUSADA', 'CANCELADA'],
    ACEITA:                 ['EM_EXECUCAO', 'CANCELADA'],
    EM_EXECUCAO:            ['AGUARDANDO_CONFIRMACAO'],
    AGUARDANDO_CONFIRMACAO: ['CONCLUIDA', 'CONTESTADA'],
    CONTESTADA:             ['AGUARDANDO_CONFIRMACAO'],
    RECUSADA: [], CANCELADA: [], CONCLUIDA: []
  };

  var ROTULOS = {
    SOLICITADA: 'Solicitada', ACEITA: 'Aceita', RECUSADA: 'Recusada',
    EM_EXECUCAO: 'Em execução', AGUARDANDO_CONFIRMACAO: 'Aguardando confirmação',
    CONTESTADA: 'Contestada', CONCLUIDA: 'Concluída', CANCELADA: 'Cancelada'
  };

  /* Mesmos avisos do SolicitacaoService: sem o nome da outra parte. */
  var AVISOS = {
    criar: 'Você recebeu uma nova solicitação.',
    aceitar: 'O profissional aceitou a sua solicitação. Os contatos foram liberados.',
    iniciar: 'O serviço foi iniciado.',
    concluir: 'O profissional registrou a conclusão. Confirme ou conteste em até ' +
              PRAZO_CONFIRMACAO_DIAS + ' dias.',
    concluido: 'Serviço concluído. Você já pode avaliar o profissional.',
    recusar: function (motivo) { return 'Sua solicitação foi recusada. Motivo: ' + motivo; },
    cancelar: function (motivo) { return 'A solicitação foi cancelada. Motivo: ' + motivo; },
    contestar: function (motivo) {
      return 'O cliente contestou a conclusão. Nenhuma cobrança foi gerada. Motivo: ' + motivo;
    },
    divergencia: function (motivo) {
      return motivo + ' Nenhuma cobrança foi gerada. Revise e registre a conclusão de novo.';
    },
    comissao: function (valor) {
      return 'Serviço confirmado. Comissão de ' + global.Api.reais(valor) + ' registrada.';
    },
    avaliar: function (nota) {
      return 'Você recebeu uma nova avaliação: ' + nota + (nota === 1 ? ' estrela.' : ' estrelas.');
    }
  };
  var TAMANHO_MAXIMO_AVISO = 300;

  /* Recebe o estado, em vez de usar ler(), porque tambem roda ao montar o estado inicial. */
  function notificar(estado, usuarioId, s, texto) {
    var nomeCategoria = estado.categorias.filter(function (c) { return c.id === s.categoriaId; })[0].nome;
    var mensagem = nomeCategoria + ': ' + texto;
    if (mensagem.length > TAMANHO_MAXIMO_AVISO) {
      mensagem = mensagem.slice(0, TAMANHO_MAXIMO_AVISO - 1) + '…';
    }
    estado.notificacoes.push({
      id: proximoId(estado.notificacoes), usuarioId: usuarioId,
      mensagem: mensagem, dataHora: dataHora(new Date()), lida: false
    });
  }

  /* ---------------------------------------------------------------- estado */

  var memoria = null;

  function guardar(estado) {
    memoria = estado;
    try { sessionStorage.setItem(CHAVE, JSON.stringify(estado)); } catch (e) { /* sem storage: segue em memoria */ }
  }

  function ler() {
    if (memoria) return memoria;
    try {
      var bruto = sessionStorage.getItem(CHAVE);
      if (bruto) { memoria = JSON.parse(bruto); return memoria; }
    } catch (e) { /* ignora */ }
    memoria = criarEstadoInicial();
    guardar(memoria);
    return memoria;
  }

  function salvar() { guardar(memoria); }

  /* ------------------------------------------------------------ utilitarios */

  function hoje(offsetDias) {
    var d = new Date();
    d.setDate(d.getDate() + (offsetDias || 0));
    return d;
  }

  function dataHora(d) {
    var p = function (n) { return String(n).padStart(2, '0'); };
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() +
           ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function data(d) {
    var p = function (n) { return String(n).padStart(2, '0'); };
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear();
  }

  function erro(codigo, mensagem) {
    var e = new Error(mensagem);
    e.codigo = codigo;
    e.mensagem = mensagem;
    return e;
  }

  function proximoId(lista) {
    return lista.reduce(function (maior, item) { return Math.max(maior, item.id); }, 0) + 1;
  }

  /* --------------------------------------------------------- estado inicial */

  function criarEstadoInicial() {
    var categorias = [
      { id: 1, nome: 'Elétrica' },      { id: 2, nome: 'Hidráulica' },
      { id: 3, nome: 'Pintura' },       { id: 4, nome: 'Alvenaria' },
      { id: 5, nome: 'Limpeza' },       { id: 6, nome: 'Jardinagem' },
      { id: 7, nome: 'Marcenaria' },    { id: 8, nome: 'Refrigeração' }
    ];

    var regioes = [
      { id: 1, cidade: 'Goiânia', bairro: 'Setor Sul' },
      { id: 2, cidade: 'Goiânia', bairro: 'Setor Bueno' },
      { id: 3, cidade: 'Goiânia', bairro: 'Setor Oeste' },
      { id: 4, cidade: 'Goiânia', bairro: 'Setor Marista' },
      { id: 5, cidade: 'Goiânia', bairro: 'Jardim América' },
      { id: 6, cidade: 'Goiânia', bairro: 'Setor Campinas' },
      { id: 7, cidade: 'Aparecida de Goiânia', bairro: 'Centro' }
    ];

    var usuarios = [
      { id: 1, perfil: 'CLIENTE', nome: 'Ana Carolina Souza', email: 'ana@exemplo.com',
        telefone: '(62) 98111-4512', senha: 'obrix123',
        endereco: { cep: '74080-010', logradouro: 'Rua 84', numero: '120',
                    bairro: 'Setor Sul', cidade: 'Goiânia', estado: 'GO' } },

      { id: 2, perfil: 'PRESTADOR', nome: 'Carlos Mendes', email: 'carlos@exemplo.com',
        telefone: '(62) 98222-1180', senha: 'obrix123', cpf: '12345678901',
        descricaoProfissional: 'Eletricista com 12 anos de experiência em instalações residenciais.',
        categoriaIds: [1], regiaoIds: [1, 2] },

      { id: 3, perfil: 'PRESTADOR', nome: 'Rita Alves', email: 'rita@exemplo.com',
        telefone: '(62) 98333-2244', senha: 'obrix123', cpf: '23456789012',
        descricaoProfissional: 'Pintora residencial. Trabalho limpo e prazo combinado.',
        categoriaIds: [3], regiaoIds: [1, 2] },

      { id: 4, perfil: 'PRESTADOR', nome: 'João Ferreira', email: 'joao@exemplo.com',
        telefone: '(62) 98444-7788', senha: 'obrix123', cpf: '34567890123',
        descricaoProfissional: 'Jardinagem, poda e manutenção de áreas verdes.',
        categoriaIds: [6], regiaoIds: [1, 5] },

      { id: 5, perfil: 'PRESTADOR', nome: 'Marcos Pereira', email: 'marcos@exemplo.com',
        telefone: '(62) 98555-9090', senha: 'obrix123', cpf: '45678901234',
        descricaoProfissional: 'Encanador. Vazamentos, caixa d’água e instalações.',
        categoriaIds: [2], regiaoIds: [1] },

      { id: 6, perfil: 'PRESTADOR', nome: 'Beatriz Lima', email: 'beatriz@exemplo.com',
        telefone: '(62) 98666-3131', senha: 'obrix123', cpf: '56789012345',
        descricaoProfissional: 'Eletricista recém-cadastrada na plataforma.',
        categoriaIds: [1], regiaoIds: [1] }
    ];

    var estado = {
      categorias: categorias,
      regioes: regioes,
      usuarios: usuarios,
      solicitacoes: [],
      avaliacoes: [],
      cobrancas: [],
      notificacoes: [],
      sessao: null
    };

    semear(estado);
    return estado;
  }

  /* Os mesmos cinco servicos dos mockups, um por status do ciclo. */
  function semear(estado) {
    var endereco = estado.usuarios[0].endereco;

    function nova(prestadorId, categoriaId, descricao, diasDesejados) {
      var s = {
        id: proximoId(estado.solicitacoes),
        clienteId: 1, prestadorId: prestadorId, categoriaId: categoriaId, regiaoId: 1,
        descricao: descricao,
        dataDesejada: data(hoje(diasDesejados)),
        dataCriacao: dataHora(hoje(-1)),
        status: 'SOLICITADA',
        valorFinal: null, valorConfirmadoCliente: null, motivo: null,
        dataRegistroConclusao: null, confirmacaoAutomatica: false,
        enderecoExecucao: endereco,
        historico: [{ statusAnterior: null, statusNovo: 'SOLICITADA',
                      dataHora: dataHora(hoje(-1)), motivo: null, autor: 'CLIENTE' }]
      };
      estado.solicitacoes.push(s);
      notificar(estado, s.prestadorId, s, AVISOS.criar);
      return s;
    }

    var AVISOS_AO_CLIENTE = {
      ACEITA: AVISOS.aceitar, EM_EXECUCAO: AVISOS.iniciar, AGUARDANDO_CONFIRMACAO: AVISOS.concluir
    };

    function mover(s, novo, motivo, autor) {
      s.historico.push({ statusAnterior: s.status, statusNovo: novo,
                         dataHora: dataHora(new Date()), motivo: motivo || null, autor: autor });
      s.status = novo;
      s.motivo = motivo || null;
      if (AVISOS_AO_CLIENTE[novo]) notificar(estado, s.clienteId, s, AVISOS_AO_CLIENTE[novo]);
    }

    // 1. Aguardando confirmacao — o caso dos mockups: R$ 280,00.
    var chuveiro = nova(2, 1, 'Instalação de chuveiro elétrico 220v no banheiro social.', 2);
    mover(chuveiro, 'ACEITA', null, 'PRESTADOR');
    mover(chuveiro, 'EM_EXECUCAO', null, 'PRESTADOR');
    chuveiro.valorFinal = 280;
    chuveiro.dataRegistroConclusao = dataHora(new Date());
    mover(chuveiro, 'AGUARDANDO_CONFIRMACAO', null, 'PRESTADOR');

    // 2. Em execucao.
    var pintura = nova(3, 3, 'Pintura da sala e do corredor, tinta já comprada.', 5);
    mover(pintura, 'ACEITA', null, 'PRESTADOR');
    mover(pintura, 'EM_EXECUCAO', null, 'PRESTADOR');

    // 3. Concluida e avaliada — gerou cobranca de 10%.
    var tomadas = nova(2, 1, 'Troca de quatro tomadas da cozinha.', -10);
    mover(tomadas, 'ACEITA', null, 'PRESTADOR');
    mover(tomadas, 'EM_EXECUCAO', null, 'PRESTADOR');
    tomadas.valorFinal = 150;
    tomadas.dataRegistroConclusao = dataHora(hoje(-8));
    mover(tomadas, 'AGUARDANDO_CONFIRMACAO', null, 'PRESTADOR');
    tomadas.valorConfirmadoCliente = 150;
    mover(tomadas, 'CONCLUIDA', null, 'CLIENTE');
    estado.cobrancas.push(criarCobranca(estado, tomadas));
    notificar(estado, tomadas.prestadorId, tomadas, AVISOS.comissao(estado.cobrancas[0].valorComissao));
    notificar(estado, tomadas.clienteId, tomadas, AVISOS.concluido);
    notificar(estado, tomadas.prestadorId, tomadas, AVISOS.avaliar(5));
    estado.avaliacoes.push({ id: 1, solicitacaoId: tomadas.id, nota: 5,
      comentario: 'Pontual, explicou tudo e deixou limpo.', dataHora: dataHora(hoje(-8)) });

    // 4. Solicitada — aguardando resposta do profissional.
    nova(4, 6, 'Poda de duas árvores no quintal dos fundos.', 7);

    // 5. Contestada — nenhuma cobranca foi gerada.
    var torneira = nova(5, 2, 'Conserto de vazamento na torneira da pia.', -3);
    mover(torneira, 'ACEITA', null, 'PRESTADOR');
    mover(torneira, 'EM_EXECUCAO', null, 'PRESTADOR');
    torneira.valorFinal = 190;
    torneira.dataRegistroConclusao = dataHora(hoje(-2));
    mover(torneira, 'AGUARDANDO_CONFIRMACAO', null, 'PRESTADOR');
    mover(torneira, 'CONTESTADA', 'A torneira voltou a pingar no dia seguinte.', 'CLIENTE');
    notificar(estado, torneira.prestadorId, torneira, AVISOS.contestar(torneira.motivo));
  }

  function criarCobranca(estado, s) {
    return {
      id: proximoId(estado.cobrancas),
      solicitacaoId: s.id,
      valorServico: s.valorFinal,
      percentualComissao: PERCENTUAL_COMISSAO,
      // Mesma conta do back-end (centavos, HALF_UP), definida uma vez no api.js.
      valorComissao: global.Api.calcularComissao(s.valorFinal, PERCENTUAL_COMISSAO),
      dataGeracao: dataHora(new Date())
    };
  }

  /* --------------------------------------------------------------- consultas */

  function usuario(id) {
    return ler().usuarios.filter(function (u) { return u.id === id; })[0];
  }

  function categoria(id) {
    return ler().categorias.filter(function (c) { return c.id === id; })[0];
  }

  function regiao(id) {
    return ler().regioes.filter(function (r) { return r.id === id; })[0];
  }

  function avaliacoesDoPrestador(prestadorId) {
    var e = ler();
    return e.avaliacoes.filter(function (a) {
      var s = e.solicitacoes.filter(function (x) { return x.id === a.solicitacaoId; })[0];
      return s && s.prestadorId === prestadorId;
    });
  }

  function notaMedia(prestadorId) {
    var notas = avaliacoesDoPrestador(prestadorId).map(function (a) { return a.nota; });
    if (!notas.length) return 0;
    var soma = notas.reduce(function (a, b) { return a + b; }, 0);
    return Math.round((soma / notas.length) * 100) / 100;
  }

  function foiContestada(s) {
    return s.historico.some(function (h) { return h.statusNovo === 'CONTESTADA'; });
  }

  function prazoConfirmacao(s) {
    if (!s.dataRegistroConclusao || foiContestada(s)) return null;
    var partes = s.dataRegistroConclusao.split(' ')[0].split('/');
    var d = new Date(Number(partes[2]), Number(partes[1]) - 1, Number(partes[0]));
    d.setDate(d.getDate() + PRAZO_CONFIRMACAO_DIAS);
    return data(d);
  }

  /* Mesma lista de acoes do SolicitacaoMapper do back-end. */
  function acoes(s, ehCliente) {
    switch (s.status) {
      case 'SOLICITADA':
        return ehCliente ? ['cancelar'] : ['aceitar', 'recusar'];
      case 'ACEITA':
        return ehCliente ? ['cancelar'] : ['iniciar', 'cancelar'];
      case 'EM_EXECUCAO':
        return ehCliente ? [] : ['concluir'];
      case 'AGUARDANDO_CONFIRMACAO':
        return ehCliente ? ['confirmar', 'contestar'] : [];
      case 'CONTESTADA':
        return ehCliente ? [] : ['concluir'];
      case 'CONCLUIDA':
        return ehCliente && !temAvaliacao(s.id) ? ['avaliar'] : [];
      default:
        return [];
    }
  }

  function temAvaliacao(solicitacaoId) {
    return ler().avaliacoes.some(function (a) { return a.solicitacaoId === solicitacaoId; });
  }

  function paraResposta(s, usuarioQueVe) {
    var e = ler();
    var ehCliente = s.clienteId === usuarioQueVe;
    var cli = usuario(s.clienteId);
    var pre = usuario(s.prestadorId);
    var contatoLiberado = ['SOLICITADA', 'RECUSADA', 'CANCELADA'].indexOf(s.status) === -1;
    var cob = e.cobrancas.filter(function (c) { return c.solicitacaoId === s.id; })[0] || null;
    var ava = e.avaliacoes.filter(function (a) { return a.solicitacaoId === s.id; })[0] || null;
    var end = s.enderecoExecucao;
    var valoresVisiveis = !ehCliente || s.status === 'CONCLUIDA';

    return {
      id: s.id,
      descricao: s.descricao,
      categoria: categoria(s.categoriaId).nome,
      regiao: regiao(s.regiaoId).bairro + ' - ' + regiao(s.regiaoId).cidade,
      status: s.status,
      statusRotulo: ROTULOS[s.status],
      dataDesejada: s.dataDesejada,
      dataCriacao: s.dataCriacao,
      // Confirmacao as cegas, como no SolicitacaoMapper: o cliente so ve os
      // valores depois de concluida.
      valorFinal: valoresVisiveis ? s.valorFinal : null,
      // Estados salvos antes desta regra nao tem o campo.
      valorConfirmadoCliente: valoresVisiveis && s.valorConfirmadoCliente != null
        ? s.valorConfirmadoCliente : null,
      motivo: s.motivo,
      dataRegistroConclusao: s.dataRegistroConclusao,
      prazoConfirmacao: prazoConfirmacao(s),
      confirmacaoAutomatica: s.confirmacaoAutomatica,
      foiContestada: foiContestada(s),
      podeSerCancelada: s.status === 'SOLICITADA' || s.status === 'ACEITA',
      enderecoExecucao: end ? (end.logradouro + ', ' + end.numero + ' - ' + end.bairro +
                               ', ' + end.cidade + '/' + end.estado) : null,
      cliente: contatoLiberado
        ? { nome: cli.nome, telefone: cli.telefone, email: cli.email }
        : null,
      prestador: contatoLiberado
        ? { nome: pre.nome, telefone: pre.telefone, email: pre.email }
        : { nome: pre.nome, telefone: null, email: null },
      cobranca: cob ? {
        id: cob.id, valorServico: cob.valorServico,
        percentualComissao: cob.percentualComissao,
        valorComissao: cob.valorComissao, dataGeracao: cob.dataGeracao
      } : null,
      notaAvaliacao: ava ? ava.nota : null,
      historico: s.historico.slice(),
      acoesDisponiveis: acoes(s, ehCliente)
    };
  }

  function exigirSessao() {
    var e = ler();
    if (!e.sessao) throw erro('NAO_AUTENTICADO', 'Faça login para continuar.');
    return e.sessao;
  }

  function buscarSolicitacao(id) {
    var s = ler().solicitacoes.filter(function (x) { return x.id === Number(id); })[0];
    if (!s) throw erro('NAO_ENCONTRADO', 'Solicitação não encontrada.');
    return s;
  }

  /* Mesmo texto da TransicaoInvalidaException do back-end. */
  function transicaoInvalida(de, para) {
    return erro('TRANSICAO_INVALIDA',
      (de === para
        ? 'Este serviço já está como "' + ROTULOS[de] + '".'
        : 'Este serviço está como "' + ROTULOS[de] + '" e não pode passar para "' + ROTULOS[para] + '".') +
      ' Atualize a página para ver as ações disponíveis.');
  }

  function mover(s, novo, motivo, autor) {
    if ((TRANSICOES[s.status] || []).indexOf(novo) === -1) {
      throw transicaoInvalida(s.status, novo);
    }
    s.historico.push({ statusAnterior: s.status, statusNovo: novo,
                       dataHora: dataHora(new Date()), motivo: motivo || null, autor: autor });
    s.status = novo;
    s.motivo = motivo || null;
  }

  function exigirMotivo(motivo) {
    if (!motivo || !String(motivo).trim()) {
      throw erro('MOTIVO_OBRIGATORIO', 'Informe o motivo.');
    }
  }

  /* ------------------------------------------------------- superficie da API */

  var Demo = {

    modo: 'demonstracao',

    sessao: function () {
      return ler().sessao;
    },

    login: function (email, senha) {
      var e = ler();
      var u = e.usuarios.filter(function (x) {
        return x.email.toLowerCase() === String(email).toLowerCase();
      })[0];
      // Resposta generica: nao revela se o e-mail existe.
      if (!u || u.senha !== senha) {
        throw erro('CREDENCIAIS_INVALIDAS', 'E-mail ou senha incorretos.');
      }
      e.sessao = { id: u.id, nome: u.nome, email: u.email, perfil: u.perfil };
      salvar();
      return e.sessao;
    },

    sair: function () {
      ler().sessao = null;
      salvar();
    },

    cadastrarCliente: function (dados) {
      var e = ler();
      if (e.usuarios.some(function (u) { return u.email.toLowerCase() === dados.email.toLowerCase(); })) {
        throw erro('EMAIL_EM_USO', 'Este e-mail já está cadastrado.');
      }
      var novo = {
        id: proximoId(e.usuarios), perfil: 'CLIENTE', nome: dados.nome, email: dados.email,
        telefone: dados.telefone, senha: dados.senha, endereco: dados.endereco
      };
      e.usuarios.push(novo);
      e.sessao = { id: novo.id, nome: novo.nome, email: novo.email, perfil: 'CLIENTE' };
      salvar();
      return e.sessao;
    },

    cadastrarPrestador: function (dados) {
      var e = ler();
      if (e.usuarios.some(function (u) { return u.email.toLowerCase() === dados.email.toLowerCase(); })) {
        throw erro('EMAIL_EM_USO', 'Este e-mail já está cadastrado.');
      }
      if (!dados.categoriaIds || !dados.categoriaIds.length) {
        throw erro('CATEGORIA_OBRIGATORIA', 'Selecione ao menos uma categoria.');
      }
      if (!dados.regiaoIds || !dados.regiaoIds.length) {
        throw erro('REGIAO_OBRIGATORIA', 'Selecione ao menos uma região.');
      }
      var novo = {
        id: proximoId(e.usuarios), perfil: 'PRESTADOR', nome: dados.nome, email: dados.email,
        telefone: dados.telefone, senha: dados.senha, cpf: String(dados.cpf).replace(/\D/g, ''),
        descricaoProfissional: dados.descricaoProfissional,
        categoriaIds: dados.categoriaIds.map(Number),
        regiaoIds: dados.regiaoIds.map(Number)
      };
      e.usuarios.push(novo);
      e.sessao = { id: novo.id, nome: novo.nome, email: novo.email, perfil: 'PRESTADOR' };
      salvar();
      return e.sessao;
    },

    catalogo: function () {
      var e = ler();
      return {
        categorias: e.categorias.map(function (c) { return { id: c.id, nome: c.nome }; }),
        regioes: e.regioes.map(function (r) {
          return { id: r.id, cidade: r.cidade, bairro: r.bairro,
                   descricao: r.bairro + ' - ' + r.cidade };
        }),
        // Os mesmos padroes do servidor (application.yml), no mesmo formato do /catalogo.
        percentualComissao: PERCENTUAL_COMISSAO,
        prazoConfirmacaoDias: PRAZO_CONFIRMACAO_DIAS
      };
    },

    buscarPrestadores: function (filtro) {
      var e = ler();
      var categoriaId = Number(filtro.categoriaId);
      var regiaoId = filtro.regiaoId ? Number(filtro.regiaoId) : null;

      return e.usuarios
        .filter(function (u) {
          if (u.perfil !== 'PRESTADOR') return false;
          if (u.categoriaIds.indexOf(categoriaId) === -1) return false;
          if (regiaoId && u.regiaoIds.indexOf(regiaoId) === -1) return false;
          return true;
        })
        .map(function (u) {
          return {
            id: u.id, nome: u.nome, descricaoProfissional: u.descricaoProfissional,
            notaMedia: notaMedia(u.id),
            quantidadeAvaliacoes: avaliacoesDoPrestador(u.id).length,
            categorias: u.categoriaIds.map(function (id) { return categoria(id).nome; }),
            regioes: u.regiaoIds.map(function (id) {
              return regiao(id).bairro + ' - ' + regiao(id).cidade;
            })
          };
        })
        // Ordenado por nota; quem nao tem avaliacao vai depois, em bloco proprio.
        .sort(function (a, b) {
          if (!a.quantidadeAvaliacoes && b.quantidadeAvaliacoes) return 1;
          if (a.quantidadeAvaliacoes && !b.quantidadeAvaliacoes) return -1;
          return b.notaMedia - a.notaMedia;
        });
    },

    perfilPublico: function (id) {
      var u = usuario(Number(id));
      if (!u || u.perfil !== 'PRESTADOR') throw erro('NAO_ENCONTRADO', 'Profissional não encontrado.');
      var e = ler();
      return {
        id: u.id, nome: u.nome, descricaoProfissional: u.descricaoProfissional,
        notaMedia: notaMedia(u.id),
        quantidadeAvaliacoes: avaliacoesDoPrestador(u.id).length,
        categorias: u.categoriaIds.map(function (cid) { return categoria(cid).nome; }),
        regioes: u.regiaoIds.map(function (rid) {
          return regiao(rid).bairro + ' - ' + regiao(rid).cidade;
        }),
        avaliacoes: avaliacoesDoPrestador(u.id).map(function (a) {
          var s = e.solicitacoes.filter(function (x) { return x.id === a.solicitacaoId; })[0];
          return { nota: a.nota, comentario: a.comentario, dataHora: a.dataHora,
                   servico: s ? categoria(s.categoriaId).nome : '' };
        })
      };
    },

    criarSolicitacao: function (dados) {
      var sessao = exigirSessao();
      if (sessao.perfil !== 'CLIENTE') {
        throw erro('NAO_AUTORIZADO', 'Esta ação é exclusiva de clientes.');
      }
      var e = ler();
      var prestador = usuario(Number(dados.prestadorId));
      var categoriaId = Number(dados.categoriaId);
      var regiaoId = Number(dados.regiaoId);

      // Mesma regra do RF12: categoria e regiao precisam estar entre as atendidas.
      if (prestador.categoriaIds.indexOf(categoriaId) === -1 ||
          prestador.regiaoIds.indexOf(regiaoId) === -1) {
        throw erro('FORA_DE_ATUACAO',
                   'Este profissional não atende essa categoria nessa região.');
      }

      var s = {
        id: proximoId(e.solicitacoes),
        clienteId: sessao.id, prestadorId: prestador.id,
        categoriaId: categoriaId, regiaoId: regiaoId,
        descricao: dados.descricao,
        dataDesejada: dados.dataDesejada,
        dataCriacao: dataHora(new Date()),
        status: 'SOLICITADA',
        valorFinal: null, valorConfirmadoCliente: null, motivo: null,
        dataRegistroConclusao: null, confirmacaoAutomatica: false,
        enderecoExecucao: dados.enderecoExecucao,
        historico: [{ statusAnterior: null, statusNovo: 'SOLICITADA',
                      dataHora: dataHora(new Date()), motivo: null, autor: 'CLIENTE' }]
      };
      e.solicitacoes.push(s);
      notificar(e, s.prestadorId, s, AVISOS.criar);
      salvar();
      return paraResposta(s, sessao.id);
    },

    minhasSolicitacoes: function () {
      var sessao = exigirSessao();
      var campo = sessao.perfil === 'CLIENTE' ? 'clienteId' : 'prestadorId';
      return ler().solicitacoes
        .filter(function (s) { return s[campo] === sessao.id; })
        .slice().reverse()
        .map(function (s) { return paraResposta(s, sessao.id); });
    },

    solicitacao: function (id) {
      var sessao = exigirSessao();
      var s = buscarSolicitacao(id);
      if (s.clienteId !== sessao.id && s.prestadorId !== sessao.id) {
        throw erro('NAO_AUTORIZADO', 'Você não participa desta solicitação.');
      }
      return paraResposta(s, sessao.id);
    },

    acao: function (id, nome, corpo) {
      var sessao = exigirSessao();
      var s = buscarSolicitacao(id);
      var e = ler();
      corpo = corpo || {};

      var ehCliente = s.clienteId === sessao.id;
      var ehPrestador = s.prestadorId === sessao.id;
      if (!ehCliente && !ehPrestador) {
        throw erro('NAO_AUTORIZADO', 'Você não participa desta solicitação.');
      }

      switch (nome) {
        case 'aceitar':
          exigirPrestador(ehPrestador);
          mover(s, 'ACEITA', null, 'PRESTADOR');
          notificar(e, s.clienteId, s, AVISOS.aceitar);
          break;

        case 'recusar':
          exigirPrestador(ehPrestador);
          exigirMotivo(corpo.motivo);
          mover(s, 'RECUSADA', corpo.motivo, 'PRESTADOR');
          notificar(e, s.clienteId, s, AVISOS.recusar(corpo.motivo));
          break;

        case 'iniciar':
          exigirPrestador(ehPrestador);
          mover(s, 'EM_EXECUCAO', null, 'PRESTADOR');
          notificar(e, s.clienteId, s, AVISOS.iniciar);
          break;

        case 'concluir':
          exigirPrestador(ehPrestador);
          if (!corpo.valorFinal || Number(corpo.valorFinal) <= 0) {
            throw erro('VALOR_INVALIDO', 'O valor do serviço deve ser maior que zero.');
          }
          s.valorFinal = Number(corpo.valorFinal);
          s.dataRegistroConclusao = dataHora(new Date());
          mover(s, 'AGUARDANDO_CONFIRMACAO', null, 'PRESTADOR');
          notificar(e, s.clienteId, s, AVISOS.concluir);
          break;

        // O unico ponto que cria cobranca — e so quando o valor pago bate.
        case 'confirmar':
          exigirCliente(ehCliente);
          if (corpo.valorPago === undefined || corpo.valorPago === null || corpo.valorPago === '') {
            throw erro('DADOS_INVALIDOS', 'Informe o valor pago.');
          }
          if (!(Number(corpo.valorPago) > 0)) {
            throw erro('DADOS_INVALIDOS', 'O valor deve ser maior que zero.');
          }
          if (s.status !== 'AGUARDANDO_CONFIRMACAO') {
            throw transicaoInvalida(s.status, 'CONCLUIDA');
          }
          if (!global.Api.mesmoValor(corpo.valorPago, s.valorFinal)) {
            mover(s, 'CONTESTADA', global.Api.motivoDivergencia(corpo.valorPago), 'CLIENTE');
            notificar(e, s.prestadorId, s, AVISOS.divergencia(s.motivo));
            break;
          }
          s.valorConfirmadoCliente = Number(corpo.valorPago);
          mover(s, 'CONCLUIDA', null, 'CLIENTE');
          if (!e.cobrancas.some(function (c) { return c.solicitacaoId === s.id; })) {
            e.cobrancas.push(criarCobranca(e, s));
            notificar(e, s.prestadorId, s, AVISOS.comissao(e.cobrancas[e.cobrancas.length - 1].valorComissao));
            notificar(e, s.clienteId, s, AVISOS.concluido);
          }
          break;

        case 'contestar':
          exigirCliente(ehCliente);
          exigirMotivo(corpo.motivo);
          mover(s, 'CONTESTADA', corpo.motivo, 'CLIENTE');
          notificar(e, s.prestadorId, s, AVISOS.contestar(corpo.motivo));
          break;

        case 'cancelar':
          // Mesma regra do back-end: antes do aceite, o prestador recusa.
          if (!ehCliente && s.status === 'SOLICITADA') {
            throw erro('USE_RECUSAR', 'Antes de aceitar, o profissional não cancela: use Recusar.');
          }
          exigirMotivo(corpo.motivo);
          mover(s, 'CANCELADA', corpo.motivo, ehCliente ? 'CLIENTE' : 'PRESTADOR');
          notificar(e, ehCliente ? s.prestadorId : s.clienteId, s, AVISOS.cancelar(corpo.motivo));
          break;

        case 'avaliar':
          exigirCliente(ehCliente);
          if (s.status !== 'CONCLUIDA') {
            throw erro('AVALIACAO_NAO_LIBERADA',
                       'A avaliação só é liberada após a confirmação da conclusão.');
          }
          if (temAvaliacao(s.id)) {
            throw erro('AVALIACAO_DUPLICADA', 'Este serviço já foi avaliado.');
          }
          if (!(corpo.nota >= 1 && corpo.nota <= 5)) {
            throw erro('NOTA_INVALIDA', 'A nota deve estar entre 1 e 5.');
          }
          e.avaliacoes.push({ id: proximoId(e.avaliacoes), solicitacaoId: s.id,
                              nota: Number(corpo.nota), comentario: corpo.comentario || '',
                              dataHora: dataHora(new Date()) });
          notificar(e, s.prestadorId, s, AVISOS.avaliar(Number(corpo.nota)));
          break;

        default:
          throw erro('ACAO_DESCONHECIDA', 'Ação não reconhecida: ' + nome);
      }

      salvar();
      return paraResposta(s, sessao.id);
    },

    extrato: function () {
      var sessao = exigirSessao();
      if (sessao.perfil !== 'PRESTADOR') {
        throw erro('NAO_AUTORIZADO', 'Esta ação é exclusiva de profissionais.');
      }
      var e = ler();
      var itens = e.cobrancas
        .map(function (c) {
          var s = e.solicitacoes.filter(function (x) { return x.id === c.solicitacaoId; })[0];
          if (!s || s.prestadorId !== sessao.id) return null;
          return {
            solicitacaoId: s.id,
            servico: categoria(s.categoriaId).nome,
            cliente: usuario(s.clienteId).nome,
            data: c.dataGeracao.split(' ')[0],
            valorServico: c.valorServico,
            valorComissao: c.valorComissao
          };
        })
        .filter(Boolean);

      return {
        itens: itens,
        totalComissao: itens.reduce(function (t, i) { return t + i.valorComissao; }, 0),
        totalServicos: itens.reduce(function (t, i) { return t + i.valorServico; }, 0)
      };
    },

    notificacoes: function () {
      return minhasNotificacoes().reverse().map(function (n) {
        return { id: n.id, mensagem: n.mensagem, dataHora: n.dataHora, lida: n.lida };
      });
    },

    totalNaoLidas: function () {
      return { total: minhasNotificacoes().filter(function (n) { return !n.lida; }).length };
    },

    marcarNotificacaoLida: function (id) {
      var sessao = exigirSessao();
      var n = ler().notificacoes.filter(function (x) { return x.id === Number(id); })[0];
      if (!n) throw erro('NAO_ENCONTRADO', 'Registro não encontrado: Notificação ' + id + '.');
      if (n.usuarioId !== sessao.id) {
        throw erro('NAO_AUTORIZADO', 'Esta notificação é de outra pessoa.');
      }
      n.lida = true;
      salvar();
      return null;
    },

    marcarTodasLidas: function () {
      minhasNotificacoes().forEach(function (n) { n.lida = true; });
      salvar();
      return null;
    },

    conta: function () {
      var sessao = exigirSessao();
      var u = usuario(sessao.id);
      return {
        id: u.id, nome: u.nome, email: u.email, telefone: u.telefone, perfil: u.perfil,
        status: 'ATIVA', emailVerificado: true,
        cpfMascarado: u.cpf ? '***.***.***-' + u.cpf.slice(-2) : null,
        descricaoProfissional: u.descricaoProfissional || null,
        categoriaIds: u.categoriaIds || [], regiaoIds: u.regiaoIds || [],
        endereco: u.endereco || null, termosVersao: '1.0'
      };
    },

    atualizarConta: function (dados) {
      var sessao = exigirSessao();
      var u = usuario(sessao.id);
      u.nome = dados.nome;
      u.telefone = dados.telefone;
      if (u.perfil === 'PRESTADOR') {
        if (!dados.categoriaIds || !dados.categoriaIds.length) {
          throw erro('CATEGORIA_OBRIGATORIA', 'Mantenha ao menos uma categoria.');
        }
        if (!dados.regiaoIds || !dados.regiaoIds.length) {
          throw erro('REGIAO_OBRIGATORIA', 'Mantenha ao menos uma região.');
        }
        u.descricaoProfissional = dados.descricaoProfissional;
        u.categoriaIds = dados.categoriaIds.map(Number);
        u.regiaoIds = dados.regiaoIds.map(Number);
      } else if (dados.endereco) {
        u.endereco = dados.endereco;
      }
      sessao.nome = u.nome;
      salvar();
      return Demo.conta();
    },

    alterarSenha: function (senhaAtual, novaSenha) {
      var u = usuario(exigirSessao().id);
      if (u.senha !== senhaAtual) throw erro('SENHA_INCORRETA', 'A senha atual não confere.');
      u.senha = novaSenha;
      salvar();
      return null;
    },

    reiniciar: function () {
      memoria = criarEstadoInicial();
      guardar(memoria);
    }
  };

  /* Da mais antiga para a mais nova, so as de quem esta logado. */
  function minhasNotificacoes() {
    var sessao = exigirSessao();
    return ler().notificacoes.filter(function (n) { return n.usuarioId === sessao.id; });
  }

  function exigirCliente(ok) {
    if (!ok) throw erro('NAO_AUTORIZADO', 'Esta ação é exclusiva do cliente dono da solicitação.');
  }

  function exigirPrestador(ok) {
    if (!ok) throw erro('NAO_AUTORIZADO', 'Esta ação é exclusiva do profissional destinatário.');
  }

  global.ObrixDemo = Demo;

})(window);
