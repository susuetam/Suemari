// Ícones vetoriais do Suemari (traço arredondado + preenchimento de destaque).
// Substituem todos os emojis do site: os mesmos em qualquer celular ou computador.
// `gi(nome)` devolve o SVG; `iconize(raiz)` troca emojis de qualquer texto já na tela.

const LIME = '#c6f432', GOLD = '#ffd60a', PINK = '#ff86b6', RED = '#ff5d73', ORANGE = '#ff9f43', BLUE = '#6cc6ff', PURPLE = '#b69cff', GREEN = '#5fd39a', SKY = '#9fdcff', GREY = '#cfd3da', BROWN = '#d9a273', WHITE = '#ffffff';

// ---------------------------------------------------------------------------
// Rostinhos (reações e humor)
// ---------------------------------------------------------------------------
const E = {
  dot: '<circle class="f" cx="9" cy="10" r="1.15"/><circle class="f" cx="15" cy="10" r="1.15"/>',
  happy: '<path d="M7.6 10.6q1.4-1.7 2.8 0M13.6 10.6q1.4-1.7 2.8 0"/>',
  wink: '<circle class="f" cx="9" cy="10" r="1.15"/><path d="M13.6 10.4h2.8"/>',
  shut: '<path d="M7.6 10.5h2.8M13.6 10.5h2.8"/>',
  up: '<circle cx="9" cy="10" r="1.7"/><circle cx="15" cy="10" r="1.7"/><circle class="f" cx="9" cy="8.9" r=".8"/><circle class="f" cx="15" cy="8.9" r=".8"/>',
  big: '<circle cx="9" cy="9.8" r="1.8"/><circle cx="15" cy="9.8" r="1.8"/><circle class="f" cx="9" cy="10.2" r=".9"/><circle class="f" cx="15" cy="10.2" r=".9"/>',
  star: '<path class="f" d="M9 8l.6 1.3 1.4.1-1.1.9.4 1.4L9 10.9l-1.3.8.4-1.4-1.1-.9 1.4-.1zM15 8l.6 1.3 1.4.1-1.1.9.4 1.4-1.3-.8-1.3.8.4-1.4-1.1-.9 1.4-.1z"/>',
  cool: '<path class="f" d="M5.5 9h5.5l-.4 2.2a1.6 1.6 0 0 1-1.6 1.3H7.5a1.6 1.6 0 0 1-1.6-1.3zM13 9h5.5l-.4 2.2a1.6 1.6 0 0 1-1.6 1.3H15a1.6 1.6 0 0 1-1.6-1.3z"/><path d="M11 9.4h2"/>',
  sad: '<circle class="f" cx="9" cy="10.6" r="1.1"/><circle class="f" cx="15" cy="10.6" r="1.1"/><path d="M7.4 8.2l2.6-.9M16.6 8.2L14 7.3"/>',
  raised: '<circle class="f" cx="9" cy="10.4" r="1.1"/><circle class="f" cx="15" cy="10.4" r="1.1"/><path d="M7.4 8.2h2.6M13.8 7.8l2.6-1.1"/>',
  plead: '<circle cx="9" cy="10.3" r="2"/><circle cx="15" cy="10.3" r="2"/><circle class="f" cx="9.3" cy="10.6" r="1"/><circle class="f" cx="15.3" cy="10.6" r="1"/><path d="M7 7.4l2.4-.7M17 7.4l-2.4-.7"/>',
};
const M = {
  smile: '<path d="M8.4 14.2q3.6 3.2 7.2 0"/>',
  grin: '<path class="f" d="M7.8 13.3h8.4a4.2 4.2 0 0 1-8.4 0z"/>',
  flat: '<path d="M9 15.2h6"/>',
  o: '<ellipse class="f" cx="12" cy="15.6" rx="2" ry="2.6"/>',
  smirk: '<path d="M9.3 15.4q3.4 1 5.7-1.8"/>',
  frown: '<path d="M8.6 16.2q3.4-3 6.8 0"/>',
  grimace: '<rect x="7.8" y="13.4" width="8.4" height="3.6" rx="1.8"/><path d="M10.6 13.4v3.6M13.4 13.4v3.6"/>',
  shh: '<path d="M9.6 15h4.8"/><path d="M12 17.6v-5" stroke-width="2.4"/>',
  wave: '<path d="M8.6 15.4q1.7-1.4 3.4 0t3.4 0"/>',
};
const face = (eyes, mouth, extra = '') => `<circle class="a" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/>${E[eyes]}${M[mouth]}${extra}`;

// ---------------------------------------------------------------------------
// Bichinhos (avatares)
// ---------------------------------------------------------------------------
const sh = (d) => `<path class="a" d="${d}"/><path d="${d}"/>`;
const eyes2 = '<circle class="f" cx="9.2" cy="12" r="1.1"/><circle class="f" cx="14.8" cy="12" r="1.1"/>';

// [cor de destaque, desenho]
const I = {
  // ----- ações e interface -----
  sparkles: [GOLD, `${sh('M10 3l1.8 4.7 4.7 1.8-4.7 1.8L10 16l-1.8-4.7L3.5 9.5l4.7-1.8z')}<path d="M18 14v5M15.5 16.5h5M18.5 3v3M17 4.5h3"/>`],
  sparkle: [GOLD, sh('M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z')],
  'check-circle': [LIME, `<circle class="a" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M8 12.4l2.8 2.8L16.2 9.6"/>`],
  check: [LIME, '<path d="M5 12.5l4.5 4.5L19 7.5" stroke-width="2.6"/>'],
  x: [RED, '<path d="M6 6l12 12M18 6L6 18" stroke-width="2.4"/>'],
  'x-circle': [RED, `<circle class="a" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>`],
  card: [LIME, `<rect class="a" x="2.5" y="5" width="19" height="14" rx="2.6"/><rect x="2.5" y="5" width="19" height="14" rx="2.6"/><path d="M2.5 9.6h19M6 15h4"/>`],
  pin: [RED, `${sh('M9 3h6l-.8 5.5L17 11.5H7l2.8-3z')}<path d="M12 11.5V21"/>`],
  party: [GOLD, `${sh('M4 20.5l4.6-12.2 7.6 7.6z')}<path d="M13.5 3.5l.6 2.2M20.5 10l-2.2.5M17.8 3.2l-2 3.3M21 6.2l-3.2 2M10.8 9.2c1.1-2 1.1-4 0-5.2M14.8 13.2c2-1.1 4-1.1 5.2 0"/>`],
  dice: [LIME, `<rect class="a" x="3.5" y="3.5" width="17" height="17" rx="4"/><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle class="f" cx="8.4" cy="8.4" r="1.3"/><circle class="f" cx="12" cy="12" r="1.3"/><circle class="f" cx="15.6" cy="15.6" r="1.3"/>`],
  handshake: [GOLD, `${sh('M7.5 8.2l3-1.6 3.2 1 2.8-.9 3.5 3.2-5.6 6.4-3.2-3.1-4.6-.1z')}<path d="M2.5 10.6L6.2 7l1.3 1.2M21.5 10.6L18 7.2M10.2 11.3l2.4-1.6a1.4 1.4 0 0 1 1.6 2.2M6.2 13.6l2.2 2.2M8.6 12.4l3.2 3.2M11.4 15.6l1.5 1.5"/>`],
  zap: [GOLD, sh('M13.2 2.5L4.5 13.6H11l-1 7.9 8.6-11.1h-6.4z')],
  repeat: [LIME, '<path d="M17 2.8l3 3-3 3M4 11.3v-.8a4.7 4.7 0 0 1 4.7-4.7H20M7 21.2l-3-3 3-3M20 12.7v.8a4.7 4.7 0 0 1-4.7 4.7H4"/>'],
  refresh: [LIME, '<path d="M20 11a8 8 0 0 0-14.7-3.6M4 4v4h4M4 13a8 8 0 0 0 14.7 3.6M20 20v-4h-4"/>'],
  target: [RED, `<circle class="a" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.2"/><circle class="f" cx="12" cy="12" r="1.7"/>`],
  crown: [GOLD, `${sh('M3.5 7.8l4.3 3.6L12 4.8l4.2 6.6 4.3-3.6-1.8 10H5.3z')}<path d="M5.5 21h13"/>`],
  swords: [GREY, '<path d="M14.5 17.5L3.5 6.5V3.5h3l11 11M13.2 18.8l5.6-5.6M16.2 16.2l3.6 3.6M18.6 20.8l2.2-2.2M14.5 6.5l3-3h3v3l-3 3M5.2 13.2l5.6 5.6M7.8 16.2l-3.6 3.6M3.2 18.6l2.2 2.2"/>'],
  calendar: [LIME, `<rect class="a" x="3.5" y="5" width="17" height="15.5" rx="2.6"/><rect x="3.5" y="5" width="17" height="15.5" rx="2.6"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17.2h2"/>`],
  piggy: [PINK, `${sh('M4.6 11.6a7 6.2 0 0 1 12.2-4l2.8-1.3-.4 3.5a6 6 0 0 1 1.2 2.4H22v3.2h-1.8a6.6 6.6 0 0 1-2.6 2.5v2.6h-3v-1.6H10v1.6H7v-2.5a6.4 6.4 0 0 1-2.4-6.4z')}<path d="M9.4 8.4h3.6M4.6 11.6c-1.7 0-2.4-1-2.1-2.1"/><circle class="f" cx="16.2" cy="11.4" r=".95"/>`],
  trophy: [GOLD, `${sh('M7 3.8h10v5.4a5 5 0 0 1-10 0z')}<path d="M7 5.8H4.4a3 3 0 0 0 3 4.2M17 5.8h2.6a3 3 0 0 1-3 4.2M12 14.2v3.2M8 20.6h8M9.4 17.4h5.2v3.2H9.4z"/>`],
  medal: [GOLD, `<path d="M8 2.8l3 6M16 2.8l-3 6"/><circle class="a" cx="12" cy="15" r="6"/><circle cx="12" cy="15" r="6"/><path d="M12 12.2l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z"/>`],
  flag: [LIME, `<path d="M5 21.5V3.5"/>${sh('M5 4h13.5l-2.6 4.3 2.6 4.3H5')}<path class="f" d="M8 4h3v2.9H8zM14 4h3v2.9h-3zM11 6.9h3v2.9h-3zM8 9.8h3v2.8H8zM14 9.8h3v2.8h-3z" opacity=".55"/>`],
  heart: [RED, sh('M12 20.2s-7.6-4.6-7.6-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.6 2.8c0 5.5-7.6 10.1-7.6 10.1z')],
  'heart-lime': [LIME, sh('M12 20.2s-7.6-4.6-7.6-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.6 2.8c0 5.5-7.6 10.1-7.6 10.1z')],
  'heart-gold': [GOLD, sh('M12 20.2s-7.6-4.6-7.6-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.6 2.8c0 5.5-7.6 10.1-7.6 10.1z')],
  'heart-pink': [PINK, sh('M12 20.2s-7.6-4.6-7.6-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.6 2.8c0 5.5-7.6 10.1-7.6 10.1z')],
  'heart-white': [WHITE, sh('M12 20.2s-7.6-4.6-7.6-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.6 2.8c0 5.5-7.6 10.1-7.6 10.1z')],
  hearts: [PINK, `${sh('M9.5 20s-6-3.7-6-8.1A3.5 3.5 0 0 1 9.5 9.6a3.5 3.5 0 0 1 6 2.3c0 4.4-6 8.1-6 8.1z')}<path d="M14.6 7.4a3 3 0 0 1 5.4 1.8c0 2.3-1.7 4.2-3.2 5.4"/>`],
  'heart-hands': [PINK, `${sh('M12 18.5l-5.6-5.8a3.4 3.4 0 0 1 4.9-4.6l.7.7.7-.7a3.4 3.4 0 0 1 4.9 4.6z')}<path d="M3.5 13.5l3.2 5.4a3 3 0 0 0 2.6 1.6M20.5 13.5l-3.2 5.4a3 3 0 0 1-2.6 1.6"/>`],
  'love-letter': [PINK, `<rect class="a" x="3" y="5.5" width="18" height="13" rx="2.4"/><rect x="3" y="5.5" width="18" height="13" rx="2.4"/><path d="M3.5 7l8.5 6.2L20.5 7"/><path class="f" d="M12 17.4s-2.6-1.5-2.6-3.2a1.3 1.3 0 0 1 2.6-.5 1.3 1.3 0 0 1 2.6.5c0 1.7-2.6 3.2-2.6 3.2z" opacity="0"/>`],
  flame: [ORANGE, sh('M12 21.5c-4 0-6.6-2.7-6.6-6.3 0-3.6 3-5.4 3.6-9.4 2.3 1.3 3.3 3 3.5 5 1-.8 1.6-2 1.7-3.4 2.4 1.8 4.4 4.6 4.4 7.8 0 3.6-2.6 6.3-6.6 6.3z')],
  'cash-out': [LIME, `<rect class="a" x="2.5" y="7" width="14.5" height="10" rx="2"/><rect x="2.5" y="7" width="14.5" height="10" rx="2"/><circle cx="9.8" cy="12" r="2.3"/><path d="M19.4 9h2.6M20 12h2M19.4 15h2.6"/>`],
  banknote: [LIME, `<rect class="a" x="2.5" y="6" width="19" height="12" rx="2.2"/><rect x="2.5" y="6" width="19" height="12" rx="2.2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.6v4.8M18 9.6v4.8"/>`],
  jar: [SKY, `${sh('M6.5 8.2h11v10.3A2.5 2.5 0 0 1 15 21H9a2.5 2.5 0 0 1-2.5-2.5z')}<rect x="7.6" y="3.5" width="8.8" height="4.7" rx="1.2"/><path d="M9.6 13.2h4.8"/>`],
  'money-bag': [LIME, `${sh('M9 7.6h6c3.5 2.5 5.5 6 5.5 9 0 3-2.2 4.4-4.5 4.4h-8c-2.3 0-4.5-1.4-4.5-4.4 0-3 2-6.5 5.5-9z')}<path d="M9 7.6L7.6 3.5h8.8L15 7.6M13.6 12.3a1.9 1.9 0 0 0-1.6-.7c-1.1 0-1.9.6-1.9 1.4 0 1.9 3.9 1 3.9 2.9 0 .8-.9 1.4-2 1.4a2 2 0 0 1-1.7-.8M12 10.6v1M12 17.3v1"/>`],
  coin: [GOLD, `<circle class="a" cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5.6"/><path d="M12 9.3v5.4"/>`],
  alarm: [ORANGE, `<circle class="a" cx="12" cy="13" r="7.6"/><circle cx="12" cy="13" r="7.6"/><path d="M12 9.4V13l2.6 2M3.5 6.2l3-2.6M20.5 6.2l-3-2.6M7 20l-1.2 1.4M17 20l1.2 1.4"/>`],
  clock: [SKY, `<circle class="a" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.4 2"/>`],
  hourglass: [GOLD, `<path d="M6 3h12M6 21h12"/>${sh('M7 3.2c0 4.6 5 5.6 5 8.8s-5 4.2-5 8.8h10c0-4.6-5-5.6-5-8.8s5-4.2 5-8.8z')}`],
  duck: [GOLD, `${sh('M4.5 14.2c0-1.8 1.3-3 3.2-3h4.5c1.6 0 2.4-.9 3.4-.9 1.6 0 2.4-2 4.8-2.3 0 1.8-.4 3.3-1.1 4.3 1 .8 1.6 2 1.6 3.5 0 2.9-2.6 4.7-6.5 4.7h-3.8c-3.6 0-6.1-2.4-6.1-6.3z')}${sh('M9 3.4a3.8 3.8 0 1 1 0 7.6 3.8 3.8 0 0 1 0-7.6z')}<path d="M5.4 6.8L2.3 7.9l3.2 1.3z" style="fill:#ff9f43"/><circle class="f" cx="9.4" cy="6.4" r=".95"/><path d="M10.2 15.2c1.6 1.4 4.2 1.4 5.8-.2"/>`],
  trash: [RED, `${sh('M6 7l1 12.2A2 2 0 0 0 9 21h6a2 2 0 0 0 2-1.8L18 7z')}<path d="M4 7h16M10 11v6M14 11v6M9 7V4h6v3"/>`],
  lock: [GOLD, `<rect class="a" x="4.5" y="10.5" width="15" height="10.5" rx="2.6"/><rect x="4.5" y="10.5" width="15" height="10.5" rx="2.6"/><path d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9M12 14.6v2.6"/>`],
  'lock-key': [GOLD, `<rect class="a" x="4.5" y="10.5" width="15" height="10.5" rx="2.6"/><rect x="4.5" y="10.5" width="15" height="10.5" rx="2.6"/><path d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9"/><circle cx="12" cy="15" r="1.6"/><path d="M12 16.6v1.8"/>`],
  key: [GOLD, `<circle class="a" cx="8" cy="15.5" r="4.5"/><circle cx="8" cy="15.5" r="4.5"/><path d="M11.2 12.3L20 3.5M16.5 7l2.5 2.5M14.2 9.3l2 2"/><circle class="f" cx="7.4" cy="16.1" r="1"/>`],
  gift: [PINK, `<rect class="a" x="4" y="11" width="16" height="10" rx="1.6"/><rect x="4" y="11" width="16" height="10" rx="1.6"/><rect x="3" y="7.5" width="18" height="3.5" rx="1.2"/><path d="M12 7.5V21M12 7.5c-1-2.8-4.6-4.4-5.6-2.2-.7 1.6 1.6 2.2 5.6 2.2zM12 7.5c1-2.8 4.6-4.4 5.6-2.2.7 1.6-1.6 2.2-5.6 2.2z"/>`],
  dress: [PINK, `${sh('M9 3l-.6 4.4L6 9.5l1.6 2.2L4.5 20.5h15l-3.1-8.8L18 9.5l-2.4-2.1L15 3l-3 2z')}<path d="M7.6 11.7h8.8"/>`],
  shirt: [BLUE, sh('M8.5 3.5L3.5 6.2l1.8 4.2 2.2-.9V20.5h9V9.5l2.2.9 1.8-4.2-5-2.7a3.5 3.5 0 0 1-7 0z')],
  pencil: [GOLD, `${sh('M4 20h4L18.6 9.4a2.1 2.1 0 0 0-4-4L4 16z')}<path d="M13.4 6.6l4 4"/>`],
  receipt: [WHITE, `${sh('M5.5 3h13v18l-2.2-1.4-2.2 1.4-2.1-1.4L9.9 21l-2.2-1.4L5.5 21z')}<path d="M8.5 8h7M8.5 11.5h7M8.5 15h4"/>`],
  alert: [GOLD, `${sh('M10.3 4.2L2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z')}<path d="M12 9.5v4.2"/><circle class="f" cx="12" cy="17" r="1.1"/>`],
  'no-entry': [RED, `<circle class="a" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M7.5 12h9" stroke-width="2.6"/>`],
  question: [SKY, `<circle class="a" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M9.4 9.4a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.4-2.6 4"/><circle class="f" cx="12" cy="17.2" r="1.05"/>`],
  rainbow: [PURPLE, '<path d="M2.5 18a9.5 9.5 0 0 1 19 0" stroke="#ff5d73"/><path d="M5.5 18a6.5 6.5 0 0 1 13 0" stroke="#ffd60a"/><path d="M8.5 18a3.5 3.5 0 0 1 7 0" stroke="#5fd39a"/>'],
  gear: [GREY, `<circle class="a" cx="12" cy="12" r="7"/><path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8M18.5 18.5l-1.8-1.8M7.3 7.3L5.5 5.5"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2.4"/>`],
  cart: [LIME, `<path d="M2.5 3.5h2.6l2.4 11.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 1.9-1.5L21 8H6.2"/><path class="a" d="M6.2 8H21l-1.4 6.8a2 2 0 0 1-1.9 1.5H9.5a2 2 0 0 1-2-1.6z"/><circle cx="10" cy="20" r="1.3"/><circle cx="17.5" cy="20" r="1.3"/>`],
  'shopping-bag': [PINK, `${sh('M5 7.5h14l-1.2 12.2a1.6 1.6 0 0 1-1.6 1.3H7.8a1.6 1.6 0 0 1-1.6-1.3z')}<path d="M8.8 10V6.2a3.2 3.2 0 0 1 6.4 0V10"/>`],
  pan: [GREY, `<circle class="a" cx="9.5" cy="12.5" r="6.8"/><circle cx="9.5" cy="12.5" r="6.8"/><path d="M16.2 12.5H22"/><circle cx="9.5" cy="12.5" r="2.6" fill="#ffd60a" style="fill:#ffd60a"/>`],
  note: [GOLD, `${sh('M5 3.5h10l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4 20V5a1.5 1.5 0 0 1 1-1.5z')}<path d="M15 3.5v4h4M8 12h8M8 15.5h8M8 9h4"/>`],
  doc: [WHITE, `${sh('M6 3h8l4 4v14H6z')}<path d="M14 3v4h4M9 12h6M9 15.5h6"/>`],
  clipboard: [WHITE, `<rect class="a" x="5" y="4.5" width="14" height="17" rx="2"/><rect x="5" y="4.5" width="14" height="17" rx="2"/><rect x="9" y="2.8" width="6" height="3.4" rx="1"/><path d="M8.6 11h6.8M8.6 14.5h6.8M8.6 18h4"/>`],
  scroll: [BROWN, `${sh('M6 4h11a2 2 0 0 1 2 2v12.5a2.5 2.5 0 0 1-2.5 2.5H7.5A2.5 2.5 0 0 1 5 18.5V17h11v1.5a2.5 2.5 0 0 0 2.5 2.5')}<path d="M6 4a2 2 0 0 0-2 2v1.5h4V6a2 2 0 0 0-2-2zM10 9h6M10 12.5h6"/>`],
  gem: [SKY, `${sh('M6.5 4h11l4 5.2L12 20.5 2.5 9.2z')}<path d="M2.5 9.2h19M9.5 4L8 9.2l4 11.3 4-11.3L14.5 4"/>`],
  sun: [GOLD, `<circle class="a" cx="12" cy="12" r="4.4"/><circle cx="12" cy="12" r="4.4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>`],
  moon: [PURPLE, sh('M20 14.8A8.2 8.2 0 1 1 9.2 4a6.6 6.6 0 0 0 10.8 10.8z')],
  'star-glow': [GOLD, `${sh('M12 3.2l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.6l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z')}<path d="M20.5 2.5v2.6M19.2 3.8h2.6M3.5 18v2.4M2.3 19.2h2.4"/>`],
  star: [GOLD, sh('M12 3.2l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.6l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z')],
  'bar-chart': [LIME, `<rect class="a" x="4" y="12" width="3.6" height="8" rx="1"/><rect class="a" x="10.2" y="7" width="3.6" height="13" rx="1"/><rect class="a" x="16.4" y="3.5" width="3.6" height="16.5" rx="1"/><rect x="4" y="12" width="3.6" height="8" rx="1"/><rect x="10.2" y="7" width="3.6" height="13" rx="1"/><rect x="16.4" y="3.5" width="3.6" height="16.5" rx="1"/>`],
  'trend-up': [LIME, `<path class="a" d="M3 19l6-6.5 4 3.5 8-9V19z" opacity=".55"/><path d="M3 17.5l6-6.5 4 3.5 8-9M15.5 5.5H21V11"/>`],
  'trend-down': [RED, `<path class="a" d="M3 6l6 6.5 4-3.5 8 9V6z" opacity=".45"/><path d="M3 6.5l6 6.5 4-3.5 8 9M15.5 18.5H21V13"/>`],
  lotus: [PINK, `${sh('M12 18.5c-2.5-1.8-3.6-4.2-3.6-7S10 6.3 12 4.5c2 1.8 3.6 4.2 3.6 7s-1.1 5.2-3.6 7z')}<path d="M12 18.5c-3.8.3-7.2-1.7-8.5-5.2 2.2-.6 4.2-.3 5.5.6M12 18.5c3.8.3 7.2-1.7 8.5-5.2-2.2-.6-4.2-.3-5.5.6M5 21h14"/>`],
  'crystal-ball': [PURPLE, `<circle class="a" cx="12" cy="10.5" r="7"/><circle cx="12" cy="10.5" r="7"/><path d="M8.6 8.4a3.8 3.8 0 0 1 3-2.4M6.5 21h11l-1.6-3.8H8.1z"/><path class="f" d="M14.5 10l.6 1.3 1.3.6-1.3.6-.6 1.3-.6-1.3-1.3-.6 1.3-.6z"/>`],
  home: [LIME, `${sh('M3.5 11L12 3.8l8.5 7.2V20a1 1 0 0 1-1 1h-4.8v-6h-5.4v6H4.5a1 1 0 0 1-1-1z')}`],
  plane: [SKY, sh('M10.5 13.5L3 11.2 4.2 9.8l7.8.6 4.6-5.2a2 2 0 0 1 3 2.6l-4.9 4.8.4 7.9-1.4 1.1-2.2-7.4-3.6 3.6.3 2.6-1.2 1-1.7-3.3L2.2 16.8l1-1.2 2.6.3z')],
  cactus: [GREEN, `${sh('M9.5 21V6a2.5 2.5 0 0 1 5 0v15zM14.5 13h1.8A2.2 2.2 0 0 0 18.5 10.8V8.5a1.4 1.4 0 0 0-2.8 0V10h-1.2M9.5 15H7.7A2.2 2.2 0 0 1 5.5 12.8v-2.3a1.4 1.4 0 0 1 2.8 0V12h1.2')}<path d="M6 21h12"/>`],
  'wave-hand': [GOLD, `${sh('M7.5 12.5V6.4a1.4 1.4 0 0 1 2.8 0v4.8V4.9a1.4 1.4 0 0 1 2.8 0v6.3-5a1.4 1.4 0 0 1 2.8 0v5.6-3.2a1.4 1.4 0 0 1 2.8 0v6.2a7 7 0 0 1-7 7h-.6a6.6 6.6 0 0 1-5.4-2.8l-3-4.3a1.5 1.5 0 0 1 2.3-1.9z')}<path d="M3.5 6.5a5 5 0 0 1 2-2.8M20.5 3.8a4 4 0 0 1 1 1.8"/>`],
  eye: [SKY, `${sh('M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z')}<circle cx="12" cy="12" r="3"/><circle class="f" cx="12" cy="12" r="1.3"/>`],
  'eye-off': [GREY, `${sh('M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z')}<circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/>`],
  eyes: [WHITE, `<ellipse class="a" cx="8" cy="12" rx="4" ry="5.6"/><ellipse class="a" cx="16" cy="12" rx="4" ry="5.6"/><ellipse cx="8" cy="12" rx="4" ry="5.6"/><ellipse cx="16" cy="12" rx="4" ry="5.6"/><circle class="f" cx="9.4" cy="12.6" r="1.6"/><circle class="f" cx="17.4" cy="12.6" r="1.6"/>`],
  sprout: [GREEN, `<path d="M12 21v-9"/>${sh('M12 12C12 7.5 8.5 5 4 5c0 4.5 3.5 7 8 7z')}${sh('M12 14c0-3.5 2.8-5.5 7-5.5 0 3.5-2.8 5.5-7 5.5z')}`],
  box: [BROWN, `${sh('M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z')}<path d="M3.5 7.5L12 12l8.5-4.5M12 12v9M7.8 5.2l8.4 4.6"/>`],
  'dot-green': ['#2ec27e', '<circle class="a" cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="6.5"/>'],
  'dot-yellow': [GOLD, '<circle class="a" cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="6.5"/>'],
  'dot-red': [RED, '<circle class="a" cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="6.5"/>'],
  'dot-orange': [ORANGE, '<circle class="a" cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="6.5"/>'],
  detective: [GREY, `${sh('M4 10.5h16M6.5 10.5l1.3-5.6a1.2 1.2 0 0 1 1.5-.9L12 5l2.7-1a1.2 1.2 0 0 1 1.5.9l1.3 5.6')}<circle cx="8.6" cy="16" r="2.8"/><circle cx="15.4" cy="16" r="2.8"/><path d="M11.4 15.6h1.2"/>`],
  search: [SKY, `<circle class="a" cx="10.5" cy="10.5" r="6.5"/><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4L21 21"/>`],
  microscope: [GREY, `${sh('M9 3.5l4 1.5-3 8-4-1.5z')}<path d="M9.8 12.8l-1 2.6M4 21h16M13 21a6.5 6.5 0 0 0 2.5-11.2M7 18h6"/>`],
  tv: [PURPLE, `<rect class="a" x="2.5" y="6.5" width="19" height="13" rx="2.6"/><rect x="2.5" y="6.5" width="19" height="13" rx="2.6"/><path d="M8 2.5l4 4 4-4M10.2 11v5l4-2.5z"/>`],
  car: [BLUE, `${sh('M3.5 16.5v-4l2-5.2A2 2 0 0 1 7.4 6h9.2a2 2 0 0 1 1.9 1.3l2 5.2v4z')}<path d="M3.5 12.5h17"/><circle cx="7.5" cy="17" r="2" fill="currentColor" style="fill:var(--card,#fff)"/><circle cx="16.5" cy="17" r="2" style="fill:var(--card,#fff)"/>`],
  scooter: [RED, `<circle cx="5.5" cy="17.5" r="2.5"/><circle cx="18.5" cy="17.5" r="2.5"/>${sh('M8 17.5h7l2.5-6.5H11L8.5 14.5H4.5')}<path d="M17.5 11l-1.5-5.5h2.5M14 8h-3.5"/>`],
  camera: [GREY, `${sh('M3 8.5A2 2 0 0 1 5 6.5h2.3L9 4h6l1.7 2.5H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z')}<circle cx="12" cy="13" r="3.8"/>`],
  stop: [RED, `<rect class="a" x="5" y="5" width="14" height="14" rx="3"/><rect x="5" y="5" width="14" height="14" rx="3"/>`],
  store: [ORANGE, `${sh('M3.5 9.5L5 4h14l1.5 5.5a2.6 2.6 0 0 1-4.3 2 2.6 2.6 0 0 1-4.2 0 2.6 2.6 0 0 1-4.2 0 2.6 2.6 0 0 1-4.3-2z')}<path d="M5 12v8.5h14V12M10 20.5v-5h4v5"/>`],
  bubbles: [SKY, `<circle class="a" cx="9" cy="14" r="5.5"/><circle cx="9" cy="14" r="5.5"/><circle class="a" cx="17" cy="7" r="3.5"/><circle cx="17" cy="7" r="3.5"/><circle cx="18" cy="15.5" r="2"/><path d="M6.6 12a2.6 2.6 0 0 1 2-1.8"/>`],
  bank: [GREY, `${sh('M3 9.5L12 4l9 5.5z')}<path d="M5 9.5v8M9.7 9.5v8M14.3 9.5v8M19 9.5v8M3 20.5h18M4 17.5h16"/>`],
  briefcase: [BROWN, `<rect class="a" x="3" y="7" width="18" height="13" rx="2.4"/><rect x="3" y="7" width="18" height="13" rx="2.4"/><path d="M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2M3 12.5h18M11 12.5v2h2v-2"/>`],
  bulb: [GOLD, `${sh('M9 16.5c0-2-3-3.6-3-7.3a6 6 0 0 1 12 0c0 3.7-3 5.3-3 7.3z')}<path d="M9.5 19.5h5M10.5 22h3"/>`],
  coffee: [BROWN, `${sh('M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z')}<path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8 2.8c-.8 1 .8 2 0 3.2M12 2.8c-.8 1 .8 2 0 3.2"/>`],
  tag: [LIME, `${sh('M3 12.2V4.5A1.5 1.5 0 0 1 4.5 3h7.7l8.6 8.6a1.6 1.6 0 0 1 0 2.2l-6.9 6.9a1.6 1.6 0 0 1-2.2 0z')}<circle class="f" cx="7.8" cy="7.8" r="1.4"/>`],
  brain: [PINK, `${sh('M12 5.2A3.2 3.2 0 0 0 6.2 6.5 3.4 3.4 0 0 0 4 12a3.4 3.4 0 0 0 2.2 5.4A3.2 3.2 0 0 0 12 19zM12 5.2a3.2 3.2 0 0 1 5.8 1.3A3.4 3.4 0 0 1 20 12a3.4 3.4 0 0 1-2.2 5.4A3.2 3.2 0 0 1 12 19z')}<path d="M12 5.2V19M8.5 9.5A2.2 2.2 0 0 1 10 11.6M15.5 9.5a2.2 2.2 0 0 0-1.5 2.1M8.5 15h1.5M14 15h1.5"/>`],
  columns: [GREY, `${sh('M3 8.5L12 4l9 4.5z')}<path d="M5.5 8.5v9M10 8.5v9M14 8.5v9M18.5 8.5v9M3 20.5h18M3.5 17.5h17"/>`],
  siren: [RED, `${sh('M6 18v-5.5a6 6 0 0 1 12 0V18z')}<path d="M4 21h16M12 2.5v2M3.5 6.5l1.5 1.2M20.5 6.5L19 7.7M10 12.2a2.2 2.2 0 0 1 2-1.6"/>`],
  muscle: [GOLD, sh('M4 20.5V15c0-4 1.5-7.5 3.6-10.5h3l.6 2.2-2 .9c-.6 1.4-.8 3-.6 4.6 1.6-1.8 4.4-2.4 6.6-1.4 2.8 1.2 4 4.6 2.6 7.3-1 2-3.2 2.9-5.4 2.9z')],
  palette: [PURPLE, `${sh('M12 3a9 9 0 0 0 0 18c1.4 0 2-.8 2-1.8 0-1.4-1.4-1.8-1.4-3 0-1 .8-1.7 1.9-1.7H17a4 4 0 0 0 4-4C21 6.4 17 3 12 3z')}<circle class="f" cx="7.5" cy="11.5" r="1.3" style="fill:#ff5d73"/><circle class="f" cx="10" cy="7.4" r="1.3" style="fill:#ffd60a"/><circle class="f" cx="15" cy="7.4" r="1.3" style="fill:#5fd39a"/>`],
  bow: [PINK, `${sh('M12 12L4 7.5v9zM12 12l8-4.5v9z')}<circle cx="12" cy="12" r="2" style="fill:var(--ga)"/><path d="M10.5 14l-2 6M13.5 14l2 6"/>`],
  sofa: [BLUE, `${sh('M5 11V8a2.5 2.5 0 0 1 2.5-2.5h9A2.5 2.5 0 0 1 19 8v3')}<path class="a" d="M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5.5H3z"/><path d="M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5.5H3zM5 17.5v2.5M19 17.5v2.5"/>`],
  laptop: [SKY, `<rect class="a" x="4.5" y="5" width="15" height="10.5" rx="1.8"/><rect x="4.5" y="5" width="15" height="10.5" rx="1.8"/><path d="M2.5 19h19l-1.5-3.5H4z"/>`],
  phone: [SKY, `<rect class="a" x="6.5" y="2.5" width="11" height="19" rx="2.6"/><rect x="6.5" y="2.5" width="11" height="19" rx="2.6"/><path d="M10.5 18.5h3"/>`],
  lifebuoy: [RED, `<circle class="a" cx="12" cy="12" r="8.8"/><circle cx="12" cy="12" r="8.8"/><circle cx="12" cy="12" r="3.8" style="fill:var(--card,#fff)"/><path d="M5.8 5.8l3.5 3.5M14.7 14.7l3.5 3.5M18.2 5.8l-3.5 3.5M9.3 14.7l-3.5 3.5"/>`],
  skip: [LIME, `${sh('M5 5.5v13l9-6.5z')}<path d="M18.5 5.5v13"/>`],
  rewind: [LIME, `${sh('M11 6v12l-8-6zM20 6v12l-8-6z')}`],
  undo: [LIME, '<path d="M9 14.5L4 9.5l5-5"/><path d="M4 9.5h10.5a5.5 5.5 0 0 1 0 11H11"/>'],
  replay: [LIME, '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 3.5v5h5"/>'],
  cake: [PINK, `${sh('M4 12.5h16v8H4z')}<path d="M4 15.5c1.4 1.2 2.6 1.2 4 0s2.6-1.2 4 0 2.6 1.2 4 0 2.6-1.2 4 0M8 12.5v-3M12 12.5v-3M16 12.5v-3M8 6.5v.5M12 6v.5M16 6.5v.5"/>`],
  pizza: [ORANGE, `${sh('M12 21.5L3.2 6.2A15 15 0 0 1 20.8 6.2z')}<path d="M4.8 9a12 12 0 0 1 14.4 0"/><circle class="f" cx="10" cy="11.5" r="1.1" style="fill:#ff5d73"/><circle class="f" cx="14.2" cy="12.2" r="1.1" style="fill:#ff5d73"/><circle class="f" cx="12" cy="16" r="1.1" style="fill:#ff5d73"/>`],
  extinguisher: [RED, `${sh('M8 9.5a4 4 0 0 1 8 0V21H8z')}<path d="M12 5.5V3M12 3H8.5L5 5.5M10 3h6M10.5 13h3"/>`],
  pill: [PINK, `<rect class="a" x="2.8" y="8.2" width="18.4" height="7.6" rx="3.8" transform="rotate(-45 12 12)"/><rect x="2.8" y="8.2" width="18.4" height="7.6" rx="3.8" transform="rotate(-45 12 12)"/><path d="M8.8 8.8l6.4 6.4"/>`],
  keyboard: [GREY, `<rect class="a" x="2.5" y="6" width="19" height="12" rx="2.4"/><rect x="2.5" y="6" width="19" height="12" rx="2.4"/><path d="M6.5 9.6h.01M10 9.6h.01M13.5 9.6h.01M17 9.6h.01M6.5 12.6h.01M10 12.6h.01M13.5 12.6h.01M17 12.6h.01M8 15.4h8" stroke-width="2.2"/>`],
  bread: [BROWN, `${sh('M4.5 11a4 4 0 0 1 .5-7.5h14a4 4 0 0 1 .5 7.5v8.5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5z')}<path d="M9 9.5l1.5 2M13.5 9.5l1.5 2"/>`],
  music: [PURPLE, `${sh('M9 18V5.5l11-2V16')}<circle class="a" cx="6.5" cy="18" r="2.5"/><circle cx="6.5" cy="18" r="2.5"/><circle class="a" cx="17.5" cy="16" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>`],
  'music-note': [PURPLE, `<path d="M12 17.5V3.5l6 2.5"/><circle class="a" cx="9" cy="17.5" r="3"/><circle cx="9" cy="17.5" r="3"/>`],
  letters: [LIME, '<path d="M2.5 17.5L6 7l3.5 10.5M3.7 14h4.6M11.5 7v10.5h3a2.6 2.6 0 0 0 0-5.3h-3 2.6a2.6 2.6 0 0 0 0-5.2zM22 9a3.8 3.8 0 1 0 0 6.4"/>'],
  ticket: [GOLD, `${sh('M3 8a2 2 0 0 0 0 4 2 2 0 0 1 0 4v2.5h18V16a2 2 0 0 1 0-4 2 2 0 0 0 0-4V5.5H3z')}<path d="M14.5 6v2M14.5 11v2M14.5 16v2"/>`],
  mail: [SKY, `<rect class="a" x="3" y="5.5" width="18" height="13" rx="2.4"/><rect x="3" y="5.5" width="18" height="13" rx="2.4"/><path d="M3.5 7l8.5 6.2L20.5 7"/>`],
  compass: [LIME, `<circle class="a" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M15.8 8.2l-2.2 5.4-5.4 2.2 2.2-5.4z"/>`],
  lunchbox: [RED, `<rect class="a" x="3" y="7" width="18" height="12" rx="2.4"/><rect x="3" y="7" width="18" height="12" rx="2.4"/><path d="M3 11.5h18M12 11.5V19M9 7V5.5h6V7"/>`],
  walk: [LIME, `<circle cx="13" cy="4.5" r="2"/><path d="M10 21l2-6 3 3v3M8 11.5l2.5-3.5h3l2.5 3.5 2.5 1M12 8l-1 6.5M6.5 13l2-1"/>`],
  'ice-cream': [PINK, `${sh('M7 11h10l-5 10.5z')}<circle class="a" cx="12" cy="8" r="4.5"/><path d="M7.6 9A4.5 4.5 0 1 1 16.4 9"/><path d="M9.2 14.5h5.6"/>`],
  clapper: [GREY, `<rect class="a" x="3" y="9.5" width="18" height="11" rx="1.8"/><rect x="3" y="9.5" width="18" height="11" rx="1.8"/><path d="M3 9.5l1-3.8L20 2.5l1 3.8zM8 4.6l2 3.8M13 3.6l2 3.8"/>`],
  sponge: [GOLD, `<rect class="a" x="3.5" y="7" width="17" height="11" rx="3"/><rect x="3.5" y="7" width="17" height="11" rx="3"/><circle cx="8" cy="11" r="1"/><circle cx="12.5" cy="13.5" r="1.3"/><circle cx="16.5" cy="10.5" r=".8"/><path d="M3.5 14h17" opacity=".5"/>`],
  pasta: [GOLD, `${sh('M3 12h18a9 9 0 0 1-18 0z')}<path d="M8 12c-2-4 2-7 4-4s-3 4-1 6M12 12c0-3 4-5 5-2"/><path d="M15.5 3.5l-3 8M19.5 4.5l-5 7.5"/>`],
  spa: [GREEN, `${sh('M12 20.5c-4.6 0-8.5-3.6-8.5-8.5 3.6 0 6.4 1.8 8.5 4.6 2.1-2.8 4.9-4.6 8.5-4.6 0 4.9-3.9 8.5-8.5 8.5z')}<path d="M12 16.6C10 13 10 8 12 4c2 4 2 9 0 12.6z"/>`],
  ferris: [PINK, `<circle class="a" cx="12" cy="10" r="7"/><circle cx="12" cy="10" r="7"/><path d="M12 3v14M5 10h14M7 5l10 10M17 5L7 15M8.5 21.5L12 10l3.5 11.5M7 21.5h10"/>`],
  door: [BROWN, `${sh('M6 21V4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21')}<path d="M3.5 21h17"/><circle class="f" cx="14.5" cy="12.5" r="1.1"/>`],
  plug: [LIME, `${sh('M6.5 8h11v4a5.5 5.5 0 0 1-11 0z')}<path d="M9 8V3M15 8V3M12 17.5V21"/>`],
  vase: [BROWN, sh('M8.5 3h7M9.5 3v3.2c-2.8 1.7-4.5 4.6-4.5 8 0 3.6 2.5 6.8 7 6.8s7-3.2 7-6.8c0-3.4-1.7-6.3-4.5-8V3')],
  shield: [LIME, `${sh('M12 3l7.5 3v5.5c0 4.7-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.8-7.5-9.5V6z')}<path d="M9 12.2l2.2 2.2L15.4 10"/>`],
  pawn: [GREY, `${sh('M9.5 11.5h5c-.3 3.2.5 5.5 2 7H7.5c1.5-1.5 2.3-3.8 2-7z')}<circle cx="12" cy="7" r="3"/><path d="M5.5 21h13M8.5 11.5h7"/>`],
  ledger: [GREEN, `${sh('M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z')}<path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3M9 7.5h6"/>`],
  'book-open': [SKY, `${sh('M12 6.5C10 4.8 7 4.2 3 4.5v14c4-.3 7 .3 9 2 2-1.7 5-2.3 9-2v-14c-4-.3-7 .3-9 2z')}<path d="M12 6.5v14"/>`],
  books: [BLUE, `<rect class="a" x="3.5" y="4" width="4.5" height="16.5" rx="1"/><rect x="3.5" y="4" width="4.5" height="16.5" rx="1"/><rect class="a" x="8" y="6.5" width="4.5" height="14" rx="1"/><rect x="8" y="6.5" width="4.5" height="14" rx="1"/><path d="M13.8 7.4l4.2-1.2 3.4 13.3-4.2 1.1z"/><path d="M5.8 8v2M10.2 10v2"/>`],
  bricks: [ORANGE, `<rect class="a" x="3" y="5" width="18" height="14" rx="1.5"/><rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19"/>`],
  'top-hat': [GREY, `${sh('M7 4.5h10V16H7z')}<path d="M3 18.5c3.5 1.5 14.5 1.5 18 0M7 13h10M3 18.5c0-1.5 1.8-2.5 4-2.5h10c2.2 0 4 1 4 2.5"/>`],
  glasses: [GREY, `<path class="a" d="M2.5 10.5h8l-.6 3.8A2.6 2.6 0 0 1 7.3 16.5H5.8a2.6 2.6 0 0 1-2.6-2.2zM13.5 10.5h8l-.7 3.8a2.6 2.6 0 0 1-2.6 2.2h-1.5a2.6 2.6 0 0 1-2.6-2.2z" style="fill:currentColor"/><path d="M2.5 10.5h8l-.6 3.8A2.6 2.6 0 0 1 7.3 16.5H5.8a2.6 2.6 0 0 1-2.6-2.2zM13.5 10.5h8l-.7 3.8a2.6 2.6 0 0 1-2.6 2.2h-1.5a2.6 2.6 0 0 1-2.6-2.2zM10.5 11.2h3"/>`],
  balloon: [RED, `${sh('M12 15.5c-3.6 0-6-3.2-6-6.5a6 6 0 0 1 12 0c0 3.3-2.4 6.5-6 6.5z')}<path d="M11 15.5h2l-1 1.6zM12 17.1c-1.5 1.5 1.5 2.5 0 4.4"/><path d="M9 7.5a3 3 0 0 1 2-2" opacity=".6"/>`],
  sunrise: [ORANGE, `<path class="a" d="M6.5 17a5.5 5.5 0 0 1 11 0z"/><path d="M6.5 17a5.5 5.5 0 0 1 11 0M2.5 17h19M12 4.5v3M4.6 9.6l2 1.6M19.4 9.6l-2 1.6M6 20.5h12"/>`],
  beach: [GOLD, `${sh('M12.5 4a8.5 8.5 0 0 1 8 7.5H4.5A8.5 8.5 0 0 1 12.5 4z')}<path d="M12.5 11.5l-3 9.5M3 21h18M8.5 11.5c.5-3.5 2-6 4-7.5M16.5 11.5c-.5-3.5-2-6-4-7.5"/>`],
  ring: [SKY, `<circle class="a" cx="12" cy="14.5" r="6.5"/><circle cx="12" cy="14.5" r="6.5"/><circle cx="12" cy="14.5" r="4" style="fill:var(--card,#fff)"/><path d="M9.5 6.5L12 3.5l2.5 3L12 8.5z"/>`],
  gamepad: [PURPLE, `${sh('M7 7.5h10a4.5 4.5 0 0 1 4.4 3.6l.9 4.6a2.6 2.6 0 0 1-4.6 2.1L16 16H8l-1.7 1.8a2.6 2.6 0 0 1-4.6-2.1l.9-4.6A4.5 4.5 0 0 1 7 7.5z')}<path d="M7.5 10.5v3M6 12h3M15 11h.01M17.5 13h.01" stroke-width="2.2"/>`],
  grad: [BLUE, `${sh('M2 9.5l10-5 10 5-10 5z')}<path d="M6 11.5v4.5c1.6 1.4 3.7 2 6 2s4.4-.6 6-2v-4.5M22 9.5v5"/>`],
  mountain: [SKY, `${sh('M2.5 20L9 8.5l3.5 6 2.5-3.5L21.5 20z')}<path d="M7.2 11.8L9 13l1.6-1.5"/>`],
  baby: [PINK, `<circle class="a" cx="12" cy="12.5" r="8.5"/><circle cx="12" cy="12.5" r="8.5"/><path d="M12 4c-1.6 0-1.8 2.4 0 2.4"/><circle class="f" cx="9" cy="12" r="1"/><circle class="f" cx="15" cy="12" r="1"/><path d="M10 16q2 1.6 4 0"/>`],
  rocket: [RED, `${sh('M12 2.8c3.4 2.4 5 6.3 4.5 11.2L14 16.5h-4L7.5 14C7 9.1 8.6 5.2 12 2.8z')}<circle cx="12" cy="9.5" r="1.8"/><path d="M7.5 14L5 16.5l1 3 3-1.6M16.5 14l2.5 2.5-1 3-3-1.6M10.5 19.5L12 22l1.5-2.5"/>`],
  burst: [ORANGE, sh('M12 2.5l2 5.2 5.4-1.8-2.6 5 4.7 3-5.6.6.6 5.6-4.5-3.4-4.5 3.4.6-5.6-5.6-.6 4.7-3-2.6-5 5.4 1.8z')],
  clap: [GOLD, `${sh('M8.4 9.8l4.4-4.4a1.4 1.4 0 0 1 2 2l-1.8 1.8 3.4-3.4a1.4 1.4 0 0 1 2 2l-3.4 3.4 2.6-2.6a1.4 1.4 0 0 1 2 2l-5 5a6 6 0 0 1-8.5 0l-.3-.3a5 5 0 0 1 0-7l1.4-1.4a1.4 1.4 0 0 1 2 2z')}<path d="M3.5 6.5l1.3 1.3M6.5 3.2L7 5M2.8 10.2l1.7-.2"/>`],
  'ok-hand': [GOLD, `${sh('M14 11.5V5a1.5 1.5 0 0 1 3 0v6.8V7.5a1.5 1.5 0 0 1 3 0v6.8a7 7 0 0 1-7 7h-.6a6.6 6.6 0 0 1-5.4-2.8')}<circle cx="8.5" cy="11.5" r="3.5"/><path d="M11 9V4.5a1.5 1.5 0 0 1 3 0v7"/>`],
  palms: [GOLD, `${sh('M3 11.5v4.3a5 5 0 0 0 5 5h3V13l-4.5-4.5a1.6 1.6 0 0 0-2.2 2.2L7 13.5M21 11.5v4.3a5 5 0 0 1-5 5h-3V13l4.5-4.5a1.6 1.6 0 0 1 2.2 2.2L17 13.5')}`],
  'raise-hand': [GOLD, `<circle cx="9" cy="16" r="2.6"/><path d="M4.5 21.5a4.5 4.5 0 0 1 9 0"/>${sh('M15 13V5a1.3 1.3 0 0 1 2.6 0v5-6.2a1.3 1.3 0 0 1 2.6 0V13a4 4 0 0 1-4 4')}`],
  couple: [PINK, `<circle class="a" cx="8" cy="7" r="3"/><circle cx="8" cy="7" r="3"/><circle class="a" cx="16.5" cy="7.5" r="2.6"/><circle cx="16.5" cy="7.5" r="2.6"/><path d="M2.5 20.5v-2a5.5 5.5 0 0 1 11 0v2M13.5 13.6a4.6 4.6 0 0 1 8 3.1v2.2"/>`],
  beer: [GOLD, `${sh('M5.5 7.5h10v12a1.5 1.5 0 0 1-1.5 1.5H7a1.5 1.5 0 0 1-1.5-1.5z')}<path d="M15.5 10h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2M5.5 7.5a2.5 2.5 0 0 1 2-4.2 3 3 0 0 1 5.4.4 2.4 2.4 0 0 1 2.6 3.8M9 11.5v6M12 11.5v6"/>`],
  headphones: [PURPLE, `<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect class="a" x="3" y="14" width="4.5" height="7" rx="1.8"/><rect x="3" y="14" width="4.5" height="7" rx="1.8"/><rect class="a" x="16.5" y="14" width="4.5" height="7" rx="1.8"/><rect x="16.5" y="14" width="4.5" height="7" rx="1.8"/>`],
  save: [BLUE, `${sh('M4 5.5A1.5 1.5 0 0 1 5.5 4h11L20 7.5v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z')}<path d="M8 4v4.5h7V4M7.5 20v-6h9v6"/>`],
  speaker: [LIME, `${sh('M4 9.5h3.5L12 5.5v13l-4.5-4H4z')}<path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>`],
  drop: [BLUE, sh('M12 3.2c3.6 4.3 6 7.6 6 10.6a6 6 0 0 1-12 0c0-3 2.4-6.3 6-10.6z')],
  folders: [GOLD, `${sh('M3 7.5A1.5 1.5 0 0 1 4.5 6h4l2 2h8A1.5 1.5 0 0 1 20 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-14A1.5 1.5 0 0 1 3 17.5z')}<path d="M3 11h17"/>`],
  infinity: [LIME, '<path d="M12 12c-2-2.7-3.6-4-5.5-4a4 4 0 0 0 0 8c1.9 0 3.5-1.3 5.5-4zm0 0c2 2.7 3.6 4 5.5 4a4 4 0 0 0 0-8c-1.9 0-3.5 1.3-5.5 4z"/>'],
  utensils: [GREY, '<path d="M6 3v7a2 2 0 0 0 2 2h0a2 2 0 0 0 2-2V3M8 3v18M17 21V3c-2.2 1.2-3.5 3.6-3.5 6.5V14H17"/>'],
  polish: [PINK, `${sh('M7.5 11h9v8a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2z')}<rect x="9.5" y="3" width="5" height="8" rx="1"/>`],
  paw: [BROWN, `<ellipse class="a" cx="12" cy="16" rx="4.5" ry="3.8"/><ellipse cx="12" cy="16" rx="4.5" ry="3.8"/><ellipse class="a" cx="6" cy="10.5" rx="1.8" ry="2.3"/><ellipse class="a" cx="9.6" cy="6.6" rx="1.8" ry="2.3"/><ellipse class="a" cx="14.4" cy="6.6" rx="1.8" ry="2.3"/><ellipse class="a" cx="18" cy="10.5" rx="1.8" ry="2.3"/><ellipse cx="6" cy="10.5" rx="1.8" ry="2.3"/><ellipse cx="9.6" cy="6.6" rx="1.8" ry="2.3"/><ellipse cx="14.4" cy="6.6" rx="1.8" ry="2.3"/><ellipse cx="18" cy="10.5" rx="1.8" ry="2.3"/>`],
  door2: [BROWN, '<path d="M14 3h5v18h-5M10 8l4 4-4 4M14 12H3"/>'],
  logout: [GREY, '<path d="M14 3.5h4.5A1.5 1.5 0 0 1 20 5v14a1.5 1.5 0 0 1-1.5 1.5H14M9.5 8l-4 4 4 4M5.5 12H15"/>'],
  // ----- comida e plantas extras -----
  sunflower: [GOLD, `<path d="M12 14v7.5M12 18c-2.5-2-4.5-1.5-5.5 0 1.5 1.5 3.5 1.5 5.5 0z"/>${sh('M12 2.8l1.7 2.4 2.8-1 .2 3 2.9.7-1.5 2.6 1.9 2.3-2.9.7-.2 3-2.8-1L12 18l-1.7-2.5-2.8 1-.2-3-2.9-.7 1.9-2.3L4.8 7.9l2.9-.7.2-3 2.8 1z')}<circle cx="12" cy="10.4" r="2.8" style="fill:#8d5a2b"/>`],
  strawberry: [RED, `${sh('M12 7.5c4 0 7 1.6 7 4.6 0 4.3-4 9.4-7 9.4s-7-5.1-7-9.4c0-3 3-4.6 7-4.6z')}<path d="M12 7.5l-3-3M12 7.5l3-3M12 7.5V3M9 12h.01M15 12h.01M12 14.5h.01M10 17h.01M14 17h.01" stroke-width="2"/>`],
  avocado: [GREEN, `${sh('M12 2.8c3 0 4.6 4 6 8.6 1.4 4.6-1.4 9.8-6 9.8s-7.4-5.2-6-9.8c1.4-4.6 3-8.6 6-8.6z')}<circle cx="12" cy="15" r="3.2" style="fill:#a0663c"/>`],
  // ----- bichinhos -----
  fox: [ORANGE, `${sh('M3 3.5l5.2 3.4h7.6L21 3.5l-1.4 8.4L12 20.5l-7.6-8.6z')}${eyes2}<path d="M7.5 15l4.5 2.5 4.5-2.5"/><circle class="f" cx="12" cy="16.6" r="1"/>`],
  panda: [WHITE, `<circle class="f" cx="5.8" cy="6.4" r="2.6"/><circle class="f" cx="18.2" cy="6.4" r="2.6"/><circle class="a" cx="12" cy="13" r="8.3"/><circle cx="12" cy="13" r="8.3"/><ellipse class="f" cx="8.6" cy="12" rx="2" ry="2.6" transform="rotate(-25 8.6 12)"/><ellipse class="f" cx="15.4" cy="12" rx="2" ry="2.6" transform="rotate(25 15.4 12)"/><circle cx="8.9" cy="11.6" r=".6" style="fill:#fff;stroke:none"/><circle cx="15.1" cy="11.6" r=".6" style="fill:#fff;stroke:none"/><path class="f" d="M10.8 15.4h2.4l-1.2 1.2z"/>`],
  cat: [GOLD, `${sh('M4.5 9.5V3.2l4.3 3.4a8 8 0 0 1 6.4 0l4.3-3.4v6.3a7.5 7.5 0 1 1-15 0z')}${eyes2}<path class="f" d="M10.9 14.4h2.2L12 15.6z"/><path d="M2 13.5l4.5 1M2.5 17l4-1.5M22 13.5l-4.5 1M21.5 17l-4-1.5"/>`],
  dog: [BROWN, `<path class="a" d="M6.5 6.5c-2.6-.5-4.4 2.4-3.6 6.4.4 2 2 2.4 3.1 1.4"/><path class="a" d="M17.5 6.5c2.6-.5 4.4 2.4 3.6 6.4-.4 2-2 2.4-3.1 1.4"/>${sh('M12 4.5c3.8 0 6.2 3 6.2 7.2 0 4.8-2.8 8.8-6.2 8.8s-6.2-4-6.2-8.8C5.8 7.5 8.2 4.5 12 4.5z')}<path d="M6.5 6.5c-2.6-.5-4.4 2.4-3.6 6.4.4 2 2 2.4 3.1 1.4M17.5 6.5c2.6-.5 4.4 2.4 3.6 6.4-.4 2-2 2.4-3.1 1.4"/><circle class="f" cx="9.6" cy="11" r="1.05"/><circle class="f" cx="14.4" cy="11" r="1.05"/><ellipse class="f" cx="12" cy="14.6" rx="1.7" ry="1.2"/><path d="M12 15.8v1.4"/>`],
  lion: [GOLD, `<path class="a" d="M12 2.5l2 1.8 2.6-.6.8 2.5 2.5.9-.6 2.6 1.8 2-1.8 2 .6 2.6-2.5.9-.8 2.5-2.6-.6-2 1.8-2-1.8-2.6.6-.8-2.5-2.5-.9.6-2.6-1.8-2 1.8-2-.6-2.6 2.5-.9.8-2.5 2.6.6z" style="fill:#ff9f43"/><path d="M12 2.5l2 1.8 2.6-.6.8 2.5 2.5.9-.6 2.6 1.8 2-1.8 2 .6 2.6-2.5.9-.8 2.5-2.6-.6-2 1.8-2-1.8-2.6.6-.8-2.5-2.5-.9.6-2.6-1.8-2 1.8-2-.6-2.6 2.5-.9.8-2.5 2.6.6z"/><circle class="a" cx="12" cy="12" r="5.6"/><circle cx="12" cy="12" r="5.6"/><circle class="f" cx="10" cy="11" r=".9"/><circle class="f" cx="14" cy="11" r=".9"/><path class="f" d="M11 13.4h2L12 14.5z"/>`],
  tiger: [ORANGE, `${sh('M4.5 9.5V4.5l3.8 2.3a8 8 0 0 1 7.4 0l3.8-2.3v5a7.5 7.5 0 1 1-15 0z')}${eyes2}<path class="f" d="M10.9 14.4h2.2L12 15.6z"/><path d="M12 6.4v2.4M9.4 6.8l.6 2M14.6 6.8l-.6 2M4.6 12.5h2.2M4.9 15.2l2-.6M19.4 12.5h-2.2M19.1 15.2l-2-.6"/>`],
  koala: [GREY, `<circle class="a" cx="5" cy="8" r="3.4"/><circle cx="5" cy="8" r="3.4"/><circle class="a" cx="19" cy="8" r="3.4"/><circle cx="19" cy="8" r="3.4"/>${sh('M12 5c4.4 0 7.5 3.2 7.5 7.6S16.4 20.5 12 20.5 4.5 17 4.5 12.6 7.6 5 12 5z')}<circle class="f" cx="8.8" cy="11.5" r="1"/><circle class="f" cx="15.2" cy="11.5" r="1"/><ellipse class="f" cx="12" cy="14.2" rx="1.8" ry="2.4"/>`],
  frog: [GREEN, `<circle class="a" cx="7.5" cy="7.5" r="3.2"/><circle class="a" cx="16.5" cy="7.5" r="3.2"/>${sh('M3 14.5c0-3.4 4-5.5 9-5.5s9 2.1 9 5.5-4 6-9 6-9-2.6-9-6z')}<circle cx="7.5" cy="7.5" r="3.2"/><circle cx="16.5" cy="7.5" r="3.2"/><circle class="f" cx="7.5" cy="7.5" r="1.2"/><circle class="f" cx="16.5" cy="7.5" r="1.2"/><path d="M7.5 14.8q4.5 3 9 0"/>`],
  unicorn: [PURPLE, `${sh('M8 21v-4.6c-2.2-.6-3.8-2.4-3.8-4.6L8.5 6.5 12 4.5c3.8 0 7 3 7.4 7.4.3 3.3-.7 6.4-2.4 9.1z')}<path d="M8.5 6.5L5.5 2.2l5 2.8M12 4.5c1-1 2.4-1 3.4.2M15 6.5c1.2-.6 2.6-.2 3.2 1M4.6 12.5l2 .4"/><circle class="f" cx="10.8" cy="10" r="1"/>`],
  octopus: [PURPLE, `${sh('M5.5 13.5V10a6.5 6.5 0 0 1 13 0v3.5c0 2-1 2.8-2.2 2.8M5.5 13.5c0 2 1 2.8 2.2 2.8')}<path d="M7.7 16.3c-.2 2.2-1.2 3.2-3 3.7M10 15.5c0 2.6-.4 4.2-1.6 5.5M14 15.5c0 2.6.4 4.2 1.6 5.5M16.3 16.3c.2 2.2 1.2 3.2 3 3.7"/>${eyes2.replace(/cy="12"/g, 'cy="10.4"')}<path d="M10.8 13.2h2.4"/>`],
  butterfly: [SKY, `${sh('M12 9.5C10 5.5 6.5 3.5 4 4.5c-2 .8-1.5 4.6 1 6.5-2.4 1.4-2.4 5 .4 6 2.6.9 5-1 6.6-3.8 1.6 2.8 4 4.7 6.6 3.8 2.8-1 2.8-4.6.4-6 2.5-1.9 3-5.7 1-6.5-2.5-1-6 1-8 5z')}<path d="M12 8v12M10.5 4l1.5 3.8L13.5 4"/>`],
  turtle: [GREEN, `${sh('M3.5 15.5a8.5 8.5 0 0 1 17 0z')}<path d="M8 15.5l1.5-4h5l1.5 4M9.5 11.5L12 8.5l2.5 3M20.5 15c1.6 0 2.4-1.2 2-2.6-.4-1.2-1.6-1.4-2.6-.9M6.5 15.5l-1 3M17.5 15.5l1 3M2.5 15.5h19"/>`],
  // ----- rostinhos -----
  'face-smile': [GOLD, face('dot', 'smile')],
  'face-grin': [GOLD, face('happy', 'grin')],
  'face-laugh': [GOLD, face('happy', 'grin', '<path class="f" d="M5.4 12.2c-.9 1.2-.9 2.4 0 2.9s1.8-.4 1.4-1.7zM18.6 12.2c.9 1.2.9 2.4 0 2.9s-1.8-.4-1.4-1.7z" style="fill:#6cc6ff"/>')],
  'face-wink': [GOLD, face('wink', 'smile')],
  'face-cool': [GOLD, face('cool', 'smirk')],
  'face-sweat': [GOLD, face('happy', 'grin', '<path class="f" d="M18 4.2c1.4 1.7 2 2.8 2 3.6a2 2 0 0 1-4 0c0-.8.6-1.9 2-3.6z" style="fill:#6cc6ff"/>')],
  'face-scream': [GOLD, face('big', 'o', '<path d="M4.5 16c-1 1.4-1.4 3-.8 4M19.5 16c1 1.4 1.4 3 .8 4"/>')],
  'face-eyeroll': [GOLD, face('up', 'flat')],
  'face-think': [GOLD, face('raised', 'flat', '<path d="M9 19.5c1.2-1.2 3.2-1.6 4.4-.6l1.6 1.2"/>')],
  'face-raised': [GOLD, face('raised', 'flat')],
  'face-smirk': [GOLD, face('dot', 'smirk')],
  'face-shh': [GOLD, face('dot', 'shh')],
  'face-plead': [GOLD, face('plead', 'wave')],
  'face-worried': [GOLD, face('sad', 'frown')],
  'face-sad': [SKY, face('sad', 'frown', '<path class="f" d="M16.2 13c.9 1.1 1.3 1.9 1.3 2.4a1.3 1.3 0 0 1-2.6 0c0-.5.4-1.3 1.3-2.4z" style="fill:#6cc6ff"/>')],
  'face-sleep': [PURPLE, face('shut', 'o', '<path d="M17 3h3.5L17 6.5h3.5" stroke-width="1.5"/>')],
  'face-star': [GOLD, face('star', 'grin')],
  'face-party': [GOLD, face('happy', 'smile', '<path class="f" d="M15 2.5l4.5 4-5.8 1.2z" style="fill:#ff86b6"/>')],
  'face-grimace': [GOLD, face('dot', 'grimace')],
  'face-blush': [PINK, face('happy', 'smile', '<ellipse cx="7" cy="13.2" rx="1.6" ry="1" style="fill:#ff86b6;stroke:none"/><ellipse cx="17" cy="13.2" rx="1.6" ry="1" style="fill:#ff86b6;stroke:none"/>')],
  chat: [LIME, `${sh('M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v10a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3.5V17h0A1.5 1.5 0 0 1 4 15.5z')}<path d="M8 9h8M8 12.5h5"/>`],
  send: [LIME, sh('M3.5 11.3L20.5 4l-6.6 16.5-2.6-7z')],
  ball: [WHITE, `<circle class="a" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path class="f" d="M12 8.2l3 2.2-1.1 3.6h-3.8L9 10.4z"/><path d="M12 8.2V3.2M15 10.4l4.6-1.6M13.9 14l2.8 4M10.1 14l-2.8 4M9 10.4L4.4 8.8"/>`],
  umbrella: [PURPLE, `${sh('M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9z')}<path d="M12 12v7a2 2 0 0 1-4 0"/>`],
  cloud: [SKY, sh('M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.4A3.8 3.8 0 0 1 17.5 18.5z')],
  rain: [BLUE, `${sh('M7 14.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.4 3.8 3.8 0 0 1-.3 7.6z')}<path d="M8 17.5l-1 3M12 17.5l-1 3M16 17.5l-1 3"/>`],
  zzz: [PURPLE, '<path d="M4 10h5l-5 6h5M13 5h4l-4 5h4M16.5 15h3.5l-3.5 4.5h3.5"/>'],
  hand: [GOLD, sh('M7.5 12.5V6.4a1.4 1.4 0 0 1 2.8 0v4.8V4.9a1.4 1.4 0 0 1 2.8 0v6.3-5a1.4 1.4 0 0 1 2.8 0v5.6-3.2a1.4 1.4 0 0 1 2.8 0v6.2a7 7 0 0 1-7 7h-.6a6.6 6.6 0 0 1-5.4-2.8l-3-4.3a1.5 1.5 0 0 1 2.3-1.9z')],
  dumbbell: [GREY, `<rect class="a" x="3" y="8" width="4" height="8" rx="1.2"/><rect class="a" x="17" y="8" width="4" height="8" rx="1.2"/><rect x="3" y="8" width="4" height="8" rx="1.2"/><rect x="17" y="8" width="4" height="8" rx="1.2"/><path d="M7 12h10M1.5 10.5v3M22.5 10.5v3"/>`],
  wand: [PURPLE, '<path d="M4 20L15 9M13.5 7.5l3 3"/><path class="a" d="M18 2.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/><path d="M18 2.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8zM8 3.5v2M7 4.5h2M20 13v2M19 14h2"/>'],
  bell: [GOLD, `${sh('M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z')}<path d="M10 20.5a2 2 0 0 0 4 0M12 3v2"/>`],
  belloff: [GREY, `${sh('M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z')}<path d="M10 20.5a2 2 0 0 0 4 0M3.5 3.5l17 17" stroke-width="2.2"/>`],
  link: [SKY, '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'],
  plant: [GREEN, `<path class="a" d="M7 14h10l-1.3 7H8.3z"/><path d="M7 14h10l-1.3 7H8.3zM12 14V8"/>${sh('M12 9C12 5.5 9.5 3.5 6 3.5c0 3.5 2.5 5.5 6 5.5zM12 11c0-3 2-5 5.5-5 0 3-2 5-5.5 5z')}`],
  bike: [ORANGE, '<circle class="a" cx="6" cy="16" r="3.6"/><circle class="a" cx="18" cy="16" r="3.6"/><circle cx="6" cy="16" r="3.6"/><circle cx="18" cy="16" r="3.6"/><path d="M6 16l4-7h6l2 7M10 9l3 7h-7M15 6h2.5"/>'],
  watch: [PURPLE, `${sh('M7 9a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3z')}<path d="M9 6l.6-3h4.8l.6 3M9 18l.6 3h4.8l.6-3M12 10v2.2l1.4 1"/>`],
  shoe: [PINK, `${sh('M3 17v-6.5l4 .5 2.5 2.5 5 1.5 5.5 1V19H3z')}<path d="M3 17h17.5M10 13l1.5-1.5M12.5 14l1.5-1.5"/>`],
  bed: [BLUE, `<path class="a" d="M3 13h18v4H3z"/><path d="M3 7v12M21 13v6M3 13h18v4H3z"/>${sh('M5.5 13v-2.5a1.5 1.5 0 0 1 1.5-1.5h3a1.5 1.5 0 0 1 1.5 1.5V13')}`],
  scale: [GOLD, '<path d="M12 4v16M8 20h8M5 7h14M12 4.5l.01 0"/><path class="a" d="M2.5 14l2.5-6.5L7.5 14a2.5 2.5 0 0 1-5 0zM16.5 14L19 7.5l2.5 6.5a2.5 2.5 0 0 1-5 0z"/><path d="M2.5 14l2.5-6.5L7.5 14a2.5 2.5 0 0 1-5 0zM16.5 14L19 7.5l2.5 6.5a2.5 2.5 0 0 1-5 0z"/>'],
  inbox: [LIME, `${sh('M3.5 13l2.5-7.5h12l2.5 7.5V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19z')}<path d="M3.5 13H8l1.5 2.5h5L16 13h4.5M12 3v7M9.5 7.5L12 10l2.5-2.5"/>`],
  nope: [RED, '<circle class="a" cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="9"/><path d="M6 6l12 12" stroke-width="2.2"/>'],
  camera2: [PINK, `${sh('M3.5 8.5A1.5 1.5 0 0 1 5 7h2.5L9 4.5h6L16.5 7H19a1.5 1.5 0 0 1 1.5 1.5V18a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18z')}<circle cx="12" cy="13" r="3.5"/>`],
  user: [LIME, `<circle class="a" cx="12" cy="8" r="4"/><circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>`],
};

// ---------------------------------------------------------------------------
// Emoji → ícone
// ---------------------------------------------------------------------------
export const EMOJI = {
  '🔔': 'bell', '🔕': 'belloff', '🔗': 'link', '🪴': 'plant', '🚲': 'bike', '⌚': 'watch', '👟': 'shoe', '🛏️': 'bed', '🛏': 'bed', '⚖️': 'scale', '⚖': 'scale', '📥': 'inbox', '🙅': 'nope', '📸': 'camera2',
  '✨': 'sparkles', '✦': 'sparkle', '✅': 'check-circle', '✓': 'check', '✔': 'check', '✖': 'x', '❌': 'x-circle',
  '💳': 'card', '📌': 'pin', '🎉': 'party', '🎲': 'dice', '🤝': 'handshake', '⚡': 'zap', '🔁': 'repeat', '🔄': 'refresh',
  '🎯': 'target', '👑': 'crown', '⚔': 'swords', '📅': 'calendar', '📆': 'calendar', '🗓': 'calendar', '🐷': 'piggy',
  '🏆': 'trophy', '🏅': 'medal', '🏁': 'flag', '💚': 'heart-lime', '❤': 'heart', '💛': 'heart-gold', '🩷': 'heart-pink',
  '🤍': 'heart-white', '💞': 'hearts', '🫶': 'heart-hands', '💌': 'love-letter', '🔥': 'flame', '💸': 'cash-out', '💵': 'banknote',
  '🫙': 'jar', '💰': 'money-bag', '🪙': 'coin', '⏰': 'alarm', '🕒': 'clock', '🕰': 'clock', '⏳': 'hourglass', '🦆': 'duck',
  '🗑': 'trash', '🔒': 'lock', '🔐': 'lock-key', '🔑': 'key', '🎁': 'gift', '👗': 'dress', '👕': 'shirt', '✏': 'pencil', '✍': 'pencil',
  '🧾': 'receipt', '⚠': 'alert', '⛔': 'no-entry', '❔': 'question', '🌈': 'rainbow', '⚙': 'gear', '🛒': 'cart', '🛍': 'shopping-bag',
  '🍳': 'pan', '📝': 'note', '📄': 'doc', '📋': 'clipboard', '📜': 'scroll', '💎': 'gem', '☀': 'sun', '🌙': 'moon', '🌟': 'star-glow',
  '⭐': 'star', '📊': 'bar-chart', '📈': 'trend-up', '📉': 'trend-down', '🧘': 'lotus', '🔮': 'crystal-ball', '🏠': 'home',
  '✈': 'plane', '🌵': 'cactus', '👋': 'wave-hand', '👁': 'eye', '👀': 'eyes', '🙈': 'eye-off', '🌱': 'sprout', '📦': 'box',
  '🟢': 'dot-green', '🟡': 'dot-yellow', '🔴': 'dot-red', '🟠': 'dot-orange', '🕵': 'detective', '🔎': 'search', '🔍': 'search',
  '🔬': 'microscope', '📺': 'tv', '🚗': 'car', '🛵': 'scooter', '📷': 'camera', '📸': 'camera', '⏹': 'stop', '🏪': 'store',
  '🫧': 'bubbles', '🏦': 'bank', '🏛': 'columns', '💼': 'briefcase', '💡': 'bulb', '☕': 'coffee', '🏷': 'tag', '🧠': 'brain',
  '🚨': 'siren', '💪': 'muscle', '🎨': 'palette', '🎀': 'bow', '🛋': 'sofa', '💻': 'laptop', '📱': 'phone', '🛟': 'lifebuoy',
  '⏭': 'skip', '⏪': 'rewind', '↩': 'undo', '↺': 'replay', '🍰': 'cake', '🍕': 'pizza', '🧯': 'extinguisher', '💊': 'pill',
  '⌨': 'keyboard', '🍞': 'bread', '🎶': 'music', '🎵': 'music-note', '🔤': 'letters', '🎟': 'ticket', '✉': 'mail', '🧭': 'compass',
  '🍱': 'lunchbox', '🚶': 'walk', '🍧': 'ice-cream', '🎬': 'clapper', '🧽': 'sponge', '🍝': 'pasta', '💆': 'spa', '🎡': 'ferris',
  '🚪': 'logout', '🔌': 'plug', '🏺': 'vase', '🛡': 'shield', '♟': 'pawn', '📒': 'ledger', '📖': 'book-open', '📚': 'books',
  '🧱': 'bricks', '🎩': 'top-hat', '🕶': 'glasses', '🎈': 'balloon', '🌅': 'sunrise', '🏖': 'beach', '💍': 'ring', '🎮': 'gamepad',
  '🎓': 'grad', '🏔': 'mountain', '👶': 'baby', '🚀': 'rocket', '💥': 'burst', '👏': 'clap', '👌': 'ok-hand', '🤲': 'palms',
  '🙋': 'raise-hand', '👫': 'couple', '🍺': 'beer', '🎧': 'headphones', '💾': 'save', '🔊': 'speaker', '💧': 'drop', '🗂': 'folders',
  '♾': 'infinity', '🍽': 'utensils', '💅': 'polish', '🐾': 'paw', '🌻': 'sunflower', '🍓': 'strawberry', '🥑': 'avocado',
  '🦊': 'fox', '🐼': 'panda', '🐱': 'cat', '🐶': 'dog', '🦁': 'lion', '🐯': 'tiger', '🐨': 'koala', '🐸': 'frog', '🦄': 'unicorn',
  '🐙': 'octopus', '🦋': 'butterfly', '🐢': 'turtle', '🧭 ': 'compass',
  '🙂': 'face-smile', '😊': 'face-blush', '😄': 'face-grin', '😂': 'face-laugh', '😉': 'face-wink', '😎': 'face-cool', '😅': 'face-sweat',
  '😱': 'face-scream', '🙄': 'face-eyeroll', '🤔': 'face-think', '🤨': 'face-raised', '😏': 'face-smirk', '🤫': 'face-shh',
  '🥺': 'face-plead', '😟': 'face-worried', '😢': 'face-sad', '😭': 'face-sad', '😴': 'face-sleep', '🤩': 'face-star', '🥳': 'face-party',
  '😬': 'face-grimace', '💬': 'chat', '⚽': 'ball', '☔': 'umbrella', '🌧': 'rain', '☁': 'cloud', '💤': 'zzz',
  '🫡': 'face-smile', '🙌': 'palms', '👍': 'ok-hand', '🧑': 'user', '🏋': 'dumbbell', '🪄': 'wand',
};

export const hasIcon = (name) => !!I[name];
export const ICON_NAMES = Object.keys(I);

// Traços que ficam FORA da área colorida de cada ícone (medidos uma vez, por geometria).
// No modo escuro eles ganham cor clara (classe "o"); os que estão sobre a cor continuam escuros.
const OUT = {"sparkles":[2],"pin":[2],"party":[2],"handshake":[2],"crown":[2],"piggy":[2],"trophy":[2],"medal":[0],"flag":[0],"hearts":[2],"heart-hands":[2],"cash-out":[3],"jar":[2],"money-bag":[2],"alarm":[2],"duck":[4],"trash":[2],"lock":[2],"lock-key":[2],"key":[2],"gift":[2,3],"gear":[1],"cart":[2,3],"shopping-bag":[2],"pan":[2],"clipboard":[2],"scroll":[2],"sun":[2],"star-glow":[2],"trend-up":[1],"lotus":[2],"crystal-ball":[2],"cactus":[2],"wave-hand":[2],"eye-off":[3],"sprout":[0],"detective":[2,3,4],"search":[2],"microscope":[2],"tv":[2],"car":[3,4],"scooter":[0,1,4],"store":[2],"bubbles":[4],"bank":[2],"briefcase":[2],"bulb":[2],"coffee":[2],"columns":[2],"siren":[2],"bow":[2,3],"laptop":[2],"skip":[2],"cake":[2],"extinguisher":[2],"music-note":[0],"clapper":[2],"pasta":[2,3],"spa":[2],"ferris":[2],"door":[2],"plug":[2],"pawn":[2,3],"ledger":[2],"books":[4],"top-hat":[2],"balloon":[2],"sunrise":[1],"beach":[2],"ring":[3],"grad":[2],"rocket":[3],"clap":[2],"ok-hand":[2,3],"raise-hand":[0,1],"couple":[4],"beer":[2],"headphones":[0],"speaker":[2],"polish":[2],"sunflower":[0],"strawberry":[2],"panda":[0,1],"cat":[5],"unicorn":[2],"octopus":[2],"butterfly":[2],"turtle":[2],"face-scream":[7],"face-sleep":[4],"umbrella":[2],"rain":[2],"dumbbell":[4],"wand":[0,2],"bell":[2],"belloff":[2],"bike":[4],"watch":[2],"scale":[0],"user":[2]};
const SHAPE = /<(path|circle|rect|ellipse|line|polyline|polygon)\b([^>]*)>/g;
function markOut(name, body) {
  const idx = OUT[name];
  if (!idx) return body;
  let i = -1;
  return body.replace(SHAPE, (m, tag, attrs) => {
    i += 1;
    if (!idx.includes(i)) return m;
    return /\bclass="/.test(attrs) ? m.replace(/\bclass="/, 'class="o ') : `<${tag} class="o"${attrs}>`;
  });
}
const BODY = {};

/** SVG do ícone (tamanho segue o texto: 1em). */
export function gi(name, cls = '') {
  const key = I[name] ? name : 'sparkle';
  const def = I[key];
  const body = (BODY[key] ||= markOut(key, def[1]));
  return `<svg class="gi gi-${name}${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24" style="--ga:${def[0]}" aria-hidden="true" focusable="false">${body}</svg>`;
}

const keys = Object.keys(EMOJI).map((k) => k.trim()).filter(Boolean).sort((a, b) => b.length - a.length);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RE = new RegExp(`(?:${keys.map(esc).join('|')})[\\uFE0F\\uFE0E]?(?:\\u200D[\\u2640\\u2642]\\uFE0F?)?`, 'gu');
const nameOf = (m) => EMOJI[m.replace(/[️︎]|‍[♀♂]/gu, '')];

/** Troca emojis conhecidos de um trecho de HTML por ícones. */
export const emojiHtml = (html) => String(html).replace(RE, (m) => gi(nameOf(m) || 'sparkle'));
/** Remove emojis (para títulos, opções de lista e textos que não aceitam ícone). */
export const stripEmoji = (s) => String(s).replace(RE, '').replace(/\s{2,}/g, ' ').trim();
/** Nome do ícone de um emoji (ou null). */
export const iconFor = (emoji) => (emoji ? nameOf(String(emoji).trim()) || null : null);

// ---------------------------------------------------------------------------
// Troca automática em qualquer conteúdo que aparecer na tela
// ---------------------------------------------------------------------------
const tplCache = new Map();
function iconNode(name) {
  let t = tplCache.get(name);
  if (!t) { t = document.createElement('template'); t.innerHTML = gi(name); tplCache.set(name, t); }
  return t.content.firstChild.cloneNode(true);
}
const LETTER = /\p{L}/u;
const PICTO = /(?![©®™])\p{Extended_Pictographic}/u;
const ANY = `(?:${RE.source}|(?![©®™])\\p{Extended_Pictographic}(?:\\uFE0F|\\u200D\\p{Extended_Pictographic})*)`;
const RE_DROP = new RegExp(`^${ANY}\\s*|\\s*${ANY}`, 'gu');
/** Tira os emojis de uma frase sem colar palavras nem deixar espaço sobrando. */
export const dropEmoji = (s) => s.replace(RE_DROP, '').replace(/ {2,}/g, ' ');
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'NOSCRIPT', 'CODE', 'PRE']);
const STRIP = new Set(['OPTION', 'TITLE']);

function fixText(node) {
  const s = node.nodeValue;
  if (!s) return;
  const hit = PICTO.test(s) || RE.test(s);
  RE.lastIndex = 0;
  if (!hit) return;
  const parent = node.parentNode;
  if (!parent || SKIP.has(parent.nodeName) || parent.closest?.('[contenteditable],.no-gi')) return;
  if (STRIP.has(parent.nodeName) || parent.namespaceURI === 'http://www.w3.org/2000/svg') { node.nodeValue = stripEmoji(s); return; }
  // Emoji no meio de uma frase é enfeite: sai, e o texto fica limpo. Só vira ícone quando está
  // sozinho no seu lugar (ícone de categoria, avatar, medalha, ilustração de tela vazia).
  if (LETTER.test(s.replace(RE, '')) && !parent.closest?.('.keep-gi')) { node.nodeValue = dropEmoji(s); return; }
  if (!RE.test(s)) { RE.lastIndex = 0; return; }
  RE.lastIndex = 0;
  const frag = document.createDocumentFragment();
  let last = 0;
  s.replace(RE, (m, idx) => {
    if (idx > last) frag.appendChild(document.createTextNode(s.slice(last, idx)));
    frag.appendChild(iconNode(nameOf(m) || 'sparkle'));
    last = idx + m.length;
    return m;
  });
  if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
  parent.replaceChild(frag, node);
}
const ATTRS = ['title', 'aria-label', 'placeholder', 'alt'];
function fixAttrs(el) {
  for (const a of ATTRS) { const v = el.getAttribute?.(a); if (v && RE.test(v)) { RE.lastIndex = 0; el.setAttribute(a, stripEmoji(v)); } RE.lastIndex = 0; }
  if ((el.nodeName === 'INPUT') && el.type === 'button' && RE.test(el.value)) { RE.lastIndex = 0; el.value = stripEmoji(el.value); }
  RE.lastIndex = 0;
}

export function iconize(root = document.body) {
  if (!root) return;
  if (root.nodeType === 3) return fixText(root);
  if (root.nodeType !== 1 && root.nodeType !== 11) return;
  if (root.nodeType === 1) fixAttrs(root);
  root.querySelectorAll?.('[title],[aria-label],[placeholder],[alt]').forEach(fixAttrs);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const list = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) list.push(n);
  list.forEach(fixText);
  if (document.title && RE.test(document.title)) { RE.lastIndex = 0; document.title = stripEmoji(document.title); }
  RE.lastIndex = 0;
}

let observer = null;
/** Liga a troca automática (chamado uma vez em cada página). */
export function autoIconize() {
  if (observer || typeof MutationObserver === 'undefined') return;
  iconize(document.body);
  observer = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'characterData') fixText(m.target);
      else m.addedNodes.forEach((n) => iconize(n));
    }
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
}
