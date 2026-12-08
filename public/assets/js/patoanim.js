// Motor de animação do Patolino: mexe pés, asas, corpo, cabeça, olhos e bico
// (Web Animations API) e solta efeitos desenhados em SVG por cima do pato.
import { sound } from './ui.js';
import { finish } from './pet.js';

// ---------------------------------------------------------------------------
// Figurinhas dos efeitos (SVG próprio, sem emoji)
// ---------------------------------------------------------------------------
// Figurinhas ganham o mesmo acabamento do pato (luz topo-esquerda + sombra embaixo) via máscara da própria arte.
let sid = 0;
const S = (vb, body, fin = true) => {
  const [, , w, h] = vb.split(' ').map(Number);
  return `<svg viewBox="${vb}" aria-hidden="true">${fin ? finish(body, `s${++sid}`, [0, 0, w, h]) : body}</svg>`;
};
const SN = (vb, body) => S(vb, body, false);
const heartP = 'M20 34S5 25 5 14.5A8 8 0 0 1 20 10a8 8 0 0 1 15 4.5C35 25 20 34 20 34z';
export const SPR = {
  heart: (c = '#ff4d7e') => S('0 0 40 40', `<path d="${heartP}" fill="${c}" stroke="#2b2438" stroke-width="1.8"/><path d="M11 14a4 4 0 0 1 4-4" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".7"/>`),
  note: (c = '#9b5de5') => S('0 0 40 40', `<path d="M16 30V8l16-4v20" fill="none" stroke="#2b2438" stroke-width="3" stroke-linejoin="round"/><ellipse cx="11.5" cy="30" rx="6" ry="4.6" fill="${c}" stroke="#2b2438" stroke-width="1.8"/><ellipse cx="27.5" cy="25" rx="6" ry="4.6" fill="${c}" stroke="#2b2438" stroke-width="1.8"/>`),
  note1: (c = '#06d6a0') => S('0 0 40 40', `<path d="M22 30V6c4 2 9 4 9 10" fill="none" stroke="#2b2438" stroke-width="3" stroke-linecap="round"/><ellipse cx="16.5" cy="30" rx="7" ry="5.4" fill="${c}" stroke="#2b2438" stroke-width="1.8"/>`),
  bread: () => S('0 0 40 40', '<path d="M8 19a7 7 0 0 1 2-13h20a7 7 0 0 1 2 13v13a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2z" fill="#e8a65d" stroke="#2b2438" stroke-width="1.8"/><path d="M12 19a4 4 0 0 1 1-9h14a4 4 0 0 1 1 9v11H12z" fill="#ffe3b3"/>'),
  croissant: () => S('0 0 40 40', '<path d="M4 26c2-10 10-16 16-16s14 6 16 16c-4 2-7 0-9-3-2 3-5 4-7 4s-5-1-7-4c-2 3-5 5-9 3z" fill="#e8a65d" stroke="#2b2438" stroke-width="1.8" stroke-linejoin="round"/><path d="M13 16l4 9M20 13v12M27 16l-4 9" stroke="#b9772f" stroke-width="2"/>'),
  crumb: () => S('0 0 40 40', '<path d="M12 22c-2-6 4-10 9-8 6-1 9 5 6 9-2 4-12 5-15-1z" fill="#d9944a" stroke="#2b2438" stroke-width="1.8"/>'),
  drop: (c = '#4cc9f0') => S('0 0 40 40', `<path d="M20 4c7 9 11 15 11 20a11 11 0 0 1-22 0c0-5 4-11 11-20z" fill="${c}" stroke="#2b2438" stroke-width="1.8"/><path d="M15 25a5 5 0 0 0 4 5" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".8"/>`),
  line: (c = '#4cc9f0') => SN('0 0 10 40', `<path d="M5 3v34" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>`),
  bubble: () => S('0 0 40 40', '<circle cx="20" cy="20" r="15" fill="rgba(160,230,255,.35)" stroke="#5fb8e6" stroke-width="1.7"/><path d="M12 15a9 9 0 0 1 6-5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  ball: () => S('0 0 40 40', '<circle cx="20" cy="20" r="16" fill="#fff" stroke="#2b2438" stroke-width="1.8"/><path d="M20 13l6.5 4.7-2.5 7.6h-8l-2.5-7.6z" fill="#1a1a1a"/><path d="M20 13V5M26.5 17.7l7.5-2.5M24 25.3l4.6 6.4M16 25.3l-4.6 6.4M13.5 17.7L6 15.2" stroke="#2b2438" stroke-width="2"/>'),
  bball: () => S('0 0 40 40', '<circle cx="20" cy="20" r="16" fill="#ff8c2b" stroke="#2b2438" stroke-width="1.8"/><path d="M4 20h32M20 4v32M9 8c6 6 6 18 0 24M31 8c-6 6-6 18 0 24" stroke="#2b2438" stroke-width="2" fill="none"/>'),
  star: (c = '#ffd60a') => S('0 0 40 40', `<path d="M20 4l4.8 10 11 1.4-8 7.6 2 10.8L20 28.6 10.2 33.8l2-10.8-8-7.6 11-1.4z" fill="${c}" stroke="#2b2438" stroke-width="1.8" stroke-linejoin="round"/><path d="M13 13l4-7" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".55"/>`),
  spark: (c = '#c6f432') => S('0 0 40 40', `<path d="M20 3l4 13 13 4-13 4-4 13-4-13-13-4 13-4z" fill="${c}" stroke="#2b2438" stroke-width="1.7" stroke-linejoin="round"/>`),
  cloud: (c = '#ffffff') => S('0 0 80 50', `<path d="M18 42a12 12 0 0 1-1-24 16 16 0 0 1 30-6 12 12 0 0 1 20 8 9 9 0 0 1-1 22z" fill="${c}" stroke="#2b2438" stroke-width="2" stroke-linejoin="round"/>`),
  puddle: () => S('0 0 100 30', '<ellipse cx="50" cy="15" rx="46" ry="11" fill="#6cc6ff" stroke="#2b2438" stroke-width="1.8"/><ellipse cx="38" cy="12" rx="14" ry="3" fill="#fff" opacity=".6"/>'),
  rainbow: () => SN('0 0 120 64', ['#ff5d73', '#ff9f43', '#ffd60a', '#5fd39a', '#4cc9f0', '#9b5de5'].map((c, i) => `<path d="M${6 + i * 7} 62a${54 - i * 7} ${54 - i * 7} 0 0 1 ${108 - i * 14} 0" fill="none" stroke="${c}" stroke-width="7"/>`).join('')),
  z: (c = '#9b5de5') => SN('0 0 40 40', `<path d="M10 10h20L10 30h20" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`),
  confetti: (c = '#c6f432') => SN('0 0 20 30', `<rect x="3" y="3" width="14" height="24" rx="3" fill="${c}" stroke="#2b2438" stroke-width="2"/>`),
  balloon: (c = '#ff5d73') => S('0 0 40 70', `<path d="M20 42c-9 0-15-8-15-17a15 15 0 0 1 30 0c0 9-6 17-15 17z" fill="${c}" stroke="#2b2438" stroke-width="1.8"/><path d="M17 42h6l-3 4z" fill="${c}" stroke="#2b2438" stroke-width="2"/><path d="M20 46c-4 5 4 9 0 14s2 6 0 9" fill="none" stroke="#2b2438" stroke-width="1.6"/><path d="M12 20a8 8 0 0 1 5-7" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/>`),
  cake: () => S('0 0 60 60', '<rect x="8" y="30" width="44" height="24" rx="5" fill="#ff9fc3" stroke="#2b2438" stroke-width="2"/><path d="M8 38c4 4 7 4 11 0s7-4 11 0 7 4 11 0 7-4 11 0" fill="none" stroke="#fff" stroke-width="3"/><g class="candles"><path d="M20 30V18M30 30V16M40 30V18" stroke="#4cc9f0" stroke-width="4" stroke-linecap="round"/><g class="flames" fill="#ffb703" stroke="#2b2438" stroke-width="1.4"><path d="M20 15c-3-3 0-6 0-8 2 3 3 5 0 8z"/><path d="M30 13c-3-3 0-6 0-8 2 3 3 5 0 8z"/><path d="M40 15c-3-3 0-6 0-8 2 3 3 5 0 8z"/></g></g>'),
  disco: () => S('0 0 60 70', '<path d="M30 0v14" stroke="#2b2438" stroke-width="2"/><circle cx="30" cy="38" r="22" fill="#d9dde6" stroke="#2b2438" stroke-width="2"/><path d="M8 38h44M30 16v44M12 27h36M12 49h36M19 18q-6 20 0 40M41 18q6 20 0 40" stroke="#8a93a6" stroke-width="1.6" fill="none"/><path d="M20 26l4 4-4 4-4-4z" fill="#fff"/>'),
  burst: (c = '#ff5d73') => SN('0 0 60 60', Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return `<path d="M${30 + Math.cos(a) * 10} ${30 + Math.sin(a) * 10}L${30 + Math.cos(a) * 27} ${30 + Math.sin(a) * 27}" stroke="${i % 2 ? c : '#ffd60a'}" stroke-width="4" stroke-linecap="round"/>`; }).join('')),
  kiss: () => S('0 0 40 30', '<path d="M4 14c4-6 9-8 12-6 2 1 3 2 4 2s2-1 4-2c3-2 8 0 12 6-5 7-10 10-16 10S9 21 4 14z" fill="#ff3d6e" stroke="#2b2438" stroke-width="1.8" stroke-linejoin="round"/><path d="M6 14h28" stroke="#2b2438" stroke-width="2"/>'),
  duckling: () => S('0 0 50 44', '<path d="M6 26c0 9 7 14 17 14h8c9 0 14-5 14-12 0-3-1-5-3-6l-5 3c-3-2-7-2-10-1a9 9 0 1 0-15-5c0 2 1 4 2 5z" fill="#ffd84d" stroke="#2b2438" stroke-width="1.8" stroke-linejoin="round"/><path d="M3 15l7-2v5z" fill="#ff9f1c" stroke="#2b2438" stroke-width="1.6" stroke-linejoin="round"/><circle cx="16" cy="13" r="2" fill="#1a1a1a"/>'),
  shower: () => S('0 0 70 50', '<path d="M4 6h30a6 6 0 0 1 6 6v6" fill="none" stroke="#9aa3b2" stroke-width="5" stroke-linecap="round"/><path d="M26 18h28l-4 10H30z" fill="#c9d1dd" stroke="#2b2438" stroke-width="1.8" stroke-linejoin="round"/><g fill="#1a1a1a"><circle cx="34" cy="24" r="1.4"/><circle cx="40" cy="24" r="1.4"/><circle cx="46" cy="24" r="1.4"/></g>'),
  goal: () => S('0 0 70 60', '<path d="M6 56V6h58v50" fill="none" stroke="#2b2438" stroke-width="3.5"/><path d="M6 6h58v50H6z" fill="#fff" opacity=".6"/><path d="M6 18h58M6 30h58M6 42h58M18 6v50M30 6v50M42 6v50M54 6v50" stroke="#9aa3b2" stroke-width="1.4"/>'),
  hoop: () => S('0 0 60 70', '<rect x="8" y="2" width="44" height="30" rx="3" fill="#fff" stroke="#2b2438" stroke-width="2"/><rect x="21" y="12" width="18" height="12" fill="none" stroke="#ff5d73" stroke-width="1.8"/><ellipse cx="30" cy="34" rx="15" ry="4" fill="none" stroke="#ff8c2b" stroke-width="3.5"/><path d="M16 35l4 22M44 35l-4 22M22 36l4 21M38 36l-4 21M30 38v19M18 46h24" stroke="#9aa3b2" stroke-width="1.4"/>'),
  pebble: () => S('0 0 30 24', '<path d="M4 16c0-7 6-11 12-11s10 4 10 10-5 7-11 7S4 21 4 16z" fill="#a9afba" stroke="#2b2438" stroke-width="1.7"/>'),
  coin: () => S('0 0 40 40', '<circle cx="20" cy="20" r="15" fill="#ffd60a" stroke="#2b2438" stroke-width="1.8"/><circle cx="20" cy="20" r="10" fill="none" stroke="#c99a06" stroke-width="2"/><path d="M9 15a12 12 0 0 1 8-8" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".6"/><path d="M20 14v12" stroke="#a87b00" stroke-width="3" stroke-linecap="round"/>'),
  moon: () => S('0 0 40 40', '<path d="M30 26A14 14 0 1 1 16 6a11 11 0 0 0 14 20z" fill="#ffe8a3" stroke="#2b2438" stroke-width="1.8"/>'),
  word: (t, c = '#c6f432') => SN('0 0 120 50', `<text x="60" y="36" text-anchor="middle" font-family="DM Sans, sans-serif" font-weight="900" font-size="32" fill="${c}" stroke="#2b2438" stroke-width="1.7" paint-order="stroke" letter-spacing="-1">${t}</text>`),
  wind: () => SN('0 0 40 30', '<path d="M4 10h20a5 5 0 1 0-5-5M4 18h28a5 5 0 1 1-5 5M8 26h12" fill="none" stroke="#9aa3b2" stroke-width="2.8" stroke-linecap="round"/>'),
  firework: (c = '#ff5d73') => SN('0 0 80 80', Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return `<circle cx="${40 + Math.cos(a) * 28}" cy="${40 + Math.sin(a) * 28}" r="3.6" fill="${i % 3 ? c : '#ffd60a'}"/><path d="M${40 + Math.cos(a) * 10} ${40 + Math.sin(a) * 10}L${40 + Math.cos(a) * 22} ${40 + Math.sin(a) * 22}" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`; }).join('')),
  thought: () => S('0 0 90 70', '<circle cx="12" cy="62" r="4" fill="#fff" stroke="#2b2438" stroke-width="2"/><circle cx="22" cy="52" r="6" fill="#fff" stroke="#2b2438" stroke-width="2"/><path d="M30 44a12 12 0 0 1 2-22 16 16 0 0 1 28-8 12 12 0 0 1 22 10 10 10 0 0 1-4 20z" fill="#fff" stroke="#2b2438" stroke-width="1.8"/>'),
  sweat: () => S('0 0 20 30', '<path d="M10 3c5 7 7 11 7 15a7 7 0 0 1-14 0c0-4 2-8 7-15z" fill="#9fdcff" stroke="#2b2438" stroke-width="2"/>'),
  flower: (c = '#ff86b6') => S('0 0 40 40', `${[0, 72, 144, 216, 288].map((a) => `<circle cx="${20 + Math.cos((a * Math.PI) / 180) * 8}" cy="${20 + Math.sin((a * Math.PI) / 180) * 8}" r="7" fill="${c}" stroke="#2b2438" stroke-width="2"/>`).join('')}<circle cx="20" cy="20" r="5.5" fill="#ffd60a" stroke="#2b2438" stroke-width="2"/>`),
};

// Objetos presos no pato (em coordenadas do desenho do pato).
const PROP = {
  umbrella: '<path d="M164 160V24" stroke="#4a3b2a" stroke-width="5" stroke-linecap="round"/><path d="M164 160q0 12-10 12t-8-8" fill="none" stroke="#4a3b2a" stroke-width="5" stroke-linecap="round"/><path d="M72 26C80-14 150-24 190 14L196 26c-10-8-20-8-30 0-10-8-20-8-30 0-10-8-20-8-30 0-10-8-18-8-24 0z" fill="#9b5de5" stroke="#2b2438" stroke-width="3" stroke-linejoin="round"/><path d="M124 0c-6 6-10 16-8 26M150-4c2 8 2 20 0 30" stroke="#c9b2ff" stroke-width="3" fill="none"/>',
  towel: '<path d="M54 64C56 28 80 14 100 14s44 14 46 50c-8-6-12-4-14 4-6-10-14-14-32-14S74 58 68 68c-2-8-6-10-14-4z" fill="#ff86b6" stroke="#2b2438" stroke-width="3" stroke-linejoin="round"/><path d="M66 36c20-10 48-10 68 0" stroke="#fff" stroke-width="5" fill="none" stroke-dasharray="8 6"/>',
  nightcap: '<path d="M58 58C60 20 92 8 120 16c22 6 34 22 42 46-6 2-10 0-14-6-8-20-24-30-44-28-18 2-30 14-32 30z" fill="#3a86ff" stroke="#2b2438" stroke-width="3" stroke-linejoin="round"/><circle cx="162" cy="64" r="9" fill="#fff" stroke="#2b2438" stroke-width="1.8"/><path d="M54 58c30-12 64-14 94-2" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none"/>',
  foam: '<g fill="#fff" stroke="#c9e6f5" stroke-width="2"><circle cx="76" cy="40" r="14"/><circle cx="98" cy="30" r="17"/><circle cx="122" cy="38" r="15"/><circle cx="88" cy="46" r="11"/><circle cx="112" cy="48" r="11"/></g><circle cx="134" cy="22" r="6" fill="rgba(160,230,255,.5)" stroke="#5fb8e6" stroke-width="1.5"/>',
  bread: '<g transform="translate(104 94) rotate(-12)"><path d="M-2-9a6 6 0 0 1 2-6h22a6 6 0 0 1 2 6v12H-2z" fill="#e8a65d" stroke="#2b2438" stroke-width="1.8"/><path d="M2-6h18v8H2z" fill="#ffe3b3"/></g>',
  baguette: '<g class="baguette"><path d="M96 88c30-8 70-14 90-10 6 2 6 10 0 12-24 6-60 8-90 6z" fill="#d9944a" stroke="#2b2438" stroke-width="2"/><path d="M120 86l6 6M140 83l6 6M160 81l6 6" stroke="#9c6020" stroke-width="2" stroke-linecap="round"/></g>',
  ballhead: '<g class="ballhead"><circle cx="100" cy="6" r="18" fill="#fff" stroke="#2b2438" stroke-width="2"/><path d="M100 -1l6.5 4.7-2.5 7.6h-8l-2.5-7.6z" fill="#1a1a1a"/></g>',
  horn: '<g transform="translate(110 92)"><path d="M0 0l40-12v24z" fill="#ff86b6" stroke="#2b2438" stroke-width="1.8" stroke-linejoin="round"/><path d="M14-4v8M26-8v16" stroke="#fff" stroke-width="3"/></g>',
  snot: '<circle class="snot" cx="112" cy="100" r="7" fill="rgba(160,230,255,.55)" stroke="#5fb8e6" stroke-width="2"/>',
  mic: '<g transform="translate(150 118) rotate(-20)"><rect x="-6" y="0" width="12" height="40" rx="5" fill="#2b2d42"/><path d="M-3 8v22" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".3"/><circle cx="0" cy="-4" r="11" fill="#9aa3b2" stroke="#2b2438" stroke-width="1.8"/><path d="M-7 -8a8 8 0 0 1 5-4" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".6"/></g>',
  heart: `<g transform="translate(100 140) scale(1.3)"><path d="M0 8C-10-6-24 4-14 14L0 26 14 14C24 4 10-6 0 8z" fill="#ff4d7e" stroke="#2b2438" stroke-width="1.7"/></g>`,
  bow: '<g transform="translate(100 22)"><path d="M0 0l-20-12v24zM0 0l20-12v24z" fill="#ff4d7e" stroke="#2b2438" stroke-width="2"/><circle r="6" fill="#d61f53"/></g>',
};

// ---------------------------------------------------------------------------
// Catálogo: 9 brincadeiras × 5 estilos
// ---------------------------------------------------------------------------
export const ACTIONS = [
  { key: 'dancar', label: 'Dançar', icon: 'music', styles: ['Samba', 'Robô', 'Moonwalk', 'Hip-hop', 'Balé'] },
  { key: 'pao', label: 'Pãozinho', icon: 'bread', styles: ['Pão do céu', 'Arremesso', 'Baguete', 'Migalhas', 'Chuva de pão'] },
  { key: 'bola', label: 'Bola', icon: 'ball', styles: ['Embaixadinha', 'Chute a gol', 'Cabeçada', 'Equilibrista', 'Basquete'] },
  { key: 'chuva', label: 'Chuva', icon: 'rain', styles: ['Guarda-chuva', 'Poças', 'Cantando na chuva', 'Friozinho', 'Arco-íris'] },
  { key: 'carinho', label: 'Carinho', icon: 'heart', styles: ['Coraçõezinhos', 'Abraço', 'Beijinho', 'Cócegas', 'Coração gigante'] },
  { key: 'banho', label: 'Banho', icon: 'bubbles', styles: ['Espuma', 'Chuveiro', 'Patinho', 'Sacudida', 'Toalha'] },
  { key: 'festa', label: 'Festa', icon: 'party', styles: ['Confete', 'Bolo', 'Balões', 'Fogos', 'Discoteca'] },
  { key: 'triste', label: 'Tristinho', icon: 'face-sad', styles: ['Chorinho', 'Nuvem cinza', 'Cabisbaixo', 'Pedrinha', 'Consolo'] },
  { key: 'dormir', label: 'Soninho', icon: 'moon', styles: ['Cochilo', 'Ronco', 'Sonhando', 'Pescando', 'Boa noite'] },
];

const LINES = {
  dancar: ['Olha o meu gingado!', 'Bip bop, modo robô ativado.', 'Quack… hee-hee!', 'Levanta as asas aí!', 'Uma pirueta pra vocês!'],
  pao: ['Pão quentinho! Nhac!', 'Peguei no ar!', 'Baguete inteira? Desafio aceito.', 'Toda migalha conta, igual centavo.', 'Tá chovendo pão!'],
  bola: ['Embaixadinha de craque!', 'GOOOL do Patolino!', 'De cabeça!', 'Equilíbrio é tudo, até no orçamento.', 'Cesta de três!'],
  chuva: ['Pato preparado não se molha.', 'Splash! Splash!', 'Cantando na chuvaaa!', 'Brrr… que friozinho.', 'Depois da chuva vem o arco-íris.'],
  carinho: ['Ai que gostoso!', 'Abraço de pato!', 'Smack!', 'Hahaha, para, para!', 'Amo vocês desse tamanho!'],
  banho: ['Espuminha!', 'Banho tomado, pato cheiroso.', 'Olha meu amiguinho!', 'Sacode, sacode!', 'Sequinho e brilhando.'],
  festa: ['Festa!', 'Faz um pedido!', 'Lá vou eu!', 'Que lindo!', 'Na pista!'],
  triste: ['Snif… snif…', 'Uma nuvenzinha me seguindo…', 'Hoje tô meio pra baixo.', 'Hmpf.', 'Ah, um coração! Já melhorei!'],
  dormir: ['Só um cochilinho…', 'Rrronc… shhh…', 'Sonhando com cofrinho cheio…', 'Não tô dormindo! Tô… zzz', 'Boa noite, casal!'],
};

const COLORS = ['#c6f432', '#ff86b6', '#4cc9f0', '#ffd60a', '#9b5de5', '#ff9f43', '#06d6a0', '#ff5d73'];
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------------------------------------------------------------------------
// Controle
// ---------------------------------------------------------------------------
export function createPato({ holder, fx, bubble }) {
  const live = new Set();
  const timers = new Set();
  let token = 0;
  let acting = false;
  let idleTimer = null;
  let taps = [];
  let talking = null;
  let visible = true;

  const q = (sel) => holder.querySelector(sel);
  const parts = () => ({
    svg: q('svg.duck'), rig: q('.duck-rig'), body: q('.duck-body'), head: q('.duck-head'), wl: q('.wing-l'), wr: q('.wing-r'),
    fl: q('.foot-l'), fr: q('.foot-r'), eyes: q('.duck-eyes'), pupils: q('.duck-pupils'), shadow: q('.duck-shadow'), tail: q('.duck-tail'),
    propR: q('.prop-r'), propL: q('.prop-l'), propHead: q('.prop-head'),
  });

  // ---- utilidades -----------------------------------------------------
  const later = (ms, fn) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
  function run(el, frames, dur, o = {}) {
    if (!el?.animate) return null;
    const a = el.animate(frames, { duration: dur, easing: o.ease || 'ease-in-out', iterations: o.it || 1, delay: o.delay || 0, fill: o.fill || 'none', direction: o.dir || 'normal', composite: o.add ? 'add' : 'replace' });
    live.add(a);
    a.finished.then(() => live.delete(a), () => live.delete(a));
    return a;
  }
  const T = (s) => ({ transform: s });
  const osc = (a, b, n) => { const f = []; for (let i = 0; i <= n * 2; i++) f.push(T(i % 2 ? b : a)); return f; };
  const P = () => parts();
  const face = (ex) => { const s = P().svg; if (!s) return; if (ex) s.dataset.ex = ex; else delete s.dataset.ex; };
  const beak = (open) => P().svg?.classList.toggle('beak-o', !!open);
  const restBeak = () => { const s = P().svg; beak(!!s && (s.classList.contains('mood-radiante') || s.classList.contains('mood-festa'))); };
  const chomp = (n, every = 220, delay = 0) => { for (let i = 0; i < n * 2; i++) later(delay + i * every / 2, () => beak(i % 2 === 0)); later(delay + n * every, () => beak(false)); };
  const prop = (where, name) => { const g = P()[where]; if (!g) return null; g.insertAdjacentHTML('beforeend', `<g class="p-${name}">${finish(PROP[name], `p${++sid}`, [0, -20, 200, 200])}</g>`); return g.lastElementChild; };
  const say = (text, ms = 2400) => {
    if (!bubble) return;
    bubble.textContent = text;
    bubble.classList.remove('show'); void bubble.offsetWidth; bubble.classList.add('show');
    clearTimeout(bubble._t); bubble._t = setTimeout(() => bubble.classList.remove('show'), ms);
  };

  // coordenadas do pato → pixels da camada de efeitos
  function toPx(x, y) {
    const svg = P().svg;
    const m = svg?.getScreenCTM();
    const r = fx.getBoundingClientRect();
    if (!m) return { x: 0, y: 0, k: 1 };
    return { x: m.a * x + m.e - r.left, y: m.d * y + m.f - r.top, k: m.a };
  }
  /** Figurinha voando de um ponto a outro (coordenadas do pato). */
  function fly(svgStr, o) {
    const { from, to = from, size = 26, dur = 1200, delay = 0, rot = 0, arc = 0, fade = true, s0 = 1, s1 = 1, ease = 'ease-out', spin = 0, keep = false, z = 1 } = o;
    const a = toPx(from[0], from[1]);
    const b = toPx(to[0], to[1]);
    const px = size * a.k;
    const el = document.createElement('div');
    el.className = 'sprite';
    el.style.cssText = `left:${a.x - px / 2}px;top:${a.y - px / 2}px;width:${px}px;height:${px}px;z-index:${z}`;
    el.innerHTML = svgStr;
    fx.appendChild(el);
    const dx = b.x - a.x, dy = b.y - a.y;
    const frames = [
      { transform: `translate(0,0) rotate(${rot}deg) scale(${s0})`, opacity: 0 },
      { transform: `translate(${dx * 0.08}px,${dy * 0.08 - arc * a.k * 0.3}px) rotate(${rot + spin * 0.08}deg) scale(${s0 + (s1 - s0) * 0.1})`, opacity: 1, offset: 0.08 },
    ];
    if (arc) frames.push({ transform: `translate(${dx / 2}px,${dy / 2 - arc * a.k}px) rotate(${rot + spin / 2}deg) scale(${(s0 + s1) / 2})`, opacity: 1, offset: 0.5 });
    frames.push({ transform: `translate(${dx}px,${dy}px) rotate(${rot + spin}deg) scale(${s1})`, opacity: fade ? 0 : 1 });
    const an = run(el, frames, dur, { delay, ease, fill: keep ? 'forwards' : 'backwards' });
    if (!keep) later(delay + dur + 40, () => el.remove());
    return { el, an };
  }
  /** Figurinha parada (aparece, fica e some). */
  function show(svgStr, o) {
    const { at, size = 40, dur = 2000, delay = 0, pop = true } = o;
    const a = toPx(at[0], at[1]);
    const px = size * a.k;
    const el = document.createElement('div');
    el.className = 'sprite';
    el.style.cssText = `left:${a.x - px / 2}px;top:${a.y - px / 2}px;width:${px}px;height:${px}px`;
    el.innerHTML = svgStr;
    fx.appendChild(el);
    run(el, [{ transform: 'scale(0)', opacity: 0 }, { transform: pop ? 'scale(1.15)' : 'scale(1)', opacity: 1, offset: 0.1 }, { transform: 'scale(1)', opacity: 1, offset: 0.16 }, { transform: 'scale(1)', opacity: 1, offset: 0.88 }, { transform: 'scale(.6)', opacity: 0 }], dur, { delay, ease: 'ease-out', fill: 'backwards' });
    later(delay + dur + 40, () => el.remove());
    return el;
  }
  const floatUp = (mk, n, o = {}) => { for (let i = 0; i < n; i++) { const x = rnd(o.x0 ?? 30, o.x1 ?? 170); const y = o.y ?? rnd(90, 150); fly(mk(i), { from: [x, y], to: [x + rnd(-30, 30), y - rnd(90, 140)], size: o.size || rnd(20, 30), dur: o.dur || rnd(1300, 1900), delay: (o.delay || 0) + i * (o.gap || 120), rot: rnd(-20, 20), spin: rnd(-40, 40), s0: 0.5, s1: 1.15 }); } };
  const rain = (n, o = {}) => { for (let i = 0; i < n; i++) { const x = rnd(o.x0 ?? 0, o.x1 ?? 200); const y0 = o.y0 ?? -20; fly(o.mk ? o.mk(i) : SPR.line(), { from: [x, y0], to: [x - 8, o.y1 ?? 205], size: o.size || 12, dur: o.dur || rnd(500, 750), delay: (o.delay || 0) + i * (o.gap || 45), fade: false, ease: 'linear', s0: 1, s1: 1 }); } };
  const burst = (mk, n, at, o = {}) => { for (let i = 0; i < n; i++) { const ang = (i / n) * Math.PI * 2 + rnd(-0.2, 0.2); const r = o.r || rnd(50, 80); fly(mk(i), { from: at, to: [at[0] + Math.cos(ang) * r, at[1] + Math.sin(ang) * r + (o.fall || 0)], size: o.size || rnd(14, 22), dur: o.dur || 900, delay: o.delay || 0, spin: rnd(-180, 180), s0: 0.4, s1: 1, ease: 'cubic-bezier(.2,.8,.3,1)' }); } };
  const notes = (ms, gap = 320, delay = 0) => { for (let t = 0; t < ms; t += gap) later(delay + t, () => { const x = pick([rnd(16, 55), rnd(145, 186)]); fly((Math.random() < 0.5 ? SPR.note : SPR.note1)(pick(COLORS)), { from: [x, rnd(60, 120)], to: [x + rnd(-20, 20), rnd(-10, 20)], size: rnd(20, 28), dur: 1400, rot: rnd(-15, 15), spin: rnd(-30, 30), s0: 0.6, s1: 1 }); }); };

  // ---- movimentos básicos ----------------------------------------------
  const hop = (h = 26, dur = 600, delay = 0, extra = '') => {
    const { rig, shadow } = P();
    // agacha (antecipação) → estica no ar (ease-out) → cai (ease-in) → amassa na aterrissagem → acomoda
    run(rig, [{ transform: `translateY(0) scale(1,1) ${extra}`, easing: 'ease-out' }, { transform: `translateY(0) scale(1.1,.87) ${extra}`, offset: 0.14, easing: 'cubic-bezier(.22,1,.36,1)' }, { transform: `translateY(${-h}px) scale(.93,1.09) ${extra}`, offset: 0.46, easing: 'ease-in' }, { transform: `translateY(0) scale(1.12,.85) ${extra}`, offset: 0.78, easing: 'cubic-bezier(.22,1,.36,1)' }, { transform: `translateY(0) scale(.98,1.03) ${extra}`, offset: 0.9 }, T(`translateY(0) scale(1,1) ${extra}`)], dur, { delay, ease: 'linear' });
    run(shadow, [T('scale(1)'), { transform: 'scale(.55)', opacity: 0.5, offset: 0.5 }, T('scale(1)')], dur, { delay });
  };
  const steps = (beat, n, delay = 0, lift = 12) => {
    const { fl, fr } = P();
    run(fl, [T('translateY(0) rotate(0)'), T(`translateY(${-lift}px) rotate(-14deg)`), T('translateY(0) rotate(0)'), T('translateY(0) rotate(0)')], beat * 2, { it: n, delay });
    run(fr, [T('translateY(0) rotate(0)'), T('translateY(0) rotate(0)'), T(`translateY(${-lift}px) rotate(14deg)`), T('translateY(0) rotate(0)')], beat * 2, { it: n, delay });
  };
  const wings = (degL, degR, dur, n = 1, o = {}) => { const { wl, wr } = P(); run(wl, osc('rotate(0deg)', `rotate(${degL}deg)`, 1), dur, { it: n, ...o }); run(wr, osc('rotate(0deg)', `rotate(${-degR}deg)`, 1), dur, { it: n, ...o }); };
  const wingsAlt = (deg, beat, n, delay = 0) => { const { wl, wr } = P(); run(wl, [T('rotate(0)'), T(`rotate(${deg}deg)`), T('rotate(0)'), T('rotate(0)')], beat * 2, { it: n, delay }); run(wr, [T('rotate(0)'), T('rotate(0)'), T(`rotate(${-deg}deg)`), T('rotate(0)')], beat * 2, { it: n, delay }); };
  const nod = (deg, beat, n, delay = 0, y = 4) => run(P().head, osc('rotate(0) translateY(0)', `rotate(${deg}deg) translateY(${y}px)`, 1), beat * 2, { it: n, delay });
  const shake = (el, amp, beat, n, delay = 0) => run(el, osc(`translateX(${-amp}px)`, `translateX(${amp}px)`, 1), beat * 2, { it: n, delay, ease: 'linear' });
  const quack = (delay = 0) => later(delay, () => { beak(true); sound('quack'); later(260, () => beak(false)); });

  // ---- 45 animações ------------------------------------------------------
  const STY = {
    dancar: [
      () => { // Samba: passinhos alternados, quadril e asas
        const b = 300, n = 8;
        steps(b, n / 2 * 1, 0, 14); steps(b, n / 2, b * n, 14);
        run(P().body, [T('rotate(-7deg) translateX(-5px)'), T('rotate(7deg) translateX(5px)')], b, { it: n * 2, dir: 'alternate' });
        wingsAlt(70, b, n);
        nod(8, b / 2, n * 2, 0, 3);
        face('happy'); beak(true); notes(b * n * 2); sound('tada');
        return b * n * 2;
      },
      () => { // Robô: movimentos travados em degraus
        const { wl, wr, head, body, rig } = P();
        const st = 'steps(1, end)';
        run(wl, [T('rotate(0)'), T('rotate(90deg)'), T('rotate(90deg)'), T('rotate(45deg)'), T('rotate(0)'), T('rotate(120deg)'), T('rotate(0)')], 2800, { ease: st });
        run(wr, [T('rotate(0)'), T('rotate(0)'), T('rotate(-90deg)'), T('rotate(-45deg)'), T('rotate(-120deg)'), T('rotate(0)'), T('rotate(0)')], 2800, { ease: st });
        run(head, [T('rotate(0)'), T('rotate(15deg)'), T('rotate(-15deg)'), T('rotate(0) translateY(-6px)'), T('rotate(15deg)'), T('rotate(0)')], 2800, { ease: st });
        run(rig, [T('translateX(0)'), T('translateX(-14px)'), T('translateX(-14px)'), T('translateX(14px)'), T('translateX(14px)'), T('translateX(0)')], 2800, { ease: st });
        run(body, [T('rotate(0)'), T('rotate(-5deg)'), T('rotate(5deg)'), T('rotate(0)')], 1400, { ease: st, it: 2 });
        face('wide'); for (let i = 0; i < 6; i++) later(i * 466, () => sound('pop'));
        later(500, () => fly(SPR.word('BIP'), { from: [40, 60], to: [30, 20], size: 50, dur: 900 }));
        later(1500, () => fly(SPR.word('BOP', '#4cc9f0'), { from: [160, 60], to: [170, 20], size: 50, dur: 900 }));
        return 2900;
      },
      () => { // Moonwalk: desliza pra trás com os pés alternando
        const { rig, fl, fr, body, head } = P();
        run(rig, [T('translateX(34px)'), T('translateX(-34px)'), { transform: 'translateX(-34px) scaleX(-1)', offset: 0.75 }, T('translateX(0) scaleX(1)')], 3200, { ease: 'linear' });
        run(fl, [T('translate(0,0) rotate(0)'), T('translate(10px,-6px) rotate(20deg)'), T('translate(0,0)')], 600, { it: 4 });
        run(fr, [T('translate(0,0)'), T('translate(0,0)'), T('translate(10px,-6px) rotate(20deg)'), T('translate(0,0)')], 600, { it: 4 });
        run(body, [T('rotate(0)'), T('rotate(-8deg)'), T('rotate(-8deg)'), T('rotate(0)')], 3200);
        run(head, [T('rotate(0)'), T('rotate(-10deg)'), T('rotate(-10deg)'), { transform: 'rotate(0)', offset: 0.75 }, T('rotate(0)')], 3200);
        face('cool'); notes(3000, 400); sound('swoosh');
        later(2500, () => { wings(150, 0, 500); quack(); });
        return 3300;
      },
      () => { // Hip-hop: pulinhos, "levanta o teto" e pose final
        const b = 330;
        for (let i = 0; i < 4; i++) hop(16, b * 2, i * b * 2);
        const { wl, wr, head } = P();
        run(wl, [T('rotate(100deg)'), T('rotate(150deg)')], b, { it: 8, dir: 'alternate' });
        run(wr, [T('rotate(-100deg)'), T('rotate(-150deg)')], b, { it: 8, dir: 'alternate' });
        nod(14, b / 2, 16, 0, 6);
        later(b * 8, () => { run(wl, [T('rotate(0)'), T('rotate(160deg)')], 300, { fill: 'forwards' }); run(wr, [T('rotate(0)'), T('rotate(-30deg)')], 300, { fill: 'forwards' }); run(head, [T('rotate(0)'), T('rotate(-14deg)')], 300, { fill: 'forwards' }); burst(() => SPR.spark(pick(COLORS)), 10, [100, 90]); sound('tada'); });
        face('cool'); beak(true); notes(b * 8, 260);
        later(b * 8 + 900, () => { live.forEach((a) => { if (a.effect?.getComputedTiming().fill === 'forwards') a.cancel(); }); });
        return b * 8 + 1000;
      },
      () => { // Balé: pirueta na ponta do pé
        const { rig, fl, wl, wr, head } = P();
        run(fl, [T('translate(0,0) rotate(0)'), { transform: 'translate(10px,-26px) rotate(-70deg)', offset: 0.15 }, { transform: 'translate(10px,-26px) rotate(-70deg)', offset: 0.85 }, T('translate(0,0) rotate(0)')], 3000);
        run(rig, [T('translateY(0) scaleX(1)'), { transform: 'translateY(-10px) scaleX(1)', offset: 0.15 }, { transform: 'translateY(-10px) scaleX(-1)', offset: 0.3 }, { transform: 'translateY(-10px) scaleX(1)', offset: 0.45 }, { transform: 'translateY(-10px) scaleX(-1)', offset: 0.6 }, { transform: 'translateY(-10px) scaleX(1)', offset: 0.75 }, T('translateY(0) scaleX(1)')], 3000);
        run(wl, [T('rotate(0)'), { transform: 'rotate(160deg)', offset: 0.2 }, { transform: 'rotate(160deg)', offset: 0.85 }, T('rotate(0)')], 3000);
        run(wr, [T('rotate(0)'), { transform: 'rotate(-160deg)', offset: 0.2 }, { transform: 'rotate(-160deg)', offset: 0.85 }, T('rotate(0)')], 3000);
        run(head, [T('rotate(0)'), T('rotate(-8deg) translateY(-3px)'), T('rotate(0)')], 3000);
        face('closed');
        for (let i = 0; i < 6; i++) later(300 + i * 380, () => fly(SPR.spark(pick(['#ffd60a', '#ff86b6', '#c6f432'])), { from: [100 + rnd(-60, 60), rnd(40, 160)], to: [100 + rnd(-80, 80), rnd(0, 120)], size: 18, dur: 1000, spin: 180 }));
        sound('tada');
        return 3100;
      },
    ],
    pao: [
      () => { // Pão do céu: cai, ele abre o bico e come
        const { head } = P();
        fly(SPR.bread(), { from: [100, -30], to: [104, 92], size: 34, dur: 900, ease: 'cubic-bezier(.5,0,1,1)', spin: 240, fade: false });
        run(head, [T('rotate(0) translateY(0)'), T('rotate(-6deg) translateY(-8px)'), { transform: 'rotate(-6deg) translateY(-8px)', offset: 0.35 }, T('rotate(0)'), T('rotate(0) translateY(3px)'), T('rotate(0)')], 2400);
        later(200, () => { face('wide'); beak(true); });
        later(900, () => { face('happy'); sound('pop'); chomp(5, 260); });
        later(1000, () => burst(() => SPR.crumb(), 6, [104, 100], { r: 40, fall: 50, size: 10, dur: 900 }));
        later(2300, () => { burst(() => SPR.heart(), 4, [100, 70], { r: 50, size: 18 }); quack(); });
        wings(40, 40, 600, 4, { delay: 900 });
        return 2900;
      },
      () => { // Arremesso: pão em arco, pulo e pega no ar
        fly(SPR.croissant(), { from: [-30, 120], to: [104, 70], arc: 90, size: 34, dur: 1000, spin: 360, ease: 'ease-out', fade: false });
        const { head } = P();
        run(head, [T('rotate(0)'), T('rotate(-14deg)'), T('rotate(-8deg) translateY(-6px)'), T('rotate(0)')], 1100);
        later(450, () => { hop(40, 700); face('wide'); beak(true); });
        later(1000, () => { sound('pop'); show(SPR.word('PEGUEI!'), { at: [100, 4], size: 90, dur: 1200 }); face('happy'); chomp(4, 240, 200); });
        later(1300, () => wings(150, 150, 400, 2));
        return 2600;
      },
      () => { // Baguete: mastiga uma baguete inteira, que vai encolhendo
        const g = prop('propHead', 'baguette');
        const bg = g?.querySelector('.baguette');
        if (bg) { bg.style.transformBox = 'view-box'; bg.style.transformOrigin = '96px 90px'; run(bg, [T('translateX(60px) scaleX(1)'), { transform: 'translateX(0) scaleX(1)', offset: 0.15 }, { transform: 'scaleX(.75)', offset: 0.4 }, { transform: 'scaleX(.5)', offset: 0.6 }, { transform: 'scaleX(.22)', offset: 0.8 }, T('scaleX(0)')], 3000, { ease: 'steps(6, end)', fill: 'forwards' }); }
        nod(6, 220, 12, 400, 2);
        face('closed'); chomp(11, 240, 450);
        later(500, () => burst(() => SPR.crumb(), 8, [120, 96], { r: 50, fall: 60, size: 9, dur: 1200 }));
        later(2900, () => { face('happy'); quack(); fly(SPR.word('BURP', '#ffd60a'), { from: [130, 60], to: [160, 20], size: 60, dur: 1000 }); });
        return 3400;
      },
      () => { // Migalhas: bica o chão indo de um lado pro outro
        const xs = [50, 80, 120, 150, 100];
        xs.forEach((x, i) => show(SPR.crumb(), { at: [x, 196], size: 12, dur: 600 + i * 480, delay: 0 }));
        const { rig, body, head } = P();
        run(rig, [T('translateX(-40px)'), T('translateX(-14px)'), T('translateX(14px)'), T('translateX(40px)'), T('translateX(0)')], 2900, { ease: 'steps(4, start)' });
        run(body, [T('rotate(0)'), T('rotate(16deg)'), T('rotate(0)')], 580, { it: 5 });
        run(head, [T('rotate(0) translateY(0)'), T('rotate(24deg) translateY(30px)'), T('rotate(0) translateY(0)')], 580, { it: 5 });
        for (let i = 0; i < 5; i++) later(290 + i * 580, () => { beak(true); sound('pop'); later(140, () => beak(false)); });
        face('happy');
        later(2950, () => quack());
        return 3200;
      },
      () => { // Chuva de pão: corre pra pegar os pães que caem
        const xs = [40, 160, 70, 140, 100];
        const { rig } = P();
        run(rig, xs.map((x) => T(`translateX(${x - 100}px)`)).concat([T('translateX(0)')]), 3200);
        xs.forEach((x, i) => later(i * 560, () => fly((i % 2 ? SPR.croissant : SPR.bread)(), { from: [x, -30], to: [x, 92], size: 28, dur: 520, ease: 'ease-in', spin: 200 })));
        xs.forEach((_, i) => later(i * 560 + 520, () => { beak(true); sound('pop'); later(160, () => beak(false)); }));
        steps(150, 10, 0, 8);
        face('wide'); later(2900, () => { face('happy'); quack(); burst(() => SPR.heart(), 5, [100, 80], { size: 16 }); });
        return 3500;
      },
    ],
    bola: [
      () => { // Embaixadinha
        const { fr, body } = P();
        const n = 6, b = 460;
        run(fr, [T('rotate(0) translateY(0)'), { transform: 'rotate(-30deg) translateY(-14px)', offset: 0.5 }, T('rotate(0) translateY(0)')], b, { it: n });
        run(body, [T('rotate(0)'), T('rotate(-4deg)'), T('rotate(0)')], b, { it: n });
        for (let i = 0; i < n; i++) later(i * b, () => { fly(SPR.ball(), { from: [124, 178], to: [124, 178], arc: 70 + (i % 2) * 20, size: 26, dur: b, spin: 360, fade: false, ease: 'linear' }); sound('pop'); });
        later(n * b, () => { show(SPR.word(`${n}x!`), { at: [100, 10], size: 70, dur: 1000 }); quack(); });
        face('wide'); wingsAlt(30, b / 2, n);
        return n * b + 900;
      },
      () => { // Chute a gol
        show(SPR.goal(), { at: [182, 140], size: 70, dur: 3200, pop: false });
        fly(SPR.ball(), { from: [-20, 186], to: [80, 186], size: 24, dur: 800, spin: 360, fade: false, ease: 'ease-out' });
        const { fl, body, rig } = P();
        run(rig, [T('translateX(0)'), T('translateX(-20px)'), T('translateX(-20px)'), T('translateX(10px)'), T('translateX(0)')], 1600, { delay: 400 });
        run(fl, [T('rotate(0)'), { transform: 'rotate(30deg) translateX(-6px)', offset: 0.5 }, { transform: 'rotate(-50deg) translateY(-8px)', offset: 0.7 }, T('rotate(0)')], 900, { delay: 700 });
        run(body, [T('rotate(0)'), T('rotate(8deg)'), T('rotate(-6deg)'), T('rotate(0)')], 900, { delay: 700 });
        later(1300, () => { sound('pop'); fly(SPR.ball(), { from: [80, 186], to: [182, 140], arc: 40, size: 24, dur: 600, spin: 720, fade: false }); });
        later(1900, () => { show(SPR.word('GOOOL!'), { at: [100, 10], size: 100, dur: 1400 }); burst(() => SPR.confetti(pick(COLORS)), 14, [170, 120], { r: 70 }); sound('tada'); hop(30, 600); wings(160, 160, 300, 4); face('happy'); beak(true); });
        face('wide');
        return 3400;
      },
      () => { // Cabeçada
        const { head, body } = P();
        for (let i = 0; i < 3; i++) {
          const t = i * 900;
          later(t, () => fly(SPR.ball(), { from: [100 + (i - 1) * 30, -40], to: [100, 22], size: 30, dur: 450, ease: 'ease-in', spin: 180, fade: false }));
          later(t + 450, () => { sound('pop'); fly(SPR.ball(), { from: [100, 22], to: [100 + (i - 1) * 90, -60], size: 30, dur: 500, ease: 'ease-out', spin: 360 }); show(SPR.star(), { at: [80, 20], size: 18, dur: 400 }); });
          run(head, [T('rotate(0) translateY(0)'), { transform: 'rotate(0) translateY(6px)', offset: 0.4 }, { transform: 'rotate(-12deg) translateY(-12px)', offset: 0.55 }, T('rotate(0) translateY(0)')], 900, { delay: t });
          run(body, [T('scaleY(1)'), { transform: 'scaleY(.92)', offset: 0.4 }, { transform: 'scaleY(1.05)', offset: 0.55 }, T('scaleY(1)')], 900, { delay: t });
        }
        face('wide'); later(2700, () => { face('dizzy'); for (let i = 0; i < 3; i++) fly(SPR.star(), { from: [100, 30], to: [100, 30], arc: 0, size: 14, dur: 900, delay: i * 120, spin: 360 }); });
        return 3600;
      },
      () => { // Equilibrista: bola na cabeça, corpo compensando
        const g = prop('propHead', 'ballhead');
        const bh = g?.querySelector('.ballhead');
        if (bh) { bh.style.transformBox = 'view-box'; bh.style.transformOrigin = '100px 24px'; run(bh, [T('rotate(0) translateX(0)'), T('rotate(40deg) translateX(12px)'), T('rotate(-30deg) translateX(-10px)'), T('rotate(20deg) translateX(8px)'), T('rotate(-10deg) translateX(-4px)'), T('rotate(0)')], 3200, { fill: 'forwards' }); }
        const { body, head, wl, wr, rig } = P();
        run(body, [T('rotate(0)'), T('rotate(-10deg)'), T('rotate(9deg)'), T('rotate(-6deg)'), T('rotate(3deg)'), T('rotate(0)')], 3200);
        run(head, [T('rotate(0)'), T('rotate(-6deg)'), T('rotate(8deg)'), T('rotate(-4deg)'), T('rotate(0)')], 3200);
        run(rig, [T('translateX(0)'), T('translateX(16px)'), T('translateX(-14px)'), T('translateX(8px)'), T('translateX(0)')], 3200);
        run(wl, [T('rotate(80deg)'), T('rotate(110deg)'), T('rotate(70deg)')], 800, { it: 4 });
        run(wr, [T('rotate(-80deg)'), T('rotate(-60deg)'), T('rotate(-110deg)')], 800, { it: 4 });
        face('wide'); later(2900, () => { face('happy'); show(SPR.word('TA-DÁ!'), { at: [100, 120], size: 80, dur: 1000 }); sound('tada'); });
        return 3600;
      },
      () => { // Basquete: quica, pula e arremessa
        show(SPR.hoop(), { at: [178, 40], size: 56, dur: 3600, pop: false });
        const { wr, rig } = P();
        for (let i = 0; i < 4; i++) {
          later(i * 380, () => { fly(SPR.bball(), { from: [150, 130], to: [150, 186], size: 22, dur: 190, ease: 'ease-in', fade: false }); later(190, () => { fly(SPR.bball(), { from: [150, 186], to: [150, 130], size: 22, dur: 190, ease: 'ease-out', fade: false }); sound('pop'); }); });
        }
        run(wr, [T('rotate(0)'), T('rotate(-30deg)')], 190, { it: 8, dir: 'alternate' });
        later(1600, () => { hop(46, 800); run(wr, [T('rotate(0)'), T('rotate(-170deg)'), T('rotate(-120deg)')], 800); });
        later(1900, () => fly(SPR.bball(), { from: [150, 40], to: [178, 52], arc: 60, size: 22, dur: 700, spin: 400, fade: false }));
        later(2600, () => { fly(SPR.bball(), { from: [178, 52], to: [178, 120], size: 22, dur: 400 }); show(SPR.word('CESTA!', '#ff8c2b'), { at: [80, 20], size: 90, dur: 1100 }); sound('tada'); face('happy'); });
        void rig; face('wide');
        return 3700;
      },
    ],
    chuva: [
      () => { // Guarda-chuva
        show(SPR.cloud('#d7dbe3'), { at: [100, -6], size: 120, dur: 3400, pop: false });
        rain(50, { y0: 0, y1: 205, gap: 55, x0: 10, x1: 190 });
        const g = prop('propR', 'umbrella');
        if (g) run(g, [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1 }], 3300);
        const { body, wr } = P();
        run(wr, [T('rotate(0)'), { transform: 'rotate(-8deg)', offset: 0.1 }, { transform: 'rotate(-8deg)', offset: 0.9 }, T('rotate(0)')], 3300);
        run(body, [T('rotate(-5deg)'), T('rotate(5deg)')], 600, { it: 5, dir: 'alternate' });
        steps(300, 5, 0, 6); face('happy'); notes(3000, 600);
        return 3400;
      },
      () => { // Poças: pula e espirra água
        show(SPR.puddle(), { at: [100, 196], size: 120, dur: 3400, pop: false });
        rain(30, { gap: 80 });
        for (let i = 0; i < 3; i++) {
          hop(40, 800, i * 950);
          later(i * 950 + 700, () => { burst(() => SPR.drop(), 8, [100, 192], { r: 60, fall: -10, size: 14, dur: 700 }); sound('swoosh'); });
        }
        wings(120, 120, 400, 6); face('happy'); beak(true);
        return 3300;
      },
      () => { // Cantando na chuva: gira de asas abertas
        rain(60, { gap: 50 });
        const { rig, wl, wr, head } = P();
        run(wl, [T('rotate(0)'), { transform: 'rotate(110deg)', offset: 0.15 }, { transform: 'rotate(110deg)', offset: 0.85 }, T('rotate(0)')], 3200);
        run(wr, [T('rotate(0)'), { transform: 'rotate(-110deg)', offset: 0.15 }, { transform: 'rotate(-110deg)', offset: 0.85 }, T('rotate(0)')], 3200);
        run(rig, [T('scaleX(1)'), T('scaleX(-1)'), T('scaleX(1)'), T('scaleX(-1)'), T('scaleX(1)')], 3200);
        run(head, [T('rotate(0)'), T('rotate(-12deg) translateY(-4px)'), T('rotate(0)')], 1600, { it: 2 });
        face('closed'); beak(true); notes(3000, 300);
        return 3300;
      },
      () => { // Friozinho: nuvem só em cima dele, treme e espirra
        show(SPR.cloud('#9aa3b2'), { at: [100, -2], size: 90, dur: 3400, pop: false });
        rain(26, { x0: 70, x1: 130, y0: 10, gap: 110 });
        const { rig, wl, wr } = P();
        shake(rig, 2.5, 50, 22);
        run(wl, [T('rotate(0)'), T('rotate(-40deg) translateX(18px)')], 400, { fill: 'forwards' });
        run(wr, [T('rotate(0)'), T('rotate(40deg) translateX(-18px)')], 400, { fill: 'forwards' });
        face('sad');
        later(2300, () => { face('closed'); run(P().head, [T('rotate(0)'), T('rotate(-12deg) translateY(-6px)'), T('rotate(10deg) translateY(6px)'), T('rotate(0)')], 500); beak(true); fly(SPR.word('ATCHIM!', '#9fdcff'), { from: [120, 60], to: [170, 30], size: 90, dur: 1000 }); burst(() => SPR.sweat(), 5, [116, 96], { r: 40, size: 10 }); sound('pop'); });
        later(3300, () => live.forEach((a) => a.effect?.getComputedTiming().fill === 'forwards' && a.cancel()));
        return 3400;
      },
      () => { // Arco-íris: a chuva passa e o arco-íris aparece
        const c = show(SPR.cloud('#b9c0cc'), { at: [100, 0], size: 110, dur: 1700, pop: false });
        void c;
        rain(30, { gap: 50, dur: 600 });
        face('sad');
        later(1600, () => { show(SPR.rainbow(), { at: [100, 60], size: 210, dur: 2200 }); show(SPR.cloud(), { at: [10, 40], size: 50, dur: 2200 }); show(SPR.cloud(), { at: [190, 40], size: 50, dur: 2200 }); face('star'); beak(true); hop(30, 600); hop(30, 600, 650); sound('tada'); wings(140, 140, 400, 4); });
        later(1800, () => burst(() => SPR.spark(pick(COLORS)), 10, [100, 60], { r: 90, size: 16 }));
        return 3900;
      },
    ],
    carinho: [
      () => { // Coraçõezinhos
        floatUp(() => SPR.heart(pick(['#ff4d7e', '#ff86b6', '#ff9fb2', '#c6f432'])), 10, { gap: 160 });
        const { body, head } = P();
        run(body, [T('rotate(-6deg)'), T('rotate(6deg)')], 300, { it: 8, dir: 'alternate' });
        run(head, [T('rotate(0)'), T('rotate(12deg)')], 600, { it: 4, dir: 'alternate' });
        face('love'); quack(200); quack(1400);
        return 2600;
      },
      () => { // Abraço: as asas envolvem o próprio corpo
        const { wl, wr, body } = P();
        run(wl, [T('rotate(0)'), { transform: 'rotate(-55deg) translate(26px,6px)', offset: 0.25 }, { transform: 'rotate(-55deg) translate(26px,6px)', offset: 0.8 }, T('rotate(0)')], 2800);
        run(wr, [T('rotate(0)'), { transform: 'rotate(55deg) translate(-26px,6px)', offset: 0.25 }, { transform: 'rotate(55deg) translate(-26px,6px)', offset: 0.8 }, T('rotate(0)')], 2800);
        run(body, [T('scale(1)'), { transform: 'scale(1.06,.94)', offset: 0.3 }, { transform: 'scale(.97,1.03)', offset: 0.45 }, { transform: 'scale(1.06,.94)', offset: 0.6 }, T('scale(1)')], 2800);
        face('closed');
        later(800, () => { show(SPR.heart(), { at: [100, 60], size: 60, dur: 1600 }); sound('pop'); });
        later(900, () => burst(() => SPR.heart('#ff86b6'), 8, [100, 60], { r: 70, size: 16, dur: 1100 }));
        return 2900;
      },
      () => { // Beijinho
        const { body, head } = P();
        run(body, [T('rotate(0)'), { transform: 'rotate(10deg)', offset: 0.3 }, { transform: 'rotate(10deg)', offset: 0.7 }, T('rotate(0)')], 2400);
        run(head, [T('scale(1)'), { transform: 'scale(1.08) translateY(6px)', offset: 0.3 }, { transform: 'scale(1.08) translateY(6px)', offset: 0.7 }, T('scale(1)')], 2400);
        face('closed');
        for (let i = 0; i < 3; i++) later(700 + i * 380, () => { fly(SPR.kiss(), { from: [104, 96], to: [104 + rnd(-70, 70), rnd(130, 200)], size: 30, s0: 0.3, s1: 1.8, dur: 900 }); sound('pop'); });
        later(2000, () => { face('wink'); });
        return 2700;
      },
      () => { // Cócegas: ri e se debate
        const { rig, wl, wr } = P();
        shake(rig, 5, 70, 16);
        run(wl, [T('rotate(20deg)'), T('rotate(120deg)')], 140, { it: 16, dir: 'alternate' });
        run(wr, [T('rotate(-120deg)'), T('rotate(-20deg)')], 140, { it: 16, dir: 'alternate' });
        face('happy'); beak(true);
        for (let i = 0; i < 6; i++) later(i * 330, () => fly(SPR.word('ha', pick(['#c6f432', '#ffd60a', '#ff86b6'])), { from: [100 + rnd(-70, 70), rnd(40, 100)], to: [100 + rnd(-90, 90), rnd(-10, 30)], size: 50, dur: 900, rot: rnd(-20, 20) }));
        later(2300, () => burst(() => SPR.sweat(), 4, [100, 60], { r: 50, size: 10 }));
        return 2700;
      },
      () => { // Coração gigante com as asas
        const { wl, wr, head } = P();
        run(wl, [T('rotate(0)'), { transform: 'rotate(150deg)', offset: 0.2 }, { transform: 'rotate(150deg)', offset: 0.85 }, T('rotate(0)')], 3000);
        run(wr, [T('rotate(0)'), { transform: 'rotate(-150deg)', offset: 0.2 }, { transform: 'rotate(-150deg)', offset: 0.85 }, T('rotate(0)')], 3000);
        run(head, [T('rotate(0)'), T('rotate(-6deg)'), T('rotate(6deg)'), T('rotate(0)')], 3000);
        later(600, () => { const h = show(SPR.heart(), { at: [100, 70], size: 150, dur: 2200 }); h.style.zIndex = '-1'; run(h.firstElementChild, [T('scale(1)'), T('scale(1.12)')], 380, { it: 5, dir: 'alternate' }); sound('tada'); });
        face('love'); beak(true);
        return 3100;
      },
    ],
    banho: [
      () => { // Espuma
        prop('propHead', 'foam');
        floatUp(() => SPR.bubble(), 14, { gap: 150, size: 22 });
        const { body, head } = P();
        run(body, [T('rotate(-5deg)'), T('rotate(5deg)')], 250, { it: 10, dir: 'alternate' });
        run(head, [T('rotate(-8deg)'), T('rotate(8deg)')], 250, { it: 10, dir: 'alternate' });
        face('closed'); notes(2400, 600); sound('swoosh');
        return 2900;
      },
      () => { // Chuveiro
        show(SPR.shower(), { at: [124, -4], size: 60, dur: 3100, pop: false });
        rain(55, { x0: 70, x1: 140, y0: 10, gap: 50, mk: () => SPR.line('#6cc6ff') });
        const { wl, wr } = P();
        run(wl, [T('rotate(-30deg) translateX(14px)'), T('rotate(-50deg) translate(20px,10px)')], 300, { it: 9, dir: 'alternate' });
        run(wr, [T('rotate(30deg) translateX(-14px)'), T('rotate(50deg) translate(-20px,10px)')], 300, { it: 9, dir: 'alternate' });
        face('closed'); beak(true); notes(2800, 500);
        later(2600, () => floatUp(() => SPR.bubble(), 6, { size: 18 }));
        return 3200;
      },
      () => { // Patinho de borracha na água
        const w = document.createElement('div'); w.className = 'fx-water'; fx.appendChild(w); later(3300, () => w.remove());
        const { rig } = P();
        run(rig, [T('translateY(0) rotate(0)'), T('translateY(4px) rotate(-4deg)'), T('translateY(0) rotate(4deg)'), T('translateY(4px) rotate(-2deg)'), T('translateY(0)')], 3200);
        fly(SPR.duckling(), { from: [-10, 186], to: [80, 186], size: 30, dur: 1400, fade: false, ease: 'ease-in-out' });
        later(1400, () => { fly(SPR.duckling(), { from: [80, 186], to: [210, 186], size: 30, dur: 1600, ease: 'ease-in-out' }); quack(); later(300, () => { sound('pop'); fly(SPR.word('quack', '#ffd60a'), { from: [80, 150], to: [70, 110], size: 50, dur: 800 }); }); });
        floatUp(() => SPR.bubble(), 6, { y: 180, gap: 400, size: 16 });
        face('happy');
        return 3300;
      },
      () => { // Sacudida: espirra água pra todo lado
        rain(14, { x0: 60, x1: 140, y0: 30, y1: 120, gap: 40, mk: () => SPR.drop() , size: 12 });
        const { rig, head } = P();
        later(600, () => {
          run(rig, osc('rotate(-12deg)', 'rotate(12deg)', 6), 1200, { ease: 'linear' });
          run(head, osc('rotate(-18deg)', 'rotate(18deg)', 6), 1200, { ease: 'linear' });
          burst(() => SPR.drop(), 16, [100, 110], { r: 110, size: 14, dur: 900 });
          sound('swoosh');
        });
        face('closed');
        later(1900, () => { face('happy'); quack(); });
        return 2600;
      },
      () => { // Toalha: se seca e fica brilhando
        prop('propHead', 'towel');
        const { head, body } = P();
        run(head, [T('rotate(-10deg)'), T('rotate(10deg)')], 180, { it: 10, dir: 'alternate' });
        run(body, [T('translateX(-3px)'), T('translateX(3px)')], 180, { it: 10, dir: 'alternate' });
        face('closed');
        later(1900, () => { const g = P().propHead?.querySelector('.p-towel'); if (g) run(g, [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-30px)' }], 400, { fill: 'forwards' }); face('star'); for (let i = 0; i < 7; i++) fly(SPR.spark('#fff7a8'), { from: [100 + rnd(-60, 60), rnd(30, 170)], to: [100 + rnd(-60, 60), rnd(20, 160)], size: 18, dur: 900, delay: i * 100, spin: 180 }); sound('tada'); });
        return 3000;
      },
    ],
    festa: [
      () => { // Confete
        for (let k = 0; k < 3; k++) later(k * 700, () => burst(() => SPR.confetti(pick(COLORS)), 14, [100, 40], { r: 110, fall: 60, size: 14, dur: 1300 }));
        for (let i = 0; i < 3; i++) hop(32, 640, i * 700);
        wings(150, 150, 320, 7); face('star'); beak(true); sound('tada');
        return 2600;
      },
      () => { // Bolo: assopra as velinhas
        const cake = show(SPR.cake(), { at: [160, 168], size: 60, dur: 3300, pop: true });
        const { head, body } = P();
        run(body, [T('rotate(0)'), { transform: 'rotate(10deg)', offset: 0.3 }, { transform: 'rotate(10deg)', offset: 0.6 }, T('rotate(0)')], 2000, { delay: 500 });
        run(head, [T('scale(1)'), { transform: 'scale(1.1,.95)', offset: 0.3 }, { transform: 'scale(.95,1.05)', offset: 0.6 }, T('scale(1)')], 2000, { delay: 500 });
        later(900, () => { beak(true); face('closed'); for (let i = 0; i < 3; i++) fly(SPR.wind(), { from: [124, 100], to: [160, 140], size: 26, dur: 600, delay: i * 150 }); sound('swoosh'); });
        later(1400, () => { cake.querySelector('.flames')?.setAttribute('opacity', '0'); burst(() => SPR.confetti(pick(COLORS)), 18, [160, 140], { r: 90 }); sound('tada'); face('star'); beak(true); });
        later(1700, () => { hop(26, 600); wings(150, 150, 300, 4); });
        face('wide');
        return 3400;
      },
      () => { // Balões: sobe um pouquinho
        for (let i = 0; i < 5; i++) fly(SPR.balloon(pick(COLORS)), { from: [30 + i * 35, 210], to: [30 + i * 35 + rnd(-10, 10), -40], size: 34, dur: 2600, delay: i * 140, ease: 'ease-in' });
        const { rig, wr, fl, fr } = P();
        later(300, () => fly(SPR.balloon('#ff5d73'), { from: [166, 60], to: [166, 20], size: 46, dur: 2400, ease: 'ease-in-out', fade: false }));
        run(wr, [T('rotate(0)'), { transform: 'rotate(-150deg)', offset: 0.15 }, { transform: 'rotate(-150deg)', offset: 0.85 }, T('rotate(0)')], 2800);
        run(rig, [T('translateY(0)'), { transform: 'translateY(-36px) rotate(-6deg)', offset: 0.5 }, { transform: 'translateY(-30px) rotate(6deg)', offset: 0.7 }, T('translateY(0)')], 2800);
        run(fl, [T('rotate(0)'), T('rotate(20deg)')], 300, { it: 8, dir: 'alternate' });
        run(fr, [T('rotate(0)'), T('rotate(-20deg)')], 300, { it: 8, dir: 'alternate' });
        face('wide'); later(1200, () => { face('happy'); quack(); });
        return 3000;
      },
      () => { // Fogos
        const { head, wl } = P();
        run(head, [T('rotate(0)'), { transform: 'rotate(-14deg) translateY(-6px)', offset: 0.15 }, { transform: 'rotate(-14deg) translateY(-6px)', offset: 0.9 }, T('rotate(0)')], 3400);
        run(wl, [T('rotate(0)'), { transform: 'rotate(140deg)', offset: 0.15 }, { transform: 'rotate(140deg)', offset: 0.9 }, T('rotate(0)')], 3400);
        const spots = [[40, 20], [160, 10], [100, -2], [30, 70], [170, 60]];
        spots.forEach(([x, y], i) => later(300 + i * 550, () => { fly(SPR.line('#ffd60a'), { from: [x, 210], to: [x, y], size: 18, dur: 350, fade: true }); later(330, () => { show(SPR.firework(pick(COLORS)), { at: [x, y], size: 80, dur: 900 }); sound('pop'); }); }));
        face('star'); beak(true);
        return 3500;
      },
      () => { // Discoteca
        show(SPR.disco(), { at: [100, -2], size: 50, dur: 3400, pop: false });
        const lights = document.createElement('div'); lights.className = 'fx-disco'; holder.prepend(lights); later(3300, () => lights.remove());
        const { wr, wl, body, rig } = P();
        run(wr, [T('rotate(-30deg)'), T('rotate(-150deg)')], 400, { it: 8, dir: 'alternate' });
        run(wl, [T('rotate(10deg)'), T('rotate(30deg)')], 400, { it: 8, dir: 'alternate' });
        run(body, [T('rotate(-8deg) translateX(-6px)'), T('rotate(8deg) translateX(6px)')], 400, { it: 8, dir: 'alternate' });
        run(rig, [T('translateY(0)'), T('translateY(-6px)')], 200, { it: 16, dir: 'alternate' });
        steps(200, 8, 0, 8); face('cool'); notes(3200, 260); sound('tada');
        return 3300;
      },
    ],
    triste: [
      () => { // Chorinho
        const { body, head } = P();
        run(body, [T('scaleY(1)'), T('scaleY(.95) translateY(4px)')], 300, { it: 8, dir: 'alternate' });
        run(head, [T('rotate(0)'), T('rotate(-6deg) translateY(8px)')], 600, { fill: 'forwards' });
        for (let i = 0; i < 10; i++) later(i * 220, () => fly(SPR.drop('#9fdcff'), { from: [i % 2 ? 120 : 80, 90], to: [(i % 2 ? 140 : 60) + rnd(-6, 6), 160], size: 12, dur: 800, ease: 'ease-in' }));
        face('sad'); sound('swoosh');
        later(2500, () => live.forEach((a) => a.effect?.getComputedTiming().fill === 'forwards' && a.cancel()));
        return 2600;
      },
      () => { // Nuvem cinza particular
        show(SPR.cloud('#8d939e'), { at: [100, -4], size: 80, dur: 3000, pop: false });
        rain(24, { x0: 74, x1: 126, y0: 8, y1: 60, gap: 110, dur: 400 });
        const { rig, wl, wr } = P();
        run(rig, [T('translateX(0)'), T('translateX(-26px)'), T('translateX(26px)'), T('translateX(0)')], 2900);
        run(wl, [T('rotate(0)'), T('rotate(-10deg)')], 500, { fill: 'forwards' }); run(wr, [T('rotate(0)'), T('rotate(10deg)')], 500, { fill: 'forwards' });
        face('sad');
        later(2900, () => live.forEach((a) => a.effect?.getComputedTiming().fill === 'forwards' && a.cancel()));
        return 3000;
      },
      () => { // Cabisbaixo, suspirando
        const { head, body, wl, wr } = P();
        run(head, [T('rotate(0)'), { transform: 'rotate(16deg) translateY(16px)', offset: 0.25 }, { transform: 'rotate(16deg) translateY(16px)', offset: 0.9 }, T('rotate(0)')], 3000);
        run(body, [T('scale(1)'), T('scale(1.04,.94)'), T('scale(1)')], 1000, { it: 3 });
        run(wl, [T('rotate(0)'), { transform: 'rotate(-14deg)', offset: 0.25 }, { transform: 'rotate(-14deg)', offset: 0.9 }, T('rotate(0)')], 3000);
        run(wr, [T('rotate(0)'), { transform: 'rotate(14deg)', offset: 0.25 }, { transform: 'rotate(14deg)', offset: 0.9 }, T('rotate(0)')], 3000);
        face('closed');
        later(900, () => fly(SPR.word('ai ai…', '#9fdcff'), { from: [140, 90], to: [170, 40], size: 70, dur: 1600 }));
        return 3100;
      },
      () => { // Pedrinha: chuta uma pedra
        fly(SPR.pebble(), { from: [70, 194], to: [70, 194], size: 14, dur: 1400, fade: false });
        const { rig, fl, head } = P();
        run(rig, [T('translateX(30px)'), T('translateX(0)')], 1200, { ease: 'linear' });
        steps(300, 2, 0, 5);
        run(head, [T('rotate(10deg) translateY(10px)'), T('rotate(10deg) translateY(10px)')], 2800);
        later(1300, () => { run(fl, [T('rotate(0)'), T('rotate(30deg)'), T('rotate(-40deg) translateY(-6px)'), T('rotate(0)')], 500); });
        later(1550, () => { fly(SPR.pebble(), { from: [70, 194], to: [-20, 194], size: 14, dur: 900, spin: -540, ease: 'ease-out' }); sound('pop'); });
        later(2000, () => fly(SPR.word('hmpf', '#9aa3b2'), { from: [130, 80], to: [150, 50], size: 60, dur: 900 }));
        face('sad');
        return 2900;
      },
      () => { // Consolo: fica triste e um coração chega pra animar
        face('sad');
        const { head, wl, wr } = P();
        run(head, [T('rotate(0)'), T('rotate(10deg) translateY(10px)')], 500, { fill: 'forwards' });
        later(1000, () => fly(SPR.heart(), { from: [220, 40], to: [100, 140], size: 40, dur: 900, fade: false, arc: 40, ease: 'ease-out' }));
        later(1900, () => {
          live.forEach((a) => a.effect?.getComputedTiming().fill === 'forwards' && a.cancel());
          const h = prop('propR', 'heart'); void h;
          run(wl, [T('rotate(0)'), T('rotate(-50deg) translate(24px,6px)')], 300, { fill: 'forwards' });
          run(wr, [T('rotate(0)'), T('rotate(50deg) translate(-24px,6px)')], 300, { fill: 'forwards' });
          face('love'); sound('tada'); hop(20, 500, 300);
          burst(() => SPR.spark(pick(COLORS)), 8, [100, 120], { r: 70 });
        });
        later(3300, () => live.forEach((a) => a.effect?.getComputedTiming().fill === 'forwards' && a.cancel()));
        return 3400;
      },
    ],
    dormir: [
      () => { // Cochilo
        face('closed');
        const { body, head } = P();
        run(body, [T('scale(1)'), T('scale(1.05,.96)')], 900, { it: 3, dir: 'alternate' });
        run(head, [T('rotate(0)'), T('rotate(12deg) translateY(8px)')], 900, { it: 3, dir: 'alternate' });
        for (let i = 0; i < 5; i++) fly(SPR.z(), { from: [130, 60], to: [170 + i * 4, -6], size: 14 + i * 4, dur: 1500, delay: i * 450, rot: -10 });
        later(2700, () => { face('wide'); hop(16, 400); quack(); });
        return 3200;
      },
      () => { // Ronco com bolha
        face('closed');
        const g = prop('propHead', 'snot');
        const bub = g?.querySelector('.snot');
        if (bub) { bub.style.transformBox = 'fill-box'; bub.style.transformOrigin = 'left center'; run(bub, [T('scale(.4)'), T('scale(2.2)')], 700, { it: 4, dir: 'alternate' }); }
        for (let i = 0; i < 4; i++) later(i * 700, () => { sound(i % 2 ? 'swoosh' : 'pop'); fly(SPR.z('#4cc9f0'), { from: [80, 50], to: [40, 0], size: 20, dur: 1100 }); });
        run(P().body, [T('scale(1)'), T('scale(1.06,.95)')], 700, { it: 4, dir: 'alternate' });
        later(2800, () => { bub && run(bub, [T('scale(2.4)'), { transform: 'scale(3)', opacity: 0 }], 200, { fill: 'forwards' }); face('wide'); sound('pop'); show(SPR.word('POP!', '#9fdcff'), { at: [140, 80], size: 60, dur: 600 }); });
        return 3200;
      },
      () => { // Sonhando com cofrinho cheio
        face('closed');
        show(SPR.thought(), { at: [150, 10], size: 90, dur: 3000 });
        for (let i = 0; i < 6; i++) fly(SPR.coin(), { from: [150 + rnd(-14, 14), 30], to: [150 + rnd(-14, 14), -2], size: 16, dur: 900, delay: 400 + i * 380, spin: 360 });
        run(P().body, [T('scale(1)'), T('scale(1.05,.96)')], 900, { it: 3, dir: 'alternate' });
        run(P().head, [T('rotate(0)'), T('rotate(-8deg)')], 900, { it: 3, dir: 'alternate' });
        later(400, () => sound('coin')); later(1600, () => sound('coin'));
        return 3000;
      },
      () => { // Pescando: cochila em pé e acorda num susto
        const { head, body } = P();
        for (let i = 0; i < 3; i++) {
          later(i * 1000, () => face('closed'));
          run(head, [T('rotate(0)'), { transform: 'rotate(18deg) translateY(18px)', offset: 0.7 }, { transform: 'rotate(-6deg) translateY(-6px)', offset: 0.8 }, T('rotate(0)')], 1000, { delay: i * 1000, ease: 'ease-in' });
          run(body, [T('rotate(0)'), { transform: 'rotate(5deg)', offset: 0.7 }, { transform: 'rotate(-3deg)', offset: 0.8 }, T('rotate(0)')], 1000, { delay: i * 1000, ease: 'ease-in' });
          later(i * 1000 + 760, () => { face('wide'); sound('pop'); show(SPR.word('!', '#ff5d73'), { at: [150, 30], size: 40, dur: 400 }); });
        }
        return 3100;
      },
      () => { // Boa noite: escurece, touca e bocejo
        const n = document.createElement('div'); n.className = 'fx-night'; holder.prepend(n); later(3400, () => n.remove());
        show(SPR.moon(), { at: [170, 0], size: 40, dur: 3200 });
        for (let i = 0; i < 6; i++) show(SPR.star('#fff7c2'), { at: [rnd(10, 190), rnd(-10, 60)], size: rnd(8, 14), dur: 3000, delay: i * 120 });
        prop('propHead', 'nightcap');
        later(300, () => { beak(true); face('closed'); run(P().head, [T('scale(1)'), T('scale(1.06) rotate(-6deg)'), T('scale(1)')], 1000); });
        later(1300, () => beak(false));
        wings(160, 160, 1000, 1, { delay: 200 });
        later(1600, () => { for (let i = 0; i < 3; i++) fly(SPR.z(), { from: [130, 60], to: [160, 10], size: 18, dur: 1200, delay: i * 300 }); });
        return 3400;
      },
    ],
  };

  // ---- ciclo -----------------------------------------------------------
  function stop() {
    token++;
    live.forEach((a) => a.cancel()); live.clear();
    timers.forEach((t) => clearTimeout(t)); timers.clear();
    holder.querySelectorAll('.sprite, .fx-water, .fx-disco, .fx-night').forEach((n) => n.remove());
    const p = P();
    p.svg?.classList.remove('acting');
    face(null); restBeak();
    ['propR', 'propL', 'propHead'].forEach((k) => { if (p[k]) p[k].innerHTML = ''; });
    acting = false;
  }

  function play(action, idx = null) {
    const list = STY[action];
    if (!list) return;
    stop();
    const my = token;
    const i = idx == null ? Math.floor(Math.random() * list.length) : idx;
    acting = true;
    P().svg?.classList.add('acting');
    say(LINES[action]?.[i] || '');
    navigator.vibrate?.(12);
    let ms = 2500;
    try { ms = list[i]() || 2500; } catch (e) { console.error(e); }
    later(ms, () => { if (token === my) { stop(); scheduleIdle(); } });
    return i;
  }

  // ---- toque no pato ------------------------------------------------------
  function tap(ev) {
    if (acting) return;
    const svg = P().svg;
    if (!svg) return;
    const now = Date.now();
    taps = taps.filter((t) => now - t < 1600).concat(now);
    if (taps.length >= 6) { taps = []; return dizzy(); }
    const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    const m = svg.getScreenCTM();
    const loc = m ? pt.matrixTransform(m.inverse()) : { x: 100, y: 100 };
    stop();
    const my = token;
    acting = true; svg.classList.add('acting');
    const { head, body, rig } = P();
    if (loc.y < 118) { // cabeça: carinho
      run(head, [T('rotate(0)'), T('rotate(-10deg) translateY(4px)'), T('rotate(8deg) translateY(4px)'), T('rotate(0)')], 700);
      face('happy'); quack(); burst(() => SPR.heart(pick(['#ff4d7e', '#ff86b6'])), 3, [loc.x, loc.y], { r: 40, size: 14, dur: 800 });
      say(pick(['Hihi, cafuné!', 'Mais! Mais!', 'Quack ♥', 'Que mão boa!']), 1400);
    } else if (loc.y > 172) { // pés: pulo
      hop(34, 600); face('wide'); quack(150); say(pick(['Opa!', 'Pulei!', 'Cócegas no pé não!']), 1200);
    } else { // barriga: risadinha
      run(body, [T('scale(1)'), T('scale(1.1,.9)'), T('scale(.96,1.05)'), T('scale(1)')], 500, { ease: 'cubic-bezier(.3,1,.5,1)' });
      shake(rig, 3, 60, 4); face('happy'); beak(true); sound('pop'); say(pick(['Hahaha!', 'Ei, cócegas!', 'Barriguinha cheia de pão.']), 1300);
    }
    later(900, () => { if (token === my) { stop(); scheduleIdle(); } });
  }

  function dizzy() {
    stop();
    const my = token;
    acting = true; P().svg?.classList.add('acting');
    const { rig, head } = P();
    run(rig, [T('rotate(0)'), T('rotate(-8deg)'), T('rotate(8deg)'), T('rotate(-5deg)'), T('rotate(0)')], 1800);
    run(head, [T('rotate(0)'), T('rotate(15deg)'), T('rotate(-15deg)'), T('rotate(0)')], 900, { it: 2 });
    face('dizzy');
    for (let i = 0; i < 4; i++) {
      const s = fly(SPR.star(), { from: [100, 20], to: [100, 20], size: 14, dur: 1800, fade: false });
      run(s.el, [0, 90, 180, 270, 360].map((d) => ({ transform: `rotate(${d + i * 90}deg) translateX(${toPx(0, 0).k * 34}px) rotate(${-d}deg)` })), 900, { it: 2, ease: 'linear' });
    }
    say('Tô tonto… quantos dedos tem aí?', 1800);
    sound('swoosh');
    later(1900, () => { if (token === my) { stop(); scheduleIdle(); } });
  }

  // ---- olhos seguem o dedo/mouse + pequenas manias quando parado -------------
  let gx = 0, gy = 0, ox = 0, oy = 0, gazeRaf = 0;
  function gazeStep() {
    gazeRaf = 0;
    const { pupils } = P();
    if (!pupils || !visible) return;
    ox += (gx - ox) * 0.2; oy += (gy - oy) * 0.2;
    const done = Math.abs(gx - ox) < 0.02 && Math.abs(gy - oy) < 0.02;
    if (done) { ox = gx; oy = gy; }
    pupils.style.transform = `translate(${ox.toFixed(2)}px, ${oy.toFixed(2)}px)`;
    if (!done) gazeRaf = requestAnimationFrame(gazeStep); // para quando estabiliza
  }
  function look(ev) {
    const { svg, pupils } = P();
    if (!svg || !pupils || svg.dataset.ex || !visible) return;
    const m = svg.getScreenCTM(); if (!m) return;
    const cx = m.a * 100 + m.e, cy = m.d * 79 + m.f;
    const dx = ev.clientX - cx, dy = ev.clientY - cy;
    const d = Math.hypot(dx, dy) || 1;
    const r = Math.min(4, d / 60);
    gx = (dx / d) * r; gy = (dy / d) * r;
    if (!gazeRaf) gazeRaf = requestAnimationFrame(gazeStep);
  }
  const IDLE = [
    () => { const { head } = P(); run(head, [T('rotate(0)'), T('rotate(-14deg)'), T('rotate(-14deg)'), T('rotate(12deg)'), T('rotate(12deg)'), T('rotate(0)')], 2200); return 2200; },
    () => { steps(220, 3, 0, 6); return 1400; },
    () => { wings(70, 70, 900); return 900; },
    () => { hop(14, 500); return 600; },
    () => { beak(true); face('closed'); later(700, () => { beak(false); face(null); }); run(P().head, [T('scale(1)'), T('scale(1.04) rotate(-4deg)'), T('scale(1)')], 800); return 900; },
    () => { const { wr, head } = P(); run(head, [T('rotate(0)'), T('rotate(16deg) translateY(4px)'), T('rotate(16deg) translateY(4px)'), T('rotate(0)')], 1400); run(wr, [T('rotate(0)'), T('rotate(-30deg)'), T('rotate(-20deg)'), T('rotate(0)')], 1400); return 1400; },
    () => { const t = P().tail; run(t, [T('rotate(0)'), T('rotate(-22deg)')], 140, { it: 6, dir: 'alternate' }); return 900; },
  ];
  function scheduleIdle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (document.hidden || !visible || calm || acting || talking || !holder.isConnected) return scheduleIdle();
      const my = token;
      const ms = pick(IDLE)();
      setTimeout(() => { if (token === my && !acting) { live.forEach((a) => a.cancel()); face(null); restBeak(); } }, ms + 50);
      scheduleIdle();
    }, rnd(5000, 9000));
  }

  /** Bico mexendo enquanto ele "fala" no chat. */
  function setTalking(on) {
    clearInterval(talking); talking = null;
    if (on) { talking = setInterval(() => beak(!P().svg?.classList.contains('beak-o')), 170); }
    else restBeak();
  }

  const onMove = (e) => look(e);
  window.addEventListener('pointermove', onMove, { passive: true });
  // fora da tela (ou aba oculta): nada de manias nem de olhar; as animações CSS pausam via .duck-off
  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; if (!visible) { cancelAnimationFrame(gazeRaf); gazeRaf = 0; } }, { threshold: 0.01 }) : null;
  io?.observe(holder);
  scheduleIdle();

  return {
    play, tap, stop, setTalking, say,
    get acting() { return acting; },
    destroy() { stop(); clearTimeout(idleTimer); cancelAnimationFrame(gazeRaf); io?.disconnect(); window.removeEventListener('pointermove', onMove); setTalking(false); },
  };
}
