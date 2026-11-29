// Lembretes de vencimento: ativa notificações neste aparelho e escolhe com quantos dias de antecedência.
import { state, funApi } from './store.js';
import { api } from './api.js';
import { toast, toastError } from './ui.js';
import { esc } from './fmt.js';

const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

const b64ToBytes = (s) => {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
};
const device = () => (isIOS() ? 'iPhone' : /Android/.test(navigator.userAgent) ? 'Android' : 'Computador');

async function registration() {
  const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  await navigator.serviceWorker.ready;
  return reg;
}
async function currentSub() {
  if (!supported()) return null;
  const reg = await navigator.serviceWorker.getRegistration('/');
  return reg ? reg.pushManager.getSubscription() : null;
}

export async function enablePush() {
  if (!supported()) throw new Error(isIOS() ? 'No iPhone, primeiro adicione o Suemari à Tela de Início (Compartilhar → Adicionar à Tela de Início) e abra por lá.' : 'Este navegador não aceita notificações.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('As notificações foram bloqueadas. Libere nas configurações do navegador/celular.');
  const { key } = await api('/api/push/key');
  const reg = await registration();
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key) });
  await api('/api/push/subscribe', { method: 'POST', body: { subscription: sub.toJSON(), device: device() } });
  return sub;
}

export async function disablePush() {
  const sub = await currentSub();
  if (!sub) return;
  await api('/api/push/unsubscribe', { method: 'POST', body: { endpoint: sub.endpoint } });
  await sub.unsubscribe().catch(() => {});
}

const DAYS = [[0, 'No dia'], [1, '1 dia antes'], [2, '2 dias antes'], [3, '3 dias antes'], [5, '5 dias antes'], [7, '1 semana antes']];

const MINS = [[0, 'Qualquer valor'], [2000, 'Acima de R$ 20'], [5000, 'Acima de R$ 50'], [10000, 'Acima de R$ 100'], [20000, 'Acima de R$ 200']];
const EVENTS = [
  ['mural', '📌', 'Recado novo no mural'],
  ['curtidas', '❤️', 'Curtida nos seus recados'],
  ['reacoes', '😍', 'Reação aos seus lançamentos'],
  ['pagamentos', '✅', 'Conta do casal paga'],
  ['cofrinhos', '🫙', 'Depósitos e cofrinho completo'],
  ['desejos', '✨', 'Desejo novo e “match” na lista'],
  ['metas', '🎯', 'Meta nova criada'],
  ['acertos', '🤝', 'Acerto do casal registrado'],
  ['surpresas', '🎁', 'Dia de revelar uma surpresa'],
];
const myPrefs = () => {
  const p = state.fun?.notify?.[state.me.email] || {};
  const out = { partnerTx: p.partnerTx !== false, income: p.income !== false, minCents: p.minCents || 0 };
  for (const [k] of EVENTS) out[k] = p[k] !== false;
  return out;
};

export function reminderCardHtml() {
  const d = Number(state.fun?.reminders?.daysBefore ?? 2);
  const pr = myPrefs();
  const other = state.users.find((u) => u.email !== state.me.email)?.name || 'a outra pessoa';
  const couple = state.users.length >= 2;
  return `<div class="card settings-section" id="lembretes">
    <h3>🔔 Notificações</h3>
    <p class="small muted">${couple ? 'Contas perto de vencer (uma vez por dia, às 8h) e avisos na hora do que a outra pessoa fizer: lançamentos, recados, curtidas, pagamentos e mais.' : 'Contas e faturas perto de vencer, uma vez por dia às 8h, direto no celular.'}</p>
    <div class="rem-status" id="rem-status"><span class="small muted">Verificando este aparelho…</span></div>
    <div class="field"><label for="rem-days">Contas: avisar</label>
      <select class="input" id="rem-days">${DAYS.map(([v, l]) => `<option value="${v}" ${v === d ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <span class="hint">${couple ? 'Vale para os dois. ' : ''}Contas atrasadas também entram no aviso.</span></div>
    ${couple ? `    <div class="rem-sep"></div>
    <b class="rem-sub">Novos lançamentos</b>
    <label class="switch"><input type="checkbox" id="np-on" ${pr.partnerTx ? 'checked' : ''}> <span>Avisar quando ${esc(other)} lançar um gasto</span></label>
    <div class="rem-np" id="np-more" ${pr.partnerTx ? '' : 'hidden'}>
      <label class="switch"><input type="checkbox" id="np-inc" ${pr.income ? 'checked' : ''}> <span>Avisar também das receitas</span></label>
      <div class="field"><label for="np-min">Valor mínimo dos gastos</label><select class="input" id="np-min">${MINS.map(([v, l]) => `<option value="${v}" ${v === pr.minCents ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <span class="hint">Surpresas avisam sem mostrar o que é nem o valor.</span></div>
    </div>
    <div class="rem-ev">
      <div class="rem-ev-head"><b>Outros avisos</b><span class="small muted">o que ${esc(other)} fizer no app</span></div>
      ${EVENTS.map(([k, e, l]) => `<label class="switch"><input type="checkbox" data-ev="${k}" ${pr[k] ? 'checked' : ''}> <span>${e} ${l}</span></label>`).join('')}
    </div>` : ''}
  </div>`;
}

async function paintStatus(el) {
  const box = el.querySelector('#rem-status');
  if (!box) return;
  if (!supported()) {
    box.innerHTML = isIOS() && !installed()
      ? `<div class="rem-ios"><b>No iPhone, falta um passo:</b><ol><li>No Safari, toque em <b>Compartilhar</b> (quadrado com seta).</li><li>Escolha <b>Adicionar à Tela de Início</b>.</li><li>Abra o Suemari pelo ícone novo e volte aqui para ativar.</li></ol></div>`
      : '<p class="small muted">Este navegador não aceita notificações. Tente pelo Chrome, Edge ou Safari atualizado.</p>';
    return;
  }
  const sub = await currentSub().catch(() => null);
  const denied = Notification.permission === 'denied';
  box.innerHTML = sub && Notification.permission === 'granted'
    ? `<div class="rem-on"><span class="tag good">✓ Ativas neste aparelho</span><div class="row" style="flex-wrap:wrap"><button class="btn btn-soft" data-rem-test>Mandar um teste</button><button class="btn btn-ghost" data-rem-off>Desativar aqui</button></div></div>`
    : denied
      ? '<p class="small muted">As notificações estão bloqueadas para o Suemari neste aparelho. Libere nas configurações do navegador/celular e volte aqui.</p>'
      : '<button class="btn btn-primary" data-rem-on>🔔 Ativar neste aparelho</button>';
}

export function bindReminderCard(el) {
  if (!el.querySelector('#lembretes')) return;
  paintStatus(el);
  if (el.dataset.remBound) return;
  el.dataset.remBound = '1';
  el.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-rem-on], [data-rem-off], [data-rem-test]');
    if (!btn) return;
    btn.disabled = true;
    try {
      if (btn.matches('[data-rem-on]')) { await enablePush(); toast('Lembretes ativados neste aparelho!', { emoji: '🔔' }); await api('/api/push/test', { method: 'POST' }).catch(() => {}); }
      else if (btn.matches('[data-rem-off]')) { await disablePush(); toast('Lembretes desativados neste aparelho.', { emoji: '🔕' }); }
      else { const r = await api('/api/push/test', { method: 'POST' }); toast(r.sent ? 'Teste enviado! Deve chegar em segundos.' : 'Não consegui entregar. Tente desativar e ativar de novo.', { emoji: '🔔' }); }
    } catch (err) { toastError(err); }
    btn.disabled = false;
    paintStatus(el);
  });
  el.addEventListener('change', async (e) => {
    if (['np-on', 'np-inc', 'np-min'].includes(e.target.id)) {
      const body = { partnerTx: el.querySelector('#np-on').checked, income: el.querySelector('#np-inc').checked, minCents: Number(el.querySelector('#np-min').value) };
      el.querySelector('#np-more').hidden = !body.partnerTx;
      try {
        const r = await api('/api/push/prefs', { method: 'PUT', body });
        state.fun = r.fun;
        toast(body.partnerTx ? 'Aviso de novos lançamentos salvo.' : 'Aviso de novos lançamentos desligado.', { emoji: '🔔' });
      } catch (err) { toastError(err); }
      return;
    }
    if (e.target.dataset.ev) {
      const k = e.target.dataset.ev;
      const on = e.target.checked;
      try {
        const r = await api('/api/push/prefs', { method: 'PUT', body: { [k]: on } });
        state.fun = r.fun;
        const label = EVENTS.find((x) => x[0] === k)?.[2] || 'Aviso';
        toast(`${label}: ${on ? 'ligado' : 'desligado'}.`, { emoji: on ? '🔔' : '🔕' });
      } catch (err) { e.target.checked = !on; toastError(err); }
      return;
    }
    if (e.target.id !== 'rem-days') return;
    try { await funApi('/reminders', 'PUT', { daysBefore: Number(e.target.value) }); toast('Antecedência dos lembretes salva.', { emoji: '🔔' }); } catch (err) { toastError(err); }
  });
}
