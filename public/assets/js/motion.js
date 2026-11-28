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

  // Tamanho da interface (Ajustes → Tamanho). No celular muda a largura do viewport:
  // tudo (textos, ícones, espaçamentos, barra inferior) cresce junto e o toque continua certo.
  // No computador usa zoom.
  function deviceWidth() {
    var land = window.innerWidth > window.innerHeight;
    var a = screen.width, b = screen.height;
    return land ? Math.max(a, b) : Math.min(a, b);
  }
  function applyScale(s) {
    s = Number(s) || 1;
    var touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    var vp = document.querySelector('meta[name="viewport"]');
    var root = document.documentElement;
    root.style.setProperty('--ui-scale', String(s));
    if (touch && vp) {
      if (s < 1) s = 1; // menor que 100% faria o iPhone dar zoom ao tocar nos campos
      root.style.zoom = '';
      vp.setAttribute('content', s === 1 ? 'width=device-width, initial-scale=1, viewport-fit=cover' : 'width=' + Math.round(deviceWidth() / s) + ', viewport-fit=cover');
    } else {
      root.style.zoom = s === 1 ? '' : String(s);
    }
  }
  var uiScale = 1;
  try { uiScale = Number(localStorage.getItem('suemari:scale')) || 1; } catch (e) { /* ok */ }
  applyScale(uiScale);
  window.addEventListener('orientationchange', function () { setTimeout(function () { applyScale(uiScale); }, 250); });
  window.suemariScale = function (s) {
    uiScale = Number(s) || 1;
    try { localStorage.setItem('suemari:scale', String(uiScale)); } catch (e) { /* ok */ }
    applyScale(uiScale);
  };

  // barra lateral recolhida (computador)
  try { if (localStorage.getItem('suemari:side') === 'recolhida') document.documentElement.classList.add('side-collapsed'); } catch (e) { /* ok */ }

  var pref = 'ligadas';
  try { pref = localStorage.getItem('suemari:motion') || 'ligadas'; } catch (e) { /* ok */ }
  var systemReduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var reduce = pref === 'reduzidas' || (pref === 'sistema' && systemReduce);
  if (reduce) document.documentElement.classList.add('reduce-motion');
  // sem transição entre páginas quando reduzido
  window.addEventListener('pageswap', function (e) { if (reduce && e.viewTransition) e.viewTransition.skipTransition(); });
  window.addEventListener('pagereveal', function (e) { if (reduce && e.viewTransition) e.viewTransition.skipTransition(); });
})();
