'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { criarPagina } = require('./dom');

const HTML = '<main id="conteudo" tabindex="-1"><button id="enviar">Enviar</button></main>';

const erros = (janela) => janela.document.querySelectorAll('.toast-erro');

test('aviso de sucesso entra na regiao de status e some sozinho, depois de 10 segundos', () => {
  const janela = criarPagina(HTML);
  janela.UI.toast('Dados atualizados.', 'ok');

  const aviso = janela.document.querySelector('.toast-ok');
  assert.equal(aviso.closest('[role="status"]').getAttribute('aria-live'), 'polite');
  assert.equal(aviso.closest('[role="alert"]'), null);

  janela.avancar(9999);
  assert.ok(janela.document.querySelector('.toast-ok'));
  janela.avancar(1);
  assert.equal(janela.document.querySelector('.toast-ok'), null);
});

test('aviso de erro usa role="alert", fora da regiao de status, e nao some sozinho', () => {
  const janela = criarPagina(HTML);
  janela.UI.toast('Sem permissao.', 'erro');

  const alerta = janela.document.querySelector('[role="alert"]');
  assert.equal(alerta.textContent, 'Sem permissao.');
  assert.equal(alerta.closest('[role="status"]'), null);

  janela.avancar(60 * 60 * 1000);
  assert.equal(erros(janela).length, 1);
});

test('fechar o aviso de erro devolve o foco para onde ele estava', () => {
  const janela = criarPagina(HTML);
  const enviar = janela.document.getElementById('enviar');
  enviar.focus();
  janela.UI.erro({ mensagem: 'Falhou.' });

  const fechar = janela.document.querySelector('.toast-fechar');
  assert.equal(fechar.getAttribute('aria-label'), 'Fechar aviso');
  fechar.click();

  assert.equal(erros(janela).length, 0);
  assert.equal(janela.document.activeElement, enviar);
});

test('com mais de um erro, fechar um leva o foco ao proximo; o ultimo leva ao conteudo', () => {
  const janela = criarPagina(HTML);
  janela.UI.toast('Primeiro.', 'erro');
  janela.UI.toast('Segundo.', 'erro');

  janela.document.querySelector('.toast-fechar').click();
  assert.equal(erros(janela).length, 1);
  assert.equal(janela.document.activeElement, janela.document.querySelector('.toast-fechar'));

  janela.document.activeElement.click();
  assert.equal(janela.document.activeElement, janela.document.getElementById('conteudo'));
});

test('o mesmo erro repetido nao empilha copias, mas e inserido de novo para ser anunciado', () => {
  const janela = criarPagina(HTML);
  janela.UI.toast('Informe o motivo.', 'erro');
  const primeiro = erros(janela)[0];
  janela.UI.toast('Informe o motivo.', 'erro');

  assert.equal(erros(janela).length, 1);
  assert.notEqual(erros(janela)[0], primeiro);
});
