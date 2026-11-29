'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { criarJanela, resposta } = require('./ambiente');
const { criarPagina, promessas } = require('./dom');

/* ------------------------------------------------------------- api.js */

test('api.js usa as quatro rotas de notificacoes, com pagina so quando preciso', async () => {
  const janela = criarJanela({
    fetch: (url) => (url.endsWith('/notificacoes/nao-lidas/total') ? resposta(200, { total: 2 }) : resposta(204)),
  });
  await janela.Api.iniciar();

  await janela.Api.notificacoes(0);
  await janela.Api.notificacoes(1);
  const total = await janela.Api.totalNaoLidas();
  await janela.Api.marcarNotificacaoLida(7);
  await janela.Api.marcarTodasLidas();

  assert.equal(total.total, 2);
  const chamadas = janela.chamadas.filter((c) => !c.url.endsWith('/auth/sessao'));
  assert.deepEqual(chamadas.map((c) => `${c.metodo} ${c.url}`), [
    'GET /api/v1/notificacoes',
    'GET /api/v1/notificacoes?pagina=1',
    'GET /api/v1/notificacoes/nao-lidas/total',
    'POST /api/v1/notificacoes/7/lida',
    'POST /api/v1/notificacoes/todas-lidas',
  ]);
});

/* ------------------------------------------------------------ demo.js */

function demo(email) {
  const janela = criarJanela({ protocolo: 'file:', scripts: ['api.js', 'demo.js'] });
  janela.ObrixDemo.reiniciar();
  janela.ObrixDemo.login(email, 'obrix123');
  return janela.ObrixDemo;
}

function trocarPara(d, email) {
  d.sair();
  d.login(email, 'obrix123');
}

test('demonstracao: cada um ve so os seus avisos, do mais novo para o mais antigo', () => {
  const d = demo('carlos@exemplo.com');
  const doCarlos = Array.from(d.notificacoes());
  assert.equal(doCarlos[0].mensagem, 'Elétrica: Você recebeu uma nova avaliação: 5 estrelas.');
  assert.equal(doCarlos.at(-1).mensagem, 'Elétrica: Você recebeu uma nova solicitação.');
  assert.ok(doCarlos.some((n) => n.mensagem === 'Elétrica: Serviço confirmado. Comissão de R$ 15,00 registrada.'));
  assert.equal(d.totalNaoLidas().total, doCarlos.length);

  trocarPara(d, 'ana@exemplo.com');
  const idsDoCarlos = doCarlos.map((n) => n.id);
  assert.ok(d.notificacoes().every((n) => !idsDoCarlos.includes(n.id)));
});

test('demonstracao: uma acao avisa a outra parte', () => {
  const d = demo('ana@exemplo.com');
  const s = d.minhasSolicitacoes().find((x) => x.status === 'AGUARDANDO_CONFIRMACAO');
  d.acao(s.id, 'confirmar', { valorPago: 300 });

  trocarPara(d, 'carlos@exemplo.com');

  assert.match(d.notificacoes()[0].mensagem, /^Elétrica: Divergência de valor: .*R\$ 300,00.*Revise e registre/);
});

test('demonstracao: marcar uma, marcar todas e recusar a de outra pessoa', () => {
  const d = demo('ana@exemplo.com');
  const daAna = d.notificacoes()[0].id;
  trocarPara(d, 'carlos@exemplo.com');
  const total = d.totalNaoLidas().total;

  d.marcarNotificacaoLida(d.notificacoes()[0].id);
  assert.equal(d.totalNaoLidas().total, total - 1);
  assert.throws(() => d.marcarNotificacaoLida(daAna), (e) => e.codigo === 'NAO_AUTORIZADO');
  assert.throws(() => d.marcarNotificacaoLida(999999), (e) => e.codigo === 'NAO_ENCONTRADO');

  d.marcarTodasLidas();
  assert.equal(d.totalNaoLidas().total, 0);
  trocarPara(d, 'ana@exemplo.com');
  assert.ok(d.totalNaoLidas().total > 0, 'as da Ana continuam nao lidas');
});

test('demonstracao: o aviso e cortado em 300 caracteres, como no back-end', () => {
  const d = demo('joao@exemplo.com');
  const s = d.minhasSolicitacoes().find((x) => x.status === 'SOLICITADA');
  d.acao(s.id, 'recusar', { motivo: 'x'.repeat(500) });

  trocarPara(d, 'ana@exemplo.com');
  const { mensagem } = d.notificacoes()[0];
  assert.equal(mensagem.length, 300);
  assert.ok(mensagem.endsWith('x…'));
});

/* --------------------------------------------------- sino no cabecalho */

const SESSAO = { nome: 'Ana Souza', perfil: 'CLIENTE' };
const aviso = (id, lida) => ({ id, lida, mensagem: 'Aviso <' + id + '>', dataHora: '28/11/2026 10:00' });

async function comSino(avisos, opcoes) {
  const janela = criarPagina('<header data-topo></header><main id="conteudo" tabindex="-1"></main>');
  const doc = janela.document;
  const pedidos = [];
  janela.Api = {
    totalNaoLidas: () => Promise.resolve({ total: avisos.filter((a) => !a.lida).length }),
    notificacoes: (pagina) => {
      pedidos.push('pagina ' + pagina);
      return Promise.resolve({ itens: pagina ? [aviso(99, true)] : avisos.map((a) => ({ ...a })), temMais: !pagina });
    },
    marcarNotificacaoLida: (id) => {
      pedidos.push('lida ' + id);
      avisos.find((a) => a.id === id).lida = true;
      return Promise.resolve(null);
    },
    marcarTodasLidas: () => {
      pedidos.push('todas');
      avisos.forEach((a) => { a.lida = true; });
      return Promise.resolve(null);
    },
    ...opcoes,
  };
  janela.UI.montarTopo(SESSAO);
  await promessas();
  return {
    janela, doc, pedidos,
    sino: doc.querySelector('[data-sino]'),
    contador: doc.querySelector('.sino-contador'),
    painel: doc.querySelector('.painel-notificacoes'),
  };
}

test('o sino mostra quantas nao lidas ha, no numero e no nome acessivel', async () => {
  const tres = await comSino([aviso(1, false), aviso(2, false), aviso(3, true)]);
  assert.equal(tres.contador.textContent, '2');
  assert.equal(tres.contador.hidden, false);
  assert.equal(tres.sino.getAttribute('aria-label'), 'Notificações: 2 não lidas');

  const nenhuma = await comSino([]);
  assert.equal(nenhuma.contador.hidden, true);
  assert.equal(nenhuma.sino.getAttribute('aria-label'), 'Notificações');
});

test('visitante nao tem sino, e a API de notificacoes nao e chamada', async () => {
  const janela = criarPagina('<header data-topo></header>');
  janela.Api = { totalNaoLidas: () => { throw new Error('nao deveria ser chamada'); } };
  janela.UI.montarTopo(null);
  await janela.UI.atualizarSino();
  assert.equal(janela.document.querySelector('[data-sino]'), null);
});

test('abrir o painel carrega a lista, com o texto escapado, e leva o foco a ele', async () => {
  const s = await comSino([aviso(1, false), aviso(2, true)]);
  s.sino.click();
  await promessas();

  assert.equal(s.painel.hidden, false);
  assert.equal(s.sino.getAttribute('aria-expanded'), 'true');
  assert.equal(s.doc.activeElement, s.painel);
  assert.equal(s.painel.querySelectorAll('.notificacao').length, 2);
  assert.match(s.painel.querySelector('.nao-lida').textContent, /Aviso <1>.*Não lida/);
});

test('marcar uma como lida atualiza a lista e o numero, e o foco fica no painel', async () => {
  const s = await comSino([aviso(1, false), aviso(2, false)]);
  s.sino.click();
  await promessas();

  s.painel.querySelector('[data-lida="1"]').click();
  await promessas();

  assert.ok(s.pedidos.includes('lida 1'));
  assert.equal(s.painel.querySelectorAll('.nao-lida').length, 1);
  assert.equal(s.contador.textContent, '1');
  assert.equal(s.doc.activeElement, s.painel);
});

test('marcar todas zera o numero e esconde o botao', async () => {
  const s = await comSino([aviso(1, false), aviso(2, false)]);
  s.sino.click();
  await promessas();

  const botao = s.painel.querySelector('[data-todas-lidas]');
  assert.equal(botao.hidden, false);
  botao.click();
  await promessas();

  assert.equal(s.contador.hidden, true);
  assert.equal(botao.hidden, true);
  assert.equal(s.painel.querySelectorAll('.nao-lida').length, 0);
});

test('se a API recusar, a notificacao continua como nao lida', async () => {
  const s = await comSino([aviso(1, false)], {
    marcarNotificacaoLida: () => Promise.reject({ mensagem: 'Sem conexão.' }),
  });
  s.sino.click();
  await promessas();
  s.painel.querySelector('[data-lida="1"]').click();
  await promessas();

  assert.equal(s.painel.querySelectorAll('.nao-lida').length, 1);
  assert.equal(s.doc.querySelector('.toast-texto').textContent, 'Sem conexão.');
});

test('carregar mais soma a pagina seguinte e o botao some quando acaba', async () => {
  const s = await comSino([aviso(1, true)]);
  s.sino.click();
  await promessas();
  s.painel.querySelector('[data-carregar-mais]').click();
  await promessas();

  assert.deepEqual(s.pedidos, ['pagina 0', 'pagina 1']);
  assert.equal(s.painel.querySelectorAll('.notificacao').length, 2);
  assert.equal(s.painel.querySelector('[data-carregar-mais]'), null);
});

test('Esc fecha o painel e devolve o foco ao sino; clicar fora tambem fecha', async () => {
  const s = await comSino([]);
  s.sino.click();
  await promessas();
  assert.match(s.painel.textContent, /ainda não tem notificações/);

  s.doc.teclar('Escape');
  assert.equal(s.painel.hidden, true);
  assert.equal(s.sino.getAttribute('aria-expanded'), 'false');
  assert.equal(s.doc.activeElement, s.sino);

  s.sino.click();
  assert.equal(s.painel.hidden, false);
  s.doc.getElementById('conteudo').click();
  assert.equal(s.painel.hidden, true);
});

test('falha no total nao incomoda; falha na lista aparece dentro do painel', async () => {
  const s = await comSino([], {
    totalNaoLidas: () => Promise.reject({ mensagem: 'Falhou.' }),
    notificacoes: () => Promise.reject({ mensagem: 'Não foi possível conectar.' }),
  });
  assert.equal(s.doc.querySelector('.toast-erro'), null);

  s.sino.click();
  await promessas();
  assert.match(s.painel.textContent, /Não foi possível conectar\./);
});

test('o cabecalho recebe a classe topo, com e sem sessao', () => {
  for (const sessao of [null, SESSAO]) {
    const janela = criarPagina('<header data-topo></header>');
    janela.Api = { totalNaoLidas: () => Promise.resolve({ total: 0 }) };
    janela.UI.montarTopo(sessao);
    assert.equal(janela.document.querySelector('[data-topo]').className, 'topo');
  }
});
