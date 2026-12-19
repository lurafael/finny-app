verified_sha: 5735c023062cded37c48ec180a243e005badebe0

# Review

Revisão independente do diff local de `tela/painel.js` sobre o commit indicado acima. O escopo é preservar o comportamento da revisão enquanto se evita recomputação e se concentra a remoção de rateio.

## Findings

Nenhum problema confirmado.

## Notes

- Comparei as duas versões em memória com uma compra de R$ 85,25 dividida entre dois cartões, uma linha desmarcada e um destino por parte. A seleção, os valores de R$ 42,63 e R$ 42,62 e o estado após desfazer foram iguais.
- O backend produz tipos por classificação própria e a demonstração segue a mesma normalização. Não há emitente de `investimento` no código entregue.
- A lista derivada é reaproveitada dentro da mesma renderização. Os próximos cliques continuam recalculando a lista.
- Os tempos de espera foram preservados. Os 17 testes existentes passaram. Nenhuma captura foi entregue como referência nesta alteração.
