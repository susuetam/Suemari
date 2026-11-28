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
  // IA: balão de conversa com faíscas
  chatSpark: '<path class="ac" d="M4.6 8.2a3.2 3.2 0 0 1 3.2-3.2h8.4a3.2 3.2 0 0 1 3.2 3.2v5a3.2 3.2 0 0 1-3.2 3.2h-5.1l-4 3.1a.5.5 0 0 1-.8-.4v-2.8a3.2 3.2 0 0 1-1.7-2.9z"/><path d="M4.6 8.2a3.2 3.2 0 0 1 3.2-3.2h8.4a3.2 3.2 0 0 1 3.2 3.2v5a3.2 3.2 0 0 1-3.2 3.2h-5.1l-4 3.1a.5.5 0 0 1-.8-.4v-2.8a3.2 3.2 0 0 1-1.7-2.9z"/><path class="fl" d="M11.4 7.2l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z"/><path class="fl" d="M15.6 11.6l.4 1 1 .4-1 .4-.4 1-.4-1-1-.4 1-.4z"/>',
  chatDots: '<path class="ac" d="M4.6 8.2a3.2 3.2 0 0 1 3.2-3.2h8.4a3.2 3.2 0 0 1 3.2 3.2v5a3.2 3.2 0 0 1-3.2 3.2h-5.1l-4 3.1a.5.5 0 0 1-.8-.4v-2.8a3.2 3.2 0 0 1-1.7-2.9z"/><path d="M4.6 8.2a3.2 3.2 0 0 1 3.2-3.2h8.4a3.2 3.2 0 0 1 3.2 3.2v5a3.2 3.2 0 0 1-3.2 3.2h-5.1l-4 3.1a.5.5 0 0 1-.8-.4v-2.8a3.2 3.2 0 0 1-1.7-2.9z"/><circle class="fl" cx="8.6" cy="10.7" r="1.15"/><circle class="fl" cx="12" cy="10.7" r="1.15"/><circle class="fl" cx="15.4" cy="10.7" r="1.15"/>',
  // música: nota dupla com ondas de som
  note: '<path d="M8.6 16.4V6.6l7.6-1.9v9.6"/><path class="sf" d="M8.6 9.4l7.6-1.9"/><ellipse class="fl" cx="6.5" cy="16.6" rx="2.3" ry="1.9"/><ellipse class="fl" cx="14.1" cy="14.6" rx="2.3" ry="1.9"/><path class="sf" d="M18.6 9.2a4 4 0 0 1 0 5.4M20.2 7.6a6.4 6.4 0 0 1 0 8.6"/>',
  headphones: '<path d="M4.8 15v-2.6a7.2 7.2 0 0 1 14.4 0V15"/><rect class="fl" x="3.8" y="13.4" width="3.8" height="6" rx="1.5"/><rect class="fl" x="16.4" y="13.4" width="3.8" height="6" rx="1.5"/><path class="sf" d="M10.4 14.8v2.4M12 13.6v4.8M13.6 14.8v2.4"/>',
  // vídeo: rolo de filme, TV com antena, play
  film: '<rect class="ac" x="3.8" y="5.6" width="16.4" height="12.8" rx="2.6"/><rect x="3.8" y="5.6" width="16.4" height="12.8" rx="2.6"/><path d="M7.6 5.6v12.8M16.4 5.6v12.8"/><path class="sf" d="M3.8 9.4h3.8M3.8 12h3.8M3.8 14.6h3.8M16.4 9.4h3.8M16.4 12h3.8M16.4 14.6h3.8"/><path class="fl" d="M10.4 9.4v5.2l4.2-2.6z"/>',
  tv: '<rect class="ac" x="3.6" y="7" width="16.8" height="11.2" rx="2.8"/><rect x="3.6" y="7" width="16.8" height="11.2" rx="2.8"/><path d="M8.8 3.6L12 7l3.2-3.4M9 20.6h6"/><path class="fl" d="M10.4 10.2v4.8l4.2-2.4z"/>',
  playCircle: '<circle class="ac" cx="12" cy="12" r="7.8"/><circle cx="12" cy="12" r="7.8"/><path class="fl" d="M10.2 8.7v6.6l5.4-3.3z"/><path class="sf" d="M7.2 8.4a5.8 5.8 0 0 1 3-2.2"/>',
  // magia/estrela: varinha com estrelinhas
  wand: '<path d="M5 19l8.6-8.6"/><path class="fl" d="M16.2 3.4l1.2 2.7 2.9.4-2.1 2 .5 2.9-2.5-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4z"/><path class="fl" d="M7.4 5.6l.5 1.1 1.1.5-1.1.5-.5 1.1-.5-1.1-1.1-.5 1.1-.5zM19 14.6l.4.9.9.4-.9.4-.4.9-.4-.9-.9-.4.9-.4z"/>',
  star: '<path class="ac" d="M12 3.8l2.4 5 5.4.8-3.9 3.8.9 5.4L12 16.2l-4.8 2.6.9-5.4L4.2 9.6l5.4-.8z"/><path class="fl" d="M12 6.4l1.6 3.3 3.6.5-2.6 2.5.6 3.6L12 14.6l-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z"/>',
  // nuvem com seta
  cloud: '<path class="ac" d="M7.4 17.6a3.8 3.8 0 0 1-.4-7.6 5.2 5.2 0 0 1 10-.8 4 4 0 0 1 .6 8.4z"/><path d="M7.4 17.6a3.8 3.8 0 0 1-.4-7.6 5.2 5.2 0 0 1 10-.8 4 4 0 0 1 .6 8.4z"/><path d="M12 15.4v-5M10 12.2l2-2 2 2"/>',
  box: '<path class="ac" d="M4.2 8.2L12 4.6l7.8 3.6v8L12 19.8l-7.8-3.6z"/><path d="M4.2 8.2L12 4.6l7.8 3.6v8L12 19.8l-7.8-3.6z"/><path d="M4.2 8.2L12 11.8l7.8-3.6M12 11.8v8"/><path class="sf" d="M8 6.4l7.8 3.6v3"/>',
  brush: '<path class="ac" d="M14.2 4.4l5.4 5.4-6.6 6.6-5.4-5.4z"/><path d="M14.2 4.4l5.4 5.4-6.6 6.6-5.4-5.4z"/><path class="fl" d="M7.2 12.4l4.4 4.4c-.4 2.6-2.6 3.8-6 3.4.6-1 .7-2.1.5-3.2-.2-1.8.2-3.6 1.1-4.6z"/><path class="sf" d="M15.8 7.8l-2.4 2.4"/>',
  cap: '<path class="fl" d="M12 5.2l9 4.2-9 4.2-9-4.2z"/><path d="M6.8 11.4v4c3 2.2 7.4 2.2 10.4 0v-4"/><path class="sf" d="M21 9.4v4.8"/><circle class="fl" cx="21" cy="15" r="1"/>',
  gamepad: '<path class="ac" d="M7.4 8h9.2a4.2 4.2 0 0 1 4.1 3.3l.8 3.8a2.4 2.4 0 0 1-4.3 1.9l-1.6-2H8.4l-1.6 2a2.4 2.4 0 0 1-4.3-1.9l.8-3.8A4.2 4.2 0 0 1 7.4 8z"/><path d="M7.4 8h9.2a4.2 4.2 0 0 1 4.1 3.3l.8 3.8a2.4 2.4 0 0 1-4.3 1.9l-1.6-2H8.4l-1.6 2a2.4 2.4 0 0 1-4.3-1.9l.8-3.8A4.2 4.2 0 0 1 7.4 8z"/><path d="M7.6 10.6v3M6.1 12.1h3"/><circle class="fl" cx="15.4" cy="11.2" r="1.05"/><circle class="fl" cx="17.5" cy="13.1" r="1.05"/>',
  // transporte: carro de lado com janelas e rodas
  car: '<path class="ac" d="M3.6 15.4v-2.6c0-.8.5-1.4 1.2-1.6l2.4-.6 2.2-2.8a2 2 0 0 1 1.6-.8h3.6a2 2 0 0 1 1.5.7l2.4 2.8 1.4.4c.8.2 1.4 1 1.4 1.8v2.7z"/><path d="M3.6 15.4v-2.6c0-.8.5-1.4 1.2-1.6l2.4-.6 2.2-2.8a2 2 0 0 1 1.6-.8h3.6a2 2 0 0 1 1.5.7l2.4 2.8 1.4.4c.8.2 1.4 1 1.4 1.8v2.7z"/><path class="sf" d="M7.4 10.6h10.4M12.6 7.2v3.4"/><circle class="fl" cx="7.6" cy="16" r="2"/><circle class="fl" cx="16.4" cy="16" r="2"/>',
  // comida/entrega: sacola com vapor
  bag: '<path class="ac" d="M5.4 9.4h13.2l-1 9.8a1.8 1.8 0 0 1-1.8 1.6H8.2a1.8 1.8 0 0 1-1.8-1.6z"/><path d="M5.4 9.4h13.2l-1 9.8a1.8 1.8 0 0 1-1.8 1.6H8.2a1.8 1.8 0 0 1-1.8-1.6z"/><path d="M9 9.4V8a3 3 0 0 1 6 0v1.4"/><path class="fl" d="M9.2 13.6h5.6a2.8 2.8 0 0 1-5.6 0z"/><path class="sf" d="M10.6 3.2q-.8 1 0 2M13.4 3.2q-.8 1 0 2"/>',
  shopBag: '<path class="ac" d="M5 8.6h14l-.8 11.2H5.8z"/><path d="M5 8.6h14l-.8 11.2H5.8z"/><path d="M8.6 8.6V7.2a3.4 3.4 0 0 1 6.8 0v1.4"/><path d="M9 12.4a3 3 0 0 0 6 0"/><circle class="fl" cx="8.6" cy="11" r=".95"/><circle class="fl" cx="15.4" cy="11" r=".95"/>',
  hanger: '<path d="M12 9.2V8a2 2 0 1 0-2-2"/><path class="ac" d="M12 9.2l-8 5.6a1 1 0 0 0 .6 1.8h14.8a1 1 0 0 0 .6-1.8z"/><path d="M12 9.2l-8 5.6a1 1 0 0 0 .6 1.8h14.8a1 1 0 0 0 .6-1.8z"/>',
  burger: '<path class="fl" d="M4.8 11a7.2 4.8 0 0 1 14.4 0z"/><path class="sf" d="M9 8.2h.01M12 7.4h.01M15 8.2h.01"/><path d="M4.4 13.6q1.9 1.4 3.8 0t3.8 0 3.8 0 3.8 0"/><path class="ac" d="M5.2 16.4h13.6a1.6 1.6 0 0 1-1.6 1.8H6.8a1.6 1.6 0 0 1-1.6-1.8z"/><path d="M5.2 16.4h13.6a1.6 1.6 0 0 1-1.6 1.8H6.8a1.6 1.6 0 0 1-1.6-1.8z"/>',
  coffee: '<path class="ac" d="M5.4 9h10.4v5.6a4.6 4.6 0 0 1-4.6 4.6H10a4.6 4.6 0 0 1-4.6-4.6z"/><path d="M5.4 9h10.4v5.6a4.6 4.6 0 0 1-4.6 4.6H10a4.6 4.6 0 0 1-4.6-4.6z"/><path d="M15.8 10.4h1.5a2.1 2.1 0 0 1 0 4.2h-1.7"/><path class="sf" d="M8.4 3.6q-.9 1.2 0 2.4M11.4 3.2q-.9 1.4 0 2.8"/>',
  dumbbell: '<path d="M8.2 12h7.6"/><rect class="fl" x="4.6" y="7.6" width="3.6" height="8.8" rx="1.3"/><rect class="fl" x="15.8" y="7.6" width="3.6" height="8.8" rx="1.3"/><path d="M2.8 10.2v3.6M21.2 10.2v3.6"/>',
  // telefonia: barras de sinal com ondas
  signal: '<rect class="fl" x="4.4" y="14.6" width="2.8" height="4.6" rx=".9"/><rect class="fl" x="8.8" y="11.6" width="2.8" height="7.6" rx=".9"/><rect class="fl" x="13.2" y="8.6" width="2.8" height="10.6" rx=".9"/><rect class="ac" x="17.6" y="5.6" width="2.8" height="13.6" rx=".9"/><rect x="17.6" y="5.6" width="2.8" height="13.6" rx=".9"/>',
  house: '<path class="ac" d="M6.4 10v8.8h11.2V10L12 5.4z"/><path d="M4.4 11.4L12 5l7.6 6.4"/><path d="M6.4 10v8.8h11.2V10"/><path class="fl" d="M10.2 18.8v-4a1.8 1.8 0 0 1 3.6 0v4z"/>',
  bed: '<path d="M3.6 18.2V8.4M3.6 14.6h16.8v3.6M20.4 14.6v-2.4a2.6 2.6 0 0 0-2.6-2.6h-7.4v5"/><circle class="fl" cx="7" cy="11.8" r="1.9"/><path class="sf" d="M15 4.6h3l-3 3h3"/>',
  pill: '<g transform="rotate(-40 12 12)"><rect class="ac" x="4.4" y="8.6" width="15.2" height="6.8" rx="3.4"/><rect x="4.4" y="8.6" width="15.2" height="6.8" rx="3.4"/><path class="fl" d="M12 8.6H7.8a3.4 3.4 0 0 0 0 6.8H12z"/><path class="sf" d="M14.2 10.4h2.6"/></g>',
  paw: '<ellipse class="fl" cx="12" cy="15.6" rx="4" ry="3.3"/><ellipse class="fl" cx="6.8" cy="11" rx="1.6" ry="1.9"/><ellipse class="fl" cx="9.9" cy="7.4" rx="1.6" ry="1.9"/><ellipse class="fl" cx="14.1" cy="7.4" rx="1.6" ry="1.9"/><ellipse class="fl" cx="17.2" cy="11" rx="1.6" ry="1.9"/>',
  plane: '<path class="ac" d="M20.2 4L13.4 19.6l-2.8-6.6-6.6-2.8z"/><path d="M20.2 4L13.4 19.6l-2.8-6.6-6.6-2.8z"/><path d="M10.6 13L20.2 4"/><path class="sf" d="M3.6 17.4l2.6-2.6M5.4 20.2l2-2"/>',
  fuel: '<path class="ac" d="M5.4 19.4V6.2a1.8 1.8 0 0 1 1.8-1.8h5.6a1.8 1.8 0 0 1 1.8 1.8v13.2z"/><path d="M5.4 19.4V6.2a1.8 1.8 0 0 1 1.8-1.8h5.6a1.8 1.8 0 0 1 1.8 1.8v13.2M4.2 19.4h11.6M14.6 10.4h1.6a1.4 1.4 0 0 1 1.4 1.4v4.4a1.2 1.2 0 0 0 2.4 0V9.4l-2.2-2.2"/><rect class="fl" x="7.4" y="6.6" width="5" height="3.8" rx=".7"/>',
  card: '<rect class="ac" x="3.4" y="6.2" width="17.2" height="11.6" rx="2.6"/><rect x="3.4" y="6.2" width="17.2" height="11.6" rx="2.6"/><path d="M3.4 10.2h17.2"/><rect class="fl" x="6.2" y="13.2" width="4.6" height="2.1" rx=".7"/><path class="sf" d="M14 14.2h3.4"/>',
  ticket: '<path class="ac" d="M4.2 8.2a1.6 1.6 0 0 1 1.6-1.6h12.4a1.6 1.6 0 0 1 1.6 1.6v1.6a2.2 2.2 0 0 0 0 4.4v1.6a1.6 1.6 0 0 1-1.6 1.6H5.8a1.6 1.6 0 0 1-1.6-1.6v-1.6a2.2 2.2 0 0 0 0-4.4z"/><path d="M4.2 8.2a1.6 1.6 0 0 1 1.6-1.6h12.4a1.6 1.6 0 0 1 1.6 1.6v1.6a2.2 2.2 0 0 0 0 4.4v1.6a1.6 1.6 0 0 1-1.6 1.6H5.8a1.6 1.6 0 0 1-1.6-1.6v-1.6a2.2 2.2 0 0 0 0-4.4z"/><path class="sf" d="M14 6.6v10.8" stroke-dasharray="1.6 1.6"/><path class="fl" d="M9.2 10l.6 1.3 1.4.2-1 1 .2 1.4-1.2-.7-1.3.7.3-1.4-1-1 1.4-.2z"/>',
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
