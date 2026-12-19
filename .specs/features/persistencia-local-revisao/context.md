# Persistência local da revisão

**Status**: [spec](spec.md) aprovada em 2026-12-19. Desenho, tarefas e código aguardam autorização.

## Feature Boundary

Guardar no banco local os responsáveis, as decisões de cada mês e os vínculos de parcelas e recorrentes. As três telas atuais continuam, com o mínimo necessário para mostrar o que foi herdado e fazer perguntas. A nova organização visual vem em [faturas por responsável](../faturas-por-responsavel/spec.md).

## Decisions

As respostas, com os critérios de cada uma, estão na [spec](spec.md#answers). Em resumo:

- A decisão pertence à compra. O mês guarda só as exceções.
- O que o mês anterior confirma é mantido. O que gera dúvida é perguntado na própria linha, e a resposta fica salva.
- Quem classifica como recorrente é a pessoa.
- A fatura completa continua vindo da Pluggy.
- Conjuntos e limites ficam fora do banco nesta entrega.

## Visual Reference

As perguntas, a origem da decisão e "Só neste mês" estão desenhadas em [Finny-2c-Lembradas](../faturas-por-responsavel/captures/Finny-2c-Lembradas.png). Nesta feature, use os textos e o comportamento da linha dentro das telas atuais. A tela completa chega na feature seguinte.

## Open Questions

Nenhuma.
