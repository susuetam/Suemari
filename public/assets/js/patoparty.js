// Comemoração do Patolino: no lugar do confete, o pato do casal (com a roupa
// escolhida) entra na tela, faz festa, solta moedas/estrelas/corações e vai embora.
// Três entradas sorteadas: pulo de baixo, voo pela tela e espiadinha pela lateral.
import { sound } from './ui.js';
import { duckSvg } from './pet.js';
import { SPR } from './patoanim.js';

const COLORS = ['#c6f432', '#ff86b6', '#4cc9f0', '#ffd60a', '#9b5de5', '#ff9f43', '#06d6a0'];
// frases genéricas (verdadeiras em qualquer conquista); quem chama passa `say` quando há algo específico
const LINES = ['Quack! Mandou bem!', 'Uhul!', 'Que organização!', 'Isso aí!', 'Quack quack! 💚'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const rnd = (a, b) => a + Math.random() * (b - a);
const T = (s) => ({ transform: s });

let busy = false;
let lastKind = '';

async function outfit() {
  try {
    const [{ state }, { petState }] = await Promise.all([import('./store.js'), import('./fun.js')]);
    return petState(state).outfit;
  } catch {
    try { const { state } = await import('./store.js'); return state.fun?.pet?.outfit; } catch { return undefined; }
  }
}

/**
 * @param {object} o
 * @param {number} [o.count]  intensidade (compatível com o antigo confete): ≥100 = festa grande
 * @param {string} [o.say]    frase do balão (senão sorteia uma)
 * @param {'auto'|'pulo'|'voo'|'espiada'} [o.style]
 */
export async function patoParty({ count = 80, say, style = 'auto' } = {}) {
  if (document.documentElement.classList.contains('reduce-motion')) return;
  if (busy || document.hidden) return;
  busy = true;
  const big = count >= 100;
  const small = count <= 30;
  const kinds = ['pulo', 'voo', 'espiada'].filter((k) => k !== lastKind);
  const kind = style !== 'auto' ? style : pick(kinds);
  lastKind = kind;

  const W = innerWidth, H = innerHeight;
  const size = Math.round(Math.min(190, Math.max(130, W * 0.46)));
  const home = { x: W / 2, y: Math.min(H * 0.6, H - size - 110) }; // centro do pato parado

  const layer = document.createElement('div');
  layer.className = `pp-party pp-${kind}${big ? ' big' : ''}`;
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = `
    <div class="pp-glow" style="left:${home.x}px;top:${home.y}px"></div>
    <div class="pp-ring" style="left:${home.x}px;top:${home.y}px"></div>
    <div class="pp-fx"></div>
    <div class="pp-actor" style="width:${size}px;height:${size}px">
      <div class="pp-bubble">${(say || pick(LINES)).replace(/[<>&]/g, '')}</div>
      ${duckSvg('festa', await outfit(), { size, rig: true, season: false })}
    </div>`;
  document.body.append(layer);

  const actor = layer.querySelector('.pp-actor');
  const svg = actor.querySelector('svg.duck');
  const fx = layer.querySelector('.pp-fx');
  const q = (s) => svg.querySelector(s);
  const wl = q('.wing-l'), wr = q('.wing-r'), head = q('.duck-head'), body = q('.duck-body'), fl = q('.foot-l'), fr = q('.foot-r');
  svg.classList.add('acting');
  const anims = [];
  const run = (el, frames, dur, o = {}) => { if (!el?.animate) return null; const a = el.animate(frames, { duration: dur, easing: o.ease || 'ease-in-out', iterations: o.it || 1, delay: o.delay || 0, fill: o.fill || 'none', direction: o.dir || 'normal' }); anims.push(a); return a; };
  const timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  const face = (ex) => { if (ex) svg.dataset.ex = ex; else delete svg.dataset.ex; };
  const beak = (open) => svg.classList.toggle('beak-o', !!open);
  const quack = (d = 0) => later(d, () => { beak(true); sound('quack'); later(260, () => beak(false)); });
  const flap = (n = 6, speed = 120, delay = 0) => {
    run(wl, [T('rotate(0)'), T('rotate(48deg)'), T('rotate(0)')], speed * 2, { it: n, delay });
    run(wr, [T('rotate(0)'), T('rotate(-48deg)'), T('rotate(0)')], speed * 2, { it: n, delay });
  };
  const wave = (delay = 0) => run(wr, [T('rotate(0)'), T('rotate(-120deg)'), T('rotate(-95deg)'), T('rotate(-125deg)'), T('rotate(-95deg)'), T('rotate(0)')], 1100, { delay });
  const tap = (delay = 0) => { run(fl, [T('rotate(0)'), T('rotate(-20deg)'), T('rotate(0)')], 260, { it: 3, delay }); run(fr, [T('rotate(0)'), T('rotate(20deg)'), T('rotate(0)')], 260, { it: 3, delay: delay + 130 }); };
  const headBop = (delay = 0) => run(head, [T('rotate(0)'), T('rotate(-10deg)'), T('rotate(8deg)'), T('rotate(0)')], 700, { delay, it: 2 });
  const showBubble = (d) => later(d, () => layer.classList.add('talk'));
  const hideBubble = (d) => later(d, () => layer.classList.remove('talk'));
  const glow = (d) => later(d, () => layer.classList.add('lit'));

  // efeitos soltos (moedas, estrelas, corações…)
  const fly = (html, { from, to, sz = 20, dur = 900, delay = 0, spin = 0, s0 = 0.4, s1 = 1, ease = 'cubic-bezier(.2,.8,.3,1)', fade = true, hold = false }) => later(delay, () => {
    const el = document.createElement('i');
    el.className = 'pp-sp';
    el.style.width = el.style.height = `${sz}px`;
    el.innerHTML = html;
    fx.append(el);
    const A = `translate(${from[0] - sz / 2}px, ${from[1] - sz / 2}px) scale(${s0}) rotate(0deg)`;
    const B = `translate(${to[0] - sz / 2}px, ${to[1] - sz / 2}px) scale(${s1}) rotate(${spin}deg)`;
    const a = hold // aparece com mola, segura e some no fim
      ? el.animate([{ transform: A, opacity: 0 }, { transform: B, opacity: 1, offset: 0.3, easing: 'ease-out' }, { transform: B, opacity: 1, offset: 0.8 }, { transform: `${B} translateY(-12px)`, opacity: 0 }], { duration: dur, easing: 'linear', fill: 'forwards' })
      : el.animate([{ transform: A, opacity: 1 }, { transform: B, opacity: fade ? 0 : 1 }], { duration: dur, easing: ease, fill: 'forwards' });
    a.finished.then(() => el.remove(), () => el.remove());
  });
  const sprite = (i) => [() => SPR.coin(), () => SPR.star(pick(['#ffd60a', '#c6f432'])), () => SPR.heart(pick(['#ff4d7e', '#ff86b6'])), () => SPR.spark(pick(COLORS))][i % 4]();
  const burst = (n, at, d = 0, o = {}) => { for (let i = 0; i < n; i++) { const ang = (i / n) * Math.PI * 2 + rnd(-0.25, 0.25); const r = (o.r || 90) * rnd(0.7, 1.25); fly(o.mk ? o.mk(i) : sprite(i), { from: at, to: [at[0] + Math.cos(ang) * r, at[1] + Math.sin(ang) * r + (o.fall || 30)], sz: rnd(14, 24), dur: rnd(800, 1200), delay: d + rnd(0, 120), spin: rnd(-260, 260) }); } };
  const fountain = (n, at, d = 0) => { for (let i = 0; i < n; i++) { const x = at[0] + rnd(-W * 0.4, W * 0.4); fly(sprite(i), { from: at, to: [x, H + 40], sz: rnd(16, 26), dur: rnd(1300, 1900), delay: d + i * 35, spin: rnd(-400, 400), s0: 0.6, ease: 'cubic-bezier(.3,0,.7,1)', fade: false }); } };
  const coinRain = (n, d = 0) => { for (let i = 0; i < n; i++) fly(SPR.coin(), { from: [rnd(10, W - 10), -30], to: [rnd(10, W - 10), H + 30], sz: rnd(18, 28), dur: rnd(1400, 2100), delay: d + rnd(0, 900), spin: rnd(-540, 540), s0: 1, s1: 1, ease: 'cubic-bezier(.4,0,.8,.6)', fade: false }); };
  const word = (t, d) => fly(SPR.word(t, pick(['#c6f432', '#ffd60a', '#ff86b6'])), { from: [home.x, home.y - size * 0.9], to: [home.x, home.y - size * 1.45], sz: Math.min(240, W * 0.66), dur: 1700, delay: d, s0: 0.3, s1: 1.1, hold: true });
  const ring = (d) => later(d, () => { const r = layer.querySelector('.pp-ring'); r.classList.remove('go'); void r.offsetWidth; r.classList.add('go'); });

  // posição do ator: canto superior esquerdo a partir do centro
  const at = (x, y, extra = '') => `translate(${x - size / 2}px, ${y - size / 2}px) ${extra}`;
  const top = [home.x, home.y - size * 0.25];
  let total;

  if (kind === 'pulo') {
    // sobe de baixo da tela com mola, pula feliz e mergulha de volta
    face('happy');
    run(actor, [
      { transform: at(home.x, H + size, 'scale(.8,1.25)') },
      { transform: at(home.x, home.y - 60, 'scale(.9,1.12)'), offset: 0.55 },
      { transform: at(home.x, home.y + 8, 'scale(1.18,.84)'), offset: 0.8 },
      { transform: at(home.x, home.y, 'scale(1)') },
    ], 720, { ease: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' });
    glow(300); flap(4, 110, 150); quack(650); showBubble(700); burst(small ? 8 : 12, top, 650);
    later(1050, () => { face('star'); run(actor, [{ transform: at(home.x, home.y) }, { transform: at(home.x, home.y - 70, 'rotate(-8deg)') }, { transform: at(home.x, home.y) }, { transform: at(home.x, home.y - 45, 'rotate(8deg)') }, { transform: at(home.x, home.y) }], 900, { ease: 'ease-in-out', fill: 'forwards' }); flap(4, 110); tap(); ring(0); sound('coin'); });
    if (!small) later(1300, () => fountain(big ? 26 : 14, top));
    if (big) { word('UHUL!', 1100); coinRain(22, 1300); later(1200, () => sound('tada')); }
    wave(2050); headBop(2050);
    total = small ? 2700 : 3300;
    hideBubble(total - 450);
    later(total - 420, () => { face('wide'); run(actor, [{ transform: at(home.x, home.y) }, { transform: at(home.x, home.y - 30, 'scale(1.05,.95)') }, { transform: at(home.x, H + size, 'scale(.85,1.2)') }], 420, { ease: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' }); sound('swoosh'); });
  } else if (kind === 'voo') {
    // atravessa voando, dá um looping, pousa, comemora e sai voando pro outro lado
    face('happy');
    const start = [-size, home.y - H * 0.25];
    run(actor, [
      { transform: at(start[0], start[1], 'rotate(18deg)') },
      { transform: at(W * 0.3, home.y - H * 0.3, 'rotate(-6deg)'), offset: 0.35 },
      { transform: at(W * 0.6, home.y - H * 0.18, 'rotate(-200deg) scale(.9)'), offset: 0.6 },
      { transform: at(home.x, home.y - 40, 'rotate(-360deg)'), offset: 0.85 },
      { transform: at(home.x, home.y, 'rotate(-360deg) scale(1.1,.9)'), offset: 0.93 },
      { transform: at(home.x, home.y, 'rotate(-360deg)') },
    ], 1300, { ease: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' });
    flap(10, 70);
    sound('swoosh');
    for (let i = 0; i < 8; i++) later(i * 110, () => { const p = actor.getBoundingClientRect(); fly(SPR.spark(pick(COLORS)), { from: [p.left + p.width / 2, p.top + p.height / 2], to: [p.left + p.width / 2 + rnd(-20, 20), p.top + p.height / 2 + rnd(20, 50)], sz: 14, dur: 700 }); });
    glow(900); later(1250, () => { face('star'); ring(0); sound('coin'); }); quack(1300); showBubble(1350); burst(small ? 8 : 14, top, 1250);
    tap(1400); wave(1500); headBop(1600);
    if (!small) later(1700, () => fountain(big ? 24 : 12, top));
    if (big) { word('UHUL!', 1500); coinRain(22, 1700); later(1600, () => sound('tada')); }
    total = small ? 3100 : 3600;
    hideBubble(total - 650);
    later(total - 620, () => { face('happy'); flap(8, 70); sound('swoosh'); run(actor, [{ transform: at(home.x, home.y) }, { transform: at(home.x + 20, home.y + 14, 'scale(1.1,.88)'), offset: 0.15 }, { transform: at(W + size, home.y - H * 0.35, 'rotate(-18deg) scale(.85)') }], 620, { ease: 'cubic-bezier(.5,0,.7,1)', fill: 'forwards' }); });
  } else {
    // espiadinha pela lateral: olha, se esconde, pula pra fora e faz a festa
    const edge = W + size * 0.12;
    face('wide');
    run(actor, [
      { transform: at(edge + size * 0.5, home.y, 'rotate(-28deg)') },
      { transform: at(edge - size * 0.02, home.y, 'rotate(-28deg)'), offset: 0.3 },
      { transform: at(edge - size * 0.02, home.y, 'rotate(-22deg)'), offset: 0.5 },
      { transform: at(edge + size * 0.5, home.y, 'rotate(-28deg)'), offset: 0.7 },
      { transform: at(edge + size * 0.5, home.y, 'rotate(-28deg)') },
    ], 1000, { fill: 'forwards' });
    later(300, () => face('wink'));
    quack(330);
    later(1000, () => {
      face('happy');
      run(actor, [
        { transform: at(edge + size * 0.4, home.y + 30, 'rotate(-30deg)') },
        { transform: at(W * 0.72, home.y - 120, 'rotate(-200deg)'), offset: 0.45 },
        { transform: at(home.x, home.y + 6, 'rotate(-360deg) scale(1.16,.86)'), offset: 0.85 },
        { transform: at(home.x, home.y, 'rotate(-360deg)') },
      ], 800, { ease: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' });
      flap(5, 80); sound('swoosh');
    });
    glow(1500);
    later(1800, () => { face('star'); ring(0); sound('coin'); }); quack(1850); showBubble(1850); burst(small ? 8 : 14, top, 1800);
    tap(1900); headBop(2000); wave(2200);
    if (!small) later(2100, () => fountain(big ? 24 : 12, top));
    if (big) { word('UHUL!', 1950); coinRain(22, 2100); later(2000, () => sound('tada')); }
    later(2500, () => face('love'));
    total = small ? 3500 : 4000;
    hideBubble(total - 550);
    later(total - 520, () => { face('happy'); run(actor, [{ transform: at(home.x, home.y) }, { transform: at(home.x - 10, home.y, 'scale(1.1,.9)'), offset: 0.2 }, { transform: at(edge + size, home.y - 40, 'rotate(25deg)') }], 520, { ease: 'cubic-bezier(.5,0,.7,1)', fill: 'forwards' }); sound('swoosh'); });
  }

  later(total - 350, () => layer.classList.remove('lit'));
  const end = () => { timers.forEach(clearTimeout); anims.forEach((a) => a.cancel?.()); layer.remove(); busy = false; };
  later(total + 450, end);
  // sumiu da tela (troca de página / app em segundo plano): limpa na hora
  const vis = () => { if (document.hidden) { document.removeEventListener('visibilitychange', vis); end(); } };
  document.addEventListener('visibilitychange', vis);
}
