// Formatação (pt-BR) e utilitários de data. Datas são sempre strings "AAAA-MM-DD"
// e meses "AAAA-MM" — nada de fuso horário bagunçando o dia.

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const brlShort = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

export const money = (cents) => brl.format((cents || 0) / 100);
export const moneyShort = (cents) => {
  const v = (cents || 0) / 100;
  if (Math.abs(v) >= 10000) return 'R$ ' + (v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil';
  return brlShort.format(v);
};
export const pct = (x, digits = 0) => `${(x * 100).toLocaleString('pt-BR', { maximumFractionDigits: digits })}%`;

/** "1.234,56" | "1234.56" | "12" → centavos (ou NaN) */
export function parseMoney(s) {
  const t = String(s ?? '').trim().replace(/[R$\s]/g, '');
  if (!t) return NaN;
  const norm = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t;
  const n = Number(norm);
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
}
export const centsToInput = (c) => ((c || 0) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

export const ymOf = (d) => d.slice(0, 7);
export function addMonths(ym, n) {
  const [y, m] = ym.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
}
export const monthLabel = (ym) => { const [y, m] = ym.split('-').map(Number); return `${MONTHS[m - 1]} ${y}`; };
export const monthName = (ym) => MONTHS[Number(ym.split('-')[1]) - 1];
export const monthShort = (ym) => { const [y, m] = ym.split('-').map(Number); return `${MONTHS_SHORT[m - 1]}/${String(y).slice(2)}`; };
export const daysInMonth = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
/** Mesmo dia em outro mês (31 → último dia de fevereiro etc.). */
export function sameDayIn(dateStr, ym) {
  const d = Math.min(Number(dateStr.slice(8, 10)), daysInMonth(ym));
  return `${ym}-${String(d).padStart(2, '0')}`;
}
export function dateLabel(d, { weekday = false } = {}) {
  if (!d) return '';
  const [y, m, day] = d.split('-').map(Number);
  const base = `${day} de ${MONTHS_SHORT[m - 1]}`;
  if (!weekday) return base;
  const wd = WEEKDAYS[new Date(Date.UTC(y, m - 1, day)).getUTCDay()];
  return `${wd}, ${base}`;
}
export const dateShort = (d) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : '');
export const dayNum = (d) => Number(d.slice(8, 10));
export const monShort = (d) => MONTHS_SHORT[Number(d.slice(5, 7)) - 1];
export function daysBetween(a, b) {
  const t = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((t(b) - t(a)) / 864e5);
}
export function addDays(d, n) {
  const [y, m, day] = d.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, day + n));
  return dt.toISOString().slice(0, 10);
}
const TZ = 'America/Sao_Paulo'; // o servidor também conta o dia em São Paulo
const partsFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
function spParts(d) {
  const p = {};
  for (const x of partsFmt.formatToParts(d)) p[x.type] = x.value;
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour === '24' ? '00' : p.hour}:${p.minute}` };
}
/** Data (AAAA-MM-DD) no fuso de São Paulo de um ISO completo. */
export function localDate(iso) {
  return spParts(new Date(iso)).date;
}
/** Hora (HH:MM) no fuso de São Paulo de um ISO completo (ou de agora). */
export function localTime(iso) {
  return spParts(iso ? new Date(iso) : new Date()).time;
}
/** Linha de fatura sem ano: se a data caiu depois de hoje, ela é do ano anterior ("28/12" lida em janeiro). */
export function pastDate(date, today) {
  if (!date || date <= today) return date;
  const y = Number(date.slice(0, 4));
  if (y !== Number(today.slice(0, 4))) return date;
  let prev = `${y - 1}${date.slice(4)}`;
  if (prev.endsWith('-02-29')) prev = `${y - 1}-02-28`;
  return prev;
}

/** Remove acentos e caixa para buscas ("Ifood" casa com "iFood"). */
export const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
