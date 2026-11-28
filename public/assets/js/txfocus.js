// Modo foco: tocar num lançamento dá um zoom no card, o fundo fica desfocado e aparecem os detalhes.
import { state, category, method, onChange } from './store.js';
import { esc, money, dateLabel, monthLabel, addMonths } from './fmt.js';
import { isMonthly, entriesFor, occurrence } from './domain.js';
import { avatarHtml } from './avatars.js';
import { txRow, bindTxActions, txTime } from './txrow.js';
import { sound } from './ui.js';

const reduce = () => document.documentElement.classList.contains('reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const IGNORE = 'button, a, input, select, textarea, label, summary, .peek, .peek-track, [data-act], [contenteditable]';
const CLOSE_ACTS = new Set(['edit', 'dup', 'del', 'end', 'resume', 'skip']);
let open = null;

const userName = (email) => state.users.find((u) => u.email === email)?.name || '';
const userAv = (email) => { const u = state.users.find((x) => x.email === email); return u ? `<span class="avatar ${u.color}">${avatarHtml(u.avatar)}</span>` : ''; };

function entryFor(tx, ym) {
  if (!ym) return null;
  return entriesFor(tx, addMonths(ym, 1)).find((x) => x.ym === ym) || null;
}

function details(tx, entry) {
  const isExp = tx.kind === 'expense';
  const c = category(tx.kind, tx.category);
  const rows = [];
  const add = (icon, label, value) => value && rows.push(`<div class="fd-row"><span class="fd-ico" aria-hidden="true">${icon}</span><span class="fd-l">${label}</span><span class="fd-v">${value}</span></div>`);
  add('🏷️', 'Categoria', `${esc(c.emoji)} ${esc(c.label)}`);
  if (isExp) {
    const m = method(tx.paymentMethod);
    const card = tx.card && state.catalog.CARDS.find((x) => x.key === tx.card);
    add(m.emoji, 'Pagamento', card ? `Crédito ${esc(card.label)}${tx.installments > 1 ? ` · ${tx.installments}x de ${money(Math.round(tx.amountCents / tx.installments))}` : ''}` : esc(m.label));
    if (tx.cardDueDate) add('🧾', 'Fatura', esc(monthLabel(tx.cardDueDate.slice(0, 7))));
  }
  if (tx.merchant) add('🏪', 'Estabelecimento', esc(tx.merchant));
  add('📅', isExp ? 'Data da compra' : 'Data', `${esc(dateLabel(tx.date, { weekday: true }))} · ${esc(txTime(tx))}`);
  if (entry && entry.n > 1) add('🔢', 'Parcela', `${entry.inst} de ${entry.n} · total ${money(tx.amountCents)}`);
  if (isMonthly(tx)) add('🔁', 'Repete', tx.endMonth ? `até ${esc(monthLabel(tx.endMonth))}` : 'todo mês');
  const isBill = isExp && (tx.type === 'fixo' || tx.dueDate);
  if (isBill) {
    const oc = occurrence(tx, entry, state.today);
    if (oc?.due) add(oc.paid ? '✅' : oc.late ? '⚠️' : '⏳', 'Situação', oc.paid ? `paga${tx.paidAt ? ` em ${esc(dateLabel(tx.paidAt))}` : ''}${tx.paidBy ? ` por ${esc(userName(tx.paidBy))}` : ''}` : oc.confirm ? `descontou ${esc(dateLabel(oc.due))} · confirme` : `${oc.late ? 'atrasada · venceu' : 'vence'} ${esc(dateLabel(oc.due))}`);
  }
  add('👤', 'De quem', tx.owner === 'casal' ? '💞 Casal' : `${userAv(tx.owner)} ${esc(userName(tx.owner))}`);
  if (isExp && tx.owner === 'casal') add('💳', 'Quem pagou', tx.payer ? `${userAv(tx.payer)} ${esc(userName(tx.payer))}` : 'ainda ninguém');
  if (tx.precision === 'estimado') add('≈', 'Valor', 'estimado');
  if (tx.createdBy) add('✍️', 'Lançado por', `${userAv(tx.createdBy)} ${esc(userName(tx.createdBy))}${tx.createdAt ? ` · ${esc(dateLabel(tx.createdAt.slice(0, 10)))}` : ''}`);
  const note = tx.description && !/^Importado:/.test(tx.description) ? tx.description : '';
  return `${note ? `<p class="fd-note">“${esc(note)}”</p>` : ''}<div class="fd-list">${rows.join('')}</div>`;
}

function paint(box, tx, entry) {
  box.querySelector('.tf-card').innerHTML = txRow(tx, entry);
  box.querySelector('.tf-details').innerHTML = details(tx, entry);
}

function openFocus(row) {
  const tx = state.transactions.find((t) => t.id === row.dataset.tx);
  if (!tx || tx.masked || open) return;
  const ym = row.dataset.ym;
  let entry = entryFor(tx, ym);
  const from = row.getBoundingClientRect();

  const box = document.createElement('div');
  box.className = 'tx-focus';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', `Detalhes de ${tx.name}`);
  box.innerHTML = `<div class="tf-back" data-tf-close></div>
    <button type="button" class="tf-x" data-tf-close aria-label="Fechar">✕</button>
    <div class="tf-scroll"><div class="tf-stage">
      <div class="tf-card"></div>
      <div class="tf-details"></div>
      <p class="tf-hint">${matchMedia('(pointer: coarse)').matches ? 'Toque fora ou arraste para baixo para fechar' : 'Clique fora ou aperte Esc para fechar'}</p>
    </div></div>`;
  paint(box, tx, entry);
  document.body.append(box);
  document.documentElement.classList.add('tf-open');
  row.classList.add('tf-source');
  bindTxActions(box.querySelector('.tf-card'));

  // zoom: o card sai exatamente de onde estava e cresce até o centro (FLIP)
  const card = box.querySelector('.tf-card');
  const to = card.getBoundingClientRect();
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  const s = from.width / to.width;
  if (!reduce()) {
    card.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s})`, borderRadius: '20px' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.25,1.15)' });
    box.querySelector('.tf-details').animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 140, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'backwards' });
  }
  requestAnimationFrame(() => box.classList.add('in'));
  try { sound?.('pop'); } catch { /* ok */ }

  const off = onChange(() => {
    const t = state.transactions.find((x) => x.id === tx.id);
    if (!t) return close();
    entry = entryFor(t, ym);
    paint(box, t, entry);
  });
  const prevFocus = document.activeElement;
  box.querySelector('.tf-x').focus({ preventScroll: true });

  function close() {
    if (!open) return;
    open = null;
    off();
    document.removeEventListener('keydown', onKey);
    box.classList.remove('in');
    box.classList.add('out');
    const src = document.querySelector(`.tf-source[data-tx="${CSS.escape(tx.id)}"]`) || row;
    const back = src.isConnected ? src.getBoundingClientRect() : null;
    const now = card.getBoundingClientRect();
    const done = () => {
      box.remove();
      document.documentElement.classList.remove('tf-open');
      document.querySelectorAll('.tf-source').forEach((el) => el.classList.remove('tf-source'));
      if (prevFocus?.isConnected) prevFocus.focus?.({ preventScroll: true });
    };
    if (reduce() || !back || !back.width) { setTimeout(done, reduce() ? 0 : 200); return; }
    card.animate([{ transform: 'none' }, { transform: `translate(${back.left - now.left}px, ${back.top - now.top}px) scale(${back.width / now.width})`, borderRadius: '20px' }], { duration: 300, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    setTimeout(done, 290);
  }
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);

  box.addEventListener('click', (e) => {
    if (e.target.closest('[data-tf-close]')) return close();
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act && CLOSE_ACTS.has(act)) close(); // editar/excluir etc. seguem normalmente após fechar
    else if (!e.target.closest('.tf-card, .tf-details') && e.target.closest('.tf-scroll')) close();
  });

  // arrastar para baixo fecha (quando está no topo)
  const scroller = box.querySelector('.tf-scroll');
  let y0 = null;
  scroller.addEventListener('touchstart', (e) => { y0 = scroller.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
  scroller.addEventListener('touchmove', (e) => {
    if (y0 === null) return;
    const dy = e.touches[0].clientY - y0;
    if (dy > 0) box.querySelector('.tf-stage').style.transform = `translateY(${dy * 0.5}px)`;
  }, { passive: true });
  scroller.addEventListener('touchend', (e) => {
    if (y0 === null) return;
    const dy = (e.changedTouches[0]?.clientY ?? y0) - y0;
    y0 = null;
    const stage = box.querySelector('.tf-stage');
    if (dy > 110) { stage.style.transform = ''; close(); } else { stage.style.transition = 'transform .25s'; stage.style.transform = ''; setTimeout(() => { stage.style.transition = ''; }, 260); }
  });

  open = { close };
}

export function mountTxFocus() {
  if (window.__txFocus) return;
  window.__txFocus = true;
  document.addEventListener('click', (e) => {
    const row = e.target.closest('.tx[data-tx]');
    if (!row || row.closest('.tx-focus') || row.classList.contains('surprise-row') || e.target.closest(IGNORE)) return;
    if (getSelection()?.toString()) return; // estava selecionando texto
    openFocus(row);
  });
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.tx[data-tx]')) { e.preventDefault(); openFocus(e.target); }
  });
}
