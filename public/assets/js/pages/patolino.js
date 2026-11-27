// 🦆 App do Patolino: o pato do casal, com brincadeiras e guarda-roupa completo.
import { mountPage } from '../shell.js';
import { state, funApi } from '../store.js';
import { esc } from '../fmt.js';
import { $, toast, toastError, confetti, sound } from '../ui.js';
import { petState } from '../fun.js';
import { duckSvg, DUCK_COLORS, ITEMS, SLOTS, PALETTE, isUnlocked, needLabel, countUnlocked } from '../pet.js';

const COLORABLE = {
  head: ['bone', 'laco', 'gorro', 'chapeu-festa', 'orelhas-gato', 'fone', 'chapeu-praia', 'capacete', 'mago', 'cartola'],
  face: ['mascara'], neck: ['gravata-borboleta', 'cachecol', 'gravata'], hand: ['balao'],
  body: ['camiseta', 'listrada', 'moletom', 'camisa-time', 'avental', 'capa', 'tutu'],
};
const MOOD_LABEL = { feliz: '😊 Feliz', radiante: '🤩 Radiante', festa: '🥳 Em festa', preocupado: '😟 Preocupado', triste: '🥺 Tristinho', sono: '😴 Com sono' };

let draft = null;       // visual em edição
let saved = null;       // último visual salvo (para saber se mudou)
let tab = 'head';
let busy = false;

const list = (slot) => (slot === 'color' ? Object.entries(DUCK_COLORS).map(([k, c]) => [k, c.label, c.need]) : ITEMS[slot]);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function nextUnlocks(ctx) {
  const out = [];
  for (const [k, c] of Object.entries(DUCK_COLORS)) if (!isUnlocked(c.need, ctx)) out.push({ label: c.label, need: c.need, slot: 'color', k });
  for (const [slot, items] of Object.entries(ITEMS)) for (const [k, label, need] of items) if (!isUnlocked(need, ctx)) out.push({ label, need, slot, k });
  return out.sort((a, b) => (a.need.lvl || 99) - (b.need.lvl || 99)).slice(0, 6);
}

function render(el) {
  const p = petState(state);
  if (!draft || (same(draft, saved) && !same(saved, p.outfit))) { draft = { ...p.outfit }; saved = { ...p.outfit }; }
  const ctx = p.ctx;
  const cnt = countUnlocked(ctx);
  const lv = p.level;
  const dirty = !same(draft, saved);
  const next = nextUnlocks(ctx);
  el.innerHTML = `
  <div class="pato-app">
    <section class="pato-hero mood-${p.mood}">
      <div class="pato-stage" data-poke role="button" tabindex="0" aria-label="Fazer carinho no ${esc(p.name)}">
        <div class="pato-duck" id="pato-duck">${duckSvg(p.mood, draft, { size: 260 })}</div>
        <div class="pato-fx" id="pato-fx" aria-hidden="true"></div>
      </div>
      <div class="pato-info">
        <div class="pato-name-row">
          <input class="pato-name" id="pato-name" maxlength="20" value="${esc(p.name)}" aria-label="Nome do pato">
          <span class="tag">${MOOD_LABEL[p.mood] || ''}</span>
        </div>
        <div class="pet-bubble">${esc(p.msg)}</div>
        <div class="pato-level">
          <div><b>Nível ${lv.n}</b> · ${esc(lv.emoji)} ${esc(lv.name)}</div>
          <div class="pet-xp"><i style="width:${Math.round(lv.ratio * 100)}%"></i></div>
          <small class="muted">${lv.next ? `${lv.toNext} pts para o nível ${lv.n + 1}` : 'Nível máximo! 💎'} · cresce com os pontos do casal</small>
        </div>
        <div class="pato-actions">
          <button class="pa-btn" data-act="carinho"><span>🤲</span>Carinho</button>
          <button class="pa-btn" data-act="pao"><span>🍞</span>Pãozinho</button>
          <button class="pa-btn" data-act="dancar"><span>🎶</span>Dançar</button>
          <button class="pa-btn" data-act="banho"><span>🫧</span>Banho</button>
        </div>
        <div class="pato-stats">
          <div><b>${cnt.open}</b><span>de ${cnt.total} peças</span></div>
          <div><b>${p.couplePts}</b><span>pontos do casal</span></div>
          <div><b>${ctx.achievements.size}</b><span>medalhas suas</span></div>
        </div>
      </div>
    </section>

    <section class="card pato-ward">
      <div class="card-head"><div><h3>👗 Guarda-roupa</h3><p class="small muted">Toque numa peça para experimentar. Nada muda até salvar.</p></div>
        <button class="btn btn-soft btn-sm" data-random>🎲 Aleatório</button></div>
      <div class="pw-tabs" role="tablist">${SLOTS.map(([k, e, l]) => `<button type="button" role="tab" aria-selected="${k === tab}" data-tab="${k}" class="${k === tab ? 'on' : ''}"><span>${e}</span>${l}</button>`).join('')}</div>
      <div id="pw-colors">${colorsHtml()}</div>
      <div class="pw-grid">${list(tab).map(([k, label, need]) => {
        const open = isUnlocked(need, ctx);
        return `<button type="button" class="pw-item ${draft[tab] === k ? 'on' : ''} ${open ? '' : 'locked'}" data-item="${k}" ${open ? '' : 'disabled'}>
          <span class="pw-art">${duckSvg('feliz', { ...draft, [tab]: k }, { size: 72 })}${open ? '' : '<i>🔒</i>'}</span>
          <b>${esc(label)}</b>${open ? '' : `<em>${esc(needLabel(need))}</em>`}</button>`;
      }).join('')}</div>
    </section>

    ${next.length ? `<section class="card pato-next">
      <div class="card-head"><h3>🔒 Próximas peças</h3><span class="tag">${cnt.total - cnt.open} bloqueadas</span></div>
      <div class="pn-list">${next.map((n) => `<div class="pn-item"><span class="pn-art">${duckSvg('feliz', { ...draft, [n.slot]: n.k }, { size: 56 })}</span><div><b>${esc(n.label)}</b><small>${n.need.lvl ? `Nível ${n.need.lvl}${lv.n < n.need.lvl ? ` · faltam ${n.need.lvl - lv.n} nível(is)` : ''}` : `Ganhe a ${esc(n.need.label)}`}</small></div></div>`).join('')}</div>
    </section>` : ''}
  </div>
  <div class="pato-savebar ${dirty ? 'show' : ''}" role="region" aria-label="Salvar visual">
    <span>✨ Visual novo, ainda não salvo</span>
    <div><button class="btn btn-soft btn-sm" data-undo>Desfazer</button><button class="btn btn-lime btn-sm" data-save>Salvar visual</button></div>
  </div>`;
}

function colorsHtml() {
  const colorable = COLORABLE[tab]?.includes(draft[tab]);
  if (!colorable) return '';
  const key = tab === 'body' ? 'clothes' : 'acc';
  return `<div class="w-swatches"><span>${tab === 'body' ? 'Cor da roupa' : 'Cor do acessório'}</span>${PALETTE.map((c) => `<button type="button" class="sw ${draft[key] === c ? 'on' : ''}" data-color="${key}|${c}" style="background:${c}" aria-label="Cor ${c}"></button>`).join('')}</div>`;
}

/** Atualiza só o que muda (sem redesenhar a página e perder a rolagem). */
function refresh(el) {
  const p = petState(state);
  $('#pato-duck', el).innerHTML = duckSvg(p.mood, draft, { size: 260 });
  const ctx = p.ctx;
  el.querySelectorAll('.pw-item').forEach((b) => {
    const k = b.dataset.item;
    b.classList.toggle('on', draft[tab] === k);
    b.querySelector('.pw-art').innerHTML = duckSvg('feliz', { ...draft, [tab]: k }, { size: 72 }) + (isUnlocked(list(tab).find((x) => x[0] === k)[2], ctx) ? '' : '<i>🔒</i>');
  });
  $('#pw-colors', el).innerHTML = colorsHtml();
  el.querySelector('.pato-savebar').classList.toggle('show', !same(draft, saved));
}

function fx(el, kind) {
  const stage = el.querySelector('.pato-stage');
  const box = $('#pato-fx', el);
  stage.classList.remove('poke', 'dance', 'eat', 'bath');
  void stage.offsetWidth;
  const spawn = (txt, n, cls) => {
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.className = `fx ${cls}`;
      s.textContent = Array.isArray(txt) ? txt[i % txt.length] : txt;
      s.style.left = `${15 + Math.random() * 70}%`;
      s.style.animationDelay = `${i * 90}ms`;
      box.appendChild(s);
      setTimeout(() => s.remove(), 1800 + i * 90);
    }
  };
  if (kind === 'carinho') { stage.classList.add('poke'); spawn(['💛', '💚', '🩷', '✨'], 6, 'up'); sound('quack'); }
  if (kind === 'pao') { stage.classList.add('eat'); spawn('🍞', 4, 'down'); setTimeout(() => sound('pop'), 500); setTimeout(() => sound('quack'), 900); }
  if (kind === 'dancar') { stage.classList.add('dance'); spawn(['🎵', '🎶', '✨'], 8, 'up'); sound('tada'); }
  if (kind === 'banho') { stage.classList.add('bath'); spawn(['🫧', '🫧', '💧'], 10, 'up bubble'); sound('swoosh'); }
  navigator.vibrate?.(10);
}

mountPage({
  page: 'patolino',
  title: 'Patolino',
  sub: () => 'O pato de estimação do casal',
  render(el) {
    if (busy) return;
    render(el);
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('click', async (e) => {
      if (e.target.closest('[data-poke]')) return fx(el, 'carinho');
      const a = e.target.closest('[data-act]');
      if (a) return fx(el, a.dataset.act);
      const t = e.target.closest('[data-tab]');
      if (t) { tab = t.dataset.tab; render(el); el.querySelector('.pw-tabs [aria-selected="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); return; }
      const it = e.target.closest('[data-item]');
      if (it && !it.disabled) { draft[tab] = it.dataset.item; refresh(el); sound('pop'); el.querySelector('.pato-stage').classList.remove('poke'); void el.offsetWidth; el.querySelector('.pato-stage').classList.add('poke'); return; }
      const sw = e.target.closest('[data-color]');
      if (sw) { const [k, c] = sw.dataset.color.split('|'); draft[k] = c; refresh(el); return; }
      if (e.target.closest('[data-random]')) {
        const ctx = petState(state).ctx;
        for (const [slot] of SLOTS) {
          const opts = list(slot).filter(([, , need]) => isUnlocked(need, ctx));
          draft[slot] = opts[Math.floor(Math.random() * opts.length)][0];
        }
        draft.clothes = PALETTE[Math.floor(Math.random() * PALETTE.length)];
        draft.acc = PALETTE[Math.floor(Math.random() * PALETTE.length)];
        render(el); fx(el, 'dancar');
        return;
      }
      if (e.target.closest('[data-undo]')) { draft = { ...saved }; refresh(el); return; }
      if (e.target.closest('[data-save]')) {
        try {
          busy = true;
          await funApi('/pet', 'PUT', { name: $('#pato-name', el).value.trim() || 'Patolino', outfit: draft });
          saved = { ...draft };
          busy = false;
          render(el);
          confetti({ count: 60 }); sound('quack');
          toast('Visual novo salvo! O Patolino amou 🦆', { emoji: '✨' });
        } catch (err) { busy = false; toastError(err); }
      }
    });
    el.addEventListener('change', async (e) => {
      if (e.target.id !== 'pato-name') return;
      const name = e.target.value.trim() || 'Patolino';
      try { busy = true; await funApi('/pet', 'PUT', { name }); busy = false; toast(`Agora ele se chama ${name}! 🦆`, { emoji: '✏️' }); } catch (err) { busy = false; toastError(err); }
    });
    el.addEventListener('keydown', (e) => {
      if (e.target.id === 'pato-name' && e.key === 'Enter') e.target.blur();
      if (e.target.closest?.('[data-poke]') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); fx(el, 'carinho'); }
    });
  },
});
