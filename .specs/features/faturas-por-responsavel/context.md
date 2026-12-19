# Faturas por responsável

**Status**: decisões de produto fechadas em 2026-12-19. Começa depois da [persistência local](../persistencia-local-revisao/spec.md).

## Feature Boundary

A primeira tela organiza os cartões por pessoa, a segunda organiza as compras e a terceira resume o que foi organizado. As decisões e os critérios estão na [spec](spec.md#answers).

## Canvases a ajustar

Os canvases de `design/finny-canvas/project` são a referência visual. Antes do desenho técnico, faltam:

| Tela | Ajuste | Critério |
| --- | --- | --- |
| 1b, Editar responsável | Incluir **Excluir** com confirmação e trocar o texto sobre "fechamentos salvos" | CART-03, CART-07 |
| 2, Revisão | Mostrar a origem da decisão herdada, a pergunta na linha, "Não veio este mês", "só neste mês" e "Ver só o que falta" | VINC-08 a VINC-20 |
| 2, Revisão | Desenhar o estado com uma pessoa desligada | CART-04 |
| 2b, Editar divisão | Tirar **Adicionar pessoa** e mostrar o erro de soma | REV-07 |
| 3, Resumo | Incluir **Encargos e ajustes** | RES-15 |

Depois da aprovação, cada estado é exportado para `captures/` e citado no critério correspondente da spec, como a TLC pede.

## Open Questions

Nenhuma decisão de produto em aberto.
