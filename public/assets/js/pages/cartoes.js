import { mountPage } from '../shell.js';
import { txIconHtml } from '../brands.js';
import { state, category, updateCard, createCard, deleteCard, payInvoice, addAdvance, removeAdvance, userBy, isCouple } from '../store.js';
import { cardUsage, cardInvoices, cardInsights, cardInvoiceDue, cardKeys, monthlyActiveIn, monthCents } from '../domain.js';
import { esc, money, pct, monthLabel, monthShort, dateLabel, daysBetween, ymOf, addMonths, parseMoney, centsToInput } from '../fmt.js';
import { $, modal, confirmDialog, toast, toastError, confetti, pointsPop, countUp, emptyState } from '../ui.js';
import { txDayList, txRow, bindTxActions } from '../txrow.js';
import { openTxForm } from '../txform.js';
import { avatarHtml } from '../avatars.js';

import { lookOf, cardArt, cardOwner, ownerAvatars } from '../cardart.js';
import { ICON, checkBox } from '../icons.js';

let selected = (() => { try { return localStorage.getItem('suemari:card-sel') || 'itau'; } catch { return 'itau'; } })();
let flipped = false;
let openInvoice = null; // mês da fatura expandida na linha do tempo

const shortDate = (d) => d.split('-').reverse().slice(0, 2).join('/');

function cardFace(key, role) {
  const look = lookOf(key);
  const c = state.cards[key];
  const u = cardUsage(state, key);
  return `
  <div class="ccard ${role}" data-card="${key}" tabindex="0" role="button"
       aria-label="${role === 'active' ? `Cartão ${look.name}: toque para ${flipped ? 'ver a frente' : 'ver limite e datas'}` : `Mostrar cartão ${look.name}`}"
       style="--glow:${look.glow}">
    <div class="cc-inner ${role === 'active' && flipped ? 'flipped' : ''}">
      <div class="cc-face cc-front">
        ${cardArt(key)}
        <span class="cc-glare"></span>
        ${role === 'active' ? `<span class="cc-hint">${flipped ? '' : 'toque para virar'}</span>` : ''}
      </div>
      <div class="cc-face cc-back" style="background:${look.grad};--cc-ink:${look.ink}">
        <div class="cc-stripe"></div>
        <div class="cc-back-body">
          <div class="cc-row"><span>Disponível</span><b class="cc-big">${c.limitCents ? money(u.available) : '—'}</b></div>
          <div class="cc-meter"><i style="width:${Math.min(100, u.ratio * 100)}%"></i></div>
          <div class="cc-row small"><span>Usado ${money(u.used)}</span><span>Limite ${c.limitCents ? money(c.limitCents) : 'não definido'}</span></div>
          <div class="cc-row small cc-dates"><span>🔒 Fecha dia ${c.closingDay}</span><span>📅 Vence dia ${c.dueDay}</span></div>
        </div>
        <span class="cc-hint light">toque para voltar</span>
      </div>
    </div>
  </div>`;
}

function render(el) {
  if (!state.cards) { el.innerHTML = emptyState('💳', 'Carregando cartões…'); return; }
  const CARD_KEYS = cardKeys(state);
  if (!CARD_KEYS.length) {
    el.innerHTML = `<div class="card cards-empty">${emptyState('💳', 'Nenhum cartão cadastrado', 'Cadastre seus cartões de crédito para acompanhar limite, faturas e parcelas. Leva 10 segundos.', '<button class="btn btn-lime btn-lg" data-new-card>＋ Cadastrar cartão</button>')}</div>`;
    return;
  }
  if (!CARD_KEYS.includes(selected)) selected = CARD_KEYS[0];
  const idx = CARD_KEYS.indexOf(selected);
  const others = [1, 2].filter((d) => d < CARD_KEYS.length).map((d) => CARD_KEYS[(idx + d) % CARD_KEYS.length]);
  const c = state.cards[selected];
  const look = lookOf(selected);
  const u = cardUsage(state, selected);
  const invs = cardInvoices(state, selected, addMonths(u.openYm, -1), 7);
  const prev = invs[0];
  const open = invs.find((i) => i.isOpen);
  const next = invs.filter((i) => i.ym > open.ym);
  const showPrev = prev && prev.total && !['paga', 'quitada'].includes(prev.status);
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
      ${CARD_KEYS.map((k) => `<button role="tab" aria-selected="${k === selected}" class="${k === selected ? 'on' : ''}" data-pick="${k}">${cardArt(k, { mini: true })} <span class="cs-name">${esc(lookOf(k).short || lookOf(k).name)}</span>${isCouple() ? ownerAvatars(cardOwner(k), 'tab-av') : ''}</button>`).join('')}
      <button class="cs-add" data-new-card aria-label="Cadastrar cartão" title="Cadastrar cartão">＋</button>
    </div>
    <div class="cards-total">
      <div class="ct-head"><span>💳 Todos os cartões</span>${totLimit ? `<b class="tag ${totUsed / totLimit >= .9 ? 'bad' : totUsed / totLimit >= .7 ? 'warn' : 'good'}">${pct(totUsed / totLimit)} usado</b>` : ''}</div>
      <div class="ct-val"><b class="num">${money(totUsed)}</b><small>${totLimit ? `usados de ${money(totLimit)}` : 'usados nos cartões'}</small></div>
      ${totLimit ? `<div class="ct-bar" aria-hidden="true">${both.map((x) => `<i title="${esc(lookOf(x.k).name)}: ${money(x.u.used)}" style="width:${Math.min(100, (Math.max(0, x.u.used) / Math.max(totLimit, totUsed)) * 100)}%;background:${lookOf(x.k).grad}"></i>`).join('')}</div>
      <div class="ct-foot"><span class="ct-legend">${both.map((x) => `<span><i style="background:${lookOf(x.k).grad}"></i>${esc(lookOf(x.k).short || lookOf(x.k).name)}</span>`).join('')}</span><span>Livre <b class="num">${money(Math.max(0, totLimit - totUsed))}</b></span></div>` : ''}
    </div>
  </div>

  <div class="cards-hero">
    <div class="card-stage" id="stage" style="--glow:${look.glow}">
      ${others[1] ? cardFace(others[1], 'behind b2') : ''}
      ${others[0] ? cardFace(others[0], 'behind b1') : ''}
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
        <button class="btn btn-ghost btn-advance" data-advance>⚡ Adiantar fatura</button>
        <button class="btn btn-ghost" data-settings>⚙️ Editar cartão</button>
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
      <div class="card-head"><h3>🔁 Assinaturas no ${esc(look.name)}</h3><span class="tag">${money(subs.reduce((s, t) => s + monthCents(t, open.ym), 0))}/mês</span></div>
      ${subs.map((t) => `<div class="sub-row"><span>${txIconHtml(t, category('expense', t.category).emoji)} ${esc(t.name)}</span><span class="muted small">dia ${Number(t.cardDueDate.slice(8))}</span><b class="num">${money(monthCents(t, open.ym))}</b></div>`).join('')}
    </div>` : ''}

    <div class="card span-2">
      <div class="card-head"><h3>🧾 Últimas compras no ${esc(look.name)}</h3><div class="row" style="gap:.5rem"><button type="button" class="btn btn-soft btn-sm" data-import-fatura>📥 Importar fatura</button><a href="/app/historico">Histórico →</a></div></div>
      <div class="tx-list">${recent.length ? txDayList(recent.map((t) => ({ tx: t, date: t.date }))) : emptyState('💳', 'Nenhuma compra neste cartão ainda', 'Use “Lançar gasto” para registrar a primeira.')}</div>
    </div>
  </div>`;

  el.querySelectorAll('[data-count]').forEach((k) => { if (Number(k.dataset.count)) countUp(k, Number(k.dataset.count), money); });
  bindTilt(el.querySelector('.ccard.active'));
}

function itemLine(e) {
  const t = e.tx;
  return `<div class="inv-item"><span>${txIconHtml(t, category('expense', t.category).emoji)} ${esc(t.name)}${e.monthly ? ' <span class="tag lime">mensal</span>' : e.n > 1 ? ` <span class="tag">${e.inst}/${e.n}</span>` : ''}</span><b class="num">${money(e.cents)}</b></div>`;
}

function invoiceCard(inv, title, daysToClose) {
  const status = {
    aberta: ['🟢', `Aberta · fecha ${daysToClose === 0 ? 'hoje' : daysToClose === 1 ? 'amanhã' : `em ${daysToClose} dias`}`, 'good'],
    fechada: ['🔒', `Fechada · vence ${dateLabel(inv.due)}`, 'warn'],
    atrasada: ['⚠️', `Venceu ${dateLabel(inv.due)}`, 'bad'],
    quitada: ['⚡', 'Quitada com adiantamentos', 'good'],
    paga: ['✅', `Paga ${inv.paid ? `em ${dateLabel(inv.paid.paidAt)}` : ''}${inv.paid?.onTime ? ' · em dia' : ''}`, 'good'],
    futura: ['🗓️', 'Ainda não abriu', ''],
    vazia: ['—', 'Sem gastos', ''],
  }[inv.status];
  return `
  <div class="card invoice ${inv.status}">
    <div class="card-head"><div><h3>💳 ${esc(title)} · ${esc(monthLabel(inv.ym))}</h3><span class="tag ${status[2]}">${status[0]} ${esc(status[1])}</span></div>
      <button class="paycheck inv-pay ${inv.paid ? 'on' : ''}" role="checkbox" aria-checked="${!!inv.paid}" data-pay-inv="${inv.ym}" ${inv.total || inv.paid ? '' : 'disabled'}>${checkBox(!!inv.paid)}<span>${inv.paid ? 'Fatura paga' : 'Paguei a fatura'}</span></button></div>
    <div class="inv-total"><b class="num">${money(inv.paid ? inv.total : inv.remaining)}</b><span class="muted small">${inv.advanced && !inv.paid ? `falta pagar de ${money(inv.total)} · ` : ''}fecha ${esc(shortDate(inv.closing))} · vence ${esc(shortDate(inv.due))}</span></div>
    ${inv.advanced ? `<div class="adv-box">
      <div class="adv-bar"><i style="width:${Math.min(100, (inv.advanced / Math.max(1, inv.total)) * 100)}%"></i></div>
      <div class="adv-head"><span>⚡ Adiantado <b>${money(inv.advanced)}</b></span><span class="muted">${pct(Math.min(1, inv.advanced / Math.max(1, inv.total)))} da fatura</span></div>
      ${inv.advances.map((a) => { const u = userBy(a.by); return `<div class="adv-row"><span class="avatar ${u?.color || ''}">${u ? avatarHtml(u.avatar) : '🙂'}</span><span>${esc(dateLabel(a.date))}${a.note ? ` · ${esc(a.note)}` : ''}</span><b class="num">${money(a.amountCents)}</b>${inv.paid ? '' : `<button class="adv-del" data-del-adv="${a.id}" aria-label="Remover adiantamento de ${money(a.amountCents)}">${ICON.close}</button>`}</div>`; }).join('')}
    </div>` : ''}
    ${!inv.paid && inv.remaining > 0 ? `<button class="adv-cta" data-advance="${inv.ym}">⚡ Adiantar esta fatura</button>` : ''}
    <div class="inv-list">${inv.items.slice(0, 6).map(itemLine).join('') || '<p class="tiny muted">Nenhum gasto nessa fatura.</p>'}
      ${inv.items.length > 6 ? `<p class="tiny muted">+ ${inv.items.length - 6} ${inv.items.length - 6 === 1 ? 'outro' : 'outros'}</p>` : ''}</div>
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
  card.querySelector('.cc-front .cc-hint').textContent = flipped ? '' : 'toque para virar';
  card.classList.remove('tap'); void card.offsetWidth; card.classList.add('tap');
  navigator.vibrate?.(12);
}

function pick(el, key) {
  if (key === selected) return;
  const stage = el.querySelector('#stage');
  stage.querySelector(`.ccard[data-card="${key}"]`)?.classList.add('target');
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

const BANK_COLORS = ['#820ad1', '#ec7000', '#11c76f', '#005ca9', '#cc092f', '#242424', '#ff7a00', '#00b1ea', '#c6f432', '#d4a017'];

/** Cadastrar (key = null) ou editar um cartão: nome, banco, cor, dono, limite e datas. */
function openSettings(key = selected) {
  const isNew = !key;
  const c = isNew ? { label: '', bank: null, color: BANK_COLORS[0], owner: null, limitCents: null, closingDay: 5, dueDay: 12 } : state.cards[key];
  const banks = state.catalog.BANKS || [];
  const days = (sel) => Array.from({ length: 31 }, (_, i) => i + 1).map((d) => `<option value="${d}" ${d === sel ? 'selected' : ''}>Dia ${d}</option>`).join('');
  const couple = isCouple();
  const { root, close } = modal({
    title: isNew ? '💳 Novo cartão' : `⚙️ Cartão ${lookOf(key).name}`,
    size: 'sm',
    body: `
      ${isNew ? '' : `<div class="settings-card" id="c-art">${cardArt(key)}</div>`}
      <div class="field"><label for="c-name">Nome do cartão</label>
        <input class="input" id="c-name" maxlength="24" placeholder="Ex.: Nubank, Inter Black" value="${esc(c.label || '')}"></div>
      <div class="grid-2">
        <div class="field"><label for="c-bank">Banco</label>
          <select class="input" id="c-bank"><option value="">Escolha…</option>${banks.map((b) => `<option value="${b.key}" ${c.bank === b.key ? 'selected' : ''}>${esc(b.label)}</option>`).join('')}</select></div>
        <div class="field"><span class="label">Cor</span>
          <div class="color-dots" role="radiogroup" aria-label="Cor do cartão">${BANK_COLORS.map((col) => `<button type="button" class="cdot ${(c.color || '') === col ? 'on' : ''}" data-color="${col}" style="--c:${col}" aria-label="Cor ${col}"></button>`).join('')}</div></div>
      </div>
      ${couple ? `<div class="field"><label>De quem é o cartão?</label>
        <div class="owner-pick" role="radiogroup" aria-label="Dono do cartão">
          ${[...state.users.map((u) => ({ v: u.email, label: u.name, av: `<span class="avatar ${u.color}">${avatarHtml(u.avatar)}</span>` })),
            { v: 'casal', label: 'Dos dois', av: `<span class="ca-avatars">${state.users.map((u) => `<span class="avatar ${u.color}">${avatarHtml(u.avatar)}</span>`).join('')}</span>` },
            { v: '', label: 'Sem dono', av: '<span class="avatar none">—</span>' }]
            .map((o) => `<button type="button" class="owner-opt ${(c.owner || '') === o.v ? 'on' : ''}" data-owner="${o.v}" role="radio" aria-checked="${(c.owner || '') === o.v}">${o.av}<b>${esc(o.label)}</b></button>`).join('')}
        </div>
      </div>` : ''}
      <div class="field"><label for="c-limit">Limite total</label>
        <div class="money-input"><span>R$</span><input class="input num" id="c-limit" inputmode="decimal" placeholder="0,00" value="${c.limitCents ? centsToInput(c.limitCents) : ''}"></div></div>
      <div class="grid-2">
        <div class="field"><label for="c-close">Fecha todo</label><select class="input" id="c-close">${days(c.closingDay)}</select></div>
        <div class="field"><label for="c-due">Vence todo</label><select class="input" id="c-due">${days(c.dueDay)}</select></div>
      </div>
      <p class="hint" id="c-preview"></p>
      <p class="hint" id="c-err" style="color:var(--bad);font-weight:700"></p>`,
    foot: `${isNew ? '' : '<button class="btn btn-ghost btn-danger-text" data-del-card>Excluir</button>'}<button class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-primary" data-save-card>${isNew ? 'Cadastrar' : 'Salvar'}</button>`,
  });
  let color = c.color || null;
  const preview = () => {
    const card = { closingDay: Number($('#c-close', root).value), dueDay: Number($('#c-due', root).value) };
    const due = cardInvoiceDue(card, state.today);
    $('#c-preview', root).innerHTML = `Compras até o dia ${card.closingDay - 1 || 'anterior ao fechamento'} entram na fatura que fecha no dia ${card.closingDay}. Comprando hoje, você paga em <b>${dateLabel(due)}</b>.`;
  };
  root.addEventListener('input', preview);
  preview();
  // escolher o banco já sugere nome e cor
  $('#c-bank', root).addEventListener('change', (e) => {
    const b = banks.find((x) => x.key === e.target.value);
    if (!b) return;
    const name = $('#c-name', root);
    if (!name.value.trim() || banks.some((x) => x.label === name.value.trim())) name.value = b.key === 'outro' ? '' : b.label;
    color = b.color;
    root.querySelectorAll('[data-color]').forEach((x) => x.classList.toggle('on', x.dataset.color === color));
  });
  root.querySelector('.color-dots').addEventListener('click', (e) => {
    const b = e.target.closest('[data-color]');
    if (!b) return;
    color = b.dataset.color;
    root.querySelectorAll('[data-color]').forEach((x) => x.classList.toggle('on', x === b));
  });
  let owner = c.owner || '';
  root.querySelector('.owner-pick')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-owner]');
    if (!b) return;
    owner = b.dataset.owner;
    root.querySelectorAll('[data-owner]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
    if (isNew) return;
    const ow = owner === 'casal' ? { label: state.users.map((u) => u.name).join(' & '), users: state.users }
      : owner ? (() => { const u = state.users.find((x) => x.email === owner); return { label: u.name, users: [u] }; })() : null;
    const art = $('#c-art', root);
    art.innerHTML = cardArt(key, { owner: ow });
    art.animate([{ transform: 'rotateY(0) scale(1)' }, { transform: 'rotateY(12deg) scale(.96)' }, { transform: 'rotateY(0) scale(1)' }], { duration: 450, easing: 'cubic-bezier(.34,1,.64,1)' });
  });
  root.querySelector('[data-del-card]')?.addEventListener('click', async () => {
    const ok = await confirmDialog({ title: `Excluir o cartão ${lookOf(key).name}?`, message: 'Só dá para excluir cartões sem lançamentos. O histórico de faturas dele também sai.', confirm: 'Excluir', danger: true, emoji: '🗑️' });
    if (!ok) return;
    try { await deleteCard(key); close(); toast('Cartão excluído.', { emoji: '🗑️' }); } catch (err) { $('#c-err', root).textContent = err.message; }
  });
  root.querySelector('[data-save-card]').addEventListener('click', async () => {
    const raw = $('#c-limit', root).value.trim();
    const limit = raw ? parseMoney(raw) / 100 : null;
    const label = $('#c-name', root).value.trim();
    if (!label) { $('#c-err', root).textContent = 'Dê um nome para o cartão.'; return; }
    if (raw && !(limit > 0)) { $('#c-err', root).textContent = 'Informe um limite válido.'; return; }
    const body = { label, bank: $('#c-bank', root).value || null, color, limit, closingDay: Number($('#c-close', root).value), dueDay: Number($('#c-due', root).value), ...(couple ? { owner: owner || null } : {}) };
    try {
      if (isNew) {
        selected = await createCard(body);
        try { localStorage.setItem('suemari:card-sel', selected); } catch { /* ok */ }
        confetti({ count: 70, say: 'Cartão cadastrado! 💳' });
      } else {
        await updateCard(key, body);
        toast(`Cartão ${label} atualizado!`, { emoji: '💳' });
      }
      close();
    } catch (err) { $('#c-err', root).textContent = err.message; toastError(err); }
  });
}

// ---------- adiantamento de fatura ----------
function openAdvance(el, ymPref) {
  const key = selected;
  const L = lookOf(key);
  const u0 = cardUsage(state, key);
  const invs = cardInvoices(state, key, addMonths(u0.openYm, -1), 4).filter((i) => !i.paid && i.remaining > 0);
  if (!invs.length) { toast(`Nada para adiantar no ${L.name}: as faturas estão zeradas ou pagas.`, { emoji: '😎' }); return; }
  let inv = invs.find((i) => i.ym === ymPref) || invs[0];
  const { root, close } = modal({
    title: `⚡ Adiantar fatura · ${L.name}`,
    size: 'sm',
    body: `
      <p class="small muted">Pagou uma parte da fatura antes do vencimento? Registre aqui: o valor sai do que falta pagar e o limite volta na hora.</p>
      <div class="field"><label>Qual fatura?</label>
        <div class="adv-pick">${invs.map((i) => `<button type="button" class="adv-opt ${i.ym === inv.ym ? 'on' : ''}" data-ym="${i.ym}"><b>${esc(monthLabel(i.ym))}</b><small>vence ${esc(shortDate(i.due))} · falta ${money(i.remaining)}</small></button>`).join('')}</div></div>
      <div class="field"><label for="a-amount">Quanto vocês adiantaram?</label>
        <div class="money-input"><span>R$</span><input class="input num" id="a-amount" inputmode="decimal" placeholder="0,00" autocomplete="off"></div>
        <div class="adv-quick" id="a-quick"></div></div>
      <div class="field"><label for="a-note">Observação <span class="muted">(opcional)</span></label><input class="input" id="a-note" maxlength="80" placeholder="Ex.: sobrou do freela, 13º…"></div>
      <div class="adv-preview" id="a-prev"></div>
      <p class="hint" id="a-err" style="color:var(--bad);font-weight:700"></p>`,
    foot: '<button class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-lime" data-save-adv>⚡ Adiantar</button>',
  });
  const amountEl = $('#a-amount', root);
  const quick = () => {
    const opts = [['Metade', Math.round(inv.remaining / 2)], ['Tudo que falta', inv.remaining]];
    if (inv.remaining > 10000) opts.unshift(['R$ 100', 10000]);
    $('#a-quick', root).innerHTML = opts.map(([l, c]) => `<button type="button" class="qchip" data-q="${c}">${l}<small>${money(c)}</small></button>`).join('');
  };
  const preview = () => {
    const c = parseMoney(amountEl.value);
    const v = c > 0 ? c : 0;
    const freed = Math.min(v, inv.remaining);
    const limit = state.cards[key].limitCents;
    const before = u0.available ?? 0;
    const after = before + freed;
    $('#a-err', root).textContent = v > inv.remaining ? `É mais do que falta nessa fatura (${money(inv.remaining)}).` : '';
    $('#a-prev', root).innerHTML = `
      <div class="ap-row"><span>Falta na fatura</span><span><s class="muted">${money(inv.remaining)}</s> → <b>${money(inv.remaining - freed)}</b></span></div>
      ${limit ? `<div class="ap-row"><span>Limite disponível</span><span><s class="muted">${money(before)}</s> → <b class="good-t">${money(after)}</b></span></div>
      <div class="ap-meter"><i class="ap-old" style="width:${Math.max(0, Math.min(100, (before / limit) * 100))}%"></i><i class="ap-new" style="left:${Math.max(0, Math.min(100, (before / limit) * 100))}%;width:${Math.min(100, (freed / limit) * 100)}%"></i></div>` : ''}
      ${freed && freed === inv.remaining ? '<p class="ap-win">🎉 Isso quita a fatura inteira!</p>' : ''}`;
  };
  root.addEventListener('click', (e) => {
    const o = e.target.closest('[data-ym]');
    if (o) {
      inv = invs.find((i) => i.ym === o.dataset.ym);
      root.querySelectorAll('[data-ym]').forEach((x) => x.classList.toggle('on', x === o));
      quick(); preview();
    }
    const q = e.target.closest('[data-q]');
    if (q) { amountEl.value = centsToInput(Number(q.dataset.q)); preview(); amountEl.animate([{ transform: 'scale(1.04)' }, { transform: 'none' }], { duration: 250 }); }
  });
  amountEl.addEventListener('input', preview);
  quick(); preview();
  setTimeout(() => amountEl.focus(), 60);
  const save = async () => {
    const c = parseMoney(amountEl.value);
    if (!(c > 0)) { $('#a-err', root).textContent = 'Informe quanto foi adiantado.'; root.querySelector('.modal')?.animate?.([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 250 }); return; }
    if (c > inv.remaining) return;
    const btn = root.querySelector('[data-save-adv]');
    btn.disabled = true;
    try {
      await addAdvance(key, { month: inv.ym, amount: c / 100, note: $('#a-note', root).value });
      close();
      if (c === inv.remaining) {
        const card = await payInvoice(key, inv.ym, true);
        confetti({ count: 120, say: 'Fatura quitada! Limite livre!' });
        if (card.paidInvoices[inv.ym]?.onTime) pointsPop('+5 pts', el.querySelector('.limit-box'));
        toast(`Fatura de ${monthLabel(inv.ym)} quitada com adiantamento! Limite liberado. 💳`, { emoji: '🎉' });
      } else {
        confetti({ count: 60, say: 'Adiantou! Limite liberado ⚡' });
        toast(`${money(c)} adiantados no ${L.name}. Limite liberado! ⚡`, { emoji: '⚡' });
      }
      const box = el.querySelector('.limit-box');
      box?.classList.add('freed');
      setTimeout(() => box?.classList.remove('freed'), 1400);
    } catch (err) { btn.disabled = false; $('#a-err', root).textContent = err.message; toastError(err); }
  };
  root.querySelector('[data-save-adv]').addEventListener('click', save);
  amountEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
}

async function deleteAdvance(id) {
  const key = selected;
  const a = state.cards[key].advances.find((x) => x.id === id);
  if (!a) return;
  const ok = await confirmDialog({ title: 'Remover adiantamento?', message: `${money(a.amountCents)} volta a contar como “falta pagar” e ocupa o limite de novo.`, confirm: 'Remover', danger: true, emoji: '↩️' });
  if (!ok) return;
  try { await removeAdvance(key, id); toast('Adiantamento removido.', { emoji: '↩️' }); } catch (err) { toastError(err); }
}

async function togglePaidInvoice(ym, btn) {
  const key = selected;
  const wasPaid = !!state.cards[key].paidInvoices?.[ym];
  try {
    const card = await payInvoice(key, ym, !wasPaid);
    if (wasPaid) return toast('Pagamento da fatura desmarcado.', { emoji: '↩️' });
    const info = card.paidInvoices[ym];
    if (info?.onTime) { pointsPop('+5 pts', btn); confetti({ count: 100, say: 'Fatura paga em dia! 💳' }); toast(`Fatura do ${lookOf(key).name} paga em dia! Limite liberado. 💳`, { emoji: '🎉' }); }
    else toast(`Fatura do ${lookOf(key).name} marcada como paga.`, { emoji: '✅' });
  } catch (err) { toastError(err); }
}

mountPage({
  page: 'cartoes',
  title: 'Cartões',
  sub: () => 'Limite, faturas e compras de cada cartão num lugar só.',
  render(el) {
    render(el);
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    bindTxActions(el);
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-import-fatura]')) { import('../importer.js').then((m) => m.openImporter()); return; }
      const card = e.target.closest('.ccard');
      if (card) return card.classList.contains('active') ? flip(el) : pick(el, card.dataset.card);
      const p = e.target.closest('[data-pick]');
      if (p) return pick(el, p.dataset.pick);
      if (e.target.closest('[data-launch]')) return openTxForm({ kind: 'expense', preset: { paymentMethod: 'credito', card: selected } });
      if (e.target.closest('[data-settings]')) return openSettings();
      if (e.target.closest('[data-new-card]')) return openSettings(null);
      const adv = e.target.closest('[data-advance]');
      if (adv) return openAdvance(el, adv.dataset.advance || null);
      const del = e.target.closest('[data-del-adv]');
      if (del) return deleteAdvance(del.dataset.delAdv);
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
