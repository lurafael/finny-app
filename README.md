<p align="center">
  <img src="docs/img/capa.jpg" alt="Finny: sua fatura de cartão conferida em três passos, com uma prévia do próximo vencimento" width="100%">
</p>

<h1 align="center">Finny</h1>

<p align="center">
  Puxe as faturas de cartão pela <a href="https://pluggy.ai">Pluggy</a>, revise lançamento por lançamento e copie um resumo pronto em Markdown.<br>
  Roda na sua máquina, não guarda nada e não tem nenhuma dependência.
</p>

<p align="center">
  <img alt="Node.js 22.18+" src="https://img.shields.io/badge/node-%E2%89%A522.18-0E0E10?logo=nodedotjs&logoColor=white">
  <img alt="Zero dependências" src="https://img.shields.io/badge/depend%C3%AAncias-0-B39049">
  <img alt="Roda local" src="https://img.shields.io/badge/roda-s%C3%B3%20local-1C1C1F">
  <img alt="Licença MIT" src="https://img.shields.io/badge/licen%C3%A7a-MIT-6E6E73">
</p>

<p align="center">
  <a href="#comece-em-1-minuto">Começar</a> ·
  <a href="#conecte-seus-cartões-pela-pluggy">Conectar a Pluggy</a> ·
  <a href="#como-usar">Como usar</a> ·
  <a href="#problemas-comuns">Problemas comuns</a>
</p>

---

## Por que o Finny existe

Todo mês alguém precisa abrir as faturas de vários cartões, separar o que é seu do que é de quem divide a conta, descontar estornos e montar um resumo. O Finny faz isso em três passos:

- **Conjunto:** escolha o vencimento e quais cartões entram. Cada conjunto vira um resumo, com limites opcionais.
- **Revisão:** marque o que entra, classifique o tipo e atribua um destino a cada lançamento ou parte.
- **Resumo:** líquido pessoal, limites, valores por cartão e totais por destino. Veja a previsão dos dois vencimentos seguintes e copie a visão aberta em Markdown.

## Comece em 1 minuto

Você só precisa do [Node.js 22.18 ou superior](https://nodejs.org). Não há `npm install`.

```bash
git clone https://github.com/lurafael/finny-app.git
cd finny-app
npm start
```

Abra **http://127.0.0.1:4173**, escolha a fonte **Demonstração** e clique em **Puxar faturas**. Os dados são fictícios e não precisam de conta na Pluggy.

> Sem o `.env`, o painel tenta a Pluggy, mostra um aviso e oferece o botão **Usar demonstração**. Isso é esperado.

## Previsão das próximas faturas

Na etapa **Resumo**, as abas de vencimento mostram as parcelas pendentes que a Pluggy atribuiu aos dois meses seguintes. As últimas parcelas aparecem em destaque. Recorrentes entram quando o lançamento consta na previsão e tem uma cobrança marcada como recorrente na revisão do mesmo cartão.

**Geral** mostra as cobranças previstas dos cartões do conjunto. **Você** usa os vínculos da revisão, inclusive a proporção das divisões. Cobranças que não puderam ser vinculadas aparecem só em **Geral**. A cobertura varia conforme o banco, e os valores podem mudar até o fechamento.

Estornos e créditos pendentes reduzem o total de **Geral** no vencimento previsto pela Pluggy e aparecem em uma tabela própria. O limite de fixos continua mostrando o bruto de parcelados e recorrentes. Quando o banco vincula o crédito à fatura definitiva, ele entra na revisão normal daquele vencimento.

<img src="docs/img/tela-previsao.jpg" alt="Previsão de janeiro com as abas Geral e Você, o limite de fixos e as últimas parcelas, em dados fictícios" width="100%">

## Conecte seus cartões pela Pluggy

A **Pluggy**, uma plataforma de Open Finance, guarda as conexões com os bancos. O Finny consulta as faturas sob demanda. Para isso, usa as variáveis abaixo no arquivo `.env`:

| Variável | O que é |
| --- | --- |
| `PLUGGY_CLIENT_ID` | Identifica sua aplicação na Pluggy |
| `PLUGGY_CLIENT_SECRET` | A senha da aplicação. Trate como senha de banco |
| `PLUGGY_ITEM_ID` | O ID da conexão com o seu banco (na Pluggy, uma conexão se chama *item*) |

Existem dois caminhos para conseguir esses dados. Para uso pessoal, use o primeiro.

### Caminho A: uso pessoal pelo Meu Pluggy (recomendado)

1. Entre em **[meu.pluggy.ai](https://meu.pluggy.ai)** e conecte os bancos dos seus cartões. A autorização é feita no próprio banco: a Pluggy nem o Finny veem sua senha.
2. No Meu Pluggy, abra **Acesso à API**, habilite o acesso e selecione as conexões que o Finny pode ler. Você pode adicionar outras depois.
3. Copie o **Client ID**, o **Client Secret** e o **itemId** de cada conexão selecionada. O [guia da API do Meu Pluggy](https://meu.pluggy.ai/api-guide) mostra as telas atuais.

Nesse caminho a Pluggy cria a aplicação para você. Não é preciso entrar no Dashboard.

### Caminho B: aplicação no Dashboard

Use este caminho se você já tem uma aplicação na Pluggy ou quer testar com dados de mentira.

1. Crie uma conta em **[dashboard.pluggy.ai](https://dashboard.pluggy.ai)** e crie uma aplicação.
2. Copie o **Client ID** e o **Client Secret** na página da aplicação. **O Client Secret aparece uma vez só**, na criação: guarde-o na hora.
3. Para ler seus cartões reais, abra **Aplicações → sua aplicação → Demo**, clique em **Conectar Conta**, escolha **MeuPluggy** e entre com sua conta do Meu Pluggy.
4. Para testar sem dados reais, conecte o banco de testes **Pluggy Bank** (Sandbox) com o usuário `user-ok`, a senha `password-ok` e o código `123456`.

Neste caminho o `PLUGGY_ITEM_ID` é opcional no painel: sem ele, o Finny lista as conexões da aplicação e lê todas.

### Crie o `.env`

Copie o modelo e preencha com os seus valores:

```powershell
Copy-Item .env.example .env     # Windows (PowerShell)
```

```bash
cp .env.example .env            # macOS e Linux
```

```ini
PLUGGY_CLIENT_ID=seu-client-id
PLUGGY_CLIENT_SECRET=seu-client-secret
PLUGGY_ITEM_ID=id-da-conexao

# Opcional: várias conexões, separadas por vírgula (substitui PLUGGY_ITEM_ID)
# PLUGGY_ITEM_IDS=id-banco-1,id-banco-2

# Opcional: outra porta para o painel (padrão 4173)
# PAINEL_PORTA=4173
```

O `.env` está no `.gitignore` e nunca deve sair da sua máquina. Não cole o conteúdo dele em issues, chats ou capturas de tela.

### Rode com seus dados

```bash
npm start
```

Escolha a fonte **Pluggy**, o mês de **vencimento** da fatura e clique em **Puxar faturas**. Sempre que mudar o `.env`, pare o painel (`Ctrl+C`) e rode de novo.

O mês selecionado é o vencimento do ciclo do cartão. Enquanto o banco ainda não enviou a fatura fechada, o painel usa os lançamentos pendentes que a Pluggy atribuiu a esse vencimento. Assim que chega a fatura fechada, passam a valer os lançamentos vinculados a ela.

A revisão usa os lançamentos detalhados da Pluggy. O líquido reflete as linhas marcadas e os destinos da revisão. O fechamento de caixa no Markdown usa o total oficial das faturas fechadas quando todos os cartões carregados estão no conjunto. Esses valores têm bases diferentes. O total oficial pode incluir saldo anterior, pagamentos e outros créditos, e o banco pode enviar o total com detalhamento parcial.

## Como usar

<details open>
<summary><b>1. Escolha o conjunto</b></summary>
<br>

Um conjunto é um grupo de cartões que vira um resumo. Comece com **Meus cartões**, que já inclui todos, e crie outros em **Novo conjunto** (por exemplo, os cartões de quem divide a fatura com você).

<img src="docs/img/tela-conjunto.jpg" alt="Etapa Conjunto em modo Demonstração" width="100%">

**Editar** abre um painel com os cartões agrupados por banco. Use **Selecionar todos os cartões** para revisar a fatura inteira ou toque nos cartões que quer incluir. Cada conjunto começa com **R$ 1.600,00** em **Parcelados e recorrentes** e **R$ 1.600,00** em **Gastos do mês**. Você pode editar ou limpar cada limite.

<img src="docs/img/tela-editar.jpg" alt="Painel lateral de edição com cartões e limites do conjunto" width="100%">

</details>

<details>
<summary><b>2. Revise os lançamentos</b></summary>
<br>

Alterne entre **Do conjunto** e **Todos**. **Todos** inclui os cartões identificados nas transações que a Pluggy disponibiliza, mesmo quando ainda não há lançamentos recebidos para o vencimento. O resumo usa os cartões do conjunto.

Cada cartão tem sua própria tabela, em ordem de banco e final, com **Valor** na segunda coluna. Compras, parcelas e estornos que podem ser associados aparecem juntos. Os blocos de parcelados vêm por último, da compra mais recente à mais antiga. Quando a Pluggy omite a data de compra, a linha indica a data do lançamento. Use a busca, o filtro por tipo ou o seletor de classificação para marcar uma compra como recorrente.

O checkbox segue a folha do Finny, com **20 × 20 px** e raio de **4 px**.

**Destino** começa em **Você**. Digite para buscar um responsável ou categoria. Clique em **+ Criar** para vincular um nome novo à linha e disponibilizá-lo nos outros seletores. O seletor **Responsável**, no cabeçalho do cartão, aplica a escolha a todos os lançamentos daquele cartão na fatura atual, inclusive parcelados e linhas fora do filtro. Se as linhas tiverem responsáveis diferentes, o seletor exibe **Destinos mistos**. Você pode corrigir exceções linha por linha. Pagamentos de fatura identificados ficam fora da revisão. Estornos e resgates de pontos entram como créditos.

<img src="docs/img/tela-revisao.jpg" alt="Tabela de revisão com valor na segunda coluna e seletores de responsável e destino" width="100%">

O ícone de pizza divide um valor. Escolha **Mesmo cartão · dividir responsável** para manter o final original e atribuir um destino diferente a cada parte. Também dá para alocar o restante a outro cartão. **Desfazer divisão** reúne as partes de novo.

Clique em **Metade** para preencher o valor automaticamente. Quando a divisão deixa um centavo de diferença, ele fica no cartão original.

<img src="docs/img/tela-dividir.jpg" alt="Diálogo de divisão com o valor que fica e o que vai para outro cartão" width="100%">

</details>

<details>
<summary><b>3. Copie o resumo</b></summary>
<br>

A aba **Geral** mostra parcelados e recorrentes, compras do mês, líquido pessoal, resumo por banco e destinos separados. A aba **Você** usa o mesmo layout para os lançamentos pessoais. Cada aba dos outros destinos mostra o total geral e uma tabela com subtotal por cartão. **Copiar resumo** exporta a aba aberta. No Markdown de **Geral**, o fechamento de caixa inclui o total oficial quando a Pluggy informa todos os totais em reais e o conjunto inclui todos os cartões com lançamentos recebidos.

<img src="docs/img/tela-resumo.jpg" alt="Resumo do mês atual com o líquido pessoal e os dois limites" width="100%">

</details>

Na versão atual, conjuntos, limites e decisões da revisão ficam na memória da aba até recarregar ou fechar a página.

A [persistência local planejada](.specs/features/persistencia-local-revisao/spec.md) usa SQLite apenas para configurações e decisões da revisão. Para reabrir a fatura completa, o Finny continua consultando a Pluggy. Se houver indisponibilidade, mostra um aviso e os dados disponíveis para o vencimento escolhido. A demonstração continua usando apenas a memória.

## Conferência pelo terminal

O comando de conferência lê a conexão indicada em `PLUGGY_ITEM_ID` e mostra o subtotal dos lançamentos e o total oficial da API. A comparação com o PDF é opcional. Ela usa o subtotal dos lançamentos revisáveis, que pode diferir do total da fatura quando há saldo anterior, pagamentos ou outros créditos.

```bash
npm run demo                                         # dados fictícios, sem internet
npm run conferir -- --mes 2026-12 --total-pdf 1234.56
```

O `--mes` é o mês de **vencimento**, não o da compra. O relatório mostra só finais de cartão mascarados e totais, sem nomes de estabelecimentos. O código de saída `2` indica algo para revisar e `1` indica erro.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm start` | Abre o painel em http://127.0.0.1:4173 |
| `npm test` | Roda os testes de importação, revisão, exportação e da rota do painel com dados simulados |
| `npm run demo` | Conferência no terminal com dados fictícios |
| `npm run conferir -- --mes AAAA-MM` | Conferência no terminal com seus dados |
| `node design/serve-preview.mjs` | Abre a folha de estilos em http://127.0.0.1:4190 e o [protótipo de previsão](http://127.0.0.1:4190/Finny-3b-Proxima-Fatura.html) |

## Como o projeto é organizado

```text
finny/
├── conferir.ts          integração com a Pluggy e regras de negócio (valores, parcelas, pagamentos)
├── conferir.test.ts     testes de domínio e da API local do painel
├── painel.ts            servidor local: entrega a tela e a rota /api/fatura
├── tela/
│   ├── index.html       esqueleto da página
│   ├── painel.css       design system (cores, tipografia, componentes)
│   ├── painel.js        estado, regras da tela e renderização
│   ├── markdown.js      gera o resumo copiado (função pura)
│   └── previsao.js      filtra e associa lançamentos dos próximos vencimentos
├── design/              folha de estilos e protótipo aprovado da previsão
└── docs/img/            capa e capturas com dados de demonstração
```

Os dados seguem sempre o mesmo caminho: `conferir.ts` busca na Pluggy, `painel.ts` traduz para um formato próprio e entrega à tela, e `painel.js` aplica seus ajustes sem nunca alterar os dados originais.

Algumas decisões do projeto:

- **Sem framework e sem build.** O Node 22.18 roda TypeScript direto, e a tela é JavaScript puro em módulos.
- **Dinheiro em centavos inteiros**, para que `0,1 + 0,2` nunca vire `0,30000000000000004`.
- **Estado mínimo.** Totais e contagens são calculados a partir dos lançamentos e das decisões da revisão.

## Segurança e privacidade

- O servidor escuta só em `127.0.0.1`, recusa outros cabeçalhos `Host` e aceita apenas `GET`.
- As credenciais ficam no servidor. O navegador nunca as recebe.
- A persistência planejada guarda apenas configurações e decisões da revisão. Credenciais, números completos de cartão, faturas completas e respostas brutas da Pluggy ficam fora do SQLite.
- Nenhuma rota move dinheiro ou envia Pix.
- A página usa Content-Security-Policy e mostra textos dos bancos sem interpretar HTML.

As fontes Inter e Inter Tight vêm do Google Fonts. Nenhum dado da fatura vai junto, mas o Google recebe o pedido da fonte. Para bloquear isso, baixe as fontes para `tela/` e ajuste o CSP em `painel.ts`.

Veja [SECURITY.md](SECURITY.md) para relatar uma vulnerabilidade.

## Problemas comuns

| Mensagem ou sintoma | O que fazer |
| --- | --- |
| “Preencha PLUGGY_CLIENT_ID e PLUGGY_CLIENT_SECRET no .env” | O `.env` não existe ou está vazio. Crie a partir do `.env.example` e reinicie o painel |
| `Pluggy respondeu HTTP 401 em /auth` | Client ID ou Secret errados, ou o Secret expirou. Gere um novo na Pluggy |
| “A listagem de conexões está desabilitada” | Preencha `PLUGGY_ITEM_ID` com o ID da conexão |
| “A aplicação não retornou conexões” | Conecte um banco ao Meu Pluggy ou, no Dashboard, em **Demo → Conectar Conta** |
| A fatura vem vazia | Confira se o mês escolhido é o de **vencimento**. A autorização do Meu Pluggy vale 1 ano; depois de renovar, o ID da conexão pode mudar |
| “O painel não respondeu” | O servidor foi encerrado. Rode `npm start` de novo |
| A porta 4173 está ocupada | Rode com outra porta: `PAINEL_PORTA=4180` no `.env` |

## Contribuir

Contribuições são bem-vindas. Leia o [CONTRIBUTING.md](CONTRIBUTING.md) antes de abrir um pull request. Para mostrar um problema, use sempre a fonte **Demonstração**.

## Licença

[MIT](LICENSE). O Finny é um projeto independente e não é afiliado à Pluggy.
