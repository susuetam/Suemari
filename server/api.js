'use strict';
/** Rotas da API REST (/api/*). Todas, exceto /api/auth/*, exigem sessão. */
const store = require('./db');
const auth = require('./auth');
const v = require('./validate');
const catalog = require('./catalog');
const { funRoutes, normalizeFun } = require('./fun');
const { USERS, SESSION_DAYS, TIMEZONE, DEMO } = require('./config');
const spaces = require('./spaces');
const { pushRoutes, notifyPartner, notifyEvent, nameOf, short } = require('./push');
const { canonicalMerchant, merchantKey } = require('./merchants');
const { cleanRead, learnFrom, renameAliases } = require('./learn');

// --- datas de contas mensais (mesma regra do navegador, em public/assets/js/domain.js) ---
const pad2 = (n) => String(n).padStart(2, '0');
const addMonthsYm = (ym, n) => { const [y, mo] = ym.split('-').map(Number); const t = y * 12 + mo - 1 + n; return `${Math.floor(t / 12)}-${pad2((t % 12) + 1)}`; };
const dayInYm = (ym, day) => { const [y, mo] = ym.split('-').map(Number); const last = new Date(Date.UTC(y, mo, 0)).getUTCDate(); return `${ym}-${pad2(Math.min(day, last))}`; };
function monthlyStartYm(tx) {
  const day = tx.autoDay || (tx.kind === 'income' ? tx.payDay : null);
  if (day) { const ym = tx.date.slice(0, 7); return dayInYm(ym, day) >= tx.date ? ym : addMonthsYm(ym, 1); }
  return (tx.cardDueDate || tx.date).slice(0, 7);
}
const monthlyDueDate = (tx, ym) => dayInYm(ym, tx.autoDay || Number((tx.cardDueDate || tx.date).slice(8, 10)));

const todayISO = () => new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE }).format(new Date());

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const publicUser = (u) => ({ email: u.email, name: u.name, avatar: u.avatar, color: u.color });
const users = () => store.members().map((e) => publicUser(store.get().users[e]));

function findTx(id) {
  const tx = store.get().transactions.find((t) => t.id === id);
  if (!tx) throw new HttpError(404, 'Lançamento não encontrado.');
  return tx;
}

// Surpresa: até a data, o outro vê só "🎁 Surpresa" (o valor continua contando nos totais).
const isHiddenFor = (tx, email) => !!tx.surpriseUntil && tx.createdBy !== email && todayISO() < tx.surpriseUntil;
function maskFor(tx, email) {
  if (!isHiddenFor(tx, email)) return tx;
  return { ...tx, name: 'Surpresa', category: 'presentes', description: '', merchant: '', masked: true, monthAmounts: undefined };
}
function guardSurprise(tx, email) {
  if (isHiddenFor(tx, email)) throw new HttpError(403, 'Isso é uma surpresa 🤫 Só quem lançou pode mexer até a data da revelação.');
}
function findGoal(id) {
  const g = store.get().goals.find((x) => x.id === id);
  if (!g) throw new HttpError(404, 'Meta não encontrada.');
  return g;
}

/** Conta do casal ainda não paga não tem "quem pagou" (senão entra no acerto antes da hora). */
const isPendingOnce = (t) => t.kind === 'expense' && t.status === 'pendente' && t.recurrence !== 'mensal';
function fixPayer(t, email) {
  if (t.kind !== 'expense' || t.owner !== 'casal') t.payer = null;
  else if (isPendingOnce(t)) t.payer = null;
  else if (!t.payer) t.payer = email;
  return t;
}

function newTransaction(body, email) {
  const t = fixPayer(v.transaction(body), email);
  const now = new Date().toISOString();
  return {
    id: store.id('tx'),
    ...t,
    paidAt: null,
    paidBy: null,
    paidOnTime: false,
    createdBy: email,
    createdAt: now,
    updatedAt: now,
  };
}

// ---------------------------------------------------------------------------
// Rotas públicas de autenticação
// ---------------------------------------------------------------------------
async function authRoutes(ctx) {
  const { method, path, body, ip, res } = ctx;
  const dir = store.dir();

  // Demonstração pública: lista o casal fictício e entra sem senha.
  if (method === 'GET' && path === '/api/auth/demo-info') {
    if (!DEMO) return { demo: false };
    return { demo: true, users: USERS.map((u) => ({ email: u.email, name: u.name, avatar: u.avatar, color: u.color })) };
  }
  if (method === 'POST' && path === '/api/auth/demo') {
    if (!DEMO) throw new HttpError(404, 'Não encontrado.');
    const email = auth.normalizeEmail(body.email);
    const acct = dir.accounts[email];
    if (!acct || !USERS.some((u) => u.email === email)) throw new HttpError(403, 'Escolha uma das duas pessoas da demonstração.');
    const token = auth.createSession(email, acct.spaceId);
    await store.save();
    res.setHeader('Set-Cookie', auth.cookieHeader(token, 86400));
    return { ok: true };
  }

  // limite geral por aparelho/IP para as rotas abertas
  const ipKey = `ip|${ip}`;
  const guardIp = () => { if (auth.limited(ipKey, 40)) throw new HttpError(429, 'Muitas tentativas. Espere 15 minutos e tente de novo.'); };

  if (method === 'POST' && path === '/api/auth/check') {
    guardIp();
    // toda chamada conta (não só as falhas): impede varrer e-mails para descobrir quem tem conta
    const chkKey = `chk|${ip}`;
    if (auth.limited(chkKey, 30)) throw new HttpError(429, 'Muitas tentativas. Espere 15 minutos e tente de novo.');
    await auth.fail(chkKey);
    const email = auth.normalizeEmail(body.email);
    if (!v.isEmail(email)) throw new HttpError(400, 'Digite um e-mail válido.');
    const a = dir.accounts[email];
    if (!a || !a.pass) return { exists: false, needsCode: auth.hasAccessCode() };
    return { exists: true, name: a.name, avatar: a.avatar, color: a.color };
  }

  if (method === 'POST' && path === '/api/auth/login') {
    const email = auth.normalizeEmail(body.email);
    const key = `${ip}|${email}`;
    // por aparelho/IP e também por conta (trocar de IP não libera mais tentativas)
    const acctKey = `acct|${email}`;
    if (auth.limited(key) || auth.limited(acctKey, 20)) throw new HttpError(429, 'Muitas tentativas. Espere 15 minutos e tente de novo.');
    const a = dir.accounts[email];
    if (!a || !auth.verifyPassword(String(body.password || ''), a.pass)) {
      await auth.fail(key);
      if (a) await auth.fail(acctKey);
      throw new HttpError(401, 'E-mail ou senha incorretos.');
    }
    auth.clearFails(key);
    const token = auth.createSession(email, a.spaceId);
    await store.save();
    res.setHeader('Set-Cookie', auth.cookieHeader(token, SESSION_DAYS * 86400));
    return { ok: true };
  }

  // Criar conta: e-mail + código de acesso + nome + senha. Só depois do código validado a conta existe.
  if (method === 'POST' && path === '/api/auth/signup') {
    guardIp();
    const email = auth.normalizeEmail(body.email);
    if (!v.isEmail(email)) throw new HttpError(400, 'Digite um e-mail válido.');
    if (!auth.hasAccessCode()) throw new HttpError(503, 'Os cadastros ainda não foram liberados. Fale com quem administra o Suemari.');
    // além do limite por IP, um limite geral: trocar de IP não ajuda a adivinhar o código
    if (auth.limited('signup|global', 200)) throw new HttpError(429, 'Muitas tentativas de cadastro agora. Tente de novo em 15 minutos.');
    if (!auth.accessCodeOk(body.code)) {
      await auth.fail(ipKey);
      await auth.fail('signup|global');
      throw new HttpError(401, 'Código de acesso incorreto.');
    }
    if (dir.accounts[email]?.pass) throw new HttpError(409, 'Este e-mail já tem conta. Volte e entre com sua senha.');
    const name = v.str(body.name, 'nome', { required: true, max: 24 });
    const pass = newPassword(body.password);
    const token = await spaces.createAccount({ email, name, pass });
    await store.save();
    res.setHeader('Set-Cookie', auth.cookieHeader(token, SESSION_DAYS * 86400));
    return { ok: true, next: '/app/boasvindas' };
  }

  // Convite do modo Casal: o link vale como código de acesso, mas só para o e-mail convidado.
  if (method === 'POST' && path === '/api/auth/invite-info') {
    guardIp();
    const inv = spaces.findInvite(body.token);
    if (!inv) { await auth.fail(ipKey); throw new HttpError(404, 'Convite inválido ou vencido. Peça um link novo.'); }
    const a = dir.accounts[inv.email];
    return { email: inv.email, from: inv.fromName, fromAvatar: inv.fromAvatar, exists: !!a?.pass };
  }
  if (method === 'POST' && path === '/api/auth/invite-signup') {
    guardIp();
    const inv = spaces.findInvite(body.token);
    if (!inv) { await auth.fail(ipKey); throw new HttpError(404, 'Convite inválido ou vencido. Peça um link novo.'); }
    if (dir.accounts[inv.email]?.pass) throw new HttpError(409, 'Você já tem conta. Entre com sua senha para aceitar o convite.');
    const name = v.str(body.name, 'nome', { required: true, max: 24 });
    const pass = newPassword(body.password);
    const token = await spaces.createAccount({ email: inv.email, name, pass, invite: inv });
    await store.save();
    res.setHeader('Set-Cookie', auth.cookieHeader(token, SESSION_DAYS * 86400));
    return { ok: true, next: '/app/painel' };
  }

  // Redefinir senha com o link de uso único gerado pelo administrador.
  if (method === 'POST' && path === '/api/auth/reset') {
    guardIp();
    const r = spaces.findReset(body.token);
    if (!r) { await auth.fail(ipKey); throw new HttpError(404, 'Link de redefinição inválido ou vencido.'); }
    const a = dir.accounts[r.email];
    a.pass = newPassword(body.password);
    delete dir.resets[r.key];
    auth.destroyAllSessions(r.email);
    const token = auth.createSession(r.email, a.spaceId);
    await store.save();
    res.setHeader('Set-Cookie', auth.cookieHeader(token, SESSION_DAYS * 86400));
    return { ok: true };
  }

  if (method === 'POST' && path === '/api/auth/logout') {
    const s = auth.sessionFrom(ctx.req);
    if (s) {
      auth.destroySession(s.token);
      await store.save();
    }
    res.setHeader('Set-Cookie', auth.cookieHeader('', 0));
    return { ok: true };
  }
  return undefined;
}

function newPassword(pw) {
  const password = String(pw || '');
  if (password.length < 8) throw new HttpError(400, 'A senha precisa ter pelo menos 8 caracteres.');
  if (password.length > 200) throw new HttpError(400, 'Senha longa demais.');
  return auth.hashPassword(password);
}

/** Marca/desmarca "Paguei" (contas mensais: mês a mês). Lança HttpError se não der. */
function applyPay(tx, body, email) {
  const db = store.get();
  if (tx.kind !== 'expense') throw new HttpError(400, 'Só despesas têm status de pagamento.');
  const today = todayISO();
  // Contas que se repetem todo mês (Pix/débito automático, assinatura mensal no cartão):
  // o "paguei" é guardado mês a mês.
  if (tx.recurrence === 'mensal') {
    const ym = v.month(body.month, 'mês da conta');
    const start = monthlyStartYm(tx);
    if (ym < start || (tx.endMonth && ym > tx.endMonth)) throw new HttpError(400, 'Essa conta não tem cobrança nesse mês.');
    tx.paidMonths ||= {};
    if (body.paid === false) delete tx.paidMonths[ym];
    else tx.paidMonths[ym] = { paidAt: today, paidBy: email, onTime: today <= monthlyDueDate(tx, ym) };
  } else if (body.paid === false) {
    Object.assign(tx, { status: 'pendente', paidAt: null, paidBy: null, paidOnTime: false });
    fixPayer(tx, email);
  } else {
    Object.assign(tx, { status: 'pago', paidAt: today, paidBy: email, paidOnTime: !!tx.dueDate && today <= tx.dueDate });
    // quem marcou "Paguei" é quem pagou (pode escolher outra pessoa do casal)
    if (tx.owner === 'casal') tx.payer = db.users[body.payer] ? body.payer : email;
  }
}

// ---------------------------------------------------------------------------
// Rotas autenticadas
// ---------------------------------------------------------------------------
async function privateRoutes(ctx, session) {
  const { method, path, body } = ctx;
  const db = store.get();
  const email = session.email;
  let m;
  // lançou de novo num estabelecimento apagado da lista: ele volta para as sugestões
  const unhideMerchant = (name) => { const k = name && merchantKey(name); if (k) db.merchants.hidden = db.merchants.hidden.filter((x) => x !== k); };

  if (method === 'GET' && path === '/api/me') return { me: publicUser(session.user) };
  if (path.startsWith('/api/space') || path.startsWith('/api/admin')) return spaces.routes(ctx, session, HttpError);

  if (method === 'GET' && path === '/api/bootstrap') {
    return {
      me: publicUser(session.user),
      users: users(),
      catalog: { ...catalog, CARDS: catalog.cardsOf(db) },
      today: todayISO(),
      transactions: db.transactions.map((t) => maskFor(t, email)),
      goals: db.goals,
      cards: db.cards,
      fun: normalizeFun(db),
      merchants: db.merchants,
      space: spaces.info(session),
      formerUsers: db.formerUsers || {},
      demo: DEMO,
    };
  }

  // ---- cartões ----
  const cardOr404 = (key) => { const c = db.cards[key]; if (!c) throw new HttpError(404, 'Cartão não encontrado.'); return c; };
  const cardsOut = () => ({ cards: db.cards, CARDS: catalog.cardsOf(db) });
  if (method === 'POST' && path === '/api/cards') {
    if (Object.keys(db.cards).length >= 12) throw new HttpError(400, 'Limite de 12 cartões.');
    const s = v.cardSettings({ closingDay: 5, dueDay: 12, ...body });
    if (!s.label) throw new HttpError(400, 'Dê um nome para o cartão.');
    const key = store.id('card');
    db.cards[key] = { limitCents: null, owner: null, bank: null, color: null, ...s, paidInvoices: {}, advances: [], createdBy: email, createdAt: new Date().toISOString() };
    await store.save();
    return { key, ...cardsOut() };
  }
  if ((m = path.match(/^\/api\/cards\/([\w-]+)$/)) && method === 'DELETE') {
    cardOr404(m[1]);
    const used = db.transactions.some((t) => t.card === m[1]);
    if (used) throw new HttpError(409, 'Esse cartão tem lançamentos. Apague ou mude o cartão deles antes.');
    delete db.cards[m[1]];
    await store.save();
    return cardsOut();
  }
  if ((m = path.match(/^\/api\/cards\/([\w-]+)$/)) && method === 'PUT') {
    Object.assign(cardOr404(m[1]), v.cardSettings(body), { updatedAt: new Date().toISOString() });
    await store.save();
    return { card: db.cards[m[1]], ...cardsOut() };
  }
  // adiantamento de fatura: paga parte da fatura antes e libera limite
  if ((m = path.match(/^\/api\/cards\/([\w-]+)\/advances$/)) && method === 'POST') {
    const card = cardOr404(m[1]);
    const a = v.cardAdvance(body);
    const adv = { id: store.id('adv'), ym: a.month, amountCents: a.amountCents, note: a.note, date: todayISO(), by: email, createdAt: new Date().toISOString() };
    card.advances.push(adv);
    await store.save();
    return { advance: adv, cards: db.cards };
  }
  if ((m = path.match(/^\/api\/cards\/([\w-]+)\/advances\/([\w-]+)$/)) && method === 'DELETE') {
    const card = cardOr404(m[1]);
    const i = card.advances.findIndex((x) => x.id === m[2]);
    if (i < 0) throw new HttpError(404, 'Adiantamento não encontrado.');
    card.advances.splice(i, 1);
    await store.save();
    return { cards: db.cards };
  }
  if ((m = path.match(/^\/api\/cards\/([\w-]+)\/invoice$/)) && method === 'POST') {
    const card = cardOr404(m[1]);
    const ym = v.month(body.month, 'mês da fatura');
    if (body.paid === false) delete card.paidInvoices[ym];
    else {
      const today = todayISO();
      card.paidInvoices[ym] = { paidAt: today, paidBy: email, onTime: today <= dayInYm(ym, card.dueDay) };
    }
    await store.save();
    return { card, cards: db.cards };
  }

  if (method === 'PUT' && path === '/api/profile') {
    const prof = v.profile(body);
    Object.assign(db.users[email], prof);
    Object.assign(store.dir().accounts[email], prof);
    await store.save();
    return { me: publicUser(db.users[email]), users: users() };
  }

  // ---- lançamentos ----
  // Estabelecimentos salvos: renomear em todos os lançamentos ou tirar da lista de sugestões.
  if (method === 'PUT' && path === '/api/merchants') {
    const from = merchantKey(body.from || '');
    const to = canonicalMerchant(String(body.to || '').slice(0, 60));
    if (!from) throw new HttpError(400, 'Qual estabelecimento você quer renomear?');
    if (!to) throw new HttpError(400, 'Digite o novo nome do estabelecimento.');
    let n = 0;
    for (const t of db.transactions) if (t.merchant && !isHiddenFor(t, email) && merchantKey(t.merchant) === from) { t.merchant = to; t.updatedAt = new Date().toISOString(); n++; }
    db.merchants.hidden = db.merchants.hidden.filter((k) => k !== from && k !== merchantKey(to));
    renameAliases(db.aliases, from, to);
    await store.save();
    return { renamed: n, name: to, merchants: db.merchants, transactions: db.transactions.map((t) => maskFor(t, email)) };
  }
  if (method === 'POST' && path === '/api/merchants/hide') {
    const key = merchantKey(body.name || '');
    if (!key) throw new HttpError(400, 'Qual estabelecimento você quer apagar?');
    if (!db.merchants.hidden.includes(key)) db.merchants.hidden.push(key);
    await store.save();
    return { merchants: db.merchants };
  }

  if (method === 'POST' && path === '/api/transactions') {
    const tx = newTransaction(body, email);
    unhideMerchant(tx.merchant);
    db.transactions.push(tx);
    // gasto vindo de nota lida: aprende com o que a pessoa corrigiu
    if (tx.kind === 'expense') learnFrom(db.aliases, cleanRead(body.learn), tx);
    await store.save();
    await notifyPartner(email, [tx]).catch((e) => console.warn('[push] aviso de lançamento:', e.message));
    return { transaction: tx };
  }

  if (method === 'POST' && path === '/api/transactions/bulk') {
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length || items.length > 300) throw new HttpError(400, 'Envie de 1 a 300 lançamentos.');
    const created = items.map((it) => newTransaction(it, email));
    db.transactions.push(...created);
    await store.save();
    await notifyPartner(email, created).catch((e) => console.warn('[push] aviso de lançamento:', e.message));
    return { transactions: created };
  }

  // reação ao lançamento do outro (😂 🤨 ❤️ …)
  // Espiar uma surpresa: só com a senha de quem lançou (ela digita no aparelho da outra pessoa).
  // Nada é gravado: a surpresa continua escondida para quem recarregar a página.
  if (method === 'POST' && (m = path.match(/^\/api\/transactions\/([\w-]+)\/peek$/))) {
    const tx = findTx(m[1]);
    if (!isHiddenFor(tx, email)) return { transaction: tx };
    const author = store.dir().accounts[tx.createdBy];
    const key = `peek|${tx.createdBy}`; // por conta: não adianta trocar de IP
    if (auth.limited(key)) throw new HttpError(429, 'Muitas tentativas. Espere 15 minutos e tente de novo.');
    if (!author?.pass || !auth.verifyPassword(String(body.password || ''), author.pass)) {
      await auth.fail(key);
      throw new HttpError(403, `Senha incorreta. Só a senha de ${author?.name || 'quem lançou'} abre esta surpresa.`);
    }
    return { transaction: tx };
  }

  if (method === 'POST' && (m = path.match(/^\/api\/transactions\/([\w-]+)\/react$/))) {
    const tx = findTx(m[1]);
    guardSurprise(tx, email);
    const emoji = body.emoji ? v.str(body.emoji, 'reação', { max: 16 }) : null;
    tx.reactions ||= {};
    if (!emoji || tx.reactions[email] === emoji) delete tx.reactions[email];
    else tx.reactions[email] = emoji;
    await store.save();
    if (tx.reactions[email] && tx.createdBy && tx.createdBy !== email) {
      await notifyEvent(email, 'reacoes', { title: `${nameOf(email)} reagiu ${tx.reactions[email]} ao seu lançamento`, body: `${short(tx.description || tx.merchant || 'Lançamento', 60)} · ${(tx.amountCents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`, url: '/app/historico' }, tx.createdBy);
    }
    return { transaction: tx };
  }
  // "ainda usamos essa assinatura?"
  if (method === 'POST' && (m = path.match(/^\/api\/transactions\/([\w-]+)\/confirm$/))) {
    const tx = findTx(m[1]);
    guardSurprise(tx, email);
    tx.confirmedAt = todayISO();
    tx.confirmedBy = email;
    await store.save();
    return { transaction: tx };
  }
  // ações em lote: vários lançamentos selecionados de uma vez
  if (method === 'POST' && path === '/api/transactions/bulk-action') {
    const action = ['pay', 'unpay', 'delete'].includes(body.action) ? body.action : null;
    if (!action) throw new HttpError(400, 'Ação inválida.');
    const items = Array.isArray(body.items) ? body.items.slice(0, 500) : [];
    if (!items.length) throw new HttpError(400, 'Nenhum lançamento selecionado.');
    let done = 0, skipped = 0;
    const gone = new Set();
    for (const it of items) {
      const tx = db.transactions.find((t) => t.id === String(it?.id || ''));
      if (!tx || isHiddenFor(tx, email)) { skipped++; continue; }
      if (action === 'delete') { if (!gone.has(tx.id)) { gone.add(tx.id); done++; } continue; }
      if (tx.kind !== 'expense') { skipped++; continue; }
      try {
        applyPay(tx, { paid: action === 'pay', month: it.month }, email);
        tx.updatedAt = new Date().toISOString();
        done++;
      } catch { skipped++; }
    }
    const deleted = action === 'delete' ? db.transactions.filter((t) => gone.has(t.id)) : [];
    if (gone.size) db.transactions = db.transactions.filter((t) => !gone.has(t.id));
    await store.save();
    return { done, skipped, deleted, transactions: db.transactions.map((t) => maskFor(t, email)) };
  }

  if ((m = path.match(/^\/api\/transactions\/([\w-]+)(\/(pay|month|skip))?$/)) && method !== 'GET' && m[1] !== 'bulk') guardSurprise(findTx(m[1]), email);

  const push = await pushRoutes(ctx, email, HttpError);
  if (push !== undefined) return push;

  const fun = await funRoutes(ctx, email, HttpError, todayISO);
  if (fun !== undefined) return fun;

  if ((m = path.match(/^\/api\/transactions\/([\w-]+)$/))) {
    const tx = findTx(m[1]);
    if (method === 'PUT') {
      const clean = v.transaction(body, { ...tx, amount: undefined });
      Object.assign(tx, clean, { updatedAt: new Date().toISOString() });
      unhideMerchant(tx.merchant);
      if (tx.status === 'pendente') Object.assign(tx, { paidAt: null, paidBy: null, paidOnTime: false });
      fixPayer(tx, email);
      await store.save();
      return { transaction: tx };
    }
    if (method === 'DELETE') {
      db.transactions = db.transactions.filter((t) => t.id !== tx.id);
      await store.save();
      return { ok: true, deleted: tx };
    }
  }

  // pular (excluir) só um mês de uma conta mensal
  if (method === 'POST' && (m = path.match(/^\/api\/transactions\/([\w-]+)\/skip$/))) {
    const tx = findTx(m[1]);
    if (tx.recurrence !== 'mensal') throw new HttpError(400, 'Só contas mensais podem pular um mês.');
    const ym = v.month(body.month, 'mês');
    tx.skipMonths = (tx.skipMonths || []).filter((x) => x !== ym);
    if (body.skip !== false) {
      tx.skipMonths.push(ym);
      tx.skipMonths.sort();
      if (tx.paidMonths) delete tx.paidMonths[ym];
    }
    tx.updatedAt = new Date().toISOString();
    await store.save();
    return { transaction: tx };
  }

  // valor diferente só num mês (contas mensais: assinatura no cartão, Pix/débito automático)
  if (method === 'POST' && (m = path.match(/^\/api\/transactions\/([\w-]+)\/month$/))) {
    const tx = findTx(m[1]);
    if (tx.recurrence !== 'mensal') throw new HttpError(400, 'Só contas mensais têm valor por mês.');
    const ym = v.month(body.month, 'mês');
    const start = monthlyStartYm(tx);
    if (ym < start || (tx.endMonth && ym > tx.endMonth)) throw new HttpError(400, 'Essa conta não tem cobrança nesse mês.');
    tx.monthAmounts ||= {};
    if (body.amount === null || body.amount === undefined || body.amount === '') delete tx.monthAmounts[ym];
    else {
      const c = v.cents(body.amount, 'valor');
      if (c === tx.amountCents) delete tx.monthAmounts[ym];
      else tx.monthAmounts[ym] = c;
    }
    tx.updatedAt = new Date().toISOString();
    await store.save();
    return { transaction: tx };
  }

  if (method === 'POST' && (m = path.match(/^\/api\/transactions\/([\w-]+)\/pay$/))) {
    const tx = findTx(m[1]);
    applyPay(tx, body, email);
    tx.updatedAt = new Date().toISOString();
    await store.save();
    if (body.paid !== false && tx.owner === 'casal' && !isHiddenFor(tx, store.members().find((e) => e !== email) || email)) {
      await notifyEvent(email, 'pagamentos', { title: `${nameOf(email)} pagou uma conta ✅`, body: `${short(tx.description || tx.merchant || 'Conta', 60)} · ${(tx.amountCents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`, url: '/app/painel#contas' });
    }
    return { transaction: tx };
  }

  // ---- metas ----
  if (method === 'POST' && path === '/api/goals') {
    const g = { id: store.id('goal'), ...v.goal(body), createdBy: email, createdAt: new Date().toISOString() };
    db.goals.push(g);
    await store.save();
    await notifyEvent(email, 'metas', { title: `${nameOf(email)} criou uma meta 🎯`, body: `${g.emoji || ''} ${short(g.title, 70)}`.trim(), url: '/app/metas' });
    return { goal: g };
  }

  if (method === 'POST' && path === '/api/goals/copy') {
    const from = v.month(body.from, 'de');
    const to = v.month(body.to, 'para');
    const src = db.goals.filter((g) => g.month === from);
    const existing = new Set(db.goals.filter((g) => g.month === to).map((g) => `${g.kind}|${g.title}`));
    const created = src
      .filter((g) => !existing.has(`${g.kind}|${g.title}`))
      .map((g) => ({ ...g, id: store.id('goal'), month: to, createdBy: email, createdAt: new Date().toISOString() }));
    db.goals.push(...created);
    await store.save();
    return { goals: created };
  }

  if ((m = path.match(/^\/api\/goals\/([\w-]+)$/))) {
    const g = findGoal(m[1]);
    if (method === 'PUT') {
      const merged = { ...g, ...body, limit: body.limit ?? (g.limitCents ?? 0) / 100, target: body.target ?? (g.targetCents ?? 0) / 100 };
      Object.assign(g, v.goal(merged), { updatedAt: new Date().toISOString() });
      await store.save();
      return { goal: g };
    }
    if (method === 'DELETE') {
      db.goals = db.goals.filter((x) => x.id !== g.id);
      await store.save();
      return { ok: true, deleted: g };
    }
  }

  // ---- backup ----
  if (method === 'GET' && path === '/api/export') {
    ctx.res.setHeader('Content-Disposition', `attachment; filename="suemari-backup-${todayISO()}.json"`);
    return { exportedAt: new Date().toISOString(), users: users(), transactions: db.transactions.map((t) => maskFor(t, email)), goals: db.goals, cards: db.cards, fun: normalizeFun(db) };
  }

  return undefined;
}

module.exports = { authRoutes, privateRoutes, HttpError, todayISO };
