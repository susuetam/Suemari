// Página inicial: desenha o Patolino e os ícones (os mesmos do app) nos lugares marcados.
import { duckSvg } from './pet.js';
import { gi } from './glyphs.js';

document.querySelectorAll('[data-gi]').forEach((el) => { el.innerHTML = gi(el.dataset.gi); });
const slot = document.querySelector('[data-duck]');
if (slot) slot.innerHTML = duckSvg('feliz', undefined, { size: 220 });

// Pausa a animação do Patolino quando ele sai da tela.
const art = document.querySelector('.pato-art');
if (slot && art && 'IntersectionObserver' in window) {
  art.classList.add('is-off');
  new IntersectionObserver(([entry]) => art.classList.toggle('is-off', !entry.isIntersecting), { rootMargin: '80px' }).observe(art);
}
