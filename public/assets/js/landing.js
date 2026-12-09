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

// Seção "Sozinho ou a dois": mini-chat com o Patolino (Solo/Casal).
(function () {
  const body = document.getElementById('dchat-body');
  const chipsEl = document.getElementById('dchat-chips');
  const modes = document.querySelector('.duo-modes');
  if (!body || !chipsEl || !modes) return;
  const DATA = {
    casal: {
      hi: 'Quack! No modo Casal vocês dividem as contas, deixam recado no mural e disputam o placar.',
      qa: [
        ['Quem está na frente?', 'A Mari, com 212 pontos contra 186 da Sue. Faltam 26 para a Sue virar.'],
        ['Quanto cada um paga de aluguel?', 'R$ 1.100 para cada um, dividido ao meio.'],
        ['O que vence esta semana?', 'A internet, amanhã, e o aluguel, no dia 10.'],
      ],
    },
    solo: {
      hi: 'Quack! No modo Solo tudo é seu: contas, metas e cofrinhos. Só você vê.',
      qa: [
        ['Quanto sobrou do mês?', 'Sobraram R$ 6.918. Você já guardou R$ 1.350 no cofrinho da viagem.'],
        ['Quando fecha minha fatura?', 'Amanhã, com R$ 480 até agora.'],
        ['Como está minha meta?', '72% de dezembro. Faltam R$ 380.'],
      ],
    },
  };
  const still = () => document.documentElement.classList.contains('reduce-motion');
  let mode = 'casal', busy = false, interacted = false, gen = 0;

  const bubble = (who, text) => {
    const d = document.createElement('div');
    d.className = 'dchat-msg ' + who;
    if (text) d.textContent = text;
    body.append(d);
    body.scrollTop = body.scrollHeight;
    return d;
  };
  const addChips = () => {
    chipsEl.textContent = '';
    DATA[mode].qa.forEach(([q, a]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = q;
      b.addEventListener('click', () => ask(b, q, a));
      chipsEl.append(b);
    });
  };
  function setMode(m) {
    mode = m; busy = false; gen++;
    modes.querySelectorAll('button').forEach((b) => {
      const on = b.dataset.mode === m;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    body.textContent = '';
    bubble('bot', DATA[m].hi);
    addChips();
  }
  function ask(chip, q, a) {
    if (busy || chip.getAttribute('aria-disabled') === 'true') return;
    busy = true;
    chip.setAttribute('aria-disabled', 'true');
    bubble('me', q);
    const mine = gen;
    const typing = bubble('bot');
    const dots = document.createElement('span');
    dots.className = 'dchat-dots';
    dots.setAttribute('aria-label', 'digitando');
    for (let i = 0; i < 3; i++) dots.append(document.createElement('i'));
    typing.append(dots);
    body.scrollTop = body.scrollHeight;
    const done = () => {
      if (mine !== gen) return;
      typing.textContent = a;
      busy = false;
      body.scrollTop = body.scrollHeight;
      if (DATA[mode].qa.every((x, i) => chipsEl.children[i] && chipsEl.children[i].getAttribute('aria-disabled') === 'true') && !chipsEl.querySelector('.again')) {
        const r = document.createElement('button');
        r.type = 'button'; r.className = 'again'; r.textContent = 'Recomeçar';
        r.addEventListener('click', () => setMode(mode));
        chipsEl.append(r);
      }
    };
    if (still()) done(); else setTimeout(done, 700);
  }
  modes.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    interacted = true;
    modes.classList.remove('hint');
    if (b.dataset.mode !== mode || body.children.length > 1) setMode(b.dataset.mode);
  }));
  chipsEl.addEventListener('click', () => { interacted = true; });
  setMode('casal');

  const sec = document.querySelector('.lp-duo');
  if (sec && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      setTimeout(() => {
        if (interacted) return;
        const first = chipsEl.querySelector('button');
        if (first) first.click();
      }, 1200);
    }, { threshold: 0.5 });
    io.observe(sec);
  }
})();
