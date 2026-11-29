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
  circleSwap(() => paint(next), ev, bgFor(html.dataset.palette, next));
}

export function toggleTheme(ev) { setTheme(currentTheme() === 'dark' ? 'claro' : 'escuro', ev); }
export const themeIcon = () => (currentTheme() === 'dark' ? '☀️' : '🌙');
