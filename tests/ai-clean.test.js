'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { cleanReceipt } = require('../server/ai');

test('IA: data inexistente é descartada', () => {
  assert.equal(cleanReceipt({ date: '2026-02-31' }).date, null);
  assert.equal(cleanReceipt({ date: '2026-02-28' }).date, '2026-02-28');
});

test('IA: cartão é validado contra os cartões passados, sem estado global', () => {
  assert.equal(cleanReceipt({ card: 'nubank' }, [{ key: 'nubank', label: 'Nubank' }]).card, 'nubank');
  assert.equal(cleanReceipt({ card: 'nubank' }, [{ key: 'itau', label: 'Itaú' }]).card, null);
  assert.equal(cleanReceipt({ card: 'nubank' }).card, null);
});

test('IA: item com texto impresso e dúvida', () => {
  const r = cleanReceipt({ merchant: 'Sendas Distribuidora', legalName: 'Sendas Distribuidora SA', cnpj: '06.057.223/0001-00', items: [
    { raw: 'HAMBURGUER MAT 150G', name: '2x Hambúrguer Mat 150g', doubt: true },
    { raw: 'ARZ 5KG', name: 'Arroz 5kg', doubt: false },
  ] });
  assert.deepEqual(r.items, ['2x Hambúrguer Mat 150g', 'Arroz 5kg']);
  assert.deepEqual(r.doubts, ['2x Hambúrguer Mat 150g']);
  assert.equal(r.read.cnpj, '06057223000100');
  assert.equal(r.read.legal, 'Sendas Distribuidora SA');
  assert.equal(r.read.merchant, r.merchant);
  assert.deepEqual(r.read.items[0], { raw: 'HAMBURGUER MAT 150G', line: '2x Hambúrguer Mat 150g' });
});

test('IA: item em texto simples continua funcionando', () => {
  const r = cleanReceipt({ items: ['Leite 1L', '', null] });
  assert.deepEqual(r.items, ['Leite 1L']);
  assert.deepEqual(r.doubts, []);
  assert.deepEqual(r.read.items, [{ raw: '', line: 'Leite 1L' }]);
});
