import { mountPage } from '../shell.js';
import { state, updateProfile } from '../store.js';
import { esc } from '../fmt.js';
import { toast, toastError } from '../ui.js';
import { avatarHtml, avatarText } from '../avatars.js';

const AVATARS = ['@pato1', '@pato2', '🦊', '🐼', '🐱', '🐶', '🦁', '🐯', '🐨', '🐸', '🦄', '🐙', '🦋', '🌻', '🌵', '🍓', '🥑', '⭐', '🌙', '🔥', '💎', '🎧'];
let avatar;

function render(el) {
  avatar ||= state.me.avatar;
  el.innerHTML = `
  <div class="grid cols-2">
    <div class="card settings-section">
      <h3>🙋 Seu perfil</h3>
      <div class="row"><span class="avatar xl ${state.me.color}" id="av-preview">${avatarHtml(avatar)}</span>
        <div><b>${esc(state.me.email)}</b><p class="small muted">Você entra com este e-mail.</p></div></div>
      <div class="field"><label for="p-name">Como quer ser chamada(o)?</label><input class="input" id="p-name" maxlength="24" value="${esc(state.me.name)}"></div>
      <div class="field"><span class="label">Avatar</span><div class="emoji-pick">${AVATARS.map((a) => `<button type="button" data-av="${a}" class="${a === avatar ? 'on' : ''}" aria-label="Avatar ${esc(avatarText(a))}">${avatarHtml(a)}</button>`).join('')}</div></div>
      <div><button class="btn btn-primary" data-save>Salvar perfil</button></div>
    </div>

    <div class="stack">
      <div class="card settings-section">
        <h3>💾 Seus dados</h3>
        <p class="small muted">Tudo fica salvo no banco de dados de vocês, com backup automático todo dia. Baixe uma cópia quando quiser:</p>
        <div class="row" style="flex-wrap:wrap"><a class="btn btn-ghost" href="/api/export" download>⬇️ Baixar backup (JSON)</a><a class="btn btn-ghost" href="/app/historico">📄 Exportar CSV no Histórico</a></div>
      </div>
      <div class="card settings-section">
        <h3>🔐 Acesso</h3>
        <p class="small muted">O Suemari é exclusivo de vocês dois:</p>
        <div class="stack" style="gap:.5rem">${state.users.map((u) => `<div class="row"><span class="avatar ${u.color}">${avatarHtml(u.avatar)}</span><span><b>${esc(u.name)}</b> <span class="small muted">${esc(u.email)}</span></span>${u.hasPassword ? '<span class="tag good">✓ ativa</span>' : '<span class="tag warn">aguardando 1º acesso</span>'}</div>`).join('')}</div>
        <p class="small muted">Para trocar a senha, saia e use “Esqueci minha senha” na tela de login (precisa do código de acesso que aparece no terminal do servidor).</p>
        <div><button class="btn btn-danger" data-logout>Sair da conta</button></div>
      </div>
      <div class="card settings-section">
        <h3>⌨️ Atalhos</h3>
        <div class="rules small"><div><b class="tag dark">N</b> Novo gasto</div><div><b class="tag dark">R</b> Nova receita</div><div><b class="tag dark">Esc</b> Fechar janelas</div></div>
      </div>
    </div>
  </div>`;
}

mountPage({
  page: 'ajustes',
  title: 'Ajustes',
  sub: () => 'Perfil, dados e acesso',
  render(el) {
    render(el);
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('click', async (e) => {
      const av = e.target.closest('[data-av]');
      if (av) {
        avatar = av.dataset.av;
        el.querySelectorAll('[data-av]').forEach((b) => b.classList.toggle('on', b === av));
        el.querySelector('#av-preview').innerHTML = avatarHtml(avatar);
      }
      if (e.target.closest('[data-save]')) {
        try {
          await updateProfile({ name: el.querySelector('#p-name').value, avatar });
          toast('Perfil salvo!', { emoji: avatarText(avatar) });
        } catch (err) { toastError(err); }
      }
    });
  },
});
