# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Sue e Mari**: o casal que criou o app e usa no modo Casal, quase sempre no iPhone, como app instalado na tela inicial. Lançam gastos do dia a dia, acompanham contas fixas e cartões e competem de forma amigável no placar.
- **Família e amigos**: pessoas próximas que recebem o código de acesso das duas e usam no modo Solo, ou em dupla no modo Casal (convite pelo e-mail). Inclui pessoas mais velhas, como a sogra, usando sozinha no celular.
- **Administradoras**: Sue e Mari também administram: trocam o código de acesso, veem as contas e geram links de nova senha.

Não há planos de abrir ao público por enquanto. O acesso é por convite.

## Product Purpose

Organizar o dinheiro do dia a dia sem planilha: lançar gastos e receitas em segundos, saber o que vence, ver para onde o dinheiro foi e transformar economia num jogo. Sucesso é a pessoa abrir o app todo dia, lançar sem esforço, pagar as contas em dia e terminar o mês no azul, sem brigar por dinheiro.

## Positioning

Um app de finanças pessoais que vira jogo e funciona sozinho ou a dois: pontos, nível, medalhas, metas e um pato de estimação (Patolino) que reage ao que você faz; no modo Casal, divisão de contas, mural, placar, duelos e surpresas. A calma com as contas (o que vence, lembretes, nada de planilha) e a rapidez no celular são tão centrais quanto o jogo.

## Operating Context

- Uso principal no celular (iPhone), em pé, rápido, várias vezes por dia; computador às vezes.
- Lançamento manual, leitura de nota fiscal por foto (IA), importação de extrato (CSV/OFX ou texto colado).
- Notificações no celular: contas a vencer (todo dia às 8h) e, no Casal, o que a outra pessoa fez.
- Português do Brasil, valores em reais, fuso de São Paulo.

## Capabilities and Constraints

- Modos **Solo** e **Casal**; cada conta vive num espaço separado. Cadastro com e-mail + código de acesso geral; convite do Casal por link de uso único.
- Lançamentos (fixo/variável, parcelado, recorrente mensal, débito/Pix automático), cartões cadastrados pela própria pessoa (limite, fechamento, vencimento, faturas, adiantamentos), contas do mês com "Paguei", metas (tetos, economia, duelos no Casal), cofrinhos, lista de desejos, relatórios, retrospectiva.
- Jogo: pontos, níveis, medalhas, ofensiva de dias seguidos, Patolino com chat (IA).
- Aparência: tema claro/escuro, paletas, tamanho da interface (escala).
- Stack: Node sem dependências + HTML/CSS/JS puro (módulos ES), hospedado na Vercel, dados no Supabase. Sem frameworks de interface.

## Brand Commitments

- Nome **Suemari** (de Sue + Mari), mantido mesmo com o app aberto a outras pessoas.
- Mascote **Patolino**, o pato amarelo; tom brincalhão, carinhoso, em português informal ("Bora", "Uhul!"), sem sermão.
- Cor de destaque verde-limão como identidade; ícones próprios (glifos desenhados para o app), nunca logos de marcas reproduzidos.
- Posicionamento de marca atual: "Suas finanças, sozinho ou a dois."

## Evidence on Hand

- O app real com dados do casal e uma demonstração com duas pessoas fictícias (`npm run demo`).
- Não há depoimentos, números de usuários, imprensa ou preços. Não inventar nada disso.

## Product Principles

1. **Lançar tem que ser mais rápido que esquecer.** Qualquer fluxo do dia a dia cabe em poucos toques no celular.
2. **Jogo que acalma, não que cobra.** A gamificação recompensa o bom hábito; nunca envergonha nem pressiona.
3. **Solo é completo; Casal soma.** Nada essencial depende de ter outra pessoa.
4. **Clareza para todas as idades.** Textos claros e toques fáceis para quem não é do mundo da tecnologia.
5. **Os dados são de cada um.** Separação total entre contas, privacidade e controle (excluir, exportar, desvincular).

## Accessibility & Inclusion

- Pessoas mais velhas usando sozinhas no celular: letras legíveis, alvos de toque grandes, linguagem simples, contraste firme nos dois temas. Já existe a opção de aumentar a interface (Ajustes → Tamanho da tela).
