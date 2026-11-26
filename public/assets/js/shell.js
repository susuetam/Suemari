// Moldura das páginas internas: menu lateral, navegação inferior (celular), seletor de mês e botão "+".
import { state, load, onChange, onUnlock, currentMonth, setMonth } from './store.js';
import { api } from './api.js';
import { esc, monthLabel, addMonths, ymOf } from './fmt.js';
import { $, toastError, celebrateUnlock } from './ui.js';
import { openTxForm } from './txform.js';
import { avatarHtml, avatarText } from './avatars.js';

const NAV = [
  { key: 'painel', href: '/app/painel', ico: '🏠', label: 'Painel' },
  { key: 'historico', href: '/app/historico', ico: '🧾', label: 'Histórico' },
  { key: 'relatorios', href: '/app/relatorios', ico: '📊', label: 'Relatórios' },
  { key: 'metas', href: '/app/metas', ico: '🎯', label: 'Metas' },
  { key: 'placar', href: '/app/placar', ico: '🏆', label: 'Placar' },
  { key: 'ajustes', href: '/app/ajustes', ico: '⚙️', label: 'Ajustes', desktopOnly: true },
];

const withMonth = (href) => {
  const m = new URLSearchParams(location.search).get('m');
  return m ? `${href}?m=${m}` : href;
};

function frame(page, title) {
  const avatars = state.users.map((u) => `<span class="avatar ${u.color}" title="${esc(u.name)}">${avatarHtml(u.avatar)}</span>`).join('');
  return `
  <div class="shell">
    <aside class="sidebar" aria-label="Menu principal">
      <a class="brand" href="/app/painel"><img src="/assets/brand/suemari-glifo-escuro.svg" alt=""><b>suemari</b></a>
      <nav class="nav">
        ${NAV.map((n) => `<a href="${n.href}" data-nav="${n.key}" class="${n.key === page ? 'active' : ''}" ${n.key === page ? 'aria-current="page"' : ''}><span class="n-ico">${n.ico}</span>${n.label}</a>`).join('')}
      </nav>
      <div class="side-foot">
        <div class="couple-chip"><div class="avatars">${avatars}</div><div class="who"><b>${state.users.map((u) => esc(u.name)).join(' & ')}</b>Você: ${esc(state.me.name)}</div></div>
        <button class="btn btn-ghost btn-sm" data-logout>Sair</button>
      </div>
    </aside>
    <main class="main" id="main">
      <div class="mobile-head">
        <a class="brand" href="/app/painel"><img src="/assets/brand/suemari-simbolo-color.svg" alt="" width="30"><b>suemari</b></a>
        <a class="avatar ${state.me.color}" href="/app/ajustes" aria-label="Ajustes e perfil">${avatarHtml(state.me.avatar)}</a>
      </div>
      <header class="topbar">
        <div><h1>${esc(title)}</h1><p class="sub" id="page-sub"></p></div>
        <div class="top-actions" id="top-actions"></div>
      </header>
      <div id="page" aria-live="polite"></div>
    </main>
    <nav class="bottom-nav" aria-label="Navegação">
      ${NAV.filter((n) => !n.desktopOnly).map((n) => `<a href="${n.href}" data-nav="${n.key}" class="${n.key === page ? 'active' : ''}"><span>${n.ico}</span>${n.label}</a>`).join('')}
    </nav>
    <button class="fab" aria-label="Novo lançamento" aria-expanded="false" title="Novo lançamento (N)">+</button>
  </div>`;
}

function monthPicker() {
  const ym = currentMonth();
  const isNow = ym === ymOf(state.today);
  return `<div class="month-picker" role="group" aria-label="Mês">
    <button data-m="-1" aria-label="Mês anterior">‹</button>
    <span>${esc(monthLabel(ym))}</span>
    <button data-m="1" aria-label="Próximo mês">›</button>
    ${isNow ? '' : '<button class="today-btn" data-m="0">hoje</button>'}
  </div>`;
}

function toggleFabMenu(force) {
  const fab = $('.fab');
  let menu = $('.fab-menu');
  const open = force ?? !menu;
  if (!open) { menu?.remove(); fab.setAttribute('aria-expanded', 'false'); return; }
  if (menu) return;
  menu = document.createElement('div');
  menu.className = 'fab-menu';
  menu.innerHTML = `<button class="btn btn-primary" data-new="expense">💸 Novo gasto</button><button class="btn btn-primary" data-new="income">💰 Nova receita</button>`;
  document.body.append(menu);
  fab.setAttribute('aria-expanded', 'true');
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-new]');
    if (!b) return;
    toggleFabMenu(false);
    openTxForm({ kind: b.dataset.new });
  });
  menu.querySelector('button').focus();
}

/**
 * Monta a página.
 * @param {{page:string,title:string,monthPicker?:boolean,render:(el:HTMLElement,ctx:{month:string})=>void,sub?:(ctx)=>string}} opts
 */
export async function mountPage(opts) {
  const root = document.getElementById('app');
  root.innerHTML = '<div style="display:grid;place-items:center;min-height:100dvh"><div class="skeleton" style="width:220px;height:22px"></div></div>';
  onUnlock((list) => setTimeout(() => celebrateUnlock(list), 400));
  try {
    await load();
  } catch (e) {
    root.innerHTML = `<div class="empty" style="min-height:100dvh"><div class="e-emoji">🔌</div><b>Não consegui carregar seus dados</b><p class="small">${esc(e.message)}</p><a class="btn btn-primary" href="">Tentar de novo</a></div>`;
    return;
  }
  root.innerHTML = frame(opts.page, opts.title);
  document.title = `${opts.title} · Suemari`;

  const draw = () => {
    const month = currentMonth();
    if (opts.monthPicker) $('#top-actions').innerHTML = monthPicker();
    $('#page-sub').textContent = opts.sub ? opts.sub({ month }) : '';
    // mantém o mês ao navegar
    document.querySelectorAll('[data-nav]').forEach((a) => (a.href = withMonth(NAV.find((n) => n.key === a.dataset.nav).href)));
    opts.render($('#page'), { month });
  };

  root.addEventListener('click', async (e) => {
    const mBtn = e.target.closest('[data-m]');
    if (mBtn) {
      const d = Number(mBtn.dataset.m);
      setMonth(d === 0 ? ymOf(state.today) : addMonths(currentMonth(), d));
      return;
    }
    if (e.target.closest('.fab')) return toggleFabMenu();
    if (e.target.closest('[data-logout]')) {
      try { await api('/api/auth/logout', { method: 'POST' }); } catch (err) { return toastError(err); }
      location.href = '/';
    }
  });
  document.addEventListener('click', (e) => {
    if ($('.fab-menu') && !e.target.closest('.fab-menu') && !e.target.closest('.fab')) toggleFabMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (document.querySelector('.modal-backdrop')) return;
    if (e.key === 'n' || e.key === 'N') { e.preventDefault(); openTxForm({ kind: 'expense' }); }
    if (e.key === 'r' || e.key === 'R') { e.preventDefault(); openTxForm({ kind: 'income' }); }
    if (e.key === 'Escape') toggleFabMenu(false);
  });

  onChange(draw);
  draw();
}
