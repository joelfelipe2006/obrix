'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { criarPagina } = require('./dom');

const HTML =
  '<a id="pular" href="#conteudo">Pular</a>' +
  '<header data-topo><a href="index.html">OBRIX</a></header>' +
  '<main id="conteudo" tabindex="-1"><button id="abrir">Contestar</button></main>' +
  '<footer inert><a href="#x">Rodape ja inerte</a></footer>';

/** Pagina com o modal aberto a partir do botao "Contestar". */
function comModal(opcoes) {
  const janela = criarPagina(HTML);
  const doc = janela.document;
  const abrir = doc.getElementById('abrir');
  abrir.focus();
  const modal = janela.UI.abrirModal({
    titulo: 'Contestar a conclusao',
    corpo: '<label for="motivo">Motivo</label><textarea id="motivo" name="motivo"></textarea>',
    ...opcoes,
  });
  return {
    janela, doc, abrir, modal,
    x: doc.querySelector('.modal-fechar'),
    confirmar: doc.querySelector('[data-acao="confirmar"]'),
  };
}

test('ao abrir, o foco vai para o primeiro campo; sem campo, para o botao de confirmar', () => {
  const comCampo = comModal();
  assert.equal(comCampo.doc.activeElement.id, 'motivo');

  const semCampo = comModal({ corpo: '<p>Sem campos.</p>' });
  assert.equal(semCampo.doc.activeElement, semCampo.confirmar);
});

test('num grupo de opcoes, o foco comeca na opcao marcada', () => {
  const { doc } = comModal({
    corpo: '<input type="radio" name="nota" value="1">' +
           '<input type="radio" name="nota" value="5" checked>',
  });
  assert.equal(doc.activeElement.value, '5');
});

test('Tab no ultimo elemento volta ao primeiro, e Shift+Tab no primeiro vai ao ultimo', () => {
  const { doc, x, confirmar } = comModal();

  confirmar.focus();
  assert.equal(doc.teclar('Tab').defaultPrevented, true);
  assert.equal(doc.activeElement, x);

  assert.equal(doc.teclar('Tab', { shiftKey: true }).defaultPrevented, true);
  assert.equal(doc.activeElement, confirmar);
});

test('no meio do modal o Tab e o do navegador; com o foco fora da lista, ele volta ao modal', () => {
  const { doc, x, confirmar } = comModal();

  assert.equal(doc.teclar('Tab').defaultPrevented, false);
  assert.equal(doc.teclar('Tab', { shiftKey: true }).defaultPrevented, false);

  doc.activeElement = doc.body; // clique num texto do modal
  doc.teclar('Tab');
  assert.equal(doc.activeElement, x);

  doc.activeElement = doc.body;
  doc.teclar('Tab', { shiftKey: true });
  assert.equal(doc.activeElement, confirmar);
});

test('botao desabilitado nao conta como ultimo elemento', () => {
  const { doc, x, confirmar } = comModal();
  confirmar.disabled = true;
  doc.querySelector('[data-acao="cancelar"]').focus();

  doc.teclar('Tab');

  assert.equal(doc.activeElement, x);
});

test('o fundo fica inerte com o modal aberto e volta ao normal ao fechar', () => {
  const { doc, abrir, modal } = comModal();
  const inerte = (seletor) => doc.querySelector(seletor).hasAttribute('inert');

  ['#pular', 'header', 'main', 'footer'].forEach((s) => assert.equal(inerte(s), true, s));
  assert.equal(inerte('.modal-fundo'), false);
  assert.equal(inerte('.avisos-flutuantes'), false);
  abrir.focus();
  assert.equal(doc.activeElement.id, 'motivo', 'o fundo nao recebe foco');

  modal.fechar();

  ['#pular', 'header', 'main'].forEach((s) => assert.equal(inerte(s), false, s));
  assert.equal(inerte('footer'), true, 'o que ja era inerte continua inerte');
});

test('Esc fecha e devolve o foco ao botao que abriu; depois disso o teclado fica livre', () => {
  const { doc, abrir } = comModal();

  doc.teclar('Escape');

  assert.equal(doc.querySelector('.modal-fundo'), null);
  assert.equal(doc.activeElement, abrir);
  assert.equal(doc.teclar('Tab').defaultPrevented, false);
});

test('fechar pelo X, por Voltar ou ao confirmar tambem devolve o foco', () => {
  ['.modal-fechar', '[data-acao="cancelar"]', '[data-acao="confirmar"]'].forEach((seletor) => {
    const { doc, abrir } = comModal();
    doc.querySelector(seletor).click();
    assert.equal(doc.querySelector('.modal-fundo'), null, seletor);
    assert.equal(doc.activeElement, abrir, seletor);
  });
});

test('aoConfirmar devolvendo false mantem o modal aberto e o fundo inerte', () => {
  const { doc, confirmar } = comModal({ aoConfirmar: () => false });
  confirmar.click();
  assert.ok(doc.querySelector('.modal-fundo'));
  assert.equal(doc.querySelector('main').hasAttribute('inert'), true);
});

test('erro exibido sobre o modal pode ser alcancado e fechado pelo teclado', () => {
  const { janela, doc, confirmar } = comModal();
  janela.UI.toast('Sem conexao.', 'erro');
  const fecharAviso = doc.querySelector('.toast-fechar');

  confirmar.focus();
  doc.teclar('Tab');
  assert.equal(doc.activeElement, fecharAviso);

  fecharAviso.click();
  assert.equal(doc.activeElement.id, 'motivo', 'volta ao campo em que o foco estava');

  // Erro que ja estava na tela antes do modal: a origem dele ficou inerte.
  const outra = criarPagina(HTML);
  outra.document.getElementById('abrir').focus();
  outra.UI.toast('Erro antigo.', 'erro');
  outra.UI.abrirModal({ titulo: 'Aceitar' });
  outra.document.querySelector('.toast-fechar').click();
  assert.equal(outra.document.activeElement, outra.document.querySelector('.modal-fechar'));
});
