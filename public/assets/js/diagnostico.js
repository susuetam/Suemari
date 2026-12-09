// Página técnica /diagnostico: mostra o que o navegador carrega e suporta. Sem API, sem dados pessoais.
import { duckSvg } from './pet.js';

const $ = (id) => document.getElementById(id);
const report = [];
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function rows(el, title, list) {
  el.innerHTML = list.map(([k, v, cls]) => `<div class="row"><span>${esc(k)}</span><span class="${cls || ''}">${esc(v)}</span></div>`).join('');
  report.push(`== ${title} ==`, ...list.map(([k, v]) => `${k}: ${v}`), '');
}
const sup = (prop, val) => { try { return !!(window.CSS && CSS.supports(prop, val)); } catch { return false; } };
const mark = (b) => (b ? '✓' : '✗');

// a) Patos
const ducks = $('ducks');
const sizes = [34, 72, 132, 260];
for (const size of sizes) {
  const fig = document.createElement('figure');
  fig.innerHTML = duckSvg('feliz', undefined, size === 260 ? { size, season: false, rig: true } : { size, season: false });
  const cap = document.createElement('figcaption');
  cap.textContent = `${size} px`;
  fig.appendChild(cap);
  ducks.appendChild(fig);
}
report.push('== Patos ==', `Tamanhos: ${sizes.join(', ')} px`, '');

// c) Preferências
let stored;
try { stored = localStorage.getItem('suemari:motion'); } catch (e) { stored = 'erro: ' + e.name; }
const reduceMq = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const appPref = stored === 'reduzidas' || stored === 'sistema' ? stored : 'ligadas';
const siteReduce = appPref === 'reduzidas' || (appPref === 'sistema' && reduceMq);
rows($('prefs'), 'Preferências de movimento', [
  ['prefers-reduced-motion: reduce', reduceMq ? 'sim' : 'não'],
  ['localStorage suemari:motion', stored === null ? '(vazio)' : String(stored)],
  ['classe reduce-motion no <html>', document.documentElement.classList.contains('reduce-motion') ? 'sim' : 'não'],
  ['Ajuste do app → animações do site', `${appPref} → ${siteReduce ? 'reduzidas' : 'ligadas'}`],
]);

// d) Recursos
const feats = [
  ['CSS mask-type: alpha', sup('mask-type', 'alpha')],
  ['CSS transform-box: view-box', sup('transform-box', 'view-box')],
  ['Element.prototype.animate', typeof Element.prototype.animate === 'function'],
  ['IntersectionObserver', typeof IntersectionObserver === 'function'],
  ['CSS backdrop-filter', sup('backdrop-filter', 'blur(1px)')],
  ['Módulos ES', true],
];
$('feats').innerHTML = feats.map(([k, v]) => `<div class="row"><span>${esc(k)}</span><span class="${v ? 'ok' : 'bad'}">${mark(v)}</span></div>`).join('');
report.push('== Recursos ==', ...feats.map(([k, v]) => `${k}: ${mark(v)}`), '');

// f) Aparelho
rows($('device'), 'Aparelho', [
  ['userAgent', navigator.userAgent],
  ['Janela', `${innerWidth}×${innerHeight}`],
  ['devicePixelRatio', devicePixelRatio],
  ['Data/hora', new Date().toString()],
]);

// b) Animação
async function probe(el, label, out) {
  let a1, a2;
  try {
    const read = () => {
      const anims = el.getAnimations ? el.getAnimations() : [];
      return { n: anims.length, t: anims.length ? Number(anims[0].currentTime) : null };
    };
    a1 = read(); await sleep(300); a2 = read();
    const running = a1.n > 0 && a1.t !== null && a2.t !== a1.t;
    const txt = `${running ? 'rodando' : 'parada'} (animações: ${a2.n}, tempo ${Math.round(a1.t)} → ${Math.round(a2.t)} ms)`;
    out.innerHTML = `<span class="${running ? 'ok' : 'bad'}">${esc(txt)}</span>`;
    return `${label}: ${txt}`;
  } catch (e) {
    out.textContent = 'erro: ' + e.message;
    return `${label}: erro ${e.message}`;
  }
}
async function animTests() {
  let waapiErr = '';
  try {
    $('box-waapi').animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 1000, iterations: Infinity });
  } catch (e) { waapiErr = e.message; }
  await sleep(600);
  const l1 = await probe($('box-css'), 'Animação CSS', $('res-css'));
  const l2 = await probe($('box-waapi'), 'Animação WAAPI', $('res-waapi'));
  report.push('== Teste de animação ==', l1, l2 + (waapiErr ? ' ' + waapiErr : ''), '');
}

// e) Arquivos
const FILES = ['/assets/js/pet.js', '/assets/js/patoparty.js', '/assets/js/patoanim.js', '/assets/js/landing-duck.js',
  '/assets/css/app.css', '/assets/css/landing.css', '/assets/css/base.css'];
async function hash(url, opts) {
  const res = await fetch(url, opts);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const text = await res.text();
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 8);
  } catch { return 'tam' + text.length; }
}
async function fileTests() {
  const list = [];
  for (const url of FILES) {
    let a, b;
    try { a = await hash(url); } catch { a = 'erro'; }
    try { b = await hash(url, { cache: 'no-store' }); } catch { b = 'erro'; }
    const same = a === b && a !== 'erro';
    list.push([url, `normal ${a} · servidor ${b} · ${a === 'erro' || b === 'erro' ? 'erro' : same ? 'igual' : 'DIFERENTE (cache velho)'}`, same ? 'ok' : 'bad']);
  }
  rows($('files'), 'Versão dos arquivos', list);
}

// g) Copiar
$('copy').addEventListener('click', async () => {
  const btn = $('copy');
  const ta = $('report');
  const text = report.join('\n');
  ta.value = text;
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch {
    try { ta.focus(); ta.select(); ta.setSelectionRange(0, text.length); ok = document.execCommand('copy'); } catch { /* segue */ }
  }
  btn.textContent = ok ? 'Copiado!' : 'Selecione o texto abaixo e copie';
  setTimeout(() => { btn.textContent = 'Copiar relatório'; }, 2500);
});

await animTests();
await fileTests();
$('report').value = report.join('\n');
