'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { cleanRead, applyAliases, learnFrom, renameAliases } = require('../server/learn');
const { normalize } = require('../server/db');

const empty = () => ({ stores: {}, items: {} });
const CNPJ = '06057223000100';
const read = (over = {}) => cleanRead({ merchant: 'Sendas Distribuidora', legal: 'Sendas Distribuidora SA', cnpj: CNPJ, items: [], ...over });
/** Leitura nova como o servidor monta: loja, nome, itens e `read` com o texto impresso. */
const receipt = (over = {}) => {
  const r = read(over);
  return { merchant: r.merchant, name: r.merchant, items: r.items.map((i) => i.line), read: r };
};
const burger = { raw: 'HAMBURGUER MAT 150G', line: '2x Hambúrguer Mate 150g' };
const two = [{ raw: 'ARZ 5KG', line: 'Arroz 5kg' }, { raw: 'FJ 1KG', line: 'Feijão 1kg' }];

test('banco: espaço sem apelidos ganha os dois mapas', () => {
  assert.deepEqual(normalize({}).aliases, empty());
});

test('loja: corrige uma vez e vale depois', () => {
  const a = empty();
  learnFrom(a, read(), { merchant: 'Assaí', description: '' });
  const next = applyAliases(a, receipt({ merchant: 'Sendas Dist', legal: '' }));
  assert.equal(next.merchant, 'Assaí');
  assert.equal(next.name, 'Assaí');
});

test('loja: sem CNPJ, vale pela razão social ou pelo nome lido', () => {
  const a = empty();
  learnFrom(a, read(), { merchant: 'Assaí', description: '' });
  assert.equal(applyAliases(a, receipt({ cnpj: '', merchant: 'Outro Texto' })).merchant, 'Assaí');
  assert.equal(applyAliases(a, receipt({ cnpj: '', legal: '' })).merchant, 'Assaí');
});

test('item: mesmo texto na mesma loja', () => {
  const a = empty();
  learnFrom(a, read({ items: [burger] }), { merchant: 'Assaí', description: '2x Hambúrguer Maturatta 150g' });
  const next = applyAliases(a, receipt({ items: [{ ...burger, line: '3x Hambúrguer Mate 150g' }] }));
  assert.deepEqual(next.items, ['3x Hambúrguer Maturatta 150g']);
  assert.equal(next.read.items[0].line, '3x Hambúrguer Maturatta 150g');
  const other = applyAliases(a, receipt({ cnpj: '11111111000111', legal: 'Outra SA', merchant: 'Mercado Outro', items: [burger] }));
  assert.deepEqual(other.items, ['2x Hambúrguer Mate 150g']);
});

test('item: a linha "… e mais N itens" não conta', () => {
  const a = empty();
  learnFrom(a, read({ items: [burger] }), { merchant: 'Assaí', description: '2x Hambúrguer Maturatta 150g\n… e mais 4 itens' });
  assert.deepEqual(applyAliases(a, receipt({ items: [burger] })).items, ['2x Hambúrguer Maturatta 150g']);
});

test('CNPJ errado (maquininha, app): a nova correção sobrescreve', () => {
  const a = empty();
  learnFrom(a, read(), { merchant: 'Assaí', description: '' });
  learnFrom(a, applyAliases(a, receipt()).read, { merchant: 'Padaria do Zé', description: '' });
  assert.equal(applyAliases(a, receipt()).merchant, 'Padaria do Zé');
  // voltar para o nome que veio na nota também vale
  learnFrom(a, applyAliases(a, receipt()).read, { merchant: 'Sendas Distribuidora', description: '' });
  assert.equal(applyAliases(a, receipt()).merchant, 'Sendas Distribuidora');
});

test('linhas reordenadas ou apagada e outra digitada não ensinam', () => {
  const three = [...two, { raw: 'OLEO 900', line: 'Óleo 900ml' }];
  const a = empty();
  learnFrom(a, read({ items: three }), { merchant: 'Sendas Distribuidora', description: 'Feijão 1kg\nArroz 5kg\nÓleo 900ml' });
  assert.deepEqual(a, empty());
  learnFrom(a, read({ items: three }), { merchant: 'Sendas Distribuidora', description: 'Feijão 1kg\nÓleo 900ml\nSabão em pó' });
  assert.deepEqual(a, empty());
});

test('linhas repetidas: corrigir uma delas ensina', () => {
  const a = empty();
  learnFrom(a, read({ items: [burger, burger] }), { merchant: 'Assaí', description: '2x Hambúrguer Maturatta 150g\n2x Hambúrguer Mate 150g' });
  assert.equal(Object.keys(a.items).length, 1);
});

test('quantidade de linhas diferente não ensina item', () => {
  const a = empty();
  learnFrom(a, read({ items: two }), { merchant: 'Assaí', description: 'Arroz Tio João 5kg' });
  assert.deepEqual(a.items, {});
});

test('nota sem CNPJ, razão social ou loja não quebra nem cria chave vazia', () => {
  const a = empty();
  learnFrom(a, cleanRead({ items: [burger] }), { merchant: 'Assaí', description: '2x Hambúrguer Maturatta 150g' });
  assert.deepEqual(a.stores, {});
  assert.equal(Object.keys(a.items).length, 1);
  assert.doesNotThrow(() => applyAliases(a, { merchant: '', name: '', items: [], read: cleanRead({}) }));
  assert.doesNotThrow(() => applyAliases(undefined, receipt()));
});

test('loja salva em branco não aprende loja nem item', () => {
  const a = empty();
  learnFrom(a, read({ items: [burger] }), { merchant: '', description: '2x Hambúrguer Maturatta 150g' });
  assert.deepEqual(a, empty());
});

test('learn forjado ou gigante é cortado e ignorado', () => {
  for (const x of [null, undefined, 'x', 7, []]) assert.equal(cleanRead(x), null);
  const r = cleanRead({ merchant: { toString: 1 }, legal: 'L'.repeat(500), cnpj: '123', items: [null, 5, ...Array(500).fill({ raw: 'r'.repeat(500), line: 'l'.repeat(500) })] });
  assert.equal(r.merchant, '');
  assert.equal(r.legal.length, 80);
  assert.equal(r.cnpj, '');
  assert.ok(r.items.length <= 60);
  assert.ok(r.items.every((i) => i.raw.length <= 80 && i.line.length <= 80));
  assert.deepEqual(cleanRead({ items: 'nada' }).items, []);
  const a = empty();
  learnFrom(a, null, { merchant: 'Assaí', description: 'x' });
  assert.deepEqual(a, empty());
});

test('no máximo 500 apelidos: sai o mais antigo, mesmo se o banco embaralhar as chaves', () => {
  let a = empty();
  for (let i = 0; i < 501; i++) {
    learnFrom(a, cleanRead({ cnpj: String(10_000_000_000_000 + (i === 0 ? 900 : i)) }), { merchant: 'Loja', description: '' });
    if (i === 250) a = { ...a, stores: Object.fromEntries(Object.entries(a.stores).sort(([x], [y]) => x.localeCompare(y))) };
  }
  assert.equal(Object.keys(a.stores).length, 500);
  assert.ok(!a.stores['c:10000000000900'], 'o primeiro saiu');
  assert.ok(a.stores['c:10000000000001']);
});

test('renomear leva os apelidos', () => {
  const a = empty();
  learnFrom(a, read({ items: [burger] }), { merchant: 'Assaí', description: '2x Hambúrguer Maturatta 150g' });
  renameAliases(a, 'assai', 'Assaí Taquara');
  const next = applyAliases(a, receipt({ items: [burger] }));
  assert.equal(next.merchant, 'Assaí Taquara');
  assert.deepEqual(next.items, ['2x Hambúrguer Maturatta 150g']);
});

test('item já aprendido sai da lista de dúvidas', () => {
  const a = empty();
  learnFrom(a, read({ items: [burger] }), { merchant: 'Assaí', description: '2x Hambúrguer Maturatta 150g' });
  const next = applyAliases(a, { ...receipt({ items: [burger, two[0]] }), doubts: [burger.line, two[0].line] });
  assert.deepEqual(next.doubts, [two[0].line]);
});
