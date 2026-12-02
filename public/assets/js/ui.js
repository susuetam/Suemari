// Microinterações: toasts, modais, Patolino comemorando, "+pontos", conquistas.
import { esc } from './fmt.js';
import { ICON } from './icons.js';

const $ = (sel, root = document) => root.querySelector(sel);
export { $ };
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ---------- toast ----------
export function toast(message, { emoji = '✨', type = '', action, onAction, duration = 3800 } = {}) {
  let box = $('#toasts');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toasts';
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    document.body.append(box);
  }
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span class="t-emoji">${esc(emoji)}</span><span class="t-body">${esc(message)}</span>${action ? `<button class="t-action">${esc(action)}</button>` : ''}`;
  box.append(el);
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 250); };
  if (action) el.querySelector('.t-action').onclick = () => { close(); onAction?.(); };
  setTimeout(close, duration);
  return close;
}
export const toastError = (err) => toast(err?.message || String(err), { emoji: '⚠️', type: 'error', duration: 5000 });

// ---------- modal ----------
// Trava a rolagem do fundo enquanto há janela aberta.
// No iPhone, mexer no overflow do body faz a barra inferior (position: fixed) "pular" de lugar
// ao fechar; lá a janela já segura a rolagem sozinha (overscroll-behavior), então não mexemos.
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let locks = 0;
function lockScroll() {
  locks += 1;
  if (!IOS && locks === 1) document.documentElement.style.overflow = 'hidden';
}
function unlockScroll() {
  locks = Math.max(0, locks - 1);
  if (locks) return;
  if (!IOS) document.documentElement.style.overflow = '';
  settleFixed();
}
// iPhone: o Safari ignora overflow:hidden na página, então o fundo rolava junto com a janela.
// Aqui só deixa o dedo rolar o que dá para rolar dentro da janela; o resto fica parado.
function canScroll(el, stop, dy) {
  for (let n = el; n && n !== stop.parentNode; n = n.parentElement) {
    if (n.nodeType !== 1) continue;
    const cs = getComputedStyle(n);
    if (/(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 1) {
      if (dy > 0 && n.scrollTop > 0) return true; // dedo descendo: conteúdo sobe até o topo
      if (dy < 0 && n.scrollTop + n.clientHeight < n.scrollHeight - 1) return true;
    }
    if (n === stop) break;
  }
  return false;
}
function canScrollX(el, stop) {
  for (let n = el; n && n !== stop; n = n.parentElement) {
    const cs = getComputedStyle(n);
    if (/(auto|scroll)/.test(cs.overflowX) && n.scrollWidth > n.clientWidth + 1) return true;
  }
  return false;
}
function holdBackground(back, root) {
  let y0 = 0, x0 = 0;
  back.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; }, { passive: true });
  back.addEventListener('touchmove', (e) => {
    if (e.touches.length > 1 || back.dataset.dragging) return;
    const dy = e.touches[0].clientY - y0, dx = e.touches[0].clientX - x0;
    if (Math.abs(dx) > Math.abs(dy) && root.contains(e.target) && canScrollX(e.target, root)) return;
    if (!root.contains(e.target) || !canScroll(e.target, root, dy)) e.preventDefault();
  }, { passive: false });
}

// Arrastar para fechar (celular): puxar o cabeçalho para baixo leva a janela junto com o dedo;
// soltou longe ou rápido, fecha; soltou perto, volta para o lugar.
function dragToClose(back, root, close) {
  const head = root.querySelector('.modal-head');
  if (!head || !matchMedia('(max-width: 560px)').matches) return;
  root.classList.add('can-drag');
  let y0 = 0, t0 = 0, dy = 0, on = false;
  const set = (v) => { root.style.transform = v ? `translateY(${v}px)` : ''; back.style.setProperty('--drag', String(Math.min(1, v / 400))); };
  head.addEventListener('touchstart', (e) => {
    if (e.target.closest('button, a, input, select, textarea') || e.touches.length > 1) return;
    on = true; y0 = e.touches[0].clientY; t0 = performance.now(); dy = 0;
    back.dataset.dragging = '1';
    root.style.transition = 'none';
  }, { passive: true });
  head.addEventListener('touchmove', (e) => {
    if (!on) return;
    e.preventDefault();
    const d = e.touches[0].clientY - y0;
    dy = d > 0 ? d : d / 6; // para cima resiste (elástico)
    set(dy);
  }, { passive: false });
  const end = () => {
    if (!on) return;
    on = false;
    delete back.dataset.dragging;
    const speed = dy / Math.max(1, performance.now() - t0);
    root.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1)';
    if (dy > Math.min(140, root.offsetHeight * 0.28) || speed > 0.6) {
      root.classList.add('dragged');
      root.style.transform = 'translateY(105%)';
      close();
    } else set(0);
  };
  head.addEventListener('touchend', end);
  head.addEventListener('touchcancel', end);
}

/** Faz o navegador recolocar elementos fixos (barra inferior, botão +) no lugar certo. */
export function settleFixed() {
  requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(window.scrollX, window.scrollY)));
}

// iPhone: com o teclado aberto o Safari rola a tela, mas às vezes deixa o cursor de digitação
// (a barrinha azul) desenhado no lugar antigo, fora do campo e em cima de outros botões.
// Depois de qualquer rolagem ou mudança do teclado, o cursor é redesenhado dentro do campo.
if (typeof document !== 'undefined' && IOS) {
  const TEXT = /^(text|search|email|tel|url|password|number|)$/i;
  const isText = (el) => !!el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && TEXT.test(el.getAttribute('type') || '')) || el.isContentEditable);
  let raf = 0, late = 0;
  const repaint = () => {
    const el = document.activeElement;
    if (!isText(el)) return;
    try { const a = el.selectionStart, b = el.selectionEnd; if (a != null) el.setSelectionRange(a, b, el.selectionDirection || 'none'); } catch { /* campo sem seleção */ }
    el.style.transform = 'translateZ(0)';
    requestAnimationFrame(() => { el.style.transform = ''; });
  };
  const schedule = () => {
    if (!isText(document.activeElement)) return;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(repaint);
    clearTimeout(late); late = setTimeout(repaint, 140);
  };
  document.addEventListener('scroll', schedule, true);
  window.visualViewport?.addEventListener('resize', schedule);
  window.visualViewport?.addEventListener('scroll', schedule);
  document.addEventListener('focusin', (e) => { if (isText(e.target)) { setTimeout(schedule, 80); setTimeout(schedule, 400); } });
}

// Origem: lembra onde foi o último toque para a janela nascer dali (e voltar para lá ao fechar).
let lastTap = null;
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (e) => { lastTap = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') lastTap = null; }, true);
}
function originFromTap(root) {
  if (!lastTap || performance.now() - lastTap.t > 1200) return;
  // offsetLeft/Top ignoram o transform da animação: é a posição final da janela
  const x = Math.min(Math.max(lastTap.x - root.offsetLeft, 0), root.offsetWidth);
  const y = Math.min(Math.max(lastTap.y - root.offsetTop, -60), root.offsetHeight + 60);
  root.style.transformOrigin = `${Math.round(x)}px ${Math.round(y)}px`;
  root.classList.add('from-tap');
}

export function modal({ title, body, foot = '', size = '', onMount } = {}) {
  const back = document.createElement('div');
  back.className = 'modal-backdrop';
  back.innerHTML = `
    <div class="modal ${size}" role="dialog" aria-modal="true" aria-label="${esc(title || 'Janela')}">
      ${title ? `<div class="modal-head"><h2>${esc(title)}</h2><button class="icon-btn" data-close aria-label="Fechar">${ICON.close}</button></div>` : ''}
      <div class="modal-body">${body}</div>
      ${foot ? `<div class="modal-foot">${foot}</div>` : ''}
    </div>`;
  const prevFocus = document.activeElement;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey);
    unlockScroll();
    // volta o foco sem rolar a página (e só se o botão ainda existe: ex. linha excluída)
    if (prevFocus?.isConnected) prevFocus.focus?.({ preventScroll: true });
    // saída suave (some na hora se a pessoa preferir menos movimento)
    if (document.documentElement.classList.contains('reduce-motion')) return back.remove();
    back.classList.add('closing');
    setTimeout(() => back.remove(), 190);
  };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      const f = $$('button, [href], input:not([type=hidden]), select, textarea, [tabindex]:not([tabindex="-1"])', back).filter((x) => !x.disabled && x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  };
  back.addEventListener('mousedown', (e) => { if (e.target === back) close(); });
  back.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', onKey);
  document.body.append(back);
  lockScroll();
  const root = back.querySelector('.modal');
  originFromTap(root);
  holdBackground(back, root);
  dragToClose(back, root, close);
  onMount?.(root, close);
  // foco sem rolar: a janela abre sempre mostrando o topo
  // (só campos de texto recebem o foco; senão a própria janela, sem anel de foco num botão qualquer)
  root.tabIndex = -1;
  setTimeout(() => (root.querySelector('[autofocus]') || root.querySelector('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea') || root).focus({ preventScroll: true }), 30);
  return { root, close };
}

/** Troca com desfoque: o texto antigo some desfocando e o novo aparece entrando em foco. */
export function swapText(el, text) {
  if (!el) return;
  if (document.documentElement.classList.contains('reduce-motion') || !el.animate) { el.textContent = text; return; }
  const out = el.animate([{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(4px)' }], { duration: 110, easing: 'ease-in', fill: 'forwards' });
  out.onfinish = () => {
    el.textContent = text;
    out.cancel();
    el.animate([{ opacity: 0, filter: 'blur(4px)', transform: 'scale(.96)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' });
  };
}

/** Exagero: um tremidinho curto quando algo foi recusado (senha/código errado). */
export function shake(el) {
  if (!el || document.documentElement.classList.contains('reduce-motion')) return;
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
  el.addEventListener('animationend', () => el.classList.remove('shake'), { once: true });
}

// html: true só com texto já escapado por quem chama
export function confirmDialog({ title = 'Tem certeza?', message = '', confirm = 'Confirmar', danger = false, emoji = '🤔', html = false } = {}) {
  return new Promise((resolve) => {
    let answered = false;
    const { close } = modal({
      size: 'sm',
      body: `<div class="unlock"><div style="font-size:2.6rem">${esc(emoji)}</div><h2>${esc(title)}</h2><p class="muted">${html ? message : esc(message)}</p></div>`,
      foot: `<button class="btn btn-soft" data-no>Cancelar</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-yes>${esc(confirm)}</button>`,
      onMount(root, closeFn) {
        root.querySelector('[data-no]').onclick = () => { answered = true; closeFn(); resolve(false); };
        root.querySelector('[data-yes]').onclick = () => { answered = true; closeFn(); resolve(true); };
        const obs = new MutationObserver(() => { if (!root.isConnected) { obs.disconnect(); if (!answered) resolve(false); } });
        obs.observe(document.body, { childList: true });
      },
    });
    void close;
  });
}

// ---------- comemoração (Patolino) ----------
// Antes era confete; agora o Patolino aparece na tela e faz a festa.
// Mantém o nome/assinatura antigos para todas as chamadas continuarem valendo.
// count: intensidade (≤30 curtinha, ≥100 festa grande com chuva de moedas) · say: frase do balão
export function confetti({ count = 140, say } = {}) {
  if (document.documentElement.classList.contains('reduce-motion')) return;
  import('./patoparty.js').then((m) => m.patoParty({ count, say })).catch(() => {});
}
export const celebrate = confetti;

/** "+2 pts" que sobe a partir de um elemento (ou do centro). */
export function pointsPop(text, anchor) {
  const el = document.createElement('div');
  el.className = 'points-pop';
  el.textContent = text;
  const r = anchor?.getBoundingClientRect?.();
  el.style.left = `${r ? r.left + r.width / 2 : innerWidth / 2}px`;
  el.style.top = `${r ? r.top - 10 : innerHeight * 0.6}px`;
  document.body.append(el);
  setTimeout(() => el.remove(), 1500);
}

export function celebrateUnlock(list) {
  confetti();
  const a = list[0];
  modal({
    size: 'sm',
    body: `<div class="unlock">
      <div class="medal">${esc(a.emoji)}</div>
      <span class="tag dark">Conquista desbloqueada!</span>
      <h2>${esc(a.title)}</h2>
      <p class="muted">${esc(a.desc)}</p>
      ${list.length > 1 ? `<p class="small">E mais ${list.length - 1}: ${list.slice(1).map((x) => esc(x.emoji + ' ' + x.title)).join(', ')}</p>` : ''}
    </div>`,
    foot: `<a class="btn btn-ghost" href="/app/placar">Ver medalhas</a><button class="btn btn-lime" data-close>Uhul! 🎉</button>`,
  });
}

export const emptyState = (emoji, title, text = '', action = '') =>
  `<div class="empty"><div class="e-emoji">${esc(emoji)}</div><b>${esc(title)}</b>${text ? `<p class="small">${esc(text)}</p>` : ''}${action}</div>`;

/** Contador animado de números (para KPIs). */
export function countUp(el, to, format) {
  const html = document.documentElement.classList;
  if (html.contains('reduce-motion') || html.contains('instant')) { el.textContent = format(to); el.dataset.v = to; return; }
  const from = Number(el.dataset.v || 0);
  el.dataset.v = to;
  const start = performance.now();
  const dur = 650;
  (function step(now) {
    const t = Math.min(1, (now - start) / dur);
    const e = 1 - Math.pow(1 - t, 3);
    el.textContent = format(Math.round(from + (to - from) * e));
    if (t < 1) requestAnimationFrame(step);
  })(start);
}

// ---------- sons curtinhos (Web Audio, sem arquivos) ----------
let audioCtx = null;
export const soundOn = () => { try { return localStorage.getItem('suemari:sound') !== 'off'; } catch { return true; } };
export function sound(kind) {
  if (!soundOn()) return;
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    const ctx = audioCtx;
    const t0 = ctx.currentTime;
    const tone = (freq, start, dur, type = 'sine', vol = 0.18, slideTo = null) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0 + start);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + start + dur);
      g.gain.setValueAtTime(0.0001, t0 + start);
      g.gain.exponentialRampToValueAtTime(vol, t0 + start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t0 + start);
      o.stop(t0 + start + dur + 0.02);
    };
    if (kind === 'coin') { tone(988, 0, 0.09, 'square', 0.08); tone(1319, 0.08, 0.32, 'square', 0.08); }
    else if (kind === 'quack') { tone(520, 0, 0.16, 'sawtooth', 0.09, 300); tone(480, 0.17, 0.14, 'sawtooth', 0.07, 280); }
    else if (kind === 'tada') { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.35, 'triangle', 0.13)); }
    else if (kind === 'pop') tone(660, 0, 0.08, 'sine', 0.12, 990);
    else if (kind === 'swoosh') tone(300, 0, 0.25, 'sine', 0.06, 900);
  } catch { /* sem áudio */ }
}

// Onda no botão: sai do ponto exato do toque (resposta visual imediata em qualquer .btn)
if (typeof document !== 'undefined' && !window.__btnRipple) {
  window.__btnRipple = true;
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest?.('.btn');
    if (!b || b.disabled || e.button > 0) return;
    const r = b.getBoundingClientRect();
    const d = Math.hypot(Math.max(e.clientX - r.left, r.right - e.clientX), Math.max(e.clientY - r.top, r.bottom - e.clientY)) * 2;
    const s = document.createElement('span');
    s.className = 'btn-ripple';
    s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    if (getComputedStyle(b).position === 'static') b.style.position = 'relative';
    if (getComputedStyle(b).overflow !== 'hidden') b.style.overflow = 'hidden';
    b.style.isolation = 'isolate';
    b.append(s);
    setTimeout(() => s.remove(), 600);
  }, { passive: true });
}
