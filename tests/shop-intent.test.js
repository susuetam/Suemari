'use strict';
// Pedidos de produto no chat do Patolino: node --test tests/
const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '../public/assets/js/shop-intent.js')).href);

const POSITIVOS = [
  ['patolino, me vê link de liquidificador por até 300 reais', 'liquidificador', 30000],
  ['me dá opções de airfryer até R$ 400', 'airfryer', 40000],
  ['acha um fone bluetooth até 150', 'fone bluetooth', 15000],
  ['procura tênis de corrida menos de 250', 'tênis de corrida', 25000],
  ['Me vê um liquidificador até R$ 300', 'liquidificador', 30000],
  ['me vê um liquidificador', 'liquidificador', null],
  ['quero uma geladeira por até 1.200', 'geladeira', 120000],
  ['me indica um notebook no máximo 1200,50', 'notebook', 120050],
  ['sugere um sofá abaixo de 1,2 mil', 'sofá', 120000],
  ['busca cafeteira por até 2 mil reais', 'cafeteira', 200000],
  ['ache uma TV por até mil', 'tv', 100000],
  ['me passa links de mochila até r$300', 'mochila', 30000],
  ['Patolino, opções de cadeira de escritório por 800 reais', 'cadeira de escritório', 80000],
  ['me da um ventilador por favor', 'ventilador', null],
  ['uma geladeira até 5000', 'geladeira', 500000],
  ['geladeira até R$ 5.000', 'geladeira', 500000],
  ['um fone bluetooth por até 200', 'fone bluetooth', 20000],
  ['tênis de corrida abaixo de 250', 'tênis de corrida', 25000],
  ['uma cafeteira no máximo 300', 'cafeteira', 30000],
  ['notebook gamer menos de 4000', 'notebook gamer', 400000],
  ['pesquise um monitor até 900', 'monitor', 90000],
  ['me ajuda a achar uma chaleira até 100', 'chaleira', 10000],
  ['onde comprar um micro-ondas até 700', 'micro-ondas', 70000],
  ['consegue ver um playstation 5 até 4000 reais', 'playstation 5', 400000],
  ['consegue achar uma airfryer até 400', 'airfryer', 40000],
  ['pode me ver um fone até 150', 'fone', 15000],
  ['dá pra achar uma geladeira até 3000 reais', 'geladeira', 300000],
];
const NEGATIVOS = [
  'Dá pra comprar algo de R$ 300?',
  'Quanto gastei com mercado?',
  'me conta uma piada',
  'Posso comprar um liquidificador de 300 reais?',
  'Como está a fatura do Itaú?',
  'Quais contas vencem?',
  'Quem está ganhando no placar?',
  'Onde dá pra economizar?',
  'oi patolino',
  'quero saber minha meta do mês',
  'me dá um abraço',
  'gastei até 5000',
  'quanto sobrou até hoje',
  'meta até 300',
  'fatura até 300',
  'conta de luz até 300',
  'saldo até amanhã',
  'dá pra comprar geladeira até 300',
  'receita até 5000 no mês',
  'até 300',
  'uma geladeira muito grande e cara que eu queria comprar até 5000',
  '',
];

test('detecta pedidos de produto e o teto de preço', async () => {
  const { parseShopIntent } = await load();
  for (const [txt, query, maxCents] of POSITIVOS) {
    assert.deepEqual(parseShopIntent(txt), { query, maxCents }, txt);
  }
});

test('não dispara para perguntas dos gastos nem conversa solta', async () => {
  const { parseShopIntent } = await load();
  for (const txt of NEGATIVOS) assert.equal(parseShopIntent(txt), null, txt);
  assert.equal(parseShopIntent(null), null);
  assert.equal(parseShopIntent('me vê ' + 'x'.repeat(90)), null);
});
