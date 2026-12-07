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
