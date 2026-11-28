#!/usr/bin/env node
// Hook "Stop" do Claude Code: quando o Claude termina uma resposta e há arquivos mudados,
// roda o npm run check. Se falhar, devolve o erro (código 2) para o Claude corrigir antes de parar.
// Sem mudanças, ou se já está numa segunda volta do mesmo hook, não faz nada.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
let input = {};
try { input = JSON.parse(await new Response(process.stdin).text() || '{}'); } catch { /* sem entrada */ }
if (input.stop_hook_active) process.exit(0);

const st = spawnSync('git', ['status', '--porcelain', '--', '.', ':!docs/MAPA.md'], { cwd: root, encoding: 'utf8' });
if (st.status !== 0 || !st.stdout.trim()) process.exit(0);

const r = spawnSync(process.execPath, [path.join(root, 'scripts', 'check.mjs')], { cwd: root, encoding: 'utf8' });
if (r.status !== 0) {
  process.stderr.write(`npm run check falhou — corrija antes de terminar:\n${r.stderr || r.stdout}`);
  process.exit(2);
}
