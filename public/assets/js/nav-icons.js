// Ícones do menu (barra inferior, tela "Mais" e barra lateral).
// Mesma pegada do ícone de tema (THEME_ICON): SVG 24x24, traço currentColor de 1.4px com pontas redondas
// e UM detalhe preenchido na cor de destaque (classe `acc`). Sem contorno escuro.
// A cor do detalhe vem do CSS (--nico-acc) e a animação também (bloco "Ícones do menu" em app.css):
// cada parte que se mexe tem uma classe própria (door, bar, knob, spark…).
const svg = (key, body) => `<svg class="nico nico-${key}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const NAV_ICON = {
  // casinha: telhado + corpo, porta no destaque
  painel: svg('painel',
    '<path class="roof" d="M3.5 11 12 3.5 20.5 11"/>'
    + '<path class="body" d="M5.5 9.5V19a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9.5"/>'
    + '<rect class="acc door" x="9.75" y="13.5" width="4.5" height="7" rx="1.25"/>'),

  // recibo com borda em zigue-zague e 3 linhas (a do meio, curta, no destaque)
  historico: svg('historico',
    '<path class="paper" d="M6 3.5h12V20.5l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5z"/>'
    + '<path class="ln ln1" pathLength="1" d="M9.5 8h5"/>'
    + '<path class="acc ln ln2" pathLength="1" d="M9.5 11.5h2.5"/>'
    + '<path class="ln ln3" pathLength="1" d="M9.5 15h5"/>'),

  // cartão de crédito: tarja no destaque e chip
  cartoes: svg('cartoes',
    '<g class="card"><rect x="2.5" y="4.5" width="19" height="15" rx="3.5"/>'
    + '<rect class="acc stripe" x="2.5" y="8.5" width="19" height="3.5"/>'
    + '<path class="chip" d="M6.5 16h3"/></g>'),

  // três barras de alturas diferentes (a mais alta no destaque) sobre uma linha de base
  relatorios: svg('relatorios',
    '<path class="base" d="M3 20.5h18"/>'
    + '<rect class="bar b1" x="3.3" y="12.5" width="3" height="8" rx="1"/>'
    + '<rect class="acc bar b2" x="10.5" y="3.5" width="3" height="17" rx="1"/>'
    + '<rect class="bar b3" x="17.7" y="8.5" width="3" height="12" rx="1"/>'),

  // alvo: dois círculos e o centro no destaque
  metas: svg('metas',
    '<circle class="ring r1" cx="12" cy="12" r="9"/>'
    + '<circle class="ring r2" cx="12" cy="12" r="4.75"/>'
    + '<circle class="acc dot" cx="12" cy="12" r="1.5"/>'),

  // troféu: taça, alças, haste e base, estrelinha no destaque
  placar: svg('placar',
    '<g class="cup"><path d="M7.5 3.5h9v6.5a4.5 4.5 0 0 1-9 0z"/>'
    + '<path d="M7.5 5.5h-3v1.5a3 3 0 0 0 3 3"/><path d="M16.5 5.5h3v1.5a3 3 0 0 1-3 3"/>'
    + '<path class="acc star" d="M12 5.4l.7 1.6 1.7.1-1.3 1.1.4 1.7-1.5-.9-1.5.9.4-1.7-1.3-1.1 1.7-.1z"/></g>'
    + '<path class="stem" d="M12 14.5V18"/><path class="foot" d="M8 20.5h8"/>'),

  // patinho de borracha de lado: corpo + cabeça, bico no destaque, olho pontinho
  patolino: svg('patolino',
    '<g class="duck"><g transform="translate(-1.6 .2)"><path class="duck-body" d="M2.8 9.6Q6.8 10.2 11.8 9.9A4.6 4.6 0 1 1 18.6 9.9C20.6 11 21.6 13.2 21 15.6 20.2 19 16.5 20.8 12.4 20.8 7 20.8 3.8 18 3.8 14.6 3.8 12.6 3.4 11 2.8 9.6Z"/>'
    + '<path class="wing" d="M8 13.6c0 2.1 1.7 3.5 3.8 3.5"/>'
    + '<path class="acc beak" d="M20 4.7 24.4 6.9 20 9.1z"/>'
    + '<circle class="eye" cx="16.2" cy="6.1" r="1" fill="currentColor" stroke="none"/></g></g>'),

  // estrela de 4 pontas (destaque) + 2 faíscas
  novidades: svg('novidades',
    '<path class="acc big" d="M10 7.2Q10.8 13.2 16.8 14Q10.8 14.8 10 20.8Q9.2 14.8 3.2 14Q9.2 13.2 10 7.2Z"/>'
    + '<path class="spark sp1" d="M18 2.8v4.4M15.8 5h4.4"/>'
    + '<path class="spark sp2" d="M20 12.2v2.6M18.7 13.5h2.6"/>'),

  // carrinho de compras: cesto e alça, rodinhas no destaque
  compras: svg('compras',
    '<path class="cart" d="M3 4.5h2.4l2.1 10.5h9.9l2-7.9H6.2"/>'
    + '<circle class="acc wheel w1" cx="9" cy="19" r="1.6"/>'
    + '<circle class="acc wheel w2" cx="17" cy="19" r="1.6"/>'),

  // três sliders com bolinhas no destaque
  ajustes: svg('ajustes',
    '<path class="trk" d="M3 6h18M3 12h18M3 18h18"/>'
    + '<circle class="acc knob k1" cx="15.5" cy="6" r="2.4"/>'
    + '<circle class="acc knob k2" cx="8" cy="12" r="2.4"/>'
    + '<circle class="acc knob k3" cx="16" cy="18" r="2.4"/>'),

  // grade 2x2 de quadradinhos, um no destaque
  mais: svg('mais',
    '<rect class="sq s1" x="3.5" y="3.5" width="7" height="7" rx="2"/>'
    + '<rect class="sq s2" x="13.5" y="3.5" width="7" height="7" rx="2"/>'
    + '<rect class="sq s3" x="3.5" y="13.5" width="7" height="7" rx="2"/>'
    + '<rect class="acc sq s4" x="13.5" y="13.5" width="7" height="7" rx="2"/>'),

  // porta aberta com seta saindo
  sair: svg('sair',
    '<path class="frame" d="M10 3.5H6.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2H10"/>'
    + '<g class="arrow"><path d="M9.5 12h11"/><path d="M16.5 7.5 21 12l-4.5 4.5"/></g>'),
};
