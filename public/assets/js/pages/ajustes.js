import { mountPage } from '../shell.js';
import { state, updateProfile, funApi, isCouple } from '../store.js';
import { spaceCardHtml, adminCardHtml, bindSpaceCard } from '../spacecard.js';
import { logosOn } from '../brands.js';
import { splitShare } from '../fun.js';
import { reminderCardHtml, bindReminderCard } from '../reminders.js';
import { logReminderCardHtml, bindLogReminderCard } from '../log-reminders-ui.js';
import { esc } from '../fmt.js';
import { toast, toastError, confetti, sound, soundOn } from '../ui.js';
import { avatarHtml, avatarText } from '../avatars.js';
import { setTheme, themePref, PALETTES, palettePref, setPalette, customPref, customVars, setCustomPalette, validHex, normHex } from '../theme.js';
import { mountMerchantManager } from '../merchants.js';

const AVATARS = ['@pato1', '@pato2', '🦊', '🐼', '🐱', '🐶', '🦁', '🐯', '🐨', '🐸', '🦄', '🐙', '🦋', '🌻', '🌵', '🍓', '🥑', '⭐', '🌙', '🔥', '💎', '🎧'];
let avatar;
const SCALES = [[0.9, '90%'], [1, '100%'], [1.1, '110%'], [1.2, '120%'], [1.3, '130%']];

// Paleta personalizada: duas cores em hex (fundo e destaque)
const prevHtml = (pv) => `<span class="pal-prevs"><span class="pal-prev" style="--pv-bg:${pv.L[0]};--pv-paper:${pv.L[1]};--pv-dot:${pv.L[2]};--pv-acc:${pv.acc}"><i></i></span><span class="pal-prev" style="--pv-bg:${pv.D[0]};--pv-paper:${pv.D[1]};--pv-dot:${pv.D[2]};--pv-acc:${pv.acc}"><i></i></span></span>`;
const customPrev = (c) => { const v = customVars(c); return prevHtml({ ...v.preview, acc: v.accent }); };
function customOpt() {
  return `<button type="button" class="pal-opt" role="radio" aria-checked="${palettePref() === 'custom'}" data-palette-custom>
    <span id="pc-prev">${customPrev(customPref())}</span><b>Personalizada</b><small>as suas duas cores</small></button>`;
}
function customForm() {
  const c = customPref();
  const row = (k, label, hint) => `<div class="pc-row">
      <label for="pc-${k}-hex"><b>${label}</b><small>${hint}</small></label>
      <input type="color" id="pc-${k}" value="${c[k]}" aria-label="Escolher ${label.toLowerCase()}">
      <input class="input pc-hex" id="pc-${k}-hex" value="${c[k]}" maxlength="7" spellcheck="false" autocomplete="off" inputmode="text" aria-describedby="pc-note">
    </div>`;
  return `<div class="pc-form" id="pc-form" ${palettePref() === 'custom' ? '' : 'hidden'}>
    ${row('bg', 'Cor do fundo', 'pinta o fundo e os cartões')}
    ${row('accent', 'Cor de destaque', 'botões, marcações e o placar')}
    <p class="hint" id="pc-note" aria-live="polite"></p>
    <div class="row"><button type="button" class="btn btn-lime" data-pc-apply>Usar estas cores</button><button type="button" class="btn btn-ghost" data-pc-reset>Voltar ao padrão</button></div>
  </div>`;
}
const coarse = () => matchMedia('(pointer: coarse)').matches;
const curScale = () => { try { return Number(localStorage.getItem('suemari:scale')) || 1; } catch { return 1; } };
const motionPref = () => { try { return localStorage.getItem('suemari:motion') || 'ligadas'; } catch { return 'ligadas'; } };
function applyMotion(pref) {
  try { localStorage.setItem('suemari:motion', pref); } catch { /* ok */ }
  const reduce = pref === 'reduzidas' || (pref === 'sistema' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  document.documentElement.classList.toggle('reduce-motion', reduce);
  return reduce;
}

function splitSectionHtml() {
  if (!isCouple()) return '';
  const sh = splitShare(state);
  const [a, b] = state.users;
  return `<div class="card settings-section" id="divisao">
    <h3>🤝 Divisão do casal</h3>
    <p class="small muted">Quanto cada um banca nos gastos <b>do casal</b>. Vale para o Acerto do casal (quem deve quanto para quem).</p>
    <div class="seg" role="radiogroup" aria-label="Tipo de divisão">
      <input type="radio" id="sp-igual" name="spmode" value="igual" ${sh.mode === 'igual' ? 'checked' : ''}><label for="sp-igual">⚖️ Metade cada</label>
      <input type="radio" id="sp-prop" name="spmode" value="proporcional" ${sh.mode === 'proporcional' ? 'checked' : ''}><label for="sp-prop">📊 Proporcional</label>
    </div>
    <div class="split-edit" id="sp-edit" ${sh.mode === 'igual' ? 'hidden' : ''}>
      <div class="split-bar" id="sp-bar" style="--pa:${sh[a.email]}%"><span class="sb-a">${esc(a.name)} <b id="sp-a">${sh[a.email]}%</b></span><span class="sb-b"><b id="sp-b">${sh[b.email]}%</b> ${esc(b.name)}</span></div>
      <input type="range" id="sp-range" min="5" max="95" step="5" value="${sh[a.email]}" aria-label="Porcentagem de ${esc(a.name)}">
      <p class="hint">Dica: dá para dividir pela renda de cada um. Ex.: quem ganha 60% da renda do casal banca 60% das contas.</p>
    </div>
    <div><button class="btn btn-primary" data-save-split>Salvar divisão</button></div>
  </div>`;
}

function yieldSectionHtml() {
  const y = state.fun?.yield || { enabled: true, cdiPercent: 100 };
  return `<div class="card settings-section" id="rendimento">
    <h3>📈 Rendimento do cofrinho</h3>
    <p class="small muted">Mostra em cada cofrinho quanto o dinheiro guardado renderia até hoje. Simulação com o CDI de hoje, sem imposto, não é promessa.</p>
    <label class="switch"><input type="checkbox" id="yd-on" ${y.enabled ? 'checked' : ''}> <span>Mostrar o rendimento nos cofrinhos</span></label>
    <div class="field"><label for="yd-pct">Rendimento: % do CDI</label><input class="input num" id="yd-pct" type="number" inputmode="numeric" min="1" max="300" step="1" value="${y.cdiPercent}" ${y.enabled ? '' : 'disabled'}><p class="hint">De 1 a 300. 100% rende igual ao CDI.</p></div>
    <div><button class="btn btn-primary" data-save-yield>Salvar rendimento</button></div>
  </div>`;
}

function render(el) {
  avatar ||= state.me.avatar;
  el.innerHTML = `
  <div class="grid cols-2 aj-cols">
    <section class="stack" aria-labelledby="aj-conta">
      <h2 class="aj-col-h" id="aj-conta">Conta e espaço</h2>
      <div class="card settings-section">
        <h3>🙋 Seu perfil</h3>
        <div class="row me-row"><span class="avatar xl ${state.me.color}" id="av-preview">${avatarHtml(avatar)}</span>
          <div class="me-email"><b>${esc(state.me.email)}</b><p class="small muted">Você entra com este e-mail.</p></div></div>
        <div class="field"><label for="p-name">Como quer ser chamada(o)?</label><input class="input" id="p-name" maxlength="24" value="${esc(state.me.name)}"></div>
        <div class="field"><span class="label">Avatar</span><div class="emoji-pick">${AVATARS.map((a) => `<button type="button" data-av="${a}" class="${a === avatar ? 'on' : ''}" aria-label="Avatar ${esc(avatarText(a))}">${avatarHtml(a)}</button>`).join('')}</div></div>
        <div><button class="btn btn-primary" data-save>Salvar perfil</button></div>
      </div>
      ${spaceCardHtml()}
      ${splitSectionHtml()}
      ${yieldSectionHtml()}
      ${reminderCardHtml()}
      ${logReminderCardHtml()}
      ${adminCardHtml()}
    </section>

    <section class="stack" aria-labelledby="aj-aparelho">
      <h2 class="aj-col-h" id="aj-aparelho">App e aparência</h2>
      <div class="card settings-section">
        <h3>🎨 Tema</h3>
        <p class="small muted">Claro, escuro ou igual ao celular/computador. Também dá para trocar no botão ☀️/🌙 do menu.</p>
        <div class="seg" role="radiogroup" aria-label="Tema">
          ${[['claro', '☀️ Claro'], ['escuro', '🌙 Escuro'], ['sistema', '⚙️ Sistema']].map(([v, l]) => `<input type="radio" id="th-${v}" name="theme" value="${v}" ${themePref() === v ? 'checked' : ''}><label for="th-${v}">${l}</label>`).join('')}
        </div>
      </div>
      <div class="card settings-section" id="paleta">
        <h3>🖌️ Paleta de cores</h3>
        <p class="small muted">Muda o fundo e os cartões do app, no claro e no escuro. Na personalizada você escolhe também a cor de destaque, que substitui o verde-limão. Vale só para este aparelho.</p>
        <div class="pal-grid" role="radiogroup" aria-label="Paleta de cores">
          ${PALETTES.map(([k, n, d, L, D]) => `<button type="button" class="pal-opt" role="radio" aria-checked="${palettePref() === k}" data-palette-pick="${k}">
            <span class="pal-prevs"><span class="pal-prev" style="--pv-bg:${L[0]};--pv-paper:${L[1]};--pv-dot:${L[2]}"><i></i></span><span class="pal-prev" style="--pv-bg:${D[0]};--pv-paper:${D[1]};--pv-dot:${D[2]}"><i></i></span></span>
            <b>${n}</b><small>${d}</small></button>`).join('')}
          ${customOpt()}
        </div>
        ${customForm()}
      </div>
      <div class="card settings-section" id="tamanho">
        <h3>🔍 Tamanho da tela</h3>
        <p class="small muted">Aumenta tudo junto: textos, ícones, botões e a barra de baixo. Vale só para este aparelho.</p>
        <div class="seg scale-seg" role="radiogroup" aria-label="Tamanho da tela">
          ${SCALES.filter(([v]) => v >= 1 || !coarse()).map(([v, l]) => `<input type="radio" id="sc-${String(v).replace('.', '')}" name="uiscale" value="${v}" ${Math.abs(curScale() - v) < 0.001 ? 'checked' : ''}><label for="sc-${String(v).replace('.', '')}">${l}</label>`).join('')}
        </div>
        <p class="hint">100% é o tamanho normal. Se algo ficar grande demais, é só voltar para ele.</p>
      </div>
      <div class="card settings-section" id="logos">
        <h3>🏷️ Logos das lojas</h3>
        <p class="small muted">Mostra nos lançamentos o ícone oficial de cada loja (iFood, Netflix, Uber…). Desligado, aparecem os desenhos do Suemari. Vale só para este aparelho.</p>
        <div class="seg" role="radiogroup" aria-label="Logos das lojas">
          ${[['on', '🏷️ Logos oficiais'], ['off', '✏️ Desenhos do app']].map(([v, l]) => `<input type="radio" id="lg-${v}" name="logos" value="${v}" ${(logosOn() ? 'on' : 'off') === v ? 'checked' : ''}><label for="lg-${v}">${l}</label>`).join('')}
        </div>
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
        <h3>🔊 Sons</h3>
        <p class="small muted">Quack do pato, moedinha no cofrinho, fanfarra nas conquistas.</p>
        <label class="switch"><input type="checkbox" id="snd" ${soundOn() ? 'checked' : ''}> <span>Sons ligados</span></label>
      </div>
      <div class="card settings-section">
        <h3>🏪 Estabelecimentos salvos</h3>
        <p class="small muted">Aparecem como sugestão no lançamento. Renomear corrige em todos os lançamentos; apagar só tira da lista.</p>
        <div class="m-panel" id="aj-merchants"></div>
      </div>
      <div class="card settings-section">
        <h3>💾 Seus dados</h3>
        <p class="small muted">Tudo fica salvo no seu espaço, com backup automático todo dia. Baixe uma cópia quando quiser:</p>
        <div class="row" style="flex-wrap:wrap"><a class="btn btn-ghost" href="/api/export" download>⬇️ Baixar backup (JSON)</a><a class="btn btn-ghost" href="/app/historico">📄 Exportar CSV no Histórico</a></div>
      </div>
      <div class="card settings-section">
        <h3>⌨️ Atalhos</h3>
        <div class="rules small"><div><b class="tag dark">N</b> Novo gasto</div><div><b class="tag dark">R</b> Nova receita</div><div><b class="tag dark">Esc</b> Fechar janelas</div></div>
      </div>
    </section>
  </div>`;
  const mm = el.querySelector('#aj-merchants');
  if (mm) mountMerchantManager(mm);
  bindReminderCard(el);
  bindLogReminderCard(el);
  bindSpaceCard(el, () => render(el));
  if (location.hash === '#espaco') setTimeout(() => el.querySelector('#espaco')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300);
  if (location.hash === '#divisao') setTimeout(() => el.querySelector('#divisao')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300);
}

mountPage({
  page: 'ajustes',
  title: 'Ajustes',
  sub: () => 'Perfil, espaço, dados e aparência',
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
      if (e.target.name === 'logos') {
        try { localStorage.setItem('suemari:logos', e.target.value); } catch { /* ok */ }
        toast(e.target.value === 'on' ? 'Logos oficiais ligadas.' : 'Desenhos do app.', { emoji: '🏷️' });
        setTimeout(() => location.reload(), 500);
        return;
      }
      if (e.target.name === 'uiscale') {
        const v = Number(e.target.value);
        window.suemariScale?.(v);
        toast(v === 1 ? 'Tamanho padrão.' : `Interface em ${Math.round(v * 100)}%.`, { emoji: '🔍' });
        setTimeout(() => el.querySelector('#tamanho')?.scrollIntoView({ block: 'center' }), 120);
        return;
      }
      if (e.target.id === 'yd-on') { el.querySelector('#yd-pct').disabled = !e.target.checked; return; }
      if (e.target.name === 'spmode') { el.querySelector('#sp-edit').hidden = e.target.value === 'igual'; return; }
      if (e.target.name !== 'motion') return;
      const reduced = applyMotion(e.target.value);
      if (!reduced) confetti({ count: 70 });
      toast(reduced ? 'Animações reduzidas.' : 'Animações ligadas! ✨', { emoji: reduced ? '🐢' : '✨' });
    });
    el.addEventListener('input', (e) => {
      if (e.target.id !== 'sp-range') return;
      const v = Number(e.target.value);
      el.querySelector('#sp-a').textContent = `${v}%`;
      el.querySelector('#sp-b').textContent = `${100 - v}%`;
      el.querySelector('#sp-bar').style.setProperty('--pa', `${v}%`);
    });
    const readCustom = () => {
      const out = {};
      for (const k of ['bg', 'accent']) {
        const hx = el.querySelector(`#pc-${k}-hex`);
        out[k] = validHex(hx.value) ? normHex(hx.value) : el.querySelector(`#pc-${k}`).value;
      }
      return out;
    };
    const noteCustom = (c) => {
      const v = customVars(c);
      const note = el.querySelector('#pc-note');
      note.textContent = `Texto em cima do destaque: ${v.on === '#ffffff' ? 'branco' : 'escuro'}, escolhido para ficar legível.`;
      el.querySelector('#pc-prev').innerHTML = customPrev(c);
    };
    const applyCustom = (ev, announce) => {
      const c = readCustom();
      setCustomPalette(c, ev, () => el.querySelectorAll('[data-palette-pick], [data-palette-custom]').forEach((b) => b.setAttribute('aria-checked', String(b.hasAttribute('data-palette-custom')))));
      noteCustom(c);
      if (announce) toast('Cores aplicadas.', { emoji: '🎨' });
    };
    el.querySelector('#pc-form')?.addEventListener('input', (e) => {
      const m = e.target.id.match(/^pc-(bg|accent)(-hex)?$/);
      if (!m) return;
      const [, k, isHex] = m;
      const other = el.querySelector(isHex ? `#pc-${k}` : `#pc-${k}-hex`);
      if (isHex) {
        const ok = validHex(e.target.value);
        e.target.setAttribute('aria-invalid', String(!ok && e.target.value.length >= 4));
        if (!ok) return;
        other.value = normHex(e.target.value);
      } else { other.value = e.target.value; other.removeAttribute('aria-invalid'); }
      const c = readCustom();
      noteCustom(c);
      // com a personalizada ativa, o app muda ao vivo enquanto a pessoa escolhe
      if (document.documentElement.dataset.palette === 'custom') setCustomPalette(c);
    });
    noteCustom(customPref());

    el.addEventListener('click', async (e) => {
      const pp = e.target.closest('[data-palette-pick]');
      if (pp) {
        if (pp.getAttribute('aria-checked') === 'true') return;
        // a marcação muda junto com as cores, dentro do círculo (sem piscar)
        setPalette(pp.dataset.palettePick, e, () => el.querySelectorAll('[data-palette-pick], [data-palette-custom]').forEach((b) => b.setAttribute('aria-checked', String(b === pp))));
        el.querySelector('#pc-form').hidden = true;
        return;
      }
      const pcOpt = e.target.closest('[data-palette-custom]');
      if (pcOpt) {
        el.querySelector('#pc-form').hidden = false;
        if (pcOpt.getAttribute('aria-checked') !== 'true') applyCustom(e);
        el.querySelector('#pc-bg-hex').focus({ preventScroll: true });
        el.querySelector('#pc-form').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        return;
      }
      if (e.target.closest('[data-pc-apply]')) { applyCustom(e, true); return; }
      if (e.target.closest('[data-pc-reset]')) {
        ['bg', 'accent'].forEach((k) => { const d = k === 'bg' ? '#7c5cff' : '#c6f432'; el.querySelector(`#pc-${k}`).value = d; el.querySelector(`#pc-${k}-hex`).value = d; });
        applyCustom(e, true);
        return;
      }
      if (e.target.closest('[data-save-split]')) {
        const mode = el.querySelector('input[name=spmode]:checked')?.value || 'igual';
        const v = Number(el.querySelector('#sp-range').value);
        try {
          await funApi('/split', 'PUT', mode === 'igual' ? { mode } : { mode, share: { [state.users[0].email]: v } });
          toast(mode === 'igual' ? 'Divisão: metade cada.' : `Divisão salva: ${state.users[0].name} ${v}% · ${state.users[1].name} ${100 - v}%.`, { emoji: '🤝' });
        } catch (err) { toastError(err); }
        return;
      }
      if (e.target.closest('[data-save-yield]')) {
        const enabled = el.querySelector('#yd-on').checked;
        const pctVal = Number(el.querySelector('#yd-pct').value);
        const body = { enabled };
        if (enabled || state.fun?.yield?.cdiPercent !== pctVal) {
          if (!Number.isInteger(pctVal) || pctVal < 1 || pctVal > 300) { toast('Escolha um percentual do CDI entre 1 e 300.', { emoji: '📈' }); return; }
          body.cdiPercent = pctVal;
        }
        try {
          await funApi('/yield', 'PUT', body);
          toast(enabled ? `Rendimento: ${body.cdiPercent ?? state.fun.yield.cdiPercent}% do CDI.` : 'Rendimento desligado.', { emoji: '📈' });
        } catch (err) { toastError(err); }
        return;
      }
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
