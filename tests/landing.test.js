'use strict';
// Landing: rodapé credita Matheus Souza (node --test tests/)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '../public/index.html'), 'utf8');

test('landing: rodapé credita Matheus Souza', () => {
  assert.match(html, /<em class="dev-name">Matheus Souza<\/em>/);
  const i = html.indexOf('feito por');
  assert.ok(i > -1, 'trecho "feito por" existe');
  const trecho = html.slice(i, html.indexOf('</p>', i));
  assert.ok(!/Sue|Mari/.test(trecho), 'o crédito não cita mais Sue nem Mari');
  assert.ok(!/class="nm"|data-n=/.test(trecho), 'landing.js não reescreve o nome');
});

test('landing: seções Solo e Casal têm cada uma o chat com o Patolino', () => {
  assert.match(html, /<section[^>]*data-chat="solo"/);
  assert.match(html, /<section[^>]*data-chat="casal"/);
  assert.equal((html.match(/class="duo-chat"/g) || []).length, 2);
  assert.equal((html.match(/class="dchat-body"/g) || []).length, 2);
  assert.ok(!/duo-modes/.test(html), 'sem alternador Solo/Casal');
  assert.ok(!/class="dc"/.test(html), 'cartões antigos removidos');
});

test('landing: menu tem a gota líquida (nav-goo.js + estilos)', () => {
  assert.match(html, /<script src="\/assets\/js\/nav-goo\.js" defer><\/script>/);
  const js = fs.readFileSync(path.join(__dirname, '../public/assets/js/nav-goo.js'), 'utf8');
  assert.match(js, /lp-goo/);
  const css = fs.readFileSync(path.join(__dirname, '../public/assets/css/landing.css'), 'utf8');
  assert.match(css, /\.goo-l\s*\{/);
});
