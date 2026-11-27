'use strict';
/**
 * Configuração central do Suemari.
 * Tudo pode ser sobrescrito por variáveis de ambiente (veja .env.example / README).
 */
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

// Os ÚNICOS dois e-mails com acesso ao app. Qualquer outro é recusado no servidor.
const DEFAULT_USERS = [
  { email: 'susuetamcrvg@gmail.com', name: 'Sue', avatar: '🦊', color: 'sue' },
  { email: 'mariduque0481@gmail.com', name: 'Mari', avatar: '🐼', color: 'mari' },
];

// Modo demonstração pública (SUEMARI_DEMO=1): casal fictício, sem senha, dados de exemplo.
const DEMO = process.env.SUEMARI_DEMO === '1';
const DEMO_USERS = [
  { email: 'lia@demo.suemari', name: 'Lia', avatar: '🦊', color: 'sue' },
  { email: 'nina@demo.suemari', name: 'Nina', avatar: '🐼', color: 'mari' },
];

function parseAllowed() {
  if (DEMO) return DEMO_USERS;
  const raw = process.env.SUEMARI_ALLOWED_EMAILS;
  if (!raw) return DEFAULT_USERS;
  const emails = raw.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean).slice(0, 2);
  return emails.map((email, i) => ({ ...DEFAULT_USERS[i], email }));
}

// Detecta hospedagens comuns (Railway, Render, Fly) para já subir no modo certo.
const fs = require('node:fs');
const HOSTED = Object.keys(process.env).some((k) => k.startsWith('RAILWAY_')) || !!(process.env.RENDER || process.env.FLY_APP_NAME || process.env.VERCEL);

function dataDir() {
  if (process.env.SUEMARI_DATA_DIR) return process.env.SUEMARI_DATA_DIR;
  if (DEMO && HOSTED) return '/tmp/suemari-demo';
  if (process.env.RAILWAY_VOLUME_MOUNT_PATH) return process.env.RAILWAY_VOLUME_MOUNT_PATH;
  if (HOSTED && fs.existsSync('/data')) return '/data';
  return path.join(ROOT, 'data');
}

module.exports = {
  DEMO,
  HOSTED,
  ROOT,
  PUBLIC_DIR: path.join(ROOT, 'public'),
  // Na Railway, usa automaticamente o volume persistente montado no serviço.
  DATA_DIR: path.resolve(dataDir()),
  PORT: Number(process.env.PORT) || 3000,
  // Hospedagens definem PORT e exigem escutar em 0.0.0.0
  HOST: process.env.HOST || (HOSTED || process.env.PORT ? '0.0.0.0' : '127.0.0.1'),
  TIMEZONE: 'America/Sao_Paulo',
  USERS: parseAllowed(),
  // Código de primeiro acesso. Se não for definido, o servidor gera um e mostra no terminal.
  SETUP_CODE: process.env.SUEMARI_SETUP_CODE || null,
  SESSION_DAYS: 30,
  COOKIE_NAME: 'suemari_sid',
  // Em produção atrás de HTTPS, defina SUEMARI_SECURE_COOKIE=1
  SECURE_COOKIE: process.env.SUEMARI_SECURE_COOKIE ? process.env.SUEMARI_SECURE_COOKIE === '1' : HOSTED,
};
