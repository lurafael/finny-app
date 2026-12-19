import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { detalhar, importar } from './conferir.ts';
import { mesesSeguintes } from './tela/previsao.js';

type Importacao = Awaited<ReturnType<typeof importar>>;

function amostra(mes: string): Importacao {
  const contas = new Map([
    ['demo-a', { banco: 'Santander' }],
    ['demo-b', { banco: 'Itaú' }]
  ]);
  const faturas = [
    { id: 'fatura-a', contaId: 'demo-a' },
    { id: 'fatura-b', contaId: 'demo-b' }
  ];
  const linhas = [
    ['fatura-a', '4021', 'Mercado da Vila', 98, 18],
    ['fatura-a', '4021', 'Curso Online Pro', 197, 17, 1, 12],
    ['fatura-a', '4021', 'Pizzaria Bella Massa', 85.25, 16],
    ['fatura-a', '4021', 'Spotify', 21.90, 15],
    ['fatura-a', '4021', 'Mercado da Vila', 62.50, 12],
    ['fatura-a', '5530', 'Loja Fit', 54.39, 18, 2, 6],
    ['fatura-a', '5530', 'Farmácia Central', 81.81, 13, 1, 2],
    ['fatura-a', '5530', 'Cantina da Nonna', 77.50, 8],
    ['fatura-b', '8890', 'Amazon Brasil', 89.63, 18, 10, 10],
    ['fatura-b', '8890', 'Apple.com/bill', 34.90, 13],
    ['fatura-b', '8890', 'Estorno Loja Online', -44.60, 11],
    ['fatura-b', '8890', 'IOF compra internacional', 5.87, 7],
    ['fatura-b', '8890', 'Pagamento de fatura', -300, 7]
  ] as const;
  const transacoes = linhas.map(([billId, cardNumber, description, amount, dia, installmentNumber, totalInstallments], i) => ({
    id: String(i + 1), description, amount, date: mes + '-' + String(dia).padStart(2, '0'), currencyCode: 'BRL',
    creditCardMetadata: { billId, cardNumber, installmentNumber, totalInstallments,
      purchaseDate: totalInstallments ? new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5)) - installmentNumber!, dia)).toISOString() : undefined },
    recorrenteDemo: description === 'Spotify' || description === 'Apple.com/bill'
  }));
  const previstos = mesesSeguintes(mes).flatMap((vencimento, indice) => transacoes.flatMap(t => {
    const meta = t.creditCardMetadata;
    const numero = meta.installmentNumber ? meta.installmentNumber + indice + 1 : undefined;
    if (!t.recorrenteDemo && (!numero || numero > meta.totalInstallments!)) return [];
    return [{
      contaId: faturas.find(f => f.id === meta.billId)!.contaId, mes: vencimento,
      transacao: { ...t, id: t.id + '-' + vencimento, date: vencimento + t.date.slice(7), status: 'PENDING',
        creditCardMetadata: { ...meta, billId: undefined, billForecastDate: vencimento, installmentNumber: numero } }
    }];
  }));
  return { contas, faturas, transacoes, abertas: [], previstos };
}

function normalizar(t: Importacao['transacoes'][number], cartao: string, linha: NonNullable<ReturnType<typeof detalhar>>) {
  const parcela = linha.parcelas > 1 ? (linha.parcela > 0 && linha.parcela <= linha.parcelas ? linha.parcela : '?') + '/' + linha.parcelas : '';
  const tipo = linha.valor < 0 ? 'credito' : linha.ajuste ? 'ajuste' : parcela ? 'parcela' : t.recorrenteDemo ? 'recorrente' : 'compra';
  const dataCompra = String(t.creditCardMetadata?.purchaseDate ?? '').slice(0, 10);
  return {
    id: String(t.id), cartao, valor: linha.valor, tipo, parcela, pendente: t.status === 'PENDING',
    nome: String(t.description || t.merchant?.name || t.descriptionRaw || 'Lançamento sem descrição').trim(),
    data: String(t.date ?? '').slice(0, 10), dataCompra: /^\d{4}-\d{2}-\d{2}$/.test(dataCompra) ? dataCompra : ''
  };
}

function preparar(dados: Importacao) {
  const cartoes = new Map<string, { id: string; nome: string; final: string }>();
  const faturas = new Map(dados.faturas.map(f => [f.id, f.contaId]));
  const faturasVistas = new Set<string>();
  const contasAbertas = new Set<string>();
  const ids = new Set<string>();
  const avisos = new Set<string>();
  const valoresPorFatura = new Map<string, number>();
  const bancoDaConta = (id: string) => {
    const conta = dados.contas.get(id);
    return String(conta?.banco || conta?.marketingName || conta?.name || 'Banco não informado').trim();
  };
  const lancamentos = [];
  const registros = dados.transacoes.flatMap(t => {
    const contaId = faturas.get(t.creditCardMetadata?.billId);
    return contaId ? [{ contaId, transacao: t }] : [];
  });
  for (const { contaId, transacao: t } of [...registros, ...dados.abertas]) {
    const faturaId = t.creditCardMetadata?.billId;
    if (faturaId) faturasVistas.add(faturaId);
    const linha = detalhar(t);
    if (!t.id || !linha) {
      avisos.add('Alguns lançamentos vieram sem ID ou valor em reais e ficaram fora da seleção.');
      continue;
    }
    if (ids.has(t.id) || linha.pagamento) continue;
    ids.add(t.id);
    if (faturaId) valoresPorFatura.set(faturaId, (valoresPorFatura.get(faturaId) ?? 0) + linha.valor);
    else contasAbertas.add(contaId);
    const id = contaId + '/' + linha.final;
    if (!cartoes.has(id)) {
      cartoes.set(id, { id, nome: bancoDaConta(contaId), final: linha.final });
    }
    lancamentos.push(normalizar(t, id, linha));
  }
  const previsoes: Record<string, ReturnType<typeof normalizar>[]> = {};
  for (const { contaId, mes, transacao } of dados.previstos) {
    const linha = detalhar(transacao);
    if (!linha || linha.pagamento || !linha.valor || (linha.valor > 0 && linha.ajuste) || !transacao.id || ids.has(transacao.id)) continue;
    const id = contaId + '/' + linha.final;
    if (!cartoes.has(id)) continue;
    ids.add(transacao.id);
    (previsoes[mes] ??= []).push(normalizar(transacao, id, linha));
  }
  if (!faturas.size && !contasAbertas.size) avisos.add('Nenhuma fatura ou lançamento em aberto encontrado para este vencimento.');
  else if (faturasVistas.size < faturas.size) avisos.add('Algumas faturas vieram sem lançamentos vinculados.');
  if (contasAbertas.size) avisos.add('Este vencimento inclui lançamentos de faturas em aberto. Valores podem mudar no fechamento.');
  const contasFechadas = new Set(faturas.values());
  const cobertura = contasFechadas.size + contasAbertas.size;
  if (cobertura && cobertura < dados.contas.size) avisos.add('Algumas contas de cartão não retornaram fatura ou lançamentos em aberto para este vencimento.');
  const totaisOficiais = dados.faturas.map(f =>
    f.totalAmountCurrencyCode === 'BRL' && Number.isFinite(f.totalAmount) ? Math.round(f.totalAmount * 100) : null);
  const divergencias = dados.faturas.flatMap((f, i) => totaisOficiais[i] !== null &&
    totaisOficiais[i] !== (valoresPorFatura.get(f.id) ?? 0) ? [bancoDaConta(f.contaId)] : []);
  if (divergencias.length) avisos.add('O total de fatura informado pela Pluggy difere da soma dos lançamentos em ' +
    [...new Set(divergencias)].sort().join(', ') + '. Confira o PDF antes de usar o resumo para pagamento.');
  if ([...cartoes.values()].some(c => c.final === 'Sem final')) avisos.add('A Pluggy omitiu o final de alguns lançamentos. Eles aparecem na própria conta em “Sem final”.');
  return {
    cartoes: [...cartoes.values()].sort((a, b) => a.nome.localeCompare(b.nome) || a.final.localeCompare(b.final)),
    lancamentos: lancamentos.sort((a, b) => b.data.localeCompare(a.data)),
    previsoes,
    totalFaturas: contasFechadas.size === dados.contas.size && totaisOficiais.every(total => total !== null)
      ? totaisOficiais.reduce((total, valor) => total + valor, 0) : null,
    avisos: [...avisos]
  };
}

const arquivos = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/painel.css', ['painel.css', 'text/css; charset=utf-8']],
  ['/painel.js', ['painel.js', 'text/javascript; charset=utf-8']],
  ['/markdown.js', ['markdown.js', 'text/javascript; charset=utf-8']],
  ['/previsao.js', ['previsao.js', 'text/javascript; charset=utf-8']]
]);
const porta = Number(process.env.PAINEL_PORTA || 4173);
const endereco = '127.0.0.1';
const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
  if (![endereco + ':' + porta, 'localhost:' + porta].includes(req.headers.host ?? '') || req.method !== 'GET') {
    res.writeHead(403).end();
    return;
  }
  const url = new URL(req.url ?? '/', 'http://' + endereco);
  if (url.pathname === '/api/fatura') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    const mes = url.searchParams.get('mes') ?? '';
    const fonte = url.searchParams.get('fonte');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes) || !['demo', 'pluggy'].includes(fonte ?? '')) {
      res.writeHead(400).end(JSON.stringify({ erro: 'Escolha a fonte e um mês válido.' }));
      return;
    }
    try {
      const clientId = process.env.PLUGGY_CLIENT_ID?.trim();
      const clientSecret = process.env.PLUGGY_CLIENT_SECRET?.trim();
      const itemIds = (process.env.PLUGGY_ITEM_IDS || process.env.PLUGGY_ITEM_ID || '').split(',').map(id => id.trim()).filter(Boolean);
      if (fonte === 'pluggy' && (!clientId || !clientSecret)) {
        throw new Error('Preencha PLUGGY_CLIENT_ID e PLUGGY_CLIENT_SECRET no .env.');
      }
      const dados = fonte === 'demo' ? amostra(mes)
        : await importar({ clientId: clientId!, clientSecret: clientSecret!, itemIds, incluirAberta: true, mesesPrevisao: mesesSeguintes(mes) }, mes);
      res.end(JSON.stringify(preparar(dados)));
    } catch (erro) {
      const mensagem = erro instanceof TypeError ? 'Falha de comunicação com a Pluggy. Tente carregar novamente.'
        : erro instanceof Error ? erro.message : 'Não foi possível carregar a fatura.';
      res.writeHead(502).end(JSON.stringify({ erro: mensagem }));
    }
    return;
  }
  const arquivo = arquivos.get(url.pathname);
  if (!arquivo) {
    res.writeHead(404).end();
    return;
  }
  try {
    const conteudo = await readFile(new URL('./tela/' + arquivo[0], import.meta.url));
    res.writeHead(200, { 'Content-Type': arquivo[1] }).end(conteudo);
  } catch {
    res.writeHead(500).end();
  }
});
server.listen(porta, endereco, () => console.log('Painel disponível em http://' + endereco + ':' + porta));
