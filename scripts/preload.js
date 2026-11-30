#!/usr/bin/env node
'use strict';
// Gera <link rel="modulepreload"> em cada página do app com todos os módulos que ela usa.
// Sem isso o navegador descobre os imports em camadas (painel.js → shell.js → store.js…),
// uma ida ao servidor por camada. Rode depois de mudar imports: node scripts/preload.js
const fs = require('node:fs');
const path = require('node:path');
const PUB = path.join(__dirname, '..', 'public');
const graph = (file, seen = new Set()) => {
  if (seen.has(file)) return seen;
  seen.add(file);
  const src = fs.readFileSync(path.join(PUB, file), 'utf8');
  for (const m of src.matchAll(/^\s*import\s+(?:[^'"]*?\sfrom\s+)?['"](\.{1,2}\/[^'"]+)['"]/gm)) {
    graph(path.posix.normalize(path.posix.join(path.posix.dirname(file), m[1])), seen);
  }
  return seen;
};
const check = process.argv.includes('--check');
let n = 0, stale = [];
for (const dir of ['app', '.']) {
  for (const f of fs.readdirSync(path.join(PUB, dir)).filter((x) => x.endsWith('.html'))) {
    const p = path.join(PUB, dir, f);
    let html = fs.readFileSync(p, 'utf8');
    const m = html.match(/<script type="module" src="\/([^"]+)"><\/script>/);
    if (!m) continue;
    const mods = [...graph(m[1])].slice(1).sort();
    const block = `<!-- preload:start -->\n${mods.map((x) => `  <link rel="modulepreload" href="/${x}">`).join('\n')}\n  <!-- preload:end -->`;
    html = html.replace(/\s*<!-- preload:start -->[\s\S]*?<!-- preload:end -->/, '');
    html = html.replace('</head>', `  ${block}\n</head>`);
    if (check) { if (html !== fs.readFileSync(p, 'utf8')) stale.push(f); } else fs.writeFileSync(p, html);
    n++;
  }
}
if (check && stale.length) { console.error(`modulepreload desatualizado em: ${stale.join(', ')} — rode node scripts/preload.js`); process.exit(1); }
console.log(check ? `modulepreload ok em ${n} páginas` : `modulepreload atualizado em ${n} páginas`);
