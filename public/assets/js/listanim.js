// Mostrar mais / menos sem pular a página: itens novos entram em cascata suave e,
// ao recolher, os itens saem encolhendo enquanto o botão fica parado no mesmo lugar da tela.
const reduce = () => document.documentElement.classList.contains('reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Troca o conteúdo de `list` mantendo a rolagem; devolve os filhos que não existiam antes. */
export function swapKeepScroll(list, html) {
  const before = list.children.length;
  const y = window.scrollY;
  list.innerHTML = html;
  if (Math.abs(window.scrollY - y) > 1) window.scrollTo(window.scrollX, y);
  return [...list.children].slice(before);
}

/** Entrada gradual: cada item sobe e aparece um pouquinho depois do anterior. */
export function revealIn(nodes) {
  if (reduce()) return;
  nodes.forEach((n, i) => {
    n.animate([
      { opacity: 0, transform: 'translateY(18px) scale(.97)', filter: 'blur(3px)' },
      { opacity: 1, transform: 'none', filter: 'none' },
    ], { duration: 460, delay: Math.min(i, 14) * 55, easing: 'cubic-bezier(.2,.9,.25,1.1)', fill: 'backwards' });
  });
}

/**
 * Recolhe os itens a partir de `keep` filhos: eles somem encolhendo (de baixo para cima)
 * e a página rola junto para o `anchor` (o botão) ficar no mesmo lugar da tela.
 */
export function collapseFrom(list, keep, anchor) {
  const out = [...list.children].slice(keep);
  if (!out.length) return Promise.resolve();
  const top0 = anchor?.getBoundingClientRect().top;
  const follow = () => {
    if (anchor?.isConnected && top0 !== undefined) {
      const d = anchor.getBoundingClientRect().top - top0;
      if (Math.abs(d) > 0.5) window.scrollBy(0, d);
    }
  };
  if (reduce()) { out.forEach((n) => n.remove()); follow(); return Promise.resolve(); }
  const gap = parseFloat(getComputedStyle(list).rowGap) || 0;
  const n = out.length;
  const anims = out.map((el, i) => {
    const h = el.getBoundingClientRect().height;
    el.style.overflow = 'hidden';
    return el.animate([
      { height: `${h}px`, opacity: 1, transform: 'none', marginBottom: '0px' },
      { height: '0px', opacity: 0, transform: 'translateY(-10px) scale(.96)', marginBottom: `${-gap}px` },
    ], { duration: 380, delay: Math.min(n - 1 - i, 12) * 28, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
  });
  let raf = 0;
  const loop = () => { follow(); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  return Promise.all(anims.map((a) => a.finished.catch(() => {}))).then(() => {
    cancelAnimationFrame(raf);
    out.forEach((el) => el.remove());
    follow();
  });
}
