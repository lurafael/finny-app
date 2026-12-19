# Fluxo de trabalho do Finny

1. **Discutir com `grill-me`.** Use a skill para esclarecer ideias e decisões de produto. Registre o resumo e as perguntas abertas em `.specs/features/<feature>/context.md`.
2. **Desenvolver com TLC.** Use o resumo para escolher `tlc-spec-lean` para mudanças delimitadas ou `tlc-spec-driven` para mudanças entre camadas, dados, migrações e regras financeiras. Siga a skill escolhida nas aprovações, nos critérios, nos testes e na revisão. A criação e a edição dos canvases pertencem ao fluxo de design. Use os canvases aprovados como referência ao implementar e verificar a interface.
3. **Enxugar com `ponytail`.** Após a implementação, simplifique o diff e remova duplicação. Preserve comportamento, critérios, validações e testes. A TLC prevalece. Rode as verificações da TLC sobre o código final.

Use dados fictícios ou mascarados nos documentos e testes. Publicação, push e deploy seguem a autorização do usuário.
