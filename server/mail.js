'use strict';
/**
 * Envio de e-mail (opcional). Funciona com o Resend (resend.com) quando a hospedagem define
 * RESEND_API_KEY e MAIL_FROM (ex.: "Suemari <oi@seudominio.com>"). Sem isso, o app mostra o
 * link do convite para a pessoa mandar pelo WhatsApp e nada é enviado.
 */
const KEY = process.env.RESEND_API_KEY || '';
const FROM = process.env.MAIL_FROM || '';
const enabled = () => !!(KEY && FROM);

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function send({ to, subject, html, text }) {
  if (!enabled()) return false;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to: [to], subject, html, text }),
    signal: AbortSignal.timeout(10000), // não deixa o convite pendurado se o Resend não responder
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 160)}`);
  return true;
}

function sendInvite({ to, fromName, link, exists }) {
  const action = exists ? 'Entre com sua conta para aceitar' : 'Crie sua conta pelo link';
  return send({
    to,
    subject: `${fromName} te convidou para o Suemari 💚`,
    text: `${fromName} quer organizar as finanças com você no Suemari.\n\n${action}: ${link}\n\nO link vale por 7 dias e só funciona para este e-mail.`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;padding:24px;color:#111">
      <h2 style="margin:0 0 8px">${esc(fromName)} te convidou para o Suemari 💚</h2>
      <p>Vocês vão poder lançar gastos, acompanhar contas e bater metas juntos.</p>
      <p><a href="${esc(link)}" style="display:inline-block;background:#c6f432;color:#111;font-weight:700;padding:12px 18px;border-radius:999px;text-decoration:none">${esc(action)}</a></p>
      <p style="color:#666;font-size:13px">O link vale por 7 dias e só funciona para ${esc(to)}.</p></div>`,
  });
}

module.exports = { enabled, send, sendInvite };
