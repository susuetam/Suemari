// Ícones vetoriais do Suemari: traço fino (currentColor) + UM detalhe de destaque (.a), igual ao menu lateral.
// Substituem todos os emojis do site: os mesmos em qualquer celular ou computador.
// `gi(nome)` devolve o SVG; `iconize(raiz)` troca emojis de qualquer texto já na tela.
// Classes no desenho: .a = detalhe de destaque (cor vem do CSS: --gi-acc), .f = pontinho sólido.
// Tupla: [cor própria | null, corpo]. Só vira --ga quando a cor é o significado do ícone.

const I = {
  sparkles: [null, '<path class="a" d="M10 6.5Q10.8 12.7 16.8 13.5Q10.8 14.3 10 20.5Q9.2 14.3 3.2 13.5Q9.2 12.7 10 6.5Z"/><path d="M18 2.8v4.4M15.8 5h4.4"/><path d="M19.5 14.5v3M18 16h3"/>'],
  sparkle: [null, '<path d="M12 3Q13 11 21 12Q13 13 12 21Q11 13 3 12Q11 11 12 3Z"/><circle class="a" cx="12" cy="12" r="1.8"/>'],
  'check-circle': [null, '<circle cx="12" cy="12" r="9"/><path d="M8 12.4l2.8 2.8L16.2 9.4"/><circle class="a" cx="10.8" cy="15.2" r="1.5"/>'],
  check: [null, '<path d="M4.5 12.5l5 5L19.5 6.5"/><circle class="a" cx="9.5" cy="17.5" r="1.6"/>'],
  x: [null, '<path d="M5.5 5.5l13 13M18.5 5.5l-13 13"/><circle class="a" cx="12" cy="12" r="1.8"/>'],
  'x-circle': [null, '<circle cx="12" cy="12" r="9"/><path d="M8.8 8.8l6.4 6.4M15.2 8.8l-6.4 6.4"/><circle class="a" cx="12" cy="12" r="1.6"/>'],
  card: [null, '<rect x="2.5" y="4.5" width="19" height="15" rx="3.5"/><rect class="a" x="2.5" y="8.5" width="19" height="3.5"/><path d="M6.5 16h3"/>'],
  pin: [null, '<rect class="a" x="8" y="3.5" width="8" height="3" rx="1.2"/><path d="M10 6.5v3L7 12.5h10l-3-3v-3M12 12.5V21"/>'],
  party: [null, '<path d="M3.8 20.5l4.8-12.4 7.6 7.6z"/><path d="M13 3.5l.6 2.2M20.5 10.2l-2.2.5M10.8 9.2c1.1-2 1.1-4 0-5.2M14.8 13.2c2-1.1 4-1.1 5.2 0"/><circle class="a" cx="18.2" cy="5.2" r="1.5"/>'],
  dice: [null, '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><circle class="f" cx="8.3" cy="8.3" r="1.2"/><circle class="f" cx="15.7" cy="15.7" r="1.2"/><circle class="a" cx="12" cy="12" r="1.7"/>'],
  handshake: [null, '<path class="a" d="M2.5 4h3.6l.4 9.5H2z"/><path d="M21.5 4h-3.4l-.5 9.5H22zM11 17l2 2a1 1 0 1 0 3-3M14 14l2.5 2.5a1 1 0 1 0 3-3L15.6 9.6a3 3 0 0 0-4.2 0l-.9.9a1 1 0 1 1-3-3l2.8-2.8a5.8 5.8 0 0 1 7-.9l.5.3a2 2 0 0 0 1.4.2M6.5 13.5l2 2 3 3a1 1 0 1 1-3 3"/>'],
  zap: [null, '<path d="M13.2 2.5L4.5 13.6H11l-1 7.9 8.6-11.1h-6.4z"/><circle class="a" cx="18.8" cy="5.2" r="1.5"/>'],
  repeat: [null, '<path d="M17 2.8l3 3-3 3M4 11.3v-.8a4.7 4.7 0 0 1 4.7-4.7H20M7 21.2l-3-3 3-3M20 12.7v.8a4.7 4.7 0 0 1-4.7 4.7H4"/><circle class="a" cx="12" cy="12" r="1.6"/>'],
  refresh: [null, '<path d="M20 11a8 8 0 0 0-14.7-3.6M4 4v4h4M4 13a8 8 0 0 0 14.7 3.6M20 20v-4h-4"/><circle class="a" cx="12" cy="12" r="1.6"/>'],
  target: [null, '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.75"/><circle class="a" cx="12" cy="12" r="1.6"/>'],
  crown: [null, '<path d="M3.5 8l4.5 4 4-7 4 7 4.5-4-1.7 10H5.2zM5.5 21h13"/><circle class="a" cx="12" cy="14.2" r="1.6"/>'],
  swords: [null, '<path d="M4 4l13 13M20 4L7 17M12.8 17.2l4.4-4.4M11.2 17.2L6.8 12.8M15 15l3.5 3.5M9 15l-3.5 3.5"/><circle class="a" cx="19.6" cy="19.6" r="1.4"/><circle class="a" cx="4.4" cy="19.6" r="1.4"/>'],
  calendar: [null, '<rect x="3.5" y="5" width="17" height="15.5" rx="2.6"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2"/><rect class="a" x="13.2" y="13.2" width="3.4" height="3.4" rx="1"/>'],
  piggy: [null, '<path d="M5 12.3c0-3.3 3-5.3 7-5.3s7 2 7 5.3c0 2-1 3.6-2.5 4.6V19h-3v-1.5H10.5V19h-3v-2.2C6 15.8 5 14.3 5 12.3zM19 11h2v3.2h-2M15.3 7.6l.8-2.4 2 2.2M5 11.3c-1.4 0-2.3-.7-2.5-1.9"/><circle class="f" cx="15.2" cy="11" r=".95"/><circle class="a" cx="11" cy="3.9" r="1.5"/>'],
  trophy: [null, '<path d="M7.5 3.5h9v6.5a4.5 4.5 0 0 1-9 0zM7.5 5.5h-3v1.5a3 3 0 0 0 3 3M16.5 5.5h3v1.5a3 3 0 0 1-3 3M12 14.5V18M8 20.5h8"/><circle class="a" cx="12" cy="8" r="1.6"/>'],
  medal: [null, '<path d="M8 2.8l3.2 6.2M16 2.8L12.8 9"/><circle cx="12" cy="15" r="6"/><circle class="a" cx="12" cy="15" r="2.2"/>'],
  flag: [null, '<path d="M5.5 21.5v-18M5.5 4.5h13l-2.6 4 2.6 4h-13"/><rect class="a" x="8.5" y="7" width="4.2" height="2.8" rx=".9"/>'],
  heart: [null, '<path d="M12 20.2s-7.6-4.6-7.6-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.6 2.8c0 5.5-7.6 10.1-7.6 10.1z"/><circle class="a" cx="8.2" cy="10.2" r="1.3"/>'],
  'heart-lime': [null, '<path d="M12 20.2s-7.6-4.6-7.6-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.6 2.8c0 5.5-7.6 10.1-7.6 10.1z"/><circle class="a" cx="12" cy="12.6" r="1.9"/>'],
  'heart-gold': [null, '<path d="M12 20.2s-7.6-4.6-7.6-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.6 2.8c0 5.5-7.6 10.1-7.6 10.1z"/><path class="a" d="M12 7.3a4.4 4.4 0 0 1 7.6 2.8c0 5.5-7.6 10.1-7.6 10.1z"/>'],
  'heart-pink': [null, '<path d="M12 20.2s-7.6-4.6-7.6-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.6 2.8c0 5.5-7.6 10.1-7.6 10.1z"/><path class="a" d="M12 16.4s-3-1.8-3-4a1.7 1.7 0 0 1 3-.9 1.7 1.7 0 0 1 3 .9c0 2.2-3 4-3 4z"/>'],
  'heart-white': [null, '<path d="M12 20.2s-7.6-4.6-7.6-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.6 2.8c0 5.5-7.6 10.1-7.6 10.1z"/><path class="a" d="M8.6 15.4L12 20.2l3.4-4.8z"/>'],
  hearts: [null, '<path d="M9 20s-6-3.7-6-8.1A3.5 3.5 0 0 1 9 9.6a3.5 3.5 0 0 1 6 2.3c0 4.4-6 8.1-6 8.1z"/><path class="a" d="M17.5 12.5s-3-1.8-3-4a1.7 1.7 0 0 1 3-.9 1.7 1.7 0 0 1 3 .9c0 2.2-3 4-3 4z"/>'],
  'heart-hands': [null, '<path class="a" d="M12 14s-3.3-1.9-3.3-4.4a1.9 1.9 0 0 1 3.3-1.1 1.9 1.9 0 0 1 3.3 1.1c0 2.5-3.3 4.4-3.3 4.4z"/><path d="M2.5 11.5l3.4 6.6a2.6 2.6 0 0 0 2.3 1.4H12M21.5 11.5l-3.4 6.6a2.6 2.6 0 0 1-2.3 1.4H12"/>'],
  'love-letter': [null, '<rect x="2.5" y="4.5" width="19" height="15" rx="2.6"/><path d="M3 6l9 6 9-6"/><path class="a" d="M12 17.6s-2.7-1.6-2.7-3.4a1.35 1.35 0 0 1 2.7-.4 1.35 1.35 0 0 1 2.7.4c0 1.8-2.7 3.4-2.7 3.4z"/>'],
  flame: [null, '<path d="M12 21c-3.8 0-6.5-2.6-6.5-6 0-3.4 2.8-5 3.5-9 2.2 1.2 3.2 2.9 3.4 4.8 1-.8 1.5-1.9 1.7-3.2 2.3 1.7 4.4 4.4 4.4 7.4 0 3.4-2.7 6-6.5 6z"/><path class="a" d="M12 20c-1.7 0-2.8-1.1-2.8-2.6 0-1.6 1.4-2.3 2.8-4 1.4 1.7 2.8 2.4 2.8 4 0 1.5-1.1 2.6-2.8 2.6z"/>'],
  'cash-out': [null, '<rect x="2.5" y="7" width="14.5" height="10" rx="2"/><circle class="a" cx="9.75" cy="12" r="2.2"/><path d="M19.5 8.8l2.8 3.2-2.8 3.2"/>'],
  banknote: [null, '<rect x="2.5" y="6" width="19" height="12" rx="2.2"/><circle class="a" cx="12" cy="12" r="2.6"/><circle class="f" cx="6" cy="12" r=".9"/><circle class="f" cx="18" cy="12" r=".9"/>'],
  jar: [null, '<path d="M6.5 8h11v10.5A2.5 2.5 0 0 1 15 21H9a2.5 2.5 0 0 1-2.5-2.5z"/><rect x="7.5" y="3.5" width="9" height="4.5" rx="1.2"/><circle class="a" cx="12" cy="14.2" r="2.2"/>'],
  'money-bag': [null, '<path class="a" d="M9.2 7.5L8 3.8h8l-1.2 3.7z"/><path d="M9 7.5c-3.5 2.5-5.5 6-5.5 9 0 3 2.2 4.5 4.5 4.5h8c2.3 0 4.5-1.5 4.5-4.5 0-3-2-6.5-5.5-9M13.7 12.6a2 2 0 0 0-1.7-.7c-1.1 0-1.9.6-1.9 1.4 0 1.9 3.9 1 3.9 2.9 0 .8-.9 1.4-2 1.4a2 2 0 0 1-1.8-.8M12 10.8v1M12 17.5v1"/>'],
  coin: [null, '<circle cx="12" cy="12" r="9"/><path d="M14.4 9.6a2.6 2.2 0 0 0-2.4-.9c-1.3 0-2.2.7-2.2 1.6 0 2.2 4.4 1.2 4.4 3.4 0 .9-1 1.6-2.3 1.6-1 0-1.9-.4-2.3-1M12 7v1.7M12 15.3V17"/><circle class="a" cx="18.4" cy="5.6" r="1.4"/>'],
  alarm: [null, '<circle cx="12" cy="13.5" r="7"/><path d="M12 9.6v4l2.6 1.6M7.5 19.8L6 22M16.5 19.8L18 22"/><circle class="a" cx="5" cy="5.2" r="2"/><circle class="a" cx="19" cy="5.2" r="2"/>'],
  clock: [null, '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.4 2"/><circle class="a" cx="12" cy="12" r="1.5"/>'],
  hourglass: [null, '<path d="M6 3h12M6 21h12M7 3.5c0 4.5 5 5.5 5 8.5s-5 4-5 8.5h10c0-4.5-5-5.5-5-8.5s5-4 5-8.5"/><path class="a" d="M9.4 20c.5-1.9 1.4-2.7 2.6-2.7s2.1.8 2.6 2.7z"/>'],
  duck: [null, '<g transform="translate(-1.6 .2)"><path d="M2.8 9.6Q6.8 10.2 11.8 9.9A4.6 4.6 0 1 1 18.6 9.9C20.6 11 21.6 13.2 21 15.6 20.2 19 16.5 20.8 12.4 20.8 7 20.8 3.8 18 3.8 14.6 3.8 12.6 3.4 11 2.8 9.6Z"/><path d="M8 13.6c0 2.1 1.7 3.5 3.8 3.5"/><path class="a" d="M20 4.7 24.4 6.9 20 9.1z"/><circle class="f" cx="16.2" cy="6.1" r="1"/></g>'],
  trash: [null, '<path d="M4 6.5h16M6 6.5l1 12.7A2 2 0 0 0 9 21h6a2 2 0 0 0 2-1.8L18 6.5M10 10.5v6M14 10.5v6"/><rect class="a" x="9.2" y="3.2" width="5.6" height="3.3" rx="1"/>'],
  lock: [null, '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2.6"/><path d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9"/><circle class="a" cx="12" cy="15" r="1.6"/><path d="M12 16.6v1.8"/>'],
  'lock-key': [null, '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2.6"/><path d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9M12 16.8V19M12 18.4h1.6"/><circle class="a" cx="12" cy="14.6" r="1.9"/>'],
  key: [null, '<circle cx="7.5" cy="16.5" r="4.2"/><path d="M10.6 13.4L20.5 3.5M16.8 7.2l2.6 2.6M14 10l2.2 2.2"/><circle class="a" cx="7.5" cy="16.5" r="1.4"/>'],
  gift: [null, '<rect x="4" y="11" width="16" height="10" rx="1.6"/><rect x="3" y="7.5" width="18" height="3.5" rx="1.2"/><rect class="a" x="10.8" y="7.5" width="2.4" height="13.5" rx=".8"/><path d="M12 7.5c-1-2.8-4.6-4.4-5.6-2.2-.7 1.6 1.6 2.2 5.6 2.2zM12 7.5c1-2.8 4.6-4.4 5.6-2.2.7 1.6-1.6 2.2-5.6 2.2z"/>'],
  dress: [null, '<path d="M9.2 3l.9 6.2-1.4 4.3L4 20.5h16l-4.7-7-1.4-4.3.9-6.2M10.1 9.2c1.2 1.4 2.6 1.4 3.8 0"/><rect class="a" x="8.6" y="13" width="6.8" height="2" rx=".8"/>'],
  shirt: [null, '<path d="M8.5 3.5L3 6.5l2 4 2.5-1V20.5h9V9.5l2.5 1 2-4-5.5-3a3.6 3.6 0 0 1-7 0z"/><rect class="a" x="9.6" y="12.5" width="3.4" height="3.4" rx=".9"/>'],
  pencil: [null, '<path d="M4 20h4L18.6 9.4a2.1 2.1 0 0 0-4-4L4 16zM13.4 6.6l4 4"/><path class="a" d="M4 16l4 4H4z"/>'],
  receipt: [null, '<path d="M5.5 3h13v18l-2.2-1.4-2.2 1.4-2.1-1.4L9.9 21l-2.2-1.4L5.5 21zM9 8h6M9 11.2h6"/><rect class="a" x="9" y="14" width="3.4" height="2.2" rx=".7"/>'],
  alert: [null, '<path d="M10.3 4.2L2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0zM12 9.5v4"/><circle class="a" cx="12" cy="16.6" r="1.3"/>'],
  'no-entry': [null, '<circle cx="12" cy="12" r="9"/><rect class="a" x="7" y="10.8" width="10" height="2.4" rx="1.2"/>'],
  question: [null, '<circle cx="12" cy="12" r="9"/><path d="M9.4 9.4a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.4-2.6 4"/><circle class="a" cx="12" cy="17" r="1.2"/>'],
  rainbow: [null, '<path d="M2.5 18.5a9.5 9.5 0 0 1 19 0" stroke="#ff5d73"/><path d="M5.5 18.5a6.5 6.5 0 0 1 13 0" stroke="#ffd60a"/><path d="M8.5 18.5a3.5 3.5 0 0 1 7 0" stroke="#5fd39a"/>'],
  gear: [null, '<path d="M10.4 5.6L10.59 3.11H13.41L13.6 5.6L15.4 6.34L17.29 4.72L19.28 6.71L17.66 8.6L18.4 10.4L20.89 10.59V13.41L18.4 13.6L17.66 15.4L19.28 17.29L17.29 19.28L15.4 17.66L13.6 18.4L13.41 20.89H10.59L10.4 18.4L8.6 17.66L6.71 19.28L4.72 17.29L6.34 15.4L5.6 13.6L3.11 13.41V10.59L5.6 10.4L6.34 8.6L4.72 6.71L6.71 4.72L8.6 6.34z"/><circle class="a" cx="12" cy="12" r="2.6"/>'],
  cart: [null, '<path d="M2.5 3.5h2.6l2.2 11a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 1.9-1.5L20.5 8H6"/><circle class="a" cx="10" cy="20" r="1.5"/><circle class="a" cx="17" cy="20" r="1.5"/>'],
  'shopping-bag': [null, '<path d="M5 7.5h14l-1 12.2a1.6 1.6 0 0 1-1.6 1.3H7.6A1.6 1.6 0 0 1 6 19.7z"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10"/><rect class="a" x="10" y="13.5" width="4" height="3" rx="1"/>'],
  pan: [null, '<circle cx="9.5" cy="12" r="7"/><path d="M16.5 12H22"/><circle class="a" cx="9.5" cy="12" r="2.6"/>'],
  note: [null, '<path d="M5.5 4h13A1.5 1.5 0 0 1 20 5.5V14l-6 6H5.5A1.5 1.5 0 0 1 4 18.5v-13A1.5 1.5 0 0 1 5.5 4z"/><path class="a" d="M20 14h-4.5a1.5 1.5 0 0 0-1.5 1.5V20z"/><path d="M7.5 9h9M7.5 12.5h5"/>'],
  doc: [null, '<path d="M6.5 3H14l4.5 4.5v12a1.5 1.5 0 0 1-1.5 1.5H6.5A1.5 1.5 0 0 1 5 19.5v-15A1.5 1.5 0 0 1 6.5 3z"/><path class="a" d="M14 3v4.5h4.5z"/><path d="M8.5 12h7M8.5 15.5h7M8.5 18.5h3"/>'],
  clipboard: [null, '<rect x="5" y="4.5" width="14" height="16.5" rx="2.5"/><rect class="a" x="9" y="2.5" width="6" height="4" rx="1.2"/><path d="M8.5 11h7M8.5 14.5h7M8.5 18h4"/>'],
  scroll: [null, '<path d="M7 6.5v11M17 6.5v11M10 10.5h4M10 13.5h4"/><rect x="4.5" y="3.5" width="15" height="3.5" rx="1.75"/><rect class="a" x="4.5" y="17" width="15" height="3.5" rx="1.75"/>'],
  gem: [null, '<path d="M6.5 4h11l4 5L12 20.5 2.5 9z"/><path d="M2.5 9h19M9 9l3 11.5L15 9"/><path class="a" d="M9.5 4h5L16 9H8z"/>'],
  sun: [null, '<circle class="a" cx="12" cy="12" r="4"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/>'],
  moon: [null, '<path d="M20 14.8A8.2 8.2 0 1 1 9.2 4a6.6 6.6 0 0 0 10.8 10.8z"/><path class="a" d="M18 3.5l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6z"/>'],
  'star-glow': [null, '<path d="M10.5 6.3L12.4 10.8L17.3 11.3L13.6 14.5L14.7 19.3L10.5 16.8L6.3 19.3L7.4 14.5L3.7 11.3L8.6 10.8z"/><path class="a" d="M19 2.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/>'],
  star: [null, '<path d="M12 3.8L14.4 9.5L20.6 10L15.9 14.1L17.3 20.1L12 16.9L6.7 20.1L8.1 14.1L3.4 10L9.6 9.5z"/><path class="a" d="M12 9.5L12.9 11.6L15.1 11.8L13.4 13.3L13.9 15.5L12 14.3L10.1 15.5L10.6 13.3L8.9 11.8L11.1 11.6z"/>'],
  'bar-chart': [null, '<path d="M3 20.5h18"/><rect x="3.3" y="12.5" width="3" height="8" rx="1"/><rect class="a" x="10.5" y="3.5" width="3" height="17" rx="1"/><rect x="17.7" y="8.5" width="3" height="12" rx="1"/>'],
  'trend-up': [null, '<path d="M3 17.5l6-6.5 4 3.5 6.5-7.5"/><path class="a" d="M21 4v7h-7z"/>'],
  'trend-down': [null, '<path d="M3 6.5l6 6.5 4-3.5 6.5 7.5"/><path class="a" d="M21 20v-7h-7z"/>'],
  lotus: [null, '<path class="a" d="M12 18.5c-2.5-1.8-3.6-4.2-3.6-7S10 6.3 12 4.5c2 1.8 3.6 4.2 3.6 7s-1.1 5.2-3.6 7z"/><path d="M12 18.5c-3.8.3-7.2-1.7-8.5-5.2 2.2-.6 4.2-.3 5.5.6M12 18.5c3.8.3 7.2-1.7 8.5-5.2-2.2-.6-4.2-.3-5.5.6M5 21h14"/>'],
  'crystal-ball': [null, '<circle cx="12" cy="10.5" r="7"/><path d="M8.6 8.4a3.8 3.8 0 0 1 3-2.4M6.5 21h11l-1.6-3.8H8.1z"/><path class="a" d="M14.5 9.5l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z"/>'],
  home: [null, '<path d="M3.5 11 12 3.5 20.5 11"/><path d="M5.5 9.5V19a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9.5"/><rect class="a" x="9.75" y="13.5" width="4.5" height="7" rx="1.25"/>'],
  plane: [null, '<path d="M10.5 13.5L3 11.2 4.2 9.8l7.8.6 4.6-5.2a2 2 0 0 1 3 2.6l-4.9 4.8.4 7.9-1.4 1.1-2.2-7.4-3.6 3.6.3 2.6-1.2 1-1.7-3.3L2.2 16.8l1-1.2 2.6.3z"/><circle class="a" cx="15.5" cy="8.5" r="1.3"/>'],
  cactus: [null, '<path d="M9.5 17V6a2.5 2.5 0 0 1 5 0v11M14.5 12.5h1.8a2.2 2.2 0 0 0 2.2-2.2V8.5a1.4 1.4 0 0 0-2.8 0V10h-1.2M9.5 14.5H7.7a2.2 2.2 0 0 1-2.2-2.2v-1.8a1.4 1.4 0 0 1 2.8 0V12h1.2"/><path class="a" d="M7.5 17h9l-.9 4.3H8.4z"/>'],
  'wave-hand': [null, '<path d="M7.5 12.5V6.4a1.4 1.4 0 0 1 2.8 0v4.8V4.9a1.4 1.4 0 0 1 2.8 0v6.3-5a1.4 1.4 0 0 1 2.8 0v5.6-3.2a1.4 1.4 0 0 1 2.8 0v6.2a7 7 0 0 1-7 7h-.6a6.6 6.6 0 0 1-5.4-2.8l-3-4.3a1.5 1.5 0 0 1 2.3-1.9z"/><path class="a" d="M3.5 6.5a5 5 0 0 1 2-2.8M20.5 3.8a4 4 0 0 1 1 1.8"/>'],
  eye: [null, '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle class="a" cx="12" cy="12" r="3"/><circle class="f" cx="12" cy="12" r="1"/>'],
  'eye-off': [null, '<path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/><path class="a" d="M4 4l16 16"/>'],
  eyes: [null, '<ellipse cx="8" cy="12" rx="4" ry="5.6"/><ellipse cx="16" cy="12" rx="4" ry="5.6"/><circle class="a" cx="9.2" cy="12.6" r="1.7"/><circle class="a" cx="17.2" cy="12.6" r="1.7"/>'],
  sprout: [null, '<path d="M12 21v-9M8 21h8"/><path d="M12 12C12 8 9 6 5 6c0 4 3 6 7 6z"/><path class="a" d="M12 15c0-3.2 2.4-5 6.5-5 0 3.2-2.4 5-6.5 5z"/>'],
  box: [null, '<path d="M3.5 7.5v9L12 21l8.5-4.5v-9M12 12v9"/><path class="a" d="M3.5 7.5L12 12l8.5-4.5L12 3z"/>'],
  'dot-green': ['#5fd39a', '<circle cx="12" cy="12" r="6.5" fill="#5fd39a" stroke="none"/>'],
  'dot-yellow': ['#ffd60a', '<circle cx="12" cy="12" r="6.5" fill="#ffd60a" stroke="none"/>'],
  'dot-red': ['#ff5d73', '<circle cx="12" cy="12" r="6.5" fill="#ff5d73" stroke="none"/>'],
  'dot-orange': ['#ff9f43', '<circle cx="12" cy="12" r="6.5" fill="#ff9f43" stroke="none"/>'],
  detective: [null, '<path d="M3.5 10.5h17"/><path class="a" d="M7 10.5l1-5a1.5 1.5 0 0 1 1.5-1.2L12 5l2.5-.7A1.5 1.5 0 0 1 16 5.5l1 5z"/><circle cx="8.2" cy="16" r="2.8"/><circle cx="15.8" cy="16" r="2.8"/><path d="M11 15.6h2"/>'],
  search: [null, '<circle cx="10.5" cy="10.5" r="6.5"/><path class="a" d="M16.1 14.3L20.9 19.1 19.1 20.9 14.3 16.1z"/>'],
  microscope: [null, '<path class="a" d="M8.5 3.5l3.8 1.4-2.8 7.6-3.8-1.4z"/><path d="M9.5 12.5l-.8 2.2M7 18h6M4.5 21h15M13 21a6.5 6.5 0 0 0 2.5-11.2"/>'],
  tv: [null, '<rect x="2.5" y="6.5" width="19" height="13" rx="2.6"/><path d="M8 2.5l4 4 4-4"/><path class="a" d="M10.5 10.5v5l4-2.5z"/>'],
  car: [null, '<path d="M3.5 16v-3.5l2-5.2A2 2 0 0 1 7.4 6h9.2a2 2 0 0 1 1.9 1.3l2 5.2V16z"/><path d="M3.5 12.5h17"/><circle class="f" cx="7" cy="14.4" r=".9"/><circle class="f" cx="17" cy="14.4" r=".9"/><rect class="a" x="5" y="16" width="3" height="4.5" rx="1"/><rect class="a" x="16" y="16" width="3" height="4.5" rx="1"/>'],
  scooter: [null, '<path d="M3.5 10.5h8M11.5 10.5l2 7M8 17.5h5.5M5.5 15V10.5M18.5 17.5l-2.5-11M13.5 6.5H17"/><circle class="a" cx="5.5" cy="17.5" r="2.5"/><circle class="a" cx="18.5" cy="17.5" r="2.5"/>'],
  camera: [null, '<path d="M3 8.5a2 2 0 0 1 2-2h2.3L9 4h6l1.7 2.5H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle class="a" cx="12" cy="13" r="3.6"/>'],
  stop: [null, '<rect x="4" y="4" width="16" height="16" rx="3.5"/><rect class="a" x="9" y="9" width="6" height="6" rx="1.5"/>'],
  store: [null, '<path d="M3.5 9.5L5 4h14l1.5 5.5a2.6 2.6 0 0 1-4.3 2 2.6 2.6 0 0 1-4.2 0 2.6 2.6 0 0 1-4.2 0 2.6 2.6 0 0 1-4.3-2z"/><path d="M5 12.5v8h14v-8"/><rect class="a" x="10" y="14.5" width="4" height="6" rx="1"/>'],
  bubbles: [null, '<path d="M5.5 3.5h7a2 2 0 0 1 2 2V9a2 2 0 0 1-2 2H9l-3.5 3v-3a2 2 0 0 1-2-2V5.5a2 2 0 0 1 2-2z"/><path class="a" d="M13 13h6.5a2 2 0 0 1 2 2v2.5a2 2 0 0 1-2 2H18l-2 2.5-.5-2.5H13a2 2 0 0 1-2-2V15a2 2 0 0 1 2-2z"/>'],
  bank: [null, '<path class="a" d="M3 9.5L12 4l9 5.5z"/><path d="M6 12v5.5M12 12v5.5M18 12v5.5M3 20.5h18M4.5 17.5h15"/>'],
  briefcase: [null, '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18"/><rect class="a" x="10.5" y="11" width="3" height="3.2" rx=".8"/>'],
  bulb: [null, '<path d="M9.5 16.5c0-2.2-3.5-3.5-3.5-7.5a6 6 0 0 1 12 0c0 4-3.5 5.3-3.5 7.5"/><path class="a" d="M9.5 16.5h5v2.5a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1z"/><path d="M10.5 22h3"/>'],
  coffee: [null, '<path d="M4.5 10h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM15.5 11.5H17a2.3 2.3 0 0 1 0 4.6h-1.5M8 3c-.8 1 .8 2 0 3.2M12 3c-.8 1 .8 2 0 3.2"/><ellipse class="a" cx="10" cy="10" rx="5.5" ry="1.4"/>'],
  tag: [null, '<path d="M3 12.2V4.5A1.5 1.5 0 0 1 4.5 3h7.7l8.6 8.6a1.6 1.6 0 0 1 0 2.2l-6.9 6.9a1.6 1.6 0 0 1-2.2 0z"/><circle class="a" cx="7.8" cy="7.8" r="1.6"/>'],
  brain: [null, '<path d="M12 5.2A3.2 3.2 0 0 0 6.2 6.5 3.4 3.4 0 0 0 4 12a3.4 3.4 0 0 0 2.2 5.4A3.2 3.2 0 0 0 12 19zM12 5.2a3.2 3.2 0 0 1 5.8 1.3A3.4 3.4 0 0 1 20 12a3.4 3.4 0 0 1-2.2 5.4A3.2 3.2 0 0 1 12 19M8.5 9.5A2.2 2.2 0 0 1 10 11.6M15.5 9.5a2.2 2.2 0 0 0-1.5 2.1M8.5 15H10M14 15h1.5"/><path class="a" d="M12 5.2V19"/>'],
  columns: [null, '<path d="M3 20.5h18M3.5 4.5h17"/><rect x="4.5" y="7" width="3.5" height="11" rx=".8"/><rect class="a" x="10.25" y="7" width="3.5" height="11" rx=".8"/><rect x="16" y="7" width="3.5" height="11" rx=".8"/>'],
  siren: [null, '<path d="M6.5 18v-5.5a5.5 5.5 0 0 1 11 0V18z"/><path d="M4.5 21h15v-3h-15zM12 2.5v1.5M3.5 6.5l1.5 1.2M20.5 6.5L19 7.7"/><path class="a" d="M10 18v-5.5a2 2 0 0 1 4 0V18z"/>'],
  muscle: [null, '<path d="M5 21v-7a6 6 0 0 1 2-4.5V6a2.2 2.2 0 0 1 4.4 0v2.6c3.6-.6 7 1.6 7.6 5.4.6 3.8-1.2 7-4.6 7z"/><circle class="a" cx="14" cy="14" r="1.9"/>'],
  palette: ['#b69cff', '<path d="M12 3a9 9 0 0 0 0 18c1.4 0 2-.8 2-1.8 0-1.4-1.4-1.8-1.4-3 0-1 .8-1.7 1.9-1.7H17a4 4 0 0 0 4-4C21 6.4 17 3 12 3z"/><circle cx="7.5" cy="11.5" r="1.4" fill="#ff5d73" stroke="none"/><circle cx="10" cy="7.4" r="1.4" fill="#ffd60a" stroke="none"/><circle cx="15" cy="7.4" r="1.4" fill="#5fd39a" stroke="none"/>'],
  bow: [null, '<path d="M12 12L4 7.5v9zM12 12l8-4.5v9z"/><circle class="a" cx="12" cy="12" r="2"/><path d="M10.5 14l-2 6M13.5 14l2 6"/>'],
  sofa: [null, '<path d="M5.5 11V8a2.5 2.5 0 0 1 2.5-2.5h8A2.5 2.5 0 0 1 18.5 8v3"/><path d="M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5.5H3zM5 17.5V20M19 17.5V20"/><path class="a" d="M7 14h10v3.5H7z"/>'],
  laptop: [null, '<rect x="4.5" y="5" width="15" height="10.5" rx="1.8"/><path class="a" d="M2.5 19h19l-1.5-3.5H4z"/>'],
  phone: [null, '<rect x="6.5" y="2.5" width="11" height="19" rx="2.6"/><rect class="a" x="10" y="17.4" width="4" height="1.6" rx=".8"/>'],
  lifebuoy: [null, '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path class="a" d="M20 16.1A9 9 0 0 1 16.1 20L13.8 15.6A4 4 0 0 0 15.6 13.8zM7.9 20A9 9 0 0 1 4 16.1L8.4 13.8A4 4 0 0 0 10.2 15.6zM4 7.9A9 9 0 0 1 7.9 4L10.2 8.4A4 4 0 0 0 8.4 10.2zM16.1 4A9 9 0 0 1 20 7.9L15.6 10.2A4 4 0 0 0 13.8 8.4z"/>'],
  skip: [null, '<path class="a" d="M5.5 5.5v13l9-6.5z"/><path d="M18.5 5.5v13"/>'],
  rewind: [null, '<path d="M11 6v12l-8-6z"/><path class="a" d="M21 6v12l-8-6z"/>'],
  undo: [null, '<path d="M4.5 9.5h10a5.5 5.5 0 0 1 0 11H11"/><path class="a" d="M3 9.5l5.5-5v10z"/>'],
  replay: [null, '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path class="a" d="M3.8 3.5v5.5h5.5z"/>'],
  cake: [null, '<path d="M4 20.5h16M5.5 20.5v-6.5a1.5 1.5 0 0 1 1.5-1.5h10a1.5 1.5 0 0 1 1.5 1.5v6.5"/><path d="M5.5 16.2q1.6 1.6 3.2 0t3.3 0 3.3 0 3.2 0"/><path d="M12 12.5V9"/><path class="a" d="M12 3.3c1.5 1.4 1.5 3.1 0 3.9-1.5-.8-1.5-2.5 0-3.9z"/>'],
  pizza: [null, '<path d="M3.5 6.5Q12 3 20.5 6.5L12 20.5z"/><path d="M4.8 8.8Q12 5.8 19.2 8.8"/><circle class="a" cx="12" cy="11.5" r="1.8"/><circle class="f" cx="9.2" cy="9.3" r=".8"/><circle class="f" cx="14.8" cy="9.3" r=".8"/><circle class="f" cx="12" cy="16" r=".8"/>'],
  extinguisher: [null, '<rect x="7.5" y="9.5" width="9" height="11.5" rx="2.5"/><path d="M10.5 9.5v-3h3v3M8.5 4.5h5l1.5 2M13.5 7.5H17a2.5 2.5 0 0 1 2.5 2.5v2"/><rect class="a" x="10" y="13" width="4" height="4.5" rx="1"/>'],
  pill: [null, '<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path class="a" d="M12 8.5h5.5a3.5 3.5 0 0 1 0 7H12z" transform="rotate(-45 12 12)"/>'],
  keyboard: [null, '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><circle class="f" cx="6.5" cy="9.5" r=".8"/><circle class="f" cx="10" cy="9.5" r=".8"/><circle class="f" cx="14" cy="9.5" r=".8"/><circle class="f" cx="17.5" cy="9.5" r=".8"/><circle class="f" cx="8" cy="12.2" r=".8"/><circle class="f" cx="12" cy="12.2" r=".8"/><circle class="f" cx="16" cy="12.2" r=".8"/><rect class="a" x="7" y="14.2" width="10" height="1.8" rx=".9"/>'],
  bread: [null, '<path d="M3.5 11a8.5 6 0 0 1 17 0c0 1-.6 1.7-1.5 2V18a1.5 1.5 0 0 1-1.5 1.5H6.5A1.5 1.5 0 0 1 5 18v-5c-.9-.3-1.5-1-1.5-2z"/><path class="a" d="M8.5 9.5l1.3 3M12 8.5l.0 3.5M15.5 9.5l-1.3 3"/>'],
  music: [null, '<path d="M9 17.5V6.5l10-2V16"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/><path class="a" d="M9 6.5l10-2v3.5L9 10z"/>'],
  'music-note': [null, '<path d="M13.5 17V4.5q0 3.5 4.5 5"/><circle class="a" cx="10.5" cy="17" r="3"/>'],
  letters: [null, '<path d="M3 19 7.5 5 12 19M4.8 14.5h5.4"/><circle class="a" cx="17" cy="15.5" r="2.8"/><path d="M19.8 12.5v6.5"/>'],
  ticket: [null, '<path d="M3 8.5A1.5 1.5 0 0 1 4.5 7h15A1.5 1.5 0 0 1 21 8.5V10a2 2 0 0 0 0 4v1.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 15.5V14a2 2 0 0 0 0-4z"/><path d="M15 7.5v1.5M15 11.3v1.4M15 15v1.5"/><rect class="a" x="6.5" y="10.7" width="5" height="2.6" rx="1.1"/>'],
  mail: [null, '<rect x="2.5" y="5.5" width="19" height="13" rx="3"/><path class="a" d="M3.5 8 12 14l8.5-6z"/>'],
  compass: [null, '<circle cx="12" cy="12" r="9"/><path class="a" d="M15.8 8.2 13.3 13.3 8.2 15.8 10.7 10.7z"/>'],
  lunchbox: [null, '<rect x="3" y="8.5" width="18" height="11.5" rx="2.5"/><path d="M9 8.5V6.5A1.5 1.5 0 0 1 10.5 5h3A1.5 1.5 0 0 1 15 6.5v2M3 12.5h18"/><rect class="a" x="10.5" y="11" width="3" height="3.5" rx="1"/>'],
  walk: [null, '<circle class="a" cx="13" cy="4.8" r="1.9"/><path d="M13 8.5 11.5 14M13 9l-3.5 3M13 9l3.5 3.2M11.5 14 8.5 20.5M11.5 14l3.5 2.5.5 4"/>'],
  'ice-cream': [null, '<path d="M6.5 12.5a5.5 5.5 0 0 1 11 0z"/><path d="M7.5 12.5 12 21l4.5-8.5"/><path d="M10 15.5l2 3.5M14 15.5 12 19"/><circle class="a" cx="12" cy="4.5" r="1.5"/>'],
  clapper: [null, '<path d="M4 10.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.5"/><path class="a" d="M3 10.5 2.5 6.6 19.6 3.8 20.2 7.6z"/><path d="M3 10.5h17.2"/>'],
  sponge: [null, '<rect x="3.5" y="7" width="17" height="10" rx="3"/><path class="a" d="M3.5 13.5h17V14a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3z"/><circle class="f" cx="7.5" cy="10" r=".9"/><circle class="f" cx="12" cy="10.5" r=".9"/><circle class="f" cx="16.5" cy="9.5" r=".9"/>'],
  pasta: [null, '<path d="M3.5 12h17a8.5 7.5 0 0 1-17 0z"/><path d="M7 12c-1.2-2.2 1.2-3.2 0-5.5M11 12c-1.2-2.2 1.2-3.2 0-5.5"/><circle class="a" cx="16" cy="9" r="2.2"/>'],
  spa: [null, '<path d="M12 18c-2.6-3.5-2.8-9 0-13 2.8 4 2.6 9.5 0 13z"/><path d="M12 18C8 18 4.5 15.5 4 11c3.2 0 6 1.8 8 7zM12 18c4 0 7.5-2.5 8-7-3.2 0-6 1.8-8 7z"/><path d="M6 21h12"/><circle class="a" cx="12" cy="11.5" r="1.5"/>'],
  ferris: [null, '<circle cx="12" cy="10" r="7.5"/><path d="M12 2.5v15M4.5 10h15M6.7 4.7l10.6 10.6M17.3 4.7 6.7 15.3"/><path d="M8.5 21.5 12 10l3.5 11.5M6 21.5h12"/><circle class="a" cx="12" cy="10" r="1.7"/>'],
  door: [null, '<path d="M6.5 21V4.5A1.5 1.5 0 0 1 8 3h8a1.5 1.5 0 0 1 1.5 1.5V21M3.5 21h17"/><rect class="a" x="9.5" y="6" width="5" height="4.5" rx="1"/><circle class="f" cx="14.7" cy="14" r=".9"/>'],
  plug: [null, '<path d="M6.5 8h11v4a5.5 5.5 0 0 1-11 0z"/><path d="M9 8V3M15 8V3M12 17.5V21"/><path class="a" d="M9.5 10.5h5"/>'],
  vase: [null, '<path d="M8.5 3h7M9.5 3v3.2c-2.8 1.7-4.5 4.6-4.5 8 0 3.6 2.5 6.8 7 6.8s7-3.2 7-6.8c0-3.4-1.7-6.3-4.5-8V3"/><circle class="a" cx="12" cy="14.5" r="2.6"/>'],
  shield: [null, '<path d="M12 3l7.5 3v5.5c0 4.7-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.8-7.5-9.5V6z"/><path class="a" d="M9 12.2l2.2 2.2L15.4 10"/>'],
  pawn: [null, '<path d="M9.5 11.5h5c-.3 3.2.5 5.5 2 7h-9c1.5-1.5 2.3-3.8 2-7z"/><circle class="a" cx="12" cy="7" r="3"/><path d="M5.5 21h13M8.5 11.5h7"/>'],
  ledger: [null, '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/><rect class="a" x="9" y="6.5" width="6" height="2.6" rx="1"/>'],
  'book-open': [null, '<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5c-3.5-.5-6.5 0-8.5 1.5zM12 6.5v13"/><path class="a" d="M15 5.6v4.4l1.4-1 1.4 1V5.3z"/>'],
  books: [null, '<rect x="3.5" y="5" width="4" height="15" rx="1"/><rect x="9.5" y="8" width="4" height="12" rx="1"/><path d="M3.5 9h4"/><path class="a" d="M15.5 8.3l3.6-1 3 11.4-3.6 1z"/>'],
  bricks: [null, '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M12 14.3V19M6 14.3V19M18 14.3V19M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6"/><rect class="a" x="6" y="9.7" width="6" height="4.6"/>'],
  'top-hat': [null, '<path d="M7 14.8 6.8 4.5h10.4L17 14.8"/><ellipse cx="12" cy="16.8" rx="9" ry="2.5"/><path class="a" d="M7 11h10l.1 3.8c-1.5.4-3.2.6-5.1.6s-3.6-.2-5.1-.6z"/>'],
  glasses: [null, '<circle cx="7" cy="13.5" r="3.8"/><circle cx="17" cy="13.5" r="3.8"/><path d="M10.8 12.5q1.2-1 2.4 0M3.2 13l-.7-3.5M20.8 13l.7-3.5"/><path class="a" d="M5.2 12.5a2.2 2.2 0 0 1 1.6-1.4"/>'],
  balloon: [null, '<path d="M12 3.5c3.5 0 6 2.6 6 6 0 3.6-2.8 6.3-6 7.5-3.2-1.2-6-3.9-6-7.5 0-3.4 2.5-6 6-6z"/><path d="M12 19c-1.2 1 1.2 1.8 0 3"/><path class="a" d="M12 17l-1.4 1.8h2.8z"/>'],
  sunrise: [null, '<path d="M2.5 18.5h19M6 21.5h12"/><path class="a" d="M7 18.5a5 5 0 0 1 10 0z"/><path d="M12 9.5v-3M5.6 12.1 3.7 10.2M18.4 12.1l1.9-1.9M2.5 15h0M21.5 15h0"/>'],
  beach: [null, '<path d="M3.5 11.5a8.5 8 0 0 1 17 0z"/><path d="M12 11.5V20M3 20.5h18"/><path class="a" d="M8.6 11.5 12 3.8l3.4 7.7z"/>'],
  ring: [null, '<circle cx="12" cy="15" r="5.5"/><path class="a" d="M9 4.5h6l2 2.8-5 4.4-5-4.4z"/>'],
  gamepad: [null, '<path d="M7 7.5h10a4.5 4.5 0 0 1 4.4 3.7l.9 4.6a2.8 2.8 0 0 1-4.9 2.2l-1.9-1.5h-7l-1.9 1.5a2.8 2.8 0 0 1-4.9-2.2l.9-4.6A4.5 4.5 0 0 1 7 7.5z"/><path d="M8 10.2v3.6M6.2 12h3.6"/><circle class="a" cx="16.5" cy="10.8" r="1.2"/><circle class="f" cx="18.5" cy="13.2" r=".9"/>'],
  grad: [null, '<path d="M2.5 9.5 12 5l9.5 4.5L12 14z"/><path d="M6.5 11.7v4c1.5 1.5 3.2 2.2 5.5 2.2s4-.7 5.5-2.2v-4M21.5 9.5v5"/><circle class="a" cx="21.5" cy="16" r="1.3"/>'],
  mountain: [null, '<path d="M2.5 19.5 9.5 7l4 6.5 2.5-3.5 5.5 9.5z"/><path class="a" d="M9.5 7 12 11l-1.5-.8-1 1-1.2-1-1 .8z"/>'],
  baby: [null, '<circle cx="12" cy="13" r="8"/><path d="M12 5c-1.8-.4-1.8-2.5 0-2.8"/><circle class="f" cx="9" cy="12.5" r="1"/><circle class="f" cx="15" cy="12.5" r="1"/><path d="M10 16.5q2 1.5 4 0"/><circle class="a" cx="7.2" cy="15.5" r="1.2"/><circle class="a" cx="16.8" cy="15.5" r="1.2"/>'],
  rocket: [null, '<path d="M12 2.5c3 2.5 4.5 6 4.5 9.5v3.5h-9V12c0-3.5 1.5-7 4.5-9.5z"/><path d="M7.5 12.5 5 15.5v3l2.5-1.5M16.5 12.5l2.5 3v3l-2.5-1.5M10.5 18.5c0 1.5.6 2.5 1.5 3 .9-.5 1.5-1.5 1.5-3"/><circle class="a" cx="12" cy="9.5" r="1.8"/>'],
  burst: [null, '<path d="M12 2.5l2 5.2 5.4-1.8-2.6 5 4.7 3-5.6.6.6 5.6-4.5-3.4-4.5 3.4.600-5.6-5.6-.6 4.7-3-2.6-5 5.4 1.8z"/><circle class="a" cx="12" cy="12" r="2.2"/>'],
  clap: [null, '<path d="M8.4 9.8l4.4-4.4a1.4 1.4 0 0 1 2 2l-1.8 1.8 3.4-3.4a1.4 1.4 0 0 1 2 2l-3.4 3.4 2.6-2.6a1.4 1.4 0 0 1 2 2l-5 5a6 6 0 0 1-8.5 0l-.3-.3a5 5 0 0 1 0-7l1.4-1.4a1.4 1.4 0 0 1 2 2z"/><path class="a" d="M3.5 6.5l1.3 1.3M6.5 3.2L7 5M2.8 10.2l1.7-.2"/>'],
  'ok-hand': [null, '<path d="M14 11.5V5a1.5 1.5 0 0 1 3 0v6.8V7.5a1.5 1.5 0 0 1 3 0v6.8a7 7 0 0 1-7 7h-.6a6.6 6.6 0 0 1-5.4-2.8"/><circle cx="8.5" cy="11.5" r="3.5"/><path d="M11 9V4.5a1.5 1.5 0 0 1 3 0v7"/><circle class="a" cx="8.5" cy="11.5" r="1.1"/>'],
  palms: [null, '<path d="M3 11.5v4.3a5 5 0 0 0 5 5h3V13l-4.5-4.5a1.6 1.6 0 0 0-2.2 2.2L7 13.5M21 11.5v4.3a5 5 0 0 1-5 5h-3V13l4.5-4.5a1.6 1.6 0 0 1 2.2 2.2L17 13.5"/><path class="a" d="M12 2.8l1 1.9-1 1.9-1-1.9z"/>'],
  'raise-hand': [null, '<circle class="a" cx="9" cy="16" r="2.6"/><path d="M4.5 21.5a4.5 4.5 0 0 1 9 0"/><path d="M15 13V5a1.3 1.3 0 0 1 2.6 0v5-6.2a1.3 1.3 0 0 1 2.6 0V13a4 4 0 0 1-4 4"/>'],
  couple: [null, '<circle cx="8" cy="7.5" r="2.8"/><circle class="a" cx="16.5" cy="8" r="2.5"/><path d="M3 20.5v-2a5 5 0 0 1 10 0v2M13.8 13.7a4.5 4.5 0 0 1 7.2 3.8v3"/>'],
  beer: [null, '<path d="M5.5 8v11a1.5 1.5 0 0 0 1.5 1.5h7A1.5 1.5 0 0 0 15.5 19V8M15.5 10h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2M9 11.5v5M12 11.5v5"/><path class="a" d="M5 8V6.5a2.2 2.2 0 0 1 2.7-2.1 2.6 2.6 0 0 1 4.6 0A2.2 2.2 0 0 1 16 6.5V8z"/>'],
  headphones: [null, '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect class="a" x="3.5" y="14" width="4" height="6" rx="1.5"/><rect class="a" x="16.5" y="14" width="4" height="6" rx="1.5"/>'],
  save: [null, '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h11L20 7.5v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z"/><path d="M8 4v4.5h7V4"/><rect class="a" x="7.5" y="13.5" width="9" height="6.5" rx="1"/>'],
  speaker: [null, '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/><path class="a" d="M4 9.5h3.5v5H4z"/>'],
  drop: [null, '<path d="M12 3.5c3.5 4 6 7 6 10.5a6 6 0 0 1-12 0c0-3.5 2.5-6.5 6-10.5z"/><path class="a" d="M9 14.5a3 3 0 0 0 2 2.8"/>'],
  folders: [null, '<path d="M6 8V6a1.5 1.5 0 0 1 1.5-1.5h3.5l1.8 2h5A1.5 1.5 0 0 1 19.3 8"/><path d="M3 11a1.5 1.5 0 0 1 1.5-1.5h4l1.8 2h8.2A1.5 1.5 0 0 1 20.5 13v5a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 18z"/><rect class="a" x="6.5" y="14.5" width="5" height="2" rx="1"/>'],
  infinity: [null, '<path d="M12 12c-2-2.7-3.6-4-5.5-4a4 4 0 0 0 0 8c1.9 0 3.5-1.3 5.5-4zm0 0c2 2.7 3.6 4 5.5 4a4 4 0 0 0 0-8c-1.9 0-3.5 1.3-5.5 4z"/><circle class="a" cx="12" cy="12" r="1.3"/>'],
  utensils: [null, '<path d="M5 3v5a2 2 0 0 0 4 0V3M7 10v11"/><path class="a" d="M17 3c-2.2 1.2-3.5 3.6-3.5 6.5V14H17z"/><path d="M17 14v7"/>'],
  polish: [null, '<path d="M7.5 11h9v8a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2z"/><rect class="a" x="9.5" y="3" width="5" height="8" rx="1"/>'],
  paw: [null, '<path d="M12 12.5c-3 0-5.5 2.6-5.5 5 0 1.7 1.5 2.5 3 2.5 1 0 1.7-.4 2.5-.4s1.5.4 2.5.4c1.5 0 3-.8 3-2.5 0-2.4-2.5-5-5.5-5z"/><ellipse cx="5" cy="11.5" rx="1.6" ry="2.2"/><ellipse cx="9" cy="7.2" rx="1.6" ry="2.2"/><ellipse cx="15" cy="7.2" rx="1.6" ry="2.2"/><ellipse cx="19" cy="11.5" rx="1.6" ry="2.2"/><path class="a" d="M12 14.5c-1.5 0-2.8 1.2-2.8 2.5h5.6c0-1.3-1.3-2.5-2.8-2.5z"/>'],
  'door2': [null, '<path d="M13.5 3.5h6v17h-6M3 12h6.5"/><path class="a" d="M13.5 12 9.5 8.5v7z"/>'],
  logout: [null, '<path d="M10 3.5H5.5A1.5 1.5 0 0 0 4 5v14a1.5 1.5 0 0 0 1.5 1.5H10M9 12h7"/><path class="a" d="M21 12l-4.5-3.8v7.6z"/>'],
  sunflower: [null, '<ellipse cx="12" cy="4.2" rx="1.5" ry="2.6" transform="rotate(0 12 4.2)"/><ellipse cx="15.75" cy="5.75" rx="1.5" ry="2.6" transform="rotate(45 15.75 5.75)"/><ellipse cx="17.3" cy="9.5" rx="1.5" ry="2.6" transform="rotate(90 17.3 9.5)"/><ellipse cx="15.75" cy="13.25" rx="1.5" ry="2.6" transform="rotate(135 15.75 13.25)"/><ellipse cx="12" cy="14.8" rx="1.5" ry="2.6" transform="rotate(180 12 14.8)"/><ellipse cx="8.25" cy="13.25" rx="1.5" ry="2.6" transform="rotate(225 8.25 13.25)"/><ellipse cx="6.7" cy="9.5" rx="1.5" ry="2.6" transform="rotate(270 6.7 9.5)"/><ellipse cx="8.25" cy="5.75" rx="1.5" ry="2.6" transform="rotate(315 8.25 5.75)"/><circle class="a" cx="12" cy="9.5" r="2.6"/><path d="M12 17.3V21.5M12 20c-2.5 0-3.8-1.2-4.2-3"/>'],
  strawberry: [null, '<path d="M12 21c-4.5-2-7-6-7-9.5 0-2.5 2-4 4-4 1 0 2 .3 3 .8 1-.5 2-.8 3-.8 2 0 4 1.5 4 4 0 3.5-2.5 7.5-7 9.5z"/><path class="a" d="M8.5 6.5 12 4.5l3.5 2L12 8z"/><path d="M12 4.5v-2"/><circle class="f" cx="9" cy="12" r=".8"/><circle class="f" cx="15" cy="12" r=".8"/><circle class="f" cx="12" cy="14.5" r=".8"/><circle class="f" cx="10.5" cy="17.2" r=".8"/><circle class="f" cx="13.5" cy="17.2" r=".8"/>'],
  avocado: [null, '<path d="M12 3c2 0 3 1.8 3.5 4 .4 1.8 1.5 3 2.5 4.5 1.5 2.3 1 5-1 7-1.5 1.5-3.2 2.5-5 2.5s-3.5-1-5-2.5c-2-2-2.5-4.7-1-7 1-1.5 2.1-2.7 2.5-4.5.5-2.2 1.5-4 3.5-4z"/><circle class="a" cx="12" cy="15" r="2.8"/>'],
  fox: [null, '<path d="M3.5 3.5l5 3.8h7l5-3.8-1.2 9.2L12 21 4.7 12.7z"/><path class="a" d="M8.8 15l3.2 5.2 3.2-5.2z"/><circle class="f" cx="8.6" cy="11.4" r="1.1"/><circle class="f" cx="15.4" cy="11.4" r="1.1"/>'],
  panda: [null, '<path class="f" d="M5 8.74A2.9 2.9 0 1 1 8.49 5.68z"/><path class="f" d="M19 8.74A2.9 2.9 0 1 0 15.51 5.68z"/><circle cx="12" cy="13.2" r="8.3"/><ellipse class="f" cx="8.5" cy="12.2" rx="1.9" ry="2.5" transform="rotate(-22 8.5 12.2)"/><ellipse class="f" cx="15.5" cy="12.2" rx="1.9" ry="2.5" transform="rotate(22 15.5 12.2)"/><ellipse class="a" cx="12" cy="15.6" rx="1.7" ry="1.1"/><path d="M12 16.7v.8M10.3 18q1.7 1 3.4 0"/>'],
  cat: [null, '<path d="M4.5 9.5V3.2l4.3 3.4a8 8 0 0 1 6.4 0l4.3-3.4v6.3a7.5 7.5 0 1 1-15 0z"/><circle class="f" cx="9" cy="12" r="1.1"/><circle class="f" cx="15" cy="12" r="1.1"/><path class="a" d="M10.8 14.4h2.4L12 15.8z"/><path d="M2 13.5l4 1M2.5 17l3.6-1.5M22 13.5l-4 1M21.5 17l-3.6-1.5"/>'],
  dog: [null, '<path d="M12 4.5c3.8 0 6.2 3 6.2 7.2 0 4.8-2.8 8.8-6.2 8.8s-6.2-4-6.2-8.8C5.8 7.5 8.2 4.5 12 4.5z"/><path d="M6.8 6.4c-2.6-.5-4.2 2.4-3.6 6.2.3 1.9 1.9 2.3 2.8 1.3M17.2 6.4c2.6-.5 4.2 2.4 3.6 6.2-.3 1.9-1.9 2.3-2.8 1.3"/><circle class="f" cx="9.6" cy="11" r="1.1"/><circle class="f" cx="14.4" cy="11" r="1.1"/><ellipse class="a" cx="12" cy="15" rx="2" ry="1.4"/><path d="M12 16.4v1.2M10.3 18q1.7 1.1 3.4 0"/>'],
  lion: [null, '<path d="M12 2.5l2 1.8 2.6-.6.8 2.5 2.5.9-.6 2.6 1.8 2-1.8 2 .6 2.6-2.5.9-.8 2.5-2.6-.6-2 1.8-2-1.8-2.6.6-.8-2.5-2.5-.9.6-2.6-1.8-2 1.8-2-.6-2.6 2.5-.9.8-2.5 2.6.6z"/><circle cx="12" cy="12.3" r="5.2"/><circle class="f" cx="10" cy="11" r="1"/><circle class="f" cx="14" cy="11" r="1"/><path class="a" d="M10.7 13.2h2.6L12 14.6z"/><path d="M12 14.6v1M10.6 16q1.4.9 2.8 0"/>'],
  tiger: [null, '<path d="M4.94 8.05A2.6 2.6 0 1 1 8.34 5.04"/><path d="M19.06 8.05A2.6 2.6 0 1 0 15.66 5.04"/><circle cx="12" cy="12.6" r="8.4"/><path d="M12 5v3M9.2 5.7l.9 2.5M14.8 5.7l-.9 2.5M3.9 12.4h2.4M4.4 15.2l2.1-.5M20.1 12.4h-2.4M19.6 15.2l-2.1-.5"/><circle class="f" cx="9" cy="12" r="1.1"/><circle class="f" cx="15" cy="12" r="1.1"/><path class="a" d="M10.7 14.7h2.6L12 16.1z"/><path d="M12 16.1v1M10.6 17.5q1.4.9 2.8 0"/>'],
  koala: [null, '<path d="M4.44 11.1A3.3 3.3 0 1 1 7.65 6.53"/><path d="M19.56 11.1A3.3 3.3 0 1 0 16.35 6.53"/><circle cx="12" cy="13" r="7.8"/><circle class="f" cx="9" cy="11.8" r="1.1"/><circle class="f" cx="15" cy="11.8" r="1.1"/><ellipse class="a" cx="12" cy="14.6" rx="1.9" ry="2.6"/>'],
  frog: [null, '<circle cx="7.3" cy="7.4" r="3"/><circle cx="16.7" cy="7.4" r="3"/><path d="M3.2 15c0-3.2 3.8-5 8.8-5s8.8 1.8 8.8 5-3.9 5.8-8.8 5.8S3.2 18.2 3.2 15z"/><circle class="a" cx="7.3" cy="7.4" r="1.3"/><circle class="a" cx="16.7" cy="7.4" r="1.3"/><path d="M7.5 15.2q4.5 3 9 0"/><circle class="f" cx="10.8" cy="12.3" r=".6"/><circle class="f" cx="13.2" cy="12.3" r=".6"/>'],
  unicorn: [null, '<path d="M10.2 6.4l.9-3.6 2.7 2.4c2.8.8 5 3.6 5.2 7.2.2 3-.8 5.6-2.6 8.2H9.4c.1-1.7.6-3 1.2-4C7.4 16.4 4.2 15.4 3.4 12.9c-.3-1 0-2 .8-2.6L7.4 7.4z"/><path class="a" d="M7.4 7.4L5.4 1.8l4.2 3.2z"/><path d="M15.2 6.6q1.8.4 2.6 2.2M16.4 11q1.6.2 2.4 1.8"/><circle class="f" cx="9.6" cy="10.4" r="1.1"/><circle class="f" cx="4.9" cy="13" r=".7"/>'],
  octopus: [null, '<path d="M5.5 13V10a6.5 6.5 0 0 1 13 0v3"/><path d="M5.5 13c0 2 1 3 2.2 3M18.5 13c0 2-1 3-2.2 3M7.7 16c-.2 2.2-1.2 3.4-3 3.8M10.3 16c0 2.6-.4 4.2-1.6 5.2M13.7 16c0 2.6.4 4.2 1.6 5.2M16.3 16c.2 2.2 1.2 3.4 3 3.8"/><circle class="f" cx="9.3" cy="10.6" r="1.1"/><circle class="f" cx="14.7" cy="10.6" r="1.1"/><circle class="a" cx="15.6" cy="6.2" r="1.3"/><path d="M10.8 13.2q1.2.8 2.4 0"/>'],
  butterfly: [null, '<path d="M11.4 11C10 6.5 6.8 3.8 4.4 4.6 2.4 5.3 2.6 9.5 5.6 11.4 3.4 12.8 4 17.6 7 18.2c2.3.4 4-1.8 4.4-5.2M12.6 11c1.4-4.5 4.6-7.2 7-6.4 2 .7 1.8 4.9-1.2 6.8 2.2 1.4 1.6 6.2-1.4 6.8-2.3.4-4-1.8-4.4-5.2"/><path d="M11 3.2l1 3.2 1-3.2"/><rect class="a" x="11.2" y="7" width="1.6" height="13.5" rx=".8"/>'],
  turtle: [null, '<path d="M2.5 16.5a7.5 7.5 0 0 1 15 0z"/><path class="a" d="M7.6 16.5l1-5.2h2.8l1 5.2z"/><path d="M17.5 14.6l1 .2"/><circle cx="19.8" cy="14" r="2.1"/><circle class="f" cx="20.4" cy="13.6" r=".7"/><path d="M5 16.5v2.5M14 16.5v2.5"/>'],
  rabbit: [null, '<path d="M15.8 9.9A6.8 6.2 0 1 1 8.2 9.9"/><path d="M8.2 9.9C6.6 6.6 6.4 2.8 8 2.6c1.6-.2 3 3.4 3 6.2q1 .5 2 0c0-2.8 1.4-6.4 3-6.2 1.6.2 1.4 4 -.2 7.3"/><circle class="f" cx="9.3" cy="14.4" r="1.1"/><circle class="f" cx="14.7" cy="14.4" r="1.1"/><path class="a" d="M10.9 16.4h2.2L12 17.6z"/><path d="M12 17.6v.6M10.5 19q1.5.9 3 0"/>'],
  bear: [null, '<path d="M4.78 8.5A2.6 2.6 0 1 1 8.4 5.21"/><path d="M19.22 8.5A2.6 2.6 0 1 0 15.6 5.21"/><circle cx="12" cy="12.8" r="8.4"/><circle class="f" cx="8.7" cy="11" r="1.1"/><circle class="f" cx="15.3" cy="11" r="1.1"/><ellipse cx="12" cy="15.8" rx="3.2" ry="2.4"/><ellipse class="a" cx="12" cy="14.7" rx="1.4" ry=".9"/>'],
  penguin: [null, '<ellipse cx="12" cy="12" rx="7" ry="9.5"/><path class="a" d="M12 8.6c2.6 0 4.2 2.6 4.2 5.6 0 2.8-1.8 5.2-4.2 5.2s-4.2-2.4-4.2-5.2c0-3 1.6-5.6 4.2-5.6z"/><circle class="f" cx="9.6" cy="7.6" r="1"/><circle class="f" cx="14.4" cy="7.6" r="1"/><path class="f" d="M10.9 9.3h2.2L12 10.8z"/><path d="M5.1 11.5c-1.3 2-1.5 4.2-.6 5.8M18.9 11.5c1.3 2 1.5 4.2.6 5.8M8.8 21.2h2M13.2 21.2h2"/>'],
  'face-smile': [null, '<circle cx="12" cy="12" r="9.5"/><circle class="f" cx="8.7" cy="10" r="1.1"/><circle class="f" cx="15.3" cy="10" r="1.1"/><path class="a" d="M8 14q4 4.4 8 0q-4 1.6-8 0z"/>'],
  'face-grin': [null, '<circle cx="12" cy="12" r="9.5"/><circle class="f" cx="8.7" cy="10" r="1.1"/><circle class="f" cx="15.3" cy="10" r="1.1"/><path class="a" d="M7.6 13.6h8.8a4.4 4 0 0 1-8.8 0z"/>'],
  'face-laugh': [null, '<circle cx="12" cy="12" r="9.5"/><path d="M6.9 10.4q1.7-2.4 3.4 0M13.7 10.4q1.7-2.4 3.4 0"/><path d="M7.6 13.6h8.8a4.4 4 0 0 1-8.8 0z"/><path class="a" d="M4.4 11.5c-1 1.3-1 2.5 0 3 .9.5 1.6-.5 1.2-1.8zM19.6 11.5c1 1.3 1 2.5 0 3-.9.5-1.6-.5-1.2-1.8z"/>'],
  'face-wink': [null, '<circle cx="12" cy="12" r="9.5"/><circle class="f" cx="8.7" cy="10" r="1.1"/><path d="M13.6 10.2q1.7-1.7 3.4 0"/><path d="M8.2 14q3.8 3.6 7.6 0"/><circle class="a" cx="17.4" cy="14" r="1.2"/>'],
  'face-cool': [null, '<circle cx="12" cy="12" r="9.5"/><rect class="a" x="5" y="8" width="5.4" height="4" rx="1.6"/><rect class="a" x="13.6" y="8" width="5.4" height="4" rx="1.6"/><path d="M10.4 9.5h3.2M8.5 15.5q3.2 1.6 7 -.4"/>'],
  'face-sweat': [null, '<circle cx="12" cy="12" r="9.5"/><circle class="f" cx="8.7" cy="10" r="1.1"/><circle class="f" cx="15.3" cy="10" r="1.1"/><path d="M8.5 14.6h7"/><path class="a" d="M17.4 5.6c1.1 1.3 1.6 2.1 1.6 2.8a1.6 1.6 0 0 1-3.2 0c0-.7.5-1.5 1.6-2.8z"/>'],
  'face-scream': [null, '<circle cx="12" cy="12" r="9.5"/><path d="M6.5 6.8l3-1M17.5 6.8l-3-1"/><circle cx="8.7" cy="10" r="1.9"/><circle cx="15.3" cy="10" r="1.9"/><circle class="f" cx="8.7" cy="10" r=".8"/><circle class="f" cx="15.3" cy="10" r=".8"/><ellipse class="a" cx="12" cy="16" rx="2.3" ry="2.9"/>'],
  'face-eyeroll': [null, '<circle cx="12" cy="12" r="9.5"/><circle class="a" cx="8.7" cy="10" r="2.2"/><circle class="a" cx="15.3" cy="10" r="2.2"/><circle class="f" cx="9.3" cy="9" r=".9"/><circle class="f" cx="15.9" cy="9" r=".9"/><path d="M8.5 16h7"/>'],
  'face-think': [null, '<circle cx="12" cy="12" r="9.5"/><circle class="f" cx="8.7" cy="10" r="1.1"/><circle class="f" cx="15.3" cy="10" r="1.1"/><path d="M6.8 7l3-.8"/><path d="M8.5 15.2h4"/><rect class="a" x="12.6" y="16.2" width="4.6" height="2.4" rx="1.2" transform="rotate(-20 14.9 17.4)"/>'],
  'face-raised': [null, '<circle cx="12" cy="12" r="9.5"/><circle class="f" cx="8.7" cy="10.4" r="1.1"/><circle class="f" cx="15.3" cy="10.4" r="1.1"/><path d="M6.8 7.8h3.8"/><path class="a" d="M13.6 6.2q1.8-1.5 3.8.2"/><path d="M8.5 15.5h7"/>'],
  'face-smirk': [null, '<circle cx="12" cy="12" r="9.5"/><circle class="f" cx="8.7" cy="10" r="1.1"/><circle class="f" cx="15.3" cy="10" r="1.1"/><path d="M8.5 15.4q4 .8 7.4-2"/><circle class="a" cx="17" cy="12.7" r="1"/>'],
  'face-shh': [null, '<circle cx="12" cy="12" r="9.5"/><circle class="f" cx="8.7" cy="10" r="1.1"/><circle class="f" cx="15.3" cy="10" r="1.1"/><path d="M9.5 16.6h5"/><rect class="a" x="10.8" y="12.4" width="2.4" height="7.6" rx="1.2"/>'],
  'face-plead': [null, '<circle cx="12" cy="12" r="9.5"/><circle cx="8.7" cy="10" r="2.3"/><circle cx="15.3" cy="10" r="2.3"/><circle class="f" cx="8.7" cy="10.2" r="1.3"/><circle class="f" cx="15.3" cy="10.2" r="1.3"/><ellipse class="a" cx="12" cy="16.4" rx="1.7" ry="1"/>'],
  'face-worried': [null, '<circle cx="12" cy="12" r="9.5"/><circle class="f" cx="8.7" cy="10" r="1.1"/><circle class="f" cx="15.3" cy="10" r="1.1"/><path class="a" d="M6.6 8.4l3.4-1.5M17.4 8.4l-3.4-1.5"/><path d="M8.5 16.6q3.5-3 7 0"/>'],
  'face-sad': [null, '<circle cx="12" cy="12" r="9.5"/><circle class="f" cx="8.7" cy="10" r="1.1"/><circle class="f" cx="15.3" cy="10" r="1.1"/><path d="M8.5 16.8q3.5-3.2 7 0"/><path class="a" d="M16.6 12.6c.9 1.1 1.3 1.8 1.3 2.3a1.3 1.3 0 0 1-2.6 0c0-.5.4-1.2 1.3-2.3z"/>'],
  'face-sleep': [null, '<circle cx="12" cy="12" r="9.5"/><path d="M6.9 10q1.7 1.7 3.4 0M13.7 10q1.7 1.7 3.4 0"/><circle cx="12" cy="15.8" r="1.4"/><path class="a" d="M17 1.8h3.4L17 5.4h3.4"/>'],
  'face-star': [null, '<circle cx="12" cy="12" r="9.5"/><path class="a" d="M8.5 7L9.24 8.78L11.16 8.93L9.7 10.19L10.15 12.07L8.5 11.06L6.85 12.07L7.3 10.19L5.84 8.93L7.76 8.78z"/><path class="a" d="M15.5 7L16.24 8.78L18.16 8.93L16.7 10.19L17.15 12.07L15.5 11.06L13.85 12.07L14.3 10.19L12.84 8.93L14.76 8.78z"/><path d="M8 14q4 4.4 8 0"/>'],
  'face-party': [null, '<circle cx="12" cy="12" r="9.5"/><circle class="f" cx="8.7" cy="10" r="1.1"/><circle class="f" cx="15.3" cy="10" r="1.1"/><path d="M8 14.4q4 3.6 8 0"/><path class="a" d="M12.4 4.8l6.4 3.4.4-6.6z"/><circle class="f" cx="19.3" cy="1.6" r=".9"/>'],
  'face-grimace': [null, '<circle cx="12" cy="12" r="9.5"/><circle class="f" cx="8.7" cy="10" r="1.1"/><circle class="f" cx="15.3" cy="10" r="1.1"/><rect class="a" x="6.6" y="13.6" width="10.8" height="4.2" rx="1.6"/><path d="M10.2 13.6v4.2M13.8 13.6v4.2M6.6 15.7h10.8"/>'],
  'face-blush': [null, '<circle cx="12" cy="12" r="9.5"/><path d="M6.9 10q1.7 1.7 3.4 0M13.7 10q1.7 1.7 3.4 0"/><path d="M9 15.2q3 2 6 0"/><ellipse class="a" cx="6.3" cy="13.6" rx="1.8" ry="1.1"/><ellipse class="a" cx="17.7" cy="13.6" rx="1.8" ry="1.1"/>'],
  'face-heart-eyes': [null, '<circle cx="12" cy="12" r="9.5"/><path class="a" d="M8.6 11.4c-2.7-1.8-3.3-3-3.3-4.1a1.7 1.7 0 0 1 3.3-.6 1.7 1.7 0 0 1 3.3.6c0 1.1-.6 2.3-3.3 4.1z"/><path class="a" d="M15.4 11.4c-2.7-1.8-3.3-3-3.3-4.1a1.7 1.7 0 0 1 3.3-.6 1.7 1.7 0 0 1 3.3.6c0 1.1-.6 2.3-3.3 4.1z"/><path d="M8 14.6q4 4 8 0"/>'],
  chat: [null, '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v10a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3.5V17A1.5 1.5 0 0 1 4 15.5z"/><circle class="f" cx="8.5" cy="10.5" r="1"/><circle class="a" cx="12" cy="10.5" r="1.3"/><circle class="f" cx="15.5" cy="10.5" r="1"/>'],
  send: [null, '<path d="M3.5 11 20.5 4l-6.6 16.5-2.6-7z"/><path d="M11.3 13.5 20.5 4"/><path class="a" d="M11.3 13.5l1 2.8 2.7-3.2z"/>'],
  ball: [null, '<circle cx="12" cy="12" r="9"/><path class="a" d="M12 8.4l3 2.2-1.1 3.5h-3.8L9 10.6z"/><path d="M12 8.4V3M15 10.6l4.6-1.6M13.9 14.1l2.8 3.9M10.1 14.1l-2.8 3.9M9 10.6 4.4 9"/>'],
  umbrella: [null, '<path d="M3.5 12a8.5 8.5 0 0 1 17 0q-1.4-1.4-2.8 0-1.4-1.4-2.8 0-1.4-1.4-2.8 0-1.4-1.4-2.8 0-1.4-1.4-2.8 0z"/><path class="a" d="M12 3.5c-2 2-2.6 5-2.6 7.2q1.3-1 2.6 0 1.3-1 2.6 0c0-2.2-.6-5.2-2.6-7.2z"/><path d="M12 12v6.5a2 2 0 0 0 4 0"/>'],
  cloud: [null, '<path d="M7 20a4.5 4.5 0 0 1-.6-8.9 6 6 0 0 1 9.6-2A3.7 3.7 0 0 1 17.5 20z"/><circle class="a" cx="18.5" cy="5.5" r="2.2"/>'],
  rain: [null, '<path d="M7 14.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.4 3.8 3.8 0 0 1-.3 7.6z"/><path d="M8 17.5 7 20.5M16 17.5l-1 3"/><path class="a" d="M12 17c1 1.3 1.5 2.1 1.5 2.9a1.5 1.5 0 0 1-3 0c0-.8.5-1.6 1.5-2.9z"/>'],
  zzz: [null, '<path d="M4 9.5h5L4 15.5h5"/><path d="M12 4.5h4l-4 5h4"/><path class="a" d="M15.5 14.5h5v1l-3.3 3.8h3.3V21h-5v-1l3.3-3.8h-3.3z"/>'],
  hand: [null, '<path d="M7.5 12.5V6.4a1.4 1.4 0 0 1 2.8 0V11 4.9a1.4 1.4 0 0 1 2.8 0V11.2 6.2a1.4 1.4 0 0 1 2.8 0v5.6-3.2a1.4 1.4 0 0 1 2.8 0v6.2a7 7 0 0 1-7 7h-.6a6.6 6.6 0 0 1-5.4-2.8l-3-4.3a1.5 1.5 0 0 1 2.3-1.9z"/><circle class="a" cx="13" cy="16" r="1.8"/>'],
  dumbbell: [null, '<path d="M8 12h8"/><rect class="a" x="6" y="6.5" width="3" height="11" rx="1.2"/><rect class="a" x="15" y="6.5" width="3" height="11" rx="1.2"/><rect x="3" y="9" width="3" height="6" rx="1"/><rect x="18" y="9" width="3" height="6" rx="1"/>'],
  wand: [null, '<path d="M4.5 19.5 14 10"/><path d="M12.5 8.5l3 3"/><path class="a" d="M17.5 2.8l1 2.7 2.7 1-2.7 1-1 2.7-1-2.7-2.7-1 2.7-1z"/><path d="M7 4.5v3M5.5 6h3M19.5 14v3M18 15.5h3"/>'],
  bell: [null, '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M12 3.5V5"/><path class="a" d="M10 20.5a2 2 0 0 0 4 0z"/>'],
  belloff: [null, '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M12 3.5V5"/><path class="a" d="M10 20.5a2 2 0 0 0 4 0z"/><path d="M3.5 3.5l17 17"/>'],
  link: [null, '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/><rect class="a" x="9.5" y="10.8" width="5" height="2.4" rx="1.2" transform="rotate(-45 12 12)"/>'],
  plant: [null, '<path class="a" d="M7.5 14.5h9l-1.2 6H8.7z"/><path d="M12 14.5V9.5"/><path d="M12 10C12 6.5 9.5 4.5 6 4.5c0 3.5 2.5 5.5 6 5.5zM12 12.2c0-3 2-5 5.5-5 0 3-2 5-5.5 5z"/>'],
  bike: [null, '<circle class="a" cx="6" cy="16" r="3.5"/><circle class="a" cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h6l2 7M10 9l3 7H6M15 6h2.5"/>'],
  watch: [null, '<path d="M7 9a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3z"/><path d="M9 6l.6-3h4.8l.6 3M9 18l.6 3h4.8l.6-3M12 8.8v1.6"/><circle class="a" cx="12" cy="13" r="1.6"/>'],
  shoe: [null, '<path d="M3 16V7.5h3.2c.4 2.6 1.6 4 4.3 4.8l5.2 1.5c2.8.8 5.3 1.4 5.3 2.7V16"/><path d="M9.5 9.8 11 8.5M12 11l1.5-1.3"/><rect class="a" x="3" y="16" width="18" height="3.5" rx="1.7"/>'],
  bed: [null, '<path d="M3.5 5.5v14"/><path d="M3.5 13h14a3 3 0 0 1 3 3v3.5"/><path d="M3.5 16.5h17"/><rect class="a" x="5.8" y="9.5" width="5.5" height="3.5" rx="1.5"/>'],
  scale: [null, '<path d="M12 4v16M8.5 20h7M4.5 7h15"/><path d="M4.5 7l-2 6.5M4.5 7l2 6.5M19.5 7l-2 6.5M19.5 7l2 6.5"/><path class="a" d="M2.2 13.5h4.6a2.3 2.3 0 0 1-4.6 0zM17.2 13.5h4.6a2.3 2.3 0 0 1-4.6 0z"/>'],
  inbox: [null, '<path d="M3.5 13.5 6 5.5h12l2.5 8V18a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18z"/><path d="M3.5 13.5H8l1 2.5h6l1-2.5h4.5M12 7v3"/><path class="a" d="M9.3 9.3h5.4L12 12z"/>'],
  nope: [null, '<circle cx="12" cy="12" r="9"/><path class="a" d="M6.9 8 8 6.9 17.1 16 16 17.1z"/>'],
  'camera2': [null, '<path d="M3.5 8.5A1.5 1.5 0 0 1 5 7h2.5L9 4.5h6L16.5 7H19a1.5 1.5 0 0 1 1.5 1.5V18a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18z"/><circle cx="12" cy="13" r="3.5"/><circle class="a" cx="12" cy="13" r="1.4"/>'],
  user: [null, '<circle class="a" cx="12" cy="8" r="3.8"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>'],
  building: [null, '<rect x="5" y="3.5" width="14" height="17" rx="1.5"/><circle class="f" cx="9.5" cy="7.5" r=".9"/><circle class="f" cx="14.5" cy="7.5" r=".9"/><circle class="f" cx="9.5" cy="11" r=".9"/><circle class="f" cx="14.5" cy="11" r=".9"/><rect class="a" x="10" y="15" width="4" height="5.5" rx="1"/>'],
  checkbox: [null, '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><rect class="a" x="8" y="8" width="8" height="8" rx="1.8"/>'],
  play: [null, '<circle cx="12" cy="12" r="9"/><path class="a" d="M10 8.6v6.8a.8.8 0 0 0 1.2.7l5.2-3.4a.8.8 0 0 0 0-1.4l-5.2-3.4a.8.8 0 0 0-1.2.7z"/>'],
  download: [null, '<path d="M12 4v7M4.5 15v3.5A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5V15"/><path class="a" d="M7.5 10.5h9L12 15.5z"/>'],
  sort: [null, '<path d="M8 10v9M16 5v9"/><path class="a" d="M4.8 10 8 5.5l3.2 4.5zM12.8 14 16 18.5l3.2-4.5z"/>'],
  users: [null, '<circle class="a" cx="9.5" cy="8.5" r="3.2"/><path d="M3.5 20v-1.5a6 6 0 0 1 12 0V20"/><path d="M15.5 5.6a3 3 0 0 1 0 5.8M18 13.6a5.5 5.5 0 0 1 3 5V20"/>'],
  brush: [null, '<path d="M19.5 4.5l-7.7 7.7"/><path d="M10.2 10.8l3 3"/><path class="a" d="M10.2 13.2l2.6 2.6c0 3-2.5 5-7 5 1.2-1 1.5-2.2 1.6-3.2.1-2.3 1.4-3.8 2.8-4.4z"/>'],
  upload: [null, '<path d="M12 9.5V16M4.5 15v3.5A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5V15"/><path class="a" d="M7.5 9.5 12 4l4.5 5.5z"/>'],
  calculator: [null, '<rect x="5" y="3" width="14" height="18" rx="2.5"/><rect class="a" x="8" y="6" width="8" height="3.5" rx=".8"/><circle class="f" cx="9" cy="13" r=".9"/><circle class="f" cx="12" cy="13" r=".9"/><circle class="f" cx="15" cy="13" r=".9"/><circle class="f" cx="9" cy="16" r=".9"/><circle class="f" cx="12" cy="16" r=".9"/><circle class="f" cx="15" cy="16" r=".9"/><circle class="f" cx="9" cy="18.6" r=".9"/><circle class="f" cx="12" cy="18.6" r=".9"/><circle class="f" cx="15" cy="18.6" r=".9"/>'],
  top: [null, '<path d="M5 4.5h14M12 12v8"/><path class="a" d="M7 13l5-6 5 6z"/>'],
  new: [null, '<rect x="2.5" y="6" width="19" height="12" rx="3"/><path d="M5.5 15V9l3 6V9M12.5 9h-2.2v6h2.2M10.3 12h1.7M14 9l1 6 1.3-4 1.3 4 1-6"/><circle class="a" cx="20.5" cy="6" r="2.2"/>'],
  unlock: [null, '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 6.8-1.2"/><circle class="a" cx="12" cy="15.5" r="1.6"/>'],
  'heart-broken': [null, '<path d="M12 7.3A4.4 4.4 0 0 0 4.4 10.1C4.4 15.6 12 20.2 12 20.2L11.2 16.6 13.4 13.4 10.6 11z"/><path class="a" d="M13.2 7.3A4.4 4.4 0 0 1 20.8 10.1C20.8 15.6 13.2 20.2 13.2 20.2L12.4 16.6 14.6 13.4 11.8 11z"/>'],
  numbers: [null, '<path d="M4.5 9.5 6.5 8v7.5M9.5 9.5a2 2 0 1 1 3.4 1.4L9.5 15h3.8M15.8 8.5h3.8l-2 3a2.2 2.2 0 1 1-1.8 3.7"/><rect class="a" x="4" y="18" width="16" height="2.5" rx="1.2"/>'],
};

export const EMOJI = {
  '🔔': 'bell', '🔕': 'belloff', '🔗': 'link', '🪴': 'plant', '🚲': 'bike', '⌚': 'watch', '👟': 'shoe', '🛏️': 'bed', '🛏': 'bed', '⚖️': 'scale',
  '⚖': 'scale', '📥': 'inbox', '🙅': 'nope', '📸': 'camera', '✨': 'sparkles', '✦': 'sparkle', '✅': 'check-circle', '✓': 'check', '✔': 'check',
  '✖': 'x', '❌': 'x-circle', '💳': 'card', '📌': 'pin', '🎉': 'party', '🎲': 'dice', '🤝': 'handshake', '⚡': 'zap', '🔁': 'repeat', '🔄': 'refresh',
  '🎯': 'target', '👑': 'crown', '⚔': 'swords', '📅': 'calendar', '📆': 'calendar', '🗓': 'calendar', '🐷': 'piggy', '🏆': 'trophy', '🏅': 'medal',
  '🏁': 'flag', '💚': 'heart-lime', '❤': 'heart', '💛': 'heart-gold', '🩷': 'heart-pink', '🤍': 'heart-white', '💞': 'hearts', '🫶': 'heart-hands',
  '💌': 'love-letter', '🔥': 'flame', '💸': 'cash-out', '💵': 'banknote', '🫙': 'jar', '💰': 'money-bag', '🪙': 'coin', '⏰': 'alarm', '🕒': 'clock',
  '🕰': 'clock', '⏳': 'hourglass', '🦆': 'duck', '🗑': 'trash', '🔒': 'lock', '🔐': 'lock-key', '🔑': 'key', '🎁': 'gift', '👗': 'dress',
  '👕': 'shirt', '✏': 'pencil', '✍': 'pencil', '🧾': 'receipt', '⚠': 'alert', '⛔': 'no-entry', '❔': 'question', '🌈': 'rainbow', '⚙': 'gear',
  '🛒': 'cart', '🛍': 'shopping-bag', '🍳': 'pan', '📝': 'note', '📄': 'doc', '📋': 'clipboard', '📜': 'scroll', '💎': 'gem', '☀': 'sun',
  '🌙': 'moon', '🌟': 'star-glow', '⭐': 'star', '📊': 'bar-chart', '📈': 'trend-up', '📉': 'trend-down', '🧘': 'lotus', '🔮': 'crystal-ball',
  '🏠': 'home', '✈': 'plane', '🌵': 'cactus', '👋': 'wave-hand', '👁': 'eye', '👀': 'eyes', '🙈': 'eye-off', '🌱': 'sprout', '📦': 'box',
  '🟢': 'dot-green', '🟡': 'dot-yellow', '🔴': 'dot-red', '🟠': 'dot-orange', '🕵': 'detective', '🔎': 'search', '🔍': 'search', '🔬': 'microscope',
  '📺': 'tv', '🚗': 'car', '🛵': 'scooter', '📷': 'camera', '⏹': 'stop', '🏪': 'store', '🫧': 'bubbles', '🏦': 'bank', '🏛': 'columns',
  '💼': 'briefcase', '💡': 'bulb', '☕': 'coffee', '🏷': 'tag', '🧠': 'brain', '🚨': 'siren', '💪': 'muscle', '🎨': 'palette', '🎀': 'bow',
  '🛋': 'sofa', '💻': 'laptop', '📱': 'phone', '🛟': 'lifebuoy', '⏭': 'skip', '⏪': 'rewind', '↩': 'undo', '↺': 'replay', '🍰': 'cake', '🍕': 'pizza',
  '🧯': 'extinguisher', '💊': 'pill', '⌨': 'keyboard', '🍞': 'bread', '🎶': 'music', '🎵': 'music-note', '🔤': 'letters', '🎟': 'ticket',
  '✉': 'mail', '🧭': 'compass', '🍱': 'lunchbox', '🚶': 'walk', '🍧': 'ice-cream', '🎬': 'clapper', '🧽': 'sponge', '🍝': 'pasta', '💆': 'spa',
  '🎡': 'ferris', '🚪': 'logout', '🔌': 'plug', '🏺': 'vase', '🛡': 'shield', '♟': 'pawn', '📒': 'ledger', '📖': 'book-open', '📚': 'books',
  '🧱': 'bricks', '🎩': 'top-hat', '🕶': 'glasses', '🎈': 'balloon', '🌅': 'sunrise', '🏖': 'beach', '💍': 'ring', '🎮': 'gamepad', '🎓': 'grad',
  '🏔': 'mountain', '👶': 'baby', '🚀': 'rocket', '💥': 'burst', '👏': 'clap', '👌': 'ok-hand', '🤲': 'palms', '🙋': 'raise-hand', '👫': 'couple',
  '🍺': 'beer', '🎧': 'headphones', '💾': 'save', '🔊': 'speaker', '💧': 'drop', '🗂': 'folders', '♾': 'infinity', '🍽': 'utensils', '💅': 'polish',
  '🐾': 'paw', '🌻': 'sunflower', '🍓': 'strawberry', '🥑': 'avocado', '🦊': 'fox', '🐼': 'panda', '🐱': 'cat', '🐶': 'dog', '🦁': 'lion',
  '🐯': 'tiger', '🐨': 'koala', '🐸': 'frog', '🦄': 'unicorn', '🐙': 'octopus', '🦋': 'butterfly', '🐢': 'turtle', '🧭': 'compass',
  '🙂': 'face-smile', '😊': 'face-blush', '😄': 'face-grin', '😂': 'face-laugh', '😉': 'face-wink', '😎': 'face-cool', '😅': 'face-sweat',
  '😱': 'face-scream', '🙄': 'face-eyeroll', '🤔': 'face-think', '🤨': 'face-raised', '😏': 'face-smirk', '🤫': 'face-shh', '🥺': 'face-plead',
  '😟': 'face-worried', '😢': 'face-sad', '😭': 'face-sad', '😴': 'face-sleep', '🤩': 'face-star', '🥳': 'face-party', '😬': 'face-grimace',
  '💬': 'chat', '⚽': 'ball', '☔': 'umbrella', '🌧': 'rain', '☁': 'cloud', '💤': 'zzz', '🫡': 'face-smile', '🙌': 'palms', '👍': 'ok-hand',
  '🧑': 'user', '🏋': 'dumbbell', '🪄': 'wand', '🐰': 'rabbit', '🐻': 'bear', '🐧': 'penguin', '😍': 'face-heart-eyes', '🏢': 'building',
  '☑': 'checkbox', '☑️': 'checkbox', '▶': 'play', '▶️': 'play', '⬇': 'download', '⬇️': 'download', '↕': 'sort', '↕️': 'sort', '👥': 'users',
  '🖌': 'brush', '🖌️': 'brush', '📤': 'upload', '🧮': 'calculator', '🔝': 'top', '🕘': 'clock', '🆕': 'new', '🔓': 'unlock', '💔': 'heart-broken',
  '🔢': 'numbers', '👤': 'user', '♥': 'heart', '♥️': 'heart',
};

export const hasIcon = (name) => !!I[name];
export const ICON_NAMES = Object.keys(I);

/** SVG do ícone (tamanho segue o texto: 1em). */
export function gi(name, cls = '') {
  const key = I[name] ? name : 'sparkle';
  const def = I[key];
  return `<svg class="gi gi-${name}${cls ? ` ${cls}` : ''}" viewBox="0 0 24 24"${def[0] ? ` style="--ga:${def[0]}"` : ''} aria-hidden="true" focusable="false">${def[1]}</svg>`;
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
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'NOSCRIPT', 'CODE', 'PRE']);
const STRIP = new Set(['OPTION', 'TITLE']);

// Tipografia: o separador nunca começa uma linha ("débito automático · todo dia 5" não quebra antes do ·)
const SEP = / ([·—–]) /g;
function fixText(node) {
  if (node.nodeValue && SEP.test(node.nodeValue)) { SEP.lastIndex = 0; node.nodeValue = node.nodeValue.replace(SEP, '\u00A0$1 '); }
  SEP.lastIndex = 0;
  const s = node.nodeValue;
  if (!s || !RE.test(s)) { RE.lastIndex = 0; return; }
  RE.lastIndex = 0;
  const parent = node.parentNode;
  if (!parent || SKIP.has(parent.nodeName) || parent.closest?.('[contenteditable],.no-gi')) return;
  if (STRIP.has(parent.nodeName) || parent.namespaceURI === 'http://www.w3.org/2000/svg') { node.nodeValue = stripEmoji(s); return; }
  const frag = document.createDocumentFragment();
  let last = 0;
  // o ícone fica grudado na palavra vizinha (nunca sobra sozinho na linha de baixo)
  let glueNext = false;
  s.replace(RE, (m, idx) => {
    if (idx > last) {
      let t = s.slice(last, idx);
      if (glueNext) t = t.replace(/^ /, '\u00A0');
      frag.appendChild(document.createTextNode(t.replace(/ $/, '\u00A0')));
    }
    frag.appendChild(iconNode(nameOf(m) || 'sparkle'));
    glueNext = idx === 0; // ícone abrindo a frase gruda na palavra seguinte
    last = idx + m.length;
    return m;
  });
  if (last < s.length) frag.appendChild(document.createTextNode(glueNext ? s.slice(last).replace(/^ /, '\u00A0') : s.slice(last)));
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
