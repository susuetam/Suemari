// Ícones da seção "Economizar dá ponto" da página inicial.
// Mesmo naipe dos ícones do menu (nav-icons.js): SVG 24x24, traço currentColor de 1.4px com pontas redondas
// e UM detalhe preenchido na cor de destaque (classe `acc`). Alvo e troféu reaproveitam NAV_ICON.metas / NAV_ICON.placar.
const svg = (key, body) => `<svg class="nico nico-${key}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

// estrela de 5 pontas centrada em (cx, cy)
const star = (cx, cy, R, r) => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r : R;
    pts.push(`${(cx + d * Math.cos(a)).toFixed(2)} ${(cy + d * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join('L')}z`;
};

export const LP_ICON = {
  // duas espadas cruzadas, guardas no destaque
  swords: svg('swords',
    '<path d="M4.5 4.5 16.5 16.5M16.5 16.5 19.8 19.8"/><path d="M19.5 4.5 7.5 16.5M7.5 16.5 4.2 19.8"/>'
    + '<rect class="acc" x="-2.5" y="-1.1" width="5" height="2.2" rx="1.1" transform="translate(16.5 16.5) rotate(-45)"/>'
    + '<rect class="acc" x="-2.5" y="-1.1" width="5" height="2.2" rx="1.1" transform="translate(7.5 16.5) rotate(45)"/>'),

  // chama em contorno, chama interna no destaque
  flame: svg('flame',
    '<path d="M12 3.5c.9 3.2 6 5.6 6 10.6a6 6 0 0 1-12 0c0-2.2 1-3.6 2.2-4.8.2 1.4.8 2.2 1.6 2.6C9.9 8.4 10.7 5.6 12 3.5z"/>'
    + '<path class="acc" d="M12 12.2c.6 1.6 2.4 2.4 2.4 4.3a2.4 2.4 0 0 1-4.8 0c0-1.9 1.8-2.7 2.4-4.3z"/>'),

  // medalha: fita em V, círculo e estrelinha no destaque
  medal: svg('medal',
    '<path d="M7.5 3.5 10.6 9.3M16.5 3.5 13.4 9.3"/><circle cx="12" cy="15" r="5.5"/>'
    + `<path class="acc" d="${star(12, 15, 3, 1.35)}"/>`),

  // dado: quadrado arredondado, 3 pontos na diagonal no destaque
  dice: svg('dice',
    '<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/>'
    + '<circle class="acc" cx="8.5" cy="8.5" r="1.5"/><circle class="acc" cx="12" cy="12" r="1.5"/><circle class="acc" cx="15.5" cy="15.5" r="1.5"/>'),

  // presente: caixa, tampa e laço; faixa no destaque
  gift: svg('gift',
    '<path d="M5.5 10.5v8.5a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-8.5"/><rect x="3.5" y="7" width="17" height="3.5" rx="1.2"/>'
    + '<path d="M12 7C9.2 7 7.6 3.5 9.6 3.5S12 5.6 12 7zM12 7c2.8 0 4.4-3.5 2.4-3.5S12 5.6 12 7z"/>'
    + '<rect class="acc" x="10.8" y="7" width="2.4" height="13.5" rx=".8"/>'),

  // porquinho de lado: corpo, orelha, focinho, pernas; fenda no destaque
  piggy: svg('piggy',
    '<ellipse cx="11.5" cy="12.5" rx="7" ry="5.5"/><path d="M14 7.4 15.6 4.5 18 8.2"/><path d="M18.3 10.8h2.2v3.2h-2.2"/>'
    + '<path d="M8.5 17.3v3.2M14.5 17.3v3.2"/><path d="M4.6 11.2 3.3 9.8"/>'
    + '<circle cx="15.8" cy="11" r=".8" fill="currentColor" stroke="none"/>'
    + '<rect class="acc" x="8.8" y="8.9" width="5" height="1.8" rx=".9"/>'),

  // broto: caule, uma folha em contorno e outra no destaque
  sprout: svg('sprout',
    '<path d="M12 20.5V11"/><path d="M8 20.5h8"/>'
    + '<path d="M12 13.5C12 10 9.5 8 4.5 8c0 3.6 2.6 5.5 7.5 5.5z"/>'
    + '<path class="acc" d="M12 11C12 7.4 14.5 4.5 19.5 4c0 4-2.6 7-7.5 7z"/>'),

  // despertador: círculo, ponteiros, sininhos; centro no destaque
  alarm: svg('alarm',
    '<circle cx="12" cy="13" r="7.5"/><path d="M12 8.8V13l2.6 1.6"/><path d="M3.8 7.2 6.8 4.2M20.2 7.2 17.2 4.2"/>'
    + '<circle class="acc" cx="12" cy="13" r="1.6"/>'),

  // frigideira vista de cima: círculo, borda interna e cabo; gema no destaque
  pan: svg('pan',
    '<circle cx="10.5" cy="12" r="7"/><path d="M17.5 10.8h2.8a1.2 1.2 0 0 1 0 2.4h-2.8"/>'
    + '<path d="M7.3 10.6C7.6 8.6 9.6 7.8 11.4 8.4c1.9-.4 3.4.9 3.3 2.8.8 1.8-.4 3.7-2.2 3.8-1.6 1.5-4.4.8-5-1.2-1-.8-.9-2.2-.2-3.2z"/>'
    + '<circle class="acc" cx="10.8" cy="11.6" r="1.9"/>'),

  // coração em contorno, coração menor no destaque
  heart: svg('heart',
    '<path d="M12 20.5C5 15.5 3.5 12 3.5 9a4.5 4.5 0 0 1 8.5-2 4.5 4.5 0 0 1 8.5 2c0 3-1.5 6.5-8.5 11.5z"/>'
    + '<path class="acc" d="M12 15.8c-2.8-2-3.4-3.2-3.4-4.4a1.8 1.8 0 0 1 3.4-.8 1.8 1.8 0 0 1 3.4.8c0 1.2-.6 2.4-3.4 4.4z"/>'),

  // coroa: três pontas e base; joia no destaque
  crown: svg('crown',
    '<path d="M4.5 17.5 3.5 7.5l5 4 3.5-6 3.5 6 5-4-1 10z"/><path d="M5.5 20.5h13"/>'
    + '<circle class="acc" cx="12" cy="13.5" r="1.7"/>'),

  // sino: corpo e topo em contorno, badalo no destaque
  bell: svg('bell',
    '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M12 3.5V5"/>'
    + '<path class="acc" d="M9.8 20.5a2.2 2.2 0 0 0 4.4 0z"/>'),

  // cadeado: corpo e argola em contorno, buraco da chave no destaque
  lock: svg('lock',
    '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'
    + '<circle class="acc" cx="12" cy="15.5" r="1.7"/>'),

  // pessoa: ombros em contorno, cabeça no destaque
  user: svg('user',
    '<path d="M5 20.5a7 7 0 0 1 14 0"/><circle class="acc" cx="12" cy="8.5" r="3.6"/>'),

  // casal: uma pessoa em contorno, a outra (atrás) com a cabeça no destaque
  couple: svg('couple',
    '<circle cx="8.5" cy="8.5" r="3"/><path d="M3.5 20.5a5 5 0 0 1 10 0"/>'
    + '<path d="M15.3 14.2a5 5 0 0 1 5.2 4.8v1.5"/><circle class="acc" cx="16.2" cy="8.8" r="2.6"/>'),

  // scooter de entrega: rodas, quadro e guidão; bag de entrega no destaque
  scooter: svg('scooter',
    '<circle cx="5.8" cy="17.5" r="2.8"/><circle cx="18.2" cy="17.5" r="2.8"/>'
    + '<path d="M8.6 17.5H14l2.2-5M16.6 12.5l1.6 2.2M18.2 14.7 16.4 5.5h-2.4"/>'
    + '<rect class="acc" x="3" y="7.5" width="8" height="6.5" rx="1.5"/>'),

  // raposa: cabeça com orelhas pontudas, olhos; focinho no destaque
  fox: svg('fox',
    '<path d="M4 4.5 8.5 7.5h7L20 4.5l-1 8L12 20.5 5 12.5z"/>'
    + '<circle cx="9" cy="12" r=".9" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r=".9" fill="currentColor" stroke="none"/>'
    + '<path class="acc" d="M9.9 15h4.2L12 17.8z"/>'),

  // panda: orelhas redondas, manchas dos olhos; focinho no destaque
  panda: svg('panda',
    '<circle cx="6.2" cy="6.2" r="2.6"/><circle cx="17.8" cy="6.2" r="2.6"/><circle cx="12" cy="13.2" r="7.3"/>'
    + '<ellipse cx="8.8" cy="12" rx="1.8" ry="2.4" transform="rotate(-20 8.8 12)" fill="currentColor"/>'
    + '<ellipse cx="15.2" cy="12" rx="1.8" ry="2.4" transform="rotate(20 15.2 12)" fill="currentColor"/>'
    + '<path class="acc" d="M10.6 15.6h2.8L12 17.2z"/>'),
};
