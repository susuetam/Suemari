// Menu da página inicial: uma gota lima (efeito líquido) desliza até o link sob o mouse
// e descansa no link da seção que está na tela. Sem animação com movimento reduzido.
(function () {
  'use strict';
  var nav = document.querySelector('.lp-nav nav');
  if (!nav) return;
  var links = [].slice.call(nav.querySelectorAll('a'));
  if (!links.length) return;
  var root = document.documentElement;
  if (!document.getElementById('lp-goo-defs')) {
    var w = document.createElement('div');
    w.innerHTML = '<svg id="lp-goo-defs" aria-hidden="true" focusable="false" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none"><defs><filter id="lp-goo" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b"/><feColorMatrix in="b" mode="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -9" result="g"/><feComposite in="SourceGraphic" in2="g" operator="atop"/></filter></defs></svg>';
    document.body.appendChild(w.firstChild);
  }
  var layer = document.createElement('span');
  layer.className = 'goo-l';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = '<i></i><i></i>';
  nav.insertBefore(layer, nav.firstChild);
  root.classList.add('lp-goo');
  var blobs = [].slice.call(layer.querySelectorAll('i'));
  var active = null;
  var hover = null;

  function show() {
    var t = hover || active;
    if (!t || !nav.offsetWidth) { layer.classList.remove('on'); return; }
    var first = !layer.classList.contains('on');
    if (first) blobs.forEach(function (b) { b.style.transition = 'none'; });
    blobs.forEach(function (b) { b.style.left = t.offsetLeft + 'px'; b.style.width = t.offsetWidth + 'px'; });
    if (first) { void layer.offsetWidth; blobs.forEach(function (b) { b.style.transition = ''; }); }
    layer.classList.add('on');
  }

  nav.addEventListener('pointerover', function (e) { var a = e.target.closest && e.target.closest('a'); if (a && nav.contains(a)) { hover = a; show(); } });
  nav.addEventListener('pointerleave', function () { hover = null; show(); });
  nav.addEventListener('focusin', function (e) { var a = e.target.closest && e.target.closest('a'); if (a) { hover = a; show(); } });
  nav.addEventListener('focusout', function () { hover = null; show(); });

  // link da seção que está na tela (Como é, Recursos, Jogo); no topo da página a gota some
  var map = {};
  links.forEach(function (a) { var h = a.getAttribute('href') || ''; if (h.charAt(0) === '#' && h.length > 1) map[h.slice(1)] = a; });
  var seen = {};
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { seen[e.target.id] = e.isIntersecting; });
      var cur = null;
      Object.keys(map).forEach(function (id) { if (seen[id]) cur = map[id]; });
      active = cur;
      show();
    }, { rootMargin: '-40% 0px -55% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }
  if ('ResizeObserver' in window) new ResizeObserver(show).observe(nav);
  show();
})();
