// Animação de entrada ao rolar a landing page.
(function () {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.15 });
  els.forEach((e, i) => { e.style.transitionDelay = `${(i % 3) * 80}ms`; io.observe(e); });
})();

// Na demonstração pública, troca os nomes do casal pelos nomes fictícios.
fetch('/api/auth/demo-info').then((r) => (r.ok ? r.json() : null)).then((d) => {
  if (!d || !d.demo) return;
  document.querySelectorAll('[data-n]').forEach((el) => { const u = d.users[Number(el.dataset.n)]; if (u) el.textContent = u.name; });
}).catch(() => {});
