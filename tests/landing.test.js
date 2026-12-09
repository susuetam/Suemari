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

test('landing: seção Sozinho ou a dois é um chat com o Patolino', () => {
  assert.match(html, /class="duo-chat"/);
  assert.match(html, /id="dchat-body"/);
  const modes = html.slice(html.indexOf('class="duo-modes'), html.indexOf('class="duo-chat"'));
  assert.match(modes, /<button[^>]*data-mode="solo"/);
  assert.match(modes, /<button[^>]*data-mode="casal"/);
  assert.ok(!/class="dc"/.test(html), 'cartões antigos removidos');
});
