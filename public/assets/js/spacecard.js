// Ajustes → "Seu espaço" (Solo/Casal, convite, desvincular, senha) e "Administração".
import { state, setSpace, clearCache } from './store.js';
import { api } from './api.js';
import { esc, dateLabel } from './fmt.js';
import { modal, toast, toastError, confetti, confirmDialog, shake, swapText } from './ui.js';
import { avatarHtml } from './avatars.js';
import { shareInviteHtml, bindShareInvite } from './invite.js';

const expIn = (ts) => { const d = Math.max(0, Math.ceil((ts - Date.now()) / 864e5)); return d <= 1 ? 'vence em menos de 1 dia' : `vale mais ${d} dias`; };

export function spaceCardHtml() {
  const sp = state.space || {};
  const couple = state.users.length >= 2;
  const members = state.users.map((u) => `<div class="acc-row"><span class="avatar ${u.color}">${avatarHtml(u.avatar)}</span><span class="acc-who"><b>${esc(u.name)}${u.email === state.me.email ? ' <span class="small muted">(você)</span>' : ''}</b><span class="small muted">${esc(u.email)}</span></span></div>`).join('');
  let body;
  if (couple) {
    body = `<p class="small muted">Vocês dividem lançamentos, cartões, contas, metas e o placar. Cada um entra com o próprio e-mail e senha.</p>
      <div class="stack" style="gap:.5rem">${members}</div>
      <details class="sp-more"><summary>Desvincular o casal</summary>
        <p class="small muted">Cada pessoa fica com uma <b>cópia</b>: os próprios lançamentos e os que eram do casal. Dali em diante cada um segue no modo Solo. Dá para convidar de novo depois.</p>
        <button class="btn btn-danger btn-sm" data-sp-leave>Desvincular…</button></details>`;
  } else if (sp.invite) {
    body = `<div class="stack" style="gap:.5rem">${members}</div>
      <div class="sp-pending"><span class="tag warn">⏳ convite pendente</span><p class="small">Esperando <b>${esc(sp.invite.email)}</b> criar a conta (${expIn(sp.invite.exp)}).</p>
        <div class="sp-actions"><button class="btn btn-primary btn-sm" data-sp-reinvite="${esc(sp.invite.email)}">Gerar novo link</button><button class="btn btn-ghost btn-sm" data-sp-cancel>Cancelar convite</button></div></div>
      <div id="sp-share"></div>`;
  } else {
    body = `<p class="small muted">Você usa o Suemari <b>sozinho(a)</b>. Quer dividir as contas com alguém? Convide pelo e-mail: a pessoa entra direto no seu espaço e vocês passam a ver tudo juntos.</p>
      <form class="sp-invite" data-sp-invite novalidate>
        <input class="input" type="email" name="email" inputmode="email" autocomplete="off" placeholder="e-mail da outra pessoa" aria-label="E-mail da outra pessoa" required>
        <button class="btn btn-primary" type="submit">💞 Convidar</button>
      </form>
      <div id="sp-share"></div>`;
  }
  return `<div class="card settings-section" id="espaco">
    <h3>👥 Seu espaço <span class="tag ${couple ? 'lime' : ''}">${couple ? '💞 Casal' : '🙋 Solo'}</span></h3>
    ${body}
    <details class="sp-more"><summary>Trocar minha senha</summary>
      <form class="stack" data-sp-pass novalidate style="gap:.6rem">
        <label class="field"><span class="label">Senha atual</span><input class="input" type="password" name="current" autocomplete="current-password"></label>
        <label class="field"><span class="label">Nova senha</span><input class="input" type="password" name="password" autocomplete="new-password" minlength="8"><span class="hint">Mínimo de 8 caracteres.</span></label>
        <button class="btn btn-primary btn-sm" type="submit">Salvar nova senha</button>
      </form></details>
    <details class="sp-more sp-danger"><summary>Excluir minha conta</summary>
      <p class="small muted">${couple ? 'Sua conta e seus lançamentos pessoais são apagados. A outra pessoa continua com o espaço, no modo Solo, com o que é dela e o que era do casal.' : 'Sua conta e todos os seus dados (lançamentos, cartões, metas, cofrinhos) são apagados para sempre.'} Não dá para desfazer. Se quiser, baixe um backup antes em “Seus dados”.</p>
      <button class="btn btn-danger btn-sm" data-sp-delete>Excluir minha conta…</button></details>
    <div><button class="btn btn-soft" data-logout>↩️ Sair da conta</button></div>
  </div>`;
}

function deleteDialog() {
  const { root, close } = modal({
    title: '🗑️ Excluir minha conta',
    size: 'sm',
    body: `<p class="small">Isso apaga a conta <b>${esc(state.me.email)}</b> e não tem volta.</p>
      <div class="field"><label for="dl-pass">Sua senha</label><input class="input" id="dl-pass" type="password" autocomplete="current-password"></div>
      <div class="field"><label for="dl-confirm">Para confirmar, digite <b>EXCLUIR</b></label><input class="input" id="dl-confirm" autocomplete="off" autocapitalize="characters"></div>
      <p class="hint" id="dl-err" style="color:var(--bad);font-weight:700"></p>`,
    foot: '<button class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-danger" data-dl-go>Excluir para sempre</button>',
  });
  root.querySelector('[data-dl-go]').addEventListener('click', async (e) => {
    e.target.disabled = true;
    try {
      await api('/api/space/delete-account', { method: 'POST', body: { password: root.querySelector('#dl-pass').value, confirm: root.querySelector('#dl-confirm').value } });
      close();
      clearCache();
      location.href = '/';
    } catch (err) { e.target.disabled = false; root.querySelector('#dl-err').textContent = err.message; shake(root.querySelector('.modal-body')); }
  });
}

export function adminCardHtml() {
  if (!state.space?.admin) return '';
  return `<div class="card settings-section" id="admin">
    <h3>🛡️ Administração</h3>
    <p class="small muted">Só você vê isto. Controle quem pode criar conta e ajude quem esqueceu a senha.</p>
    <div id="adm-body"><div class="skeleton" style="height:60px"></div></div>
  </div>`;
}

async function paintAdmin(el) {
  const box = el.querySelector('#adm-body');
  if (!box) return;
  try {
    const a = await api('/api/admin');
    box.innerHTML = `
      <div class="adm-stats">
        <div><b class="num">${a.stats.accounts}</b><small>contas</small></div>
        <div><b class="num">${a.stats.solo}</b><small>Solo</small></div>
        <div><b class="num">${a.stats.casal}</b><small>casais</small></div>
        <div><b class="num">${a.stats.pending}</b><small>convites</small></div>
      </div>
      <div class="code-vault" data-vault>
        <div class="cv-head"><span class="cv-lock" aria-hidden="true">🔒</span><div><b>Código de acesso atual</b><small class="muted" data-cv-sub>Guardado no cofre. Só aparece depois de confirmar a sua senha.</small></div></div>
        <div class="cv-slots" data-cv-slots aria-live="polite">${'<span class="cv-slot">•</span>'.repeat(6)}</div>
        <div class="cv-acts">${a.code.revealable ? '<button type="button" class="btn btn-soft" data-cv-open>👁️ Ver código</button>' : '<span class="hint">Este código foi criado antes do cofre existir e só foi guardado embaralhado. Troque por um novo abaixo para poder vê-lo aqui.</span>'}</div>
      </div>
      <form class="stack" data-adm-code novalidate style="gap:.5rem;margin-top:1rem">
        <label class="label" for="adm-code">Código de acesso para criar conta</label>
        <div class="sp-invite"><input class="input" id="adm-code" name="code" minlength="6" maxlength="40" autocomplete="off" placeholder="${a.code.set ? 'definido · digite um novo para trocar' : 'novo código'}"><button type="button" class="btn btn-soft" data-adm-dice title="Sugerir um código" aria-label="Sugerir um código">🎲</button><button class="btn btn-primary" type="submit">Trocar</button></div>
        <span class="hint">${a.code.set ? `Trocado em ${esc(dateLabel(a.code.updatedAt.slice(0, 10)))}. O código antigo para de valer na hora.` : 'Ainda vale o código da configuração do servidor. Defina um aqui para controlar pelo app.'} Maiúsculas e minúsculas não fazem diferença.</span>
      </form>
      <details class="sp-more"><summary>Contas (${a.accounts.length})</summary>
        <div class="adm-list">${a.accounts.map((x) => `<div class="acc-row"><span class="avatar ${esc(x.color || 'sue')}">${avatarHtml(x.avatar || '🙂')}</span><span class="acc-who"><b>${esc(x.name)}</b><span class="small muted">${esc(x.email)} · ${x.mode === 'casal' ? '💞 Casal' : x.mode === 'solo' ? '🙋 Solo' : '🆕 escolhendo'}</span></span>
          <span class="adm-acts"><button class="icon-btn" data-adm-reset="${esc(x.email)}" title="Gerar link de nova senha" aria-label="Link de nova senha para ${esc(x.name)}">🔑</button>${x.email === state.me.email ? '' : `<button class="icon-btn danger-ico" data-adm-del="${esc(x.email)}" data-name="${esc(x.name)}" data-mode="${x.mode}" title="Excluir conta" aria-label="Excluir a conta de ${esc(x.name)}">🗑️</button>`}</span></div>`).join('')}</div>
      </details>
      <div id="adm-link"></div>`;
  } catch (err) { box.innerHTML = `<p class="small muted">${esc(err.message)}</p>`; }
}

const DICE_WORDS = ['pato', 'cofre', 'moeda', 'porquinho', 'tesouro', 'sorte', 'brisa', 'caju'];
function suggestCode() {
  const r = new Uint32Array(5);
  crypto.getRandomValues(r);
  const word = DICE_WORDS[r[0] % DICE_WORDS.length];
  const digits = Array.from(r.slice(1), (n) => n % 10).join('');
  return `${word}-${digits}`;
}

const VAULT_SECONDS = 30;
let vaultStop = null; // fecha o cofre aberto (se houver)

function vaultDialog(el) {
  const { root, close } = modal({
    title: '🔐 Abrir o cofre',
    size: 'sm',
    body: `<p class="small">Confirme que é você para ver o código.</p>
      <div class="field"><label for="cv-pass">Sua senha</label><input class="input" id="cv-pass" type="password" autocomplete="current-password"></div>
      <p class="hint" id="cv-err" style="color:var(--bad);font-weight:700"></p>`,
    foot: '<button class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-primary" data-cv-go>Abrir cofre</button>',
  });
  const input = root.querySelector('#cv-pass');
  const go = root.querySelector('[data-cv-go]');
  const submit = async () => {
    if (go.disabled) return;
    go.disabled = true;
    try {
      const r = await api('/api/admin/code/reveal', { method: 'POST', body: { password: input.value } });
      input.value = '';
      close();
      revealVault(el, r);
    } catch (err) { go.disabled = false; root.querySelector('#cv-err').textContent = err.message; shake(root.querySelector('.modal-body')); }
  };
  go.addEventListener('click', submit);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
  input.focus();
}

function revealVault(el, r) {
  let code = r.code;
  if (code == null) {
    toast(r.source === 'env' || r.source === 'none' ? 'Não há código para mostrar.' : 'Este código não pode ser mostrado. Troque por um novo para poder vê-lo aqui.', { emoji: '🔒' });
    return;
  }
  const vault = el.querySelector('[data-vault]');
  if (!vault) { code = null; return; }
  if (vaultStop) vaultStop();
  const slots = vault.querySelector('[data-cv-slots]');
  const sub = vault.querySelector('[data-cv-sub]');
  const lock = vault.querySelector('.cv-lock');
  const acts = vault.querySelector('.cv-acts');
  const head = vault.querySelector('.cv-head');
  const closedSub = sub.textContent;
  const closedActs = acts.innerHTML;
  const closedSlots = slots.innerHTML;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('reduce-motion');
  const timers = [];
  const chars = [...code];

  slots.innerHTML = chars.map(() => '<span class="cv-slot">•</span>').join('');
  const cells = [...slots.children];
  chars.forEach((ch, i) => {
    const cell = cells[i];
    if (reduce) { cell.textContent = ch; cell.classList.add('is-set'); return; }
    const spin = setInterval(() => { cell.textContent = String(Math.floor(Math.random() * 10)); }, 55);
    const stop = setTimeout(() => { clearInterval(spin); cell.textContent = ch; cell.classList.add('is-set'); }, 350 + 90 * i);
    timers.push(() => { clearInterval(spin); clearTimeout(stop); });
  });
  lock.textContent = '🔓';
  vault.classList.add('is-open');
  sub.textContent = `Visível por ${VAULT_SECONDS} s · ${r.source === 'env' ? 'configuração do servidor' : 'definido no app'}`;
  acts.innerHTML = '<button type="button" class="btn btn-soft" data-cv-copy>📋 Copiar</button><button type="button" class="btn btn-soft" data-cv-wa>💬 Enviar no WhatsApp</button><button type="button" class="btn btn-soft" data-cv-hide>🙈 Esconder</button>';

  const C = 2 * Math.PI * 9;
  head.insertAdjacentHTML('beforeend', `<svg class="cv-timer" viewBox="0 0 24 24" aria-hidden="true"><circle class="cv-track" cx="12" cy="12" r="9"/><circle class="cv-run" cx="12" cy="12" r="9" stroke-dasharray="${C.toFixed(2)}" stroke-dashoffset="0"/></svg>`);
  const ring = head.querySelector('.cv-run');
  if (!reduce) requestAnimationFrame(() => requestAnimationFrame(() => ring?.setAttribute('stroke-dashoffset', C.toFixed(2))));

  let done = false;
  const hide = () => {
    if (done) return;
    done = true;
    timers.forEach((f) => f());
    clearTimeout(end);
    clearInterval(watch);
    document.removeEventListener('visibilitychange', onVis);
    vault.removeEventListener('click', onClick);
    vaultStop = null;
    code = null;
    chars.length = 0;
    if (vault.isConnected) {
      head.querySelector('.cv-timer')?.remove();
      slots.innerHTML = closedSlots;
      lock.textContent = '🔒';
      vault.classList.remove('is-open');
      sub.textContent = closedSub;
      acts.innerHTML = closedActs;
    }
  };
  const onVis = () => { if (document.hidden) hide(); };
  const onClick = async (e) => {
    if (e.target.closest('[data-cv-hide]')) return hide();
    if (e.target.closest('[data-cv-copy]') && code) {
      try { await navigator.clipboard.writeText(code); toast('Código copiado!', { emoji: '📋' }); } catch (err) { toastError(err); }
      return;
    }
    if (e.target.closest('[data-cv-wa]') && code) {
      const msg = `Oi! Use o código ${code} para criar sua conta no Suemari: ${location.origin}/login`;
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    }
  };
  const end = setTimeout(hide, VAULT_SECONDS * 1000);
  const watch = setInterval(() => { if (!vault.isConnected) hide(); }, 1000);
  document.addEventListener('visibilitychange', onVis);
  vault.addEventListener('click', onClick);
  vaultStop = hide;
}

function leaveDialog() {
  const other = state.users.find((u) => u.email !== state.me.email);
  const { root, close } = modal({
    title: '💔 Desvincular o casal',
    size: 'sm',
    body: `<p>Você e <b>${esc(other?.name || 'a outra pessoa')}</b> passam para o modo Solo, cada um com uma cópia:</p>
      <ul class="small" style="margin:.2rem 0 .8rem 1.1rem;display:grid;gap:.3rem"><li>os seus lançamentos e os que eram do casal;</li><li>cartões, metas e cofrinhos;</li><li>o que era só da outra pessoa fica só com ela.</li></ul>
      <div class="field"><label for="lv-confirm">Para confirmar, digite <b>DESVINCULAR</b></label><input class="input" id="lv-confirm" autocomplete="off" autocapitalize="characters"></div>
      <p class="hint" id="lv-err" style="color:var(--bad);font-weight:700"></p>`,
    foot: '<button class="btn btn-soft" data-close>Cancelar</button><button class="btn btn-danger" data-lv-go>Desvincular</button>',
  });
  root.querySelector('[data-lv-go]').addEventListener('click', async () => {
    try {
      await api('/api/space/leave', { method: 'POST', body: { confirm: root.querySelector('#lv-confirm').value.trim().toUpperCase() } });
      close();
      clearCache();
      location.href = '/app/painel';
    } catch (err) { root.querySelector('#lv-err').textContent = err.message; shake(root.querySelector('.modal-body')); }
  });
}

export function bindSpaceCard(el, rerender) {
  paintAdmin(el);
  if (el.dataset.spBound) return;
  el.dataset.spBound = '1';
  bindShareInvite(el);
  const showInvite = (inv) => {
    const box = el.querySelector('#sp-share');
    if (box) box.innerHTML = shareInviteHtml(inv, state.me.name);
  };
  const invite = async (email) => {
    const r = await api('/api/space/invite', { method: 'POST', body: { email } });
    setSpace(r.space);
    rerender();
    showInvite(r.invite);
    confetti({ count: 60, say: 'Convite pronto! 💞' });
  };
  el.addEventListener('submit', async (e) => {
    const f = e.target;
    if (f.matches('[data-sp-invite]')) {
      e.preventDefault();
      try { await invite(f.email.value.trim().toLowerCase()); } catch (err) { toastError(err); }
    }
    if (f.matches('[data-sp-pass]')) {
      e.preventDefault();
      try {
        await api('/api/space/password', { method: 'POST', body: { current: f.current.value, password: f.password.value } });
        f.reset();
        toast('Senha trocada! Os outros aparelhos vão pedir para entrar de novo.', { emoji: '🔑' });
      } catch (err) { toastError(err); }
    }
    if (f.matches('[data-adm-code]')) {
      e.preventDefault();
      try {
        await api('/api/admin/code', { method: 'PUT', body: { code: f.code.value } });
        f.reset();
        toast('Código de acesso trocado.', { emoji: '🛡️' });
        paintAdmin(el);
      } catch (err) { toastError(err); }
    }
  });
  el.addEventListener('click', async (e) => {
    const re = e.target.closest('[data-sp-reinvite]');
    if (re) { try { await invite(re.dataset.spReinvite); } catch (err) { toastError(err); } return; }
    if (e.target.closest('[data-sp-cancel]')) {
      try { const r = await api('/api/space/invite', { method: 'DELETE' }); setSpace(r.space); rerender(); toast('Convite cancelado.', { emoji: '↩️' }); } catch (err) { toastError(err); }
      return;
    }
    if (e.target.closest('[data-cv-open]')) return vaultDialog(el);
    if (e.target.closest('[data-adm-dice]')) { const i = el.querySelector('#adm-code'); if (i) { i.value = suggestCode(); i.focus(); } return; }
    if (e.target.closest('[data-sp-leave]')) return leaveDialog();
    if (e.target.closest('[data-sp-delete]')) return deleteDialog();
    const ad = e.target.closest('[data-adm-del]');
    if (ad) {
      const { admDel: email, name, mode } = ad.dataset;
      const ok = await confirmDialog({
        title: `Excluir a conta de ${name}?`,
        message: `${email} perde o acesso na hora. ${mode === 'casal' ? 'Os lançamentos pessoais dessa pessoa somem; quem divide o espaço com ela continua, no modo Solo.' : 'Todos os dados dessa conta são apagados.'} Não dá para desfazer.`,
        confirm: 'Excluir conta', danger: true, emoji: '🗑️',
      });
      if (!ok) return;
      try { await api(`/api/admin/accounts/${encodeURIComponent(email)}`, { method: 'DELETE' }); toast(`Conta de ${name} excluída.`, { emoji: '🗑️' }); paintAdmin(el); } catch (err) { toastError(err); }
      return;
    }
    const rs = e.target.closest('[data-adm-reset]');
    if (rs) {
      try {
        const r = await api('/api/admin/reset', { method: 'POST', body: { email: rs.dataset.admReset } });
        el.querySelector('#adm-link').innerHTML = `<div class="sp-pending"><p class="small">Link de nova senha para <b>${esc(rs.dataset.admReset)}</b> (vale ${r.hours} h, uso único):</p>
          <div class="is-link"><input class="input is-url" readonly value="${esc(r.link)}"><button type="button" class="btn btn-sm" data-copy-reset>Copiar</button></div></div>`;
      } catch (err) { toastError(err); }
      return;
    }
    const cp = e.target.closest('[data-copy-reset]');
    if (cp) {
      const input = cp.previousElementSibling;
      try { await navigator.clipboard.writeText(input.value); const was = cp.textContent; swapText(cp, 'Copiado ✓'); setTimeout(() => cp.isConnected && swapText(cp, was), 2200); } catch { input.select(); }
    }
  });
}
