'use strict';

// Confere no HTML real o que precisa valer em todas as telas.

const test = require('node:test');
const assert = require('node:assert/strict');
const { criarPagina, lerHtml } = require('./dom');

const PAGINAS = ['index', 'resultados', 'perfil', 'entrar', 'criar-conta', 'solicitar',
  'painel-cliente', 'painel-prestador', 'minha-conta'];

/** Documento com o <body> da pagina. */
function abrir(nome) {
  const html = lerHtml(nome + '.html');
  return criarPagina(/<body>([\s\S]*)<\/body>/.exec(html)[1]);
}

for (const nome of PAGINAS) {
  test(nome + ': o primeiro elemento e o link que pula para o conteudo', () => {
    const { document: doc } = abrir(nome);

    const link = doc.body.children[0];
    assert.equal(link.tagName, 'A');
    assert.equal(link.textContent, 'Pular para o conteúdo');

    const alvo = doc.getElementById(link.getAttribute('href').slice(1));
    assert.equal(alvo.tagName, 'MAIN');
    assert.equal(alvo.getAttribute('tabindex'), '-1');
  });

  test(nome + ': todo campo obrigatorio tem aria-required e indicacao no rotulo', () => {
    const { document: doc } = abrir(nome);

    doc.querySelectorAll('[required]').forEach((campo) => {
      assert.equal(campo.getAttribute('aria-required'), 'true', campo.id);
      const rotulo = doc.querySelector('label[for="' + campo.id + '"]') || campo.closest('label');
      assert.match(rotulo.textContent, /\*|obrigat/, campo.id);
    });
  });
}

test('faixa de falta de conexao fica acima do cabecalho, mas depois do link de pular', () => {
  const janela = abrir('index');
  janela.UI.montarFaixaSemConexao('Tente de novo.');

  const ordem = janela.document.body.children.slice(0, 3)
    .map((el) => el.className || el.tagName);
  assert.deepEqual(ordem, ['pular-conteudo', 'faixa-erro', 'HEADER']);
});
