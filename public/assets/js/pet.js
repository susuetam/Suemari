// Patolino: pato de estimação do casal em SVG, com humor e guarda-roupa completo.
// Camadas: cenário → capa → corpo (cor) → roupa → pés → pescoço → item na mão → cabeça (rosto + chapéu).

let uid = 0;

// ---------------------------------------------------------------------------
// Catálogo (≈70 opções). need: nível do casal (lvl) ou medalha (ach).
// ---------------------------------------------------------------------------
export const DUCK_COLORS = {
  amarelo: { label: 'Amarelo clássico', body: '#ffd84d', shade: '#f2b705', tail: '#ffc933', need: null },
  branco: { label: 'Branquinho', body: '#fbfbf7', shade: '#d8d8cf', tail: '#ecece4', need: null },
  rosa: { label: 'Rosinha', body: '#ffc2dc', shade: '#ff86b6', tail: '#ffa6cb', need: { lvl: 2 } },
  azul: { label: 'Azul-céu', body: '#9fdcff', shade: '#4fb3f0', tail: '#7ecbf7', need: { lvl: 2 } },
  cinza: { label: 'Cinza-nuvem', body: '#c9ccd4', shade: '#8f949e', tail: '#b0b4bd', need: { lvl: 3 } },
  marrom: { label: 'Chocolate', body: '#cf9a6b', shade: '#9c6b42', tail: '#b9845a', need: { lvl: 3 } },
  verde: { label: 'Verde-limão', body: '#d6f75c', shade: '#9acb10', tail: '#c0e93a', need: { lvl: 4 } },
  roxo: { label: 'Lavanda', body: '#cdb4ff', shade: '#9b6dff', tail: '#b694ff', need: { lvl: 5 } },
  preto: { label: 'Patinho dark', body: '#4a4a52', shade: '#26262c', tail: '#3a3a40', need: { lvl: 6 } },
  dourado: { label: 'Pato de ouro', body: '#ffd34d', shade: '#c99a06', tail: '#f0b90b', gold: true, need: { lvl: 8 } },
};
export const PALETTE = ['#e63946', '#ff6fae', '#ff9f1c', '#ffd60a', '#c6f432', '#06d6a0', '#4cc9f0', '#3a86ff', '#9b5de5', '#1d1d1f', '#ffffff', '#8d6e63'];

const L = (lvl) => ({ lvl });
const A = (ach, label) => ({ ach, label });
export const SLOTS = [
  ['color', '🎨', 'Cor'],
  ['head', '🎩', 'Cabeça'],
  ['face', '🕶️', 'Rosto'],
  ['neck', '🎀', 'Pescoço'],
  ['body', '👕', 'Roupa'],
  ['hand', '🎈', 'Na mão'],
  ['bg', '🌅', 'Cenário'],
];
export const ITEMS = {
  head: [
    ['nenhum', 'Nada', null], ['bone', 'Boné', null], ['laco', 'Lacinho', null], ['gorro', 'Gorro', L(1)],
    ['chapeu-festa', 'Chapéu de festa', L(2)], ['orelhas-gato', 'Orelhas de gato', L(2)], ['tiara-flores', 'Tiara de flores', L(3)],
    ['gorro-natal', 'Gorro de Natal', L(3)], ['fone', 'Fone de ouvido', L(3)], ['chapeu-praia', 'Chapéu de praia', L(4)],
    ['cowboy', 'Chapéu de cowboy', L(4)], ['capacete', 'Capacete', L(5)], ['chifrinhos', 'Chifrinhos', L(5)],
    ['mago', 'Chapéu de mago', L(6)], ['cartola', 'Cartola', L(6)], ['coroa', 'Coroa', L(8)],
    ['aureola', 'Auréola', A('pontual', 'medalha Pontualidade britânica')], ['chef', 'Chapéu de chef', A('chef', 'medalha Chef em casa')],
  ],
  face: [
    ['nenhum', 'Nada', null], ['sardas', 'Sardinhas', null], ['cilios', 'Cílios', null], ['oculos-nerd', 'Óculos redondos', L(1)],
    ['oculos', 'Óculos escuros', L(2)], ['bigode', 'Bigode', L(3)], ['oculos-coracao', 'Óculos de coração', L(4)],
    ['tapa-olho', 'Tapa-olho pirata', L(5)], ['mascara', 'Máscara de herói', L(6)], ['monoculo', 'Monóculo chique', L(7)],
  ],
  neck: [
    ['nenhum', 'Nada', null], ['gravata-borboleta', 'Gravata-borboleta', null], ['cachecol', 'Cachecol', L(1)], ['gravata', 'Gravata', L(2)],
    ['sininho', 'Coleira com sininho', L(2)], ['havaiano', 'Colar havaiano', L(3)], ['perolas', 'Colar de pérolas', L(3)],
    ['corrente', 'Corrente de ouro', L(6)], ['medalha', 'Medalha de ouro', A('desafiante', 'medalha Topa tudo')],
  ],
  body: [
    ['nenhum', 'Peladinho', null], ['camiseta', 'Camiseta', null], ['listrada', 'Camiseta listrada', L(1)], ['moletom', 'Moletom', L(2)],
    ['camisa-time', 'Camisa de time', L(3)], ['salva-vidas', 'Colete salva-vidas', L(4)], ['tutu', 'Saia de bailarina', L(4)],
    ['avental', 'Avental', L(5)], ['capa', 'Capa de herói', L(6)], ['smoking', 'Smoking', L(7)],
  ],
  hand: [
    ['nenhum', 'Nada', null], ['flor', 'Florzinha', null], ['cafe', 'Cafezinho', null], ['sorvete', 'Sorvete', L(1)],
    ['balao', 'Balão', L(2)], ['moeda', 'Moedinha', L(2)], ['celular', 'Celular', L(3)], ['bandeira', 'Bandeirinha', L(4)],
    ['saco-dinheiro', 'Saco de dinheiro', L(5)], ['cofrinho', 'Cofrinho', A('sonhador', 'medalha Sonho realizado')],
  ],
  bg: [
    ['nenhum', 'Sem cenário', null], ['laguinho', 'Laguinho', null], ['coracoes', 'Corações', L(2)], ['confete', 'Confete', L(3)],
    ['praia', 'Praia', L(4)], ['noite', 'Noite estrelada', L(5)], ['arco-iris', 'Arco-íris', A('azul', 'medalha Mês no azul')],
  ],
};
export const DEFAULT_OUTFIT = { color: 'amarelo', head: 'nenhum', face: 'nenhum', neck: 'nenhum', body: 'nenhum', hand: 'nenhum', bg: 'nenhum', clothes: '#3a86ff', acc: '#e63946' };

/** Converte o formato antigo ({accessory}) para o guarda-roupa novo. */
export function normalizeOutfit(pet = {}) {
  const o = { ...DEFAULT_OUTFIT, ...(pet.outfit || {}) };
  if (!pet.outfit && pet.accessory && pet.accessory !== 'nenhum') {
    const map = { bone: ['head', 'bone'], laco: ['head', 'laco'], oculos: ['face', 'oculos'], colar: ['neck', 'perolas'], fone: ['head', 'fone'], 'chapeu-praia': ['head', 'chapeu-praia'], cartola: ['head', 'cartola'], coroa: ['head', 'coroa'] };
    const m = map[pet.accessory];
    if (m) o[m[0]] = m[1];
  }
  return o;
}

/** O que está liberado: nível do casal + medalhas de quem está vendo. */
export function isUnlocked(need, ctx) {
  if (!need) return true;
  if (need.lvl) return ctx.level >= need.lvl;
  if (need.ach) return ctx.achievements.has(need.ach);
  return false;
}
export const needLabel = (need) => (!need ? '' : need.lvl ? `nível ${need.lvl}` : need.label);
export function countUnlocked(ctx) {
  let total = 0, open = 0;
  for (const c of Object.values(DUCK_COLORS)) { total++; if (isUnlocked(c.need, ctx)) open++; }
  for (const list of Object.values(ITEMS)) for (const [, , need] of list) { total++; if (isUnlocked(need, ctx)) open++; }
  return { total, open };
}

// ---------------------------------------------------------------------------
// Desenho
// ---------------------------------------------------------------------------
function shade(hex, k = -0.22) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(c + (k < 0 ? c * k : (255 - c) * k))));
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, '0')).join('')}`;
}

const EYES = {
  feliz: '<circle cx="84" cy="78" r="6" fill="#1a1a1a"/><circle cx="116" cy="78" r="6" fill="#1a1a1a"/><circle cx="86" cy="76" r="2" fill="#fff"/><circle cx="118" cy="76" r="2" fill="#fff"/>',
  radiante: '<path d="M77 80q7-9 14 0M109 80q7-9 14 0" stroke="#1a1a1a" stroke-width="4.5" fill="none" stroke-linecap="round"/>',
  festa: '<path d="M77 80q7-9 14 0M109 80q7-9 14 0" stroke="#1a1a1a" stroke-width="4.5" fill="none" stroke-linecap="round"/>',
  preocupado: '<circle cx="84" cy="80" r="5.5" fill="#1a1a1a"/><circle cx="116" cy="80" r="5.5" fill="#1a1a1a"/><path d="M75 68l15 5M125 68l-15 5" stroke="#1a1a1a" stroke-width="3.5" stroke-linecap="round"/>',
  triste: '<circle cx="84" cy="81" r="5.5" fill="#1a1a1a"/><circle cx="116" cy="81" r="5.5" fill="#1a1a1a"/><path d="M76 72l14-4M124 72l-14-4" stroke="#1a1a1a" stroke-width="3.5" stroke-linecap="round"/><path d="M121 90q-4 8 0 11q4-3 0-11z" fill="#5ab4ff" class="pet-tear"/>',
  sono: '<path d="M77 80h14M109 80h14" stroke="#1a1a1a" stroke-width="4" stroke-linecap="round"/>',
};
const BEAK = {
  closed: '<path d="M86 92q14-8 28 0q-14 12-28 0z" fill="#ff9f1c" stroke="#e07a00" stroke-width="2"/>',
  open: '<path d="M86 90q14-8 28 0q-4 4-14 4t-14-4z" fill="#ff9f1c" stroke="#e07a00" stroke-width="2"/><path d="M89 96q11 12 22 0z" fill="#e85d04"/>',
};
const EXTRA = {
  festa: '<g class="pet-confetti"><rect x="30" y="30" width="6" height="10" fill="#c6f432" transform="rotate(20 33 35)"/><rect x="160" y="40" width="6" height="10" fill="#ff6fae" transform="rotate(-20 163 45)"/><circle cx="174" cy="96" r="4" fill="#4cc9f0"/><circle cx="26" cy="96" r="4" fill="#ffd60a"/></g>',
  radiante: '<g class="pet-sparkle" fill="#ffd60a"><path d="M36 50l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><path d="M164 60l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></g>',
  sono: '<g class="pet-zzz" fill="#8a8a8a" font-family="DM Sans, sans-serif" font-weight="900"><text x="146" y="40" font-size="18">z</text><text x="160" y="26" font-size="13">z</text></g>',
};

const flower = (x, y, r, c) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${(Math.cos((a * Math.PI) / 180) * r).toFixed(1)}" cy="${(Math.sin((a * Math.PI) / 180) * r).toFixed(1)}" r="${r}" fill="${c}"/>`).join('')}<circle r="${r * 0.8}" fill="#ffd60a"/></g>`;
const heart = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 4C-6-4-14 2-8 8L0 15L8 8C14 2 6-4 0 4Z" fill="${c}"/>`;
const star = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-6L1.8-1.8L6-1.8L2.6 1L3.8 5.6L0 3L-3.8 5.6L-2.6 1L-6-1.8L-1.8-1.8Z" fill="${c}"/>`;

const BG = {
  nenhum: () => '',
  laguinho: () => '<ellipse cx="100" cy="186" rx="96" ry="18" fill="#7fd3ff" opacity=".7"/><ellipse cx="100" cy="186" rx="60" ry="9" fill="none" stroke="#fff" stroke-width="2" opacity=".6"/><ellipse cx="40" cy="186" rx="14" ry="3" fill="none" stroke="#fff" stroke-width="1.5" opacity=".6"/>',
  coracoes: () => [heart(28, 40, 1, '#ff6fae'), heart(170, 56, 0.8, '#ff86b6'), heart(176, 130, 1.1, '#ff3d8b'), heart(22, 120, 0.7, '#ffb3d1'), heart(150, 20, 0.6, '#ff6fae')].join(''),
  confete: () => [['#c6f432', 24, 30, 20], ['#4cc9f0', 170, 40, -30], ['#ff6fae', 180, 120, 45], ['#ffd60a', 20, 110, -15], ['#9b5de5', 150, 16, 60], ['#06d6a0', 40, 160, 30]].map(([c, x, y, r]) => `<rect x="${x}" y="${y}" width="7" height="12" rx="2" fill="${c}" transform="rotate(${r} ${x + 3} ${y + 6})"/>`).join(''),
  praia: (id) => `<defs><linearGradient id="sky${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fd3ff"/><stop offset="1" stop-color="#d9f3ff"/></linearGradient></defs><circle cx="100" cy="104" r="96" fill="url(#sky${id})"/><circle cx="160" cy="40" r="16" fill="#ffd60a"/><path d="M4 170q96-22 192 0v30H4z" fill="#f4d58d"/><path d="M4 164q50-10 96 0t96 0" stroke="#fff" stroke-width="3" fill="none" opacity=".8"/>`,
  noite: () => `<circle cx="100" cy="104" r="96" fill="#1b1f4b"/>${star(30, 40, 1, '#fff')}${star(170, 70, 0.8, '#ffd60a')}${star(150, 150, 0.6, '#fff')}${star(40, 150, 0.7, '#ffd60a')}${star(60, 18, 0.5, '#fff')}<path d="M160 22a16 16 0 1 0 14 24a13 13 0 1 1-14-24z" fill="#ffe8a3"/>`,
  'arco-iris': () => ['#ff595e', '#ff9f1c', '#ffd60a', '#8ac926', '#1982c4', '#6a4c93'].map((c, i) => `<path d="M${10 + i * 8} 150 A${90 - i * 8} ${90 - i * 8} 0 0 1 ${190 - i * 8} 150" fill="none" stroke="${c}" stroke-width="8" opacity=".85"/>`).join(''),
};

const HEAD = {
  nenhum: () => '',
  bone: (a) => `<path d="M60 64q4-34 40-34t40 34q-40-10-80 0z" fill="${a}"/><path d="M128 58q22 0 30 10q-14 4-34-2z" fill="${shade(a)}"/><circle cx="100" cy="31" r="4" fill="${shade(a)}"/>`,
  laco: (a) => `<g transform="translate(128 44) rotate(18)"><path d="M0 0l-20-12v24z" fill="${a}"/><path d="M0 0l20-12v24z" fill="${a}"/><circle r="6" fill="${shade(a)}"/></g>`,
  gorro: (a) => `<path d="M58 62q0-38 42-38t42 38z" fill="${a}"/><path d="M70 36v22M84 30v28M100 28v30M116 30v28M130 36v22" stroke="${shade(a)}" stroke-width="3" opacity=".6"/><rect x="56" y="54" width="88" height="13" rx="6.5" fill="${shade(a)}"/><circle cx="100" cy="22" r="9" fill="#fff"/>`,
  'chapeu-festa': (a) => `<path d="M100 0L124 48H76Z" fill="${a}"/><path d="M90 22l20 8M84 34l30 10" stroke="#fff" stroke-width="4" opacity=".8"/><circle cx="100" cy="2" r="6" fill="#ffd60a"/>`,
  'orelhas-gato': (a) => `<path d="M62 56L68 18L94 42Z" fill="${a}"/><path d="M138 56L132 18L106 42Z" fill="${a}"/><path d="M68 48L71 28L86 42Z" fill="#ff9fb2"/><path d="M132 48L129 28L114 42Z" fill="#ff9fb2"/>`,
  'tiara-flores': () => `<path d="M58 60q42-30 84 0" stroke="#7cb518" stroke-width="3" fill="none"/>${flower(64, 54, 4, '#ff6fae')}${flower(80, 42, 4.5, '#fff')}${flower(100, 38, 5, '#ff9f1c')}${flower(120, 42, 4.5, '#fff')}${flower(136, 54, 4, '#9b5de5')}`,
  'gorro-natal': () => '<path d="M60 56Q66 16 108 18Q142 22 156 60L140 58Q132 40 120 36Q118 52 100 54Z" fill="#e63946"/><rect x="56" y="48" width="90" height="13" rx="6.5" fill="#fff"/><circle cx="156" cy="62" r="8" fill="#fff"/>',
  fone: (a) => `<path d="M60 84q0-50 40-50t40 50" stroke="#2b2d42" stroke-width="7" fill="none"/><rect x="50" y="76" width="16" height="26" rx="7" fill="${a}" stroke="#2b2d42" stroke-width="3"/><rect x="134" y="76" width="16" height="26" rx="7" fill="${a}" stroke="#2b2d42" stroke-width="3"/>`,
  'chapeu-praia': (a) => `<ellipse cx="100" cy="50" rx="62" ry="12" fill="#e9c46a" stroke="#c9a24a" stroke-width="2"/><path d="M72 50q2-30 28-30t28 30z" fill="#f4d58d" stroke="#c9a24a" stroke-width="2"/><path d="M73 44q27 8 54 0" stroke="${a}" stroke-width="6" fill="none"/>`,
  cowboy: () => '<path d="M38 50q8 10 62 8q54 2 62-8q-6 14-62 16q-56-2-62-16z" fill="#a0522d"/><path d="M72 50Q70 16 100 18Q130 16 128 50Z" fill="#8b4513"/><path d="M73 42h54" stroke="#5c2e0a" stroke-width="5"/><path d="M100 18v10" stroke="#5c2e0a" stroke-width="3"/>',
  capacete: (a) => `<path d="M54 72Q54 28 100 28Q146 28 146 72Z" fill="${a}"/><path d="M100 28v44" stroke="#fff" stroke-width="6" opacity=".8"/><path d="M54 72h92" stroke="${shade(a)}" stroke-width="5" stroke-linecap="round"/><path d="M66 46q10-12 22-14" stroke="#fff" stroke-width="4" opacity=".5" stroke-linecap="round"/>`,
  chifrinhos: () => '<path d="M70 46Q62 26 74 14Q76 30 84 40Z" fill="#e63946"/><path d="M130 46Q138 26 126 14Q124 30 116 40Z" fill="#e63946"/>',
  mago: (a) => `<path d="M100 -4L132 48H68Z" fill="${a}"/><ellipse cx="100" cy="48" rx="46" ry="8" fill="${shade(a)}"/>${star(92, 22, 0.9, '#ffd60a')}${star(110, 36, 0.6, '#ffd60a')}<path d="M100 -4q10 6 8 14" stroke="${a}" stroke-width="4" fill="none"/>`,
  cartola: (a) => `<rect x="74" y="8" width="52" height="38" rx="4" fill="#1d1d1f"/><rect x="74" y="34" width="52" height="7" fill="${a}"/><ellipse cx="100" cy="46" rx="40" ry="7" fill="#1d1d1f"/>`,
  coroa: () => '<path d="M72 46l6-28 14 16 8-22 8 22 14-16 6 28z" fill="#ffd60a" stroke="#e0a800" stroke-width="2.5" stroke-linejoin="round"/><circle cx="100" cy="30" r="3.5" fill="#e63946"/><circle cx="82" cy="36" r="3" fill="#4cc9f0"/><circle cx="118" cy="36" r="3" fill="#4cc9f0"/>',
  aureola: () => '<ellipse cx="100" cy="22" rx="30" ry="8" fill="none" stroke="#ffe066" stroke-width="9" opacity=".35"/><ellipse cx="100" cy="22" rx="30" ry="8" fill="none" stroke="#ffd60a" stroke-width="4.5"/>',
  chef: () => '<g fill="#fff" stroke="#d9d9d9" stroke-width="2"><circle cx="78" cy="28" r="15"/><circle cx="122" cy="28" r="15"/><circle cx="100" cy="20" r="18"/><rect x="72" y="32" width="56" height="20" rx="4"/></g><path d="M80 44h40" stroke="#e6e6e6" stroke-width="2"/>',
};

const FACE = {
  nenhum: () => '',
  sardas: () => '<g fill="#c47a3a" opacity=".7"><circle cx="66" cy="92" r="1.6"/><circle cx="72" cy="96" r="1.6"/><circle cx="76" cy="91" r="1.6"/><circle cx="134" cy="92" r="1.6"/><circle cx="128" cy="96" r="1.6"/><circle cx="124" cy="91" r="1.6"/></g>',
  cilios: () => '<path d="M76 72l-4-5M80 70l-2-6M88 70l2-6M112 70l-2-6M120 70l2-6M124 72l4-5" stroke="#1a1a1a" stroke-width="2.4" stroke-linecap="round"/>',
  'oculos-nerd': () => '<g fill="rgba(255,255,255,.25)" stroke="#2b2d42" stroke-width="3.5"><circle cx="84" cy="79" r="12"/><circle cx="116" cy="79" r="12"/></g><path d="M96 79h8M72 77l-10-3M128 77l10-3" stroke="#2b2d42" stroke-width="3.5"/>',
  oculos: () => '<rect x="68" y="70" width="28" height="18" rx="7" fill="#111"/><rect x="104" y="70" width="28" height="18" rx="7" fill="#111"/><path d="M96 77h8M68 76l-8-3M132 76l8-3" stroke="#111" stroke-width="3.5"/><path d="M73 74h8M109 74h8" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>',
  bigode: () => '<path d="M100 92q-8-7-18-3q-7 3-12-1q3 9 13 9q10 0 17-5q7 5 17 5q10 0 13-9q-5 4-12 1q-10-4-18 3z" fill="#3b2a1a"/>',
  'oculos-coracao': () => `${heart(84, 72, 1.25, '#ff3d8b')}${heart(116, 72, 1.25, '#ff3d8b')}<path d="M93 80h14M72 78l-10-3M128 78l10-3" stroke="#ff3d8b" stroke-width="3"/>`,
  'tapa-olho': () => '<path d="M60 64L140 88" stroke="#111" stroke-width="3"/><ellipse cx="84" cy="79" rx="11" ry="10" fill="#111"/>',
  mascara: (a) => `<path d="M60 70Q100 60 140 70L138 90Q100 82 62 90Z" fill="${a}"/><ellipse cx="84" cy="79" rx="7" ry="6" fill="#fff"/><ellipse cx="116" cy="79" rx="7" ry="6" fill="#fff"/><circle cx="85" cy="79" r="3.5" fill="#1a1a1a"/><circle cx="117" cy="79" r="3.5" fill="#1a1a1a"/>`,
  monoculo: () => '<circle cx="116" cy="79" r="12" fill="rgba(255,255,255,.25)" stroke="#d4a017" stroke-width="3.5"/><path d="M127 84q8 20 0 40" stroke="#d4a017" stroke-width="2" fill="none" stroke-dasharray="3 3"/>',
};

const NECK = {
  nenhum: () => '',
  'gravata-borboleta': (a) => `<g transform="translate(100 120)"><path d="M0 0l-16-10v20z" fill="${a}"/><path d="M0 0l16-10v20z" fill="${a}"/><circle r="5" fill="${shade(a)}"/></g>`,
  cachecol: (a) => `<path d="M60 112Q100 132 140 112L142 126Q100 146 58 126Z" fill="${a}"/><path d="M118 128l2 32h16l-4-34z" fill="${a}"/><path d="M120 140h14M121 150h14" stroke="#fff" stroke-width="3" opacity=".7"/>`,
  gravata: (a) => `<path d="M94 116h12l-2 8h-8z" fill="${shade(a)}"/><path d="M96 124h8l6 34-10 10-10-10z" fill="${a}"/><path d="M98 134l6 4M97 146l8 4" stroke="#fff" stroke-width="2" opacity=".5"/>`,
  sininho: () => '<path d="M64 114Q100 130 136 114" stroke="#e63946" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="100" cy="128" r="8" fill="#ffd60a" stroke="#e0a800" stroke-width="2"/><path d="M96 128h8" stroke="#a87b00" stroke-width="2"/>',
  havaiano: () => [64, 76, 88, 100, 112, 124, 136].map((x, i) => flower(x, 114 + Math.sin((i / 6) * Math.PI) * 10, 3.5, ['#ff6fae', '#ffd60a', '#ff9f1c', '#9b5de5'][i % 4])).join(''),
  perolas: () => `<g fill="#fffaf0" stroke="#e6dcc8" stroke-width="1">${Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (0.18 + (i * 0.64) / 8); return `<circle cx="${(100 - Math.cos(a) * 34).toFixed(1)}" cy="${(108 + Math.sin(a) * 14).toFixed(1)}" r="4.4"/>`; }).join('')}</g>`,
  corrente: () => '<path d="M64 112Q100 134 136 112" stroke="#ffd60a" stroke-width="4" fill="none" stroke-dasharray="5 2"/><circle cx="100" cy="132" r="10" fill="#ffd60a" stroke="#c99a06" stroke-width="2"/><text x="100" y="137" text-anchor="middle" font-size="13" font-weight="900" fill="#8a6500" font-family="DM Sans, sans-serif">$</text>',
  medalha: () => `<path d="M82 112l12 22M118 112l-12 22" stroke="#3a86ff" stroke-width="7"/><circle cx="100" cy="142" r="12" fill="#ffd60a" stroke="#e0a800" stroke-width="2.5"/>${star(100, 142, 1, '#fff7c2')}`,
};

const BODY_CLIP = (id) => `<clipPath id="bc${id}"><ellipse cx="100" cy="140" rx="60" ry="44"/></clipPath>`;
const shirt = (c, extra = '') => `<path d="M30 106H170V172Q100 186 30 172Z" fill="${c}"/><path d="M82 110Q100 126 118 110" fill="none" stroke="${shade(c)}" stroke-width="4"/>${extra}`;
const BODY = {
  nenhum: () => '',
  camiseta: (c) => shirt(c),
  listrada: (c) => shirt(c, [120, 134, 148, 162].map((y) => `<path d="M30 ${y}H170" stroke="#fff" stroke-width="6" opacity=".85"/>`).join('')),
  moletom: (c) => shirt(c, `<rect x="76" y="146" width="48" height="20" rx="8" fill="${shade(c, -0.15)}"/><path d="M92 114v16M108 114v16" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><circle cx="92" cy="131" r="2.5" fill="#fff"/><circle cx="108" cy="131" r="2.5" fill="#fff"/>`),
  'camisa-time': (c) => shirt(c, `<path d="M42 106v70M158 106v70" stroke="#fff" stroke-width="5"/><text x="100" y="160" text-anchor="middle" font-size="26" font-weight="900" fill="#fff" font-family="DM Sans, sans-serif">10</text>`),
  'salva-vidas': () => '<path d="M30 106H88V180H30Z" fill="#ff7b00"/><path d="M112 106H170V180H112Z" fill="#ff7b00"/><path d="M30 136H170M30 156H170" stroke="#1d1d1f" stroke-width="4"/><path d="M40 112v60M160 112v60" stroke="#fff" stroke-width="4" opacity=".6"/>',
  avental: (c) => `<path d="M72 110H128V182H72Z" fill="#fff"/><path d="M72 110L58 100M128 110L142 100" stroke="#fff" stroke-width="4"/><rect x="86" y="146" width="28" height="16" rx="4" fill="${c}" opacity=".85"/>`,
  smoking: () => '<path d="M30 106H170V184H30Z" fill="#1d1d1f"/><path d="M84 110L100 158L116 110Z" fill="#fff"/><path d="M84 110L96 142L76 128ZM116 110L104 142L124 128Z" fill="#3a3a3a"/><circle cx="100" cy="146" r="2.5" fill="#1d1d1f"/><circle cx="100" cy="156" r="2.5" fill="#1d1d1f"/><g transform="translate(100 118)"><path d="M0 0l-11-7v14z" fill="#1d1d1f"/><path d="M0 0l11-7v14z" fill="#1d1d1f"/></g>',
  capa: () => '',
  tutu: () => '',
};
const CAPE = (c) => `<g class="duck-cape"><path d="M66 110Q22 118 8 176Q30 168 44 182Q60 170 76 186Q96 172 112 182L136 112Z" fill="${c}"/><path d="M66 112Q34 134 26 170M84 118Q62 150 58 178" stroke="${shade(c)}" stroke-width="3" fill="none" opacity=".55"/></g>`;
const CAPE_CLASP = '<circle cx="74" cy="116" r="5" fill="#ffd60a"/><circle cx="126" cy="116" r="5" fill="#ffd60a"/>';
const TUTU = (c) => `<path d="M34 150q6 14 12 0q6 14 12 0q6 14 12 0q6 14 12 0q6 14 12 0q6 14 12 0q6 14 12 0q6 14 12 0q6 14 12 0q6 14 12 0q6 14 12 0q-60-16-132 0z" fill="${c}"/><path d="M40 146q60-14 120 0q-60 10-120 0z" fill="${shade(c, 0.4)}"/><path d="M42 144q58 8 116 0" stroke="${shade(c)}" stroke-width="3" fill="none"/>`;

const HAND = {
  nenhum: () => '',
  flor: () => `<path d="M162 176q-2-26 4-44" stroke="#5a9e2a" stroke-width="3.5" fill="none"/><path d="M164 156q10-6 14 2q-10 4-14-2z" fill="#7cb518"/>${flower(166, 128, 6, '#ff6fae')}`,
  cafe: () => '<path d="M150 146h28l-4 30h-20z" fill="#fff" stroke="#d0d0d0" stroke-width="2"/><path d="M178 152q10 2 6 12q-3 4-8 3" stroke="#d0d0d0" stroke-width="3" fill="none"/><rect x="150" y="146" width="28" height="7" fill="#8b5a3c"/><path d="M158 140q-4-6 0-10M168 140q-4-6 0-10" stroke="#bbb" stroke-width="2" fill="none" stroke-linecap="round"/>',
  sorvete: () => '<path d="M154 150h24l-12 32z" fill="#e0a45c"/><path d="M156 154l20 0M158 160l16 0" stroke="#b07a3a" stroke-width="1.5"/><circle cx="160" cy="146" r="9" fill="#ff9fb2"/><circle cx="173" cy="146" r="9" fill="#a0e7e5"/><circle cx="166" cy="136" r="9" fill="#fff3b0"/><circle cx="168" cy="128" r="3" fill="#e63946"/>',
  balao: (a) => `<path d="M160 172q-6-30 10-80" stroke="#888" stroke-width="1.5" fill="none"/><ellipse cx="172" cy="74" rx="17" ry="21" fill="${a}"/><path d="M168 96l4-4 4 4z" fill="${a}"/><ellipse cx="166" cy="66" rx="5" ry="8" fill="#fff" opacity=".4"/>`,
  moeda: () => '<circle cx="166" cy="152" r="15" fill="#ffd60a" stroke="#e0a800" stroke-width="3"/><circle cx="166" cy="152" r="10" fill="none" stroke="#e0a800" stroke-width="1.5"/><text x="166" y="158" text-anchor="middle" font-size="15" font-weight="900" fill="#a87b00" font-family="DM Sans, sans-serif">$</text>',
  celular: () => '<rect x="154" y="128" width="24" height="42" rx="5" fill="#1d1d1f"/><rect x="157" y="132" width="18" height="32" rx="2" fill="#c6f432"/><path d="M161 142h10M161 148h7" stroke="#1d1d1f" stroke-width="2"/>',
  bandeira: () => `<path d="M156 182V112" stroke="#8d6e63" stroke-width="4" stroke-linecap="round"/><path d="M158 114h30l-6 12 6 12h-30z" fill="#c6f432"/>${heart(172, 120, 0.7, '#ff3d8b')}`,
  'saco-dinheiro': () => '<path d="M154 140q-10 34 14 36q24-2 14-36z" fill="#c9a96e"/><path d="M156 140q12 6 24 0l-4-8h-16z" fill="#b38b4a"/><text x="168" y="166" text-anchor="middle" font-size="16" font-weight="900" fill="#2d6a00" font-family="DM Sans, sans-serif">$</text>',
  cofrinho: () => '<ellipse cx="166" cy="158" rx="18" ry="14" fill="#ff9fb2"/><circle cx="182" cy="154" r="6" fill="#ffb3c6"/><circle cx="184" cy="153" r="1.2" fill="#a33"/><path d="M158 146l4-6 4 6" fill="#ff9fb2"/><rect x="161" y="145" width="10" height="2.5" rx="1" fill="#a33"/><circle cx="174" cy="152" r="1.8" fill="#1a1a1a"/><path d="M156 170v6M176 170v6" stroke="#ff86a8" stroke-width="4"/>',
};

// Olhos extras usados nas animações (trocados pelo atributo data-ex do SVG).
const ALT_EYES = `
  <g class="ex ex-happy"><path d="M77 80q7-9 14 0M109 80q7-9 14 0" stroke="#1a1a1a" stroke-width="4.5" fill="none" stroke-linecap="round"/></g>
  <g class="ex ex-closed"><path d="M77 81q7 5 14 0M109 81q7 5 14 0" stroke="#1a1a1a" stroke-width="4" fill="none" stroke-linecap="round"/></g>
  <g class="ex ex-sad"><circle cx="84" cy="81" r="5.5" fill="#1a1a1a"/><circle cx="116" cy="81" r="5.5" fill="#1a1a1a"/><path d="M76 72l14-4M124 72l-14-4" stroke="#1a1a1a" stroke-width="3.5" stroke-linecap="round"/></g>
  <g class="ex ex-dizzy" stroke="#1a1a1a" stroke-width="3.5" stroke-linecap="round"><path d="M78 73l12 12M90 73L78 85M110 73l12 12M122 73l-12 12"/></g>
  <g class="ex ex-love"><path d="M84 76c-5-7-13-2-8 4l8 7 8-7c5-6-3-11-8-4z" fill="#ff3d6e"/><path d="M116 76c-5-7-13-2-8 4l8 7 8-7c5-6-3-11-8-4z" fill="#ff3d6e"/></g>
  <g class="ex ex-star" fill="#ffc700" stroke="#1a1a1a" stroke-width="1.5" stroke-linejoin="round"><path d="M84 70l3 6 6.5.8-4.8 4.4 1.3 6.4L84 84.4l-6 3.2 1.3-6.4-4.8-4.4 6.5-.8z"/><path d="M116 70l3 6 6.5.8-4.8 4.4 1.3 6.4-6-3.2-6 3.2 1.3-6.4-4.8-4.4 6.5-.8z"/></g>
  <g class="ex ex-wide"><circle cx="84" cy="78" r="9" fill="#fff" stroke="#1a1a1a" stroke-width="2.5"/><circle cx="116" cy="78" r="9" fill="#fff" stroke="#1a1a1a" stroke-width="2.5"/><circle cx="84" cy="79" r="4" fill="#1a1a1a"/><circle cx="116" cy="79" r="4" fill="#1a1a1a"/></g>
  <g class="ex ex-wink"><circle cx="84" cy="78" r="6" fill="#1a1a1a"/><circle cx="86" cy="76" r="2" fill="#fff"/><path d="M109 80q7-9 14 0" stroke="#1a1a1a" stroke-width="4.5" fill="none" stroke-linecap="round"/></g>
  <g class="ex ex-cool"><rect x="66" y="70" width="30" height="16" rx="6" fill="#111"/><rect x="104" y="70" width="30" height="16" rx="6" fill="#111"/><path d="M96 76h8M66 75l-8-3M134 75l8-3" stroke="#111" stroke-width="3.5"/><path d="M71 74h9M109 74h9" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/></g>`;

const WING_SLEEVE = new Set(['camiseta', 'listrada', 'moletom', 'camisa-time', 'smoking']);

// Enfeites de Natal que ficam atrás do Patolino (por cima do cenário escolhido). Entram sozinhos de 1/12 a 6/1.
const SEASON_FMT = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });
/** true de 1º de dezembro a 6 de janeiro. Aceita "AAAA-MM-DD" ou Date; sem argumento usa hoje em São Paulo. */
export function isChristmasSeason(when) {
  const ymd = typeof when === 'string' ? when : SEASON_FMT.format(when instanceof Date ? when : new Date());
  const md = ymd.slice(5, 10);
  return md >= '12-01' || md <= '01-06';
}
const XMAS = () => {
  const lights = [[29, 14, '#e63946'], [59, 22.5, '#ffd60a'], [89, 26.7, '#4cc9f0'], [111, 26.7, '#ff6fae'], [141, 22.5, '#e63946'], [171, 14, '#ffd60a']]
    .map(([x, y, c], i) => `<circle class="xmas-light" cx="${x}" cy="${y}" r="4.5" fill="${c}" stroke="#fff" stroke-width="1" style="animation-delay:${(i * 0.3).toFixed(1)}s"/>`).join('');
  const snow = [[16, 56], [36, 84], [186, 70], [168, 100], [12, 108], [190, 124], [48, 42], [154, 46]]
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#fff" stroke="#bfe3ff" stroke-width=".8"/>`).join('');
  const tree = `<path d="M22 124L34 146H10Z" fill="#2f9e44"/><path d="M22 138L38 164H6Z" fill="#2f9e44"/><path d="M22 154L42 184H2Z" fill="#237a35"/><rect x="18" y="184" width="8" height="8" rx="1.5" fill="#8d6e63"/>${star(22, 121, 0.9, '#ffd60a')}<circle cx="18" cy="150" r="2.6" fill="#e63946"/><circle cx="28" cy="168" r="2.6" fill="#ffd60a"/><circle cx="14" cy="176" r="2.6" fill="#4cc9f0"/>`;
  const gifts = `<rect x="160" y="170" width="26" height="22" rx="3" fill="#e63946"/><rect x="171" y="170" width="4" height="22" fill="#ffd60a"/><rect x="160" y="179" width="26" height="4" fill="#ffd60a"/><rect x="166" y="156" width="18" height="14" rx="2.5" fill="#3a86ff"/><rect x="173" y="156" width="4" height="14" fill="#ffd60a"/><path d="M175 156q-7-9-11-4t11 4zM175 156q7-9 11-4t-11 4z" fill="#ffd60a"/>`;
  return `<g class="duck-xmas"><path d="M6 4Q100 50 194 4" fill="none" stroke="#237a35" stroke-width="5" stroke-linecap="round"/><path d="M6 4Q100 50 194 4" fill="none" stroke="#2f9e44" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 5"/>${lights}${snow}${tree}${gifts}</g>`;
};

/**
 * SVG do pato, montado como um boneco articulado (pés, asas, corpo e cabeça
 * em grupos separados) para as animações mexerem cada parte.
 * @param mood feliz | radiante | festa | preocupado | triste | sono
 * @param outfit objeto do guarda-roupa (ou string antiga de acessório)
 * @param opts.size tamanho em px; opts.rig inclui olhos extras para animação
 */
export function duckSvg(mood = 'feliz', outfit = DEFAULT_OUTFIT, { size = 160, rig = false, season = 'auto' } = {}) {
  const o = typeof outfit === 'string' ? normalizeOutfit({ accessory: outfit }) : { ...DEFAULT_OUTFIT, ...outfit };
  const id = `d${++uid}`;
  const col = DUCK_COLORS[o.color] || DUCK_COLORS.amarelo;
  const open = mood === 'radiante' || mood === 'festa';
  const xmas = season === true || (season === 'auto' && size >= 100 && isChristmasSeason());
  const c = o.clothes || DEFAULT_OUTFIT.clothes;
  const a = o.acc || DEFAULT_OUTFIT.acc;
  const bodyFill = col.gold ? `url(#gold${id})` : col.body;
  const clothes = BODY[o.body] ? BODY[o.body](c) : '';
  const sleeve = WING_SLEEVE.has(o.body) ? (o.body === 'smoking' ? '#1d1d1f' : c) : null;
  const wingFill = sleeve || bodyFill;
  const wingLine = sleeve ? shade(sleeve) : col.shade;
  const wingL = `<path d="M62 116C42 116 30 134 32 156c0 4 3 5 6 3 10-6 20-14 28-24z" fill="${wingFill}" stroke="${wingLine}" stroke-width="3" stroke-linejoin="round"/><path d="M40 146q8-4 14-12M38 136q6-3 10-9" stroke="${wingLine}" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".55"/>`;
  const wingR = `<path d="M138 116c20 0 32 18 30 40 0 4-3 5-6 3-10-6-20-14-28-24z" fill="${wingFill}" stroke="${wingLine}" stroke-width="3" stroke-linejoin="round"/><path d="M160 146q-8-4-14-12M162 136q-6-3-10-9" stroke="${wingLine}" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".55"/>`;
  const footL = '<path d="M89 172v15" stroke="#f08c00" stroke-width="5" stroke-linecap="round"/><path d="M90 185c-6 0-15 3-17 9-.5 1.8.6 3 2.4 3 3 0 5-2 7-2s4 2 7 2 5-2 7-2c2 0 3.4-1 2.8-3-1-4-4-7-9.2-7z" fill="#ff9f1c" stroke="#e07a00" stroke-width="2" stroke-linejoin="round"/>';
  const footR = '<path d="M111 172v15" stroke="#f08c00" stroke-width="5" stroke-linecap="round"/><path d="M110 185c6 0 15 3 17 9 .5 1.8-.6 3-2.4 3-3 0-5-2-7-2s-4 2-7 2-5-2-7-2c-2 0-3.4-1-2.8-3 1-4 4-7 9.2-7z" fill="#ff9f1c" stroke="#e07a00" stroke-width="2" stroke-linejoin="round"/>';
  return `<svg class="duck mood-${mood}${open ? ' beak-o' : ''}" viewBox="0 -14 200 216" width="${size}" height="${size}" aria-hidden="true">
    <defs>${BODY_CLIP(id)}<clipPath id="bg${id}"><circle cx="100" cy="104" r="96"/></clipPath>${col.gold ? `<linearGradient id="gold${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1a8"/><stop offset=".45" stop-color="#ffd34d"/><stop offset="1" stop-color="#d9a400"/></linearGradient>` : ''}</defs>
    ${o.bg !== 'nenhum' && BG[o.bg] ? `<g class="duck-bg" ${['praia', 'noite'].includes(o.bg) ? `clip-path="url(#bg${id})"` : ''}>${BG[o.bg](id)}</g>` : ''}
    ${xmas ? XMAS() : ''}
    <ellipse cx="100" cy="196" rx="50" ry="6" fill="rgba(0,0,0,.13)" class="duck-shadow"/>
    <g class="duck-rig">
      <g class="duck-foot foot-l">${footL}</g>
      <g class="duck-foot foot-r">${footR}</g>
      <g class="duck-body">
        ${o.body === 'capa' ? CAPE(c) : ''}
        <path d="M150 128q26-14 22 8q-6 10-22 6z" fill="${col.tail}" class="duck-tail"/>
        <ellipse cx="100" cy="140" rx="60" ry="44" fill="${bodyFill}"/>
        <ellipse cx="100" cy="150" rx="36" ry="24" fill="#fff" opacity=".18"/>
        ${clothes ? `<g clip-path="url(#bc${id})">${clothes}</g>` : ''}
        ${o.body === 'tutu' ? TUTU(c) : ''}
        <g class="duck-wing wing-l">${wingL}<g class="prop prop-l"></g></g>
        ${o.body === 'capa' ? CAPE_CLASP : ''}
        ${NECK[o.neck] ? NECK[o.neck](a) : ''}
        <g class="duck-wing wing-r">${wingR}${HAND[o.hand] ? `<g class="duck-hand">${HAND[o.hand](a)}</g>` : ''}<g class="prop prop-r"></g></g>
        <g class="duck-head">
          <circle cx="100" cy="80" r="44" fill="${bodyFill}"/>
          <path d="M70 52q-8-12 6-14q2 8 4 14" fill="${bodyFill}"/>
          <ellipse cx="72" cy="94" rx="9" ry="6" fill="#ff9fb2" opacity=".75" class="duck-cheek"/>
          <ellipse cx="128" cy="94" rx="9" ry="6" fill="#ff9fb2" opacity=".75" class="duck-cheek"/>
          <g class="duck-eyes"><g class="eyes-mood"><g class="duck-pupils">${EYES[mood] || EYES.feliz}</g></g>${rig ? ALT_EYES : ''}</g>
          <g class="duck-beak"><g class="beak-closed">${BEAK.closed}</g><g class="beak-open">${BEAK.open}</g></g>
          ${FACE[o.face] ? FACE[o.face](a) : ''}
          ${HEAD[o.head] ? `<g class="duck-hat">${HEAD[o.head](a)}</g>` : ''}
          <g class="prop prop-head"></g>
        </g>
      </g>
    </g>
    ${EXTRA[mood] || ''}
  </svg>`;
}
