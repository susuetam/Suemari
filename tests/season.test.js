'use strict';
// Datas comemorativas do Patolino: node --test tests/
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const loadSeasons = () => import(pathToFileURL(path.join(__dirname, '../public/assets/js/seasons.js')).href);
const loadPet = () => import(pathToFileURL(path.join(__dirname, '../public/assets/js/pet.js')).href);

test('cada época cai nos dias certos', async () => {
  const { seasonFor } = await loadSeasons();
  const casos = {
    natal: ['2026-12-01', '2026-12-25', '2026-12-31'],
    anonovo: ['2027-01-01', '2027-01-06'],
    carnaval: ['2026-02-12', '2026-02-17', '2027-02-04', '2027-02-09'],
    pascoa: ['2026-03-26', '2026-04-05', '2027-03-28'],
    maes: ['2026-05-03', '2026-05-10'],
    namorados: ['2026-06-05', '2026-06-12'],
    junina: ['2026-06-01', '2026-06-04', '2026-06-13', '2026-06-30'],
    pais: ['2026-08-02', '2026-08-09'],
    criancas: ['2026-10-05', '2026-10-12'],
    halloween: ['2026-10-20', '2026-10-31'],
  };
  for (const [id, dias] of Object.entries(casos)) {
    for (const dia of dias) assert.equal(seasonFor(dia), id, `${dia} deveria ser ${id}`);
  }
});

test('fora das épocas não há enfeite', async () => {
  const { seasonFor } = await loadSeasons();
  for (const d of ['2027-01-07', '2026-02-11', '2026-02-18', '2026-03-25', '2026-04-06', '2026-05-02', '2026-05-11', '2026-07-01', '2026-08-01', '2026-08-10', '2026-10-04', '2026-10-13', '2026-10-19', '2026-11-01', '2026-11-30', '2026-09-15', '2026-03-15']) {
    assert.equal(seasonFor(d), null, d);
  }
});

test('cada época desenha atrás do pato', async () => {
  const { SEASON_IDS, seasonArt } = await loadSeasons();
  const { duckSvg } = await loadPet();
  for (const id of SEASON_IDS) {
    const svg = duckSvg('feliz', { bg: 'noite' }, { size: 160, season: id });
    assert.ok(svg.includes(`data-season="${id}"`), id);
    assert.ok(svg.indexOf('duck-bg') < svg.indexOf('data-season'), `${id}: depois do cenário`);
    assert.ok(svg.indexOf('data-season') < svg.indexOf('duck-rig'), `${id}: antes do pato`);
    assert.ok(seasonArt(id).length > 50, id);
  }
});

test('season true é o Natal; desligado e miniatura ficam sem', async () => {
  const { seasonArt } = await loadSeasons();
  const { duckSvg } = await loadPet();
  assert.ok(duckSvg('feliz', undefined, { size: 160, season: true }).includes('data-season="natal"'));
  assert.ok(!duckSvg('feliz', undefined, { size: 160, season: false }).includes('data-season'));
  assert.ok(!duckSvg('feliz', undefined, { size: 60 }).includes('data-season'));
  assert.equal(seasonArt('inexistente'), '');
});
