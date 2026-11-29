// Primeiro acesso: escolher entre Solo e Casal (e, no Casal, convidar a outra pessoa).
import { api } from '../api.js';
import { confetti } from '../ui.js';
import { clearCache } from '../store.js';
import { esc } from '../fmt.js';
import { autoIconize } from '../glyphs.js';
import { shareInviteHtml, bindShareInvite } from '../invite.js';

autoIconize();
const $ = (s) => document.querySelector(s);
const card = $('#card');
let me = null;

function error(msg) {
  $('#err').textContent = msg || '';
  if (msg) card.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 280 });
}
function paint(html) {
  error('');
  card.innerHTML = html;
  card.querySelectorAll('.ob-anim').forEach((el, i) => el.style.setProperty('--i', i));
  card.querySelector('input:not([type=hidden])')?.focus();
}
async function busy(btn, fn) {
  btn.disabled = true;
  try { await fn(); } catch (e) { error(e.message); } finally { btn.disabled = false; }
}
function goApp() {
  clearCache();
  document.body.classList.add('success');
  confetti({ count: 80 });
  setTimeout(() => (location.href = '/app/painel'), 600);
}

function stepChoose() {
  paint(`
    <div class="dots" aria-hidden="true"><i class="on"></i><i></i></div>
    <div class="step">
      <small class="ob-kicker">Oi, ${esc(me.name)}!</small>
      <h2 class="ob-title">Como você vai usar o Suemari?</h2>
      <p class="muted">Dá para mudar depois em Ajustes.</p>
      <div class="mode-pick" role="radiogroup" aria-label="Modo de uso">
        <button type="button" class="mode-opt ob-anim" data-mode="solo" role="radio" aria-checked="false">
          <span class="mo-ico" aria-hidden="true">🙋</span>
          <span class="mo-text"><b>Solo</b><small>Só eu. Meus gastos, cartões, contas e metas, do meu jeito.</small></span>
          <span class="arrow" aria-hidden="true">→</span>
        </button>
        <button type="button" class="mode-opt ob-anim" data-mode="casal" role="radio" aria-checked="false">
          <span class="mo-ico" aria-hidden="true">💞</span>
          <span class="mo-text"><b>Casal</b><small>Eu e mais uma pessoa. Contas divididas, mural, placar e surpresas.</small></span>
          <span class="arrow" aria-hidden="true">→</span>
        </button>
      </div>
    </div>`);
}

function stepPartner() {
  paint(`
    <div class="dots" aria-hidden="true"><i class="on"></i><i class="on"></i></div>
    <div class="step">
      <button class="link-back" type="button" data-back>← voltar</button>
      <small class="ob-kicker">Modo Casal</small>
      <h2 class="ob-title">Quem vai dividir com você?</h2>
      <p class="muted">Coloque o e-mail da outra pessoa. Ela recebe um link para entrar direto no seu espaço, sem precisar de código de acesso.</p>
      <form class="form" id="f-partner" novalidate>
        <div class="field">
          <label for="partner">E-mail da outra pessoa</label>
          <div class="input-wrap"><span class="ico" aria-hidden="true">✉️</span>
            <input class="input" id="partner" type="email" inputmode="email" autocomplete="off" placeholder="pessoa@gmail.com" required>
          </div>
          <span class="hint">O convite vale por 7 dias e só funciona para esse e-mail.</span>
        </div>
        <button class="btn btn-lime btn-lg btn-block go" type="submit"><span>Gerar convite</span><span class="arrow" aria-hidden="true">→</span></button>
        <button class="link-back center-link" type="button" data-later>Convidar depois</button>
      </form>
    </div>`);
}

function stepInvite(inv) {
  paint(`
    <div class="dots" aria-hidden="true"><i class="on"></i><i class="on"></i></div>
    <div class="step">
      <small class="ob-kicker">Convite pronto</small>
      <h2 class="ob-title">Agora é com ${esc(inv.email.split('@')[0])}</h2>
      ${shareInviteHtml(inv, me.name)}
      <p class="muted small">Enquanto a pessoa não entra, você já pode usar o app normalmente. Quando ela aceitar, os dados passam a ser dos dois.</p>
      <button class="btn btn-lime btn-lg btn-block go" type="button" data-go><span>Ir para o app</span><span class="arrow" aria-hidden="true">→</span></button>
    </div>`);
  bindShareInvite(card);
}

card.addEventListener('click', async (e) => {
  const opt = e.target.closest('[data-mode]');
  if (opt) {
    if (opt.dataset.mode === 'casal') return stepPartner();
    return busy(opt, async () => { await api('/api/space/mode', { method: 'POST', body: { mode: 'solo' } }); goApp(); });
  }
  if (e.target.closest('[data-back]')) return stepChoose();
  if (e.target.closest('[data-go]')) return goApp();
  const later = e.target.closest('[data-later]');
  if (later) return busy(later, async () => { await api('/api/space/mode', { method: 'POST', body: { mode: 'casal' } }); goApp(); });
});
card.addEventListener('submit', (e) => {
  if (e.target.id !== 'f-partner') return;
  e.preventDefault();
  const btn = e.target.querySelector('[type=submit]');
  busy(btn, async () => {
    const partnerEmail = $('#partner').value.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(partnerEmail)) return error('Digite um e-mail válido.');
    const r = await api('/api/space/mode', { method: 'POST', body: { mode: 'casal', partnerEmail } });
    stepInvite(r.invite);
  });
});
document.addEventListener('click', async (e) => {
  if (!e.target.closest('[data-logout]')) return;
  await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
  clearCache();
  location.href = '/login';
});

(async () => {
  try {
    const [m, s] = await Promise.all([api('/api/me'), api('/api/space')]);
    me = m.me;
    if (s.space.couple) return (location.href = '/app/painel');
    stepChoose();
  } catch (e) {
    if (e.status === 401) location.href = '/login';
    else error(e.message);
  }
})();
