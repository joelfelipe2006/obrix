'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { criarPagina } = require('./dom');

const HTML =
  '<main id="conteudo" tabindex="-1">' +
    '<div role="tablist" id="abas">' +
      '<button role="tab" id="aba-todas" data-filtro="todas" aria-selected="true">Todas</button>' +
      '<button role="tab" id="aba-andamento" data-filtro="andamento" aria-selected="false">Em andamento</button>' +
      '<button role="tab" id="aba-concluidas" data-filtro="concluidas" aria-selected="false">Concluidas</button>' +
    '</div>' +
    '<div id="lista" role="tabpanel" tabindex="0"><button id="acao">Contestar</button></div>' +
  '</main>';

function painel() {
  const janela = criarPagina(HTML);
  const doc = janela.document;
  const escolhas = [];
  janela.UI.ligarAbas(doc.getElementById('abas'), doc.getElementById('lista'), (f) => escolhas.push(f));
  doc.getElementById('aba-todas').focus();
  return { UI: janela.UI, doc, escolhas, lista: doc.getElementById('lista') };
}

/** Confere que so a aba dada esta selecionada, entra no Tab e da nome ao painel. */
function conferirSelecionada(doc, id) {
  doc.querySelectorAll('[role="tab"]').forEach((aba) => {
    assert.equal(aba.getAttribute('aria-selected'), String(aba.id === id), aba.id);
    assert.equal(aba.getAttribute('tabindex'), aba.id === id ? '0' : '-1', aba.id);
  });
  assert.equal(doc.getElementById('lista').getAttribute('aria-labelledby'), id);
}

test('ao ligar, so a aba selecionada entra no Tab, e nenhum filtro e disparado', () => {
  const { doc, escolhas } = painel();
  conferirSelecionada(doc, 'aba-todas');
  assert.deepEqual(escolhas, []);
});

test('clicar numa aba seleciona e aplica o filtro', () => {
  const { doc, escolhas } = painel();
  doc.getElementById('aba-concluidas').click();
  conferirSelecionada(doc, 'aba-concluidas');
  assert.deepEqual(escolhas, ['concluidas']);
});

test('as setas andam entre as abas, dando a volta, e levam o foco e o filtro junto', () => {
  const { doc, escolhas } = painel();

  assert.equal(doc.teclar('ArrowRight').defaultPrevented, true);
  assert.equal(doc.activeElement.id, 'aba-andamento');
  conferirSelecionada(doc, 'aba-andamento');

  doc.teclar('ArrowLeft');
  doc.teclar('ArrowLeft');
  conferirSelecionada(doc, 'aba-concluidas');
  doc.teclar('ArrowRight');
  conferirSelecionada(doc, 'aba-todas');

  assert.deepEqual(escolhas, ['andamento', 'todas', 'concluidas', 'todas']);
});

test('Home e End vao para a primeira e a ultima aba', () => {
  const { doc } = painel();
  doc.teclar('End');
  conferirSelecionada(doc, 'aba-concluidas');
  doc.teclar('Home');
  conferirSelecionada(doc, 'aba-todas');
});

test('outras teclas e atalhos do navegador (Alt+seta) nao sao interceptados', () => {
  const { doc, escolhas } = painel();
  assert.equal(doc.teclar('Tab').defaultPrevented, false);
  assert.equal(doc.teclar('ArrowLeft', { altKey: true }).defaultPrevented, false);
  assert.deepEqual(escolhas, []);
});

test('segurarFoco: o foco que esta num botao da lista passa para a lista antes do redesenho', () => {
  const { UI, doc, lista } = painel();
  doc.getElementById('acao').focus();

  UI.segurarFoco(lista);
  lista.innerHTML = '<p>Carregando...</p>';

  assert.equal(doc.activeElement, lista);
});

test('segurarFoco nao mexe no foco que esta fora da lista', () => {
  const { UI, doc, lista } = painel();
  UI.segurarFoco(lista);
  assert.equal(doc.activeElement.id, 'aba-todas');
});
