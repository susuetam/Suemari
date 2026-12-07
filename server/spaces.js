'use strict';
/**
 * Espaços do Suemari: cada conta vive num espaço Solo (uma pessoa) ou Casal (duas).
 *
 * - Os dados financeiros ficam no espaço; contas, senhas, sessões e convites ficam no diretório.
 * - Modo Casal: quem cria o espaço convida a outra pessoa pelo e-mail. O convite gera um link
 *   de uso único (vale 7 dias) que só funciona para aquele e-mail; ele substitui o código de acesso.
 * - Desvincular: cada pessoa fica com uma cópia (o que é dela + o que era do casal).
 */
const crypto = require('node:crypto');
const store = require('./db');
const auth = require('./auth');
const v = require('./validate');
const mail = require('./mail');

const INVITE_DAYS = 7;
const RESET_HOURS = 24;
const AVATARS = ['🦊', '🐼', '🐨', '🐯', '🦁', '🐸', '🐰', '🐻', '🐧', '🦄'];
const pickAvatar = (email) => AVATARS[parseInt(store.sha(email).slice(0, 6), 16) % AVATARS.length];
const SLOTS = ['sue', 'mari']; // cores de cada pessoa no app (classes CSS)

const token = () => crypto.randomBytes(24).toString('base64url');
const now = () => new Date().toISOString();

/** Endereço público para links de convite/reset. Nunca confia em x-forwarded-host (dá para forjar). */
function origin(req) {
  const env = String(process.env.PUBLIC_URL || '').trim().replace(/\/+$/, '');
  if (env) return env;
  const host = String(req.headers.host || '').trim();
  if (/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)) {
    const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https' ? 'https' : 'http';
    return `${proto}://${host}`;
  }
  return 'https://suemari.vercel.app';
}

// ---------------------------------------------------------------------------
// Contas
// ---------------------------------------------------------------------------
/** Cria a conta (e o espaço, ou entra no espaço do convite). Devolve o token da sessão. */
async function createAccount({ email, name, pass, invite }) {
  const dir = store.dir();
  auth.ensureAdmins(); // congela a lista de admins antes de qualquer mudança no espaço original
  const avatar = pickAvatar(email);
  let spaceId;
  const legacy = dir.accounts[email];
  if (legacy && !legacy.pass && dir.spaces[legacy.spaceId]?.members.includes(email)) {
    // conta criada pela instalação antiga (e-mails fixos) que ainda não tinha senha: só define a senha
    legacy.pass = pass;
    if (!invite) return auth.createSession(email, legacy.spaceId);
  }
  if (invite) {
    spaceId = invite.spaceId;
    await joinSpace(email, { name, avatar }, invite);
  } else {
    spaceId = store.createSpace({ users: { [email]: { email, name, avatar, color: SLOTS[0], createdAt: now() } } });
    dir.spaces[spaceId] = { mode: null, members: [email], createdBy: email, createdAt: now() };
  }
  const prev = dir.accounts[email];
  dir.accounts[email] = { email, name, avatar: prev?.avatar || avatar, color: store.get()?.users?.[email]?.color || SLOTS[0], pass, spaceId, createdAt: prev?.createdAt || now() };
  return auth.createSession(email, spaceId);
}

/** Coloca `email` no espaço do convite (que passa a ser Casal). */
async function joinSpace(email, profile, invite) {
  const dir = store.dir();
  const meta = dir.spaces[invite.spaceId];
  if (!meta) throw httpError(404, 'O espaço desse convite não existe mais.');
  if (meta.members.length >= 2) throw httpError(409, 'Esse espaço já tem duas pessoas.');
  const db = await store.useSpace(invite.spaceId);
  const used = new Set(Object.values(db.users).map((u) => u.color));
  db.users[email] = { email, name: profile.name, avatar: profile.avatar, color: SLOTS.find((c) => !used.has(c)) || SLOTS[1], createdAt: now() };
  meta.members.push(email);
  meta.mode = 'casal';
  meta.joinedAt = now();
  delete dir.invites[invite.key];
  return db;
}

function findInvite(t) {
  if (!t || typeof t !== 'string' || t.length > 80) return null;
  const dir = store.dir();
  const key = store.sha(t);
  const inv = dir.invites[key];
  if (!inv || inv.exp < Date.now()) return null;
  const meta = dir.spaces[inv.spaceId];
  if (!meta || meta.members.length >= 2) return null;
  return { ...inv, key };
}
function findReset(t) {
  if (!t || typeof t !== 'string' || t.length > 80) return null;
  const key = store.sha(t);
  const r = store.dir().resets[key];
  return r && r.exp > Date.now() ? { ...r, key } : null;
}

/** Resumo do espaço para o app. */
function info(session) {
  const dir = store.dir();
  const meta = dir.spaces[session.spaceId] || {};
  const inv = Object.values(dir.invites).find((i) => i.spaceId === session.spaceId && i.exp > Date.now());
  const members = store.members();
  return {
    id: session.spaceId === 'main' ? 'main' : 'own',
    mode: meta.mode || null,
    couple: members.length >= 2,
    invite: inv && members.length < 2 ? { email: inv.email, exp: inv.exp, createdAt: inv.createdAt } : null,
    admin: auth.isAdmin(session.email),
    mail: mail.enabled(),
  };
}

function httpError(status, message) { return Object.assign(new Error(message), { status, expose: true }); }

// ---------------------------------------------------------------------------
// Cópias ao desvincular / ao entrar num casal
// ---------------------------------------------------------------------------
/** Cópia do espaço só com o que fica para `keep` (o que era de `gone` sai; o que era do casal vira de `keep`). */
function copyFor(src, keep, gone) {
  const d = structuredClone(src);
  const goneUser = d.users[gone];
  d.formerUsers = { ...(d.formerUsers || {}), ...(goneUser ? { [gone]: { name: goneUser.name, avatar: goneUser.avatar } } : {}) };
  delete d.users[gone];
  d.transactions = d.transactions.filter((t) => t.owner !== gone).map((t) => {
    const x = { ...t, owner: t.owner === 'casal' ? keep : t.owner, payer: null };
    if (x.reactions) delete x.reactions[gone];
    if (x.surpriseUntil && x.createdBy === gone) x.surpriseUntil = null;
    return x;
  });
  const usedCards = new Set(d.transactions.map((t) => t.card).filter(Boolean));
  for (const [k, c] of Object.entries(d.cards || {})) {
    if (c.owner === gone && !usedCards.has(k)) delete d.cards[k];
    else c.owner = null;
  }
  d.goals = (d.goals || []).filter((g) => g.owner !== gone).map((g) => ({ ...g, owner: g.owner === 'casal' ? 'casal' : g.owner }));
  if (d.fun) {
    d.fun.settlements = [];
    d.fun.split = { mode: 'igual', share: {} };
    if (d.fun.notify) delete d.fun.notify[gone];
    d.fun.bets = {};
  }
  if (d.push) {
    d.push.subs = (d.push.subs || []).filter((s) => s.email !== gone);
    delete d.push.vapid;
  }
  return d;
}

// ---------------------------------------------------------------------------
// Excluir conta
// ---------------------------------------------------------------------------
/**
 * Apaga a conta de `email`. No Casal, a outra pessoa fica com o espaço (agora Solo) e só com o
 * que é dela + o que era do casal. No Solo, os dados do espaço são apagados.
 */
async function deleteAccount(email) {
  const dir = store.dir();
  const a = dir.accounts[email];
  if (!a) throw httpError(404, 'Conta não encontrada.');
  const sid = a.spaceId;
  const meta = dir.spaces[sid];
  if (meta) {
    const db = await store.useSpace(sid);
    const others = meta.members.filter((e) => e !== email);
    const next = others.length
      ? copyFor(db, others[0], email)
      : { version: 1, createdAt: db.createdAt, deleted: true, deletedAt: now(), users: {}, transactions: [], goals: [] };
    for (const k of Object.keys(db)) delete db[k];
    Object.assign(db, next);
    if (others.length) { meta.members = others; meta.mode = 'solo'; } else delete dir.spaces[sid];
  }
  // espaços Solo antigos (de quando a pessoa entrou num casal) também são apagados
  for (const [id, m] of Object.entries(dir.spaces)) {
    if (id !== sid && m.createdBy === email && !m.members.length) {
      const old = await store.useSpace(id).catch(() => null);
      if (old) { for (const k of Object.keys(old)) delete old[k]; Object.assign(old, { version: 1, deleted: true, deletedAt: now(), users: {}, transactions: [], goals: [] }); }
      delete dir.spaces[id];
    }
  }
  for (const [k, sess] of Object.entries(dir.sessions)) if (sess.email === email) delete dir.sessions[k];
  for (const [k, i] of Object.entries(dir.invites)) if (i.by === email || i.email === email || i.spaceId === sid && !dir.spaces[sid]) delete dir.invites[k];
  for (const [k, r] of Object.entries(dir.resets)) if (r.email === email) delete dir.resets[k];
  delete dir.accounts[email];
}

// ---------------------------------------------------------------------------
// Rotas /api/space/* e /api/admin/*
// ---------------------------------------------------------------------------
async function sendInvite(ctx, session, email) {
  const dir = store.dir();
  const db = store.get();
  const meta = dir.spaces[session.spaceId];
  email = auth.normalizeEmail(email);
  if (!v.isEmail(email)) throw httpError(400, 'Digite um e-mail válido para a outra pessoa.');
  if (email === session.email) throw httpError(400, 'Esse é o seu e-mail. Coloque o da outra pessoa.');
  if (meta.members.length >= 2) throw httpError(409, 'Vocês já são um casal no Suemari.');
  const other = dir.accounts[email];
  if (other && dir.spaces[other.spaceId]?.members.length >= 2) throw httpError(409, 'Essa pessoa já está num casal no Suemari.');
  // um convite por espaço: o novo substitui o anterior
  for (const [k, i] of Object.entries(dir.invites)) if (i.spaceId === session.spaceId) delete dir.invites[k];
  const t = token();
  const me = db.users[session.email];
  dir.invites[store.sha(t)] = { email, spaceId: session.spaceId, by: session.email, fromName: me.name, fromAvatar: me.avatar, exp: Date.now() + INVITE_DAYS * 864e5, createdAt: now() };
  meta.mode = 'casal';
  const link = `${origin(ctx.req)}/convite#${t}`;
  await store.save();
  // e-mail é opcional: só sai se a hospedagem tiver um serviço configurado
  const mailed = await mail.sendInvite({ to: email, fromName: me.name, link, exists: !!other?.pass }).catch((e) => { console.warn('[mail] convite:', e.message); return false; });
  return { link, email, mailed, exp: dir.invites[store.sha(t)].exp };
}

async function routes(ctx, session, HttpError) {
  const { method, path, body } = ctx;
  const dir = store.dir();
  auth.ensureAdmins(); // fica gravado no próximo save (antes de qualquer mudança de membros)
  const db = store.get();
  const meta = dir.spaces[session.spaceId];
  const wrap = (e) => { if (e.expose) throw new HttpError(e.status, e.message); throw e; };

  try {
    if (method === 'GET' && path === '/api/space') return { space: info(session) };

    // trocar a própria senha (precisa da senha atual); derruba as outras sessões
    if (method === 'POST' && path === '/api/space/password') {
      const a = dir.accounts[session.email];
      const key = `pw|${session.email}`;
      if (auth.limited(key)) throw httpError(429, 'Muitas tentativas. Espere 15 minutos.');
      if (!auth.verifyPassword(String(body.current || ''), a.pass)) { await auth.fail(key); throw httpError(401, 'Senha atual incorreta.'); }
      const pw = String(body.password || '');
      if (pw.length < 8) throw httpError(400, 'A nova senha precisa ter pelo menos 8 caracteres.');
      if (pw.length > 200) throw httpError(400, 'Senha longa demais.');
      a.pass = auth.hashPassword(pw);
      auth.destroyAllSessions(session.email, session.token);
      await store.save();
      return { ok: true };
    }

    // escolha do modo no primeiro acesso (ou trocar Solo → Casal depois)
    if (method === 'POST' && path === '/api/space/mode') {
      const mode = body.mode === 'casal' ? 'casal' : body.mode === 'solo' ? 'solo' : null;
      if (!mode) throw httpError(400, 'Escolha Solo ou Casal.');
      if (store.members().length >= 2) throw httpError(409, 'Vocês já são um casal. Para voltar ao Solo, use Desvincular.');
      if (body.name) {
        const name = v.str(body.name, 'nome', { required: true, max: 24 });
        db.users[session.email].name = name;
        dir.accounts[session.email].name = name;
      }
      meta.mode = mode;
      if (mode === 'solo') for (const [k, i] of Object.entries(dir.invites)) if (i.spaceId === session.spaceId) delete dir.invites[k];
      let invite = null;
      if (mode === 'casal' && body.partnerEmail) invite = await sendInvite(ctx, session, body.partnerEmail);
      else await store.save();
      return { space: info(session), invite };
    }

    if (method === 'POST' && path === '/api/space/invite') {
      const invite = await sendInvite(ctx, session, body.email);
      return { space: info(session), invite };
    }
    if (method === 'DELETE' && path === '/api/space/invite') {
      for (const [k, i] of Object.entries(dir.invites)) if (i.spaceId === session.spaceId) delete dir.invites[k];
      await store.save();
      return { space: info(session) };
    }

    // aceitar convite com uma conta que já existe
    if (method === 'POST' && path === '/api/space/accept') {
      const inv = findInvite(body.token);
      if (!inv) throw httpError(404, 'Convite inválido ou vencido. Peça um link novo.');
      if (inv.email !== session.email) throw httpError(403, `Esse convite é para ${inv.email}. Entre com essa conta para aceitar.`);
      if (inv.spaceId === session.spaceId) throw httpError(409, 'Você já está nesse espaço.');
      if (meta.members.length >= 2) throw httpError(409, 'Você já está num casal. Desvincule antes de aceitar outro convite.');
      // leva lançamentos, cartões, metas e itens do Cofrinho/Mural do Solo para o casal (o espaço Solo fica guardado, sem ninguém).
      // Idempotente: o que já existe no destino (mesmo id) é pulado, então repetir não duplica.
      const mine = structuredClone(db);
      const me = mine.users[session.email];
      const oldSpaceId = session.spaceId;
      const target = await joinSpace(session.email, { name: me.name, avatar: me.avatar }, inv);
      const cardMap = {};
      for (const [k, c] of Object.entries(mine.cards || {})) {
        if (target.cards[k]?.owner === session.email) { cardMap[k] = k; continue; } // já veio numa tentativa anterior
        const nk = target.cards[k] ? store.id('card') : k;
        cardMap[k] = nk;
        target.cards[nk] = { ...c, owner: session.email };
      }
      const haveTx = new Set(target.transactions.map((t) => t.id));
      for (const t of mine.transactions) {
        if (haveTx.has(t.id)) continue;
        target.transactions.push({ ...t, owner: t.owner === 'casal' ? session.email : t.owner, payer: null, card: t.card ? cardMap[t.card] || t.card : t.card });
      }
      target.goals ||= [];
      const haveGoal = new Set(target.goals.map((g) => g.id));
      for (const g of mine.goals || []) {
        if (haveGoal.has(g.id)) continue;
        target.goals.push({ ...g, owner: g.owner === 'casal' ? session.email : g.owner });
      }
      if (mine.fun) {
        target.fun ||= {};
        for (const k of ['jars', 'wishes', 'notes']) {
          if (!Array.isArray(mine.fun[k]) || !mine.fun[k].length) continue;
          target.fun[k] = Array.isArray(target.fun[k]) ? target.fun[k] : [];
          const have = new Set(target.fun[k].map((x) => x?.id));
          for (const x of mine.fun[k]) if (!x?.id || !have.has(x.id)) target.fun[k].push(x);
        }
      }
      // convites pendentes do espaço antigo não servem mais
      for (const [k, i] of Object.entries(dir.invites)) if (i.spaceId === oldSpaceId) delete dir.invites[k];
      // aparelhos de notificação vão junto
      const oldSubs = db.push?.subs || [];
      const mineSubs = oldSubs.filter((x) => x.email === session.email);
      if (mineSubs.length) {
        db.push.subs = oldSubs.filter((x) => x.email !== session.email);
        target.push ||= {};
        const cur = Array.isArray(target.push.subs) ? target.push.subs : [];
        const ends = new Set(mineSubs.map((x) => x.endpoint));
        target.push.subs = [...cur.filter((x) => !ends.has(x.endpoint)), ...mineSubs].slice(-20);
      }
      meta.members = meta.members.filter((e) => e !== session.email);
      meta.archivedAt = now();
      dir.accounts[session.email].spaceId = inv.spaceId;
      await store.save();
      return { ok: true, next: '/app/painel' };
    }

    // excluir a própria conta (senha + digitar EXCLUIR)
    if (method === 'POST' && path === '/api/space/delete-account') {
      const a = dir.accounts[session.email];
      const key = `pw|${session.email}`;
      if (auth.limited(key)) throw httpError(429, 'Muitas tentativas. Espere 15 minutos.');
      if (String(body.confirm || '').trim().toUpperCase() !== 'EXCLUIR') throw httpError(400, 'Confirme digitando EXCLUIR.');
      if (!auth.verifyPassword(String(body.password || ''), a.pass)) { await auth.fail(key); throw httpError(401, 'Senha incorreta.'); }
      await deleteAccount(session.email);
      await store.save();
      ctx.res.setHeader('Set-Cookie', auth.cookieHeader('', 0));
      return { ok: true };
    }

    // desvincular: cada pessoa fica com uma cópia
    if (method === 'POST' && path === '/api/space/leave') {
      const members = store.members();
      if (members.length < 2) throw httpError(400, 'Você já está no modo Solo.');
      if (String(body.confirm || '') !== 'DESVINCULAR') throw httpError(400, 'Confirme digitando DESVINCULAR.');
      const other = members.find((e) => e !== session.email);
      const myCopy = copyFor(db, session.email, other);
      const theirCopy = copyFor(db, other, session.email);
      const newId = store.createSpace(myCopy);
      dir.spaces[newId] = { mode: 'solo', members: [session.email], createdBy: session.email, createdAt: now(), from: session.spaceId };
      // o espaço atual continua com a outra pessoa, agora Solo
      for (const k of Object.keys(db)) delete db[k];
      Object.assign(db, theirCopy);
      meta.members = [other];
      meta.mode = 'solo';
      for (const [k, i] of Object.entries(dir.invites)) if (i.spaceId === session.spaceId) delete dir.invites[k];
      dir.accounts[session.email].spaceId = newId;
      await store.save();
      return { ok: true, next: '/app/painel' };
    }

    // ---- administração (código de acesso, contas, redefinir senha) ----
    if (path.startsWith('/api/admin')) {
      if (!auth.isAdmin(session.email)) throw httpError(403, 'Só quem administra o Suemari pode ver isso.');
      if (method === 'GET' && path === '/api/admin') {
        const spaces = Object.values(dir.spaces);
        return {
          code: { set: !!dir.access?.hash, fromEnv: !dir.access?.hash && auth.hasAccessCode(), revealable: !!dir.access?.enc || (!dir.access?.hash && auth.hasAccessCode()), updatedAt: dir.access?.updatedAt || null },
          stats: { accounts: Object.keys(dir.accounts).length, solo: spaces.filter((s) => s.members.length === 1 && s.mode !== 'casal').length, casal: spaces.filter((s) => s.members.length === 2).length, pending: Object.values(dir.invites).filter((i) => i.exp > Date.now()).length },
          accounts: Object.values(dir.accounts)
            .map((a) => ({ email: a.email, name: a.name, avatar: a.avatar, color: a.color || 'sue', mode: dir.spaces[a.spaceId]?.members.length >= 2 ? 'casal' : dir.spaces[a.spaceId]?.mode || 'novo', createdAt: a.createdAt }))
            .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))),
        };
      }
      if (method === 'PUT' && path === '/api/admin/code') {
        const code = String(body.code || '').trim();
        if (code.length < 6 || code.length > 40) throw httpError(400, 'O código precisa ter de 6 a 40 caracteres.');
        auth.setAccessCode(code, session.email);
        await store.save();
        return { ok: true };
      }
      if (method === 'POST' && path === '/api/admin/code/reveal') {
        const a = dir.accounts[session.email];
        const key = `reveal|${session.email}`;
        if (auth.limited(key)) throw httpError(429, 'Muitas tentativas. Espere 15 minutos.');
        if (!body.password || !auth.verifyPassword(String(body.password), a.pass)) { await auth.fail(key); throw httpError(401, 'Senha incorreta.'); }
        auth.clearFails(key);
        ctx.res.setHeader('Cache-Control', 'no-store');
        return { ...auth.revealAccessCode(), updatedAt: dir.access?.updatedAt || null };
      }
      const del = path.match(/^\/api\/admin\/accounts\/([^/]+)$/);
      if (method === 'DELETE' && del) {
        const email = auth.normalizeEmail(decodeURIComponent(del[1]));
        if (email === session.email) throw httpError(400, 'Para excluir a sua própria conta, use “Excluir minha conta”.');
        await deleteAccount(email);
        await store.save();
        return { ok: true };
      }
      if (method === 'POST' && path === '/api/admin/reset') {
        const email = auth.normalizeEmail(body.email);
        if (!dir.accounts[email]) throw httpError(404, 'Conta não encontrada.');
        const t = token();
        for (const [k, r] of Object.entries(dir.resets)) if (r.email === email) delete dir.resets[k];
        dir.resets[store.sha(t)] = { email, by: session.email, exp: Date.now() + RESET_HOURS * 3600e3 };
        await store.save();
        return { link: `${origin(ctx.req)}/login#reset=${t}`, hours: RESET_HOURS };
      }
    }
  } catch (e) { wrap(e); }
  return undefined;
}

module.exports = { origin, deleteAccount, createAccount, findInvite, findReset, info, routes, copyFor };
