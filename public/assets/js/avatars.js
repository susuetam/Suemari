// Avatares: emojis comuns ou figurinhas próprias do Suemari (desenhos em /assets/avatars).
import { esc } from './fmt.js';

export const STICKERS = {
  '@pato1': { src: '/assets/avatars/pato-bone.svg', label: 'Pato de boné vermelho', text: '🦆' },
  '@pato2': { src: '/assets/avatars/pato-laco.svg', label: 'Pato de lacinho rosa', text: '🦆' },
};

/** HTML do avatar: <img> para figurinhas, emoji escapado para o resto. */
export function avatarHtml(a) {
  const s = STICKERS[a];
  return s ? `<img class="av-img" src="${s.src}" alt="${esc(s.label)}">` : esc(a);
}

/** Versão só texto (onde não cabe imagem: títulos, listas, avisos). */
export const avatarText = (a) => (STICKERS[a] ? STICKERS[a].text : a);
