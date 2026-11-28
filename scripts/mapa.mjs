#!/usr/bin/env node
// Gera docs/MAPA.md: o mapa do código (o que cada arquivo faz, tamanho, o que exporta e as seções do CSS
// com número de linha). Serve para achar o trecho certo sem abrir arquivos grandes inteiros.
// O npm run check já atualiza o mapa; também dá para rodar sozinho: npm run mapa
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'docs', 'MAPA.md');
const SKIP = new Set(['node_modules', '.git', 'data', 'data-demo', 'docs', '.github', '.claude']);
const walk = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true })
  .sort((a, b) => a.name.localeCompare(b.name))
  .flatMap((e) => (e.isDirectory() ? (SKIP.has(e.name) ? [] : walk(path.join(dir, e.name))) : [path.join(dir, e.name)]));

const kb = (n) => `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`;
const tok = (n) => `~${Math.round(n / 4 / 100) / 10}k tok`;

function describe(src) {
  // primeiro comentário do arquivo (// …, /** … */ ou <!-- … -->), em uma linha
  const lines = src.split('\n').slice(0, 12);
  const out = [];
  for (const l of lines) {
    const t = l.trim();
    if (/^('use strict'|"use strict"|#!)/.test(t) || !t) { if (out.length) break; continue; }
    const m = t.match(/^(?:\/\/+|\/\*\*?|\*(?!\/)|<!--)\s?(.*?)(?:\*\/|-->)?$/);
    if (!m || /^(import|const|export|function|module|require)/.test(t)) break;
    if (m[1] && !/^=+$/.test(m[1])) out.push(m[1].replace(/\s*\*\/$/, ''));
  }
  return out.join(' ').replace(/\s+/g, ' ').slice(0, 220);
}

function exportsOf(src, f) {
  const names = f.startsWith('public')
    ? [...src.matchAll(/^export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z0-9_$]+)/gm)].map((m) => m[1])
    : (src.match(/module\.exports\s*=\s*\{([^}]*)\}/)?.[1] || '').split(',').map((s) => s.split(':')[0].trim()).filter(Boolean);
  return names;
}

function cssSections(src) {
  return src.split('\n').flatMap((l, i) => {
    const m = l.match(/^\/\*\s*-*\s*(.+?)\s*-*\s*\*\/\s*$/);
    const name = m ? m[1].replace(/^=+\s*|\s*=+$/g, '') : '';
    return name ? [`${i + 1} ${name}`] : [];
  });
}

const files = walk('.').filter((f) => /\.(m?js|css|html|sql)$/.test(f));
let md = `# Mapa do código\n\nGerado por \`npm run mapa\` — não edite à mão. Tamanho em tokens é aproximado (bytes ÷ 4).\n` +
  `Arquivos grandes: procure pelo nome da função ou do seletor e leia só o trecho.\n`;
let dir = null;
for (const f of files) {
  const src = fs.readFileSync(path.join(root, f), 'utf8');
  const d = path.dirname(f);
  if (d !== dir) { dir = d; md += `\n## ${d === '.' ? '(raiz)' : d.split(path.sep).join('/')}\n\n`; }
  const size = Buffer.byteLength(src);
  const desc = f.endsWith('.css') || f.endsWith('.html') ? '' : describe(src);
  md += `- **${path.basename(f)}** · ${kb(size)} · ${tok(size)}${desc ? ` — ${desc}` : ''}\n`;
  if (/\.m?js$/.test(f)) {
    const ex = exportsOf(src, f);
    if (ex.length) md += `  - exporta: ${ex.join(', ')}\n`;
  }
  if (f.endsWith('.css') && size > 8000) {
    const s = cssSections(src);
    if (s.length) md += `  - seções (linha): ${s.join(' · ')}\n`;
  }
}

const old = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
if (old !== md) {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, md);
  console.log(`docs/MAPA.md atualizado (${kb(Buffer.byteLength(md))})`);
}
