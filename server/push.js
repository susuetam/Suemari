'use strict';
/**
 * Notificações no celular (Web Push), sem bibliotecas:
 * - chaves VAPID geradas uma vez e guardadas no banco (db.push.vapid);
 * - conteúdo criptografado no padrão aes128gcm (RFC 8291), como os navegadores exigem;
 * - lembrete diário disparado pelo Cron da Vercel (/api/cron/reminders).
 */
const crypto = require('node:crypto');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const store = require('./db');

const b64u = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64');

function pushState() {
  const db = store.get();
  db.push ||= {};
  db.push.subs = Array.isArray(db.push.subs) ? db.push.subs : [];
  db.push.sent ||= {};
  return db.push;
}

/** Chaves VAPID do app, uma só para todos os espaços, no diretório (cria na primeira vez). */
function vapid() {
  const p = store.dir() || pushState();
  // instalação antiga: aproveita a chave do espaço original (os aparelhos já inscritos continuam valendo)
  if (!p.vapid?.publicKey && store.get()?.push?.vapid?.publicKey) p.vapid = store.get().push.vapid;
  if (!p.vapid?.publicKey || !p.vapid?.privateJwk) {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    const jwk = publicKey.export({ format: 'jwk' });
    p.vapid = {
      publicKey: b64u(Buffer.concat([Buffer.from([4]), unb64u(jwk.x), unb64u(jwk.y)])),
      privateJwk: privateKey.export({ format: 'jwk' }),
      createdAt: new Date().toISOString(),
    };
  }
  return p.vapid;
}

function vapidAuth(endpoint) {
  const v = vapid();
  const aud = new URL(endpoint).origin;
  const header = b64u(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const payload = b64u(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'mailto:suemari@exemplo.com' }));
  const key = crypto.createPrivateKey({ key: v.privateJwk, format: 'jwk' });
  const sig = crypto.sign('sha256', Buffer.from(`${header}.${payload}`), { key, dsaEncoding: 'ieee-p1363' });
  return `vapid t=${header}.${payload}.${b64u(sig)}, k=${v.publicKey}`;
}

/** Criptografa a mensagem para a inscrição (RFC 8291 / RFC 8188). */
function encrypt(sub, plaintext) {
  const uaPublic = unb64u(sub.keys.p256dh);
  const authSecret = unb64u(sub.keys.auth);
  const ecdh = crypto.createECDH('prime256v1');
  const asPublic = ecdh.generateKeys();
  const shared = ecdh.computeSecret(uaPublic);
  const keyInfo = Buffer.concat([Buffer.from('WebPush: info\0'), uaPublic, asPublic]);
  const ikm = Buffer.from(crypto.hkdfSync('sha256', shared, authSecret, keyInfo, 32));
  const salt = crypto.randomBytes(16);
  const cek = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(crypto.hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
  const cipher = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const body = Buffer.concat([cipher.update(Buffer.concat([Buffer.from(plaintext), Buffer.from([2])])), cipher.final(), cipher.getAuthTag()]);
  const rs = Buffer.alloc(4);
  rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([asPublic.length]), asPublic, body]);
}

/** Envia uma notificação. Devolve 'ok', 'gone' (inscrição expirada) ou 'erro'. */
async function sendPush(sub, message) {
  try {
    const res = await fetch(sub.endpoint, {
      method: 'POST',
      headers: {
        Authorization: vapidAuth(sub.endpoint),
        'Content-Encoding': 'aes128gcm',
        'Content-Type': 'application/octet-stream',
        TTL: '86400',
        Urgency: 'normal',
      },
      body: encrypt(sub, JSON.stringify(message)),
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 404 || res.status === 410) return 'gone';
    if (!res.ok) { console.warn('[push]', res.status, (await res.text()).slice(0, 160)); return 'erro'; }
    return 'ok';
  } catch (e) {
    console.warn('[push] falhou:', e.message);
    return 'erro';
  }
}

/** E-mails que têm ao menos um aparelho inscrito. */
function subscribedEmails() {
  return [...new Set(pushState().subs.map((s) => s.email).filter(Boolean))];
}

async function sendTo(email, message) {
  const p = pushState();
  const mine = p.subs.filter((s) => !email || s.email === email);
  const results = await Promise.all(mine.map((s) => sendPush(s, message)));
  const gone = new Set(mine.filter((_, i) => results[i] === 'gone').map((s) => s.endpoint));
  if (gone.size) p.subs = p.subs.filter((s) => !gone.has(s.endpoint));
  return { sent: results.filter((r) => r === 'ok').length, total: mine.length };
}

// ---------------------------------------------------------------------------
// Rotas
// ---------------------------------------------------------------------------
// Só serviços de push conhecidos (impede que o servidor seja usado para chamar endereços internos/aleatórios).
const PUSH_HOSTS = ['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com'];
const PUSH_SUFFIXES = ['.push.apple.com', '.notify.windows.com'];
const validEndpoint = (u) => {
  try {
    const x = new URL(u);
    if (x.protocol !== 'https:' || String(u).length >= 1000 || x.username || x.password) return false;
    const h = x.hostname.toLowerCase();
    return PUSH_HOSTS.includes(h) || PUSH_SUFFIXES.some((s) => h.endsWith(s) && h.length > s.length);
  } catch { return false; }
};

async function pushRoutes({ method, path: p, body }, email, HttpError) {
  if (!p.startsWith('/api/push/')) return undefined;
  const ps = pushState();
  if (method === 'PUT' && p === '/api/push/prefs') {
    const db = store.get();
    db.fun ||= {};
    db.fun.notify ||= {};
    const cur = prefsFor(email);
    const min = body.minCents === undefined ? cur.minCents : Math.round(Number(body.minCents));
    if (!Number.isFinite(min) || min < 0 || min > 100_000_00) throw new HttpError(400, 'Valor mínimo inválido.');
    const next = { partnerTx: body.partnerTx === undefined ? cur.partnerTx : !!body.partnerTx, income: body.income === undefined ? cur.income : !!body.income, minCents: min };
    for (const t of EVENT_TYPES) next[t] = body[t] === undefined ? cur[t] : !!body[t];
    db.fun.notify[email] = next;
    await store.save();
    return { prefs: db.fun.notify[email], fun: db.fun };
  }
  if (method === 'GET' && p === '/api/push/key') {
    const had = !!ps.vapid;
    const key = vapid().publicKey;
    if (!had) await store.save();
    return { key, subscribed: ps.subs.filter((s) => s.email === email).length };
  }
  if (method === 'POST' && p === '/api/push/subscribe') {
    const s = body.subscription || {};
    if (!validEndpoint(s.endpoint) || !s.keys?.p256dh || !s.keys?.auth || String(s.keys.p256dh).length > 200 || String(s.keys.auth).length > 100) {
      throw new HttpError(400, 'Inscrição de notificação inválida.');
    }
    ps.subs = ps.subs.filter((x) => x.endpoint !== s.endpoint);
    ps.subs.push({ endpoint: s.endpoint, keys: { p256dh: String(s.keys.p256dh), auth: String(s.keys.auth) }, email, device: String(body.device || '').slice(0, 60), createdAt: new Date().toISOString() });
    ps.subs = ps.subs.slice(-20);
    await store.save();
    return { ok: true, subscribed: ps.subs.filter((x) => x.email === email).length };
  }
  if (method === 'POST' && p === '/api/push/unsubscribe') {
    ps.subs = ps.subs.filter((x) => !(x.endpoint === body.endpoint && x.email === email));
    await store.save();
    return { ok: true, subscribed: ps.subs.filter((x) => x.email === email).length };
  }
  if (method === 'POST' && p === '/api/push/test') {
    const r = await sendTo(email, { title: 'Quack! Notificações ligadas', body: 'É assim que vou avisar das contas perto de vencer.', url: '/app/painel', tag: 'teste' });
    await store.save();
    if (!r.total) throw new HttpError(400, 'Este aparelho ainda não ativou as notificações.');
    return r;
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Lembrete diário de vencimentos
// ---------------------------------------------------------------------------
const money = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const CARD_NAMES = { itau: 'Itaú', picpay: 'PicPay', bb: 'Banco do Brasil' };

/** Lista contas e faturas que vencem entre hoje e daqui a N dias (e ainda não foram pagas). */
async function upcoming(db, today, daysBefore) {
  const root = path.join(__dirname, '..', 'public', 'assets', 'js');
  const domain = await import(pathToFileURL(path.join(root, 'domain.js')).href);
  const fmt = await import(pathToFileURL(path.join(root, 'fmt.js')).href);
  const state = { ...db, today, users: Object.values(db.users).map((u) => ({ email: u.email, name: u.name })) };
  const limit = fmt.addDays(today, daysBefore);
  const ym = fmt.ymOf(today);
  const out = [];
  const months = ym === fmt.ymOf(limit) ? [ym] : [ym, fmt.ymOf(limit)];
  const seen = new Set();
  for (const m of months) {
    for (const b of domain.monthBills(state, m)) {
      if (b.tx.surpriseUntil && today < b.tx.surpriseUntil) continue;
      if (b.paid || !b.due || b.due > limit || (b.due < today && !b.late)) continue;
      const k = `${b.tx.id}|${b.due}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ key: k, name: b.tx.name, cents: b.cents, due: b.due, late: b.due < today });
    }
  }
  for (const key of Object.keys(db.cards || {})) {
    for (const inv of domain.cardInvoices(state, key, ym, 2)) {
      if (inv.paid || inv.remaining <= 0 || inv.due > limit || inv.due < today) continue;
      out.push({ key: `fatura|${key}|${inv.ym}`, name: `Fatura ${db.cards?.[key]?.label || CARD_NAMES[key] || key}`, cents: inv.remaining, due: inv.due, late: false });
    }
  }
  return out.sort((a, b) => a.due.localeCompare(b.due));
}

function describe(items, today, addDays) {
  const when = (d) => (d < today ? 'atrasada' : d === today ? 'vence hoje' : d === addDays(today, 1) ? 'vence amanhã' : `vence dia ${Number(d.slice(8))}`);
  if (items.length === 1) {
    const i = items[0];
    return { title: `${i.name} ${when(i.due)}`, body: `${money(i.cents)}. Toque para ver e marcar como paga.` };
  }
  const total = items.reduce((s, i) => s + i.cents, 0);
  return {
    title: `${items.length} contas para os próximos dias`,
    body: `${items.slice(0, 3).map((i) => `${i.name} (${when(i.due)})`).join(', ')}${items.length > 3 ? '…' : ''}. Total ${money(total)}.`,
  };
}

/** Chamado pelo Cron da Vercel uma vez por dia. */
async function runReminders(todayISO) {
  const db = store.get();
  const ps = pushState();
  if (!ps.subs.length) return { sent: 0, reason: 'ninguém ativou as notificações' };
  const today = todayISO();
  const fmt = await import(pathToFileURL(path.join(__dirname, '..', 'public', 'assets', 'js', 'fmt.js')).href);
  const daysBefore = Number(db.fun?.reminders?.daysBefore ?? 2);
  const items = (await upcoming(db, today, daysBefore)).filter((i) => ps.sent[`${i.key}|${today}`] === undefined);
  // limpa o histórico de envios com mais de 40 dias
  for (const k of Object.keys(ps.sent)) if (k.slice(-10) < fmt.addDays(today, -40)) delete ps.sent[k];
  // surpresas que são reveladas hoje: avisa quem vai receber
  for (const t of db.transactions || []) {
    if (t.surpriseUntil !== today || ps.sent[`surpresa|${t.id}|${today}`]) continue;
    ps.sent[`surpresa|${t.id}|${today}`] = 1;
    await notifyEvent(t.createdBy, 'surpresas', { title: `Hoje é dia de surpresa! 🎁`, body: `${nameOf(t.createdBy)} preparou algo para você. Abra o Suemari para ver.` });
  }
  if (!items.length) { await store.save(); return { sent: 0, reason: 'nenhuma conta perto de vencer' }; }
  const msg = { ...describe(items, today, fmt.addDays), url: '/app/painel#contas', tag: `contas-${today}` };
  const r = await sendTo(null, msg);
  for (const i of items) ps.sent[`${i.key}|${today}`] = 1;
  await store.save();
  return { ...r, items: items.length };
}

// ---------------------------------------------------------------------------
// Aviso para a outra pessoa quando alguém lança (respeita surpresa e preferências)
// ---------------------------------------------------------------------------
// tipos de aviso que cada pessoa liga/desliga em Ajustes → Notificações (todos ligados por padrão)
const EVENT_TYPES = ['mural', 'curtidas', 'reacoes', 'pagamentos', 'desejos', 'cofrinhos', 'acertos', 'surpresas', 'metas'];
function prefsFor(email) {
  const f = store.get().fun || {};
  const p = (f.notify || {})[email] || {};
  const out = { partnerTx: p.partnerTx !== false, minCents: Number.isFinite(p.minCents) ? p.minCents : 0, income: p.income !== false };
  for (const t of EVENT_TYPES) out[t] = p[t] !== false;
  return out;
}

/** Avisa a outra pessoa (ou `to`) de algo que `authorEmail` fez, se ela não desligou esse tipo. */
async function notifyEvent(authorEmail, type, msg, to = null) {
  try {
    const db = store.get();
    const target = to || store.members().find((e) => e !== authorEmail);
    if (!target || target === authorEmail) return;
    if (!pushState().subs.some((x) => x.email === target)) return;
    if (prefsFor(target)[type] === false) return;
    await sendTo(target, { url: '/app/painel', tag: `${type}-${Date.now()}`, ...msg });
  } catch (e) { console.warn('[push] aviso', type, e.message); }
}
const nameOf = (email) => store.get().users[email]?.name || 'Alguém';
const short = (t, n = 80) => { const x = String(t || '').replace(/\s+/g, ' ').trim(); return x.length > n ? `${x.slice(0, n - 1)}…` : x; };

async function notifyPartner(authorEmail, txs) {
  const db = store.get();
  const ps = pushState();
  const author = db.users[authorEmail];
  const partner = store.members().find((e) => e !== authorEmail);
  if (!author || !partner || !ps.subs.some((s) => s.email === partner)) return;
  const pref = prefsFor(partner);
  if (!pref.partnerTx) return;
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  const list = txs.filter((t) => (t.kind === 'income' ? pref.income : true) && (t.surpriseUntil > today || t.amountCents >= pref.minCents));
  if (!list.length) return;
  const PAY = { pix: 'Pix', debito: 'débito', credito: 'crédito', dinheiro: 'dinheiro', boleto: 'boleto', transferencia: 'transferência', vale: 'vale', pix_auto: 'Pix automático', debito_auto: 'débito automático' };
  let msg;
  if (list.length === 1) {
    const t = list[0];
    if (t.surpriseUntil && t.surpriseUntil > today) {
      msg = { title: `${author.name} lançou uma surpresa`, body: 'Nada de espiar até o dia da revelação! 🤫' };
    } else {
      const who = t.owner === 'casal' ? 'do casal' : t.owner === authorEmail ? `de ${author.name}` : `de ${db.users[t.owner]?.name || 'vocês'}`;
      msg = t.kind === 'income'
        ? { title: `${author.name} lançou uma receita: ${money(t.amountCents)}`, body: `${t.name}${t.payDay ? ` · todo dia ${t.payDay}` : ''}` }
        : { title: `${author.name} lançou ${money(t.amountCents)}${t.installments > 1 ? ` em ${t.installments}x` : ''}`, body: [t.name, t.merchant && t.merchant !== t.name ? t.merchant : '', PAY[t.paymentMethod] || '', `gasto ${who}`].filter(Boolean).join(' · ') };
    }
  } else {
    const visible = list.filter((t) => !(t.surpriseUntil > today));
    const total = visible.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amountCents, 0);
    msg = { title: `${author.name} lançou ${list.length} lançamentos`, body: total ? `${money(total)} em gastos. Toque para ver.` : 'Toque para ver.' };
  }
  await sendTo(partner, { ...msg, url: '/app/painel', tag: `tx-${Date.now()}` });
}

module.exports = {
  notifyPartner,
  notifyEvent,
  nameOf,
  short,
  EVENT_TYPES, validEndpoint, pushRoutes, runReminders, sendTo, subscribedEmails, upcoming, encrypt, vapid, b64u, unb64u };
