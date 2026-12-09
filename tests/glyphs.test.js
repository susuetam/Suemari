'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'assets', 'js', 'glyphs.js')).href);
const COLORFUL = new Set(['rainbow', 'dot-green', 'dot-yellow', 'dot-red', 'dot-orange', 'palette']);
const bodyOf = (m, name) => m.gi(name).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');

test('ícones: todo alvo do mapa de emojis existe', async () => {
  const m = await load();
  for (const [emoji, name] of Object.entries(m.EMOJI)) assert.ok(m.ICON_NAMES.includes(name), `${emoji} -> ${name}`);
});

test('ícones: todo ícone tem corpo não vazio', async () => {
  const m = await load();
  assert.ok(m.ICON_NAMES.length >= 247);
  for (const n of m.ICON_NAMES) assert.ok(bodyOf(m, n).length > 10, n);
});

test('ícones: sem .o, style nem stroke-width no corpo', async () => {
  const m = await load();
  for (const n of m.ICON_NAMES) {
    const b = bodyOf(m, n);
    assert.ok(!/class="o[ "]/.test(b), `${n} tem class o`);
    assert.ok(!/style=/.test(b), `${n} tem style`);
    assert.ok(!/stroke-width/.test(b), `${n} tem stroke-width`);
  }
});

test('ícones: todo ícone tem um detalhe .a (menos os de cor própria)', async () => {
  const m = await load();
  for (const n of m.ICON_NAMES) {
    if (COLORFUL.has(n)) continue;
    assert.ok(/class="a"/.test(bodyOf(m, n)), `${n} sem class a`);
  }
});

test('ícones: --ga só aparece quando a cor é o significado', async () => {
  const m = await load();
  assert.ok(!/--ga/.test(m.gi('heart')));
  assert.ok(/--ga:/.test(m.gi('dot-red')));
});
