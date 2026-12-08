import { api } from '../api.js';
import { confetti } from '../ui.js';
import { clearCache } from '../store.js';
import { autoIconize, gi } from '../glyphs.js';
document.querySelectorAll('[data-gi]').forEach((el) => { el.innerHTML = gi(el.dataset.gi); });
autoIconize();
import { avatarHtml } from '../avatars.js';

const $ = (s) => document.querySelector(s);
const steps = ['step-email', 'step-login', 'step-signup', 'step-forgot', 'step-reset'];
let email = '';

function show(id) {
  steps.forEach((s) => $(`#${s}`).classList.toggle('hidden', s !== id));
  $('.auth-card').dataset.step = id === 'step-email' ? '1' : '2';
  $('#err').textContent = '';
  document.querySelectorAll('input[name=email][type=email].hidden').forEach((i) => (i.value = email));
  setTimeout(() => $(`#${id} input:not(.hidden)`)?.focus(), 30);
}
// o erro aponta o campo certo: borda vermelha, leitor de tela avisado e foco nele
function fieldFor(msg) {
  const step = document.querySelector('.step:not(.hidden)');
  if (!step || !msg) return null;
  if (/código/i.test(msg)) return step.querySelector('#code');
  if (/confer/i.test(msg)) return step.querySelector('#confirm, #reset-confirm');
  if (/senha/i.test(msg)) return step.querySelector('input[type="password"]');
  if (/e-mail/i.test(msg)) return step.querySelector('input[type="email"]:not(.hidden)');
  if (/nome|chamad/i.test(msg)) return step.querySelector('#name');
  return null;
}
function error(msg) {
  document.querySelectorAll('[aria-invalid="true"]').forEach((x) => x.removeAttribute('aria-invalid'));
  $('#err').textContent = msg;
  const f = fieldFor(msg);
  if (f) { f.setAttribute('aria-invalid', 'true'); f.setAttribute('aria-errormessage', 'err'); f.focus(); }
  $('.auth-card').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 280 });
}
async function busy(form, fn) {
  const btn = form.querySelector('[type=submit]');
  btn.disabled = true;
  try { await fn(); } catch (e) { error(e.message); } finally { btn.disabled = false; }
}
function goIn(forced) {
  clearCache();
  document.body.classList.add('success');
  confetti({ count: 90 });
  const next = forced || new URLSearchParams(location.search).get('next');
  const safe = next && next.startsWith('/app/') && !next.startsWith('//') ? next : '/app/painel';
  setTimeout(() => (location.href = safe), 650);
}

$('#f-email').addEventListener('submit', (e) => {
  e.preventDefault();
  busy(e.target, async () => {
    email = $('#email').value.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return error('Digite um e-mail válido.');
    const r = await api('/api/auth/check', { method: 'POST', body: { email } });
    if (!r.exists) {
      $('#signup-email').textContent = email;
      return show('step-signup');
    }
    $('#hello-login').textContent = `Oi, ${r.name}! 👋`;
    const av = $('#av-login');
    av.className = `who-av ${r.color || ''}`;
    av.innerHTML = avatarHtml(r.avatar || '🙂');
    show('step-login');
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

$('#f-signup').addEventListener('submit', (e) => {
  e.preventDefault();
  busy(e.target, async () => {
    const code = $('#code').value.trim();
    const name = $('#name').value.trim();
    const password = $('#new-password').value;
    if (!code) return error('Informe o código de acesso.');
    if (!name) return error('Diga como quer ser chamado(a).');
    if (password.length < 8) return error('A senha precisa ter pelo menos 8 caracteres.');
    if (password !== $('#confirm').value) return error('As senhas não conferem.');
    const r = await api('/api/auth/signup', { method: 'POST', body: { email, code, name, password } });
    goIn(r.next);
  });
});

// link de nova senha gerado pelo administrador: /login#reset=TOKEN
const resetToken = new URLSearchParams(location.hash.slice(1)).get('reset');
if (resetToken) {
  history.replaceState(null, '', location.pathname + location.search);
  show('step-reset');
}
$('#f-reset').addEventListener('submit', (e) => {
  e.preventDefault();
  busy(e.target, async () => {
    const password = $('#reset-password').value;
    if (password.length < 8) return error('A senha precisa ter pelo menos 8 caracteres.');
    if (password !== $('#reset-confirm').value) return error('As senhas não conferem.');
    await api('/api/auth/reset', { method: 'POST', body: { token: resetToken, password } });
    goIn();
  });
});

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-back]')) show('step-email');
  if (e.target.closest('[data-forgot]')) show('step-forgot');
  const eye = e.target.closest('[data-eye]');
  if (eye) {
    const input = eye.previousElementSibling;
    input.type = input.type === 'password' ? 'text' : 'password';
    eye.innerHTML = gi(input.type === 'password' ? 'eye' : 'eyes');
    eye.setAttribute('aria-label', input.type === 'password' ? 'Mostrar senha' : 'Ocultar senha');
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
    <p class="muted">Demonstração no modo Casal, com duas pessoas fictícias e dados de exemplo. Escolha quem você quer ser:</p>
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
