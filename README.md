# Suemari

[![Demo](https://img.shields.io/badge/demo-online-brightgreen)](https://suemari-demo.vercel.app)
[![Testes](https://github.com/susuetam/Suemari/actions/workflows/test.yml/badge.svg)](https://github.com/susuetam/Suemari/actions/workflows/test.yml)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg)](LICENSE)

**Suas finanças, sozinho ou a dois — e economizar virou um jogo.** App web para duas pessoas (ou uma só, no modo Solo) organizarem gastos, cartões e metas juntas, com pontos, placar, medalhas e um pato de estimação, o Patolino.

**[👉 Abrir a demonstração](https://suemari-demo.vercel.app)** — casal fictício, entra sem senha.

![Suemari](public/og.png)

- **Demonstração pública:** https://suemari-demo.vercel.app (casal fictício, entra sem senha)
- **Zero dependências:** Node.js 18+ puro no servidor e JavaScript puro no navegador. Não tem `npm install` nem etapa de build.
- **Acesso exclusivo:** só os dois e-mails configurados entram, e o bloqueio é feito no servidor.
- **Dados compartilhados:** as duas pessoas veem e editam as mesmas informações.

---

## Sumário

1. [Funcionalidades](#funcionalidades)
2. [Como rodar](#como-rodar)
3. [Publicar na internet](#publicar-na-internet)
4. [Configuração](#configuração)
5. [Arquitetura](#arquitetura)
6. [API](#api)
7. [Segurança](#segurança)
8. [Backup](#backup)
9. [Como trabalhamos](#como-trabalhamos)

---

## Funcionalidades

| Tela | O que tem |
|---|---|
| **Painel** | Receitas, despesas, saldo e quanto foi guardado. Previsão do fim do mês e "dá pra comprar?". Contas do mês com check de pago, em lista ou calendário (com as faturas dos cartões). Patolino comenta sozinho (contas vencendo, teto perto do limite, delivery demais). Lançamentos com abas Tudo/Gastos/Receitas. Mini placar, Patolino, metas, para onde foi o dinheiro, acerto do casal e mural de recados. |
| **Histórico** | Busca, filtros e ordenação. Edição completa de qualquer lançamento, inclusive de um mês só de uma conta recorrente. Duplicar, excluir com desfazer, reações e exportação em CSV. |
| **Cartões** | Itaú, PicPay e Banco do Brasil com arte vetorial e dono do cartão. Limite usado e livre, faturas futuras com parcelas e assinaturas, adiantamento de fatura, melhor dia de compra e importação de fatura. |
| **Relatórios** | Comparativo de 6 meses, categorias com variação, fixo × variável, por pessoa, por forma de pagamento, mapa de calor dos dias e detetive de assinaturas. |
| **Metas** | Tetos de gasto, metas de economia e duelos ("quem pede menos iFood?"). Cofrinhos de sonho com foto, desafios da semana e lista de desejos com voto dos dois (vira cofrinho com um toque). |
| **Placar** | Pontos do mês, níveis, ofensiva, medalhas, campeões de cada mês e a aposta do mês entre o casal. |
| **Patolino** | O pato do casal, com 9 brincadeiras × 5 estilos (45 animações), guarda-roupa com 74 peças e chat que responde sobre os dados. |
| **Retrospectiva** | Resumo do período em formato de stories. |
| **Ajustes** | Nome, avatar, divisão do casal (metade ou proporcional), lembretes no celular, tema, sons e backup. |

**Lançamentos:**
- **Gasto ou receita:** valor certo ou estimado, categoria, fixo ou variável, forma de pagamento, vencimento e de quem é (cada pessoa ou o casal, com quem pagou).
- **No crédito:** escolhe o cartão e o número de parcelas, e cada parcela cai na fatura certa.
- **Recorrentes:** assinaturas e débitos automáticos se repetem todo mês. Receitas como salário e pensão podem cair "todo dia X".
- **Estabelecimentos salvos:** os que vocês digitam viram sugestão e trazem a categoria junto. Marcas conhecidas são corrigidas para a grafia oficial ("assai" vira "Assaí", "Mc donald" vira "McDonald's") e os demais ganham iniciais maiúsculas ("Bar do Russo"). Dá para renomear ou apagar da lista no próprio formulário ou em Ajustes. As regras ficam em `server/merchants.js`.
- **Surpresa:** um gasto pode ficar escondido da outra pessoa até a data da revelação.
- **Ler comprovante:** foto ou print de nota, cupom, Pix ou compra no cartão; a IA preenche o formulário para conferir.
- **Importar fatura/extrato:** CSV ou OFX lidos no próprio aparelho (ou texto colado, lido pela IA), com prévia, categoria sugerida e duplicados desmarcados.
- **Aviso de orçamento:** ao lançar, avisa quando um teto do mês passa de 80% ou estoura.
- **Lembretes:** notificação diária às 8h das contas e faturas perto de vencer (no iPhone, com o app adicionado à Tela de Início). Disparada pelo Cron da Vercel em `/api/cron/reminders`.
- **Lembrete de lançar gasto:** cada pessoa cria regras em Ajustes (a cada X horas, a cada X dias num horário, todo dia num horário, toda hora num minuto) e um horário de silêncio (padrão 22:00 às 07:00). O Patolino pergunta "Já lançou os gastos de hoje?" e fica quieto se a pessoa já lançou algo no dia. Disparado a cada 5 minutos pelo agendador do Supabase (veja abaixo).

**Atalhos:** `N` novo gasto, `R` nova receita, `[` recolhe o menu lateral, `Esc` fecha janelas.

### Gamificação

| Ação | Pontos |
|---|---|
| Registrar um lançamento (até 50 por mês) | +2 |
| Marcar uma conta como paga até o vencimento | +5 |
| Vencer um duelo do mês (empate: +25 cada) | +50 |
| Respeitar o seu teto individual | +30 |
| Teto do casal respeitado (cada um) | +20 |
| Meta de economia batida (cada um) | +40 |
| Completar um desafio da semana | +8 a +15 |
| Guardar num cofrinho de sonho (até 10 por mês) | +3 |
| Realizar um sonho (cada um) | +30 |
| Vencer a aposta do mês | +20 |

- **Níveis e medalhas:** os pontos acumulados definem 9 níveis, de "Cofrinho de barro" a "Magnata do casal". São 16 medalhas no modo casal (13 no modo Solo, sem duelos e apostas), algumas delas liberam peças do Patolino.
- **Quando pontua:** duelos, tetos e metas de economia pontuam quando o mês fecha.
- **Onde estão as regras:** em `public/assets/js/domain.js` e `public/assets/js/fun.js`, como funções puras.

### Patolino

- **Humor:** muda conforme o mês (feliz, radiante, em festa, preocupado, triste, com sono).
- **Animações:** pés, asas, corpo, cabeça, olhos e bico são partes separadas, animadas com a Web Animations API em `patoanim.js`.
- **Interação:** os olhos seguem o dedo ou o mouse. Toque na cabeça para cafuné, na barriga para risada e no pé para um pulo.
- **Chat:** em `patochat.js`. O navegador monta um resumo dos dados (sem os lançamentos surpresa) e o servidor pergunta à IA pelo Vercel AI Gateway. Sem IA disponível, um motor local em português responde as perguntas mais comuns.

### Ícones

O site não usa emojis na interface. `public/assets/js/glyphs.js` tem mais de 200 ícones vetoriais próprios e troca automaticamente qualquer emoji conhecido que apareça na tela, inclusive os que vêm dos dados. Nas páginas HTML estáticas a troca é feita uma vez com:

```bash
node scripts/bake-icons.mjs public/index.html public/login.html public/404.html public/app/*.html
```

---

## Como rodar

```bash
npm start          # ou: node server.js
# abra http://localhost:3000
```

O terminal mostra o **código de acesso**, usado no primeiro acesso e no "esqueci minha senha":

1. Entre em `/login` e digite um dos e-mails autorizados.
2. Informe o código do terminal e crie uma senha (mínimo de 6 caracteres).
3. A outra pessoa faz o mesmo com o e-mail dela.

> O código muda a cada reinício. Para fixar um, use `SUEMARI_SETUP_CODE`.

### Modo demonstração local

```bash
npm run demo
# abra http://localhost:3000 · senha: demo123
```

Cria a pasta `data-demo/` com quatro meses de lançamentos, cartões, metas, cofrinhos e desafios de exemplo. Os dados reais em `data/` não são tocados.

### Testes

```bash
npm test   # 62 testes com node:test: autenticação, validação, CSRF, cartões, recorrência, pontos, metas e recursos do Patolino
```

---

## Publicar na internet

### Vercel + Supabase (gratuito)

Na Vercel os arquivos não são permanentes, então os dados ficam numa tabela do Supabase. O app muda de modo sozinho quando encontra as variáveis do Supabase.

1. **Supabase:** crie um projeto, abra **SQL Editor**, rode `supabase/schema.sql` e depois o `insert` do final do arquivo com um segredo longo e aleatório (`openssl rand -hex 32`).
2. **Vercel:** importe o repositório e crie as variáveis de ambiente:

   | Variável | Valor |
   |---|---|
   | `SUPABASE_URL` | `https://SEU-PROJETO.supabase.co` |
   | `SUPABASE_KEY` | a chave publishable (`sb_publishable_…`) |
   | `SUEMARI_DB_SECRET` | o mesmo segredo do passo 1 |
      | `SUEMARI_SETUP_CODE` | o código de primeiro acesso |

3. Faça o deploy. O `vercel.json` cuida do resto: arquivos estáticos em `public/`, uma função em `api/index.js` e os cabeçalhos de segurança.

A tabela fica fechada para acesso público. Só o servidor, com o segredo, lê e grava. Gravações simultâneas são protegidas por controle de versão.

> Projetos gratuitos do Supabase podem pausar depois de cerca de uma semana sem uso. Se o site der erro ao carregar, clique em **Restore** no painel do Supabase.

### Demonstração pública

Um segundo projeto na Vercel, ligado ao mesmo repositório, com só uma variável: `SUEMARI_DEMO=1`.
- **Dados:** casal fictício (Lia e Nina), entrada sem senha e dados de exemplo guardados na pasta temporária da função. Eles voltam ao original sozinhos.
- **Chat:** o Patolino usa só o motor local, sem IA.
- **Privacidade:** os nomes reais não aparecem em nenhuma tela.

### Servidor próprio

Em qualquer máquina com Node.js, rode `node server.js` com `HOST=0.0.0.0` e `SUEMARI_SECURE_COOKIE=1` atrás de HTTPS. Os dados ficam em `SUEMARI_DATA_DIR`. Railway, Render e Fly.io são detectados automaticamente: monte um volume em `/data`.

---

## Configuração

O app não lê `.env` sozinho. Defina as variáveis no ambiente (veja `.env.example`).

| Variável | Padrão | Para quê |
|---|---|---|
| `PORT` | `3000` | Porta do servidor |
| `HOST` | `127.0.0.1` | `0.0.0.0` para acessar pelo celular na mesma rede |
| `SUEMARI_ALLOWED_EMAILS` | e-mails de exemplo | Só vale para migrar uma instalação antiga e para a demonstração. Qualquer e-mail cria conta com o código de acesso |
| `SUEMARI_SETUP_CODE` | aleatório | Código fixo de primeiro acesso |
| `SUEMARI_DATA_DIR` | `./data` | Pasta do `db.json` e dos backups (modo arquivo) |
| `SUEMARI_SECURE_COOKIE` | `0` | `1` atrás de HTTPS (ligado sozinho na Vercel) |
| `SUPABASE_URL`, `SUPABASE_KEY` | — | Liga o armazenamento no Supabase |
| `SUEMARI_DB_SECRET` | — | Segredo da tabela no Supabase |
| `SUEMARI_DEMO` | — | `1` liga a demonstração pública |
| `PUBLIC_URL` | `https://suemari.vercel.app` | Endereço público usado nos links de convite e de redefinição de senha (sem barra no final) |
| `SUEMARI_ADMINS` | quem estava no espaço original | E-mails de administradores, separados por vírgula |
| `AI_GATEWAY_API_KEY` | — | Chave do Vercel AI Gateway para o chat. Na Vercel, o token OIDC da própria função já serve |
| `CRON_SECRET` | — | Protege o lembrete diário (a Vercel envia no cabeçalho do Cron) |
| `SUEMARI_CRON_SECRET` | — | Só para o modo arquivo/local: protege `POST /api/cron/reminders-tick` (cabeçalho `x-cron-secret`). Com Supabase não é necessária (o segredo fica no Vault). Sem segredo, a rota responde 401 |
| `SUEMARI_VISION_MODEL` | `google/gemini-2.5-flash,google/gemini-2.5-flash-lite` | Modelos que leem comprovantes e faturas |
| `PATOLINO_MODEL` | `google/gemini-2.5-flash,google/gemini-2.5-flash-lite,anthropic/claude-haiku-5.5` | Modelos tentados pelo chat, em ordem. Os dois primeiros funcionam no plano gratuito do AI Gateway (com cartão cadastrado); os da Anthropic exigem créditos pagos |

---

## Arquitetura

```
.
├── server.js                 # servidor HTTP (node:http), arquivos estáticos, roteamento, segurança
├── api/index.js              # entrada da função na Vercel (e semente da demonstração)
├── server/
│   ├── config.js             # usuários, porta, pasta de dados, modo demonstração
│   ├── auth.js               # scrypt, sessões em cookie HttpOnly, limite de tentativas
│   ├── api.js                # REST: login, lançamentos, cartões, metas, perfil, export
│   ├── fun.js                # pato, cofrinhos, desafios, apostas, mural e acertos
│   ├── patolino.js           # chat do Patolino (Vercel AI Gateway)
│   ├── validate.js           # validação de tudo que chega do navegador
│   ├── merchants.js          # grafia oficial das marcas e nomes de estabelecimentos
│   ├── catalog.js            # categorias, formas de pagamento e cartões
│   └── db.js                 # arquivo JSON ou Supabase, escrita atômica e backup diário
├── public/
│   ├── index.html            # página inicial
│   ├── login.html
│   ├── app/*.html            # uma casca por tela (o conteúdo é montado pelo JS)
│   ├── og.png                # imagem de prévia de link
│   └── assets/
│       ├── css/              # base.css (tokens e ícones), app.css, landing.css, login.css
│       ├── brand/            # logo e mascote em SVG
│       ├── avatars/          # avatares do pato
│       └── js/
│           ├── pages/        # um módulo por tela
│           ├── store.js      # estado, cache e chamadas à API
│           ├── domain.js     # regras: meses, faturas, pontos, níveis, medalhas
│           ├── fun.js        # previsão, acerto, apostas, desafios, retrospectiva
│           ├── shell.js      # menu, barra do celular, botão + e montagem das telas
│           ├── txform.js     # formulário de lançamento
│           ├── merchants.js  # estabelecimentos salvos (sugestões, renomear, apagar)
│           ├── txrow.js      # linha de lançamento, reações, pagar e excluir
│           ├── widgets.js    # blocos do Painel
│           ├── dreams.js     # cofrinhos e desafios
│           ├── insights.js   # mapa de calor e detetive de assinaturas
│           ├── cardart.js    # arte vetorial dos cartões
│           ├── pet.js        # desenho do Patolino e guarda-roupa
│           ├── patoanim.js   # animações e interação do Patolino
│           ├── patochat.js   # contexto e motor local do chat
│           ├── glyphs.js     # ícones vetoriais no lugar dos emojis
│           ├── icons.js      # ícones de interface
│           ├── charts.js     # gráficos em SVG
│           ├── ui.js         # janelas, avisos, confete e sons
│           └── fmt.js, api.js, theme.js, motion.js, avatars.js, landing.js
├── scripts/
│   ├── demo.js               # sobe o servidor com dados de exemplo
│   ├── seed-demo.js          # gera os dados de exemplo
│   └── bake-icons.mjs        # troca emojis por ícones nas páginas HTML
├── supabase/schema.sql       # tabela e funções do modo Supabase
├── tests/                    # node:test (API e regras)
└── vercel.json
```

---

## Agendador do lembrete de lançar gasto

A Vercel só dispara um Cron por dia no plano gratuito, então o lembrete por regras é chamado a cada 5 minutos pelo Supabase (`pg_cron` + `pg_net`), em `POST /api/cron/reminders-tick`. Essa rota não usa sessão: só o segredo, enviado no cabeçalho `x-cron-secret`, a protege. Com Supabase, quem confere é o banco (função `suemari_cron_ok`, que compara com o segredo `suemari_cron_secret` do Vault), então a Vercel não precisa de variável de ambiente em produção; `SUEMARI_CRON_SECRET` só vale em modo arquivo/local (comparação em tempo constante). Sem segredo ou com cabeçalho errado, responde 401. Na demonstração (`SUEMARI_DEMO=1`) ela responde sem enviar nada.

1. Gere um segredo (`openssl rand -hex 32`; precisa ter ao menos 32 caracteres).
2. Guarde-o só no Vault do Supabase (SQL Editor): `select vault.create_secret('<valor>', 'suemari_cron_secret');`. Não crie variável na Vercel.
3. Rode o conteúdo de [`supabase/reminders-tick.sql`](supabase/reminders-tick.sql) no SQL Editor. Ele cria a função `suemari_cron_ok`, ativa as extensões e agenda `*/5 * * * *` (pode rodar de novo sem duplicar).
4. Confira em `select * from cron.job_run_details order by start_time desc limit 5;`.

O arquivo SQL não contém segredo nenhum.

## API

JSON com sessão por cookie. Toda rota fora de `/api/auth/*` exige login.

| Método | Rota | Para quê |
|---|---|---|
| POST | `/api/auth/check` · `/login` · `/setup` · `/logout` | Autenticação |
| GET · POST | `/api/auth/demo-info` · `/api/auth/demo` | Entrada da demonstração (só com `SUEMARI_DEMO=1`) |
| GET | `/api/bootstrap` · `/api/me` | Tudo que a interface precisa · usuário atual |
| POST · PUT · DELETE | `/api/transactions[/:id]` | Lançamentos |
| POST | `/api/transactions/bulk` | Vários de uma vez (fixos do mês) |
| POST | `/api/transactions/:id/pay` · `/month` · `/skip` | Pagar, valor de um mês, pular um mês |
| POST | `/api/transactions/:id/react` · `/confirm` | Reação · confirmar débito automático |
| PUT · POST · DELETE | `/api/cards/:cartao[...]` | Ajustes do cartão, pagar fatura, adiantamentos |
| PUT · POST | `/api/merchants` · `/api/merchants/hide` | Renomear estabelecimento · tirar das sugestões |
| POST · PUT · DELETE | `/api/goals[/:id]` · POST `/api/goals/copy` | Metas |
| PUT | `/api/fun/pet` | Nome e visual do Patolino |
| POST · PUT · DELETE | `/api/fun/jars[...]` | Cofrinhos e depósitos |
| POST | `/api/fun/challenges/checkin` | Desafios da semana |
| PUT · DELETE · POST | `/api/fun/bets/:mes[/paid]` | Aposta do mês |
| POST · DELETE | `/api/fun/notes[...]` · `/api/fun/settlements[...]` | Mural · acertos do casal |
| POST | `/api/patolino/chat` | Chat do Patolino |
| PUT · GET | `/api/profile` · `/api/export` | Perfil · backup em JSON |

---

## Segurança

- **Senhas e sessões:** senhas com scrypt e salt, cookie `HttpOnly` + `SameSite=Lax` + `Secure` em produção.
- **Proteção de acesso:** checagem de origem contra CSRF. Login, código de acesso e "espiar surpresa" têm limite de tentativas gravado no banco (vale entre instâncias da Vercel): 8 erros por aparelho e 20 por conta a cada 15 minutos. Senha nova com no mínimo 8 caracteres.
- **Sem painel de admin e sem chaves no navegador:** a chave do banco e o acesso à IA ficam só no servidor. Nada de `localStorage` decide permissão; tudo é checado na API.
- **Patolino (IA):** só lê os dados que o casal já vê, não executa ações e trata nomes e recados como dados, nunca como ordens.
- **Banco:** as tabelas do Suemari não são acessíveis pela API pública do Supabase; só por funções que exigem o `SUEMARI_DB_SECRET`, liberadas apenas para a chave publishable.
- **Navegador:** Content Security Policy sem scripts inline, proteção contra path traversal e todo texto escapado antes de ir para a tela.
- **Dados:** valores sempre em centavos inteiros. Lançamentos surpresa são mascarados no servidor para a outra pessoa.
- **E-mails:** os e-mails reais não ficam no código. Qualquer e-mail cria conta com o código de acesso; `SUEMARI_ALLOWED_EMAILS` só vale para migrar instalação antiga e para a demonstração.

## Backup

- **Modo arquivo:** uma cópia por dia em `data/backups/`, guardando as 14 mais recentes.
- **Modo Supabase:** backup diário na própria tabela.
- **Manual:** em **Ajustes → Baixar backup**.

---

## Como trabalhamos

As próximas melhorias e os problemas ficam nas [Issues](https://github.com/susuetam/Suemari/issues) do repositório. Cada uma tem etiquetas por área: `patolino`, `cartões`, `visual`, `ia`, `dados` e `infra`.

- **Nova ideia ou problema:** abra uma issue pelos modelos *Melhoria ou ideia* ou *Problema*.
- **Commits:** citam a issue. `Fecha #12` no texto do commit fecha a issue sozinho quando ele chega no `main`.
- **Publicação:** todo push no `main` publica o app e a demo na Vercel automaticamente.
