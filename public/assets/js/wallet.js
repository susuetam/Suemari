// Carteira de couro (bolso): os cartões ficam no bolso, tocar abre, tocar de novo vira, arrastar para baixo guarda.
// Só cuida de layout, molas e gestos. Os dados e o HTML dos rostos vêm de quem monta (pages/cartoes.js).
//
// mountWallet(stageEl, { keys, selected, faceHtml, backHtml, label, onSelect, onFlip, onStore, reduced, hintEl, liveEl })
//  - se já existe uma carteira montada com as mesmas chaves, ela é reaproveitada (movida para o novo stageEl)
//    sem perder a animação em curso: a página pode se redesenhar à vontade.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, p) => a + (b - a) * p;

/* ---------- molas (cópia enxuta do kit d3motion; cada mola clona a sua config) ---------- */
const PRESETS = {
  follow: { stiffness: 900, damping: 50 },
  settle: { stiffness: 280, damping: 22 },
  soft: { stiffness: 260, damping: 24 },
  fade: { stiffness: 420, damping: 32 },
};
function createSpring(initial = 0, preset = 'settle') {
  const cfg = { ...(typeof preset === 'string' ? PRESETS[preset] || PRESETS.settle : preset) };
  let x = initial, v = 0, target = initial;
  return {
    get value() { return x; },
    get velocity() { return v; },
    get target() { return target; },
    setTarget(next, p) {
      target = next;
      const c = typeof p === 'string' ? PRESETS[p] : p;
      if (c) { cfg.stiffness = c.stiffness; cfg.damping = c.damping; }
    },
    snap(n) { x = n; target = n; v = 0; },
    step(dt = 1 / 60) {
      const steps = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / steps;
      for (let i = 0; i < steps; i++) { v += (-cfg.stiffness * (x - target) - cfg.damping * v) * h; x += v * h; }
      return x;
    },
    isSettled(eps = 0.001) { return Math.abs(x - target) < eps && Math.abs(v) < eps; },
  };
}
const sprRaw = (p) => 1 - Math.exp(-6.5 * p) * (Math.cos(9.86 * p) + (6.5 / 9.86) * Math.sin(9.86 * p));
const spring = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : sprRaw(p) / sprRaw(1));
const soft = (p) => { const f = (q) => 1 - Math.exp(-7 * q) * (1 + 7 * q); return p <= 0 ? 0 : p >= 1 ? 1 : f(p) / f(1); };

/** Odômetro: cada dígito rola até o valor final. fromStr/toStr têm o mesmo formato. */
function rollDigits(fromStr, toStr, l, dur = 0.65, stagger = 0.04) {
  const n = Math.max(fromStr.length, toStr.length);
  const f = fromStr.padStart(n, ' '), to = toStr.padStart(n, ' ');
  let html = '';
  for (let i = 0; i < n; i++) {
    const a = f[i], b = to[i];
    const p = spring(clamp((l - i * stagger) / dur));
    if (/\d/.test(a) && /\d/.test(b)) {
      const y = mix(+a, +b, p);
      html += `<span class="wb-rc"><span style="display:block;transform:translateY(${-y * 1.2}em)">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<b style="display:block;height:1.2em">${d}</b>`).join('')}</span></span>`;
    } else if (a === b) html += a === ' ' ? '' : `<span class="wb-rc">${a}</span>`;
    else html += `<span class="wb-rc" style="opacity:${soft(clamp((l - i * stagger) / (dur * 0.65)))}">${b === ' ' ? '&nbsp;' : b}</span>`;
  }
  return `<span style="display:inline-flex;font-variant-numeric:tabular-nums">${html}</span>`;
}
const zeros = (s) => s.replace(/\d/g, '0');

/* ---------- instância única ---------- */
let W = null;          // carteira montada
let entered = false;   // a entrada em cascata só acontece na primeira montagem
let onResize = null;

const GLARE = '<span class="wglare"></span>';
const reduced = () => (typeof W?.opts.reduced === 'function' ? W.opts.reduced() : !!W?.opts.reduced);

export function mountWallet(stageEl, opts) {
  const sig = opts.keys.join('|');
  if (W && W.sig === sig) { adopt(stageEl, opts); return api; }
  unmountWallet();
  build(stageEl, opts, sig);
  return api;
}

export function unmountWallet() {
  if (!W) return;
  cancelAnimationFrame(W.raf);
  if (onResize) removeEventListener('resize', onResize);
  onResize = null;
  W.nodes.forEach((n) => n.remove());
  W = null;
}

/** Abre um cartão por fora (abas da página). */
export function selectCard(key) {
  if (!W) return false;
  const i = W.keys.indexOf(key);
  if (i < 0) return false;
  select(i);
  return true;
}
export function focusCard(key) { W?.cards.find((c) => c.key === key)?.el.focus({ preventScroll: true }); }
export const api = { selectCard, focusCard, unmountWallet };

/* ---------- construção ---------- */
function build(stageEl, opts, sig) {
  const wallet = document.createElement('div');
  wallet.className = 'wallet-back';
  const cardsEl = document.createElement('div');
  cardsEl.className = 'wallet-cards';
  const pocket = document.createElement('div');
  pocket.className = 'wallet-pocket';
  pocket.innerHTML = '<div class="wallet-stitch"></div><div class="wallet-tab"></div><div class="wallet-brand">suemari</div>';
  stageEl.append(wallet, cardsEl, pocket);

  W = { stage: stageEl, opts, sig, keys: opts.keys.slice(), N: opts.keys.length, back: wallet, cardsEl, pocket, nodes: [wallet, cardsEl, pocket],
    cards: [], L: {}, active: null, flipped: false, raf: 0, last: 0, pending: 0, sel: opts.selected };

  W.cards = opts.keys.map((key, i) => {
    const el = document.createElement('div');
    el.className = 'wcard';
    el.dataset.card = key;
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.innerHTML = '<div class="wcard-inner"><div class="wface wfront"></div><div class="wface wface-back"></div></div>';
    cardsEl.appendChild(el);
    const c = { key, i, el, inner: el.firstChild, front: el.querySelector('.wfront'), backFace: el.querySelector('.wface-back'),
      y: createSpring(0, 'settle'), s: createSpring(1, 'soft'), flip: createSpring(0, 'settle'),
      rx: createSpring(0, 'follow'), ry: createSpring(0, 'follow'), go: createSpring(0, 'fade'), meter: createSpring(0, 'settle'),
      gx: 50, gy: 30, roll: null, drag: null, fh: null, bh: null, availEl: null, availStr: '', meterBox: null, ratio: 0 };
    bindCard(c);
    return c;
  });
  fillFaces();
  stageEl.setAttribute('role', 'group');

  onResize = () => {
    const old = W.L.W;
    layout();
    if (W.L.W === old) return;
    W.cards.forEach((c) => c.y.snap(c.y.target));
    targets();
    W.cards.forEach(renderCard);
  };
  addEventListener('resize', onResize);

  layout();
  const startAt = W.sel != null ? W.keys.indexOf(W.sel) : -1;
  W.active = startAt >= 0 ? startAt : null;
  const first = !entered;
  entered = true;
  if (first && !reduced()) W.cards.forEach((c) => { c.y.snap(W.L.P + W.L.ch * 0.6); c.s.snap(scaleOf(c.i)); });
  targets();
  if (first && !reduced()) {
    W.cards.forEach((c, idx) => {
      const ty = c.y.target;
      c.y.setTarget(c.y.value);
      later(() => { if (!c.drag) c.y.setTarget(ty, 'settle'); }, 120 + idx * 110);
    });
  } else snapAll();
  W.cards.forEach(renderCard);
  kick();
}

/** Reaproveita a carteira existente num novo palco (a página se redesenhou). */
function adopt(stageEl, opts) {
  W.opts = opts;
  W.stage = stageEl;
  stageEl.append(...W.nodes);
  stageEl.setAttribute('role', 'group');
  fillFaces();
  const w0 = W.L.W;
  layout();
  if (W.L.W !== w0) { W.cards.forEach((c) => c.y.snap(c.y.target)); targets(); }
  if (opts.selected !== W.sel) {
    const i = W.keys.indexOf(opts.selected);
    W.sel = opts.selected;
    if (i >= 0 && i !== W.active) select(i, { announce: false, notify: false });
  }
  labels();
  W.cards.forEach(renderCard);
  kick();
}

/** (Re)escreve frente e verso de cada cartão só se o HTML mudou. */
function fillFaces() {
  const { opts } = W;
  W.cards.forEach((c) => {
    const fh = opts.faceHtml(c.key), bh = opts.backHtml(c.key);
    if (fh !== c.fh) { c.fh = fh; c.front.innerHTML = fh + GLARE; }
    if (bh !== c.bh) {
      c.bh = bh;
      c.backFace.innerHTML = bh + GLARE;
      c.availEl = c.backFace.querySelector('[data-roll]');
      c.availStr = c.availEl?.dataset.roll || '';
      c.meterBox = c.backFace.querySelector('[data-ratio]');
      c.ratio = Number(c.meterBox?.dataset.ratio) || 0;
      c.roll = null;
      if (c.meterBox) c.meterBox.style.setProperty('--mp', clamp(c.meter.value, 0, 100).toFixed(2) + '%');
    }
  });
  W.cards.forEach((c) => c.meter.setTarget(W.active === c.i && W.flipped ? c.ratio : 0));
  labels();
}

function labels() {
  W.cards.forEach((c) => {
    const isA = W.active === c.i;
    c.el.setAttribute('aria-label', W.opts.label(c.key, { active: isA, flipped: isA && W.flipped }));
    c.el.setAttribute('aria-pressed', isA ? 'true' : 'false');
  });
}

/* ---------- layout ---------- */
const restY = (i) => W.L.P - (W.N - i) * W.L.peek;
const sunkY = (i) => W.L.P - (W.N - i) * Math.round(W.L.peek * 0.28);
const scaleOf = (i) => 0.9 + 0.05 * Math.min(i, 4);

function layout() {
  const Wd = Math.max(240, W.stage.clientWidth || 320);
  const cw = Wd - 36, ch = cw / 1.586;
  const peek = Math.round(Math.min(ch * 0.19, (ch * 0.6) / W.N));
  const P = Math.round(ch + 26), pocketH = Math.round(ch * 0.55);
  W.L = { W: Wd, cw, ch, peek, P, pocketH, H: P + pocketH };
  W.stage.style.height = W.L.H + 'px';
  W.pocket.style.height = pocketH + 'px';
  W.back.style.top = Math.max(0, P - W.N * peek - 24) + 'px';
  W.cards.forEach((c) => { c.el.style.width = cw + 'px'; c.el.style.height = ch + 'px'; c.el.style.left = '18px'; });
}

function snapAll() {
  W.cards.forEach((c) => { c.y.snap(c.y.target); c.s.snap(c.s.target); c.flip.snap(c.flip.target); c.meter.snap(c.meter.target); });
}

function targets() {
  const rm = reduced();
  W.cards.forEach((c) => {
    const isA = W.active === c.i;
    const y = W.active === null ? restY(c.i) : isA ? 8 : sunkY(c.i);
    if (!c.drag) {
      if (isA) { c.y.setTarget(y, 'settle'); c.s.setTarget(1, 'soft'); }
      else { c.y.setTarget(y, W.active === null ? 'settle' : 'soft'); c.s.setTarget(scaleOf(c.i), 'soft'); }
    }
    c.flip.setTarget(isA && W.flipped ? 180 : 0, 'settle');
    c.meter.setTarget(isA && W.flipped ? c.ratio : 0, 'settle');
    if (!isA || !W.flipped) c.roll = null;
    c.el.classList.toggle('active', isA);
    c.el.style.zIndex = isA ? 20 : c.i + 1;
    if (!isA) { c.rx.setTarget(0); c.ry.setTarget(0); c.go.setTarget(0); }
    if (rm) { c.y.snap(c.y.target); c.s.snap(c.s.target); c.flip.snap(c.flip.target); c.meter.snap(c.meter.target); }
  });
  labels();
  kick();
}

/* ---------- laço de animação ---------- */
function kick() { if (W && !W.raf) { W.last = performance.now(); W.raf = requestAnimationFrame(frame); } }
function frame(now) {
  if (!W) return;
  const dt = clamp((now - W.last) / 1000, 0.001, 1 / 30);
  W.last = now;
  let busy = false;
  for (const c of W.cards) {
    for (const sp of [c.y, c.s, c.flip, c.rx, c.ry, c.go, c.meter]) { sp.step(dt); if (!sp.isSettled(0.002)) busy = true; }
    if (c.roll && c.availEl) {
      busy = true;
      const l = (now - c.roll.t0) / 1000;
      c.availEl.innerHTML = rollDigits(zeros(c.availStr), c.availStr, l, 0.75, 0.05);
      if (l > 0.75 + 0.05 * c.availStr.length + 0.1) { c.roll = null; c.availEl.textContent = c.availStr; }
    }
    renderCard(c);
  }
  W.raf = busy || W.pending > 0 ? requestAnimationFrame(frame) : 0;
}
function renderCard(c) {
  const rm = reduced();
  const k = rm ? 0 : clamp(Math.abs(c.y.velocity) / 3400, 0, 0.1);
  const rx = rm ? 0 : c.rx.value, ry = rm ? 0 : c.ry.value;
  c.el.style.transform = `translate3d(0,${c.y.value.toFixed(2)}px,0) scale(${c.s.value.toFixed(4)})`;
  c.inner.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${(c.flip.value + ry).toFixed(2)}deg) scale(${(1 - k * 0.5).toFixed(4)},${(1 + k).toFixed(4)})`;
  c.el.style.setProperty('--gx', c.gx.toFixed(1) + '%');
  c.el.style.setProperty('--gy', c.gy.toFixed(1) + '%');
  c.el.style.setProperty('--go', clamp(c.go.value).toFixed(3));
  c.meterBox?.style.setProperty('--mp', clamp(c.meter.value, 0, 100).toFixed(2) + '%');
}
function later(fn, ms) {
  const w = W;
  w.pending++;
  setTimeout(() => { if (W !== w) return; w.pending--; fn(); kick(); }, ms);
}

/* ---------- ações ---------- */
const say = (t) => { if (W.opts.liveEl) W.opts.liveEl.textContent = t; };
const hint = (t) => { if (W.opts.hintEl) W.opts.hintEl.textContent = t; };
const HINT_STORED = 'Toque num cartão para abrir. Toque de novo para virar.';
const HINT_OPEN = 'Toque de novo para virar. Arraste para baixo para guardar.';

function select(i, { announce = true, notify = true } = {}) {
  const c = W.cards[i];
  W.active = i; W.flipped = false;
  W.sel = c.key;
  targets();
  if (announce) say(`${W.opts.name?.(c.key) || ''} aberto`.trim());
  hint(HINT_OPEN);
  if (notify) W.opts.onSelect?.(c.key);
}
function store() {
  W.active = null; W.flipped = false;
  targets();
  hint(HINT_STORED);
  W.opts.onStore?.();
}
function toggleFlip() {
  if (W.active === null) return;
  W.flipped = !W.flipped;
  const c = W.cards[W.active];
  targets();
  if (W.flipped) {
    if (c.availEl) {
      c.availEl.innerHTML = rollDigits(zeros(c.availStr), zeros(c.availStr), 0);
      if (reduced()) c.availEl.textContent = c.availStr;
      else later(() => { if (W.flipped && W.active === c.i) c.roll = { t0: performance.now() }; }, 260);
    }
    hint('Toque para ver a frente.');
  } else {
    if (c.availEl) c.availEl.textContent = c.availStr;
    hint(HINT_OPEN);
  }
  W.opts.onFlip?.(W.flipped);
}

/* ---------- ponteiro e teclado ---------- */
function bindCard(c) {
  const el = c.el;
  const tilt = (e) => {
    if (reduced() || W.active !== c.i || c.drag) return;
    const r = el.getBoundingClientRect();
    const px = clamp((e.clientX - r.left) / r.width), py = clamp((e.clientY - r.top) / r.height);
    c.ry.setTarget((px - 0.5) * 18); c.rx.setTarget(-(py - 0.5) * 14);
    c.gx = px * 100; c.gy = py * 100; c.go.setTarget(W.flipped ? 0.45 : 0.6);
    kick();
  };
  el.addEventListener('pointermove', (e) => {
    if (c.drag) return dragMove(c, e);
    if (e.pointerType === 'mouse') tilt(e);
  });
  el.addEventListener('pointerleave', () => { if (c.drag) return; c.rx.setTarget(0); c.ry.setTarget(0); c.go.setTarget(0); kick(); });
  el.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    c.drag = { x0: e.clientX, y0: e.clientY, moved: false, t: performance.now(), py: e.clientY, vy: 0, wasActive: W.active === c.i, id: e.pointerId };
    try { el.setPointerCapture(e.pointerId); } catch { /* ok */ }
  });
  el.addEventListener('pointerup', (e) => endDrag(c, e, false));
  el.addEventListener('pointercancel', (e) => endDrag(c, e, true));
  el.addEventListener('keydown', (e) => {
    const k = e.key;
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowUp') {
      e.preventDefault();
      const dir = k === 'ArrowRight' || k === 'ArrowDown' ? 1 : -1;
      const next = ((W.active === null ? c.i : W.active) + dir + W.N) % W.N;
      select(next);
      focusCard(W.keys[next]);
    } else if (k === 'Enter' || k === ' ') {
      e.preventDefault();
      if (W.active !== c.i) select(c.i); else toggleFlip();
    } else if (k === 'Escape' && W.active !== null) { e.preventDefault(); store(); }
  });
}
function dragMove(c, e) {
  const d = c.drag, dy = e.clientY - d.y0, dx = e.clientX - d.x0;
  if (!d.moved && Math.hypot(dx, dy) > 7 && d.wasActive) {
    d.moved = true; c.el.classList.add('dragging');
    c.y.setTarget(c.y.target, 'follow'); c.rx.setTarget(0); c.ry.setTarget(0); c.go.setTarget(0);
  }
  if (d.moved) {
    const now = performance.now(), dtm = Math.max(1, now - d.t);
    d.vy = mix(d.vy, (e.clientY - d.py) / dtm * 1000, 0.35); d.py = e.clientY; d.t = now;
    c.y.setTarget(8 + (dy > 0 ? dy : dy * 0.25), 'follow');
    kick();
  }
}
function endDrag(c, e, cancel) {
  const d = c.drag;
  if (!d) return;
  c.drag = null; c.el.classList.remove('dragging');
  try { c.el.releasePointerCapture(d.id); } catch { /* ok */ }
  if (d.moved) {
    const dy = e.clientY - d.y0;
    if (!cancel && (dy > W.L.ch * 0.28 || d.vy > 700)) { c.y.setTarget(c.y.value, 'settle'); store(); } // solta com a velocidade da mola (jelly)
    else { c.y.setTarget(8, 'settle'); targets(); }
    return;
  }
  if (cancel) return;
  if (W.active !== c.i) select(c.i); else toggleFlip();
}
