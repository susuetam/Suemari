// Compras: página só da lista de compras, em quadro por categoria.
import { mountPage } from '../shell.js';
import { state, funApi, we } from '../store.js';
import { esc, money, parseMoney } from '../fmt.js';
import { $, modal, toast, toastError, confirmDialog } from '../ui.js';
import { ICON } from '../icons.js';
import { SHOP_CATS, openEdit } from '../shop.js';
import { petState } from '../fun.js';
import { duckSvg } from '../pet.js';
import { reduced, instant, flip, rise, growPrep, collapse, reopen, jelly, ghostText, dropGhost, flyGhost, morphChip, revealSpring, roll, bindTactile } from '../tactile.js';

const svg = (body, cls = '') => `<svg class="cmp-svg ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const CAT_ICON = {
  mercado: svg('<path d="M3 9.5h18l-1.6 8.7a2 2 0 0 1-2 1.8H6.6a2 2 0 0 1-2-1.8z"/><path d="M8 9.5 11 4M16 9.5 13 4"/><path d="M9.5 13.5v3M14.5 13.5v3"/>'),
  farmacia: svg('<g transform="rotate(-45 12 12)"><rect x="3" y="8" width="18" height="8" rx="4"/><path d="M12 8v8"/></g>'),
  hortifruti: svg('<path d="M5 19c-.5-8 4.5-14 15-14 .5 9-4.5 15-15 14z"/><path d="M5 19c3-5.5 6.5-8.5 10.5-10.5"/>'),
  casa: svg('<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V19a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V9.5"/><path d="M10 20v-5h4v5"/>'),
  pet: svg('<circle cx="6.5" cy="10.5" r="1.9"/><circle cx="17.5" cy="10.5" r="1.9"/><circle cx="10" cy="5.8" r="1.9"/><circle cx="14" cy="5.8" r="1.9"/><path d="M12 11c-3 0-5.5 3.2-5.5 5.7 0 1.8 1.6 2.4 3 2.4 1 0 1.5-.5 2.5-.5s1.5.5 2.5.5c1.4 0 3-.6 3-2.4C17.5 14.200 15 11 12 11z"/>'),
  presentes: svg('<path d="M4 9h16v3.5H4z"/><path d="M5.5 12.500V19.500h13V12.500"/><path d="M12 9v10.500"/><path d="M12 9C9 9 7.800 4.500 10.300 4.500 12 4.500 12 7 12 9zM12 9c3 0 4.200-4.500 1.700-4.500C12 4.500 12 7 12 9z"/>'),
  outros: svg('<path d="M4 8l8-4 8 4v9l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v9"/>'),
};
const I = {
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  link: svg('<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1"/><path d="M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>'),
  broom: svg('<path d="M14.500 4.500 19.500 9.500"/><path d="M17 7 9.500 14.500"/><path d="M9.500 14.500c-3 0-5 2-5.500 5.500 3.500-.5 5.500-2.500 5.500-5.500z"/>'),
  cart: svg('<path d="M3 4.500h2.400l2.100 10.500h9.900l2-7.900H6.200"/><circle cx="9" cy="19" r="1.400"/><circle cx="17" cy="19" r="1.400"/>'),
};
const CAT_LABEL = Object.fromEntries(SHOP_CATS.map(([k, , l]) => [k, l]));
const EXAMPLES = ['Leite', 'Arroz', 'Café', 'Dipirona', 'Banana'];

const opened = new Set(); // categorias vazias que a pessoa abriu pelos chips
let pulseId = null; // item recém-marcado (animação do check)
let pendingFly = null; // texto digitado que voa do campo até a linha nova
let pendingChip = null; // chip que vira cartão
let toggled = false; // a renderização atual veio de marcar/desmarcar
const prevText = {}; // últimos números do resumo (para o odômetro)
const TICK = '<svg class="cmp-tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
let firstPaint = true;
let io = null;

const items = () => state.fun?.shopping?.items || [];
const catOf = (it) => (CAT_LABEL[it.category] ? it.category : 'outros');

function ring(done, total) {
  const r = 10.500, c = 2 * Math.PI * r;
  const f = total ? done / total : 0;
  return `<span class="cmp-ring ${total && done === total ? 'full' : ''}" role="img" aria-label="${done} de ${total} comprados">
    <svg viewBox="0 0 28 28" aria-hidden="true"><circle class="trk" cx="14" cy="14" r="${r}"/><circle class="val" cx="14" cy="14" r="${r}" stroke-dasharray="${(c * f).toFixed(2)} ${c.toFixed(2)}" transform="rotate(-90 14 14)"/></svg>
    <b class="num">${done}/${total}</b></span>`;
}

function row(it) {
  const name = esc(it.name);
  return `<li class="cmp-row ${it.done ? 'done' : ''} ${pulseId === it.id ? 'just' : ''}" data-shop="${esc(it.id)}"><div class="cmp-rw">
    <button type="button" class="cmp-check" data-cmp-toggle role="checkbox" aria-checked="${it.done ? 'true' : 'false'}" aria-label="${it.done ? 'Desmarcar' : 'Marcar como comprado'}: ${name}">${it.done ? TICK : ''}</button>
    <button type="button" class="cmp-main" data-cmp-edit aria-label="Editar ${name}${it.qty ? `, ${esc(it.qty)}` : ''}${it.priceCents ? `, ${money(it.priceCents)}` : ''}">
      <span class="cmp-name"><span class="cmp-nm">${name}</span></span>
      ${it.qty ? `<span class="cmp-qty">${esc(it.qty)}</span>` : ''}
    </button>
    ${it.priceCents ? `<span class="cmp-price num">${money(it.priceCents)}</span>` : '<span class="cmp-price none" aria-hidden="true"></span>'}
    <span class="cmp-acts">
      ${it.url ? `<a class="cmp-ib" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer nofollow" title="Abrir link" aria-label="Abrir link de ${name}">${I.link}</a>` : ''}
      <button type="button" class="cmp-ib cmp-ib-del" data-cmp-del title="Apagar" aria-label="Apagar ${name}">${ICON.trash}</button>
    </span>
  </div></li>`;
}

function catCard(k, list) {
  const label = CAT_LABEL[k];
  const sorted = [...list.filter((i) => !i.done), ...list.filter((i) => i.done)];
  const done = list.filter((i) => i.done).length;
  return `<section class="card cmp-cat" data-cat="${k}" aria-labelledby="cmp-h-${k}">
    <header class="cmp-cat-head">
      <span class="cmp-medal">${CAT_ICON[k]}</span>
      <h3 id="cmp-h-${k}">${esc(label)}</h3>
      ${list.length ? ring(done, list.length) : ''}
    </header>
    ${sorted.length ? `<ul class="cmp-list">${sorted.map(row).join('')}</ul>` : `<p class="cmp-none">Nada em ${esc(label)} por enquanto.</p>`}
    <form class="cmp-add" data-cmp-add="${k}" autocomplete="off">
      <input class="input" name="n" maxlength="60" placeholder="Adicionar em ${esc(label)}" aria-label="Novo item em ${esc(label)}">
      <button class="cmp-add-btn" type="submit" aria-label="Adicionar em ${esc(label)}">${I.plus}</button>
    </form>
  </section>`;
}

function segBar(all) {
  const segs = SHOP_CATS.map(([k, , l]) => ({ k, l, list: all.filter((i) => catOf(i) === k) })).filter((s) => s.list.length);
  if (!segs.length) return '<div class="cmp-seg empty" aria-hidden="true"><span class="s"><i style="width:0"></i></span></div>';
  return `<div class="cmp-seg" role="img" aria-label="Progresso por categoria">${segs.map((s) => {
    const d = s.list.filter((i) => i.done).length;
    return `<span class="s" style="flex:${s.list.length} 1 0" title="${esc(s.l)}: ${d} de ${s.list.length}"><i style="width:${(d / s.list.length) * 100}%"></i></span>`;
  }).join('')}</div>`;
}

function stats() {
  const all = items();
  const open = all.filter((i) => !i.done);
  const total = open.reduce((s, i) => s + (i.priceCents || 0), 0);
  return { all, open, total, doneN: all.length - open.length, noPrice: open.filter((i) => !i.priceCents).length };
}

function patoCard() {
  let pet = null;
  try { pet = petState(state); } catch { /* sem pato: só texto */ }
  return `<section class="card cmp-pato" aria-labelledby="cmp-h-pato">
    ${pet ? `<span class="cmp-pato-fig" aria-hidden="true">${duckSvg(pet.mood, pet.outfit, { size: 76 })}</span>` : ''}
    <div class="cmp-pato-txt">
      <h3 id="cmp-h-pato">Patolino ajuda</h3>
      <p>Quer achar um produto e ver o preço? Peça ao Patolino e ele põe na lista.</p>
      <a class="btn btn-soft" href="/app/patolino">Falar com o Patolino</a>
    </div>
  </section>`;
}

function miniBar() {
  const { all, total, doneN } = stats();
  return `<div class="cmp-mini-in"><div class="cmp-mini-t"><b class="num">${money(total)}</b><span>${all.length ? `${doneN} de ${all.length} comprados` : 'Nenhum item'}</span></div>
    ${segBar(all)}
    <button type="button" class="cmp-mini-add" data-cmp-new aria-label="Adicionar item">${I.plus}</button></div>`;
}

function ensureMini() {
  let m = document.getElementById('cmp-mini');
  if (!m) {
    m = document.createElement('div');
    m.id = 'cmp-mini';
    m.className = 'cmp-mini';
    m.setAttribute('data-no-snap', '');
    document.body.append(m);
    m.addEventListener('click', (e) => { if (e.target.closest('[data-cmp-new]')) openAdd(); });
  }
  return m;
}

/* ---------- movimento: antes de redesenhar guardamos onde tudo estava; depois cada coisa vem de lá em mola ---------- */
function snapshot(el) {
  const m = { rows: new Map(), cards: new Map(), chips: new Map() };
  el.querySelectorAll('[data-cat], .cmp-pato').forEach((c) => m.cards.set(c.dataset.cat || 'pato', c.getBoundingClientRect()));
  el.querySelectorAll('[data-shop]').forEach((li) => {
    const card = li.closest('[data-cat]');
    if (!card) return;
    const r = li.getBoundingClientRect(), cr = card.getBoundingClientRect();
    m.rows.set(li.dataset.shop, { cat: card.dataset.cat, x: r.left - cr.left, y: r.top - cr.top });
  });
  el.querySelectorAll('[data-cmp-open]').forEach((c) => m.chips.set(c.dataset.cmpOpen, c.getBoundingClientRect()));
  return m;
}

function settle(el, snap, wasFirst, justId) {
  const chipJob = pendingChip; pendingChip = null;
  const fly = pendingFly; pendingFly = null;
  // números do resumo rolam (da primeira vez, de zero)
  el.querySelectorAll('[data-roll]').forEach((n) => {
    const k = n.dataset.roll, to = n.textContent;
    const from = prevText[k] ?? to.replace(/\d/g, '0');
    prevText[k] = to;
    if (from !== to) roll(n, from, to, wasFirst ? 150 : 0);
  });
  if (reduced()) { dropGhost(fly?.g); if (chipJob) el.querySelector(`[data-cmp-add="${chipJob.k}"] input`)?.focus(); return; }
  const cards = [...el.querySelectorAll('[data-cat], .cmp-pato')];
  if (wasFirst) {
    if (instant()) return;
    const order = [el.querySelector('.cmp-sum'), el.querySelector('.cmp-chips'), ...el.querySelectorAll('.cmp-empty'), ...cards].filter(Boolean);
    order.forEach((n, i) => rise(n, i * 40));
    return;
  }
  // linhas novas nascem com altura 0 (antes de medir), para o resto do layout não saltar
  const fresh = [];
  el.querySelectorAll('[data-shop]').forEach((li) => { if (!snap.rows.has(li.dataset.shop) && snap.rows.size) fresh.push({ li, grow: growPrep(li) }); });
  // cartões e chips: vêm da posição antiga
  for (const c of cards) {
    const key = c.dataset.cat || 'pato', old = snap.cards.get(key), r = c.getBoundingClientRect();
    if (old) flip(c, old.left - r.left, old.top - r.top, 'soft');
    else if (!(chipJob && chipJob.k === key)) rise(c, 0, 12);
  }
  el.querySelectorAll('[data-cmp-open]').forEach((c) => {
    const old = snap.chips.get(c.dataset.cmpOpen), r = c.getBoundingClientRect();
    if (old) flip(c, old.left - r.left, old.top - r.top, 'soft');
  });
  // linhas existentes: o marcado desliza até o grupo de comprados, as vizinhas fecham o espaço
  const justRow = justId ? el.querySelector(`[data-shop="${CSS.escape(justId)}"]`) : null;
  const justCat = justRow?.closest('[data-cat]')?.dataset.cat;
  el.querySelectorAll('[data-shop]').forEach((li) => {
    const old = snap.rows.get(li.dataset.shop), card = li.closest('[data-cat]');
    if (!old || !card || old.cat !== card.dataset.cat) return;
    const r = li.getBoundingClientRect(), cr = card.getBoundingClientRect();
    const dx = old.x - (r.left - cr.left), dy = old.y - (r.top - cr.top);
    flip(li, dx, dy, 'soft', card.dataset.cat === justCat ? 170 : 0, li === justRow && Math.abs(dy) > 30);
  });
  if (justRow) {
    const done = justRow.classList.contains('done');
    jelly(justRow.querySelector('.cmp-check'), done ? 0.28 : 0.16);
  }
  // linhas novas crescem; o texto digitado voa até elas
  for (const { li, grow } of fresh) {
    const nm = li.querySelector('.cmp-nm');
    const cat = li.closest('[data-cat]')?.dataset.cat;
    if (fly && fly.g && cat === fly.cat && !fly.used) {
      fly.used = true;
      const saved = li.style.gridTemplateRows;
      li.style.gridTemplateRows = 'minmax(0, 1fr)';
      const tr = nm.getBoundingClientRect();
      li.style.gridTemplateRows = saved;
      nm.style.opacity = '0';
      flyGhost(fly.g, tr, nm).then(() => { nm.style.opacity = ''; });
    }
    grow();
  }
  if (fly && !fly.used) setTimeout(() => dropGhost(fly.g), 1200);
  if (chipJob) {
    const card = el.querySelector(`[data-cat="${chipJob.k}"]`);
    if (card) {
      morphChip(chipJob, card);
      card.querySelector('input')?.focus({ preventScroll: true }); // a rolagem é feita em mola, junto do morph
      revealSpring(card);
    }
  }
}

function render(el) {
  // guarda o que a pessoa estava digitando e onde estava o foco (a tela é redesenhada a cada mudança)
  const typed = {};
  el.querySelectorAll('[data-cmp-add] input').forEach((i) => { if (i.value) typed[i.closest('[data-cmp-add]').dataset.cmpAdd] = i.value; });
  const a = document.activeElement;
  let focus = null;
  if (a && el.contains(a)) {
    const r = a.closest('[data-shop]');
    const f = a.closest('[data-cmp-add]');
    if (r) focus = { sel: `[data-shop="${r.dataset.shop}"] ${a.matches('[data-cmp-toggle]') ? '[data-cmp-toggle]' : a.matches('[data-cmp-edit]') ? '[data-cmp-edit]' : '[data-cmp-del]'}` };
    else if (f) focus = { sel: `[data-cmp-add="${f.dataset.cmpAdd}"] ${a.tagName === 'INPUT' ? 'input' : 'button'}`, pos: a.selectionStart };
    else if (a.matches('[data-cmp-new]')) focus = { sel: '.cmp-sum [data-cmp-new]' };
    else if (a.matches('[data-cmp-clear]')) focus = { sel: '.cmp-sum [data-cmp-clear]' };
    else if (a.matches('[data-cmp-open]')) focus = { sel: `[data-cmp-open="${a.dataset.cmpOpen}"]` };
  }

  const snap = snapshot(el);
  const { all, open, total, doneN, noPrice } = stats();
  const byCat = Object.fromEntries(SHOP_CATS.map(([k]) => [k, all.filter((i) => catOf(i) === k)]));
  const shown = SHOP_CATS.map(([k]) => k).filter((k) => byCat[k].length || opened.has(k));
  // mais itens primeiro, para os cartões vizinhos terem alturas parecidas (ordem estável nos empates)
  shown.sort((x, y) => byCat[y].length - byCat[x].length);
  const hidden = SHOP_CATS.map(([k]) => k).filter((k) => !shown.includes(k));

  el.innerHTML = `<div class="cmp ${firstPaint ? 'cmp-enter' : ''}">
    <section class="card cmp-sum" aria-label="Resumo da lista">
      <div class="cmp-sum-tot">
        <span class="cmp-sum-lbl">Total estimado</span>
        <b class="cmp-total num" data-roll="total">${money(total)}</b>
        <small>${open.length ? `${open.length} ite${open.length > 1 ? 'ns' : 'm'} para comprar${noPrice ? `, ${noPrice} sem preço` : ''}` : all.length ? 'Tudo comprado' : we('Vocês dois veem a mesma lista', 'Anote o que falta comprar')}</small>
      </div>
      <div class="cmp-sum-prog">
        <p>${all.length ? `<b class="num" data-roll="prog">${doneN} de ${all.length}</b> comprados` : 'Nenhum item ainda'}</p>
        ${segBar(all)}
      </div>
      <div class="cmp-sum-acts">
        ${doneN ? `<button type="button" class="btn btn-ghost cmp-clear" data-cmp-clear>${I.broom}Limpar comprados (${doneN})</button>` : ''}
        <button type="button" class="btn btn-lime cmp-new" data-cmp-new>${I.plus}Adicionar item</button>
      </div>
    </section>
    ${hidden.length ? `<div class="cmp-chips" role="group" aria-label="${all.length ? 'Abrir outra categoria' : 'Começar por uma categoria'}">${hidden.map((k) => `<button type="button" class="cmp-chip" data-cmp-open="${k}">${I.plus}${esc(CAT_LABEL[k])}</button>`).join('')}</div>` : ''}
    <div class="cmp-grid" data-n="${shown.length + (all.length ? 1 : 0)}">
      ${all.length ? '' : `<section class="card cmp-empty"><h3>A lista está vazia</h3><p>${we('Anotem o que falta comprar. Vocês dois veem a mesma lista.', 'Anote o que falta comprar.')} Comece por um destes ou escolha uma categoria acima.</p><div class="cmp-ex">${EXAMPLES.map((n) => `<button type="button" class="cmp-chip" data-cmp-ex="${esc(n)}">${I.plus}${esc(n)}</button>`).join('')}</div></section>`}
      ${shown.map((k) => catCard(k, byCat[k])).join('')}
      ${patoCard()}
    </div>
  </div>`;
  const wasFirst = firstPaint;
  firstPaint = false;

  // devolve o texto digitado e o foco
  for (const [k, v] of Object.entries(typed)) { const i = el.querySelector(`[data-cmp-add="${k}"] input`); if (i) i.value = v; }
  if (focus) { const t = el.querySelector(focus.sel); if (t) { t.focus({ preventScroll: true }); if (focus.pos != null && t.setSelectionRange) try { t.setSelectionRange(focus.pos, focus.pos); } catch { /* ok */ } } }
  const justId = pulseId;
  pulseId = null;
  el.dispatchEvent(new CustomEvent('cmp-rendered'));
  settle(el, snap, wasFirst, justId);

  // resumo compacto fixo no topo (celular) quando o resumo grande sai da tela
  const mini = ensureMini();
  mini.innerHTML = miniBar();
  io?.disconnect();
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(([e]) => mini.classList.toggle('on', !e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el.querySelector('.cmp-sum'));
  }
}

function openAdd(cat = 'mercado') {
  const { root, close } = modal({
    title: 'Adicionar item',
    size: 'sm',
    body: `<div class="field"><label for="ca-name">Item</label><input class="input" id="ca-name" maxlength="60" autocomplete="off" autofocus></div>
      <div class="field"><label for="ca-cat">Categoria</label><select class="input" id="ca-cat">${SHOP_CATS.map(([k, , l]) => `<option value="${k}" ${k === cat ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
      <div class="field"><label for="ca-qty">Quantidade <span class="opt">(opcional)</span></label><input class="input" id="ca-qty" maxlength="12" placeholder="Ex.: 2, 1 kg"></div>
      <div class="field"><label for="ca-price">Preço estimado <span class="opt">(opcional)</span></label><div class="money-input"><span>R$</span><input class="input num" id="ca-price" inputmode="decimal" placeholder="0,00"></div></div>
      <p class="hint" id="ca-err" role="alert" style="color:var(--bad);font-weight:700"></p>`,
    foot: '<button class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-primary" data-csave>Adicionar</button>',
  });
  const save = async () => {
    const name = $('#ca-name', root).value.trim();
    const priceRaw = $('#ca-price', root).value.trim();
    const price = priceRaw ? parseMoney(priceRaw) : null;
    const err = $('#ca-err', root);
    if (!name) { err.textContent = 'Dê um nome ao item.'; $('#ca-name', root).focus(); return; }
    if (priceRaw && !(price > 0)) { err.textContent = 'Preço inválido.'; return; }
    try {
      await funApi('/shop', 'POST', { name, category: $('#ca-cat', root).value, qty: $('#ca-qty', root).value.trim(), ...(price ? { price: price / 100 } : {}) });
      close();
      toast(`“${name}” entrou na lista.`, { emoji: '' });
    } catch (e) { err.textContent = e.message; }
  };
  root.addEventListener('click', (e) => { if (e.target.closest('[data-csave]')) save(); });
  root.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); save(); } });
}

async function addQuick(cat, name) {
  const n = name.trim();
  if (!n) return false;
  try { await funApi('/shop', 'POST', { name: n, category: cat }); return true; } catch (e) { toastError(e); return false; }
}

mountPage({
  page: 'compras',
  title: 'Compras',
  sub: () => we('A lista de vocês dois, no mesmo lugar.', 'O que falta comprar, por categoria.'),
  render(el) {
    render(el);
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    bindTactile(el);
    el.addEventListener('submit', (e) => {
      const f = e.target.closest('[data-cmp-add]');
      if (!f) return;
      e.preventDefault();
      const input = f.elements.n;
      const v = input.value;
      if (v.trim() && !reduced()) {
        dropGhost(pendingFly?.g);
        const g = ghostText(input, v.trim());
        pendingFly = { g, cat: f.dataset.cmpAdd };
        setTimeout(() => { if (pendingFly?.g === g) { dropGhost(g); pendingFly = null; } }, 3500);
      }
      input.value = '';
      addQuick(f.dataset.cmpAdd, v).then((ok) => { if (!ok && pendingFly) { dropGhost(pendingFly.g); pendingFly = null; } });
    });
    el.addEventListener('click', async (e) => {
      if (e.target.closest('[data-cmp-new]')) return openAdd();
      const op = e.target.closest('[data-cmp-open]');
      if (op) {
        const rect = op.getBoundingClientRect();
        pendingChip = { k: op.dataset.cmpOpen, rect, html: op.innerHTML, radius: Math.min(parseFloat(getComputedStyle(op).borderTopLeftRadius) || 22, rect.height / 2) };
        opened.add(op.dataset.cmpOpen);
        render(el);
        return;
      }
      const ex = e.target.closest('[data-cmp-ex]');
      if (ex) return addQuick('mercado', ex.dataset.cmpEx);
      if (e.target.closest('[data-cmp-clear]')) {
        const n = items().filter((i) => i.done).length;
        if (!(await confirmDialog({ title: `Limpar ${n} comprado${n > 1 ? 's' : ''}?`, message: `Os itens já comprados saem da lista${we(' dos dois', '')}.`, confirm: 'Limpar', danger: true, emoji: '' }))) return;
        await Promise.all([...el.querySelectorAll('.cmp-row.done')].map((li, i) => collapse(li, i * 35)));
        try { await funApi('/shop/clear-done', 'POST', {}); toast('Lista limpa.', { emoji: '' }); } catch (err) { toastError(err); }
        return;
      }
      const r = e.target.closest('[data-shop]');
      if (!r) return;
      const it = items().find((x) => x.id === r.dataset.shop);
      if (!it) return;
      try {
        if (e.target.closest('[data-cmp-toggle]')) { pulseId = it.id; await funApi(`/shop/${it.id}`, 'PUT', { done: !it.done }); return; }
        if (e.target.closest('[data-cmp-edit]')) return openEdit(it);
        if (e.target.closest('[data-cmp-del]')) {
          const copy = { name: it.name, category: it.category, qty: it.qty || '', price: it.priceCents ? it.priceCents / 100 : undefined, url: it.url || '' };
          await collapse(r);
          try { await funApi(`/shop/${it.id}`, 'DELETE'); } catch (err2) { reopen(r); throw err2; }
          toast(`“${it.name}” saiu da lista.`, { emoji: '', action: 'Desfazer', onAction: () => funApi('/shop', 'POST', copy).catch(toastError) });
        }
      } catch (err) { toastError(err); }
    });
  },
});
