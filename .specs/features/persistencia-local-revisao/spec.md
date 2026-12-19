# Persistência local da revisão

**Approved**: 2026-12-19 - user: "Aprovo"

**Status**: spec aprovada. Desenho, tarefas e código aguardam autorização. Feature anterior à organização de faturas por responsável.

## Problem Statement

Hoje, a aba guarda responsáveis e decisões de revisão em memória. Ao recarregar, perde-se o trabalho, e todo mês a pessoa classifica e divide de novo as mesmas parcelas e assinaturas. O Finny deve guardar a decisão na compra: a pessoa decide uma vez e, nos meses seguintes, confere só o que é novo ou gerou dúvida.

## Goals

- Recuperar responsáveis e decisões de revisão após recarregar a aba ou reiniciar o servidor.
- Levar responsável, divisão e classificação de parcelas e recorrentes para os vencimentos seguintes, inclusive na previsão.
- Manter o que for confirmado com base no mês anterior e perguntar quando houver dúvida.
- Preservar cartão de origem, categorias, sinais, valores em centavos e os totais da revisão, das previsões e do Markdown.
- Deixar a origem de cada dado rastreável. A Pluggy fornece a fatura e os lançamentos. O banco local guarda as decisões do usuário. A interface projeta esses dados e conserva só o estado transitório dos controles.
- Simplificar o código tocado após a implementação com `ponytail`, mantendo os critérios e as verificações da `tlc-spec-driven`.

## Out of Scope

| Entrega | Motivo |
| --- | --- |
| Substituir conjuntos por responsáveis, arrastar cartões ou redesenhar as telas | Feature seguinte, com spec e canvases próprios. |
| Guardar conjuntos e os limites deles | A [feature seguinte](../faturas-por-responsavel/spec.md) troca conjuntos por responsáveis com limites próprios. Até lá, conjuntos continuam em memória, como hoje. |
| Detectar recorrentes automaticamente | Quem classifica como recorrente é a pessoa, na revisão. |
| Guardar um fechamento congelado com as transações e o Markdown históricos | Exige decisão própria sobre o que arquivar e como reabrir. |
| Arquivar faturas completas para consulta offline | A fatura continua vindo da Pluggy. Em caso de indisponibilidade, o Finny mostra o que estiver disponível para o vencimento e informa a falha. |
| Criar contas de usuário, sincronização remota, deploy ou alterar a frequência de consulta à Pluggy | A base proposta é para o Finny local. |
| Implementar código, editar os canvases ou publicar nesta etapa | A entrega é fechar a spec e alinhar a documentação do projeto. |

## Must never

| # | Must never | Criterion |
| --- | --- | --- |
| N1 | Confirmar um salvamento que falhou ou aplicar só parte de uma edição. | DATA-10 |
| N2 | Herdar uma decisão por semelhança sem perguntar à pessoa. | DATA-07, VINC-08, VINC-10, VINC-11 |
| N3 | Mudar centavos, contar uma parte duas vezes ou apresentar pagamento de fatura como gasto. | DATA-08, DATA-09 |
| N4 | Fazer uma aba atrasada sobrescrever mudanças que ela ainda não carregou. | DATA-11 |
| N5 | Apagar, recriar ou substituir por memória um banco existente por causa de um erro de abertura ou migração. | DATA-12 |
| N6 | Gravar credenciais ou despejos de respostas da Pluggy no banco local. | DATA-13 |
| N7 | Apresentar outra fatura ou um total zerado como resultado de uma consulta incompleta. | DATA-20, DATA-21 |
| N8 | Aplicar ajustes fictícios da demonstração aos dados reais. | DATA-18 |
| N9 | Somar a parcela prevista e a parcela real da mesma compra. | VINC-03 |
| N10 | Mudar um vencimento anterior ao alterar uma compra vinculada. | VINC-15, VINC-17 |
| N11 | Aceitar gravação pedida por outro site aberto no navegador. | DATA-23 |

## External behavior

| Comportamento | Verificação | Evidência |
| --- | --- | --- |
| O módulo `node:sqlite` faz parte do Node 22.18.0, versão fixada pelo projeto para a CI. | doc, sandbox | [Documentação do Node 22.18.0](https://nodejs.org/download/release/v22.18.0/docs/api/sqlite.html). Uma prova local com Node 26.15.1 inseriu e recuperou 150 centavos num SQLite em memória. A execução da feature na versão mínima continua sendo critério de entrega. |
| O Finny vincula lançamentos fechados pelo identificador da fatura e consulta pendências pelo vencimento previsto. | test | `conferir.test.ts`, casos de fatura fechada e ciclo em aberto. A persistência reaplica decisões sobre esse resultado. |
| A mesma movimentação pode reaparecer na Pluggy com outro ID depois de ser removida e recriada. | doc | [Ciclo das parcelas na Pluggy](https://docs.pluggy.ai/en/docs/products/credit-card-installments). Esta etapa exige vínculo inequívoco para restaurar um ajuste. |
| O banco pode enviar todas as parcelas de uma vez ou só a do mês. O envio mês a mês é o mais comum entre os grandes bancos. | doc | [Parcelas na Pluggy](https://docs.pluggy.ai/en/docs/products/credit-card-installments), consultada em 2026-12-19. O Finny precisa prever as parcelas que o banco não envia. |
| O Open Finance não informa um identificador do parcelamento, e os campos de parcela só vêm quando a instituição os retorna. | doc | Mesma página. Ela indica comparar número, total de parcelas, data e loja. Sem esses dados, o Finny pergunta (VINC-11). |
| A documentação consultada não descreve como uma antecipação aparece. | doc | Mesma página. VINC-04 depende só de as parcelas chegarem com número e total. Se vierem sem eles, vale VINC-11. |
| O total oficial pode chegar com detalhamento parcial. | production | Conferência anterior da fatura de dezembro. O valor oficial e a soma das linhas disponíveis já são tratados separadamente no Finny. |

## Assumptions & Open Questions

**Open questions:** none.

## Answers

- **Ordem e objetivo** — "Crie uma nova feature que vai vir antes" e "troca de dados em memoria para banco de dados". Critérios DATA-01 a DATA-05. Esta feature é pré-requisito da organização por responsáveis.
- **Qualidade do código** — "um codigo legivel, resumido e de qualidade após a implementação, usando a skill ponytail". Critérios DATA-14 e DATA-15.
- **Ordem das skills** — "sempre utilizaremos grillme para discussão de ideias > o tlc correto para essa ideia do arquivo de resumo > após implementação uso do ponytail para enxugar, desde q nao fira o tlc que é o core do desenvolvimento." Regra registrada em [AGENTS.md](../../../AGENTS.md). Critério DATA-15.
- **SQLite, escopo dos dados, primeira execução e demonstração** — "Sim pros quatro." Confirma SQLite local, armazenamento apenas das configurações e decisões da revisão, primeira execução sem transferir a revisão que já está em memória e demonstração transitória. Critérios DATA-13, DATA-16, DATA-17 e DATA-18.
- **Indisponibilidade da Pluggy** — "Sobre a fatura completa nao precisa, se estiver indisponivel só avisa e traz os dados q tiver. Não vamos bater cabeça com siso" Critérios DATA-19, DATA-20 e DATA-21.
- **Documentação e limite desta entrega** — "Fecha a spec da persistência com a TLC Spec Driven e inclui os ajustes no README, CONTRIBUTING e modelo de ideias. Não mexe no app nem nos canvases ainda." Critério DATA-22 e Out of Scope.
- **Objetivo da persistência** — "A questão 2 é o q me motivou a criar um banco de dados, os parcelados eu quero que por exemplo estou na 3/5, logo, ja popule 4 e 5 com o responsavel vinculado. Se houver divergencia nos retornos pq eu antecipei parcela por ex. mantenha o responsavel, eu quero q seja facil demais mes q vem eu ajustar as coisas parceladas e que o que for recorrente tbm o sistema ja saiba, alem dos nomes q vao sendo cadastrados serem salvos tbm, quero uma estrutura de banco de dados q suporte isso e seja boa para esse tipo de coisa." Critérios DATA-02 e VINC-01 a VINC-07 e VINC-18.
- **Quem classifica recorrente** — "quem seta recorrente ou nao sou eu na hora da segunda etapa, eu quero q sempre fique vinculado para o prox mes sabe? alguma forma de ver isso." Critérios VINC-06, VINC-07 e VINC-19. Detecção automática em Out of Scope.
- **Certeza e dúvida** — "Isso, achei bom, oq nao tiver certeza confirmar comigo, o que conseguir validar com base no mes anterior como parcelados por ex. manter, da pra fazer? eu achei bom oq vc fez". Aprova a ideia mostrada na conversa e define a regra geral. Critérios VINC-05, VINC-08 a VINC-17 e VINC-21.
- **Divisão no mesmo cartão, marcação única e estorno** — "é só isso msm a segunda tela é organização e a terceira o resumo do que organizamos. Ajusta a spec correta pra ficar certinho e implementarmos?" Aceita as oito recomendações apresentadas. Nesta feature: DATA-04, DATA-08 e VINC-21. As demais estão na [feature seguinte](../faturas-por-responsavel/spec.md).
- **Conjuntos e limites fora do banco nesta entrega** — perguntado se a spec do banco estava aprovada com os conjuntos fora dele: "Aprovo". Ver Out of Scope. Critério DATA-01.

## User Stories

### P1: Retomar a organização do Finny

1. **DATA-01** WHEN a pessoa salva um responsável, uma decisão do mês ou um vínculo e reinicia o Finny THEN o app SHALL carregar os três com os mesmos dados.
2. **DATA-02** WHEN a pessoa cria um responsável e reabre o Finny THEN o app SHALL apresentar o mesmo responsável nos seletores existentes.
3. **DATA-03** WHEN a pessoa salva mudanças numa revisão e reabre o mesmo vencimento na mesma fonte THEN o app SHALL restaurar os destinos, as classificações manuais e as divisões das linhas identificadas.
4. **DATA-04** WHEN a pessoa desmarca uma compra e reabre a revisão THEN o app SHALL mantê-la fora do total de todos os responsáveis naquele vencimento, incluindo todas as partes de uma compra dividida.
5. **DATA-05** WHEN a pessoa desfaz uma divisão e reinicia o Finny THEN a revisão SHALL mostrar a compra inteira com um único responsável.
6. **DATA-06** WHEN a pessoa alterna fonte ou vencimento THEN o app SHALL mostrar as decisões daquela fonte e daquele vencimento, somadas apenas aos vínculos definidos em VINC-01 a VINC-21.
7. **DATA-07** IF uma linha importada deixa de corresponder de forma inequívoca à linha ajustada THEN o Finny SHALL conservar o ajuste salvo sem aplicá-lo a outra linha por semelhança.

**Independent Test**: criar dois responsáveis e ajustar dois vencimentos com dados fictícios. Salvar, fechar a aba, reiniciar o servidor com o mesmo banco e conferir a restauração no contexto certo.

### P1: Lembrar parcelas e recorrentes

Um **vínculo** guarda o que a pessoa decidiu sobre uma compra que continua nos meses seguintes. Para comparar lojas, o Finny ignora maiúsculas, acentos, pontuação, prefixos de intermediador, como `PAG*`, e o número da parcela no fim do nome. Outros números contam, para não confundir duas filiais. A decisão feita à mão em um vencimento vale mais que o vínculo, e o vínculo vale mais que o responsável padrão.

1. **VINC-01** WHEN a pessoa define o responsável ou a divisão de uma parcela THEN o Finny SHALL vincular a decisão à compra, identificada por cartão, loja, data da compra e total de parcelas.
2. **VINC-02** WHEN a parcela 3/5 de dezembro tem vínculo THEN a previsão SHALL mostrar a 4/5 em janeiro e a 5/5 em fevereiro com o mesmo responsável, mesmo que a Pluggy ainda não as tenha enviado.
3. **VINC-03** WHEN a parcela real chega THEN o Finny SHALL substituir a parcela prevista de mesmo número e contar o valor uma única vez.
4. **VINC-04** WHEN as parcelas 4/5 e 5/5 chegam antecipadas em janeiro THEN o Finny SHALL manter o responsável nas duas e retirar a 5/5 da previsão de fevereiro.
5. **VINC-05** WHEN uma compra de R$ 100,00 vinculada em R$ 60,00 e R$ 40,00 volta com R$ 114,30 THEN o Finny SHALL dividir em R$ 68,58 e R$ 45,72. Um centavo de arredondamento fica com a primeira pessoa.
6. **VINC-06** WHEN a pessoa classifica uma compra como Recorrente THEN o Finny SHALL vincular classificação, responsável e divisão ao cartão e à loja.
7. **VINC-07** WHEN um vencimento posterior traz uma única cobrança da mesma loja no mesmo cartão THEN a compra SHALL chegar como Recorrente, com o responsável e a divisão do vínculo, mesmo que o valor tenha mudado.
8. **VINC-08** IF a recorrente não foi reconhecida e há no mês uma cobrança da mesma loja em outro cartão, ou no mesmo cartão com nome que começa pela mesma palavra de quatro letras ou mais, THEN a linha SHALL perguntar se é a mesma compra.
9. **VINC-09** WHEN a pessoa responde à pergunta THEN o Finny SHALL salvar a resposta. Com Sim, o novo nome ou cartão passa a ser reconhecido. Com Não, o mesmo par não volta a ser perguntado.
10. **VINC-10** IF o vencimento traz duas ou mais cobranças da mesma loja recorrente no mesmo cartão THEN o Finny SHALL perguntar qual é a recorrente.
11. **VINC-11** IF uma parcela chega sem data da compra ou corresponde a mais de uma compra vinculada THEN o Finny SHALL perguntar a qual compra ela pertence.
12. **VINC-12** WHILE uma pergunta não foi respondida a compra SHALL entrar no total do mês com o responsável padrão, sem herdar decisão.
13. **VINC-13** WHEN a fatura do cartão fecha sem a cobrança de uma recorrente THEN a revisão SHALL mostrar "Não veio este mês", sem somar valor.
14. **VINC-14** WHEN uma recorrente falta em duas faturas fechadas seguidas THEN o Finny SHALL perguntar se deve parar de prever.
15. **VINC-15** WHEN a pessoa troca o responsável ou a divisão de uma compra vinculada THEN a mudança SHALL valer do vencimento aberto em diante e preservar os anteriores.
16. **VINC-16** WHEN a pessoa escolhe "só neste mês" na troca THEN a mudança SHALL valer apenas no vencimento aberto.
17. **VINC-17** WHEN a pessoa muda uma recorrente para Compra do mês ou confirma que ela parou THEN o vínculo SHALL terminar no vencimento aberto e preservar os anteriores.
18. **VINC-18** WHILE uma recorrente está vinculada a previsão dos dois vencimentos seguintes SHALL mostrá-la com o último valor cobrado e o mesmo responsável, contada uma única vez quando a Pluggy também a prevê.
19. **VINC-19** WHEN uma linha recebe a decisão de um vínculo THEN a revisão SHALL indicar o mês de origem, como em "Igual a dezembro".
20. **VINC-20** WHEN a pessoa usa "Ver só o que falta" THEN a revisão SHALL listar apenas as linhas com pergunta e as que não têm decisão herdada nem feita à mão.
21. **VINC-21** WHEN um estorno corresponde a uma única compra dividida THEN o Finny SHALL aplicar a ele a mesma proporção. Se a correspondência não for única, a linha pergunta.

**Independent Test**: com dados fictícios, revisar dezembro com uma parcela 3/5, uma recorrente e uma divisão. Reiniciar o servidor e abrir janeiro com a 4/5 e a 5/5 juntas, a recorrente com outro valor e uma loja com nome alterado. Só a loja alterada pergunta, e fevereiro não prevê a 5/5.

### P1: Preservar cálculos e impedir perda de alterações

1. **DATA-08** WHEN uma compra de R$ 85,25 é dividida entre duas pessoas em R$ 42,63 e R$ 42,62 e o Finny é reiniciado THEN as duas partes SHALL continuar no cartão da cobrança, com os mesmos responsáveis e soma de R$ 85,25.
2. **DATA-09** WHEN o mesmo conjunto de lançamentos fictícios é revisado antes e depois de reabrir os ajustes salvos THEN o resultado SHALL manter os mesmos totais, conservar o sinal de estornos e manter pagamentos de fatura fora dos gastos.
3. **DATA-10** IF uma edição que afeta mais de um registro falha ao ser salva THEN o Finny SHALL manter a última versão completa e informar que a edição não foi salva.
4. **DATA-11** IF a edição enviada se baseia numa versão anterior à já salva THEN o Finny SHALL preservar a versão mais recente e indicar que os dados precisam ser atualizados antes de salvar novamente.
5. **DATA-12** IF o banco existente não puder ser aberto ou atualizado para a versão esperada THEN o Finny SHALL conservar o arquivo e impedir alterações até o problema ser resolvido.
6. **DATA-13** WHILE a persistência está ativa o Finny SHALL manter credenciais, números completos de cartão e respostas brutas da Pluggy fora do armazenamento de revisão.
7. **DATA-23** IF um pedido de gravação chega com origem diferente do endereço local do Finny THEN o servidor SHALL responder 403 e manter os dados salvos.
8. **DATA-24** WHEN o banco local é criado THEN o arquivo e seus auxiliares SHALL ficar ignorados pelo Git.

**Independent Test**: simular falha no meio de uma edição em banco temporário, gravar com duas revisões desatualizadas e comparar totais e Markdown com uma amostra que tenha rateio, estorno e pagamento.

### P1: Simplificar a fronteira entre revisão e armazenamento

1. **DATA-14** WHILE a persistência está ativa o fluxo SHALL manter o armazenamento no servidor, separar as regras de revisão da renderização e conservar as três telas e os comandos atuais no Node 22.18.0. Mudam na interface só o que VINC-08 a VINC-20 pedem e a saída da opção de enviar parte para outro cartão.
2. **DATA-15** WHEN a revisão `ponytail` simplifica a implementação THEN a entrega SHALL manter as garantias testadas dos critérios anteriores e passar novamente pelas verificações da `tlc-spec-driven`.

**Independent Test**: usar um banco temporário pelo servidor e conferir o caminho completo da edição ao resumo. A revisão de código segue uma decisão da leitura ao salvamento sem encontrar cópias concorrentes da mesma regra.

### P1: Iniciar a persistência e continuar diante de falhas da Pluggy

1. **DATA-16** WHEN o servidor inicia com a persistência habilitada THEN o Finny SHALL guardar as configurações e decisões da revisão em SQLite local via `node:sqlite`, sem arquivar faturas completas.
2. **DATA-17** WHEN o Finny inicia pela primeira vez sem um banco existente THEN ele SHALL inicializar a base sem importar as revisões da aba antiga. As configurações padrão já existentes no app continuam disponíveis.
3. **DATA-18** WHILE a fonte selecionada é Demonstração o Finny SHALL manter as alterações em memória, fora do banco das revisões reais.
4. **DATA-19** IF a consulta à Pluggy falha ou retorna dados parciais THEN o Finny SHALL informar a indisponibilidade dos dados faltantes do vencimento solicitado.
5. **DATA-20** IF a consulta não entrega todos os dados do vencimento THEN o Finny SHALL mostrar as configurações locais e os dados válidos disponíveis para a mesma fonte e o mesmo vencimento. Esses dados podem vir da resposta parcial ou da leitura que ainda existe na sessão. Dados de outro vencimento ficam fora.
6. **DATA-21** IF os lançamentos do vencimento estão indisponíveis THEN o Finny SHALL indicar que o total não está disponível. Um subtotal com dados parciais aparece como parcial.

**Independent Test**: iniciar uma base vazia, cadastrar um responsável e alterar a demonstração. Reiniciar e conferir que só o responsável real está disponível. Depois, simular a falha da Pluggy com e sem linhas válidas para o mês e conferir o aviso, a disponibilidade das configurações e o estado dos totais.

### P1: Alinhar a documentação do armazenamento local

1. **DATA-22** WHEN a persistência é entregue THEN README, SECURITY, CONTRIBUTING, CHANGELOG e o modelo de ideias SHALL informar o que fica salvo no SQLite local e que faturas completas, respostas brutas e credenciais ficam fora dele.

**Independent Test**: conferir os cinco documentos. `SECURITY.md` e `README.md` deixam de dizer que nada é gravado em disco ou que tudo fica na memória da aba.

## Sources

- [tela/painel.js](../../../tela/painel.js). `S.grupos`, `catalogoDestinos`, `periodos`, `fora`, `alocacoes` e `carregar` mostram os estados que hoje convivem na aba.
- [painel.ts](../../../painel.ts) e [conferir.test.ts](../../../conferir.test.ts). Rota local de importação e suíte de regressão existente.
- [Feature dependente](../faturas-por-responsavel/spec.md). Define a reorganização por responsáveis que virá depois.
