// App do Patolino: o pato do casal, com brincadeiras animadas, chat e guarda-roupa.
import { mountPage } from '../shell.js';
import { state, funApi, we } from '../store.js';
import { esc, money, dateShort, localDate, localTime } from '../fmt.js';
import { $, toast, toastError, confetti, sound } from '../ui.js';
import { petState } from '../fun.js';
import { duckSvg, DUCK_COLORS, ITEMS, SLOTS, PALETTE, isUnlocked, needLabel, countUnlocked } from '../pet.js';
import { createPato, ACTIONS } from '../patoanim.js';
import { askPato } from '../patochat.js';
import { gi } from '../glyphs.js';
import { casinhaHtml, bindCasinha, watchCasinha } from '../casinha.js';
import { bindProdPile } from '../prodpile.js';
import { addToShopList, SHOP_CATS } from '../shop.js';
import { enableDragScroll } from '../dragscroll.js';

const COLORABLE = {
  head: ['bone', 'laco', 'gorro', 'chapeu-festa', 'orelhas-gato', 'fone', 'chapeu-praia', 'capacete', 'mago', 'cartola'],
  face: ['mascara'], neck: ['gravata-borboleta', 'cachecol', 'gravata'], hand: ['balao'],
  body: ['camiseta', 'listrada', 'moletom', 'camisa-time', 'avental', 'capa', 'tutu'],
};
const MOOD = { feliz: ['face-blush', 'Feliz'], radiante: ['face-star', 'Radiante'], festa: ['face-party', 'Em festa'], preocupado: ['face-worried', 'Preocupado'], triste: ['face-sad', 'Tristinho'], sono: ['face-sleep', 'Com sono'] };
const SLOT_ICON = { color: 'palette', head: 'top-hat', face: 'glasses', neck: 'bow', body: 'shirt', hand: 'balloon', bg: 'sunrise' };
const SUGGEST = ['Quanto gastamos este mês?', 'Como está a fatura do Itaú?', 'Quais contas vencem?', 'Onde dá pra economizar?', 'Dá pra comprar algo de R$ 300?', 'Quem está ganhando no placar?', 'Me vê um liquidificador até R$ 300', 'Me conta uma piada'];

let draft = null, saved = null;
let tab = 'head';
let panel = (location.hash || '').slice(1) === 'chat' ? 'chat' : (location.hash || '').slice(1) === 'vestir' ? 'vestir' : 'brincar';
let action = 'dancar';
let lastStyle = null;
let busy = false;
let pato = null;
let chat = [];          // { role, content, ai, noSrc, products, query, checkedAt }
let thinking = false;

const list = (slot) => (slot === 'color' ? Object.entries(DUCK_COLORS).map(([k, c]) => [k, c.label, c.need]) : ITEMS[slot]);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function nextUnlocks(ctx) {
  const out = [];
  for (const [k, c] of Object.entries(DUCK_COLORS)) if (!isUnlocked(c.need, ctx)) out.push({ label: c.label, need: c.need, slot: 'color', k });
  for (const [slot, items] of Object.entries(ITEMS)) for (const [k, label, need] of items) if (!isUnlocked(need, ctx)) out.push({ label, need, slot, k });
  return out.sort((a, b) => (a.need.lvl || 99) - (b.need.lvl || 99)).slice(0, 6);
}

// ---------------------------------------------------------------------------
// HTML
// ---------------------------------------------------------------------------
function playHtml() {
  const a = ACTIONS.find((x) => x.key === action);
  return `<div class="pp-actions">${ACTIONS.map((x) => `<button type="button" class="pp-act ${x.key === action ? 'on' : ''}" data-action="${x.key}"><span class="pp-ico">${gi(x.icon)}</span><b>${x.label}</b></button>`).join('')}</div>
    <div class="pp-styles">
      <span class="pp-label">Estilo de ${esc(a.label.toLowerCase())}</span>
      <div class="pp-chips">${a.styles.map((s, i) => `<button type="button" class="pp-chip ${lastStyle === i ? 'on' : ''}" data-style="${i}"><i>${i + 1}</i>${esc(s)}</button>`).join('')}
      <button type="button" class="pp-chip surprise" data-style="rnd">${gi('dice')}Surpresa</button></div>
    </div>
    <p class="small muted pp-hint">${gi('hand')} Toque no ${esc(petState(state).name)}: na cabeça ganha cafuné, na barriga dá risada e no pé ele pula. Toque muitas vezes seguidas e ele fica tonto.</p>`;
}

function chatHtml() {
  const p = petState(state);
  return `<div class="pc-log" id="pc-log" aria-live="polite">
      <div class="pc-msg pato"><span class="pc-av">${duckSvg('feliz', p.outfit, { size: 34 })}</span><div class="pc-bubble">Quack! Eu sou o ${esc(p.name)}. Sei tudo dos lançamentos de vocês: gastos, cartões, contas, metas e cofrinhos. Pergunta aí!</div></div>
      ${chat.map((m, i) => msgHtml(m, i)).join('')}
      ${thinking ? `<div class="pc-msg pato typing"><span class="pc-av">${duckSvg('feliz', p.outfit, { size: 34 })}</span><div class="pc-bubble"><i></i><i></i><i></i></div></div>` : ''}
    </div>
    <div class="pc-suggest">${SUGGEST.map((s) => `<button type="button" class="pc-sug" data-ask="${esc(s)}">${esc(s)}</button>`).join('')}</div>
    <form class="pc-form" id="pc-form" autocomplete="off">
      <input id="pc-input" maxlength="400" placeholder="Pergunte ao ${esc(p.name)}…" aria-label="Mensagem para o ${esc(p.name)}" ${thinking ? 'disabled' : ''}>
      <button class="pc-send" type="submit" aria-label="Enviar" ${thinking ? 'disabled' : ''}>${gi('send')}</button>
    </form>`;
}
function fmtAnswer(text) {
  const lines = esc(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split('\n');
  let html = '', inList = false;
  for (const l of lines) {
    const m = l.match(/^\s*[-•*]\s+(.*)/);
    if (m) { if (!inList) { html += '<ul>'; inList = true; } html += `<li>${m[1]}</li>`; continue; }
    if (inList) { html += '</ul>'; inList = false; }
    if (l.trim()) html += `<p>${l}</p>`;
  }
  return html + (inList ? '</ul>' : '');
}
const fmtNum = (n) => {
  const f = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
  if (n >= 1e6) return `${f(n / 1e6)} mi`;
  if (n >= 1000) return `${f(n / 1000)} mil`;
  return String(n);
};
function socialLine(p) {
  const parts = [];
  if (typeof p.rating === 'number') parts.push(`★ ${String(p.rating).replace('.', ',')}`);
  if (Number.isInteger(p.reviews) && p.reviews > 0) parts.push(`${fmtNum(p.reviews)} ${p.reviews === 1 ? 'avaliação' : 'avaliações'}`);
  if (Number.isInteger(p.sold) && p.sold > 0) parts.push(`+${fmtNum(p.sold)} vendidos`);
  return parts.length ? `<div class="pc-prod-social">${parts.map((x) => `<span>${esc(x)}</span>`).join('<span aria-hidden="true">·</span>')}</div>` : '';
}
function prodCard(p, mi, pi, pile = false) {
  const url = /^https?:\/\//i.test(p.url || '') ? p.url : '';
  return `<div class="pc-prod" data-prod="${mi}-${pi}"${pile ? ` data-pos="${pi}" data-i="${pi}" style="--pos:${pi}"` : ''}>
    <div class="pc-prod-head"><b class="pc-prod-name">${esc(p.name)}</b>${p.priceCents ? `<span class="pc-prod-price num">${money(p.priceCents)}</span>` : '<span class="pc-prod-noprice small muted">ver preço na loja</span>'}</div>
    <div class="pc-prod-meta"><span class="pc-prod-store">${esc(p.store || 'Loja')}</span>${p.overMax ? '<span class="pc-prod-over">acima do limite</span>' : ''}${p.note ? `<span aria-hidden="true">·</span><span class="pc-prod-note">${esc(p.note)}</span>` : ''}</div>
    ${socialLine(p)}
    <div class="pc-prod-acts">
      ${url ? `<a class="btn btn-soft btn-sm" href="${esc(url)}" target="_blank" rel="noopener noreferrer nofollow" aria-label="Ver produto ${esc(p.name)} na loja">Ver produto</a>` : ''}
      <button type="button" class="btn btn-lime btn-sm" data-padd-open aria-expanded="false" aria-label="Adicionar ${esc(p.name)} à lista de compras">＋ Lista</button>
    </div>
    <div class="pc-prod-pick" hidden role="group" aria-label="Categoria na lista de compras">${SHOP_CATS.map(([k, e, l]) => `<button type="button" class="pc-prod-cat ${k === 'casa' ? 'on' : ''}" data-padd="${k}">${e} ${esc(l)}</button>`).join('')}</div>
  </div>`;
}
function prodsHtml(m, mi) {
  if (!m.products?.length) return '';
  const when = m.checkedAt ? `${dateShort(localDate(m.checkedAt))} ${localTime(m.checkedAt)}` : '';
  const pile = m.products.length > 1;
  const cards = m.products.map((p, pi) => prodCard(p, mi, pi, pile)).join('');
  const list = pile
    ? `<div class="pc-pile-wrap"><div class="pc-prods pile">${cards}</div><div class="pc-pile-nav"><span class="small muted" data-pile-count>1 de ${m.products.length}</span><button type="button" class="btn btn-soft btn-sm" data-pile-next>Próximo</button></div></div>`
    : `<div class="pc-prods">${cards}</div>`;
  return `${list}${when ? `<small class="pc-src">preços vistos em ${esc(when)}</small>` : ''}`;
}
function msgHtml(m, mi) {
  if (m.role === 'user') return `<div class="pc-msg me"><div class="pc-bubble">${esc(m.content)}</div></div>`;
  const p = petState(state);
  return `<div class="pc-msg pato"><span class="pc-av">${duckSvg('feliz', p.outfit, { size: 34 })}</span><div class="pc-bubble">${fmtAnswer(m.content)}${prodsHtml(m, mi)}${m.ai === false && !m.noSrc ? '<small class="pc-src">resposta do modo offline</small>' : ''}</div></div>`;
}

function wardHtml(ctx, lv, cnt) {
  const next = nextUnlocks(ctx);
  return `<div class="card-head"><div><h3>${gi('dress')} Guarda-roupa</h3><p class="small muted">Toque numa peça para experimentar. Nada muda até salvar.</p></div>
      <button class="btn btn-soft btn-sm" data-random>${gi('dice')} Aleatório</button></div>
    <div class="pw-tabs" role="tablist">${SLOTS.map(([k, , l]) => `<button type="button" role="tab" aria-selected="${k === tab}" data-tab="${k}" class="${k === tab ? 'on' : ''}">${gi(SLOT_ICON[k])}${l}</button>`).join('')}</div>
    <div id="pw-colors">${colorsHtml()}</div>
    <div class="pw-grid">${list(tab).map(([k, label, need]) => {
      const open = isUnlocked(need, ctx);
      return `<button type="button" class="pw-item ${draft[tab] === k ? 'on' : ''} ${open ? '' : 'locked'}" data-item="${k}" ${open ? '' : 'disabled'}>
        <span class="pw-art">${duckSvg('feliz', { ...draft, [tab]: k }, { size: 72 })}${open ? '' : `<i>${gi('lock')}</i>`}</span>
        <b>${esc(label)}</b>${open ? '' : `<em>${esc(needLabel(need))}</em>`}</button>`;
    }).join('')}</div>
    ${next.length ? `<div class="pato-next"><div class="card-head"><h3>${gi('lock')} Próximas peças</h3><span class="tag">${cnt.total - cnt.open} bloqueadas</span></div>
      <div class="pn-list">${next.map((n) => `<div class="pn-item"><span class="pn-art">${duckSvg('feliz', { ...draft, [n.slot]: n.k }, { size: 56 })}</span><div><b>${esc(n.label)}</b><small>${n.need.lvl ? `Nível ${n.need.lvl}${lv.n < n.need.lvl ? ` · faltam ${n.need.lvl - lv.n} nível(is)` : ''}` : `Ganhe a ${esc(n.need.label)}`}</small></div></div>`).join('')}</div></div>` : ''}`;
}

function metaHtml(p, lv, cnt, ctx) {
  return `<div class="pet-bubble">${esc(p.msg)}</div>
        <div class="pato-level">
          <div class="pato-level-top"><b>Nível ${lv.n}</b><span>${esc(lv.emoji)} ${esc(lv.name)}</span></div>
          <div class="pet-xp"><i style="width:${Math.round(lv.ratio * 100)}%"></i></div>
          <small class="muted">${lv.next ? `${lv.toNext} pts para o nível ${lv.n + 1}` : 'Nível máximo!'} · cresce com os pontos do casal</small>
        </div>
        <div class="pato-stats">
          <div><b>${cnt.open}</b><span>de ${cnt.total} peças</span></div>
          <div><b>${p.couplePts}</b><span>${we('pontos do casal', 'seus pontos')}</span></div>
          <div><b>${ctx.achievements.size}</b><span>medalhas suas</span></div>
        </div>`;
}
function render(el) {
  const p = petState(state);
  if (!draft || (same(draft, saved) && !same(saved, p.outfit))) { draft = { ...p.outfit }; saved = { ...p.outfit }; }
  const ctx = p.ctx;
  const cnt = countUnlocked(ctx);
  const lv = p.level;
  const [mIco, mLab] = MOOD[p.mood] || MOOD.feliz;
  const meta = metaHtml(p, lv, cnt, ctx);
  pato?.destroy();
  el.innerHTML = `
  <div class="pato-app">
    <div class="pato-top">
    <section class="pato-hero mood-${p.mood}">
      <div class="pato-stage">
        <div class="pato-say" id="pato-say" role="status"></div>
        <div class="pato-duck" id="pato-duck" data-poke role="button" tabindex="0" aria-label="Brincar com o ${esc(p.name)}">${duckSvg(p.mood, draft, { size: 260, rig: true })}<div class="pato-fx" id="pato-fx" aria-hidden="true"></div></div>
      </div>
      <div class="pato-info">
        <div class="pato-name-row">
          <label class="pato-name-wrap"><input class="pato-name" id="pato-name" maxlength="20" value="${esc(p.name)}" aria-label="Nome do pato" spellcheck="false"><button type="button" class="pato-name-edit" data-rename aria-label="Editar nome">${gi('pencil')}</button></label>
          <span class="tag pato-mood">${gi(mIco)} ${mLab}</span>
        </div>
        <div class="pato-meta pm-desk">${meta}</div>
      </div>
    </section>
    <div class="pato-tabs" role="tablist">
      <button type="button" role="tab" data-panel="brincar" class="${panel === 'brincar' ? 'on' : ''}">${gi('sparkles')}<span>Brincar</span></button>
      <button type="button" role="tab" data-panel="chat" class="${panel === 'chat' ? 'on' : ''}">${gi('chat')}<span>Conversar</span></button>
      <button type="button" role="tab" data-panel="vestir" class="${panel === 'vestir' ? 'on' : ''}">${gi('dress')}<span>Vestir</span></button>
    </div>
    </div>
    <div class="pato-meta pm-mob">${meta}</div>

    ${casinhaHtml()}

    <div class="pato-dock" id="pato-dock">

    <section class="card pato-panel pato-play" data-p="brincar" ${panel === 'brincar' ? '' : 'hidden'}>${playHtml()}</section>
    <section class="card pato-panel pato-chat" data-p="chat" ${panel === 'chat' ? '' : 'hidden'}>${chatHtml()}</section>
    <section class="card pato-panel pato-ward" data-p="vestir" ${panel === 'vestir' ? '' : 'hidden'}>${wardHtml(ctx, lv, cnt)}</section>

    <div class="pato-savebar ${!same(draft, saved) ? 'show' : ''}" role="region" aria-label="Salvar visual">
      <span class="psb-text">${gi('sparkles')}<span>Visual não salvo</span></span>
      <button class="btn btn-soft btn-sm" data-undo>Desfazer</button><button class="btn btn-lime btn-sm" data-save>Salvar</button>
    </div>
    </div>
  </div>`;
  pato = createPato({ holder: $('#pato-duck', el), fx: $('#pato-fx', el), bubble: $('#pato-say', el) });
  scrollChat(el);
}

function colorsHtml() {
  if (!COLORABLE[tab]?.includes(draft[tab])) return '';
  const key = tab === 'body' ? 'clothes' : 'acc';
  return `<div class="w-swatches"><span>${tab === 'body' ? 'Cor da roupa' : 'Cor do acessório'}</span>${PALETTE.map((c) => `<button type="button" class="sw ${draft[key] === c ? 'on' : ''}" data-color="${key}|${c}" style="background:${c}" aria-label="Cor ${c}"></button>`).join('')}</div>`;
}

/** Atualiza o pato e o guarda-roupa sem redesenhar a página. */
function refresh(el) {
  const p = petState(state);
  pato?.destroy();
  const holder = $('#pato-duck', el);
  holder.innerHTML = `${duckSvg(p.mood, draft, { size: 260, rig: true })}<div class="pato-fx" id="pato-fx" aria-hidden="true"></div>`;
  pato = createPato({ holder, fx: $('#pato-fx', el), bubble: $('#pato-say', el) });
  const ctx = p.ctx;
  el.querySelectorAll('.pw-item').forEach((b) => {
    const k = b.dataset.item;
    b.classList.toggle('on', draft[tab] === k);
    b.querySelector('.pw-art').innerHTML = duckSvg('feliz', { ...draft, [tab]: k }, { size: 72 }) + (isUnlocked(list(tab).find((x) => x[0] === k)[2], ctx) ? '' : `<i>${gi('lock')}</i>`);
  });
  $('#pw-colors', el).innerHTML = colorsHtml();
  el.querySelector('.pato-savebar').classList.toggle('show', !same(draft, saved));
}
function rerenderPanel(el, name) {
  const sec = el.querySelector(`.pato-panel[data-p="${name}"]`);
  if (!sec) return;
  const p = petState(state);
  sec.innerHTML = name === 'brincar' ? playHtml() : name === 'chat' ? chatHtml() : wardHtml(p.ctx, p.level, countUnlocked(p.ctx));
  if (name === 'chat') { scrollChat(el); dragSuggest(el); }
}
function dragSuggest(el) { el.querySelectorAll('.pc-suggest').forEach(enableDragScroll); }
/** No celular, traz o pato para a tela antes de ele começar a brincar. */
function showDuck(el) {
  if (matchMedia('(max-width: 900px)').matches) return;
  const d = el.querySelector('#pato-duck');
  if (!d) return;
  const r = d.getBoundingClientRect();
  if (r.top < 40 || r.bottom > innerHeight - 110) d.scrollIntoView({ block: 'center', behavior: document.documentElement.classList.contains('reduce-motion') ? 'auto' : 'smooth' });
}
function scrollChat(el) { const log = el.querySelector('#pc-log'); if (log) log.scrollTop = log.scrollHeight; }

async function send(el, text) {
  const q = text.trim();
  if (!q || thinking) return;
  chat.push({ role: 'user', content: q });
  thinking = true;
  rerenderPanel(el, 'chat');
  pato?.setTalking(true);
  sound('pop');
  const res = await askPato(chat.map(({ role, content }) => ({ role, content })));
  thinking = false;
  pato?.setTalking(false);
  chat.push({ role: 'assistant', content: res.text, ai: res.ai, noSrc: res.noSrc, products: res.products, query: res.query, checkedAt: res.checkedAt });
  if (chat.length > 30) chat = chat.slice(-30);
  rerenderPanel(el, 'chat');
  // revela a resposta aos poucos
  const bubbles = el.querySelectorAll('.pc-msg.pato .pc-bubble');
  const last = bubbles[bubbles.length - 1];
  if (last && !document.documentElement.classList.contains('reduce-motion')) { last.classList.add('reveal'); }
  pato?.say(res.text.split('\n')[0].slice(0, 70) + (res.text.length > 70 ? '…' : ''), 2600);
  sound('quack');
  el.querySelector('#pc-input')?.focus({ preventScroll: true });
}

mountPage({
  page: 'patolino',
  title: 'Patolino',
  sub: () => we('O pato de estimação do casal', 'Seu pato de estimação'),
  render(el) {
    if (busy || thinking) return;
    render(el);
    dragSuggest(el);
    watchCasinha(el);
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    bindCasinha(el);
    bindProdPile(el);
    el.addEventListener('click', async (e) => {
      const poke = e.target.closest('[data-poke]');
      if (poke) return pato?.tap(e);
      if (e.target.closest('[data-rename]')) { const i = $('#pato-name', el); i.focus(); i.select(); return; }
      const pn = e.target.closest('[data-panel]');
      if (pn) {
        panel = pn.dataset.panel;
        history.replaceState(null, '', panel === 'brincar' ? location.pathname : `#${panel}`);
        el.querySelectorAll('[data-panel]').forEach((b) => b.classList.toggle('on', b === pn));
        el.querySelectorAll('.pato-panel').forEach((s) => { s.hidden = s.dataset.p !== panel; });
        if (panel === 'chat') { scrollChat(el); if (matchMedia('(min-width: 901px)').matches) el.querySelector('#pc-input')?.focus({ preventScroll: true }); }
        return;
      }
      const ac = e.target.closest('[data-action]');
      if (ac) { action = ac.dataset.action; showDuck(el); lastStyle = pato?.play(action) ?? null; rerenderPanel(el, 'brincar'); return; }
      const st = e.target.closest('[data-style]');
      if (st) { const i = st.dataset.style === 'rnd' ? null : Number(st.dataset.style); showDuck(el); lastStyle = pato?.play(action, i) ?? null; rerenderPanel(el, 'brincar'); return; }
      const po = e.target.closest('[data-padd-open]');
      if (po) {
        const pick = po.closest('.pc-prod').querySelector('.pc-prod-pick');
        pick.hidden = !pick.hidden;
        po.setAttribute('aria-expanded', String(!pick.hidden));
        return;
      }
      const pa = e.target.closest('[data-padd]');
      if (pa) {
        const [mi, pi] = pa.closest('.pc-prod').dataset.prod.split('-').map(Number);
        const p = chat[mi]?.products?.[pi];
        if (!p) return;
        try {
          await addToShopList({ name: p.name, category: pa.dataset.padd, priceCents: p.priceCents, url: p.url });
          const pick = pa.closest('.pc-prod-pick'); pick.hidden = true;
          toast('Adicionado à lista de compras', { emoji: '🛒', action: 'Ver lista', onAction: () => { location.href = '/app/metas#compras'; } });
        } catch (err) { toastError(err); }
        return;
      }
      const ask = e.target.closest('[data-ask]');
      if (ask) return send(el, ask.dataset.ask);
      const t = e.target.closest('[data-tab]');
      if (t) { tab = t.dataset.tab; rerenderPanel(el, 'vestir'); el.querySelector('.pw-tabs [aria-selected="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); return; }
      const it = e.target.closest('[data-item]');
      if (it && !it.disabled) { draft[tab] = it.dataset.item; refresh(el); sound('pop'); pato?.play('carinho', 0); return; }
      const sw = e.target.closest('[data-color]');
      if (sw) { const [k, c] = sw.dataset.color.split('|'); draft[k] = c; refresh(el); return; }
      if (e.target.closest('[data-random]')) {
        const ctx = petState(state).ctx;
        for (const [slot] of SLOTS) {
          const opts = list(slot).filter(([, , need]) => isUnlocked(need, ctx));
          draft[slot] = opts[Math.floor(Math.random() * opts.length)][0];
        }
        draft.clothes = PALETTE[Math.floor(Math.random() * PALETTE.length)];
        draft.acc = PALETTE[Math.floor(Math.random() * PALETTE.length)];
        rerenderPanel(el, 'vestir'); refresh(el); pato?.play('dancar');
        return;
      }
      if (e.target.closest('[data-undo]')) { draft = { ...saved }; refresh(el); return; }
      if (e.target.closest('[data-save]')) {
        try {
          busy = true;
          await funApi('/pet', 'PUT', { name: $('#pato-name', el).value.trim() || 'Patolino', outfit: draft });
          saved = { ...draft };
          busy = false;
          render(el);
          confetti({ count: 60 });
          pato?.play('festa', 0);
          toast('Visual novo salvo! O Patolino amou', { emoji: '✨' });
        } catch (err) { busy = false; toastError(err); }
      }
    });
    el.addEventListener('submit', (e) => {
      if (e.target.id !== 'pc-form') return;
      e.preventDefault();
      const i = $('#pc-input', el);
      const v = i.value; i.value = '';
      send(el, v);
    });
    el.addEventListener('change', async (e) => {
      if (e.target.id !== 'pato-name') return;
      const name = e.target.value.trim().slice(0, 20) || 'Patolino';
      e.target.value = name;
      try { busy = true; await funApi('/pet', 'PUT', { name }); busy = false; toast(`Agora ele se chama ${name}!`, { emoji: '✏️' }); pato?.play('festa', 0); } catch (err) { busy = false; toastError(err); }
    });
    el.addEventListener('keydown', (e) => {
      if (e.target.id === 'pato-name' && e.key === 'Enter') e.target.blur();
      if (e.target.closest?.('[data-poke]') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pato?.play('carinho'); }
    });
  },
});
