'use strict';

// Ajuda, termos de uso e politica de privacidade, e os links para elas.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { criarPagina, executarScript, lerHtml, promessas } = require('./dom');

const STATIC = path.join(__dirname, '..', '..', 'main', 'resources', 'static');
const TODAS = fs.readdirSync(STATIC).filter((f) => f.endsWith('.html'));
const abrir = (arquivo) => criarPagina(/<body>([\s\S]*)<\/body>/.exec(lerHtml(arquivo))[1]);

test('sao 12 paginas, e todas tem no rodape os links para ajuda, termos e politica', () => {
  assert.equal(TODAS.length, 12);
  for (const arquivo of TODAS) {
    const links = abrir(arquivo).document.querySelectorAll('footer a').map((a) => a.getAttribute('href'));
    assert.deepEqual(links, ['ajuda.html', 'termos.html', 'privacidade.html'], arquivo);
  }
});

test('todo link interno aponta para uma pagina e uma secao que existem', () => {
  for (const arquivo of TODAS) {
    for (const a of abrir(arquivo).document.querySelectorAll('a')) {
      const [destino, secao] = a.getAttribute('href').split('#');
      if (destino.startsWith('javascript:')) continue;
      const pagina = (destino || arquivo).split('?')[0];
      assert.ok(TODAS.includes(pagina), `${arquivo} -> ${pagina}`);
      if (secao) assert.ok(abrir(pagina).document.getElementById(secao), `${arquivo} -> ${pagina}#${secao}`);
    }
  }
});

for (const arquivo of ['ajuda.html', 'termos.html', 'privacidade.html']) {
  test(arquivo + ': um so h1 e o link de pular no inicio', () => {
    const { document: doc } = abrir(arquivo);
    assert.equal(doc.querySelectorAll('h1').length, 1);
    assert.equal(doc.body.children[0].className, 'pular-conteudo');
    assert.equal(doc.getElementById('conteudo').tagName, 'MAIN');
  });

  test(arquivo + ': percentual e prazo vem do servidor', async () => {
    const janela = abrir(arquivo);
    janela.Api = {
      iniciar: () => Promise.resolve({ modo: 'servidor', sessao: null }),
      regras: () => Promise.resolve({ percentualComissao: 12.5, prazoConfirmacaoDias: 5 }),
    };
    executarScript(janela, 'pagina-texto.js');
    await promessas();

    janela.document.querySelectorAll('[data-percentual-comissao]').forEach((el) => assert.equal(el.textContent, '12,5%'));
    janela.document.querySelectorAll('[data-prazo-dias]').forEach((el) => assert.equal(el.textContent, '5 dias'));
  });
}

test('termos e politica terminam com o aviso de modelo academico', () => {
  for (const arquivo of ['termos.html', 'privacidade.html']) {
    const blocos = abrir(arquivo).document.querySelector('.texto-corrido').children;
    assert.equal(blocos.at(-1).textContent.replace(/\s+/g, ' ').trim(),
      'Modelo simplificado para fins acadêmicos; deve ser revisado por assessoria jurídica antes de uso comercial.');
  }
});

test('cadastro: termos e politica abrem em outra aba, sem perder o que foi preenchido', () => {
  const links = abrir('criar-conta.html').document.getElementById('aceite').closest('label').querySelectorAll('a');
  assert.deepEqual(links.map((a) => a.getAttribute('href')), ['termos.html', 'privacidade.html']);
  links.forEach((a) => {
    assert.equal(a.getAttribute('target'), '_blank');
    assert.match(a.textContent, /abre em outra aba/);
  });
});
