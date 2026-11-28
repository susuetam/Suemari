// Leitura de faturas e extratos (sem tela): OFX e CSV dos bancos brasileiros.
// Devolve linhas { date, name, amountCents, sign } — sign: -1 saída, +1 entrada, como veio no arquivo.

const strip = (s) => String(s ?? '').replace(/^﻿/, '').trim();
const noAcc = (s) => strip(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** "1.234,56" | "-1234.56" | "R$ 12,00" | "(12,00)" → centavos com sinal */
export function parseAmount(raw) {
  let s = strip(raw).replace(/R\$\s?/i, '').replace(/\s/g, '');
  if (!s) return null;
  let neg = false;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  if (s.startsWith('-')) { neg = true; s = s.slice(1); }
  if (s.endsWith('-')) { neg = true; s = s.slice(0, -1); }
  if (/^[+]/.test(s)) s = s.slice(1);
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else if (/\.\d{1,2}$/.test(s)) s = s.replace(/,/g, '');
  else s = s.replace(/[.,]/g, '');
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 100) * (neg ? -1 : 1);
}

/** "28/11/2026" | "28/11/26" | "2026-11-28" | "20261128" | "28/11" (ano vem do contexto) → ISO */
export function parseDate(raw, yearHint) {
  const s = strip(raw);
  let m;
  if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return `${m[1]}-${m[2]}-${m[3]}`;
  if ((m = s.match(/^(\d{4})(\d{2})(\d{2})/))) return `${m[1]}-${m[2]}-${m[3]}`;
  if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?$/))) {
    let y = m[3] ? Number(m[3]) : Number(yearHint);
    if (y < 100) y += 2000;
    const d = Number(m[1]), mo = Number(m[2]);
    if (!y || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  return null;
}

export function parseOFX(text) {
  const out = [];
  const blocks = String(text).split(/<STMTTRN>/i).slice(1);
  for (const b of blocks) {
    const tag = (t) => (b.match(new RegExp(`<${t}>([^<\\r\\n]*)`, 'i')) || [])[1];
    const date = parseDate((tag('DTPOSTED') || '').slice(0, 8));
    const cents = parseAmount(tag('TRNAMT'));
    const name = strip(tag('MEMO') || tag('NAME') || '');
    if (date && cents && name) out.push({ date, name, amountCents: Math.abs(cents), sign: Math.sign(cents) });
  }
  return out;
}

function splitCsvLine(line, d) {
  const out = [];
  let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
    else if (ch === d && !q) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out.map(strip);
}

export function parseCSV(text, yearHint) {
  const lines = String(text).split(/\r?\n/).map((l) => l.replace(/^﻿/, '')).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const delim = [';', ',', '\t'].map((d) => [d, (lines[0].match(new RegExp(d === '\t' ? '\t' : `\\${d}`, 'g')) || []).length]).sort((a, b) => b[1] - a[1])[0][0];
  const head = splitCsvLine(lines[0], delim).map(noAcc);
  const find = (...keys) => head.findIndex((h) => keys.some((k) => h === k || h.includes(k)));
  let iDate = find('data', 'date', 'dt');
  let iName = find('descricao', 'description', 'title', 'titulo', 'historico', 'lancamento', 'estabelecimento', 'memo');
  let iAmt = find('valor', 'amount', 'value', 'quantia');
  let start = 1;
  if (iDate < 0 || iName < 0 || iAmt < 0) {
    // sem cabeçalho reconhecível: tenta adivinhar pela primeira linha
    const cols = splitCsvLine(lines[0], delim);
    iDate = cols.findIndex((c) => parseDate(c, yearHint));
    iAmt = cols.findIndex((c, i) => i !== iDate && /\d/.test(c) && parseAmount(c) !== null && /[.,]\d{2}\)?-?$/.test(c));
    iName = cols.findIndex((c, i) => i !== iDate && i !== iAmt && /[a-z]/i.test(c));
    start = 0;
    if (iDate < 0 || iName < 0 || iAmt < 0) return [];
  }
  const out = [];
  for (const l of lines.slice(start)) {
    const c = splitCsvLine(l, delim);
    const date = parseDate(c[iDate], yearHint);
    const cents = parseAmount(c[iAmt]);
    const name = strip(c[iName]);
    if (date && cents && name) out.push({ date, name, amountCents: Math.abs(cents), sign: Math.sign(cents) });
  }
  return out;
}

/** Linhas que não são compras: pagamento da fatura, saldo, totais. */
export const isNoise = (name) => /pagamento (de |da )?fatura|pagamento recebido|saldo (anterior|do dia|final)|^total|^saldo|limite dispon/i.test(noAcc(name));

/** "LOJA X 02/10" → { clean: "LOJA X", inst: 2, of: 10 } */
export function installmentOf(name) {
  const m = String(name).match(/\b(?:parc(?:ela)?\.?\s*)?(\d{1,2})\s*(?:\/|de)\s*(\d{1,2})\s*$/i);
  if (!m) return { clean: strip(name), inst: null, of: null };
  const a = Number(m[1]), b = Number(m[2]);
  if (a < 1 || b < 2 || a > b || b > 48) return { clean: strip(name), inst: null, of: null };
  return { clean: strip(String(name).slice(0, m.index)).replace(/[-–·\s]+$/, ''), inst: a, of: b };
}

export function parseStatement(text, yearHint) {
  if (/<STMTTRN>/i.test(text)) return { format: 'OFX', rows: parseOFX(text) };
  const rows = parseCSV(text, yearHint);
  return { format: rows.length ? 'CSV' : null, rows };
}
