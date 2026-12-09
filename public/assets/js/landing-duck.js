// Página inicial: desenha o Patolino e os ícones (os mesmos do app) nos lugares marcados.
import { duckSvg } from './pet.js';
import { gi } from './glyphs.js';
import { NAV_ICON } from './nav-icons.js';
import { LP_ICON } from './lp-icons.js';
import { seasonFor, seasonArt } from './seasons.js';

// Seção "Economizar dá ponto": ícones de traço do mesmo naipe do menu (alvo e troféu vêm de lá).
const GAME_ICON = { ...LP_ICON, target: NAV_ICON.metas, trophy: NAV_ICON.placar };
document.querySelectorAll('[data-gi]').forEach((el) => {
  const name = el.dataset.gi;
  el.innerHTML = (el.closest('.lp-game') && GAME_ICON[name]) || gi(name);
});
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
