// Casinha do Patolino: uma sala simples (parede, prateleiras e chão) com o pato e um objeto por sonho.
// O objeto é o SVG que a IA desenhou (jar.objectSvg, já validado pelo servidor), mostrado em <img> para nunca executar nada.
import { state, we, requestDreamObject } from './store.js';
import { esc } from './fmt.js';
import { duckSvg } from './pet.js';
import { petState } from './fun.js';

const PER_ROW = 3;
let sel = null;      // id do sonho tocado
let loadingId = null; // id do sonho sendo desenhado
let errorMsg = '';
let played = false; // a queda dos objetos toca uma vez por visita, quando a casinha aparece na tela

const R = 'stroke-linecap="round" stroke-linejoin="round"';
// presentinho genérico, no mesmo traço do Patolino (usado enquanto não há desenho da IA)
const GIFT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><ellipse cx="50" cy="90" rx="30" ry="3.5" fill="#000000" opacity="0.12"/>`
  + `<rect x="20" y="42" width="60" height="44" rx="7" fill="#ffd84d" stroke="#e0a800" stroke-width="3" ${R}/>`
  + `<rect x="14" y="32" width="72" height="16" rx="6" fill="#ff9f1c" stroke="#e07a00" stroke-width="3" ${R}/>`
  + `<path d="M50 32v54" stroke="#8fb800" stroke-width="9" ${R}/><path d="M50 32v54" stroke="#c6f432" stroke-width="5" ${R}/>`
  + `<path d="M50 30q-8-16-18-10t8 10zM50 30q8-16 18-10t-8 10z" fill="#c6f432" stroke="#8fb800" stroke-width="2.5" ${R}/>`
  + `<path d="M26 54v14" stroke="#ffffff" stroke-width="4" ${R} opacity="0.5"/></svg>`;

const uri = (svg) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
const GIFT_URI = uri(GIFT);
const jarsList = () => state.fun?.jars || [];
const pct = (j) => (j.targetCents ? Math.min(100, Math.round((j.deposits.reduce((s, d) => s + d.amountCents, 0) / j.targetCents) * 100)) : 0);

function cell(j, i) {
  const done = !!j.doneAt;
  return `<div class="casa-cell" style="--k:${i}">
    <button type="button" class="casa-obj ${done ? 'done' : 'todo'} ${sel === j.id ? 'sel' : ''}" data-casa-obj="${esc(j.id)}" aria-pressed="${sel === j.id}" aria-label="${esc(j.name)}, ${done ? 'sonho realizado' : 'sonho em andamento'}">
      <img src="${j.objectSvg ? uri(j.objectSvg) : GIFT_URI}" alt="" width="84" height="84" draggable="false" decoding="async">
    </button>
    <i class="casa-board" aria-hidden="true"></i>
    <span class="casa-name">${esc(j.name)}</span>
  </div>`;
}

function captionHtml(jars) {
  const j = jars.find((x) => x.id === sel);
  if (!j) return '<div class="casa-cap idle"><p class="small muted">Toque num objeto para ver qual sonho ele guarda.</p></div>';
  const busy = loadingId === j.id;
  const status = errorMsg
    ? `<span class="small casa-err" role="alert">${esc(errorMsg)}</span>`
    : `<span class="small muted">${j.doneAt ? 'Sonho realizado!' : `Em andamento, ${pct(j)}%`}</span>`;
  return `<div class="casa-cap">
      <div class="casa-cap-txt"><b>${esc(j.name)}</b>${status}</div>
      <button type="button" class="btn btn-soft btn-sm" data-casa-regen="${esc(j.id)}" ${busy ? 'disabled aria-busy="true"' : ''}>${busy ? '<span class="casa-spin" aria-hidden="true"></span>Desenhando…' : 'Gerar outro'}</button>
    </div>`;
}

export function casinhaHtml() {
  const jars = jarsList();
  if (sel && !jars.some((j) => j.id === sel)) sel = null;
  const p = petState(state);
  const cells = jars.map(cell);
  while (cells.length % PER_ROW) cells.push('<div class="casa-cell empty" aria-hidden="true"><div class="casa-obj ghost"></div><i class="casa-board"></i><span class="casa-name">&nbsp;</span></div>');
  const doneN = jars.filter((j) => j.doneAt).length;
  const say = jars.length
    ? (doneN ? `${doneN} de ${jars.length} sonho${jars.length > 1 ? 's' : ''} já ${doneN > 1 ? 'viraram realidade' : 'virou realidade'}!` : we('Cada objeto é um sonho de vocês. Bora acender todos!', 'Cada objeto é um sonho seu. Bora acender todos!'))
    : we('Quack! Nossa casinha está vazia. Qual é o primeiro sonho de vocês?', 'Quack! Minha casinha está vazia. Qual é o seu primeiro sonho?');
  return `<section class="card casa-card" id="casinha" aria-label="Casinha do ${esc(p.name)}">
    <div class="card-head"><div><h3>Casinha do ${esc(p.name)}</h3><p class="small muted">Cada sonho vira um objeto na prateleira. Ele acende quando o sonho é realizado.</p></div></div>
    <div class="casa-room"${!played && jars.length ? ' data-drop' : ''}>
      <div class="casa-awning" aria-hidden="true"></div>
      <div class="casa-wall">${jars.length ? `<div class="casa-shelves">${cells.join('')}</div>` : '<div class="casa-bare" aria-hidden="true"><i class="casa-board"></i></div>'}</div>
      <div class="casa-floor ${jars.length ? '' : 'empty'}">
        <span class="casa-duck">${duckSvg(doneN ? 'radiante' : 'feliz', p.outfit, { size: 112 })}</span>
        <div class="casa-say"><div class="pet-bubble">${esc(say)}</div>${jars.length ? '' : '<a class="btn btn-lime btn-sm" href="/app/metas">Criar meu primeiro sonho</a>'}</div>
      </div>
    </div>
    <div class="casa-detail" aria-live="polite">${jars.length ? captionHtml(jars) : ''}</div>
  </section>`;
}

function repaintCaption(el) {
  const box = el.querySelector('.casa-detail');
  if (box) box.innerHTML = captionHtml(jarsList());
}

/** Ligações da casinha (uma vez por página). */
export function bindCasinha(el) {
  el.addEventListener('click', async (e) => {
    const obj = e.target.closest('[data-casa-obj]');
    if (obj) {
      sel = sel === obj.dataset.casaObj ? null : obj.dataset.casaObj;
      errorMsg = '';
      el.querySelectorAll('[data-casa-obj]').forEach((b) => { const on = b.dataset.casaObj === sel; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', String(on)); });
      repaintCaption(el);
      return;
    }
    const regen = e.target.closest('[data-casa-regen]');
    if (!regen || loadingId) return;
    const id = regen.dataset.casaRegen;
    errorMsg = '';
    loadingId = id;
    repaintCaption(el);
    try {
      await requestDreamObject(id, true);
    } catch (err) {
      errorMsg = state.demo ? 'Na demonstração os desenhos novos ficam desligados.' : 'Não consegui desenhar agora. Tente de novo.';
    } finally {
      loadingId = null;
      repaintCaption(el);
    }
  });
}

/** Toca o toldo e a queda dos objetos quando a casinha aparece na tela (chame depois de cada desenho da página). */
let dropIO = null;
export function watchCasinha(el) {
  const room = el.querySelector('.casa-room[data-drop]:not([data-play])');
  if (!room) return;
  if (!('IntersectionObserver' in window)) { room.setAttribute('data-play', ''); played = true; return; }
  dropIO ||= new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.setAttribute('data-play', '');
      played = true;
      dropIO.unobserve(e.target);
    }
  }, { threshold: 0.4 });
  dropIO.observe(room);
}
