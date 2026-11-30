// Pontas com máscara: faixas que rolam para o lado somem suavemente nas beiradas,
// só do lado em que ainda há conteúdo escondido.
const SEL = '.templates, .quick-chips, .card-switch, .recent-tabs, .pc-suggest, .pw-tabs, .merchant-chips, .pato-tabs, .card table.tbl, details.table-view table';
function update(el) {
  const max = el.scrollWidth - el.clientWidth;
  el.classList.toggle('fade-l', max > 2 && el.scrollLeft > 2);
  el.classList.toggle('fade-r', max > 2 && el.scrollLeft < max - 2);
}
const scan = () => document.querySelectorAll(SEL).forEach(update);
let t = 0;
const later = () => { cancelAnimationFrame(t); t = requestAnimationFrame(scan); };
if (typeof document !== 'undefined') {
  document.addEventListener('scroll', (e) => { if (e.target instanceof Element && e.target.matches(SEL)) update(e.target); }, true);
  addEventListener('resize', later);
  const start = () => { scan(); new MutationObserver(later).observe(document.body, { childList: true, subtree: true }); };
  if (document.body) start(); else addEventListener('DOMContentLoaded', start);
}
