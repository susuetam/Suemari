// Preferência de animações (carregado no <head>, antes da página aparecer).
// Padrão: animações LIGADAS. Em Ajustes dá para escolher "seguir o sistema" ou "reduzidas".
(function () {
  // Tema: 'claro' | 'escuro' | 'sistema' (padrão)
  var theme = 'sistema';
  try { theme = localStorage.getItem('suemari:theme') || 'sistema'; } catch (e) { /* ok */ }
  var dark = window.matchMedia && matchMedia('(prefers-color-scheme: dark)');
  function applyTheme() {
    var t = theme === 'sistema' ? (dark && dark.matches ? 'dark' : 'light') : (theme === 'escuro' ? 'dark' : 'light');
    document.documentElement.dataset.theme = t;
    var m = document.querySelector('meta[name="theme-color"]');
    if (m && location.pathname.indexOf('/app') === 0) m.setAttribute('content', t === 'dark' ? '#0c0c0c' : '#f4f4f2');
  }
  applyTheme();
  if (dark && dark.addEventListener) dark.addEventListener('change', function () {
    try { theme = localStorage.getItem('suemari:theme') || 'sistema'; } catch (e) { /* ok */ }
    if (theme === 'sistema') applyTheme();
  });
  document.addEventListener('DOMContentLoaded', applyTheme);

  // barra lateral recolhida (computador)
  try { if (localStorage.getItem('suemari:side') === 'recolhida') document.documentElement.classList.add('side-collapsed'); } catch (e) { /* ok */ }

  var pref = 'sistema';
  try { pref = localStorage.getItem('suemari:motion') || 'sistema'; } catch (e) { /* ok */ }
  var systemReduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var reduce = pref === 'reduzidas' || (pref === 'sistema' && systemReduce);
  if (reduce) document.documentElement.classList.add('reduce-motion');
  // sem transição entre páginas quando reduzido
  window.addEventListener('pageswap', function (e) { if (reduce && e.viewTransition) e.viewTransition.skipTransition(); });
  window.addEventListener('pagereveal', function (e) { if (reduce && e.viewTransition) e.viewTransition.skipTransition(); });
})();
