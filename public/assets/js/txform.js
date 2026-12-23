// Formulário de gasto/receita (criar, editar, duplicar) em um modal.
import { pickImage } from './scan.js';
import { state, isCouple, createTx, updateTx, setMonthAmount, skipMonth, ownerInfo, method as methodInfo } from './store.js';
import { brandIcon, merchantBrand } from './brands.js';
import { budgetSnapshot, budgetCrossings } from './patotips.js';
import { esc, money, parseMoney, centsToInput, dateLabel, dayNum, monthShort, monthLabel, ymOf, addMonths, sameDayIn, norm, localTime } from './fmt.js';
import { modal, toast, toastError, pointsPop, confetti, $, $$ } from './ui.js';
import { cardInvoiceDue, isMonthly } from './domain.js';
import { avatarHtml, avatarText } from './avatars.js';
import { cardArt, cardOwner, ownerAvatars } from './cardart.js';
import { merchantMemory, mountMerchantManager, mkey } from './merchants.js';

const MERCHANTS = ['iFood', 'Rappi', 'Zé Delivery', 'Uber', '99', '99Food', 'Uber Eats', 'Mercado Livre', 'Amazon', 'Shopee', 'Shein', 'C&A', 'Renner', 'Netflix', 'Spotify', 'Disney+', 'Prime Video', 'Max', 'Farmácia', 'Drogasil', 'Padaria', 'Assaí', 'Carrefour', 'Pão de Açúcar', 'Atacadão', 'McDonald\'s', 'Burger King', 'Vivo', 'Claro', 'Posto', 'Sympla', 'Ingresso.com'];
// palavra no nome → categoria sugerida
export const HINTS = [
  [/emprestimo|consignado|financiamento|credito pessoal|parcela do banco|agiota/, 'emprestimo'],
  [/ifood|rappi|ze delivery|uber ?eats|delivery|aiqfome/, 'delivery'],
  [/magazine|magalu|amazon|mercado ?livre|americanas|casas bahia|kabum|aliexpress|shopee/, 'casa'],
  [/mercado|supermerc|assai|atacad|carrefour|pao de acucar|hortifruti|feira|sacolao|sams club|makro/, 'mercado'],
  [/uber|99|taxi|gasolina|combust|posto|onibus|metro|estacion|pedagio|ipva|\bjae\b|riocard|brt\b|vlt\b/, 'transporte'],
  [/netflix|spotify|disney|prime|hbo|max|youtube|icloud|google one|assinatura|deezer|globoplay/, 'assinaturas'],
  [/farmacia|remedio|drogaria|drogasil|raia|pague menos|panvel|consulta|medic|dentista|exame|plano de saude|terapia|laborat/, 'saude'],
  [/luz|energia|enel|agua|sabesp|internet|vivo|claro|tim|celular|gas\b|telefone/, 'contas'],
  [/aluguel|condominio|iptu|faxina|diarista|reforma|movel|decor/, 'casa'],
  [/restaurante|lanche|almoco|jantar|padaria|cafe|pizza|hamburg|bar\b/, 'alimentacao'],
  [/cinema|show|ingresso|teatro|festa|passeio|sympla|parque/, 'lazer'],
  [/roupa|tenis|sapato|shein|renner|zara|c&a|riachuelo|camisa|vestido/, 'roupas'],
  [/salao|cabelo|unha|manicure|barbear|cosmet|perfume|maquiagem/, 'beleza'],
  [/curso|faculdade|escola|livro|udemy|mensalidade/, 'educacao'],
  [/pet|racao|veterin|petz|cobasi/, 'pets'],
  [/presente|aniversario/, 'presentes'],
  [/passagem|hotel|airbnb|viagem|hostel|voo/, 'viagem'],
];
export const INCOME_HINTS = [
  [/emprestimo|consignado|credito pessoal/, 'emprestimo'],
  [/salario|pagamento|holerite/, 'salario'],
  [/freela|job|projeto|extra|bico/, 'freela'],
  [/vale|vr|va\b|beneficio|alelo|sodexo|ticket/, 'beneficio'],
  [/rendimento|dividendo|cdb|tesouro|investimento/, 'investimentos'],
  [/reembolso|estorno|devolu/, 'reembolso'],
];

const radio = (name, value, label, checked, extra = '') =>
  `<input type="radio" id="${name}-${value}" name="${name}" value="${esc(value)}" ${checked ? 'checked' : ''} ${extra}><label for="${name}-${value}">${label}</label>`;

function lastCard() {
  try { return localStorage.getItem(`suemari:card:${state.me.email}`) || ''; } catch { return ''; }
}

function defaultCardDue(purchaseDate, cardKey) {
  const card = cardKey && state.cards?.[cardKey];
  if (card) return cardInvoiceDue(card, purchaseDate);
  let day = 10;
  try { day = Number(localStorage.getItem(`suemari:cardDay:${state.me.email}`)) || 10; } catch { /* ok */ }
  let ym = ymOf(purchaseDate);
  let d = sameDayIn(`2000-01-${String(day).padStart(2, '0')}`, ym);
  if (d <= purchaseDate) { ym = addMonths(ym, 1); d = sameDayIn(`2000-01-${String(day).padStart(2, '0')}`, ym); }
  return d;
}

/**
 * @param {{kind?:'expense'|'income', tx?:object, duplicate?:boolean, learn?:object, onSaved?:Function}} opts
 * `learn`: o que a IA leu na nota; vai junto ao salvar um gasto novo.
 */
const nowHHMM = () => localTime();
const createdHHMM = (iso) => localTime(iso);

export function openTxForm({ kind = 'expense', tx = null, entry = null, duplicate = false, preset = null, learn = null, onSaved } = {}) {
  const editing = !!tx && !duplicate;
  let scanned = learn;
  // conta mensal aberta a partir de um mês: dá para mudar só o valor daquele mês
  const monthEntry = editing && entry && isMonthly(tx) ? entry : null;
  let scope = monthEntry ? 'mes' : 'todos';
  const base = tx
    ? { ...tx, ...(duplicate ? { date: state.today, status: tx.kind === 'expense' && tx.dueDate ? 'pendente' : 'pago' } : {}) }
    : { kind, owner: state.me.email, date: state.today, time: nowHHMM(), precision: 'exato', type: 'variavel', status: 'pago', installments: 1, ...(preset || {}) };
  if (tx && !base.time) base.time = duplicate ? nowHHMM() : createdHHMM(tx.createdAt);
  // editar "só este mês": vira um lançamento separado daquele mês, com tudo editável
  const origBase = { ...base };
  const monthBase = monthEntry ? {
    ...base,
    date: monthEntry.date,
    amountCents: monthEntry.cents,
    ...(tx.paymentMethod === 'credito' ? { cardDueDate: monthEntry.date } : {}),
    ...(tx.kind === 'expense' && tx.paymentMethod !== 'credito' ? { dueDay: tx.dueDay || Number(monthEntry.date.slice(8, 10)), dueDate: monthEntry.date } : {}),
    ...(tx.paidMonths?.[monthEntry.ym] ? { status: 'pago' } : {}),
  } : null;
  if (monthEntry) Object.assign(base, monthBase);
  let k = base.kind;
  let touchedCategory = !!tx;
  let touchedStatus = !!tx;
  let touchedAutoDay = !!tx?.autoDay;
  let touchedCardDue = !!tx?.cardDueDate;
  let touchedPayDay = !!tx;

  const owners = [...state.users.map((u) => ({ key: u.email, ...ownerInfo(u.email) })), { key: 'casal', ...ownerInfo('casal') }];
  let known = merchantMemory();
  const knownKeys = new Set(known.map((m) => m.key));

  const MAX_CHIPS = 8;
  function savedHtml() {
    if (!known.length) return '';
    return `<div class="merchant-chips" aria-label="Estabelecimentos já usados">${known.slice(0, MAX_CHIPS).map((m) => `<button type="button" class="m-chip" data-merchant="${esc(m.label)}">${brandIcon(merchantBrand(m.label, '', m.category))}${esc(m.label)}</button>`).join('')}
      <button type="button" class="m-chip more" data-m-all aria-expanded="false">${known.length > MAX_CHIPS ? `Ver todos (${known.length})` : 'Editar lista'}</button></div>
      <div class="m-panel" hidden></div>
      <span class="hint">Os estabelecimentos digitados ficam salvos. Ao escolher um, a categoria vem junto.</span>`;
  }
  function redrawSaved() {
    known = merchantMemory();
    const box = $('#m-saved', root);
    if (!box) return;
    const open = !box.querySelector('.m-panel')?.hidden;
    box.innerHTML = savedHtml();
    if (open) togglePanel(true);
    const cur = known.find((x) => x.key === mkey(val('merchant')));
    root.querySelectorAll('.m-chip[data-merchant]').forEach((c) => c.classList.toggle('on', !!cur && mkey(c.dataset.merchant) === cur.key));
  }
  function togglePanel(force) {
    const box = $('#m-saved', root);
    const panel = box?.querySelector('.m-panel');
    if (!panel) return;
    const show = force ?? panel.hidden;
    panel.hidden = !show;
    const btn = box.querySelector('[data-m-all]');
    if (btn) {
      btn.setAttribute('aria-expanded', String(show));
      btn.dataset.label ||= btn.textContent;
      btn.textContent = show ? 'Ver menos' : btn.dataset.label;
    }
    if (show && panel._mm) panel._mm.redraw();
    else if (show) {
      panel._mm = mountMerchantManager(panel, {
        onPick: (m) => { if (!m) return; $('#f-merchant', root).value = m.label; recallMerchant(m); togglePanel(false); refresh(); },
        onChange: () => redrawSaved(),
      });
    }
  }

  const body = () => {
    const isExp = k === 'expense';
    const cats = isExp ? state.catalog.EXPENSE_CATEGORIES : state.catalog.INCOME_CATEGORIES;
    const cat = base.category && cats.some((c) => c.key === base.category) ? base.category : null;
    // categorias mais usadas primeiro; as demais ficam em "Mais categorias" (menos coisa na tela)
    const useCount = {};
    for (const t of state.transactions) if (t.kind === (isExp ? 'expense' : 'income')) useCount[t.category] = (useCount[t.category] || 0) + 1;
    const ranked = [...cats].sort((a, b) => (useCount[b.key] || 0) - (useCount[a.key] || 0));
    const TOP_CATS = 8;
    const topKeys = new Set(ranked.slice(0, TOP_CATS).map((c) => c.key));
    if (cat) topKeys.add(cat);
    const catsTop = cats.filter((c) => topKeys.has(c.key));
    const catsRest = cats.filter((c) => !topKeys.has(c.key));
    return `
    <form id="txf" novalidate class="stack ${scope === 'mes' ? 'scope-month' : ''}" style="gap:1.1rem">
      ${monthEntry ? `<div class="scope-box">
        <p>🔁 Isso se repete todo mês. O que você quer mudar?</p>
        <div class="seg lime" role="radiogroup" aria-label="Alterar qual mês">
          ${radio('scope', 'mes', `📅 Só ${esc(monthLabel(monthEntry.ym))}`, scope === 'mes')}${radio('scope', 'todos', '🔁 Todos os meses', scope === 'todos')}
        </div>
        <p class="hint" id="scope-hint">${scope === 'mes' ? `Edite à vontade (nome, valor, data, forma de pagamento…): só ${esc(monthLabel(monthEntry.ym))} muda. Os outros meses continuam como estão.` : 'Nome, categoria, valor e tudo mais valem para todos os meses.'}</p>
      </div>` : ''}
      ${editing || duplicate ? '' : '<button type="button" class="scan-cta" data-scan><span>📸</span><span><b>Ler comprovante</b><small>Tire foto ou escolha um print: o Patolino preenche para você.</small></span></button>'}
      ${editing ? '' : `<div class="seg lime" role="radiogroup" aria-label="Tipo de lançamento">
        ${radio('kind', 'expense', '💸 Gasto', isExp)}${radio('kind', 'income', '💰 Receita', !isExp)}
      </div>`}

      <div class="field">
        <label for="f-name">${isExp ? 'Nome do gasto' : 'Nome da receita'}</label>
        <input class="input" id="f-name" name="name" maxlength="80" required autocomplete="off" list="merchants"
          placeholder="${isExp ? 'Ex.: iFood sexta à noite, Conta de luz…' : 'Ex.: Salário, Freela do site…'}" value="${esc(base.name || '')}" autofocus>
        <datalist id="merchants">${[...known.map((m) => m.label), ...MERCHANTS.filter((m) => !knownKeys.has(mkey(m)))].map((m) => `<option value="${esc(m)}">`).join('')}</datalist>
      </div>

      <div class="grid-2 amount-row">
        <div class="field">
          <label for="f-amount" id="f-amount-label">Valor</label>
          <div class="money-input"><span>R$</span><input class="input num" id="f-amount" name="amount" inputmode="decimal" placeholder="0,00" required value="${base.amountCents ? centsToInput(base.amountCents) : ''}"></div>
        </div>
        <div class="field f-precision">
          <span class="label">Esse valor é…</span>
          <div class="seg" role="radiogroup" aria-label="Valor exato ou aproximado">
            ${radio('precision', 'exato', '✅ Exato', base.precision !== 'estimado')}${radio('precision', 'estimado', '≈ Aproximado', base.precision === 'estimado')}
          </div>
          <span class="hint" id="precision-hint"></span>
        </div>
      </div>

      <div class="field">
        <span class="label">Categoria</span>
        <div class="chips" role="radiogroup" aria-label="Categoria">
          ${catsTop.map((c) => radio('category', c.key, `${c.emoji} ${esc(c.label)}`, c.key === cat)).join('')}
          ${catsRest.length ? `<span class="cats-rest" hidden>${catsRest.map((c) => radio('category', c.key, `${c.emoji} ${esc(c.label)}`, false)).join('')}</span>
          <button type="button" class="chip-more" data-cats-more aria-expanded="false">＋ Mais categorias (${catsRest.length})</button>` : ''}
        </div>
      </div>

      <div class="field">
        <span class="label">${isExp ? 'Tipo de gasto' : 'Tipo de receita'}</span>
        <div class="seg" role="radiogroup" aria-label="Fixo ou variável">
          ${radio('type', 'fixo', isExp ? '📌 Fixo' : '📌 Fixa', base.type === 'fixo')}${radio('type', 'variavel', isExp ? '🎲 Variável' : '🎲 Variável', base.type !== 'fixo')}
        </div>
        <span class="hint" id="type-hint"></span>
      </div>

      ${!isExp ? `<div class="field" id="payday-field">
        <label for="f-payday">Quando cai?</label>
        <select class="input" id="f-payday" name="payDay">
          <option value="">Só esta vez (não repete)</option>
          ${Array.from({ length: 31 }, (_, i) => i + 1).map((d) => `<option value="${d}" ${Number(base.payDay) === d ? 'selected' : ''}>🔁 Todo dia ${d}</option>`).join('')}
        </select>
        <span class="hint" id="payday-hint"></span>
      </div>` : ''}

      ${isExp ? `
      <div class="field">
        <span class="label">Método de pagamento</span>
        <div class="chips" role="radiogroup" aria-label="Método de pagamento">
          ${state.catalog.PAYMENT_METHODS.map((m) => radio('paymentMethod', m.key, `${m.emoji} ${esc(m.label)}`, m.key === (base.paymentMethod || 'pix'))).join('')}
        </div>
      </div>

      <div id="auto-box" class="card" style="background:var(--bg);box-shadow:none;display:grid;gap:.7rem">
        <b>🔄 Desconto automático</b>
        <div class="field">
          <label for="f-autoday">Dia do desconto</label>
          <select class="input" id="f-autoday" name="autoDay">
            <option value="">Escolha o dia…</option>
            ${Array.from({ length: 31 }, (_, i) => i + 1).map((d) => `<option value="${d}" ${Number(base.autoDay) === d ? 'selected' : ''}>Todo dia ${d}</option>`).join('')}
          </select>
          <span class="hint">Se o mês for mais curto (ex.: dia 31 em fevereiro), desconta no último dia.</span>
        </div>
        <span class="hint" id="auto-preview"></span>
      </div>

      <div id="credit-box" class="card" style="background:var(--bg);box-shadow:none;display:grid;gap:.9rem">
        <b>💳 Cartão de crédito</b>
        <div class="field">
          <span class="label">Qual cartão?</span>
          <div class="chips" role="radiogroup" aria-label="Qual cartão">
            ${state.catalog.CARDS.map((c) => radio('card', c.key, `${cardArt(c.key, { mini: true })} ${esc(c.label)}${ownerAvatars(cardOwner(c.key), 'chip-av')}`, c.key === (base.card || lastCard()))).join('')}
          </div>
        </div>
        <div class="field" id="rec-box">
          <span class="label">Cobrança da assinatura</span>
          <div class="seg" role="radiogroup" aria-label="Cobrança">
            ${radio('recurrence', 'mensal', '🔁 Mensal', base.recurrence !== 'parcelado')}${radio('recurrence', 'parcelado', '🧾 Parcelada / à vista', base.recurrence === 'parcelado')}
          </div>
          <span class="hint">Mensal: entra sozinha em toda fatura até ser encerrada.</span>
        </div>
        <div class="grid-2">
          <div class="field" id="inst-field">
            <label for="f-inst">Número de parcelas</label>
            <input class="input num" type="number" id="f-inst" name="installments" min="1" max="48" value="${base.installments || 1}">
          </div>
          <div class="field">
            <label for="f-card" id="f-card-label">Vencimento do cartão (1ª fatura)</label>
            <input class="input" type="date" id="f-card" name="cardDueDate" value="${esc(base.cardDueDate || '')}">
          </div>
        </div>
        <span class="hint" id="inst-preview"></span>
      </div>` : ''}

      <div class="grid-2">
        <div class="field">
          <label for="f-date" id="f-date-label">${isExp ? 'Data e horário do gasto' : 'Data e horário'}</label>
          <div class="date-time">
            <input class="input" type="date" id="f-date" name="date" required value="${esc(base.date || state.today)}">
            <input class="input" type="time" id="f-time" name="time" aria-label="Horário" value="${esc(base.time || '')}">
          </div>
        </div>
        ${isExp ? `
        <div class="field" id="due-field">
          <label for="f-due" id="f-due-label">Vencimento da conta <span class="opt">(opcional)</span></label>
          <input class="input" type="date" id="f-due" name="dueDate" value="${esc(base.dueDate || '')}">
          <select class="input" id="f-dueday" name="dueDay" style="display:none">
            <option value="">Escolha o dia…</option>
            ${Array.from({ length: 31 }, (_, i) => i + 1).map((d) => `<option value="${d}" ${Number(base.dueDay || (base.type === 'fixo' && base.dueDate ? Number(base.dueDate.slice(8)) : 0)) === d ? 'selected' : ''}>Todo dia ${d}</option>`).join('')}
          </select>
          <span class="hint" id="due-hint">Para boletos e contas: luz, aluguel, escola…</span>
        </div>` : '<div></div>'}
      </div>

      ${isExp ? `<label class="switch" id="paid-switch"><input type="checkbox" name="paid" id="f-paid" ${base.status !== 'pendente' ? 'checked' : ''}> <span id="paid-label">Já está pago</span></label>
      <p class="hint" id="paid-hint" style="margin-top:-.5rem"></p>` : ''}

      ${!isCouple() ? `<input type="hidden" name="owner" value="${esc(state.me.email)}">` : `<div class="field">
        <span class="label">${isExp ? 'De quem é o gasto?' : 'Quem recebeu?'}</span>
        <div class="seg" role="radiogroup" aria-label="Dono">
          ${owners.map((o) => radio('owner', o.key, `${avatarHtml(o.avatar)} ${esc(o.name)}`, o.key === base.owner)).join('')}
        </div>
        <span class="hint">Gastos individuais contam no placar e nos duelos; os do casal não.</span>
      </div>

      ${isExp ? `<div class="field" id="payer-field">
        <span class="label">Quem pagou?</span>
        <div class="seg" role="radiogroup" aria-label="Quem pagou">
          ${state.users.map((u) => radio('payer', u.email, `${avatarHtml(u.avatar)} ${esc(u.name)}`, (base.payer || state.me.email) === u.email)).join('')}
        </div>
        <span class="hint" id="payer-hint">Entra no “Acerto do casal”: cada um banca metade dos gastos do casal.</span>
      </div>` : ''}

      <div class="field surprise-field">
        <label class="switch"><input type="checkbox" name="surprise" id="f-surprise" ${base.surpriseUntil ? 'checked' : ''}>
          <span>🤫 É surpresa! <small class="muted">Esconde do(a) ${esc(state.users.find((u) => u.email !== state.me.email)?.name || 'outro')} até uma data.</small></span></label>
        <div id="surprise-box" style="${base.surpriseUntil ? '' : 'display:none'}">
          <label for="f-surprise-until" class="small">Revelar em</label>
          <input class="input" type="date" id="f-surprise-until" name="surpriseUntil" value="${esc(base.surpriseUntil || '')}" min="${state.today}">
          <span class="hint">Até lá, aparece só “🎁 Surpresa” (o valor continua contando no saldo).</span>
        </div>
      </div>`}

      ${isExp ? `
      <div class="field">
        <label for="f-merchant">Estabelecimento <span class="opt">(opcional — usado nos duelos)</span></label>
        <input class="input" id="f-merchant" name="merchant" maxlength="60" list="merchants" autocomplete="off" placeholder="Ex.: iFood, Assaí, Shein" value="${esc(base.merchant || '')}">
        <div class="m-saved" id="m-saved">${savedHtml()}</div>
      </div>` : ''}

      ${descField(base.description || '', isExp)}
      <p class="hint" id="form-error" role="alert" style="color:var(--bad);font-weight:700"></p>
    </form>`;
  };

  const title = editing ? 'Editar lançamento' : duplicate ? 'Duplicar lançamento' : 'Novo lançamento';
  const foot = `<button class="btn btn-soft" data-close type="button">Cancelar</button>
    ${editing ? '' : '<button class="btn btn-ghost" type="button" data-save="again">Salvar e novo</button>'}
    <button class="btn btn-primary" type="button" data-save="close">${editing ? 'Salvar alterações' : 'Salvar'}</button>`;

  const { root, close } = modal({ title, body: body(), foot });

  const form = () => $('#txf', root);
  const val = (name) => form().elements[name]?.value;

  function refresh() {
    const isExp = k === 'expense';
    const type = val('type');
    const pf = $('#payer-field', root);
    if (pf) pf.style.display = val('owner') === 'casal' ? '' : 'none';
    const sb = $('#surprise-box', root);
    if (sb) {
      const on = !!form().elements.surprise?.checked;
      sb.style.display = on ? '' : 'none';
      if (on && !val('surpriseUntil')) { const d = new Date(`${state.today}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 7); $('#f-surprise-until', root).value = d.toISOString().slice(0, 10); }
    }
    $('#type-hint', root).textContent = isExp
      ? (type === 'fixo' ? 'Contas de casa, assinaturas, remédios contínuos… se repetem todo mês.' : 'Mercado, iFood, ingressos, roupas… mudam de mês a mês.')
      : (type === 'fixo' ? 'Entra todo mês: salário, aluguel recebido, benefício…' : 'Entradas pontuais: freela, venda, presente…');
    $('#precision-hint', root).textContent = val('precision') === 'estimado' ? 'Ainda pode mudar — dá para ajustar depois.' : 'Valor exato, sem surpresas.';
    if (!isExp) {
      const pf = $('#payday-field', root);
      if (pf) {
        pf.style.display = type === 'fixo' ? '' : 'none';
        const pd = Number(val('payDay'));
        $('#payday-hint', root).textContent = pd
          ? `Entra sozinha todo mês no dia ${pd}${pd > 28 ? ' (ou no último dia, nos meses mais curtos)' : ''}, até você encerrar. Dá para mudar o valor de um mês só.`
          : 'Escolha um dia para a receita entrar sozinha todo mês.';
      }
      return;
    }

    const isCredit = val('paymentMethod') === 'credito';
    $('#credit-box', root).style.display = isCredit ? 'grid' : 'none';
    const isAutoM = ['pix_auto', 'debito_auto'].includes(val('paymentMethod'));
    $('#auto-box', root).style.display = isAutoM ? 'grid' : 'none';
    $('#due-field', root).style.visibility = isAutoM ? 'hidden' : '';
    const monthlyAny = isAutoM || (isCredit && val('category') === 'assinaturas' && val('recurrence') === 'mensal');
    $('#paid-switch', root).style.display = monthlyAny ? 'none' : '';
    $('#paid-hint', root).textContent = monthlyAny
      ? '✅ Como se repete todo mês, o “Paguei” é marcado mês a mês no painel, em 📌 Contas do mês.'
      : val('type') === 'fixo' ? 'Conta fixa: ela também aparece no painel, em 📌 Contas do mês, com o “Paguei”.' : '';
    $('#f-date-label', root).textContent = isAutoM ? 'Data de início (adesão)' : 'Data do gasto';
    if (isAutoM) {
      const fx = root.querySelector('input[name=type][value=fixo]'); if (fx && !fx.checked) fx.checked = true;
      const sel = $('#f-autoday', root);
      if (!sel.value && !touchedAutoDay) sel.value = String(dayNum(val('date') || state.today));
      const d = Number(sel.value);
      const amt = parseMoney(val('amount'));
      const start = val('date') || state.today;
      let first = d ? sameDayIn(`2000-01-${String(d).padStart(2, '0')}`, ymOf(start)) : null;
      if (first && first < start) first = sameDayIn(`2000-01-${String(d).padStart(2, '0')}`, addMonths(ymOf(start), 1));
      const mLabel = val('paymentMethod') === 'pix_auto' ? 'Pix automático' : 'débito automático';
      $('#auto-preview', root).innerHTML = d && Number.isFinite(amt) && amt > 0
        ? `🔄 <b>${money(amt)}</b> todo dia <b>${d}</b> no ${mLabel}, a partir de <b>${dateLabel(first)}</b>, até encerrar.`
        : 'Informe o valor mensal e o dia do desconto.';
    }
    const isSub = val('category') === 'assinaturas';
    $('#rec-box', root).style.display = isCredit && isSub ? 'grid' : 'none';
    const monthly = isCredit && isSub && val('recurrence') === 'mensal';
    $('#inst-field', root).style.display = monthly ? 'none' : '';
    $('#f-card-label', root).textContent = monthly ? 'Vencimento do cartão (1ª cobrança)' : 'Vencimento do cartão (1ª fatura)';
    if (monthly) { const fx = root.querySelector('input[name=type][value=fixo]'); if (fx && !fx.checked) fx.checked = true; }
    const date = val('date') || state.today;
    const card = $('#f-card', root);
    if (isCredit && (!card.value || !touchedCardDue)) card.value = defaultCardDue(date, val('card'));
    const amount = parseMoney(val('amount'));
    const n = Math.max(1, Math.min(48, Number(val('installments')) || 1));
    $('#f-amount-label', root).textContent = scope === 'mes' ? `Valor de ${monthLabel(monthEntry.ym)}` : monthly || isAutoM ? 'Valor mensal' : isCredit && n > 1 ? 'Valor (total da compra)' : 'Valor';
    const cardName = state.catalog.CARDS.find((c) => c.key === val('card'))?.label;
    if (monthly) {
      $('#inst-preview', root).innerHTML = Number.isFinite(amount) && amount > 0
        ? `🔁 <b>${money(amount)}</b> todo mês na fatura ${cardName ? `do <b>${esc(cardName)}</b>` : 'do cartão'}${card.value ? ` (dia ${dayNum(card.value)})` : ''}, a partir de <b>${card.value ? monthShort(ymOf(card.value)) : '—'}</b>, até vocês encerrarem a assinatura.`
        : 'Informe o valor mensal da assinatura.';
    } else if (isCredit) {
      const first = card.value ? monthShort(ymOf(card.value)) : '—';
      $('#inst-preview', root).innerHTML = Number.isFinite(amount) && amount > 0
        ? `${n}x de <b>${money(Math.floor(amount / n))}</b> · 1ª parcela na fatura de <b>${first}</b>${n > 1 ? ` · última em <b>${card.value ? monthShort(addMonths(ymOf(card.value), n - 1)) : '—'}</b>` : ''}. As parcelas entram no mês de cada fatura.`
        : 'Informe o valor total para ver as parcelas.';
    }
    // gasto fixo (fora automático e cartão): "Vence todo dia X" no lugar da data
    const fixedDue = val('type') === 'fixo' && !isAutoM && !isCredit;
    $('#f-due', root).style.display = fixedDue ? 'none' : '';
    $('#f-dueday', root).style.display = fixedDue ? '' : 'none';
    $('#f-due-label', root).innerHTML = fixedDue ? 'Vence todo dia' : 'Vencimento da conta <span class="opt">(opcional)</span>';
    $('#f-due-label', root).htmlFor = fixedDue ? 'f-dueday' : 'f-due';
    const due = val('dueDate');
    $('#due-hint', root).textContent = fixedDue && !val('dueDay') ? 'Em que dia do mês essa conta vence? (ex.: todo dia 10)' : due
      ? (val('type') === 'fixo' ? `📅 Todo dia ${dayNum(due)} — próxima: ${dateLabel(due)}` : `📅 Vence em ${dateLabel(due, { weekday: true })}`)
      : 'Para boletos e contas: luz, aluguel, escola…';
    if (!touchedStatus && due) {
      const pending = due >= state.today;
      $('#f-paid', root).checked = !pending;
    }
    const paidNow = $('#f-paid', root).checked;
    $('#paid-label', root).textContent = paidNow ? 'Já está pago ✅' : 'Ainda vou pagar ⏳ (vai aparecer em “Contas a vencer”)';
    syncPayer();
  }

  /** "Quem pagou?" só vale para conta já paga: se ainda vai pagar, fica bloqueado. */
  function syncPayer() {
    const pf = $('#payer-field', root);
    const paid = $('#f-paid', root);
    if (!pf || !paid) return;
    const pm = val('paymentMethod');
    const monthly = ['pix_auto', 'debito_auto'].includes(pm) || (pm === 'credito' && form().elements.recurrence?.value === 'mensal');
    const locked = !paid.checked && !monthly;
    pf.classList.toggle('is-locked', locked);
    pf.querySelectorAll('input[name="payer"]').forEach((i) => { i.disabled = locked; });
    pf.querySelector('.label').textContent = locked ? 'Quem pagou? (ainda ninguém)' : 'Quem pagou?';
    $('#payer-hint', root).textContent = locked
      ? 'Ainda não foi pago. Quando alguém tocar em “Paguei”, fica registrado quem pagou e entra no Acerto do casal.'
      : 'Entra no “Acerto do casal”: cada um banca metade dos gastos do casal.';
  }

  /** Calcula o próximo vencimento ("todo dia X") a partir da data do gasto. */
  function syncDueFromDay() {
    const d = Number(val('dueDay'));
    const isFixedDue = val('type') === 'fixo' && !['pix_auto', 'debito_auto', 'credito'].includes(val('paymentMethod'));
    if (!d || !isFixedDue) return;
    const start = val('date') || state.today;
    const pad = `2000-01-${String(d).padStart(2, '0')}`;
    let next = sameDayIn(pad, ymOf(start));
    if (next < start) next = sameDayIn(pad, addMonths(ymOf(start), 1));
    $('#f-due', root).value = next;
  }

  function suggestCategory() {
    if (touchedCategory) return;
    const n = norm(val('name'));
    const list = k === 'expense' ? HINTS : INCOME_HINTS;
    const hit = list.find(([re]) => re.test(n));
    if (hit) {
      const r = root.querySelector(`input[name=category][value="${hit[1]}"]`);
      if (r && !r.checked) { r.checked = true; showCatsRest(r); r.nextElementSibling.animate([{ transform: 'scale(1.15)' }, { transform: 'scale(1.04)' }], { duration: 300 }); }
    }
    if (k === 'expense' && !val('merchant')) {
      const mem = known.find((x) => x.key === mkey(val('name')));
      const m = mem?.label || MERCHANTS.find((x) => norm(x) === n);
      if (m) { $('#f-merchant', root).value = m; if (mem) recallMerchant(mem, false); }
    }
  }

  /** Mostra as categorias menos usadas (quando a pessoa pede ou quando uma delas foi escolhida sozinha). */
  function showCatsRest(r) {
    const rest = root.querySelector('.cats-rest');
    if (!rest || (r && !rest.contains(r))) return;
    rest.hidden = false;
    root.querySelector('[data-cats-more]')?.remove();
  }

  /** Escolheu um estabelecimento já usado: traz a categoria (e o nome, se estiver vazio). */
  function recallMerchant(mem, fillName = true) {
    if (!mem) return;
    if (fillName && !val('name').trim() && mem.name) $('#f-name', root).value = mem.name;
    if (!touchedCategory && mem.category) {
      const r = root.querySelector(`input[name=category][value="${mem.category}"]`);
      if (r && !r.checked) { r.checked = true; showCatsRest(r); r.nextElementSibling?.animate([{ transform: 'scale(1.15)' }, { transform: 'scale(1.04)' }], { duration: 300 }); }
    }
    root.querySelectorAll('.m-chip').forEach((c) => c.classList.toggle('on', mkey(c.dataset.merchant) === mem.key));
  }

  function bind() {
    const f = form();
    f.addEventListener('input', (e) => {
      if (e.target.name === 'name') suggestCategory();
      if (e.target.name === 'merchant') { const mem = known.find((x) => x.key === mkey(e.target.value)); if (mem) recallMerchant(mem); else root.querySelectorAll('.m-chip.on').forEach((c) => c.classList.remove('on')); }
      if (e.target.name === 'category') touchedCategory = true;
      if (e.target.name === 'paid') touchedStatus = true;
      if (e.target.name === 'autoDay') touchedAutoDay = true;
      if (e.target.name === 'cardDueDate') touchedCardDue = true;
      if (['dueDay', 'date', 'type', 'paymentMethod'].includes(e.target.name)) syncDueFromDay();
      if (k === 'income' && e.target.name === 'type' && e.target.value === 'fixo' && !val('payDay') && !touchedPayDay) {
        const sel = $('#f-payday', root);
        if (sel && val('date')) sel.value = String(Number(val('date').slice(8, 10)));
      }
      if (e.target.name === 'payDay') touchedPayDay = true;
      e.target.classList?.remove('invalid');
      refresh();
    });
    f.addEventListener('change', (e) => {
      if (e.target.name === 'scope') {
        scope = e.target.value;
        for (const key of Object.keys(base)) delete base[key];
        Object.assign(base, scope === 'mes' ? monthBase : origBase);
        $('.modal-body', root).innerHTML = body();
        bind();
        refresh();
        return;
      }
      if (e.target.name === 'kind') {
        Object.assign(base, collect(true));
        k = e.target.value;
        base.kind = k;
        if (k === 'income') scanned = null;
        base.category = null;
        touchedCategory = false;
        $('.modal-body', root).innerHTML = body();
        bind();
        $('#f-name', root).focus();
      }
      refresh();
    });
    f.addEventListener('submit', (e) => { e.preventDefault(); save('close'); });
    f.addEventListener('keydown', (e) => {
      if (e.target.classList?.contains('dl-in')) return; // lista de compras cuida do Enter (novo item)
      if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'radio') { e.preventDefault(); save('close'); }
    });
    refresh();
  }

  function collect(loose = false) {
    const f = form();
    const isExp = k === 'expense';
    const data = {
      kind: k,
      name: val('name'),
      amount: loose ? val('amount') : parseMoney(val('amount')) / 100,
      precision: val('precision'),
      category: val('category') || null,
      type: val('type'),
      date: val('date'),
      time: val('time') || null,
      owner: val('owner'),
      payer: k === 'expense' && val('owner') === 'casal' && !$('#payer-field', root)?.classList.contains('is-locked') ? val('payer') || state.me.email : null,
      surpriseUntil: form().elements.surprise?.checked ? val('surpriseUntil') || null : null,
      description: val('description'),
    };
    if (!isExp) {
      data.payDay = val('type') === 'fixo' ? Number(val('payDay')) || null : null;
      data.endMonth = data.payDay ? base.endMonth || null : null;
    }
    if (isExp) {
      Object.assign(data, {
        paymentMethod: val('paymentMethod'),
        dueDate: val('dueDate') || null,
        dueDay: val('type') === 'fixo' && !['pix_auto', 'debito_auto', 'credito'].includes(val('paymentMethod')) ? Number(val('dueDay')) || null : null,
        status: f.elements.paid.checked ? 'pago' : 'pendente',
        merchant: val('merchant'),
        installments: Number(val('installments')) || 1,
        cardDueDate: val('cardDueDate') || null,
        card: val('card') || null,
        recurrence: ['pix_auto', 'debito_auto'].includes(val('paymentMethod')) ? 'mensal'
          : val('paymentMethod') === 'credito' ? (val('category') === 'assinaturas' ? val('recurrence') || 'mensal' : 'parcelado') : null,
        autoDay: Number(val('autoDay')) || null,
        endMonth: base.endMonth || null,
      });
      if (data.recurrence === 'mensal') data.installments = 1;
    }
    if (loose) {
      data.amountCents = parseMoney(val('amount')) || 0;
      delete data.amount;
    }
    return data;
  }

  function fail(msg, sel) {
    $('#form-error', root).textContent = msg;
    if (sel) { const el = $(sel, root); el?.classList.add('invalid'); el?.focus(); }
    root.animate?.([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 260 });
  }

  // transforma o mês editado num lançamento avulso daquele mês
  function oneOffForMonth(d) {
    const ym = monthEntry.ym;
    const o = { ...d, overrideOf: tx.id, overrideYm: ym, endMonth: null };
    if (o.kind === 'income') { o.payDay = null; o.recurrence = null; return o; }
    if (o.paymentMethod === 'pix_auto') o.paymentMethod = 'pix';
    if (o.paymentMethod === 'debito_auto') o.paymentMethod = 'debito';
    o.autoDay = null;
    if (o.paymentMethod === 'credito') { o.recurrence = 'parcelado'; o.installments = 1; return o; }
    o.recurrence = null;
    if (o.type === 'fixo') {
      const day = o.dueDay || Number((o.dueDate || monthEntry.date).slice(8, 10));
      o.dueDay = day;
      if (!o.dueDate || ymOf(o.dueDate) !== ym) o.dueDate = sameDayIn(`2000-01-${String(day).padStart(2, '0')}`, ym);
    }
    const wasPaid = !!tx.paidMonths?.[ym];
    if (['pix_auto', 'debito_auto'].includes(tx.paymentMethod)) o.status = wasPaid || (o.dueDate && o.dueDate <= state.today) ? 'pago' : 'pendente';
    return o;
  }

  let busy = false;
  async function save(mode) {
    if (busy) return;
    const data = collect();
    if (!data.name.trim()) return fail('Dê um nome ao lançamento.', '#f-name');
    if (!Number.isFinite(data.amount) || data.amount <= 0) return fail('Informe um valor maior que zero.', '#f-amount');
    if (!data.category) return fail('Escolha uma categoria.');
    if (!data.date) return fail('Informe a data.', '#f-date');
    if (form().elements.surprise?.checked && (!data.surpriseUntil || data.surpriseUntil <= state.today)) return fail('Escolha uma data futura para revelar a surpresa.', '#f-surprise-until');
    if (data.kind === 'expense' && data.type === 'fixo' && !['pix_auto', 'debito_auto', 'credito'].includes(data.paymentMethod) && !data.dueDay) {
      return fail('Escolha em que dia do mês essa conta vence.', '#f-dueday');
    }
    if (['pix_auto', 'debito_auto'].includes(data.paymentMethod)) {
      if (!data.autoDay) return fail('Escolha o dia do desconto.', '#f-autoday');
      data.status = 'pago';
      data.dueDate = null;
    }
    if (data.paymentMethod === 'credito') {
      if (!data.card) return fail('Escolha qual cartão.');
      try { localStorage.setItem(`suemari:card:${state.me.email}`, data.card); } catch { /* ok */ }
      if (!data.cardDueDate) return fail('Informe o vencimento do cartão.', '#f-card');
      if (data.cardDueDate < data.date) return fail('O vencimento da fatura não pode ser antes da compra.', '#f-card');
      if (data.installments < 1 || data.installments > 48) return fail('Parcelas: de 1 a 48.', '#f-inst');
      try { localStorage.setItem(`suemari:cardDay:${state.me.email}`, String(dayNum(data.cardDueDate))); } catch { /* ok */ }
    }
    busy = true;
    $$('[data-save]', root).forEach((b) => (b.disabled = true));
    const anchor = root.querySelector(`[data-save="${mode}"]`);
    const budgetBefore = budgetSnapshot(state);
    try {
      let saved;
      if (editing && scope === 'mes') {
        saved = await createTx(oneOffForMonth(data));
        await skipMonth(tx.id, monthEntry.ym, true);
      } else saved = editing ? await updateTx(tx.id, data) : await createTx(scanned && data.kind === 'expense' ? { ...data, learn: scanned } : data);
      if (editing && scope === 'mes') toast(`${saved.name}: ${monthLabel(monthEntry.ym)} atualizado. Os outros meses continuam iguais.`, { emoji: '📅' });
      else if (editing) toast('Lançamento atualizado!', { emoji: '✏️' });
      else {
        pointsPop('+2 pts', anchor);
        confetti({ count: 24, say: saved.kind === 'income' ? 'Dinheiro entrando! Quack!' : 'Anotadinho! +2 pts' });
        const m = methodInfo(saved.paymentMethod);
        toast(
          saved.kind === 'income'
            ? (saved.payDay ? `${saved.name}: ${money(saved.amountCents)} todo dia ${saved.payDay}. Entra sozinha todo mês! 🔁` : `Receita de ${money(saved.amountCents)} registrada. Bora! 💪`)
            : saved.autoDay
              ? `${saved.name}: ${money(saved.amountCents)} todo dia ${saved.autoDay} no ${m.label.toLowerCase()}. 🔄`
            : saved.recurrence === 'mensal'
              ? `${saved.name}: ${money(saved.amountCents)}/mês no cartão ${state.catalog.CARDS.find((c) => c.key === saved.card)?.label || ''}. 🔁`
              : `${saved.name}: ${money(saved.amountCents)}${saved.installments > 1 ? ` em ${saved.installments}x` : ''} no ${m.label.toLowerCase()}${saved.card ? ` ${state.catalog.CARDS.find((c) => c.key === saved.card)?.label || ''}` : ''}.`,
          { emoji: saved.kind === 'income' ? '💰' : '📝' },
        );
      }
      // avisa quando um teto do mês passa de 80% ou estoura com este lançamento
      for (const c of budgetCrossings(budgetBefore, budgetSnapshot(state))) {
        setTimeout(() => toast(c.level === 'estourou' ? `O teto “${c.g.title}” estourou (${Math.round(c.ratio * 100)}%).` : `Atenção: o teto “${c.g.title}” chegou a ${Math.round(c.ratio * 100)}%.`, { emoji: c.level === 'estourou' ? '🚨' : '⚠️', type: c.level === 'estourou' ? 'bad' : '' }), 900);
      }
      onSaved?.(saved);
      if (mode === 'again') {
        close();
        openTxForm({ kind: k });
      } else close();
    } catch (err) {
      fail(err.message);
      toastError(err);
    } finally {
      busy = false;
      $$('[data-save]', root).forEach((b) => (b.disabled = false));
    }
  }

  wireDescList(root);
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-scan]')) {
      // o seletor de foto abre no mesmo toque e o formulário continua aberto; só fecha
      // quando a pessoa escolhe uma imagem (aí abre o "Lendo o comprovante…")
      pickImage((f) => { close(); import('./scan.js').then((m) => m.scanFile(f, openTxForm)); });
      return;
    }
    if (e.target.closest('[data-m-all]')) { togglePanel(); return; }
    if (e.target.closest('[data-cats-more]')) { showCatsRest(); root.querySelector('.cats-rest input')?.focus(); return; }
    const chip = e.target.closest('[data-merchant]');
    if (chip) {
      const input = $('#f-merchant', root);
      input.value = chip.dataset.merchant;
      input.classList.remove('invalid');
      recallMerchant(known.find((x) => x.key === mkey(chip.dataset.merchant)));
      refresh();
      return;
    }
    const b = e.target.closest('[data-save]');
    if (b) save(b.dataset.save);
  });
  bind();
}

// ---------- Descrição: "Descrever o gasto" (texto livre) ou "Listar compras" (um item por linha) ----------
// O texto continua num só campo (description): na lista, cada item vira uma linha, igual às notas lidas
// do comprovante, e o detalhe do lançamento mostra como lista.
const DL_MAX = 500;
const dlRow = (v = '') => `<li class="dl-row"><span class="dl-dot" aria-hidden="true"></span><input class="input dl-in" maxlength="80" placeholder="Ex.: 2x Arroz 5kg" value="${esc(v)}" aria-label="Item da compra"><button type="button" class="dl-x" data-dl-del aria-label="Tirar item">×</button></li>`;

// Lista salva com "• " no começo de cada item: assim até uma lista de um item só continua sendo lista.
const BULLET = '• ';
export const descLines = (desc) => String(desc || '').split('\n').map((l) => l.trim()).filter(Boolean);
export const isDescList = (desc) => { const l = descLines(desc); return l.length > 1 || (l.length === 1 && l[0].startsWith('•')); };
const unbullet = (l) => l.replace(/^•\s*/, '');

function descField(desc, isExp) {
  const list = isExp && isDescList(desc);
  const lines = descLines(desc).map(unbullet);
  const toggle = isExp ? `<div class="desc-mode" role="group" aria-label="Como descrever">
      <button type="button" data-dmode="text" aria-pressed="${!list}">Descrever o gasto</button>
      <button type="button" data-dmode="list" aria-pressed="${list}">Listar compras</button>
    </div>` : '';
  return `<div class="field desc-field" data-mode="${list ? 'list' : 'text'}">
      <div class="desc-head"><label for="f-desc">Descrição <span class="opt">(opcional)</span></label>${toggle}</div>
      <textarea class="input" id="f-desc" name="description" maxlength="${DL_MAX}" placeholder="Alguma observação? Ex.: dividimos com os amigos, era aniversário da Mari…">${esc(desc)}</textarea>
      ${isExp ? `<div class="desc-list"><ul class="dl-items">${(list ? lines : ['']).map(dlRow).join('')}</ul>
        <button type="button" class="dl-add" data-dl-add><span aria-hidden="true">+</span> Adicionar item</button>
        <small class="dl-count"></small></div>` : ''}
    </div>`;
}

function wireDescList(root) {
  const field = () => root.querySelector('.desc-field');
  const area = () => root.querySelector('#f-desc');
  const rows = () => [...root.querySelectorAll('.dl-in')];
  const sync = () => {
    if (field()?.dataset.mode !== 'list') return;
    const items = rows().map((i) => i.value.trim()).filter(Boolean);
    let txt = items.map((i) => BULLET + i).join('\n');
    if (txt.length > DL_MAX) txt = txt.slice(0, DL_MAX);
    area().value = txt;
    const c = root.querySelector('.dl-count');
    if (c) c.textContent = items.length ? `${items.length} ${items.length === 1 ? 'item' : 'itens'}` : '';
  };
  const addRow = (after, value = '') => {
    const ul = root.querySelector('.dl-items');
    const t = document.createElement('template');
    t.innerHTML = dlRow(value);
    const li = t.content.firstElementChild;
    if (after) after.after(li); else ul.append(li);
    li.classList.add('dl-new');
    return li.querySelector('input');
  };
  const setMode = (mode) => {
    const f = field();
    if (!f || f.dataset.mode === mode) return;
    if (mode === 'list') {
      const parts = area().value.split(/\n|,|;/).map((x) => unbullet(x.trim())).filter(Boolean);
      root.querySelector('.dl-items').innerHTML = (parts.length ? parts : ['']).map(dlRow).join('');
    } else {
      area().value = rows().map((i) => i.value.trim()).filter(Boolean).join(', ').slice(0, DL_MAX);
    }
    f.dataset.mode = mode;
    f.querySelectorAll('[data-dmode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dmode === mode)));
    if (mode === 'list') { sync(); const r = rows(); (r.find((i) => !i.value) || r[r.length - 1])?.focus(); } else area().focus();
  };

  root.addEventListener('click', (e) => {
    const m = e.target.closest('[data-dmode]');
    if (m) { setMode(m.dataset.dmode); return; }
    if (e.target.closest('[data-dl-add]')) { const r = rows(); addRow(r[r.length - 1]?.closest('li')).focus(); return; }
    const del = e.target.closest('[data-dl-del]');
    if (del) {
      const li = del.closest('li');
      if (rows().length > 1) { const prev = li.previousElementSibling || li.nextElementSibling; li.remove(); prev?.querySelector('input')?.focus(); }
      else li.querySelector('input').value = '';
      sync();
    }
  });
  root.addEventListener('input', (e) => { if (e.target.classList?.contains('dl-in')) sync(); });
  root.addEventListener('keydown', (e) => {
    const inp = e.target;
    if (!inp.classList?.contains('dl-in')) return;
    const li = inp.closest('li');
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!inp.value.trim()) return;
      const next = li.nextElementSibling?.querySelector('input');
      (next && !next.value ? next : addRow(li)).focus();
    } else if (e.key === 'Backspace' && !inp.value && rows().length > 1) {
      e.preventDefault();
      const prev = li.previousElementSibling?.querySelector('input') || li.nextElementSibling?.querySelector('input');
      li.remove(); sync();
      if (prev) { prev.focus(); prev.setSelectionRange(prev.value.length, prev.value.length); }
    }
  });
  // colar uma lista (várias linhas) vira vários itens
  root.addEventListener('paste', (e) => {
    const inp = e.target;
    if (!inp.classList?.contains('dl-in')) return;
    const parts = (e.clipboardData?.getData('text') || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
    if (parts.length < 2) return;
    e.preventDefault();
    let li = inp.closest('li');
    inp.value = (inp.value + parts.shift()).trim();
    for (const p of parts) li = addRow(li, p).closest('li');
    li.querySelector('input').focus();
    sync();
  });
  sync();
}
