(function () {
  'use strict';
  var ua = navigator.userAgent;
  var ok = /Chrome\//.test(ua) && !/CriOS|FxiOS|Firefox/.test(ua) && window.CSS && CSS.supports && CSS.supports('backdrop-filter', 'url(#lg-glass)');
  if (ok) document.documentElement.classList.add('lg-on');

  function inject() {
    if (document.getElementById('lg-glass-defs')) return;
    var w = document.createElement('div');
    w.innerHTML =
      '<svg id="lg-glass-defs" aria-hidden="true" focusable="false" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none">' +
      '<defs>' +
      '<filter id="lg-glass" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.05 0.05" numOctaves="1" seed="1" result="turbulence"/>' +
      '<feGaussianBlur in="turbulence" stdDeviation="2" result="blurredNoise"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="blurredNoise" scale="70" xChannelSelector="R" yChannelSelector="B" result="displaced"/>' +
      '<feGaussianBlur in="displaced" stdDeviation="4" result="finalBlur"/>' +
      '<feComposite in="finalBlur" in2="finalBlur" operator="over"/>' +
      '</filter>' +
      '</defs>' +
      '</svg>';
    document.body.appendChild(w);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inject);
  else inject();
})();
