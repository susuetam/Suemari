#!/usr/bin/env node
'use strict';
// Sobe o Suemari com dados de demonstração (pasta data-demo/). Funciona em Windows, macOS e Linux.
const path = require('node:path');
process.env.SUEMARI_DATA_DIR = path.resolve(__dirname, '..', 'data-demo');
process.env.SUEMARI_SETUP_CODE = process.env.SUEMARI_SETUP_CODE || '123456';
require('./seed-demo.js');
console.log('ℹ Modo demonstração: entre com qualquer um dos dois e-mails e a senha demo123');
require('../server.js').start();
