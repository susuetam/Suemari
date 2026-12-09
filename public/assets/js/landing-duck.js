// Página inicial: desenha o Patolino e os ícones (os mesmos do app) nos lugares marcados.
import { duckSvg } from './pet.js';
import { gi } from './glyphs.js';
import { seasonFor, seasonArt } from './seasons.js';

document.querySelectorAll('[data-gi]').forEach((el) => { el.innerHTML = gi(el.dataset.gi); });
const slot = document.querySelector('[data-duck]');
if (slot) slot.innerHTML = duckSvg('feliz', undefined, { size: 220, season: false });

// Cenário sazonal: camada parada atrás do pato (só as luzinhas piscam, por CSS).
const sid = slot ? seasonFor() : null;
if (slot && sid) {
  slot.parentElement.insertAdjacentHTML('afterbegin',
    `<svg class="pato-season" viewBox="0 -14 200 216" width="220" height="220" aria-hidden="true" data-season="${sid}">${seasonArt(sid)}</svg>`);
}

// Pausa a animação do Patolino quando ele sai da tela.
const art = document.querySelector('.pato-art');
if (slot && art && 'IntersectionObserver' in window) {
  art.classList.add('is-off');
  new IntersectionObserver(([entry]) => art.classList.toggle('is-off', !entry.isIntersecting), { rootMargin: '80px' }).observe(art);
}
