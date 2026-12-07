'use strict';
/**
 * Validação e normalização de tudo que chega do navegador.
 * O servidor nunca confia no cliente: campos desconhecidos são descartados,
 * enums são conferidos e valores monetários viram centavos inteiros.
 */
const { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_METHODS, BANKS } = require('./catalog');
const store = require('./db');
const MEMBERS = () => store.members();
const isEmail = (e) => /^[^@\s]{1,64}@[^@\s]+\.[^@\s]{2,}$/.test(String(e || '')) && String(e).length <= 120;
const { canonicalMerchant, renamedName } = require('./merchants');

class ValidationError extends Error {
  constructor(field, message) {
    super(message);
    this.field = field;
    this.status = 400;
  }
}

const keys = (list) => new Set(list.map((x) => x.key));
const EXP = keys(EXPENSE_CATEGORIES);
const INC = keys(INCOME_CATEGORIES);
const PAY = keys(PAYMENT_METHODS);
// cartões são do espaço (cada pessoa/casal cadastra os seus)
const CARD_SET = () => new Set(Object.keys(store.get()?.cards || {}));
const AUTO = new Set(PAYMENT_METHODS.filter((m) => m.auto).map((m) => m.key));

function str(v, field, { min = 0, max = 200, required = false, lines = false } = {}) {
  let s = v == null ? '' : String(v);
  // lines: mantém as quebras de linha (itens da nota um embaixo do outro)
  s = lines
    ? s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').split('\n').map((l) => l.trim()).filter(Boolean).join('\n')
    : s.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  if (required && s.length < Math.max(1, min)) throw new ValidationError(field, `Preencha o campo "${field}".`);
  if (s.length > max) throw new ValidationError(field, `"${field}" pode ter no máximo ${max} caracteres.`);
  return s;
}

function isRealDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d && y >= 2000 && y <= 2100;
}

function date(v, field, { required = false } = {}) {
  if (v == null || v === '') {
    if (required) throw new ValidationError(field, `Informe a data (${field}).`);
    return null;
  }
  const s = String(v);
  if (!isRealDate(s)) throw new ValidationError(field, `Data inválida em "${field}".`);
  return s;
}

function month(v, field = 'mês') {
  const s = String(v || '');
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(s)) throw new ValidationError(field, 'Mês inválido (use AAAA-MM).');
  return s;
}

/** Aceita número (12.5) ou texto brasileiro ("1.234,56") e devolve centavos. */
function cents(v, field, { allowZero = false } = {}) {
  let n;
  if (typeof v === 'number') n = v;
  else {
    const s = String(v ?? '').trim().replace(/[R$\s]/g, '');
    const norm = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s;
    n = Number(norm);
  }
  if (!Number.isFinite(n)) throw new ValidationError(field, 'Valor inválido.');
  const c = Math.round(n * 100);
  if (c < 0 || (!allowZero && c === 0)) throw new ValidationError(field, 'O valor precisa ser maior que zero.');
  if (c > 10_000_000_000) throw new ValidationError(field, 'Valor alto demais.');
  return c;
}

function oneOf(v, set, field, fallback) {
  if ((v == null || v === '') && fallback !== undefined) return fallback;
  const s = String(v);
  if (!set.has(s)) throw new ValidationError(field, `Opção inválida em "${field}".`);
  return s;
}

// no modo Solo não existe "do casal": tudo é da própria pessoa
const soloOwner = (o) => (o === 'casal' && MEMBERS().length === 1 ? MEMBERS()[0] : o);
const OWNERS = () => new Set([...MEMBERS(), 'casal']);

function transaction(input, existing = null) {
  const b = { ...(existing || {}), ...(input || {}) };
  const kind = oneOf(b.kind, new Set(['expense', 'income']), 'tipo de lançamento');
  const isExp = kind === 'expense';

  const t = {
    kind,
    name: ((n) => renamedName(n) || n)(str(b.name, 'nome', { required: true, max: 80 })),
    category: oneOf(b.category, isExp ? EXP : INC, 'categoria', isExp ? 'outros' : 'outras'),
    amountCents: cents(b.amountCents != null && b.amount == null ? b.amountCents / 100 : b.amount, 'valor'),
    precision: oneOf(b.precision, new Set(['exato', 'estimado']), 'valor certo/estimado', 'exato'),
    type: oneOf(b.type, new Set(['fixo', 'variavel']), 'fixo/variável', 'variavel'),
    date: date(b.date, 'data', { required: true }),
    time: b.time == null || b.time === '' ? null : (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(b.time)) ? String(b.time) : (() => { throw new ValidationError('horário', 'Horário inválido (use HH:MM).'); })()),
    owner: soloOwner(oneOf(b.owner, OWNERS(), 'de quem é')),
    description: str(b.description, 'descrição', { max: 500, lines: true }),
    merchant: canonicalMerchant(str(b.merchant, 'estabelecimento', { max: 60 })).slice(0, 60),
    // lançamento que substitui um mês de algo que se repete (editado "só neste mês")
    overrideOf: b.overrideOf ? str(b.overrideOf, 'original', { max: 60 }) : null,
    overrideYm: b.overrideOf && b.overrideYm ? month(b.overrideYm, 'mês ajustado') : null,
    // surpresa: fica escondido do outro até essa data
    surpriseUntil: b.surpriseUntil ? date(b.surpriseUntil, 'revelar em') : null,
  };
  // gasto do casal: quem tirou o dinheiro do bolso (para o "quem paga?")
  t.payer = isExp && t.owner === 'casal' && MEMBERS().includes(b.payer) ? b.payer : null;

  if (isExp) {
    t.paymentMethod = oneOf(b.paymentMethod, PAY, 'método de pagamento');
    t.dueDate = date(b.dueDate, 'vencimento');
    t.status = oneOf(b.status, new Set(['pago', 'pendente']), 'status', 'pago');
    t.autoDay = null;
    if (AUTO.has(t.paymentMethod)) {
      // Pix/débito automático: desconta todo mês no dia escolhido, até ser encerrado
      const d = Number(b.autoDay);
      if (!Number.isInteger(d) || d < 1 || d > 31) throw new ValidationError('dia do desconto', 'Escolha o dia do desconto (1 a 31).');
      t.autoDay = d;
      t.recurrence = 'mensal';
      t.type = 'fixo';
      t.status = 'pago';
      t.dueDate = null;
      t.installments = 1;
      t.cardDueDate = null;
      t.card = null;
      t.endMonth = b.endMonth ? month(b.endMonth, 'encerrada em') : null;
      if (t.endMonth && t.endMonth < t.date.slice(0, 7)) throw new ValidationError('encerrada em', 'O débito automático não pode terminar antes de começar.');
    } else if (t.paymentMethod === 'credito') {
      t.card = oneOf(b.card, CARD_SET(), 'qual cartão');
      t.recurrence = oneOf(b.recurrence, new Set(['parcelado', 'mensal']), 'cobrança', 'parcelado');
      if (t.recurrence === 'mensal' && t.category !== 'assinaturas') {
        throw new ValidationError('cobrança', 'A cobrança mensal no cartão é para a categoria Assinaturas.');
      }
      t.cardDueDate = date(b.cardDueDate, 'vencimento do cartão', { required: true });
      if (t.cardDueDate < t.date) throw new ValidationError('vencimento do cartão', 'O vencimento da fatura não pode ser antes da compra.');
      if (t.recurrence === 'mensal') {
        // assinatura: o valor informado é o de cada mês e se repete em toda fatura até ser encerrada
        t.installments = 1;
        t.type = 'fixo';
        t.endMonth = b.endMonth ? month(b.endMonth, 'encerrada em') : null;
        if (t.endMonth && t.endMonth < t.cardDueDate.slice(0, 7)) throw new ValidationError('encerrada em', 'A assinatura não pode terminar antes de começar.');
      } else {
        const n = Number(b.installments ?? 1);
        if (!Number.isInteger(n) || n < 1 || n > 48) throw new ValidationError('parcelas', 'Parcelas: de 1 a 48.');
        t.installments = n;
        t.endMonth = null;
      }
    } else {
      t.installments = 1;
      t.cardDueDate = null;
      t.card = null;
      t.recurrence = null;
      t.endMonth = null;
    }
    // gasto fixo (fora Pix/débito automático e cartão): vence "todo dia X"
    const dd = b.dueDay == null || b.dueDay === '' ? null : Number(b.dueDay);
    if (dd !== null && (!Number.isInteger(dd) || dd < 1 || dd > 31)) throw new ValidationError('vence todo dia', 'Dia de vencimento inválido (1 a 31).');
    t.dueDay = t.type === 'fixo' && !AUTO.has(t.paymentMethod) && t.paymentMethod !== 'credito' ? dd : null;
    if (t.dueDay && !t.dueDate) {
      // sem data informada: próximo "dia X" a partir da data do gasto
      const [y, m] = t.date.split('-').map(Number);
      const dayIn = (yy, mm) => { const last = new Date(Date.UTC(yy, mm, 0)).getUTCDate(); return `${yy}-${String(mm).padStart(2, '0')}-${String(Math.min(t.dueDay, last)).padStart(2, '0')}`; };
      let due = dayIn(y, m);
      if (due < t.date) due = m === 12 ? dayIn(y + 1, 1) : dayIn(y, m + 1);
      t.dueDate = due;
    }
  } else {
    t.dueDay = null;
    t.paymentMethod = null;
    t.dueDate = null;
    t.status = 'pago';
    t.installments = 1;
    t.cardDueDate = null;
    t.card = null;
    t.autoDay = null;
    t.merchant = '';
    // receita fixa que cai "todo dia X": se repete sozinha todo mês até ser encerrada
    const pd = b.payDay == null || b.payDay === '' ? null : Number(b.payDay);
    if (pd !== null && (!Number.isInteger(pd) || pd < 1 || pd > 31)) throw new ValidationError('recebe todo dia', 'Dia de recebimento inválido (1 a 31).');
    t.payDay = t.type === 'fixo' ? pd : null;
    t.recurrence = t.payDay ? 'mensal' : null;
    t.endMonth = t.payDay && b.endMonth ? month(b.endMonth, 'encerrada em') : null;
    if (t.endMonth && t.endMonth < t.date.slice(0, 7)) throw new ValidationError('encerrada em', 'O recebimento não pode terminar antes de começar.');
  }
  if (isExp) t.payDay = null;
  return t;
}

function goal(input) {
  const b = input || {};
  const kind = oneOf(b.kind, new Set(['teto', 'economia', 'duelo']), 'tipo de meta');
  const g = {
    kind,
    month: month(b.month),
    title: str(b.title, 'título', { required: true, max: 60 }),
    emoji: str(b.emoji, 'emoji', { max: 8 }) || { teto: '🎯', economia: '🐷', duelo: '⚔️' }[kind],
    category: null,
    keyword: '',
    owner: 'casal',
    limitCents: null,
    targetCents: null,
  };
  if (kind === 'teto') {
    g.category = oneOf(b.category, EXP, 'categoria', null);
    g.owner = oneOf(b.owner, OWNERS(), 'de quem é', 'casal');
    g.limitCents = cents(b.limit, 'teto');
  } else if (kind === 'economia') {
    g.targetCents = cents(b.target, 'meta de economia');
  } else {
    g.category = b.category ? oneOf(b.category, EXP, 'categoria') : null;
    g.keyword = str(b.keyword, 'palavra-chave', { max: 40 });
    if (!g.category && !g.keyword) throw new ValidationError('categoria', 'O duelo precisa de uma categoria ou de um estabelecimento (ex.: iFood).');
  }
  return g;
}

function cardSettings(input) {
  const b = input || {};
  const day = (v, field) => {
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1 || n > 31) throw new ValidationError(field, `${field}: escolha um dia de 1 a 31.`);
    return n;
  };
  const out = {
    closingDay: day(b.closingDay, 'Fechamento'),
    dueDay: day(b.dueDay, 'Vencimento'),
  };
  // limite: só muda se vier no corpo (omitido não zera); null ou '' tira o limite
  if (b.limit !== undefined) out.limitCents = b.limit === null || b.limit === '' ? null : cents(b.limit, 'limite');
  // dono do cartão: e-mail de um dos dois, 'casal' ou vazio (sem dono)
  if (Object.prototype.hasOwnProperty.call(b, 'owner')) {
    const o = b.owner === null || b.owner === undefined ? '' : String(b.owner).trim().toLowerCase();
    if (o && !OWNERS().has(o)) throw new ValidationError('owner', 'Escolha de quem é o cartão.');
    out.owner = MEMBERS().length === 1 ? null : o || null;
  }
  if (b.label !== undefined) out.label = str(b.label, 'nome do cartão', { required: true, max: 24 });
  if (b.bank !== undefined) out.bank = b.bank && BANKS.some((x) => x.key === b.bank) ? b.bank : null;
  if (b.color !== undefined) out.color = /^#[0-9a-f]{6}$/i.test(String(b.color || '')) ? String(b.color).toLowerCase() : null;
  return out;
}

function cardAdvance(input) {
  const b = input || {};
  const amountCents = cents(b.amount, 'valor do adiantamento');
  if (amountCents > 100000000) throw new ValidationError('amount', 'Valor alto demais para um adiantamento.');
  return { month: month(b.month, 'fatura'), amountCents, note: str(b.note, 'observação', { max: 80 }) };
}

function profile(input) {
  const b = input || {};
  return {
    name: str(b.name, 'nome', { required: true, max: 24 }),
    avatar: str(b.avatar, 'avatar', { max: 8 }) || '🙂',
  };
}

module.exports = { isEmail, ValidationError, transaction, goal, profile, cardSettings, cardAdvance, month, date, str, cents };
