// Pilha de produtos no chat do Patolino: arraste o card de cima para o lado (ou toque em Próximo) para ver o seguinte.
// O estado fica no próprio HTML (data-pos: 0 = de cima), então o chat pode ser redesenhado sem quebrar nada.
const still = () => document.documentElement.classList.contains('reduce-motion');
const cardsOf = (pile) => [...pile.querySelectorAll(':scope > .pc-prod')];

function place(pile) {
  const cards = cardsOf(pile);
  cards.forEach((c) => {
    const pos = Number(c.dataset.pos);
    c.style.setProperty('--pos', String(pos));
    c.toggleAttribute('inert', pos !== 0);
  });
  const top = cards.find((c) => c.dataset.pos === '0');
  const count = pile.closest('.pc-pile-wrap')?.querySelector('[data-pile-count]');
  if (count && top) count.textContent = `${Number(top.dataset.i) + 1} de ${cards.length}`;
}

function advance(pile) {
  const cards = cardsOf(pile);
  const n = cards.length;
  cards.forEach((c) => { const p = Number(c.dataset.pos); c.dataset.pos = String(p === 0 ? n - 1 : p - 1); });
  place(pile);
}

function fling(pile, dir) {
  const top = cardsOf(pile).find((c) => c.dataset.pos === '0');
  if (!top) return;
  if (still()) { top.style.transform = ''; advance(pile); return; }
  top.classList.remove('dragging');
  top.style.transition = 'transform .35s cubic-bezier(.5,0,.8,.4), opacity .35s';
  top.style.transform = `translateX(${dir * 110}%) rotate(${dir * 14}deg)`;
  top.style.opacity = '0';
  setTimeout(() => {
    top.style.transition = 'none';
    top.style.transform = '';
    top.style.opacity = '';
    advance(pile);
    void top.offsetWidth;
    top.style.transition = '';
  }, 340);
}

export function bindProdPile(el) {
  let st = null;
  el.addEventListener('pointerdown', (e) => {
    const card = e.target.closest('.pc-prods.pile > .pc-prod[data-pos="0"]');
    if (!card || e.target.closest('a, button, input')) return;
    st = { card, pile: card.parentElement, x: e.clientX, dx: 0, t: performance.now() };
    card.setPointerCapture?.(e.pointerId);
    card.classList.add('dragging');
  });
  el.addEventListener('pointermove', (e) => {
    if (!st) return;
    st.dx = e.clientX - st.x;
    st.card.style.transform = `translateX(${st.dx}px) rotate(${st.dx * 0.05}deg)`;
  });
  const end = () => {
    if (!st) return;
    const { card, pile, dx, t } = st;
    st = null;
    card.classList.remove('dragging');
    const v = Math.abs(dx) / Math.max(1, performance.now() - t);
    if (Math.abs(dx) > 70 || (Math.abs(dx) > 25 && v > 0.5)) fling(pile, dx > 0 ? 1 : -1);
    else card.style.transform = '';
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pile-next]');
    if (b) fling(b.closest('.pc-pile-wrap').querySelector('.pc-prods.pile'), 1);
  });
}
