// Datas comemorativas do Patolino: enfeites atrás dele que entram sozinhos conforme a data (fuso de São Paulo).
// Vale uma data por vez (a primeira que casar), então o pato nunca mistura temas.

const FMT = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });
const dayNum = (y, m, d) => Date.UTC(y, m - 1, d) / 864e5;

/** Domingo de Páscoa do ano, como número do dia (mesma escala de dayNum). */
function easterDay(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mm = Math.floor((h + l - 7 * m + 114) / 31), dd = ((h + l - 7 * m + 114) % 31) + 1;
  return dayNum(y, mm, dd);
}
/** Dia do mês do n-ésimo domingo (Dia das Mães e dos Pais: 2º domingo). */
function nthSunday(y, m, n) {
  const wd = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  return 1 + ((7 - wd) % 7) + 7 * (n - 1);
}

export const SEASON_IDS = ['anonovo', 'carnaval', 'pascoa', 'maes', 'namorados', 'junina', 'pais', 'criancas', 'halloween', 'natal'];

/** Qual época vale numa data: "AAAA-MM-DD" ou Date (sem argumento, hoje em São Paulo). Devolve o id ou null. */
export function seasonFor(when) {
  const ymd = typeof when === 'string' ? when : FMT.format(when instanceof Date ? when : new Date());
  const [y, m, d] = ymd.split('-').map(Number);
  const e = dayNum(y, m, d) - easterDay(y);
  if (e >= -52 && e <= -47) return 'carnaval'; // quinta antes até a terça de Carnaval
  if (e >= -10 && e <= 0) return 'pascoa';
  if (m === 1 && d <= 6) return 'anonovo';
  if (m === 5) { const s = nthSunday(y, 5, 2); if (d >= s - 7 && d <= s) return 'maes'; }
  if (m === 6 && d >= 5 && d <= 12) return 'namorados';
  if (m === 6) return 'junina';
  if (m === 8) { const s = nthSunday(y, 8, 2); if (d >= s - 7 && d <= s) return 'pais'; }
  if (m === 10 && d >= 5 && d <= 12) return 'criancas';
  if (m === 10 && d >= 20) return 'halloween';
  if (m === 12) return 'natal';
  return null;
}

// ---------------------------------------------------------------------------
// Desenhos. viewBox do pato: 0 -14 200 216. O pato ocupa o miolo (x 32 a 172, y 36 a 197),
// então os enfeites ficam nas bordas: faixa de cima, cantos de baixo e laterais.
// ---------------------------------------------------------------------------
const f1 = (n) => +n.toFixed(1);
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const star = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-6L1.8-1.8L6-1.8L2.6 1L3.8 5.6L0 3L-3.8 5.6L-2.6 1L-6-1.8L-1.8-1.8Z" fill="${c}"/>`;
const heart = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 4C-6-4-14 2-8 8L0 15L8 8C14 2 6-4 0 4Z" fill="${c}"/>`;
const LINE = 'M6 4Q100 50 194 4'; // fio pendurado no topo: x = 6 + 188t, y = 4 + 92t(1-t)
const T6 = [0.12, 0.28, 0.44, 0.56, 0.72, 0.88];
const onLine = (t) => [f1(6 + 188 * t), f1(4 + 92 * t * (1 - t))];
const string = (c) => `<path d="${LINE}" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`;
const bunting = (cols) => string('#6b4f2a') + cols.map((c, i) => { const [x, y] = onLine((i + 1) / (cols.length + 1)); return `<path d="M${f1(x - 8)} ${f1(y - 1)}h16l-8 17z" fill="${c}" stroke="#fff" stroke-width="1" stroke-linejoin="round"/>`; }).join('');
const confetti = (list) => list.map(([c, x, y, r]) => `<rect x="${x}" y="${y}" width="6" height="11" rx="2" fill="${c}" transform="rotate(${r} ${x + 3} ${y + 5})"/>`).join('');
const burst = (x, y, r, c) => `<g stroke="${c}" stroke-width="3" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const k = (a * Math.PI) / 180, cx = Math.cos(k), sy = Math.sin(k); return `<path d="M${f1(x + cx * r * 0.45)} ${f1(y + sy * r * 0.45)}L${f1(x + cx * r)} ${f1(y + sy * r)}"/>`; }).join('')}</g>${dot(x, y, 3, c)}`;
const bloom = (x, y, r, c) => `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${f1(Math.cos((a * Math.PI) / 180) * r)}" cy="${f1(Math.sin((a * Math.PI) / 180) * r)}" r="${f1(r * 0.8)}" fill="${c}"/>`).join('')}<circle r="${f1(r * 0.6)}" fill="#ffd60a"/></g>`;
const egg = (x, y, a, b, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-14C8-14 12-2 12 4a12 12 0 0 1-24 0C-12-2-8-14 0-14z" fill="${a}"/><path d="M-11 2l5.5-4 5.5 4 5.5-4 5.5 4" fill="none" stroke="${b}" stroke-width="2.6" stroke-linejoin="round"/></g>`;
const grass = (x) => `<path d="M${x} 198q2-14 5-18q1 9 3 18M${x + 6} 198q4-10 10-12q-3 7-3 12M${x - 2} 198q-4-8-9-10q2 6 3 10" fill="#8fd16a"/>`;
const balloon = (x, y, c) => { const left = x < 100; return `<path d="M${x} ${y + 11}Q${left ? x + 12 : x - 12} ${y + 60} ${left ? 46 : 154} 150" fill="none" stroke="#9a9a9a" stroke-width="1.2"/><ellipse cx="${x}" cy="${y}" rx="9" ry="11" fill="${c}"/><path d="M${x - 2} ${y + 11}h4l-2 4z" fill="${c}"/><ellipse cx="${x - 3}" cy="${y - 4}" rx="2.2" ry="3.4" fill="#fff" opacity=".55"/>`; };
const pumpkin = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="-8" cy="0" rx="10" ry="12" fill="#ff9f1c" stroke="#e07a00" stroke-width="2"/><ellipse cx="8" cy="0" rx="10" ry="12" fill="#ff9f1c" stroke="#e07a00" stroke-width="2"/><ellipse cx="0" cy="0" rx="9" ry="13" fill="#ffb347" stroke="#e07a00" stroke-width="2"/><path d="M-1-13q0-6 5-8" fill="none" stroke="#2f9e44" stroke-width="3" stroke-linecap="round"/><path d="M-7-2l3-5 3 5zM1-2l3-5 3 5z" fill="#3b2a4d"/><path d="M-7 4l2 4 2-3 3 3 3-3 2 3 2-4q-7 5-14 0z" fill="#3b2a4d"/></g>`;
const bat = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 2C-4-4-10-6-16-4C-14 0-14 3-12 6C-9 3-6 3-4 6C-2 4-1 3 0 5C1 3 2 4 4 6C6 3 9 3 12 6C14 3 14 0 16-4C10-6 4-4 0 2Z" fill="#3b2a4d"/>`;

const ART = {
  natal: () => {
    const lights = [[29, 14, '#e63946'], [59, 22.5, '#ffd60a'], [89, 26.7, '#4cc9f0'], [111, 26.7, '#ff6fae'], [141, 22.5, '#e63946'], [171, 14, '#ffd60a']]
      .map(([x, y, c], i) => `<circle class="season-twinkle" cx="${x}" cy="${y}" r="4.5" fill="${c}" stroke="#fff" stroke-width="1" style="animation-delay:${(i * 0.3).toFixed(1)}s"/>`).join('');
    const snow = [[16, 56], [36, 84], [186, 70], [168, 100], [12, 108], [190, 124], [48, 42], [154, 46]]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#fff" stroke="#bfe3ff" stroke-width=".8"/>`).join('');
    const tree = `<path d="M22 124L34 146H10Z" fill="#2f9e44"/><path d="M22 138L38 164H6Z" fill="#2f9e44"/><path d="M22 154L42 184H2Z" fill="#237a35"/><rect x="18" y="184" width="8" height="8" rx="1.5" fill="#8d6e63"/>${star(22, 121, 0.9, '#ffd60a')}${dot(18, 150, 2.6, '#e63946')}${dot(28, 168, 2.6, '#ffd60a')}${dot(14, 176, 2.6, '#4cc9f0')}`;
    const gifts = `<rect x="160" y="170" width="26" height="22" rx="3" fill="#e63946"/><rect x="171" y="170" width="4" height="22" fill="#ffd60a"/><rect x="160" y="179" width="26" height="4" fill="#ffd60a"/><rect x="166" y="156" width="18" height="14" rx="2.5" fill="#3a86ff"/><rect x="173" y="156" width="4" height="14" fill="#ffd60a"/><path d="M175 156q-7-9-11-4t11 4zM175 156q7-9 11-4t-11 4z" fill="#ffd60a"/>`;
    return `<path d="${LINE}" fill="none" stroke="#237a35" stroke-width="5" stroke-linecap="round"/><path d="${LINE}" fill="none" stroke="#2f9e44" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 5"/>${lights}${snow}${tree}${gifts}`;
  },
  anonovo: () => `<g class="season-twinkle">${burst(30, 34, 24, '#ffd60a')}${burst(172, 42, 20, '#ff6fae')}${burst(100, 2, 13, '#4cc9f0')}</g>`
    + confetti([['#c6f432', 12, 70, -20], ['#e63946', 182, 92, 40], ['#9b5de5', 20, 118, 30], ['#ffd60a', 176, 126, -35], ['#4cc9f0', 44, 72, 15], ['#ff6fae', 156, 78, -10]])
    + star(16, 150, 1, '#ffd60a') + star(186, 112, 1.1, '#9b5de5')
    + '<g transform="translate(176 156) rotate(12)"><rect x="-6" y="0" width="12" height="34" rx="4" fill="#2f7d3b"/><rect x="-2.5" y="-14" width="5" height="16" rx="1.5" fill="#2f7d3b"/><rect x="-3.5" y="-17" width="7" height="5" rx="1.5" fill="#ffd60a"/><rect x="-6" y="12" width="12" height="9" fill="#fff3b0"/></g>',
  carnaval: () => bunting(['#ff6fae', '#ffd60a', '#06d6a0', '#4cc9f0', '#9b5de5', '#ff9f1c', '#e63946', '#c6f432', '#3a86ff'])
    + confetti([['#ff6fae', 10, 72, -20], ['#06d6a0', 184, 84, 40], ['#ffd60a', 18, 112, 30], ['#9b5de5', 178, 120, -35], ['#4cc9f0', 46, 66, 15], ['#e63946', 152, 72, -10]])
    + '<g transform="translate(2 150)"><path d="M0 8q18-10 36 0q2 12-9 16q-5-4-9 0q-4-4-9 0Q-2 20 0 8z" fill="#9b5de5"/><ellipse cx="10" cy="14" rx="5" ry="3.4" fill="#fff"/><ellipse cx="26" cy="14" rx="5" ry="3.4" fill="#fff"/><path d="M4 6l-2-10M18 3V-8M32 6l3-10" stroke="#ffd60a" stroke-width="3" stroke-linecap="round"/></g>'
    + '<g transform="translate(176 170)"><circle r="15" fill="#ffd60a" stroke="#e0a800" stroke-width="3"/><circle r="9" fill="#fff3b0"/><circle cx="0" cy="-15" r="3" fill="#bdbdbd"/><circle cx="15" cy="0" r="3" fill="#bdbdbd"/><circle cx="0" cy="15" r="3" fill="#bdbdbd"/><circle cx="-15" cy="0" r="3" fill="#bdbdbd"/></g>',
  pascoa: () => '<path d="M50 -14V13M100 -14V13M150 -14V13" stroke="#cfcfcf" stroke-width="1.5"/>'
    + egg(50, 22, '#ffc2dc', '#ff6fae', 0.6) + egg(100, 22, '#b8e3ff', '#4cc9f0', 0.6) + egg(150, 22, '#ffe27a', '#ff9f1c', 0.6)
    + egg(18, 176, '#c6f4a8', '#2f9e44') + egg(180, 176, '#d9c2ff', '#9b5de5') + egg(158, 186, '#ffd1a8', '#ff6f3c', 0.8)
    + grass(2) + grass(36) + grass(176),
  maes: () => string('#d96a8f')
    + T6.map((t, i) => { const [x, y] = onLine(t); return heart(x, f1(y - 5), 1, ['#ff3d8b', '#ff86b6'][i % 2]); }).join('')
    + '<path d="M16 194L12 166M22 194V154M30 194L34 164" stroke="#2f9e44" stroke-width="3" stroke-linecap="round"/><path d="M22 184q-10-4-12-12q8 0 12 12zM22 178q10-4 12-12q-8 0-12 12z" fill="#4caf50"/>'
    + bloom(12, 162, 6, '#ff6fae') + bloom(22, 150, 6, '#ff9f1c') + bloom(34, 160, 6, '#c77dff')
    + heart(180, 148, 1.6, '#ff3d8b') + '<path d="M180 172q-6 12 2 24" fill="none" stroke="#999" stroke-width="1.5"/>'
    + heart(14, 100, 0.7, '#ffb3d1') + heart(190, 104, 0.7, '#ff86b6'),
  namorados: () => string('#b0304a')
    + T6.map((t, i) => { const [x, y] = onLine(t); return heart(x, f1(y - 6), 1.15, ['#e63946', '#ff6fae'][i % 2]); }).join('')
    + heart(176, 138, 1.7, '#e63946') + '<path d="M154 168L198 128" stroke="#8d6e63" stroke-width="3" stroke-linecap="round"/><path d="M198 128l-9 1 5 5z" fill="#6d4c41"/><path d="M154 168l-7 0 3-6zM159 163l-7 0 3-6z" fill="#ff6fae"/>'
    + '<path d="M20 194Q18 176 22 160" stroke="#2f9e44" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M20 184q-10-2-12-10q9-1 12 10z" fill="#4caf50"/>' + dot(22, 154, 9, '#e63946')
    + '<path d="M22 154m-5 0a5 5 0 0 1 10 0a3 3 0 0 1-6 0" fill="none" stroke="#a02838" stroke-width="1.8" stroke-linecap="round"/>'
    + heart(14, 74, 0.6, '#ff3d8b') + heart(190, 84, 0.7, '#ff86b6') + heart(14, 108, 0.8, '#ff86b6'),
  junina: () => bunting(['#e63946', '#ffd60a', '#3a86ff', '#06d6a0', '#ff9f1c', '#9b5de5', '#ff6fae', '#4cc9f0', '#c6f432'])
    + '<g class="season-twinkle"><path d="M22 182C10 170 20 160 22 146C28 156 36 162 32 174C30 180 26 182 22 182Z" fill="#ff9f1c"/><path d="M22 182C16 176 22 170 22 162C26 168 30 172 27 178C26 181 24 182 22 182Z" fill="#ffd60a"/></g>'
    + '<path d="M4 193L40 183M40 193L4 183" stroke="#8d6e63" stroke-width="6" stroke-linecap="round"/>'
    + '<ellipse cx="180" cy="168" rx="8" ry="19" fill="#ffd60a" stroke="#e0a800" stroke-width="2"/>'
    + [[176, 158], [184, 158], [176, 166], [184, 166], [176, 174], [184, 174]].map(([x, y]) => dot(x, y, 2, '#fff3b0')).join('')
    + '<path d="M180 190q-17-6-15-27q9 10 15 15zM180 190q17-6 15-27q-9 10-15 15z" fill="#8fd16a"/>',
  pais: () => bunting(['#3a86ff', '#4cc9f0', '#06d6a0', '#ffd60a', '#3a86ff', '#4cc9f0', '#06d6a0', '#ffd60a', '#3a86ff'])
    + '<path d="M8 150h28v12a14 14 0 0 1-28 0z" fill="#ffd60a" stroke="#e0a800" stroke-width="2.5"/><path d="M8 154h-5q0 10 8 10M36 154h5q0 10-8 10" fill="none" stroke="#e0a800" stroke-width="2.5"/><rect x="19" y="176" width="6" height="8" fill="#e0a800"/><rect x="12" y="184" width="20" height="6" rx="2" fill="#8d6e63"/>'
    + star(22, 160, 0.8, '#fff')
    + '<path d="M172 120h14l-3 8h-8z" fill="#3a86ff"/><path d="M175 128h8l5 14-9 30-9-30z" fill="#3a86ff"/><path d="M173 138l10-3M172 148l12-3M174 158l8-3" stroke="#fff" stroke-width="2" opacity=".7"/>'
    + star(14, 100, 0.9, '#3a86ff') + star(188, 96, 0.8, '#06d6a0'),
  criancas: () => balloon(16, 60, '#e63946') + balloon(34, 44, '#ffd60a') + balloon(24, 88, '#4cc9f0')
    + balloon(184, 56, '#9b5de5') + balloon(166, 40, '#06d6a0') + balloon(176, 90, '#ff6fae')
    + '<rect x="4" y="176" width="17" height="17" rx="2.5" fill="#e63946"/><rect x="21" y="176" width="17" height="17" rx="2.5" fill="#ffd60a"/><rect x="12" y="159" width="17" height="17" rx="2.5" fill="#3a86ff"/>'
    + star(20.5, 167.5, 0.9, '#fff') + dot(12.5, 184.5, 2.2, '#fff')
    + '<circle cx="180" cy="182" r="11" fill="#ff9f1c"/><path d="M172 174q8 8 0 16M188 174q-8 8 0 16" fill="none" stroke="#fff" stroke-width="2"/>',
  halloween: () => '<circle cx="176" cy="46" r="13" fill="#ffe8a3"/>' + dot(171, 42, 3, '#f2d27a') + dot(181, 51, 2, '#f2d27a')
    + '<g stroke="#b8bcc8" stroke-width="1.2" fill="none"><path d="M0 -14L46 20M0 -14L30 34M0 -14L10 46"/><path d="M12 -2q4 8-4 14M22 4q6 10-2 22M34 12q4 12-6 28"/></g>'
    + bat(40, 18, 1) + bat(176, 46, 0.8) + bat(112, 2, 0.6)
    + '<path d="M150 -14V20" stroke="#b8bcc8" stroke-width="1.2"/>' + dot(150, 24, 4.5, '#3b2a4d') + dot(150, 18.5, 2.8, '#3b2a4d')
    + '<path d="M146 22l-6-3M146 25l-7 2M154 22l6-3M154 25l7 2" stroke="#3b2a4d" stroke-width="1.5" stroke-linecap="round"/>'
    + pumpkin(22, 176, 1) + pumpkin(180, 184, 0.75),
};

/** Desenho (SVG, sem <svg>) de uma época; vazio se o id não existe. */
export const seasonArt = (id) => (ART[id] ? ART[id]() : '');
