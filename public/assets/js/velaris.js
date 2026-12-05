(function () {
  'use strict';

  var VERT = 'attribute vec2 position; varying vec2 vUv;\n' +
    'void main(){ vUv = position * 0.5 + 0.5; gl_Position = vec4(position, 0.0, 1.0); }';

  var FRAG = [
    'precision highp float;',
    'varying vec2 vUv;',
    'uniform vec2  u_resolution;',
    'uniform float u_time;',
    'uniform float u_grain;',
    'uniform vec2  u_mouse;',
    'uniform vec3  u_colors[4];',
    'uniform vec3  u_bg;',
    'uniform float u_vig;',
    'uniform float u_glow;',
    'vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }',
    'float snoise(vec2 v){',
    '  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);',
    '  vec2 i  = floor(v + dot(v, C.yy) );',
    '  vec2 x0 = v -   i + dot(i, C.xx);',
    '  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);',
    '  vec4 x12 = x0.xyxy + C.xxzz;',
    '  x12.xy -= i1;',
    '  i = mod(i, 289.0);',
    '  vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 )) + i.x + vec3(0.0, i1.x, 1.0 ));',
    '  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);',
    '  m = m*m ; m = m*m ;',
    '  vec3 x = 2.0 * fract(p * C.www) - 1.0;',
    '  vec3 h = abs(x) - 0.5;',
    '  vec3 ox = floor(x + 0.5);',
    '  vec3 a0 = x - ox;',
    '  m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );',
    '  vec3 g;',
    '  g.x  = a0.x  * x0.x  + h.x  * x0.y;',
    '  g.yz = a0.yz * x12.xz + h.yz * x12.yw;',
    '  return 130.0 * dot(m, g);',
    '}',
    'void main() {',
    '  vec2 uv = vUv;',
    '  float ratio = u_resolution.x / u_resolution.y;',
    '  vec2 p = uv - 0.5;',
    '  p.x *= ratio;',
    '  p += u_mouse * 0.12;',
    '  float t = u_time * 0.1;',
    '  float n1 = snoise(p * 0.4 + vec2(t * 0.2, -t * 0.3));',
    '  float n2 = snoise(p * 0.55 + vec2(-t * 0.15, t * 0.25) + n1 * 0.25);',
    '  float n3 = snoise(p * 0.75 + vec2(t * 0.1, -t * 0.2) + n2 * 0.2);',
    '  vec3 col = u_bg;',
    '  float dist = length(p) * 1.5;',
    '  float vignette = 1.0 - smoothstep(0.3, 1.2, dist);',
    '  col = mix(col, u_colors[0], smoothstep(-0.2, 0.5, n1) * 0.85);',
    '  col = mix(col, u_colors[1], smoothstep(-0.1, 0.6, n2) * 0.7);',
    '  col = mix(col, u_colors[2], smoothstep(-0.3, 0.4, n3) * 0.6);',
    '  col = mix(col, u_colors[3], smoothstep(0.0, 0.7, n1 * n2) * 0.5);',
    '  float glow = smoothstep(0.8, 0.0, dist) * 0.3;',
    '  col += u_colors[1] * glow * u_glow;',
    '  col = mix(col, mix(col * 0.2, col, vignette), u_vig);',
    '  float grain = fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453 + u_time);',
    '  col += (grain - 0.5) * u_grain * 0.1;',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  function hexToRgb(hex) {
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || '').trim());
    if (!m) return [0, 0, 0];
    return [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255];
  }

  function num(v, def) {
    var n = parseFloat(v);
    return isFinite(n) ? n : def;
  }

  function compile(gl, type, src) {
    var s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; }
    return s;
  }

  function setup(host) {
    var colors = (host.getAttribute('data-velaris-colors') || '#5f8a00,#c6f432,#2f4a00,#0f0f0e').split(',').map(hexToRgb);
    while (colors.length < 4) colors.push([0, 0, 0]);
    var flat = [];
    colors.slice(0, 4).forEach(function (c) { flat.push(c[0], c[1], c[2]); });
    var bg = hexToRgb(host.getAttribute('data-velaris-bg') || '#0f0f0e');
    var speed = num(host.getAttribute('data-velaris-speed'), 1);
    var grain = num(host.getAttribute('data-velaris-grain'), 0.3);
    var vig = num(host.getAttribute('data-velaris-vig'), 1);
    var glowAmt = num(host.getAttribute('data-velaris-glow'), 1);
    var scaleAttr = host.getAttribute('data-velaris-scale');
    var fixedScale = scaleAttr !== null && isFinite(parseFloat(scaleAttr)) && parseFloat(scaleAttr) > 0 ? parseFloat(scaleAttr) : 0;

    var canvas = document.createElement('canvas');
    canvas.className = 'velaris-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.insertBefore(canvas, host.firstChild);

    function abort() { if (canvas.parentNode) canvas.parentNode.removeChild(canvas); }

    var gl = null;
    try {
      gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false, powerPreference: 'low-power' });
    } catch (e) { gl = null; }
    if (!gl) { abort(); return; }

    var vs = compile(gl, gl.VERTEX_SHADER, VERT);
    var fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) { abort(); return; }
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { abort(); return; }
    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'position');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    var uRes = gl.getUniformLocation(prog, 'u_resolution');
    var uTime = gl.getUniformLocation(prog, 'u_time');
    var uMouse = gl.getUniformLocation(prog, 'u_mouse');
    gl.uniform3fv(gl.getUniformLocation(prog, 'u_colors'), new Float32Array(flat));
    gl.uniform3f(gl.getUniformLocation(prog, 'u_bg'), bg[0], bg[1], bg[2]);
    gl.uniform1f(gl.getUniformLocation(prog, 'u_grain'), grain);
    var uBg = gl.getUniformLocation(prog, 'u_bg');
    var uColors = gl.getUniformLocation(prog, 'u_colors');
    var uVig = gl.getUniformLocation(prog, 'u_vig');
    var uGlow = gl.getUniformLocation(prog, 'u_glow');
    gl.uniform1f(uVig, vig);
    gl.uniform1f(uGlow, glowAmt);

    // preferência própria do site (motion.js); padrão: animação ligada
    var reduced = document.documentElement.classList.contains('reduce-motion');
    var finePointer = !reduced && window.matchMedia('(pointer: fine)').matches;

    var uTimeVal = 8.0;
    var kick = 0;
    var lastY = window.scrollY || 0;
    var last = 0;
    var raf = 0;
    var inView = false;
    var dead = false;
    var shown = false;
    var tx = 0, ty = 0, cx = 0, cy = 0;

    function draw(time, mx, my) {
      gl.uniform1f(uTime, time);
      gl.uniform2f(uMouse, mx, my);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!shown) { shown = true; canvas.classList.add('on'); }
    }

    function resize() {
      if (dead) return;
      var f = fixedScale || Math.min(window.devicePixelRatio || 1, 1.5);
      var w = Math.max(1, Math.round(host.clientWidth * f));
      var h = Math.max(1, Math.round(host.clientHeight * f));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uRes, w, h);
      if (reduced) draw(12.0, 0, 0);
    }

    function frame(now) {
      raf = 0;
      if (dead) return;
      var dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
      last = now;
      uTimeVal += dt * speed + kick * dt * 6;
      kick *= 0.92;
      cx += (tx - cx) * 0.04;
      cy += (ty - cy) * 0.04;
      draw(uTimeVal, cx, cy);
      raf = requestAnimationFrame(frame);
    }

    function update() {
      if (dead || reduced) return;
      var run = inView && document.visibilityState === 'visible';
      if (run && !raf) {
        last = 0; // ao retomar não pula o tempo
        raf = requestAnimationFrame(frame);
      } else if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
      }
    }

    function applyState(st) {
      if (dead || !st) return;
      if (st.bg && st.bg.length >= 3) gl.uniform3f(uBg, st.bg[0], st.bg[1], st.bg[2]);
      if (st.colors && st.colors.length >= 12) gl.uniform3fv(uColors, new Float32Array(st.colors.slice(0, 12)));
      if (typeof st.vig === 'number') gl.uniform1f(uVig, st.vig);
      if (typeof st.glow === 'number') gl.uniform1f(uGlow, st.glow);
      if (reduced) draw(12.0, 0, 0);
    }

    function onScroll() {
      var y = window.scrollY || 0;
      kick = Math.min(kick + Math.abs(y - lastY) * 0.0025, 1.5);
      lastY = y;
    }

    host.addEventListener('velaris:state', function (e) { applyState(e.detail); });

    function destroy() {
      dead = true;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (ro) ro.disconnect();
      if (io) io.disconnect();
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      abort();
    }

    function onMove(e) {
      var r = host.getBoundingClientRect();
      if (!r.width || !r.height) return;
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      ty = Math.max(-1, Math.min(1, -(((e.clientY - r.top) / r.height) * 2 - 1)));
    }

    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); destroy(); });

    var ro = null, io = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(resize);
      ro.observe(host);
    } else {
      window.addEventListener('resize', resize);
    }
    resize();

    if (reduced) return;

    window.addEventListener('scroll', onScroll, { passive: true });
    if (finePointer) window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('visibilitychange', update);
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(function (entries) {
        inView = entries[entries.length - 1].isIntersecting;
        update();
      }, { rootMargin: '100px' });
      io.observe(host);
    } else {
      inView = true;
      update();
    }
  }

  function init() {
    var hosts = document.querySelectorAll('[data-velaris]');
    for (var i = 0; i < hosts.length; i++) {
      try { setup(hosts[i]); } catch (e) { /* silencioso */ }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
