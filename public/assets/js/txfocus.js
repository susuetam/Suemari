// Modo foco: tocar num lançamento dá um zoom no card, o fundo fica desfocado e aparecem os detalhes.
import { state, category, method, onChange } from './store.js';
import { esc, money, dateLabel, monthLabel, addMonths } from './fmt.js';
import { isMonthly, entriesFor, occurrence, monthEntries } from './domain.js';
import { mkey } from './merchants.js';
import { avatarHtml } from './avatars.js';
import { txRow, bindTxActions, txTime } from './txrow.js';
import { iconize } from './glyphs.js';
import { merchantBrand, BRAND_NOTE } from './brands.js';

const reduce = () => document.documentElement.classList.contains('reduce-motion');
const IGNORE = 'button, a, input, select, textarea, label, summary, .peek, .peek-track, [data-act], [contenteditable]';
const CLOSE_ACTS = new Set(['edit', 'dup', 'del', 'end', 'resume', 'skip']);
let open = null;
// mola suave (com um leve "quique" no fim); navegadores antigos usam a curva de reserva
const SPRING = CSS.supports?.('transition-timing-function', 'linear(0, 1)')
  ? 'linear(0, 0.009, 0.035 2.1%, 0.141 4.4%, 0.723 12.9%, 0.938 16.7%, 1.017 19.4%, 1.067, 1.099 24.3%, 1.108 26%, 1.102, 1.085 31.1%, 1.008 40.4%, 0.992 43.6%, 0.983 46.6%, 0.984 52.3%, 1.002 66.1%, 1.002 75.9%, 1)'
  : 'cubic-bezier(.2,.9,.25,1)';
const EASE_OUT = 'cubic-bezier(.22,1,.36,1)';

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
  if (tx.merchant) { const nb = merchantBrand(tx.merchant, '', tx.category); add('🏪', 'Estabelecimento', `${esc(tx.merchant)}${nb && BRAND_NOTE[nb.name] ? ` <span class="tag brand-note">${esc(BRAND_NOTE[nb.name])}</span>` : ''}`); }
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
  const lines = note.split('\n').map((l) => l.trim()).filter(Boolean);
  const asList = lines.length > 1 || (lines.length === 1 && lines[0].startsWith('•'));
  const noteHtml = asList
    ? `<div class="fd-items"><b>🧾 Itens da compra</b><ul>${lines.map((l) => `<li>${esc(l.replace(/^•\s*/, ''))}</li>`).join('')}</ul></div>`
    : note ? `<p class="fd-note">“${esc(note)}”</p>` : '';
  return `${noteHtml}<div class="fd-list">${rows.join('')}</div>`;
}

const pct = (x) => `${Math.round(x * 100)}%`;
const ord = (n) => `${n}º`;

/** Curiosidades: onde esse lançamento se encaixa no mês (ranking, categoria, estabelecimento, média). */
function insights(tx, entry) {
  const ym = entry?.ym || tx.date.slice(0, 7);
  const cents = entry?.cents ?? tx.amountCents;
  const isExp = tx.kind === 'expense';
  const all = monthEntries(state, ym, tx.kind).filter((e) => !e.tx.masked);
  const tiles = [];
  const tile = (big, small, bar = null, tone = '') => tiles.push(`<div class="fi-tile ${tone}"><b>${big}</b><span>${small}</span>${bar !== null ? `<i class="fi-bar"><s style="width:${Math.max(3, Math.min(100, bar * 100)).toFixed(1)}%"></s></i>` : ''}</div>`);
  const mon = esc(monthLabel(ym).split(' ')[0]);

  if (isExp) {
    const rank = [...all].sort((a, b) => b.cents - a.cents).findIndex((e) => e.tx.id === tx.id) + 1;
    if (rank > 0 && rank <= 10 && all.length > 2) tile(rank === 1 ? '🏆 Maior' : ord(rank), `${rank === 1 ? 'gasto' : 'maior gasto'} de ${mon}`, null, rank <= 3 ? 'hot' : '');
    const cat = all.filter((e) => e.tx.category === tx.category);
    const catSum = cat.reduce((s, e) => s + e.cents, 0);
    if (catSum > cents && cat.length > 1) tile(pct(cents / catSum), `de ${esc(category('expense', tx.category).label)} em ${mon}`, cents / catSum);
    if (tx.merchant) {
      const k = mkey(tx.merchant);
      const here = all.filter((e) => e.tx.merchant && mkey(e.tx.merchant) === k).sort((a, b) => (a.date + a.tx.createdAt).localeCompare(b.date + b.tx.createdAt));
      if (here.length > 1) {
        const pos = here.findIndex((e) => e.tx.id === tx.id) + 1;
        tile(`${pos}ª vez`, `em ${esc(tx.merchant)} no mês · ${money(here.reduce((s, e) => s + e.cents, 0))} no total`);
      }
    }
    // média da categoria nos 3 meses anteriores
    const prev = [1, 2, 3].flatMap((i) => monthEntries(state, addMonths(ym, -i), 'expense')).filter((e) => !e.tx.masked && e.tx.category === tx.category && !isMonthly(e.tx));
    if (prev.length >= 3 && !isMonthly(tx)) {
      const avg = prev.reduce((s, e) => s + e.cents, 0) / prev.length;
      const d = cents - avg;
      if (Math.abs(d) >= Math.max(500, avg * 0.1)) tile(`${d > 0 ? '▲' : '▼'} ${money(Math.abs(Math.round(d)))}`, `${d > 0 ? 'acima' : 'abaixo'} da média de ${esc(category('expense', tx.category).label)}`, null, d > 0 ? 'warn' : 'good');
    }
    if (entry && entry.n > 1) {
      const left = (entry.n - entry.inst) * Math.round(tx.amountCents / entry.n);
      tile(`${entry.inst}/${entry.n}`, entry.inst === entry.n ? 'última parcela! 🎉' : `faltam ${entry.n - entry.inst} parcelas · ${money(left)}`, entry.inst / entry.n, entry.inst === entry.n ? 'good' : '');
    }
    const isBill = tx.type === 'fixo' || tx.dueDate;
    const oc = isBill ? occurrence(tx, entry, state.today) : null;
    if (oc?.due && !oc.paid) {
      const days = Math.round((Date.parse(oc.due) - Date.parse(state.today)) / 864e5);
      tile(days < 0 ? `${-days} dia${days === -1 ? '' : 's'}` : days === 0 ? 'Hoje' : `${days} dia${days === 1 ? '' : 's'}`, days < 0 ? 'de atraso' : days === 0 ? 'é o vencimento' : 'até vencer', null, days < 0 ? 'bad' : days <= 3 ? 'warn' : '');
    }
  } else {
    const sum = all.reduce((s, e) => s + e.cents, 0);
    if (sum > cents) tile(pct(cents / sum), `da renda de ${mon}`, cents / sum, 'good');
  }
  return tiles.length ? `<div class="fi-head">✨ Curiosidades</div><div class="fi-grid">${tiles.slice(0, 4).join('')}</div>` : '';
}

function paint(box, tx, entry) {
  box.querySelector('.tf-card').innerHTML = txRow(tx, entry);
  const ins = insights(tx, entry);
  const insBox = box.querySelector('.tf-insights');
  insBox.innerHTML = ins;
  insBox.hidden = !ins;
  box.querySelector('.tf-details').innerHTML = details(tx, entry);
  if (box.isConnected) iconize(box);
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
    <div class="tf-scroll"><div class="tf-stage">
      <div class="tf-hero">
        <div class="tf-card"></div>
        <button type="button" class="tf-x" data-tf-close aria-label="Fechar" title="Fechar (Esc)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button>
      </div>
      <div class="tf-insights"></div>
      <div class="tf-details"></div>
      <p class="tf-hint">${matchMedia('(pointer: coarse)').matches ? 'Toque fora ou arraste para baixo para fechar' : 'Clique fora ou aperte Esc para fechar'}</p>
    </div></div>`;
  paint(box, tx, entry);
  iconize(box); // troca os emojis por ícones já agora (senão eles "pulam" no meio da animação)
  focusRoot().append(box); // dentro de uma camada isolada: não recalcula o layout da página inteira
  bindTxActions(box.querySelector('.tf-card'));

  // zoom: o card sai exatamente de onde estava e cresce até o centro (FLIP)
  const card = box.querySelector('.tf-hero'); // card + botão de fechar se movem juntos
  const to = card.getBoundingClientRect();
  const dx = from.left - to.left;
  const dy = from.top - to.top;
  const s = from.width / to.width;
  if (!reduce()) {
    // só transform/opacity (rodam na GPU, sem travar)
    card.animate([{ transform: `translate3d(${dx}px, ${dy}px, 0) scale(${s})` }, { transform: 'translate3d(0,0,0) scale(1)' }], { duration: 620, easing: SPRING });
    box.querySelectorAll('.fi-head, .tf-insights .fi-tile, .tf-details, .tf-hint').forEach((el, i) => el.animate(
      [{ opacity: 0, transform: 'translate3d(0, 28px, 0) scale(.94)' }, { opacity: 1, transform: 'translate3d(0,0,0) scale(1)' }],
      { duration: 560, delay: 120 + i * 55, easing: SPRING, fill: 'backwards' },
    ));
  }
  // marcações que mexem na página toda ficam para o quadro seguinte (o zoom já começou na GPU)
  row.classList.add('tf-source');
  requestAnimationFrame(() => { box.classList.add('in'); document.documentElement.classList.add('tf-open'); });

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
      // o card "pousa" no lugar: um pulinho e um contorno verde que some
      if (back && !reduce() && src.isConnected) { src.classList.add('tf-land'); setTimeout(() => src.classList.remove('tf-land'), 520); }
      if (prevFocus?.isConnected) prevFocus.focus?.({ preventScroll: true });
    };
    if (reduce()) { done(); return; }
    // o resto sai primeiro, de baixo para cima, descendo e desfocando
    const rest = [...box.querySelectorAll('.tf-hint, .tf-details, .tf-insights .fi-tile, .fi-head')];
    rest.forEach((el, i) => el.animate(
      [{ opacity: 1, transform: 'none', filter: 'blur(0)' }, { opacity: 0, transform: 'translate3d(0, 36px, 0) scale(.94)', filter: 'blur(6px)' }],
      { duration: 240, delay: i * 30, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' },
    ));
    // de onde o card está agora (pode estar arrastado para baixo)
    const stage = box.querySelector('.tf-stage');
    const dragY = new DOMMatrixReadOnly(getComputedStyle(stage).transform).m42 || 0;
    if (!back || !back.width || back.bottom < 0 || back.top > innerHeight) {
      // a linha original não está na tela: o card encolhe e desce sumindo
      card.animate([{ transform: `translate3d(0, ${dragY}px, 0) scale(1)`, opacity: 1 }, { transform: `translate3d(0, ${dragY + 70}px, 0) scale(.86)`, opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.4,0,.9,.6)', fill: 'forwards' })
        .finished.then(done, done);
      return;
    }
    stage.style.transform = '';
    const dx = back.left - now.left, dy = back.top - (now.top - dragY), sc = back.width / now.width;
    // volta para a linha com um leve arco (sobe um pouco antes de descer) e assenta com mola
    const grow = sc > 1;
    if (!grow) {
      card.animate([
        { transform: `translate3d(0, ${dragY}px, 0) scale(1)`, offset: 0 },
        { transform: `translate3d(${dx * 0.45}px, ${dy * 0.45 - 18}px, 0) scale(${1 - (1 - sc) * 0.5}) rotate(-0.6deg)`, offset: 0.45 },
        { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sc})`, offset: 1 },
      ], { duration: 520, delay: 60, easing: EASE_OUT, fill: 'both' })
        .finished.then(done, done);
    } else {
      // a linha é mais larga que o card (desktop): nunca cresce, só centraliza e some suave na linha
      const tx = (back.left + back.width / 2) - (now.left + now.width / 2);
      const ty = (back.top + back.height / 2) - ((now.top - dragY) + now.height / 2);
      card.animate([
        { transform: `translate3d(0, ${dragY}px, 0) scale(1)`, opacity: 1, offset: 0 },
        { transform: `translate3d(${tx * 0.45}px, ${ty * 0.45 - 18}px, 0) scale(1)`, opacity: 1, offset: 0.45 },
        { transform: `translate3d(${tx}px, ${ty}px, 0) scale(.96)`, opacity: 0, offset: 1 },
      ], { duration: 520, delay: 60, easing: EASE_OUT, fill: 'both' })
        .finished.then(done, done);
      // revela a linha de verdade um pouco antes do card sumir (crossfade)
      setTimeout(() => {
        if (!src.isConnected) return;
        src.classList.remove('tf-source');
        src.classList.add('tf-land');
        setTimeout(() => src.classList.remove('tf-land'), 520);
      }, 300);
    }
  }
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);

  box.addEventListener('click', (e) => {
    if (e.target.closest('[data-tf-close]')) return close();
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act && CLOSE_ACTS.has(act)) close(); // editar/excluir etc. seguem normalmente após fechar
    else if (!e.target.closest('.tf-card, .tf-details, .tf-insights') && e.target.closest('.tf-scroll')) close();
  });

  // arrastar para baixo fecha (quando está no topo)
  const scroller = box.querySelector('.tf-scroll');
  let y0 = null;
  // a página de trás nunca rola com o lançamento aberto (no iPhone o gesto "vaza" quando o detalhe cabe na tela
  // ou já chegou na ponta): só deixa o gesto passar quando o próprio detalhe ainda tem para onde rolar
  let ty = 0;
  box.addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
  box.addEventListener('touchmove', (e) => {
    if (e.touches.length > 1) return;
    const d = e.touches[0].clientY - ty;
    const max = scroller.scrollHeight - scroller.clientHeight;
    const can = max > 1 && ((d < 0 && scroller.scrollTop < max - 1) || (d > 0 && scroller.scrollTop > 0));
    if (!can && e.cancelable) e.preventDefault();
  }, { passive: false });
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
    if (dy > 110) close(); else { stage.style.transition = 'transform .25s'; stage.style.transform = ''; setTimeout(() => { stage.style.transition = ''; }, 260); }
  });

  open = { close };
}

function focusRoot() {
  let r = document.getElementById('tf-root');
  if (!r) { r = document.createElement('div'); r.id = 'tf-root'; document.body.append(r); }
  return r;
}

export function mountTxFocus() {
  if (window.__txFocus) return;
  window.__txFocus = true;
  focusRoot();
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
