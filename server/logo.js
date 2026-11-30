'use strict';
// Ícone oficial das lojas, em alta resolução.
// O servidor procura no site da própria empresa o maior ícone que ela publica
// (apple-touch-icon, <link rel="icon" sizes>, ícones do manifest) e guarda em cache.
// Só atende os sites da lista de marcas do app (nada de buscar endereço qualquer).
const fs = require('node:fs');
const path = require('node:path');

const MAX_HTML = 1.5 * 1024 * 1024;
const MAX_IMG = 1024 * 1024;
const MIN_PX = 64; // abaixo disso fica borrado ampliado: o app usa o próprio desenho
const UA = 'Mozilla/5.0 (compatible; SuemariIcons/1.0; +https://suemari.vercel.app)';

// A lista de sites vem do próprio brands.js (fonte única para o app e o servidor).
let ALLOW = null;
function allowlist() {
  if (ALLOW) return ALLOW;
  ALLOW = new Map();
  try {
    const src = fs.readFileSync(path.join(__dirname, '..', 'public', 'assets', 'js', 'brands.js'), 'utf8');
    const m = src.match(/const DOMAIN = (\{[^;]*\});/);
    for (const v of Object.values(JSON.parse(m[1]))) {
      const list = String(v).split('|').map((d) => d.trim().toLowerCase()).filter(Boolean);
      if (list.length) ALLOW.set(list[0], list);
    }
  } catch { /* sem lista: nada é buscado */ }
  return ALLOW;
}

const cache = new Map(); // domínio → { at, buf, type } | { at, miss: true }
const pending = new Map();
const HIT_TTL = 7 * 864e5;
const MISS_TTL = 6 * 3600e3;

function safeUrl(u) {
  try {
    const x = new URL(u);
    if (x.protocol !== 'https:') return null;
    const h = x.hostname;
    if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || /^[\d.]+$/.test(h) || h.includes(':')) return null;
    return x;
  } catch { return null; }
}

async function grab(url, max, accept) {
  const u = safeUrl(url);
  if (!u) return null;
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 3000);
  try {
    const r = await fetch(u, { redirect: 'follow', signal: ctl.signal, headers: { 'user-agent': UA, accept } });
    if (!r.ok || !safeUrl(r.url)) return null;
    const len = Number(r.headers.get('content-length') || 0);
    if (len > max) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > max || !buf.length) return null;
    return { buf, type: String(r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase(), url: r.url };
  } catch { return null; } finally { clearTimeout(t); }
}

// Tamanho real da imagem pelo cabeçalho (PNG, ICO, JPEG, GIF, WebP); SVG conta como grande.
function measure(buf, type) {
  const head = buf.subarray(0, 512).toString('latin1');
  if (type.includes('svg') || /<svg[\s>]/i.test(head)) return { px: 512, type: 'image/svg+xml' };
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) return { px: Math.min(buf.readUInt32BE(16), buf.readUInt32BE(20)), type: 'image/png' };
  if (buf.length > 6 && buf.readUInt16LE(0) === 0 && buf.readUInt16LE(2) === 1) {
    let px = 0;
    const n = buf.readUInt16LE(4);
    for (let i = 0; i < n && 6 + i * 16 + 16 <= buf.length; i++) px = Math.max(px, buf[6 + i * 16] || 256);
    return { px, type: 'image/x-icon' };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    for (let i = 2; i + 9 < buf.length;) {
      if (buf[i] !== 0xff) { i++; continue; }
      const mk = buf[i + 1];
      if (mk >= 0xc0 && mk <= 0xcf && mk !== 0xc4 && mk !== 0xc8 && mk !== 0xcc) return { px: Math.min(buf.readUInt16BE(i + 5), buf.readUInt16BE(i + 7)), type: 'image/jpeg' };
      i += 2 + buf.readUInt16BE(i + 2);
    }
    return { px: 0, type: 'image/jpeg' };
  }
  if (head.startsWith('GIF8')) return { px: Math.min(buf.readUInt16LE(6), buf.readUInt16LE(8)), type: 'image/gif' };
  if (head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP') {
    const kind = head.slice(12, 16);
    if (kind === 'VP8X') return { px: Math.min(1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)), type: 'image/webp' };
    if (kind === 'VP8 ') return { px: Math.min(buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff), type: 'image/webp' };
    if (kind === 'VP8L') { const b = buf.readUInt32LE(21); return { px: Math.min((b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1), type: 'image/webp' }; }
  }
  return null;
}

const attr = (tag, name) => (tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')) || [])
  .slice(2).find((x) => x !== undefined);
const bestSize = (s) => Math.max(0, ...String(s || '').split(/\s+/).map((x) => (x === 'any' ? 512 : parseInt(x, 10) || 0)));

async function candidates(host) {
  const out = [];
  const page = await grab(`https://${host}/`, MAX_HTML, 'text/html');
  const base = page?.url || `https://${host}/`;
  if (page) {
    const html = page.buf.toString('utf8');
    for (const tag of html.match(/<link\b[^>]*>/gi) || []) {
      const rel = String(attr(tag, 'rel') || '').toLowerCase();
      const href = attr(tag, 'href');
      if (!href) continue;
      if (rel.includes('manifest')) {
        const man = await grab(new URL(href, base).href, 256 * 1024, 'application/json');
        try {
          const j = JSON.parse(man.buf.toString('utf8'));
          for (const ic of j.icons || []) {
            if (ic.src && !String(ic.purpose || '').includes('monochrome')) {
              out.push({ url: new URL(ic.src, man.url).href, score: bestSize(ic.sizes) || 192, maskable: String(ic.purpose || '').includes('maskable') });
            }
          }
        } catch { /* manifest inválido */ }
      } else if (rel.includes('apple-touch-icon')) {
        out.push({ url: new URL(href, base).href, score: bestSize(attr(tag, 'sizes')) || 180 });
      } else if (/\bicon\b/.test(rel) && !rel.includes('mask')) {
        const svg = /\.svg(\?|$)/i.test(href) || /svg/i.test(attr(tag, 'type') || '');
        out.push({ url: new URL(href, base).href, score: svg ? 400 : bestSize(attr(tag, 'sizes')) || 32 });
      }
    }
  }
  out.push({ url: new URL('/apple-touch-icon.png', base).href, score: 180 });
  out.push({ url: new URL('/apple-touch-icon-precomposed.png', base).href, score: 179 });
  // preferência: ícone quadrado cheio (apple/maskable) do maior tamanho
  return out.sort((a, b) => b.score - a.score).filter((c, i, a) => a.findIndex((x) => x.url === c.url) === i);
}

async function resolve(key) {
  // no máximo ~9 s por loja: passou disso, fica o desenho do app
  return Promise.race([resolveAll(key), new Promise((ok) => setTimeout(() => ok(null), 9000))]);
}
async function resolveAll(key) {
  const hosts = allowlist().get(key) || [];
  let fallback = null;
  for (const d of hosts) {
    for (const host of d.startsWith('www.') ? [d] : [d, `www.${d}`]) {
      const list = await candidates(host);
      for (const c of list.slice(0, 5)) {
        const img = await grab(c.url, MAX_IMG, 'image/*');
        if (!img) continue;
        const m = measure(img.buf, img.type);
        if (!m) continue;
        if (m.px >= MIN_PX) return { buf: img.buf, type: m.type };
        if (!fallback || m.px > fallback.px) fallback = { buf: img.buf, type: m.type, px: m.px };
      }
      if (list.length > 2) break; // o site respondeu: não precisa tentar com www.
    }
  }
  // último recurso: o maior favicon que o Google conhece do site
  for (const d of hosts) {
    const img = await grab(`https://www.google.com/s2/favicons?domain=${encodeURIComponent(d)}&sz=256`, MAX_IMG, 'image/*');
    const m = img && measure(img.buf, img.type);
    if (m && m.px >= MIN_PX) return { buf: img.buf, type: m.type };
  }
  return fallback && fallback.px >= 48 ? fallback : null;
}

async function logoFor(key) {
  key = String(key || '').toLowerCase();
  if (!allowlist().has(key)) return { status: 404 };
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < (hit.miss ? MISS_TTL : HIT_TTL)) return hit.miss ? { status: 404 } : { status: 200, ...hit };
  if (!pending.has(key)) {
    pending.set(key, resolve(key).catch(() => null).then((r) => {
      cache.set(key, r ? { at: Date.now(), buf: r.buf, type: r.type } : { at: Date.now(), miss: true });
      if (cache.size > 400) cache.delete(cache.keys().next().value);
      pending.delete(key);
      return r;
    }));
  }
  const r = await pending.get(key);
  return r ? { status: 200, buf: r.buf, type: r.type } : { status: 404 };
}

module.exports = { logoFor, measure, allowlist };
