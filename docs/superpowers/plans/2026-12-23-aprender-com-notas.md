# Suemari aprende com as notas: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development. Execução pelo subagente `executor` (Sonnet), conforme o CLAUDE.md. Passos com `- [ ]`.

**Goal:** Correções de loja e de item feitas numa nota lida passam a valer nas próximas leituras.

**Architecture:** A IA devolve também o texto impresso. Um módulo puro (`server/learn.js`) aplica os apelidos depois da leitura e aprende ao salvar. Os apelidos ficam no registro do espaço (`db.aliases`), sem tabela nova.

**Tech Stack:** Node sem dependências, `node --test`, JS puro no navegador.

**Spec (aprovado no chat):** IA devolve razão social, CNPJ e texto de cada item. Loja reconhecida por CNPJ ou razão social. Item: mesmo texto na mesma loja. Aprende sozinho ao salvar, para o casal. Aviso diz quais itens conferir. Renomear loja leva os apelidos. Sem fatura/extrato. Itens só aprendem com a mesma quantidade de linhas. Troca feita por código (a alternativa, mandar a lista para a IA, foi descartada porque ela pode ignorar).

## Global Constraints
- Sem dependências novas. Textos da interface em português simples.
- `db.aliases` nunca vai para o navegador (fora do bootstrap).
- No máximo 500 apelidos de loja e 500 de item (sai o mais antigo).
- `npm test` e `node scripts/preload.js --check` passando.

## Review Focus
1. CNPJ da maquininha ou do app de entrega no lugar da loja: uma nova correção precisa sobrescrever o apelido.
2. Linha apagada e outra digitada, mantendo a contagem, ou linhas reordenadas: linha que só mudou de lugar não ensina.
3. Nota sem CNPJ, sem razão social ou sem loja: não quebra e não cria chave vazia.
4. Loja salva em branco: não aprende loja nem item.
5. `learn` forjado ou gigante no corpo da requisição: é cortado e ignorado sem erro.

### Task 1: `server/learn.js`
**Files:** Create `server/learn.js`, `tests/learn.test.js`. Modify `server/db.js` (`normalize`: `d.aliases ||= {}; d.aliases.stores ||= {}; d.aliases.items ||= {};`).

**Interfaces (Produces):**
- `read = { merchant, legal, cnpj, items: [{ raw, line }] }`
- `cleanRead(x) -> read | null` (textos até 80, CNPJ só se tiver 14 dígitos, até 60 itens)
- `applyAliases(aliases, receipt) -> receipt` (troca `merchant`, `items`, `read.items[].line`, e `name` se for igual à loja lida)
- `learnFrom(aliases, read, saved: { merchant, description }) -> void`
- `renameAliases(aliases, fromKey: string, to: string) -> void`

Chaves de loja, nesta ordem de busca: `c:<cnpj>`, `n:<mkey(legal)>`, `m:<mkey(merchant lido)>`. Chave de item: `mkey(loja final) + '|' + mkey(raw)`. O prefixo de quantidade (`/^\d+x\s+/`) não entra no apelido e é mantido na aplicação.

- [ ] Escrever testes em `tests/learn.test.js`:
  - `loja: corrige uma vez e vale depois`: aprende `{merchant:'Sendas Distribuidora', cnpj:'06057223000100'}` salvo como `Assaí`; nova leitura com o mesmo CNPJ e outro texto devolve `Assaí`.
  - `item: mesmo texto na mesma loja`: `raw:'HAMBURGUER MAT 150G'`, lido `2x Hambúrguer Mate 150g`, salvo `2x Hambúrguer Maturatta 150g`; próxima leitura com `3x` devolve `3x Hambúrguer Maturatta 150g`; em outra loja fica como lido.
  - Um teste para cada item do Review Focus (o 1 espera o apelido novo; 2 a 5 esperam `aliases` sem entrada indevida).
  - `renomear leva os apelidos`: depois de `renameAliases(a, 'assai', 'Assaí Taquara')`, a loja e os itens usam o nome novo.
- [ ] Rodar `node --test tests/learn.test.js`: FAIL.
- [ ] Implementar (usar `merchantKey` e `canonicalMerchant` de `server/merchants.js`). Itens só quando `linhas salvas === read.items.length`; pular linha igual a outra linha lida.
- [ ] Rodar de novo: PASS. Commit.

### Task 2: leitura e gravação no servidor
**Files:** Modify `server/ai.js`, `server/api.js`, `tests/ai-clean.test.js`, `tests/api.test.js`.

**Interfaces:** `cleanReceipt(j, cards)` passa a devolver `read` e `doubts: string[]`; `items` continua `string[]`. Aceita item como texto ou `{raw, name, doubt}`.

- [ ] Testes: `IA: item com texto impresso e dúvida` (`doubts` contém o nome; `read.items[0].raw` preservado); item em texto simples continua funcionando; no `api.test.js`, `POST /api/transactions` com `learn` grava em `aliases.stores` e o bootstrap não contém `aliases`.
- [ ] Rodar: FAIL.
- [ ] Prompt: acrescentar `"legalName"`, `"cnpj"` e `"items":[{"raw":"texto exato impresso","name":"nome legível","doubt":true|false}]`, com a regra: se a abreviação for ambígua, manter a palavra como está impressa e marcar `doubt`, sem chutar. Subir `max_tokens` de 1500 para 3000.
- [ ] `aiRoutes` chama `applyAliases(db.aliases, r)` antes de responder (`store.get()`).
- [ ] `POST /api/transactions`: `learnFrom(db.aliases, cleanRead(body.learn), tx)` antes do `save`, só para gasto.
- [ ] `PUT /api/merchants`: `renameAliases(db.aliases, from, to)`.
- [ ] `npm test`: PASS. Commit.

### Task 3: navegador e novidade
**Files:** Modify `public/assets/js/scan.js`, `public/assets/js/txform.js`, `public/assets/novidades.json`.

**Interfaces:** `openTxForm({ kind, preset, learn })`.

- [ ] `scan.js`: passar `learn` com só os itens que couberam na descrição (`fitItems`); se `r.doubts.length`, o aviso termina com `Confere: <até 3 nomes>.`
- [ ] `txform.js`: incluir `learn` no corpo só em lançamento novo de gasto; descartar ao trocar para receita ou ao salvar o segundo lançamento ("salvar e lançar outro").
- [ ] Linha no topo de `novidades.json`, no formato existente: "O Patolino aprende: corrigiu o nome da loja ou de um produto de uma nota? Na próxima ele já vem certo."
- [ ] `npm test` e `node scripts/preload.js --check`: PASS. Commit.
