// Texto cortado ("…") desliza devagar para mostrar o nome inteiro e volta (efeito letreiro).
// Vale para nomes de lançamentos, contas, desejos, etiquetas etc. Respeita "animações reduzidas".
const SEL = [
  '.tx .t-name', '.tx .t-meta .tag', '.check-row .c-name', '.hbar .hb-label', '.ca-holder b', '.mm-txt b',
  '.d-title b', '.w-name', '.bc-item > span:first-child', '.ir-main b', '.duel .side > :not(.avatar)', '.g-title',
].join(', ');

const SPEED = 32; // px por segundo
let queued = false;
const ro = 'ResizeObserver' in window ? new ResizeObserver((list) => list.forEach((e) => measure(e.target))) : null;

function wrap(el) {
  if (el.firstElementChild?.classList.contains('mq') && el.childNodes.length === 1) return el.firstElementChild;
  const span = document.createElement('span');
  span.className = 'mq';
  while (el.firstChild) span.appendChild(el.firstChild);
  el.appendChild(span);
  return span;
}

function measure(el) {
  if (!el.isConnected) { ro?.unobserve(el); return; }
  const inner = el.querySelector(':scope > .mq');
  const full = inner ? inner.scrollWidth : el.scrollWidth;
  const over = Math.ceil(full - el.clientWidth);
  const on = over > 3 && !document.documentElement.classList.contains('reduce-motion');
  if (on) {
    const span = inner || wrap(el);
    const move = over + 6;
    span.style.setProperty('--mq-x', `${-move}px`);
    // ida e volta, com pausa nas pontas (as pausas estão nos keyframes)
    span.style.setProperty('--mq-t', `${Math.max(5, (move / SPEED) * 2 + 3).toFixed(1)}s`);
  }
  el.classList.toggle('marquee', on);
}

function scan() {
  queued = false;
  document.querySelectorAll(SEL).forEach((el) => {
    if (el.dataset.mq || el.closest('.tx-focus')) return;
    el.dataset.mq = '1';
    ro?.observe(el);
    measure(el);
  });
}

export function mountMarquee() {
  if (window.__mq) return;
  window.__mq = true;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => requestAnimationFrame(scan)); } };
  new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
  document.fonts?.ready?.then(() => document.querySelectorAll('[data-mq]').forEach(measure));
  queue();
}
