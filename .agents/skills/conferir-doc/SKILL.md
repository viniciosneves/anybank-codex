---
name: conferir-doc
description: Revise a documentação existente do Anybank comparando suas afirmações com o código atual do repositório. Use quando o usuário pedir para revisar, conferir ou verificar se a documentação está atualizada. A revisão é somente leitura. Use outro fluxo para escrever documentação nova.
---

# Conferir documentação

- Leia os documentos indicados. Se o pedido for geral, use README, ONBOARDING.md, CLAUDE.md, AGENTS.md e outros documentos relevantes que existirem no repositório.
- Confira as afirmações verificáveis contra a árvore de trabalho atual. Para comandos, siga os alvos do Makefile e os scripts até a configuração que define o comportamento. Para funcionalidades, confira os pontos de entrada, a implementação e, quando relevante, as migrations e os testes. Para afirmações sobre commits, consulte o histórico Git local.
- Liste as divergências por documento. Para cada uma, cite o trecho original com link para sua linha, descreva o comportamento atual e aponte o arquivo e a linha que servem de prova. Quando a prova vier do histórico, indique o comando e a saída relevante. Diferencie afirmações incorretas de descrições incompletas e sinalize o que não foi possível confirmar.
- Use apenas operações de leitura. Entregue o relatório no chat e preserve os arquivos, a configuração e o estado do Git. A existência de um teste comprova que há cobertura escrita. Informe se a verificação foi estática e só declare resultados de execução que tenham sido observados.
