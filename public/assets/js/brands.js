// Ícones de marcas (assinaturas, apps e lojas conhecidas) no estilo do Suemari:
// figurinha quadrada arredondada na cor da marca, com um desenho simples do que o
// serviço faz (nota musical, TV, carro, sacola…) em traço arredondado.
// São desenhos próprios do app: lembram o serviço pela cor e pelo tema, sem copiar logotipos.

const strip = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const mkey = (s) => strip(s).replace(/[^a-z0-9]/g, '');

// ---------------------------------------------------------------------------
// Desenhos (viewBox 24, traço na cor do desenho; .fl = preenchido)
// ---------------------------------------------------------------------------
const MOTIF = {
  chatSpark: '<path d="M4.8 8a3 3 0 0 1 3-3h8.4a3 3 0 0 1 3 3v5.2a3 3 0 0 1-3 3H11l-4.2 3v-3a2 2 0 0 1-2-2z"/><path class="fl" d="M12 7.6l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9z"/>',
  chatDots: '<path d="M4.8 8a3 3 0 0 1 3-3h8.4a3 3 0 0 1 3 3v5.2a3 3 0 0 1-3 3H11l-4.2 3v-3a2 2 0 0 1-2-2z"/><circle class="fl" cx="8.8" cy="10.6" r="1.1"/><circle class="fl" cx="12" cy="10.6" r="1.1"/><circle class="fl" cx="15.2" cy="10.6" r="1.1"/>',
  note: '<path d="M9.6 16.6V6.8l8.2-2v9.8"/><path d="M9.6 9.6l8.2-2"/><ellipse class="fl" cx="7.4" cy="16.8" rx="2.4" ry="2"/><ellipse class="fl" cx="15.6" cy="14.8" rx="2.4" ry="2"/>',
  headphones: '<path d="M5 15v-2.5a7 7 0 0 1 14 0V15"/><rect class="fl" x="4" y="13.6" width="3.6" height="5.6" rx="1.4"/><rect class="fl" x="16.4" y="13.6" width="3.6" height="5.6" rx="1.4"/>',
  film: '<rect x="4" y="6" width="16" height="12" rx="2.4"/><path d="M8 6v12M16 6v12M4 10h4M4 14h4M16 10h4M16 14h4"/><path class="fl" d="M10.6 9.8v4.4l3.4-2.2z"/>',
  tv: '<rect x="3.8" y="7" width="16.4" height="11" rx="2.6"/><path d="M9 3.8l3 3 3-3M9 21h6"/><path class="fl" d="M10.4 10.2v4.6l4-2.3z"/>',
  playCircle: '<circle cx="12" cy="12" r="7.6"/><path class="fl" d="M10.2 8.8v6.4l5.2-3.2z"/>',
  wand: '<path d="M5.2 18.8l8.4-8.4"/><path class="fl" d="M16.4 3.8l1.1 2.6 2.7.4-2 1.9.5 2.7-2.3-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4z"/><path d="M7 7.6l.4 1M5.6 10.6l1-.2M19 15.6l-1 .2"/>',
  star: '<path class="fl" d="M12 4.2l2.3 4.8 5.2.7-3.8 3.6.9 5.2L12 16l-4.6 2.5.9-5.2-3.8-3.6 5.2-.7z"/>',
  cloud: '<path d="M7.6 17.4a3.6 3.6 0 0 1-.4-7.2 5 5 0 0 1 9.6-.8 3.8 3.8 0 0 1 .6 8z"/><path d="M12 15v-4.4M10.2 12.4L12 10.6l1.8 1.8"/>',
  brush: '<path d="M14.4 4.6l5 5-6.8 6.8-5-5z"/><path class="fl" d="M7.4 12.6l4 4c-.4 2.4-2.4 3.6-5.6 3.2.6-1 .6-2 .4-3-.2-1.6.2-3.2 1.2-4.2z"/>',
  cap: '<path class="fl" d="M12 5.6l8.6 4-8.6 4-8.6-4z"/><path d="M7 11.6v3.8c2.8 2 7.2 2 10 0v-3.8M20.6 9.6v4.6"/>',
  gamepad: '<path d="M7.4 8.2h9.2a4 4 0 0 1 3.9 3.2l.7 3.6a2.3 2.3 0 0 1-4.1 1.8l-1.5-1.9H8.4l-1.5 1.9A2.3 2.3 0 0 1 2.8 15l.7-3.6a4 4 0 0 1 3.9-3.2z"/><path d="M7.6 10.8v2.8M6.2 12.2H9"/><circle class="fl" cx="15.4" cy="11.4" r="1"/><circle class="fl" cx="17.4" cy="13.2" r="1"/>',
  car: '<path d="M4.4 15.6v-3.2l1.8-3.8a2 2 0 0 1 1.8-1.2h8a2 2 0 0 1 1.8 1.2l1.8 3.8v3.2z"/><path d="M5.4 12.2h13.2"/><circle class="fl" cx="8" cy="16.4" r="1.8"/><circle class="fl" cx="16" cy="16.4" r="1.8"/>',
  bag: '<path d="M5.6 9h12.8l-1 10.2a1.6 1.6 0 0 1-1.6 1.4H8.2a1.6 1.6 0 0 1-1.6-1.4z"/><path d="M9 9V7.6a3 3 0 0 1 6 0V9"/><path class="fl" d="M9.4 13.4h5.2a2.6 2.6 0 0 1-5.2 0z"/>',
  shopBag: '<path d="M5.2 8.6h13.6l-.8 11H6z"/><path d="M8.8 8.6V7.2a3.2 3.2 0 0 1 6.4 0v1.4"/><circle class="fl" cx="9" cy="11.6" r="1"/><circle class="fl" cx="15" cy="11.6" r="1"/>',
  box: '<path d="M4.4 8.4L12 4.8l7.6 3.6v7.8L12 19.8l-7.6-3.6z"/><path d="M4.4 8.4L12 12l7.6-3.6M12 12v7.8M8.2 6.6l7.6 3.6"/>',
  hanger: '<path d="M12 9.4V8.2a2 2 0 1 0-2-2"/><path d="M12 9.4l-8 5.6a1 1 0 0 0 .6 1.8h14.8a1 1 0 0 0 .6-1.8z"/>',
  burger: '<path class="fl" d="M5 11.2a7 4.6 0 0 1 14 0z"/><path d="M4.6 14h14.8M5.4 17h13.2a1.4 1.4 0 0 1-1.4 1.4H6.8A1.4 1.4 0 0 1 5.4 17z"/>',
  coffee: '<path d="M5.6 9h10.2v5.4a4.4 4.4 0 0 1-4.4 4.4h-1.4a4.4 4.4 0 0 1-4.4-4.4z"/><path d="M15.8 10.4h1.4a2 2 0 0 1 0 4h-1.6M8.6 4.4v2M12 3.8v2.6"/>',
  dumbbell: '<path d="M8 12h8"/><rect class="fl" x="4.6" y="8" width="3.4" height="8" rx="1.2"/><rect class="fl" x="16" y="8" width="3.4" height="8" rx="1.2"/><path d="M3 10.4v3.2M21 10.4v3.2"/>',
  signal: '<rect class="fl" x="5" y="14" width="2.6" height="4.6" rx=".8"/><rect class="fl" x="9.4" y="11" width="2.6" height="7.6" rx=".8"/><rect class="fl" x="13.8" y="8" width="2.6" height="10.6" rx=".8"/><path d="M18.6 5.4v13.2"/>',
  house: '<path d="M4.6 11.2L12 5l7.4 6.2"/><path d="M6.6 9.8v8.8h10.8V9.8"/><path class="fl" d="M10.2 18.6v-4a1.8 1.8 0 0 1 3.6 0v4z"/>',
  bed: '<path d="M3.8 18v-9.6M3.8 14.4h16.4V18M20.2 14.4v-2.6a2.4 2.4 0 0 0-2.4-2.4H10.4v5"/><circle class="fl" cx="7.2" cy="11.6" r="1.8"/>',
  pill: '<g transform="rotate(-40 12 12)"><rect x="4.4" y="8.6" width="15.2" height="6.8" rx="3.4"/><path class="fl" d="M12 8.6H7.8a3.4 3.4 0 0 0 0 6.8H12z"/></g>',
  paw: '<ellipse class="fl" cx="12" cy="15.4" rx="3.8" ry="3.2"/><circle class="fl" cx="7" cy="11" r="1.6"/><circle class="fl" cx="10" cy="7.6" r="1.6"/><circle class="fl" cx="14" cy="7.6" r="1.6"/><circle class="fl" cx="17" cy="11" r="1.6"/>',
  plane: '<path d="M20 4.6l-6.6 14.8-2.6-6.2-6.2-2.6z"/><path d="M10.8 13.2L20 4.6"/>',
  bolt: '<path class="fl" d="M13.2 3.6L6.4 13.2h5l-1.2 7.2 7.4-10h-5.2z"/>',
  fuel: '<path d="M5.6 19.4V6.2a1.8 1.8 0 0 1 1.8-1.8h5.4a1.8 1.8 0 0 1 1.8 1.8v13.2M4.4 19.4h11.2M14.6 10.4h1.6a1.4 1.4 0 0 1 1.4 1.4v4.4a1.2 1.2 0 0 0 2.4 0V9.4l-2.2-2.2"/><rect class="fl" x="7.4" y="6.6" width="4.4" height="3.6" rx=".6"/>',
  card: '<rect x="3.6" y="6.4" width="16.8" height="11.2" rx="2.4"/><path d="M3.6 10.2h16.8"/><rect class="fl" x="6.4" y="13.2" width="4.4" height="2" rx=".6"/>',
  ticket: '<path d="M4.4 8.2a1.6 1.6 0 0 1 1.6-1.6h12a1.6 1.6 0 0 1 1.6 1.6v1.6a2.2 2.2 0 0 0 0 4.4v1.6a1.6 1.6 0 0 1-1.6 1.6H6a1.6 1.6 0 0 1-1.6-1.6v-1.6a2.2 2.2 0 0 0 0-4.4z"/><path d="M13.8 6.6v10.8" stroke-dasharray="1.6 1.6"/>',
  mic: '<rect class="fl" x="9.2" y="3.8" width="5.6" height="10.4" rx="2.8"/><path d="M6.4 11.4a5.6 5.6 0 0 0 11.2 0M12 17v3.2M9 20.2h6"/>',
};

// ---------------------------------------------------------------------------
// Marcas: [nome, apelidos (sem acento/espaço), cor de fundo, cor do desenho, desenho]
// Apelidos mais longos ganham dos mais curtos (Uber Eats antes de Uber).
// ---------------------------------------------------------------------------
const LIST = [
  ['Claude', ['claude', 'claudeai', 'claudepro', 'claudemax', 'anthropic'], '#d97757', '#fff', 'chatSpark'],
  ['ChatGPT', ['chatgpt', 'chatgptplus', 'openai'], '#10a37f', '#fff', 'chatDots'],
  ['Gemini', ['gemini', 'googlegemini', 'geminiadvanced'], '#4f6bed', '#fff', 'chatSpark'],
  ['Copilot', ['copilot', 'githubcopilot'], '#24292f', '#fff', 'chatSpark'],
  ['Spotify', ['spotify', 'spotifyduo', 'spotifyfamilia', 'spotifypremium'], '#1ed760', '#121212', 'note'],
  ['Deezer', ['deezer'], '#a238ff', '#fff', 'headphones'],
  ['YouTube Music', ['youtubemusic'], '#ff0033', '#fff', 'note'],
  ['Apple Music', ['applemusic'], '#fa2d48', '#fff', 'note'],
  ['Amazon Music', ['amazonmusic'], '#25d1da', '#0f1111', 'note'],
  ['Netflix', ['netflix'], '#141414', '#e50914', 'film'],
  ['Disney+', ['disney', 'disneyplus', 'disneymais'], '#0b2a8e', '#fff', 'wand'],
  ['Prime Video', ['primevideo', 'amazonprime', 'prime', 'amazonprimevideo'], '#00a8e1', '#fff', 'tv'],
  ['Max', ['max', 'hbomax', 'hbo'], '#2b1fd6', '#fff', 'tv'],
  ['Globoplay', ['globoplay'], '#ff2e4c', '#fff', 'playCircle'],
  ['YouTube', ['youtube', 'youtubepremium'], '#ff0033', '#fff', 'tv'],
  ['Paramount+', ['paramount', 'paramountplus'], '#0064ff', '#fff', 'star'],
  ['Apple TV+', ['appletv', 'appletvplus'], '#1d1d1f', '#fff', 'tv'],
  ['Crunchyroll', ['crunchyroll'], '#ff640a', '#fff', 'tv'],
  ['Telecine', ['telecine'], '#e3051b', '#fff', 'film'],
  ['Twitch', ['twitch'], '#9146ff', '#fff', 'tv'],
  ['Audible', ['audible'], '#f8991d', '#141414', 'headphones'],
  ['iCloud', ['icloud', 'icloudplus', 'apple', 'applecom', 'appleone', 'itunes', 'appstore'], '#e9eef5', '#2f7cf6', 'cloud'],
  ['Google One', ['googleone', 'google', 'googleplay', 'googlestorage'], '#4285f4', '#fff', 'cloud'],
  ['Dropbox', ['dropbox'], '#0061fe', '#fff', 'box'],
  ['Microsoft 365', ['microsoft', 'microsoft365', 'office365'], '#0078d4', '#fff', 'cloud'],
  ['Canva', ['canva', 'canvapro'], '#7d2ae8', '#fff', 'brush'],
  ['Adobe', ['adobe', 'photoshop', 'lightroom', 'adobecc'], '#fa0f00', '#fff', 'brush'],
  ['Duolingo', ['duolingo', 'duolingosuper'], '#58cc02', '#fff', 'cap'],
  ['Kindle', ['kindle', 'kindleunlimited'], '#232f3e', '#ff9900', 'cap'],
  ['Xbox', ['xbox', 'gamepass', 'xboxgamepass'], '#107c10', '#fff', 'gamepad'],
  ['PlayStation', ['playstation', 'psn', 'psplus', 'playstationplus'], '#0070d1', '#fff', 'gamepad'],
  ['Nintendo', ['nintendo', 'nintendoswitch', 'nintendoeshop'], '#e60012', '#fff', 'gamepad'],
  ['Steam', ['steam'], '#1b2838', '#c7d5e0', 'gamepad'],
  ['Uber Eats', ['ubereats'], '#06c167', '#fff', 'bag'],
  ['Uber', ['uber', 'uberx', 'uberflash', 'ubertrip', 'uberone', 'ubercomfort', 'uberblack'], '#000000', '#fff', 'car'],
  ['99Food', ['99food'], '#ffdd00', '#141414', 'bag'],
  ['99', ['99', '99pop', '99app', '99taxi', '99moto'], '#ffdd00', '#141414', 'car'],
  ['inDrive', ['indrive', 'indriver'], '#c1f11d', '#141414', 'car'],
  ['iFood', ['ifood', 'ifoodclub'], '#ea1d2c', '#fff', 'bag'],
  ['Rappi', ['rappi', 'rappiprime'], '#ff441f', '#fff', 'bag'],
  ['Zé Delivery', ['zedelivery'], '#ffd300', '#141414', 'bag'],
  ['Keeta', ['keeta'], '#ffc300', '#141414', 'bag'],
  ['Mercado Livre', ['mercadolivre', 'mercadolibre', 'meli', 'meliplus'], '#ffe600', '#2d3277', 'box'],
  ['Amazon', ['amazon', 'amazoncombr', 'amazonbr'], '#232f3e', '#ff9900', 'box'],
  ['Shopee', ['shopee'], '#ee4d2d', '#fff', 'shopBag'],
  ['Shein', ['shein'], '#141414', '#fff', 'hanger'],
  ['AliExpress', ['aliexpress'], '#e62e04', '#fff', 'box'],
  ['Temu', ['temu'], '#fb7701', '#fff', 'shopBag'],
  ['Magalu', ['magalu', 'magazineluiza'], '#0086ff', '#fff', 'shopBag'],
  ['Smart Fit', ['smartfit'], '#ffc20e', '#141414', 'dumbbell'],
  ['Wellhub', ['wellhub', 'gympass'], '#ff5050', '#fff', 'dumbbell'],
  ['TotalPass', ['totalpass'], '#00c389', '#fff', 'dumbbell'],
  ['Vivo', ['vivo', 'vivofibra', 'vivocontrole', 'contavivo'], '#660099', '#fff', 'signal'],
  ['Claro', ['claro', 'clarofibra', 'claronet', 'clarocontrole', 'contaclaro'], '#da291c', '#fff', 'signal'],
  ['TIM', ['tim', 'timcontrole', 'timlive', 'contatim'], '#004691', '#fff', 'signal'],
  ['Airbnb', ['airbnb'], '#ff385c', '#fff', 'house'],
  ['Booking', ['booking', 'bookingcom'], '#003580', '#fff', 'bed'],
  ['Latam', ['latam', 'latamairlines'], '#1b0088', '#fff', 'plane'],
  ['Gol', ['gol', 'voegol'], '#ff6600', '#fff', 'plane'],
  ['Azul', ['azul', 'voeazul', 'azullinhasaereas'], '#0a4ea2', '#fff', 'plane'],
  ["McDonald's", ['mcdonalds', 'mcdonald', 'mequi'], '#da291c', '#ffc72c', 'burger'],
  ['Burger King', ['burgerking', 'bk'], '#f5ebdc', '#d62300', 'burger'],
  ['Starbucks', ['starbucks'], '#00704a', '#fff', 'coffee'],
  ['Drogasil', ['drogasil'], '#e30613', '#fff', 'pill'],
  ['Droga Raia', ['drogaraia', 'raia'], '#0074c1', '#fff', 'pill'],
  ['Pague Menos', ['paguemenos'], '#e2001a', '#fff', 'pill'],
  ['Petz', ['petz'], '#00a0e3', '#fff', 'paw'],
  ['Cobasi', ['cobasi'], '#0069b4', '#fff', 'paw'],
  ['Shell', ['shell'], '#ffd500', '#dd1d21', 'fuel'],
  ['Ipiranga', ['ipiranga'], '#003b8e', '#ffd200', 'fuel'],
  ['Nubank', ['nubank'], '#820ad1', '#fff', 'card'],
  ['Sympla', ['sympla', 'ingressocom'], '#3d3ad5', '#fff', 'ticket'],
  ['Cinemark', ['cinemark', 'kinoplex', 'cinepolis', 'uci'], '#d2102c', '#fff', 'film'],
];

const BRANDS = LIST.map(([name, alias, bg, fg, motif]) => ({ name, alias, bg, fg, motif }));
const BY_ALIAS = [];
for (const b of BRANDS) for (const a of b.alias) BY_ALIAS.push([a, b]);
BY_ALIAS.sort((x, y) => y[0].length - x[0].length);

// apelidos curtos ou palavras comuns ("ao vivo", "blusa azul"): só valem como nome inteiro ou 1ª palavra
const AMBIG = new Set(['vivo', 'azul', 'gol', 'max', 'tim', 'claro', 'prime', 'apple', 'google', 'raia', 'uci', 'bk', '99', 'shell', 'hbo', 'uber', 'steam', 'office', 'disney', 'amazon']);
const cache = new Map();
/**
 * Marca reconhecida em um lançamento (pelo estabelecimento ou pelo nome).
 * Bate a chave inteira ("spotify", "netflix") ou uma palavra ("assinatura spotify");
 * apelidos com 5+ letras também valem no começo ("spotifyduo…").
 */
export function brandOf(...texts) {
  const key = texts.filter(Boolean).join('|');
  if (cache.has(key)) return cache.get(key);
  let found = null;
  for (const t of texts) {
    if (!t) continue;
    const whole = mkey(t);
    const words = strip(t).split(/[^a-z0-9+]+/).map(mkey).filter(Boolean);
    // palavras juntas duas a duas ("uber eats", "prime video")
    const pairs = words.slice(1).map((w, i) => words[i] + w);
    const cands = [whole, ...pairs, ...words];
    for (const [a, b] of BY_ALIAS) {
      const hit = AMBIG.has(a) ? (whole === a || words[0] === a || (a.length >= 5 && whole.startsWith(a))) : (cands.includes(a) || (a.length >= 5 && whole.startsWith(a)));
      if (hit) { found = b; break; }
    }
    if (found) break;
  }
  cache.set(key, found);
  return found;
}

/** Figurinha da marca (HTML). size: tamanho em px ou CSS (padrão 1.3em, acompanha o texto). */
export function brandIcon(b, { size = '' , cls = '' } = {}) {
  if (!b) return '';
  return `<span class="bi${cls ? ` ${cls}` : ''}" style="--bi-bg:${b.bg};--bi-fg:${b.fg}${size ? `;--bi-size:${size}` : ''}" role="img" aria-label="${b.name}" title="${b.name}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${MOTIF[b.motif] || MOTIF.star}</svg></span>`;
}

/** Ícone de um lançamento: marca (se reconhecida) ou o emoji da categoria. */
export function txIconHtml(tx, catEmoji, opts) {
  const b = tx && !tx.masked ? brandOf(tx.merchant, tx.name) : null;
  return b ? brandIcon(b, opts) : catEmoji;
}

export const BRAND_LIST = BRANDS;
