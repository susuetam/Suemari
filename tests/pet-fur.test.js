'use strict';
// Penugem do Patolino: node --test tests/
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const loadPet = () => import(pathToFileURL(path.join(__dirname, '../public/assets/js/pet.js')).href);

test('penugem completa só em patos grandes (pequenos têm a variante leve)', async () => {
  const { duckSvg } = await loadPet();
  const grande = duckSvg('feliz', undefined, { size: 160 });
  assert.ok(grande.includes('id="fh'));
  assert.ok(grande.includes('clip-path="url(#hc'));
  assert.ok(!duckSvg('feliz', undefined, { size: 34 }).includes('clip-path="url(#wc0'));
  assert.ok(duckSvg('feliz', undefined, { size: 34 }).includes('id="fh'));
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

test('patos pequenos usam a variante leve: mesmos gradientes, poucos fios, nenhum filtro', async () => {
  const { duckSvg } = await loadPet();
  for (const size of [34, 56, 72]) {
    const p = duckSvg('feliz', undefined, { size });
    for (const g of ['fh', 'fb', 'fw', 'fs', 'fg', 'fd', 'ff', 'fk', 'fe', 'fc']) assert.ok(p.includes(`id="${g}d`), `${size}px sem gradiente ${g}`);
    assert.ok(!p.includes('<filter'));
    assert.ok(!p.includes('clip-path="url(#wc0'), 'sem fios internos nas asas');
    const segs = [...p.matchAll(/ d="([^"]*)"/g)].reduce((n, m) => n + (m[1].match(/M/g) || []).length, 0);
    const grande = duckSvg('feliz', undefined, { size: 160 });
    const segsG = [...grande.matchAll(/ d="([^"]*)"/g)].reduce((n, m) => n + (m[1].match(/M/g) || []).length, 0);
    assert.ok(segs < 200 && segs < segsG / 5, `variante leve com ${segs} segmentos (grande: ${segsG})`);
    assert.ok(p.includes('duck-sm'));
  }
  assert.ok(!duckSvg('feliz', undefined, { size: 160 }).includes('duck-sm'));
});

test('variante leve mantém o rig e as classes do boneco', async () => {
  const { duckSvg } = await loadPet();
  const svg = duckSvg('feliz', { head: 'coroa', body: 'capa' }, { size: 72, rig: true });
  for (const cls of ['duck-rig', 'foot-l', 'foot-r', 'duck-body', 'duck-tail', 'wing-l', 'wing-r', 'duck-head', 'duck-cheek', 'duck-eyes', 'duck-beak', 'duck-hat', 'duck-shadow', 'beak-closed', 'beak-open', 'ex-happy', 'duck-cape']) {
    assert.ok(svg.includes(cls), `sem ${cls}`);
  }
});

test('ids únicos por instância e saída determinística (mesmo input, mesma saída exceto o id)', async () => {
  const { duckSvg } = await loadPet();
  const a = duckSvg('feliz', { head: 'cartola', body: 'camiseta' }, { size: 72 });
  const b = duckSvg('feliz', { head: 'cartola', body: 'camiseta' }, { size: 72 });
  const ids = (s) => [...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids(a)).size, ids(a).length, 'ids repetidos dentro do pato');
  assert.ok(!ids(a).some((i) => ids(b).includes(i)), 'ids iguais entre patos');
  const norm = (s) => s.replace(/d\d+/g, 'dN');
  assert.equal(norm(a), norm(b));
});

test('acabamento das peças: máscara alfa, sem filtros SVG, trama de tecido só nas roupas', async () => {
  const { duckSvg, finish } = await loadPet();
  const roupa = duckSvg('feliz', { body: 'camiseta', head: 'coroa' }, { size: 160 });
  assert.ok(roupa.includes('mask-type:alpha'));
  assert.ok(roupa.includes('<pattern'));
  assert.ok(!roupa.includes('<filter'));
  const chapeu = duckSvg('feliz', { head: 'coroa' }, { size: 160 });
  assert.ok(chapeu.includes('mask-type:alpha') && !chapeu.includes('<pattern'));
  assert.ok(!duckSvg('feliz', { head: 'coroa' }, { size: 160, fur: false }).includes('mask-type:alpha'));
  const f = finish('<circle r="5"/>', 'x1', [0, 0, 10, 10]);
  assert.ok(f.includes('<use href="#fix1"/>') && f.split('<circle').length === 2, 'não duplica o desenho');
});

test('todas as cores × humores × itens montam sem lançar (tamanhos 34, 72 e 160)', async () => {
  const { duckSvg, DUCK_COLORS, ITEMS } = await loadPet();
  for (const size of [34, 72, 160]) {
    for (const color of Object.keys(DUCK_COLORS)) {
      for (const mood of ['feliz', 'radiante', 'festa', 'preocupado', 'triste', 'sono']) {
        assert.ok(duckSvg(mood, { color }, { size, rig: size > 100 }).includes('</svg>'));
      }
    }
    for (const [slot, list] of Object.entries(ITEMS)) {
      for (const [k] of list) {
        const svg = duckSvg('feliz', { [slot]: k }, { size });
        assert.equal(svg.split('<svg').length - 1, 1, `${slot}/${k}`);
        assert.ok(!svg.includes('<filter') && !svg.includes('undefined') && !svg.includes('NaN'), `${slot}/${k}`);
      }
    }
  }
});
