'use strict';
// Penugem do Patolino: node --test tests/
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const loadPet = () => import(pathToFileURL(path.join(__dirname, '../public/assets/js/pet.js')).href);

test('penugem só liga em patos grandes', async () => {
  const { duckSvg } = await loadPet();
  const grande = duckSvg('feliz', undefined, { size: 160 });
  assert.ok(grande.includes('id="fh'));
  assert.ok(grande.includes('clip-path="url(#hc'));
  assert.ok(!duckSvg('feliz', undefined, { size: 34 }).includes('id="fh'));
  assert.ok(!duckSvg('feliz', undefined, { size: 200, fur: false }).includes('id="fh'));
});

test('todas as cores e humores montam o boneco completo', async () => {
  const { duckSvg, DUCK_COLORS } = await loadPet();
  for (const color of Object.keys(DUCK_COLORS)) {
    for (const mood of ['feliz', 'radiante', 'festa', 'preocupado', 'triste', 'sono']) {
      const svg = duckSvg(mood, { color }, { size: 160, rig: true });
      assert.equal(svg.split('<svg').length - 1, 1);
      assert.equal(svg.split('</svg>').length - 1, 1);
      for (const cls of ['duck-body', 'duck-head', 'wing-l', 'wing-r', 'duck-eyes', 'beak-closed']) {
        assert.ok(svg.includes(cls), `${color}/${mood} sem ${cls}`);
      }
    }
  }
});

test('os fios são determinísticos', async () => {
  const { duckSvg } = await loadPet();
  const maior = (svg) => [...svg.matchAll(/d="([^"]{800,})"/g)].map((m) => m[1]).sort((a, b) => b.length - a.length)[0];
  const a = maior(duckSvg('feliz', undefined, { size: 160 }));
  const b = maior(duckSvg('feliz', undefined, { size: 160 }));
  assert.ok(a);
  assert.equal(a, b);
});

test('asa com manga não ganha fios', async () => {
  const { duckSvg } = await loadPet();
  const svg = duckSvg('feliz', { body: 'camiseta' }, { size: 160 });
  assert.ok(svg.includes('stroke-width="3"'));
  assert.ok(!svg.includes('<g clip-path="url(#wc0'));
  assert.ok(svg.includes('<g clip-path="url(#hc'));
});
