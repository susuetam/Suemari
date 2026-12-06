# Suemari: seis melhorias (design)

Data: 2026-12-06. Pedido do Matheus. Rascunho para aprovação; nada foi construído ainda.

## Intenção
Deixar o app mais afetivo (casinha do Patolino), mais motivador (rendimento do cofrinho), mais constante (lembrete de lançar gasto), mais discreto (esconder valores), mais transparente (tela de novidades) e corrigir o crédito na landing.

## Não objetivos
- Rendimento é só simulação. Nenhum dinheiro real, nenhuma conexão com corretora.
- Novidades não é público: só quem está logado vê.
- A IA não gera imagem, só desenho vetorial (SVG).

## O que seria um fracasso (anti-objetivos)
- Desenho gerado inseguro (script, link externo) ou quebrando a tela.
- Aviso que vira spam, ou que chega de madrugada.
- Números que "vazam" sem máscara em algum canto quando os valores estão escondidos.
- Qualquer coisa que pule a tela, corte texto ou deixe espaço vazio estranho (as reclamações de sempre).

## Abordagens consideradas

**Objeto de cada sonho (Casinha).** (1) Catálogo de objetos desenhados à mão. (2) Foto do sonho como quadro. (3) IA gera o objeto a partir do texto do sonho. O Matheus escolheu a 3. Ressalva dita a ele: o estilo pode variar. Mitigação: exemplos desenhados à mão no prompt, validação rígida, botão "Gerar outro" e objeto genérico (presente) como reserva.

**Agendador do lembrete.** (1) Cron da Vercel (só diário no plano grátis, não serve). (2) pg_cron + pg_net do Supabase chamando o app (escolhido pelo Matheus). (3) Serviço externo, descartado.

**Novidades.** (1) Tela dentro do Suemari (escolhido). (2) App separado, descartado.

## Decisões por item

### 1. Casinha do Patolino (tela Patolino)
- Cada cofrinho de sonho ganha um desenho `objectSvg`, gerado uma única vez e salvo junto do cofrinho. Nova rota `POST /api/ai/dream-object` (mesmo AI Gateway e mesmo limite por hora de `server/ai.js`), modelo de texto configurável por variável de ambiente.
- Prompt: texto do sonho + guia de estilo extraído do desenho do Patolino (espessura de traço, pontas arredondadas, paleta amarelo/laranja/verde-limão, fundo transparente, `viewBox 0 0 100 100`) + 3 exemplos feitos à mão pelo construtor.
- Segurança: o servidor só aceita elementos svg, g, path, circle, ellipse, rect, line, polyline, polygon; atributos de geometria e de pintura; cores só em hexadecimal; sem style, href, script, foreignObject; tamanho máximo ~6 KB. Reprova e tenta uma vez de novo; se falhar, usa o presente genérico. No navegador o desenho aparece em `<img src="data:image/svg+xml...">`, que não executa script e respeita a CSP atual.
- Na demonstração a IA fica desligada, então todos os sonhos usam o presente genérico.
- Cena: uma sala simples com prateleira e chão, Patolino dentro e os objetos distribuídos. Sonho criado aparece apagado ("ainda sonho") e ganha cor e brilho quando é realizado (**decisão minha, o Matheus pode mudar**). Cada objeto tem "Gerar outro".

### 2. Cofrinho com rendimento
- Em cada cofrinho: "renderia R$ X até hoje", calculado depósito a depósito, com juros compostos pela taxa escolhida.
- Taxa: porcentagem do CDI (padrão 100%) editável em Ajustes, com chave para desligar. O CDI vem do Banco Central (SGS, consulta feita pelo servidor, com cache de 24 h). Se a consulta falhar, usa o último valor salvo.
- Aviso na tela: simulação, sem imposto, não é promessa.

### 3. Lembrete de lançar gasto
- Supabase `pg_cron` + `pg_net` chamam `POST /api/cron/reminders-tick` a cada 5 minutos, com segredo no cabeçalho (guardado no Vault do Supabase e na Vercel). O aviso das 8h das contas continua como está.
- Cada pessoa cria regras em Ajustes: a cada X horas, a cada X dias, todo dia às HH:MM, toda hora no minuto MM. Pode ter várias regras, ligar e desligar cada uma.
- Só avisa se a pessoa ainda não lançou nenhum gasto no dia (**decisão minha**) e respeita um horário de silêncio, padrão 22h às 7h, editável (**decisão minha**). Fuso de São Paulo. Usa as notificações que já existem.
- Mexer no banco e nas variáveis de produção só com o OK do Matheus no momento.

### 4. Esconder valores
- Botão de olho na barra de cima. Troca valores em reais por pontinhos em todas as telas, inclusive gráficos, cartões e a casinha. Fica salvo por aparelho. Padrão: desligado. Ao digitar em um campo, o valor aparece.

### 5. Novidades
- Nova tela "Novidades" no menu, com selo "novo" até a pessoa abrir. Conteúdo em um arquivo `public/assets/novidades.json`, escrito em português simples, agrupado por data, separando "Novo" e "Correções".
- A primeira versão sai do histórico do git (será preciso buscar mais commits, o clone atual é raso) e dos nossos chats. Entram tudo que for relevante para quem usa, sem detalhe técnico. A partir daí, cada mudança nova acrescenta uma linha (regra a incluir no `CLAUDE.md`).

### 6. Landing
- Em `public/index.html` (rodapé), "feito por Sue & Mari" passa a "feito por Matheus Souza". O nome ganha marca-texto verde-limão que se desenha ao entrar na tela, com contraste firme, e sem animação quando a pessoa pede menos movimento (**efeito escolhido por mim**). Atenção: o script da landing pode estar trocando esses nomes pelos do casal; o construtor deve garantir que não troque.

## O que fica para o construtor
Detalhes visuais da casa, texto de cada item das Novidades, forma exata da máscara dos números, textos de interface.

## Execução
O orquestrador planeja cada item; subagentes no Sonnet executam. Um commit por item, com testes (`npm test`, novos testes para rendimento, regras de lembrete e validação do SVG), push pelo caminho que já funciona e confirmação do deploy na Vercel. Ordem: 6, 4, 5, 2, 3, 1 (a casinha por último por ser a mais arriscada).
