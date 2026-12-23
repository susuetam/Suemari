// Página inicial: tudo acompanha a rolagem (avança ao descer, volta ao subir), como num vídeo.
// Cada elemento recebe um número de 0 a 1 (--r, --p, --q, --k) e o CSS desenha o estado.
(function () {
  const root = document.documentElement;
  // segue a preferência do site (motion.js põe .reduce-motion; padrão: animações ligadas)
  const reduce = root.classList.contains('reduce-motion');
  root.classList.add('lp-js');
  if (reduce) root.classList.add('lp-still');
  // crédito do rodapé: o marca-texto se desenha quando o nome entra na tela
  document.querySelectorAll('.dev-name').forEach((el) => {
    if (reduce || !('IntersectionObserver' in window)) return el.classList.add('on');
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { el.classList.add('on'); io.disconnect(); } }, { threshold: 0.6 });
    io.observe(el);
  });
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  // títulos: cada palavra vira um pedaço com seu número (o CSS acende uma depois da outra)
  document.querySelectorAll('[data-split]').forEach((h) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.nodeValue.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(part); return; }
            const w = document.createElement('span');
            w.className = 'w'; w.style.setProperty('--i', i++); w.textContent = part;
            frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(h);
    h.style.setProperty('--n', i);
  });

  const hero = document.querySelector('.lp-hero');
  const heroTitle = hero?.querySelector('[data-split]');
  const splits = [...document.querySelectorAll('[data-split]')].filter((h) => h !== heroTitle);
  const rises = [...document.querySelectorAll('[data-rise]')];
  const scenes = [...document.querySelectorAll('[data-scroll]')];
  const bgSecs = [...document.querySelectorAll('[data-bg]')];
  const bg = document.querySelector('.lp-bg');
  const nav = document.querySelector('[data-nav]');
  const story = document.querySelector('.lp-story');
  const slides = story ? [...story.querySelectorAll('.st')] : [];
  const dots = story ? [...story.querySelectorAll('.st-dots i')] : [];
  const count = story?.querySelector('[data-step-count]');
  const icons = [...document.querySelectorAll('.hero-float .fl')].map((f) => f.innerHTML);
  let step = 0;

  // abertura do topo: o título acende sozinho ao carregar (o resto entra em seguida)
  if (heroTitle) {
    if (reduce) heroTitle.style.setProperty('--r', 1);
    else {
      const t0 = performance.now();
      const run = (t) => { const k = clamp((t - t0 - 150) / 1300); heroTitle.style.setProperty('--r', ease(k).toFixed(3)); if (k < 1) requestAnimationFrame(run); };
      requestAnimationFrame(run);
    }
  }
  requestAnimationFrame(() => hero?.classList.add('in'));

  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const cols = bgSecs.map((s) => hex(s.dataset.bg));
  // paleta do fundo vivo (velaris.js) para cada cor de cena: [fundo, 4 cores, vinheta, brilho]
  const VEL = {
    '#f5f6f0': ['#f5f6f0', ['#e4f2b4', '#d2f25c', '#f5f6f0', '#eaf6c2'], 0, 0],
    '#c6f432': ['#c6f432', ['#d9fb6b', '#a8dc12', '#e6fd9a', '#b4e81f'], 0, 0.15],
    '#111110': ['#111110', ['#5f8a00', '#c6f432', '#2f4a00', '#111110'], 1, 1],
  };
  const unit = (h) => hex(h).map((v) => v / 255);
  const velOf = (s) => {
    const p = VEL[(s.dataset.bg || '').toLowerCase()] || VEL['#111110'];
    return { bg: unit(p[0]), colors: p[1].flatMap(unit), vig: p[2], glow: p[3] };
  };
  const vels = bgSecs.map(velOf);
  const lerpArr = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const sendVel = (a, b, t) => {
    if (!bg) return;
    const st = b ? { bg: lerpArr(a.bg, b.bg, t), colors: lerpArr(a.colors, b.colors, t), vig: a.vig + (b.vig - a.vig) * t, glow: a.glow + (b.glow - a.glow) * t } : a;
    bg.dispatchEvent(new CustomEvent('velaris:state', { detail: st }));
  };

  function burst() {
    const box = story?.querySelector('[data-burst]');
    if (!box || reduce) return;
    for (let k = 0; k < 7; k++) {
      const s = document.createElement('span');
      const a = (Math.PI * 2 * k) / 7 + Math.random() * 0.6;
      const d = 150 + Math.random() * 110;
      s.className = 'bi';
      s.style.cssText = `--bx:${Math.cos(a) * d}px;--by:${Math.sin(a) * d}px;--br:${(Math.random() * 60 - 30).toFixed(0)}deg;animation-delay:${k * 25}ms`;
      s.innerHTML = icons[(k + step * 2) % icons.length] || '';
      box.append(s);
      setTimeout(() => s.remove(), 1300);
    }
  }
  function setStep(n) {
    if (n === step) return;
    step = n;
    slides.forEach((s, k) => s.classList.toggle('on', k === n));
    dots.forEach((d, k) => d.classList.toggle('on', k === n));
    if (count) count.textContent = n + 1;
    story.style.setProperty('--step', n);
    story.dataset.step = n;
    burst();
  }

  let ticking = false;
  let lastY = scrollY;
  const footEl = document.querySelector('.lp-foot');
  nav?.addEventListener('focusin', () => nav.classList.remove('nav-hide'));
  function update() {
    ticking = false;
    const vh = innerHeight;
    nav?.classList.toggle('scrolled', scrollY > 12);
    if (nav) {
      const dy = scrollY - lastY;
      if (scrollY > 160 && dy > 4) nav.classList.add('nav-hide');
      else if (dy < -4 || scrollY <= 160) nav.classList.remove('nav-hide');
      if (Math.abs(dy) > 4 || scrollY <= 160) lastY = scrollY;
    }
    if (footEl && footEl.getBoundingClientRect().top < vh * 0.8) footEl.classList.add('in');

    // fundo da página: mistura a cor de uma cena com a da próxima conforme ela chega
    if (bg && bgSecs.length) {
      let cur = 0;
      bgSecs.forEach((s, i) => { if (s.getBoundingClientRect().top <= vh * 0.5) cur = i; });
      let c = cols[cur];
      const next = bgSecs[cur + 1];
      if (next) {
        const t = clamp((vh * 0.8 - next.getBoundingClientRect().top) / (vh * 0.4));
        c = mix(cols[cur], cols[cur + 1], t);
        sendVel(vels[cur], vels[cur + 1], t);
        root.dataset.lpTone = (t > 0.5 ? cols[cur + 1] : cols[cur]).reduce((a, v) => a + v, 0) < 200 ? 'dark' : 'light';
      } else {
        root.dataset.lpTone = cols[cur].reduce((a, v) => a + v, 0) < 200 ? 'dark' : 'light';
        sendVel(vels[cur]);
      }
      bg.style.backgroundColor = `rgb(${c.join(',')})`;
    }

    // elementos que sobem, ganham nitidez e aparecem junto com a rolagem
    for (const el of rises) {
      const top = el.getBoundingClientRect().top;
      const r = reduce ? 1 : ease(clamp((vh - top) / (vh * 0.42)));
      el.style.setProperty('--r', r.toFixed(3));
      el.classList.toggle('on', r > 0.6);
    }
    // títulos: palavra por palavra conforme entram
    for (const h of splits) {
      const top = h.getBoundingClientRect().top;
      h.style.setProperty('--r', reduce ? 1 : clamp((vh * 0.98 - top) / (vh * 0.48)).toFixed(3));
    }
    // cenas
    for (const el of scenes) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) continue;
      const kind = el.dataset.scroll;
      let p;
      if (kind === 'story') p = clamp(-r.top / Math.max(1, r.height - vh));
      else if (kind === 'hero') p = clamp(-r.top / Math.max(1, r.height * 0.8));
      else p = clamp((vh - r.top) / (vh + r.height));
      const raw = p; // posição real da rolagem
      if (reduce) p = kind === 'hero' ? 0 : 1;
      el.style.setProperty('--p', p.toFixed(4));
      const q = reduce ? 1 : ease(clamp((vh * 0.92 - r.top) / (vh * 0.62)));
      el.style.setProperty('--q', q.toFixed(4));
      if (kind === 'pato') el.style.setProperty('--k', reduce ? 1 : ease(clamp((vh * 0.95 - r.top) / (vh * 0.6))).toFixed(4));
      if (kind === 'foot') el.style.setProperty('--k', reduce ? 1 : clamp((vh - r.top) / (vh * 0.9)).toFixed(4));
      if (kind === 'steps') el.style.setProperty('--k', reduce ? 1 : clamp((vh * 0.8 - r.top) / (vh * 0.55)).toFixed(4));
      if (kind === 'story') setStep(Math.min(slides.length - 1, Math.floor(raw * slides.length * 0.999)));
    }
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  update();

  // "Ver como é" e links do menu: o conteúdo dissolve subindo, a página pula e a seção chega de baixo.
  // O transform em main não afeta a história presa (sticky) e não há nada fixed lá dentro; sai ao terminar.
  if (!reduce && 'animate' in root) {
    const SECTIONS = ['#historia', '#tudo', '#jogo'];
    const parts = [...document.querySelectorAll('.lp > main, .lp > footer')];
    let busy = false;
    const animate = (frames, opts) => parts.map((el) => el.animate(frames, opts));
    const finished = (anims) => Promise.all(anims.map((a) => a.finished));
    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const hash = e.target.closest?.('a[href]')?.getAttribute('href');
      const target = SECTIONS.includes(hash) && document.querySelector(hash);
      if (!target) return;
      e.preventDefault();
      if (busy) return;
      busy = true;
      let anims = [];
      const jump = () => {
        target.scrollIntoView({ behavior: 'instant', block: 'start' });
        if (location.hash !== hash) history.pushState(null, '', hash);
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      };
      let jumped = false;
      const out = anims = animate([{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-18px)' }], { duration: 280, easing: 'ease-in', fill: 'forwards' });
      finished(out).then(() => {
        out.forEach((a) => a.cancel()); // sai antes de medir: o pulo não herda o deslocamento (nada é pintado no meio)
        jump();
        jumped = true;
        anims = animate([{ opacity: 0, transform: 'translateY(36px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)' });
        return finished(anims);
      }).catch(() => { if (!jumped) jump(); }).finally(() => {
        anims.forEach((a) => a.cancel());
        busy = false;
        onScroll(); // recalcula o que foi medido com o conteúdo deslocado
      });
    });
  }

  // no computador, os ícones do topo seguem o mouse de leve
  if (hero && !reduce && matchMedia('(pointer: fine)').matches) {
    hero.addEventListener('pointermove', (e) => {
      hero.style.setProperty('--mx', ((e.clientX / innerWidth) - 0.5).toFixed(3));
      hero.style.setProperty('--my', ((e.clientY / innerHeight) - 0.5).toFixed(3));
    });
  }

  // cards do fechamento inclinam de leve com o mouse
  if (!reduce && matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.fc').forEach((c) => {
      let raf = 0;
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => { c.style.setProperty('--tx', `${(px * 8).toFixed(2)}deg`); c.style.setProperty('--ty', `${(-py * 8).toFixed(2)}deg`); });
      });
      c.addEventListener('pointerleave', () => {
        cancelAnimationFrame(raf);
        c.style.setProperty('--tx', '0deg'); c.style.setProperty('--ty', '0deg');
      });
    });
  }

  // bento: tilt 3D nos cards, só com mouse (rotate/scale individuais não brigam com o transform de entrada)
  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const MAX = 7; // graus
    document.querySelectorAll('.bento .bx').forEach((el) => {
      let raf = 0, ev = null;
      const apply = () => {
        raf = 0;
        const r = el.getBoundingClientRect();
        const px = (ev.clientX - r.left) / r.width, py = (ev.clientY - r.top) / r.height; // 0..1
        const ax = (0.5 - py) * 2 * MAX, ay = (px - 0.5) * 2 * MAX; // em torno de X e de Y
        const ang = Math.hypot(ax, ay);
        el.style.rotate = ang < 0.01 ? 'none' : `${(ax / ang).toFixed(3)} ${(ay / ang).toFixed(3)} 0 ${ang.toFixed(2)}deg`;
        el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      };
      el.addEventListener('pointerenter', () => el.classList.add('tilting'));
      el.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; ev = e; if (!raf) raf = requestAnimationFrame(apply); });
      el.addEventListener('pointerleave', () => {
        el.classList.remove('tilting');
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        el.style.rotate = ''; // volta ao repouso pela transition
      });
    });
  }
})();

// Na demonstração pública, troca os nomes do casal pelos nomes fictícios.
fetch('/api/auth/demo-info').then((r) => (r.ok ? r.json() : null)).then((d) => {
  if (!d || !d.demo) return;
  document.querySelectorAll('[data-n]').forEach((el) => { const u = d.users[Number(el.dataset.n)]; if (u) el.textContent = u.name; });
}).catch(() => {});

// Seções Solo e Casal: chat do Patolino com respostas em mini-telas do app.
(function () {
  const h = (tag, cls, ...kids) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    kids.forEach((k) => { if (k != null) el.append(k); });
    return el;
  };
  const t = (tag, cls, text) => h(tag, cls, text);
  const bar = (w, cls) => { const i = h('i', cls); i.style.setProperty('--w', w + '%'); return h('span', 'br', i); };
  const row = (l, v) => h('div', 'rl', h('span', '', l), t('b', '', v));
  const av = (letter, cls) => t('span', 'dchat-av ' + cls, letter);
  const note = (a, b) => h('div', 'note', t('b', '', a), t('small', '', b));

  const svg = (s) => { const e = h('span', 'ic'); e.innerHTML = s; return e; };
  const FLAME = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 3-6 1 1 1 2 2 2 1-2 1-5 1-8z" fill="#c6f432" stroke="#c6f432" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  const HEART = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.800-8 11-8 11z" fill="#0b0b0b" stroke="#0b0b0b" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  const UP = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 19V6m0 0-6 6m6-6 6 6" fill="none" stroke="#c6f432" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // enfeites ao redor do celular (só em telas largas): s = lado, y = altura, o = quanto entra atrás do celular, r = giro
  const dd = (cls, kids, s, y, o, r) => { const d = h('div', 'dd ' + cls, ...kids); d.dataset.s = s; d.style.setProperty('--y', y); d.style.setProperty('--o', o); d.style.setProperty('--r', r + 'deg'); return d; };
  const ring = (pc, label) => { const i = h('i', '', t('b', '', pc + '%')); i.style.setProperty('--pc', pc); return h('div', 'ringmini', i, t('small', '', label)); };

  const DATA = {
    casal: {
      sub: 'online para vocês dois',
      avs: [['S', 'lime'], ['M', 'ink']],
      hi: 'Quack! No modo Casal vocês dividem as contas, deixam recado no mural e disputam o placar.',
      deco: () => [
        dd('heart', [svg(HEART)], 'l', '5%', '-.8rem', -10),
        dd('score', [av('S', 'lime'), t('b', '', '186'), t('i', '', '×'), t('b', '', '212'), av('M', 'ink')], 'l', '40%', '.2rem', 3),
        dd('note', [t('b', '', 'Eu lavo a louça'), t('small', '', 'Sue · ontem')], 'l', '73%', '-.4rem', -6),
        dd('ticket', [t('small', '', 'Duelo do iFood'), t('b', '', 'vale 30 pontos')], 'r', '10%', '-.6rem', 5),
        dd('typing', [t('small', '', 'Mari está digitando'), h('span', 'dchat-dots', h('i'), h('i'), h('i'))], 'r', '42%', '.2rem', -3),
        dd('coin split', [t('small', '', 'aluguel ÷ 2'), t('b', '', 'R$ 1.100')], 'r', '72%', '-1rem', 6),
      ],
      strip: () => [
        h('div', 'sb', note('Paguei a luz!', 'Mural · Mari')),
        h('div', 'sb', t('small', '', 'Placar'), t('b', '', '186 × 212')),
      ],
      qa: [
        ['Quem está na frente?', () => [t('small', '', 'Placar de dezembro'), h('div', '', row('Sue', '186'), bar(88, 'lime')), h('div', '', row('Mari', '212'), bar(100)), t('p', '', 'Faltam 26 pontos para a Sue virar. Um duelo do iFood resolve.')]],
        ['Quanto cada um paga de aluguel?', () => [t('small', '', 'Aluguel dividido · R$ 2.200'), h('div', 'split2', av('S', 'lime'), t('b', '', 'R$ 1.100'), h('span', 'sp'), t('b', '', 'R$ 1.100'), av('M', 'ink')), bar(50), t('p', '', 'Cada um paga metade. Dá para mudar a divisão.')]],
        ['O que vence esta semana?', () => [t('small', '', 'Vence esta semana'), row('Internet · amanhã', 'R$ 119'), row('Aluguel · dia 10', 'R$ 2.200'), t('p', '', 'Pagou em dia, ganhou +5 pts.')]],
        ['Tem recado no mural?', () => [note('Paguei a luz!', 'Mari · agora'), t('p', '', 'É só deixar um recado que o outro vê na hora.')]],
      ],
    },
    solo: {
      sub: 'só para você',
      avs: [['V', 'lime']],
      hi: 'Quack! No modo Solo tudo é seu: contas, metas e cofrinhos. Só você vê.',
      deco: () => [
        dd('coin', [t('b', '', 'R$')], 'l', '6%', '-1.2rem', -12),
        dd('pill streak', [svg(FLAME), t('b', '', '12 dias seguidos')], 'l', '44%', '.4rem', 4),
        dd('note', [t('b', '', 'Pagou em dia!'), t('small', '', '+5 pontos')], 'l', '74%', '-.4rem', -5),
        dd('card', [ring(72, 'Meta de dezembro')], 'r', '12%', '-.6rem', 5),
        dd('receipt', [t('small', '', 'Mercado'), t('b', '', 'R$ 84,90'), t('small', '', 'Pix · hoje')], 'r', '42%', '.2rem', -4),
        dd('pill save', [svg(UP), t('b', '', 'Cofrinho +R$ 50')], 'r', '76%', '-1rem', 3),
      ],
      strip: () => [
        h('div', 'sb grow', t('small', '', 'Cofrinho da viagem'), t('b', '', 'R$ 1.350'), bar(68)),
        h('div', 'sb', t('small', '', 'Ofensiva'), t('b', '', '12 dias')),
      ],
      qa: [
        ['Quanto sobrou do mês?', () => [t('small', '', 'Dezembro'), h('div', '', row('Receitas', 'R$ 14.008'), bar(100)), h('div', '', row('Gastos', 'R$ 7.090'), bar(51, 'yel')), t('p', '', 'Sobraram R$ 6.918. Que tal mandar uma parte para o cofrinho?')]],
        ['Quando fecha minha fatura?', () => [t('small', '', 'Fatura do cartão'), t('span', 'big', 'R$ 480'), h('div', '', row('Limite usado', '12%'), bar(12)), t('p', '', 'Fecha amanhã. Sobram R$ 3.520 de limite.')]],
        ['Como está minha meta?', () => { const r = h('div', 'ring', h('i', '', t('b', '', '72%')), h('div', '', t('small', '', 'Meta de dezembro'), t('p', '', 'Faltam R$ 380 para fechar o mês no azul.'))); r.firstChild.style.setProperty('--pc', 72); return [r]; }],
        ['Qual minha ofensiva?', () => [t('small', '', 'Ofensiva'), t('span', 'big', '12 dias'), t('p', '', 'Você lançou gastos 12 dias seguidos. Continue assim.')]],
      ],
    },
  };
  const still = () => document.documentElement.classList.contains('reduce-motion');

  function initDuoChat(sec) {
    const mode = sec.dataset.chat;
    const D = DATA[mode];
    const body = sec.querySelector('.dchat-body');
    const chipsEl = sec.querySelector('.dchat-chips');
    const wrap = sec.querySelector('.duo-chat');
    const panel = sec.querySelector('.dchat-panel');
    if (!wrap || !panel) return;
    const isl = h('div', 'dchat-isl', h('i'), h('i'), h('i'));
    isl.setAttribute('aria-hidden', 'true');
    panel.prepend(isl);
    const glare = h('div', 'dchat-glare');
    glare.setAttribute('aria-hidden', 'true');
    panel.append(glare);
    if (!D || !body || !chipsEl) return;
    sec.querySelector('.dchat-sub').textContent = D.sub;
    sec.querySelector('.dchat-avs').replaceChildren(...D.avs.map(([l, c]) => av(l, c)));
    sec.querySelector('.dchat-strip').replaceChildren(...D.strip());
    const deco = h('div', 'dchat-deco', ...D.deco());
    deco.setAttribute('aria-hidden', 'true');
    const pre = 'IntersectionObserver' in window && !still();
    if (pre) deco.classList.add('pre');
    sec.querySelector('.duo-chat').prepend(deco);
    const ringI = deco.querySelector('.ringmini > i');
    const ringLab = ringI && ringI.firstChild;
    const ringTo = ringI ? Number(ringI.style.getPropertyValue('--pc')) : 0;
    const fillRing = () => {
      const t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / 1400);
        const v = Math.round(ringTo * (1 - Math.pow(1 - k, 3)));
        ringI.style.setProperty('--pc', v);
        ringLab.textContent = v + '%';
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    let busy = false, interacted = false, gen = 0;
    const down = () => { body.scrollTop = body.scrollHeight; };
    const bubble = (who, text) => { const d = h('div', 'dchat-msg ' + who); if (text) d.textContent = text; body.append(d); down(); return d; };
    const reset = () => {
      panel.classList.remove('typing');
      gen++; busy = false;
      body.replaceChildren();
      bubble('bot', D.hi);
      chipsEl.replaceChildren();
      D.qa.forEach(([q, make]) => {
        const b = h('button'); b.type = 'button'; b.textContent = q;
        b.addEventListener('click', () => ask(b, q, make));
        chipsEl.append(b);
      });
    };
    function ask(chip, q, make) {
      if (busy || chip.getAttribute('aria-disabled') === 'true') return;
      busy = true; interacted = true;
      chip.setAttribute('aria-disabled', 'true');
      bubble('me', q);
      const mine = gen;
      const typing = bubble('bot');
      panel.classList.add('typing');
      const dots = h('span', 'dchat-dots', h('i'), h('i'), h('i'));
      dots.setAttribute('aria-label', 'digitando');
      typing.append(dots);
      const done = () => {
        panel.classList.remove('typing');
        if (mine !== gen) return;
        typing.remove();
        body.append(h('div', 'rc', ...make()));
        down();
        busy = false;
        if ([...chipsEl.children].every((c) => c.getAttribute('aria-disabled') === 'true')) {
          const r = h('button'); r.type = 'button'; r.textContent = 'Recomeçar';
          r.addEventListener('click', reset);
          chipsEl.append(r);
        }
      };
      if (still()) done(); else setTimeout(done, 700);
    }
    reset();
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        deco.classList.remove('pre');
        if (ringI && !still()) setTimeout(fillRing, 700);
        setTimeout(() => { if (!interacted) chipsEl.querySelector('button')?.click(); }, 1200);
      }, { threshold: 0.5 });
      io.observe(sec);
    }
    // enfeites: pausam fora da tela; o anel da meta enche de novo a cada 8 s; o aparelho acompanha o mouse
    if ('IntersectionObserver' in window) {
      const tiltOn = window.matchMedia('(min-width: 980px) and (hover: hover)').matches && !still();
      let tx = 0, ty = 0, cx = 0, cy = 0, live = false, idleT = 0, raf = 0, shown = false;
      const clamp = (v) => Math.max(-1, Math.min(1, v));
      const frame = (now) => {
        if (!shown) { raf = 0; return; }
        if (!live) { tx = Math.sin(now / 1800) * 5; ty = Math.cos(now / 2300) * 2.5; }
        cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
        wrap.style.transform = 'perspective(1000px) rotateY(' + cx.toFixed(2) + 'deg) rotateX(' + cy.toFixed(2) + 'deg)';
        panel.style.setProperty('--gx', (cx * 8).toFixed(1) + '%');
        raf = requestAnimationFrame(frame);
      };
      if (tiltOn) {
        sec.addEventListener('pointermove', (e) => {
          const r = wrap.getBoundingClientRect();
          tx = clamp((e.clientX - (r.left + r.width / 2)) / (innerWidth / 2)) * 9;
          ty = -clamp((e.clientY - (r.top + r.height / 2)) / (innerHeight / 2)) * 6;
          live = true; clearTimeout(idleT); idleT = setTimeout(() => { live = false; }, 2500);
        });
        sec.addEventListener('pointerleave', () => { live = false; });
      }
      new IntersectionObserver((es) => {
        shown = es.some((e) => e.isIntersecting);
        deco.classList.toggle('off', !shown);
        if (tiltOn && shown && !raf) raf = requestAnimationFrame(frame);
      }, { threshold: 0.1 }).observe(sec);
      if (ringI && !still()) setInterval(() => {
        if (!deco.classList.contains('pre') && !deco.classList.contains('off')) fillRing();
      }, 8000);
    }
  }
  document.querySelectorAll('[data-chat]').forEach(initDuoChat);
})();

// Celulares da landing (hero, história, jogo): inclinam com o mouse com reflexo de vidro; a ilha dinâmica mostra avisos.
(function () {
  if (!('IntersectionObserver' in window)) return;
  const still = () => document.documentElement.classList.contains('reduce-motion') || document.documentElement.classList.contains('lp-still');
  const tiltOn = window.matchMedia('(min-width: 980px) and (hover: hover)').matches && !still();
  const clamp = (v) => Math.max(-1, Math.min(1, v));
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const PHONES = [
    { sel: '.hero-phone .phone', msgs: ['Luz vence amanhã'], every: true },
    { sel: '.story-phone .phone', msgs: ['Lançando gasto…', 'Luz vence amanhã', 'Mari +5 pontos'], every: false },
    { sel: '.lp-game .phone', msgs: ['+2 pontos'], every: true },
  ];
  PHONES.forEach(({ sel, msgs, every }) => {
    const phone = document.querySelector(sel);
    if (!phone) return;
    const sec = phone.closest('section') || document.body;
    const glare = mk('div', 'ph-glare');
    glare.setAttribute('aria-hidden', 'true');
    phone.append(glare);
    const notch = phone.querySelector('.ph-notch');
    let msg = null, hideT = 0, shown = false, raf = 0;
    if (notch) { msg = mk('span'); notch.append(mk('i'), msg); }
    const show = (i, ms) => {
      if (!notch || !shown || still()) return;
      msg.textContent = msgs[Math.min(i, msgs.length - 1)];
      notch.style.setProperty('--iw', Math.min(190, Math.round(56 + msg.textContent.length * 7.2)) + 'px');
      notch.classList.add('live');
      clearTimeout(hideT);
      hideT = setTimeout(() => notch.classList.remove('live'), ms);
    };
    let tx = 0, ty = 0, cx = 0, cy = 0, live = false, idleT = 0;
    const frame = (now) => {
      if (!shown) { raf = 0; return; }
      if (!live) { tx = Math.sin(now / 1800) * 4; ty = Math.cos(now / 2300) * 2; }
      cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
      phone.style.setProperty('--ry', cx.toFixed(2) + 'deg');
      phone.style.setProperty('--rx', cy.toFixed(2) + 'deg');
      phone.style.setProperty('--gp', (50 - cx * 3.3).toFixed(1) + '%');
      raf = requestAnimationFrame(frame);
    };
    if (tiltOn) {
      sec.addEventListener('pointermove', (e) => {
        const r = phone.getBoundingClientRect();
        tx = clamp((e.clientX - (r.left + r.width / 2)) / (innerWidth / 2)) * 9;
        ty = -clamp((e.clientY - (r.top + r.height / 2)) / (innerHeight / 2)) * 6;
        live = true; clearTimeout(idleT); idleT = setTimeout(() => { live = false; }, 2500);
      });
      sec.addEventListener('pointerleave', () => { live = false; });
    }
    let first = true;
    new IntersectionObserver((es) => {
      shown = es.some((e) => e.isIntersecting);
      if (tiltOn && shown && !raf) raf = requestAnimationFrame(frame);
      if (shown && first) { first = false; setTimeout(() => show(0, 2400), 1200); }
    }, { threshold: 0.2 }).observe(phone);
    if (every) setInterval(() => { if (shown && notch && !notch.classList.contains('live')) show(0, 2400); }, 7000);
    else {
      // história: a ilha acompanha o passo atual da rolagem
      const slides = document.querySelector('.st-slides');
      if (slides) {
        let last = -1;
        const idx = () => [...slides.querySelectorAll('.st')].findIndex((s) => s.classList.contains('on'));
        new MutationObserver(() => { const i = idx(); if (i !== last && i >= 0) { last = i; show(i, 2400); } })
          .observe(slides, { attributes: true, attributeFilter: ['class'], subtree: true });
      }
    }
  });
})();
