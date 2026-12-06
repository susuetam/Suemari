// Estado do app no navegador + mutações (sempre passando pela API).
import { api } from './api.js';
import { achievements } from './domain.js';
import { ymOf } from './fmt.js';

export const state = { ready: false, transactions: [], goals: [], users: [] };
const listeners = new Set();
const unlockListeners = new Set();

export const onChange = (fn) => (listeners.add(fn), () => listeners.delete(fn));
export const onUnlock = (fn) => unlockListeners.add(fn);
const emit = () => listeners.forEach((fn) => fn(state));

// Cópia dos dados na sessão do navegador: a próxima página abre na hora e depois se atualiza.
const CACHE = 'suemari:boot';
let lastRaw = null;
const snapshot = (d) => JSON.stringify({ me: d.me, users: d.users, space: d.space, formerUsers: d.formerUsers, catalog: d.catalog, today: d.today, transactions: d.transactions, goals: d.goals, cards: d.cards, fun: d.fun, merchants: d.merchants });
function saveCache() {
  try { lastRaw = snapshot(state); sessionStorage.setItem(CACHE, lastRaw); } catch { /* sem espaço ou modo privado */ }
}
export function clearCache() {
  try {
    sessionStorage.removeItem(CACHE);
    Object.keys(sessionStorage).filter((k) => k.startsWith('suemari:html:')).forEach((k) => sessionStorage.removeItem(k));
  } catch { /* ok */ }
}
/** Usa a cópia da sessão, se houver. Devolve true quando deu para desenhar sem esperar a rede. */
export function loadCached() {
  try {
    const raw = sessionStorage.getItem(CACHE);
    const d = raw && JSON.parse(raw);
    if (!d?.me) return false;
    Object.assign(state, d, { ready: true });
    lastRaw = raw;
    markMode();
    return true;
  } catch {
    return false;
  }
}

export async function load() {
  const data = await api('/api/bootstrap');
  if (lastRaw && snapshot(data) === lastRaw) { checkUnlocks(); return state; } // nada mudou: não redesenha
  Object.assign(state, data, { ready: true });
  markMode();
  saveCache();
  // marca como "já vistas" as conquistas existentes na primeira visita deste navegador
  const seen = seenSet();
  if (!localStorage.getItem(seenKey())) {
    achievements(state, state.me.email).filter((a) => a.unlocked).forEach((a) => seen.add(a.key));
    saveSeen(seen);
  }
  emit();
  checkUnlocks();
  return state;
}

// ---------- conquistas novas ----------
const seenKey = () => `suemari:seen:${state.me?.email}`;
function seenSet() {
  try { return new Set(JSON.parse(localStorage.getItem(seenKey()) || '[]')); } catch { return new Set(); }
}
function saveSeen(set) {
  try { localStorage.setItem(seenKey(), JSON.stringify([...set])); } catch { /* modo privado */ }
}
function checkUnlocks() {
  const seen = seenSet();
  const fresh = achievements(state, state.me.email).filter((a) => a.unlocked && !seen.has(a.key));
  if (!fresh.length) return;
  fresh.forEach((a) => seen.add(a.key));
  saveSeen(seen);
  unlockListeners.forEach((fn) => fn(fresh));
}
function commit() {
  saveCache();
  emit();
  checkUnlocks();
}

// ---------- Solo ou Casal ----------
/** Duas pessoas no espaço (modo Casal ativo). Com o convite pendente ainda é Solo na prática. */
export const isCouple = () => (state.users?.length || 0) >= 2;
/** Marca o <html> para o CSS esconder o que só faz sentido a dois. */
function markMode() {
  const c = isCouple();
  document.documentElement.classList.toggle('mode-solo', !c);
  document.documentElement.classList.toggle('mode-casal', c);
}
/** Nome do "nós": "vocês" no Casal, "você" no Solo (textos que servem aos dois modos). */
export const we = (casal, solo) => (isCouple() ? casal : solo);

// ---------- consultas ----------
export const userBy = (email) => state.users.find((u) => u.email === email) || formerUser(email);
// quem já saiu do espaço (desvinculou) continua com nome nos lançamentos antigos
const formerUser = (email) => { const f = state.formerUsers?.[email]; return f ? { email, name: f.name, avatar: f.avatar, color: '' } : undefined; };
export const partner = () => state.users.find((u) => u.email !== state.me.email);
export function ownerInfo(owner) {
  if (owner === 'casal') return { name: 'Casal', avatar: '💞', color: 'casal' };
  const u = userBy(owner);
  return u ? { name: u.name, avatar: u.avatar, color: u.color } : { name: '?', avatar: '❔', color: '' };
}
export function category(kind, key) {
  const list = kind === 'income' ? state.catalog.INCOME_CATEGORIES : state.catalog.EXPENSE_CATEGORIES;
  return list.find((c) => c.key === key) || { key, label: key, emoji: '📦' };
}
export const anyCategory = (key) =>
  [...state.catalog.EXPENSE_CATEGORIES, ...state.catalog.INCOME_CATEGORIES].find((c) => c.key === key) || { key, label: key, emoji: '📦' };
export const method = (key) => state.catalog.PAYMENT_METHODS.find((m) => m.key === key) || { key, label: key || '—', emoji: '💸' };

// ---------- mês selecionado (compartilhado entre páginas) ----------
export function currentMonth() {
  const q = new URLSearchParams(location.search).get('m');
  if (q && /^\d{4}-\d{2}$/.test(q)) return q;
  try { return sessionStorage.getItem('suemari:month') || ymOf(state.today); } catch { return ymOf(state.today); }
}
export function setMonth(ym) {
  try { sessionStorage.setItem('suemari:month', ym); } catch { /* ok */ }
  const url = new URL(location.href);
  url.searchParams.set('m', ym);
  history.replaceState(null, '', url);
  emit();
}

// ---------- mutações ----------
export async function createTx(body) {
  const { transaction } = await api('/api/transactions', { method: 'POST', body });
  state.transactions = [...state.transactions, transaction];
  commit();
  return transaction;
}
export async function createTxBulk(items) {
  const { transactions } = await api('/api/transactions/bulk', { method: 'POST', body: { items } });
  state.transactions = [...state.transactions, ...transactions];
  commit();
  return transactions;
}
export async function updateTx(id, body) {
  const { transaction } = await api(`/api/transactions/${id}`, { method: 'PUT', body });
  state.transactions = state.transactions.map((t) => (t.id === id ? transaction : t));
  commit();
  return transaction;
}
/** Ação em lote: 'pay' | 'unpay' | 'delete' em vários lançamentos ({id, month?}). */
export async function bulkTx(action, items) {
  const r = await api('/api/transactions/bulk-action', { method: 'POST', body: { action, items } });
  state.transactions = r.transactions;
  commit();
  return r;
}
export async function deleteTx(id) {
  const { deleted } = await api(`/api/transactions/${id}`, { method: 'DELETE' });
  state.transactions = state.transactions.filter((t) => t.id !== id);
  commit();
  return deleted;
}
export async function payTx(id, paid = true, month) {
  const { transaction } = await api(`/api/transactions/${id}/pay`, { method: 'POST', body: { paid, ...(month ? { month } : {}) } });
  state.transactions = state.transactions.map((t) => (t.id === id ? transaction : t));
  commit();
  return transaction;
}
export async function skipMonth(id, month, skip = true) {
  const { transaction } = await api(`/api/transactions/${id}/skip`, { method: 'POST', body: { month, skip } });
  state.transactions = state.transactions.map((t) => (t.id === id ? transaction : t));
  commit();
  return transaction;
}
export async function setMonthAmount(id, month, amount) {
  const { transaction } = await api(`/api/transactions/${id}/month`, { method: 'POST', body: { month, amount } });
  state.transactions = state.transactions.map((t) => (t.id === id ? transaction : t));
  commit();
  return transaction;
}
export async function createGoal(body) {
  const { goal } = await api('/api/goals', { method: 'POST', body });
  state.goals = [...state.goals, goal];
  commit();
  return goal;
}
export async function updateGoal(id, body) {
  const { goal } = await api(`/api/goals/${id}`, { method: 'PUT', body });
  state.goals = state.goals.map((g) => (g.id === id ? goal : g));
  commit();
  return goal;
}
export async function deleteGoal(id) {
  const { deleted } = await api(`/api/goals/${id}`, { method: 'DELETE' });
  state.goals = state.goals.filter((g) => g.id !== id);
  commit();
  return deleted;
}
export async function copyGoals(from, to) {
  const { goals } = await api('/api/goals/copy', { method: 'POST', body: { from, to } });
  state.goals = [...state.goals, ...goals];
  commit();
  return goals;
}
export async function updateProfile(body) {
  const { me, users } = await api('/api/profile', { method: 'PUT', body });
  Object.assign(state, { me, users });
  saveCache();
  emit();
  return me;
}

// ---------- cartões ----------
export async function updateCard(key, body) {
  const { cards, CARDS } = await api(`/api/cards/${key}`, { method: 'PUT', body });
  state.cards = cards;
  if (CARDS) state.catalog = { ...state.catalog, CARDS };
  commit();
  return cards[key];
}
export async function createCard(body) {
  const { cards, CARDS, key } = await api('/api/cards', { method: 'POST', body });
  state.cards = cards;
  state.catalog = { ...state.catalog, CARDS };
  commit();
  return key;
}
export async function deleteCard(key) {
  const { cards, CARDS } = await api(`/api/cards/${key}`, { method: 'DELETE' });
  state.cards = cards;
  state.catalog = { ...state.catalog, CARDS };
  commit();
}
export function setSpace(space) {
  state.space = space;
  commit();
}
export async function addAdvance(key, body) {
  const { cards, advance } = await api(`/api/cards/${key}/advances`, { method: 'POST', body });
  state.cards = cards;
  commit();
  return advance;
}

export async function removeAdvance(key, id) {
  const { cards } = await api(`/api/cards/${key}/advances/${id}`, { method: 'DELETE' });
  state.cards = cards;
  commit();
}

export async function payInvoice(key, month, paid = true) {
  const { cards } = await api(`/api/cards/${key}/invoice`, { method: 'POST', body: { month, paid } });
  state.cards = cards;
  commit();
  return cards[key];
}

// ---------- reações e assinaturas ----------
function replaceTx(transaction) {
  state.transactions = state.transactions.map((t) => (t.id === transaction.id ? transaction : t));
  commit();
  return transaction;
}
export async function reactTx(id, emoji) {
  const { transaction } = await api(`/api/transactions/${id}/react`, { method: 'POST', body: { emoji } });
  return replaceTx(transaction);
}
export async function confirmSub(id) {
  const { transaction } = await api(`/api/transactions/${id}/confirm`, { method: 'POST' });
  return replaceTx(transaction);
}

// ---------- pato, cofrinhos, desafios, aposta, mural e acertos ----------
export async function funApi(path, method = 'POST', body) {
  const res = await api(`/api/fun${path}`, { method, body });
  state.fun = res.fun;
  commit();
  return res;
}

/** Pede à IA o desenho do sonho (Casinha do Patolino). Na demonstração não chama nada. Atualiza o cofrinho ao chegar. */
export async function requestDreamObject(jarId, regenerate = false) {
  if (state.demo) throw new Error('Na demonstração os desenhos dos sonhos não são gerados.');
  const res = await api('/api/ai/dream-object', { method: 'POST', body: { jarId, regenerate } });
  const jars = state.fun?.jars;
  const i = jars ? jars.findIndex((j) => j.id === jarId) : -1;
  if (i >= 0 && res.jar) { jars[i] = res.jar; commit(); }
  return res.jar;
}

// ---------- estabelecimentos salvos ----------
export async function renameMerchant(from, to) {
  const r = await api('/api/merchants', { method: 'PUT', body: { from, to } });
  state.transactions = r.transactions;
  state.merchants = r.merchants;
  commit();
  return r;
}
export async function hideMerchant(name) {
  const r = await api('/api/merchants/hide', { method: 'POST', body: { name } });
  state.merchants = r.merchants;
  commit();
  return r;
}
