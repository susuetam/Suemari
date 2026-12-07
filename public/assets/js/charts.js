// Gráficos leves em SVG/HTML, sem bibliotecas. Marcas finas, rótulos diretos, tooltip no hover.
import { esc, money, moneyShort, pct } from './fmt.js';

/** Barras horizontais (uma série): [{label, emoji, cents, note?}] */
export function hbars(items, { color = 'var(--ink)', total = null, empty = 'Sem dados neste mês.', pick = null } = {}) {
  if (!items.length) return `<p class="muted small">${esc(empty)}</p>`;
  const max = Math.max(...items.map((i) => i.cents), 1);
  const sum = total ?? items.reduce((s, i) => s + i.cents, 0);
  const inner = (i) => `<span class="hb-label">${esc(i.emoji || '')} ${esc(i.label)}</span>
        <span class="hb-track"><span class="hb-fill" style="width:${(i.cents / max) * 100}%;background:${i.color || color}"></span></span>
        <span class="hb-val">${money(i.cents)}<small>${sum ? pct(i.cents / sum) : ''}</small></span>`;
  // pick: cada barra vira botão (data-pick com a chave) para abrir o detalhe
  return `<div role="list"${pick ? ' class="hbars-pick"' : ''}>${items
    .map((i) => (pick && i.key != null
      ? `<div role="listitem"><button type="button" class="hbar hbar-btn" data-pick="${esc(i.key)}" aria-label="${esc(pick)} ${esc(i.label)}: ${money(i.cents)}">${inner(i)}<span class="hb-go" aria-hidden="true">›</span></button></div>`
      : `<div class="hbar" role="listitem" title="${esc(i.label)}: ${money(i.cents)}">${inner(i)}</div>`))
    .join('')}</div>`;
}

// cor do texto que dá contraste com o fundo do segmento (WCAG: escolhe entre branco e #0a0a0a a razão maior, ≥4.5:1)
const PERSON_HEX = { 'var(--sue)': '#257de0', 'var(--mari)': '#f47230', 'var(--casal)': '#00b894' };
function lum(hex) {
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
}
function onColor(c) {
  if (/var\(--ink\)/.test(c)) return 'var(--paper)';
  if (/var\(--(paper|bg|lime)/.test(c)) return '#141414';
  const m = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(PERSON_HEX[c] || c || '');
  if (!m) return '#fff';
  const h = m[1].length === 3 ? m[1].replace(/./g, (x) => x + x) : m[1];
  const l = lum(h);
  const white = 1.05 / (l + 0.05);
  const dark = (l + 0.05) / (lum('0a0a0a') + 0.05);
  return dark >= white ? '#0a0a0a' : '#fff';
}

/** Barra 100% empilhada com rótulos: [{label, cents, color}] */
export function splitBar(parts) {
  const total = parts.reduce((s, p) => s + p.cents, 0);
  if (!total) return '<p class="muted small">Sem dados neste mês.</p>';
  return `
  <div class="legend">${parts.map((p) => `<span><i style="background:${p.color}"></i>${esc(p.label)}: <b class="num" style="color:var(--ink)">${money(p.cents)}</b> (${pct(p.cents / total)})</span>`).join('')}</div>
  <div class="split-bar" role="img" aria-label="${esc(parts.map((p) => `${p.label} ${pct(p.cents / total)}`).join(', '))}">
    ${parts.filter((p) => p.cents > 0).map((p) => `<div style="flex:${p.cents};background:${p.color};color:${onColor(p.color)}" title="${esc(p.label)}: ${money(p.cents)}">${p.cents / total > 0.12 ? pct(p.cents / total) : ''}</div>`).join('')}
  </div>`;
}

const niceMax = (v) => {
  if (v <= 0) return 100;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
};

/** Path de barra com topo arredondado (4px) apoiada na linha de base. */
function barPath(x, y, w, h, r = 4) {
  if (h <= 0) return '';
  r = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

/**
 * Barras agrupadas por categoria do eixo X.
 * @param labels  rótulos do eixo X
 * @param series  [{name, color, values:[cents]}]
 */
export function groupedBars(el, labels, series, { height = 240, highlight = -1 } = {}) {
  const W = 640, H = height, padL = 54, padR = 8, padT = 12, padB = 28;
  const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values)));
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const groupW = plotW / labels.length;
  const gap = 2;
  const barW = Math.max(4, Math.min(28, (groupW * 0.62 - gap * (series.length - 1)) / series.length));
  const y = (v) => padT + plotH - (v / max) * plotH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);

  let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Comparativo mensal">`;
  for (const t of ticks) svg += `<line class="grid-line" x1="${padL}" x2="${W - padR}" y1="${y(t)}" y2="${y(t)}"/><text class="lbl" x="${padL - 8}" y="${y(t) + 4}" text-anchor="end">${esc(moneyShort(t))}</text>`;
  svg += `<line class="baseline" x1="${padL}" x2="${W - padR}" y1="${y(0)}" y2="${y(0)}"/>`;
  labels.forEach((lab, i) => {
    const gx = padL + groupW * i + (groupW - (barW * series.length + gap * (series.length - 1))) / 2;
    series.forEach((s, j) => {
      const v = s.values[i] || 0;
      const x = gx + j * (barW + gap);
      svg += `<path class="mark" data-g="${i}" d="${barPath(x, y(v), barW, y(0) - y(v))}" style="fill:${s.color}"/>`;
    });
    svg += `<text class="lbl" x="${padL + groupW * i + groupW / 2}" y="${H - 8}" text-anchor="middle" style="${i === highlight ? 'font-weight:800;fill:var(--ink)' : ''}">${esc(lab)}</text>`;
    svg += `<rect class="hit" data-g="${i}" x="${padL + groupW * i}" y="${padT}" width="${groupW}" height="${plotH + padB}"/>`;
  });
  svg += '</svg>';

  el.classList.add('chart');
  el.innerHTML = `<div class="legend">${series.map((s) => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>${svg}`;

  const tip = document.createElement('div');
  tip.className = 'tooltip hidden';
  el.append(tip);
  const svgEl = el.querySelector('svg');
  const show = (i) => {
    el.classList.add('hovering');
    el.querySelectorAll('.mark').forEach((m) => m.classList.toggle('on', m.dataset.g === String(i)));
    tip.innerHTML = `<b>${esc(labels[i])}</b><br>${series.map((s) => `<span class="sw" style="background:${s.color}"></span>${esc(s.name)}: ${money(s.values[i] || 0)}`).join('<br>')}`;
    const r = svgEl.getBoundingClientRect();
    const scale = r.width / W;
    const top = Math.min(...series.map((s) => y(s.values[i] || 0)));
    tip.style.left = `${(padL + groupW * i + groupW / 2) * scale}px`;
    tip.style.top = `${top * scale + (el.querySelector('.legend').offsetHeight || 0)}px`;
    tip.classList.remove('hidden');
  };
  const hide = () => { el.classList.remove('hovering'); tip.classList.add('hidden'); };
  el.querySelectorAll('.hit').forEach((h) => {
    h.addEventListener('mouseenter', () => show(Number(h.dataset.g)));
    h.addEventListener('click', () => show(Number(h.dataset.g)));
  });
  svgEl.addEventListener('mouseleave', hide);
}
