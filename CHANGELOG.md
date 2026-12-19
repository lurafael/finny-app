# Changelog

## Em desenvolvimento

- Pagamento online do Inter excluído dos gastos. Resgate de pontos mantido como crédito.
- Destino por lançamento e divisão entre responsáveis no mesmo cartão.
- Parcelas no fim da tabela de cada cartão, ordenadas pela data da compra. Removida a classificação de investimentos.
- Checkbox com raio de 4 px no painel e na folha do design system.
- Destinos reutilizáveis com busca e criação no seletor. Resumo e Markdown com visão geral ou por destino.
- Exportação no modelo Controle de Faturas - LÍQUIDO com totais por banco e por responsável.
- Abas de previsão dos dois próximos vencimentos com dados da Pluggy, últimas parcelas, limite de fixos e exportação em Markdown nas visões Geral e Você.
- Estornos e créditos pendentes descontados do total previsto em Geral, com tabela própria. Parcelas com a numeração no nome podem herdar os vínculos da revisão.
- Capa e capturas do README atualizadas com dados fictícios. Remoção de protótipos desatualizados.
- Botão Metade preenche o valor no modal de divisão e atualiza a prévia.
- Débito automático de fatura com a descrição abreviada do Santander fica fora dos gastos e estornos.
- Revisão mostra os lançamentos do vencimento selecionado enquanto a fatura está em aberto.
- Teste da API local cobre a troca entre ciclo aberto e fechado, o total oficial separado do subtotal da revisão e a exclusão de pagamentos.
- Revisão alterna entre cartões do conjunto e todos os cartões conhecidos. Lançamentos que podem ser associados à mesma compra aparecem juntos.
- Resumo por destino apresenta total geral e subtotais por cartão na tela e no Markdown.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e as versões seguem o [SemVer](https://semver.org/lang/pt-BR/).

## [1.0.0] - 2026-12-18

### Adicionado

- Fluxo em três etapas: Conjunto, Revisão e Resumo.
- Conjuntos de cartões com limites de fixos e de compras, editados em um painel lateral com os cartões agrupados por banco.
- Revisão por cartão, com subtotal, busca, filtro por tipo e marcação em lote.
- Reclassificação de tipo e divisão de valor entre cartões, sem alterar os dados da API.
- Resumo com limites, valores por cartão e por categoria, e cópia em Markdown.
- Modo Demonstração com dados fictícios.
- Conferência da fatura pelo terminal (`npm run conferir`).
