// ✨ Retrospectiva ("Suemari Wrapped"): stories animados do mês ou do ano.
import { mountPage } from '../shell.js';
import { txIconHtml } from '../brands.js';
import { state, category, userBy } from '../store.js';
import { monthsWithData } from '../domain.js';
import { esc, money, monthLabel, monthName, dateLabel, ymOf, addMonths } from '../fmt.js';
import { confetti, sound, countUp } from '../ui.js';
import { avatarHtml } from '../avatars.js';
import { wrapped, WEEKDAYS, petState } from '../fun.js';
import { duckSvg } from '../pet.js';
import { ICON } from '../icons.js';

const param = () => new URLSearchParams(location.search).get('p');
let period = null;

function periodLabel(p) { return /^\d{4}$/.test(p) ? `${p}` : monthLabel(p); }
function periodName(p) { return /^\d{4}$/.test(p) ? `o ano de ${p}` : monthName(p); }
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const av = (u, cls = '') => (u ? `<span class="avatar ${u.color} ${cls}">${avatarHtml(u.avatar)}</span>` : '');

function slides(w) {
  const [a, b] = state.users;
  const out = [];
  const pl = periodLabel(w.period);
  out.push({ bg: 'g1', html: `<div class="st-kicker">Retrospectiva</div><h1 class="st-big">${esc(cap(pl))}</h1>
    <div class="st-duo">${av(a, 'xl')}<span>💛</span>${av(b, 'xl')}</div><p class="st-sub">O que ${esc(periodName(w.period))} contou sobre ${esc(a.name)} & ${esc(b.name)}…</p>` });
  if (!w.count) {
    out.push({ bg: 'g3', html: `<div class="st-emoji">🌵</div><h2>Silêncio total…</h2><p class="st-sub">Nenhum lançamento nesse período. Bora registrar para ter retrospectiva!</p>` });
    return out;
  }
  const saveRate = w.t.income > 0 ? Math.round((w.t.balance / w.t.income) * 100) : null;
  out.push({ bg: 'g2', html: `<p class="st-sub">Entrou</p><div class="st-num" data-n="${w.t.income}">${money(w.t.income)}</div>
    <p class="st-sub">Saiu</p><div class="st-num neg" data-n="${w.t.expense}">${money(w.t.expense)}</div>
    <p class="st-line">${saveRate == null ? '' : saveRate >= 0 ? `Sobraram <b>${saveRate}%</b> da renda. ${saveRate >= 20 ? 'Monstros! 🏆' : 'Dá pra melhorar 💪'}` : `Gastaram <b>${-saveRate}%</b> a mais do que entrou 😬`}</p>` });
  if (w.prevExp) {
    const d = (w.expCount ? (w.t.expense - w.prevExp) / w.prevExp : 0);
    out.push({ bg: d > 0 ? 'g5' : 'g4', html: `<div class="st-emoji">${d > 0 ? '📈' : '📉'}</div><h2>Gastaram <span class="hl">${Math.abs(Math.round(d * 100))}%</span> ${d > 0 ? 'a mais' : 'a menos'}</h2>
      <p class="st-sub">do que no período anterior (${money(w.prevExp)}).</p>` });
  }
  const top = w.cats[0];
  if (top) {
    const c = category('expense', top.key);
    out.push({ bg: 'g3', html: `<p class="st-kicker">A categoria campeã</p><div class="st-emoji huge">${c.emoji}</div><h2>${esc(c.label)}</h2>
      <div class="st-num" data-n="${top.cents}">${money(top.cents)}</div>
      ${w.cats.slice(1, 4).length ? `<div class="st-rank">${w.cats.slice(1, 4).map((x, i) => { const k = category('expense', x.key); return `<div><span>${i + 2}º</span>${k.emoji} ${esc(k.label)}<b>${money(x.cents)}</b></div>`; }).join('')}</div>` : ''}` });
  }
  out.push(w.delivery
    ? { bg: 'g6', html: `<div class="st-emoji huge">🛵</div><h2>Vocês pediram delivery <span class="hl">${w.delivery}</span> ${w.delivery > 1 ? 'vezes' : 'vez'}</h2>
      <p class="st-sub">${money(w.deliveryCents)} no total${w.delTopWd != null ? ` · o dia favorito é <b>${esc(WEEKDAYS[w.delTopWd])}</b>${w.delTopWd === 5 ? ' (claro, sextou!)' : ''}` : ''}</p>` }
    : { bg: 'g4', html: '<div class="st-emoji huge">🍳</div><h2>Zero delivery!</h2><p class="st-sub">Chefs de cozinha de respeito. O iFood sentiu falta de vocês.</p>' });
  if (w.priciest) {
    out.push({ bg: 'g5', html: `<p class="st-kicker">O dia mais caro</p><h2>${esc(cap(dateLabel(w.priciest[0], { weekday: true })))}</h2><div class="st-num" data-n="${w.priciest[1]}">${money(w.priciest[1])}</div>
      ${w.topWd != null ? `<p class="st-line">E o dia da semana que mais pesa no bolso: <b>${esc(WEEKDAYS[w.topWd])}</b> 📅</p>` : ''}` });
  }
  if (w.biggest) {
    out.push({ bg: 'g2', html: `<p class="st-kicker">O maior gasto</p><div class="st-emoji">${txIconHtml(w.biggest.tx, category('expense', w.biggest.tx.category).emoji)}</div><h2>${esc(w.biggest.tx.masked ? 'Uma surpresa 🎁' : w.biggest.tx.name)}</h2><div class="st-num" data-n="${w.biggest.cents}">${money(w.biggest.cents)}</div>
      ${w.merchants ? `<p class="st-line">Lugar onde mais gastaram: <b>${esc(w.merchants.key)}</b> (${money(w.merchants.cents)})</p>` : ''}` });
  }
  out.push({ bg: 'g1', html: `<p class="st-kicker">Cada um no seu estilo</p><div class="st-people">${w.byPerson.map((p) => {
    const c = p.top ? category('expense', p.top.key) : null;
    return `<div class="st-person">${av(p.user, 'xl')}<b>${esc(p.user.name)}</b><span>${money(p.total)} em gastos próprios</span>${c ? `<span>Favorita: ${c.emoji} ${esc(c.label)}</span>` : ''}<span>${p.created} lançamento${p.created === 1 ? '' : 's'}</span></div>`;
  }).join('')}</div>
    <p class="st-line">${(() => { const [x, y] = w.byPerson; return x.created === y.created ? 'Empate de dedicação nos lançamentos! 🤝' : `${esc((x.created > y.created ? x : y).user.name)} foi a pessoa mais caprichosa nos lançamentos 📝`; })()}</p>` });
  out.push({ bg: 'g4', html: `<div class="st-emoji huge">🧘</div><h2><span class="hl">${w.zeroDays}</span> dia${w.zeroDays === 1 ? '' : 's'} sem gastar nada</h2>
    <p class="st-sub">${w.best ? `E a maior ofensiva registrando foi de <b>${w.best} dia${w.best === 1 ? '' : 's'}</b> seguidos 🔥` : ''}</p>` });
  if (w.saved > 0 || w.dreams.length) {
    out.push({ bg: 'g6', html: `<div class="st-emoji huge">🫙</div><h2>Guardaram <span class="hl">${money(w.saved)}</span> nos cofrinhos</h2>
      ${w.dreams.length ? `<p class="st-line">E realizaram: ${w.dreams.map((j) => `<b>${esc(j.emoji)} ${esc(j.name)}</b>`).join(', ')} 🌈</p>` : '<p class="st-sub">Cada moedinha conta. O sonho tá chegando!</p>'}` });
  }
  const champ = w.champion === 'empate' ? null : userBy(w.champion);
  out.push({ bg: 'g3', party: true, html: `<p class="st-kicker">E o placar…</p>${champ ? `<div class="st-crown">👑</div>${av(champ, 'xxl')}<h2>${esc(champ.name)} levou!</h2>` : `<div class="st-duo">${av(a, 'xl')}<span>🤝</span>${av(b, 'xl')}</div><h2>Empate!</h2>`}
    <p class="st-sub">${state.users.map((u) => `${esc(u.name)} ${w.pts[u.email]} pts`).join(' × ')}</p>` });
  out.push({ bg: 'g7', final: true, html: `<div class="st-duck">${duckSvg('festa', petState(state).outfit, { size: 130 })}</div><h2>Que ${/^\d{4}$/.test(w.period) ? 'ano' : 'mês'}, hein!</h2>
    <div class="st-summary">
      <div><span>Entrou</span><b>${money(w.t.income)}</b></div><div><span>Saiu</span><b>${money(w.t.expense)}</b></div>
      <div><span>Saldo</span><b>${money(w.t.balance)}</b></div><div><span>Lançamentos</span><b>${w.count}</b></div>
      ${top ? `<div><span>Categoria nº 1</span><b>${category('expense', top.key).emoji} ${esc(category('expense', top.key).label)}</b></div>` : ''}
      <div><span>Campeão(ã)</span><b>${champ ? `👑 ${esc(champ.name)}` : '🤝 Empate'}</b></div>
    </div>
    <p class="st-sub">Tira um print e manda no grupo! 📸</p>
    <div class="st-actions"><button class="btn btn-lime" data-st-again>↺ Ver de novo</button><button class="btn btn-ghost" data-st-close>Fechar</button></div>` });
  return out;
}

function play(w) {
  const list = slides(w);
  let i = 0;
  let timer = null;
  let paused = false;
  const reduced = document.documentElement.classList.contains('reduce-motion');
  const ov = document.createElement('div');
  ov.className = 'stories';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-label', `Retrospectiva de ${periodLabel(w.period)}`);
  ov.innerHTML = `<div class="st-bars">${list.map(() => '<span><i></i></span>').join('')}</div>
    <button class="st-x" data-st-close aria-label="Fechar">${ICON.close}</button>
    <div class="st-slide"></div>
    <button class="st-nav prev" data-st-prev aria-label="Anterior"></button><button class="st-nav next" data-st-next aria-label="Próximo"></button>`;
  document.body.appendChild(ov);
  document.body.style.overflow = 'hidden';
  const DUR = 6000;
  const show = (n) => {
    i = Math.max(0, Math.min(list.length - 1, n));
    const s = list[i];
    const slide = ov.querySelector('.st-slide');
    slide.className = `st-slide ${s.bg}`;
    slide.innerHTML = `<div class="st-inner">${s.html}</div>`;
    ov.querySelectorAll('.st-bars span').forEach((b, k) => {
      b.className = k < i ? 'done' : k === i ? 'cur' : '';
      const bar = b.querySelector('i');
      bar.style.animation = 'none';
      void bar.offsetWidth;
      bar.style.animation = k === i && !s.final ? `st-fill ${DUR}ms linear forwards` : '';
    });
    slide.querySelectorAll('[data-n]').forEach((el) => { el.dataset.v = 0; countUp(el, Number(el.dataset.n), money); });
    sound(s.party ? 'tada' : 'swoosh');
    if (s.party && !reduced) confetti({ count: 150 });
    clearTimeout(timer);
    if (!s.final && !paused) timer = setTimeout(() => show(i + 1), DUR);
  };
  const close = () => { clearTimeout(timer); ov.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', onKey); };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight' || e.key === ' ') show(i + 1);
    if (e.key === 'ArrowLeft') show(i - 1);
  };
  document.addEventListener('keydown', onKey);
  ov.addEventListener('click', (e) => {
    if (e.target.closest('[data-st-close]')) return close();
    if (e.target.closest('[data-st-again]')) return show(0);
    if (e.target.closest('[data-st-prev]')) return show(i - 1);
    if (e.target.closest('[data-st-next]')) return show(i + 1);
  });
  // segurar o dedo pausa (como nos stories)
  ov.addEventListener('pointerdown', (e) => { if (e.target.closest('.st-nav')) { paused = true; clearTimeout(timer); ov.classList.add('paused'); } });
  ov.addEventListener('pointerup', () => { if (paused) { paused = false; ov.classList.remove('paused'); } });
  show(0);
}

function render(el) {
  const months = monthsWithData(state).filter((m) => m <= ymOf(state.today));
  const cur = ymOf(state.today);
  if (!months.includes(cur)) months.push(cur);
  const years = [...new Set(months.map((m) => m.slice(0, 4)))].sort().reverse();
  period ||= param() || (Number(state.today.slice(8, 10)) <= 7 ? addMonths(cur, -1) : cur);
  const w = wrapped(state, period);
  const top = w.cats[0] ? category('expense', w.cats[0].key) : null;
  const champ = w.champion === 'empate' ? null : userBy(w.champion);
  el.innerHTML = `
  <div class="wr-hero">
    <div class="wr-copy">
      <span class="tag lime">✨ Suemari Wrapped</span>
      <h2>Retrospectiva de ${esc(periodLabel(period))}</h2>
      <p class="muted">Recordes, manias, o dia mais caro, a categoria do coração e quem levou o placar, em stories para assistir juntos.</p>
      <div class="wr-pick">
        <select class="input" id="wr-period" aria-label="Período">
          <optgroup label="Anos">${years.map((y) => `<option value="${y}" ${y === period ? 'selected' : ''}>Ano de ${y}</option>`).join('')}</optgroup>
          <optgroup label="Meses">${[...months].reverse().map((m) => `<option value="${m}" ${m === period ? 'selected' : ''}>${esc(monthLabel(m))}${m === cur ? ' (até hoje)' : ''}</option>`).join('')}</optgroup>
        </select>
        <button class="btn btn-lime btn-lg" data-play>▶ Assistir</button>
      </div>
    </div>
    <div class="wr-art" data-play role="button" aria-label="Assistir">${duckSvg('festa', petState(state).outfit, { size: 170 })}<span class="wr-play">▶</span></div>
  </div>
  <div class="grid cols-4 wr-stats">
    <div class="card kpi"><span class="k-label">Saiu</span><span class="k-value num">${money(w.t.expense)}</span><span class="k-foot">${w.expCount} gastos</span></div>
    <div class="card kpi"><span class="k-label">Entrou</span><span class="k-value num">${money(w.t.income)}</span><span class="k-foot">saldo ${money(w.t.balance)}</span></div>
    <div class="card kpi"><span class="k-label">Categoria nº 1</span><span class="k-value" style="font-size:1.2rem">${top ? `${top.emoji} ${esc(top.label)}` : '—'}</span><span class="k-foot">${w.cats[0] ? money(w.cats[0].cents) : ''}</span></div>
    <div class="card kpi dark"><span class="k-label">Campeão(ã)</span><span class="k-value" style="font-size:1.2rem">${champ ? `👑 ${esc(champ.name)}` : '🤝 Empate'}</span><span class="k-foot">${state.users.map((u) => `${w.pts[u.email]}`).join(' × ')} pts</span></div>
  </div>`;
}

mountPage({
  page: 'relatorios',
  title: 'Retrospectiva',
  sub: () => 'O resumo divertido de vocês',
  render(el) {
    render(el);
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('change', (e) => { if (e.target.id === 'wr-period') { period = e.target.value; history.replaceState(null, '', `?p=${period}`); render(el); } });
    el.addEventListener('click', (e) => { if (e.target.closest('[data-play]')) play(wrapped(state, period)); });
    if (param()) setTimeout(() => play(wrapped(state, period)), 450);
  },
});
