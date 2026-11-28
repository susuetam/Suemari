// Espiar uma surpresa: arrasta a barra até o fim, quem lançou digita a senha
// e o lançamento aparece por alguns segundos, só neste aparelho e só desta vez.
import { state } from './store.js';
import { api } from './api.js';
import { esc } from './fmt.js';
import { modal, sound, confetti } from './ui.js';
import { avatarHtml } from './avatars.js';
import { gi } from './glyphs.js';

const SHOW_FOR = 20; // segundos com o segredo à mostra

/** Barra "arraste para espiar" usada dentro da linha da surpresa. */
export function peekSlider(tx) {
  const by = state.users.find((u) => u.email === tx.createdBy);
  return `<div class="peek" data-peek="${esc(tx.id)}">
    <div class="peek-track" role="slider" aria-label="Arraste para espiar a surpresa de ${esc(by?.name || '')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
      <span class="peek-fill"></span>
      <span class="peek-text">Arraste para espiar <i>›››</i></span>
      <span class="peek-knob">${gi('lock')}</span>
    </div>
  </div>`;
}

let renderRow = null;
/** txrow.js informa como desenhar uma linha (evita importação circular). */
export function setRowRenderer(fn) { renderRow = fn; }

// ---------- arrastar ----------
let drag = null;
function setPos(track, x) {
  const knob = track.querySelector('.peek-knob');
  const max = track.clientWidth - knob.offsetWidth - 8;
  const p = Math.max(0, Math.min(max, x));
  knob.style.transform = `translateX(${p}px)`;
  track.querySelector('.peek-fill').style.width = `${p + knob.offsetWidth / 2 + 4}px`;
  track.style.setProperty('--peek-p', (p / max).toFixed(3));
  track.setAttribute('aria-valuenow', String(Math.round((p / max) * 100)));
  return p / max;
}
function reset(track) {
  track.classList.add('back');
  setPos(track, 0);
  setTimeout(() => track.classList.remove('back'), 320);
}

document.addEventListener('pointerdown', (e) => {
  const knob = e.target.closest('.peek-knob');
  if (!knob) return;
  const track = knob.closest('.peek-track');
  e.preventDefault();
  knob.setPointerCapture?.(e.pointerId);
  const start = e.clientX - (new DOMMatrix(getComputedStyle(knob).transform).m41 || 0);
  drag = { track, start, id: e.pointerId };
  track.classList.add('dragging');
});
document.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const r = setPos(drag.track, e.clientX - drag.start);
  if (r > 0.98 && !drag.done) { drag.done = true; navigator.vibrate?.(15); }
});
const end = (e) => {
  if (!drag || (e.pointerId != null && e.pointerId !== drag.id)) return;
  const { track } = drag;
  const knob = track.querySelector('.peek-knob');
  const max = track.clientWidth - knob.offsetWidth - 8;
  const ratio = (new DOMMatrix(getComputedStyle(knob).transform).m41 || 0) / max;
  track.classList.remove('dragging');
  drag = null;
  if (ratio > 0.86) { setPos(track, max); askPassword(track.closest('[data-peek]').dataset.peek, track); }
  else reset(track);
};
document.addEventListener('pointerup', end);
document.addEventListener('pointercancel', end);
// teclado: Enter ou → no controle abre direto
document.addEventListener('keydown', (e) => {
  const track = e.target.closest?.('.peek-track');
  if (!track || !['Enter', ' ', 'ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  setPos(track, 9999);
  askPassword(track.closest('[data-peek]').dataset.peek, track);
});

// ---------- senha ----------
function askPassword(id, track) {
  const masked = state.transactions.find((t) => t.id === id);
  const by = state.users.find((u) => u.email === masked?.createdBy);
  let ok = false;
  const m = modal({
    title: 'Abrir a surpresa',
    size: 'sm',
    body: `<div class="peek-ask">
        <div class="peek-who"><span class="avatar ${by?.color || ''}">${by ? avatarHtml(by.avatar) : ''}</span>
          <p>Só <b>${esc(by?.name || 'quem lançou')}</b> pode abrir. Passe o aparelho e peça para digitar a senha de entrar no Suemari.</p></div>
        <form class="peek-form" autocomplete="off">
          <label class="label" for="peek-pass">Senha de ${esc(by?.name || 'quem lançou')}</label>
          <input class="input" id="peek-pass" type="password" autocomplete="off" required autofocus>
          <p class="form-error" role="alert"></p>
          <button class="btn btn-lime btn-block" type="submit">${gi('lock-key')} Mostrar por ${SHOW_FOR} segundos</button>
        </form>
        <p class="small muted">Só aparece aqui e agora. Ao recarregar a página, volta a ser segredo.</p>
      </div>`,
    onMount(root, close) {
      root.querySelector('form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = root.querySelector('button[type=submit]');
        const err = root.querySelector('.form-error');
        btn.disabled = true; err.textContent = '';
        try {
          const r = await api(`/api/transactions/${encodeURIComponent(id)}/peek`, { method: 'POST', body: { password: root.querySelector('#peek-pass').value } });
          ok = true;
          close();
          reveal(id, r.transaction);
        } catch (ex) {
          err.textContent = ex.message;
          btn.disabled = false;
          const inp = root.querySelector('#peek-pass');
          inp.value = ''; inp.focus();
          root.querySelector('.peek-form').animate([{ transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(0)' }], { duration: 320 });
        }
      });
    },
  });
  // fechou sem senha: a barra volta
  const obs = new MutationObserver(() => { if (!m.root.isConnected) { obs.disconnect(); if (!ok && track.isConnected) reset(track); } });
  obs.observe(document.body, { childList: true });
}

// ---------- revelar ----------
function reveal(id, tx) {
  const rows = document.querySelectorAll(`.surprise-row[data-tx="${CSS.escape(id)}"]`);
  sound('tada');
  rows.forEach((row) => {
    const original = row.outerHTML;
    const box = document.createElement('div');
    box.className = 'peek-reveal';
    box.innerHTML = `<div class="peek-ribbon">${gi('gift')}<b>Surpresa aberta</b><span class="peek-count" aria-live="polite">${SHOW_FOR}s</span><button type="button" class="btn btn-soft btn-sm" data-peek-hide>Esconder</button></div>
      ${renderRow ? renderRow({ ...tx, masked: false }, null, { actions: false }) : `<div class="tx"><b>${esc(tx.name)}</b></div>`}
      <div class="peek-timer"><i style="animation-duration:${SHOW_FOR}s"></i></div>`;
    row.replaceWith(box);
        confetti({ count: 50 });
    let left = SHOW_FOR;
    const count = box.querySelector('.peek-count');
    const hide = () => {
      clearInterval(t);
      if (!box.isConnected) return;
      const tpl = document.createElement('template');
      tpl.innerHTML = original;
      box.replaceWith(tpl.content.firstElementChild);
    };
    const t = setInterval(() => { left -= 1; count.textContent = `${left}s`; if (left <= 0) hide(); }, 1000);
    box.querySelector('[data-peek-hide]').addEventListener('click', hide);
  });
}
