// Preferência de animações (carregado no <head>, antes da página aparecer).
// Padrão: animações LIGADAS. Em Ajustes dá para escolher "seguir o sistema" ou "reduzidas".
(function () {
  var pref = 'ligadas';
  try { pref = localStorage.getItem('suemari:motion') || 'ligadas'; } catch (e) { /* ok */ }
  var systemReduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var reduce = pref === 'reduzidas' || (pref === 'sistema' && systemReduce);
  if (reduce) document.documentElement.classList.add('reduce-motion');
  // sem transição entre páginas quando reduzido
  window.addEventListener('pageswap', function (e) { if (reduce && e.viewTransition) e.viewTransition.skipTransition(); });
  window.addEventListener('pagereveal', function (e) { if (reduce && e.viewTransition) e.viewTransition.skipTransition(); });
})();
