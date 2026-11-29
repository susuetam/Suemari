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
  ['ameixa', 'Ameixa', 'rosado e aconchegante', ['#f7e6ee', '#fff5f9', '#e5487d'], ['#170a12', '#22111c', '#e5487d']],
];
export const palettePref = () => { try { return localStorage.getItem('suemari:palette') || 'classico'; } catch { return 'classico'; } };
const metaColor = (t) => (window.SUEMARI_PALETTE_META?.[document.documentElement.dataset.palette || 'classico'] || ['#f4f4f2', '#0c0c0c'])[t === 'dark' ? 1 : 0];

/** Troca a paleta com o mesmo círculo do tema (tudo que muda acontece dentro da transição). */
export function setPalette(name, ev, onApply) {
  if (!PALETTES.some(([k]) => k === name)) name = 'classico';
  try { localStorage.setItem('suemari:palette', name); } catch { /* ok */ }
  const html = document.documentElement;
  const apply = () => { html.dataset.palette = name; paint(currentTheme()); onApply?.(); };
  if (html.dataset.palette === name) { apply(); return; }
  if (!document.startViewTransition || html.classList.contains('reduce-motion')) { apply(); return; }
  const x = ev && ev.clientX ? ev.clientX : innerWidth / 2;
  const y = ev && ev.clientY ? ev.clientY : innerHeight / 2;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  html.classList.add('theme-vt');
  const vt = document.startViewTransition(apply);
  vt.ready.then(() => {
    html.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
  }).catch(() => {});
  vt.finished.finally(() => html.classList.remove('theme-vt'));
}

function paint(t) {
  document.documentElement.dataset.theme = t;
  const m = document.querySelector('meta[name="theme-color"]');
  if (m && location.pathname.startsWith('/app')) m.setAttribute('content', metaColor(t));
  document.querySelectorAll('[data-theme-toggle]').forEach((b) => {
    b.textContent = t === 'dark' ? '☀️' : '🌙';
    b.setAttribute('aria-label', t === 'dark' ? 'Usar tema claro' : 'Usar tema escuro');
    b.title = b.getAttribute('aria-label');
  });
}

export function setTheme(pref, ev) {
  try { localStorage.setItem('suemari:theme', pref); } catch { /* ok */ }
  const next = resolve(pref);
  if (next === currentTheme()) { paint(next); return; }
  const html = document.documentElement;
  const reduced = html.classList.contains('reduce-motion');
  if (!document.startViewTransition || reduced) { paint(next); return; }
  const x = ev && ev.clientX ? ev.clientX : innerWidth - 40;
  const y = ev && ev.clientY ? ev.clientY : 40;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  html.classList.add('theme-vt');
  const vt = document.startViewTransition(() => paint(next));
  vt.ready.then(() => {
    html.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
  }).catch(() => {});
  vt.finished.finally(() => html.classList.remove('theme-vt'));
}

export function toggleTheme(ev) { setTheme(currentTheme() === 'dark' ? 'claro' : 'escuro', ev); }
export const themeIcon = () => (currentTheme() === 'dark' ? '☀️' : '🌙');
