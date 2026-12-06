'use strict';
// Esconder valores: máscara de textos com valores em reais (node --test tests/)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'assets', 'js', 'privacy.js')).href);
const fmt = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'assets', 'js', 'fmt.js')).href);

test('maskMoneyText: valor simples, negativo e vários no mesmo texto', async () => {
  const { maskMoneyText: m } = await load();
  assert.equal(m('R$ 1.234,56'), 'R$ ••••');
  assert.equal(m('-R$ 10,00'), '-R$ ••••');
  assert.equal(m('Gastou R$ 5,00 e R$ 7,50'), 'Gastou R$ •••• e R$ ••••');
  assert.equal(m('R$ 1,2 mil'), 'R$ •••• mil');
});

test('maskMoneyText: o que não é valor fica igual', async () => {
  const { maskMoneyText: m } = await load();
  assert.equal(m('12 itens'), '12 itens');
  assert.equal(m('50% da meta'), '50% da meta');
  assert.equal(m(''), '');
});

test('maskMoneyText: formatos reais de money e moneyShort (espaço inseparável)', async () => {
  const { maskMoneyText: m } = await load();
  const { money, moneyShort } = await fmt();
  for (const c of [0, 5, 123456, -1000, 98765432, 1234567890]) {
    for (const s of [money(c), moneyShort(c), `${money(c)} de ${moneyShort(c)}`]) {
      const out = m(s);
      assert.ok(!/\d/.test(out), `vazou: ${JSON.stringify(s)} -> ${JSON.stringify(out)}`);
      assert.ok(out.includes('••••'));
    }
  }
  assert.equal(m(money(123456)), 'R$ ••••');
});

test('maskMoneyText: sem R$ colado, valores soltos e a mesma máscara duas vezes', async () => {
  const { maskMoneyText: m } = await load();
  assert.equal(m('R$ ••••'), 'R$ ••••');
  assert.equal(m('R$100'), 'R$ ••••'.replace(' ', ''));
  assert.equal(m('+R$ 3,00'), '+R$ ••••');
});
