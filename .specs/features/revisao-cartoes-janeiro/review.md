verified_sha: 931c5cb2e5863843c10494b3e8dc415e7076d35d

# Review

Revisão independente das alterações locais sobre o commit acima. Hash do diff rastreado no início `32649e4609d023b55e2b7b7699453f7b06aa2e86`. O commit serve como base da revisão e o diff identifica o código avaliado.

O cartão 7101 passa na verificação de janeiro. A ordenação ainda apresenta duas associações incorretas em cenários reproduzíveis. As duas afetam a leitura da tabela e preservam a soma das linhas.

## Findings

1. **Um estorno parcelado pode aparecer junto da compra errada.** Em `tela/markdown.js:31` e `tela/markdown.js:57`, a chave aceita cartão, nome normalizado, dia da compra e quantidade de parcelas. Ela não distingue duas compras feitas na mesma loja e dia quando apenas uma delas tem débito no período. Teste em memória com um débito 2/3 de R$ 120,00, o estorno 2/3 de R$ 55,00 de outro plano e uma compra avulsa. O retorno foi `[avulsa, débito, estorno]`, colocando a compra de R$ 120,00 junto do crédito alheio.
2. **Dividir uma compra avulsa no mesmo cartão separa o estorno correspondente.** A divisão troca `valor` pelos valores alocados em `tela/painel.js:117`. A chave da compra em `tela/markdown.js:29` e a busca em `tela/markdown.js:63` comparam esse valor com o do estorno. Teste em memória com uma compra de R$ 100,00 dividida em R$ 55,00 e R$ 45,00, seu estorno integral de R$ 100,00 e uma compra avulsa. O retorno foi `[estorno, avulsa, parte 1, parte 2]`.

## Notes

- Consultei a API real em modo de leitura. O cartão 7101 consta no catálogo histórico e a amostra retornou zero lançamentos vinculados ou pendentes para ele no vencimento de janeiro de 2027. O importador não imputa parcelas ao mês escolhido a partir do histórico.
- No fluxo da revisão, **Todos** usa o catálogo inteiro e **Do conjunto** usa só os cartões escolhidos. O resumo continua a partir do conjunto.
- A visão por destino calcula subtotais com os mesmos lançamentos do total geral e renderiza um bloco por cartão. Nenhuma captura recebeu status de referência para esta entrega.
- `node --run test` concluiu com 15 aprovados. Os dois testes de revisão foram executados em memória. Nenhum código ou dado da aplicação foi alterado.
