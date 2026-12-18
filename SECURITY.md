# Segurança

O Finny lida com dados bancários. Ele foi feito para rodar só na sua máquina.

## Como o Finny protege seus dados

- O servidor escuta apenas em `127.0.0.1` e recusa pedidos com outro cabeçalho `Host`.
- Só aceita `GET`. Nenhuma rota escreve, envia Pix ou move dinheiro.
- As credenciais ficam no `.env`, no servidor. O navegador nunca as recebe.
- Nada é gravado em disco: faturas, ajustes e conjuntos vivem na memória da aba.
- A página usa Content-Security-Policy e não executa HTML vindo dos lançamentos.

## Se você vazou uma credencial

1. No Dashboard da Pluggy, gere um novo Client Secret para a aplicação.
2. Atualize o `.env` local.
3. Se o segredo foi para o Git, apague-o também do histórico. Reescrever só o último commit não basta.

## Como relatar uma vulnerabilidade

Não abra uma issue pública. Use **Security → Report a vulnerability** neste repositório no GitHub. Descreva o problema e como reproduzir com a fonte Demonstração.
