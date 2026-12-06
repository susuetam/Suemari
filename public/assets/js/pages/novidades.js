import { mountPage, markNewsSeen } from '../shell.js';
import { esc, monthLabel } from '../fmt.js';
import { emptyState } from '../ui.js';

const KIND = { novo: ['Novo', 'lime'], correcao: ['Correção', ''] };

function dayLabel(iso) {
  const [, m, d] = iso.split('-');
  return `${Number(d)}/${m}`;
}

function draw(el, entries) {
  if (!entries.length) {
    el.innerHTML = `<div class="card">${emptyState('✨', 'Nada por aqui ainda', 'Quando o Suemari ganhar novidades, elas aparecem nesta tela.')}</div>`;
    return;
  }
  const groups = [];
  for (const e of entries) {
    const ym = e.date.slice(0, 7);
    let g = groups[groups.length - 1];
    if (!g || g.ym !== ym) groups.push((g = { ym, items: [] }));
    g.items.push(e);
  }
  el.innerHTML = `<div class="news">${groups.map((g) => `
    <section class="card news-month">
      <div class="card-head"><h3>${esc(monthLabel(g.ym))}</h3><span class="tag">${g.items.length}</span></div>
      <ul class="news-list">${g.items.map((e) => {
        const [label, tone] = KIND[e.kind] || KIND.novo;
        return `<li class="news-item"><span class="tag ${tone} news-tag">${label}</span><span class="news-text">${esc(e.text)}</span><time class="news-date" datetime="${esc(e.date)}">${dayLabel(e.date)}</time></li>`;
      }).join('')}</ul>
    </section>`).join('')}</div>`;
}

async function loadEntries() {
  try {
    const r = await fetch('/assets/novidades.json', { cache: 'no-cache' });
    const j = await r.json();
    return Array.isArray(j?.entries) ? j.entries.filter((e) => e && typeof e.text === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date || '')) : [];
  } catch { return []; }
}

mountPage({
  page: 'novidades', title: 'Novidades', sub: () => 'O que mudou no Suemari',
  render(el) {
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    loadEntries().then((entries) => {
      draw(el, entries);
      markNewsSeen(entries[0]?.id);
    });
  },
});
