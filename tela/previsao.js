import { ordemParcelas } from './markdown.js';

export function mesesSeguintes(mes) {
  const [ano, numero] = mes.split('-').map(Number);
  return [1, 2].map(intervalo => {
    const indice = numero - 1 + intervalo;
    return (ano + Math.floor(indice / 12)) + '-' + String(indice % 12 + 1).padStart(2, '0');
  });
}

const nomeNormalizado = nome => nome.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR');
const chave = (linha, tipo = linha.tipo) => {
  let nome = nomeNormalizado(linha.nome);
  if (tipo === 'parcela') {
    const sufixo = nome.match(/\s+-?(\d+)\/(\d+)$/);
    if (sufixo && sufixo.slice(1).map(Number).join('/') === linha.parcela) nome = nome.slice(0, sufixo.index);
  }
  return JSON.stringify([linha.cartao, nome]);
};

function parcela(linha) {
  const [numero, total] = linha.parcela.split('/').map(Number);
  return { numero, total };
}

export function montarPrevisao({ previstos, cartoes, originais, selecionadas, tipos, pessoal }) {
  const ids = new Set(cartoes.map(c => c.id));
  const partes = new Map();
  for (const linha of selecionadas) {
    if (!linha.destino) partes.set(linha.raiz, (partes.get(linha.raiz) ?? 0) + linha.valor);
  }
  const referencias = new Map();
  for (const linha of originais) {
    const tipo = tipos.get(linha.id) ?? linha.tipo;
    if (linha.valor <= 0 || !['parcela', 'recorrente'].includes(tipo)) continue;
    const id = chave(linha, tipo);
    if (!referencias.has(id)) referencias.set(id, []);
    referencias.get(id).push({ ...linha, tipo });
  }
  const linhas = [];
  for (const linha of previstos) {
    if (!ids.has(linha.cartao)) continue;
    if (linha.tipo === 'credito') {
      if (!pessoal) linhas.push({ ...linha, ultima: false });
      continue;
    }
    const { numero, total } = parcela(linha);
    const parcelado = linha.tipo === 'parcela';
    const candidatas = (referencias.get(chave(linha)) ?? []).filter(ref => {
      if (!parcelado) return ref.tipo === 'recorrente';
      const anterior = parcela(ref);
      return ref.tipo === 'parcela' && linha.dataCompra && ref.dataCompra === linha.dataCompra &&
        anterior.total === total && anterior.numero < numero;
    });
    if (!parcelado && !candidatas.length) continue;
    const origem = candidatas.length === 1 ? candidatas[0] : null;
    const valor = pessoal ? (origem ? Math.round(linha.valor * (partes.get(origem.id) ?? 0) / origem.valor) : 0) : linha.valor;
    if (valor > 0) linhas.push({ ...linha, valor, tipo: parcelado ? 'parcela' : 'recorrente', ultima: parcelado && numero === total });
  }
  return linhas.sort(ordemParcelas);
}
