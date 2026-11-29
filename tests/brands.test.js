'use strict';
// Ícones de estabelecimentos: marcas conhecidas e ícone automático para qualquer outro nome.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'assets', 'js', 'brands.js')).href);

test('marcas conhecidas, inclusive escritas de outro jeito', async () => {
  const b = await load();
  assert.equal(b.merchantBrand('tiktok shop').name, 'TikTok Shop');
  assert.equal(b.merchantBrand('TIKTOK').name, 'TikTok');
  assert.equal(b.merchantBrand('Uber *Trip').name, 'Uber');
  assert.equal(b.merchantBrand('Assai Atacadista').name, 'Assaí');
});

test('qualquer outro estabelecimento ganha ícone automático estável', async () => {
  const b = await load();
  assert.equal(b.merchantBrand('Padaria Pão Quente').motif, 'bread');
  assert.equal(b.merchantBrand('Pizzaria Bella Napoli').motif, 'pizza');
  assert.equal(b.merchantBrand('Barbearia do Zé').motif, 'scissors');
  const js = b.merchantBrand('João Silva');
  assert.equal(js.mono, 'JS');
  assert.equal(js.auto, true);
  assert.equal(b.merchantBrand('João Silva').bg, js.bg, 'mesma cor sempre para o mesmo nome');
  assert.equal(b.merchantBrand(''), null);
  assert.ok(!b.brandIcon(b.merchantBrand('<script>x</script>')).includes('<script>'), 'nome escapado no ícone');
});

test('City Farma e Supermarket têm marca e site', async () => {
  const { brandOf } = await load();
  assert.equal(brandOf('City Farma')?.name, 'City Farma');
  assert.equal(brandOf('CITYFARMA COPACABANA')?.name, 'City Farma');
  assert.equal(brandOf('Supermarket')?.domain, 'supermarketrj.com.br');
});

test('Mercadinho da Praça é a Rede Carioca, com logo do app', async () => {
  const { brandOf, brandIcon } = await load();
  const b = brandOf('Mercadinho da Praça');
  assert.equal(b?.name, 'Rede Carioca');
  assert.equal(brandOf('REDE CARIOCA DE MERCADOS')?.name, 'Rede Carioca');
  assert.match(brandIcon(b), /\/assets\/logos\/rede-carioca\.png/);
});
