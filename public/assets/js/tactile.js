// Movimento "tátil" da página Compras (kit d3motion): tudo responde ao toque e ao ponteiro.
// Só transform/opacity quando dá; as poucas exceções (altura que cresce, risco do texto) são pequenas e curtas.
// Movimento reduzido: consulta a classe html.reduce-motion (nunca matchMedia) e vai direto ao estado final.
import { createSpring, clamp, mix, soft } from './spring.js';

const root = document.documentElement;
export const reduced = () => root.classList.contains('reduce-motion');
export const instant = () => root.classList.contains('instant');
const hiding = () => root.classList.contains('hide-values');

/* ---------- motor: um único requestAnimationFrame para todas as molas ---------- */
const jobs = new Set();
let raf = 0, last = 0;
function tick(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000 || 1 / 60));
  last = now;
  for (const j of [...jobs]) {
    if (j.delay > 0) { j.delay -= dt; continue; }
    if (j.fn(dt) === false) jobs.delete(j);
  }
  raf = jobs.size ? requestAnimationFrame(tick) : 0;
}
function run(fn, delayMs = 0) {
  const j = { fn, delay: delayMs / 1000 };
  jobs.add(j);
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  return () => jobs.delete(j);
}

/** Roda as molas até assentarem. apply(valores) devolve false para abortar (ex.: elemento saiu da tela). */
function play(springs, apply, delayMs = 0, maxS = 2.5) {
  return new Promise((resolve) => {
    let t = 0;
    run((dt) => {
      t += dt;
      for (const s of springs) s.step(dt);
      const done = t > maxS || springs.every((s) => s.isSettled(0.002));
      if (done) for (const s of springs) s.snap(s.target);
      const keep = apply(springs.map((s) => s.value));
      if (done || keep === false) { resolve(); return false; }
    }, delayMs);
  });
}

/* ---------- FLIP: o elemento vai da posição antiga para a nova em mola ---------- */
export function flip(el, dx, dy, preset = 'soft', delay = 0, lift = false) {
  if (reduced() || (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5)) return;
  const sx = createSpring(dx, preset), sy = createSpring(dy, preset);
  sx.setTarget(0); sy.setTarget(0);
  el.style.translate = `${dx}px ${dy}px`;
  if (lift) el.classList.add('lift');
  play([sx, sy], ([x, y]) => {
    if (!el.isConnected) return false;
    el.style.translate = Math.abs(x) < 0.05 && Math.abs(y) < 0.05 ? '' : `${x}px ${y}px`;
  }, delay).then(() => { el.style.translate = ''; el.classList.remove('lift'); });
}

/** Aparece de baixo para cima com opacidade (entrada em cascata, cartão novo). */
export function rise(el, delay = 0, dy = 14, preset = 'soft') {
  if (reduced()) return;
  const sy = createSpring(dy, preset), so = createSpring(0, 'fade');
  sy.setTarget(0); so.setTarget(1);
  el.style.opacity = '0';
  el.style.translate = `0 ${dy}px`;
  play([sy, so], ([y, o]) => {
    if (!el.isConnected) return false;
    el.style.opacity = String(clamp(o));
    el.style.translate = `0 ${y}px`;
  }, delay).then(() => { el.style.opacity = ''; el.style.translate = ''; });
}

/* ---------- altura que cresce / colapsa (grid-template-rows 0fr -> 1fr) ---------- */
const rowsOf = (v) => `minmax(0, ${Math.max(0, v).toFixed(4)}fr)`;

/** A linha nasce com altura 0: chame antes de medir o layout. Devolve a função que cresce de fato. */
export function growPrep(li) {
  if (reduced()) return () => Promise.resolve();
  li.classList.add('anim', 'fresh');
  li.style.gridTemplateRows = rowsOf(0);
  li.style.opacity = '0';
  return () => {
    const s = createSpring(0, 'soft');
    s.setTarget(1);
    return play([s], ([p]) => {
      if (!li.isConnected) return false;
      li.style.gridTemplateRows = rowsOf(p);
      li.style.opacity = String(clamp(p * 1.4));
    }).then(() => { li.classList.remove('anim'); li.style.gridTemplateRows = ''; li.style.opacity = ''; const end = () => li.classList.remove('fresh'); li.addEventListener('animationend', end, { once: true }); setTimeout(end, 3000); });
  };
}

/** A linha fecha (altura + opacidade). Resolve quando acabou. */
export function collapse(li, delay = 0) {
  if (reduced()) return Promise.resolve();
  li.classList.add('anim');
  const s = createSpring(1, 'fade');
  s.setTarget(0);
  return play([s], ([p]) => {
    if (!li.isConnected) return false;
    li.style.gridTemplateRows = rowsOf(p);
    li.style.opacity = String(clamp(p * 1.2));
  }, delay, 0.6).then(() => { li.style.gridTemplateRows = rowsOf(0); li.style.opacity = '0'; });
}

/** Desfaz o collapse (falha ao apagar). */
export function reopen(li) {
  growPrep(li)();
}

/* ---------- jelly: squash & stretch com pop ---------- */
export function jelly(el, amount = 0.26) {
  if (reduced() || !el) return;
  const sx = createSpring(1 + amount, 'pop'), sy = createSpring(1 - amount, 'pop');
  sx.setTarget(1); sy.setTarget(1);
  play([sx, sy], ([x, y]) => {
    if (!el.isConnected) return false;
    el.style.transform = `scale(${x.toFixed(4)}, ${y.toFixed(4)})`;
  }).then(() => { el.style.transform = ''; });
}

/* ---------- texto que "voa" do campo até a linha nova ---------- */
export function ghostText(input, text) {
  if (reduced()) return null;
  const cs = getComputedStyle(input), r = input.getBoundingClientRect();
  const g = document.createElement('div');
  g.className = 'cmp-ghost';
  g.setAttribute('aria-hidden', 'true');
  g.textContent = text;
  const size = parseFloat(cs.fontSize);
  const x = r.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth);
  const y = r.top + r.height / 2;
  Object.assign(g.style, { fontFamily: cs.fontFamily, fontSize: `${size}px`, fontWeight: cs.fontWeight, letterSpacing: cs.letterSpacing, color: cs.color });
  g.style.transform = `translate(${x}px, ${y}px) translateY(-50%)`;
  document.body.append(g);
  document.body.classList.add('cmp-sending');
  g.dataset.x = x; g.dataset.y = y; g.dataset.size = size; g.dataset.weight = cs.fontWeight;
  return g;
}
export function dropGhost(g) { g?.remove(); if (!document.querySelector('.cmp-ghost')) document.body.classList.remove('cmp-sending'); }

/** Voa até o retângulo alvo tr (o nome da linha nova, target) com a mola lead. Resolve ao pousar. */
export function flyGhost(g, tr, target) {
  const tcs = getComputedStyle(target);
  const x0 = +g.dataset.x, y0 = +g.dataset.y, s0 = +g.dataset.size, w0 = +g.dataset.weight || 400;
  const x1 = tr.left, y1 = tr.top + tr.height / 2, s1 = parseFloat(tcs.fontSize), w1 = +tcs.fontWeight || 700;
  const p = createSpring(0, 'lead');
  p.setTarget(1);
  return play([p], ([v]) => {
    const x = mix(x0, x1, v), y = mix(y0, y1, v) - Math.sin(clamp(v) * Math.PI) * 10; // pequeno arco
    g.style.fontSize = `${mix(s0, s1, v).toFixed(2)}px`;
    g.style.fontWeight = String(Math.round(mix(w0, w1, clamp(v))));
    g.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) translateY(-50%)`;
  }).then(() => dropGhost(g));
}

/* ---------- chip que vira cartão (morph por FLIP de posição, tamanho e raio) ---------- */
export function morphChip(chip, card) {
  if (reduced()) return;
  const a = chip.rect, sy0 = window.scrollY;
  const ccs = getComputedStyle(card);
  const g = document.createElement('div');
  g.className = 'cmp-morph';
  g.setAttribute('aria-hidden', 'true');
  g.innerHTML = `<span>${chip.html}</span>`;
  g.style.boxShadow = ccs.boxShadow;
  document.body.append(g);
  const r1 = parseFloat(ccs.borderTopLeftRadius) || 20;
  card.style.opacity = '0';
  const p = createSpring(0, 'soft');
  p.setTarget(1);
  const label = g.firstElementChild;
  play([p], ([v]) => {
    if (!card.isConnected) return false;
    // o cartão alvo é lido a cada quadro: a página pode estar rolando até o campo focado
    const b = card.getBoundingClientRect(), ay = a.top - (window.scrollY - sy0);
    g.style.transform = `translate(${mix(a.left, b.left, v).toFixed(2)}px, ${mix(ay, b.top, v).toFixed(2)}px)`;
    g.style.width = `${Math.max(0, mix(a.width, b.width, v)).toFixed(2)}px`;
    g.style.height = `${Math.max(0, mix(a.height, b.height, v)).toFixed(2)}px`;
    g.style.borderRadius = `${mix(chip.radius, r1, clamp(v)).toFixed(2)}px`;
    label.style.opacity = String(clamp(1 - v * 3.2));
    card.style.opacity = String(clamp((v - 0.35) / 0.4));
    g.style.opacity = v < 0.985 ? '1' : '0';
  }).then(() => { g.remove(); card.style.opacity = ''; });
}

/** Rola a janela até o elemento aparecer inteiro, em mola (em vez de pular). */
export function revealSpring(el) {
  const r = el.getBoundingClientRect(), H = window.innerHeight;
  const dy = r.bottom > H - 24 ? r.bottom - (H - 24) : r.top < 80 ? r.top - 80 : 0;
  if (!dy) return;
  const y0 = window.scrollY, max = document.documentElement.scrollHeight - H;
  const y1 = clamp(y0 + dy, 0, Math.max(0, max));
  const s = createSpring(y0, 'soft');
  s.setTarget(y1);
  play([s], ([y]) => { window.scrollTo(0, y); });
}

/* ---------- odômetro: cada dígito rola até o valor ---------- */
export function roll(el, fromStr, toStr, delay = 0) {
  if (reduced() || instant() || hiding() || fromStr === toStr) { el.textContent = toStr; return; }
  const n = toStr.length;
  const f = fromStr.padStart(n, ' ').slice(-n);
  const cols = [];
  let html = '';
  for (let i = 0; i < n; i++) {
    const a = f[i], b = toStr[i];
    if (/\d/.test(b)) {
      const from = /\d/.test(a) ? +a : 0;
      html += `<span class="cmp-rc"><span class="cmp-rs">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<b>${d}</b>`).join('')}</span></span>`;
      cols.push({ i: cols.length, from, to: +b });
    } else html += `<span class="cmp-rt">${b === ' ' ? '&nbsp;' : b}</span>`;
  }
  el.innerHTML = `<span class="cmp-roll" aria-hidden="true">${html}</span>`;
  el.setAttribute('aria-label', toStr);
  const strips = [...el.querySelectorAll('.cmp-rs')];
  const dur = 0.85, stag = 0.05;
  let t = 0;
  strips.forEach((s, k) => { s.style.transform = `translateY(${-cols[k].from * 1.2}em)`; });
  run((dt) => {
    t += dt;
    if (!el.isConnected) return false;
    strips.forEach((s, k) => {
      const p = soft(clamp((t - k * stag) / dur));
      s.style.transform = `translateY(${-mix(cols[k].from, cols[k].to, p) * 1.2}em)`;
    });
    if (t > dur + stag * strips.length) { el.textContent = toStr; el.removeAttribute('aria-label'); return false; }
  }, delay);
}

/* ---------- cartões que respondem ao ponteiro: inclinação magnética, luz lima e afundar ---------- */
export function bindTactile(host) {
  const S = new Map(); // por categoria
  let hot = null, loop = null;
  const get = (k) => {
    if (!S.has(k)) S.set(k, { rx: createSpring(0, 'follow'), ry: createSpring(0, 'follow'), mx: createSpring(0, 'follow'), my: createSpring(0, 'follow'), gl: createSpring(0, 'settle'), sc: createSpring(1, 'follow'), pressed: false });
    return S.get(k);
  };
  const paint = (k, s) => {
    const card = host.querySelector(`[data-cat="${k}"]`);
    if (!card) return;
    const at = Math.abs(s.rx.value) < 0.01 && Math.abs(s.ry.value) < 0.01 && Math.abs(s.sc.value - 1) < 0.0005;
    card.style.transform = at ? '' : `perspective(900px) rotateX(${s.rx.value.toFixed(3)}deg) rotateY(${s.ry.value.toFixed(3)}deg) scale(${s.sc.value.toFixed(4)})`;
    card.style.setProperty('--mx', `${s.mx.value.toFixed(1)}px`);
    card.style.setProperty('--my', `${s.my.value.toFixed(1)}px`);
    card.style.setProperty('--gl', clamp(s.gl.value).toFixed(3));
  };
  const ensure = () => {
    if (loop) return;
    loop = run((dt) => {
      let busy = false;
      for (const [k, s] of S) {
        for (const sp of [s.rx, s.ry, s.mx, s.my, s.gl, s.sc]) sp.step(dt);
        paint(k, s);
        if (k === hot || s.pressed || ![s.rx, s.ry, s.gl, s.sc].every((sp) => sp.isSettled(0.002))) busy = true;
      }
      if (!busy) { loop = null; return false; }
    });
  };
  const leave = (k) => {
    const s = get(k);
    s.rx.setTarget(0, 'settle'); s.ry.setTarget(0, 'settle'); s.gl.setTarget(0, 'settle');
    ensure();
  };
  // depois de redesenhar a tela, devolve a inclinação ao cartão novo sem pulo
  host.addEventListener('cmp-rendered', () => { for (const [k, s] of S) paint(k, s); if (S.size) ensure(); });

  host.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || reduced()) return;
    const card = e.target.closest?.('.cmp-cat');
    const k = card?.dataset.cat || null;
    if (hot && hot !== k) { leave(hot); }
    if (!k) { hot = null; return; }
    const r = card.getBoundingClientRect(), s = get(k);
    const px = clamp((e.clientX - r.left) / r.width), py = clamp((e.clientY - r.top) / r.height);
    if (hot !== k) { s.mx.snap(e.clientX - r.left); s.my.snap(e.clientY - r.top); }
    hot = k;
    s.mx.setTarget(e.clientX - r.left); s.my.setTarget(e.clientY - r.top);
    s.ry.setTarget((px - 0.5) * 6, 'follow'); s.rx.setTarget(-(py - 0.5) * 6, 'follow'); // máx. 3 graus
    s.gl.setTarget(1, 'settle');
    ensure();
  });
  host.addEventListener('pointerleave', () => { if (hot) { leave(hot); hot = null; } });
  host.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || reduced()) return;
    const k = e.target.closest?.('.cmp-cat')?.dataset.cat;
    if (!k) return;
    const s = get(k);
    s.pressed = true; s.sc.setTarget(0.985, 'follow'); ensure();
  });
  const up = () => {
    for (const [k, s] of S) if (s.pressed) { s.pressed = false; s.sc.setTarget(1, 'pop'); ensure(); }
  };
  host.addEventListener('pointerup', up);
  host.addEventListener('pointercancel', up);
  document.addEventListener('pointerup', up);
}
