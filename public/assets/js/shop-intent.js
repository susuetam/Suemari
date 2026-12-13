// Entende pedidos de produto no chat do Patolino ("me vê um liquidificador até 300 reais").
// Função pura, sem DOM nem store: dá para testar no node.

const strip = (s) => Array.from(s).map((c) => c.normalize('NFD').replace(/[̀-ͯ]/g, '')).join('');
const SEARCH_VERB = /\b(me ve|me veja|me da|me de|me passa|acha|ache|procura|busca|indica|quero|opcoes|opcao|link|links|sugere|sugira)\b/;
const HANDLED = /\b(da pra|posso comprar|consigo comprar|cabe comprar)\b/;
const SPENDING = /\b(gastei|gastamos|gasto|gastos|fatura|faturas|conta|contas|meta|metas|placar|quanto|piada)\b/;
const PRICE = /(?:\b(?:por ate|ate|no maximo|menos de|abaixo de|por)\s*)(?:r\$\s*)?(?:(\d+(?:[.,]\d+)*)(?:\s*(mil)\b)?|\b(mil)\b)(?:\s*(?:reais|real|contos?|pilas?)\b)?(?![a-z0-9$])/;
const LEAD = new Set('me ve veja da de passa acha ache procura busca indica quero opcoes opcao link links sugere sugira um uma uns umas o a os as do dos das pra para pro por favor ai ae la algum alguma alguns algumas voce vc patolino quack ola oi e ou ver comprar que'.split(' '));
const TRAIL = new Set('de do da por ate para pra favor ai ae pf pfv e um uma com que la'.split(' '));
const NOT_PRODUCT = new Set('piada ajuda dica dicas abraco conselho resumo ideia ideias saber falar conversar sair mais algo coisa coisas'.split(' '));

function toCents(num, mil, milOnly) {
  if (milOnly) return 100000;
  let s = num;
  if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '').replace(',', '.');
  else if (s.includes(',')) s = s.replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  let x = Number(s);
  if (!Number.isFinite(x)) return null;
  if (mil) x *= 1000;
  const c = Math.round(x * 100);
  return c > 0 ? c : null;
}

/** → null ou { query, maxCents|null } */
export function parseShopIntent(text) {
  let t = String(text ?? '').normalize('NFC').toLowerCase();
  let n = strip(t);
  if (n.length !== t.length) t = n;
  if (!n.trim() || n.length > 300) return null;
  if (HANDLED.test(n) || SPENDING.test(n) || !SEARCH_VERB.test(n)) return null;

  let maxCents = null;
  const m = PRICE.exec(n);
  if (m) {
    maxCents = toCents(m[1], m[2], !!m[3]);
    t = `${t.slice(0, m.index)} ${t.slice(m.index + m[0].length)}`;
    n = `${n.slice(0, m.index)} ${n.slice(m.index + m[0].length)}`;
  }
  const clean = (s) => s.replace(/[^\p{L}\p{N}\s+\-]/gu, ' ').split(/\s+/).filter(Boolean);
  const to = clean(t); const no = clean(n);
  if (to.length !== no.length) return null;
  let a = 0; let b = no.length;
  while (a < b && LEAD.has(no[a])) a++;
  while (b > a && TRAIL.has(no[b - 1])) b--;
  const words = no.slice(a, b);
  if (!words.length || words.length > 7 || NOT_PRODUCT.has(words[0])) return null;
  if (words.every((w) => NOT_PRODUCT.has(w))) return null;
  const query = to.slice(a, b).join(' ');
  if (query.length < 2 || query.length > 80) return null;
  return { query, maxCents };
}
