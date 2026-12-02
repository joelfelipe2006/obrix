'use strict';

// O modal de acao so fecha quando a API responde com sucesso.

const test = require('node:test');
const assert = require('node:assert/strict');
const { criarPagina, promessas } = require('./dom');

const HTML = '<main id="conteudo" tabindex="-1"><button id="abrir">Contestar</button></main>';

/** Modal cuja chamada a API so termina quando o teste manda. */
function comModal(opcoes) {
  const janela = criarPagina(HTML);
  const doc = janela.document;
  const chamadas = [];
  const concluidas = [];
  doc.getElementById('abrir').focus();
  janela.UI.abrirModal({
    titulo: 'Contestar a conclusão',
    rotuloConfirmar: 'Enviar contestação',
    corpo: '<textarea id="motivo" name="motivo"></textarea>',
    aoConfirmar: () => new Promise((resolver, rejeitar) => chamadas.push({ resolver, rejeitar })),
    aoConcluir: (r) => concluidas.push(r),
    ...opcoes,
  });
  return {
    doc, chamadas, concluidas,
    modal: () => doc.querySelector('.modal'),
    botao: (seletor) => doc.querySelector(seletor),
    confirmar: doc.querySelector('[data-acao="confirmar"]'),
    erro: () => doc.querySelector('.modal-erro').textContent,
  };
}

test('enquanto a API nao responde, o modal fica aberto e os botoes ficam travados', () => {
  const m = comModal();
  m.confirmar.click();

  assert.ok(m.modal());
  assert.equal(m.confirmar.textContent, 'Enviando...');
  ['[data-acao="confirmar"]', '[data-acao="cancelar"]', '.modal-fechar'].forEach((s) =>
    assert.equal(m.botao(s).disabled, true, s));
  assert.equal(m.doc.activeElement, m.modal(), 'o foco continua no modal');
  assert.equal(m.concluidas.length, 0);
});

test('clicar de novo durante o envio nao repete a acao', () => {
  const m = comModal();
  m.confirmar.click();
  m.confirmar.click();
  assert.equal(m.chamadas.length, 1);
});

test('Esc e clique fora nao fecham o modal durante o envio', () => {
  const m = comModal();
  m.confirmar.click();

  m.doc.teclar('Escape');
  m.botao('.modal-fundo').disparar('mousedown');

  assert.ok(m.modal());
});

test('sem nada focavel durante o envio, o Tab nao sai do modal', () => {
  const m = comModal({ corpo: '<p>Sem campos.</p>' });
  m.confirmar.click();
  assert.equal(m.doc.teclar('Tab').defaultPrevented, true);
  assert.equal(m.doc.activeElement, m.modal());
});

test('no sucesso, fecha, devolve o foco e so entao chama aoConcluir com a resposta', async () => {
  let focoAoConcluir = null;
  const m = comModal({ aoConcluir: (r) => { focoAoConcluir = [m.doc.activeElement.id, r.status]; } });
  m.confirmar.click();
  m.chamadas[0].resolver({ status: 'CONTESTADA' });
  await promessas();

  assert.equal(m.modal(), null);
  assert.deepEqual(focoAoConcluir, ['abrir', 'CONTESTADA']);
});

test('no erro, continua aberto, mostra o erro dentro dele e mantem o que foi digitado', async () => {
  const m = comModal();
  m.botao('#motivo').value = 'A torneira voltou a pingar.';
  m.confirmar.click();
  m.chamadas[0].rejeitar({ mensagem: 'Verifique os campos informados.', campos: ['motivo: inválido'] });
  await promessas();

  assert.ok(m.modal());
  assert.equal(m.erro(), 'Verifique os campos informados. (motivo: inválido)');
  assert.equal(m.botao('.modal-erro').getAttribute('role'), 'alert');
  assert.equal(m.doc.querySelector('.toast-erro'), null, 'o erro nao vira aviso flutuante');
  assert.equal(m.botao('#motivo').value, 'A torneira voltou a pingar.');
  assert.equal(m.concluidas.length, 0);

  assert.equal(m.confirmar.disabled, false);
  assert.equal(m.confirmar.textContent, 'Enviar contestação');
  assert.equal(m.doc.activeElement, m.confirmar);
});

test('depois de um erro da para tentar de novo: o erro some e o sucesso fecha o modal', async () => {
  const m = comModal();
  m.confirmar.click();
  m.chamadas[0].rejeitar({ mensagem: 'Sem conexão.' });
  await promessas();

  m.confirmar.click();
  assert.equal(m.erro(), '');
  m.chamadas[1].resolver({});
  await promessas();

  assert.equal(m.modal(), null);
  assert.equal(m.concluidas.length, 1);
});

test('depois de um erro tambem da para desistir', async () => {
  const m = comModal();
  m.confirmar.click();
  m.chamadas[0].rejeitar({ mensagem: 'Sem conexão.' });
  await promessas();

  m.doc.teclar('Escape');

  assert.equal(m.modal(), null);
  assert.equal(m.doc.activeElement.id, 'abrir');
});
