// Lista de desejos do casal: o que querem comprar, com prioridade e o voto de cada um.
import { state, funApi, we, isCouple } from './store.js';
import { esc, money, parseMoney, centsToInput, dateLabel } from './fmt.js';
import { $, modal, toast, toastError, confetti, confirmDialog } from './ui.js';
import { avatarHtml } from './avatars.js';
import { ICON } from './icons.js';

const PRIO = { 3: ['🔥', 'Alta'], 2: ['⭐', 'Média'], 1: ['💤', 'Baixa'] };
const VOTES = { quero: ['❤️', 'Quero'], talvez: ['🤔', 'Talvez'], nao: ['🙅', 'Não'] };
const EMOJIS = ['🎁', '📱', '💻', '🎧', '📺', '🛋️', '🛏️', '🍳', '👟', '👗', '⌚', '🎮', '📷', '🚲', '🪴', '✈️', '🐾', '💍'];
let showBought = false;

const wishes = () => state.fun?.wishes || [];
const bothWant = (w) => state.users.every((u) => w.votes?.[u.email] === 'quero');
const score = (w) => w.priority * 10 + (bothWant(w) ? 5 : 0) - Object.values(w.votes || {}).filter((v) => v === 'nao').length * 8;

function wishCard(w) {
  const mine = w.votes?.[state.me.email];
  const [pe, pl] = PRIO[w.priority] || PRIO[2];
  const jar = w.jarId && (state.fun?.jars || []).find((j) => j.id === w.jarId);
  const saved = jar ? jar.deposits.reduce((s, d) => s + d.amountCents, 0) : 0;
  return `<div class="wish ${w.boughtAt ? 'bought' : ''} ${bothWant(w) ? 'both' : ''}" data-wish="${w.id}">
    <div class="w-ico" aria-hidden="true">${esc(w.emoji || '🎁')}</div>
    <div class="w-main">
      <div class="w-top"><b class="w-name">${esc(w.name)}</b>${w.priceCents ? `<span class="w-price num">${money(w.priceCents)}</span>` : ''}</div>
      <div class="w-tags">
        <span class="tag prio-${w.priority}">${pe} ${pl}</span>
        ${isCouple() && bothWant(w) ? '<span class="tag lime">💞 Os dois querem</span>' : ''}
        ${w.boughtAt ? `<span class="tag good">✓ comprado ${esc(dateLabel(w.boughtAt))}</span>` : ''}
        ${jar ? `<a class="tag" href="/app/metas#cofrinhos">🫙 ${money(saved)} de ${money(jar.targetCents)}</a>` : ''}
      </div>
      <div class="w-line"><div class="w-votes">${state.users.map((u) => { const v = w.votes?.[u.email]; return `<span class="w-vote ${v || 'none'}" title="${esc(u.name)}: ${v ? VOTES[v][1] : 'ainda não votou'}"><span class="avatar ${u.color}">${avatarHtml(u.avatar)}</span>${v ? VOTES[v][0] : '…'}</span>`; }).join('')}</div>
      ${w.boughtAt ? '' : `<div class="w-my" role="group" aria-label="Seu voto">${Object.entries(VOTES).map(([k, [e, l]]) => `<button type="button" class="w-vbtn ${mine === k ? 'on' : ''}" data-vote="${k}" aria-pressed="${mine === k}">${e} ${l}</button>`).join('')}</div>`}</div>
    </div>
    <div class="w-actions">
      ${w.url ? `<a class="icon-btn" href="${esc(w.url)}" target="_blank" rel="noopener noreferrer nofollow" title="Abrir link" aria-label="Abrir link de ${esc(w.name)}">${ICON.link || '🔗'}</a>` : ''}
      ${!w.boughtAt && w.priceCents && !jar ? `<button class="icon-btn" data-wjar title="Juntar dinheiro num cofrinho" aria-label="Criar cofrinho para ${esc(w.name)}">🫙</button>` : ''}
      <button class="icon-btn" data-wbought title="${w.boughtAt ? 'Desmarcar compra' : 'Compramos!'}" aria-label="${w.boughtAt ? 'Desmarcar compra' : 'Marcar como comprado'}">${w.boughtAt ? '↩️' : '🛍️'}</button>
      <button class="icon-btn" data-wedit title="Editar" aria-label="Editar ${esc(w.name)}">${ICON.edit}</button>
    </div>
  </div>`;
}

export function wishesSection() {
  const all = wishes();
  const open = all.filter((w) => !w.boughtAt).sort((a, b) => score(b) - score(a));
  const bought = all.filter((w) => w.boughtAt);
  const total = open.filter((w) => w.priceCents).reduce((s, w) => s + w.priceCents, 0);
  return `<div class="card wishes-card" id="desejos" style="margin-bottom:1.1rem">
    <div class="card-head"><div><h3>🛍️ Lista de desejos</h3><p class="small muted">${open.length ? `${open.length} desejo${open.length > 1 ? 's' : ''}${total ? ` · ${money(total)} no total` : ''}. Votem juntos antes de comprar.` : 'Anotem o que querem comprar e decidam juntos, sem compra por impulso.'}</p></div>
      <button class="btn btn-lime btn-sm" data-new-wish>＋ Desejo</button></div>
    ${open.length ? `<div class="wishes">${open.map(wishCard).join('')}</div>` : `<div class="row" style="flex-wrap:wrap;gap:.4rem">${[['📺', 'TV nova'], ['🛋️', 'Sofá'], ['🎧', 'Fone bom'], ['🪴', 'Plantas para a sala']].map(([e, n]) => `<button class="qchip" data-wish-tpl="${esc(n)}|${e}">${e} ${esc(n)}</button>`).join('')}</div>`}
    ${bought.length ? `<button class="btn btn-ghost btn-sm w-more" data-wish-bought>${showBought ? 'Esconder' : 'Ver'} comprados (${bought.length})</button>${showBought ? `<div class="wishes">${bought.map(wishCard).join('')}</div>` : ''}` : ''}
  </div>`;
}

function openWishForm(w = null, preset = {}) {
  const d = w || { name: preset.name || '', emoji: preset.emoji || '🎁', priceCents: null, url: '', priority: 2 };
  let emoji = d.emoji || '🎁';
  const { root, close } = modal({
    title: w ? 'Editar desejo' : '🛍️ Novo desejo',
    size: 'sm',
    body: `<div class="field"><label for="wf-name">${we('O que vocês querem?', 'O que você quer?')}</label><input class="input" id="wf-name" maxlength="60" value="${esc(d.name)}" placeholder="Ex.: Air fryer, viagem curta, fone…"></div>
      <div class="field"><label for="wf-price">Preço aproximado <span class="opt">(opcional)</span></label><div class="money-input"><span>R$</span><input class="input num" id="wf-price" inputmode="decimal" placeholder="0,00" value="${d.priceCents ? centsToInput(d.priceCents) : ''}"></div></div>
      <div class="field"><label for="wf-url">Link <span class="opt">(opcional)</span></label><input class="input" id="wf-url" type="url" inputmode="url" maxlength="300" value="${esc(d.url || '')}" placeholder="https://…"></div>
      <div class="field"><span class="label">Prioridade</span><div class="seg" role="radiogroup" aria-label="Prioridade">${[3, 2, 1].map((p) => `<input type="radio" id="wf-p${p}" name="wprio" value="${p}" ${d.priority === p ? 'checked' : ''}><label for="wf-p${p}">${PRIO[p][0]} ${PRIO[p][1]}</label>`).join('')}</div></div>
      <div class="field"><span class="label">Ícone</span><div class="emoji-pick">${EMOJIS.map((e) => `<button type="button" data-wemoji="${e}" class="${e === emoji ? 'on' : ''}">${e}</button>`).join('')}</div></div>
      <p class="hint" id="wf-err" style="color:var(--bad);font-weight:700"></p>`,
    foot: `${w ? '<button class="btn btn-danger" data-wdel>Excluir</button>' : ''}<button class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-primary" data-wsave>${w ? 'Salvar' : 'Adicionar'}</button>`,
  });
  root.addEventListener('click', async (e) => {
    const em = e.target.closest('[data-wemoji]');
    if (em) { emoji = em.dataset.wemoji; root.querySelectorAll('[data-wemoji]').forEach((x) => x.classList.toggle('on', x === em)); return; }
    if (e.target.closest('[data-wdel]')) {
      if (!(await confirmDialog({ title: `Apagar “${w.name}”?`, message: we('Sai da lista de desejos dos dois.', 'Sai da sua lista de desejos.'), confirm: 'Apagar', danger: true, emoji: '🗑️' }))) return;
      try { await funApi(`/wishes/${w.id}`, 'DELETE'); close(); toast('Desejo apagado.', { emoji: '🗑️' }); } catch (err) { toastError(err); }
      return;
    }
    if (!e.target.closest('[data-wsave]')) return;
    const name = $('#wf-name', root).value.trim();
    const priceRaw = $('#wf-price', root).value.trim();
    const price = priceRaw ? parseMoney(priceRaw) : null;
    if (!name) { $('#wf-err', root).textContent = 'Dê um nome ao desejo.'; return; }
    if (priceRaw && !(price > 0)) { $('#wf-err', root).textContent = 'Preço inválido.'; return; }
    const body = { name, emoji, price: price || null, url: $('#wf-url', root).value.trim(), priority: Number(root.querySelector('input[name=wprio]:checked')?.value || 2) };
    try {
      await funApi(w ? `/wishes/${w.id}` : '/wishes', w ? 'PUT' : 'POST', body);
      close();
      toast(w ? 'Desejo atualizado.' : 'Desejo na lista! Agora é votar.', { emoji: '🛍️' });
    } catch (err) { $('#wf-err', root).textContent = err.message; }
  });
}

export function bindWishes(el) {
  el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-new-wish]')) return openWishForm();
    const tpl = e.target.closest('[data-wish-tpl]');
    if (tpl) { const [name, emoji] = tpl.dataset.wishTpl.split('|'); return openWishForm(null, { name, emoji }); }
    if (e.target.closest('[data-wish-bought]')) { showBought = !showBought; el.querySelector('.wishes-card').outerHTML = wishesSection(); return; }
    const card = e.target.closest('[data-wish]');
    if (!card) return;
    const w = wishes().find((x) => x.id === card.dataset.wish);
    if (!w) return;
    try {
      const vb = e.target.closest('[data-vote]');
      if (vb) {
        const v = vb.dataset.vote;
        await funApi(`/wishes/${w.id}`, 'PUT', { vote: w.votes?.[state.me.email] === v ? null : v });
        const nw = wishes().find((x) => x.id === w.id);
        if (isCouple() && nw && bothWant(nw) && !bothWant(w)) { confetti({ count: 50 }); toast('Os dois querem! Que tal juntar num cofrinho?', { emoji: '💞' }); }
        return;
      }
      if (e.target.closest('[data-wedit]')) return openWishForm(w);
      if (e.target.closest('[data-wjar]')) { await funApi(`/wishes/${w.id}/jar`, 'POST'); toast(`Cofrinho “${w.name}” criado! Os depósitos aparecem aqui.`, { emoji: '🫙' }); return; }
      if (e.target.closest('[data-wbought]')) {
        await funApi(`/wishes/${w.id}`, 'PUT', { bought: !w.boughtAt });
        if (!w.boughtAt) { confetti({ count: 80 }); toast(`${w.name} comprado! Não esqueçam de lançar o gasto.`, { emoji: '🛍️' }); }
      }
    } catch (err) { toastError(err); }
  });
}
