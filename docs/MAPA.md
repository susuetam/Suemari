# Mapa do código

Gerado por `npm run mapa` — não edite à mão. Tamanho em tokens é aproximado (bytes ÷ 4).
Arquivos grandes: procure pelo nome da função ou do seletor e leia só o trecho.

## api

- **index.js** · 0.7 KB · ~0.2k tok — Função da Vercel: todas as rotas que não são arquivos estáticos caem aqui.

## public

- **404.html** · 1.3 KB · ~0.3k tok

## public/app

- **ajustes.html** · 1.2 KB · ~0.3k tok
- **cartoes.html** · 1.2 KB · ~0.3k tok
- **historico.html** · 1.2 KB · ~0.3k tok
- **metas.html** · 1.2 KB · ~0.3k tok
- **painel.html** · 1.2 KB · ~0.3k tok
- **patolino.html** · 1.2 KB · ~0.3k tok
- **placar.html** · 1.2 KB · ~0.3k tok
- **relatorios.html** · 1.2 KB · ~0.3k tok
- **retrospectiva.html** · 1.2 KB · ~0.3k tok

## public/assets/css

- **app.css** · 126 KB · ~32.4k tok
  - seções (linha): 6 barra lateral · 31 topo · 43 FAB · 55 navegação inferior (celular) · 76 grades · 90 KPIs · 103 placar compacto (painel) · 120 lista de lançamentos · 145 contas a vencer · 153 filtros · 162 gráficos · 204 metas · 225 placar · 270 "Paguei" — caixinha de pagamento das contas · 282 lista "Contas do mês" no painel · 303 Movimento (área logada) · 304 menu e botão "+" ficam parados na troca de página; a pílula ativa desliza até o novo item · 316 entrada da página: cartões em cascata · 319 barras crescem a partir da esquerda; gráficos sobem da base · 329 troca de mês: desliza para o lado · 338 cartões levantam de leve ao passar o mouse · 347 caixinha "Paguei": pulso ao marcar · 351 botão "+" respira de leve para chamar atenção, sem incomodar · 356 iPhone como app (tela de início): respeita a barra de gestos · 364 data e horário em cada gasto · 368 filtros do histórico · 397 App Cartões · 503 tema escuro: ajustes da área logada · 520 botão de tema · 528 cartões em vetor · 567 adiantamento de fatura · 604 editar só um mês · 641 luzes suaves no fundo: é o que o vidro "refrata" · 688 botão de recolher (bolinha de vidro na borda) · 700 recolhida: só os ícones · 710 durante a animação, nada de "pulos" de layout · 762 ícones SVG, quadradinho de pago e alinhamento das linhas · 787 botão "Paguei a fatura" com o quadradinho · 793 botões do app Cartões: arrumados em grade · 807 nada de arrastar a página para o lado no celular (cartões em leque, luzes do fundo…) · 827 editar só um mês: esconde o que faz repetir (vira um lançamento avulso daquele mês) · 840 pato · 900 previsão + dá pra comprar · 931 acerto · 945 mural · 967 aposta · 982 reações · 997 surpresa · 1002 cofrinhos · 1044 desafios · 1063 calendário de calor · 1089 detetive de assinaturas · 1094 retrospectiva · 1258 brilho colorido em volta: sombras (não são cortadas em quadrado como o blur) · 1300 guarda-roupa do Patolino · 1309 janelas nunca passam da largura da tela · 1371 brincar · 1393 chat · 1426 guarda-roupa · 1453 barra de salvar: uma linha só, nunca quebra · 1482 ícones dentro de avatares: sempre traço escuro (contraste em qualquer fundo) · 1484 metas: título com espaço, etiqueta embaixo do título e ações à direita · 1493 com a barra de salvar aberta, o botão + sai da frente · 1496 estabelecimentos já usados (memória do formulário) · 1503 estabelecimentos: chips quebram linha (nada escondido para o lado) + painel com busca, editar e apagar
- **base.css** · 18 KB · ~4.6k tok
  - seções (linha): 70 toque: sem atraso de duplo toque e sem o flash cinza do celular · 72 atalho de teclado: aparece só quando recebe foco · 82 botões · 112 formulários · 132 segmentado (radio em pílulas) · 143 chips de escolha (categorias, métodos) · 161 cartões e etiquetas · 187 barra de progresso · 195 toasts, modais · 231 +pontos flutuantes · 244 conquista desbloqueada · 261 animações reduzidas: escolha em Ajustes (padrão: ligadas) · 264 figurinhas de avatar (ex.: patos) · 270 Movimento (compartilhado) · 271 troca suave entre páginas do site (navegadores com View Transitions) · 288 Tema escuro · 323 textos sobre o verde-limão continuam escuros · 331 troca de tema: círculo que se expande a partir do botão · 335 Ícones vetoriais (substituem emojis) · 340 No escuro, ícones com preenchimento ficam como adesivos (contorno escuro sobre a cor).
- **landing.css** · 14 KB · ~3.5k tok
  - seções (linha): 11 landing · 104 login · 132 Movimento (landing e login) · 140 o marca-texto verde "passa" sobre a palavra · 162 login: cada etapa entra deslizando · 170 tema escuro: landing
- **login.css** · 15 KB · ~3.7k tok
  - seções (linha): 19 fundo vivo · 36 estrutura · 46 herói: mascote, título, faixa · 80 cartão de vidro com o formulário · 91 brilho que contorna o cartão · 141 preenchimento automático do navegador sem o fundo amarelo · 147 botão principal com brilho passando e seta que anda · 166 sucesso: o patinho comemora · 171 telas grandes: herói à esquerda, cartão à direita · 180 celular: topo compacto para o formulário aparecer sem rolar · 195 destaque "sem DR.": respiro em volta do texto e distância da linha de cima

## public/assets/js

- **api.js** · 0.9 KB · ~0.2k tok — Cliente HTTP da API. Em 401 manda para o login.
  - exporta: ApiError, api
- **avatars.js** · 0.7 KB · ~0.2k tok — Avatares: emojis comuns ou figurinhas próprias do Suemari (desenhos em /assets/avatars).
  - exporta: STICKERS, avatarHtml, avatarText
- **cardart.js** · 3.6 KB · ~0.9k tok — Cartões desenhados em vetor (HTML + SVG): nítidos em qualquer tela, sem foto.
  - exporta: LOOK, cardOwner, ownerAvatars, cardArt
- **charts.js** · 5.3 KB · ~1.4k tok — Gráficos leves em SVG/HTML, sem bibliotecas. Marcas finas, rótulos diretos, tooltip no hover.
  - exporta: hbars, splitBar, groupedBars
- **domain.js** · 28 KB · ~7.2k tok — Regras de negócio puras: competência das parcelas, totais, metas, pontos, conquistas e níveis. Nada aqui mexe na tela — dá para testar isolado.
  - exporta: isAuto, isRecurringIncome, monthlyStartYm, monthCents, entriesFor, isMonthly, monthlyActiveIn, upcomingAuto, allEntries, monthEntries, totals, sumBy, monthsWithData, isClosed, matchesDuel, goalStatus, RULES, pointEvents, scoreboard, champions, level, streak, achievements, upcomingBills, fixedToCopy, occurrence, monthBills, CARD_KEYS, cardInvoiceDue, cardInvoices, cardUsage, cardInsights
- **dreams.js** · 18 KB · ~4.6k tok — Cofrinhos de sonho e desafios da semana (página Metas).
  - exporta: jarsSection, challengesSection, bindDreams
- **fmt.js** · 3.8 KB · ~1k tok — Formatação (pt-BR) e utilitários de data. Datas são sempre strings "AAAA-MM-DD" e meses "AAAA-MM" — nada de fuso horário bagunçando o dia.
  - exporta: money, moneyShort, pct, parseMoney, centsToInput, ymOf, addMonths, monthLabel, monthName, monthShort, daysInMonth, sameDayIn, dateLabel, dateShort, dayNum, monShort, daysBetween, addDays, localDate, norm, esc
- **fun.js** · 24 KB · ~6.1k tok — Regras dos recursos divertidos: pato, cofrinhos, desafios, aposta, acerto, previsão, "dá pra comprar?", assinaturas esquecidas, calendário de calor e retrospectiva.
  - exporta: WEEKDAYS, weekStart, challengeKeys, challenges, funPointEvents, petUnlockCtx, petState, personalSpend, betResult, splitBalance, forecast, canAfford, subscriptionReview, heatmap, wrapped
- **glyphs.js** · 49 KB · ~12.5k tok — Ícones vetoriais do Suemari (traço arredondado + preenchimento de destaque). Substituem todos os emojis do site: os mesmos em qualquer celular ou computador. `gi(nome)` devolve o SVG; `iconize(raiz)` troca emojis de qual
  - exporta: EMOJI, hasIcon, ICON_NAMES, gi, emojiHtml, stripEmoji, iconFor, iconize, autoIconize
- **icons.js** · 1.2 KB · ~0.3k tok — Ícones em SVG (aparecem iguais em qualquer celular ou computador, sem depender de fonte de emoji).
  - exporta: ICON, checkBox
- **insights.js** · 5.4 KB · ~1.4k tok — Relatórios divertidos: calendário de calor, revisão de assinaturas e atalho da retrospectiva.
  - exporta: heatCard, subsReviewCard, wrappedCta, bindInsights
- **landing.js** · 0.8 KB · ~0.2k tok — Animação de entrada ao rolar a landing page.
- **merchants.js** · 6.0 KB · ~1.5k tok — Estabelecimentos salvos: a lista sai dos próprios lançamentos (o app "lembra" sozinho) e pode ser editada (renomear em todos os lançamentos) ou limpa (tirar das sugestões).
  - exporta: mkey, merchantMemory, mountMerchantManager
- **motion.js** · 1.9 KB · ~0.5k tok — Preferência de animações (carregado no <head>, antes da página aparecer). Padrão: animações LIGADAS. Em Ajustes dá para escolher "seguir o sistema" ou "reduzidas".

## public/assets/js/pages

- **ajustes.js** · 6.8 KB · ~1.7k tok
- **cartoes.js** · 25 KB · ~6.5k tok
- **historico.js** · 17 KB · ~4.3k tok
- **login.js** · 4.8 KB · ~1.2k tok
- **metas.js** · 15 KB · ~3.9k tok
- **painel.js** · 17 KB · ~4.3k tok
- **patolino.js** · 17 KB · ~4.4k tok — App do Patolino: o pato do casal, com brincadeiras animadas, chat e guarda-roupa.
- **placar.js** · 10.0 KB · ~2.6k tok
- **relatorios.js** · 12 KB · ~3k tok
- **retrospectiva.js** · 13 KB · ~3.3k tok — ✨ Retrospectiva ("Suemari Wrapped"): stories animados do mês ou do ano.

## public/assets/js

- **patoanim.js** · 66 KB · ~16.9k tok — Motor de animação do Patolino: mexe pés, asas, corpo, cabeça, olhos e bico (Web Animations API) e solta efeitos desenhados em SVG por cima do pato.
  - exporta: SPR, ACTIONS, createPato
- **patochat.js** · 17 KB · ~4.3k tok — Cérebro do chat do Patolino: monta o resumo dos dados para a IA e, se a IA não estiver disponível, responde sozinho com um motor local (sem internet).
  - exporta: buildContext, smallTalk, localAnswer, askPato
- **pet.js** · 30 KB · ~7.8k tok — Patolino: pato de estimação do casal em SVG, com humor e guarda-roupa completo. Camadas: cenário → capa → corpo (cor) → roupa → pés → pescoço → item na mão → cabeça (rosto + chapéu).
  - exporta: DUCK_COLORS, PALETTE, SLOTS, ITEMS, DEFAULT_OUTFIT, normalizeOutfit, isUnlocked, needLabel, countUnlocked, duckSvg
- **shell.js** · 11 KB · ~2.9k tok — Moldura das páginas internas: menu lateral, navegação inferior (celular), seletor de mês e botão "+".
  - exporta: toggleSidebar, mountPage
- **store.js** · 9.1 KB · ~2.3k tok — Estado do app no navegador + mutações (sempre passando pela API).
  - exporta: state, onChange, onUnlock, clearCache, loadCached, load, userBy, partner, ownerInfo, category, anyCategory, method, currentMonth, setMonth, createTx, createTxBulk, updateTx, deleteTx, payTx, skipMonth, setMonthAmount, createGoal, updateGoal, deleteGoal, copyGoals, updateProfile, updateCard, addAdvance, removeAdvance, payInvoice, reactTx, confirmSub, funApi, renameMerchant, hideMerchant
- **theme.js** · 2.1 KB · ~0.5k tok — Troca de tema claro/escuro com um círculo que se expande a partir do clique.
  - exporta: themePref, currentTheme, setTheme, toggleTheme, themeIcon
- **txform.js** · 36 KB · ~9.3k tok — Formulário de gasto/receita (criar, editar, duplicar) em um modal.
  - exporta: openTxForm
- **txrow.js** · 17 KB · ~4.3k tok — Linha de lançamento reutilizada no painel e no histórico + ações (editar, duplicar, pagar, excluir com desfazer).
  - exporta: txTime, txRow, togglePay, payBill, bindTxActions
- **ui.js** · 9.1 KB · ~2.3k tok — Microinterações: toasts, modais, confete, "+pontos", conquistas.
  - exporta: $$, toast, toastError, modal, confirmDialog, confetti, pointsPop, celebrateUnlock, emptyState, countUp, soundOn, sound
- **widgets.js** · 20 KB · ~5.1k tok — Blocos divertidos do Painel: pato, previsão + "dá pra comprar?", acerto do casal, mural e aposta.
  - exporta: petCard, forecastCard, splitCard, muralCard, betBanner, betCard, bindWidgets, celebrateBet

## public

- **index.html** · 19 KB · ~5k tok
- **login.html** · 17 KB · ~4.2k tok

## scripts

- **bake-icons.mjs** · 0.7 KB · ~0.2k tok — Troca emojis das páginas HTML estáticas por ícones SVG (roda uma vez; o resto é feito no navegador).
- **check.mjs** · 2.5 KB · ~0.6k tok — Checagem rápida do projeto (~2 s): sintaxe de todo .js, regras de segurança das páginas, testes e atualização do docs/MAPA.md. Em silêncio quando está tudo certo; só imprime o que falhou. Uso: npm run check
- **demo.js** · 0.5 KB · ~0.1k tok — Sobe o Suemari com dados de demonstração (pasta data-demo/). Funciona em Windows, macOS e Linux.

## scripts/hooks

- **stop-check.mjs** · 1.1 KB · ~0.3k tok — Hook "Stop" do Claude Code: quando o Claude termina uma resposta e há arquivos mudados, roda o npm run check. Se falhar, devolve o erro (código 2) para o Claude corrigir antes de parar. Sem mudanças, ou se já está numa s

## scripts

- **mapa.mjs** · 3.4 KB · ~0.9k tok — Gera docs/MAPA.md: o mapa do código (o que cada arquivo faz, tamanho, o que exporta e as seções do CSS com número de linha). Serve para achar o trecho certo sem abrir arquivos grandes inteiros. O npm run check já atualiz
- **seed-demo.js** · 11 KB · ~2.8k tok — Gera um banco de DEMONSTRAÇÃO em ./data-demo (nunca mexe em ./data). npm run demo → cria os dados e sobe o servidor com eles Senha dos dois usuários na demo: demo123

## server

- **api.js** · 17 KB · ~4.4k tok — Rotas da API REST (/api/*). Todas, exceto /api/auth/*, exigem sessão. 
  - exporta: authRoutes, privateRoutes, HttpError, todayISO
- **auth.js** · 3.9 KB · ~1k tok — Autenticação exclusiva para os dois e-mails do casal. - Senhas com scrypt + salt, comparação em tempo constante. - Sessão em cookie HttpOnly + SameSite=Lax (token aleatório de 256 bits). - Primeiro acesso / redefinição e
  - exporta: setupCode, isAllowed, normalizeEmail, hashPassword, verifyPassword, safeEqual, limited, fail, clearFails, createSession, sessionFrom, cookieHeader, destroySession
- **catalog.js** · 2.7 KB · ~0.7k tok — Catálogo único (servidor valida com ele e o navegador o recebe em /api/bootstrap). 
  - exporta: EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_METHODS, CARDS
- **config.js** · 2.5 KB · ~0.6k tok — Configuração central do Suemari. Tudo pode ser sobrescrito por variáveis de ambiente (veja .env.example / README).
  - exporta: DEMO, HOSTED, ROOT, PUBLIC_DIR, 'public'), // Na Railway, usa automaticamente o volume persistente montado no serviço.
  DATA_DIR, PORT, // Hospedagens definem PORT e exigem escutar em 0.0.0.0
  HOST, TIMEZONE, USERS, // Código de primeiro acesso. Se não for definido, o servidor gera um e mostra no terminal.
  SETUP_CODE, SESSION_DAYS, COOKIE_NAME, // Em produção atrás de HTTPS, defina SUEMARI_SECURE_COOKIE=1
  SECURE_COOKIE
- **db.js** · 8.8 KB · ~2.3k tok
  - exporta: load, refresh, save, exclusive, bump, get, id, DB_FILE, MODE, ConflictError
- **fun.js** · 8.9 KB · ~2.3k tok — Recursos "divertidos" do casal: pato de estimação, cofrinhos de sonho, desafios da semana, aposta do mês, mural de recados e acertos de contas ("quem paga?"). Tudo fica em db.fun e volta inteiro em cada resposta ({ fun }
  - exporta: funRoutes, normalizeFun, PET_LEVEL_FOR
- **merchants.js** · 7.6 KB · ~1.9k tok — Nomes de estabelecimentos: grafia oficial das marcas conhecidas (corrige erros de digitação) e, para os demais, iniciais maiúsculas seguindo a regra de nomes próprios em português ("Bar do Russo", "Mercadinho do Prédio")
  - exporta: canonicalMerchant, merchantKey, BRANDS
- **patolino.js** · 5.1 KB · ~1.3k tok — Chat do Patolino: repassa a pergunta + um resumo dos dados do casal (montado no navegador, só com o que a pessoa já pode ver) para um modelo de IA via Vercel AI Gateway. Sem credencial disponível, responde { ai: false } 
  - exporta: patolinoChat
- **validate.js** · 11 KB · ~2.9k tok — Validação e normalização de tudo que chega do navegador. O servidor nunca confia no cliente: campos desconhecidos são descartados, enums são conferidos e valores monetários viram centavos inteiros.
  - exporta: ValidationError, transaction, goal, profile, cardSettings, cardAdvance, month, date, str, cents

## (raiz)

- **server.js** · 9.8 KB · ~2.5k tok — Suemari — servidor HTTP sem dependências (só Node.js >= 18). node server.js → http://localhost:3000
  - exporta: createServer, start, handler

## supabase

- **schema.sql** · 3.6 KB · ~0.9k tok

## tests

- **api.test.js** · 18 KB · ~4.6k tok — Testes de ponta a ponta da API: node --test tests/
- **domain.test.js** · 9.6 KB · ~2.5k tok — Regras puras (parcelas, metas, pontos): node --test tests/
- **merchants.test.js** · 0.8 KB · ~0.2k tok
- **patolino.test.js** · 1.6 KB · ~0.4k tok — Chat do Patolino: limite diário por pessoa (protege o crédito da IA). node --test tests/
