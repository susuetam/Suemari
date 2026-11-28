// Puxar para atualizar: no topo da página, arrastar para baixo busca os dados de novo.
import { load } from './store.js';
import { toast, toastError } from './ui.js';
import { gi } from './glyphs.js';

const THRESHOLD = 72; // px puxados para disparar
const MAX = 120;
const SKIP = 'input, textarea, select, [contenteditable], .modal, .modal-backdrop, .peek-track, .pc-log, .mm-list, .fab-menu, [data-no-pull]';

/** Sobe algum elemento rolável (que não seja a página) que ainda não está no topo? */
function insideScrolled(el) {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    if (n.scrollTop > 0) return true;
  }
  return false;
}

export function mountPullToRefresh() {
  if (window.__pullMounted || !('ontouchstart' in window)) return;
  window.__pullMounted = true;

  const ind = document.createElement('div');
  ind.className = 'ptr';
  ind.setAttribute('aria-hidden', 'true');
  ind.innerHTML = `<div class="ptr-bubble">${gi('refresh')}</div>`;
  document.body.appendChild(ind);

  let startY = 0; let startX = 0; let pull = 0; let tracking = false; let busy = false; let locked = null;

  const set = (px) => {
    pull = px;
    const p = Math.min(px / THRESHOLD, 1);
    ind.style.setProperty('--y', `${px}px`);
    ind.style.setProperty('--p', p.toFixed(3));
    ind.classList.toggle('ready', px >= THRESHOLD);
  };

  const reset = () => {
    ind.classList.add('back');
    set(0);
    setTimeout(() => ind.classList.remove('back', 'show', 'ready'), 300);
  };

  window.addEventListener('touchstart', (e) => {
    if (busy || e.touches.length !== 1 || window.scrollY > 0) return;
    if (e.target.closest(SKIP) || insideScrolled(e.target) || document.querySelector('.modal-backdrop')) return;
    tracking = true; locked = null;
    startY = e.touches[0].clientY; startX = e.touches[0].clientX;
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (!tracking) return;
    const dy = e.touches[0].clientY - startY;
    const dx = e.touches[0].clientX - startX;
    if (locked === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) locked = Math.abs(dy) > Math.abs(dx) && dy > 0 ? 'y' : 'x';
    if (locked !== 'y' || window.scrollY > 0) { if (pull) reset(); tracking = locked === null; return; }
    if (e.cancelable) e.preventDefault(); // segura o "quique" do iOS enquanto puxa
    ind.classList.add('show');
    set(Math.min(MAX, dy * 0.5)); // resistência elástica
  }, { passive: false });

  const end = async () => {
    if (!tracking) return;
    tracking = false;
    if (pull < THRESHOLD) return reset();
    busy = true;
    ind.classList.add('back', 'loading');
    set(THRESHOLD * 0.8);
    try { navigator.vibrate?.(10); } catch { /* ok */ }
    const t0 = Date.now();
    try {
      await load();
      await new Promise((r) => setTimeout(r, Math.max(0, 600 - (Date.now() - t0)))); // dá tempo de ver o giro
      toast('Tudo atualizado!', { emoji: '🔄', duration: 1800 });
    } catch (err) {
      toastError(err);
    } finally {
      ind.classList.remove('loading');
      busy = false;
      reset();
    }
  };
  window.addEventListener('touchend', end);
  window.addEventListener('touchcancel', end);
}
