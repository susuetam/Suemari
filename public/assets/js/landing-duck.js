// Página inicial: desenha o Patolino e os ícones (os mesmos do app) nos lugares marcados.
import { duckSvg } from './pet.js';
import { gi } from './glyphs.js';
import { NAV_ICON } from './nav-icons.js';
import { LP_ICON } from './lp-icons.js';
import { seasonFor, seasonArt } from './seasons.js';

// Toda a página: ícones de traço do mesmo naipe do menu (alvo, troféu e cartão vêm de lá).
// O que não tiver versão de traço continua com o glifo colorido (gi).
const LP_ICONS = { ...LP_ICON, target: NAV_ICON.metas, trophy: NAV_ICON.placar, card: NAV_ICON.cartoes };
document.querySelectorAll('[data-gi]').forEach((el) => {
  const name = el.dataset.gi;
  el.innerHTML = LP_ICONS[name] || gi(name);
});
const slot = document.querySelector('[data-duck]');
if (slot) slot.innerHTML = duckSvg('feliz', undefined, { size: 220, season: false });

// Chat de Solo/Casal: Patolino grande sobre o painel (Casal tem dois, o segundo espelhado e menor).
document.querySelectorAll('[data-chat] .dchat-ducks').forEach((box) => {
  const casal = box.closest('[data-chat]').dataset.chat === 'casal';
  (casal ? [120, 104] : [120]).forEach((size) => {
    const d = document.createElement('span');
    d.innerHTML = duckSvg('feliz', undefined, { size, season: false });
    box.append(d);
  });
});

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
