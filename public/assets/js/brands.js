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
  // internet: três arcos e um ponto
  wifi: '<path d="M3.6 9.4a12 12 0 0 1 16.8 0"/><path d="M6.6 12.6a7.6 7.6 0 0 1 10.8 0"/><path class="ac" d="M9.4 15.6a3.6 3.6 0 0 1 5.2 0"/><circle class="fl" cx="12" cy="18.6" r="1.4"/>',
  house: '<path class="ac" d="M6.4 10v8.8h11.2V10L12 5.4z"/><path d="M4.4 11.4L12 5l7.6 6.4"/><path d="M6.4 10v8.8h11.2V10"/><path class="fl" d="M10.2 18.8v-4a1.8 1.8 0 0 1 3.6 0v4z"/>',
  bed: '<path d="M3.6 18.2V8.4M3.6 14.6h16.8v3.6M20.4 14.6v-2.4a2.6 2.6 0 0 0-2.6-2.6h-7.4v5"/><circle class="fl" cx="7" cy="11.8" r="1.9"/><path class="sf" d="M15 4.6h3l-3 3h3"/>',
  pill: '<g transform="rotate(-40 12 12)"><rect class="ac" x="4.4" y="8.6" width="15.2" height="6.8" rx="3.4"/><rect x="4.4" y="8.6" width="15.2" height="6.8" rx="3.4"/><path class="fl" d="M12 8.6H7.8a3.4 3.4 0 0 0 0 6.8H12z"/><path class="sf" d="M14.2 10.4h2.6"/></g>',
  paw: '<ellipse class="fl" cx="12" cy="15.6" rx="4" ry="3.3"/><ellipse class="fl" cx="6.8" cy="11" rx="1.6" ry="1.9"/><ellipse class="fl" cx="9.9" cy="7.4" rx="1.6" ry="1.9"/><ellipse class="fl" cx="14.1" cy="7.4" rx="1.6" ry="1.9"/><ellipse class="fl" cx="17.2" cy="11" rx="1.6" ry="1.9"/>',
  plane: '<path class="ac" d="M20.2 4L13.4 19.6l-2.8-6.6-6.6-2.8z"/><path d="M20.2 4L13.4 19.6l-2.8-6.6-6.6-2.8z"/><path d="M10.6 13L20.2 4"/><path class="sf" d="M3.6 17.4l2.6-2.6M5.4 20.2l2-2"/>',
  fuel: '<path class="ac" d="M5.4 19.4V6.2a1.8 1.8 0 0 1 1.8-1.8h5.6a1.8 1.8 0 0 1 1.8 1.8v13.2z"/><path d="M5.4 19.4V6.2a1.8 1.8 0 0 1 1.8-1.8h5.6a1.8 1.8 0 0 1 1.8 1.8v13.2M4.2 19.4h11.6M14.6 10.4h1.6a1.4 1.4 0 0 1 1.4 1.4v4.4a1.2 1.2 0 0 0 2.4 0V9.4l-2.2-2.2"/><rect class="fl" x="7.4" y="6.6" width="5" height="3.8" rx=".7"/>',
  card: '<rect class="ac" x="3.4" y="6.2" width="17.2" height="11.6" rx="2.6"/><rect x="3.4" y="6.2" width="17.2" height="11.6" rx="2.6"/><path d="M3.4 10.2h17.2"/><rect class="fl" x="6.2" y="13.2" width="4.6" height="2.1" rx=".7"/><path class="sf" d="M14 14.2h3.4"/>',
  ticket: '<path class="ac" d="M4.2 8.2a1.6 1.6 0 0 1 1.6-1.6h12.4a1.6 1.6 0 0 1 1.6 1.6v1.6a2.2 2.2 0 0 0 0 4.4v1.6a1.6 1.6 0 0 1-1.6 1.6H5.8a1.6 1.6 0 0 1-1.6-1.6v-1.6a2.2 2.2 0 0 0 0-4.4z"/><path d="M4.2 8.2a1.6 1.6 0 0 1 1.6-1.6h12.4a1.6 1.6 0 0 1 1.6 1.6v1.6a2.2 2.2 0 0 0 0 4.4v1.6a1.6 1.6 0 0 1-1.6 1.6H5.8a1.6 1.6 0 0 1-1.6-1.6v-1.6a2.2 2.2 0 0 0 0-4.4z"/><path class="sf" d="M14 6.6v10.8" stroke-dasharray="1.6 1.6"/><path class="fl" d="M9.2 10l.6 1.3 1.4.2-1 1 .2 1.4-1.2-.7-1.3.7.3-1.4-1-1 1.4-.2z"/>',
  // novos desenhos (para mais marcas e para os ícones automáticos)
  cart: '<path class="ac" d="M6.2 7.4h13.4l-1.6 6.8a1.6 1.6 0 0 1-1.6 1.2H8.6a1.6 1.6 0 0 1-1.6-1.3z"/><path d="M3.6 4.6h2.2l2.4 10.6a1.6 1.6 0 0 0 1.6 1.2h7.4a1.6 1.6 0 0 0 1.6-1.2l1.6-6.8H6.4"/><circle class="fl" cx="9.8" cy="19.4" r="1.4"/><circle class="fl" cx="16.6" cy="19.4" r="1.4"/>',
  bank: '<path class="ac" d="M4 9.2L12 4.6l8 4.6z"/><path d="M4 9.2L12 4.6l8 4.6zM4.6 19.4h14.8M6.6 11.4v6M10.2 11.4v6M13.8 11.4v6M17.4 11.4v6"/>',
  bolt: '<path class="ac" d="M13.4 3.6L5.8 13.4h5.4l-1 7 7.6-9.8h-5.4z"/><path d="M13.4 3.6L5.8 13.4h5.4l-1 7 7.6-9.8h-5.4z"/>',
  drop: '<path class="ac" d="M12 3.8c3.6 4.2 5.6 7.4 5.6 10.2a5.6 5.6 0 0 1-11.2 0c0-2.8 2-6 5.6-10.2z"/><path d="M12 3.8c3.6 4.2 5.6 7.4 5.6 10.2a5.6 5.6 0 0 1-11.2 0c0-2.8 2-6 5.6-10.2z"/><path class="sf" d="M9.4 14.2a2.8 2.8 0 0 0 2.4 2.6"/>',
  flame: '<path class="ac" d="M12 20.2a6 6 0 0 1-6-6c0-3.4 2.4-5 3.4-8 1.8 1.4 2.4 3.2 2.4 4.6 1-.8 1.6-2 1.8-3.2 2.4 2 4.4 4.4 4.4 6.6a6 6 0 0 1-6 6z"/><path d="M12 20.2a6 6 0 0 1-6-6c0-3.4 2.4-5 3.4-8 1.8 1.4 2.4 3.2 2.4 4.6 1-.8 1.6-2 1.8-3.2 2.4 2 4.4 4.4 4.4 6.6a6 6 0 0 1-6 6z"/>',
  phone: '<rect class="ac" x="6.8" y="3.4" width="10.4" height="17.2" rx="2.6"/><rect x="6.8" y="3.4" width="10.4" height="17.2" rx="2.6"/><path d="M10.6 17.6h2.8"/><path class="sf" d="M10.4 6h3.2"/>',
  camera: '<rect class="ac" x="3.6" y="6.8" width="16.8" height="12" rx="3"/><rect x="3.6" y="6.8" width="16.8" height="12" rx="3"/><path d="M8.6 6.8l1.4-2.2h4l1.4 2.2"/><circle cx="12" cy="12.8" r="3.2"/><circle class="fl" cx="17.2" cy="9.6" r=".9"/>',
  heart: '<path class="ac" d="M12 19.4s-7.6-4.4-7.6-9.6a4.2 4.2 0 0 1 7.6-2.4 4.2 4.2 0 0 1 7.6 2.4c0 5.2-7.6 9.6-7.6 9.6z"/><path d="M12 19.4s-7.6-4.4-7.6-9.6a4.2 4.2 0 0 1 7.6-2.4 4.2 4.2 0 0 1 7.6 2.4c0 5.2-7.6 9.6-7.6 9.6z"/>',
  pizza: '<path class="ac" d="M4.2 7.2a15 15 0 0 1 15.6 0L12 20.4z"/><path d="M4.2 7.2a15 15 0 0 1 15.6 0L12 20.4z"/><path d="M5.6 9.6a12.6 12.6 0 0 1 12.8 0"/><circle class="fl" cx="10" cy="12.4" r="1.1"/><circle class="fl" cx="13.6" cy="11.6" r="1"/><circle class="fl" cx="12" cy="15.4" r=".9"/>',
  bread: '<path class="ac" d="M5 11.4a3.6 3.6 0 0 1 1-6.8h12a3.6 3.6 0 0 1 1 6.8v7a1.4 1.4 0 0 1-1.4 1.4H6.4A1.4 1.4 0 0 1 5 18.4z"/><path d="M5 11.4a3.6 3.6 0 0 1 1-6.8h12a3.6 3.6 0 0 1 1 6.8v7a1.4 1.4 0 0 1-1.4 1.4H6.4A1.4 1.4 0 0 1 5 18.4z"/><path class="sf" d="M9.4 9.6l-1.2 2M13 9.6l-1.2 2M16.4 9.6l-1.2 2"/>',
  beauty: '<rect class="ac" x="8.4" y="11.6" width="7.2" height="8.8" rx="1.6"/><rect x="8.4" y="11.6" width="7.2" height="8.8" rx="1.6"/><path d="M9.8 11.6V8.4l4.4-4.2v7.4"/><path class="sf" d="M10.6 15h2.8"/>',
  book: '<path class="ac" d="M4.4 5.6c2.6-.8 5.2-.6 7.6 1v13c-2.4-1.6-5-1.8-7.6-1z"/><path d="M4.4 5.6c2.6-.8 5.2-.6 7.6 1v13c-2.4-1.6-5-1.8-7.6-1zM19.6 5.6c-2.6-.8-5.2-.6-7.6 1v13c2.4-1.6 5-1.8 7.6-1z"/>',
  wrench: '<path class="ac" d="M14.6 3.8a4.6 4.6 0 0 0-4.2 6.4L4.6 16a2 2 0 0 0 2.8 2.8l5.8-5.8a4.6 4.6 0 0 0 6.4-4.2l-2.8 2.8-2.6-.6-.6-2.6z"/><path d="M14.6 3.8a4.6 4.6 0 0 0-4.2 6.4L4.6 16a2 2 0 0 0 2.8 2.8l5.8-5.8a4.6 4.6 0 0 0 6.4-4.2l-2.8 2.8-2.6-.6-.6-2.6z"/>',
  pin: '<path class="ac" d="M12 20.6s-6.2-5.8-6.2-10.6a6.2 6.2 0 0 1 12.4 0c0 4.8-6.2 10.6-6.2 10.6z"/><path d="M12 20.6s-6.2-5.8-6.2-10.6a6.2 6.2 0 0 1 12.4 0c0 4.8-6.2 10.6-6.2 10.6z"/><circle class="fl" cx="12" cy="10" r="2.3"/>',
  parking: '<rect class="ac" x="4.4" y="4.4" width="15.2" height="15.2" rx="3.4"/><rect x="4.4" y="4.4" width="15.2" height="15.2" rx="3.4"/><path d="M10 16.4V7.8h2.8a2.6 2.6 0 0 1 0 5.2H10"/>',
  ball: '<circle class="ac" cx="12" cy="12" r="7.8"/><circle cx="12" cy="12" r="7.8"/><path class="fl" d="M12 8.6l3 2.2-1.1 3.6h-3.8L9 10.8z"/><path class="sf" d="M12 4.2v4.4M15 10.8l4.2-1.4M13.9 14.4l2.6 3.6M10.1 14.4l-2.6 3.6M9 10.8L4.8 9.4"/>',
  gift: '<rect class="ac" x="4.6" y="9.6" width="14.8" height="10" rx="1.6"/><rect x="4.6" y="9.6" width="14.8" height="10" rx="1.6"/><path d="M3.8 9.6h16.4M12 9.6v10M12 9.6c-1.6-3.8-5.4-4.2-5.4-1.8 0 1.4 2.6 1.8 5.4 1.8zM12 9.6c1.6-3.8 5.4-4.2 5.4-1.8 0 1.4-2.6 1.8-5.4 1.8z"/>',
  shield: '<path class="ac" d="M12 3.8l7 2.6v5.2c0 4.4-3 7.4-7 8.6-4-1.2-7-4.2-7-8.6V6.4z"/><path d="M12 3.8l7 2.6v5.2c0 4.4-3 7.4-7 8.6-4-1.2-7-4.2-7-8.6V6.4z"/><path d="M9 12l2.2 2.2L15.4 10"/>',
  chat: '<path class="ac" d="M12 4.6c4.4 0 8 3 8 6.8s-3.6 6.8-8 6.8c-.9 0-1.8-.1-2.6-.4L5 19.4l1-3.6c-1.2-1.2-2-2.7-2-4.4 0-3.8 3.6-6.8 8-6.8z"/><path d="M12 4.6c4.4 0 8 3 8 6.8s-3.6 6.8-8 6.8c-.9 0-1.8-.1-2.6-.4L5 19.4l1-3.6c-1.2-1.2-2-2.7-2-4.4 0-3.8 3.6-6.8 8-6.8z"/>',
  tooth: '<path class="ac" d="M8 4.6c1.6 0 2.4.8 4 .8s2.4-.8 4-.8c2.4 0 3.6 2 3.4 4.4-.2 2.6-1.4 3.6-1.8 6-.4 2.4-.8 5-2.4 5-1.4 0-1.6-4.2-3.2-4.2S10.2 20 8.8 20c-1.6 0-2-2.6-2.4-5-.4-2.4-1.6-3.4-1.8-6C4.4 6.6 5.6 4.6 8 4.6z"/><path d="M8 4.6c1.6 0 2.4.8 4 .8s2.4-.8 4-.8c2.4 0 3.6 2 3.4 4.4-.2 2.6-1.4 3.6-1.8 6-.4 2.4-.8 5-2.4 5-1.4 0-1.6-4.2-3.2-4.2S10.2 20 8.8 20c-1.6 0-2-2.6-2.4-5-.4-2.4-1.6-3.4-1.8-6C4.4 6.6 5.6 4.6 8 4.6z"/>',
  scissors: '<circle cx="6.6" cy="17" r="2.6"/><circle cx="6.6" cy="7" r="2.6"/><path d="M8.6 8.6L19.6 17M8.6 15.4L19.6 7"/>',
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
  ['HBO Max', ['max', 'hbomax', 'hbo'], '#2b1fd6', '#fff', 'tv'],
  ['Globoplay', ['globoplay'], '#ff2e4c', '#fff', 'playCircle'],
  ['YouTube', ['youtube', 'youtubepremium'], '#ff0033', '#fff', 'tv'],
  ['Paramount+', ['paramount', 'paramountplus'], '#0064ff', '#fff', 'star'],
  ['Apple TV+', ['appletv', 'appletvplus'], '#1d1d1f', '#fff', 'tv'],
  ['Crunchyroll', ['crunchyroll'], '#ff640a', '#fff', 'tv'],
  ['Telecine', ['telecine'], '#e3051b', '#fff', 'film'],
  ['Twitch', ['twitch'], '#9146ff', '#fff', 'tv'],
  ['Audible', ['audible'], '#f8991d', '#141414', 'headphones'],
  ['iCloud', ['icloud', 'icloudplus', 'apple', 'applecom', 'appleone', 'itunes', 'appstore'], '#e9eef5', '#2f7cf6', 'cloud'],
  ['Google One', ['googleone', 'googlestorage'], '#4285f4', '#fff', 'cloud'],
  ['Google', ['google', 'googleplay', 'googleaipro', 'googleai', 'googlepay', 'googleworkspace'], '#4285f4', '#fff', 'star'],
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
  ['Jaé', ['jae', 'cartaojae', 'bilhetejae', 'recargajae', 'jaetransporte', 'jaerecarga', 'cdbbilhetedigital', 'bilhetedigital'], '#ffffff', '#111111', 'card'],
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
  ['Claro', ['claro', 'clarofibra', 'claronet', 'clarocontrole', 'contaclaro', 'internet', 'wifi', 'contadeinternet'], '#da291c', '#fff', 'wifi'],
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
  ['Sympla', ['sympla'], '#3d3ad5', '#fff', 'ticket'],
  ['Ingresso.com', ['ingressocom', 'ingressocombr', 'ingressocomingressos'], '#1a1a1a', '#ffd400', 'ticket'],
  ['Cinemark', ['cinemark', 'kinoplex', 'cinepolis', 'uci'], '#d2102c', '#fff', 'film'],
  // redes, apps e lojas online
  ['TikTok Shop', ['tiktokshop', 'tiktokloja'], '#111111', '#fff', 'shopBag'],
  ['TikTok', ['tiktok', 'tiktokcoins'], '#111111', '#fff', 'note'],
  ['Kwai', ['kwai'], '#ff7e00', '#fff', 'playCircle'],
  ['Instagram', ['instagram', 'meta', 'facebook', 'metaads', 'facebookads'], '#d62976', '#fff', 'camera'],
  ['WhatsApp', ['whatsapp', 'whatsappbusiness'], '#25d366', '#fff', 'chat'],
  ['Discord', ['discord', 'discordnitro'], '#5865f2', '#fff', 'chat'],
  ['Tinder', ['tinder', 'tindergold', 'tinderplus'], '#fd5068', '#fff', 'heart'],
  ['Bumble', ['bumble'], '#ffc629', '#141414', 'heart'],
  ['LinkedIn', ['linkedin', 'linkedinpremium'], '#0a66c2', '#fff', 'chat'],
  ['Notion', ['notion'], '#f7f6f3', '#191919', 'book'],
  ['Strava', ['strava'], '#fc4c02', '#fff', 'pin'],
  ['Headspace', ['headspace'], '#f47d31', '#fff', 'heart'],
  ['Americanas', ['americanas', 'lojasamericanas'], '#ed0030', '#fff', 'shopBag'],
  ['Casa & Lazer', ['casalazer', 'casaelazer', 'lojacasalazer', 'lojacasaelazer'], '#0006a4', '#ef2d4a', 'shopBag'],
  ['Casas Bahia', ['casasbahia'], '#0033c6', '#fff', 'shopBag'],
  ['KaBuM!', ['kabum'], '#ff6500', '#fff', 'gamepad'],
  ['Netshoes', ['netshoes'], '#5b2c83', '#fff', 'ball'],
  ['Centauro', ['centauro'], '#e30613', '#fff', 'ball'],
  ['Decathlon', ['decathlon'], '#0082c3', '#fff', 'ball'],
  ['Renner', ['renner', 'lojasrenner'], '#d0021b', '#fff', 'hanger'],
  ['C&A', ['cea', 'ca', 'cyamoda'], '#0f3d8c', '#fff', 'hanger'],
  ['Riachuelo', ['riachuelo'], '#111111', '#fff', 'hanger'],
  ['Zara', ['zara'], '#111111', '#fff', 'hanger'],
  ['Leroy Merlin', ['leroymerlin', 'leroy'], '#78be20', '#fff', 'wrench'],
  ['O Boticário', ['oboticario', 'boticario'], '#0b5f46', '#fff', 'beauty'],
  ['Natura', ['natura'], '#f28c00', '#fff', 'beauty'],
  ['Sephora', ['sephora'], '#111111', '#fff', 'beauty'],
  ['Cacau Show', ['cacaushow'], '#4a2a1a', '#f6d7a7', 'gift'],
  ['Kopenhagen', ['kopenhagen'], '#5b3a29', '#f2d4a0', 'gift'],
  // mercados
  ['Assaí', ['assai', 'assaiatacadista'], '#e3001b', '#fff', 'cart'],
  ['Atacadão', ['atacadao'], '#f39200', '#fff', 'cart'],
  ['Carrefour', ['carrefour'], '#0e4a9f', '#fff', 'cart'],
  ['Pão de Açúcar', ['paodeacucar', 'gpa'], '#00843d', '#fff', 'cart'],
  ['Supermarket', ['supermarket'], '#e3051b', '#fff', 'cart'],
  ['Guanabara', ['guanabara'], '#00539f', '#fff', 'cart'],
  ['Prezunic', ['prezunic'], '#e2001a', '#fff', 'cart'],
  ['Mundial', ['mundial'], '#f39200', '#fff', 'cart'],
  ['Zona Sul', ['zonasul'], '#00703c', '#fff', 'cart'],
  ['Hortifruti', ['hortifruti', 'obahortifruti'], '#3aaa35', '#fff', 'cart'],
  ['Easy Market', ['easymarket', 'mercadinhodopredio', 'mercadinhopredio', 'mercadodopredio'], '#00a37e', '#fff', 'cart'],
  ['Amigão', ['amigao', 'oamigao', 'supermercadoamigao', 'supermercadosamigao'], '#fff00f', '#e53030', 'cart'],
  ['Rede Carioca', ['redecarioca', 'redecariocademercados', 'cariocademercados', 'mercadinhodapraca'], '#e2231a', '#fff', 'cart'],
  ["Sam's Club", ['samsclub'], '#0067a0', '#fff', 'cart'],
  // comida
  ['Subway', ['subway'], '#008c15', '#ffc600', 'bread'],
  ['KFC', ['kfc'], '#e4002b', '#fff', 'burger'],
  ["Habib's", ['habibs'], '#e30613', '#ffd400', 'burger'],
  ["Bob's", ['bobs'], '#e2001a', '#fff', 'burger'],
  ['Giraffas', ['giraffas'], '#f39200', '#fff', 'burger'],
  ['Outback', ['outback', 'outbacksteakhouse'], '#5c2a1d', '#f2c14e', 'burger'],
  ['H23 SteakHouse', ['h23', 'h23steakhouse', 'h23steak', 'h23steakhousebar'], '#0a0a0a', '#c4161c', 'flame'],
  ['Madero', ['madero'], '#8b1a1a', '#fff', 'burger'],
  ['Pizza Hut', ['pizzahut'], '#ee3a43', '#fff', 'pizza'],
  ["Domino's", ['dominos', 'dominospizza'], '#006491', '#fff', 'pizza'],
  ['Spoleto', ['spoleto'], '#00873e', '#fff', 'bag'],
  ['China in Box', ['chinainbox'], '#d71920', '#fff', 'bag'],
  // farmácias
  ['Drogaria São Paulo', ['drogariasaopaulo', 'dsp'], '#e30613', '#fff', 'pill'],
  ['Drogarias Pacheco', ['drogariaspacheco', 'pacheco'], '#00559f', '#fff', 'pill'],
  ['Panvel', ['panvel'], '#004a98', '#fff', 'pill'],
  ['Ultrafarma', ['ultrafarma'], '#ed1c24', '#fff', 'pill'],
  ['Venancio', ['venancio', 'drogariavenancio'], '#e3001b', '#fff', 'pill'],
  ['City Farma', ['cityfarma', 'drogariacityfarma', 'farmaciacityfarma'], '#0a8f4e', '#fff', 'pill'],
  ['Petlove', ['petlove'], '#7b2cbf', '#fff', 'paw'],
  // bancos e pagamentos
  ['Mercado Pago', ['mercadopago'], '#00b1ea', '#fff', 'card'],
  ['PicPay', ['picpay'], '#21c25e', '#fff', 'card'],
  ['Inter', ['bancointer', 'inter'], '#ff7a00', '#fff', 'bank'],
  ['C6 Bank', ['c6bank', 'c6'], '#242424', '#fff', 'bank'],
  ['Itaú', ['itau', 'itauunibanco'], '#ec7000', '#003399', 'bank'],
  ['Bradesco', ['bradesco'], '#cc092f', '#fff', 'bank'],
  ['Santander', ['santander'], '#ec0000', '#fff', 'bank'],
  ['Caixa', ['caixa', 'caixaeconomica'], '#005ca9', '#f39200', 'bank'],
  ['Banco do Brasil', ['bancodobrasil', 'bb'], '#fcfc30', '#003da5', 'bank'],
  ['Banco BMG', ['bancobmg', 'bmg', 'bmgcard', 'bmgconsignado'], '#f47920', '#fff', 'bank'],
  ['Facio', ['facio', 'faciocredito'], '#5b2be0', '#fff', 'bank'],
  ['Banco Pan', ['bancopan', 'pan', 'panamericano'], '#00a0df', '#fff', 'bank'],
  ['Banco BV', ['bancobv', 'bvfinanceira', 'bv', 'bancovotorantim'], '#1c4fd8', '#fff', 'bank'],
  ['Crefisa', ['crefisa'], '#0057a8', '#fff', 'bank'],
  ['Creditas', ['creditas'], '#3c3ce0', '#fff', 'bank'],
  ['Banco Mercantil', ['bancomercantil', 'mercantil', 'mercantildobrasil'], '#003a70', '#fff', 'bank'],
  ['Daycoval', ['daycoval', 'bancodaycoval'], '#00205b', '#fff', 'bank'],
  ['Sicredi', ['sicredi'], '#3fa110', '#fff', 'bank'],
  ['Sicoob', ['sicoob'], '#003641', '#c9d200', 'bank'],
  ['Banrisul', ['banrisul'], '#0062a8', '#fff', 'bank'],
  ['Safra', ['safra', 'bancosafra'], '#002855', '#c8a24a', 'bank'],
  ['Agibank', ['agibank', 'agiplan'], '#00b2e3', '#fff', 'bank'],
  ['Banco Original', ['bancooriginal'], '#00a651', '#fff', 'bank'],
  ['Neon', ['neon', 'banconeon'], '#00c2ff', '#fff', 'bank'],
  ['Will Bank', ['willbank', 'will'], '#ffd500', '#1c1c1c', 'bank'],
  ['Next', ['banconext', 'nextbank', 'nextbradesco'], '#00e68a', '#1c1c1c', 'bank'],
  ['Cetelem', ['cetelem', 'bancocetelem'], '#00965e', '#fff', 'bank'],
  ['Paraná Banco', ['paranabanco'], '#004b8d', '#fff', 'bank'],
  ['BRB', ['brb', 'bancobrb', 'bancodebrasilia'], '#00519e', '#fff', 'bank'],
  ['Banco do Nordeste', ['bancodonordeste', 'bnb'], '#a6192e', '#fff', 'bank'],
  ['SuperSim', ['supersim'], '#6a3df2', '#fff', 'bank'],
  ['Simplic', ['simplic'], '#ff5a00', '#fff', 'bank'],
  ['PagBank', ['pagbank', 'pagseguro'], '#1bb99a', '#fff', 'card'],
  ['Livelo', ['livelo'], '#e5006d', '#fff', 'star'],
  ['Smiles', ['smiles'], '#f47920', '#fff', 'plane'],
  ['Hotmart', ['hotmart'], '#f04e23', '#fff', 'cap'],
  ['Udemy', ['udemy'], '#a435f0', '#fff', 'cap'],
  ['Alura', ['alura'], '#051933', '#3ce0ff', 'cap'],
  ['Faculdade do Sue', ['faculdadedosue', 'ibmr'], '#0b5d2a', '#fff', 'cap'],
  // casa e serviços
  ['Enel', ['enel'], '#0555fa', '#fff', 'bolt'],
  ['Light', ['light', 'lightrio', 'luz', 'energia', 'contadeluz', 'contaluz'], '#f7b500', '#141414', 'bolt'],
  ['Cemig', ['cemig'], '#009a4e', '#fff', 'bolt'],
  ['CPFL', ['cpfl'], '#0072bc', '#fff', 'bolt'],
  ['Neoenergia', ['neoenergia', 'coelba', 'celpe', 'cosern'], '#00a859', '#fff', 'bolt'],
  ['Sabesp', ['sabesp'], '#0072bb', '#fff', 'drop'],
  ['Cedae', ['cedae', 'aguasdorio', 'iguasa', 'aegea'], '#0070b8', '#fff', 'drop'],
  ['Comgás', ['comgas'], '#00a3e0', '#fff', 'flame'],
  ['Naturgy', ['naturgy', 'cegrio', 'ceg', 'gas', 'contadegas', 'contagas'], '#004571', '#ff8200', 'flame'],
  ['Sky', ['sky', 'skytv'], '#e10a0a', '#fff', 'tv'],
  ['Oi', ['oi', 'oifibra'], '#ffd200', '#141414', 'signal'],
  ['Localiza', ['localiza'], '#00a651', '#fff', 'car'],
  ['Movida', ['movida'], '#f58220', '#fff', 'car'],
  ['Cabify', ['cabify'], '#7145d6', '#fff', 'car'],
  ['Estapar', ['estapar', 'zulmais', 'zul'], '#003d7d', '#fff', 'parking'],
  ['Petrobras', ['petrobras', 'postopetrobras', 'br'], '#008542', '#ffcc00', 'fuel'],
  ['Hurb', ['hurb'], '#2c64e3', '#fff', 'plane'],
  ['Decolar', ['decolar'], '#4b2e83', '#fff', 'plane'],
  ['Buser', ['buser', 'clickbus'], '#e4007c', '#fff', 'ticket'],
];

// Site oficial de cada marca: o app mostra o ícone que a própria empresa publica no site dela
// (o mesmo da aba do navegador / tela inicial do celular). Sem ícone, fica o desenho próprio.
const DOMAIN = {"Claude":"claude.ai","ChatGPT":"chatgpt.com","Gemini":"gemini.google.com","Copilot":"copilot.microsoft.com","Spotify":"spotify.com","Deezer":"deezer.com","YouTube Music":"music.youtube.com","Apple Music":"music.apple.com","Amazon Music":"music.amazon.com.br","Netflix":"netflix.com","Disney+":"disneyplus.com","Prime Video":"primevideo.com","HBO Max":"max.com","Globoplay":"globoplay.globo.com","YouTube":"youtube.com","Paramount+":"paramountplus.com","Apple TV+":"tv.apple.com","Crunchyroll":"crunchyroll.com","Telecine":"telecine.com.br","Twitch":"twitch.tv","Audible":"audible.com.br","iCloud":"icloud.com","Google One":"google.com|one.google.com","Dropbox":"dropbox.com","Microsoft 365":"microsoft365.com","Canva":"canva.com","Adobe":"adobe.com","Duolingo":"duolingo.com","Kindle":"amazon.com.br","Xbox":"xbox.com","PlayStation":"playstation.com","Nintendo":"nintendo.com","Steam":"store.steampowered.com","Uber Eats":"ubereats.com","Uber":"uber.com","99Food":"99app.com","99":"99app.com","inDrive":"indrive.com","Jaé":"jae.com.br","iFood":"ifood.com.br","Rappi":"rappi.com.br","Zé Delivery":"ze.delivery","Keeta":"keeta.com","Mercado Livre":"mercadolivre.com.br","Amazon":"amazon.com.br","Shopee":"shopee.com.br","Shein":"shein.com","AliExpress":"aliexpress.com","Temu":"temu.com","Magalu":"magazineluiza.com.br","Smart Fit":"smartfit.com.br","Wellhub":"wellhub.com","TotalPass":"totalpass.com","Vivo":"vivo.com.br","Claro":"claro.com.br","TIM":"tim.com.br","Airbnb":"airbnb.com.br","Booking":"booking.com","Latam":"latamairlines.com","Gol":"voegol.com.br","Azul":"voeazul.com.br","Burger King":"burgerking.com.br","Starbucks":"starbucks.com.br","Drogasil":"drogasil.com.br","Droga Raia":"drogaraia.com.br","Pague Menos":"paguemenos.com.br","Petz":"petz.com.br","Cobasi":"cobasi.com.br","Shell":"shell.com.br","Ipiranga":"ipiranga.com.br","Nubank":"nubank.com.br","Sympla":"sympla.com.br","Cinemark":"cinemark.com.br","TikTok Shop":"tiktok.com","TikTok":"tiktok.com","Kwai":"kwai.com","Instagram":"instagram.com","WhatsApp":"whatsapp.com","Discord":"discord.com","Tinder":"tinder.com","Bumble":"bumble.com","LinkedIn":"linkedin.com","Notion":"notion.so","Strava":"strava.com","Headspace":"headspace.com","Americanas":"americanas.com.br","Casas Bahia":"casasbahia.com.br","KaBuM!":"kabum.com.br","Netshoes":"netshoes.com.br","Centauro":"centauro.com.br","Decathlon":"decathlon.com.br","Renner":"lojasrenner.com.br","C&A":"cea.com.br","Riachuelo":"riachuelo.com.br","Zara":"zara.com","Leroy Merlin":"leroymerlin.com.br","O Boticário":"boticario.com.br","Natura":"natura.com.br","Sephora":"sephora.com.br","Cacau Show":"cacaushow.com.br","Kopenhagen":"kopenhagen.com.br","Assaí":"assai.com.br","Atacadão":"atacadao.com.br","Carrefour":"carrefour.com.br","Pão de Açúcar":"paodeacucar.com","Supermarket":"supermarketrj.com.br|redesupermarket.com.br","City Farma":"cityfarma.com.br|cityfarmarj.com.br","Guanabara":"supermercadosguanabara.com.br","Prezunic":"prezunic.com.br","Mundial":"supermercadosmundial.com.br","Zona Sul":"zonasul.com.br","Hortifruti":"hortifruti.com.br","Subway":"subway.com","KFC":"kfcbrasil.com.br","Giraffas":"giraffas.com.br","Outback":"outback.com.br","Madero":"restaurantemadero.com.br","Pizza Hut":"pizzahut.com.br","Spoleto":"spoleto.com.br","China in Box":"chinainbox.com.br","Drogaria São Paulo":"drogariasaopaulo.com.br","Drogarias Pacheco":"drogariaspacheco.com.br","Panvel":"panvel.com","Ultrafarma":"ultrafarma.com.br","Venancio":"drogariavenancio.com.br","Petlove":"petlove.com.br","Mercado Pago":"mercadopago.com.br","PicPay":"picpay.com","Inter":"bancointer.com.br","C6 Bank":"c6bank.com.br","Itaú":"itau.com.br","Bradesco":"bradesco.com.br","Santander":"santander.com.br","Caixa":"caixa.gov.br","Banco do Brasil":"bb.com.br","PagBank":"pagbank.com.br","Livelo":"livelo.com.br","Smiles":"smiles.com.br","Hotmart":"hotmart.com","Udemy":"udemy.com","Alura":"alura.com.br","Enel":"enel.com.br","Light":"light.com.br","Cemig":"cemig.com.br","CPFL":"cpfl.com.br","Neoenergia":"neoenergia.com","Sabesp":"sabesp.com.br","Cedae":"cedae.com.br","Comgás":"comgas.com.br","Naturgy":"naturgy.com.br","Sky":"sky.com.br","Oi":"oi.com.br","Localiza":"localiza.com","Movida":"movida.com.br","Cabify":"cabify.com","Estapar":"estapar.com.br","Petrobras":"petrobras.com.br","Hurb":"hurb.com","Decolar":"decolar.com","Buser":"buser.com.br","McDonald's":"mcdonalds.com.br","Habib's":"habibs.com.br","Bob's":"bobs.com.br","Domino's":"dominos.com.br","Sam's Club":"samsclub.com.br","Google":"google.com","Banco BMG":"bancobmg.com.br","Facio":"facio.com.br","Banco Pan":"bancopan.com.br","Banco BV":"bv.com.br","Crefisa":"crefisa.com.br","Creditas":"creditas.com","Banco Mercantil":"mercantil.com.br","Daycoval":"daycoval.com.br","Sicredi":"sicredi.com.br","Sicoob":"sicoob.com.br","Banrisul":"banrisul.com.br","Safra":"safra.com.br","Agibank":"agibank.com.br","Banco Original":"original.com.br","Neon":"neon.com.br","Will Bank":"willbank.com.br","Next":"next.me","Cetelem":"cetelem.com.br","Paraná Banco":"paranabanco.com.br","BRB":"brb.com.br","Banco do Nordeste":"bnb.gov.br","SuperSim":"supersim.com.br","Simplic":"simplic.com.br","Ingresso.com":"ingresso.com"};
// Logos guardados no próprio app (imagem enviada por vocês), para lojas sem site com ícone.
const LOCAL_LOGO = { 'City Farma': '/assets/logos/cityfarma.png', 'H23 SteakHouse': '/assets/logos/h23-steakhouse.png', 'Rede Carioca': '/assets/logos/rede-carioca.png', 'Easy Market': '/assets/logos/easy-market.png', 'Amigão': '/assets/logos/amigao.png', 'Casa & Lazer': '/assets/logos/casa-e-lazer.png', 'Americanas': '/assets/logos/americanas.png', 'Jaé': '/assets/logos/jae.png', 'Mercado Livre': '/assets/logos/mercado-livre.png', 'HBO Max': '/assets/logos/hbo-max.png', 'Vivo': '/assets/logos/vivo.png', 'Claro': '/assets/logos/claro.png', 'Light': '/assets/logos/light.png', 'Naturgy': '/assets/logos/naturgy.png', 'Faculdade do Sue': '/assets/logos/ibmr.png' };
// Aviso curto que aparece junto do nome (para lembrar quem é quem).
export const BRAND_NOTE = { 'Easy Market': '🏢 mercadinho do prédio' };
const BRANDS = LIST.map(([name, alias, bg, fg, motif]) => ({ name, alias, bg, fg, motif, domain: (DOMAIN[name] || '').split('|')[0] || null, logo: LOCAL_LOGO[name] || null }));
const BY_ALIAS = [];
for (const b of BRANDS) for (const a of b.alias) BY_ALIAS.push([a, b]);
BY_ALIAS.sort((x, y) => y[0].length - x[0].length);

// apelidos curtos ou palavras comuns ("ao vivo", "blusa azul"): só valem como nome inteiro ou 1ª palavra
const LEAD_SKIP = new Set(['emprestimo', 'emprestimos', 'consignado', 'financiamento', 'credito', 'banco', 'parcela', 'pix', 'pagamento', 'pgto']);
const AMBIG = new Set(['vivo', 'azul', 'gol', 'max', 'tim', 'claro', 'prime', 'apple', 'google', 'raia', 'uci', 'bk', '99', 'shell', 'hbo', 'uber', 'steam', 'office', 'disney', 'amazon', 'inter', 'light', 'oi', 'sky', 'br', 'ca', 'cea', 'c6', 'bb', 'meta', 'natura', 'mundial', 'zona', 'zul', 'dsp', 'caixa', 'pacheco', 'gpa', 'ceg']);
// palavras comuns demais: só valem quando o texto inteiro é exatamente o apelido
const STRICT = new Set(['internet', 'wifi', 'luz', 'energia', 'gas']);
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
    // "Empréstimo Caixa", "Consignado Inter": a marca vem depois da palavra genérica
    const lead = words.find((w) => !LEAD_SKIP.has(w)) || words[0];
    const rest = words.length > 1 && LEAD_SKIP.has(words[0]) ? words.slice(1).join('') : '';
    if (rest) cands.push(rest);
    for (const [a, b] of BY_ALIAS) {
      const hit = STRICT.has(a) ? whole === a : AMBIG.has(a) ? (whole === a || words[0] === a || lead === a || (a.length >= 5 && whole.startsWith(a))) : (cands.includes(a) || (a.length >= 5 && (whole.startsWith(a) || (rest && rest.startsWith(a)))));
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
  const art = b.mono
    ? `<text x="12" y="12" dy=".36em" text-anchor="middle" class="mono${b.mono.length > 2 ? ' three' : b.mono.length > 1 ? ' two' : ''}">${escText(b.mono)}</text>`
    : MOTIF[b.motif] || MOTIF.star;
  const name = escText(b.name);
  let src = b.logo || (b.domain ? `/api/logo/${encodeURIComponent(b.domain)}` : '');
  // logo que já carregou antes aparece direto, com o encaixe lembrado (sem o desenho piscar antes)
  const k = src ? logoMemo(src) : null;
  if (k === 'x') src = '';
  const logo = src && logosOn() ? `<img class="bi-logo" src="${src}" alt="" decoding="async"${k ? '' : ' loading="lazy"'}>` : '';
  const padded = k === 'pad' || k === 'padb';
  const ready = logo && k ? ` logo-ok now${padded ? ' logo-pad' : ''}` : '';
  const bgk = logo && k && k !== 'pad' ? `;--logo-bg:${k === 'padb' ? 'var(--bi-bg)' : k}` : '';
  return `<span class="bi${b.auto ? ' auto' : ''}${logo ? ' has-logo' : ''}${ready}${cls ? ` ${cls}` : ''}" style="--bi-bg:${b.bg};--bi-fg:${b.fg}${bgk}${size ? `;--bi-size:${size}` : ''}" role="img" aria-label="${name}" title="${name}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${art}</svg>${logo}</span>`;
}

// O próprio servidor do Suemari busca no site da empresa o maior ícone oficial e guarda em cache
// (o celular não fala com o site da loja). Se não houver ícone bom, fica o desenho do app.
// Memória dos logos: { src: 'pad' | 'rgb(...)' (cor da borda) | ['x', quando] (sem logo bom) }
/** Como encaixar o ícone: 'pad' (transparente, com respiro), 'padb' (transparente e claro: precisa do
 *  fundo na cor da marca, senão some no quadrado branco) ou 'rgb(...)' (ícone cheio: fundo = cor da borda). */
function logoFit(img) {
  const c = document.createElement('canvas');
  c.width = c.height = 24;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, 24, 24);
  const data = g.getImageData(0, 0, 24, 24).data;
  const at = (x, y) => data.slice((y * 24 + x) * 4, (y * 24 + x) * 4 + 4);
  const px = [[0, 0], [23, 0], [0, 23], [23, 23], [12, 0], [0, 12]].map(([x, y]) => at(x, y));
  if (px.filter((d) => d[3] < 200).length < 3) return `rgb(${px[0][0]} ${px[0][1]} ${px[0][2]})`;
  let n = 0, lum = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 140) continue;
    n += 1;
    lum += (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
  }
  return n && lum / n > 0.8 ? 'padb' : 'pad';
}
let MEMO = null;
const memo = () => { if (!MEMO) { try { MEMO = JSON.parse(localStorage.getItem('suemari:logomemo2') || '{}'); } catch { MEMO = {}; } } return MEMO; };
let saveT = 0;
const remember = (src, v) => {
  memo()[src] = v;
  clearTimeout(saveT);
  saveT = setTimeout(() => { try { localStorage.setItem('suemari:logomemo2', JSON.stringify(MEMO)); } catch { /* ok */ } }, 400);
};
function logoMemo(src) {
  if (typeof localStorage === 'undefined') return null;
  const v = memo()[src];
  if (Array.isArray(v)) return Date.now() - v[1] < 3 * 864e5 ? 'x' : null; // tenta de novo depois de 3 dias
  return v || null;
}

export const logosOn = () => { try { return localStorage.getItem('suemari:logos') !== 'off'; } catch { return true; } };
if (typeof document !== 'undefined' && !globalThis.__suemariLogoErr) {
  globalThis.__suemariLogoErr = true;
  const drop = (img, bad) => {
    const bi = img.closest('.bi');
    bi?.classList.remove('has-logo', 'logo-ok', 'logo-pad', 'now');
    if (bad) remember(img.getAttribute('src'), ['x', Date.now()]);
    img.remove();
  };
  // Ícone com fundo transparente ganha respiro; ícone "cheio" ocupa o quadrado todo e
  // o fundo do quadrado vira a cor da borda do próprio ícone (sem faixa branca).
  const fit = (img) => {
    const bi = img.closest('.bi');
    if (!bi) return;
    try {
      const k = logoFit(img);
      if (k === 'pad' || k === 'padb') { bi.classList.add('logo-pad'); if (k === 'padb') bi.style.setProperty('--logo-bg', 'var(--bi-bg)'); }
      else bi.style.setProperty('--logo-bg', k);
      remember(img.getAttribute('src'), k);
    } catch { bi.classList.add('logo-pad'); }
    bi.classList.add('logo-ok');
  };
  // erro de imagem não borbulha: escuta na captura
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (img instanceof HTMLImageElement && img.classList.contains('bi-logo')) drop(img, navigator.onLine !== false);
  }, true);
  document.addEventListener('load', (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.classList.contains('bi-logo')) return;
    if (img.naturalWidth && img.naturalWidth < 30) { drop(img, true); return; }
    if (img.closest('.bi')?.classList.contains('now')) return; // já encaixado pela memória
    fit(img);
  }, true);
}

const escText = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---------------------------------------------------------------------------
// Ícone automático para qualquer estabelecimento que não está na lista:
// o desenho vem de palavras do nome (farmácia → remédio, pizzaria → pizza, shop → sacola…)
// ou da categoria; sem pista, vira um monograma com as iniciais. A cor sai do próprio nome
// (sempre a mesma para o mesmo lugar), de uma paleta que combina com o app.
// ---------------------------------------------------------------------------
const AUTO_RULES = [
  [/shop|store|loja|magazine|outlet|bazar|presentes|variedades|ecommerce/, 'shopBag'],
  [/supermerc|mercad|atacad|hortifruti|sacolao|feira|emporio|quitanda|minimercado|mercearia/, 'cart'],
  [/farma|drog|remedio|botica/, 'pill'],
  [/pizz/, 'pizza'],
  [/padaria|panificadora|pao|confeitaria|doceria|bolos?\b|cafeteria|cafe\b|coffee|cafe /, 'bread'],
  [/burger|hamburg|lanch|grill|churrasc|steak|espetinho|food|restaurante|cozinha|sushi|temaki|japon|acai|sorvet|bar\b|boteco|pastel/, 'burger'],
  [/delivery|entrega|marmit/, 'bag'],
  [/posto|combust|gasolina|auto ?posto|shell|ipiranga/, 'fuel'],
  [/estacion|parking|park\b/, 'parking'],
  [/uber|taxi|corrida|transporte|motorista|locadora|aluguel de carro|onibus|metro|bilhete unico|riocard|jae|brt/, 'car'],
  [/pet|veterin|racao|petshop/, 'paw'],
  [/academia|fitness|\bfit\b|gym|crossfit|pilates|yoga|treino|esporte|sport/, 'dumbbell'],
  [/salao|cabeleir|barbear|barber|tesoura/, 'scissors'],
  [/estetica|beleza|cosmet|perfum|maquiagem|manicure|spa\b|beauty|skin/, 'beauty'],
  [/odonto|dentist|dental/, 'tooth'],
  [/clinica|hospital|medic|saude|laborator|exame|psico|terapia/, 'shield'],
  [/moda|roupa|boutique|confecc|vestu|fashion|calcad|sapat|tenis/, 'hanger'],
  [/escola|colegio|curso|faculdade|universidade|educa|idioma|ingles|livraria|papelaria/, 'cap'],
  [/livro|book|editora|biblioteca/, 'book'],
  [/hotel|pousada|hostel|airbnb|resort/, 'bed'],
  [/viagem|turismo|aereo|airlines|passagem|milhas/, 'plane'],
  [/cinema|filme|teatro|show|ingresso|evento|ticket|festa/, 'ticket'],
  [/stream|tv\b|play\b|video/, 'tv'],
  [/music|musica|radio|podcast|som\b/, 'note'],
  [/game|jogo|games/, 'gamepad'],
  [/energia|eletric|luz\b/, 'bolt'],
  [/agua\b|saneamento|esgoto/, 'drop'],
  [/gas\b|botijao/, 'flame'],
  [/internet|telecom|celular|telefon|fibra|chip\b|operadora/, 'wifi'],
  [/banco|bank|financ|credito|emprestimo|investim|corretora|pay\b|pagamento|cartao/, 'bank'],
  [/seguro|seguradora|protecao/, 'shield'],
  [/constru|material|ferrag|ferrament|eletrica|hidraul|madeir|tinta/, 'wrench'],
  [/casa|lar\b|decor|moveis|imobili|condominio|aluguel/, 'house'],
  [/presente|gift|flor|floricult/, 'gift'],
  [/foto|camera|grafica|impress/, 'camera'],
  [/app|digital|software|cloud|nuvem|online/, 'cloud'],
];
const CAT_MOTIF = { mercado: 'cart', delivery: 'bag', alimentacao: 'burger', transporte: 'car', saude: 'pill', casa: 'house', lazer: 'ticket', assinaturas: 'playCircle', roupas: 'hanger', beleza: 'beauty', educacao: 'cap', pets: 'paw', presentes: 'gift', viagem: 'plane', contas: 'bolt' };
// cores fortes e alegres que conversam com o lima e o preto do Suemari
const AUTO_COLORS = [
  ['#ff5a5f', '#fff'], ['#ff7a2f', '#fff'], ['#f5b700', '#1a1a1a'], ['#c6f432', '#141414'], ['#2fbf71', '#fff'], ['#12a594', '#fff'],
  ['#1fa2ff', '#fff'], ['#2f6bff', '#fff'], ['#5b5bd6', '#fff'], ['#8e4ec6', '#fff'], ['#e5487d', '#fff'], ['#141414', '#c6f432'],
  ['#0f766e', '#fff'], ['#b45309', '#fff'], ['#be123c', '#fff'], ['#334155', '#fff'],
];
const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o', 'as', 'os', 'the', 'and', 'ltda', 'me', 'sa', 'eireli', 'cia', 'loja', 'lojas']);
const autoCache = new Map();
const hash = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

export function autoBrand(merchant, category = '') {
  const name = String(merchant || '').trim();
  if (!name) return null;
  const key = `${mkey(name)}|${category}`;
  if (autoCache.has(key)) return autoCache.get(key);
  const t = strip(name);
  const rule = AUTO_RULES.find(([re]) => re.test(t));
  const words = name.replace(/[^\p{L}\p{N}\s&]/gu, ' ').split(/\s+/).filter(Boolean);
  const sig = words.filter((w) => !STOP.has(strip(w)));
  const letters = (sig.length >= 2 ? sig[0][0] + sig[1][0] : (sig[0] || words[0] || '?').slice(0, sig[0] && sig[0].length <= 3 ? 3 : 1)).toUpperCase();
  const [bg, fg] = AUTO_COLORS[hash(mkey(name)) % AUTO_COLORS.length];
  const motif = rule?.[1] || null;
  const b = { name, bg, fg, auto: true, ...(motif ? { motif } : { mono: letters }) };
  autoCache.set(key, b);
  return b;
}

/** Marca conhecida ou, se não houver, o ícone automático do estabelecimento. */
export function merchantBrand(merchant, name = '', category = '') {
  return brandOf(merchant, name) || (merchant ? autoBrand(merchant, category) : null);
}

/** Ícone de um lançamento: marca conhecida, ícone automático do estabelecimento ou o emoji da categoria. */
export function txIconHtml(tx, catEmoji, opts) {
  const b = tx && !tx.masked ? merchantBrand(tx.merchant, tx.name, tx.category) : null;
  return b ? brandIcon(b, opts) : catEmoji;
}

export const BRAND_LIST = BRANDS;

/** Aquece os logos das lojas dos lançamentos (sem desenhar nada): quando o card abrir, o logo
 *  já está no cache e a memória já sabe o encaixe, então aparece junto com o resto. */
export function warmLogos(txs = []) {
  if (typeof document === 'undefined' || !logosOn()) return;
  const seen = new Set();
  for (const tx of txs) {
    const b = tx && !tx.masked ? merchantBrand(tx.merchant, tx.name, tx.category) : null;
    const src = b && (b.logo || (b.domain ? `/api/logo/${encodeURIComponent(b.domain)}` : ''));
    if (!src || seen.has(src) || logoMemo(src)) continue;
    seen.add(src);
    if (seen.size > 60) break;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (img.naturalWidth < 30) return remember(src, ['x', Date.now()]);
      try { remember(src, logoFit(img)); } catch { /* ok */ }
    };
    img.onerror = () => { if (navigator.onLine !== false) remember(src, ['x', Date.now()]); };
    img.src = src;
  }
}
