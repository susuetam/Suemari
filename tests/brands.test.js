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

test('Mercado Livre tem logo guardada no app', async () => {
  const { brandOf } = await load();
  assert.equal(brandOf('Mercado Livre')?.logo, '/assets/logos/mercado-livre.png');
  assert.equal(brandOf('MERCADO LIVRE*COMPRA')?.name, 'Mercado Livre');
  assert.ok(require('node:fs').existsSync(path.join(__dirname, '..', 'public', 'assets', 'logos', 'mercado-livre.png')));
});

test('Mercadinho do Prédio virou Easy Market, com logo do app e aviso', async () => {
  const { brandOf, brandIcon, BRAND_NOTE } = await load();
  const b = brandOf('Mercadinho do prédio');
  assert.equal(b?.name, 'Easy Market');
  assert.equal(brandOf('EASY MARKET')?.name, 'Easy Market');
  assert.match(brandIcon(b), /\/assets\/logos\/easy-market\.png/);
  assert.match(BRAND_NOTE['Easy Market'], /mercadinho do prédio/);
  const { canonicalMerchant, renamedName } = require('../server/merchants');
  assert.equal(canonicalMerchant('mercadinho do predio'), 'Easy Market');
  assert.equal(canonicalMerchant('easy market'), 'Easy Market');
  assert.equal(renamedName('Mercadinho do Prédio'), 'Easy Market');
  assert.equal(renamedName('Compra no mercado'), null);
});

test('Google e Google One apontam para o ícone do google.com', async () => {
  const { brandOf } = await load();
  assert.equal(brandOf('Google')?.name, 'Google');
  assert.equal(brandOf('Google Ai Pro')?.name, 'Google');
  assert.equal(brandOf('Google One')?.name, 'Google One');
  assert.equal(brandOf('Google')?.domain, 'google.com');
});

test('bancos de empréstimo reconhecidos (BMG, Facio, Pan, Caixa depois de "Empréstimo")', async () => {
  const { brandOf } = await load();
  assert.equal(brandOf('Empréstimo BMG')?.name, 'Banco BMG');
  assert.equal(brandOf('Facio')?.domain, 'facio.com.br');
  assert.equal(brandOf('Consignado Banco Pan')?.name, 'Banco Pan');
  assert.equal(brandOf('Empréstimo Caixa')?.name, 'Caixa');
  assert.equal(brandOf('Empréstimo Itaú')?.name, 'Itaú');
  assert.equal(brandOf('Panificadora Real'), null);
});

test('Amigão, Casa & Lazer e Americanas usam o logo guardado no app', async () => {
  const { brandOf, brandIcon } = await load();
  const { canonicalMerchant } = require('../server/merchants');
  assert.equal(brandOf('Amigão')?.name, 'Amigão');
  assert.equal(brandOf('O AMIGAO')?.name, 'Amigão');
  assert.match(brandIcon(brandOf('Amigão')), /\/assets\/logos\/amigao\.png/);
  assert.equal(canonicalMerchant('amigao'), 'Amigão');
  assert.equal(brandOf('Casa Lazer')?.name, 'Casa & Lazer');
  assert.equal(brandOf('CASA E LAZER')?.name, 'Casa & Lazer');
  assert.match(brandIcon(brandOf('Casa & Lazer')), /\/assets\/logos\/casa-e-lazer\.png/);
  assert.equal(canonicalMerchant('Casa Lazer'), 'Casa & Lazer');
  assert.equal(canonicalMerchant('casa e lazer'), 'Casa & Lazer');
  assert.equal(canonicalMerchant('Casa&Video'), 'Casa&Video');
  assert.match(brandIcon(brandOf('Lojas Americanas')), /\/assets\/logos\/americanas\.png/);
});

test('Ingresso.com tem marca própria, separada da Sympla, com site', async () => {
  const { brandOf } = await load();
  assert.equal(brandOf('Ingresso.com')?.name, 'Ingresso.com');
  assert.equal(brandOf('INGRESSO.COM SP')?.name, 'Ingresso.com');
  assert.equal(brandOf('Ingresso.com').domain, 'ingresso.com');
  assert.equal(brandOf('Sympla')?.name, 'Sympla');
});
