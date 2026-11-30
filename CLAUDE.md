# Suemari — guia rápido para o Claude

App de finanças gamificado de um casal (Sue e Mari). Node ≥ 18 **sem dependências**: servidor em `node:http`
(`server.js` + `server/*.js`, CommonJS) e front em módulos ES sem build (`public/assets/js`).
Publicado na Vercel (`api/index.js`) com dados no Supabase; localmente grava em `data/db.json`.
Tudo em **português do Brasil**: interface, comentários, commits e respostas.

## Onde está cada coisa
- **Mapa completo:** `docs/MAPA.md` (gerado: descrição, tamanho em tokens, exports e seções do CSS com linha).
  Consulte o mapa antes de explorar pastas.
- **Regras de negócio puras:** `public/assets/js/domain.js` (meses, faturas, pontos) e `public/assets/js/fun.js`
  (previsão, acerto, retrospectiva). Testadas em `tests/domain.test.js`.
- **API:** `server/api.js` · validação: `server/validate.js` · banco: `server/db.js` · chat IA: `server/patolino.js`.
- **Decisões e porquês:** `docs/decisoes.md`. README tem funcionalidades, configuração (variáveis) e segurança.

## Arquivos grandes: leia só o trecho
`app.css` (~32k tokens), `patoanim.js` (~17k), `glyphs.js` (~12k, quase só desenhos SVG), `txform.js` (~9k).
Procure com Grep pelo seletor/função (ou pela linha da seção no `docs/MAPA.md`) e leia com offset/limit.
Não abra `glyphs.js` inteiro: para um ícone novo, procure um parecido pelo nome.

## Regras que não podem ser quebradas
- **Dinheiro em centavos inteiros** (`amountCents`). Nada de float para valores.
- **Escape todo texto** antes de pôr no HTML (`esc()` de `fmt.js`). CSP proíbe `<script>` inline e `onclick=`.
- **Surpresas:** o servidor mascara para a outra pessoa (`maskFor` em `server/api.js`, `tx.masked` no front).
  O valor ainda soma nos totais do mês, mas **nunca** pode aparecer sozinho: nada de total por dia, recorde,
  "maior gasto" ou contexto do chat que o revele. Filtre `!e.tx.masked` nesses lugares.
- **Sem emojis na interface:** `glyphs.js` troca automaticamente; páginas estáticas passam por
  `node scripts/bake-icons.mjs <arquivos.html>`.
- **E-mails reais** nunca no código (só em `SUEMARI_ALLOWED_EMAILS`).
- Sem dependências novas sem perguntar.

## Comandos
- `npm run check` — sintaxe de todo .js, regras de CSP, testes e atualiza `docs/MAPA.md` (~2 s, silencioso se ok).
  Roda sozinho no fim de cada resposta com mudanças (hook em `.claude/settings.json`).
- `npm test` · `npm run demo` (dados de exemplo, senha `demo123`) · `npm start`.

## Jeito de trabalhar
- **Uma issue por sessão.** O "Pronto quando" da issue é o critério de aceite. Commit cita a issue (`Fecha #12`).
- Commits em português, descrevendo o que mudou para quem usa o app (veja `git log`).
- Mudou uma regra importante ou decidiu algo não óbvio? Uma linha em `docs/decisoes.md`.
- Busca ampla em muitos arquivos: use o subagente `pesquisador` (só a conclusão volta para a conversa).

## Fluxo de modelos (Opus conselheiro · Sonnet programador · Haiku subagentes)
A conversa principal roda no **Sonnet**: escreve e roda o código. Chame os subagentes sem esperar pedido:
- **`planejador` (Opus) — montar o plano:** antes de tarefas com mais de um arquivo, regra de negócio, dados,
  segurança ou dúvida de abordagem. Siga o plano devolvido.
- **`depurador` (Opus) — erro que não sai:** quando um erro ou teste continuar falhando depois de 2 tentativas.
- **`revisor` (Opus) — revisar no final:** antes de cada commit que mudou código. Corrija o que ele apontar.
- **`pesquisador` (Haiku) — buscas e leituras:** achar onde algo está, ler logs ou saídas longas.
Pule planejador e revisor em mudanças triviais (texto, uma linha, README): custam mais do que economizam.
Se a sessão já estiver no Opus, não chame planejador/depurador/revisor: faça esse papel você mesmo.
