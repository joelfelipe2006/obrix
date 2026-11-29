/*
 * DOM minimo para testar o que a interface faz com foco e atributos ARIA.
 * Sem dependencias. Cobre so o que os scripts de static/js usam: arvore de
 * elementos, innerHTML, seletores simples, eventos com propagacao e foco.
 * Nao desenha nada: layout, cores e o Tab nativo sao verificados no navegador.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { criarJanela } = require('./ambiente');

const PASTA_STATIC = path.join(__dirname, '..', '..', 'main', 'resources', 'static');
const SEM_FECHAMENTO = ['input', 'br', 'meta', 'link', 'img'];
const FOCAVEIS = ['input', 'select', 'textarea', 'button'];

const decodificar = (texto) => texto
  .replace(/&times;/g, '×').replace(/&middot;/g, '·').replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/* ------------------------------------------------------------- seletores */

/** Um trecho sem espacos: tag, #id, .classe, [atributo], :not() e :checked. */
function casaSimples(el, trecho) {
  let resto = trecho;
  while (resto) {
    let m;
    if ((m = /^:not\(([^)]+)\)/.exec(resto))) {
      if (casaSimples(el, m[1])) return false;
    } else if ((m = /^:checked/.exec(resto))) {
      if (!el.checked) return false;
    } else if ((m = /^\[([\w-]+)(?:="([^"]*)")?\]/.exec(resto))) {
      if (!el.hasAttribute(m[1])) return false;
      if (m[2] !== undefined && el.getAttribute(m[1]) !== m[2]) return false;
    } else if ((m = /^#([\w-]+)/.exec(resto))) {
      if (el.id !== m[1]) return false;
    } else if ((m = /^\.([\w-]+)/.exec(resto))) {
      if (!el.classList.contains(m[1])) return false;
    } else if ((m = /^[a-z][a-z0-9]*/i.exec(resto))) {
      if (el.tagName !== m[0].toUpperCase()) return false;
    } else {
      throw new Error('Seletor nao suportado pelo DOM de teste: ' + trecho);
    }
    resto = resto.slice(m[0].length);
  }
  return true;
}

function casa(el, seletor) {
  return seletor.split(',').some((opcao) => {
    const trechos = opcao.trim().split(/\s+/);
    if (!casaSimples(el, trechos.pop())) return false;
    let acima = el.parentNode;
    while (trechos.length) {
      while (acima && !casaSimples(acima, trechos[trechos.length - 1])) acima = acima.parentNode;
      if (!acima) return false;
      trechos.pop();
      acima = acima.parentNode;
    }
    return true;
  });
}

/* ------------------------------------------------------------- elementos */

class Elemento {
  constructor(tag, documento) {
    this.tagName = tag.toUpperCase();
    this.ownerDocument = documento;
    this.parentNode = null;
    this.filhos = []; // elementos e textos (string), em ordem
    this.atributos = new Map();
    this.ouvintes = {};
    this.style = {};
    this.checked = false;
    this.valor = '';
    const el = this;
    const classes = () => el.className.split(/\s+/).filter(Boolean);
    this.classList = {
      contains: (c) => classes().includes(c),
      add: (c) => { if (!classes().includes(c)) el.className = classes().concat(c).join(' '); },
      remove: (c) => { el.className = classes().filter((x) => x !== c).join(' '); },
    };
    const atributoDe = (nome) => 'data-' + nome.replace(/[A-Z]/g, (l) => '-' + l.toLowerCase());
    this.dataset = new Proxy({}, {
      get: (_, nome) => {
        const v = el.getAttribute(atributoDe(nome));
        return v === null ? undefined : v;
      },
      set: (_, nome, v) => { el.setAttribute(atributoDe(nome), v); return true; },
    });
  }

  get children() { return this.filhos.filter((f) => f instanceof Elemento); }
  get firstChild() { return this.filhos[0] || null; }
  get id() { return this.getAttribute('id') || ''; }
  set id(v) { this.setAttribute('id', v); }
  get name() { return this.getAttribute('name') || ''; }
  get type() { return this.getAttribute('type') || ''; }
  get className() { return this.getAttribute('class') || ''; }
  set className(v) { this.setAttribute('class', v); }
  get hidden() { return this.hasAttribute('hidden'); }
  set hidden(v) { if (v) this.setAttribute('hidden', ''); else this.removeAttribute('hidden'); }
  get disabled() { return this.hasAttribute('disabled'); }
  set disabled(v) { if (v) this.setAttribute('disabled', ''); else this.removeAttribute('disabled'); }
  get readOnly() { return this.hasAttribute('readonly'); }
  get value() { return this.valor; }
  set value(v) { this.valor = String(v); }

  getAttribute(nome) { return this.atributos.has(nome) ? this.atributos.get(nome) : null; }
  hasAttribute(nome) { return this.atributos.has(nome); }
  removeAttribute(nome) { this.atributos.delete(nome); }
  setAttribute(nome, valor) {
    this.atributos.set(nome, String(valor));
    if (nome === 'value') this.valor = String(valor);
    if (nome === 'checked') this.checked = true;
  }

  appendChild(filho) { return this.insertBefore(filho, null); }
  insertBefore(filho, referencia) {
    filho.remove();
    const i = referencia ? this.filhos.indexOf(referencia) : this.filhos.length;
    this.filhos.splice(i, 0, filho);
    filho.parentNode = this;
    return filho;
  }
  remove() {
    if (!this.parentNode) return;
    // Como no navegador, tirar da pagina o elemento com foco devolve o foco ao body.
    if (this.contains(this.ownerDocument.activeElement)) {
      this.ownerDocument.activeElement = this.ownerDocument.body;
    }
    this.parentNode.filhos = this.parentNode.filhos.filter((f) => f !== this);
    this.parentNode = null;
  }
  contains(outro) {
    for (let el = outro; el; el = el.parentNode) if (el === this) return true;
    return false;
  }

  get textContent() {
    return this.filhos.map((f) => (typeof f === 'string' ? f : f.textContent)).join('');
  }
  set textContent(texto) {
    this.children.forEach((f) => f.remove());
    this.filhos = [String(texto)];
  }
  set innerHTML(html) {
    this.children.forEach((f) => f.remove());
    this.filhos = [];
    const pilha = [this];
    const partes = /<!--[\s\S]*?-->|<(\/?)([a-z][a-z0-9]*)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*\/?>|([^<]+)/gi;
    for (const [, fecha, tag, atributos, texto] of html.matchAll(partes)) {
      const topo = pilha[pilha.length - 1];
      if (texto !== undefined) { topo.filhos.push(decodificar(texto)); continue; }
      if (!tag) continue;
      if (fecha) { pilha.pop(); continue; }
      const el = new Elemento(tag, this.ownerDocument);
      for (const [, nome, valor] of atributos.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) {
        el.setAttribute(nome, decodificar(valor || ''));
      }
      topo.appendChild(el);
      if (!SEM_FECHAMENTO.includes(tag.toLowerCase())) pilha.push(el);
    }
  }

  querySelectorAll(seletor) {
    const achados = [];
    (function descer(el) {
      for (const f of el.children) { if (casa(f, seletor)) achados.push(f); descer(f); }
    })(this);
    return achados;
  }
  querySelector(seletor) { return this.querySelectorAll(seletor)[0] || null; }
  closest(seletor) {
    for (let el = this; el; el = el.parentNode) if (casa(el, seletor)) return el;
    return null;
  }

  /** Elemento inert, escondido, desabilitado ou fora da pagina nao recebe foco. */
  focus() {
    const focavel = FOCAVEIS.includes(this.tagName.toLowerCase()) ||
      this.hasAttribute('tabindex') || (this.tagName === 'A' && this.hasAttribute('href'));
    if (!focavel || this.disabled || this.closest('[inert]') || this.closest('[hidden]')) return;
    if (!this.ownerDocument.body.contains(this)) return;
    this.ownerDocument.activeElement = this;
  }

  addEventListener(tipo, ouvinte) { (this.ouvintes[tipo] = this.ouvintes[tipo] || []).push(ouvinte); }
  removeEventListener(tipo, ouvinte) {
    this.ouvintes[tipo] = (this.ouvintes[tipo] || []).filter((o) => o !== ouvinte);
  }
  disparar(tipo, dados) {
    const evento = {
      type: tipo, target: this, defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true; },
      ...dados,
    };
    for (let el = this; el; el = el.parentNode) {
      (el.ouvintes[tipo] || []).slice().forEach((o) => o(evento));
    }
    (this.ownerDocument.ouvintes[tipo] || []).slice().forEach((o) => o(evento));
    return evento;
  }
  click() { this.focus(); return this.disparar('click'); }
}

function criarDocumento(htmlDoBody) {
  const documento = { ouvintes: {} };
  documento.addEventListener = Elemento.prototype.addEventListener;
  documento.removeEventListener = Elemento.prototype.removeEventListener;
  documento.createElement = (tag) => new Elemento(tag, documento);
  documento.body = new Elemento('body', documento);
  documento.activeElement = documento.body;
  documento.getElementById = (id) => documento.body.querySelector('#' + id);
  documento.querySelector = (s) => documento.body.querySelector(s);
  documento.querySelectorAll = (s) => documento.body.querySelectorAll(s);
  /** Tecla no elemento com foco; devolve o evento, para ver se foi tratado. */
  documento.teclar = (key, dados) => documento.activeElement.disparar('keydown', { key, ...dados });
  documento.body.innerHTML = htmlDoBody || '';
  return documento;
}

/* ---------------------------------------------------------------- janela */

/**
 * "Janela" do ambiente.js com o ui.js, um documento e um relogio manual:
 * avancar(ms) executa os setTimeout que venceriam nesse tempo.
 */
function criarPagina(htmlDoBody) {
  const janela = criarJanela({ scripts: ['ui.js'] });
  let agendados = [];
  let agora = 0;
  janela.document = criarDocumento(htmlDoBody);
  janela.setTimeout = (fn, ms) => { agendados.push({ fn, quando: agora + ms }); };
  janela.avancar = (ms) => {
    agora += ms;
    const vencidos = agendados.filter((a) => a.quando <= agora);
    agendados = agendados.filter((a) => a.quando > agora);
    vencidos.forEach((a) => a.fn());
  };
  return janela;
}

/** Executa o script real de uma tela numa pagina criada por criarPagina. */
function executarScript(janela, nome) {
  const codigo = fs.readFileSync(path.join(PASTA_STATIC, 'js', nome), 'utf8');
  vm.runInContext(codigo, janela, { filename: nome });
}

/** Conteudo de um arquivo HTML de static/. */
function lerHtml(nome) {
  return fs.readFileSync(path.join(PASTA_STATIC, nome), 'utf8');
}

/** Deixa as promessas pendentes terminarem. */
const promessas = () => new Promise((resolver) => setImmediate(resolver));

module.exports = { criarPagina, executarScript, lerHtml, promessas };
