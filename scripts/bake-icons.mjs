// Troca emojis das páginas HTML estáticas por ícones SVG (roda uma vez; o resto é feito no navegador).
import fs from 'node:fs';
import { emojiHtml, stripEmoji } from '../public/assets/js/glyphs.js';
const files = process.argv.slice(2);
for (const f of files) {
  let s = fs.readFileSync(f, 'utf8');
  const before = s;
  s = s.replace(/<title>([\s\S]*?)<\/title>/g, (m, t) => `<title>${stripEmoji(t)}</title>`);
  s = s.replace(/(\s(?:content|title|aria-label|alt|placeholder|value)=")([^"]*)"/g, (m, a, v) => `${a}${stripEmoji(v)}"`);
  s = s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|([^<]+)/g, (m, text) => (text ? emojiHtml(text) : m));
  if (s !== before) { fs.writeFileSync(f, s); console.log('ok', f); }
}
