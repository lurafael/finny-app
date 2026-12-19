const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
export const moeda = centavos => brl.format(centavos / 100).replace(/\u00a0/g, ' ');
const valor = centavos => moeda(centavos).replace(/^-/, '−');
const soma = linhas => linhas.reduce((total, linha) => total + linha.valor, 0);
const texto = nome => String(nome).replace(/\s+/g, ' ').trim().replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/[\\*_{}[\]~!|]/g, '\\$&').replace(/\x60/g, '\\$&');

export function dataCurta(dia, comAno = false) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia ?? '')) return '—';
  const [ano, mes, data] = dia.split('-');
  return data + '/' + mes + (comAno ? '/' + ano : '');
}
const porData = (a, b) => (a.data || '').localeCompare(b.data || '');
export function ordemCartoes(a, b) {
  if (!a || !b) return Number(!a) - Number(!b);
  return a.nome.localeCompare(b.nome, 'pt-BR') || a.final.localeCompare(b.final, 'pt-BR');
}
export const ordemParcelas = (a, b) => (b.dataCompra || b.data || '').localeCompare(a.dataCompra || a.data || '') || porData(b, a);
export function ordemRevisao(a, b) {
  const parcelaA = a.tipo === 'parcela', parcelaB = b.tipo === 'parcela';
  return Number(parcelaA) - Number(parcelaB) || (parcelaA ? ordemParcelas(a, b) : 0);
}

export function ordenarLancamentos(linhas) {
  const ordenadas = [...linhas].sort(ordemRevisao);
  const planos = new Map(), compras = new Map(), grupoPorLinha = new Map();
  const nome = l => (l.descricaoOriginal || l.nome || '').toUpperCase().trim()
    .replace(/^EST PCJ\s+|^ESTORNO\s+(?:DE\s+)?/, '')
    .replace(/\s+-?\d+\/\d+$/, '').replace(/\s+/g, ' ');
  const valorOriginal = l => Math.abs(l.valorOriginal ?? l.valor);
  const raiz = l => l.raiz ?? l.id ?? l;
  const chaveCompra = l => JSON.stringify([l.cartao, nome(l), valorOriginal(l)]);
  const chavePlano = l => {
    const [numero, total] = (l.parcela || '').split('/').map(Number);
    return numero > 0 && total > 1 && l.dataCompra && nome(l)
      ? JSON.stringify([l.cartao, nome(l), l.dataCompra, total, valorOriginal(l)]) : '';
  };
  for (const linha of ordenadas) {
    if (linha.valor <= 0 || !nome(linha)) continue;
    const plano = chavePlano(linha);
    if (plano) {
      if (!planos.has(plano)) planos.set(plano, []);
      planos.get(plano).push(linha);
    } else if (!linha.parcela && ['compra', 'recorrente'].includes(linha.tipo)) {
      const chave = chaveCompra(linha);
      if (!compras.has(chave)) compras.set(chave, []);
      compras.get(chave).push(linha);
    }
  }
  for (const grupo of planos.values()) {
    // Dois débitos distintos com o mesmo número podem ser compras diferentes.
    const idsPorParcela = new Map(grupo.map(l => [l.parcela, raiz(l)]));
    if (grupo.every(l => idsPorParcela.get(l.parcela) === raiz(l))) {
      grupo.forEach(l => grupoPorLinha.set(l, grupo));
    }
  }
  for (const linha of ordenadas) {
    if (!linha.estorno) continue;
    const plano = chavePlano(linha);
    const grupo = plano ? planos.get(plano) : null;
    if (grupo && grupoPorLinha.has(grupo[0])) {
      grupo.push(linha);
      grupoPorLinha.set(linha, grupo);
    } else if (!linha.parcela && linha.data) {
      const candidatas = (compras.get(chaveCompra(linha)) ?? []).filter(l => l.data && l.data <= linha.data);
      if (new Set(candidatas.map(raiz)).size !== 1) continue;
      const compra = candidatas[0];
      const juntas = grupoPorLinha.get(compra) ?? candidatas;
      juntas.push(linha);
      juntas.forEach(l => grupoPorLinha.set(l, juntas));
    }
  }
  // A posição do bloco segue o débito, mantendo os planos no fim do cartão.
  return ordenadas.flatMap(linha => {
    const grupo = grupoPorLinha.get(linha);
    if (!grupo) return [linha];
    if (grupo[0] !== linha) return [];
    return [...grupo].sort((a, b) => Number(a.estorno === true) - Number(b.estorno === true) ||
      (parseInt(a.parcela, 10) - parseInt(b.parcela, 10) || porData(b, a)));
  });
}
const mesTexto = mes => {
  const [ano, numero] = mes.split('-');
  if (Number(numero) < 1 || Number(numero) > 12) return mes;
  const nome = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(Number(ano), Number(numero) - 1, 1)));
  return nome[0].toUpperCase() + nome.slice(1) + ' de ' + ano;
};

function descricao(linha) {
  return linha.nome + [
    linha.parcela || (linha.tipo === 'recorrente' ? '∞' : ''),
    linha.editado || linha.repasse ? (linha.destino ? 'parte' : 'sua parte') : '',
    linha.pendente ? 'pendente' : ''
  ].filter(Boolean).map(item => ' (' + item + ')').join('');
}

export function montarRelatorio({ mes, fonte, cartoes, linhas, totalFaturas }) {
  const porId = new Map(cartoes.map(c => [c.id, c]));
  const porCartao = (a, b) => ordemCartoes(porId.get(a.cartao), porId.get(b.cartao));
  const pessoal = [], destinos = new Map();
  for (const linha of linhas) {
    if (!linha.destino) pessoal.push(linha);
    else {
      if (!destinos.has(linha.destino)) destinos.set(linha.destino, []);
      destinos.get(linha.destino).push(linha);
    }
  }
  const bancos = new Map([...new Set([...cartoes].sort(ordemCartoes).map(c => c.nome))].map(banco => [banco, { fixos: [], compras: [], ajustes: [] }]));
  for (const linha of pessoal) {
    const banco = bancos.get(porId.get(linha.cartao)?.nome);
    if (!banco) continue;
    const secao = ['parcela', 'recorrente'].includes(linha.tipo) ? 'fixos' : linha.tipo === 'compra' ? 'compras' : 'ajustes';
    banco[secao].push(linha);
  }
  const gruposCompras = secao => [...bancos].map(([banco, grupos]) => {
    const itens = grupos[secao];
    const finais = new Set(itens.map(l => porId.get(l.cartao).final));
    return {
      nome: banco + (finais.size === 1 ? ' · final ' + [...finais][0] : ''), total: soma(itens),
      cabecalho: ['Descrição', 'Valor', ...(secao === 'compras' ? ['Data'] : []), ...(finais.size > 1 ? ['Final'] : [])],
      linhas: [...itens].sort((a, b) => porCartao(a, b) || porData(a, b)).map(l => [
        descricao(l), valor(l.valor), ...(secao === 'compras' ? [dataCurta(l.data)] : []), ...(finais.size > 1 ? [porId.get(l.cartao).final] : [])
      ])
    };
  });
  const gruposBanco = [...bancos.values()];
  const fixos = soma(gruposBanco.flatMap(b => b.fixos)), compras = soma(gruposBanco.flatMap(b => b.compras)), ajustes = gruposBanco.flatMap(b => b.ajustes);
  const liquido = soma(pessoal), total = soma(linhas);
  const porDestino = [...destinos].sort(([a], [b]) => a.localeCompare(b, 'pt-BR')).map(([nome, itens]) => {
    const grupos = [...new Set(itens.map(l => l.cartao))].sort((a, b) => ordemCartoes(porId.get(a), porId.get(b))).map(id => {
      const c = porId.get(id), linhas = itens.filter(l => l.cartao === id);
      const ordenadas = ordenarLancamentos([...linhas].sort((a, b) => porData(b, a)));
      return { id, nome: c ? c.nome + ' · ' + c.final : 'Cartão não informado', total: soma(linhas),
        cabecalho: ['Lançamento', 'Valor'], linhas: ordenadas.map(l => [descricao(l), valor(l.valor)]) };
    });
    return { nome, total: soma(itens), grupos, cabecalho: ['Banco / cartão', 'Valor', 'Descrição'],
      linhas: grupos.flatMap(g => g.linhas.map(([descr, v]) => [g.nome, v, descr])) };
  });
  const confereFaturas = Number.isFinite(totalFaturas);
  return {
    periodo: mesTexto(mes) + (fonte === 'demo' ? ' · Dados fictícios' : ''),
    fixos, compras, liquido, total, porDestino,
    secoes: [
      { titulo: 'Parcelados e recorrentes', icone: '🔁', total: fixos, grupos: gruposCompras('fixos') },
      { titulo: 'Compras do mês', icone: '🛒', total: compras, grupos: gruposCompras('compras') },
      { titulo: 'Resumo geral líquido', icone: '✅', cabecalho: ['Categoria', 'Valor'], destaque: true, linhas: [
        ['Parcelados e recorrentes', valor(fixos)], ['Compras do mês', valor(compras)], ['Total líquido lançado', valor(fixos + compras)],
        ...ajustes.sort((a, b) => porCartao(a, b) || porData(a, b)).map(l => [descricao(l) + ' · ' + porId.get(l.cartao).nome, valor(l.valor)]),
        ['Seu gasto pessoal após ajustes', valor(liquido)]
      ] },
      { titulo: 'Resumo por banco', icone: '🧾', cabecalho: ['Banco', 'Seu total', 'Parcelados e recorrentes', 'Compras', 'Ajustes'],
        colunasValor: [1, 2, 3, 4], destaque: true, linhas: [
        ...[...bancos].map(([banco, g]) => [
          banco, valor(soma(g.fixos) + soma(g.compras) + soma(g.ajustes)),
          valor(soma(g.fixos)), valor(soma(g.compras)), g.ajustes.length ? valor(soma(g.ajustes)) : '—'
        ]), ['Total', valor(liquido), valor(fixos), valor(compras), valor(soma(ajustes))]
      ] },
      { titulo: 'Categorias separadas do seu líquido', icone: '📦', somenteGeral: true, grupos: porDestino, vazio: 'Nenhum lançamento destinado a outra pessoa ou categoria.' },
      { titulo: 'Resumo por responsável e categoria', icone: '🧾', somenteGeral: true, cabecalho: ['Destino', 'Valor'], linhas: [
        ['Você · após ajustes', valor(liquido)], ...porDestino.map(d => [d.nome, valor(d.total)])
      ] },
      { titulo: 'Fechamento de caixa', icone: '💰', somenteGeral: true, somenteMarkdown: true, cabecalho: ['Movimento', 'Valor'], destaque: true, linhas: [
        ['Total das faturas', confereFaturas ? valor(totalFaturas) : 'A preencher'],
        ['Repasses já considerados', 'A preencher'], ['Valores a receber', 'A preencher'],
        ['Valor que o salário libera', 'A preencher'], ['Ainda falta cobrir', 'A preencher']
      ] }
    ]
  };
}

function tabelaMarkdown(saida, { cabecalho, linhas, destaque, colunasValor = [1] }) {
  saida.push('| ' + cabecalho.map(texto).join(' | ') + ' |',
    '| ' + cabecalho.map((_, i) => colunasValor.includes(i) ? '---:' : '---').join(' | ') + ' |',
    ...linhas.map((linha, i) => '| ' + linha.map((celula, coluna) => {
      const negrito = destaque && i === linhas.length - 1 && coluna < 2;
      return negrito ? '**' + texto(celula) + '**' : texto(celula);
    }).join(' | ') + ' |'), '');
}

export function gerarMarkdown(dados, { destino = '', somentePessoal = false } = {}) {
  const relatorio = montarRelatorio(dados);
  const visao = relatorio.porDestino.find(d => d.nome === destino);
  const saida = ['# ' + (visao ? 'Resumo · ' + texto(visao.nome) : somentePessoal ? 'Resumo · Você' : 'Controle de Faturas - LÍQUIDO'), relatorio.periodo, ''];
  if (visao) {
    saida.push('**Total geral: ' + valor(visao.total) + '**', '');
    for (const grupo of visao.grupos) {
      saida.push('## ' + texto(grupo.nome), '');
      tabelaMarkdown(saida, grupo);
      saida.push('**Subtotal do cartão: ' + valor(grupo.total) + '**', '');
    }
    return { total: visao.total, markdown: saida.join('\n') };
  }
  for (const secao of relatorio.secoes.filter(s => !somentePessoal || !s.somenteGeral)) {
    saida.push('## ' + secao.icone + ' ' + secao.titulo, '');
    if (!secao.grupos) tabelaMarkdown(saida, secao);
    else {
      if (!secao.grupos.length && secao.vazio) saida.push(secao.vazio, '');
      for (const grupo of secao.grupos) {
        saida.push('### ' + texto(grupo.nome), '');
        if (grupo.linhas.length) tabelaMarkdown(saida, grupo);
        else saida.push('Nenhum lançamento líquido.', '');
        saida.push('**Total: ' + valor(grupo.total) + '**', '');
      }
    }
  }
  return { total: somentePessoal ? relatorio.liquido : relatorio.total, markdown: saida.join('\n') };
}

export function gerarMarkdownPrevisao({ periodo, visao, total, secoes, nota }) {
  const saida = ['# Previsão · ' + texto(periodo), texto(visao), '', '**Total previsto: ' + moeda(total) + '**', ''];
  for (const secao of secoes) {
    saida.push('## ' + secao.titulo + ' · ' + moeda(secao.total), '');
    if (secao.linhas?.length) tabelaMarkdown(saida, secao);
    for (const grupo of secao.grupos ?? []) {
      saida.push('### ' + texto(grupo.nome) + ' · ' + moeda(grupo.total), '');
      tabelaMarkdown(saida, grupo);
    }
    if (!secao.linhas?.length && !secao.grupos?.length) saida.push(secao.vazio, '');
  }
  return saida.concat(nota, '').join('\n');
}
