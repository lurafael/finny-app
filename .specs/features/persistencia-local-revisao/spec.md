# Persistência local da revisão

**Status**: decisões de produto confirmadas. Feature anterior à organização de faturas por responsável. Implementação pendente de autorização.

## Problem Statement

Hoje, a aba guarda conjuntos, limites, responsáveis e decisões de revisão em memória. Ao recarregar, perde-se o trabalho. A mesma parte do código lida com carregamento de faturas, destino das linhas, edição de conjuntos, rateios e renderização. A persistência deve preservar o fluxo atual e dar a cada uma dessas responsabilidades um lugar claro.

## Goals

- Recuperar conjuntos e decisões de revisão após recarregar a aba ou reiniciar o servidor.
- Preservar cartão de origem, categorias, sinais, valores em centavos e os totais da revisão, das previsões e do Markdown.
- Deixar a origem de cada dado rastreável. A Pluggy fornece a fatura e os lançamentos. O banco local guarda as decisões do usuário. A interface projeta esses dados e conserva só o estado transitório dos controles.
- Simplificar o código tocado após a implementação com `ponytail`, mantendo os critérios e as verificações da `tlc-spec-driven`.

## Out of Scope

| Entrega | Motivo |
| --- | --- |
| Substituir conjuntos por responsáveis, arrastar cartões ou redesenhar as telas | Feature seguinte, com spec e canvases próprios. |
| Herdar o responsável de um parcelado em outros meses, criar parcelas previstas ou reconciliá-las com cobranças reais | Regras de produto independentes desta migração. |
| Guardar um fechamento congelado com as transações e o Markdown históricos | Exige decisão própria sobre o que arquivar e como reabrir. |
| Arquivar faturas completas para consulta offline | A fatura continua vindo da Pluggy. Em caso de indisponibilidade, o Finny mostra o que estiver disponível para o vencimento e informa a falha. |
| Criar contas de usuário, sincronização remota, deploy ou alterar a frequência de consulta à Pluggy | A base proposta é para o Finny local. |
| Implementar código, editar os canvases ou publicar nesta etapa | A entrega é fechar a spec e alinhar a documentação do projeto. |

## Must never

| # | Must never | Criterion |
| --- | --- | --- |
| N1 | Confirmar um salvamento que falhou ou aplicar só parte de uma edição. | DATA-10 |
| N2 | Reaplicar um ajuste numa transação parecida ou em outro vencimento. | DATA-06, DATA-07 |
| N3 | Mudar centavos, contar uma parte duas vezes ou apresentar pagamento de fatura como gasto. | DATA-08, DATA-09 |
| N4 | Fazer uma aba atrasada sobrescrever mudanças que ela ainda não carregou. | DATA-11 |
| N5 | Apagar, recriar ou substituir por memória um banco existente por causa de um erro de abertura ou migração. | DATA-12 |
| N6 | Gravar credenciais ou despejos de respostas da Pluggy no banco local. | DATA-13 |
| N7 | Apresentar outra fatura ou um total zerado como resultado de uma consulta incompleta. | DATA-20, DATA-21 |
| N8 | Aplicar ajustes fictícios da demonstração aos dados reais. | DATA-18 |

## External behavior

| Comportamento | Verificação | Evidência |
| --- | --- | --- |
| O módulo `node:sqlite` faz parte do Node 22.18.0, versão fixada pelo projeto para a CI. | doc, sandbox | [Documentação do Node 22.18.0](https://nodejs.org/download/release/v22.18.0/docs/api/sqlite.html). Uma prova local com Node 26.15.1 inseriu e recuperou 150 centavos num SQLite em memória. A execução da feature na versão mínima continua sendo critério de entrega. |
| O Finny vincula lançamentos fechados pelo identificador da fatura e consulta pendências pelo vencimento previsto. | test | `conferir.test.ts`, casos de fatura fechada e ciclo em aberto. A persistência reaplica decisões sobre esse resultado. |
| A mesma movimentação pode reaparecer na Pluggy com outro ID depois de ser removida e recriada. | doc | [Ciclo das parcelas na Pluggy](https://docs.pluggy.ai/en/docs/products/credit-card-installments). Esta etapa exige vínculo inequívoco para restaurar um ajuste. |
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

## User Stories

### P1: Retomar a organização do Finny

1. **DATA-01** WHEN a pessoa salva um conjunto com nome, cartões e limites e reinicia o Finny THEN o app SHALL carregar o conjunto com os mesmos dados.
2. **DATA-02** WHEN a pessoa cria um responsável e reabre o Finny THEN o app SHALL apresentar o mesmo responsável nos seletores existentes.
3. **DATA-03** WHEN a pessoa salva mudanças numa revisão e reabre o mesmo vencimento na mesma fonte THEN o app SHALL restaurar os destinos, as classificações manuais e as divisões das linhas identificadas.
4. **DATA-04** WHEN a pessoa desmarca uma linha em um conjunto e reabre a revisão THEN o app SHALL restaurar essa marcação no conjunto em que ela foi feita, preservando a do outro conjunto.
5. **DATA-05** WHEN a pessoa desfaz uma divisão ou exclui um conjunto e reinicia o Finny THEN a revisão SHALL mostrar o estado resultante dessa operação.
6. **DATA-06** WHEN a pessoa alterna fonte, conjunto ou vencimento THEN o app SHALL preservar o escopo atual das decisões: tipo, destino e divisão por fonte e vencimento; marcações também por conjunto.
7. **DATA-07** IF uma linha importada deixa de corresponder de forma inequívoca à linha ajustada THEN o Finny SHALL conservar o ajuste salvo sem aplicá-lo a outra linha por semelhança.

**Independent Test**: criar dois conjuntos e dois vencimentos com dados fictícios. Salvar ajustes e alterações de conjunto, fechar a aba, reiniciar o servidor com o mesmo banco e conferir a restauração no contexto certo.

### P1: Preservar cálculos e impedir perda de alterações

1. **DATA-08** WHEN uma compra de R$ 85,25 é dividida em R$ 42,63 e R$ 42,62 e o Finny é reiniciado THEN a soma das partes restauradas SHALL continuar em R$ 85,25, com os mesmos destinos.
2. **DATA-09** WHEN o mesmo conjunto de lançamentos fictícios é revisado antes e depois de reabrir os ajustes salvos THEN o resultado SHALL manter os mesmos totais, conservar o sinal de estornos e manter pagamentos de fatura fora dos gastos.
3. **DATA-10** IF uma edição que afeta mais de um registro falha ao ser salva THEN o Finny SHALL manter a última versão completa e informar que a edição não foi salva.
4. **DATA-11** IF a edição enviada se baseia numa versão anterior à já salva THEN o Finny SHALL preservar a versão mais recente e indicar que os dados precisam ser atualizados antes de salvar novamente.
5. **DATA-12** IF o banco existente não puder ser aberto ou atualizado para a versão esperada THEN o Finny SHALL conservar o arquivo e impedir alterações até o problema ser resolvido.
6. **DATA-13** WHILE a persistência está ativa o Finny SHALL manter credenciais, números completos de cartão e respostas brutas da Pluggy fora do armazenamento de revisão.

**Independent Test**: simular falha no meio de uma edição em banco temporário, gravar com duas revisões desatualizadas e comparar totais e Markdown com uma amostra que tenha rateio, estorno e pagamento.

### P1: Simplificar a fronteira entre revisão e armazenamento

1. **DATA-14** WHILE a persistência está ativa o fluxo SHALL manter o armazenamento no servidor, separar as regras de revisão da renderização e conservar a interface e os comandos atuais no Node 22.18.0.
2. **DATA-15** WHEN a revisão `ponytail` simplifica a implementação THEN a entrega SHALL manter as garantias testadas dos critérios anteriores e passar novamente pelas verificações da `tlc-spec-driven`.

**Independent Test**: usar um banco temporário pelo servidor e conferir o caminho completo da edição ao resumo. A revisão de código segue uma decisão da leitura ao salvamento sem encontrar cópias concorrentes da mesma regra.

### P1: Iniciar a persistência e continuar diante de falhas da Pluggy

1. **DATA-16** WHEN o servidor inicia com a persistência habilitada THEN o Finny SHALL guardar as configurações e decisões da revisão em SQLite local via `node:sqlite`, sem arquivar faturas completas.
2. **DATA-17** WHEN o Finny inicia pela primeira vez sem um banco existente THEN ele SHALL inicializar a base sem importar as revisões da aba antiga. As configurações padrão já existentes no app continuam disponíveis.
3. **DATA-18** WHILE a fonte selecionada é Demonstração o Finny SHALL manter as alterações em memória, fora do banco das revisões reais.
4. **DATA-19** IF a consulta à Pluggy falha ou retorna dados parciais THEN o Finny SHALL informar a indisponibilidade dos dados faltantes do vencimento solicitado.
5. **DATA-20** IF a consulta não entrega todos os dados do vencimento THEN o Finny SHALL mostrar as configurações locais e os dados válidos disponíveis para a mesma fonte e o mesmo vencimento. Esses dados podem vir da resposta parcial ou da leitura que ainda existe na sessão. Dados de outro vencimento ficam fora.
6. **DATA-21** IF os lançamentos do vencimento estão indisponíveis THEN o Finny SHALL indicar que o total não está disponível. Um subtotal com dados parciais aparece como parcial.

**Independent Test**: iniciar uma base vazia, cadastrar um conjunto e alterar a demonstração. Reiniciar e conferir que só o conjunto real está disponível. Depois, simular a falha da Pluggy com e sem linhas válidas para o mês e conferir o aviso, a disponibilidade das configurações e o estado dos totais.

### P1: Alinhar a documentação do armazenamento local

1. **DATA-22** WHILE a persistência ainda não foi implementada, o README, o guia de contribuição e o modelo de ideias SHALL distinguir o comportamento atual da política aprovada para a persistência local. Os três documentos permitem SQLite para configurações e decisões da revisão e mantêm faturas completas, respostas brutas e credenciais fora desse armazenamento.

**Independent Test**: conferir os três documentos e verificar que descrevem a mesma fronteira de dados, sem anunciar a persistência como disponível no app atual.

## Sources

- [tela/painel.js](../../../tela/painel.js). `S.grupos`, `catalogoDestinos`, `periodos`, `fora`, `alocacoes` e `carregar` mostram os estados que hoje convivem na aba.
- [painel.ts](../../../painel.ts) e [conferir.test.ts](../../../conferir.test.ts). Rota local de importação e suíte de regressão existente.
- [Feature dependente](../faturas-por-responsavel/spec.md). Define a reorganização por responsáveis que virá depois.
