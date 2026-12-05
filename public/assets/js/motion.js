// Preferência de animações (carregado no <head>, antes da página aparecer).
// Padrão: animações LIGADAS. Em Ajustes dá para escolher "seguir o sistema" ou "reduzidas".
(function () {
  // Tema: 'claro' | 'escuro' | 'sistema' (padrão)
  // Tema e tamanho escolhidos em Ajustes valem só dentro do app: landing, login e convite ficam no padrão
  var inApp = location.pathname.indexOf('/app') === 0;
  var theme = 'sistema';
  if (inApp) { try { theme = localStorage.getItem('suemari:theme') || 'sistema'; } catch (e) { /* ok */ } }
  var dark = window.matchMedia && matchMedia('(prefers-color-scheme: dark)');
  // Paleta de cores (Ajustes → Paleta): muda fundos/papel; vale no claro e no escuro
  var PALETTE_META = {"areia": ["#f1e7d4", "#17120b"], "lavanda": ["#ebe5fb", "#110d22"], "oceano": ["#e3eff9", "#081120"], "floresta": ["#e4f1e6", "#07130c"], "neblina": ["#dce8e7", "#0d1518"], "pessego": ["#fbe9df", "#170e0a"], "ameixa": ["#f7e6ee", "#170a12"], "classico": ["#f4f4f2", "#0c0c0c"]};
  var palette = 'classico';
  try { palette = localStorage.getItem('suemari:palette') || 'classico'; } catch (e) { /* ok */ }
  // paleta personalizada: as regras já calculadas ficam guardadas e entram antes da página aparecer
  if (palette === 'custom') {
    try {
      var css = localStorage.getItem('suemari:customcss');
      PALETTE_META.custom = JSON.parse(localStorage.getItem('suemari:custommeta') || 'null');
      if (css && PALETTE_META.custom) { var st = document.createElement('style'); st.id = 'pal-custom'; st.textContent = css; document.head.appendChild(st); }
      else palette = 'classico';
    } catch (e) { palette = 'classico'; }
  }
  if (!PALETTE_META[palette]) palette = 'classico';
  window.SUEMARI_PALETTE_META = PALETTE_META;
  function applyTheme() {
    var t = theme === 'sistema' ? (dark && dark.matches ? 'dark' : 'light') : (theme === 'escuro' ? 'dark' : 'light');
    document.documentElement.dataset.theme = t;
    var META = window.SUEMARI_PALETTE_META || PALETTE_META;
    // a paleta personalizada pode ter sido montada pelo app depois deste script: respeita
    var p = document.documentElement.dataset.palette === 'custom' && META.custom ? 'custom' : palette;
    if (location.pathname.indexOf('/app') === 0) document.documentElement.dataset.palette = p;
    var m = document.querySelector('meta[name="theme-color"]');
    if (m && location.pathname.indexOf('/app') === 0 && META[p]) m.setAttribute('content', META[p][t === 'dark' ? 1 : 0]);
  }
  applyTheme();
  if (dark && dark.addEventListener) dark.addEventListener('change', function () {
    if (inApp) { try { theme = localStorage.getItem('suemari:theme') || 'sistema'; } catch (e) { /* ok */ } }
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
      scaleMedia(s);
    }
  }
  // No computador o zoom aumenta tudo, mas as media queries continuam vendo a largura real da
  // janela: com "Enorme" o app achava que tinha espaço para 2 colunas e o conteúdo espremia/vazava.
  // Aqui as larguras das media queries são multiplicadas pela escala, então o layout se adapta
  // à largura efetiva (janela ÷ escala), igual acontece no celular.
  var mqOrig = typeof WeakMap === 'function' ? new WeakMap() : null;
  var mqScale = 1;
  function walkMedia(rules, s) {
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      if (r.media && r.cssRules && typeof r.media.mediaText === 'string' && r.constructor && /Media/.test(r.constructor.name)) {
        var o = mqOrig.get(r);
        if (o == null) { o = r.media.mediaText; mqOrig.set(r, o); }
        if (/(min|max)-width/.test(o)) {
          var t = s === 1 ? o : o.replace(/((?:min|max)-width\s*:\s*)([\d.]+)px/g, function (_, k, v) { return k + (Number(v) * s).toFixed(2) + 'px'; });
          if (r.media.mediaText !== t) r.media.mediaText = t;
        }
      }
      if (r.cssRules) walkMedia(r.cssRules, s);
    }
  }
  function scaleMedia(s) {
    mqScale = s;
    if (!mqOrig) return;
    var sheets = document.styleSheets;
    for (var i = 0; i < sheets.length; i++) {
      var rules = null;
      try { rules = sheets[i].cssRules; } catch (e) { continue; } // folha de outro domínio (fontes)
      if (rules) walkMedia(rules, s);
    }
  }
  // as folhas de estilo terminam de carregar depois deste script
  document.addEventListener('DOMContentLoaded', function () { if (mqScale !== 1 || document.documentElement.style.zoom) scaleMedia(mqScale); });
  window.addEventListener('load', function () { if (mqScale !== 1) scaleMedia(mqScale); });
  var uiScale = 1;
  if (inApp) { try { uiScale = Number(localStorage.getItem('suemari:scale')) || 1; } catch (e) { /* ok */ } }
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
  // No celular a troca de página é instantânea: o iOS fotografa a página (cartões 3D, brilho desfocado)
  // e a barra some até a nova pintar. Sem transição, a barra fica parada e nada borra.
  var skip = function () { return reduce || matchMedia('(max-width: 900px)').matches; };
  window.addEventListener('pageswap', function (e) { if (e.viewTransition && skip()) e.viewTransition.skipTransition(); });
  window.addEventListener('pagereveal', function (e) { if (e.viewTransition && skip()) e.viewTransition.skipTransition(); });
})();
