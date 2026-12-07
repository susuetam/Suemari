'use strict';
// Enfeites de Natal do Patolino: node --test tests/
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '../public/assets/js/pet.js')).href);

test('época de Natal vai de 1/12 a 6/1', async () => {
  const { isChristmasSeason } = await load();
  for (const d of ['2026-12-01', '2026-12-25', '2026-12-31', '2027-01-01', '2027-01-06']) assert.equal(isChristmasSeason(d), true, d);
  for (const d of ['2026-11-30', '2027-01-07', '2026-06-15']) assert.equal(isChristmasSeason(d), false, d);
});

test('enfeites aparecem atrás do pato', async () => {
  const { duckSvg } = await load();
  const svg = duckSvg('feliz', undefined, { size: 160, season: true });
  assert.ok(svg.includes('duck-xmas'));
  assert.ok(svg.indexOf('duck-xmas') < svg.indexOf('duck-rig'));
  const noite = duckSvg('feliz', { bg: 'noite' }, { size: 160, season: true });
  assert.ok(noite.includes('duck-bg'));
  assert.ok(noite.indexOf('duck-bg') < noite.indexOf('duck-xmas'));
});

test('desligado ou pequeno, sem enfeites', async () => {
  const { duckSvg } = await load();
  assert.ok(!duckSvg('feliz', undefined, { size: 160, season: false }).includes('duck-xmas'));
  assert.ok(!duckSvg('feliz', undefined, { size: 60 }).includes('duck-xmas'));
});
