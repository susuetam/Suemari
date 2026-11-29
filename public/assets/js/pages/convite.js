// Quem recebeu o link do modo Casal: cria a conta (ou entra com a que já tem) e cai no espaço do casal.
import { api } from '../api.js';
import { confetti } from '../ui.js';
import { clearCache } from '../store.js';
import { esc } from '../fmt.js';
import { avatarHtml } from '../avatars.js';
import { autoIconize } from '../glyphs.js';

autoIconize();
const $ = (s) => document.querySelector(s);
const card = $('#card');
// o token fica no #fragmento (não vai para o servidor em logs nem no Referer); tiramos da barra de endereço
const token = location.hash.slice(1);
if (token) history.replaceState(null, '', location.pathname);

function error(msg) {
  $('#err').textContent = msg || '';
  if (msg) card.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 280 });
}
async function busy(form, fn) {
  const btn = form.querySelector('[type=submit]');
  btn.disabled = true;
  error('');
  try { await fn(); } catch (e) { error(e.message); } finally { btn.disabled = false; }
}
function goApp() {
  clearCache();
  document.body.classList.add('success');
  confetti({ count: 110 });
  setTimeout(() => (location.href = '/app/painel'), 700);
}
const eye = '<button type="button" class="eye" data-eye aria-label="Mostrar senha">👁️</button>';

function head(info) {
  return `<div class="who"><span class="who-av sue">${avatarHtml(info.fromAvatar || '🙂')}</span><div><small>Convite do modo Casal</small><h2>${esc(info.from)} chamou você 💞</h2></div></div>
    <p class="muted">Vocês vão dividir gastos, contas e metas no Suemari. O convite é para <b>${esc(info.email)}</b>.</p>`;
}

function newAccount(info) {
  card.innerHTML = `${head(info)}
    <form class="form" id="f-new" novalidate>
      <input type="email" autocomplete="username" class="hidden" tabindex="-1" aria-hidden="true" value="${esc(info.email)}">
      <div class="field"><label for="name">Como quer ser chamado(a)?</label>
        <input class="input" id="name" autocomplete="given-name" maxlength="24" placeholder="Seu nome ou apelido" required></div>
      <div class="field"><label for="pw">Crie uma senha</label>
        <div class="input-wrap"><span class="ico" aria-hidden="true">🔑</span><input class="input" id="pw" type="password" autocomplete="new-password" minlength="8" required>${eye}</div>
        <span class="hint">Mínimo de 8 caracteres.</span></div>
      <div class="field"><label for="pw2">Confirme a senha</label>
        <input class="input" id="pw2" type="password" autocomplete="new-password" required></div>
      <button class="btn btn-lime btn-lg btn-block go" type="submit"><span>Criar conta e entrar</span><span class="arrow" aria-hidden="true">→</span></button>
    </form>`;
  $('#name').focus();
  $('#f-new').addEventListener('submit', (e) => {
    e.preventDefault();
    busy(e.target, async () => {
      const name = $('#name').value.trim();
      const password = $('#pw').value;
      if (!name) return error('Diga como quer ser chamado(a).');
      if (password.length < 8) return error('A senha precisa ter pelo menos 8 caracteres.');
      if (password !== $('#pw2').value) return error('As senhas não conferem.');
      await api('/api/auth/invite-signup', { method: 'POST', body: { token, name, password } });
      goApp();
    });
  });
}

function existing(info) {
  card.innerHTML = `${head(info)}
    <p class="muted small">Você já tem conta. Entre para aceitar: seus lançamentos e cartões do modo Solo vêm junto.</p>
    <form class="form" id="f-old" novalidate>
      <input type="email" autocomplete="username" class="hidden" tabindex="-1" aria-hidden="true" value="${esc(info.email)}">
      <div class="field"><label for="pw">Sua senha</label>
        <div class="input-wrap"><span class="ico" aria-hidden="true">🔑</span><input class="input" id="pw" type="password" autocomplete="current-password" required>${eye}</div></div>
      <button class="btn btn-lime btn-lg btn-block go" type="submit"><span>Entrar e aceitar</span><span class="arrow" aria-hidden="true">→</span></button>
    </form>`;
  $('#pw').focus();
  $('#f-old').addEventListener('submit', (e) => {
    e.preventDefault();
    busy(e.target, async () => {
      await api('/api/auth/login', { method: 'POST', body: { email: info.email, password: $('#pw').value } });
      await api('/api/space/accept', { method: 'POST', body: { token } });
      goApp();
    });
  });
}

card.addEventListener('click', (e) => {
  const b = e.target.closest('[data-eye]');
  if (!b) return;
  const input = b.previousElementSibling;
  input.type = input.type === 'password' ? 'text' : 'password';
  b.textContent = input.type === 'password' ? '👁️' : '🙈';
});

(async () => {
  if (!token) {
    card.innerHTML = '<div class="step"><h2>Link incompleto</h2><p class="muted">Abra o link do convite do jeito que você recebeu, sem cortar nada no final.</p></div>';
    return;
  }
  try {
    const info = await api('/api/auth/invite-info', { method: 'POST', body: { token } });
    if (info.exists) existing(info); else newAccount(info);
  } catch (e) {
    card.innerHTML = `<div class="step"><h2>Convite indisponível</h2><p class="muted">${esc(e.message)}</p><a class="btn btn-lime btn-lg btn-block go" href="/login"><span>Ir para o login</span><span class="arrow" aria-hidden="true">→</span></a></div>`;
  }
})();
