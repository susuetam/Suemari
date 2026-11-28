# Decisões do projeto

Uma linha por decisão: o quê, por quê e quando. A mais nova em cima. Serve de memória entre sessões
(o Claude lê isto em vez de redescobrir o motivo de cada escolha no código).

- **2026-11-28 · Chat do Patolino: conversa simples é respondida no navegador.** Oi, piada, obrigado e
  "quem é você" (mensagens curtas) não dependem dos dados, então não vão para a IA. Perguntas sobre dinheiro
  continuam indo para a IA: as regras do motor local são amplas demais para responder sozinhas com qualidade.
- **2026-11-28 · Chat: cache de prompt no sistema + dados** (`cache_control: ephemeral`, ~5 min). Numa conversa
  o mesmo contexto se repete a cada pergunta. Cada resposta grava uma linha `[patolino] uso …` nos logs
  (tokens de entrada, cache e saída) para medir o efeito.
- **2026-11-28 · Chat: Sonnet 5.5 com Haiku 5.5 de reserva.** Mesmo preço do Sonnet 5 que estava antes, mais
  novo. Trocar o principal pelo Haiku (bem mais barato) só depois de comparar respostas com perguntas reais.
- **2026-11-28 · Chat: limite diário por pessoa contado no banco** (`PATOLINO_DAILY_LIMIT`, padrão 60). O
  limite só em memória não vale na Vercel, onde cada instância começa do zero.
- **2026-11-28 · Surpresas fora de tudo que é "por dia".** Total do dia no Histórico, calendário de calor e
  recordes da retrospectiva ignoram lançamentos mascarados (o dia mostra "+ 🎁"). O total do mês continua
  contando a surpresa, para orçamento e tetos ficarem certos.
- **Valores em centavos inteiros** em todo lugar (sem float).
- **Sem dependências e sem build:** roda em qualquer Node ≥ 18 e publica sem etapa de compilação.
- **Banco numa linha JSON com versão otimista** (Supabase): simples e sem conflito silencioso entre instâncias.
