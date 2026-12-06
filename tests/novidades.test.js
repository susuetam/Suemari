'use strict';
// Novidades: conteúdo do arquivo public/assets/novidades.json (node --test tests/)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '..', 'public', 'assets', 'novidades.json');
const entries = () => JSON.parse(fs.readFileSync(file, 'utf8')).entries;

test('novidades: JSON válido com lista de entradas', () => {
  const e = entries();
  assert.ok(Array.isArray(e) && e.length > 0);
});

test('novidades: ids únicos e formato AAAA-MM-DD-n', () => {
  const e = entries();
  assert.equal(new Set(e.map((x) => x.id)).size, e.length);
  for (const x of e) assert.match(x.id, /^\d{4}-\d{2}-\d{2}-\d+$/);
});

test('novidades: datas válidas, iguais ao prefixo do id e da mais nova para a mais antiga', () => {
  const e = entries();
  for (const x of e) {
    assert.match(x.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(new Date(x.date + 'T00:00:00Z').toISOString().slice(0, 10), x.date);
    assert.ok(x.id.startsWith(x.date + '-'));
  }
  for (let i = 1; i < e.length; i++) assert.ok(e[i - 1].date >= e[i].date, `fora de ordem em ${e[i].id}`);
});

test('novidades: kind só novo ou correcao e texto entre 8 e 160 caracteres', () => {
  for (const x of entries()) {
    assert.ok(['novo', 'correcao'].includes(x.kind), x.id);
    assert.ok(typeof x.text === 'string' && x.text.length >= 8 && x.text.length <= 160, x.id);
  }
});

test('novidades: sem termos técnicos', () => {
  const bad = /\b(commit|refactor|endpoint|sql|deploy|api|css|html|javascript|json|bug|cache)\b/i;
  for (const x of entries()) assert.ok(!bad.test(x.text), `termo técnico em ${x.id}: ${x.text}`);
});
