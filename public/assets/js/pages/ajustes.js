import { mountPage } from '../shell.js';
import { state, updateProfile } from '../store.js';
import { esc } from '../fmt.js';
import { toast, toastError, confetti, sound, soundOn } from '../ui.js';
import { avatarHtml, avatarText } from '../avatars.js';
import { setTheme, themePref } from '../theme.js';
import { mountMerchantManager } from '../merchants.js';

const AVATARS = ['@pato1', '@pato2', '🦊', '🐼', '🐱', '🐶', '🦁', '🐯', '🐨', '🐸', '🦄', '🐙', '🦋', '🌻', '🌵', '🍓', '🥑', '⭐', '🌙', '🔥', '💎', '🎧'];
let avatar;
const motionPref = () => { try { return localStorage.getItem('suemari:motion') || 'sistema'; } catch { return 'sistema'; } };
function applyMotion(pref) {
  try { localStorage.setItem('suemari:motion', pref); } catch { /* ok */ }
  const reduce = pref === 'reduzidas' || (pref === 'sistema' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  document.documentElement.classList.toggle('reduce-motion', reduce);
  return reduce;
}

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
        <h3>🏪 Estabelecimentos salvos</h3>
        <p class="small muted">Aparecem como sugestão no lançamento. Renomear corrige em todos os lançamentos; apagar só tira da lista.</p>
        <div class="m-panel" id="aj-merchants"></div>
      </div>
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
        <h3>🎨 Tema</h3>
        <p class="small muted">Claro, escuro ou igual ao celular/computador. Também dá para trocar no botão ☀️/🌙 do menu.</p>
        <div class="seg" role="radiogroup" aria-label="Tema">
          ${[['claro', '☀️ Claro'], ['escuro', '🌙 Escuro'], ['sistema', '⚙️ Sistema']].map(([v, l]) => `<input type="radio" id="th-${v}" name="theme" value="${v}" ${themePref() === v ? 'checked' : ''}><label for="th-${v}">${l}</label>`).join('')}
        </div>
      </div>
      <div class="card settings-section">
        <h3>🔊 Sons</h3>
        <p class="small muted">Quack do pato, moedinha no cofrinho, fanfarra nas conquistas.</p>
        <label class="switch"><input type="checkbox" id="snd" ${soundOn() ? 'checked' : ''}> <span>Sons ligados</span></label>
      </div>
      <div class="card settings-section">
        <h3>✨ Animações</h3>
        <p class="small muted">Transições entre páginas, cartões entrando, confete e companhia.</p>
        <div class="seg" role="radiogroup" aria-label="Animações">
          ${[['ligadas', '✨ Ligadas'], ['sistema', '⚙️ Seguir o sistema'], ['reduzidas', '🐢 Reduzidas']].map(([v, l]) => `<input type="radio" id="mo-${v}" name="motion" value="${v}" ${motionPref() === v ? 'checked' : ''}><label for="mo-${v}">${l}</label>`).join('')}
        </div>
        <p class="hint">“Seguir o sistema” respeita a opção de reduzir movimento do celular ou do computador.</p>
      </div>
      <div class="card settings-section">
        <h3>⌨️ Atalhos</h3>
        <div class="rules small"><div><b class="tag dark">N</b> Novo gasto</div><div><b class="tag dark">R</b> Nova receita</div><div><b class="tag dark">Esc</b> Fechar janelas</div></div>
      </div>
    </div>
  </div>`;
  const mm = el.querySelector('#aj-merchants');
  if (mm) mountMerchantManager(mm);
}

mountPage({
  page: 'ajustes',
  title: 'Ajustes',
  sub: () => 'Perfil, dados e acesso',
  render(el) {
    render(el);
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    let lastPointer = null;
    el.addEventListener('pointerdown', (e) => { lastPointer = { clientX: e.clientX, clientY: e.clientY }; });
    el.addEventListener('change', (e) => {
      if (e.target.id === 'snd') {
        try { localStorage.setItem('suemari:sound', e.target.checked ? 'on' : 'off'); } catch { /* ok */ }
        if (e.target.checked) sound('quack');
        return;
      }
      if (e.target.name === 'theme') { setTheme(e.target.value, lastPointer); return; }
      if (e.target.name !== 'motion') return;
      const reduced = applyMotion(e.target.value);
      if (!reduced) confetti({ count: 70 });
      toast(reduced ? 'Animações reduzidas.' : 'Animações ligadas! ✨', { emoji: reduced ? '🐢' : '✨' });
    });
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
