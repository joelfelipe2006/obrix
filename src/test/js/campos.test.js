'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { criarJanela, resposta } = require('./ambiente');
const { criarPagina, executarScript, lerHtml, promessas } = require('./dom');

/* --------------------------------------------------- valor em reais */

test('lerValor aceita virgula, milhar, ponto decimal e "R$"', () => {
  const { UI } = criarJanela({ scripts: ['ui.js'] });
  const casos = {
    '280,50': 280.5, '280,5': 280.5, '280': 280, '0,01': 0.01,
    '1.500,50': 1500.5, '1500,50': 1500.5, '1.234.567,89': 1234567.89,
    '1.500': 1500, // milhar, como se escreve no Brasil
    '280.50': 280.5, '280.5': 280.5,
    ' R$ 280,50 ': 280.5, 'r$280': 280,
  };
  for (const [texto, valor] of Object.entries(casos)) {
    assert.equal(UI.lerValor(texto), valor, texto);
  }
});

test('lerValor devolve NaN no que e ambiguo ou nao e valor, em vez de adivinhar', () => {
  const { UI } = criarJanela({ scripts: ['ui.js'] });
  for (const texto of ['', '   ', null, undefined, 'abc', '-10', '1,2,3', '10,999', '1.50,00',
    '15.00.00', '1,500.50', '1e3', ',50', '280,', '28 0']) {
    assert.ok(Number.isNaN(UI.lerValor(texto)), String(texto));
  }
});

test('lerValor le de volta o que UI.moeda escreve', () => {
  const { UI } = criarJanela({ scripts: ['ui.js'] });
  for (const valor of [0.01, 1.45, 280, 280.5, 999.99, 1000, 1234567.89]) {
    assert.equal(UI.lerValor(UI.moeda(valor)), valor);
  }
});

/* --------------------------------------------------------- mascaras */

test('mascara de telefone: fixo, celular, parcial e com o codigo do pais', () => {
  const { UI } = criarJanela({ scripts: ['ui.js'] });
  const casos = {
    '': '', '6': '6', '62': '62', '629': '(62) 9', '6230001111': '(62) 3000-1111',
    '62981114512': '(62) 98111-4512', '(62) 98111-4512': '(62) 98111-4512',
    '+55 62 98111-4512': '(62) 98111-4512', '629811145129999': '(62) 98111-4512',
  };
  for (const [texto, esperado] of Object.entries(casos)) {
    assert.equal(UI.MASCARAS.telefone(texto), esperado, texto);
  }
});

test('mascara de CEP: parcial, completo e com digitos demais', () => {
  const { UI } = criarJanela({ scripts: ['ui.js'] });
  const casos = { '': '', '74080': '74080', '740800': '74080-0', '74080-010': '74080-010', '74080010999': '74080-010' };
  for (const [texto, esperado] of Object.entries(casos)) {
    assert.equal(UI.MASCARAS.cep(texto), esperado, texto);
  }
});

test('da para apagar ate o fim: a mascara nao devolve a pontuacao apagada', () => {
  const { UI } = criarJanela({ scripts: ['ui.js'] });
  for (const [nome, cheio] of [['telefone', '(62) 98111-4512'], ['cep', '74080-010']]) {
    let texto = cheio;
    for (let i = 0; i < 20 && texto; i++) {
      const novo = UI.MASCARAS[nome](texto.slice(0, -1));
      assert.ok(novo.length < texto.length, `${nome}: "${texto}" virou "${novo}"`);
      texto = novo;
    }
    assert.equal(texto, '');
  }
});

test('a mascara age no fim do texto; com o cursor no meio, so ao sair do campo', async () => {
  const janela = criarPagina('<input type="text" id="cep" data-mascara="cep"><input type="text" id="livre">');
  janela.Api = { iniciar: () => Promise.resolve({ modo: 'servidor', sessao: null }) };
  await janela.UI.iniciarPagina();
  const cep = janela.document.getElementById('cep');

  cep.value = '740800';
  cep.selectionStart = 6;
  cep.disparar('input');
  assert.equal(cep.value, '74080-0');

  cep.value = '7408010-0';
  cep.selectionStart = 3;
  cep.disparar('input');
  assert.equal(cep.value, '7408010-0');
  cep.disparar('change');
  assert.equal(cep.value, '74080-100');

  const livre = janela.document.getElementById('livre');
  livre.value = '740800';
  livre.disparar('change');
  assert.equal(livre.value, '740800');
});

/* ---------------------------------------------------- alterar senha */

test('alterar senha usa a rota que ja existe, com os nomes do back-end', async () => {
  const janela = criarJanela({ fetch: () => resposta(204) });
  await janela.Api.iniciar();
  await janela.Api.alterarSenha('antiga123', 'nova12345');

  const chamada = janela.chamadas.at(-1);
  assert.equal(`${chamada.metodo} ${chamada.url}`, 'POST /api/v1/conta/senha');
  assert.deepEqual(JSON.parse(chamada.corpo), { senhaAtual: 'antiga123', novaSenha: 'nova12345' });
});

test('demonstracao: senha atual errada e recusada; a certa troca a senha', () => {
  const demo = criarJanela({ protocolo: 'file:', scripts: ['api.js', 'demo.js'] }).ObrixDemo;
  demo.reiniciar();
  demo.login('ana@exemplo.com', 'obrix123');

  assert.throws(() => demo.alterarSenha('errada', 'nova12345'), (e) => e.codigo === 'SENHA_INCORRETA');
  demo.alterarSenha('obrix123', 'nova12345');
  demo.sair();

  assert.throws(() => demo.login('ana@exemplo.com', 'obrix123'), (e) => e.codigo === 'CREDENCIAIS_INVALIDAS');
  assert.equal(demo.login('ana@exemplo.com', 'nova12345').nome, 'Ana Carolina Souza');
});

async function minhaConta(alterarSenha) {
  const janela = criarPagina(/<body>([\s\S]*)<\/body>/.exec(lerHtml('minha-conta.html'))[1]);
  const doc = janela.document;
  janela.Api = {
    iniciar: () => Promise.resolve({ modo: 'servidor', sessao: { nome: 'Ana', perfil: 'CLIENTE' } }),
    totalNaoLidas: () => Promise.resolve({ total: 0 }),
    conta: () => Promise.resolve({ nome: 'Ana', perfil: 'CLIENTE' }),
    catalogo: () => Promise.resolve({ categorias: [], regioes: [] }),
    alterarSenha,
  };
  executarScript(janela, 'pagina-minha-conta.js');
  await promessas();

  const form = doc.getElementById('form-senha');
  form.reset = () => form.querySelectorAll('input').forEach((c) => { c.value = ''; });
  return {
    doc, form,
    enviar: async (atual, nova, repetida) => {
      doc.getElementById('senhaAtual').value = atual;
      doc.getElementById('novaSenha').value = nova;
      doc.getElementById('repetirSenha').value = repetida;
      form.disparar('submit');
      await promessas();
    },
    invalidos: () => form.querySelectorAll('[aria-invalid="true"]').map((c) => c.id),
  };
}

test('Minha conta: campos vazios, senha fraca ou repetida diferente nao chegam a API', async () => {
  const p = await minhaConta(() => { throw new Error('nao deveria ser chamada'); });

  await p.enviar('', '', '');
  assert.deepEqual(p.invalidos(), ['senhaAtual', 'novaSenha', 'repetirSenha']);
  await p.enviar('obrix123', 'curta1', 'curta1');
  assert.deepEqual(p.invalidos(), ['novaSenha']);
  await p.enviar('obrix123', 'nova12345', 'nova54321');
  assert.deepEqual(p.invalidos(), ['repetirSenha']);
});

test('Minha conta: senha atual errada e marcada no campo; no sucesso o formulario e limpo', async () => {
  let recusar = true;
  const p = await minhaConta(() => (recusar
    ? Promise.reject({ codigo: 'SENHA_INCORRETA', mensagem: 'A senha atual não confere.' })
    : Promise.resolve(null)));

  await p.enviar('errada123', 'nova12345', 'nova12345');
  assert.deepEqual(p.invalidos(), ['senhaAtual']);
  assert.equal(p.doc.activeElement.id, 'senhaAtual');
  assert.equal(p.doc.getElementById('novaSenha').value, 'nova12345');

  recusar = false;
  await p.enviar('obrix123', 'nova12345', 'nova12345');
  assert.deepEqual(p.invalidos(), []);
  assert.equal(p.doc.getElementById('novaSenha').value, '');
  assert.equal(p.doc.querySelector('.toast-ok').textContent, 'Senha alterada.');
});
