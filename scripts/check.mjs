#!/usr/bin/env node
// Checagem rápida do projeto (~2 s): sintaxe de todo .js, regras de segurança das páginas, testes
// e atualização do docs/MAPA.md.
// Em silêncio quando está tudo certo; só imprime o que falhou. Uso: npm run check
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];
const walk = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => {
  const rel = path.join(dir, e.name);
  if (e.isDirectory()) return ['node_modules', '.git', 'data', 'data-demo'].includes(e.name) ? [] : walk(rel);
  return [rel];
});
const files = walk('.');

// 1) sintaxe: navegador (public/) e .mjs são módulos ES; o servidor é CommonJS
for (const f of files.filter((x) => /\.(m?js)$/.test(x))) {
  const esm = f.startsWith(`public${path.sep}`) || f.endsWith('.mjs');
  const r = esm
    ? spawnSync(process.execPath, ['--input-type=module', '--check'], { input: fs.readFileSync(path.join(root, f)), encoding: 'utf8' })
    : spawnSync(process.execPath, ['--check', path.join(root, f)], { encoding: 'utf8' });
  if (r.status !== 0) problems.push(`sintaxe ${f}\n${(r.stderr || '').trim().split('\n').slice(0, 5).join('\n')}`);
}

// 2) páginas: a Content Security Policy proíbe script inline e handlers onclick=…
for (const f of files.filter((x) => x.endsWith('.html'))) {
  const html = fs.readFileSync(path.join(root, f), 'utf8');
  if (/<script(?![^>]*\ssrc=)[^>]*>/i.test(html)) problems.push(`CSP ${f}: <script> sem src (a CSP bloqueia script inline)`);
  if (/\son[a-z]+\s*=\s*["']/i.test(html)) problems.push(`CSP ${f}: atributo on…= (a CSP bloqueia handlers inline)`);
}

// 3) testes (saída completa só se falhar)
const t = spawnSync(process.execPath, ['--test'], { cwd: root, encoding: 'utf8' });
if (t.status !== 0) problems.push(`testes falharam\n${(t.stdout + t.stderr).split('\n').filter((l) => /not ok|Error|assert|expected|actual|✖/.test(l)).slice(0, 40).join('\n')}`);

// 4) mapa do código sempre em dia (docs/MAPA.md), sem gastar IA para isso
const m = spawnSync(process.execPath, [path.join(root, 'scripts', 'mapa.mjs')], { cwd: root, encoding: 'utf8' });
if (m.status !== 0) problems.push(`mapa\n${m.stderr.trim()}`);
else if (m.stdout.trim()) console.log(m.stdout.trim());

if (problems.length) {
  console.error(`✖ ${problems.length} problema(s):\n\n${problems.join('\n\n')}`);
  process.exit(1);
}
console.log('✔ check ok');
