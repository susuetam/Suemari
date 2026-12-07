'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { cleanReceipt } = require('../server/ai');

test('IA: data inexistente é descartada', () => {
  assert.equal(cleanReceipt({ date: '2026-02-31' }).date, null);
  assert.equal(cleanReceipt({ date: '2026-02-28' }).date, '2026-02-28');
});
