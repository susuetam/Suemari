'use strict';
// Admin persistido, origem dos links e aceitar convite sem duplicar.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

process.env.SUEMARI_DATA_DIR ||= fs.mkdtempSync(path.join(os.tmpdir(), 'suemari-sec-'));
delete process.env.SUEMARI_ADMINS;
const store = require('../server/db');
const auth = require('../server/auth');
const spaces = require('../server/spaces');

test('origin(): ignora x-forwarded-host e usa PUBLIC_URL, localhost ou o padrão', () => {
  const req = (headers) => ({ headers });
  delete process.env.PUBLIC_URL;
  assert.equal(spaces.origin(req({ host: 'evil.com', 'x-forwarded-host': 'evil.com' })), 'https://suemari.vercel.app');
  assert.equal(spaces.origin(req({ host: 'localhost:3000' })), 'http://localhost:3000');
  assert.equal(spaces.origin(req({ host: '127.0.0.1:3000', 'x-forwarded-proto': 'https' })), 'https://127.0.0.1:3000');
  assert.equal(spaces.origin(req({ host: '[::1]:3000' })), 'http://[::1]:3000');
  assert.equal(spaces.origin(req({ host: 'localhost.evil.com' })), 'https://suemari.vercel.app');
  process.env.PUBLIC_URL = 'https://app.exemplo.com/';
  assert.equal(spaces.origin(req({ host: 'evil.com' })), 'https://app.exemplo.com');
  delete process.env.PUBLIC_URL;
});

test('admins: lista criada uma vez com os membros do main e não muda depois', async () => {
  await store.load();
  await store.mutate('dir', (_, dir) => {
    dir.admins = undefined;
    dir.spaces.main = { mode: 'casal', members: ['a@x.com', 'b@x.com'] };
    assert.equal(auth.isAdmin('a@x.com'), true);
    assert.deepEqual(dir.admins, ['a@x.com', 'b@x.com']);
    dir.spaces.main.members = ['b@x.com'];
    dir.spaces.main.members.push('c@x.com');
    assert.equal(auth.isAdmin('a@x.com'), true, 'sair do main não tira o admin');
    assert.equal(auth.isAdmin('c@x.com'), false, 'entrar no main não dá admin');
  });
  process.env.SUEMARI_ADMINS = 'z@x.com';
  await store.mutate('dir', () => {
    assert.equal(auth.isAdmin('z@x.com'), true);
    assert.equal(auth.isAdmin('a@x.com'), false);
  });
  delete process.env.SUEMARI_ADMINS;
});
