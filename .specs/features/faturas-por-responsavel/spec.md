# Organização de faturas por responsável

**Approved**: 2026-12-19 - user: "Aprovo"

**Status**: spec e canvases aprovados. Começa depois da persistência local.

**Dependência de implementação**: concluir a [persistência local da revisão](../persistencia-local-revisao/spec.md) antes de implementar esta feature.

## Problem Statement

Hoje, conjuntos selecionam os cartões e o responsável é atribuído na revisão mensal. O novo fluxo organiza cartões por responsável já na primeira tela, mantém a origem bancária de cada transação na segunda e usa as atribuições para montar o resumo.

## Goals

- Organizar cartões na primeira tela por responsável, com os bancos e finais visíveis em cada grupo.
- Usar os responsáveis como filtro nas telas seguintes. Cada responsável assume o papel do conjunto na organização dos cartões e pode ter seus próprios limites.
- Atribuir e dividir gastos na revisão sem perder o cartão que o banco cobrou.
- Mostrar, no mês selecionado, quanto cabe a cada pessoa em parcelados, recorrentes e compras, com os repasses já considerados.
- Adaptar a aba de cada responsável ao orçamento configurado. Com pelo menos um limite, usar o resumo detalhado da aba **Você**. Com ambos em branco, usar o resumo compacto com transações e totais.

## Out of Scope

| Entrega | Motivo |
| --- | --- |
| Guardar decisões, vincular parcelas e recorrentes e conciliar parcelas previstas | Entregue pela [persistência local](../persistencia-local-revisao/spec.md). |
| Dividir uma compra entre três ou mais pessoas | Fica para depois. Hoje a divisão tem duas partes. |
| Enviar parte de uma compra para outro cartão | A compra fica no cartão em que foi cobrada. |
| Fechar ou congelar um mês | Trocas valem do vencimento selecionado em diante, então não há botão de fechamento. |
| Publicar, enviar ao remoto ou abrir PR | Depende de autorização própria. |

## Must never

| # | Must never | Criterion |
| --- | --- | --- |
| N1 | Atribuir silenciosamente um cartão novo a Você. | CART-01 |
| N2 | Mudar responsáveis de vencimentos anteriores ao trocar o padrão do cartão ou excluir uma pessoa. | CART-03, CART-07 |
| N3 | Fazer a compra sumir do cartão original ao atribuí-la a outra pessoa. | REV-01 |
| N4 | Contar o valor original e as partes novamente no resumo. | RES-01 |
| N5 | Misturar resultados de meses diferentes ao navegar entre vencimentos. | CART-05 |
| N6 | Mostrar um recorte parcial como se fosse o resumo completo. | RES-10 |

## External behavior

| Comportamento | Verificação | Evidência |
| --- | --- | --- |
| A Pluggy retorna os lançamentos separadamente do total oficial da fatura. | production | Consulta anterior do Neon: o total oficial veio preenchido com detalhamento parcial. O total do banco e as atribuições do Finny usam fontes diferentes. |
| A conta de crédito pode trazer a bandeira e os adicionais podem chegar apenas com o número. | doc, production | [Referência da Pluggy](https://docs.pluggy.ai/en/reference/account/accounts-retrieve). Na consulta anterior, as cinco contas trouxeram bandeira. Os adicionais consultados tinham apenas o campo de número. |

## Assumptions & Open Questions

**Open questions:** none.

## Answers

- **Fluxo das três telas** — "1ª tela: Organização de cartões por dono e banco"; "2ª tela: Organização de transações, que podem ser divididas, setadas dentro de um cartão para outro dono mas se mantém ali, as transações não somem do cartão"; "3ª tela: Resumo de tudo o que foi feito nas telas anteriores". Critérios CART-02, REV-01, REV-02, RES-01.
- **Q2, organização por dono** — "Mas com a separação de cartões por dono não seria redundante ter esses conjuntos? Acho que seria mais efetivo termos os donos e habilitar ou nao os donos para as exibições em próximas telas". Critério CART-04.
- **Limites por responsável** — "O limite não pode ser por responsável? É como se o conjunto fosse renomeado basicamente, só vamos fazer uma separação mais inteligente pra nao ficar setando na segunta etapa essas paradas." Critério RES-03.
- **Visual do resumo conforme os limites** — "se o valor de limite estiver configurado aparece na ultima tela do jeito q aparece hj para o "você" e se nao tiver setado, aparece a outra visualização la resumida só com transações e totalizadores por banco e total geral." Critérios RES-04 e RES-05.
- **Limite em uma única categoria e subtotais no resumo compacto** — "Sim pros dois." Confirma o resumo detalhado com um único limite, sem barra nem alerta na categoria sem limite, e a apresentação de um subtotal por cartão quando o banco tem mais de um cartão no resumo. Critérios RES-04, RES-06, RES-07 e RES-08.
- **Q3, rateio e apresentação** — "Pode ser mas quero q o cálculo reflita os 40 pq quero ver quanto tenho de parcelados e recorrentes para aquele mes, deixa um indicativo ali de q o total é tal mas foi dividido em tal e por favor nao deixe com cara de IA. Iremos alterar primeiro os canvas." Critérios REV-02, REV-03, RES-01, RES-02, VIS-01.
- **Q1 e Q4, cartão novo e mudança de responsável** — "O restante é sim e quero q comece a registrar em algum lugar nossas decisões para nao se perderem." Critérios CART-01 e CART-03.
- **Carregamento por vencimento** — "Acho que a fonte de dados nao precisa mais ter ali, deve ser automatico o puxar faturas a medida que seleciono um mes de vencimento ali." Critério CART-05.
- **Identidade visual** — "gostaria dessas bandeiras de cartões e tbm as cores se possivel hehe, com nome do banco e tal." Critério VIS-02.
- **Limite desta entrega** — "nao vamos subir isso em, somente os docs do spec driven." Ver Out of Scope.
- **Oito recomendações da revisão dos canvases** — "é só isso msm a segunda tela é organização e a terceira o resumo do que organizamos. Ajusta a spec correta pra ficar certinho e implementarmos?" Aceita pessoa desligada (CART-04, RES-10), troca sem fechar o mês (CART-03), divisão no mesmo cartão e entre duas pessoas (REV-01, REV-05, Out of Scope), exclusão (CART-07), limites e compras sem responsável (RES-09, RES-11, RES-12, RES-13). Marcação única e estorno estão na [persistência](../persistencia-local-revisao/spec.md), em DATA-04 e VINC-21.
- **Dividir pelo menu** — "Eu gostei da ideia mas queria q ao inves do dividir valor, teria dividir com Gabi, Dividir com x, todos os q estiverem cadastrados no banco no caso, dai ja divide meio a meio, se precisar de outro valor ai usa a tela 4. Pelo jeito q eu uso seria um clique a menos e a tela 2 só existiria caso nao fosse metade e eu clicasse no editar divisão." Critérios REV-04 e REV-05.
- **Próxima fatura** — "Também gostaria de padronizar essa exibição com a da atual, no sentido de ter todos responsáveis retornando tbm. A visualização é essa msm, só com a tabela q falei antes, mas podendo filtrar por pessoa tbm". Critério RES-14.
- **Primeiro dono e limite por mês** — as perguntas "Quando você atribui um cartão novo a alguém pela primeira vez em dezembro, o que acontece com ele em novembro e nos meses anteriores?" e "Se você mudar o limite de alguém em dezembro, o resumo dos meses anteriores deve mostrar qual limite?" receberam a recomendação "Vale para trás também" e "O limite da época". Resposta: "ajusta tudo pra deixar certinho pra eu chamar outro chat". Critérios CART-09 e RES-16.

## User Stories

### P1: Organizar cartões e escolher quem aparece

1. **CART-01** WHEN um cartão é recebido pela primeira vez e ainda não tem atribuição THEN o Finny SHALL mostrá-lo em **Sem responsável**.
2. **CART-02** WHILE a primeira tela está aberta o Finny SHALL agrupar os cartões pelo responsável padrão, com identificação por banco e final.
3. **CART-03** WHEN o dono padrão de um cartão é trocado por outro THEN o Finny SHALL aplicar a troca do vencimento selecionado em diante, preservando os vencimentos anteriores, as compras ajustadas à mão e as compras vinculadas.
4. **CART-04** WHILE uma pessoa está desligada a revisão SHALL esconder os cartões dela, exceto as compras que têm parte de alguém ligado. Os cartões das pessoas ligadas mostram todas as suas compras, e as compras sem responsável aparecem sempre. A escolha fica salva e vale para todos os vencimentos até ser mudada.
5. **CART-05** WHEN o vencimento é selecionado THEN o Finny SHALL carregar a fatura correspondente automaticamente pela Pluggy, exibindo apenas o resultado da seleção mais recente.
6. **CART-06** IF o nome de um responsável está vazio ou já existe entre os responsáveis ativos, sem diferenciar maiúsculas e acentos, THEN o Finny SHALL impedir o salvamento e dizer o motivo ao lado do campo.
7. **CART-07** WHEN a exclusão de um responsável é confirmada THEN os cartões, as compras e as partes dele SHALL passar para **Sem responsável** do vencimento selecionado em diante. Os anteriores mantêm o nome.
8. **CART-08** The Finny SHALL manter o responsável **Você** sem opção de exclusão.
9. **CART-09** WHEN um cartão que nunca teve dono recebe o primeiro THEN o Finny SHALL aplicar esse dono a todos os vencimentos, inclusive os anteriores, preservando as compras já ajustadas à mão.
10. **CART-10** WHEN um responsável é renomeado THEN o novo nome SHALL aparecer em todos os vencimentos.
11. **CART-11** IF todos os responsáveis estão desligados THEN o Finny SHALL impedir o avanço para a revisão e pedir que ao menos um seja ligado.

### P1: Conferir e dividir lançamentos

1. **REV-01** WHEN um lançamento é atribuído a outro responsável THEN a revisão SHALL manter a linha visível no cartão original da cobrança.
2. **REV-02** WHEN um lançamento de R$ 100,00 é dividido em R$ 60,00 e R$ 40,00 THEN a revisão SHALL identificar o valor original e as duas partes, com seus responsáveis.
3. **REV-03** WHEN uma parcela ou recorrência é dividida THEN a parte atribuída SHALL entrar na mesma categoria do lançamento original, no vencimento em revisão.
4. **REV-04** WHEN a pessoa abre o campo Responsável de uma compra que já tem responsável THEN o menu SHALL listar todos os responsáveis cadastrados e uma opção "Dividir com" para cada um dos demais.
5. **REV-05** WHEN a pessoa escolhe "Dividir com Gabi" THEN o Finny SHALL dividir a compra meio a meio na hora, sem abrir janela, e mostrar "Você e Gabi" no campo. O centavo que sobra fica com a primeira pessoa.
6. **REV-06** WHEN a pessoa abre o campo de uma compra dividida THEN o menu SHALL mostrar o valor de cada um, **Editar divisão**, que abre a janela de valores, e **Desfazer divisão**, que devolve a compra inteira ao dono do cartão. Se o cartão não tem dono, a compra volta para **Sem responsável**.
7. **REV-07** IF o valor informado em **Editar divisão** está vazio, é inválido ou fica fora do intervalo entre R$ 0,01 e o valor da compra menos R$ 0,01 THEN o Finny SHALL manter a divisão anterior e mostrar o intervalo aceito. A segunda parte é sempre calculada pela diferença.
8. **REV-08** WHILE uma compra está sem responsável o menu SHALL listar apenas as pessoas. As opções de dividir aparecem depois da escolha.

### P1: Compartilhar o resumo

1. **RES-01** WHEN uma compra de R$ 100,00 é rateada em R$ 60,00 para Você e R$ 40,00 para outra pessoa THEN o resumo completo SHALL contabilizar R$ 60,00 em Você e R$ 40,00 no outro responsável, somando R$ 100,00 uma única vez.
2. **RES-02** WHEN a parte de R$ 40,00 pertence a um lançamento parcelado ou recorrente THEN o resumo do responsável SHALL contar R$ 40,00 em parcelados e recorrentes daquele vencimento.
3. **RES-03** WHILE um responsável está configurado, o Finny SHALL permitir definir separadamente seus limites para **Parcelados e recorrentes** e **Compras do mês**.
4. **RES-04** WHILE pelo menos um dos dois limites do responsável está configurado, a aba dele SHALL usar o layout detalhado atual de **Você**, com os gastos e limites do próprio responsável.
5. **RES-05** WHILE os dois limites do responsável estão em branco, a aba dele SHALL mostrar o layout compacto, com total geral em destaque e transações agrupadas por banco.
6. **RES-06** WHILE a aba detalhada tem uma categoria sem limite configurado, a tela SHALL mostrar o gasto dessa categoria sem barra de progresso nem alerta de limite. A categoria que tem limite usa a apresentação atual de **Você**.
7. **RES-07** WHILE um banco tem lançamentos de mais de um cartão no resumo compacto, a tela SHALL mostrar o total do banco e um subtotal por cartão, junto de seus respectivos lançamentos.
8. **RES-08** WHILE um banco tem lançamentos de um único cartão no resumo compacto, a tela SHALL identificar o banco e o final do cartão no mesmo bloco e mostrar um único subtotal.
9. **RES-09** WHEN uma compra de R$ 100,00 é dividida em R$ 60,00 e R$ 40,00 THEN cada pessoa SHALL consumir do próprio limite só a sua parte, na categoria da compra.
10. **RES-10** WHILE há pessoa desligada o Resumo e o Markdown SHALL somar apenas as partes de quem está ligado, com aviso de resumo parcial e o valor que ficou de fora.
11. **RES-11** WHEN o Finny inicia sem limites salvos THEN **Você** SHALL começar com R$ 1.600,00 em cada categoria e os demais responsáveis com os dois limites em branco.
12. **RES-12** WHILE a aba **Geral** está aberta o Resumo SHALL mostrar os totais por pessoa, sem limites.
13. **RES-13** WHILE existe compra sem responsável o Finny SHALL permitir avançar ao Resumo e mostrar esse valor só em **Geral**, em linha própria.
14. **RES-14** WHEN a pessoa escolhe um vencimento futuro no Resumo THEN o Finny SHALL mostrar últimas parcelas, parcelados e recorrentes previstos, com filtro por todos os responsáveis ligados.
15. **RES-15** WHEN o mês tem juros, IOF ou anuidade THEN o Resumo SHALL listar esses valores em **Encargos e ajustes**, dentro do total da pessoa e fora dos dois limites.
16. **RES-16** WHEN o limite de um responsável é alterado em dezembro THEN o Finny SHALL usar o novo limite de dezembro em diante e manter nos vencimentos anteriores o limite que valia neles.

#### Layouts do resumo por responsável

Esta regra se aplica à aba individual do responsável no vencimento que está em revisão. A escolha do layout considera os limites configurados para a pessoa. Os lançamentos, os valores atribuídos e seus sinais são os mesmos nos dois layouts.

| Parcelados e recorrentes | Compras do mês | Resultado esperado |
| --- | --- | --- |
| Configurado | Configurado | Resumo detalhado. Os dois cartões de orçamento exibem gasto e limite. |
| Configurado | Em branco | Resumo detalhado. Parcelados e recorrentes exibem o limite. Compras do mês exibem o gasto, sem barra ou alerta. |
| Em branco | Configurado | Resumo detalhado. Compras do mês exibem o limite. Parcelados e recorrentes exibem o gasto, sem barra ou alerta. |
| Em branco | Em branco | Resumo compacto. Exibe total geral, transações, total por banco e subtotais por cartão conforme RES-07 e RES-08. |

**Exemplo para verificar a interface.** Use dados fictícios. Um responsável tem uma parcela de R$ 80,00 no Itaú · 1234, uma recorrência de R$ 40,00 no Itaú · 2345 e uma compra de R$ 30,00 no Inter · 3456. Na visão compacta, o total geral é R$ 150,00. O Itaú mostra R$ 120,00 e discrimina os subtotais de R$ 80,00 e R$ 40,00. O Inter mostra apenas R$ 30,00, com o final 3456 no cabeçalho. Ao configurar um limite de R$ 200,00 apenas para **Parcelados e recorrentes**, a aba muda para o layout detalhado. **Parcelados e recorrentes** mostra R$ 120,00 de R$ 200,00. **Compras do mês** mostra R$ 30,00 sem barra nem alerta de limite. O total continua em R$ 150,00.

**Referência visual.** Conferir a interface implementada contra os canvases aprovados para os estados de dois limites, um limite e nenhum limite.

### P2: Verificar a interface com os canvases aprovados

1. **VIS-01** WHEN a interface mostra uma transação dividida THEN ela SHALL manter o valor da parte em destaque e usar uma linha curta para indicar o total original e a divisão, conforme o canvas aprovado.
2. **VIS-02** WHEN um cartão é exibido THEN ele SHALL mostrar banco e final, usar a cor do banco e exibir a bandeira quando ela estiver confirmada.
3. **VIS-03** WHEN a fatura do vencimento termina de carregar THEN o Finny SHALL mostrar os cartões por responsável, como em `captures/Finny-1-Cartoes.png`.
4. **VIS-04** WHEN a pessoa usa o botão de editar de um responsável THEN o Finny SHALL mostrar o painel com nome, limites, cartões e **Excluir**, como em `captures/Finny-1b-Responsavel.png`.
5. **VIS-05** WHEN a pessoa usa **Excluir** no painel THEN o Finny SHALL mostrar a confirmação com o que passa para Sem responsável, como em `captures/Finny-1e-Excluir.png`.
6. **VIS-06** WHILE a fatura de outro vencimento está sendo buscada o Finny SHALL mostrar o carregamento, como em `captures/Finny-1c-Carregando.png`.
7. **VIS-07** IF a Pluggy não entrega os lançamentos de parte dos cartões THEN o Finny SHALL mostrar a fatura incompleta, como em `captures/Finny-1d-Dados-Parciais.png`.
8. **VIS-08** WHEN a pessoa usa **Revisar lançamentos** THEN o Finny SHALL mostrar a revisão por cartão, como em `captures/Finny-2-Revisao.png`.
9. **VIS-09** WHEN a pessoa usa **Editar divisão** THEN o Finny SHALL mostrar a janela com as duas partes, como em `captures/Finny-2b-Dividir.png`.
10. **VIS-10** IF a pessoa aplica uma divisão com valor inválido THEN o Finny SHALL mostrar o erro junto dos campos, como em `captures/Finny-2e-Valor-Invalido.png`.
11. **VIS-11** WHEN um vencimento traz compras vinculadas THEN o Finny SHALL mostrar a origem das decisões, as perguntas, as recorrentes que não vieram e a opção **Só neste mês** depois de uma troca, como em `captures/Finny-2c-Lembradas.png`.
12. **VIS-12** WHILE há pessoa desligada na revisão o Finny SHALL mostrar o aviso e apenas os cartões que CART-04 permite, como em `captures/Finny-2d-Pessoa-Desligada.png`.
13. **VIS-13** WHEN a pessoa usa **Ver resumo** THEN o Finny SHALL mostrar a aba **Geral**, como em `captures/Finny-3-Geral.png`.
14. **VIS-14** WHILE há pessoa desligada no Resumo o Finny SHALL mostrar o resumo parcial, como em `captures/Finny-3-Geral-Parcial.png`.
15. **VIS-15** WHEN a pessoa abre a aba de alguém com dois limites THEN o Finny SHALL mostrar o resumo detalhado, como em `captures/Finny-3-Dois-Limites.png`.
16. **VIS-16** WHEN a pessoa abre a aba de alguém com um limite THEN o Finny SHALL mostrar o resumo detalhado com uma categoria sem barra, como em `captures/Finny-3-Um-Limite.png`.
17. **VIS-17** WHEN a pessoa abre a aba de alguém sem limites THEN o Finny SHALL mostrar o resumo compacto, como em `captures/Finny-3-Sem-Limite.png`.
18. **VIS-18** WHEN a pessoa escolhe um vencimento futuro no Resumo THEN o Finny SHALL mostrar a previsão, como em `captures/Finny-3b-Proxima-Fatura.png`.
19. **VIS-19** WHEN a pessoa abre o campo Responsável de uma compra de uma só pessoa THEN o Finny SHALL mostrar abaixo do campo as pessoas e, depois de uma linha, "Dividir com" cada uma das demais, como em `captures/Finny-2f-Menu-Pessoa.png`.
20. **VIS-20** WHEN a pessoa abre o campo Responsável de uma compra dividida THEN o Finny SHALL mostrar abaixo do campo o valor de cada um, **Editar divisão** e **Desfazer divisão**, como em `captures/Finny-2g-Menu-Dividida.png`.

## Differences from the source

None - the product matches the source

## Sources

- [Canvases do Finny](../../../design/finny-canvas/project). Origem das imagens abaixo. A [folha de estilo](../../../design/finny-canvas/project/Main.dc.html) define os componentes, e `finny.css` traz as medidas e as cores. Os textos valem como estão. Nomes, datas e valores são fictícios.
- ![Finny-1-Cartoes](captures/Finny-1-Cartoes.png) - binding - os cartões por responsável
- ![Finny-1b-Responsavel](captures/Finny-1b-Responsavel.png) - binding - o painel com nome, limites, cartões e Excluir
- ![Finny-1e-Excluir](captures/Finny-1e-Excluir.png) - binding - a confirmação com o que passa para Sem responsável
- ![Finny-1c-Carregando](captures/Finny-1c-Carregando.png) - binding - o carregamento
- ![Finny-1d-Dados-Parciais](captures/Finny-1d-Dados-Parciais.png) - binding - a fatura incompleta
- ![Finny-2-Revisao](captures/Finny-2-Revisao.png) - binding - a revisão por cartão
- ![Finny-2b-Dividir](captures/Finny-2b-Dividir.png) - binding - a janela com as duas partes
- ![Finny-2e-Valor-Invalido](captures/Finny-2e-Valor-Invalido.png) - binding - o erro junto dos campos
- ![Finny-2c-Lembradas](captures/Finny-2c-Lembradas.png) - binding - a origem das decisões, as perguntas, as recorrentes que não vieram e a opção Só neste mês depois de uma troca
- ![Finny-2d-Pessoa-Desligada](captures/Finny-2d-Pessoa-Desligada.png) - binding - o aviso e apenas os cartões que CART-04 permite
- ![Finny-2f-Menu-Pessoa](captures/Finny-2f-Menu-Pessoa.png) - binding - o menu aberto com as opções de dividir
- ![Finny-2g-Menu-Dividida](captures/Finny-2g-Menu-Dividida.png) - binding - o menu aberto de uma compra dividida
- ![Finny-3-Geral](captures/Finny-3-Geral.png) - binding - a aba Geral
- ![Finny-3-Geral-Parcial](captures/Finny-3-Geral-Parcial.png) - binding - o resumo parcial
- ![Finny-3-Dois-Limites](captures/Finny-3-Dois-Limites.png) - binding - o resumo detalhado
- ![Finny-3-Um-Limite](captures/Finny-3-Um-Limite.png) - binding - o resumo detalhado com uma categoria sem barra
- ![Finny-3-Sem-Limite](captures/Finny-3-Sem-Limite.png) - binding - o resumo compacto
- ![Finny-3b-Proxima-Fatura](captures/Finny-3b-Proxima-Fatura.png) - binding - a previsão
- Revisão de associação de estornos em [review.md](../revisao-cartoes-janeiro/review.md). Preservar a origem e os valores anteriores ao rateio ajuda a evitar associações equivocadas.
