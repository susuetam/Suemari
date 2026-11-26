// Cartões desenhados em vetor (HTML + SVG): nítidos em qualquer tela, sem foto.
import { state, userBy } from './store.js';
import { esc } from './fmt.js';
import { avatarHtml } from './avatars.js';

export const LOOK = {
  itau: {
    name: 'Itaú', tier: 'platinum',
    grad: 'linear-gradient(140deg,#ff8a2a 0%,#ff6a00 38%,#ec5300 70%,#c94400 100%)',
    glow: 'rgba(255,110,20,.55)', ink: '#fff', accent: '#0a2f8f',
  },
  picpay: {
    name: 'PicPay', tier: 'platinum',
    grad: 'linear-gradient(140deg,#3cf2a0 0%,#16d47c 40%,#0dbb69 72%,#08924f 100%)',
    glow: 'rgba(17,199,111,.5)', ink: '#063d24', accent: '#063d24',
  },
  bb: {
    name: 'Banco do Brasil', short: 'BB', brand: 'ourocard', sub: 'Banco do Brasil', tier: 'internacional',
    grad: 'linear-gradient(140deg,#fff36a 0%,#fde500 38%,#f8d800 70%,#e4bf00 100%)',
    glow: 'rgba(250,218,0,.5)', ink: '#1d3b8f', accent: '#1d3b8f',
  },
};

const CHIP = `<svg class="ca-chip" viewBox="0 0 50 38" aria-hidden="true">
  <defs><linearGradient id="chipg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f4f4"/><stop offset=".45" stop-color="#c9c9c9"/><stop offset="1" stop-color="#9d9d9d"/></linearGradient></defs>
  <rect x=".5" y=".5" width="49" height="37" rx="7" fill="url(#chipg)" stroke="#8a8a8a" stroke-width=".8"/>
  <path d="M17 .5v11.5H.5M17 37.5V26H.5M33 .5v11.5h16.5M33 37.5V26h16.5M17 12h16v14H17z" fill="none" stroke="#7d7d7d" stroke-width="1.1"/>
</svg>`;

const WAVE = `<svg class="ca-contactless" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
  <path d="M7 8.5a6 6 0 0 1 0 7"/><path d="M10.5 6a10 10 0 0 1 0 12"/><path d="M14 3.5a14 14 0 0 1 0 17"/></svg>`;

/** Quem é o dono: { label, avatars:[html], color } */
export function cardOwner(key) {
  const o = state.cards?.[key]?.owner;
  if (!o) return null;
  if (o === 'casal') return { label: state.users.map((u) => u.name).join(' & '), users: state.users };
  const u = userBy(o);
  return u ? { label: u.name, users: [u] } : null;
}

export function ownerAvatars(owner, cls = '') {
  if (!owner) return '';
  return `<span class="ca-avatars ${cls}">${owner.users.map((u) => `<span class="avatar ${u.color}">${avatarHtml(u.avatar)}</span>`).join('')}</span>`;
}

/** Frente do cartão. ownerOverride permite pré-visualizar (ex.: tela de ajustes). */
export function cardArt(key, { owner, mini = false } = {}) {
  const L = LOOK[key];
  const ow = owner === undefined ? cardOwner(key) : owner;
  if (mini) return `<span class="ca ca-${key} ca-mini" style="background:${L.grad}" aria-hidden="true"><i></i></span>`;
  return `<div class="ca ca-${key}" style="background:${L.grad};--ca-ink:${L.ink};--ca-accent:${L.accent}">
    <svg class="ca-pattern" viewBox="0 0 400 252" preserveAspectRatio="none" aria-hidden="true">
      <path d="M-20 200 C 90 120, 190 260, 420 110" />
      <path d="M-20 228 C 110 150, 210 290, 420 140" />
      <path d="M-20 256 C 130 180, 230 320, 420 170" />
      <circle cx="355" cy="-10" r="120" />
    </svg>
    <div class="ca-top"><span class="ca-brand">${esc(L.brand || L.name)}${L.sub ? `<small>${esc(L.sub)}</small>` : ''}</span>${WAVE}</div>
    <div class="ca-mid">${CHIP}<span class="ca-tier">${L.tier}</span></div>
    <div class="ca-num">••••  ••••  ••••  ••••</div>
    <div class="ca-bottom">
      <div class="ca-holder">${ow ? `${ownerAvatars(ow)}<span><small>Titular</small><b>${esc(ow.label.toUpperCase())}</b></span>` : '<span><small>Titular</small><b class="ca-none">DEFINIR DONO</b></span>'}</div>
      <span class="ca-kind">crédito</span>
    </div>
  </div>`;
}
