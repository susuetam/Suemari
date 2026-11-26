// Troca de tema claro/escuro com um círculo que se expande a partir do clique.
export const themePref = () => { try { return localStorage.getItem('suemari:theme') || 'sistema'; } catch { return 'sistema'; } };
export const currentTheme = () => document.documentElement.dataset.theme || 'light';
const resolve = (pref) => (pref === 'sistema' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : pref === 'escuro' ? 'dark' : 'light');

function paint(t) {
  document.documentElement.dataset.theme = t;
  const m = document.querySelector('meta[name="theme-color"]');
  if (m && location.pathname.startsWith('/app')) m.setAttribute('content', t === 'dark' ? '#0c0c0c' : '#f4f4f2');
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
