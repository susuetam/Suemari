// Blocos divertidos do Painel: pato, previsão + "dá pra comprar?", acerto do casal, mural e aposta.
import { state, userBy, partner, funApi, category } from './store.js';
import { esc, money, parseMoney, centsToInput, monthLabel, monthName, dateLabel, ymOf, addMonths, daysBetween, localDate } from './fmt.js';
import { $, modal, toast, toastError, confetti, sound, pointsPop } from './ui.js';
import { avatarHtml } from './avatars.js';
import { duckSvg, DUCK_COLORS, ITEMS, SLOTS, PALETTE, isUnlocked, needLabel, countUnlocked, normalizeOutfit } from './pet.js';
import { petState, forecast, canAfford, splitBalance, betResult } from './fun.js';
import { ICON } from './icons.js';

const av = (email, cls = '') => { const u = userBy(email); return u ? `<span class="avatar ${u.color} ${cls}">${avatarHtml(u.avatar)}</span>` : ''; };
const nameOf = (email) => userBy(email)?.name || '—';

// ---------------------------------------------------------------------------
// 🦆 Pato
// ---------------------------------------------------------------------------
export function petCard() {
  const p = petState(state);
  const lv = p.level;
  return `<div class="card pet-card mood-${p.mood}">
    <div class="pet-stage" data-pet-poke role="button" tabindex="0" aria-label="Fazer carinho no ${esc(p.name)}">${duckSvg(p.mood, p.outfit, { size: 132 })}</div>
    <div class="pet-info">
      <div class="pet-name"><b>${esc(p.name)}</b><span class="tag">nível ${lv.n} · ${esc(lv.emoji)} ${esc(lv.name)}</span></div>
      <div class="pet-bubble">${esc(p.msg)}</div>
      <div class="pet-xp" title="${lv.next ? `Faltam ${lv.toNext} pts para o próximo nível` : 'Nível máximo!'}"><i style="width:${Math.round(lv.ratio * 100)}%"></i></div>
      <div class="pet-foot"><span class="tiny muted">${lv.next ? `${lv.toNext} pts para o nível ${lv.n + 1}` : 'Nível máximo! 💎'} · cresce com os pontos do casal</span>
        <span class="pet-links"><a class="btn btn-soft btn-sm" href="/app/patolino#chat">💬 Conversar</a><a class="btn btn-soft btn-sm" href="/app/patolino">✨ Brincar</a></span></div>
    </div>
  </div>`;
}

function pokePet(el) {
  const stage = el.querySelector('.pet-stage');
  if (!stage) return;
  sound('quack');
  navigator.vibrate?.(10);
  stage.classList.remove('poke');
  void stage.offsetWidth;
  stage.classList.add('poke');
  const heart = document.createElement('span');
  heart.className = 'pet-heart';
  heart.textContent = ['💛', '💚', '🩷', '✨'][Math.floor(Math.random() * 4)];
  heart.style.left = `${30 + Math.random() * 40}%`;
  stage.appendChild(heart);
  setTimeout(() => heart.remove(), 1100);
}

const COLORABLE = { head: ['bone', 'laco', 'gorro', 'chapeu-festa', 'orelhas-gato', 'fone', 'chapeu-praia', 'capacete', 'mago', 'cartola'], face: ['mascara'], neck: ['gravata-borboleta', 'cachecol', 'gravata'], hand: ['balao'], body: ['camiseta', 'listrada', 'moletom', 'camisa-time', 'avental', 'capa', 'tutu'] };

function openWardrobe() {
  const p = petState(state);
  const ctx = p.ctx;
  const o = { ...p.outfit };
  let tab = 'head';
  const cnt = countUnlocked(ctx);
  const { root, close } = modal({
    title: `👗 Guarda-roupa do ${esc(p.name)}`,
    size: 'lg',
    body: `<div class="ward">
      <div class="ward-left">
        <div class="ward-preview" id="w-prev">${duckSvg('radiante', o, { size: 190 })}</div>
        <div class="field"><label for="w-name">Nome</label><input class="input" id="w-name" maxlength="20" value="${esc(p.name)}"></div>
        <div class="ward-count"><span><b>${cnt.open}</b> de ${cnt.total} peças liberadas</span><div class="pet-xp"><i style="width:${Math.round((cnt.open / cnt.total) * 100)}%"></i></div><small>Suba de nível e ganhe medalhas para liberar mais.</small></div>
        <button type="button" class="btn btn-soft btn-sm" data-w-random>🎲 Visual aleatório</button>
      </div>
      <div class="ward-right">
        <div class="ward-tabs" role="tablist">${SLOTS.map(([k, e, l]) => `<button type="button" role="tab" data-w-tab="${k}" class="${k === tab ? 'on' : ''}">${e} ${l}</button>`).join('')}</div>
        <div id="w-colors"></div>
        <div class="ward-grid" id="w-grid"></div>
      </div>
    </div>`,
    foot: '<button class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-primary" data-save-pet>Salvar visual</button>',
  });
  const list = (slot) => (slot === 'color' ? Object.entries(DUCK_COLORS).map(([k, c]) => [k, c.label, c.need]) : ITEMS[slot]);
  const preview = () => { $('#w-prev', root).innerHTML = duckSvg('radiante', o, { size: 190 }); };
  const swatches = (key, label) => `<div class="w-swatches"><span>${label}</span>${PALETTE.map((c) => `<button type="button" class="sw ${o[key] === c ? 'on' : ''}" data-w-color="${key}|${c}" style="background:${c}" aria-label="Cor ${c}"></button>`).join('')}</div>`;
  const paint = () => {
    root.querySelectorAll('[data-w-tab]').forEach((b) => b.classList.toggle('on', b.dataset.wTab === tab));
    const colorable = COLORABLE[tab]?.includes(o[tab]);
    $('#w-colors', root).innerHTML = tab === 'body' && colorable ? swatches('clothes', 'Cor da roupa') : colorable ? swatches('acc', 'Cor do acessório') : '';
    $('#w-grid', root).innerHTML = list(tab).map(([k, label, need]) => {
      const open = isUnlocked(need, ctx);
      const tryOn = { ...o, [tab]: k };
      return `<button type="button" class="ward-item ${o[tab] === k ? 'on' : ''} ${open ? '' : 'locked'}" data-w-item="${k}" ${open ? '' : 'disabled'} title="${open ? esc(label) : `Libera com ${esc(needLabel(need))}`}">
        <span class="wi-art">${duckSvg('feliz', tryOn, { size: 64 })}${open ? '' : '<i class="wi-lock">🔒</i>'}</span>
        <small>${esc(label)}</small>${open ? '' : `<em>${esc(needLabel(need))}</em>`}</button>`;
    }).join('');
  };
  paint();
  root.addEventListener('click', (e) => {
    const t = e.target.closest('[data-w-tab]');
    if (t) { tab = t.dataset.wTab; paint(); return; }
    const it = e.target.closest('[data-w-item]');
    if (it && !it.disabled) { o[tab] = it.dataset.wItem; paint(); preview(); sound('pop'); return; }
    const sw = e.target.closest('[data-w-color]');
    if (sw) { const [k, c] = sw.dataset.wColor.split('|'); o[k] = c; paint(); preview(); return; }
    if (e.target.closest('[data-w-random]')) {
      for (const [slot] of SLOTS) {
        const opts = list(slot).filter(([, , need]) => isUnlocked(need, ctx));
        o[slot] = opts[Math.floor(Math.random() * opts.length)][0];
      }
      o.clothes = PALETTE[Math.floor(Math.random() * PALETTE.length)];
      o.acc = PALETTE[Math.floor(Math.random() * PALETTE.length)];
      paint(); preview(); sound('quack');
    }
  });
  root.querySelector('[data-save-pet]').addEventListener('click', async () => {
    try {
      await funApi('/pet', 'PUT', { name: $('#w-name', root).value.trim() || 'Patolino', outfit: o });
      close();
      sound('quack');
      confetti({ count: 50 });
      toast('Visual novo! O Patolino amou 🦆', { emoji: '✨' });
    } catch (err) { toastError(err); }
  });
}
void normalizeOutfit;

// ---------------------------------------------------------------------------
// 🔮 Previsão do mês + 🛍️ Dá pra comprar?
// ---------------------------------------------------------------------------
export function forecastCard(month) {
  if (month !== ymOf(state.today)) return '';
  const f = forecast(state, month);
  if (!f.income && !f.committed) return '';
  const good = f.projected >= 0;
  const usedRatio = f.income ? Math.min(1, (f.committed + f.projectedVariable) / f.income) : 1;
  return `<div class="card forecast-card ${good ? 'good' : 'bad'}">
    <div class="card-head"><h3>🔮 Previsão de ${esc(monthName(month))}</h3><span class="tag">${f.left} dia${f.left === 1 ? '' : 's'} pela frente</span></div>
    <div class="fc-main"><span>No ritmo de agora, o mês fecha com</span><b class="num">${money(f.projected)}</b></div>
    <div class="fc-bar" aria-hidden="true"><i class="fc-done" style="width:${f.income ? Math.min(100, (f.committed / f.income) * 100) : 100}%"></i><i class="fc-proj" style="width:${f.income ? Math.max(0, Math.min(100, usedRatio * 100) - Math.min(100, (f.committed / f.income) * 100)) : 0}%"></i></div>
    <div class="fc-legend tiny muted"><span><i class="dot done"></i>já comprometido ${money(f.committed)}</span><span><i class="dot proj"></i>gasto previsto ${money(f.projectedVariable)}</span><span>entra ${money(f.income)}</span></div>
    <div class="fc-foot"><span class="small">${f.perDay > 0 ? `Dá pra gastar até <b>${money(f.perDay)}/dia</b> sem sair do azul.` : 'Sem folga para gastos extras este mês.'}</span>
      <button class="btn btn-lime btn-sm" data-afford>🛍️ Dá pra comprar?</button></div>
  </div>`;
}

function openAfford() {
  const cards = state.catalog.CARDS;
  const cats = state.catalog.EXPENSE_CATEGORIES;
  const { root } = modal({
    title: '🛍️ Dá pra comprar?',
    size: 'sm',
    body: `<p class="small muted">Conta o que você quer comprar e eu olho saldo, metas, previsão e limite do cartão.</p>
      <div class="field"><label for="af-what">O quê?</label><input class="input" id="af-what" maxlength="60" placeholder="Ex.: tênis novo, jantar fora…"></div>
      <div class="field"><label for="af-amount">Quanto custa?</label><div class="money-input"><span>R$</span><input class="input num" id="af-amount" inputmode="decimal" placeholder="0,00"></div></div>
      <div class="field"><label for="af-cat">Categoria</label><select class="input" id="af-cat"><option value="">Não sei / tanto faz</option>${cats.map((c) => `<option value="${c.key}">${c.emoji} ${esc(c.label)}</option>`).join('')}</select></div>
      <div class="field"><span class="label">Como vai pagar?</span><div class="seg" role="radiogroup">
        <input type="radio" id="af-m-pix" name="afm" value="pix" checked><label for="af-m-pix">⚡ Pix / débito</label>
        ${cards.map((c) => `<input type="radio" id="af-m-${c.key}" name="afm" value="${c.key}"><label for="af-m-${c.key}">💳 ${esc(c.key === 'bb' ? 'BB' : c.label)}</label>`).join('')}
      </div></div>
      <div id="af-out" class="af-out" aria-live="polite"></div>`,
    foot: '<button class="btn btn-soft" data-close>Fechar</button><button class="btn btn-primary" data-af-go>Ver resposta</button>',
  });
  const guess = () => {
    const w = $('#af-what', root).value.toLowerCase();
    const rules = [[/ifood|pizza|lanche|delivery/, 'delivery'], [/mercado|compra do mes/, 'mercado'], [/tenis|roupa|camisa|vestido|sapato/, 'roupas'], [/viagem|passagem|hotel/, 'viagem'], [/jantar|restaurante|bar|cinema|show/, 'lazer'], [/celular|notebook|tv|sofa|geladeira|movel/, 'casa'], [/curso|livro/, 'educacao'], [/presente/, 'presentes']];
    const hit = rules.find(([r]) => r.test(w.normalize('NFD').replace(/[̀-ͯ]/g, '')));
    if (hit && !$('#af-cat', root).dataset.touched) $('#af-cat', root).value = hit[1];
  };
  $('#af-what', root).addEventListener('input', guess);
  $('#af-cat', root).addEventListener('change', (e) => { e.target.dataset.touched = '1'; });
  const go = () => {
    const c = parseMoney($('#af-amount', root).value);
    if (!(c > 0)) { $('#af-out', root).innerHTML = '<p class="small" style="color:var(--bad);font-weight:700">Diz quanto custa 😉</p>'; return; }
    const m = root.querySelector('input[name="afm"]:checked').value;
    const r = canAfford(state, { amountCents: c, category: $('#af-cat', root).value || null, method: m === 'pix' ? 'pix' : 'credito', card: m === 'pix' ? null : m, owner: state.me.email });
    const what = $('#af-what', root).value.trim();
    $('#af-out', root).innerHTML = `<div class="af-verdict lvl-${r.level}"><span class="af-emoji">${r.verdict.emoji}</span><div><b>${esc(r.verdict.title)}</b><small>${what ? `${esc(what)} · ` : ''}${money(c)} — ${esc(r.verdict.sub)}</small></div></div>
      <ul class="af-reasons">${r.reasons.map((x) => `<li class="${x.tone}">${esc(x.text)}</li>`).join('')}</ul>`;
    sound(r.level === 0 ? 'tada' : 'pop');
    if (r.level === 0) confetti({ count: 40 });
  };
  root.querySelector('[data-af-go]').addEventListener('click', go);
  $('#af-amount', root).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  setTimeout(() => $('#af-what', root).focus(), 60);
}

// ---------------------------------------------------------------------------
// 🤝 Acerto do casal (quem paga?)
// ---------------------------------------------------------------------------
export function splitCard() {
  const s = splitBalance(state);
  if (!s.items && !state.fun?.settlements?.length) {
    return `<div class="card split-card"><div class="card-head"><h3>🤝 Acerto do casal</h3></div>
      <p class="small muted">Ao lançar um gasto <b>do casal</b>, diga quem pagou. Aqui aparece quem está devendo para quem, metade de cada.</p></div>`;
  }
  const last = (state.fun?.settlements || []).slice(-3).reverse();
  return `<div class="card split-card">
    <div class="card-head"><h3>🤝 Acerto do casal</h3><span class="tag">gastos do casal, metade cada</span></div>
    ${s.amount >= 100 ? `<div class="split-main">
        ${av(s.debtor, 'lg')}<div class="split-arrow"><span>deve</span><b class="num">${money(s.amount)}</b><i></i></div>${av(s.creditor, 'lg')}
      </div>
      <p class="small center">${esc(nameOf(s.debtor))} deve <b>${money(s.amount)}</b> para ${esc(nameOf(s.creditor))}.</p>
      <button class="btn btn-lime btn-block" data-settle>✅ Acertamos as contas</button>`
    : '<div class="split-even">🤝 Tudo certo! Ninguém deve nada.</div>'}
    <div class="split-paid tiny muted">${state.users.map((u) => `<span>${esc(u.name)} pagou ${money(s.paid[u.email] || 0)}</span>`).join(' · ')}</div>
    ${last.length ? `<div class="split-hist">${last.map((x) => `<div><span>${esc(dateLabel(x.date))}: ${esc(nameOf(x.from))} → ${esc(nameOf(x.to))}</span><b class="num">${money(x.amountCents)}</b><button class="adv-del" data-unsettle="${x.id}" aria-label="Desfazer acerto">${ICON.close}</button></div>`).join('')}</div>` : ''}
  </div>`;
}

// ---------------------------------------------------------------------------
// 📌 Mural de recados
// ---------------------------------------------------------------------------
let muralAll = false;
export function muralCard() {
  const notes = state.fun?.notes || [];
  const shown = muralAll ? notes : notes.slice(0, 4);
  return `<div class="card mural-card">
    <div class="card-head"><h3>📌 Mural do casal</h3>${notes.length > 4 ? `<button class="link-btn" data-mural-all>${muralAll ? 'ver menos' : `ver todos (${notes.length})`}</button>` : ''}</div>
    <form class="mural-form" data-mural-form>
      <input class="input" name="note" maxlength="220" placeholder="Deixa um recadinho… 💌" autocomplete="off">
      <div class="mural-colors">${['lime', 'pink', 'blue', 'orange'].map((c, i) => `<input type="radio" name="ncolor" id="nc-${c}" value="${c}" ${i === 0 ? 'checked' : ''}><label for="nc-${c}" class="nc ${c}" aria-label="Cor ${c}"></label>`).join('')}</div>
      <button class="btn btn-primary btn-sm" type="submit">Colar</button>
    </form>
    <div class="notes">${shown.length ? shown.map((n, i) => `<div class="note ${n.color}" style="--r:${[-2.5, 1.8, -1.2, 2.4][i % 4]}deg">
        <p>${esc(n.text)}</p>
        <div class="note-foot">${av(n.by, 'xs')}<span>${esc(timeAgo(n.createdAt))}</span>
          <button class="note-like ${n.likes?.includes(state.me.email) ? 'on' : ''}" data-like-note="${n.id}" aria-label="Curtir">${n.likes?.length ? `❤️ ${n.likes.length}` : '🤍'}</button>
          ${n.by === state.me.email ? `<button class="note-del" data-del-note="${n.id}" aria-label="Apagar recado">${ICON.close}</button>` : ''}</div>
      </div>`).join('') : '<p class="tiny muted">Nenhum recado ainda. Que tal um “te amo, mas o iFood de ontem…” 😅</p>'}</div>
  </div>`;
}
function timeAgo(iso) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'agora';
  if (mins < 60) return `há ${mins} min`;
  const h = Math.round(mins / 60);
  if (h < 24) return `há ${h} h`;
  const d = daysBetween(localDate(iso), state.today);
  return d === 1 ? 'ontem' : `há ${d} dias`;
}

// ---------------------------------------------------------------------------
// 🎲 Aposta do mês (aviso no Painel)
// ---------------------------------------------------------------------------
export function betBanner(month) {
  const prev = addMonths(ymOf(state.today), -1);
  const b = state.fun?.bets?.[prev];
  if (month !== ymOf(state.today) || !b || b.paidAt) return '';
  const r = betResult(state, prev);
  if (!r) return '';
  const winner = r.winner === 'empate' ? null : userBy(r.winner);
  return `<div class="bet-banner" data-bet-banner>
    <span class="bb-emoji">🎲</span>
    <div><b>${winner ? `${esc(winner.name)} ganhou a aposta de ${esc(monthName(prev))}!` : `Empate na aposta de ${esc(monthName(prev))}!`}</b>
      <small>Prêmio: ${esc(b.prize)}${winner ? ` · ${esc(nameOf(state.users.find((u) => u.email !== r.winner).email))} paga 😄` : ' · divide!'}</small></div>
    <button class="btn btn-sm btn-primary" data-bet-paid="${prev}">Prêmio pago ✅</button>
  </div>`;
}

// ---------------------------------------------------------------------------
// 🎲 Aposta do mês (cartão completo, no Placar)
// ---------------------------------------------------------------------------
const PRIZES = ['Quem perder paga o açaí 🍧', 'Vencedor escolhe o filme 🎬', 'Perdedor lava a louça a semana toda 🧽', 'Jantar por conta de quem perder 🍝', 'Massagem de 15 minutos 💆', 'Vencedor escolhe o rolê do fim de semana 🎡'];
export function betCard(month) {
  const bet = state.fun?.bets?.[month];
  const isCur = month === ymOf(state.today);
  const isPast = month < ymOf(state.today);
  if (!bet) {
    if (isPast) return '';
    return `<div class="card bet-card empty">
      <div class="card-head"><div><h3>🎲 Aposta de ${esc(monthName(month))}</h3><p class="small muted">Combinem um prêmio de verdade. No fim do mês o suemari anuncia quem levou (+20 pts).</p></div></div>
      <form class="bet-form" data-bet-form="${month}">
        <div class="field"><label for="bt-prize">O prêmio</label><input class="input" id="bt-prize" name="prize" maxlength="80" placeholder="Ex.: quem perder paga o açaí" required></div>
        <div class="bet-ideas">${PRIZES.map((p) => `<button type="button" class="qchip" data-prize="${esc(p)}">${esc(p)}</button>`).join('')}</div>
        <div class="field"><span class="label">Quem ganha?</span><div class="seg">
          <input type="radio" id="bt-c1" name="criteria" value="menos-gasto" checked><label for="bt-c1">💸 Quem gastar menos</label>
          <input type="radio" id="bt-c2" name="criteria" value="mais-pontos"><label for="bt-c2">🏆 Quem fizer mais pontos</label></div>
          <span class="hint">“Gastar menos” conta os gastos de cada um + metade dos gastos do casal.</span></div>
        <button class="btn btn-lime" type="submit">🤝 Apostado!</button>
      </form></div>`;
  }
  const r = betResult(state, month);
  const [a, b] = state.users;
  const fmt = (em) => (bet.criteria === 'mais-pontos' ? `${r.scores[em]} pts` : money(r.scores[em]));
  const leaderU = r.winner === 'empate' ? null : userBy(r.winner);
  const tot = bet.criteria === 'mais-pontos' ? r.scores[a.email] + r.scores[b.email] : r.scores[a.email] + r.scores[b.email];
  // em "gastar menos", a barra mostra quem está melhor (menos gasto = mais barra)
  const share = (em) => (tot ? (bet.criteria === 'mais-pontos' ? r.scores[em] / tot : 1 - r.scores[em] / tot) : 0.5);
  return `<div class="card bet-card ${r.final ? 'final' : ''}">
    <div class="card-head"><div><h3>🎲 Aposta de ${esc(monthName(month))}</h3><p class="small muted">${bet.criteria === 'mais-pontos' ? '🏆 Ganha quem fizer mais pontos' : '💸 Ganha quem gastar menos'}</p></div>
      ${isCur ? `<button class="icon-btn" data-bet-del="${month}" title="Cancelar aposta" aria-label="Cancelar aposta">${ICON.trash}</button>` : ''}</div>
    <div class="bet-prize">🎁 ${esc(bet.prize)}</div>
    <div class="bet-duel">${[a, b].map((u) => `<div class="bd-p ${r.winner === u.email ? 'lead' : ''}">${r.winner === u.email ? '<span class="crown">👑</span>' : ''}<span class="avatar lg ${u.color}">${avatarHtml(u.avatar)}</span><b>${esc(u.name)}</b><span class="num">${fmt(u.email)}</span></div>`).join('<span class="vs">VS</span>')}</div>
    <div class="tug"><i class="${a.color}" style="width:${share(a.email) * 100}%"></i><i class="${b.color}" style="width:${share(b.email) * 100}%"></i></div>
    <p class="center small" style="margin-top:.8rem">${r.final
      ? (leaderU ? `🏆 <b>${esc(leaderU.name)} ganhou!</b> ${bet.paidAt ? 'Prêmio pago ✅' : 'Agora é cobrar o prêmio 😄'}` : '🤝 Deu empate! Prêmio dividido.')
      : (leaderU ? `${esc(leaderU.name)} está na frente… ainda dá pra virar!` : 'Empatados por enquanto!')}</p>
    ${r.final && !bet.paidAt ? `<button class="btn btn-primary btn-block" data-bet-paid="${month}">Prêmio pago ✅</button>` : ''}
  </div>`;
}

// ---------------------------------------------------------------------------
// Eventos (delegação no container do Painel)
// ---------------------------------------------------------------------------
export function bindWidgets(el) {
  el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-pet-poke]')) return pokePet(el);
    if (e.target.closest('[data-pet-wardrobe]')) return openWardrobe();
    if (e.target.closest('[data-afford]')) return openAfford();
    if (e.target.closest('[data-mural-all]')) { muralAll = !muralAll; el.querySelector('.mural-card').outerHTML = muralCard(); return; }
    const settle = e.target.closest('[data-settle]');
    if (settle) {
      const s = splitBalance(state);
      try {
        await funApi('/settlements', 'POST', { from: s.debtor, to: s.creditor, amount: s.amount / 100 });
        sound('tada'); confetti({ count: 80 });
        toast(`Contas acertadas: ${nameOf(s.debtor)} → ${nameOf(s.creditor)} ${money(s.amount)}. 🤝`, { emoji: '✅' });
      } catch (err) { toastError(err); }
      return;
    }
    const uns = e.target.closest('[data-unsettle]');
    if (uns) { try { await funApi(`/settlements/${uns.dataset.unsettle}`, 'DELETE'); toast('Acerto desfeito.', { emoji: '↩️' }); } catch (err) { toastError(err); } return; }
    const like = e.target.closest('[data-like-note]');
    if (like) { try { await funApi(`/notes/${like.dataset.likeNote}/like`); sound('pop'); } catch (err) { toastError(err); } return; }
    const del = e.target.closest('[data-del-note]');
    if (del) { try { await funApi(`/notes/${del.dataset.delNote}`, 'DELETE'); } catch (err) { toastError(err); } return; }
    const pz = e.target.closest('[data-prize]');
    if (pz) { const inp = pz.closest('form').elements.prize; inp.value = pz.dataset.prize; sound('pop'); return; }
    const bd = e.target.closest('[data-bet-del]');
    if (bd) { try { await funApi(`/bets/${bd.dataset.betDel}`, 'DELETE'); toast('Aposta cancelada.', { emoji: '🎲' }); } catch (err) { toastError(err); } return; }
    const paid = e.target.closest('[data-bet-paid]');
    if (paid) { try { await funApi(`/bets/${paid.dataset.betPaid}/paid`); sound('tada'); toast('Prêmio pago! Até a próxima aposta 🎲', { emoji: '🏆' }); } catch (err) { toastError(err); } }
  });
  el.addEventListener('keydown', (e) => { if (e.target.closest?.('[data-pet-poke]') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pokePet(el); } });
  el.addEventListener('submit', async (e) => {
    const bf = e.target.closest('[data-bet-form]');
    if (bf) {
      e.preventDefault();
      const prize = bf.elements.prize.value.trim();
      if (!prize) return;
      try {
        await funApi(`/bets/${bf.dataset.betForm}`, 'PUT', { prize, criteria: bf.elements.criteria.value });
        sound('tada'); confetti({ count: 70 });
        toast('Aposta feita! Que vença o(a) melhor 🎲', { emoji: '🤝' });
      } catch (err) { toastError(err); }
      return;
    }
    const f = e.target.closest('[data-mural-form]');
    if (!f) return;
    e.preventDefault();
    const text = f.elements.note.value.trim();
    if (!text) return;
    try {
      await funApi('/notes', 'POST', { text, color: f.elements.ncolor.value });
      sound('pop');
      toast(`Recado colado no mural para ${partner().name}! 📌`, { emoji: '💌' });
    } catch (err) { toastError(err); }
  });
}

/** Comemoração da aposta uma vez por sessão. */
export function celebrateBet(el) {
  if (!el.querySelector('[data-bet-banner]')) return;
  try { if (sessionStorage.getItem('suemari:bet-party')) return; sessionStorage.setItem('suemari:bet-party', '1'); } catch { /* ok */ }
  setTimeout(() => { confetti({ count: 160 }); sound('tada'); }, 500);
}

void category; void centsToInput; void pointsPop; void monthLabel;
