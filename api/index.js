'use strict';
// Função da Vercel: todas as rotas que não são arquivos estáticos caem aqui.
const fs = require('node:fs');
const path = require('node:path');

// Demonstração pública: cria (e renova a cada 6 horas) os dados fictícios na pasta temporária.
if (process.env.SUEMARI_DEMO === '1') {
  const dir = process.env.SUEMARI_DATA_DIR || '/tmp/suemari-demo';
  process.env.SUEMARI_DATA_DIR = dir;
  const file = path.join(dir, 'db.json');
  let fresh = false;
  try { fresh = Date.now() - fs.statSync(file).mtimeMs < 6 * 3600e3; } catch { /* ainda não existe */ }
  if (!fresh) require('../scripts/seed-demo.js');
}

const { handler } = require('../server');
module.exports = handler;
