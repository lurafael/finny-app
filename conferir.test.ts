import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {fileURLToPath} from 'node:url';
import {importar, analisar, detalhar, simulador} from './conferir.ts';
import {gerarMarkdown, gerarMarkdownPrevisao, montarRelatorio, ordemRevisao, ordenarLancamentos} from './tela/markdown.js';
import {mesesSeguintes, montarPrevisao} from './tela/previsao.js';
const config = {clientId:'demo',clientSecret:'demo',itemId:'demo'};
test('pagamento online do Inter fica fora do gasto e resgate de pontos permanece como crédito', () => {
  const comum = { currencyCode: 'BRL', creditCardMetadata: { billId: 'inter', cardNumber: '0000' } };
  const pagamento = { ...comum, id: 'p', description: 'PAGAMENTO ON LINE', operationType: 'PAGAMENTO', category: 'Shopping', amount: -200.50 };
  const resgate = { ...comum, id: 'r', description: 'RESGATE PONTOS', operationType: 'CASHBACK', category: 'Investments', amount: -10 };
  assert.equal(detalhar(pagamento)?.pagamento, true);
  assert.equal(detalhar(resgate)?.pagamento, false);
  const r = analisar([{ id: 'inter', totalAmount: -10, totalAmountCurrencyCode: 'BRL' }], [pagamento, resgate]);
  assert.equal(r.total, -1000);
  assert.equal(r.pagamentos, -20050);
});

test('débito automático de fatura fica fora dos créditos mesmo quando o banco abrevia a descrição', () => {
  const comum = { currencyCode: 'BRL', operationType: 'PAGAMENTO', creditCardMetadata: { billId: 'fatura', cardNumber: '0000' } };
  const transacoes = [
    { ...comum, id: 'pagamento', amount: -120, descriptionRaw: 'DEB. AUTOM. DE FATURA EM C/C', category: 'Transfer - Internal' },
    { ...comum, id: 'cashback', amount: -20, description: 'Cashback da compra', category: 'Cashback' },
    { ...comum, id: 'credito', amount: -10, description: 'Loja Teste', category: 'Clothing' }
  ];
  const r = analisar([{ id: 'fatura', totalAmount: -30, totalAmountCurrencyCode: 'BRL' }], transacoes);
  assert.equal(r.pagamentos, -12000);
  assert.equal(r.total, -3000);
});

test('relatório separa responsáveis do líquido pessoal e copia só a visão escolhida', () => {
  const cartoes = [{ id: 'inter', nome: 'Inter', final: '0000' }];
  const linhas = [
    { cartao: 'inter', tipo: 'compra', nome: 'Compra', valor: 10000 },
    { cartao: 'inter', tipo: 'credito', nome: 'Resgate de pontos', valor: -2200 },
    { cartao: 'inter', tipo: 'compra', nome: 'Parte de Gabi', valor: 5000, destino: 'Gabi' },
    { cartao: 'inter', tipo: 'parcela', nome: 'Parte da Mãe', valor: 30000, destino: 'Mãe' }
  ];
  const dados = { mes: '2026-12', fonte: 'pluggy', cartoes, linhas, totalFaturas: 42800 };
  const relatorio = montarRelatorio(dados);
  assert.deepEqual(relatorio.porDestino.map(d => d.nome), ['Gabi', 'Mãe']);
  for (const secao of relatorio.secoes) {
    for (const tabela of secao.grupos ?? [secao]) {
      assert.match(tabela.cabecalho[1], /^(Valor|Seu total)$/);
    }
  }
  const { markdown } = gerarMarkdown(dados);
  assert.match(markdown, /Seu gasto pessoal após ajustes\*\* \| \*\*R\$ 78,00/);
  assert.match(markdown, /Total das faturas \| R\$ 428,00/);
  const gabi = gerarMarkdown(dados, { destino: 'Gabi' });
  assert.equal(gabi.total, 5000);
  assert.match(gabi.markdown, /Total geral: R\$ 50,00[\s\S]*## Inter · 0000[\s\S]*Parte de Gabi \| R\$ 50,00/);
  assert.doesNotMatch(gabi.markdown, /Resgate|Parte da Mãe|Total das faturas/);
  const pessoal = gerarMarkdown(dados, { somentePessoal: true });
  assert.equal(pessoal.total, 7800);
  assert.match(pessoal.markdown, /Resumo · Você/);
  assert.match(pessoal.markdown, /Resumo por banco/);
  assert.doesNotMatch(pessoal.markdown, /Gabi|Parte da Mãe|Total das faturas/);
  assert.doesNotMatch(markdown, /Total selecionado|Diferença para o total/);
});

test('a visão por destino ordena por banco e final com o valor na segunda coluna', () => {
  const cartoes = [
    { id: 's', nome: 'Santander', final: '0010' },
    { id: 'i2', nome: 'Itaú', final: '9800' },
    { id: 'i1', nome: 'Itaú', final: '0088' }
  ];
  const linhas = cartoes.map((c, i) => ({ cartao: c.id, nome: c.final, tipo: 'compra', valor: 100 * (i + 1), destino: 'Gabi' }));
  const { porDestino } = montarRelatorio({ mes: '2026-12', fonte: 'demo', cartoes, linhas, totalFaturas: null });
  assert.deepEqual(porDestino[0].cabecalho, ['Banco / cartão', 'Valor', 'Descrição']);
  assert.deepEqual(porDestino[0].linhas.map(l => l.slice(0, 2)), [
    ['Itaú · 0088', 'R$ 3,00'], ['Itaú · 9800', 'R$ 2,00'], ['Santander · 0010', 'R$ 1,00']
  ]);
  assert.deepEqual(porDestino[0].grupos.map(g => [g.id, g.total, g.cabecalho[1]]), [
    ['i1', 300, 'Valor'], ['i2', 200, 'Valor'], ['s', 100, 'Valor']
  ]);
  assert.equal(porDestino[0].total, 600);
});

test('mantém os parcelados no fim do cartão, pela data original de compra', () => {
  const antiga = { tipo: 'parcela', dataCompra: '2026-06-01', data: '2026-12-03' };
  const recente = { tipo: 'parcela', dataCompra: '2026-11-05', data: '2026-12-02' };
  const compra = { tipo: 'compra', data: '2026-12-01' };
  const credito = { tipo: 'credito', data: '2026-11-30' };
  assert.deepEqual([antiga, compra, recente, credito].sort(ordemRevisao), [compra, credito, recente, antiga]);
});

test('mantém compras com estorno e parcelas antecipadas juntas sem agrupar créditos ambíguos', () => {
  const base = { cartao: 'a', data: '2026-12-28', dataCompra: '2026-10-19', valor: 2230, tipo: 'parcela' };
  const p3 = { ...base, id: 'p3', nome: 'ITAUSHOP 03/04', parcela: '3/4' };
  const p4 = { ...base, id: 'p4', nome: 'ITAUSHOP 04/04', parcela: '4/4' };
  const e2 = { ...base, id: 'e2', nome: 'EST PCJ ITAUSHOP -02/04', parcela: '2/4', estorno: true, valor: -2230, tipo: 'credito' };
  const e3 = { ...e2, id: 'e3', nome: 'EST PCJ ITAUSHOP -03/04', parcela: '3/4' };
  const compra = { cartao: 'a', id: 'compra', nome: 'LOJA', valor: 5000, tipo: 'compra', data: '2026-12-20' };
  const estorno = { ...compra, id: 'estorno', nome: 'ESTORNO LOJA', estorno: true, valor: -5000, tipo: 'credito', data: '2026-12-21' };
  const outra = { ...compra, id: 'outra', nome: 'OUTRA' };
  assert.deepEqual(ordenarLancamentos([e3, estorno, p4, compra, outra, p3, e2]).map(l => l.id),
    ['compra', 'estorno', 'outra', 'p3', 'p4', 'e2', 'e3']);
  const repetida = { ...compra, id: 'repetida', data: '2026-12-19' };
  assert.deepEqual(ordenarLancamentos([estorno, compra, repetida]).map(l => l.id), ['estorno', 'compra', 'repetida']);
});
test('mantém separado o estorno parcelado de outro valor na mesma loja e data', () => {
  const comum = { cartao: 'a', data: '2026-12-28', dataCompra: '2026-10-19', parcela: '2/3' };
  const compra = { ...comum, id: 'compra', nome: 'LOJA 02/03', tipo: 'parcela', valor: 12000 };
  const estorno = { ...comum, id: 'estorno', nome: 'EST PCJ LOJA -02/03', tipo: 'credito', valor: -5500, estorno: true };
  assert.deepEqual(ordenarLancamentos([compra, estorno]).map(l => l.id), ['estorno', 'compra']);
});

test('agrupa o estorno integral com as duas partes da mesma compra no cartão original', () => {
  const compra = { raiz: 'compra', cartao: 'a', data: '2026-12-20', nome: 'LOJA', tipo: 'compra', valorOriginal: 10000 };
  const primeira = { ...compra, id: 'compra', valor: 5500 };
  const segunda = { ...compra, id: 'compra/restante', valor: 4500 };
  const avulsa = { cartao: 'a', id: 'avulsa', nome: 'OUTRA LOJA', tipo: 'compra', valor: 2000, data: '2026-12-21' };
  const estorno = { cartao: 'a', id: 'estorno', nome: 'ESTORNO LOJA', tipo: 'credito', valor: -10000, data: '2026-12-22', estorno: true };
  const linhas = ordenarLancamentos([estorno, avulsa, primeira, segunda]);
  assert.deepEqual(linhas.map(l => l.id), ['avulsa', 'compra', 'compra/restante', 'estorno']);
  assert.equal(linhas.reduce((total, l) => total + l.valor, 0), 2000);
});

test('importa duas páginas, mantém os quatro finais, deduz estorno e não conta pagamento como gasto', async()=>{
  const {faturas,transacoes}=await importar(config,'2026-12',simulador());
  const r=analisar(faturas,transacoes,235);
  assert.deepEqual([...r.grupos.keys()].sort(),['4021','5530','6612','8890']);
  assert.deepEqual(r.grupos.get('5530'),{valor:5500,n:2,parcelas:1});
  assert.equal(r.total,23500);
  assert.equal(r.pagamentos,-10000);
  assert.deepEqual(r.avisos,[]);
});
test('sinaliza falta de final, duplicata e diferença do PDF sem chutar titular', async()=>{
  const {faturas,transacoes}=await importar(config,'2026-12',simulador());
  const t=transacoes.find(x=>x.id==='4')!;
  t.creditCardMetadata.cardNumber=null;
  const r=analisar(faturas,[...transacoes,t],240);
  assert.equal(r.semFinal,1);
  assert.equal(r.grupos.get('Sem final')?.valor,5000);
  assert.deepEqual(r.faltam,['8890']);
  assert.equal(r.total,23500);
  const avisos = r.avisos.join('\n');
  assert.match(avisos, /Lançamento repetido/);
  assert.match(avisos, /Há lançamentos sem final/);
  assert.match(avisos, /Finais esperados não encontrados: 8890/);
  assert.match(avisos, /Diferença com o PDF/);
});
test('mês sem fatura é uma pendência, não gasto zero confirmado', async()=>{
  const d=await importar(config,'2027-01',simulador());
  const r=analisar(d.faturas,d.transacoes);
  assert.equal(d.faturas.length,0);
  assert.ok(r.avisos[0].includes('não confundir'));
});

test('importa somente pendências de vencimentos futuros solicitados sem mexer na fatura atual', async () => {
  const mesesPrevisao = mesesSeguintes('2026-12');
  assert.deepEqual(mesesPrevisao, ['2027-01', '2027-02']);
  const carregar = simulador();
  const dados = await importar({ ...config, mesesPrevisao }, '2026-12', async (url, init) => {
    const resposta = await carregar(url, init);
    if (new URL(url).pathname !== '/v2/transactions') return resposta;
    const pagina = await resposta.json();
    if (pagina.next) return Response.json(pagina);
    const tx = (id: string, mes: string, status = 'PENDING', billId?: string) =>
      ({ id, status, creditCardMetadata: { billForecastDate: mes, billId } });
    pagina.results.push(tx('janeiro', '2027-01'), tx('fevereiro', '2027-02'), tx('março', '2027-03'),
      tx('fechada', '2027-01', 'PENDING', 'outra'), tx('postada', '2027-01', 'POSTED'));
    return Response.json(pagina);
  });
  assert.deepEqual(dados.transacoes.map(t => t.id), ['1', '2', '3', '4', '5', '6']);
  assert.deepEqual(dados.previstos.map(p => [p.mes, p.transacao.id]), [['2027-01', 'janeiro'], ['2027-02', 'fevereiro']]);
});

test('lê o vencimento em aberto pela previsão da Pluggy e mantém a fatura fechada como referência', async () => {
  const carregar = simulador();
  const call = async (url: string, init?: RequestInit) => {
    const pagina = await carregar(url, init);
    const rota = new URL(url);
    if (rota.pathname !== '/v2/transactions' || rota.searchParams.has('after')) return pagina;
    const json = await pagina.json();
    const pend = (id: string, billForecastDate?: string, billId?: string, status = 'PENDING') => ({
      id, date: '2026-08-01', status, creditCardMetadata: { billForecastDate, billId }
    });
    json.results.push(pend('dez-duplicada', '2026-12'), pend('jan-pendente', '2027-01'),
      pend('fev-pendente', '2027-02'), pend('ja-vinculada', '2027-01', 'demo-bill'),
      pend('ja-postada', '2027-01', undefined, 'POSTED'), pend('sem-vencimento'));
    return Response.json(json);
  };
  const dezembro = await importar({ ...config, incluirAberta: true, mesesPrevisao: ['2027-01'] }, '2026-12', call);
  assert.deepEqual(dezembro.abertas, []);
  assert.ok(dezembro.transacoes.some(t => t.id === 'ja-vinculada'));
  assert.deepEqual(dezembro.previstos.map(x => x.transacao.id), ['jan-pendente']);

  const janeiro = await importar({ ...config, incluirAberta: true, mesesPrevisao: ['2027-02'] }, '2027-01', call);
  assert.deepEqual(janeiro.faturas, []);
  assert.deepEqual(janeiro.transacoes, []);
  assert.deepEqual(janeiro.abertas.map(x => [x.contaId, x.transacao.id]), [['demo-account', 'jan-pendente']]);
  assert.deepEqual(janeiro.previstos.map(x => [x.mes, x.transacao.id]), [['2027-02', 'fev-pendente']]);
});

test('previsão pessoal segue a revisão e mantém cobranças sem vínculo no geral', () => {
  const parcela = { id: 'compra', cartao: 'a', nome: 'Curso', tipo: 'parcela', valor: 8000, parcela: '2/3', dataCompra: '2026-11-12' };
  const assinatura = { id: 'assinatura', cartao: 'a', nome: 'Streaming', tipo: 'compra', valor: 5000, parcela: '', dataCompra: '' };
  const dados = {
    cartoes: [{ id: 'a' }], originais: [parcela, assinatura], tipos: new Map([['assinatura', 'recorrente']]),
    selecionadas: [{ raiz: 'compra', valor: 2000 }, { raiz: 'compra', valor: 6000, destino: 'Gabi' },
      { raiz: 'assinatura', valor: 5000, destino: 'Gabi' }],
    previstos: [
      { ...parcela, id: 'restante', parcela: '3/3', valor: 8200 },
      { ...parcela, id: 'outra', nome: 'Compra nova', parcela: '2/3' },
      { ...parcela, id: 'ambigua', cartao: 'b', parcela: '3/3' },
      { ...assinatura, id: 'renovacao', valor: 5100 },
      { ...assinatura, id: 'avulsa', nome: 'Compra avulsa' }
    ]
  };
  const geral = montarPrevisao({ ...dados, pessoal: false });
  assert.deepEqual(geral.map(l => [l.id, l.tipo, l.ultima]), [
    ['restante', 'parcela', true], ['outra', 'parcela', false], ['renovacao', 'recorrente', false]
  ]);
  assert.deepEqual(montarPrevisao({ ...dados, pessoal: true }).map(l => [l.id, l.valor]), [['restante', 2050]]);
  assert.deepEqual(montarPrevisao({ ...dados, pessoal: true, originais: [...dados.originais, { ...parcela, id: 'duplicada' }] }), []);
  const markdown = gerarMarkdownPrevisao({ periodo: 'Janeiro de 2027', visao: 'Você', total: 2050, secoes: [
    { titulo: 'Últimas parcelas', total: 2050, cabecalho: ['Lançamento', 'Valor'], linhas: [['Curso (3/3)', 'R$ 20,50']] }
  ], nota: 'Valores previstos.' });
  assert.match(markdown, /Previsão · Janeiro de 2027[\s\S]*Você[\s\S]*Curso \(3\/3\) \| R\$ 20,50/);
});

test('antecipações entram no cartão correto e estornos futuros permanecem separados dos fixos', () => {
  const origem = { id: 'compra', cartao: 'a', nome: 'LOJA TESTE    02/04', tipo: 'parcela', valor: 1500, parcela: '2/4', dataCompra: '2026-10-10' };
  const antecipadas = [3, 4].map(n => ({
    ...origem, id: 'parcela-' + n, nome: 'LOJA TESTE    0' + n + '/04', parcela: n + '/4'
  }));
  const estornos = [1, 2, 3, 4].map(n => ({
    ...origem, id: 'estorno-' + n, tipo: 'credito', nome: 'EST PCJ LOJA TESTE -0' + n + '/04', parcela: n + '/4', valor: -1500
  }));
  const dados = {
    previstos: [...antecipadas, ...estornos, { ...estornos[0], cartao: 'b' }],
    cartoes: [{ id: 'a' }], originais: [origem], tipos: new Map(),
    selecionadas: [{ raiz: origem.id, valor: origem.valor }]
  };
  const geral = montarPrevisao({ ...dados, pessoal: false });
  assert.equal(geral.filter(l => l.tipo === 'credito').length, 4);
  assert.equal(geral.reduce((total, linha) => total + linha.valor, 0), -3000);
  assert.deepEqual(geral.filter(l => l.ultima).map(l => l.id), ['parcela-4']);
  assert.deepEqual(montarPrevisao({ ...dados, pessoal: true }).map(l => l.id), ['parcela-3', 'parcela-4']);
});

test('descobre conexões por cursor quando a aplicação permite listar itens', async () => {
  const carregar = simulador();
  const itensConsultados: string[] = [];
  const { faturas, contas } = await importar({clientId:'demo',clientSecret:'demo'}, '2026-12', async (url, init) => {
    const rota = new URL(url);
    if (rota.pathname === '/v2/items') {
      return rota.searchParams.has('after')
        ? Response.json({results:[{id:'item-b'}], next:null})
        : Response.json({results:[{id:'item-a'}], next:'?after=token'});
    }
    if (rota.pathname === '/accounts') {
      const id = rota.searchParams.get('itemId')!;
      itensConsultados.push(id);
      return Response.json({results:id === 'item-a' ? [] : [{id:'demo-account',subtype:'CREDIT_CARD'}],totalPages:1});
    }
    return carregar(url, init);
  });
  assert.deepEqual(itensConsultados, ['item-a', 'item-b']);
  assert.ok(contas.has('demo-account'));
  assert.equal(faturas.length, 1);
});

test('painel mantém o total oficial separado da revisão e troca para o ciclo em aberto', { timeout: 10000 }, async t => {
  const reserva = createServer().listen(0, '127.0.0.1');
  await once(reserva, 'listening');
  const endereco = reserva.address();
  assert.ok(endereco && typeof endereco !== 'string');
  await new Promise<void>(resolve => reserva.close(() => resolve()));

  const programa = `
    import { simulador } from './conferir.ts';
    const carregar = simulador();
    globalThis.fetch = async (url, init) => {
      const resposta = await carregar(url, init);
      const rota = new URL(url).pathname;
      if (rota === '/bills') {
        const pagina = await resposta.json();
        pagina.results[0].totalAmount = 300;
        return Response.json(pagina);
      }
      if (rota !== '/v2/transactions') return resposta;
      const pagina = await resposta.json();
      if (!pagina.next) pagina.results.push(
        { id: 'jan', description: 'Compra em aberto', amount: 42.50, currencyCode: 'BRL',
          status: 'PENDING', creditCardMetadata: { cardNumber: '4021', billForecastDate: '2027-01' } },
        { id: 'historica', description: 'Parcela antiga', amount: 65.00, currencyCode: 'BRL',
          status: 'POSTED', creditCardMetadata: { cardNumber: '7101', billId: 'fatura-anterior', installmentNumber: 1, totalInstallments: 3 } },
      );
      return Response.json(pagina);
    };
    await import('./painel.ts');
  `;
  const painel = spawn(process.execPath, ['--input-type=module', '-e', programa], {
    cwd: fileURLToPath(new URL('.', import.meta.url)),
    env: {
      ...process.env, PAINEL_PORTA: String(endereco.port), PLUGGY_CLIENT_ID: 'demo',
      PLUGGY_CLIENT_SECRET: 'demo', PLUGGY_ITEM_IDS: '', PLUGGY_ITEM_ID: 'demo',
    },
  });
  const saida = once(painel, 'close');
  t.after(async () => {
    painel.kill();
    await saida;
  });
  const pronto = await Promise.race([once(painel.stdout, 'data'), saida]);
  assert.match(String(pronto[0]), /Painel disponível/);
  const base = 'http://127.0.0.1:' + endereco.port;

  const [dez, jan, invalido] = await Promise.all([
    fetch(base + '/api/fatura?fonte=pluggy&mes=2026-12'),
    fetch(base + '/api/fatura?fonte=pluggy&mes=2027-01'),
    fetch(base + '/api/fatura?fonte=pluggy&mes=2026-13'),
  ]);
  assert.equal(dez.status, 200);
  assert.equal(jan.status, 200);
  assert.equal(invalido.status, 400);
  const fechada = await dez.json();
  assert.equal(fechada.totalFaturas, 30000);
  assert.equal(fechada.lancamentos.length, 5);
  assert.equal(fechada.lancamentos.reduce((total: number, linha: { valor: number }) => total + linha.valor, 0), 23500);
  assert.ok(fechada.lancamentos.some((linha: { tipo: string; valor: number }) => linha.tipo === 'credito' && linha.valor === -1500));
  assert.ok(fechada.lancamentos.every((linha: { id: string }) => linha.id !== '6' && linha.id !== 'jan'));
  assert.deepEqual(fechada.previsoes['2027-01'].map((linha: { id: string }) => linha.id), ['jan']);

  const aberta = await jan.json();
  assert.equal(aberta.totalFaturas, null);
  assert.ok(aberta.cartoes.some((cartao: { final: string }) => cartao.final === '7101'));
  assert.equal(aberta.lancamentos.length, 1);
  assert.equal(aberta.lancamentos[0].valor, 4250);
  assert.equal(aberta.lancamentos[0].pendente, true);
});
