// Ícones em SVG (aparecem iguais em qualquer celular ou computador, sem depender de fonte de emoji).
const svg = (d, extra = '') => `<svg class="ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;

export const ICON = {
  edit: svg('<path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>'),
  copy: svg('<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>'),
  stop: svg('<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>'),
  play: svg('<path d="M8 5.5v13l10.5-6.5z"/>'),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 'stroke-width="3"'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  flip: svg('<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/>'),
};

/** Quadradinho de "paguei": vazio = a pagar, verde com ✓ = pago. */
export const checkBox = (on) => `<span class="pc-box ${on ? 'on' : ''}" aria-hidden="true">${ICON.check}</span>`;

/** Olho aberto (valores à mostra) e olho riscado (valores escondidos), para o botão da barra. */
export const EYE_ICON = '<svg class="ico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>';
export const EYE_OFF_ICON = '<svg class="ico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/><path d="M4 4l16 16"/></svg>';

// Ícone único de tema: sol no tema escuro, lua no tema claro. Quem anima é o CSS (html[data-theme]).
let themeIcoN = 0;
export const THEME_ICON = () => {
  const id = `tm${++themeIcoN}`;
  return `<svg class="ico theme-ico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect x="0" y="0" width="24" height="24" fill="#fff" stroke="none"/><circle class="t-cut" cx="24" cy="0" r="8" fill="#000" stroke="none"/></mask><circle class="t-core" cx="12" cy="12" r="8" mask="url(#${id})"/><g class="t-rays"><path d="M12 2v2"/><path d="M12 20v2"/><path d="M4.9 4.9l1.4 1.4"/><path d="M17.7 17.7l1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="M4.9 19.1l1.4-1.4"/><path d="M17.7 6.3l1.4-1.4"/></g></svg>`;
};
