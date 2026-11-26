import { mountPage } from '../shell.js';
import { state, category, updateCard, payInvoice } from '../store.js';
import { cardUsage, cardInvoices, cardInsights, cardInvoiceDue, CARD_KEYS, monthlyActiveIn } from '../domain.js';
import { esc, money, pct, monthLabel, monthShort, dateLabel, daysBetween, ymOf, addMonths, parseMoney, centsToInput } from '../fmt.js';
import { $, modal, toast, toastError, confetti, pointsPop, countUp, emptyState } from '../ui.js';
import { txRow, bindTxActions } from '../txrow.js';
import { openTxForm } from '../txform.js';

// aparência de cada cartão (frente = foto do cartão de vocês; verso = cor da marca)
const LOOK = {
  itau: { img: '/assets/cards/itau.png', name: 'Itaú', grad: 'linear-gradient(135deg,#ff7a1a,#ec5a00 55%,#c94400)', glow: 'rgba(255,110,20,.55)' },
  picpay: { img: '/assets/cards/picpay.png', name: 'PicPay', grad: 'linear-gradient(135deg,#2be38a,#11c76f 55%,#0a9b55)', glow: 'rgba(17,199,111,.5)' },
};

let selected = (() => { try { return localStorage.getItem('suemari:card-sel') || 'itau'; } catch { return 'itau'; } })();
let flipped = false;
let openInvoice = null; // mês da fatura expandida na linha do tempo

const shortDate = (d) => d.split('-').reverse().slice(0, 2).join('/');

function cardFace(key, role) {
  const look = LOOK[key];
  const c = state.cards[key];
  const u = cardUsage(state, key);
  return `
  <div class="ccard ${role}" data-card="${key}" tabindex="0" role="button"
       aria-label="${role === 'active' ? `Cartão ${look.name}: toque para ${flipped ? 'ver a frente' : 'ver limite e datas'}` : `Mostrar cartão ${look.name}`}"
       style="--glow:${look.glow}">
    <div class="cc-inner ${role === 'active' && flipped ? 'flipped' : ''}">
      <div class="cc-face cc-front">
        <img src="${look.img}" alt="Cartão ${look.name}" draggable="false">
        <span class="cc-glare"></span>
        ${role === 'active' ? `<span class="cc-hint">${flipped ? '' : 'toque para virar ↻'}</span>` : ''}
      </div>
      <div class="cc-face cc-back" style="background:${look.grad}">
        <div class="cc-stripe"></div>
        <div class="cc-back-body">
          <div class="cc-row"><span>Disponível</span><b class="cc-big">${c.limitCents ? money(u.available) : '—'}</b></div>
          <div class="cc-meter"><i style="width:${Math.min(100, u.ratio * 100)}%"></i></div>
          <div class="cc-row small"><span>Usado ${money(u.used)}</span><span>Limite ${c.limitCents ? money(c.limitCents) : 'não definido'}</span></div>
          <div class="cc-row small cc-dates"><span>🔒 Fecha dia ${c.closingDay}</span><span>📅 Vence dia ${c.dueDay}</span></div>
        </div>
        <span class="cc-hint light">toque para voltar ↺</span>
      </div>
    </div>
  </div>`;
}

function render(el) {
  if (!state.cards) { el.innerHTML = emptyState('💳', 'Carregando cartões…'); return; }
  if (!CARD_KEYS.includes(selected)) selected = 'itau';
  const other = CARD_KEYS.find((k) => k !== selected);
  const c = state.cards[selected];
  const look = LOOK[selected];
  const u = cardUsage(state, selected);
  const invs = cardInvoices(state, selected, addMonths(u.openYm, -1), 7);
  const prev = invs[0];
  const open = invs.find((i) => i.isOpen);
  const next = invs.filter((i) => i.ym > open.ym);
  const showPrev = prev && prev.total && prev.status !== 'paga';
  const daysToClose = daysBetween(state.today, open.closing);
  const maxNext = Math.max(1, ...invs.slice(1).map((i) => i.total));
  const recent = state.transactions.filter((t) => t.paymentMethod === 'credito' && t.card === selected)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)).slice(0, 8);
  const subs = state.transactions.filter((t) => t.paymentMethod === 'credito' && t.card === selected && monthlyActiveIn(t, open.ym));
  const both = CARD_KEYS.map((k) => ({ k, u: cardUsage(state, k), c: state.cards[k] }));
  const totLimit = both.reduce((s, x) => s + (x.c.limitCents || 0), 0);
  const totUsed = both.reduce((s, x) => s + x.u.used, 0);

  el.innerHTML = `
  <div class="cards-top">
    <div class="card-switch" role="tablist" aria-label="Escolher cartão">
      ${CARD_KEYS.map((k) => `<button role="tab" aria-selected="${k === selected}" class="${k === selected ? 'on' : ''}" data-pick="${k}"><img src="${LOOK[k].img}" alt=""> ${LOOK[k].name}</button>`).join('')}
    </div>
    <div class="cards-total"><span>Os dois juntos</span><b class="num">${money(totUsed)}</b><small>${totLimit ? `de ${money(totLimit)} de limite (${pct(totUsed / totLimit)})` : 'usados nos cartões'}</small></div>
  </div>

  <div class="cards-hero">
    <div class="card-stage" id="stage" style="--glow:${look.glow}">
      ${cardFace(other, 'behind')}
      ${cardFace(selected, 'active')}
    </div>

    <div class="card-side">
      <div class="limit-box">
        <div class="lb-head"><span>Limite disponível · ${esc(look.name)}</span>${c.limitCents ? `<b class="tag ${u.ratio >= .9 ? 'bad' : u.ratio >= .7 ? 'warn' : 'good'}">${pct(u.ratio)} usado</b>` : ''}</div>
        <div class="lb-value num" data-count="${c.limitCents ? u.available : 0}">${c.limitCents ? money(u.available) : 'Defina o limite'}</div>
        <div class="lb-bar ${u.ratio >= .9 ? 'bad' : u.ratio >= .7 ? 'warn' : ''}"><i style="width:${Math.min(100, u.ratio * 100)}%"></i></div>
        <div class="lb-foot"><span>Usado <b>${money(u.used)}</b></span><span>Limite <b>${c.limitCents ? money(c.limitCents) : '—'}</b></span></div>
      </div>
      <div class="card-actions">
        <button class="btn btn-lime btn-lg" data-launch>＋ Lançar gasto no ${esc(look.name)}</button>
        <button class="btn btn-ghost" data-settings>⚙️ Limite e datas</button>
      </div>
      <p class="tiny muted">🔒 Fecha todo dia <b>${c.closingDay}</b> · 📅 vence todo dia <b>${c.dueDay}</b> · comprando hoje, cai na fatura de <b>${shortDate(u.nextDue)}</b></p>
    </div>
  </div>

  <div class="grid cols-2" style="margin-top:1.2rem">
    ${showPrev ? invoiceCard(prev, 'Fatura anterior') : ''}
    ${invoiceCard(open, 'Fatura aberta', daysToClose)}

    <div class="card">
      <div class="card-head"><h3>🔮 Próximas faturas</h3><span class="tag">toque para ver</span></div>
      <div class="timeline">
        ${next.map((i) => `<button class="tl-row ${openInvoice === i.ym ? 'open' : ''}" data-inv="${i.ym}">
          <span class="tl-m">${esc(monthShort(i.ym))}</span>
          <span class="tl-bar"><i style="width:${(i.total / maxNext) * 100}%"></i></span>
          <span class="tl-v num">${money(i.total)}</span></button>
          ${openInvoice === i.ym ? `<div class="tl-items">${i.items.length ? i.items.map((e) => itemLine(e)).join('') : '<p class="tiny muted">Nada nessa fatura ainda.</p>'}</div>` : ''}`).join('')}
      </div>
      <p class="tiny muted" style="margin-top:.6rem">Parcelas e assinaturas já comprometidas em cada mês.</p>
    </div>

    <div class="card">
      <div class="card-head"><h3>🧠 Dicas do ${esc(look.name)}</h3></div>
      <div class="insights">
        ${cardInsights(state, selected).map((i) => `<div class="insight ${i.tone}"><span>${i.emoji}</span><p>${i.cat ? esc(i.text).replace('__CAT__', `<b>${esc(category('expense', i.cat).label)}</b> (${money(i.cents)})`) : esc(i.text)}</p></div>`).join('')}
      </div>
    </div>

    ${subs.length ? `<div class="card span-2">
      <div class="card-head"><h3>🔁 Assinaturas no ${esc(look.name)}</h3><span class="tag">${money(subs.reduce((s, t) => s + t.amountCents, 0))}/mês</span></div>
      ${subs.map((t) => `<div class="sub-row"><span>${category('expense', t.category).emoji} ${esc(t.name)}</span><span class="muted small">dia ${Number(t.cardDueDate.slice(8))}</span><b class="num">${money(t.amountCents)}</b></div>`).join('')}
    </div>` : ''}

    <div class="card span-2">
      <div class="card-head"><h3>🧾 Últimas compras no ${esc(look.name)}</h3><a href="/app/historico">Histórico →</a></div>
      <div class="tx-list">${recent.length ? recent.map((t) => txRow(t)).join('') : emptyState('💳', 'Nenhuma compra neste cartão ainda', 'Use “Lançar gasto” para registrar a primeira.')}</div>
    </div>
  </div>`;

  el.querySelectorAll('[data-count]').forEach((k) => { if (Number(k.dataset.count)) countUp(k, Number(k.dataset.count), money); });
  bindTilt(el.querySelector('.ccard.active'));
}

function itemLine(e) {
  const t = e.tx;
  return `<div class="inv-item"><span>${category('expense', t.category).emoji} ${esc(t.name)}${e.monthly ? ' <span class="tag lime">mensal</span>' : e.n > 1 ? ` <span class="tag">${e.inst}/${e.n}</span>` : ''}</span><b class="num">${money(e.cents)}</b></div>`;
}

function invoiceCard(inv, title, daysToClose) {
  const status = {
    aberta: ['🟢', `Aberta · fecha ${daysToClose === 0 ? 'hoje' : daysToClose === 1 ? 'amanhã' : `em ${daysToClose} dias`}`, 'good'],
    fechada: ['🔒', `Fechada · vence ${dateLabel(inv.due)}`, 'warn'],
    atrasada: ['⚠️', `Venceu ${dateLabel(inv.due)}`, 'bad'],
    paga: ['✅', `Paga ${inv.paid ? `em ${dateLabel(inv.paid.paidAt)}` : ''}${inv.paid?.onTime ? ' · em dia' : ''}`, 'good'],
    futura: ['🗓️', 'Ainda não abriu', ''],
    vazia: ['—', 'Sem gastos', ''],
  }[inv.status];
  return `
  <div class="card invoice ${inv.status}">
    <div class="card-head"><div><h3>💳 ${esc(title)} · ${esc(monthLabel(inv.ym))}</h3><span class="tag ${status[2]}">${status[0]} ${esc(status[1])}</span></div>
      <button class="paycheck ${inv.paid ? 'on' : ''}" data-pay-inv="${inv.ym}" ${inv.total || inv.paid ? '' : 'disabled'}>${inv.paid ? '✓ Fatura paga' : '☐ Paguei a fatura'}</button></div>
    <div class="inv-total"><b class="num">${money(inv.total)}</b><span class="muted small">fecha ${esc(shortDate(inv.closing))} · vence ${esc(shortDate(inv.due))}</span></div>
    <div class="inv-list">${inv.items.slice(0, 6).map(itemLine).join('') || '<p class="tiny muted">Nenhum gasto nessa fatura.</p>'}
      ${inv.items.length > 6 ? `<p class="tiny muted">+ ${inv.items.length - 6} outro(s)</p>` : ''}</div>
  </div>`;
}

// ---------- interações do cartão: inclinar com o mouse, virar, trocar ----------
function bindTilt(card) {
  if (!card || document.documentElement.classList.contains('reduce-motion')) return;
  const inner = card.querySelector('.cc-inner');
  card.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    inner.style.setProperty('--ry', `${(x - 0.5) * 18}deg`);
    inner.style.setProperty('--rx', `${(0.5 - y) * 14}deg`);
    card.style.setProperty('--gx', `${x * 100}%`);
    card.style.setProperty('--gy', `${y * 100}%`);
  });
  card.addEventListener('pointerleave', () => { inner.style.setProperty('--ry', '0deg'); inner.style.setProperty('--rx', '0deg'); });
}

function flip(el) {
  flipped = !flipped;
  const card = el.querySelector('.ccard.active');
  card.querySelector('.cc-inner').classList.toggle('flipped', flipped);
  card.querySelector('.cc-front .cc-hint').textContent = flipped ? '' : 'toque para virar ↻';
  card.classList.remove('tap'); void card.offsetWidth; card.classList.add('tap');
  navigator.vibrate?.(12);
}

function pick(el, key) {
  if (key === selected) return;
  const stage = el.querySelector('#stage');
  stage.classList.add('shuffling');
  navigator.vibrate?.(8);
  setTimeout(() => {
    selected = key;
    flipped = false;
    openInvoice = null;
    try { localStorage.setItem('suemari:card-sel', key); } catch { /* ok */ }
    render(el);
    el.querySelector('#stage').classList.add('arrived');
  }, 260);
}

function openSettings() {
  const key = selected;
  const c = state.cards[key];
  const days = (sel) => Array.from({ length: 31 }, (_, i) => i + 1).map((d) => `<option value="${d}" ${d === sel ? 'selected' : ''}>Dia ${d}</option>`).join('');
  const { root, close } = modal({
    title: `⚙️ Cartão ${LOOK[key].name}`,
    size: 'sm',
    body: `
      <img src="${LOOK[key].img}" alt="" class="settings-card">
      <div class="field"><label for="c-limit">Limite total</label>
        <div class="money-input"><span>R$</span><input class="input num" id="c-limit" inputmode="decimal" placeholder="0,00" value="${c.limitCents ? centsToInput(c.limitCents) : ''}"></div></div>
      <div class="grid-2">
        <div class="field"><label for="c-close">Fecha todo</label><select class="input" id="c-close">${days(c.closingDay)}</select></div>
        <div class="field"><label for="c-due">Vence todo</label><select class="input" id="c-due">${days(c.dueDay)}</select></div>
      </div>
      <p class="hint" id="c-preview"></p>
      <p class="hint" id="c-err" style="color:var(--bad);font-weight:700"></p>`,
    foot: '<button class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-primary" data-save-card>Salvar</button>',
  });
  const preview = () => {
    const card = { closingDay: Number($('#c-close', root).value), dueDay: Number($('#c-due', root).value) };
    const due = cardInvoiceDue(card, state.today);
    $('#c-preview', root).innerHTML = `Compras até o dia ${card.closingDay - 1 || 'anterior ao fechamento'} entram na fatura que fecha no dia ${card.closingDay}. Comprando hoje, você paga em <b>${dateLabel(due)}</b>.`;
  };
  root.addEventListener('input', preview);
  preview();
  root.querySelector('[data-save-card]').addEventListener('click', async () => {
    const raw = $('#c-limit', root).value.trim();
    const limit = raw ? parseMoney(raw) / 100 : null;
    if (raw && !(limit > 0)) { $('#c-err', root).textContent = 'Informe um limite válido.'; return; }
    try {
      await updateCard(key, { limit, closingDay: Number($('#c-close', root).value), dueDay: Number($('#c-due', root).value) });
      close();
      toast(`Cartão ${LOOK[key].name} atualizado!`, { emoji: '💳' });
    } catch (err) { $('#c-err', root).textContent = err.message; toastError(err); }
  });
}

async function togglePaidInvoice(ym, btn) {
  const key = selected;
  const wasPaid = !!state.cards[key].paidInvoices?.[ym];
  try {
    const card = await payInvoice(key, ym, !wasPaid);
    if (wasPaid) return toast('Pagamento da fatura desmarcado.', { emoji: '↩️' });
    const info = card.paidInvoices[ym];
    if (info?.onTime) { pointsPop('+5 pts', btn); confetti({ count: 90 }); toast(`Fatura do ${LOOK[key].name} paga em dia! Limite liberado. 💳`, { emoji: '🎉' }); }
    else toast(`Fatura do ${LOOK[key].name} marcada como paga.`, { emoji: '✅' });
  } catch (err) { toastError(err); }
}

mountPage({
  page: 'cartoes',
  title: 'Cartões',
  sub: () => 'Itaú e PicPay: limite, faturas e compras num lugar só.',
  render(el) {
    render(el);
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    bindTxActions(el);
    el.addEventListener('click', (e) => {
      const card = e.target.closest('.ccard');
      if (card) return card.classList.contains('active') ? flip(el) : pick(el, card.dataset.card);
      const p = e.target.closest('[data-pick]');
      if (p) return pick(el, p.dataset.pick);
      if (e.target.closest('[data-launch]')) return openTxForm({ kind: 'expense', preset: { paymentMethod: 'credito', card: selected } });
      if (e.target.closest('[data-settings]')) return openSettings();
      const inv = e.target.closest('[data-inv]');
      if (inv) { openInvoice = openInvoice === inv.dataset.inv ? null : inv.dataset.inv; return render(el); }
      const pay = e.target.closest('[data-pay-inv]');
      if (pay) togglePaidInvoice(pay.dataset.payInv, pay);
    });
    el.addEventListener('keydown', (e) => {
      const card = e.target.closest?.('.ccard');
      if (card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); card.click(); }
    });
  },
});
void ymOf;
