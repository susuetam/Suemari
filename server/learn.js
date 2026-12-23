'use strict';
/**
 * O que o Suemari aprende com as notas: correções de loja e de item feitas numa nota lida
 * valem nas próximas leituras. Os apelidos ficam no espaço (`db.aliases`), nunca no navegador.
 *
 * Loja: `c:<cnpj>`, `n:<razão social>` e `m:<nome lido>`. Item: `<loja final>|<texto impresso>`.
 * Cada apelido é { to, at }: o banco (jsonb) não guarda a ordem das chaves, então `at` diz qual é o mais antigo.
 */
const { canonicalMerchant, merchantKey: mkey } = require('./merchants');

const MAX = 500;
const QTY = /^\d+x\s+/i;
const MORE = /^… e mais \d+ itens$/; // linha que o navegador põe quando os itens não cabem

const text = (s) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) : '');
const bare = (line) => line.replace(QTY, '');

/** Limpa o que foi lido (vem do navegador na hora de salvar: nunca confiar). */
function cleanRead(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const digits = typeof x.cnpj === 'string' ? x.cnpj.replace(/\D/g, '') : '';
  return {
    merchant: text(x.merchant),
    legal: text(x.legal),
    cnpj: digits.length === 14 ? digits : '',
    items: (Array.isArray(x.items) ? x.items.slice(0, 60) : []).map((i) => ({ raw: text(i?.raw), line: text(i?.line) })),
  };
}

const storeKeys = (read) => [
  read.cnpj && `c:${read.cnpj}`,
  mkey(read.legal) && `n:${mkey(read.legal)}`,
  mkey(read.merchant) && `m:${mkey(read.merchant)}`,
].filter(Boolean);

const itemKey = (store, raw) => (mkey(store) && mkey(raw) ? `${mkey(store)}|${mkey(raw)}` : '');

/** Grava o apelido e, passando do limite, tira o mais antigo. */
function put(map, key, to) {
  map[key] = { to, at: Object.values(map).reduce((max, v) => Math.max(max, v.at + 1), Date.now()) };
  const keys = Object.keys(map);
  if (keys.length > MAX) keys.sort((a, b) => map[a].at - map[b].at).slice(0, keys.length - MAX).forEach((k) => delete map[k]);
}

/** Troca, na leitura, a loja e os itens que já foram corrigidos antes. */
function applyAliases(aliases, receipt) {
  const read = receipt?.read;
  if (!aliases || !read) return receipt;
  const hit = storeKeys(read).find((k) => aliases.stores?.[k]);
  const merchant = hit ? aliases.stores[hit].to : receipt.merchant;
  const lines = read.items.map((it) => {
    const alias = aliases.items?.[itemKey(merchant, it.raw)];
    return alias ? `${it.line.match(QTY)?.[0] || ''}${alias.to}` : it.line;
  });
  const out = {
    ...receipt,
    merchant,
    name: receipt.name === receipt.merchant ? merchant : receipt.name,
    items: lines,
    read: { ...read, items: read.items.map((it, i) => ({ ...it, line: lines[i] })) },
  };
  // o que já foi corrigido uma vez não precisa mais ser conferido
  if (receipt.doubts) out.doubts = receipt.doubts.filter((d) => lines.includes(d));
  return out;
}

/** Aprende com o que a pessoa salvou, comparando com o que foi lido. */
function learnFrom(aliases, read, saved) {
  const store = canonicalMerchant(text(saved?.merchant));
  if (!aliases || !read || !store) return;

  for (const k of storeKeys(read)) if (store !== read.merchant || aliases.stores[k]) put(aliases.stores, k, store);

  const lines = String(saved.description || '').split('\n').map(text).filter((l) => l && !MORE.test(l));
  if (lines.length !== read.items.length) return; // linha a mais ou a menos: não dá para saber qual é qual
  const now = lines.map(bare);
  const before = read.items.map((it) => bare(it.line));
  read.items.forEach((it, i) => {
    const key = itemKey(store, it.raw);
    if (!key || !now[i] || now[i] === before[i]) return;
    // linha que só mudou de lugar (a nova veio de outra posição, ou a antiga foi parar em outra) não ensina
    if (before.includes(now[i]) || now.some((l, j) => j !== i && l === before[i] && before[j] !== before[i])) return;
    put(aliases.items, key, now[i]);
  });
}

/** Loja renomeada: os apelidos passam a usar o nome novo. */
function renameAliases(aliases, fromKey, to) {
  if (!aliases || !fromKey || !mkey(to)) return;
  for (const alias of Object.values(aliases.stores)) if (mkey(alias.to) === fromKey) alias.to = to;
  for (const key of Object.keys(aliases.items)) {
    const [store, raw] = key.split('|');
    if (store !== fromKey || mkey(to) === fromKey) continue;
    aliases.items[`${mkey(to)}|${raw}`] = aliases.items[key];
    delete aliases.items[key];
  }
}

module.exports = { cleanRead, applyAliases, learnFrom, renameAliases };
