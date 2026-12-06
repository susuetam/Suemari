// Ajustes: lembrete de lançar gasto por regras (a cada X horas, a cada X dias, todo dia, toda hora) + horário de silêncio.
import { state, funApi } from './store.js';
import { toast, toastError } from './ui.js';
import { esc } from './fmt.js';

const DEFAULT = { quiet: { from: '22:00', to: '07:00' }, rules: [] };
const MAX = 10;
const cfg = () => {
  const c = state.fun?.logReminders?.[state.me?.email];
  return { quiet: c?.quiet || DEFAULT.quiet, rules: c?.rules || [] };
};
const plural = (n, one, many) => (n === 1 ? one : many);

export function ruleText(r) {
  if (r.kind === 'everyHours') return `A cada ${r.n} ${plural(r.n, 'hora', 'horas')}`;
  if (r.kind === 'everyDays') return `A cada ${r.n} ${plural(r.n, 'dia', 'dias')}, às ${r.at}`;
  if (r.kind === 'dailyAt') return `Todo dia, às ${r.at}`;
  if (r.kind === 'hourlyAt') return `Toda hora, no minuto ${String(r.minute).padStart(2, '0')}`;
  return 'Regra';
}

function rulesHtml(rules) {
  if (!rules.length) return '<p class="hint lr-empty">Nenhuma regra ainda. Sem regras, não aviso nada por aqui.</p>';
  return `<ul class="lr-list">${rules.map((r) => `<li class="lr-rule">
    <label class="switch"><input type="checkbox" data-lr-toggle="${esc(r.id)}" ${r.on ? 'checked' : ''} aria-label="${esc(ruleText(r))}"> <span>${esc(ruleText(r))}</span></label>
    <button type="button" class="btn btn-ghost btn-sm lr-del" data-lr-del="${esc(r.id)}" aria-label="Remover regra: ${esc(ruleText(r))}">Remover</button>
  </li>`).join('')}</ul>`;
}

const fieldsFor = (kind) => ({
  everyHours: '<label class="lr-f">A cada<input class="input num" id="lr-n" type="number" inputmode="numeric" min="1" max="72" step="1" value="3"><span>horas</span></label>',
  everyDays: '<label class="lr-f">A cada<input class="input num" id="lr-n" type="number" inputmode="numeric" min="1" max="30" step="1" value="2"><span>dias</span></label><label class="lr-f">às<input class="input" id="lr-at" type="time" value="20:00"></label>',
  dailyAt: '<label class="lr-f">às<input class="input" id="lr-at" type="time" value="20:00"></label>',
  hourlyAt: '<label class="lr-f">no minuto<input class="input num" id="lr-minute" type="number" inputmode="numeric" min="0" max="59" step="1" value="0"></label>',
})[kind];

export function logReminderCardHtml() {
  const c = cfg();
  return `<div class="card settings-section" id="lembrete-lancar">
    <h3>🧾 Lembrete de lançar gasto</h3>
    <p class="small muted">O Patolino pergunta se você já lançou os gastos, no ritmo que você escolher. Se você já lançou algo hoje, ele fica quieto. Precisa das notificações ativas neste aparelho.</p>
    <div id="lr-rules">${rulesHtml(c.rules)}</div>
    <div class="lr-add" ${c.rules.length >= MAX ? 'hidden' : ''}>
      <b class="lr-sub">Nova regra</b>
      <div class="field"><label for="lr-kind">Quando avisar</label>
        <select class="input" id="lr-kind">
          <option value="everyHours">A cada X horas</option>
          <option value="everyDays">A cada X dias, num horário</option>
          <option value="dailyAt" selected>Todo dia, num horário</option>
          <option value="hourlyAt">Toda hora, num minuto</option>
        </select></div>
      <div class="lr-fields" id="lr-fields">${fieldsFor('dailyAt')}</div>
      <div><button type="button" class="btn btn-soft" data-lr-add>Adicionar regra</button></div>
    </div>
    <div class="lr-quiet">
      <b class="lr-sub">Horário de silêncio</b>
      <p class="small muted">Nesse período não mando nada. Padrão: das 22:00 às 07:00.</p>
      <div class="lr-fields">
        <label class="lr-f">das<input class="input" id="lr-q-from" type="time" value="${esc(c.quiet.from)}"></label>
        <label class="lr-f">às<input class="input" id="lr-q-to" type="time" value="${esc(c.quiet.to)}"></label>
      </div>
      <div><button type="button" class="btn btn-primary" data-lr-quiet>Salvar silêncio</button></div>
    </div>
  </div>`;
}

export function bindLogReminderCard(root) {
  const card = root.querySelector('#lembrete-lancar');
  if (!card) return;
  const refresh = () => {
    const c = cfg();
    card.querySelector('#lr-rules').innerHTML = rulesHtml(c.rules);
    card.querySelector('.lr-add').hidden = c.rules.length >= MAX;
  };
  const save = async (rules, quiet, msg, emoji = '🧾') => {
    try {
      await funApi('/log-reminders', 'PUT', { quiet: quiet || cfg().quiet, rules });
      refresh();
      if (msg) toast(msg, { emoji });
    } catch (err) { toastError(err); refresh(); }
  };
  card.addEventListener('change', (e) => {
    if (e.target.id === 'lr-kind') { card.querySelector('#lr-fields').innerHTML = fieldsFor(e.target.value); return; }
    const id = e.target.dataset?.lrToggle;
    if (id) save(cfg().rules.map((r) => (r.id === id ? { ...r, on: e.target.checked } : r)), null, e.target.checked ? 'Regra ligada.' : 'Regra desligada.');
  });
  card.addEventListener('click', (e) => {
    const del = e.target.closest('[data-lr-del]');
    if (del) { save(cfg().rules.filter((r) => r.id !== del.dataset.lrDel), null, 'Regra removida.', '🗑️'); return; }
    if (e.target.closest('[data-lr-add]')) {
      const kind = card.querySelector('#lr-kind').value;
      const num = (id) => Number(card.querySelector(id)?.value);
      const rule = { on: true, kind };
      if (kind === 'everyHours' || kind === 'everyDays') rule.n = num('#lr-n');
      if (kind === 'everyDays' || kind === 'dailyAt') rule.at = card.querySelector('#lr-at').value;
      if (kind === 'hourlyAt') rule.minute = num('#lr-minute');
      if ((rule.at !== undefined && !/^\d{2}:\d{2}$/.test(rule.at))) { toast('Escolha o horário.', { emoji: '🕘' }); return; }
      save([...cfg().rules, rule], null, 'Regra adicionada.', '✅');
      return;
    }
    if (e.target.closest('[data-lr-quiet]')) {
      const from = card.querySelector('#lr-q-from').value;
      const to = card.querySelector('#lr-q-to').value;
      if (!/^\d{2}:\d{2}$/.test(from) || !/^\d{2}:\d{2}$/.test(to)) { toast('Escolha os dois horários.', { emoji: '🌙' }); return; }
      save(cfg().rules, { from, to }, from === to ? 'Silêncio desligado.' : `Silêncio das ${from} às ${to}.`, '🌙');
    }
  });
}
