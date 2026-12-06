'use strict';
/**
 * Três exemplos desenhados à mão que vão no prompt do objeto do sonho. Todos seguem o traço do Patolino:
 * contorno de 2,5 a 3 de espessura com pontas e junções arredondadas, preenchimento claro com contorno da mesma
 * cor mais escura, brilho branco translúcido no canto e fundo transparente. Também precisam passar em sanitizeSvg
 * (o teste confere).
 */
const HEAD = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">';
const R = 'stroke-linecap="round" stroke-linejoin="round"';

const EXAMPLES = [
  {
    name: 'mala de viagem',
    svg: `${HEAD}`
      + `<ellipse cx="50" cy="92" rx="30" ry="3.5" fill="#000000" opacity="0.12"/>`
      + `<path d="M38 30V23q0-5 5-5h14q5 0 5 5v7" fill="none" stroke="#9c6b42" stroke-width="3.5" ${R}/>`
      + `<rect x="16" y="30" width="68" height="55" rx="9" fill="#ffd84d" stroke="#e0a800" stroke-width="3" ${R}/>`
      + `<path d="M32 31v53M68 31v53" stroke="#e0a800" stroke-width="3" ${R}/>`
      + `<rect x="43" y="50" width="14" height="11" rx="3" fill="#ff9f1c" stroke="#e07a00" stroke-width="2.5" ${R}/>`
      + `<circle cx="76" cy="40" r="5" fill="#c6f432" stroke="#8fb800" stroke-width="2.5"/>`
      + `<circle cx="28" cy="89" r="3.5" fill="#ff9f1c" stroke="#e07a00" stroke-width="2.5"/>`
      + `<circle cx="72" cy="89" r="3.5" fill="#ff9f1c" stroke="#e07a00" stroke-width="2.5"/>`
      + `<path d="M23 40v10" stroke="#ffffff" stroke-width="4" ${R} opacity="0.5"/>`
      + `</svg>`,
  },
  {
    name: 'carro',
    svg: `${HEAD}`
      + `<ellipse cx="50" cy="84" rx="38" ry="4" fill="#000000" opacity="0.12"/>`
      + `<path d="M10 70v-9q0-6 6-8l12-3 10-14q3-4 8-4h14q5 0 8 4l8 14 8 3q6 2 6 8v9q0 4-4 4H14q-4 0-4-4z" fill="#ff9f1c" stroke="#e07a00" stroke-width="3" ${R}/>`
      + `<path d="M39 50l7-11q1-2 4-2h8q3 0 4 2l7 11z" fill="#9fdcff" stroke="#4fb3f0" stroke-width="2.5" ${R}/>`
      + `<path d="M55 38v12" stroke="#4fb3f0" stroke-width="2.5" ${R}/>`
      + `<rect x="84" y="58" width="6" height="7" rx="2.5" fill="#ffd84d" stroke="#e0a800" stroke-width="2.5"/>`
      + `<circle cx="29" cy="74" r="9" fill="#4a4a52" stroke="#26262c" stroke-width="3"/>`
      + `<circle cx="29" cy="74" r="3.5" fill="#ffd84d"/>`
      + `<circle cx="71" cy="74" r="9" fill="#4a4a52" stroke="#26262c" stroke-width="3"/>`
      + `<circle cx="71" cy="74" r="3.5" fill="#ffd84d"/>`
      + `<path d="M20 60q4-5 10-6" fill="none" stroke="#ffffff" stroke-width="4" ${R} opacity="0.5"/>`
      + `</svg>`,
  },
  {
    name: 'casinha',
    svg: `${HEAD}`
      + `<ellipse cx="50" cy="92" rx="36" ry="4" fill="#000000" opacity="0.12"/>`
      + `<rect x="68" y="14" width="10" height="20" rx="2" fill="#ff86b6" stroke="#e0609a" stroke-width="2.5" ${R}/>`
      + `<rect x="20" y="42" width="60" height="46" rx="5" fill="#ffd84d" stroke="#e0a800" stroke-width="3" ${R}/>`
      + `<path d="M10 46L50 14l40 32z" fill="#ff9f1c" stroke="#e07a00" stroke-width="3" ${R}/>`
      + `<rect x="42" y="60" width="16" height="28" rx="8" fill="#9c6b42" stroke="#7a4f2c" stroke-width="2.5" ${R}/>`
      + `<circle cx="54" cy="75" r="1.6" fill="#ffd84d"/>`
      + `<rect x="25" y="52" width="13" height="13" rx="3" fill="#9fdcff" stroke="#4fb3f0" stroke-width="2.5" ${R}/>`
      + `<rect x="62" y="52" width="13" height="13" rx="3" fill="#9fdcff" stroke="#4fb3f0" stroke-width="2.5" ${R}/>`
      + `<circle cx="50" cy="34" r="4.5" fill="#c6f432" stroke="#8fb800" stroke-width="2.5"/>`
      + `<path d="M26 74v8" stroke="#ffffff" stroke-width="4" ${R} opacity="0.5"/>`
      + `</svg>`,
  },
];

module.exports = { EXAMPLES };
