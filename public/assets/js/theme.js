import { THEME_ICON } from './icons.js';
// Troca de tema claro/escuro com um círculo que se expande a partir do clique.
export const themePref = () => { try { return localStorage.getItem('suemari:theme') || 'sistema'; } catch { return 'sistema'; } };
export const currentTheme = () => document.documentElement.dataset.theme || 'light';
const resolve = (pref) => (pref === 'sistema' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : pref === 'escuro' ? 'dark' : 'light');

export const PALETTES = [
  ['classico', 'Clássico', 'o Suemari de sempre', ['#f4f4f2', '#ffffff', '#0a0a0a'], ['#0c0c0c', '#161616', '#f2f2ee']],
  ['areia', 'Areia', 'quentinho, cor de praia', ['#f1e7d4', '#fcf4e6', '#f2aa4c'], ['#17120b', '#211b12', '#f2aa4c']],
  ['lavanda', 'Lavanda', 'lilás bem suave', ['#ebe5fb', '#f8f5ff', '#9c86ff'], ['#110d22', '#1a1533', '#9c86ff']],
  ['oceano', 'Oceano', 'azul de céu e mar', ['#e3eff9', '#f4f9ff', '#257de0'], ['#081120', '#0f1b31', '#257de0']],
  ['floresta', 'Floresta', 'verde de folha', ['#e4f1e6', '#f5fbf6', '#00b894'], ['#07130c', '#0e1f15', '#00b894']],
  ['neblina', 'Neblina', 'da sua área de trabalho', ['#dce8e7', '#f2f7f7', '#649cab'], ['#0d1518', '#142024', '#649cab']],
  ['pessego', 'Pêssego', 'laranjinha doce', ['#fbe9df', '#fff6f1', '#ff8a5c'], ['#170e0a', '#221510', '#ff8a5c']],
  ['ameixa', 'Ameixa', 'rosado e aconchegante', ['#f7e6ee', '#fff5f9', '#e5487d'], ['#170a12', '#22111c', '#e5487d']],
];
// Paleta personalizada: a pessoa escolhe a cor do fundo e a cor de destaque (hex).
// Do fundo sai um tom claro e um escuro; o destaque troca o verde-limão do app inteiro.
export const CUSTOM_DEFAULT = { bg: '#7c5cff', accent: '#c6f432' };
export const customPref = () => { try { return { ...CUSTOM_DEFAULT, ...JSON.parse(localStorage.getItem('suemari:custom') || '{}') }; } catch { return { ...CUSTOM_DEFAULT }; } };
export const validHex = (v) => /^#?[0-9a-f]{6}$/i.test(String(v || '').trim()) || /^#?[0-9a-f]{3}$/i.test(String(v || '').trim());
export function normHex(v) {
  let h = String(v || '').trim().replace('#', '').toLowerCase();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return `#${h}`;
}
function toHsl(hex) {
  const n = parseInt(normHex(hex).slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return [h, s * 100, l * 100];
}
function hsl(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return `#${[f(0), f(8), f(4)].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}
const lum = (hex) => {
  const n = parseInt(normHex(hex).slice(1), 16);
  const c = [16, 8, 0].map((sh) => { const v = ((n >> sh) & 255) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const rgba = (hex, a) => { const n = parseInt(normHex(hex).slice(1), 16); return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** Texto em cima do destaque: branco sempre que fica legível (é o mais bonito), senão quase-preto. */
export function onAccent(hex) {
  if (contrast(hex, '#ffffff') >= 3) return '#ffffff';
  // escuro, mas puxado para a cor do destaque (combina mais que o preto puro)
  const [h, s] = toHsl(hex);
  for (let l = 18; l >= 4; l -= 2) { const c = hsl(h, Math.min(s, 70), l); if (contrast(hex, c) >= 4.5) return c; }
  return '#0a0a0a';
}
/** O destaque também vira texto e borda: clareia ou escurece só até ler bem sobre o fundo. */
function readableOn(hex, bgHex, min) {
  const [h, s, l0] = toHsl(hex);
  const up = lum(bgHex) < 0.2;
  let l = l0, out = normHex(hex);
  while (contrast(out, bgHex) < min && l > 2 && l < 96) { l += up ? 2 : -2; out = hsl(h, s, l); }
  return out;
}
export const usableAccent = (hex) => normHex(hex);
export function customVars({ bg, accent }) {
  const [h, s0] = toHsl(bg);
  const s = Math.min(s0, 55), sd = Math.min(s0, 40);
  const acc = normHex(accent);
  const [ah, as] = toHsl(acc);
  const light = { '--bg': hsl(h, s, 93), '--bg-2': hsl(h, s, 87), '--paper': hsl(h, Math.min(s, 40), 98.5), '--border': hsl(h, s * 0.7, 86), '--hover': hsl(h, s, 95.5), '--baseline': hsl(h, s * 0.6, 74), '--glass-bg': rgba(hsl(h, s, 98.5), 0.55), '--glow-a': rgba(normHex(bg), 0.26), '--glow-b': rgba(acc, 0.24) };
  const dark = { '--bg': hsl(h, sd, 6.5), '--bg-2': hsl(h, sd, 15), '--paper': hsl(h, sd, 10.5), '--border': hsl(h, sd, 17), '--hover': hsl(h, sd, 13.5), '--baseline': hsl(h, sd * 0.7, 27), '--glow-a': rgba(normHex(bg), 0.16), '--glow-b': rgba(acc, 0.12) };
  const on = onAccent(acc);
  // destaque usado como texto/linha sobre fundo escuro (selos escuros, tema escuro) e sobre fundo claro
  const onDark = readableOn(acc, '#141414', 4.5);
  const onLight = readableOn(acc, light['--paper'], 3);
  const base = { '--lime': acc, '--on-lime': on, '--lime-text': onDark };
  const decl = (o) => Object.entries(o).map(([k, v]) => `${k}:${v}`).join(';');
  const css = `html[data-palette="custom"]:not([data-theme="dark"]){${decl({ ...light, ...base, '--lime-deep': onLight, '--lime-soft': hsl(ah, Math.min(as, 80), 94) })}}`
    + `html[data-palette="custom"][data-theme="dark"]{${decl({ ...dark, ...base, '--lime-deep': readableOn(acc, dark['--paper'], 3), '--lime-soft': hsl(ah, Math.min(as, 60), 14) })}}`;
  return { css, meta: [light['--bg'], dark['--bg']], accent: acc, on, preview: { L: [light['--bg'], light['--paper'], normHex(bg)], D: [dark['--bg'], dark['--paper'], normHex(bg)] } };
}
function injectCustom(v) {
  let st = document.getElementById('pal-custom');
  if (!st) { st = document.createElement('style'); st.id = 'pal-custom'; document.head.append(st); }
  st.textContent = v.css;
  window.SUEMARI_PALETTE_META = { ...(window.SUEMARI_PALETTE_META || {}), custom: v.meta };
}
/** Salva as duas cores e passa a usar a paleta personalizada. */
export function setCustomPalette(colors, ev, onApply) {
  const c = { bg: normHex(colors.bg), accent: normHex(colors.accent) };
  const v = customVars(c);
  try {
    localStorage.setItem('suemari:custom', JSON.stringify(c));
    localStorage.setItem('suemari:customcss', v.css);
    localStorage.setItem('suemari:custommeta', JSON.stringify(v.meta));
  } catch { /* ok */ }
  const html = document.documentElement;
  const apply = () => { injectCustom(v); try { localStorage.setItem('suemari:palette', 'custom'); } catch { /* ok */ } html.dataset.palette = 'custom'; paint(currentTheme()); onApply?.(); };
  if (html.dataset.palette === 'custom') { apply(); return v; }
  circleSwap(apply, ev, v.meta[currentTheme() === 'dark' ? 1 : 0]);
  return v;
}

export const palettePref = () => { try { return localStorage.getItem('suemari:palette') || 'classico'; } catch { return 'classico'; } };
const metaColor = (t) => (window.SUEMARI_PALETTE_META?.[document.documentElement.dataset.palette || 'classico'] || ['#f4f4f2', '#0c0c0c'])[t === 'dark' ? 1 : 0];

// Safari/iPhone (todo navegador do iPhone é WebKit) tira "fotos" da página com falhas na
// transição nativa: elementos somem e a tela pisca. Lá usamos uma onda de cor própria, leve.
const WEBKIT = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  || (/Safari\//.test(navigator.userAgent) && !/Chrome|Chromium|CriOS|Edg|Android/.test(navigator.userAgent));
let busy = false;

/** Passa de um visual para o outro com um círculo que cresce a partir do toque. */
function circleSwap(apply, ev, nextBg) {
  const html = document.documentElement;
  if (busy || html.classList.contains('reduce-motion')) { apply(); return; }
  const x = ev && ev.clientX ? ev.clientX : innerWidth - 40;
  const y = ev && ev.clientY ? ev.clientY : 40;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  if (WEBKIT) {
    // iPhone: as cores do app inteiro mudam suavemente, sem fotos da tela (nada some nem pisca)
    busy = true;
    html.classList.add('theme-morph');
    apply();
    setTimeout(() => { html.classList.remove('theme-morph'); busy = false; }, 650);
    return;
  }
  if (document.startViewTransition) {
    busy = true;
    // o círculo é desenhado pelo CSS (começa fechado já no 1º quadro, sem piscar)
    html.style.setProperty('--vt-x', `${x}px`);
    html.style.setProperty('--vt-y', `${y}px`);
    html.style.setProperty('--vt-r', `${Math.ceil(r)}px`);
    html.classList.add('theme-vt');
    if (WEBKIT) html.classList.add('vt-webkit');
    const vt = document.startViewTransition(apply);
    vt.finished.finally(() => { html.classList.remove('theme-vt', 'vt-webkit'); busy = false; });
    return;
  }
  // onda de cor: um círculo da cor nova cobre a tela, o visual troca por baixo e ele se dissolve
  busy = true;
  const wave = document.createElement('div');
  wave.className = 'theme-wave';
  wave.style.background = nextBg;
  document.body.append(wave);
  const grow = wave.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
    { duration: 420, easing: 'cubic-bezier(.55,0,.35,1)', fill: 'forwards' });
  grow.finished.catch(() => {}).then(() => {
    html.classList.add('theme-vt');
    apply();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      html.classList.remove('theme-vt');
      wave.animate({ opacity: [1, 0] }, { duration: 320, easing: 'ease-out', fill: 'forwards' })
        .finished.catch(() => {}).then(() => { wave.remove(); busy = false; });
    }));
  });
}
const bgFor = (palette, t) => (window.SUEMARI_PALETTE_META?.[palette || 'classico'] || ['#f4f4f2', '#0c0c0c'])[t === 'dark' ? 1 : 0];

/** Troca a paleta com o mesmo círculo do tema (tudo que muda acontece dentro da transição). */
export function setPalette(name, ev, onApply) {
  if (name === 'custom') { setCustomPalette(customPref(), ev, onApply); return; }
  if (!PALETTES.some(([k]) => k === name)) name = 'classico';
  try { localStorage.setItem('suemari:palette', name); } catch { /* ok */ }
  const html = document.documentElement;
  const apply = () => { html.dataset.palette = name; paint(currentTheme()); onApply?.(); };
  if (html.dataset.palette === name) { apply(); return; }
  circleSwap(apply, ev, bgFor(name, currentTheme()));
}

function paint(t) {
  document.documentElement.dataset.theme = t;
  const m = document.querySelector('meta[name="theme-color"]');
  if (m && location.pathname.startsWith('/app')) m.setAttribute('content', metaColor(t));
  document.querySelectorAll('[data-theme-toggle]').forEach((b) => {
    // o ícone (sol/lua) é animado pelo CSS a partir de html[data-theme]; aqui só o texto de acessibilidade
    b.setAttribute('aria-label', t === 'dark' ? 'Mudar para o tema claro' : 'Mudar para o tema escuro');
    b.title = b.getAttribute('aria-label');
  });
}

export function setTheme(pref, ev) {
  try { localStorage.setItem('suemari:theme', pref); } catch { /* ok */ }
  const next = resolve(pref);
  if (next === currentTheme()) { paint(next); return; }
  const html = document.documentElement;
  circleSwap(() => paint(next), ev, bgFor(html.dataset.palette, next));
}

export function toggleTheme(ev) { setTheme(currentTheme() === 'dark' ? 'claro' : 'escuro', ev); }
export const themeIcon = () => THEME_ICON();

// Ao abrir, recalcula a paleta personalizada (as regras guardadas podem ser de uma versão antiga do app)
if (typeof document !== 'undefined') {
  try {
    if (localStorage.getItem('suemari:palette') === 'custom') {
      const v = customVars(customPref());
      injectCustom(v);
      document.documentElement.dataset.palette = 'custom';
      localStorage.setItem('suemari:customcss', v.css);
      localStorage.setItem('suemari:custommeta', JSON.stringify(v.meta));
    }
  } catch { /* ok */ }
}
