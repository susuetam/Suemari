// Lista de compras do casal: mercado, farmácia e mais, com categorias, preço estimado e "comprado".
import { state, funApi, we } from './store.js';
import { esc, money, parseMoney } from './fmt.js';
import { $, modal, toast, toastError, confirmDialog } from './ui.js';
import { ICON } from './icons.js';
import { enableDragScroll } from './dragscroll.js';

export const SHOP_CATS = [
  ['mercado', '🛒', 'Mercado'], ['farmacia', '💊', 'Farmácia'], ['hortifruti', '🥬', 'Hortifrúti'],
  ['casa', '🏠', 'Casa'], ['pet', '🐾', 'Pet'], ['presentes', '🎁', 'Presentes'], ['outros', '📦', 'Outros'],
];
const CAT = Object.fromEntries(SHOP_CATS.map(([k, e, l]) => [k, { emoji: e, label: l }]));
const EXAMPLES = { todas: ['Leite', 'Dipirona', 'Ração'], mercado: ['Leite', 'Arroz', 'Café'], farmacia: ['Dipirona', 'Band-aid', 'Protetor solar'], hortifruti: ['Banana', 'Tomate', 'Alface'], casa: ['Papel higiênico', 'Detergente', 'Lâmpada'], pet: ['Ração', 'Areia', 'Petisco'], presentes: ['Cartão', 'Flores', 'Lembrancinha'], outros: ['Pilhas', 'Fita adesiva', 'Pasta de dente'] };
let cat = 'todas';

const items = () => state.fun?.shopping?.items || [];
const catOf = (it) => (CAT[it.category] ? it.category : 'outros');

function itemRow(it) {
  const c = CAT[catOf(it)];
  return `<div class="shop-item ${it.done ? 'done' : ''}" data-shop="${esc(it.id)}">
    <button type="button" class="shop-check" data-shop-toggle role="checkbox" aria-checked="${it.done ? 'true' : 'false'}" aria-label="${it.done ? 'Desmarcar' : 'Marcar como comprado'}: ${esc(it.name)}">${it.done ? ICON.check : ''}</button>
    <div class="shop-main">
      <span class="shop-name">${esc(it.name)}</span>
      <span class="shop-meta">${cat === 'todas' ? `<span class="shop-tag" title="${esc(c.label)}">${c.emoji} ${esc(c.label)}</span>` : ''}${it.qty ? `<span class="shop-qty">${esc(it.qty)}</span>` : ''}${it.priceCents ? `<span class="shop-price num">${money(it.priceCents)}</span>` : ''}</span>
    </div>
    <div class="shop-acts">
      ${it.url ? `<a class="icon-btn" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer nofollow" title="Abrir link" aria-label="Abrir link de ${esc(it.name)}">🔗</a>` : ''}
      <button type="button" class="icon-btn" data-shop-edit title="Editar" aria-label="Editar ${esc(it.name)}">${ICON.edit}</button>
      <button type="button" class="icon-btn danger-ico" data-shop-del title="Apagar" aria-label="Apagar ${esc(it.name)}">${ICON.trash}</button>
    </div>
  </div>`;
}

/** Liga o arraste com o mouse nas fileiras de categorias (idempotente; chame depois de cada render). */
export function bindShopChips(el) { el.querySelectorAll('.shop-chips').forEach(enableDragScroll); }

export function shopSection() {
  const all = items();
  const open = all.filter((i) => !i.done);
  const shown = all.filter((i) => cat === 'todas' || catOf(i) === cat);
  const list = [...shown.filter((i) => !i.done), ...shown.filter((i) => i.done)];
  const doneN = shown.filter((i) => i.done).length;
  const est = open.filter((i) => i.priceCents).reduce((s, i) => s + i.priceCents, 0);
  const countOf = (k) => open.filter((i) => catOf(i) === k).length;
  const chip = (k, label) => {
    const n = k === 'todas' ? open.length : countOf(k);
    return `<button type="button" class="shop-chip ${cat === k ? 'on' : ''}" data-shop-cat="${k}" aria-pressed="${cat === k}">${label}${n ? `<span class="shop-n">${n}</span>` : ''}</button>`;
  };
  const addCat = cat === 'todas' ? 'mercado' : cat;
  return `<div class="card shop-card" id="compras" style="margin-bottom:1.1rem">
    <div class="card-head"><div><h3>🛒 Lista de compras</h3><p class="small muted">${open.length ? `${open.length} ite${open.length > 1 ? 'ns' : 'm'} para comprar${est ? ` · ${money(est)} estimados` : ''}. ${we('Vocês dois veem a mesma lista.', 'Anote o que falta comprar.')}` : we('Anotem o que falta comprar. Vocês dois veem a mesma lista.', 'Anote o que falta comprar.')}</p></div></div>
    <div class="shop-chips" role="group" aria-label="Categorias">${chip('todas', 'Todas')}${SHOP_CATS.map(([k, e, l]) => chip(k, `${e} ${esc(l)}`)).join('')}</div>
    <form class="shop-add" data-shop-add autocomplete="off">
      <input class="input" name="shopname" maxlength="60" placeholder="${esc(CAT[addCat].emoji)} Adicionar em ${esc(CAT[addCat].label)}…" aria-label="Novo item da lista de compras em ${esc(CAT[addCat].label)}">
      <button class="btn btn-lime shop-add-btn" type="submit" aria-label="Adicionar item">＋</button>
    </form>
    ${list.length ? `<div class="shop-list">${list.map(itemRow).join('')}</div>` : `<div class="shop-empty"><p class="small muted">${all.length ? `Nada em ${esc(CAT[cat]?.label || 'esta categoria')} por enquanto.` : 'A lista está vazia. Que tal começar por um destes?'}</p><div class="shop-ex">${EXAMPLES[cat].map((n) => `<button type="button" class="qchip" data-shop-ex="${esc(n)}">＋ ${esc(n)}</button>`).join('')}</div></div>`}
    ${doneN ? `<div class="shop-foot"><button type="button" class="btn btn-ghost btn-sm" data-shop-clear>Limpar comprados (${doneN})</button></div>` : ''}
  </div>`;
}

/** Usado pelo chat do Patolino: põe um produto achado na lista de compras. */
export async function addToShopList({ name, category = 'casa', priceCents = null, url = '' }) {
  const body = { name: String(name || '').trim().slice(0, 60), category };
  if (priceCents > 0) body.price = priceCents / 100;
  if (url) body.url = url;
  return funApi('/shop', 'POST', body);
}

export function openEdit(it) {
  const { root, close } = modal({
    title: 'Editar item',
    size: 'sm',
    body: `<div class="field"><label for="sf-name">Item</label><input class="input" id="sf-name" maxlength="60" value="${esc(it.name)}"></div>
      <div class="field"><label for="sf-cat">Categoria</label><select class="input" id="sf-cat">${SHOP_CATS.map(([k, e, l]) => `<option value="${k}" ${catOf(it) === k ? 'selected' : ''}>${e} ${esc(l)}</option>`).join('')}</select></div>
      <div class="field"><label for="sf-qty">Quantidade <span class="opt">(opcional)</span></label><input class="input" id="sf-qty" maxlength="12" value="${esc(it.qty || '')}" placeholder="Ex.: 2, 1 kg"></div>
      <div class="field"><label for="sf-price">Preço estimado <span class="opt">(opcional)</span></label><div class="money-input"><span>R$</span><input class="input num" id="sf-price" inputmode="decimal" placeholder="0,00" value="${it.priceCents ? (it.priceCents / 100).toFixed(2).replace('.', ',') : ''}"></div></div>
      <div class="field"><label for="sf-url">Link <span class="opt">(opcional)</span></label><input class="input" id="sf-url" type="url" inputmode="url" maxlength="300" value="${esc(it.url || '')}" placeholder="https://…"></div>
      <p class="hint" id="sf-err" style="color:var(--bad);font-weight:700"></p>`,
    foot: '<button class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-primary" data-ssave>Salvar</button>',
  });
  root.addEventListener('click', async (e) => {
    if (!e.target.closest('[data-ssave]')) return;
    const name = $('#sf-name', root).value.trim();
    const priceRaw = $('#sf-price', root).value.trim();
    const price = priceRaw ? parseMoney(priceRaw) : null;
    if (!name) { $('#sf-err', root).textContent = 'Dê um nome ao item.'; return; }
    if (priceRaw && !(price > 0)) { $('#sf-err', root).textContent = 'Preço inválido.'; return; }
    try {
      await funApi(`/shop/${it.id}`, 'PUT', { name, category: $('#sf-cat', root).value, qty: $('#sf-qty', root).value.trim(), price: price ? price / 100 : null, url: $('#sf-url', root).value.trim() });
      close();
      toast('Item atualizado.', { emoji: '🛒' });
    } catch (err) { $('#sf-err', root).textContent = err.message; }
  });
}

async function add(el, name) {
  const n = name.trim();
  if (!n) return;
  try {
    await funApi('/shop', 'POST', { name: n, category: cat === 'todas' ? 'mercado' : cat });
  } catch (err) { toastError(err); }
  el.querySelector('.shop-add input')?.focus({ preventScroll: true });
}

export function bindShop(el) {
  el.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-shop-add]');
    if (!f) return;
    e.preventDefault();
    const inp = f.elements.shopname;
    const v = inp.value;
    inp.value = '';
    add(el, v);
  });
  el.addEventListener('click', async (e) => {
    const chip = e.target.closest('[data-shop-cat]');
    if (chip) { cat = chip.dataset.shopCat; el.querySelector('.shop-card').outerHTML = shopSection(); bindShopChips(el); return; }
    const ex = e.target.closest('[data-shop-ex]');
    if (ex) return add(el, ex.dataset.shopEx);
    if (e.target.closest('[data-shop-clear]')) {
      const n = items().filter((i) => i.done && (cat === 'todas' || catOf(i) === cat)).length;
      const label = cat === 'todas' ? 'todas as categorias' : CAT[cat].label;
      if (!(await confirmDialog({ title: `Limpar ${n} comprado${n > 1 ? 's' : ''}?`, message: `Os itens já comprados de ${label} saem da lista${we(' dos dois', '')}.`, confirm: 'Limpar', danger: true, emoji: '🧹' }))) return;
      try { await funApi('/shop/clear-done', 'POST', cat === 'todas' ? {} : { category: cat }); toast('Lista limpa.', { emoji: '🧹' }); } catch (err) { toastError(err); }
      return;
    }
    const row = e.target.closest('[data-shop]');
    if (!row) return;
    const it = items().find((x) => x.id === row.dataset.shop);
    if (!it) return;
    try {
      if (e.target.closest('[data-shop-toggle]')) { await funApi(`/shop/${it.id}`, 'PUT', { done: !it.done }); return; }
      if (e.target.closest('[data-shop-edit]')) return openEdit(it);
      if (e.target.closest('[data-shop-del]')) {
        await funApi(`/shop/${it.id}`, 'DELETE');
        toast(`“${it.name}” saiu da lista.`, { emoji: '🗑️' });
      }
    } catch (err) { toastError(err); }
  });
}
