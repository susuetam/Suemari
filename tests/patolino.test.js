'use strict';
// Chat do Patolino: limite diário por pessoa (protege o crédito da IA). node --test tests/
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

process.env.SUEMARI_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'suemari-pato-'));
process.env.AI_GATEWAY_API_KEY = 'teste';
process.env.PATOLINO_DAILY_LIMIT = '2';
delete process.env.SUEMARI_DEMO;

test('passado o limite diário, o chat cai no motor local sem chamar a IA', async () => {
  const { patolinoChat } = require('../server/patolino');
  let calls = 0;
  const realFetch = global.fetch;
  let sent;
  global.fetch = async (url, opt) => { calls++; sent = JSON.parse(opt.body); return { ok: true, json: async () => ({ choices: [{ message: { content: 'quack' } }] }) }; };
  try {
    const ask = (email) => patolinoChat({ body: { messages: [{ role: 'user', content: 'oi' }] }, req: { headers: {} } }, { email, user: { name: 'X' } });
    assert.equal((await ask('a@x.com')).ai, true);
    assert.equal((await ask('a@x.com')).ai, true);
    const third = await ask('a@x.com');
    assert.equal(third.ai, false);
    assert.equal(third.reason, 'limite diário de perguntas');
    assert.equal((await ask('b@x.com')).ai, true, 'o limite é por pessoa');
    assert.equal(calls, 3);
    assert.deepEqual(sent.messages[0].cache_control, { type: 'ephemeral' }, 'sistema + dados vão marcados para cache');
    assert.equal(sent.model, 'anthropic/claude-sonnet-5.5');
  } finally {
    global.fetch = realFetch;
  }
});
