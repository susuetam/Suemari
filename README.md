# 💚 Suemari: assistente financeiro do casal

App web completo e gamificado para **Sue & Mari** organizarem gastos e receitas, acompanharem relatórios e disputarem (com carinho) quem economiza mais.

- **Zero dependências:** só precisa do [Node.js 18+](https://nodejs.org). Não tem `npm install`. No computador, os dados ficam num arquivo; na internet, podem ficar no Supabase gratuito.
- **Acesso exclusivo:** só `susuetamcrvg@gmail.com` e `mariduque0481@gmail.com` entram. O bloqueio é feito no servidor.
- **Dados compartilhados:** os dois veem e editam as mesmas informações, gravadas em `data/db.json`.

---

## 🚀 Como rodar

```bash
# 1. Extraia o .zip e entre na pasta
cd suemari

# 2. Suba o servidor
npm start          # ou: node server.js

# 3. Abra no navegador
http://localhost:3000
```

Ao iniciar, o terminal mostra algo assim:

```
  💚 Suemari no ar!
  ➜  http://localhost:3000
  🔑 Código de acesso (primeiro acesso / esqueci a senha): 482913
```

### Primeiro acesso
1. Na landing page, clique em **Começar grátis**. Você vai para o login.
2. Digite seu e-mail. Se for um dos dois autorizados, o app pede para **criar a senha**.
3. Informe o **código de acesso** que apareceu no terminal e escolha uma senha (mínimo de 6 caracteres).
4. Pronto: você cai direto no **Painel**. A outra pessoa faz o mesmo com o e-mail dela.

> Por que o código? Ele garante que só quem tem acesso ao servidor (vocês) consegue criar ou redefinir senhas, mesmo que alguém descubra os e-mails.
> O código muda a cada vez que o servidor reinicia. Para fixar um código, use a variável `SUEMARI_SETUP_CODE`.

### Quer só explorar antes? Modo demonstração
```bash
npm run demo
```
Cria uma pasta separada, `data-demo/`, com 4 meses de lançamentos, metas e duelos de exemplo. Os **dados reais em `data/` não são tocados**.
Entre com qualquer um dos dois e-mails e a senha **`demo123`**.

### Testes
```bash
npm test   # 14 testes: autenticação, validação, CSRF, parcelas, pontos, metas
```

---

## 🗺️ Páginas

| Rota | O que tem |
|---|---|
| `/` | Landing page. "Começar grátis" leva ao login |
| `/login` | Login, primeiro acesso e "esqueci minha senha" |
| `/app/painel` | Saldo do mês, contas a vencer (botão "Paguei"), últimos lançamentos, mini placar, metas e categorias |
| `/app/historico` | Lista pesquisável com filtros (tipo, categoria, pessoa, método, fixo/variável, status, certo/estimado), editar, duplicar, excluir com **desfazer** e exportar **CSV** |
| `/app/relatorios` | Resumo em texto, comparativo de 6 meses, por categoria (e variação contra o mês anterior), fixo × variável, por pessoa, método de pagamento, certo × estimado, parcelas futuras do cartão e top 5 gastos |
| `/app/metas` | Tetos de gasto (do casal ou individuais), metas de economia e **duelos**. Tem modelos prontos e opção de copiar as metas do mês anterior |
| `/app/placar` | Arena Sue × Mari, níveis, ofensiva, raio-X de quem gastou menos (por categoria e por estabelecimento), 13 medalhas e campeões de cada mês |
| `/app/ajustes` | Nome e avatar, backup em JSON, status de acesso |

**Atalhos:** `N` abre um novo gasto, `R` abre uma nova receita, `Esc` fecha janelas. O botão verde **+** fica disponível em todas as telas.

---

## 🧾 Formulário de lançamento

**Gasto:** nome, valor (**certo** ou **estimado**), categoria (16 opções), tipo (**fixo** ou **variável**), método (Pix, débito, crédito, dinheiro, boleto, TED, vale), data do gasto, **vencimento da conta**, pago ou "ainda vou pagar", de quem é (Sue, Mari ou Casal), estabelecimento e descrição.
Se o método for **cartão de crédito**, aparecem o **número de parcelas** e o **vencimento do cartão** (1ª fatura), com uma prévia como *"3x de R$ 50,10 · da fatura de dez/26 até fev/27"*.

**Receita:** nome, valor (certo ou estimado), categoria, **fixa** ou **variável**, data, quem recebeu e descrição.

Detalhes que ajudam no dia a dia:
- Digitou "iFood", "Netflix" ou "conta de luz"? A categoria e o estabelecimento são sugeridos automaticamente.
- Compras no **crédito entram no mês de cada fatura**, já divididas em parcelas. Os relatórios mostram quanto já está comprometido nos próximos meses.
- **Fixos do mês anterior** podem ser lançados no mês atual com um clique, direto no painel.

---

## 🎮 Gamificação

| Ação | Pontos |
|---|---|
| Registrar um lançamento (até 50 por mês) | +2 |
| Marcar uma conta como paga até o vencimento | +5 |
| Vencer um duelo do mês (quem gastar **menos**) | +50 (empate: +25 para cada) |
| Respeitar o seu teto individual | +30 |
| Teto do casal respeitado | +20 para cada |
| Meta de economia batida | +40 para cada |

- Duelos, tetos e metas de economia **pontuam quando o mês fecha**. Durante o mês, o app mostra quem está na frente.
- Nos duelos e no raio-X só entram os gastos marcados como de uma das duas pessoas. Os do "Casal" não contam.
- Os pontos acumulados definem **9 níveis**, de "Cofrinho de barro" a "Magnata do casal".
- **13 medalhas**, como Primeiro passo, Pontualidade britânica, Ofensiva de 7 dias, Duelista, Imbatível, Cofrinho cheio, Mês no azul e Chef em casa (14 dias sem delivery).
- Microinterações: confete, "+2 pts" flutuando, coroa para quem lidera, cabo de guerra de pontos e uma janela comemorativa quando você desbloqueia uma medalha.

Todas as regras ficam em `public/assets/js/domain.js`. São funções puras e fáceis de ajustar.

---

## 🏗️ Arquitetura

```
suemari/
├── server.js               # servidor HTTP (node:http), rotas protegidas, cabeçalhos de segurança
├── server/
│   ├── config.js           # e-mails autorizados, porta, pasta de dados
│   ├── auth.js             # scrypt, sessões em cookie HttpOnly, limite de tentativas
│   ├── api.js              # REST: auth, lançamentos, metas, perfil, export
│   ├── validate.js         # validação/normalização de tudo que chega do navegador
│   ├── catalog.js          # categorias e métodos de pagamento (fonte única)
│   └── db.js               # persistência JSON com escrita atômica + backup diário
├── public/
│   ├── index.html          # landing page
│   ├── login.html
│   ├── app/*.html          # painel, historico, relatorios, metas, placar, ajustes
│   └── assets/
│       ├── css/            # base.css (design system), app.css, landing.css
│       ├── js/             # api, store, domain (regras), ui, charts, txform, shell
│       │   └── pages/      # um módulo por página
│       └── brand/          # logo Suemari (SVG)
├── scripts/                # seed-demo.js, demo.js
├── tests/                  # node:test (API + regras)
└── data/                   # criado na 1ª execução: db.json + backups/
```

**API** (JSON, sessão por cookie):

| Método | Rota | |
|---|---|---|
| POST | `/api/auth/check` · `/login` · `/setup` · `/logout` | Autenticação |
| GET | `/api/bootstrap` | Usuários, catálogo, lançamentos e metas |
| POST/PUT/DELETE | `/api/transactions[/:id]` | CRUD de lançamentos |
| POST | `/api/transactions/bulk` | Lançar vários de uma vez (fixos do mês) |
| POST | `/api/transactions/:id/pay` | Marcar como paga ou desmarcar |
| POST/PUT/DELETE | `/api/goals[/:id]` · POST `/api/goals/copy` | Metas |
| PUT | `/api/profile` | Nome e avatar |
| GET | `/api/export` | Backup completo em JSON |

**Segurança:** senhas com scrypt e salt, cookie `HttpOnly` + `SameSite=Lax`, checagem de origem contra CSRF, limite de 8 tentativas a cada 15 minutos, CSP sem scripts inline, proteção contra path traversal, valores em centavos inteiros e todo texto escapado antes de ir para a tela.

---

## ⚙️ Configuração (variáveis de ambiente)

| Variável | Padrão | Para quê |
|---|---|---|
| `PORT` | `3000` | Porta do servidor |
| `HOST` | `127.0.0.1` | Use `0.0.0.0` para abrir no celular pela mesma rede Wi-Fi |
| `SUEMARI_SETUP_CODE` | aleatório | Código fixo de primeiro acesso |
| `SUEMARI_DATA_DIR` | `./data` | Onde ficam `db.json` e os backups |
| `SUEMARI_ALLOWED_EMAILS` | os dois e-mails | Trocar os e-mails (`a@x.com,b@y.com`) |
| `SUEMARI_SECURE_COOKIE` | `0` | Use `1` quando estiver atrás de HTTPS |

Exemplos:
- macOS/Linux: `HOST=0.0.0.0 PORT=8080 npm start`
- Windows (PowerShell): `$env:HOST="0.0.0.0"; npm start`

### Usar no celular
Com `HOST=0.0.0.0`, acesse `http://IP-DO-COMPUTADOR:3000` de qualquer aparelho na mesma rede. O layout se adapta ao celular, com barra de navegação embaixo e formulário em gaveta.

### Publicar na internet de graça (Vercel + Supabase)
Hospedagens gratuitas apagam arquivos, então nesse modo os dados ficam no **Supabase** (banco gratuito) e o site roda na **Vercel** (gratuita). O app troca de modo sozinho quando encontra as variáveis abaixo.

1. **Supabase:** crie um projeto, abra **SQL Editor → New query**, cole `supabase/schema.sql` e rode. Depois rode o `insert` do final do arquivo com um segredo longo e aleatório (ex.: gere em https://www.random.org/strings ou com `openssl rand -hex 32`).
2. **GitHub:** suba o conteúdo desta pasta (os arquivos na raiz do repositório).
3. **Vercel:** **Add New → Project**, importe o repositório e, em **Environment Variables**, crie:
   | Variável | Valor |
   |---|---|
   | `SUPABASE_URL` | `https://SEU-PROJETO.supabase.co` |
   | `SUPABASE_KEY` | a chave **publishable** (`sb_publishable_…`) em Project Settings → API Keys |
   | `SUEMARI_DB_SECRET` | o mesmo segredo do passo 1 |
   | `SUEMARI_SETUP_CODE` | o código de primeiro acesso de vocês |
4. Clique em **Deploy**. O `vercel.json` já configura tudo o resto.

A tabela fica bloqueada para acesso público: só as funções do Suemari, com o segredo, leem e gravam. Gravações simultâneas são protegidas por controle de versão, e há backup diário na própria tabela.
> Projetos gratuitos do Supabase podem ser pausados após ~1 semana sem uso. Se o site acusar erro ao carregar, entre no painel do Supabase e clique em **Restore**.

### Publicar com disco próprio (Railway / Render, pagos)
O app também detecta Railway e Render: monte um volume em `/data` (ou use o `render.yaml`) e defina `SUEMARI_SETUP_CODE`.

### Backup
- Automático: uma cópia por dia em `data/backups/`, guardando as 14 mais recentes.
- Manual: **Ajustes → Baixar backup** ou simplesmente copie a pasta `data/`.
