import { api } from '../api.js';
import { confetti } from '../ui.js';
import { clearCache } from '../store.js';
import { autoIconize } from '../glyphs.js';
autoIconize();
import { avatarHtml } from '../avatars.js';

const $ = (s) => document.querySelector(s);
const steps = ['step-email', 'step-login', 'step-setup'];
let email = '';

function show(id) {
  steps.forEach((s) => $(`#${s}`).classList.toggle('hidden', s !== id));
  $('.auth-card').dataset.step = id === 'step-email' ? '1' : '2';
  $('#err').textContent = '';
  document.querySelectorAll('input[name=email][type=email].hidden').forEach((i) => (i.value = email));
  setTimeout(() => $(`#${id} input:not(.hidden)`)?.focus(), 30);
}
function error(msg) {
  $('#err').textContent = msg;
  $('.auth-card').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 280 });
}
async function busy(form, fn) {
  const btn = form.querySelector('[type=submit]');
  btn.disabled = true;
  try { await fn(); } catch (e) { error(e.message); } finally { btn.disabled = false; }
}
function goIn() {
  clearCache();
  document.body.classList.add('success');
  confetti({ count: 90 });
  const next = new URLSearchParams(location.search).get('next');
  const safe = next && next.startsWith('/app/') && !next.startsWith('//') ? next : '/app/painel';
  setTimeout(() => (location.href = safe), 650);
}

$('#f-email').addEventListener('submit', (e) => {
  e.preventDefault();
  busy(e.target, async () => {
    email = $('#email').value.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return error('Digite um e-mail válido.');
    const r = await api('/api/auth/check', { method: 'POST', body: { email } });
    if (!r.allowed) return error('Este e-mail não tem acesso. O Suemari é exclusivo do casal. 💛');
    $('#hello-login').textContent = `Oi, ${r.name}! 👋`;
    $('#hello-setup').textContent = `Oi, ${r.name}! 🎉`;
    $('#setup-kicker').textContent = 'Primeiro acesso';
    for (const el of [$('#av-login'), $('#av-setup')]) {
      el.className = `who-av ${r.color || ''}`;
      el.innerHTML = avatarHtml(r.avatar || '🙂');
    }
    show(r.hasPassword ? 'step-login' : 'step-setup');
  });
});

$('#f-login').addEventListener('submit', (e) => {
  e.preventDefault();
  busy(e.target, async () => {
    const password = $('#password').value;
    if (!password) return error('Digite sua senha.');
    await api('/api/auth/login', { method: 'POST', body: { email, password } });
    goIn();
  });
});

$('#f-setup').addEventListener('submit', (e) => {
  e.preventDefault();
  busy(e.target, async () => {
    const code = $('#code').value.trim();
    const password = $('#new-password').value;
    if (!code) return error('Informe o código de acesso.');
    if (password.length < 8) return error('A senha precisa ter pelo menos 8 caracteres.');
    if (password !== $('#confirm').value) return error('As senhas não conferem.');
    await api('/api/auth/setup', { method: 'POST', body: { email, code, password } });
    goIn();
  });
});

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-back]')) show('step-email');
  if (e.target.closest('[data-forgot]')) {
    $('#setup-kicker').textContent = 'Redefinir senha';
    $('#hello-setup').textContent = 'Nova senha 🔑';
    show('step-setup');
  }
  const eye = e.target.closest('[data-eye]');
  if (eye) {
    const input = eye.previousElementSibling;
    input.type = input.type === 'password' ? 'text' : 'password';
    eye.textContent = input.type === 'password' ? '👁️' : '🙈';
    input.focus();
  }
});

// ---- Demonstração pública: entra com um clique, sem senha ----
(async () => {
  let info;
  try { info = await api('/api/auth/demo-info'); } catch { return; }
  if (!info?.demo) return;
  document.querySelectorAll('[data-n]').forEach((el) => { const u = info.users[Number(el.dataset.n)]; if (u) el.textContent = u.name; });
  const step = $('#step-email');
  step.innerHTML = `<h2>Experimente o Suemari</h2>
    <p class="muted">Demonstração com um casal fictício e dados de exemplo. Escolha quem você quer ser:</p>
    <div class="demo-pick">${info.users.map((u) => `<button type="button" class="demo-user" data-demo="${u.email}"><span class="who-av avatar ${u.color}">${avatarHtml(u.avatar)}</span><b>${u.name}</b><span class="arrow" aria-hidden="true">→</span></button>`).join('')}</div>
    <p class="hint demo-note">Pode mexer à vontade: os dados voltam ao original de tempos em tempos.</p>`;
  document.querySelector('.login-foot')?.remove();
  step.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-demo]');
    if (!b) return;
    b.disabled = true;
    try { await api('/api/auth/demo', { method: 'POST', body: { email: b.dataset.demo } }); goIn(); } catch (err) { error(err.message); b.disabled = false; }
  });
})();
