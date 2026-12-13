'use strict';
/**
 * Recursos "divertidos" do casal: pato de estimação, cofrinhos de sonho, desafios da semana,
 * aposta do mês, mural de recados e acertos de contas ("quem paga?").
 * Tudo fica em db.fun e volta inteiro em cada resposta ({ fun }).
 */
const store = require('./db');
const { notifyEvent, nameOf, short } = require('./push');
const v = require('./validate');
const logRem = require('./log-reminders');


const EMAILS = () => store.members();
const now = () => new Date().toISOString();

const ACCESSORIES = new Set(['nenhum', 'bone', 'laco', 'oculos', 'coroa', 'cartola', 'colar', 'fone', 'chapeu-praia']);
const PET_LEVEL_FOR = { nenhum: 0, bone: 1, laco: 1, oculos: 2, colar: 3, fone: 4, 'chapeu-praia': 5, cartola: 6, coroa: 8 };
const CHALLENGE_KEYS = new Set(['cozinhar', 'marmita', 'caminhar', 'cafe-casa']);
const BET_CRITERIA = new Set(['menos-gasto', 'mais-pontos']);
const SHOP_CATEGORIES = new Set(['mercado', 'farmacia', 'hortifruti', 'casa', 'pet', 'presentes', 'outros']);

function normalizeFun(d) {
  d.fun ||= {};
  const f = d.fun;
  f.pet ||= { name: 'Patolino', accessory: 'nenhum' };
  f.jars ||= [];
  f.challenges ||= {};
  f.bets ||= {};
  f.notes ||= [];
  f.settlements ||= [];
  f.wishes ||= [];
  f.shopping ||= { items: [] };
  // divisão do casal: % que cada um banca nos gastos do casal (padrão 50/50)
  if (!f.split || typeof f.split !== 'object') f.split = { mode: 'igual', share: {} };
  f.reminders ||= { daysBefore: 2 };
  // rendimento simulado do cofrinho: % do CDI (1 a 300) e chave para ligar/desligar
  f.yield ||= { enabled: true, cdiPercent: 100 };
  return f;
}

const text = (s, field, max) => v.str(s, field, { required: true, max });
function photo(p) {
  if (p === null || p === undefined || p === '') return null;
  const s = String(p);
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)) throw new v.ValidationError('foto', 'Foto inválida.');
  if (s.length > 160_000) throw new v.ValidationError('foto', 'Foto grande demais (tente outra).');
  return s;
}
const money = (x, field) => {
  const n = Math.round(Number(String(x).replace(',', '.')) * 100);
  if (!Number.isFinite(n) || n <= 0 || n > 100_000_000) throw new v.ValidationError(field, `Informe um valor válido (${field}).`);
  return n;
};
const weekId = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s))) throw new v.ValidationError('semana', 'Semana inválida.');
  return String(s);
};

async function funRoutes({ method, path, body }, email, HttpError, todayISO) {
  if (!path.startsWith('/api/fun')) return undefined;
  const db = store.get();
  const f = normalizeFun(db);
  const done = async (extra = {}) => { await store.save(); return { fun: f, ...extra }; };
  let m;

  // ---- pato ----
  if (method === 'PUT' && path === '/api/fun/pet') {
    if (body.name !== undefined) f.pet.name = text(body.name, 'nome do pato', 20);
    if (body.accessory !== undefined) {
      if (!ACCESSORIES.has(body.accessory)) throw new HttpError(400, 'Acessório desconhecido.');
      f.pet.accessory = body.accessory;
    }
    if (body.outfit !== undefined) {
      const o = body.outfit || {};
      const out = {};
      for (const k of ['color', 'head', 'face', 'neck', 'body', 'hand', 'bg']) {
        const val = String(o[k] ?? 'nenhum');
        if (!/^[a-z0-9-]{1,24}$/.test(val)) throw new HttpError(400, 'Peça de roupa inválida.');
        out[k] = val;
      }
      for (const k of ['clothes', 'acc']) {
        const val = String(o[k] ?? '');
        if (!/^#[0-9a-f]{6}$/i.test(val)) throw new HttpError(400, 'Cor inválida.');
        out[k] = val.toLowerCase();
      }
      f.pet.outfit = out;
    }
    f.pet.updatedBy = email;
    return done();
  }

  // ---- cofrinhos ----
  // objectSvg (desenho do sonho feito pela IA) NUNCA vem do corpo: só POST /api/ai/dream-object grava, já validado.
  if (method === 'POST' && path === '/api/fun/jars') {
    const jar = {
      id: store.id('jar'), name: text(body.name, 'nome do sonho', 40), emoji: v.str(body.emoji, 'emoji', { max: 8 }) || '✨',
      targetCents: money(body.target, 'meta'), color: /^#[0-9a-f]{6}$/i.test(body.color || '') ? body.color : '#c6f432',
      photo: photo(body.photo), deposits: [], createdBy: email, createdAt: now(), doneAt: null,
    };
    f.jars.push(jar);
    return done({ jar });
  }
  if ((m = path.match(/^\/api\/fun\/jars\/([\w-]+)$/))) {
    const jar = f.jars.find((j) => j.id === m[1]);
    if (!jar) throw new HttpError(404, 'Cofrinho não encontrado.');
    if (method === 'PUT') {
      if (body.name !== undefined) jar.name = text(body.name, 'nome do sonho', 40);
      if (body.emoji !== undefined) jar.emoji = v.str(body.emoji, 'emoji', { max: 8 }) || '✨';
      if (body.target !== undefined) jar.targetCents = money(body.target, 'meta');
      if (body.photo !== undefined) jar.photo = photo(body.photo);
      if (body.color !== undefined && /^#[0-9a-f]{6}$/i.test(body.color)) jar.color = body.color;
      return done({ jar });
    }
    if (method === 'DELETE') {
      f.jars = f.jars.filter((j) => j.id !== jar.id);
      return done();
    }
  }
  if ((m = path.match(/^\/api\/fun\/jars\/([\w-]+)\/deposits$/)) && method === 'POST') {
    const jar = f.jars.find((j) => j.id === m[1]);
    if (!jar) throw new HttpError(404, 'Cofrinho não encontrado.');
    const withdraw = body.kind === 'saque';
    const cents = money(body.amount, 'valor');
    const saved = jar.deposits.reduce((s, x) => s + x.amountCents, 0);
    if (withdraw && cents > saved) throw new HttpError(400, 'Não dá para tirar mais do que tem no cofrinho.');
    const dep = { id: store.id('dep'), amountCents: withdraw ? -cents : cents, by: email, date: todayISO(), note: v.str(body.note, 'observação', { max: 60 }), createdAt: now() };
    jar.deposits.push(dep);
    const total = saved + dep.amountCents;
    const justDone = !jar.doneAt && total >= jar.targetCents;
    if (justDone) jar.doneAt = todayISO();
    if (total < jar.targetCents) jar.doneAt = null;
    const out = await done({ jar, deposit: dep, justDone });
    const brl = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    await notifyEvent(email, 'cofrinhos', justDone
      ? { title: `Cofrinho “${short(jar.name, 40)}” completo! 🎉`, body: `${nameOf(email)} fez o último depósito: ${brl(total)} juntados.`, url: '/app/metas' }
      : { title: withdraw ? `${nameOf(email)} tirou ${brl(cents)} do cofrinho` : `${nameOf(email)} guardou ${brl(cents)} no cofrinho 🫙`, body: `“${short(jar.name, 40)}”: ${brl(total)} de ${brl(jar.targetCents)}.`, url: '/app/metas' });
    return out;
  }
  if ((m = path.match(/^\/api\/fun\/jars\/([\w-]+)\/deposits\/([\w-]+)$/)) && method === 'DELETE') {
    const jar = f.jars.find((j) => j.id === m[1]);
    if (!jar) throw new HttpError(404, 'Cofrinho não encontrado.');
    jar.deposits = jar.deposits.filter((x) => x.id !== m[2]);
    if (jar.deposits.reduce((s, x) => s + x.amountCents, 0) < jar.targetCents) jar.doneAt = null;
    return done({ jar });
  }

  // ---- desafios: check-in manual ("cozinhei hoje") ----
  if (method === 'POST' && path === '/api/fun/challenges/checkin') {
    const week = weekId(body.week);
    if (!CHALLENGE_KEYS.has(body.key)) throw new HttpError(400, 'Desafio desconhecido.');
    const day = body.date ? v.date(body.date, 'dia', { required: true }) : todayISO();
    // só vale marcar dias da própria semana do desafio, e nunca no futuro (evita farmar pontos)
    const weekEnd = new Date(Date.parse(`${week}T12:00:00Z`) + 6 * 864e5).toISOString().slice(0, 10);
    if (!body.undo && (day > todayISO() || day < week || day > weekEnd)) throw new HttpError(400, 'Só dá para marcar dias desta semana, até hoje.');
    const w = (f.challenges[week] ||= { checkins: {} });
    const list = ((w.checkins[body.key] ||= {})[email] ||= []);
    const i = list.indexOf(day);
    if (body.undo) { if (i >= 0) list.splice(i, 1); } else if (i < 0) list.push(day);
    return done();
  }

  // ---- aposta do mês ----
  if ((m = path.match(/^\/api\/fun\/bets\/(\d{4}-\d{2})$/))) {
    const ym = v.month(m[1], 'mês');
    if (method === 'PUT') {
      if (!BET_CRITERIA.has(body.criteria)) throw new HttpError(400, 'Escolha como a aposta é decidida.');
      f.bets[ym] = { prize: text(body.prize, 'prêmio', 80), criteria: body.criteria, createdBy: f.bets[ym]?.createdBy || email, createdAt: f.bets[ym]?.createdAt || now(), updatedAt: now() };
      return done();
    }
    if (method === 'DELETE') { delete f.bets[ym]; return done(); }
  }
  if ((m = path.match(/^\/api\/fun\/bets\/(\d{4}-\d{2})\/paid$/)) && method === 'POST') {
    const bet = f.bets[v.month(m[1], 'mês')];
    if (!bet) throw new HttpError(404, 'Não há aposta nesse mês.');
    bet.paidAt = body.paid === false ? null : todayISO();
    return done();
  }

  // ---- mural de recados ----
  if (method === 'POST' && path === '/api/fun/notes') {
    const note = { id: store.id('note'), text: text(body.text, 'recado', 220), color: ['lime', 'pink', 'blue', 'orange'].includes(body.color) ? body.color : 'lime', by: email, createdAt: now(), likes: [] };
    f.notes.unshift(note);
    f.notes = f.notes.slice(0, 60);
    const out = await done({ note });
    await notifyEvent(email, 'mural', { title: `${nameOf(email)} escreveu no mural 📌`, body: `“${short(note.text, 110)}”` });
    return out;
  }
  if ((m = path.match(/^\/api\/fun\/notes\/([\w-]+)$/)) && method === 'DELETE') {
    const n = f.notes.find((x) => x.id === m[1]);
    if (!n) throw new HttpError(404, 'Recado não encontrado.');
    if (n.by !== email) throw new HttpError(403, 'Só quem escreveu pode apagar o recado.');
    f.notes = f.notes.filter((x) => x.id !== n.id);
    return done();
  }
  if ((m = path.match(/^\/api\/fun\/notes\/([\w-]+)\/like$/)) && method === 'POST') {
    const n = f.notes.find((x) => x.id === m[1]);
    if (!n) throw new HttpError(404, 'Recado não encontrado.');
    const liked = !n.likes.includes(email);
    n.likes = liked ? [...n.likes, email] : n.likes.filter((e) => e !== email);
    const out = await done();
    if (liked && n.by !== email) await notifyEvent(email, 'curtidas', { title: `${nameOf(email)} curtiu seu recado ❤️`, body: `“${short(n.text, 110)}”` }, n.by);
    return out;
  }

  // ---- lista de desejos ----
  const wishUrl = (u) => {
    if (!u) return '';
    const x = String(u).trim().slice(0, 300);
    if (!/^https?:\/\/[^\s<>"']+$/i.test(x)) throw new v.ValidationError('link', 'Link inválido (use http:// ou https://).');
    return x;
  };
  const prio = (p) => ([1, 2, 3].includes(Number(p)) ? Number(p) : 2);
  if (method === 'POST' && path === '/api/fun/wishes') {
    if (f.wishes.length >= 120) throw new HttpError(400, 'A lista de desejos está cheia. Apague alguns itens antigos.');
    const w = {
      id: store.id('wish'), name: text(body.name, 'desejo', 60), emoji: v.str(body.emoji, 'emoji', { max: 8 }) || '',
      priceCents: body.price ? money(body.price, 'preço') : null, url: wishUrl(body.url), priority: prio(body.priority),
      votes: { [email]: 'quero' }, by: email, createdAt: now(), boughtAt: null, jarId: null,
    };
    f.wishes.unshift(w);
    const out = await done({ wish: w });
    await notifyEvent(email, 'desejos', { title: `${nameOf(email)} adicionou um desejo ${w.emoji || '✨'}`, body: `“${short(w.name, 60)}”. Você também quer? Vote em Metas.`, url: '/app/metas' });
    return out;
  }
  if ((m = path.match(/^\/api\/fun\/wishes\/([\w-]+)$/))) {
    const w = f.wishes.find((x) => x.id === m[1]);
    if (!w) throw new HttpError(404, 'Desejo não encontrado.');
    if (method === 'PUT') {
      if (body.name !== undefined) w.name = text(body.name, 'desejo', 60);
      if (body.emoji !== undefined) w.emoji = v.str(body.emoji, 'emoji', { max: 8 }) || '';
      if (body.price !== undefined) w.priceCents = body.price ? money(body.price, 'preço') : null;
      if (body.url !== undefined) w.url = wishUrl(body.url);
      if (body.priority !== undefined) w.priority = prio(body.priority);
      let match = false;
      if (body.vote !== undefined) {
        if (!['quero', 'talvez', 'nao', null].includes(body.vote)) throw new HttpError(400, 'Voto inválido.');
        const before = Object.values(w.votes).filter((x) => x === 'quero').length;
        if (body.vote) w.votes[email] = body.vote; else delete w.votes[email];
        const after = Object.values(w.votes).filter((x) => x === 'quero').length;
        match = before < 2 && after >= 2 && w.by !== email;
      }
      if (body.bought !== undefined) w.boughtAt = body.bought ? todayISO() : null;
      const out = await done({ wish: w });
      if (match) await notifyEvent(email, 'desejos', { title: 'Deu match! 💞', body: `${nameOf(email)} também quer “${short(w.name, 60)}”.`, url: '/app/metas' });
      return out;
    }
    if (method === 'DELETE') { f.wishes = f.wishes.filter((x) => x.id !== w.id); return done(); }
  }
  // ---- lista de compras ----
  const shopCat = (c) => {
    if (c === undefined || c === null || c === '') return 'mercado';
    if (!SHOP_CATEGORIES.has(c)) throw new HttpError(400, 'Categoria da lista de compras inválida.');
    return c;
  };
  const shopQty = (q) => v.str(q, 'quantidade', { max: 12 });
  const shop = f.shopping;
  if (method === 'POST' && path === '/api/fun/shop') {
    if (shop.items.length >= 300) throw new HttpError(400, 'A lista de compras está cheia. Apague alguns itens antigos.');
    const item = {
      id: store.id('shop'), name: text(body.name, 'item', 60), category: shopCat(body.category), qty: shopQty(body.qty),
      priceCents: body.price ? money(body.price, 'preço') : null, url: wishUrl(body.url),
      done: false, by: email, createdAt: now(), boughtAt: null,
    };
    shop.items.unshift(item);
    return done({ item });
  }
  if (method === 'POST' && path === '/api/fun/shop/clear-done') {
    const cat = body.category === undefined || body.category === null || body.category === '' ? null : shopCat(body.category);
    shop.items = shop.items.filter((x) => !(x.done && (!cat || x.category === cat)));
    return done();
  }
  if ((m = path.match(/^\/api\/fun\/shop\/([\w-]+)$/))) {
    const item = shop.items.find((x) => x.id === m[1]);
    if (!item) throw new HttpError(404, 'Item não encontrado.');
    if (method === 'PUT') {
      if (body.name !== undefined) item.name = text(body.name, 'item', 60);
      if (body.category !== undefined) item.category = shopCat(body.category);
      if (body.qty !== undefined) item.qty = shopQty(body.qty);
      if (body.price !== undefined) item.priceCents = body.price ? money(body.price, 'preço') : null;
      if (body.url !== undefined) item.url = wishUrl(body.url);
      if (body.done !== undefined) {
        item.done = !!body.done;
        item.boughtAt = item.done ? todayISO() : null;
      }
      return done({ item });
    }
    if (method === 'DELETE') { shop.items = shop.items.filter((x) => x.id !== item.id); return done(); }
  }

  // transforma o desejo em cofrinho (juntar dinheiro para ele)
  if ((m = path.match(/^\/api\/fun\/wishes\/([\w-]+)\/jar$/)) && method === 'POST') {
    const w = f.wishes.find((x) => x.id === m[1]);
    if (!w) throw new HttpError(404, 'Desejo não encontrado.');
    if (!w.priceCents) throw new HttpError(400, 'Coloque o preço do desejo para criar o cofrinho.');
    const existing = w.jarId && f.jars.find((j) => j.id === w.jarId);
    if (existing) return done({ jar: existing, wish: w });
    const jar = { id: store.id('jar'), name: w.name.slice(0, 40), emoji: w.emoji || '✨', targetCents: w.priceCents, color: '#c6f432', photo: null, deposits: [], createdBy: email, createdAt: now(), doneAt: null };
    f.jars.push(jar);
    w.jarId = jar.id;
    return done({ jar, wish: w });
  }

  // ---- divisão do casal (proporcional) ----
  if (method === 'PUT' && path === '/api/fun/split') {
    const emails = EMAILS();
    if (body.mode === 'igual') { f.split = { mode: 'igual', share: {} }; return done(); }
    const a = Math.round(Number(body.share?.[emails[0]]));
    if (!Number.isFinite(a) || a < 5 || a > 95) throw new HttpError(400, 'Escolha uma divisão entre 5% e 95%.');
    f.split = { mode: 'proporcional', share: { [emails[0]]: a, [emails[1]]: 100 - a }, updatedBy: email, updatedAt: now() };
    return done();
  }

  // ---- lembretes ----
  if (method === 'PUT' && path === '/api/fun/reminders') {
    const d = Number(body.daysBefore);
    if (![0, 1, 2, 3, 5, 7].includes(d)) throw new HttpError(400, 'Escolha quantos dias antes avisar.');
    f.reminders.daysBefore = d;
    return done();
  }

  // ---- rendimento do cofrinho (simulação) ----
  if (method === 'PUT' && path === '/api/fun/yield') {
    if (body.enabled !== undefined) {
      if (typeof body.enabled !== 'boolean') throw new HttpError(400, 'Ligar ou desligar o rendimento?');
      f.yield.enabled = body.enabled;
    }
    if (body.cdiPercent !== undefined) {
      const p = Number(body.cdiPercent);
      if (!Number.isInteger(p) || p < 1 || p > 300) throw new HttpError(400, 'Escolha um percentual do CDI entre 1 e 300.');
      f.yield.cdiPercent = p;
    }
    return done();
  }

  // ---- lembrete de lançar gasto (regras de cada pessoa) ----
  if (path === '/api/fun/log-reminders') {
    if (method === 'GET') return { logReminders: logRem.configOf(db, email) };
    if (method === 'PUT') {
      try { logRem.saveConfig(db, email, body); } catch (e) { if (e instanceof logRem.ConfigError) throw new HttpError(400, e.message); throw e; }
      return done({ logReminders: logRem.configOf(db, email) });
    }
  }

  // ---- acertos de contas ----
  if (method === 'POST' && path === '/api/fun/settlements') {
    const from = String(body.from || '');
    const to = String(body.to || '');
    if (!EMAILS().includes(from) || !EMAILS().includes(to) || from === to) throw new HttpError(400, 'Quem pagou quem?');
    const s = { id: store.id('acerto'), from, to, amountCents: money(body.amount, 'valor'), date: todayISO(), by: email, createdAt: now() };
    f.settlements.push(s);
    const out = await done({ settlement: s });
    await notifyEvent(email, 'acertos', { title: 'Acerto do casal registrado 🤝', body: `${nameOf(from)} pagou ${(s.amountCents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} para ${nameOf(to)}.` });
    return out;
  }
  if ((m = path.match(/^\/api\/fun\/settlements\/([\w-]+)$/)) && method === 'DELETE') {
    f.settlements = f.settlements.filter((x) => x.id !== m[1]);
    return done();
  }

  return undefined;
}

module.exports = { funRoutes, normalizeFun, PET_LEVEL_FOR };
