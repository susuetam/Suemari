// Moldura das páginas internas: menu lateral, navegação inferior (celular), seletor de mês e botão "+".
import './scrollfade.js';
import { pickImage } from './scan.js';
import { warmLogos } from './brands.js';
import { state, load, loadCached, clearCache, onChange, onUnlock, currentMonth, setMonth, isCouple } from './store.js';
import { api } from './api.js';
import { esc, monthLabel, addMonths, ymOf } from './fmt.js';
import { $, toastError, celebrateUnlock, modal } from './ui.js';
import { openTxForm } from './txform.js';
import { avatarHtml, avatarText } from './avatars.js';
import { toggleTheme, themeIcon } from './theme.js';
import { autoIconize } from './glyphs.js';
import { mountPullToRefresh } from './pull.js';
import { mountMarquee } from './marquee.js';
import { mountTxFocus } from './txfocus.js';

const NAV = [
  { key: 'painel', href: '/app/painel', ico: '🏠', label: 'Painel' },
  { key: 'historico', href: '/app/historico', ico: '🧾', label: 'Histórico' },
  { key: 'cartoes', href: '/app/cartoes', ico: '💳', label: 'Cartões' },
  { key: 'relatorios', href: '/app/relatorios', ico: '📊', label: 'Relatórios' },
  { key: 'metas', href: '/app/metas', ico: '🎯', label: 'Metas' },
  { key: 'placar', href: '/app/placar', ico: '🏆', label: 'Placar' },
  { key: 'patolino', href: '/app/patolino', ico: '🦆', label: 'Patolino' },
  { key: 'ajustes', href: '/app/ajustes', ico: '⚙️', label: 'Ajustes', desktopOnly: true },
];

// Ícones da navegação: desenho próprio, traço único, sem emoji. A parte ".fl" ganha cor quando a aba está ativa.
const nsvg = (d) => `<svg class="nav-ico" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${d}</svg>`;
const NAV_ICON = {
  painel: nsvg('<rect class="fl" x="3.5" y="3.5" width="7" height="9.5" rx="2.2"/><rect x="13.5" y="3.5" width="7" height="5.5" rx="2.2"/><rect class="fl" x="13.5" y="12" width="7" height="8.5" rx="2.2"/><rect x="3.5" y="16" width="7" height="4.5" rx="2.2"/>'),
  historico: nsvg('<path class="fl" d="M6 3.5h12a1 1 0 0 1 1 1v16l-2.33-1.5-2.34 1.5L12 19l-2.33 1.5L7.33 19 5 20.5v-16a1 1 0 0 1 1-1z"/><path d="M9 8.5h6M9 12h6M9 15.5h3.5"/>'),
  cartoes: nsvg('<path d="M7 5.5h11.5a2.5 2.5 0 0 1 2.5 2.5v7.5"/><rect class="fl" x="3" y="8.5" width="15" height="10.5" rx="2.5"/><path d="M3 12.5h15M6.5 16h3"/>'),
  relatorios: nsvg('<path d="M4 20.5h16"/><rect class="fl" x="5" y="11" width="3.4" height="6.5" rx="1.2"/><rect class="fl" x="10.3" y="5.5" width="3.4" height="12" rx="1.2"/><rect class="fl" x="15.6" y="8.5" width="3.4" height="9" rx="1.2"/>'),
  metas: nsvg('<path d="M5.5 21V4"/><path class="fl" d="M5.5 4.5h12.2l-2.6 4 2.6 4H5.5z"/>'),
  placar: nsvg('<path class="fl" d="M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 6H4.5v1.5A3 3 0 0 0 7.6 10.5M16.5 6h3v1.5a3 3 0 0 1-3.1 3M12 14v3.5M8.5 20.5h7M9.5 17.5h5"/>'),
  patolino: nsvg('<circle class="fl" cx="9.6" cy="7.6" r="3.6"/><path d="M6.1 7.9 3 8.7l3.1.9"/><path class="fl" d="M7.4 10.7C5.5 11.7 4.5 13.3 4.5 15.1c0 3.3 3 5.4 7.6 5.4 4.8 0 8.4-2.4 8.4-6.6 0-1.4-.3-2.6-.9-3.6l-2.4 1.6c-1.3.9-2.9 1.3-4.6 1.1"/><circle cx="10.4" cy="6.9" r=".95" fill="currentColor" stroke="none"/>'),
  ajustes: nsvg('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle class="fl" cx="15" cy="7" r="2.3"/><circle class="fl" cx="9" cy="17" r="2.3"/>'),
  sair: nsvg('<path d="M14 4.5H7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h7"/><path d="M11 12h9.5M17.5 8.5 21 12l-3.5 3.5"/>'),
  mais: nsvg('<circle cx="5.5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="18.5" cy="12" r="1.6" fill="currentColor"/>'),
};

// celular: 4 abas principais + "Mais" (as demais telas, Ajustes incluído)
const MAIN_TABS = ['painel', 'historico', 'cartoes', 'metas'];
const moreActive = (page) => !MAIN_TABS.includes(page);

function openMore() {
  const items = NAV.filter((n) => !MAIN_TABS.includes(n.key));
  const { root, close } = modal({
    title: 'Mais',
    size: 'sm',
    body: `<nav class="more-grid" aria-label="Mais telas">${items.map((n) => `<a href="${n.href}" data-nav="${n.key}" class="${document.querySelector(`.nav a[data-nav="${n.key}"].active`) ? 'on' : ''}"><span class="mg-ico" aria-hidden="true">${NAV_ICON[n.key]}</span><b>${esc(navLabel(n))}</b><small>${esc(MORE_HINT[n.key] || '')}</small></a>`).join('')}</nav>`,
  });
  root.querySelector('.more-grid').addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
}
const MORE_HINT = {
  relatorios: 'Para onde foi o dinheiro',
  placar: 'Pontos, nível e medalhas',
  patolino: 'Seu pato e o chat',
  ajustes: 'Perfil, tamanho da tela, notificações',
};

const withMonth = (href) => {
  const m = new URLSearchParams(location.search).get('m');
  return m ? `${href}?m=${m}` : href;
};

// barra lateral recolhível (computador): lembra a escolha
function syncSideToggle() {
  const collapsed = document.documentElement.classList.contains('side-collapsed');
  document.querySelectorAll('[data-side-toggle]').forEach((b) => {
    b.setAttribute('aria-label', collapsed ? 'Abrir menu' : 'Recolher menu');
    b.title = collapsed ? 'Abrir menu ( [ )' : 'Recolher menu ( [ )';
    b.setAttribute('aria-expanded', String(!collapsed));
  });
}
export function toggleSidebar() {
  const html = document.documentElement;
  const collapsed = !html.classList.contains('side-collapsed');
  html.classList.add('side-animating');
  html.classList.toggle('side-collapsed', collapsed);
  try { localStorage.setItem('suemari:side', collapsed ? 'recolhida' : 'aberta'); } catch { /* ok */ }
  syncSideToggle();
  clearTimeout(toggleSidebar.t);
  toggleSidebar.t = setTimeout(() => html.classList.remove('side-animating'), 650);
}

// no Solo, o Placar vira as conquistas da própria pessoa
const navLabel = (n) => (n.key === 'placar' && !isCouple() ? 'Conquistas' : n.label);

function frame(page, title) {
  const avatars = state.users.map((u) => `<span class="avatar ${u.color}" title="${esc(u.name)}">${avatarHtml(u.avatar)}</span>`).join('');
  return `
  <div class="shell">
    <aside class="sidebar" aria-label="Menu principal">
      <span class="glass-sheen" aria-hidden="true"></span>
      <button class="side-toggle" type="button" data-side-toggle aria-label="Recolher menu" title="Recolher menu ( [ )"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button>
      <a class="brand" href="/app/painel"><img class="logo-dark" src="/assets/brand/suemari-glifo-escuro.svg" alt=""><img class="logo-light" src="/assets/brand/suemari-simbolo-color.svg" alt=""><b class="n-label">suemari</b></a>
      <nav class="nav">
        ${NAV.map((n) => `<a href="${n.href}" data-nav="${n.key}" title="${esc(navLabel(n))}" class="${n.key === page ? 'active' : ''}" ${n.key === page ? 'aria-current="page"' : ''}><span class="n-ico">${NAV_ICON[n.key]}</span><span class="n-label">${navLabel(n)}</span></a>`).join('')}
      </nav>
      <div class="side-foot">
        <div class="couple-chip"><div class="avatars">${avatars}</div><div class="who n-label">${isCouple() ? `<b>${state.users.map((u) => esc(u.name)).join(' & ')}</b>Você: ${esc(state.me.name)}` : `<b>${esc(state.me.name)}</b>${state.space?.invite ? 'Casal: convite pendente' : 'Modo Solo'}`}</div></div>
        <div class="row-btns"><button class="btn btn-ghost btn-sm side-logout" data-logout title="Sair"><span class="n-ico">${NAV_ICON.sair}</span><span class="n-label">Sair</span></button><button class="theme-btn" type="button" data-theme-toggle aria-label="Trocar tema">${themeIcon()}</button></div>
      </div>
    </aside>
    <main class="main" id="main">
      <div class="mobile-head">
        <a class="brand" href="/app/painel"><img src="/assets/brand/suemari-simbolo-color.svg" alt="" width="30"><b>suemari</b></a>
        <div class="mh-right"><button class="theme-btn" type="button" data-theme-toggle aria-label="Trocar tema">${themeIcon()}</button><a class="avatar ${state.me.color}" href="/app/ajustes" aria-label="Ajustes e perfil">${avatarHtml(state.me.avatar)}</a></div>
      </div>
      ${state.demo ? '<div class="demo-strip">✨ <b>Demonstração</b> no modo Casal, com duas pessoas fictícias. Pode mexer à vontade: os dados voltam ao original sozinhos.</div>' : ''}
      <header class="topbar">
        <div><h1>${esc(title)}</h1><p class="sub" id="page-sub"></p></div>
        <div class="top-actions" id="top-actions"></div>
      </header>
      <div id="page"></div>
    </main>
    <nav class="bottom-nav" aria-label="Navegação">
      ${NAV.filter((n) => MAIN_TABS.includes(n.key)).map((n) => `<a href="${n.href}" data-nav="${n.key}" class="${n.key === page ? 'active' : ''}" ${n.key === page ? 'aria-current="page"' : ''}><span class="bn-ico">${NAV_ICON[n.key]}</span><span class="bn-label">${navLabel(n)}</span></a>`).join('')}
      <button type="button" class="${moreActive(page) ? 'active' : ''}" data-more-menu aria-haspopup="dialog"><span class="bn-ico">${NAV_ICON[moreActive(page) && NAV_ICON[page] ? page : 'mais']}</span><span class="bn-label">${moreActive(page) ? esc(navLabel(NAV.find((n) => n.key === page) || { label: 'Mais' })) : 'Mais'}</span></button>
    </nav>
    <button class="fab" aria-label="Novo lançamento" aria-expanded="false" title="Novo lançamento (N)"><span class="fab-glass" aria-hidden="true"></span><span class="fab-plus" aria-hidden="true"><i></i><i></i></span></button>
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
  menu.innerHTML = `<button class="fab-item" data-new="expense"><span class="fi-ico">💸</span><span><b>Novo gasto</b><small>tecla N</small></span></button><button class="fab-item" data-new="income"><span class="fi-ico">💰</span><span><b>Nova receita</b><small>tecla R</small></span></button><button class="fab-item" data-new="scan"><span class="fi-ico">📸</span><span><b>Ler comprovante</b><small>foto ou print</small></span></button><button class="fab-item" data-new="import"><span class="fi-ico">📥</span><span><b>Importar fatura</b><small>CSV, OFX ou texto</small></span></button>`;
  document.body.append(menu);
  fab.setAttribute('aria-expanded', 'true');
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-new]');
    if (!b) return;
    toggleFabMenu(false);
    if (b.dataset.new === 'scan') return pickImage((f) => import('./scan.js').then((m) => m.scanFile(f, openTxForm)));
    if (b.dataset.new === 'import') return import('./importer.js').then((m) => m.openImporter());
    openTxForm({ kind: b.dataset.new });
  });
  menu.querySelector('button').focus();
}

/**
 * Monta a página.
 * @param {{page:string,title:string,monthPicker?:boolean,render:(el:HTMLElement,ctx:{month:string})=>void,sub?:(ctx)=>string}} opts
 */
export async function mountPage(opts) {
  autoIconize();
  const root = document.getElementById('app');
  onUnlock((list) => setTimeout(() => celebrateUnlock(list), 400));

  let painted = false;
  let swapDir = 0;

  const draw = () => {
    const page = $('#page');
    const month = currentMonth();
    if (opts.monthPicker) $('#top-actions').innerHTML = monthPicker();
    $('#page-sub').textContent = opts.sub ? opts.sub({ month }) : '';
    // mantém o mês ao navegar
    document.querySelectorAll('[data-nav]').forEach((a) => (a.href = withMonth(NAV.find((n) => n.key === a.dataset.nav).href)));
    if (painted) page.classList.remove('enter');
    opts.render(page, { month });
    if (!painted) {
      painted = true;
      // Veio da imagem guardada: já está na tela, então não refaz a entrada nem a contagem dos números
      if (document.documentElement.classList.contains('instant')) setTimeout(() => document.documentElement.classList.remove('instant'), 700);
      else animateEnter(page);
    }
    else if (swapDir) { animateSwap(page, swapDir); swapDir = 0; }
  };

  const paint = () => {
    root.innerHTML = frame(opts.page, opts.page === 'placar' && !isCouple() ? 'Conquistas' : opts.title);
    syncSideToggle();
    document.title = `${opts.page === 'placar' && !isCouple() ? 'Conquistas' : opts.title} · Suemari`;
    bindShellEvents(root, (d) => { swapDir = d || (swapDir || 1); });
    onChange(draw);
    draw();
    mountPullToRefresh();
    mountMarquee();
    mountTxFocus();
  };

  // Abre na hora com a cópia da sessão e atualiza em segundo plano
  const warm = () => (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => warmLogos(state.transactions || []));
  if (loadCached()) {
    paint();
    warm();
    load().catch((e) => console.warn('[suemari] atualização falhou:', e.message));
    return;
  }
  root.innerHTML = '<div style="display:grid;place-items:center;min-height:100dvh"><div class="skeleton" style="width:220px;height:22px"></div></div>';
  try {
    await load();
  } catch (e) {
    root.innerHTML = `<div class="empty" style="min-height:100dvh"><div class="e-emoji">🔌</div><b>Não consegui carregar seus dados</b><p class="small">${esc(e.message)}</p><a class="btn btn-primary" href="">Tentar de novo</a></div>`;
    return;
  }
  paint();
  warm();
}

/** Entrada da página: cartões em cascata, barras crescendo, linhas aparecendo. */
function animateEnter(page) {
  if (document.documentElement.classList.contains('reduce-motion')) return;
  page.querySelectorAll('.card, .arena, .banner').forEach((c, i) => c.style.setProperty('--d', `${Math.min(i, 8) * 40}ms`));
  page.querySelectorAll('.tx, .check-row, .goal, .badge').forEach((r, i) => r.style.setProperty('--r', `${Math.min(i, 10) * 24}ms`));
  page.classList.add('enter');
  setTimeout(() => page.classList.remove('enter'), 1200);
}

/** Troca de mês: o conteúdo desliza na direção escolhida. */
function animateSwap(page, dir) {
  if (document.documentElement.classList.contains('reduce-motion')) return;
  const cls = dir > 0 ? 'swap-next' : 'swap-prev';
  page.classList.remove('swap-next', 'swap-prev');
  void page.offsetWidth;
  page.classList.add(cls);
  $('.month-picker span')?.classList.add(dir > 0 ? 'tick-next' : 'tick-prev');
  setTimeout(() => page.classList.remove(cls), 500);
}

function bindShellEvents(root, onMonthMove) {
  root.addEventListener('click', async (e) => {
    const mBtn = e.target.closest('[data-m]');
    if (mBtn) {
      const d = Number(mBtn.dataset.m);
      const target = d === 0 ? ymOf(state.today) : addMonths(currentMonth(), d);
      onMonthMove(d === 0 ? (target < currentMonth() ? -1 : 1) : d);
      setMonth(target);
      return;
    }
    if (e.target.closest('.fab')) return toggleFabMenu();
    if (e.target.closest("[data-more-menu]")) return openMore();
    if (e.target.closest('[data-side-toggle]')) { toggleSidebar(); return; }
    const tt = e.target.closest('[data-theme-toggle]');
    if (tt) { toggleTheme(e); return; }
    if (e.target.closest('[data-logout]')) {
      try { await api('/api/auth/logout', { method: 'POST' }); } catch (err) { return toastError(err); }
      clearCache();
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
    if (e.key === '[' && matchMedia('(min-width: 901px)').matches) { e.preventDefault(); toggleSidebar(); }
    if (e.key === 'Escape') toggleFabMenu(false);
  });
}

// Barra de apps: ao tocar num item, a pílula vai na hora para ele (a página nova chega em seguida
// já com a pílula no mesmo lugar, então nada pisca). Voltando pelo "voltar" do navegador, desfaz.
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('.bottom-nav a[href]');
    if (!a || a.classList.contains('active') || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
    const nav = a.closest('.bottom-nav');
    nav.querySelectorAll('.go').forEach((x) => x.classList.remove('go'));
    nav.classList.add('going');
    a.classList.add('go');
  });
  // Ao sair, guarda como a página está para a próxima visita abrir na hora (ver instant.js)
  addEventListener('pagehide', snapPage);
  addEventListener('pageswap', snapPage);
  addEventListener('pageshow', () => document.querySelectorAll('.bottom-nav.going').forEach((n) => {
    n.classList.remove('going');
    n.querySelectorAll('.go').forEach((x) => x.classList.remove('go'));
  }));
}

function snapPage() {
  try {
    const app = document.getElementById('app');
    if (!app || !document.querySelector('#page')) return;
    const c = app.cloneNode(true);
    c.querySelectorAll('.modal-backdrop, .fab-menu, .toast, canvas, [data-no-snap]').forEach((n) => n.remove());
    c.querySelectorAll('.enter, .swap-next, .swap-prev, .going, .go, .tick-next, .tick-prev').forEach((n) => n.classList.remove('enter', 'swap-next', 'swap-prev', 'going', 'go', 'tick-next', 'tick-prev'));
    sessionStorage.setItem('suemari:html:' + location.pathname, c.innerHTML);
  } catch { /* sem espaço: abre do jeito normal */ }
}
