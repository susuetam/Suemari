// Página inicial: palavras que se revelam, rolagem que conduz as cenas, ícones que voam.
(function () {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || root.classList.contains('reduce-motion');
  if (reduce) root.classList.add('lp-still');
  const clamp = (v) => Math.max(0, Math.min(1, v));

  // 1) títulos: cada palavra vira um pedaço que acende em sequência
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

  // 2) aparecer ao entrar na tela
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' }) : null;
  document.querySelectorAll('.split, .rv, .lp-bento, .lp-duo, .lp-game, .lp-steps, .lp-foot, .duo-copy').forEach((el, k) => {
    if (el.classList.contains('rv')) el.style.setProperty('--k', k % 6);
    if (io && !reduce) io.observe(el); else el.classList.add('in');
  });
  requestAnimationFrame(() => document.querySelector('.lp-hero')?.classList.add('in'));

  // 3) rolagem: cada cena recebe --p (0 a 1) e a história troca de tela
  const scenes = [...document.querySelectorAll('[data-scroll]')];
  const nav = document.querySelector('[data-nav]');
  const story = document.querySelector('.lp-story');
  const slides = story ? [...story.querySelectorAll('.st')] : [];
  const dots = story ? [...story.querySelectorAll('.st-dots i')] : [];
  const count = story?.querySelector('[data-step-count]');
  let step = 0;
  const icons = [...document.querySelectorAll('.hero-float .fl')].map((f) => f.innerHTML);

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
  function update() {
    ticking = false;
    const vh = innerHeight;
    nav?.classList.toggle('scrolled', scrollY > 12);
    for (const el of scenes) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) continue;
      const kind = el.dataset.scroll;
      let p;
      if (kind === 'story') p = clamp(-r.top / Math.max(1, r.height - vh));
      else if (kind === 'hero') p = clamp(-r.top / Math.max(1, r.height));
      else p = clamp((vh - r.top) / (vh + r.height));
      el.style.setProperty('--p', p.toFixed(4));
      if (kind === 'pato') el.style.setProperty('--k', clamp((p - 0.12) / 0.33).toFixed(4));
      if (kind === 'foot') el.style.setProperty('--k', clamp((p - 0.05) / 0.5).toFixed(4));
      if (kind === 'steps') el.style.setProperty('--k', clamp((p - 0.2) / 0.4).toFixed(4));
      if (kind === 'story') setStep(Math.min(slides.length - 1, Math.floor(p * slides.length * 0.999)));
    }
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  update();

  // 4) no computador, os ícones do topo seguem o mouse de leve
  const hero = document.querySelector('.lp-hero');
  if (hero && !reduce && matchMedia('(pointer: fine)').matches) {
    hero.addEventListener('pointermove', (e) => {
      hero.style.setProperty('--mx', ((e.clientX / innerWidth) - 0.5).toFixed(3));
      hero.style.setProperty('--my', ((e.clientY / innerHeight) - 0.5).toFixed(3));
    });
  }
})();

// Na demonstração pública, troca os nomes do casal pelos nomes fictícios.
fetch('/api/auth/demo-info').then((r) => (r.ok ? r.json() : null)).then((d) => {
  if (!d || !d.demo) return;
  document.querySelectorAll('[data-n]').forEach((el) => { const u = d.users[Number(el.dataset.n)]; if (u) el.textContent = u.name; });
}).catch(() => {});
