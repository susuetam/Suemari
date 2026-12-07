'use strict';
// Notificações: criptografia RFC 8291 (ida e volta), assinatura VAPID e lista de vencimentos.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

process.env.SUEMARI_DATA_DIR ||= fs.mkdtempSync(path.join(os.tmpdir(), 'suemari-push-'));
const store = require('../server/db');
const push = require('../server/push');

/** Lado do navegador: decifra o que o servidor mandou (como o celular faria). */
function decrypt(body, uaEcdh, authSecret) {
  const salt = body.subarray(0, 16);
  const idlen = body[20];
  const asPublic = body.subarray(21, 21 + idlen);
  const ct = body.subarray(21 + idlen);
  const uaPublic = uaEcdh.getPublicKey();
  const shared = uaEcdh.computeSecret(asPublic);
  const ikm = Buffer.from(crypto.hkdfSync('sha256', shared, authSecret, Buffer.concat([Buffer.from('WebPush: info\0'), uaPublic, asPublic]), 32));
  const cek = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
  const d = crypto.createDecipheriv('aes-128-gcm', cek, nonce);
  d.setAuthTag(ct.subarray(ct.length - 16));
  const plain = Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]);
  assert.equal(plain[plain.length - 1], 2, 'delimitador do último registro');
  return plain.subarray(0, plain.length - 1).toString();
}

test('push: mensagem criptografada abre no aparelho', async () => {
  await store.load();
  const ua = crypto.createECDH('prime256v1');
  ua.generateKeys();
  const auth = crypto.randomBytes(16);
  const sub = { endpoint: 'https://push.example.com/x', keys: { p256dh: push.b64u(ua.getPublicKey()), auth: push.b64u(auth) } };
  const msg = JSON.stringify({ title: 'Luz vence amanhã', body: 'R$ 120,00' });
  assert.equal(decrypt(push.encrypt(sub, msg), ua, auth), msg);
});

test('push: chave VAPID é um ponto P-256 e assina ES256', async () => {
  const v = await store.withSpace(null, () => push.vapid());
  const pub = push.unb64u(v.publicKey);
  assert.equal(pub.length, 65);
  assert.equal(pub[0], 4);
  const key = crypto.createPrivateKey({ key: v.privateJwk, format: 'jwk' });
  const sig = crypto.sign('sha256', Buffer.from('oi'), { key, dsaEncoding: 'ieee-p1363' });
  const pubKey = crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: push.b64u(pub.subarray(1, 33)), y: push.b64u(pub.subarray(33)) }, format: 'jwk' });
  assert.ok(crypto.verify('sha256', Buffer.from('oi'), { key: pubKey, dsaEncoding: 'ieee-p1363' }, sig));
});

test('lembrete: lista contas e faturas que vencem nos próximos dias', async () => {
  const db = store.normalize(null, { legacy: true });
  const today = '2026-11-28';
  const base = { kind: 'expense', owner: 'casal', category: 'contas', paymentMethod: 'boleto', type: 'variavel', installments: 1, precision: 'exato', createdBy: 'x', createdAt: today };
  const fake = {
    ...db,
    transactions: [
      { ...base, id: 't1', name: 'Luz', amountCents: 12000, date: '2026-11-20', dueDate: '2026-11-30', status: 'pendente' },
      { ...base, id: 't2', name: 'Água', amountCents: 8000, date: '2026-11-20', dueDate: '2026-12-20', status: 'pendente' },
      { ...base, id: 't3', name: 'Net', amountCents: 9900, date: '2026-11-20', dueDate: '2026-11-29', status: 'pago' },
    ],
  };
  const items = await push.upcoming(fake, today, 2);
  assert.deepEqual(items.map((i) => i.name), ['Luz'], 'só a pendente dentro do prazo');
});

test('lembrete: ignora conta-surpresa e usa o nome do cartão', async () => {
  const db = store.normalize(null, { legacy: true });
  const today = '2026-11-28';
  const base = { kind: 'expense', owner: 'casal', category: 'contas', paymentMethod: 'boleto', type: 'variavel', installments: 1, precision: 'exato', createdBy: 'x', createdAt: today };
  const fake = {
    ...db,
    transactions: [
      { ...base, id: 's1', name: 'Presente', amountCents: 50000, date: '2026-11-20', dueDate: '2026-11-30', status: 'pendente', surpriseUntil: '2026-12-25' },
      { ...base, id: 's2', name: 'Luz', amountCents: 12000, date: '2026-11-20', dueDate: '2026-11-30', status: 'pendente' },
    ],
  };
  const items = await push.upcoming(fake, today, 2);
  assert.deepEqual(items.map((i) => i.name), ['Luz']);
});

test('push: só aceita endereços dos serviços de push conhecidos', () => {
  const ok = ['https://fcm.googleapis.com/fcm/send/abc', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://web.push.apple.com/x', 'https://api.push.apple.com/3/device/x', 'https://wns2-par02p.notify.windows.com/w/?token=x'];
  const bad = ['http://fcm.googleapis.com/x', 'https://push.example.com/x', 'https://fcm.googleapis.com.evil.com/x', 'https://evil.com/fcm.googleapis.com', 'https://169.254.169.254/x', 'https://user:pw@fcm.googleapis.com/x', 'https://notify.windows.com/x', 'nada'];
  for (const u of ok) assert.equal(push.validEndpoint(u), true, u);
  for (const u of bad) assert.equal(push.validEndpoint(u), false, u);
});
