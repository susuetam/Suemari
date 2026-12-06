// Cofrinhos de sonho e desafios da semana (página Metas).
import { state, userBy, funApi, we, requestDreamObject } from './store.js';
import { esc, money, parseMoney, centsToInput, dateLabel, addDays } from './fmt.js';
import { $, modal, toast, toastError, confetti, sound, pointsPop, confirmDialog } from './ui.js';
import { avatarHtml } from './avatars.js';
import { challenges, weekStart } from './fun.js';
import { ICON } from './icons.js';
import { api } from './api.js';
import { simulateYield, DEMO_CDI_PCT } from './yield.js';

const av = (email) => { const u = userBy(email); return u ? `<span class="avatar ${u.color}">${avatarHtml(u.avatar)}</span>` : ''; };
const saved = (j) => j.deposits.reduce((s, d) => s + d.amountCents, 0);
const JAR_EMOJIS = ['✈️', '🏖️', '🏠', '🛋️', '🚗', '💍', '🎮', '📱', '🐶', '🎓', '🏔️', '🎁', '💻', '🛟', '👶', '✨'];
const JAR_COLORS = ['#c6f432', '#4cc9f0', '#ff6fae', '#ffb703', '#9b5de5', '#06d6a0'];
let openJar = null;

// Rendimento simulado: taxa anual do CDI (buscada uma vez por visita; no demo é fixa)
let cdiPct = null; // número = pronto, null = ainda não sabe
let cdiState = 'idle'; // idle | loading | ok | fail
function loadCdi() {
  if (cdiState !== 'idle') return;
  if (state.demo) { cdiPct = DEMO_CDI_PCT; cdiState = 'ok'; return; }
  cdiState = 'loading';
  api('/api/cdi').then((r) => {
    cdiPct = Number(r.annualPct) > 0 ? Number(r.annualPct) : null;
    cdiState = cdiPct ? 'ok' : 'fail';
  }).catch(() => { cdiState = 'fail'; }).finally(() => {
    const card = document.querySelector('.jars-card');
    if (card) card.outerHTML = jarsSection();
  });
}
const yieldCfg = () => state.fun?.yield || { enabled: true, cdiPercent: 100 };
// linha "Renderia R$ X": só com a chave ligada, depósitos e taxa conhecida (enquanto busca, reserva o espaço)
function yieldLine(j) {
  const y = yieldCfg();
  if (!y.enabled || !j.deposits.length || cdiState === 'fail') return '';
  if (cdiState !== 'ok') return '<span class="tiny muted jar-yield" aria-hidden="true">&nbsp;</span>';
  const cents = simulateYield(j.deposits, cdiPct * (y.cdiPercent / 100), state.today);
  return `<span class="tiny muted jar-yield">Renderia ${money(cents)} até hoje (simulação)</span>`;
}

// ---------------------------------------------------------------------------
// 🫙 Cofrinhos
// ---------------------------------------------------------------------------
function jarSvg(ratio, color) {
  const lvl = Math.max(0, Math.min(1, ratio));
  const y = 112 - lvl * 86;
  return `<svg class="jar-svg" viewBox="0 0 100 120" aria-hidden="true">
    <defs><clipPath id="jc-${color.slice(1)}-${Math.round(lvl * 100)}"><path d="M22 26h56v4q10 6 10 20v52q0 12-12 12H24q-12 0-12-12V50q0-14 10-20z"/></clipPath></defs>
    <g clip-path="url(#jc-${color.slice(1)}-${Math.round(lvl * 100)})">
      <rect x="0" y="0" width="100" height="120" fill="var(--jar-bg)"/>
      <g class="jar-liquid" style="--fill:${y}px">
        <path d="M-40 ${y} q12 -6 25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 V130 H-40z" fill="${color}" class="jar-wave"/>
        <path d="M-40 ${y + 3} q12 -5 25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 V130 H-40z" fill="${color}" opacity=".55" class="jar-wave w2"/>
      </g>
      ${lvl > 0.05 ? '<g class="jar-coins" fill="#ffd60a" stroke="#e0a800" stroke-width="1.5"><ellipse cx="38" cy="104" rx="8" ry="3.5"/><ellipse cx="58" cy="106" rx="8" ry="3.5"/><ellipse cx="48" cy="100" rx="8" ry="3.5"/></g>' : ''}
    </g>
    <path d="M22 26h56v4q10 6 10 20v52q0 12-12 12H24q-12 0-12-12V50q0-14 10-20z" fill="none" stroke="var(--jar-line)" stroke-width="3"/>
    <rect x="18" y="14" width="64" height="14" rx="5" fill="var(--jar-lid)"/>
    <path d="M24 46v40" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".45"/>
  </svg>`;
}

export function jarsSection() {
  const jars = state.fun?.jars || [];
  if (yieldCfg().enabled && jars.some((j) => j.deposits.length)) loadCdi();
  const total = jars.reduce((s, j) => s + saved(j), 0);
  return `<div class="card jars-card" style="margin-bottom:1.1rem">
    <div class="card-head"><div><h3>🫙 Cofrinhos de sonho</h3><p class="small muted">${jars.length ? `${money(total)} guardados para ${jars.length} sonho${jars.length > 1 ? 's' : ''}` : 'Juntem dinheiro para os sonhos do casal, um depósito de cada vez.'}</p></div>
      <button class="btn btn-lime btn-sm" data-new-jar>＋ Novo sonho</button></div>
    ${jars.length ? `<div class="jars">${jars.map(jarCard).join('')}</div>` : `<div class="jars-empty">
      <div class="je-art">${jarSvg(0.35, '#c6f432')}</div>
      <div><b>${we('Qual é o sonho de vocês?', 'Qual é o seu sonho?')}</b><p class="small muted">Viagem, sofá novo, casamento, reserva de emergência… cada cofrinho tem foto, meta e enche com cada depósito.</p>
      <div class="row" style="flex-wrap:wrap;gap:.4rem;margin-top:.6rem">${[['✈️', 'Viagem dos sonhos', 5000], ['🛋️', 'Sofá novo', 3000], ['🛟', 'Reserva de emergência', 10000]].map(([e, n, v]) => `<button class="qchip" data-jar-tpl="${esc(n)}|${e}|${v}">${e} ${esc(n)}</button>`).join('')}</div></div></div>`}
    ${yieldCfg().enabled && cdiState !== 'fail' && jars.some((j) => j.deposits.length) ? '<p class="tiny muted jars-yield-note">Simulação com CDI de hoje, sem imposto, não é promessa.</p>' : ''}
  </div>`;
}

function jarCard(j) {
  const s = saved(j);
  const ratio = j.targetCents ? s / j.targetCents : 0;
  const done = !!j.doneAt;
  const isOpen = openJar === j.id;
  return `<div class="jar ${done ? 'done' : ''}" data-jar="${j.id}" style="--jar-color:${j.color}">
    <div class="jar-top" ${j.photo ? `style="background-image:url('${j.photo}')"` : ''}>
      ${j.photo ? '' : `<span class="jar-emoji">${esc(j.emoji)}</span>`}
      ${done ? '<span class="jar-done">🌈 Realizado!</span>' : ''}
      <button class="jar-menu icon-btn" data-edit-jar="${j.id}" aria-label="Editar cofrinho">${ICON.edit}</button>
    </div>
    <div class="jar-body">
      <div class="jar-art">${jarSvg(ratio, j.color)}<b class="jar-pct">${Math.min(999, Math.round(ratio * 100))}%</b></div>
      <div class="jar-info">
        <h4>${j.photo ? `${esc(j.emoji)} ` : ''}${esc(j.name)}</h4>
        <div class="jar-amt"><b class="num">${money(s)}</b><span class="muted small">de ${money(j.targetCents)}</span></div>
        <span class="tiny muted">${done ? `Realizado em ${esc(dateLabel(j.doneAt))} 🎉` : `Faltam ${money(Math.max(0, j.targetCents - s))}`}</span>
        ${yieldLine(j)}
        <div class="jar-actions">
          <button class="btn btn-lime btn-sm" data-deposit="${j.id}">🪙 Guardar</button>
          <button class="btn btn-soft btn-sm" data-withdraw="${j.id}" ${s > 0 ? '' : 'disabled'}>Tirar</button>
          <button class="btn btn-ghost btn-sm" data-toggle-jar="${j.id}">${isOpen ? 'Fechar' : `Histórico (${j.deposits.length})`}</button>
        </div>
      </div>
    </div>
    ${isOpen ? `<div class="jar-hist">${j.deposits.length ? [...j.deposits].reverse().map((d) => `<div class="jh-row">${av(d.by)}<span>${esc(dateLabel(d.date))}${d.note ? ` · ${esc(d.note)}` : ''}</span><b class="num ${d.amountCents < 0 ? 'neg' : ''}">${d.amountCents < 0 ? '−' : '+'}${money(Math.abs(d.amountCents))}</b><button class="adv-del" data-del-dep="${j.id}|${d.id}" aria-label="Apagar">${ICON.close}</button></div>`).join('') : '<p class="tiny muted">Nenhum depósito ainda.</p>'}</div>` : ''}
  </div>`;
}

async function resizePhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const max = 640;
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    let q = 0.78;
    let out = c.toDataURL('image/jpeg', q);
    while (out.length > 150_000 && q > 0.35) { q -= 0.1; out = c.toDataURL('image/jpeg', q); }
    return out;
  } finally { URL.revokeObjectURL(url); }
}

function openJarForm(jar = null, preset = {}) {
  const j = jar || { name: preset.name || '', emoji: preset.emoji || '✨', targetCents: preset.target ? preset.target * 100 : 0, color: JAR_COLORS[(state.fun?.jars?.length || 0) % JAR_COLORS.length], photo: null };
  let emoji = j.emoji;
  let color = j.color;
  let photo = j.photo;
  const { root, close } = modal({
    title: jar ? '✏️ Editar sonho' : '🫙 Novo cofrinho de sonho',
    size: 'sm',
    body: `<div class="jf-photo" id="jf-photo" ${photo ? `style="background-image:url('${photo}')"` : ''}>
        <label class="btn btn-soft btn-sm" for="jf-file">📷 ${photo ? 'Trocar foto' : 'Colocar foto'}</label>
        <input type="file" id="jf-file" accept="image/*" hidden>
        ${photo ? '<button type="button" class="btn btn-ghost btn-sm" data-rm-photo>Tirar foto</button>' : ''}
      </div>
      <div class="field"><label for="jf-name">Qual é o sonho?</label><input class="input" id="jf-name" maxlength="40" value="${esc(j.name)}" placeholder="Ex.: Viagem para Gramado"></div>
      <div class="field"><label for="jf-target">Quanto precisa juntar?</label><div class="money-input"><span>R$</span><input class="input num" id="jf-target" inputmode="decimal" placeholder="0,00" value="${j.targetCents ? centsToInput(j.targetCents) : ''}"></div></div>
      <div class="field"><span class="label">Emoji</span><div class="emoji-pick">${JAR_EMOJIS.map((e) => `<button type="button" data-jemoji="${e}" class="${e === emoji ? 'on' : ''}">${e}</button>`).join('')}</div></div>
      <div class="field"><span class="label">Cor</span><div class="jf-colors">${JAR_COLORS.map((c) => `<button type="button" data-jcolor="${c}" class="${c === color ? 'on' : ''}" style="background:${c}" aria-label="Cor"></button>`).join('')}</div></div>
      <p class="hint" id="jf-err" style="color:var(--bad);font-weight:700"></p>`,
    foot: `${jar ? '<button class="btn btn-danger" data-del-jar>Excluir</button>' : ''}<button class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-primary" data-save-jar>${jar ? 'Salvar' : 'Criar cofrinho'}</button>`,
  });
  const paintPhoto = () => {
    const box = $('#jf-photo', root);
    box.style.backgroundImage = photo ? `url('${photo}')` : '';
    box.querySelector('label').textContent = photo ? '📷 Trocar foto' : '📷 Colocar foto';
  };
  root.addEventListener('click', async (e) => {
    const em = e.target.closest('[data-jemoji]');
    if (em) { emoji = em.dataset.jemoji; root.querySelectorAll('[data-jemoji]').forEach((x) => x.classList.toggle('on', x === em)); }
    const co = e.target.closest('[data-jcolor]');
    if (co) { color = co.dataset.jcolor; root.querySelectorAll('[data-jcolor]').forEach((x) => x.classList.toggle('on', x === co)); }
    if (e.target.closest('[data-rm-photo]')) { photo = null; e.target.remove(); paintPhoto(); }
    if (e.target.closest('[data-del-jar]')) {
      if (!(await confirmDialog({ title: `Excluir “${jar.name}”?`, message: 'O cofrinho e o histórico de depósitos somem (o dinheiro de verdade continua onde está 😄).', confirm: 'Excluir', danger: true, emoji: '🫙' }))) return;
      try { await funApi(`/jars/${jar.id}`, 'DELETE'); close(); toast('Cofrinho excluído.', { emoji: '🗑️' }); } catch (err) { toastError(err); }
    }
  });
  $('#jf-file', root).addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try { photo = await resizePhoto(file); paintPhoto(); } catch { $('#jf-err', root).textContent = 'Não consegui abrir essa foto.'; }
  });
  root.querySelector('[data-save-jar]').addEventListener('click', async () => {
    const name = $('#jf-name', root).value.trim();
    const target = parseMoney($('#jf-target', root).value);
    if (!name) { $('#jf-err', root).textContent = 'Dá um nome para o sonho.'; return; }
    if (!(target > 0)) { $('#jf-err', root).textContent = we('Quanto vocês precisam juntar?', 'Quanto você precisa juntar?'); return; }
    try {
      const body = { name, emoji, color, target: target / 100, photo };
      if (jar) await funApi(`/jars/${jar.id}`, 'PUT', body);
      else {
        const res = await funApi('/jars', 'POST', body);
        // o desenho do sonho (Casinha do Patolino) vem depois, sem travar a tela; se falhar, a casinha usa o presentinho
        if (res.jar?.id) requestDreamObject(res.jar.id).catch(() => {});
      }
      close();
      sound(jar ? 'pop' : 'tada');
      if (!jar) confetti({ count: 60 });
      toast(jar ? 'Sonho atualizado!' : `Cofrinho “${name}” criado! Bora encher 🫙`, { emoji });
    } catch (err) { $('#jf-err', root).textContent = err.message; }
  });
}

function openDeposit(jar, withdraw = false) {
  const s = saved(jar);
  const left = Math.max(0, jar.targetCents - s);
  const quick = withdraw ? [] : [5000, 10000, 20000, left].filter((x, i, a) => x > 0 && a.indexOf(x) === i);
  const { root, close } = modal({
    title: withdraw ? `Tirar do “${esc(jar.name)}”` : `🪙 Guardar no “${esc(jar.name)}”`,
    size: 'sm',
    body: `<div class="dep-art">${jarSvg(jar.targetCents ? s / jar.targetCents : 0, jar.color)}</div>
      <div class="field"><label for="dp-amount">${withdraw ? 'Quanto vai tirar?' : we('Quanto vocês guardaram?', 'Quanto você guardou?')}</label><div class="money-input"><span>R$</span><input class="input num" id="dp-amount" inputmode="decimal" placeholder="0,00"></div>
      ${quick.length ? `<div class="adv-quick">${quick.map((c) => `<button type="button" class="qchip" data-q="${c}">${c === left ? 'Completar' : money(c)}${c === left ? `<small>${money(c)}</small>` : ''}</button>`).join('')}</div>` : ''}</div>
      <div class="field"><label for="dp-note">Observação <span class="muted">(opcional)</span></label><input class="input" id="dp-note" maxlength="60" placeholder="${withdraw ? 'Ex.: imprevisto do carro' : 'Ex.: sobrou do mês, 13º…'}"></div>
      <p class="hint" id="dp-err" style="color:var(--bad);font-weight:700"></p>`,
    foot: `<button class="btn btn-soft" data-close>Cancelar</button><button class="btn ${withdraw ? 'btn-primary' : 'btn-lime'}" data-save-dep>${withdraw ? 'Tirar' : '🪙 Guardar'}</button>`,
  });
  root.addEventListener('click', (e) => {
    const q = e.target.closest('[data-q]');
    if (q) { $('#dp-amount', root).value = centsToInput(Number(q.dataset.q)); sound('pop'); }
  });
  const save = async () => {
    const c = parseMoney($('#dp-amount', root).value);
    if (!(c > 0)) { $('#dp-err', root).textContent = 'Informe o valor.'; return; }
    try {
      const res = await funApi(`/jars/${jar.id}/deposits`, 'POST', { amount: c / 100, note: $('#dp-note', root).value, kind: withdraw ? 'saque' : 'deposito' });
      close();
      if (withdraw) { toast(`${money(c)} saíram do cofrinho.`, { emoji: '🫙' }); return; }
      sound('coin');
      const card = document.querySelector(`[data-jar="${jar.id}"]`);
      if (card) {
        card.classList.add('just-filled');
        const coin = document.createElement('span');
        coin.className = 'coin-drop';
        coin.textContent = '🪙';
        card.querySelector('.jar-art')?.appendChild(coin);
        pointsPop('+3 pts', card.querySelector('.jar-art'));
      }
      if (res.justDone) celebrateDream(res.jar);
      else toast(`${money(c)} guardados! Faltam ${money(Math.max(0, res.jar.targetCents - saved(res.jar)))} para “${res.jar.name}”.`, { emoji: '🪙' });
    } catch (err) { $('#dp-err', root).textContent = err.message; }
  };
  root.querySelector('[data-save-dep]').addEventListener('click', save);
  $('#dp-amount', root).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
  setTimeout(() => $('#dp-amount', root).focus(), 60);
}

function celebrateDream(jar) {
  sound('tada');
  confetti({ count: 260 });
  setTimeout(() => confetti({ count: 160 }), 700);
  modal({
    title: '🌈 Sonho realizado!',
    size: 'sm',
    body: `<div class="dream-done" ${jar.photo ? `style="background-image:url('${jar.photo}')"` : ''}><span>${esc(jar.emoji)}</span></div>
      <h2 class="center" style="margin-top:.8rem">“${esc(jar.name)}”</h2>
      <p class="center muted">${we('Vocês juntaram', 'Você juntou')} <b>${money(saved(jar))}</b>. +30 pts${we(' para cada um', '')}! 🎉</p>`,
    foot: '<button class="btn btn-lime btn-block" data-close>Bora realizar! 🚀</button>',
  });
}

// ---------------------------------------------------------------------------
// 🏁 Desafios da semana
// ---------------------------------------------------------------------------
export function challengesSection() {
  const ws = weekStart(state.today);
  const list = challenges(state, ws);
  const we = addDays(ws, 6);
  const daysLeft = Math.max(0, Math.round((new Date(`${we}T12:00:00Z`) - new Date(`${state.today}T12:00:00Z`)) / 864e5));
  return `<div class="card ch-card" style="margin-bottom:1.1rem">
    <div class="card-head"><div><h3>🏁 Desafios da semana</h3><p class="small muted">${esc(dateLabel(ws))} a ${esc(dateLabel(we))} · ${daysLeft ? `${daysLeft} dia${daysLeft > 1 ? 's' : ''} restando` : 'último dia!'} · novos toda segunda</p></div></div>
    <div class="challenges">${list.map((c) => `<div class="challenge ${c.people.every((p) => p.done) ? 'all-done' : ''}">
      <div class="ch-top"><span class="ch-emoji">${c.emoji}</span><div><b>${esc(c.title)}</b><small>${esc(c.desc)}</small></div><span class="tag lime">+${c.pts} pts</span></div>
      ${c.people.map((p) => {
        const u = userBy(p.email);
        const me = p.email === state.me.email;
        const status = p.done ? '✅ feito!' : p.failed ? '💥 não rolou' : c.kind === 'evitar' ? `${p.value} dia${p.value === 1 ? '' : 's'} firme` : `${p.value}/${p.goal}`;
        return `<div class="ch-person ${p.done ? 'done' : ''} ${p.failed ? 'failed' : ''}">
          <span class="avatar ${u.color}">${avatarHtml(u.avatar)}</span>
          <div class="ch-bar"><i style="width:${p.failed ? 100 : Math.round((p.value / p.goal) * 100)}%"></i></div>
          <span class="ch-status">${status}</span>
          ${me && c.kind === 'manual' ? `<button class="btn btn-sm ${p.checkedToday ? 'btn-soft' : 'btn-lime'}" data-checkin="${c.key}" ${p.done && !p.checkedToday ? 'disabled' : ''}>${p.checkedToday ? '↩️ desfazer hoje' : '＋ Fiz hoje'}</button>` : ''}
        </div>`;
      }).join('')}
    </div>`).join('')}</div>
  </div>`;
}

export function bindDreams(el) {
  el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-new-jar]')) return openJarForm();
    const tpl = e.target.closest('[data-jar-tpl]');
    if (tpl) { const [name, emoji, target] = tpl.dataset.jarTpl.split('|'); return openJarForm(null, { name, emoji, target: Number(target) }); }
    const find = (id) => state.fun.jars.find((j) => j.id === id);
    const ed = e.target.closest('[data-edit-jar]');
    if (ed) return openJarForm(find(ed.dataset.editJar));
    const dep = e.target.closest('[data-deposit]');
    if (dep) return openDeposit(find(dep.dataset.deposit));
    const wd = e.target.closest('[data-withdraw]');
    if (wd) return openDeposit(find(wd.dataset.withdraw), true);
    const tg = e.target.closest('[data-toggle-jar]');
    if (tg) { openJar = openJar === tg.dataset.toggleJar ? null : tg.dataset.toggleJar; el.querySelector('.jars-card').outerHTML = jarsSection(); return; }
    const dd = e.target.closest('[data-del-dep]');
    if (dd) { const [jid, did] = dd.dataset.delDep.split('|'); try { await funApi(`/jars/${jid}/deposits/${did}`, 'DELETE'); } catch (err) { toastError(err); } return; }
    const ck = e.target.closest('[data-checkin]');
    if (ck) {
      const key = ck.dataset.checkin;
      const before = challenges(state).find((c) => c.key === key)?.people.find((p) => p.email === state.me.email);
      try {
        await funApi('/challenges/checkin', 'POST', { week: weekStart(state.today), key, undo: !!before?.checkedToday });
        const after = challenges(state).find((c) => c.key === key)?.people.find((p) => p.email === state.me.email);
        if (after?.done && !before?.done) {
          sound('tada'); confetti({ count: 120 });
          toast(`Desafio concluído! +${challenges(state).find((c) => c.key === key).pts} pts 🏁`, { emoji: '🏆' });
        } else if (!before?.checkedToday) sound('pop');
      } catch (err) { toastError(err); }
    }
  });
}
