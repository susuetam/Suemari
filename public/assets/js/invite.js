import { swapText } from './ui.js';
// Cartão de compartilhar o convite do modo Casal (copiar, WhatsApp, compartilhar do celular).
import { esc } from './fmt.js';

const message = (inv, fromName) => `${fromName} te convidou para organizar as finanças a dois no Suemari 💚\nCrie sua conta por este link (vale 7 dias, só para ${inv.email}):\n${inv.link}`;

export function shareInviteHtml(inv, fromName) {
  const msg = message(inv, fromName);
  return `<div class="invite-share" data-msg="${esc(msg)}" data-link="${esc(inv.link)}">
    <div class="is-link"><input class="input is-url" readonly value="${esc(inv.link)}" aria-label="Link do convite"><button type="button" class="btn btn-sm is-copy" data-copy-invite>Copiar link</button></div>
    <div class="is-actions">
      <a class="btn btn-wa" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">💬 Mandar no WhatsApp</a>
      ${navigator.share ? '<button type="button" class="btn btn-soft" data-share-invite>📤 Compartilhar</button>' : ''}
    </div>
    ${inv.mailed ? `<p class="small is-note">✉️ Também mandamos o convite para <b>${esc(inv.email)}</b>.</p>` : `<p class="small is-note">Mande o link para <b>${esc(inv.email)}</b>. Por segurança ele só aparece agora; se perder, gere outro em Ajustes.</p>`}
  </div>`;
}

export function bindShareInvite(root) {
  root.addEventListener('click', async (e) => {
    const box = e.target.closest('.invite-share');
    if (!box) return;
    const copy = e.target.closest('[data-copy-invite]');
    if (copy) {
      try {
        await navigator.clipboard.writeText(box.dataset.link);
        const was = copy.textContent;
        swapText(copy, 'Copiado ✓');
        setTimeout(() => copy.isConnected && swapText(copy, was), 2200);
      } catch {
        const input = box.querySelector('.is-url');
        input.focus();
        input.select();
        swapText(copy, 'Selecionado: copie');
      }
      setTimeout(() => (copy.textContent = 'Copiar link'), 2200);
    }
    if (e.target.closest('[data-share-invite]')) {
      try { await navigator.share({ title: 'Convite do Suemari', text: box.dataset.msg }); } catch { /* cancelou */ }
    }
  });
}
