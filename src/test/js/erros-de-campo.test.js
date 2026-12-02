'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { criarPagina, executarScript, promessas } = require('./dom');

const FORMULARIO =
  '<main id="conteudo"><form id="f">' +
    '<div class="campo"><label for="nome">Nome</label>' +
      '<input type="text" id="nome" name="nome" required></div>' +
    '<div class="campo"><label for="senha">Senha</label>' +
      '<input type="password" id="senha" name="senha" required aria-describedby="ajuda-senha">' +
      '<span class="ajuda" id="ajuda-senha">Minimo de 8 caracteres.</span></div>' +
    '<div class="campo"><input type="text" id="cidade" name="cidade" required readonly></div>' +
    '<div hidden><div class="campo"><input type="text" id="cpf" name="cpf" required></div></div>' +
    '<fieldset><legend>Categorias</legend>' +
      '<input type="checkbox" name="categoriaIds" value="1">' +
      '<input type="checkbox" name="categoriaIds" value="2"></fieldset>' +
    '<div class="campo"><input type="checkbox" id="aceite" name="aceiteTermos" required></div>' +
    '<button id="enviar">Enviar</button>' +
  '</form></main>';

function formulario() {
  const janela = criarPagina(FORMULARIO);
  const doc = janela.document;
  return { UI: janela.UI, doc, form: doc.getElementById('f'), campo: (id) => doc.getElementById(id) };
}

/** Texto que o leitor de tela le junto do campo. */
const descricao = (doc, campo) => (campo.getAttribute('aria-describedby') || '').split(' ')
  .filter(Boolean).map((id) => doc.getElementById(id).textContent).join(' ');

test('marcarErro liga a mensagem ao campo com aria-invalid e aria-describedby', () => {
  const { UI, doc, form, campo } = formulario();
  UI.marcarErro(form, 'nome', 'Informe o nome.');

  assert.equal(campo('nome').getAttribute('aria-invalid'), 'true');
  assert.equal(descricao(doc, campo('nome')), 'Informe o nome.');
  assert.equal(campo('senha').hasAttribute('aria-invalid'), false);
});

test('a ajuda que o campo ja tinha e preservada ao marcar, remarcar e limpar o erro', () => {
  const { UI, doc, form, campo } = formulario();

  UI.marcarErro(form, 'senha', 'Senha fraca.');
  UI.marcarErro(form, 'senha', 'Informe a senha.');
  assert.equal(descricao(doc, campo('senha')), 'Minimo de 8 caracteres. Informe a senha.');

  UI.limparErros(form);
  assert.equal(campo('senha').getAttribute('aria-describedby'), 'ajuda-senha');
});

test('limparErros nao deixa marca nem mensagem', () => {
  const { UI, form } = formulario();
  UI.marcarErro(form, 'nome', 'Informe o nome.');
  UI.marcarErro(form, 'categoriaIds', 'Selecione ao menos uma.');

  UI.limparErros(form);

  ['[aria-invalid="true"]', '.invalido', '.erro'].forEach((s) =>
    assert.equal(form.querySelectorAll(s).length, 0, s));
  assert.equal(form.querySelector('[name="nome"]').hasAttribute('aria-describedby'), false);
});

test('num grupo de caixas de selecao, todas recebem a mesma mensagem', () => {
  const { UI, doc, form } = formulario();
  UI.marcarErro(form, 'categoriaIds', 'Selecione ao menos uma.');

  const caixas = form.querySelectorAll('[name="categoriaIds"]');
  assert.equal(caixas.length, 2);
  caixas.forEach((c) => {
    assert.equal(c.getAttribute('aria-invalid'), 'true');
    assert.equal(descricao(doc, c), 'Selecione ao menos uma.');
  });
  assert.equal(form.querySelectorAll('.erro').length, 1);
});

test('mostrarErros leva o foco ao primeiro campo invalido da tela, nao ao primeiro da lista', () => {
  const { UI, doc, form } = formulario();

  const temErro = UI.mostrarErros(form, [
    { campo: 'aceiteTermos', mensagem: 'Aceite os termos.' },
    { campo: 'senha', mensagem: 'Informe a senha.' },
  ]);

  assert.equal(temErro, true);
  assert.equal(doc.activeElement.id, 'senha');
});

test('mostrarErros troca os erros anteriores; sem erros, limpa tudo e nao move o foco', () => {
  const { UI, doc, form, campo } = formulario();
  UI.mostrarErros(form, [{ campo: 'nome', mensagem: 'Informe o nome.' }]);
  UI.mostrarErros(form, [{ campo: 'senha', mensagem: 'Informe a senha.' }]);
  assert.equal(campo('nome').hasAttribute('aria-invalid'), false);
  assert.equal(form.querySelectorAll('.erro').length, 1);

  campo('enviar').focus();
  assert.equal(UI.mostrarErros(form, []), false);
  assert.equal(form.querySelectorAll('[aria-invalid="true"]').length, 0);
  assert.equal(doc.activeElement.id, 'enviar');
});

test('obrigatoriosVazios segue o required e ignora bloco escondido e somente leitura', () => {
  const { UI, form, campo } = formulario();
  const nomes = () => Array.from(UI.obrigatoriosVazios(form), (e) => e.campo);

  campo('nome').value = '   ';
  assert.deepEqual(nomes(), ['nome', 'senha', 'aceiteTermos']);

  campo('nome').value = 'Ana';
  campo('senha').value = 'obrix123';
  campo('aceite').checked = true;
  assert.deepEqual(nomes(), []);
});

test('obrigatoriosVazios usa a mensagem da tela ou, sem ela, a padrao', () => {
  const { UI, form } = formulario();
  const [nome, senha] = UI.obrigatoriosVazios(form, { senha: 'Informe a senha.' });
  assert.equal(nome.mensagem, 'Preencha este campo.');
  assert.equal(senha.mensagem, 'Informe a senha.');
});

test('tela de entrar: enviar vazio marca os dois campos, foca o e-mail e nao chama a API', async () => {
  const janela = criarPagina(
    '<main id="conteudo"><form id="form-entrar">' +
      '<div class="campo"><input type="email" id="email" name="email" required></div>' +
      '<div class="campo"><input type="password" id="senha" name="senha" required></div>' +
      '<button type="submit">Entrar</button>' +
    '</form></main>');
  let logins = 0;
  janela.Api = {
    iniciar: () => Promise.resolve({ modo: 'servidor', sessao: null }),
    emDemonstracao: () => false,
    login: () => { logins += 1; return Promise.resolve({}); },
  };
  janela.FormData = class { forEach() {} }; // formulario vazio
  executarScript(janela, 'pagina-entrar.js');
  await promessas();

  const form = janela.document.getElementById('form-entrar');
  form.disparar('submit');

  assert.equal(logins, 0);
  assert.equal(form.querySelectorAll('[aria-invalid="true"]').length, 2);
  assert.equal(janela.document.activeElement.id, 'email');
  assert.equal(descricao(janela.document, janela.document.activeElement), 'Informe o e-mail.');
});
