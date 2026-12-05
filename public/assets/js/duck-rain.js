(function () {
  'use strict';
  var host = document.querySelector('[data-duck-rain]');
  if (!host) return;
  var reduce = document.documentElement.classList.contains('reduce-motion');

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var rnd = mulberry32(7);
  function between(a, b) { return a + rnd() * (b - a); }

  if (!document.getElementById('duck-defs')) {
    var NS = 'http://www.w3.org/2000/svg';
    var defs = document.createElementNS(NS, 'svg');
    defs.id = 'duck-defs';
    defs.setAttribute('width', '0');
    defs.setAttribute('height', '0');
    defs.setAttribute('aria-hidden', 'true');
    defs.style.position = 'absolute';
    defs.innerHTML =
      '<defs>' +
      '<linearGradient id="duck-g1" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#eaff9e"><animate attributeName="stop-color" values="#eaff9e;#d9fb6b;#f4ffc9;#eaff9e" dur="5s" repeatCount="indefinite"/></stop>' +
      '<stop offset=".55" stop-color="#c6f432"><animate attributeName="offset" values=".35;.7;.35" dur="6s" repeatCount="indefinite"/></stop>' +
      '<stop offset="1" stop-color="#6f9e00"/>' +
      '</linearGradient>' +
      '<linearGradient id="duck-g2" x1="0" y1="1" x2="1" y2="0">' +
      '<stop offset="0" stop-color="#3f6b00"/>' +
      '<stop offset=".6" stop-color="#8cc000"><animate attributeName="offset" values=".4;.8;.4" dur="7s" repeatCount="indefinite"/></stop>' +
      '<stop offset="1" stop-color="#d9fb6b"/>' +
      '</linearGradient>' +
      '<symbol id="duck-shape" viewBox="40 100 84 84">' +
      '<path fill-rule="evenodd" d="M 80 104 C 94 104 102 114 102 126 C 102 130 101 133 99 136 L 112 136 C 118 136 122 141 120 148 C 116 168 102 180 82 180 L 76 180 C 60 180 50 170 50 156 C 50 150 46 146 44 142 C 52 142 58 140 60 134 C 58 130 58 128 58 126 C 58 114 66 104 80 104 Z M 84 120 m -4.5 0 a 4.5 4.5 0 1 0 9 0 a 4.5 4.5 0 1 0 -9 0 Z M 66 158 C 74 168 90 168 98 156 C 90 160 76 162 66 158 Z"/>' +
      '<path d="M99 120 C 106 118 114 119 119 122 C 116 129 107 131 99 129 Z"/>' +
      '</symbol></defs>';
    document.body.appendChild(defs);
  }

  function make(cls, fill) {
    var d = document.createElement('span');
    d.className = cls;
    d.innerHTML = '<svg class="dk-s" style="fill:url(#' + fill + ')"><use href="#duck-shape"/></svg>';
    return d;
  }

  var N = innerWidth > 760 ? 26 : 10;
  var maxSz = 0;
  var ducks = [];
  for (var i = 0; i < N; i++) {
    var z = rnd();
    var sz = 16 + z * z * 54;
    var l = between(2, 98);
    while (z > 0.6 && l > 30 && l < 70) l = between(2, 98);
    var dur = (18 - z * 8) * between(0.85, 1.15);
    var del = -rnd() * dur;
    var sw = 8 + z * 30;
    var swd = between(2.6, 4.8);
    var r0 = between(-25, 25);
    var rr = between(8, 28);
    var fx = rnd() < 0.3 ? -1 : 1;
    var d = make('dk', z > 0.45 ? 'duck-g1' : 'duck-g2');
    d.style.cssText =
      '--sz:' + sz.toFixed(1) + 'px;--l:' + l.toFixed(2) + '%;--dur:' + dur.toFixed(2) + 's;--del:' + del.toFixed(2) + 's;' +
      '--sw:' + sw.toFixed(1) + 'px;--swd:' + swd.toFixed(2) + 's;--r0:' + r0.toFixed(1) + 'deg;--rr:' + rr.toFixed(1) + 'deg;' +
      '--o:' + (0.28 + z * 0.72).toFixed(2) + ';--bl:' + (z < 0.4 ? ((1 - z) * 2.2).toFixed(2) : 0) + 'px;--pz:' + z.toFixed(3) + ';--fx:' + fx;
    if (z > 0.6) d.classList.add('near');
    d._frac = -del / dur;
    host.appendChild(d);
    ducks.push(d);
    if (sz > maxSz) maxSz = sz;
  }

  function measure() {
    var fall = Math.round(innerHeight + 2 * maxSz);
    host.style.setProperty('--fall', fall + 'px');
    if (reduce) {
      for (var k = 0; k < ducks.length; k++) {
        ducks[k].style.setProperty('--still-y', Math.round(fall * ducks[k]._frac) + 'px');
      }
    }
  }
  if (reduce) host.classList.add('still');
  measure();
  addEventListener('resize', measure);

  if (reduce) return;

  if (window.matchMedia && matchMedia('(pointer: fine)').matches) {
    var mx = 0, my = 0, raf = 0;
    addEventListener('pointermove', function (e) {
      mx = e.clientX / innerWidth - 0.5;
      my = e.clientY / innerHeight - 0.5;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        host.style.setProperty('--mx', mx.toFixed(3));
        host.style.setProperty('--my', my.toFixed(3));
      });
    }, { passive: true });
  }

  var alive = 0;
  var SKIP = 'a, button, input, textarea, select, label, .phone, .bx, .pato-card, .fc, .lp-nav, .duo-modes, .pills';
  document.addEventListener('pointerdown', function (e) {
    if (e.target.closest && e.target.closest(SKIP)) return;
    var x = e.clientX, y = e.clientY;
    for (var k = 0; k < 6; k++) {
      if (alive >= 36) break;
      var b = make('dk burst', 'duck-g1');
      var ang = between(60, 120) * Math.PI / 180;
      var dist = between(60, 140);
      b.style.cssText =
        'left:' + x.toFixed(0) + 'px;top:' + y.toFixed(0) + 'px;--sz:' + between(22, 40).toFixed(0) + 'px;' +
        '--bx:' + (Math.cos(ang) * dist).toFixed(0) + 'px;--by:' + (-Math.sin(ang) * dist).toFixed(0) + 'px;' +
        '--r0:' + between(-25, 25).toFixed(0) + 'deg;--rr:' + between(-200, 200).toFixed(0) + 'deg;--fx:' + (rnd() < 0.5 ? -1 : 1);
      alive++;
      b.addEventListener('animationend', function () { this.remove(); alive--; });
      host.appendChild(b);
    }
  });
})();
