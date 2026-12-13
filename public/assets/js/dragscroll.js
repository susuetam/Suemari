// Arrastar fileiras de chips com o mouse (no toque a rolagem nativa já funciona).
// enableDragScroll(el): arrasto com o botão esquerdo, roda do mouse na horizontal, cursor grab.

export function enableDragScroll(el) {
  if (!el || el._dragScroll) return el;
  el._dragScroll = true;
  el.style.cursor = 'grab';
  let down = false;
  let moved = false;
  let startX = 0;
  let startLeft = 0;
  let pid = null;

  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    if (el.scrollWidth <= el.clientWidth) return;
    down = true; moved = false; startX = e.clientX; startLeft = el.scrollLeft; pid = e.pointerId;
  });
  el.addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== pid) return;
    const dx = e.clientX - startX;
    if (!moved && Math.abs(dx) > 5) {
      moved = true;
      el.style.cursor = 'grabbing';
      el.style.userSelect = 'none';
      try { el.setPointerCapture(pid); } catch { /* ignora */ }
    }
    if (moved) el.scrollLeft = startLeft - dx;
  });
  const end = (e) => {
    if (!down || (e && e.pointerId !== pid)) return;
    down = false;
    el.style.cursor = 'grab';
    el.style.userSelect = '';
    try { el.releasePointerCapture(pid); } catch { /* ignora */ }
    if (moved) setTimeout(() => { moved = false; }, 0);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  // o clique que vem logo depois de um arraste não deve ativar o chip
  el.addEventListener('click', (e) => {
    if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; }
  }, true);
  el.addEventListener('dragstart', (e) => { if (down) e.preventDefault(); });
  el.addEventListener('wheel', (e) => {
    if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    const max = el.scrollWidth - el.clientWidth;
    if (max <= 0) return;
    const next = el.scrollLeft + e.deltaY;
    if ((e.deltaY < 0 && el.scrollLeft <= 0) || (e.deltaY > 0 && el.scrollLeft >= max - 1)) return;
    e.preventDefault();
    el.scrollLeft = Math.max(0, Math.min(max, next));
  }, { passive: false });
  return el;
}
