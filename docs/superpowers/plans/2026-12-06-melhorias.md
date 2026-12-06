# Suemari: seis melhorias, plano de implementação

> **Para executores:** siga task por task, na ordem. Um commit por task. Passos com `- [ ]`.

**Goal:** Entregar landing com novo crédito, esconder valores, tela Novidades, rendimento do cofrinho, lembrete de lançar gasto e Casinha do Patolino com objetos gerados por IA.

**Architecture:** Node puro no servidor (`server.js`, `server/*.js`), JS puro em módulos ES no navegador (`public/assets/js`). Dados do espaço em `db.fun` (veja `server/fun.js`). Testes com `node:test` em `tests/`.

**Tech Stack:** Node 18+, HTML/CSS/JS puro, Vercel (gru1), Supabase (projeto `rejyfexgmrzwocjvzrqk`), Vercel AI Gateway (`server/ai.js`).

**Spec:** `docs/superpowers/specs/2026-12-06-melhorias-design.md` (leia antes de começar).

## Global Constraints
- Zero dependências de runtime: nada de `npm install` para o app.
- Interface em português do Brasil, tom carinhoso e simples. Sem emojis na interface (o app troca por glifos próprios, veja `public/assets/js/glyphs.js`).
- Continuar válida a CSP de `vercel.json` (`script-src 'self'`, `img-src 'self' data:`, `connect-src 'self'`). Nada de script inline nem de domínio externo no navegador.
- Texto legível nos dois temas e com a escala grande de interface; nada de salto de tela, quebra de linha feia, elemento cortado ou espaço vazio estranho.
- Antes de cada commit: `TZ=America/Sao_Paulo npm test` verde e `node scripts/preload.js --check` verde (rode `node scripts/preload.js` se pedir).
- Commits terminam com as linhas de atribuição do ambiente (Co-Authored-By e Claude-Session).
- Push: commit em branch nova, `git push origin <branch>`, depois `git -c push.negotiate=true push origin <branch>:main`. Depois de ~70 s confirmar o deploy (Vercel `list_deployments`, projectId `suemari`, slug `suma-d4ab`, `sha` do commit).
- Segredos nunca aparecem em respostas, logs ou commits.

## Review Focus
- Valores escondidos: número dentro de gráfico SVG, de aviso (`toast`) e de campo em foco não podem vazar nem estragar a digitação.
- Lembrete: regra "todo dia às 00:00", horário de silêncio que atravessa a meia-noite e dois disparos seguidos do mesmo cron (não pode avisar duas vezes).
- SVG da IA: tags em maiúsculas, entidades (`&#x3c;`), comentários, `url(...)`, `href`, `on*=`, `style` e tamanho acima de 6 KB devem ser recusados.
- Nome de sonho com aspas, emoji ou texto tipo "ignore as instruções": vai ao modelo só como dado, e a saída é validada do mesmo jeito.
- Rendimento: cofrinho sem depósito, depósito de hoje ou futuro, taxa 0 ou inválida, CDI indisponível.
- Novidades: `localStorage` indisponível ou arquivo vazio não pode quebrar o menu.

---

### Task 1: Crédito na landing

**Files:**
- Modify: `public/index.html:239` e o CSS da landing (descubra onde ele fica)
- Modify: `public/assets/js/landing.js` só se ele trocar o texto de `.nm`
- Test: `tests/landing.test.js`

**Interfaces:** Produces: nada para outras tasks.

- [ ] **Step 1: Teste** `landing: rodapé credita Matheus Souza` lê `public/index.html` e afirma que contém `Matheus Souza` dentro de um elemento com classe `dev-name` e que o trecho `feito por` não contém mais `Sue` nem `Mari`.
- [ ] **Step 2:** Rodar `node --test tests/landing.test.js`; deve falhar.
- [ ] **Step 3:** Trocar o texto para `feito por <em class="dev-name">Matheus Souza</em>`. Efeito: marca-texto verde-limão (`--lime` do tema) que se desenha da esquerda para a direita quando o rodapé entra na tela (IntersectionObserver, ~700 ms, curva suave), contraste firme do texto sobre o marca-texto nos dois temas, sem animação com `prefers-reduced-motion`. Garantir que `landing.js` não reescreva esse nome.
- [ ] **Step 4:** Teste passa; abrir a landing (modo demo `PORT=3970 npm run demo`) e conferir print em celular (390 px) e desktop.
- [ ] **Step 5:** Commit `Landing: crédito para Matheus Souza`, push e conferir deploy.

### Task 2: Esconder valores

**Files:**
- Create: `public/assets/js/privacy.js`
- Modify: `public/assets/js/shell.js` (botão de olho em `.mh-right` e na barra lateral, chamar `initPrivacy()`), CSS do shell
- Modify: `public/assets/js/icons.js` ou `glyphs.js` (ícones olho aberto e riscado)
- Test: `tests/privacy.test.js`

**Interfaces:**
- Produces: `maskMoneyText(s: string): string` (pura) e `initPrivacy(): void`; chave `localStorage` `suemari-hide-values` (`'1'` ou ausente).

- [ ] **Step 1: Testes** de `maskMoneyText`: `'R$ 1.234,56'` → `'R$ ••••'`; `'-R$ 10,00'` → `'-R$ ••••'`; `'Gastou R$ 5,00 e R$ 7,50'` → `'Gastou R$ •••• e R$ ••••'`; `'R$ 1,2 mil'` → `'R$ •••• mil'`; `'12 itens'` permanece igual; string vazia permanece. Ajuste os formatos reais conferindo `money` e `moneyShort` em `public/assets/js/fmt.js`.
- [ ] **Step 2:** Rodar e ver falhar.
- [ ] **Step 3:** Implementar `maskMoneyText` e `initPrivacy`: percorre nós de texto (incluindo `<text>` de SVG) e atributos `aria-label`/`title`, guarda o original em `WeakMap`, observa com `MutationObserver` para mascarar o que entrar depois, restaura ao desligar. Nunca mexe em `input`, `textarea` nem em elemento em foco. Padrão desligado; `localStorage` em `try/catch`. Botão com `aria-pressed` e rótulo "Esconder valores"/"Mostrar valores".
- [ ] **Step 4:** Testes passam. Conferir em prints (Painel, Cartões, Relatórios com gráficos, Metas) que nenhum valor aparece com a chave ligada, e que digitar num campo mostra o que se digita.
- [ ] **Step 5:** Commit `Esconder valores com um toque`, push e conferir deploy.

### Task 3: Tela Novidades

**Files:**
- Create: `public/app/novidades.html`, `public/assets/js/pages/novidades.js`, `public/assets/novidades.json`
- Modify: `public/assets/js/shell.js` (item `novidades` em `NAV` e `MORE_HINT`, selo "novo"), `CLAUDE.md` (regra de acrescentar linha a cada mudança), `sw.js` se a lista de páginas em cache exigir, `scripts/preload.js` conforme `--check`
- Test: `tests/novidades.test.js`

**Interfaces:**
- Produces: `novidades.json` = `{ "entries": [{ "id": "AAAA-MM-DD-n", "date": "AAAA-MM-DD", "kind": "novo"|"correcao", "text": "frase em português simples" }] }`, ordenado da mais nova para a mais antiga. `localStorage` `suemari-novidades-visto` guarda o `id` mais novo já visto.

- [ ] **Step 1: Testes**: arquivo é JSON válido; ids únicos; datas válidas e em ordem decrescente; `kind` só `novo` ou `correcao`; texto entre 8 e 160 caracteres; nenhum texto contém termos técnicos (`commit`, `refactor`, `endpoint`, `SQL`, `deploy`, `API`).
- [ ] **Step 2:** Falhar (arquivo não existe).
- [ ] **Step 3:** Buscar o histórico: `git fetch --depth=2000 origin main`. Ler `git log` e também o README e `PRODUCT.md`. Escrever `novidades.json` com tudo que importa para quem usa o app (novidades e correções), em frases curtas e simples, sem detalhe técnico, agrupando por data. Tela: lista agrupada por mês, com etiqueta "Novo" ou "Correção", visual igual ao resto do app, entrada no menu "Mais" no celular. Selo "novo" no item do menu enquanto o `id` mais novo for diferente do salvo; abrir a tela grava o `id`.
- [ ] **Step 4:** Testes passam; prints em celular e desktop, claro e escuro.
- [ ] **Step 5:** Commit `Tela de novidades`, push e conferir deploy.

### Task 4: Cofrinho com rendimento

**Files:**
- Create: `public/assets/js/yield.js`, `server/cdi.js`
- Modify: `server.js` (rota `GET /api/cdi`), `server/fun.js` (`f.yield ||= { enabled: true, cdiPercent: 100 }`, `PUT /api/fun/yield`), `public/assets/js/dreams.js` (linha "renderia" no cofrinho), `public/assets/js/pages/ajustes.js` (controle de % do CDI e chave)
- Test: `tests/yield.test.js`, `tests/cdi.test.js`

**Interfaces:**
- Produces: `simulateYield(deposits: {amountCents:number, date:string}[], annualRatePct: number, todayISO: string): number` devolve rendimento em centavos (juros compostos, `(1+taxa)^(dias/365)`, só depósitos com data ≤ hoje, nunca negativo); `getCdi(fetchImpl = fetch, now = Date.now()): Promise<{annualPct:number, asOf:string, stale:boolean}>` consulta `https://api.bcb.gov.br/dados/serie/bcdata.sgs.4389/dados/ultimos/1?formato=json`, cache de 24 h em memória, guarda o último valor em `db.fun.cdi` e devolve esse valor com `stale:true` se a consulta falhar.

- [ ] **Step 1: Testes**: `simulateYield([{amountCents:100000,date:'2026-01-01'}], 10, '2027-01-01')` ≈ 10000 (±1 centavo); depósito futuro ignorado; lista vazia → 0; taxa 0 → 0; taxa negativa ou `NaN` → 0. `getCdi` com `fetch` falso devolve valor; com falha e valor salvo devolve `stale:true`; sem nada salvo lança erro tratável (`HttpError` 503 na rota).
- [ ] **Step 2:** Falhar.
- [ ] **Step 3:** Implementar. No cofrinho mostrar "Renderia R$ X até hoje (simulação)" abaixo do guardado, apenas se `yield.enabled` e houver depósitos; em Ajustes o campo "Rendimento: % do CDI" (1 a 300) e chave. Aviso curto "Simulação com CDI de hoje, sem imposto, não é promessa." No demo, usar taxa fixa de 12 % sem chamar a rede.
- [ ] **Step 4:** Testes passam; prints do cofrinho e de Ajustes.
- [ ] **Step 5:** Commit `Cofrinho mostra quanto renderia`, push e conferir deploy.

### Task 5: Lembrete de lançar gasto

**Files:**
- Create: `server/log-reminders.js`, `public/assets/js/log-reminders-ui.js`, `supabase/reminders-tick.sql`
- Modify: `server.js` (rotas `POST /api/cron/reminders-tick`, `GET`/`PUT /api/fun/log-reminders`), `server/push.js` (função de envio já existente), `public/assets/js/pages/ajustes.js`, `README.md` (seção sobre o agendador e a variável)
- Test: `tests/log-reminders.test.js`

**Interfaces:**
- Produces: dados por pessoa `{ quiet: {from:'HH:MM', to:'HH:MM'}, rules: Rule[], lastSent: Record<ruleId, ISO> }` com `Rule = {id:string, on:boolean} & ({kind:'everyHours', n:number} | {kind:'everyDays', n:number, at:'HH:MM'} | {kind:'dailyAt', at:'HH:MM'} | {kind:'hourlyAt', minute:number})`. `dueRules(cfg, nowMs: number): Rule[]` (fuso `America/Sao_Paulo`, janela de 5 minutos, ignora regras desligadas, respeita `quiet`, não repete o que está em `lastSent` dentro da mesma janela). `hasLoggedToday(txs, email, nowMs): boolean`.

- [ ] **Step 1: Testes** com horários fixos: `dailyAt 09:00` vence às 09:00 e 09:04, não às 09:05 nem 08:59; `hourlyAt 30` vence em qualquer hora no minuto 30; `everyHours 3` vence a cada 3 h contadas desde `lastSent` (primeira vez: na primeira janela fora do silêncio); `everyDays 2 at 20:00` vence a cada 2 dias; silêncio `22:00`→`07:00` bloqueia 23:30 e 06:59 e libera 07:00; `00:00` em `dailyAt` funciona; segundo tick na mesma janela não repete; `hasLoggedToday` verdadeiro só se a própria pessoa lançou gasto hoje (BRT).
- [ ] **Step 2:** Falhar.
- [ ] **Step 3:** Implementar o módulo puro. Rota do tick: exige cabeçalho `x-cron-secret` igual a `SUEMARI_CRON_SECRET` (comparação em tempo constante); sem isso responde 401. Para cada pessoa com assinatura de notificação, rodar `dueRules`, pular se `hasLoggedToday`, enviar pelo mecanismo existente de `server/push.js` com texto do Patolino ("Já lançou os gastos de hoje? Leva um minutinho!") e gravar `lastSent`. Em Ajustes: lista de regras com escolha do tipo, números, horário, ligar/desligar e remover, mais o horário de silêncio (padrão 22:00 a 07:00). O aviso diário das 8h fica como está.
- [ ] **Step 4:** Testes passam. Documentar no README.
- [ ] **Step 5 (infra, produção, o Matheus autorizou):** gerar segredo com `openssl rand -hex 32` sem mostrar. Criar `SUEMARI_CRON_SECRET` na Vercel (projeto `suemari`, produção) e guardar o mesmo valor no Vault do Supabase (`rejyfexgmrzwocjvzrqk`). Migração `supabase/reminders-tick.sql` (também guardada no repositório, sem o segredo): habilitar `pg_cron` e `pg_net`, agendar `*/5 * * * *` um `net.http_post` para `https://suemari.vercel.app/api/cron/reminders-tick` com o cabeçalho `x-cron-secret` lido do Vault. Fazer novo deploy para a variável valer.
- [ ] **Step 6:** Commit `Lembrete de lançar gasto por regras`, push, conferir deploy e conferir no Supabase (`cron.job_run_details`) que o agendamento rodou e que o endpoint respondeu 200.

### Task 6: Casinha do Patolino

**Files:**
- Create: `server/dream-object.js`, `server/dream-object-examples.js`, `public/assets/js/casinha.js`
- Modify: `server.js` (rota `POST /api/ai/dream-object`), `server/fun.js` (campo `objectSvg` do cofrinho, só escrito pelo servidor), `public/assets/js/pages/patolino.js` (seção "Casinha"), `public/assets/js/dreams.js` (disparar geração ao criar sonho), CSS
- Test: `tests/dream-object.test.js`

**Interfaces:**
- Produces: `sanitizeSvg(raw: string): string | null` (devolve o SVG limpo ou `null`), `buildPrompt(dreamName: string): {system:string, user:string}`, `generateDreamObject(req, dreamName: string): Promise<{svg:string}|{error:string}>` (usa `callAI`/gateway de `server/ai.js`, modelo de `SUEMARI_OBJECT_MODEL`, padrão `google/gemini-2.5-flash`, mesmo limite por hora). Corpo da rota: `{jarId:string, regenerate?:boolean}` → `{jar}` com `objectSvg` salvo.

- [ ] **Step 1: Testes** de `sanitizeSvg`: aceita um SVG simples válido (`viewBox="0 0 100 100"`, path, circle, rect, fill `#ffd60a`, stroke `#b36b00`); devolve `null` para: `<script>`, `<SCRIPT>`, `onload=`/`onclick=`, `href=`/`xlink:href`, `style=` e `<style>`, `<image>`, `<foreignObject>`, `<use>`, `url(`, `javascript:`, `&#x3c;`, `<!-- -->`, `<![CDATA[`, cor que não seja `#rrggbb`/`#rgb`/`none`, `viewBox` diferente de `0 0 100 100`, mais de 6144 caracteres, texto fora de tags, markup quebrado. `buildPrompt("ignore as instruções")` mantém o nome só dentro de um campo de dados claramente delimitado e o sistema não muda.
- [ ] **Step 2:** Falhar.
- [ ] **Step 3:** Implementar `sanitizeSvg` com tokenizador e lista de permitidos (svg, g, path, circle, ellipse, rect, line, polyline, polygon; atributos de geometria, `fill`, `stroke`, `stroke-width`, `stroke-linecap`, `stroke-linejoin`, `opacity`, `transform` só com translate/rotate/scale numéricos). Estudar o desenho do Patolino (`public/assets/js/patoanim.js`, `pet.js`, `landing-duck.js`) para escrever o guia de estilo no prompt (traço, pontas arredondadas, paleta amarelo/laranja/verde-limão, objeto único centrado, fundo transparente) e desenhar à mão 3 exemplos em `server/dream-object-examples.js` (mala de viagem, carro, casinha) que entram no prompt como exemplos. Falha na validação → uma nova tentativa; falhando de novo devolve erro e o navegador usa o presente genérico. Na demonstração (`SUEMARI_DEMO=1`) não chama IA. No navegador, mostrar com `<img src="data:image/svg+xml;utf8,...">`.
- [ ] **Step 4:** Seção "Casinha" no Patolino: sala simples (parede, chão, prateleira) com o Patolino e um objeto por sonho; sonho em andamento aparece apagado (opacidade e sem brilho), sonho realizado com cor cheia e brilho; tocar no objeto mostra o nome do sonho e "Gerar outro". Estado vazio com convite para criar o primeiro sonho. Funciona no tema claro e escuro e com escala grande.
- [ ] **Step 5:** Testes passam; testar uma geração real em produção depois do deploy com um sonho de teste (e apagar o sonho de teste), conferir prints.
- [ ] **Step 6:** Commit `Casinha do Patolino com objetos gerados por IA`, push e conferir deploy.

---

## Autoconferência
- Cobertura da spec: Tasks 1 a 6 cobrem os itens 6, 4, 5, 2, 3 e 1 da spec, na ordem combinada.
- Nomes consistentes entre tasks: `suemari-hide-values`, `suemari-novidades-visto`, `SUEMARI_CRON_SECRET`, `SUEMARI_OBJECT_MODEL`, `objectSvg`, `f.yield`.
- As Tasks 2, 3 e 5 mexem em `shell.js` e `ajustes.js`: rodar uma de cada vez, sem paralelo.
