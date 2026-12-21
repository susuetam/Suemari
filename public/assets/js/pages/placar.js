import { mountPage } from '../shell.js';
import { state, category, partner, isCouple } from '../store.js';
import { scoreboard, level, streak, achievements, champions, monthEntries, goalStatus, pointEvents, RULES, isClosed, podiumHeights } from '../domain.js';
import { esc, money, monthLabel, monthName, norm } from '../fmt.js';
import { emptyState, countUp, modal, shake } from '../ui.js';
import { avatarHtml, avatarText } from '../avatars.js';
import { betCard, bindWidgets } from '../widgets.js';

/** Modo Solo: as conquistas da própria pessoa (sem versus). */
function renderSolo(el, month) {
  const me = state.me;
  const sb = scoreboard(state, month)[me.email];
  const lv = level(sb.total);
  const st = streak(state, me.email);
  const ach = achievements(state, me.email);
  const ev = pointEvents(state).filter((e) => e.email === me.email);
  const byMonth = {};
  for (const e of ev) byMonth[e.ym] = (byMonth[e.ym] || 0) + e.pts;
  const months = Object.entries(byMonth).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 8);
  const best = Math.max(1, ...months.map(([, v]) => v));
  const rules = RULES.filter((r) => !/duelo|casal|aposta/i.test(r.label)).map((r) => ({ ...r, label: r.label.replace(' (cada um)', '') }));
  el.innerHTML = `
  <section class="arena solo-arena" style="margin-bottom:1.1rem">
    <div class="sa-main">
      <span class="avatar xl ${me.color}">${avatarHtml(me.avatar)}</span>
      <div class="sa-info">
        <b class="sa-name">${esc(me.name)}</b>
        <span class="level">${lv.emoji} Nível ${lv.n} · ${esc(lv.name)}</span>
        <span class="lvl-bar" title="${lv.next ? `${lv.toNext} pts para o próximo nível` : 'nível máximo!'}"><i style="width:${lv.ratio * 100}%"></i></span>
        <span class="tiny" style="color:#8a8a86">${lv.next ? `faltam ${lv.toNext} pts para o nível ${lv.n + 1}` : 'nível máximo!'}</span>
      </div>
    </div>
    <div class="sa-stats">
      <div><b class="num">${sb.month}</b><small>pts em ${esc(monthName(month))}</small></div>
      <div><b class="num">${sb.total}</b><small>pts no total</small></div>
      <div><b class="num">🔥 ${st.current}</b><small>dias seguidos (recorde ${st.best || st.current})</small></div>
      <div><b class="num">${ach.filter((a) => a.unlocked).length}/${ach.length}</b><small>medalhas</small></div>
    </div>
  </section>

  <div class="grid cols-2">
    <div class="card">
      <div class="card-head"><h3>✨ De onde vieram os pontos</h3><span class="tag">${esc(monthLabel(month))}</span></div>
      ${sb.breakdown.length ? `<div class="rules">${sb.breakdown.map((b) => `<div class="small"><span>${esc(b.emoji)}</span><span>${esc(b.label)}${b.n > 1 ? ` ×${b.n}` : ''}</span><b class="pts">+${b.pts}</b></div>`).join('')}</div>` : '<p class="small muted">Ainda sem pontos neste mês. Lançar um gasto já vale +2.</p>'}
    </div>

    <div class="card">
      <div class="card-head"><h3>📈 Seus meses</h3></div>
      ${months.length ? `<div class="timeline">${months.map(([ym, v]) => `<div class="tl-row static"><span class="tl-m">${esc(monthLabel(ym))}</span><span class="tl-bar"><i style="width:${(v / best) * 100}%"></i></span><span class="tl-v num">${v} pts</span></div>`).join('')}</div>`
        : emptyState('📈', 'Seu histórico aparece aqui', 'Cada mês com lançamentos, contas em dia e metas batidas soma pontos.')}
    </div>

    <div class="card span-2">
      <div class="card-head"><h3>🏅 Medalhas</h3><span class="tag">${ach.filter((a) => a.unlocked).length}/${ach.length}</span></div>
      <div class="badges">
        ${ach.map((a, i) => `<div class="badge ${a.unlocked ? 'on' : ''}" title="${esc(a.desc)}" data-k="${esc(a.key)}" role="button" tabindex="0" style="--dur:${(2.4 + (i % 5) * 0.35).toFixed(2)}s;--rot:${[7, -9, 5, -6, 10][i % 5]}deg">
            <span class="b-ico">${esc(a.emoji)}</span><b>${esc(a.title)}</b><small>${esc(a.desc)}</small>
            ${a.unlocked ? '' : `<span class="b-prog" title="${a.value}/${a.goal}"><i style="width:${a.ratio * 100}%"></i></span><small>${a.value}/${a.goal}</small>`}
          </div>`).join('')}
      </div>
    </div>

    <div class="card span-2">
      <div class="card-head"><h3>📜 Como pontuar</h3></div>
      <div class="rules">${rules.map((r) => `<div><span>${r.emoji}</span><span>${esc(r.label)}</span><b class="pts">${esc(r.pts)}</b></div>`).join('')}</div>
      <p class="tiny muted" style="margin-top:1rem">Os pontos acumulados sobem seu nível. Quer competir com alguém? Convide uma pessoa em Ajustes → Seu espaço.</p>
    </div>
  </div>`;
}

function render(el, { month }) {
  if (!isCouple()) return renderSolo(el, month);
  const me = state.me;
  const other = partner();
  const users = [me, other];
  const sb = scoreboard(state, month);
  const lead = sb[me.email].month === sb[other.email].month ? null : sb[me.email].month > sb[other.email].month ? me : other;
  const alturas = podiumHeights(users.map((u) => sb[u.email].month));
  const closed = isClosed(month, state.today);
  const entries = monthEntries(state, month).filter((e) => e.tx.kind === 'expense');
  const duels = state.goals.filter((g) => g.month === month && g.kind === 'duelo');
  const champs = champions(state);
  const wins = Object.fromEntries(users.map((u) => [u.email, champs.filter((c) => c.winner === u.email).length]));
  const duelWins = Object.fromEntries(users.map((u) => [u.email, pointEvents(state).filter((e) => e.email === u.email && e.type === 'duelo').length]));
  const ach = Object.fromEntries(users.map((u) => [u.email, achievements(state, u.email)]));

  // Raio-X por categoria (só gastos individuais)
  const perCat = {};
  for (const e of entries) {
    if (e.tx.owner === 'casal') continue;
    (perCat[e.tx.category] ||= { [me.email]: 0, [other.email]: 0 })[e.tx.owner] += e.cents;
  }
  const catRows = Object.entries(perCat).sort((a, b) => (b[1][me.email] + b[1][other.email]) - (a[1][me.email] + a[1][other.email]));

  // por estabelecimento
  const perShop = {};
  for (const e of entries) {
    if (e.tx.owner === 'casal' || !e.tx.merchant) continue;
    const k = norm(e.tx.merchant);
    (perShop[k] ||= { label: e.tx.merchant, [me.email]: 0, [other.email]: 0 })[e.tx.owner] += e.cents;
  }
  const shopRows = Object.values(perShop).sort((a, b) => (b[me.email] + b[other.email]) - (a[me.email] + a[other.email])).slice(0, 6);

  const cell = (row, u) => {
    const o = users.find((x) => x !== u);
    const win = row[u.email] < row[o.email];
    return `<td class="r ${win ? 'win' : ''}">${money(row[u.email])}${win ? ' 👑' : ''}</td>`;
  };

  el.innerHTML = `
  <section class="arena" style="margin-bottom:1.1rem">
    <div class="versus">
      ${users.map((u, i) => {
        const lv = level(sb[u.email].total);
        const st = streak(state, u.email);
        return `${i === 1 ? '<span class="vs">VS</span>' : ''}<div class="player">
          ${lead && lead.email === u.email ? '<span class="crown" style="top:-26px;font-size:2rem">👑</span>' : ''}
          <span class="avatar xl ${u.color}">${avatarHtml(u.avatar)}</span>
          <b style="font-size:1.2rem">${esc(u.name)}${u.email === me.email ? ' <span class="small" style="color:#b8b8b3">(você)</span>' : ''}</b>
          <span class="pts num">${sb[u.email].month}<small> pts</small></span>
          <span class="level">${lv.emoji} Nível ${lv.n} · ${esc(lv.name)}</span>
          <span class="lvl-bar" title="${lv.next ? `${lv.toNext} pts para o próximo nível` : 'nível máximo!'}"><i style="width:${lv.ratio * 100}%"></i></span>
          <span class="tiny" style="color:#8a8a86">${sb[u.email].total} pts no total · 🔥 ${st.current} ${st.current === 1 ? 'dia' : 'dias'}</span>
        </div>`;
      }).join('')}
    </div>
    <div class="podio" role="img" aria-label="Pódio de pontos do mês">
      ${users.map((u, i) => `<div class="pd-col ${lead && lead.email === u.email ? 'lead' : ''}" style="--h:${alturas[i]}%;--i:${i}">
        <span class="avatar ${u.color}">${avatarHtml(u.avatar)}</span>
        <div class="pd-bar"><b class="num pd-n" data-to="${sb[u.email].month}">${sb[u.email].month}</b><small>pts</small></div>
        <span class="pd-name">${esc(u.name)}</span>
      </div>`).join('')}
    </div>
    <div class="arena-foot">
      <span>${closed ? '🏁 Mês encerrado' : '⏳ Mês em andamento'} — ${lead ? `<b>${esc(lead.name)}</b> ${closed ? 'venceu' : 'está na frente'}` : '<b>empate</b> por enquanto'}</span>
      <span>🏆 Meses vencidos: <b>${esc(me.name)} ${wins[me.email]}</b> × <b>${wins[other.email]} ${esc(other.name)}</b></span>
      <span>⚔️ Duelos: <b>${duelWins[me.email]}</b> × <b>${duelWins[other.email]}</b></span>
    </div>
  </section>
  ${betCard(month)}

  <div class="grid cols-2">
    <div class="card">
      <div class="card-head"><h3>⚔️ Duelos de ${esc(monthName(month))}</h3><a href="/app/metas?m=${month}">Criar duelo →</a></div>
      ${duels.length ? duels.map((g) => {
        const s = goalStatus(state, g);
        const what = [g.category ? category('expense', g.category).label : '', g.keyword ? `“${g.keyword}”` : ''].filter(Boolean).join(' · ');
        return `<div class="goal"><div class="g-top"><span class="g-emoji">${esc(g.emoji)}</span><span class="g-title">${esc(g.title)}<small>${esc(what)}</small></span>
          <span class="tag ${s.leader === 'empate' ? '' : 'lime'}">${s.leader === 'empate' ? '🤝 empate' : `👑 ${esc(users.find((u) => u.email === s.leader).name)}`}</span></div>
          <div class="duel">${users.map((u, i) => `${i === 1 ? '<span class="vs">VS</span>' : ''}<div class="side ${i ? 'right' : ''} ${s.leader === u.email ? 'lead' : ''}"><span class="avatar ${u.color}">${avatarHtml(u.avatar)}</span><span class="num">${money(s.sums[u.email])}</span></div>`).join('')}</div></div>`;
      }).join('') : emptyState('⚔️', 'Nenhum duelo neste mês', 'Desafie seu amor: quem pede menos iFood? Quem gasta menos com roupas?', `<a class="btn btn-sm btn-lime" href="/app/metas?m=${month}">Lançar um duelo</a>`)}
    </div>

    <div class="card">
      <div class="card-head"><h3>✨ De onde vieram os pontos</h3><span class="tag">${esc(monthLabel(month))}</span></div>
      <div class="grid cols-2" style="gap:1.2rem">
        ${users.map((u) => `<div><div class="row" style="margin-bottom:.6rem"><span class="avatar ${u.color}">${avatarHtml(u.avatar)}</span><b>${esc(u.name)}</b><b class="num" style="margin-left:auto">${sb[u.email].month} pts</b></div>
          ${sb[u.email].breakdown.length ? `<div class="rules">${sb[u.email].breakdown.map((b) => `<div class="small"><span>${esc(b.emoji)}</span><span>${esc(b.label)}${b.n > 1 ? ` ×${b.n}` : ''}</span><b class="pts">+${b.pts}</b></div>`).join('')}</div>` : '<p class="small muted">Ainda sem pontos neste mês.</p>'}
        </div>`).join('')}
      </div>
      ${closed ? '' : '<p class="tiny muted" style="margin-top:1rem">Duelos, tetos e metas de economia pontuam quando o mês fecha.</p>'}
    </div>

    <div class="card">
      <div class="card-head"><h3>🔬 Raio-X: quem gastou menos?</h3><span class="tag">por categoria</span></div>
      ${catRows.length ? `<table class="tbl"><thead><tr><th>Categoria</th>${users.map((u) => `<th class="r">${avatarHtml(u.avatar)} ${esc(u.name)}</th>`).join('')}</tr></thead>
        <tbody>${catRows.map(([k, row]) => `<tr><td>${category('expense', k).emoji} ${esc(category('expense', k).label)}</td>${users.map((u) => cell(row, u)).join('')}</tr>`).join('')}</tbody></table>
        <p class="tiny muted" style="margin-top:.6rem">👑 = gastou menos. Só entram gastos marcados como de cada um (não os do casal).</p>`
      : emptyState('🔬', 'Sem gastos individuais neste mês', 'Ao lançar, escolha de quem é o gasto para ele entrar na disputa.')}
    </div>

    <div class="card">
      <div class="card-head"><h3>🏪 Por estabelecimento</h3><span class="tag">top 6</span></div>
      ${shopRows.length ? `<table class="tbl"><thead><tr><th>Onde</th>${users.map((u) => `<th class="r">${avatarHtml(u.avatar)} ${esc(u.name)}</th>`).join('')}</tr></thead>
        <tbody>${shopRows.map((row) => `<tr><td>${esc(row.label)}</td>${users.map((u) => cell(row, u)).join('')}</tr>`).join('')}</tbody></table>`
      : emptyState('🏪', 'Nenhum estabelecimento informado', 'Preencha “Estabelecimento” (iFood, Assaí, Shein…) para comparar aqui.')}
    </div>

    <div class="card span-2">
      <div class="card-head"><h3>🏅 Medalhas</h3><span class="tag">${ach[me.email].filter((a) => a.unlocked).length}/${ach[me.email].length} suas · ${ach[other.email].filter((a) => a.unlocked).length} de ${esc(other.name)}</span></div>
      <div class="badges">
        ${ach[me.email].map((a, i) => {
          const o = ach[other.email][i];
          const owners = users.filter((u) => ach[u.email][i].unlocked);
          return `<div class="badge ${a.unlocked ? 'on' : ''}" title="${esc(a.desc)}" data-k="${esc(a.key)}" role="button" tabindex="0" style="--dur:${(2.4 + (i % 5) * 0.35).toFixed(2)}s;--rot:${[7, -9, 5, -6, 10][i % 5]}deg">
            ${owners.length ? `<span class="b-owner">${owners.map((u) => `<span class="avatar ${u.color}" title="${esc(u.name)} tem">${avatarHtml(u.avatar)}</span>`).join('')}</span>` : ''}
            <span class="b-ico">${esc(a.emoji)}</span><b>${esc(a.title)}</b><small>${esc(a.desc)}</small>
            ${a.unlocked ? '' : `<span class="b-prog" title="${a.value}/${a.goal}"><i style="width:${a.ratio * 100}%"></i></span><small>${a.value}/${a.goal}${o.unlocked ? ` · ${esc(other.name)} já tem!` : ''}</small>`}
          </div>`;
        }).join('')}
      </div>
    </div>

    <div class="card">
      <div class="card-head"><h3>🏆 Campeões dos meses</h3></div>
      ${champs.length ? champs.slice(0, 8).map((c) => `<div class="champ"><span class="m">${esc(monthLabel(c.ym))}</span>
        ${c.winner === 'empate' ? '<span>🤝 Empate</span>' : (() => { const u = users.find((x) => x.email === c.winner); return `<span class="avatar ${u.color}">${avatarHtml(u.avatar)}</span><b>${esc(u.name)}</b>`; })()}
        <span class="num small muted" style="margin-left:auto">${users.map((u) => `${c.scores[u.email]}`).join(' × ')}</span></div>`).join('')
      : emptyState('🗓️', 'Nenhum mês fechado ainda', 'Quando o mês virar, o campeão aparece aqui.')}
    </div>

    <div class="card">
      <div class="card-head"><h3>📜 Como pontuar</h3></div>
      <div class="rules">${RULES.map((r) => `<div><span>${r.emoji}</span><span>${esc(r.label)}</span><b class="pts">${esc(r.pts)}</b></div>`).join('')}</div>
      <p class="tiny muted" style="margin-top:1rem">Quem fizer mais pontos no mês é campeã(o) do mês. Os pontos acumulados sobem seu nível. 🫶 No fim, o prêmio é o casal com as contas em dia.</p>
    </div>
  </div>`;
}

mountPage({
  page: 'placar', title: 'Placar do casal', monthPicker: true, sub: ({ month }) => (isCouple() ? `Competição saudável em ${monthLabel(month)}` : `Seus pontos, nível e medalhas em ${monthLabel(month)}`),
  render(el, ctx) {
    render(el, ctx);
    el.querySelectorAll('.pd-n').forEach((n) => countUp(n, Number(n.dataset.to), (v) => String(v)));
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    bindWidgets(el);
    const abrirMedalha = (b) => {
      const a = achievements(state, state.me.email).find((x) => x.key === b.dataset.k);
      if (!a) return;
      if (!a.unlocked) { shake(b); return; }
      modal({ title: a.title, size: 'sm', body: `<div class="stk-modal"><span class="b-ico">${esc(a.emoji)}</span><p>${esc(a.desc)}</p></div>` });
    };
    el.addEventListener('click', (e) => { const b = e.target.closest('.badge[data-k]'); if (b) abrirMedalha(b); });
    el.addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; const b = e.target.closest('.badge[data-k]'); if (b) { e.preventDefault(); abrirMedalha(b); } });
  },
});
