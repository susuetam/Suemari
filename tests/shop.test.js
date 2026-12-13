'use strict';
// Lista de compras e busca de produtos: node --test tests/
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'suemari-shop-'));
process.env.SUEMARI_DATA_DIR = dir;
process.env.SUEMARI_SETUP_CODE = '424242';
delete process.env.AI_GATEWAY_API_KEY;
delete process.env.VERCEL_OIDC_TOKEN;
delete process.env.SUEMARI_DEMO;
const store = require('../server/db');
const { createServer } = require('../server');
const { cleanOptions, cleanOptionsDetailed, searchLinks, searchProducts } = require('../server/shop-search');

let server, base, cookie = '';
const SUE = 'sue@exemplo.com';

async function call(p, { method = 'GET', body } = {}) {
  const res = await fetch(base + p, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const setC = res.headers.get('set-cookie');
  if (setC) cookie = setC.split(';')[0];
  let data = null;
  try { data = await res.json(); } catch { /* html */ }
  return { status: res.status, data };
}

fs.writeFileSync(path.join(dir, 'db.json'), JSON.stringify({ version: 1, createdAt: new Date().toISOString(), users: {}, transactions: [], goals: [] }));

before(async () => {
  await store.load();
  server = createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
  const r = await call('/api/auth/signup', { method: 'POST', body: { email: SUE, code: '424242', name: 'Sue', password: 'segredo1' } });
  assert.equal(r.status, 200);
});
after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); });

const opt = (over = {}) => ({ name: 'Air Fryer 4L', store: 'Magalu', priceCents: 29900, url: 'https://www.magazineluiza.com.br/air-fryer/p/123/', note: 'Cesto antiaderente', ...over });

test('cleanOptions: aceita JSON puro e dentro de ```json', () => {
  const json = JSON.stringify({ options: [opt()] });
  assert.equal(cleanOptions(json).length, 1);
  assert.equal(cleanOptions('```json\n' + json + '\n```').length, 1);
  assert.equal(cleanOptions('Aqui vai:\n```\n' + json + '\n```').length, 1);
  assert.deepEqual(cleanOptions('não é json'), []);
});

test('cleanOptions: descarta links e preços perigosos ou inválidos', () => {
  const list = [
    opt({ url: 'http://www.loja.com.br/p/1' }),
    opt({ url: 'https://10.0.0.1/p/1' }),
    opt({ url: 'https://127.0.0.1/p/1' }),
    opt({ url: 'https://localhost/p/1' }),
    opt({ url: 'https://servidor.local/p/1' }),
    opt({ url: 'https://api.internal/p/1' }),
    opt({ url: 'https://user:senha@www.loja.com.br/p/1' }),
    opt({ url: 'https://semponto/p/1' }),
    opt({ url: '' }),
    opt({ name: '', url: 'https://www.loja.com.br/p/2' }),
    opt({ priceCents: 99999, url: 'https://www.loja.com.br/p/3' }),
    opt({ priceCents: 'abc', url: 'https://www.loja.com.br/p/4' }),
    opt({ url: 'https://www.loja.com.br/ok' }),
  ];
  const out = cleanOptions({ options: list }, { maxCents: 50000 });
  assert.deepEqual(out.map((o) => o.url), ['https://www.loja.com.br/ok']);
  assert.equal(cleanOptions({ options: [opt({ priceCents: 60000 })] }, { maxCents: 50000 }).length, 0, 'acima do máximo');
});

test('cleanOptions: tira duplicata de url e limita a 5', () => {
  const dup = cleanOptions({ options: [opt(), opt({ name: 'Outro nome' })] });
  assert.equal(dup.length, 1);
  const many = Array.from({ length: 9 }, (_, i) => opt({ url: `https://www.loja${i}.com.br/p/${i}` }));
  assert.equal(cleanOptions({ options: many }).length, 5);
});

test('cleanOptions: corta textos longos', () => {
  const [o] = cleanOptions({ options: [opt({ name: 'x'.repeat(200), store: 'y'.repeat(100), note: 'z'.repeat(200) })] });
  assert.equal(o.name.length, 80);
  assert.equal(o.store.length, 30);
  assert.equal(o.note.length, 80);
});

test('lista de compras: criar, listar, marcar, editar, apagar', async () => {
  let r = await call('/api/fun/shop', { method: 'POST', body: { name: 'Leite', category: 'mercado', qty: '2', price: '5,50', url: 'https://www.loja.com.br/leite' } });
  assert.equal(r.status, 200);
  const item = r.data.item;
  assert.match(item.id, /^shop/);
  assert.equal(item.name, 'Leite');
  assert.equal(item.qty, '2');
  assert.equal(item.priceCents, 550);
  assert.equal(item.done, false);
  assert.equal(item.boughtAt, null);
  assert.equal(r.data.fun.shopping.items.length, 1);

  r = await call('/api/bootstrap');
  assert.equal(r.data.fun.shopping.items[0].id, item.id);

  r = await call(`/api/fun/shop/${item.id}`, { method: 'PUT', body: { done: true } });
  assert.equal(r.status, 200);
  assert.equal(r.data.item.done, true);
  assert.match(r.data.item.boughtAt, /^\d{4}-\d{2}-\d{2}$/);
  r = await call(`/api/fun/shop/${item.id}`, { method: 'PUT', body: { done: false } });
  assert.equal(r.data.item.boughtAt, null);

  r = await call(`/api/fun/shop/${item.id}`, { method: 'PUT', body: { name: 'Leite integral', category: 'casa', qty: '1 kg', price: '', url: '' } });
  assert.equal(r.data.item.name, 'Leite integral');
  assert.equal(r.data.item.category, 'casa');
  assert.equal(r.data.item.priceCents, null);
  assert.equal(r.data.item.url, '');
  assert.equal((await call(`/api/fun/shop/${item.id}`, { method: 'PUT', body: { url: 'javascript:alert(1)' } })).status, 400);

  r = await call(`/api/fun/shop/${item.id}`, { method: 'DELETE' });
  assert.equal(r.status, 200);
  assert.equal(r.data.fun.shopping.items.length, 0);
  assert.equal((await call(`/api/fun/shop/${item.id}`, { method: 'DELETE' })).status, 404);
});

test('lista de compras: categoria padrão, clear-done por categoria e validações', async () => {
  const add = async (name, category) => (await call('/api/fun/shop', { method: 'POST', body: { name, category } })).data.item;
  const a = await add('Arroz', 'mercado');
  const b = await add('Feijão', 'mercado');
  const c = await add('Dipirona', 'farmacia');
  const d = await add('Ração', 'pet');
  const e = (await call('/api/fun/shop', { method: 'POST', body: { name: 'Sem categoria' } })).data.item;
  assert.equal(e.category, 'mercado');
  for (const it of [a, c, d]) await call(`/api/fun/shop/${it.id}`, { method: 'PUT', body: { done: true } });

  let r = await call('/api/fun/shop/clear-done', { method: 'POST', body: { category: 'mercado' } });
  assert.equal(r.status, 200);
  let names = r.data.fun.shopping.items.map((x) => x.name).sort();
  assert.deepEqual(names, ['Dipirona', 'Feijão', 'Ração', 'Sem categoria']);

  assert.equal((await call('/api/fun/shop/clear-done', { method: 'POST', body: { category: 'xyz' } })).status, 400);

  r = await call('/api/fun/shop/clear-done', { method: 'POST', body: {} });
  names = r.data.fun.shopping.items.map((x) => x.name).sort();
  assert.deepEqual(names, ['Feijão', 'Sem categoria']);

  assert.equal((await call('/api/fun/shop', { method: 'POST', body: { name: 'X', category: 'carros' } })).status, 400);
  assert.equal((await call('/api/fun/shop', { method: 'POST', body: { name: '   ', category: 'mercado' } })).status, 400);
  assert.equal((await call('/api/fun/shop', { method: 'POST', body: { name: 'y'.repeat(61), category: 'mercado' } })).status, 400);
  assert.equal((await call('/api/fun/shop', { method: 'POST', body: { name: 'X', qty: '1234567890123' } })).status, 400);
  assert.equal((await call('/api/fun/shop', { method: 'POST', body: { name: 'X', price: '-3' } })).status, 400);
  assert.equal((await call(`/api/fun/shop/${b.id}`, { method: 'PUT', body: { category: 'carros' } })).status, 400);
});

test('busca de produtos: valida o corpo e, sem credencial, devolve erro em português (sem rede)', async () => {
  const realFetch = global.fetch;
  let outbound = 0;
  global.fetch = (u, ...rest) => {
    if (String(u).includes('ai-gateway')) { outbound++; throw new Error('rede proibida no teste'); }
    return realFetch(u, ...rest);
  };
  try {
    assert.equal((await call('/api/shop/search', { method: 'POST', body: { query: 'a' } })).status, 400);
    assert.equal((await call('/api/shop/search', { method: 'POST', body: {} })).status, 400);
    assert.equal((await call('/api/shop/search', { method: 'POST', body: { query: 'air fryer', max: -5 } })).status, 400);
    assert.equal((await call('/api/shop/search', { method: 'POST', body: { query: 'air fryer', max: 'abc' } })).status, 400);
    const r = await call('/api/shop/search', { method: 'POST', body: { query: 'air fryer', max: 300 } });
    assert.equal(r.status, 502);
    assert.match(r.data.error, /busca não está disponível/);
    assert.equal(outbound, 0);
  } finally { global.fetch = realFetch; }
  const saved = cookie; cookie = '';
  assert.equal((await call('/api/shop/search', { method: 'POST', body: { query: 'air fryer' } })).status, 401);
  cookie = saved;
});

test('cleanOptions: preço em reais, texto e priceCents decimal', () => {
  const one = (o) => cleanOptions({ options: [opt(o)] })[0]?.priceCents;
  assert.equal(one({ priceCents: 189.9 }), 18990);
  assert.equal(one({ priceCents: 'R$ 1.299,90' }), 129990);
  assert.equal(one({ priceCents: undefined, price: 189.9 }), 18990);
  assert.equal(one({ priceCents: undefined, price: 'R$ 299' }), 29900);
  assert.equal(one({ priceCents: undefined, price: '1.299' }), 129900);
  assert.equal(one({ priceCents: 29900 }), 29900);
  assert.equal(one({ priceCents: null }), null, 'sem preço continua permitido');
  assert.equal(one({ priceCents: 0 }), undefined, 'zero é inválido');
  assert.equal(one({ priceCents: 200_000_000 }), undefined, 'acima de 1.000.000 reais');
});

test('cleanOptionsDetailed: conta os motivos de descarte', () => {
  const r = cleanOptionsDetailed({ options: [
    opt({ url: 'http://x.com.br/p' }), opt({ name: '' }), opt({ priceCents: -5, url: 'https://www.a.com.br/1' }),
    opt({ priceCents: 90000, url: 'https://www.a.com.br/2' }), opt({ url: 'https://www.a.com.br/3' }), opt({ url: 'https://www.a.com.br/3' }),
  ] }, { maxCents: 50000 });
  assert.equal(r.options.length, 1);
  assert.equal(r.over.length, 1);
  assert.equal(r.over[0].overMax, true);
  assert.deepEqual(r.dropped, { semNomeOuUrl: 1, urlInvalida: 1, duplicada: 1, preco: 1, acimaMax: 1 });
  assert.equal(r.parsed, true);
  assert.equal(cleanOptionsDetailed('lixo').parsed, false);
});

test('searchLinks: links de busca nas lojas, com filtro de preço', () => {
  const l = searchLinks('geladeira frost free', 500000);
  assert.deepEqual(l.map((x) => x.store), ['Mercado Livre', 'Amazon', 'Magazine Luiza', 'Shopee']);
  assert.equal(l[0].url, 'https://lista.mercadolivre.com.br/geladeira-frost-free_PriceRange_0-5000');
  assert.equal(l[1].url, 'https://www.amazon.com.br/s?k=geladeira%20frost%20free&rh=p_36%3A-500000');
  assert.equal(l[2].url, 'https://www.magazineluiza.com.br/busca/geladeira%20frost%20free/');
  assert.equal(l[3].url, 'https://shopee.com.br/search?keyword=geladeira%20frost%20free');
  for (const x of l) { assert.equal(x.kind, 'search'); assert.equal(x.priceCents, null); assert.equal(x.note, 'Abre a busca na loja'); }
  assert.equal(l[0].name, 'Buscar geladeira frost free na Mercado Livre');
  const sem = searchLinks('tv');
  assert.equal(sem[0].url, 'https://lista.mercadolivre.com.br/tv');
  assert.equal(sem[1].url, 'https://www.amazon.com.br/s?k=tv');
  assert.deepEqual(searchLinks(''), []);
});

/** Roda searchProducts com o gateway e as lojas simulados (sem rede). */
async function runSearch(replies, { maxCents = null, storeStatus = 200 } = {}) {
  const realFetch = global.fetch;
  const saved = process.env.AI_GATEWAY_API_KEY;
  const warn = console.warn;
  process.env.AI_GATEWAY_API_KEY = 'teste';
  console.warn = () => {};
  let n = 0;
  global.fetch = async (u) => {
    if (String(u).includes('ai-gateway')) {
      const content = replies[Math.min(n++, replies.length - 1)];
      return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content } }] }) };
    }
    return { status: storeStatus, body: null };
  };
  try { return { out: await searchProducts({ query: 'liquidificador', maxCents }), calls: n }; } finally {
    global.fetch = realFetch; console.warn = warn;
    if (saved === undefined) delete process.env.AI_GATEWAY_API_KEY; else process.env.AI_GATEWAY_API_KEY = saved;
  }
}
const J = (...o) => JSON.stringify({ options: o });

test('busca: se nada cabe no limite, devolve as mais baratas marcadas overMax', async () => {
  const { out } = await runSearch([J(opt({ priceCents: 50000, url: 'https://www.a.com.br/1' }), opt({ priceCents: 35000, url: 'https://www.a.com.br/2' }), opt({ priceCents: 40000, url: 'https://www.a.com.br/3' }), opt({ priceCents: 60000, url: 'https://www.a.com.br/4' }))], { maxCents: 30000 });
  assert.deepEqual(out.options.map((o) => o.priceCents), [35000, 40000, 50000]);
  assert.ok(out.options.every((o) => o.overMax === true));
  assert.equal(out.fallback, undefined);
});

test('busca: se alguma cabe no limite, descarta as acima', async () => {
  const { out } = await runSearch([J(opt({ priceCents: 25000, url: 'https://www.a.com.br/1' }), opt({ priceCents: 35000, url: 'https://www.a.com.br/2' }))], { maxCents: 30000 });
  assert.equal(out.options.length, 1);
  assert.equal(out.options[0].overMax, undefined);
});

test('busca: resposta vazia do primeiro modelo tenta o segundo', async () => {
  const { out, calls } = await runSearch(['não é json', J(opt())]);
  assert.equal(calls, 2);
  assert.equal(out.options.length, 1);
});

test('busca: todos os links mortos (404) voltam como unverified', async () => {
  const { out } = await runSearch([J(opt())], { storeStatus: 404 });
  assert.equal(out.options.length, 1);
  assert.equal(out.unverified, true);
  assert.equal(out.options[0].unverified, true);
});

test('busca: sem nenhuma opção, cai nos links de busca das lojas', async () => {
  const { out } = await runSearch(['nada', '{"options":[]}'], { maxCents: 30000 });
  assert.equal(out.fallback, true);
  assert.equal(out.options.length, 4);
  assert.ok(out.options.every((o) => o.kind === 'search' && o.priceCents === null));
});
