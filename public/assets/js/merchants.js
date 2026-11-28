// Estabelecimentos salvos: a lista sai dos próprios lançamentos (o app "lembra" sozinho)
// e pode ser editada (renomear em todos os lançamentos) ou limpa (tirar das sugestões).
import { state, category, renameMerchant, hideMerchant } from './store.js';
import { brandOf, brandIcon } from './brands.js';
import { esc, norm } from './fmt.js';
import { toast, toastError } from './ui.js';
import { gi } from './glyphs.js';

export const mkey = (s) => norm(s).replace(/[^a-z0-9]/g, '');

/** Estabelecimentos usados: grafia mais usada, quantas vezes e a última categoria e nome. */
export function merchantMemory() {
  const hidden = new Set(state.merchants?.hidden || []);
  const map = new Map();
  const txs = state.transactions.filter((t) => t.kind === 'expense' && t.merchant && !t.masked)
    .sort((a, b) => (a.createdAt || a.date || '').localeCompare(b.createdAt || b.date || ''));
  for (const t of txs) {
    const label = t.merchant.trim();
    const k = mkey(label);
    if (!k || hidden.has(k)) continue;
    const e = map.get(k) || { spell: new Map(), n: 0 };
    e.n += 1;
    e.spell.set(label, (e.spell.get(label) || 0) + 1);
    Object.assign(e, { category: t.category, name: t.name, last: t.createdAt || t.date });
    map.set(k, e);
  }
  return [...map.entries()]
    .map(([key, e]) => ({ key, label: [...e.spell.entries()].sort((a, b) => b[1] - a[1])[0][0], n: e.n, category: e.category, name: e.name, last: e.last }))
    .sort((a, b) => b.n - a.n || (b.last || '').localeCompare(a.last || ''));
}

/**
 * Lista completa com busca, editar e apagar.
 * @param el onde desenhar
 * @param opts.onPick(m) chamado ao tocar num estabelecimento (opcional)
 * @param opts.onChange() chamado depois de renomear/apagar
 */
export function mountMerchantManager(el, { onPick, onChange } = {}) {
  let q = '';
  let editing = null;
  let confirming = null;
  const draw = () => {
    const all = merchantMemory();
    const list = q ? all.filter((m) => mkey(m.label).includes(mkey(q))) : all;
    el.innerHTML = `
      <div class="mm-search">${gi('search')}<input type="search" class="mm-q" placeholder="Buscar estabelecimento…" value="${esc(q)}" aria-label="Buscar estabelecimento" autocomplete="off"></div>
      ${list.length ? `<ul class="mm-list">${list.map((m) => {
        const cat = category('expense', m.category);
        if (editing === m.key) {
          return `<li class="mm-row editing"><input class="input mm-edit" value="${esc(m.label)}" maxlength="60" aria-label="Novo nome de ${esc(m.label)}">
            <button type="button" class="btn btn-lime btn-sm" data-mm-save="${esc(m.key)}">Salvar</button><button type="button" class="btn btn-soft btn-sm" data-mm-cancel>Cancelar</button></li>`;
        }
        if (confirming === m.key) {
          return `<li class="mm-row confirm"><span class="mm-name"><span>Apagar <b>${esc(m.label)}</b> das sugestões?</span><small>Os lançamentos continuam como estão.</small></span>
            <button type="button" class="btn btn-danger btn-sm" data-mm-hide="${esc(m.label)}">Apagar</button><button type="button" class="btn btn-soft btn-sm" data-mm-cancel>Não</button></li>`;
        }
        return `<li class="mm-row">
          <button type="button" class="mm-name" ${onPick ? `data-mm-pick="${esc(m.label)}"` : 'tabindex="-1"'}>
            <span class="mm-ico${brandOf(m.label) ? ' has-brand' : ''}">${brandOf(m.label) ? brandIcon(brandOf(m.label)) : esc(cat?.emoji || '🏪')}</span><span class="mm-txt"><b>${esc(m.label)}</b><small>${esc(cat?.label || 'Sem categoria')} · ${m.n} ${m.n === 1 ? 'lançamento' : 'lançamentos'}</small></span>
          </button>
          <button type="button" class="icon-btn" data-mm-edit="${esc(m.key)}" aria-label="Renomear ${esc(m.label)}">${gi('pencil')}</button>
          <button type="button" class="icon-btn" data-mm-ask="${esc(m.key)}" aria-label="Apagar ${esc(m.label)}">${gi('trash')}</button>
        </li>`;
      }).join('')}</ul>` : `<p class="mm-empty">${q ? 'Nenhum estabelecimento com esse nome.' : 'Ainda não há estabelecimentos salvos. Eles aparecem aqui conforme vocês lançam.'}</p>`}`;
    const ed = el.querySelector('.mm-edit');
    if (ed) { ed.focus(); ed.select(); }
  };
  el.addEventListener('input', (e) => {
    if (!e.target.classList.contains('mm-q')) return;
    q = e.target.value;
    const pos = e.target.selectionStart;
    draw();
    const i = el.querySelector('.mm-q'); i.focus(); i.setSelectionRange(pos, pos);
  });
  el.addEventListener('keydown', (e) => {
    if (e.target.classList.contains('mm-edit')) {
      if (e.key === 'Enter') { e.preventDefault(); el.querySelector('[data-mm-save]')?.click(); }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); editing = null; draw(); }
    }
  });
  el.addEventListener('click', async (e) => {
    const t = (sel) => e.target.closest(sel);
    if (t('[data-mm-pick]')) return onPick?.(merchantMemory().find((m) => m.label === t('[data-mm-pick]').dataset.mmPick));
    if (t('[data-mm-edit]')) { editing = t('[data-mm-edit]').dataset.mmEdit; confirming = null; return draw(); }
    if (t('[data-mm-ask]')) { confirming = t('[data-mm-ask]').dataset.mmAsk; editing = null; return draw(); }
    if (t('[data-mm-cancel]')) { editing = null; confirming = null; return draw(); }
    const sv = t('[data-mm-save]');
    if (sv) {
      const from = merchantMemory().find((m) => m.key === sv.dataset.mmSave);
      const to = el.querySelector('.mm-edit').value.trim();
      if (!from || !to) return;
      sv.disabled = true;
      try {
        const r = await renameMerchant(from.label, to);
        toast(`${r.renamed} ${r.renamed === 1 ? 'lançamento atualizado' : 'lançamentos atualizados'} para "${r.name}"`, { emoji: '✏️' });
        editing = null; draw(); onChange?.();
      } catch (err) { sv.disabled = false; toastError(err); }
      return;
    }
    const hd = t('[data-mm-hide]');
    if (hd) {
      hd.disabled = true;
      try { await hideMerchant(hd.dataset.mmHide); toast('Estabelecimento apagado das sugestões', { emoji: '🗑️' }); confirming = null; draw(); onChange?.(); } catch (err) { hd.disabled = false; toastError(err); }
    }
  });
  draw();
  return { redraw: draw };
}
