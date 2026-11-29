// Seleção de vários lançamentos: marcar tudo / desmarcar tudo e ações em lote
// (Paguei, Não paguei, Excluir). Funciona em qualquer lista com linhas .tx[data-tx].
import { state, bulkTx, createTxBulk } from './store.js';
import { money } from './fmt.js';
import { confirmDialog, toast, toastError, confetti, settleFixed } from './ui.js';

let active = null; // { root, picked: Map<key, {id, month}>, bar, observer }

const keyOf = (row) => `${row.dataset.tx}|${row.dataset.ym || ''}`;
const selectable = (root) => [...root.querySelectorAll(`${root.dataset.bulkScope || ''} .tx[data-tx]`.trim())].filter((r) => !r.classList.contains('surprise-row') && !r.closest('.tx-focus'));
const txOf = (id) => state.transactions.find((t) => t.id === id);

/** Botão "Selecionar" (coloque perto da lista). */
export const selectButtonHtml = (cls = 'btn btn-ghost btn-sm') => `<button type="button" class="${cls} bulk-start" data-bulk-start aria-pressed="false">☑️ Selecionar</button>`;

function paint() {
  if (!active) return;
  const rows = selectable(active.root);
  const present = new Set(rows.map(keyOf));
  // o que saiu da lista (filtro, mês) deixa de contar
  for (const k of [...active.picked.keys()]) if (!present.has(k)) active.picked.delete(k);
  rows.forEach((r) => {
    const on = active.picked.has(keyOf(r));
    r.classList.toggle('sel', on);
    r.setAttribute('aria-selected', String(on));
  });
  const n = active.picked.size;
  const all = rows.length && n === rows.length;
  document.querySelectorAll('[data-bulk-start]').forEach((b) => { b.setAttribute('aria-pressed', 'true'); b.textContent = '✕ Cancelar'; });
  const bar = active.bar;
  bar.querySelector('[data-bulk-count]').textContent = n ? `${n} selecionado${n > 1 ? 's' : ''}` : 'Toque para selecionar';
  const total = [...active.picked.values()].reduce((s, p) => {
    const t = txOf(p.id);
    if (!t) return s;
    const row = active.root.querySelector(`.tx[data-tx="${CSS.escape(p.id)}"]`);
    const cents = Number(row?.dataset.cents) || t.amountCents;
    return s + (t.kind === 'income' ? cents : -cents);
  }, 0);
  bar.querySelector('[data-bulk-total]').textContent = n ? `${total < 0 ? '−' : '+'}${money(Math.abs(total))}` : '';
  const allBtn = bar.querySelector('[data-bulk-all]');
  allBtn.textContent = all ? 'Desmarcar tudo' : `Marcar tudo${rows.length ? ` (${rows.length})` : ''}`;
  allBtn.dataset.mode = all ? 'none' : 'all';
  const exp = [...active.picked.values()].some((p) => txOf(p.id)?.kind === 'expense');
  bar.querySelectorAll('[data-bulk]').forEach((b) => { b.disabled = !n || (b.dataset.bulk !== 'delete' && !exp); });
}

function stop() {
  if (!active) return;
  active.observer.disconnect();
  active.root.classList.remove('selecting');
  active.root.querySelectorAll('.tx.sel').forEach((r) => { r.classList.remove('sel'); r.removeAttribute('aria-selected'); });
  document.querySelectorAll('[data-bulk-start]').forEach((b) => { b.setAttribute('aria-pressed', 'false'); b.textContent = '☑️ Selecionar'; });
  active.bar.classList.add('out');
  const bar = active.bar;
  setTimeout(() => bar.remove(), 220);
  document.documentElement.classList.remove('bulk-on');
  active = null;
}

async function run(action) {
  const items = [...active.picked.values()];
  const n = items.length;
  if (action === 'delete') {
    const monthly = items.some((p) => txOf(p.id)?.recurrence === 'mensal');
    const ok = await confirmDialog({
      title: `Excluir ${n} lançamento${n > 1 ? 's' : ''}?`,
      message: `${monthly ? 'Contas que se repetem somem de TODOS os meses. ' : ''}Parcelados somem com todas as parcelas. Você pode desfazer logo em seguida.`,
      confirm: 'Excluir', danger: true, emoji: '🗑️',
    });
    if (!ok) return;
  }
  const bar = active.bar;
  bar.classList.add('busy');
  try {
    const r = await bulkTx(action, items);
    stop();
    settleFixed();
    const skip = r.skipped ? ` (${r.skipped} não ${r.skipped > 1 ? 'puderam' : 'pôde'})` : '';
    if (action === 'delete') {
      const deleted = r.deleted;
      toast(`${r.done} lançamento${r.done > 1 ? 's' : ''} excluído${r.done > 1 ? 's' : ''}.${skip}`, {
        emoji: '🗑️', action: 'Desfazer', duration: 7000,
        onAction: () => createTxBulk(deleted).then(() => toast('Lançamentos restaurados!', { emoji: '↩️' })).catch(toastError),
      });
    } else if (action === 'pay') {
      confetti({ count: Math.min(140, 40 + r.done * 10), say: `${r.done} conta${r.done > 1 ? 's' : ''} paga${r.done > 1 ? 's' : ''}!` });
      toast(`${r.done} marcada${r.done > 1 ? 's' : ''} como paga${r.done > 1 ? 's' : ''}.${skip}`, { emoji: '✅' });
    } else {
      toast(`${r.done} voltou${r.done > 1 ? 'aram' : ''} para “a pagar”.${skip}`, { emoji: '↩️' });
    }
  } catch (err) { bar.classList.remove('busy'); toastError(err); }
}

function start(root) {
  if (active) stop();
  const bar = document.createElement('div');
  bar.className = 'bulk-bar';
  bar.setAttribute('role', 'toolbar');
  bar.setAttribute('aria-label', 'Ações com os lançamentos selecionados');
  bar.innerHTML = `
    <div class="bb-top"><span class="bb-count"><b data-bulk-count></b><small data-bulk-total></small></span>
      <button type="button" class="btn btn-soft btn-sm" data-bulk-all>Marcar tudo</button>
      <button type="button" class="icon-btn bb-close" data-bulk-stop aria-label="Sair da seleção" title="Sair da seleção">✕</button></div>
    <div class="bb-acts">
      <button type="button" class="btn btn-lime btn-sm" data-bulk="pay">✅ Paguei</button>
      <button type="button" class="btn btn-soft btn-sm" data-bulk="unpay">↩️ Não paguei</button>
      <button type="button" class="btn btn-danger btn-sm" data-bulk="delete">🗑️ Excluir</button>
    </div>`;
  document.body.append(bar);
  const observer = new MutationObserver(() => { if (active) requestAnimationFrame(paint); });
  observer.observe(root, { childList: true, subtree: true });
  active = { root, picked: new Map(), bar, observer };
  root.classList.add('selecting');
  document.documentElement.classList.add('bulk-on');
  document.querySelectorAll('[data-bulk-start]').forEach((b) => { b.setAttribute('aria-pressed', 'true'); b.textContent = '✕ Cancelar'; });
  bar.addEventListener('click', (e) => {
    if (e.target.closest('[data-bulk-stop]')) return stop();
    const all = e.target.closest('[data-bulk-all]');
    if (all) {
      if (all.dataset.mode === 'all') selectable(root).forEach((r) => active.picked.set(keyOf(r), { id: r.dataset.tx, month: r.dataset.ym || undefined }));
      else active.picked.clear();
      return paint();
    }
    const act = e.target.closest('[data-bulk]');
    if (act && !act.disabled) run(act.dataset.bulk);
  });
  paint();
}

/** Liga a seleção numa lista. `root` contém as linhas .tx e o botão [data-bulk-start]. */
export function mountBulkSelect(root, scope = '') {
  if (root.dataset.bulkBound) return;
  root.dataset.bulkBound = '1';
  if (scope) root.dataset.bulkScope = scope;
  // na seleção, tocar na linha marca/desmarca (não abre o zoom nem os botões da linha)
  root.addEventListener('click', (e) => {
    const startBtn = e.target.closest('[data-bulk-start]');
    if (startBtn) { e.preventDefault(); return active?.root === root ? stop() : start(root); }
    if (!active || active.root !== root) return;
    const row = e.target.closest('.tx[data-tx]');
    if (!row || row.classList.contains('surprise-row') || !selectable(root).includes(row)) return;
    e.preventDefault();
    e.stopPropagation();
    const k = keyOf(row);
    if (active.picked.has(k)) active.picked.delete(k);
    else active.picked.set(k, { id: row.dataset.tx, month: row.dataset.ym || undefined });
    paint();
  }, true);
  root.addEventListener('keydown', (e) => {
    if (!active || active.root !== root) return;
    if (e.key === 'Escape') stop();
    if ((e.key === ' ' || e.key === 'Enter') && e.target.matches?.('.tx[data-tx]')) { e.preventDefault(); e.target.click(); }
  });
}

// sair da seleção ao trocar de página/mês
addEventListener('pagehide', () => stop());
