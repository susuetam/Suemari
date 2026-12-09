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

test('landing: seção Sozinho ou a dois tem interruptor Solo/Casal', () => {
  assert.match(html, /<section class="lp-duo"[^>]*data-mode="solo"/);
  assert.match(html, /<button[^>]*data-mode="solo"/);
  assert.match(html, /<button[^>]*data-mode="casal"/);
  assert.equal((html.match(/class="dc" data-m="solo"/g) || []).length, 6);
  assert.equal((html.match(/class="dc" data-m="casal"/g) || []).length, 6);
});
