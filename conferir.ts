import { pathToFileURL } from 'node:url';
type Json = Record<string, any>;
type Call = (url: string, init?: RequestInit) => Promise<Response>;
const BASE = 'https://api.pluggy.ai';
const CARTOES = ['4021','5530','6612','8890'];
const moeda = (x: number) => (x / 100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const cent = (x: number) => Math.sign(x) * Math.round((Math.abs(x) + Number.EPSILON) * 100);
function normal(s: string) {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toUpperCase().replace(/\s+/g,' ').trim();
}
export async function importar(config: { clientId: string; clientSecret: string; itemId?: string; itemIds?: string[]; mesesPrevisao?: string[]; incluirAberta?: boolean }, mes: string, call: Call = fetch) {
  async function request(path: string, init?: RequestInit) {
    const resp = await call(BASE + path, { ...init, redirect:'error', signal: AbortSignal.timeout(20_000) });
    if (!resp.ok) throw new Error('Pluggy respondeu HTTP ' + resp.status + ' em ' + path.split('?')[0] + '.');
    return await resp.json() as Json;
  }
  const { clientId, clientSecret } = config;
  const auth = await request('/auth', {method:'POST',headers:{'Content-Type':'application/json'}, body:JSON.stringify({clientId,clientSecret})});
  if (typeof auth.apiKey !== 'string' || !auth.apiKey) throw new Error('A Pluggy não retornou uma chave de sessão.');
  const get = (path: string) => request(path,{headers:{'X-API-KEY':auth.apiKey}});
  function resultados(resp: Json): Json[] {
    if (!Array.isArray(resp.results)) throw new Error('A API retornou um formato inesperado.');
    return resp.results;
  }
  async function paginas(path: string, param: string, value: string) {
    const rows: Json[] = [];
    for (let page = 1; page <= 100; page++) {
      const q = new URLSearchParams({[param]:value, page:String(page)});
      const resp = await get(path + '?' + q);
      rows.push(...resultados(resp));
      if (page >= (resp.totalPages ?? 1)) return rows;
    }
    throw new Error('Limite de páginas atingido; leitura incompleta.');
  }
  async function* cursor(path: string, query: string) {
    const seen = new Set<string>();
    while (true) {
      if ((query && !query.startsWith('?')) || seen.has(query) || seen.size >= 100) {
        throw new Error('Cursor inválido ou limite de páginas atingido.');
      }
      seen.add(query);
      const resp = await get(path + query);
      yield resultados(resp);
      if (!resp.next) return;
      query = resp.next;
    }
  }
  const itens = new Set(config.itemIds ?? (config.itemId ? [config.itemId] : []));
  if (!itens.size) {
    try {
      for await (const lote of cursor('/v2/items', '')) {
        for (const item of lote) itens.add(item.id);
      }
    } catch (erro) {
      if (!(erro instanceof Error) || !erro.message.includes('HTTP 403')) throw erro;
      throw new Error('A listagem de conexões está desabilitada. Preencha PLUGGY_ITEM_ID com o ID do item da aplicação no Dashboard.');
    }
    if (!itens.size) {
      throw new Error('A aplicação não retornou conexões. No Dashboard, abra Applications → sua aplicação → Demo e conecte MeuPluggy. Depois use o item listado em Connected Items.');
    }
  }
  const contas = new Map<string, Json>();
  const bancos: Record<string, string> = { '033': 'Santander', '077': 'Inter', '260': 'Nubank', '341': 'Itaú', '536': 'Neon' };
  for (const itemId of itens) {
    const lista = await paginas('/accounts','itemId',itemId);
    const bancaria = lista.find(a => a.type === 'BANK' && a.bankData?.transferNumber) ?? lista.find(a => a.type === 'BANK');
    const codigo = String(bancaria?.bankData?.transferNumber ?? '').split('/')[0];
    for (const conta of lista) {
      if (conta.subtype === 'CREDIT_CARD') contas.set(conta.id, { ...conta, banco: bancos[codigo] || bancaria?.name });
    }
  }
  const faturas: Json[] = [];
  const transacoes: Json[] = [];
  const abertas: { contaId: string; transacao: Json }[] = [];
  const mesesPrevisao = new Set(config.mesesPrevisao);
  const previstos: { contaId: string; mes: string; transacao: Json }[] = [];
  const finaisConhecidos = new Map<string, Set<string>>();
  if (!contas.size) throw new Error('Nenhuma conta de cartão retornada. Confira o consentimento e a sincronização.');
  for (const conta of contas.values()) {
    const bills = (await paginas('/bills','accountId',conta.id)).filter(b => String(b.dueDate ?? '').slice(0,7) === mes);
    if (!bills.length && !config.incluirAberta) continue;
    faturas.push(...bills.map(b => ({ ...b, contaId: conta.id })));
    const ids = new Set(bills.map(b => b.id));
    const finais = new Set<string>();
    finaisConhecidos.set(conta.id, finais);
    for await (const lote of cursor('/v2/transactions', '?' + new URLSearchParams({accountId:conta.id}))) {
      for (const tx of lote) {
        const meta = tx.creditCardMetadata;
        const final = finalCartao(meta?.cardNumber);
        if (final !== 'Sem final') finais.add(final);
        if (ids.has(meta?.billId)) transacoes.push(tx);
        else if (tx.status === 'PENDING' && !meta?.billId) {
          const vencimento = meta?.billForecastDate;
          if (config.incluirAberta && !bills.length && vencimento === mes) {
            abertas.push({ contaId: conta.id, transacao: tx });
          } else if (mesesPrevisao.has(vencimento)) {
            previstos.push({ contaId: conta.id, mes: vencimento, transacao: tx });
          }
        }
      }
    }
  }
  return { contas, faturas, transacoes, abertas, previstos, finaisConhecidos };
}

function finalCartao(numero: unknown) {
  const raw = typeof numero === 'string' ? numero.replace(/\D/g, '') : '';
  return raw.length >= 4 ? raw.slice(-4) : 'Sem final';
}

export function detalhar(t: Json) {
  const m = t.creditCardMetadata || {};
  const a = t.currencyCode === 'BRL' ? t.amount : t.amountInAccountCurrency;
  if (!Number.isFinite(a)) return null;
  const valor = cent(a);
  const desc = normal(String(t.descriptionRaw ?? t.description ?? ''));
  const pagamento = valor < 0 && (t.category === 'Credit card payment' || t.operationType === 'PAGAMENTO_FATURA' ||
    /^PAGAMENTO ON[ -]?LINE$/.test(desc) ||
    /^(PAGAMENTO (DE |DA )?FATURA|PAGAMENTO RECEBIDO|PAGAMENTO EM |PAGAMENTO COM SALDO|DEB(ITO)?\.? AUTOM.{0,12}\bFATURA)/.test(desc));
  return {
    valor, pagamento, desc, final: finalCartao(m.cardNumber),
    parcelas: Number(m.totalInstallments), parcela: Number(m.installmentNumber),
    ajuste: Boolean(m.feeType) || /\b(IOF|JUROS|ENCARGOS|ANUIDADE)\b/.test(desc)
  };
}
export function analisar(faturas: Json[], transacoes: Json[], pdf?: number) {
  const grupos = new Map<string, {valor:number; n:number; parcelas:number}>();
  const avisos = new Set<string>();
  const ids = new Set(faturas.map(f=>f.id));
  const uniques = new Set<string>();
  let total = 0, pagamentos = 0, banco = 0, semFinal = 0, invalidas = 0;
  if (!faturas.length) avisos.add('Nenhuma fatura do mês pelo vencimento; não confundir com fatura zerada.');
  for (const f of faturas) {
    if (f.totalAmountCurrencyCode !== 'BRL' || !Number.isFinite(f.totalAmount)) avisos.add('Total de fatura sem moeda BRL ou valor inválido.');
    else banco += cent(f.totalAmount);
  }
  for (const t of transacoes) {
    const m = t.creditCardMetadata || {};
    if (!ids.has(m.billId)) continue;
    if (!t.id) { avisos.add('Lançamento sem ID; ignorado para não duplicar.'); invalidas++; continue; }
    if (uniques.has(t.id)) { avisos.add('Lançamento repetido na API; contado uma vez.'); continue; }
    uniques.add(t.id);
    const detalhe = detalhar(t);
    if (!detalhe) { avisos.add('Lançamento sem valor utilizável em reais; ignorado.'); invalidas++; continue; }
    const { valor: v, desc, final, pagamento, parcelas } = detalhe;
    if (pagamento) { pagamentos += v; continue; }
    if (v < 0 && !/ESTORNO|CASHBACK|REEMBOLSO|RESGATE|CREDITO/.test(desc)) avisos.add('Há créditos não identificados como pagamento; confira a classificação no PDF.');
    if (t.status === 'PENDING') avisos.add('Há lançamentos pendentes na fatura encontrada.');
    if (final === 'Sem final') semFinal++;
    const g = grupos.get(final) || {valor:0,n:0,parcelas:0};
    g.valor += v; g.n++; g.parcelas += Number(parcelas > 1);
    grupos.set(final,g); total += v;
  }
  if (semFinal) avisos.add('Há lançamentos sem final; não atribua por conta ou nome do estabelecimento.');
  if (!transacoes.length) avisos.add('Nenhuma transação vinculada por billId; confira se o conector trouxe o detalhamento.');
  const faltam = CARTOES.filter(c => !grupos.has(c));
  if (faltam.length) avisos.add('Finais esperados não encontrados: ' + faltam.join(', ') + '. Isso pode indicar falta de dados ou ausência de lançamentos.');
  if (faturas.length && total !== banco) avisos.add('Diferença com o total da API: ' + moeda(total-banco) + '. Revise saldo anterior, pagamentos e demais ajustes.');
  if (pdf !== undefined && total !== cent(pdf)) avisos.add('Diferença com o PDF: ' + moeda(total-cent(pdf)) + '.');
  return {grupos,total,pagamentos,banco,avisos:[...avisos],semFinal,invalidas,faltam};
}
export function formatar(mes:string, resulta: ReturnType<typeof analisar>, demo=false) {
  const r = resulta;
  const rows = [...r.grupos].sort().map(([c,g]) => '| ' + c + ' | '+g.n+' | '+g.parcelas+' | '+moeda(g.valor)+' |');
  return [
    '# Conferência da fatura · ' + mes + (demo ? ' (dados fictícios)' : ''),
    '', '| Final | Lançamentos | Com metadados de parcela | Valor |','| --- | ---: | ---: | ---: |',
    ...rows, '',
    '- Total dos lançamentos: '+moeda(r.total),
    '- Total retornado nas faturas: '+moeda(r.banco),
    '- Pagamentos identificados, fora dos gastos: '+moeda(r.pagamentos),
    ...(r.avisos.length ? ['', '## A revisar', ...r.avisos.map(a=>'- '+a)] : ['', 'Nenhuma divergência detectada pelas verificações do piloto.']),
    '', 'Conferência por cartão, ainda não é um fechamento por responsável.', ''
  ].join('\n');
}
export function simulador(): Call {
  const b = {id:'demo-bill',dueDate:'2026-12-07',totalAmount:235,totalAmountCurrencyCode:'BRL'};
  const tx = (id:string, cardNumber:string, amount:number, description='COMPRA TESTE', totalInstallments=1) =>
    ({id,amount,description,currencyCode:'BRL',status:'POSTED',creditCardMetadata:{billId:b.id,cardNumber,totalInstallments}});
  return async (url, init) => {
    const u = new URL(url);
    if (u.origin !== BASE) throw new Error('Origem inesperada no demo.');
    if (u.pathname === '/auth' && init?.method === 'POST') return Response.json({apiKey:'demo'});
    if (new Headers(init?.headers).get('X-API-KEY') !== 'demo') return Response.json({}, {status:401});
    if (u.pathname === '/accounts') return Response.json({results:[{id:'demo-account',subtype:'CREDIT_CARD'}],totalPages:1});
    if (u.pathname === '/bills') return Response.json({results:[b],totalPages:1});
    if (u.pathname === '/v2/transactions' && !u.searchParams.has('after')) return Response.json({
      results:[tx('1','6612',100),tx('2','5530',70,'PARCELA TESTE',3),tx('3','4021',30)],
      next:'?accountId=demo-account&after=demo'
    });
    if (u.pathname === '/v2/transactions') return Response.json({
      results:[tx('4','8890',50),tx('5','5530',-15,'ESTORNO TESTE'),tx('6','6612',-100,'PAGAMENTO DE FATURA')],
      next:null
    });
    return Response.json({}, {status:404});
  };
}
async function main(args: string[]) {
  const demo = args.includes('--demo');
  const i = args.indexOf('--mes');
  const mes = i >= 0 ? args[i+1] : demo ? '2026-12' : '';
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes || '')) throw new Error('Use --mes AAAA-MM (mês de vencimento).');
  const p = args.indexOf('--total-pdf');
  const raw = p < 0 ? undefined : args[p+1];
  if (p >= 0 && !/^\d+(?:[.,]\d{1,2})?$/.test(raw || '')) throw new Error('Use --total-pdf 1234.56, sem separador de milhar.');
  const pdf = raw === undefined ? undefined : Number(raw.replace(',','.'));
  const config = demo ? {clientId:'demo',clientSecret:'demo',itemId:'demo'} : {
    clientId:process.env.PLUGGY_CLIENT_ID ?? '', clientSecret:process.env.PLUGGY_CLIENT_SECRET ?? '', itemId:process.env.PLUGGY_ITEM_ID ?? ''
  };
  if (Object.values(config).some(v=>!v.trim())) throw new Error('Preencha .env com os três valores do Dashboard, sem compartilhar no chat.');
  const dados = await importar(config,mes,demo ? simulador() : undefined);
  const r = analisar(dados.faturas,dados.transacoes,pdf);
  console.log(formatar(mes,r,demo));
  if (r.avisos.length) process.exitCode = 2;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch(e=>{ console.error(e instanceof Error ? e.message : 'Erro ao conferir a fatura.'); process.exitCode = 1; });
}
