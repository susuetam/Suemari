'use strict';
/**
 * Chat do Patolino: repassa a pergunta + um resumo dos dados do casal (montado no navegador,
 * só com o que a pessoa já pode ver) para um modelo de IA via Vercel AI Gateway.
 * Sem credencial disponível, responde { ai: false } e o navegador usa o motor local.
 */
const db = require('./db');
const GATEWAY = 'https://ai-gateway.vercel.sh/v1/chat/completions';
const MODELS = (process.env.PATOLINO_MODEL || 'anthropic/claude-sonnet-5.5,anthropic/claude-haiku-5.5').split(',').map((s) => s.trim()).filter(Boolean);

// Limites por pessoa (protegem o crédito da IA):
// - rajada: 12 perguntas por minuto, na memória do servidor (barato, segura o clique repetido);
// - diário: PATOLINO_DAILY_LIMIT perguntas por dia, contado no banco, então vale mesmo com
//   vários servidores da Vercel no ar (a memória sozinha zera a cada instância nova).
const DAILY = Math.max(1, Number(process.env.PATOLINO_DAILY_LIMIT) || 60);
const hits = new Map();
function burstOk(email) {
  const now = Date.now();
  const list = (hits.get(email) || []).filter((t) => now - t < 60_000);
  if (list.length >= 12) return false;
  list.push(now);
  hits.set(email, list);
  return true;
}

const SYSTEM = (name, who, today) => `Você é ${name}, o pato de estimação do Suemari, um app de finanças gamificado de um casal (Sue e Mari).
Você está conversando com ${who}. Hoje é ${today}.
Personalidade: carinhoso, divertido, leve, às vezes solta um "quack". Fala português do Brasil, frases curtas e claras.
Regras:
- Responda com base nos DADOS abaixo (gerados agora pelo app). Se a informação não estiver nos dados, diga que não sabe e sugira onde ver no app (Painel, Histórico, Cartões, Metas, Relatórios, Placar).
- Nunca invente valores. Use R$ com vírgula (ex.: R$ 1.234,56).
- Respostas de até ~120 palavras. Pode usar listas curtas com "-". Não use emojis.
- Dicas de economia são bem-vindas, mas sem julgar. Você não é consultor financeiro: para investimentos, dê informação geral e sugira procurar um profissional.
- Gastos marcados como surpresa não aparecem nos dados: não especule sobre eles.`;

async function chat({ body, req }, session) {
  const msgs = Array.isArray(body?.messages) ? body.messages.slice(-12) : [];
  const clean = msgs
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1500) }));
  if (!clean.length || clean[clean.length - 1].role !== 'user') return { ai: false, reason: 'sem pergunta' };
  const context = String(body?.context || '').slice(0, 24_000);
  const name = String(body?.petName || 'Patolino').slice(0, 20);

  if (process.env.SUEMARI_DEMO === '1') return { ai: false, reason: 'demonstração' };
  const token = process.env.AI_GATEWAY_API_KEY || req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN;
  if (!token) return { ai: false, reason: 'sem credencial' };
  if (!burstOk(session.email)) return { ai: false, reason: 'muitas perguntas seguidas' };
  try {
    const used = await db.bump(`rate-patolino-${new Date().toISOString().slice(0, 10)}`, session.email);
    if (used > DAILY) return { ai: false, reason: 'limite diário de perguntas' };
  } catch (e) {
    // sem conseguir contar, não arrisca o crédito: responde pelo motor local
    console.warn('[patolino] contador indisponível:', e.message);
    return { ai: false, reason: 'contador indisponível' };
  }

  // cache_control: dentro de uma conversa o sistema + dados se repetem a cada pergunta; com o cache
  // da Anthropic (via Gateway) as repetições custam uma fração da entrada normal por ~5 minutos.
  const messages = [{ role: 'system', content: `${SYSTEM(name, session.user?.name || 'o casal', body?.today || '')}\n\nDADOS DO APP (JSON):\n${context}`, cache_control: { type: 'ephemeral' } }, ...clean];
  let lastErr = '';
  for (const model of MODELS) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 25_000);
      const r = await fetch(GATEWAY, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages, max_tokens: 600, temperature: 0.6 }),
        signal: ctrl.signal,
      });
      clearTimeout(t);
      const data = await r.json().catch(() => ({}));
      if (!r.ok) { lastErr = `${r.status} ${data?.error?.message || ''}`.trim(); continue; }
      const reply = data?.choices?.[0]?.message?.content;
      if (reply) {
        // uma linha por resposta nos logs da Vercel: base para medir consumo e acerto do cache
        const u = data.usage || {};
        console.log(`[patolino] uso model=${model} in=${u.prompt_tokens ?? '?'} cache=${u.prompt_tokens_details?.cached_tokens ?? 0} out=${u.completion_tokens ?? '?'}`);
        return { ai: true, reply: String(reply).trim(), model };
      }
      lastErr = 'resposta vazia';
    } catch (e) {
      lastErr = e.name === 'AbortError' ? 'tempo esgotado' : e.message;
    }
  }
  console.warn('[patolino] IA indisponível:', lastErr);
  return { ai: false, reason: lastErr };
}

module.exports = { patolinoChat: chat };
