# Suemari: como o Claude trabalha aqui

## Opus planeja, Sonnet executa
Para economizar o uso do Opus, todo pedido de trabalho segue esta divisão:

1. **Orquestrador (sessão principal, Opus):** entende o pedido, lê só o necessário para planejar e escreve um plano fechado: arquivos, trechos a mudar, código ou comandos exatos, como verificar e se faz commit/push.
2. **Executor (subagente `executor`, Sonnet):** recebe o plano e executa (edições, comandos, testes, commit). Etapas independentes podem ir para executores em paralelo.
3. **Orquestrador:** confere o resumo do executor (e, se preciso, o diff) e responde ao usuário.

O orquestrador não edita arquivos nem roda comandos longos ele mesmo. Exceções: perguntas que não mexem no código e leituras rápidas para montar o plano.

## Novidades
A cada mudança que o usuário perceba (novidade ou correção), acrescente uma linha no topo de public/assets/novidades.json, em português simples.
