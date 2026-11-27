// Pato de estimação do casal desenhado em SVG: humor + acessórios.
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
const ACC = {
  nenhum: '',
  bone: '<path d="M60 64q4-34 40-34t40 34q-40-10-80 0z" fill="#e63946"/><path d="M128 58q22 0 30 10q-14 4-34-2z" fill="#c1121f"/><circle cx="100" cy="31" r="4" fill="#c1121f"/>',
  laco: '<g transform="translate(128 44) rotate(18)"><path d="M0 0l-20-12v24z" fill="#ff6fae"/><path d="M0 0l20-12v24z" fill="#ff6fae"/><circle r="6" fill="#ff3d8b"/></g>',
  oculos: '<g><rect x="68" y="70" width="28" height="18" rx="7" fill="#111"/><rect x="104" y="70" width="28" height="18" rx="7" fill="#111"/><path d="M96 77h8M68 76l-8-3M132 76l8-3" stroke="#111" stroke-width="3.5"/><path d="M73 74l8 0" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/><path d="M109 74l8 0" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/></g>',
  colar: '<g fill="#fffaf0" stroke="#e6dcc8" stroke-width="1">' + Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (0.18 + (i * 0.64) / 8); return `<circle cx="${(100 - Math.cos(a) * 34).toFixed(1)}" cy="${(108 + Math.sin(a) * 14).toFixed(1)}" r="4.4"/>`; }).join('') + '</g>',
  fone: '<path d="M60 84q0-50 40-50t40 50" stroke="#2b2d42" stroke-width="7" fill="none"/><rect x="50" y="76" width="16" height="26" rx="7" fill="#c6f432" stroke="#2b2d42" stroke-width="3"/><rect x="134" y="76" width="16" height="26" rx="7" fill="#c6f432" stroke="#2b2d42" stroke-width="3"/>',
  'chapeu-praia': '<ellipse cx="100" cy="50" rx="62" ry="12" fill="#e9c46a" stroke="#c9a24a" stroke-width="2"/><path d="M72 50q2-30 28-30t28 30z" fill="#f4d58d" stroke="#c9a24a" stroke-width="2"/><path d="M73 44q27 8 54 0" stroke="#e76f51" stroke-width="6" fill="none"/>',
  cartola: '<rect x="74" y="8" width="52" height="38" rx="4" fill="#1d1d1f"/><rect x="74" y="34" width="52" height="7" fill="#c6f432"/><ellipse cx="100" cy="46" rx="40" ry="7" fill="#1d1d1f"/>',
  coroa: '<path d="M72 46l6-28 14 16 8-22 8 22 14-16 6 28z" fill="#ffd60a" stroke="#e0a800" stroke-width="2.5" stroke-linejoin="round"/><circle cx="100" cy="30" r="3.5" fill="#e63946"/><circle cx="82" cy="36" r="3" fill="#4cc9f0"/><circle cx="118" cy="36" r="3" fill="#4cc9f0"/>',
};
const EXTRA = {
  festa: '<g class="pet-confetti"><rect x="30" y="30" width="6" height="10" fill="#c6f432" transform="rotate(20 33 35)"/><rect x="160" y="40" width="6" height="10" fill="#ff6fae" transform="rotate(-20 163 45)"/><circle cx="170" cy="90" r="4" fill="#4cc9f0"/><circle cx="28" cy="96" r="4" fill="#ffd60a"/></g>',
  radiante: '<g class="pet-sparkle" fill="#ffd60a"><path d="M40 50l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><path d="M160 60l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></g>',
  sono: '<g class="pet-zzz" fill="#8a8a8a" font-family="DM Sans, sans-serif" font-weight="900"><text x="140" y="44" font-size="18">z</text><text x="154" y="30" font-size="13">z</text></g>',
};

/** SVG do pato: humor (feliz, radiante, festa, preocupado, triste, sono) e acessório. */
export function duckSvg(mood = 'feliz', accessory = 'nenhum', { size = 160 } = {}) {
  const open = mood === 'radiante' || mood === 'festa';
  const belowHead = accessory === 'colar' ? ACC.colar : '';
  const onHead = accessory === 'colar' ? '' : ACC[accessory] || '';
  return `<svg class="duck mood-${mood}" viewBox="0 0 200 200" width="${size}" height="${size}" aria-hidden="true">
    <ellipse cx="100" cy="188" rx="52" ry="7" fill="rgba(0,0,0,.12)" class="duck-shadow"/>
    <g class="duck-body">
      <path d="M150 128q26-14 22 8q-6 10-22 6z" fill="#ffc933"/>
      <ellipse cx="100" cy="140" rx="60" ry="44" fill="#ffd84d"/>
      <path d="M58 132q22 26 52 14" stroke="#f2b705" stroke-width="5" fill="none" stroke-linecap="round" class="duck-wing"/>
      <path d="M80 180q-4 8 6 8h10q4-4-2-8zM110 180q-4 8 6 8h10q4-4-2-8z" fill="#ff9f1c"/>
      ${belowHead}
      <g class="duck-head">
        <circle cx="100" cy="80" r="44" fill="#ffd84d"/>
        <path d="M70 52q-8-12 6-14q2 8 4 14" fill="#ffd84d"/>
        <ellipse cx="72" cy="94" rx="9" ry="6" fill="#ff9fb2" opacity=".75"/>
        <ellipse cx="128" cy="94" rx="9" ry="6" fill="#ff9fb2" opacity=".75"/>
        ${EYES[mood] || EYES.feliz}
        ${open ? BEAK.open : BEAK.closed}
        ${onHead}
      </g>
    </g>
    ${EXTRA[mood] || ''}
  </svg>`;
}
