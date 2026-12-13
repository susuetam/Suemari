import { mountPage } from '../shell.js';
import { state, category, ownerInfo, createGoal, updateGoal, deleteGoal, copyGoals, userBy, currentMonth, isCouple, we } from '../store.js';
import { goalStatus, isClosed } from '../domain.js';
import { esc, money, pct, monthName, monthLabel, addMonths, parseMoney, centsToInput, ymOf, daysInMonth } from '../fmt.js';
import { $, modal, toast, toastError, confirmDialog, emptyState, confetti, pointsPop } from '../ui.js';
import { avatarHtml, avatarText } from '../avatars.js';
import { jarsSection, challengesSection, bindDreams } from '../dreams.js';
import { wishesSection, bindWishes } from '../wishes.js';
import { shopSection, bindShop, bindShopChips } from '../shop.js';

const TEMPLATES = [
  { kind: 'duelo', title: 'Duelo do iFood', emoji: '🛵', keyword: 'ifood', category: '', desc: 'Quem pede menos delivery no iFood' },
  { kind: 'teto', title: 'Teto do mercado', emoji: '🛒', category: 'mercado', owner: 'casal', limit: 1200, desc: 'Casal gasta até R$ 1.200' },
  { kind: 'economia', title: 'Guardar R$ 1.000', emoji: '🐷', target: 1000, desc: 'Sobrar pelo menos R$ 1.000' },
  { kind: 'duelo', title: 'Duelo das comprinhas', emoji: '👗', category: 'roupas', keyword: '', desc: 'Quem gasta menos com roupas' },
  { kind: 'teto', title: 'Meu teto de delivery', emoji: '🍕', category: 'delivery', owner: 'me', limit: 200, desc: 'Até R$ 200 em delivery (só você)' },
  { kind: 'duelo', title: 'Duelo do lazer', emoji: '🎉', category: 'lazer', keyword: '', desc: 'Quem economiza mais no lazer' },
  { kind: 'teto', title: 'Teto geral do mês', emoji: '🧯', category: '', owner: 'casal', limit: 5000, desc: 'Todas as despesas do casal' },
];
// no Solo: sem duelos e sem "do casal" (as metas são só suas)
const templates = () => (isCouple() ? TEMPLATES : [
  { kind: 'teto', title: 'Teto do mercado', emoji: '🛒', category: 'mercado', owner: 'casal', limit: 800, desc: 'Gastar até R$ 800 no mercado' },
  { kind: 'economia', title: 'Guardar R$ 500', emoji: '🐷', target: 500, desc: 'Sobrar pelo menos R$ 500' },
  { kind: 'teto', title: 'Teto de delivery', emoji: '🍕', category: 'delivery', owner: 'casal', limit: 200, desc: 'Até R$ 200 em delivery' },
  { kind: 'teto', title: 'Teto de compras', emoji: '👗', category: 'roupas', owner: 'casal', limit: 300, desc: 'Até R$ 300 em roupas' },
  { kind: 'teto', title: 'Teto geral do mês', emoji: '🧯', category: '', owner: 'casal', limit: 3000, desc: 'Todas as despesas do mês' },
]);
const EMOJIS = ['🎯', '🐷', '⚔️', '🛵', '🛒', '👗', '🍕', '🎉', '🍺', '☕', '✈️', '🏠', '💊', '🚗', '📺', '🧯', '💎', '🏆'];

function openGoalForm(goal = null, preset = {}) {
  const month = goal?.month || currentMonth();
  const g = goal
    ? { ...goal, limit: goal.limitCents ? goal.limitCents / 100 : '', target: goal.targetCents ? goal.targetCents / 100 : '' }
    : { kind: 'teto', emoji: '', owner: 'casal', category: '', keyword: '', ...preset, owner: preset.owner === 'me' ? state.me.email : preset.owner || 'casal' };
  let kind = g.kind;

  const owners = [...state.users.map((u) => ({ key: u.email, ...ownerInfo(u.email) })), { key: 'casal', ...ownerInfo('casal') }];
  const r = (name, v, label, on) => `<input type="radio" id="g-${name}-${v}" name="${name}" value="${esc(v)}" ${on ? 'checked' : ''}><label for="g-${name}-${v}">${label}</label>`;
  const catOptions = (sel, any) => `<option value="">${any}</option>${state.catalog.EXPENSE_CATEGORIES.map((c) => `<option value="${c.key}" ${c.key === sel ? 'selected' : ''}>${c.emoji} ${esc(c.label)}</option>`).join('')}`;

  const specific = () => {
    if (kind === 'teto') return `
      <div class="grid-2">
        <div class="field"><label for="g-cat">Categoria</label><select class="input" id="g-cat" name="category">${catOptions(g.category, 'Todas as despesas')}</select></div>
        <div class="field"><label for="g-limit">Teto (máximo a gastar)</label><div class="money-input"><span>R$</span><input class="input num" id="g-limit" name="limit" inputmode="decimal" value="${g.limit ? centsToInput(Math.round(g.limit * 100)) : ''}" placeholder="0,00"></div></div>
      </div>
      ${isCouple() ? `<div class="field"><span class="label">Vale para</span><div class="seg">${owners.map((o) => r('owner', o.key, `${avatarHtml(o.avatar)} ${esc(o.name)}`, o.key === g.owner)).join('')}</div>
      <span class="hint">Teto individual cumprido: +30 pts para a pessoa. Teto do casal: +20 pts para cada.</span></div>` : '<input type="hidden" name="owner" value="casal"><p class="hint">Teto cumprido no fim do mês: +20 pts.</p>'}`;
    if (kind === 'economia') return `
      <div class="field"><label for="g-target">Quanto querem que sobre no fim do mês?</label><div class="money-input"><span>R$</span><input class="input num" id="g-target" name="target" inputmode="decimal" value="${g.target ? centsToInput(Math.round(g.target * 100)) : ''}" placeholder="0,00"></div>
      <span class="hint">Conta como economia: receitas − despesas do mês. Batendo a meta: +40 pts para cada.</span></div>`;
    return `
      <p class="small muted">⚔️ Vence quem gastar <b>menos</b> no mês (só gastos individuais, não os do casal). Vitória: +50 pts. Empate: +25 para cada.</p>
      <div class="grid-2">
        <div class="field"><label for="g-cat">Categoria</label><select class="input" id="g-cat" name="category">${catOptions(g.category, 'Qualquer categoria')}</select></div>
        <div class="field"><label for="g-kw">Estabelecimento / palavra-chave</label><input class="input" id="g-kw" name="keyword" maxlength="40" placeholder="Ex.: iFood, Shein, Starbucks" value="${esc(g.keyword || '')}"></div>
      </div>
      <span class="hint">Use categoria, palavra-chave ou os dois. A palavra é buscada no nome, estabelecimento e descrição do gasto.</span>`;
  };

  const body = `
    <form id="gf" class="stack" novalidate>
      ${goal ? '' : `<div class="seg lime" role="radiogroup" aria-label="Tipo de meta">${r('kind', 'teto', '🎯 Teto de gasto', kind === 'teto')}${r('kind', 'economia', '🐷 Economia', kind === 'economia')}${isCouple() ? r('kind', 'duelo', '⚔️ Duelo', kind === 'duelo') : ''}</div>`}
      <div class="field"><label for="g-title">Nome da meta</label><input class="input" id="g-title" name="title" maxlength="60" value="${esc(g.title || '')}" placeholder="Ex.: Menos iFood em ${esc(monthName(month))}" autofocus></div>
      <div class="field"><span class="label">Emoji</span><div class="emoji-pick">${EMOJIS.map((e) => `<button type="button" data-emoji="${e}" class="${e === g.emoji ? 'on' : ''}">${e}</button>`).join('')}</div></div>
      <div id="g-specific" class="stack">${specific()}</div>
      <p class="small muted">Mês: <b>${esc(monthLabel(month))}</b></p>
      <p class="hint" id="g-err" role="alert" style="color:var(--bad);font-weight:700"></p>
    </form>`;

  const { root, close } = modal({
    title: goal ? 'Editar meta' : 'Nova meta do mês',
    body,
    foot: `<button class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-primary" data-save>${goal ? 'Salvar' : 'Criar meta'}</button>`,
  });
  const form = $('#gf', root);
  let emoji = g.emoji;

  form.addEventListener('change', (e) => {
    if (e.target.name === 'kind') { kind = e.target.value; $('#g-specific', root).innerHTML = specific(); }
  });
  root.addEventListener('click', async (e) => {
    const em = e.target.closest('[data-emoji]');
    if (em) { emoji = em.dataset.emoji; root.querySelectorAll('[data-emoji]').forEach((b) => b.classList.toggle('on', b === em)); }
    if (!e.target.closest('[data-save]')) return;
    const fd = Object.fromEntries(new FormData(form));
    const data = { kind, month, title: fd.title, emoji, category: fd.category || null, keyword: fd.keyword || '', owner: fd.owner || 'casal' };
    if (kind === 'teto') data.limit = parseMoney(fd.limit) / 100;
    if (kind === 'economia') data.target = parseMoney(fd.target) / 100;
    const err = (m) => ($('#g-err', root).textContent = m);
    if (!data.title?.trim()) return err('Dê um nome para a meta.');
    if (kind === 'teto' && !(data.limit > 0)) return err('Informe o teto.');
    if (kind === 'economia' && !(data.target > 0)) return err('Informe quanto querem guardar.');
    if (kind === 'duelo' && !data.category && !data.keyword.trim()) return err('Escolha uma categoria ou um estabelecimento.');
    try {
      if (goal) { await updateGoal(goal.id, data); toast('Meta atualizada!', { emoji: '✏️' }); }
      else {
        await createGoal(data);
        confetti({ count: 70 });
        toast(kind === 'duelo' ? 'Duelo lançado! Que vença quem gastar menos 😏' : we('Meta criada. Vocês conseguem!', 'Meta criada. Você consegue!'), { emoji: kind === 'duelo' ? '⚔️' : '🎯' });
      }
      close();
    } catch (ex) { err(ex.message); toastError(ex); }
  });
}

function statusTag(s, g) {
  if (g.kind === 'teto') {
    if (s.closed) return s.success ? `<span class="tag good">🏁 Cumprida · +${g.owner === 'casal' ? '20 cada' : '30'} pts</span>` : '<span class="tag bad">🏁 Estourou</span>';
    return { ok: '<span class="tag good">✅ No limite</span>', atencao: '<span class="tag warn">⚠️ Atenção</span>', estourou: '<span class="tag bad">🚨 Estourou</span>' }[s.status];
  }
  if (g.kind === 'economia') {
    if (s.closed) return s.success ? '<span class="tag good">🏁 Batida · +40 cada</span>' : '<span class="tag bad">🏁 Não bateu</span>';
    return s.ratio >= 1 ? '<span class="tag good">🎉 Já bateu!</span>' : '<span class="tag">⏳ Em andamento</span>';
  }
  if (s.closed) return s.leader === 'empate' ? '<span class="tag lime">🏁 Empate · +25 cada</span>' : `<span class="tag lime">🏁 ${esc(userBy(s.leader).name)} venceu · +50</span>`;
  return '<span class="tag dark">⚔️ Valendo</span>';
}

function goalCard(g, month) {
  const s = goalStatus(state, g);
  const actions = `<span class="g-acts"><button class="icon-btn" data-edit="${g.id}" aria-label="Editar ${esc(g.title)}">✏️</button><button class="icon-btn" data-del="${g.id}" aria-label="Excluir ${esc(g.title)}">🗑️</button></span>`;
  const head = (sub) => `<div class="g-top"><span class="g-emoji">${esc(g.emoji)}</span><span class="g-title">${esc(g.title)}<small>${sub}</small></span>${statusTag(s, g)}${actions}</div>`;

  if (g.kind === 'duelo') {
    const what = [g.category ? category('expense', g.category).label : '', g.keyword ? `“${g.keyword}”` : ''].filter(Boolean).join(' · ');
    const [a, b] = state.users;
    const side = (u, right) => `<div class="side ${right ? 'right' : ''} ${s.leader === u.email ? 'lead' : ''}"><span class="avatar ${u.color}">${avatarHtml(u.avatar)}</span><span>${esc(u.name)}<br><span class="num">${money(s.sums[u.email])}</span></span>${s.leader === u.email ? '<span>👑</span>' : ''}</div>`;
    return `<div class="goal">${head(`Quem gasta menos em ${esc(what)}`)}<div class="duel">${side(a)}<span class="vs">VS</span>${side(b, true)}</div></div>`;
  }
  if (g.kind === 'teto') {
    const who = g.owner === 'casal' ? 'do casal' : `de ${ownerInfo(g.owner).name}`;
    const cat = g.category ? category('expense', g.category) : { label: 'todas as despesas' };
    const cls = s.status === 'ok' ? 'good' : s.status === 'atencao' ? 'warn' : 'bad';
    const today = state.today;
    let pace = '';
    if (!s.closed && ymOf(today) === month && s.spent < s.limit) {
      const daysLeft = daysInMonth(month) - Number(today.slice(8)) + 1;
      pace = ` · dá para gastar ~${money(Math.floor((s.limit - s.spent) / daysLeft))}/dia`;
    }
    return `<div class="goal">${head(`${esc(cat.label)} · ${esc(who)}`)}
      <div class="progress ${cls}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(s.ratio * 100)}"><i style="width:${Math.min(100, s.ratio * 100)}%"></i></div>
      <div class="g-nums"><span><b>${money(s.spent)}</b> de ${money(s.limit)} (${pct(s.ratio)})</span><span>${s.spent <= s.limit ? `sobram ${money(s.limit - s.spent)}${pace}` : `passou ${money(s.spent - s.limit)}`}</span></div></div>`;
  }
  return `<div class="goal">${head('Receitas − despesas do mês')}
    <div class="progress ${s.ratio >= 1 ? 'good' : 'lime'}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(Math.min(1, s.ratio) * 100)}"><i style="width:${Math.min(100, s.ratio * 100)}%"></i></div>
    <div class="g-nums"><span><b>${money(Math.max(0, s.saved))}</b> de ${money(s.target)}</span><span>${s.ratio >= 1 ? 'meta batida! 🎉' : `faltam ${money(s.target - Math.max(0, s.saved))}`}</span></div></div>`;
}

function render(el, { month }) {
  const goals = state.goals.filter((g) => g.month === month);
  const prevGoals = state.goals.filter((g) => g.month === addMonths(month, -1));
  const closed = isClosed(month, state.today);
  const section = (kind, title, sub) => {
    const list = goals.filter((g) => g.kind === kind);
    return `<div class="card"><div class="card-head"><div><h3>${title}</h3><p class="small muted">${sub}</p></div><button class="btn btn-soft btn-sm" data-new="${kind}">+ Adicionar</button></div>
      ${list.length ? list.map((g) => goalCard(g, month)).join('') : `<p class="small muted">Nenhum(a) ainda.</p>`}</div>`;
  };
  el.innerHTML = `
    ${month === ymOf(state.today) ? challengesSection() : ''}
    ${jarsSection()}
    ${wishesSection()}
    ${shopSection()}
    ${closed ? `<div class="banner" style="margin-bottom:1.1rem;background:var(--bg-2)"><p>🏁 ${esc(monthLabel(month))} já fechou — os pontos destas metas já estão no placar.</p></div>` : ''}
    <div class="card" style="margin-bottom:1.1rem">
      <div class="card-head"><h3>✨ Ideias rápidas</h3>
        <div class="row">${prevGoals.length ? `<button class="btn btn-ghost btn-sm" data-copy>Copiar metas de ${esc(monthName(addMonths(month, -1)))}</button>` : ''}<button class="btn btn-primary btn-sm" data-new="teto">+ Nova meta</button></div></div>
      <div class="templates">${templates().map((t, i) => `<button class="template" data-tpl="${i}"><b>${t.emoji} ${esc(t.title)}</b><span>${esc(t.desc)}</span></button>`).join('')}</div>
    </div>
    ${!goals.length ? `<div class="card" style="margin-bottom:1.1rem">${emptyState('🎯', `Nenhuma meta em ${monthName(month)}`, isCouple() ? 'Metas deixam o mês mais divertido: tetos de gasto, economia e duelos entre vocês dois.' : 'Crie um teto de gasto ou uma meta de economia e ganhe pontos quando cumprir.')}</div>` : ''}
    <div class="grid cols-2">
      ${isCouple() ? `<div class="span-2">${section('duelo', '⚔️ Duelos do mês', 'Competição saudável: vence quem gastar menos.')}</div>` : ''}
      ${section('teto', '🎯 Tetos de gasto', isCouple() ? 'Limites por categoria, do casal ou de cada um.' : 'Limites por categoria para o mês.')}
      ${section('economia', '🐷 Metas de economia', isCouple() ? 'Quanto querem que sobre no fim do mês.' : 'Quanto você quer que sobre no fim do mês.')}
    </div>`;
}

mountPage({
  page: 'metas',
  title: 'Metas, sonhos & desafios',
  monthPicker: true,
  sub: ({ month }) => `Desafios de ${monthLabel(month)}`,
  render(el, ctx) {
    render(el, ctx);
    bindShopChips(el);
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    bindDreams(el);
    bindWishes(el);
    bindShop(el);
    el.addEventListener('click', async (e) => {
      const t = e.target.closest('[data-tpl]');
      if (t) { const tpl = templates()[Number(t.dataset.tpl)]; return openGoalForm(null, tpl); }
      const n = e.target.closest('[data-new]');
      if (n) return openGoalForm(null, { kind: n.dataset.new });
      const ed = e.target.closest('[data-edit]');
      if (ed) return openGoalForm(state.goals.find((g) => g.id === ed.dataset.edit));
      const del = e.target.closest('[data-del]');
      if (del) {
        const g = state.goals.find((x) => x.id === del.dataset.del);
        if (!g || !(await confirmDialog({ title: `Excluir “${g.title}”?`, message: 'Os pontos ligados a esta meta deixam de contar.', confirm: 'Excluir', danger: true, emoji: '🗑️' }))) return;
        try {
          const d = await deleteGoal(g.id);
          toast('Meta excluída.', { emoji: '🗑️', action: 'Desfazer', onAction: () => createGoal({ ...d, limit: d.limitCents / 100, target: d.targetCents / 100 }).catch(toastError) });
        } catch (ex) { toastError(ex); }
      }
      const cp = e.target.closest('[data-copy]');
      if (cp) {
        const month = currentMonth();
        try {
          const created = await copyGoals(addMonths(month, -1), month);
          if (created.length) { pointsPop(`${created.length} ${created.length === 1 ? 'meta' : 'metas'}`, cp); toast(`${created.length} ${created.length === 1 ? 'meta copiada' : 'metas copiadas'} para ${monthName(month)}.`, { emoji: '📋' }); }
          else toast('Essas metas já estão neste mês.', { emoji: '👌' });
        } catch (ex) { toastError(ex); }
      }
    });
  },
});
