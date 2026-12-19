# Como contribuir

O Finny roda localmente, sem dependências de produção e sem etapa de build. A [persistência planejada](.specs/features/persistencia-local-revisao/spec.md) usa o SQLite da biblioteca padrão do Node para configurações e decisões de revisão. Na versão atual, esses dados ainda ficam em memória.

## Antes de começar

1. Use Node.js 22.18 ou superior (`.nvmrc` indica a versão).
2. Rode `npm test` e `npm run demo` para confirmar que tudo passa na sua máquina.
3. Para mexer na tela, rode `npm start` e use a fonte **Demonstração**. Ela não precisa de credenciais.

A suíte automatizada usa dados fictícios e cobre a importação paginada, faturas abertas e fechadas, pagamentos e estornos, previsão e exportação por destino. Ao testar mudanças no painel, passe também pelas três etapas em **Demonstração** e confira o Markdown da aba selecionada.

## Regras do código

- **Sem dependências.** Se precisar de algo, escreva a menor versão que resolve.
- **Dinheiro em centavos inteiros.** Converta na entrada e formate só na saída.
- **As decisões da revisão são locais.** Preserve os lançamentos da API e calcule o resumo a partir dos dados recebidos e dos ajustes. Para testar persistência, use um banco temporário com dados fictícios.
- **Texto entra por `textContent`**, nunca por `innerHTML`.
- **Nada de estilo inline.** O CSP bloqueia; use classes em `tela/painel.css` ou `style.setProperty`.
- **Acessibilidade conta como funcionalidade.** Componente novo precisa de teclado, foco visível e rótulo para leitor de tela.

## Commits e branches

Use [Conventional Commits](https://www.conventionalcommits.org/pt-br/) em português:

```
feat: permite ordenar lançamentos por valor
fix: corrige total quando a divisão vai para cartão fora do conjunto
docs: explica como gerar o ID da conexão
```

Crie um branch por mudança (`feat/ordenar-por-valor`, `fix/total-divisao`) e abra um pull request para `main`.

## Dados sensíveis

Nunca anexe em issues, PRs ou capturas de tela:

- o arquivo `.env`, o Client Secret ou uma `apiKey`;
- arquivos SQLite de uso real ou seus arquivos auxiliares;
- faturas, extratos, nomes de estabelecimentos ou finais de cartão reais.

Mantenha credenciais, números completos de cartão, faturas completas e respostas brutas da Pluggy fora do banco local de revisão.

Para mostrar um problema, reproduza com a fonte **Demonstração**.
