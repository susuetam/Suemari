// Esconder valores: troca os valores em reais por pontinhos em qualquer parte da tela
// (textos, gráficos SVG, avisos, dicas de toque e rótulos de acessibilidade) e desfaz ao desligar.
// A chave fica salva só neste aparelho. Campos de digitar nunca são tocados.

const KEY = 'suemari-hide-values';
const DOTS = '••••';
const MONEY_RE = /R\$([\s ]*)\d+(?:[.,]\d+)*/g;
const ATTRS = ['aria-label', 'title'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT']);

/** Troca cada valor em reais do texto por pontinhos ("R$ 1.234,56" vira "R$ ••••"). Função pura. */
export function maskMoneyText(s) {
  return typeof s === 'string' ? s.replace(MONEY_RE, (_, sep) => `R$${sep}${DOTS}`) : s;
}

const read = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
const write = (on) => { try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* sem armazenamento: vale só nesta visita */ } };

let hidden = false;
let observer = null;
const textRec = new WeakMap(); // nó de texto -> { orig, masked }
const attrRec = new WeakMap(); // elemento -> { [attr]: { orig, masked } }

function editing(el) {
  const a = document.activeElement;
  if (!a || a === document.body) return false;
  const editable = a.matches?.('input, textarea, select, [contenteditable]') || a.isContentEditable;
  return !!editable && (a === el || a.contains(el));
}
function skipped(el) {
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
    if (SKIP.has(n.tagName) || n.isContentEditable) return true;
  }
  return false;
}

function maskText(node) {
  const parent = node.parentElement;
  if (!parent || skipped(parent) || editing(parent)) return;
  const val = node.nodeValue;
  const rec = textRec.get(node);
  if (rec && val === rec.masked) return;
  const masked = maskMoneyText(val);
  if (masked === val) { textRec.delete(node); return; }
  textRec.set(node, { orig: val, masked });
  node.nodeValue = masked;
}
function maskAttrs(el) {
  if (skipped(el)) return;
  for (const name of ATTRS) {
    const val = el.getAttribute(name);
    if (val == null) continue;
    const recs = attrRec.get(el) || {};
    const rec = recs[name];
    if (rec && val === rec.masked) continue;
    const masked = maskMoneyText(val);
    if (masked === val) { if (rec) { delete recs[name]; } continue; }
    recs[name] = { orig: val, masked };
    attrRec.set(el, recs);
    el.setAttribute(name, masked);
  }
}

function sweep(root) {
  if (!root) return;
  if (root.nodeType === 3) { maskText(root); return; }
  if (root.nodeType !== 1) return;
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  if (root.nodeType === 1) maskAttrs(root);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    if (n.nodeType === 3) maskText(n); else maskAttrs(n);
  }
}

function restore() {
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    if (n.nodeType === 3) {
      const rec = textRec.get(n);
      if (rec && n.nodeValue === rec.masked) n.nodeValue = rec.orig;
      textRec.delete(n);
    } else {
      const recs = attrRec.get(n);
      if (recs) {
        for (const [name, rec] of Object.entries(recs)) if (n.getAttribute(name) === rec.masked) n.setAttribute(name, rec.orig);
        attrRec.delete(n);
      }
    }
  }
}

function onMutations(list) {
  if (!hidden) return;
  for (const m of list) {
    if (m.type === 'childList') m.addedNodes.forEach((n) => sweep(n));
    else if (m.type === 'characterData') maskText(m.target);
    else if (m.type === 'attributes') maskAttrs(m.target);
  }
}

// Ao sair de um campo, o que estava em foco também volta a ser escondido
function onFocusOut() { if (hidden) setTimeout(() => sweep(document.body), 0); }

function syncButtons() {
  document.querySelectorAll('[data-privacy-toggle]').forEach((b) => {
    b.setAttribute('aria-pressed', hidden ? 'true' : 'false');
    const label = hidden ? 'Mostrar valores' : 'Esconder valores';
    b.setAttribute('aria-label', label);
    b.title = label;
    b.classList.toggle('on', hidden);
    b.querySelectorAll('[data-eye]').forEach((i) => { i.hidden = (i.dataset.eye === 'off') !== hidden; });
  });
}

function apply(on) {
  hidden = on;
  document.documentElement.classList.toggle('hide-values', on);
  if (on) {
    sweep(document.body);
    if (!observer) {
      observer = new MutationObserver(onMutations);
      observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    }
  } else {
    observer?.disconnect();
    observer = null;
    restore();
  }
  syncButtons();
}

/** Liga ou desliga (e guarda a escolha). */
export function setHideValues(on) { write(on); apply(on); }
export const valuesHidden = () => hidden;

let started = false;
/** Lê a escolha salva, aplica e liga o botão de olho ([data-privacy-toggle]). */
export function initPrivacy() {
  if (typeof document === 'undefined') return;
  if (!started) {
    started = true;
    document.addEventListener('click', (e) => {
      if (e.target.closest?.('[data-privacy-toggle]')) setHideValues(!hidden);
    });
    document.addEventListener('focusout', onFocusOut);
  }
  apply(read());
}
