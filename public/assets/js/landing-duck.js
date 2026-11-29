// Página inicial: desenha o Patolino (o mesmo pato do app) no trecho do jogo.
import { duckSvg } from './pet.js';

const slot = document.querySelector('[data-duck]');
if (slot) slot.innerHTML = duckSvg('feliz', undefined, { size: 150 });
