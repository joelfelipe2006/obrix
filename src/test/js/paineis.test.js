'use strict';

// Roda os scripts reais dos paineis sobre o HTML real, com a API simulada.

const test = require('node:test');
const assert = require('node:assert/strict');
const { criarPagina, executarScript, lerHtml, promessas } = require('./dom');

const ACOES = {
  CLIENTE: {
    SOLICITADA: ['cancelar'], ACEITA: ['cancelar'],
    AGUARDANDO_CONFIRMACAO: ['confirmar', 'contestar'], CONCLUIDA: ['avaliar'],
  },
  PRESTADOR: {
    SOLICITADA: ['aceitar', 'recusar'], ACEITA: ['iniciar', 'cancelar'],
    EM_EXECUCAO: ['concluir'], CONTESTADA: ['concluir'],
  },
};

function solicitacao(perfil, id, status) {
  return {
    id, status, statusRotulo: status, descricao: 'Serviço ' + id,
    categoria: 'Elétrica', regiao: 'Setor Sul - Goiânia',
    dataCriacao: '28/11/2026 10:00', dataDesejada: '30/11/2026',
    valorFinal: perfil === 'PRESTADOR' && status === 'CONTESTADA' ? 1500.5 : null,
    prestador: { nome: 'Carlos' }, cliente: null, cobranca: null,
    acoesDisponiveis: ACOES[perfil][status] || [],
  };
}

/** Abre o painel do perfil com uma solicitacao em cada status dado (ids 1, 2, 3...). */
async function abrirPainel(perfil, statuses, responderAcao) {
  const nome = perfil === 'CLIENTE' ? 'painel-cliente' : 'painel-prestador';
  const janela = criarPagina(/<body>([\s\S]*)<\/body>/.exec(lerHtml(nome + '.html'))[1]);
  const pagina = (itens) => ({ itens, pagina: 0, tamanho: 20, total: itens.length, temMais: false });
  const acoes = [];
  janela.Api = {
    iniciar: () => Promise.resolve({ modo: 'servidor', sessao: { nome: 'Teste', perfil } }),
    totalNaoLidas: () => Promise.resolve({ total: 0 }),
    regras: () => Promise.resolve({ percentualComissao: 10, prazoConfirmacaoDias: 7 }),
    minhasSolicitacoes: () => Promise.resolve(pagina(statuses.map((s, i) => solicitacao(perfil, i + 1, s)))),
    extrato: () => Promise.resolve({ pagina: pagina([]), totalComissao: 0, totalServicos: 0 }),
    acao: (id, acao, corpo) => {
      acoes.push({ id, acao, corpo: corpo && JSON.parse(JSON.stringify(corpo)) });
      return responderAcao ? responderAcao() : Promise.resolve({});
    },
  };
  executarScript(janela, 'pagina-' + nome + '.js');
  await promessas();

  const doc = janela.document;
  return {
    doc, acoes,
    cartoes: () => doc.querySelectorAll('#lista .cartao-servico h3').map((h) => h.textContent),
    aba: (filtro) => doc.querySelector('[data-filtro="' + filtro + '"]'),
    contador: () => {
      const c = doc.querySelector('[data-filtro="aguardando"] .contador');
      return c ? Number(c.textContent) : 0;
    },
    abrir: (acao) => doc.querySelector('#lista [data-acao="' + acao + '"]').click(),
    campo: (nomeDoCampo) => doc.querySelector('.modal [name="' + nomeDoCampo + '"]'),
    confirmar: async () => {
      doc.querySelector('.modal [data-acao="confirmar"]').click();
      await promessas();
    },
    modal: () => doc.querySelector('.modal'),
  };
}

const TODOS = ['CONTESTADA', 'SOLICITADA', 'AGUARDANDO_CONFIRMACAO', 'ACEITA', 'CONCLUIDA',
  'AGUARDANDO_CONFIRMACAO', 'EM_EXECUCAO', 'CANCELADA'];
const recusar = () => Promise.reject({ mensagem: 'Este serviço já está como "Concluída".' });

/* ------------------------------------------------------ H-03: contador */

for (const perfil of ['CLIENTE', 'PRESTADOR']) {
  for (const [descricao, statuses] of [
    ['um de cada status', TODOS],
    ['so contestada', ['CONTESTADA']],
    ['nada pendente', ['CONCLUIDA', 'CANCELADA']],
  ]) {
    test(`${perfil}, ${descricao}: o contador e igual ao numero de cartoes da aba`, async () => {
      const p = await abrirPainel(perfil, statuses);
      const contador = p.contador();
      p.aba('aguardando').click();
      assert.equal(p.cartoes().length, contador);
    });
  }
}

test('contestada espera o profissional: fica em andamento para o cliente e aguardando para ele', async () => {
  const cliente = await abrirPainel('CLIENTE', ['CONTESTADA']);
  assert.equal(cliente.contador(), 0);
  cliente.aba('andamento').click();
  assert.deepEqual(cliente.cartoes(), ['Serviço 1']);

  const profissional = await abrirPainel('PRESTADOR', ['CONTESTADA']);
  assert.equal(profissional.contador(), 1);
  profissional.aba('andamento').click();
  assert.deepEqual(profissional.cartoes(), []);
});

/* -------------------------------------------------------- H-16: ordem */

test('na aba Todas, o que espera o cliente vem primeiro e o resto mantem a ordem', async () => {
  const p = await abrirPainel('CLIENTE', TODOS);
  assert.deepEqual(p.cartoes(), [3, 6, 1, 2, 4, 5, 7, 8].map((id) => 'Serviço ' + id));
});

/* -------------------------------------------------------- H-09: nomes */

test('abas e cancelamento tem o mesmo nome nos dois paineis', async () => {
  const cliente = await abrirPainel('CLIENTE', ['ACEITA']);
  const profissional = await abrirPainel('PRESTADOR', ['ACEITA']);
  for (const filtro of ['aguardando', 'andamento', 'concluidas']) {
    assert.equal(profissional.aba(filtro).textContent, cliente.aba(filtro).textContent);
  }
  profissional.aba('andamento').click();
  for (const p of [cliente, profissional]) {
    assert.equal(p.doc.querySelector('#lista [data-acao="cancelar"]').textContent, 'Cancelar solicitação');
  }
});

/* ------------------------------------------ H-20: o modal espera a API */

test('contestar recusado pela API: modal aberto, erro dentro dele e motivo mantido', async () => {
  const p = await abrirPainel('CLIENTE', ['AGUARDANDO_CONFIRMACAO'], recusar);
  p.abrir('contestar');
  p.campo('motivo').value = 'A torneira pinga.';
  await p.confirmar();

  assert.ok(p.modal());
  assert.match(p.doc.querySelector('.modal-erro').textContent, /já está como "Concluída"/);
  assert.equal(p.campo('motivo').value, 'A torneira pinga.');
});

test('confirmar recusado pela API: o valor pago continua no campo', async () => {
  const p = await abrirPainel('CLIENTE', ['AGUARDANDO_CONFIRMACAO'], recusar);
  p.abrir('confirmar');
  p.campo('valorPago').value = '280,50';
  await p.confirmar();

  assert.ok(p.modal());
  assert.equal(p.campo('valorPago').value, '280,50');
});

for (const [perfil, status, acao, preencher] of [
  ['CLIENTE', 'AGUARDANDO_CONFIRMACAO', 'confirmar', (p) => { p.campo('valorPago').value = '280'; }],
  ['CLIENTE', 'AGUARDANDO_CONFIRMACAO', 'contestar', (p) => { p.campo('motivo').value = 'x'; }],
  ['CLIENTE', 'ACEITA', 'cancelar', (p) => { p.campo('motivo').value = 'x'; }],
  ['CLIENTE', 'CONCLUIDA', 'avaliar', (p) => { p.campo('nota').checked = true; }],
  ['PRESTADOR', 'SOLICITADA', 'aceitar', () => {}],
  ['PRESTADOR', 'SOLICITADA', 'recusar', (p) => { p.campo('motivo').value = 'x'; }],
  ['PRESTADOR', 'ACEITA', 'iniciar', () => {}],
  ['PRESTADOR', 'ACEITA', 'cancelar', (p) => { p.campo('motivo').value = 'x'; }],
  ['PRESTADOR', 'EM_EXECUCAO', 'concluir', (p) => { p.campo('valorFinal').value = '280'; }],
]) {
  test(`${perfil}, ${acao}: so fecha no sucesso`, async () => {
    const abrir = async (responder) => {
      const p = await abrirPainel(perfil, [status], responder);
      const filtro = status === 'SOLICITADA' ? 'aguardando' : 'andamento';
      if (perfil === 'PRESTADOR') p.aba(filtro).click();
      p.abrir(acao);
      preencher(p);
      await p.confirmar();
      assert.equal(p.acoes.length, 1);
      assert.equal(p.acoes[0].acao, acao);
      return p;
    };
    assert.ok((await abrir(recusar)).modal(), 'continua aberto no erro');
    assert.equal((await abrir()).modal(), null, 'fecha no sucesso');
  });
}

/* ------------------------------------------- H-12: iniciar pergunta antes */

test('iniciar execucao avisa que depois nao da para cancelar, e nada acontece antes de confirmar', async () => {
  const p = await abrirPainel('PRESTADOR', ['ACEITA']);
  p.aba('andamento').click();
  p.abrir('iniciar');

  assert.match(p.modal().textContent, /não é mais possível cancelar/);
  assert.equal(p.acoes.length, 0);
});

/* ---------------------------------------------- H-13: nota obrigatoria */

test('avaliacao: nenhuma nota vem marcada, e sem escolher nao envia', async () => {
  const p = await abrirPainel('CLIENTE', ['CONCLUIDA']);
  p.abrir('avaliar');
  assert.equal(p.doc.querySelectorAll('.modal input[name="nota"]:checked').length, 0);

  await p.confirmar();
  assert.equal(p.acoes.length, 0);
  assert.equal(p.doc.querySelector('.modal .erro').textContent, 'Escolha uma nota de 1 a 5.');

  p.doc.querySelectorAll('.modal input[name="nota"]')[3].checked = true;
  await p.confirmar();
  assert.equal(p.acoes[0].corpo.nota, 4);
});

/* --------------------------------------------- H-14: virgula decimal */

test('cliente: "1.500,50" chega a API como 1500.5; texto invalido nao e enviado', async () => {
  const p = await abrirPainel('CLIENTE', ['AGUARDANDO_CONFIRMACAO']);
  p.abrir('confirmar');

  for (const invalido of ['', '0', 'abc', '-5', '10,999']) {
    p.campo('valorPago').value = invalido;
    await p.confirmar();
    assert.equal(p.acoes.length, 0, invalido);
    assert.equal(p.campo('valorPago').getAttribute('aria-invalid'), 'true');
  }

  p.campo('valorPago').value = '1.500,50';
  await p.confirmar();
  assert.deepEqual(p.acoes[0].corpo, { valorPago: 1500.5 });
});

test('profissional: o valor anterior volta com virgula e e aceito sem mudar', async () => {
  const p = await abrirPainel('PRESTADOR', ['CONTESTADA']);
  p.abrir('concluir');
  assert.equal(p.campo('valorFinal').value, '1.500,50');

  await p.confirmar();
  assert.deepEqual(p.acoes[0].corpo, { valorFinal: 1500.5 });
});
