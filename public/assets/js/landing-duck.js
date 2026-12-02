// Página inicial: desenha o Patolino e os ícones (os mesmos do app) nos lugares marcados.
import { duckSvg } from './pet.js';
import { gi } from './glyphs.js';

document.querySelectorAll('[data-gi]').forEach((el) => { el.innerHTML = gi(el.dataset.gi); });
const slot = document.querySelector('[data-duck]');
if (slot) slot.innerHTML = duckSvg('feliz', undefined, { size: 220 });
