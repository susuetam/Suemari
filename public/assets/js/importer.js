// Importar fatura de cartão ou extrato: arquivo (CSV/OFX) ou texto colado (IA) → prévia → lança em lote.
import { state, createTxBulk } from './store.js';
import { api } from './api.js';
import { $, $$, modal, toast, toastError, confetti } from './ui.js';
import { esc, money, dateLabel, norm, ymOf, addDays, pastDate } from './fmt.js';
import { cardInvoiceDue } from './domain.js';
import { merchantMemory, mkey } from './merchants.js';
import { HINTS, INCOME_HINTS } from './txform.js';
import { parseStatement, isNoise, installmentOf } from './importparse.js';

const title = (s) => String(s).replace(/\*/g, ' ').toLowerCase().replace(/\s+/g, ' ').trim().replace(/(^|[\s/(-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/\*/g, ' ').replace(/\s+/g, ' ').slice(0, 80);

function guessCategory(name, kind, memory) {
  const k = mkey(name);
  const mem = memory.find((m) => m.key === k || (k.length > 4 && (k.includes(m.key) || m.key.includes(k)) && m.key.length > 3));
  if (mem && kind === 'expense') return { category: mem.category, merchant: mem.label };
  const n = norm(name);
  const hit = (kind === 'expense' ? HINTS : INCOME_HINTS).find(([re]) => re.test(n));
  return { category: hit ? hit[1] : 'outros', merchant: null };
}

function isDuplicate(row) {
  return state.transactions.some((t) => !t.masked && t.kind === row.kind && Math.abs(t.amountCents - row.amountCents) <= 1
    && (t.date === row.date || (t.paymentMethod === 'credito' && Math.abs(Date.parse(t.date) - Date.parse(row.date)) <= 2 * 864e5)));
}

export function openImporter() {
  let rows = [];
  let source = 'cartao';
  const cards = state.catalog.CARDS;
  const defaultCard = cards[0].key;
  const nextDue = (key) => cardInvoiceDue(state.cards[key], state.today);
  const { root, close } = modal({
    title: '📥 Importar fatura ou extrato',
    size: 'lg',
    body: `<div class="imp" id="imp">
      <div class="seg" role="radiogroup" aria-label="De onde vêm os lançamentos">
        <input type="radio" id="imp-src-c" name="impsrc" value="cartao" checked><label for="imp-src-c">💳 Fatura de cartão</label>
        <input type="radio" id="imp-src-e" name="impsrc" value="extrato"><label for="imp-src-e">🏦 Extrato da conta</label>
      </div>
      <div class="imp-opts">
        <label class="imp-card">Cartão <select class="input" id="imp-card">${cards.map((c) => `<option value="${c.key}">${esc(c.label)}</option>`).join('')}</select></label>
        <label class="imp-card">Vencimento desta fatura <input class="input" type="date" id="imp-due" value="${nextDue(defaultCard)}"></label>
        <label class="imp-acc" hidden>Forma <select class="input" id="imp-pm"><option value="pix">Pix</option><option value="debito">Débito</option><option value="transferencia">Transferência</option><option value="boleto">Boleto</option></select></label>
        <label ${state.users.length >= 2 ? '' : 'hidden'}>De quem <select class="input" id="imp-owner">${state.users.map((u) => `<option value="${u.email}" ${u.email === state.me.email ? 'selected' : ''}>${esc(u.name)}</option>`).join('')}${state.users.length >= 2 ? '<option value="casal">Casal</option>' : ''}</select></label>
      </div>
      <label class="imp-drop" id="imp-drop"><input type="file" id="imp-file" accept=".csv,.ofx,.txt,text/csv,text/plain" hidden>
        <span>📄</span><b>Escolher arquivo CSV ou OFX</b><small>Baixe a fatura ou o extrato no app do banco (Nubank, Itaú, Inter, BB, PicPay…) e escolha aqui.</small></label>
      <details class="imp-paste"><summary>Ou cole o texto da fatura (o Patolino lê com IA)</summary>
        <textarea class="input" id="imp-text" rows="6" maxlength="40000" placeholder="Copie as linhas da fatura no app ou no PDF e cole aqui…"></textarea>
        <button type="button" class="btn btn-soft btn-sm" data-imp-ai>✨ Ler o texto</button></details>
      <div id="imp-preview"></div>
    </div>`,
    foot: '<button class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-primary" data-imp-go disabled>Importar</button>',
  });

  const sync = () => {
    source = root.querySelector('input[name=impsrc]:checked').value;
    $$('.imp-card', root).forEach((x) => { x.hidden = source !== 'cartao'; });
    $('.imp-acc', root).hidden = source === 'cartao';
    if (source === 'cartao' && rows.length) rows.forEach(applySource);
    paint();
  };

  const memory = merchantMemory();
  function applySource(r) {
    // cartão: valor positivo é compra; extrato: negativo é saída
    r.kind = r.sign === undefined ? r.kind : source === 'cartao' ? (r.sign >= 0 ? 'expense' : 'income') : (r.sign < 0 ? 'expense' : 'income');
    const g = guessCategory(r.clean, r.kind, memory);
    if (!r.touched) r.category = g.category;
    r.merchant = r.kind === 'expense' ? (g.merchant || r.clean) : '';
  }

  function load(list, fromAI = false) {
    const year = Number(state.today.slice(0, 4));
    rows = list.map((x, i) => {
      const { clean, inst, of } = installmentOf(x.name);
      const r = { id: i, date: x.date, raw: x.name, clean: title(clean || x.name), amountCents: x.amountCents, sign: fromAI ? undefined : x.sign, kind: x.kind || 'expense', inst: x.installment || inst, of: x.installments || of, category: x.category || 'outros', touched: fromAI && !!x.category };
      if (r.date && Number(r.date.slice(0, 4)) > year + 1) r.date = `${year}${r.date.slice(4)}`;
      r.date = pastDate(r.date, state.today); // "28/12" lido em janeiro é de dezembro passado
      applySource(r);
      if (fromAI && x.merchant && r.kind === 'expense') r.merchant = x.merchant;
      r.noise = isNoise(x.name);
      r.dup = isDuplicate(r);
      r.on = !r.noise && !r.dup && !(source === 'cartao' && r.kind === 'income');
      return r;
    });
    paint();
  }

  function paint() {
    const box = $('#imp-preview', root);
    const go = root.querySelector('[data-imp-go]');
    if (!rows.length) { box.innerHTML = ''; go.disabled = true; return; }
    const sel = rows.filter((r) => r.on);
    const exp = sel.filter((r) => r.kind === 'expense').reduce((s, r) => s + r.amountCents, 0);
    const inc = sel.filter((r) => r.kind === 'income').reduce((s, r) => s + r.amountCents, 0);
    const cats = (kind) => (kind === 'income' ? state.catalog.INCOME_CATEGORIES : state.catalog.EXPENSE_CATEGORIES);
    box.innerHTML = `<div class="imp-sum"><b>${sel.length} de ${rows.length} selecionados</b><span>${exp ? `<span class="neg">−${money(exp)}</span>` : ''}${inc ? ` <span class="pos">+${money(inc)}</span>` : ''}</span>
        <button type="button" class="btn btn-ghost btn-sm" data-imp-all>${sel.length === rows.length ? 'Desmarcar todos' : 'Marcar todos'}</button></div>
      <div class="imp-list">${rows.map((r) => `<div class="imp-row ${r.on ? '' : 'off'}" data-row="${r.id}">
        <input type="checkbox" ${r.on ? 'checked' : ''} aria-label="Importar ${esc(r.clean)}">
        <div class="ir-main"><b>${esc(r.clean)}</b><small>${esc(dateLabel(r.date))}${r.inst ? ` · parcela ${r.inst}/${r.of}` : ''}${r.dup ? ' · <em>parece já lançado</em>' : ''}${r.noise ? ' · <em>pagamento/saldo</em>' : ''}</small></div>
        <select class="input ir-cat" aria-label="Categoria">${cats(r.kind).map((c) => `<option value="${c.key}" ${c.key === r.category ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}</select>
        <span class="ir-amt num ${r.kind === 'income' ? 'pos' : ''}">${r.kind === 'income' ? '+' : '−'}${money(r.amountCents)}</span>
      </div>`).join('')}</div>
      <p class="hint">Linhas que parecem já lançadas ou que são pagamento da fatura vêm desmarcadas. ${source === 'cartao' ? 'Parcelas entram como o valor da parcela desta fatura.' : ''}</p>`;
    go.disabled = !sel.length;
    go.textContent = sel.length ? `Importar ${sel.length}` : 'Importar';
  }

  async function readFile(file) {
    if (!file) return;
    if (file.size > 3_000_000) return toastError(new Error('Arquivo grande demais (máx. 3 MB).'));
    let text = await file.text();
    if (/�/.test(text)) { try { text = new TextDecoder('windows-1252').decode(await file.arrayBuffer()); } catch { /* ok */ } }
    const { format, rows: list } = parseStatement(text, state.today.slice(0, 4));
    if (!list.length) {
      $('#imp-text', root).value = text.slice(0, 40000);
      root.querySelector('.imp-paste').open = true;
      return toast('Não reconheci as colunas desse arquivo. Toque em “Ler o texto” que o Patolino tenta com IA.', { emoji: '🤔', duration: 5200 });
    }
    if (format === 'OFX' && !list.some((r) => r.sign > 0) && source === 'cartao') { /* fatura em OFX: valores negativos são compras */ list.forEach((r) => { r.sign = -r.sign; }); }
    load(list);
    toast(`${list.length} linhas lidas do ${format}.`, { emoji: '📄' });
  }

  root.addEventListener('change', (e) => {
    if (e.target.name === 'impsrc') return sync();
    if (e.target.id === 'imp-file') return readFile(e.target.files?.[0]);
    if (e.target.id === 'imp-card') { $('#imp-due', root).value = nextDue(e.target.value); return; }
    const row = e.target.closest('[data-row]');
    if (!row) return;
    const r = rows[Number(row.dataset.row)];
    if (e.target.type === 'checkbox') { r.on = e.target.checked; paint(); }
    if (e.target.matches('.ir-cat')) { r.category = e.target.value; r.touched = true; }
  });

  root.addEventListener('click', async (e) => {
    if (e.target.closest('[data-imp-all]')) { const all = rows.every((r) => r.on); rows.forEach((r) => { r.on = !all; }); return paint(); }
    const ai = e.target.closest('[data-imp-ai]');
    if (ai) {
      const text = $('#imp-text', root).value;
      if (text.trim().length < 20) return toast('Cole as linhas da fatura primeiro.', { emoji: '📋' });
      ai.disabled = true; ai.textContent = 'Lendo…';
      try {
        const { items } = await api('/api/ai/statement', { method: 'POST', body: { text, today: state.today } });
        load(items, true);
        toast(`${items.length} lançamentos encontrados. Confira antes de importar.`, { emoji: '✨' });
      } catch (err) { toastError(err); }
      ai.disabled = false; ai.textContent = '✨ Ler o texto';
      return;
    }
    const go = e.target.closest('[data-imp-go]');
    if (!go) return;
    const sel = rows.filter((r) => r.on);
    const owner = $('#imp-owner', root).value;
    const card = $('#imp-card', root).value;
    const due = $('#imp-due', root).value;
    if (source === 'cartao' && !due) return toast('Informe o vencimento da fatura.', { emoji: '📅' });
    const items = sel.map((r) => {
      const base = { kind: r.kind, name: r.inst ? `${r.clean} (${r.inst}/${r.of})` : r.clean, amount: r.amountCents / 100, date: r.date > state.today ? state.today : r.date, category: r.category, owner: r.kind === 'income' && owner === 'casal' ? state.me.email : owner, precision: 'exato', type: 'variavel', description: `Importado: ${r.raw}`.slice(0, 500) };
      if (r.kind === 'income') return base;
      const cardDue = source === 'cartao' ? (due < base.date ? addDays(base.date, 1) : due) : null;
      return { ...base, merchant: r.merchant || '', status: 'pago', ...(source === 'cartao' ? { paymentMethod: 'credito', card, cardDueDate: cardDue, installments: 1, recurrence: 'parcelado' } : { paymentMethod: $('#imp-pm', root).value }) };
    });
    go.disabled = true;
    try {
      for (let i = 0; i < items.length; i += 300) await createTxBulk(items.slice(i, i + 300));
      close();
      confetti({ count: 60 });
      toast(`${items.length} lançamentos importados${source === 'cartao' ? ` na fatura de ${ymOf(due).split("-").reverse().join("/")}` : ''}!`, { emoji: '📥' });
    } catch (err) { toastError(err); go.disabled = false; }
  });

  const drop = $('#imp-drop', root);
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('over'); readFile(e.dataTransfer.files?.[0]); });
}
