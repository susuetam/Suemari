'use strict';
// Uma única fonte de verdade para movimento reduzido: a classe html.reduce-motion (ver motion.js).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const base = path.join(__dirname, '../public/assets');
const MSG = 'use a classe `html.reduce-motion` (ajuste Animações do app) em vez de consultar o sistema';
const permitidos = new Set(['motion.js', 'pages/ajustes.js', 'diagnostico.js']);

function jsFiles(dir, rel = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? jsFiles(path.join(dir, e.name), rel + e.name + '/') : e.name.endsWith('.js') ? [rel + e.name] : []);
}

test('CSS não usa @media prefers-reduced-motion', () => {
  const dir = path.join(base, 'css');
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.css'))) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    assert.ok(!src.includes('prefers-reduced-motion'), `css/${f} contém prefers-reduced-motion: ${MSG}`);
  }
});

test('JS não consulta matchMedia de prefers-reduced-motion (exceto motion, ajustes e diagnóstico)', () => {
  for (const f of jsFiles(path.join(base, 'js')).filter((n) => !permitidos.has(n))) {
    const src = fs.readFileSync(path.join(base, 'js', f), 'utf8');
    assert.ok(!/matchMedia\(\s*['"`]\(prefers-reduced-motion/.test(src), `js/${f} consulta matchMedia('(prefers-reduced-motion: ${MSG}`);
  }
});
