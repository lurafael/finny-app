import { gerarMarkdown, gerarMarkdownPrevisao, moeda, montarRelatorio, dataCurta, ordemCartoes, ordenarLancamentos } from './markdown.js';
import { mesesSeguintes, montarPrevisao } from './previsao.js';

const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const PROPS = new Set(['checked', 'value', 'disabled', 'indeterminate']);

function h(tag, p = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(p || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k === 'style') for (const [sk, sv] of Object.entries(v)) e.style.setProperty(sk, sv);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2).toLowerCase(), v);
    else if (PROPS.has(k)) e[k] = v;
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  e.append(...kids.flat(Infinity).filter(x => x !== null && x !== undefined && x !== false));
  return e;
}

const P = {
  check: 'M5 12l5 5 9-10', chev: 'M6 9l6 6 6-6', fechar: 'M6 6l12 12 M18 6L6 18', mais: 'M12 5v14 M5 12h14',
  editar: 'M4 20h4L19 9l-4-4L4 16z M14 6l4 4', cadeado: 'M6 10V8a6 6 0 0 1 12 0v2 M5 10h14v10H5z',
  cartao: 'M3 6h18v12H3z M3 10h18 M7 15h4', banco: 'M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z M4 7v10c0 1.7 3.6 3 8 3s8-1.3 8-3V7 M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  atualizar: 'M20 11a8 8 0 0 0-14.9-3 M4 4v4h4 M4 13a8 8 0 0 0 14.9 3 M20 20v-4h-4', calendario: 'M4 6h16v14H4z M4 10h16 M8 3v4 M16 3v4',
  erro: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M15 9l-6 6 M9 9l6 6', info: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M12 11v5 M12 7.5v.5',
  alerta: 'M12 3l10 18H2z M12 10v4 M12 17.5v.5', erroC: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M12 7.5v5.5 M12 16.5v.5',
  busca: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14 M20 20l-4-4', filtro: 'M4 6h16 M7 12h10 M10 18h4',
  dividir: 'M21 15.9A10 10 0 1 1 8 2.8 M22 12A10 10 0 0 0 12 2v10z', voltar: 'M19 12H5 M11 6l-6 6 6 6', seguir: 'M5 12h14 M13 6l6 6-6 6',
  copiar: 'M9 9h11v11H9z M5 15H4V4h11v1',
  parcela: 'M12 3l9 5-9 5-9-5z M3 13l9 5 9-5', recorrente: 'M17 2l4 4-4 4 M3 11v-1a4 4 0 0 1 4-4h14 M7 22l-4-4 4-4 M21 13v1a4 4 0 0 1-4 4H3',
  compra: 'M6 7h12l1 13H5z M9 7a3 3 0 0 1 6 0', credito: 'M9 14L4 9l5-5 M4 9h11a5 5 0 0 1 0 10h-3',
  ajuste: 'M19 5L5 19 M5.5 7.5a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M14.5 16.5a2 2 0 1 0 4 0a2 2 0 1 0-4 0'
};
function ic(nome, cls = 'ic') {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', cls);
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', P[nome] || nome);
  s.append(p);
  return s;
}
const spin = () => h('span', { class: 'spin' });

const ROT = { parcela: 'Parcelados', recorrente: 'Recorrentes', compra: 'Gastos do mês', credito: 'Estornos e créditos', ajuste: 'Encargos e ajustes' };
const TAG = { recorrente: 'Recorrente', compra: 'Gasto do mês', credito: 'Crédito', ajuste: 'Encargo' };
const EDITAVEIS = ['compra', 'recorrente'];
const LIMITES_INICIAIS = { limiteFixos: '1.600,00', limiteCompras: '1.600,00' };
const SKINS = [
  { bg: 'linear-gradient(135deg,#E3CB91,#B38F45)', tx: '#1A1407', claro: true },
  { bg: 'linear-gradient(135deg,#2A2A2E,#0B0B0C)', tx: '#F4F4F6' },
  { bg: 'linear-gradient(135deg,#5A5A61,#2E2E33)', tx: '#F4F4F6' },
  { bg: 'linear-gradient(135deg,#3B3F4A,#1B1D23)', tx: '#F4F4F6' },
  { bg: 'linear-gradient(135deg,#F1EEE6,#CFC9BB)', tx: '#1A1A1A', claro: true }
];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const pad = n => String(n).padStart(2, '0');
const hoje = new Date();
const mesDe = d => d.getFullYear() + '-' + pad(d.getMonth() + 1);

const S = {
  fonte: 'pluggy', mes: mesDe(hoje), carregando: false, erro: '', avisoFechado: false, leitura: null,
  etapa: 1, grupos: [], gid: '', tentou: false, busca: '', filtro: '', todosCartoes: false, fechadas: new Set(),
  ed: null, rt: null, visaoResumo: 'geral', mesResumo: ''
};
const periodos = new Map();
const catalogoDestinos = new Map();
let seq = 1, anim = '', ultimaEtapa = 0, menuAberto = null, toastTimer = 0;

function novoGrupo(nome) {
  return { id: 'g' + seq++, nome, cartoes: new Set(), ...LIMITES_INICIAIS, intocado: true };
}
S.grupos.push(novoGrupo('Meus cartões'));
S.gid = S.grupos[0].id;

// ---------- dados ----------
const soma = ls => ls.reduce((t, l) => t + l.valor, 0);
const pct = (a, b) => b ? Math.round(Math.abs(a) / Math.abs(b) * 100) : 0;
const norm = t => String(t).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR').trim();
const mesTxt = m => { const [a, b] = String(m).split('-'); const n = MESES[Number(b) - 1]; return n ? n + ' de ' + a : m; };
const inicialMaiuscula = t => t.charAt(0).toLocaleUpperCase('pt-BR') + t.slice(1);
const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
function lerValor(txt) {
  const raw = String(txt || '').trim().replace(/^R\$\s*/, '');
  if (!raw) return { vazio: true, c: null };
  const t = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(raw) ? raw.replace(/\./g, '') : raw;
  if (!/^\d{1,10}([.,]\d{1,2})?$/.test(t)) return { vazio: false, c: null };
  return { vazio: false, c: Math.round(Number(t.replace(',', '.')) * 100) };
}
const grupo = () => S.grupos.find(g => g.id === S.gid) || S.grupos[0];
const nomeG = g => g.nome.trim() || 'Conjunto sem nome';
const cartoes = () => S.leitura?.cartoes ?? [];
const cartao = id => cartoes().find(c => c.id === id) || { id, nome: 'Cartão', final: '' };
const skin = id => SKINS[Math.max(0, cartoes().findIndex(c => c.id === id)) % SKINS.length];
const finalTxt = f => /^\d{4}$/.test(f) ? '•• ' + f : f;
const cartaoTxt = id => cartao(id).nome + ' · ' + cartao(id).final;
const cartoesDe = g => cartoes().filter(c => g.cartoes.has(c.id));
function periodo() { return S.leitura ? periodos.get(S.leitura.chave) : null; }
function fora(g = grupo()) {
  const p = periodo();
  if (!p) return new Set();
  if (!p.fora.has(g.id)) p.fora.set(g.id, new Set());
  return p.fora.get(g.id);
}
function alocacoes() {
  const p = periodo();
  if (!p) return [];
  return S.leitura.lancamentos.flatMap(l => {
    const tipoOriginal = l.tipo === 'investimento' ? 'compra' : l.tipo;
    const o = { ...l, tipo: p.tipos.get(l.id) ?? tipoOriginal, raiz: l.id, editavel: EDITAVEIS.includes(tipoOriginal) };
    const r = p.rateios.get(l.id);
    if (!r || !cartoes().some(c => c.id === r.destino)) return [o];
    const origem = { ...o, valorOriginal: l.valor };
    return [{ ...origem, valor: r.valor, editado: true }, { ...origem, id: l.id + '/restante', cartao: r.destino, valor: l.valor - r.valor, repasse: true }];
  });
}
const linhasDe = g => alocacoes().filter(l => g.cartoes.has(l.cartao));
const selDe = g => {
  const f = fora(g), destinos = periodo()?.destinos;
  return linhasDe(g).filter(l => !f.has(l.id)).map(l => ({ ...l, destino: destinos?.get(l.id) }));
};

// ---------- infraestrutura de tela ----------
function preservarFoco(fn) {
  const chave = document.activeElement?.dataset?.foco;
  fn();
  if (chave) document.querySelector('[data-foco="' + CSS.escape(chave) + '"]')?.focus({ preventScroll: true });
}
function anunciar(t) { $('avisos-vivos').textContent = t; }
function toast(texto) {
  clearTimeout(toastTimer);
  $('camadas').querySelector('.toast')?.remove();
  const t = h('div', { class: 'toast', role: 'status' }, h('span', { class: 'ok-dot' }, ic('check')), texto);
  $('camadas').append(t);
  toastTimer = setTimeout(() => { t.classList.add('saindo'); setTimeout(() => t.remove(), 200); }, 2600);
}
function sair(el, ms = 220) { if (!el) return; el.classList.add('saindo'); setTimeout(() => el.remove(), ms); }
const esperar = ms => new Promise(r => setTimeout(r, ms));

function fecharMenu(devolverFoco) {
  if (!menuAberto) return;
  const { btn, menu } = menuAberto;
  menu.remove();
  btn.setAttribute('aria-expanded', 'false');
  menuAberto = null;
  if (devolverFoco) btn.focus();
}
document.addEventListener('click', e => { if (menuAberto && !menuAberto.wrap.contains(e.target)) fecharMenu(false); });

function seletor({ rotulo, rotuloId, valor, opcoes, aoEscolher, buscarOpcoes, classe = '', icone, invalido, desabilitado, foco, vazio = 'Escolha' }) {
  const atual = opcoes.find(o => o.valor === valor);
  const btn = h('button', {
    type: 'button', class: 'selb', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-label': rotuloId ? null : rotulo,
    'aria-labelledby': rotuloId, 'aria-invalid': invalido ? 'true' : null, disabled: desabilitado, 'data-foco': foco
  }, icone ? ic(icone) : null, atual?.bg ? h('span', { class: 'mini', style: { background: atual.bg } }) : null,
  h('span', { class: 'v', text: atual ? atual.rotulo : vazio }), ic('chev', 'chev'));
  const wrap = h('div', { class: 'sel ' + classe }, btn);
  const opts = () => [...wrap.querySelectorAll('.opt')];
  const abrir = () => {
    fecharMenu(false);
    const lista = h('div', { class: 'lista-opcoes', role: 'listbox', 'aria-label': rotulo });
    const preencher = resultados => lista.replaceChildren(...resultados.map(o => h('button', {
        type: 'button', class: 'opt', role: 'option', 'aria-selected': String(o.valor === valor),
        onclick: e => { e.stopPropagation(); fecharMenu(true); if (o.valor !== valor) aoEscolher(o.valor); }
      }, o.bg ? h('span', { class: 'mini', style: { background: o.bg } }) : null, o.rotulo,
      o.extra ? h('span', { class: 'chip c-warn', text: o.extra }) : null, o.valor === valor ? ic('check', 'ck') : null)));
    const busca = buscarOpcoes ? h('input', { class: 'inp busca-opcoes', type: 'search', placeholder: 'Buscar ou criar',
      'aria-label': 'Buscar destino', maxlength: '60', autocomplete: 'off', oninput: e => preencher(buscarOpcoes(e.target.value)) }) : null;
    preencher(buscarOpcoes ? buscarOpcoes('') : opcoes);
    const menu = h('div', { class: 'menu' }, busca, lista);
    menu.addEventListener('keydown', e => {
      const lista = opts(), i = lista.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); lista[Math.min(lista.length - 1, i + 1)]?.focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); (i === 0 && busca ? busca : lista[Math.max(0, i - 1)])?.focus(); }
      else if (e.key === 'Enter' && e.target === busca) { e.preventDefault(); lista[0]?.click(); }
      else if (e.key === 'Home' && e.target !== busca) { e.preventDefault(); lista[0]?.focus(); }
      else if (e.key === 'End' && e.target !== busca) { e.preventDefault(); lista.at(-1)?.focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fecharMenu(true); }
      else if (e.key === 'Tab') fecharMenu(false);
    });
    wrap.append(menu);
    btn.setAttribute('aria-expanded', 'true');
    menuAberto = { btn, menu, wrap };
    (busca || menu.querySelector('[aria-selected=true]') || menu.querySelector('.opt'))?.focus({ preventScroll: true });
  };
  btn.addEventListener('click', e => { e.stopPropagation(); menuAberto?.btn === btn ? fecharMenu(false) : abrir(); });
  btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); abrir(); } });
  return wrap;
}

function seletorResponsavel({ valor, rotulo, foco, classe, vazio = 'Escolha um responsável', aoEscolher }) {
  const opcoes = () => [{ valor: '', rotulo: 'Você' },
    ...[...catalogoDestinos.values()].sort((a, b) => a.localeCompare(b, 'pt-BR')).map(nome => ({ valor: nome, rotulo: nome }))];
  return seletor({
    rotulo, valor, classe, foco, opcoes: opcoes(), vazio,
    buscarOpcoes: busca => {
      const nome = busca.trim().replace(/\s+/g, ' '), chave = norm(nome);
      const resultados = opcoes().filter(o => norm(o.rotulo).includes(chave));
      if (chave && chave !== 'voce' && !catalogoDestinos.has(chave)) resultados.push({ valor: nome, rotulo: '+ Criar “' + nome + '”' });
      return resultados;
    },
    aoEscolher
  });
}

function salvarDestino(p, linhas, nome) {
  if (!nome) {
    linhas.forEach(linha => p.destinos.delete(linha.id));
    return;
  }
  const chave = norm(nome);
  if (!catalogoDestinos.has(chave)) catalogoDestinos.set(chave, nome);
  const destino = catalogoDestinos.get(chave);
  linhas.forEach(linha => p.destinos.set(linha.id, destino));
}

function seletorDestino(linha, p) {
  return seletorResponsavel({
    rotulo: 'Destino de ' + linha.nome + ' · ' + moeda(linha.valor), valor: p.destinos.get(linha.id) || '',
    classe: 'destino-sel', foco: 'destino-' + linha.id,
    aoEscolher: nome => {
      salvarDestino(p, [linha], nome);
      atualizarSecoes();
    }
  });
}
function caixa({ marcado, misto, rotulo, aoMudar, foco }) {
  const c = h('input', { class: 'cb' + (anim === foco ? ' anim' : ''), type: 'checkbox', checked: marcado, indeterminate: misto, 'aria-label': rotulo, 'data-foco': foco });
  c.addEventListener('change', () => { anim = foco; aoMudar(c.checked); });
  return c;
}
const alerta = (tipo, icone, ...kids) => h('div', { class: 'alert a-' + tipo, role: tipo === 'err' || tipo === 'warn' ? 'alert' : null }, ic(icone), ...kids);
const msg = (tipo, texto) => texto ? h('p', { class: 'msg ' + tipo, role: tipo === 'err' ? 'alert' : null }, ic(tipo === 'err' ? 'erroC' : 'alerta'), texto) : null;

// ---------- topo e rodapé ----------
const ETAPAS = [['Conjunto', 'Escolha o conjunto'], ['Revisão', 'Revise os lançamentos'], ['Resumo', 'Resumo pronto']];
let refsTopo;
function montarTopo() {
  const passos = ETAPAS.map(([rotulo], i) => {
    const n = h('span', { class: 'n' });
    const b = h('button', { type: 'button', class: 'stp', onclick: () => ir(i + 1) }, n, rotulo);
    return { b, n };
  });
  const conns = [0, 1].map(() => h('div'));
  $('topo').replaceChildren(h('div', { class: 'wrap' },
    h('span', { class: 'row' }, h('span', { class: 'logo' }, ic('cartao')), h('span', { class: 'dsp', style: { 'font-size': '21px', 'font-weight': '700' }, text: 'Finny' })),
    h('nav', { class: 'steps', 'aria-label': 'Etapas', style: { 'justify-self': 'center', width: '100%', 'max-width': '560px' } },
      passos[0].b, h('span', { class: 'conn' }, conns[0]), passos[1].b, h('span', { class: 'conn' }, conns[1]), passos[2].b),
    h('span', { class: 'chip', style: { 'justify-self': 'end', background: '#FFFFFF', color: '#4A4A50' } }, ic('cadeado'), 'Nada fica salvo')));
  refsTopo = { passos, conns };
}
function atualizarTopo() {
  refsTopo.passos.forEach(({ b, n }, i) => {
    const feito = S.etapa > i + 1, atual = S.etapa === i + 1;
    b.classList.toggle('done', feito);
    if (atual) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    n.replaceChildren(feito ? ic('check') : String(i + 1));
  });
  refsTopo.conns.forEach((c, i) => c.style.setProperty('width', S.etapa > i + 1 ? '100%' : '0%'));
}
function renderRodape() {
  const previsao = S.etapa === 3 && S.mesResumo;
  $('rodape').classList.toggle('rodape-previsao', Boolean(previsao));
  const btnSeguir = (txt, n) => h('button', { type: 'button', class: 'btn gold', style: { 'min-width': '200px' }, onclick: () => ir(n) }, txt, ic('seguir'));
  $('rodape').replaceChildren(h('div', { class: 'wrap row', style: { height: '76px', gap: '16px' } },
    h('span', { class: 'col', style: { gap: '2px' } },
      h('span', { class: 'mut tn', style: { 'font-size': '12px' }, text: previsao ? 'Previsão · ' + inicialMaiuscula(mesTxt(previsao)) : 'Passo ' + S.etapa + ' de 3' }),
      h('span', { style: { 'font-weight': '600' }, text: previsao ? 'Valores podem mudar no fechamento' : ETAPAS[S.etapa - 1][1] })),
    h('span', { class: 'grow' }),
    S.etapa > 1 ? h('button', { type: 'button', class: 'btn ghost', onclick: () => ir(S.etapa - 1) }, ic('voltar'), 'Voltar') : null,
    S.etapa === 1 ? btnSeguir('Revisar lançamentos', 2) : S.etapa === 2 ? btnSeguir('Ver resumo', 3)
      : h('button', { type: 'button', class: 'btn line', onclick: () => ir(1) }, 'Outro conjunto')));
}
function bloqueio() {
  const g = grupo();
  if (S.carregando) return 'Aguarde as faturas terminarem de carregar.';
  if (!S.leitura) return 'Puxe as faturas antes de revisar.';
  if (!cartoesDe(g).length) return '“' + nomeG(g) + '” não tem cartões desta fatura. Edite o conjunto e escolha ao menos um.';
  return '';
}
function ir(n) {
  fecharMenu(false);
  if (n > 1 && bloqueio()) { S.tentou = true; S.etapa = 1; render(); return; }
  S.tentou = false;
  if (n === 3 && S.etapa !== 3) S.mesResumo = '';
  S.etapa = n;
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---------- render ----------
function render() {
  const nova = S.etapa !== ultimaEtapa;
  ultimaEtapa = S.etapa;
  atualizarTopo();
  renderRodape();
  const corpo = S.etapa === 1 ? etapa1() : S.etapa === 2 ? etapa2() : etapa3();
  if (nova) corpo.classList.add('enter');
  preservarFoco(() => $('conteudo').replaceChildren(h('div', { class: 'wrap' }, corpo)));
  if (nova) $('conteudo').focus({ preventScroll: true });
  anim = '';
}

function cabeca(titulo, sub, direita) {
  return h('div', { class: 'row', style: { 'justify-content': 'space-between', 'align-items': 'flex-end', gap: '24px' } },
    h('div', {}, h('h1', { class: 'h1', text: titulo }), h('p', { class: 'sub', text: sub })), direita || null);
}

// etapa 1
function etapa1() {
  const meses = [];
  for (let i = -9; i <= 2; i++) meses.push(mesDe(new Date(hoje.getFullYear(), hoje.getMonth() + i, 1)));
  const barra = h('div', { class: 'card toolbar' },
    h('span', { class: 'dbtile' }, ic('banco')),
    h('div', { class: 'fld', style: { width: '220px' } }, h('span', { class: 'lab', id: 'lb-fonte', text: 'Fonte' }),
      seletor({ rotulo: 'Fonte', rotuloId: 'lb-fonte', valor: S.fonte, foco: 'fonte', opcoes: [{ valor: 'pluggy', rotulo: 'Pluggy' }, { valor: 'demo', rotulo: 'Demonstração' }], aoEscolher: v => { S.fonte = v; S.erro = ''; render(); } })),
    h('div', { class: 'fld', style: { width: '240px' } }, h('span', { class: 'lab', id: 'lb-mes', text: 'Vencimento' }),
      seletor({ rotulo: 'Vencimento', rotuloId: 'lb-mes', valor: S.mes, foco: 'mes', icone: 'calendario', opcoes: meses.map(m => ({ valor: m, rotulo: mesTxt(m) })), aoEscolher: v => { S.mes = v; render(); } })),
    h('span', { class: 'grow' }),
    h('button', { type: 'button', class: 'btn dark', style: { 'min-width': '168px' }, 'aria-busy': String(S.carregando), 'data-foco': 'puxar', onclick: carregar },
      S.carregando ? [spin(), 'Puxando faturas…'] : [ic('atualizar'), S.leitura ? 'Puxar de novo' : 'Puxar faturas']));

  const alertas = [];
  if (S.erro) alertas.push(alerta('err', 'erro', h('span', { class: 'grow' }, h('b', { style: { 'font-weight': '600' }, text: 'Não deu para puxar as faturas. ' }), S.erro),
    S.fonte === 'pluggy' ? h('button', { type: 'button', class: 'btn line sm', onclick: () => { S.fonte = 'demo'; S.erro = ''; carregar(); } }, 'Usar demonstração') : null));
  else if (S.leitura?.avisos.length && !S.avisoFechado && !S.carregando) alertas.push(alerta('info', 'info',
    h('span', { class: 'grow' }, S.leitura.avisos.join(' ')), h('button', { type: 'button', class: 'btn ghost sm', onclick: () => { S.avisoFechado = true; render(); } }, 'Entendi')));
  if (S.leitura && !S.carregando && !S.erro) alertas.unshift(h('p', { class: 'mut', style: { margin: '-8px 0 0', 'font-size': '13px' }, text: (S.leitura.fonte === 'demo' ? 'Dados fictícios' : 'Dados da Pluggy') + ' · vencimento ' + mesTxt(S.leitura.mes) }));

  const grade = h('div', { class: 'grid3' });
  if (S.carregando) for (const w of [55, 48]) grade.append(h('div', { class: 'card col', style: { padding: '20px', gap: '18px', 'min-height': '232px' } },
    h('span', { class: 'sk', style: { height: '16px', width: w + '%' } }), h('span', { class: 'row', style: { gap: '8px' } }, h('span', { class: 'sk', style: { width: '56px', height: '36px' } }), h('span', { class: 'sk', style: { width: '56px', height: '36px' } })),
    h('span', { class: 'sk', style: { height: '28px', width: '45%', 'margin-top': 'auto' } }), h('span', { class: 'sk', style: { height: '12px', width: '70%' } })));
  else for (const g of S.grupos) grade.append(cartaoGrupo(g));
  grade.append(h('button', { type: 'button', class: 'addcard', onclick: () => abrirEd(null) },
    h('span', { class: 'plus' }, ic('mais')), 'Novo conjunto', h('span', { class: 'mut', style: { 'font-size': '13px', 'font-weight': '400' }, text: 'Para quem divide a fatura com você' })));

  const b = S.tentou ? bloqueio() : '';
  return h('section', { class: 'col', style: { gap: '24px' } },
    cabeca('Escolha o conjunto', 'Cada conjunto vira um resumo. Use “Editar” para trocar cartões e limites.'),
    barra, ...alertas, grade,
    b ? alerta('warn', 'alerta', h('span', { class: 'grow', text: b }), S.leitura ? h('button', { type: 'button', class: 'btn line sm', onclick: () => abrirEd(grupo()) }, 'Editar conjunto') : null) : null);
}
function cartaoGrupo(g) {
  const ativo = g.id === S.gid, cs = cartoesDe(g), ls = linhasDe(g), sel = selDe(g);
  const lf = lerValor(g.limiteFixos), lc = lerValor(g.limiteCompras);
  const lim = [lf.c !== null ? moeda(lf.c) + ' fixos' : '', lc.c !== null ? moeda(lc.c) + ' gastos' : ''].filter(Boolean);
  const radio = h('input', { class: 'radio', type: 'radio', name: 'conjunto', checked: ativo, 'data-foco': 'radio-' + g.id, 'aria-label': nomeG(g) });
  radio.addEventListener('change', () => { S.gid = g.id; S.tentou = false; render(); });
  let status;
  if (!S.leitura) status = h('span', { class: 'mut', style: { 'font-size': '13px' }, text: 'Puxe as faturas para ver o total' });
  else if (!cs.length) status = h('span', { class: 'chip c-warn', style: { 'align-self': 'flex-start' } }, ic('alerta'), 'Nenhum cartão desta fatura');
  else status = h('span', { class: 'mut tn', style: { 'font-size': '13px' }, text: sel.length + ' de ' + plural(ls.length, 'lançamento', 'lançamentos') });
  return h('label', { class: 'gcard' + (ativo ? ' ativo' : '') },
    h('span', { class: 'row' }, radio, h('span', { class: 'dsp grow', style: { 'font-size': '18px', 'font-weight': '600' }, text: nomeG(g) }),
      h('button', { type: 'button', class: 'btn line sm', 'data-foco': 'ed-' + g.id, onclick: e => { e.preventDefault(); abrirEd(g); } }, ic('editar'), 'Editar')),
    h('span', { class: 'row' }, h('span', { class: 'pilha', style: { width: (58 + Math.max(0, Math.min(cs.length, 4) - 1) * 18) + 'px' } },
      cs.slice(0, 4).map((c, i) => h('span', { style: { left: i * 18 + 'px', background: skin(c.id).bg } }))),
    h('span', { class: 'mut', style: { 'font-size': '13px' }, text: S.leitura ? plural(cs.length, 'cartão', 'cartões') : '' })),
    h('span', { class: 'col', style: { gap: '4px', 'margin-top': 'auto' } }, h('span', { class: 'dsp tn valor-g', text: S.leitura ? moeda(soma(sel)) : '—' }), status),
    h('span', { class: 'rodape tn', text: lim.length ? 'Limites: ' + lim.join(' · ') : 'Sem limites definidos' }));
}

// etapa 2
function etapa2() {
  const g = grupo(), ls = S.todosCartoes ? alocacoes() : linhasDe(g), f = fora(g), sel = ls.filter(l => !f.has(l.id));
  const cs = S.todosCartoes ? cartoes() : cartoesDe(g);
  const totalEl = h('div', { style: { 'text-align': 'right' } }, h('span', { class: 'mut', style: { 'font-size': '13px' }, text: S.todosCartoes ? 'Total de todos os cartões' : 'Total do conjunto' }),
    h('p', { class: 'dsp tn tot', text: moeda(soma(sel)) }), h('span', { class: 'mut tn', style: { 'font-size': '13px' }, text: sel.length + ' de ' + plural(ls.length, 'lançamento', 'lançamentos') }));
  const busca = h('input', { class: 'inp', type: 'search', value: S.busca, placeholder: 'Buscar lançamento', 'aria-label': 'Buscar lançamento', style: { 'padding-left': '42px' } });
  busca.addEventListener('input', () => { S.busca = busca.value; atualizarSecoes(); });
  const filtros = [{ valor: '', rotulo: 'Todos os tipos' }].concat(Object.entries(ROT).map(([valor, rotulo]) => ({ valor, rotulo })));
  const todos = caixa({ marcado: ls.length > 0 && sel.length === ls.length, misto: sel.length > 0 && sel.length < ls.length, rotulo: 'Marcar tudo', foco: 'todos',
    aoMudar: () => {
      const desmarcar = sel.length === ls.length;
      ls.forEach(l => desmarcar ? f.add(l.id) : f.delete(l.id));
      render();
    } });
  const secoes = h('div', { class: 'col', id: 'secoes', style: { gap: '20px' } }, secoesCartao());
  return h('section', { class: 'col', style: { gap: '20px' } },
    cabeca('Revise os lançamentos', (S.todosCartoes ? 'Todos os cartões' : nomeG(g)) + ' · ' + plural(cs.length, 'cartão', 'cartões') + ' · vencimento ' + mesTxt(S.leitura.mes), totalEl),
    h('div', { class: 'row revisao-escopo' },
      h('div', { class: 'revisao-escopo-opcoes', role: 'group', 'aria-label': 'Cartões na revisão' },
        [false, true].map(todos => h('button', { type: 'button', class: 'btn line sm', 'aria-pressed': String(S.todosCartoes === todos),
          'data-foco': todos ? 'escopo-todos' : 'escopo-conjunto',
          onclick: () => { S.todosCartoes = todos; render(); } }, todos ? 'Todos' : 'Do conjunto'))),
      S.todosCartoes && cs.length !== cartoesDe(g).length
        ? h('span', { class: 'mut', text: 'O resumo usa os cartões de “' + nomeG(g) + '”.' }) : null),
    h('div', { class: 'row', style: { 'flex-wrap': 'wrap', position: 'relative', 'z-index': '6' } },
      h('div', { style: { position: 'relative', width: '320px' } }, ic('busca', 'ic bandeira'), busca),
      seletor({ rotulo: 'Filtrar por tipo', valor: S.filtro, opcoes: filtros, icone: 'filtro', classe: '', foco: 'filtro', aoEscolher: v => { S.filtro = v; render(); } }),
      h('label', { class: 'row', style: { 'margin-left': 'auto', gap: '10px', 'font-size': '14px', 'font-weight': '500', cursor: 'pointer' } }, todos, 'Marcar tudo')),
    secoes);
}
function atualizarSecoes() { preservarFoco(() => $('secoes')?.replaceChildren(...secoesCartao())); }
function secoesCartao() {
  const g = grupo(), p = periodo(), f = fora(g), q = norm(S.busca);
  const todas = S.todosCartoes ? alocacoes() : linhasDe(g);
  const aparece = l => (!S.filtro || l.tipo === S.filtro) && norm(l.nome + ' ' + cartaoTxt(l.cartao)).includes(q);
  function secao({ id, nome, final }) {
    const daqui = todas.filter(l => l.cartao === id);
    const visiveis = ordenarLancamentos(daqui.filter(aparece));
    if (!visiveis.length) {
      if (daqui.length || S.filtro || !norm(cartaoTxt(id)).includes(q)) return null;
      return h('section', { class: 'cardsec cartao-sem-lancamentos' },
        h('strong', { text: nome + ' ' + finalTxt(final) }),
        h('span', { class: 'mut', text: 'Sem lançamentos recebidos para este vencimento' }));
    }
    const destinos = new Set(daqui.map(l => p.destinos.get(l.id) || ''));
    const selC = daqui.filter(l => !f.has(l.id)), aberta = !S.fechadas.has(id), pend = daqui.filter(l => l.pendente).length;
    const marcar = caixa({ marcado: selC.length === daqui.length, misto: selC.length > 0 && selC.length < daqui.length, rotulo: 'Marcar todos: ' + cartaoTxt(id), foco: 'sec-' + id,
      aoMudar: () => { if (selC.length === daqui.length) daqui.forEach(l => f.add(l.id)); else daqui.forEach(l => f.delete(l.id)); render(); } });
    const sk = skin(id);
    return h('section', { class: 'cardsec' },
      h('div', { class: 'sechead' }, marcar,
        h('button', { type: 'button', class: 'secbtn', 'aria-expanded': String(aberta), 'data-foco': 'secb-' + id, onclick: () => { aberta ? S.fechadas.add(id) : S.fechadas.delete(id); atualizarSecoes(); } },
          h('span', { class: 'secmini' + (sk.claro ? ' claro' : ''), style: { background: sk.bg } }, h('span')),
          h('span', { class: 'col', style: { gap: '2px', 'text-align': 'left' } },
            h('span', { style: { 'font-weight': '600', 'font-size': '16px' } }, nome + ' ', h('span', { class: 'tn mut', style: { 'font-weight': '500' }, text: finalTxt(final) })),
            h('span', { class: 'mut tn', style: { 'font-size': '13px' }, text: selC.length + ' de ' + plural(daqui.length, 'lançamento', 'lançamentos') })),
          pend ? h('span', { class: 'chip c-warn pendencia-secao', text: plural(pend, 'pendente', 'pendentes') }) : null,
          h('span', { class: 'grow' }),
          h('span', { class: 'col', style: { 'align-items': 'flex-end', gap: '2px' } }, h('span', { class: 'mut', style: { 'font-size': '12px' }, text: 'Subtotal' }), h('span', { class: 'dsp tn', style: { 'font-size': '20px', 'font-weight': '600' }, text: moeda(soma(selC)) })),
          ic('chev', 'chev')),
        h('div', { class: 'responsavel-cabecalho' }, h('span', { class: 'mut', text: 'Responsável' }),
          seletorResponsavel({
            rotulo: 'Responsável do cartão ' + cartaoTxt(id), foco: 'responsavel-' + id, classe: 'responsavel-sel',
            valor: destinos.size === 1 ? destinos.values().next().value : null, vazio: 'Destinos mistos',
            aoEscolher: destino => {
              salvarDestino(p, daqui, destino);
              atualizarSecoes();
              toast(plural(daqui.length, 'lançamento atribuído', 'lançamentos atribuídos') + ' · ' + (destino || 'Você'));
            }
          }))),
      aberta ? tabela(visiveis, f) : null);
  }
  const out = (S.todosCartoes ? cartoes() : cartoesDe(g)).map(secao).filter(Boolean);
  if (!out.length) out.push(h('div', { class: 'card vazio' }, h('span', { class: 'tile' }, ic('busca')), h('span', { style: { 'font-weight': '600' }, text: 'Nada encontrado' }),
    h('button', { type: 'button', class: 'btn line sm', onclick: () => { S.busca = ''; S.filtro = ''; render(); } }, 'Limpar filtros')));
  return out;
}

function tabela(linhas, f) {
  const p = periodo();
  const th = (txt, w, dir, vis) => h('th', { scope: 'col', style: { width: w, 'text-align': dir ? 'right' : null } }, vis ? h('span', { class: 'vis', text: txt }) : txt);
  return h('table', { class: 'tb tbsec' },
    h('thead', {}, h('tr', {}, th('Lançamento', '40%'), th('Valor', '15%', true), th('Tipo', '18%'),
      th('Destino', '20%'), th('Ações', '7%', false, true))),
    h('tbody', {}, linhas.map(l => {
      const inc = !f.has(l.id);
      const tipo = l.editavel
        ? seletor({ rotulo: 'Tipo de ' + l.nome, valor: l.tipo, classe: 'tipo-sel', foco: 'tipo-' + l.id, opcoes: EDITAVEIS.map(v => ({ valor: v, rotulo: TAG[v] })),
          aoEscolher: v => { p.tipos.set(l.raiz, v); render(); toast('Tipo alterado para ' + TAG[v]); } })
        : h('span', { class: 'chip', text: l.tipo === 'parcela' ? 'Parcela ' + l.parcela
          : l.estorno ? 'Estorno' + (l.parcela ? ' ' + l.parcela : '') : TAG[l.tipo] });
      const parcela = l.tipo === 'parcela';
      const data = parcela && l.dataCompra ? 'Compra ' + dataCurta(l.dataCompra, true) :
        l.data ? (parcela ? 'Lançamento ' : '') + dataCurta(l.data, parcela) : '';
      return h('tr', { class: inc ? '' : 'fora' },
        h('td', {}, h('div', { class: 'row lancamento-celula' },
          caixa({ marcado: inc, rotulo: 'Incluir ' + l.nome + ' de ' + moeda(l.valor), foco: 'cb-' + l.id, aoMudar: v => { v ? f.delete(l.id) : f.add(l.id); render(); } }),
          h('span', { class: 'col grow', style: { gap: '3px' } },
            h('strong', { class: 'lancamento-nome', text: l.nome }),
            h('span', { class: 'row lancamento-meta' },
              data ? h('span', { class: 'mut tn', text: data }) : null,
              l.pendente ? h('span', { class: 'chip c-warn', text: 'Pendente' }) : null,
              l.editado || l.repasse ? h('span', { class: 'chip c-gold', text: l.editado ? 'Dividido' : 'Recebido' }) : null)))),
        h('td', { class: 'tn num' + (l.valor < 0 ? ' neg' : ''), text: moeda(l.valor) }),
        h('td', {}, tipo),
        h('td', {}, seletorDestino(l, p)),
        h('td', { style: { 'text-align': 'right' } }, h('button', {
          type: 'button', class: 'btn ghost ib', 'data-tip': 'Dividir valor', 'data-foco': 'div-' + l.id,
          'aria-label': (l.editado || l.repasse ? 'Editar divisão de ' : 'Dividir ') + l.nome, disabled: !l.valor && !l.editado,
          onclick: () => abrirRt(l.raiz)
        }, ic('dividir'))));
    })));
}

// etapa 3
function abasResumo(abas, indice, chave, rotulo, selecionar) {
  const abrir = i => {
    selecionar(abas[i].id);
    render();
    $('resumo-' + chave + '-' + i).focus({ preventScroll: true });
  };
  return h('div', { class: 'resumo-filtro resumo-filtro-' + chave },
    h('span', { id: 'resumo-rotulo-' + chave, class: 'resumo-filtro-label', text: rotulo }),
    h('div', { class: 'resumo-abas', role: 'tablist', 'aria-labelledby': 'resumo-rotulo-' + chave },
      abas.map((item, i) => h('button', {
        id: 'resumo-' + chave + '-' + i, type: 'button', role: 'tab', class: 'btn line',
        'aria-selected': String(i === indice), 'aria-controls': 'resumo-painel', tabindex: i === indice ? 0 : -1,
        text: item.nome, onclick: () => abrir(i),
        onkeydown: e => {
          const proxima = { ArrowLeft: (i + abas.length - 1) % abas.length, ArrowRight: (i + 1) % abas.length, Home: 0, End: abas.length - 1 }[e.key];
          if (proxima === undefined) return;
          e.preventDefault();
          abrir(proxima);
        }
      }))));
}

function etapa3() {
  const g = grupo(), selecionadas = selDe(g);
  const escolhidos = cartoesDe(g);
  const dados = { mes: S.leitura.mes, fonte: S.leitura.fonte, cartoes: escolhidos, linhas: selecionadas,
    totalFaturas: S.leitura.lancamentos.every(l => g.cartoes.has(l.cartao)) ? S.leitura.totalFaturas : null };
  const mesPrevisao = S.mesResumo;
  const relatorio = mesPrevisao ? null : montarRelatorio(dados);
  const abas = [{ id: 'geral', nome: 'Geral' }, { id: 'pessoal', nome: 'Você' },
    ...(relatorio?.porDestino ?? []).map(d => ({ id: 'destino:' + d.nome, nome: d.nome, destino: d }))];
  const indice = Math.max(0, abas.findIndex(aba => aba.id === (mesPrevisao ? S.visaoPrevisao : S.visaoResumo)));
  const aba = abas[indice], visao = aba.destino, somentePessoal = aba.id === 'pessoal';
  const meses = [{ id: '', nome: 'Mês atual' }, ...mesesSeguintes(dados.mes)
    .map(m => ({ id: m, nome: inicialMaiuscula(MESES[Number(m.slice(5)) - 1]) }))];
  const indiceMes = meses.findIndex(m => m.id === mesPrevisao);
  const navegacao = h('div', { class: 'resumo-navegacao' },
    abasResumo(meses, indiceMes, 'mes', 'Vencimento', id => {
      if (!S.mesResumo && id) S.visaoPrevisao = S.visaoResumo === 'pessoal' ? 'pessoal' : 'geral';
      S.mesResumo = id;
    }),
    abasResumo(abas, indice, 'visao', 'Responsável', id => {
      if (mesPrevisao) S.visaoPrevisao = id;
      else S.visaoResumo = id;
    }));
  const painel = (...conteudo) => h('div', { class: 'col resumo-relatorio', id: 'resumo-painel', role: 'tabpanel',
    'aria-labelledby': 'resumo-mes-' + indiceMes + ' resumo-visao-' + indice }, conteudo);
  const envoltorio = (...conteudo) => h('section', { class: 'col resumo-relatorio' }, navegacao, painel(...conteudo));
  if (mesPrevisao) return envoltorio(previsaoResumo(g, mesPrevisao, aba, escolhidos, selecionadas));
  const branco = { background: 'rgba(255,255,255,.1)', color: '#FFFFFF' };
  if (visao) {
    return envoltorio(
      h('div', { class: 'hero resumo-destino-topo' },
        h('div', { class: 'col grow' },
          h('p', { class: 'resumo-destino-periodo', text: relatorio.periodo }),
          h('h1', { class: 'dsp', text: visao.nome }),
          h('span', { class: 'resumo-destino-contagem', text: plural(visao.grupos.length, 'cartão', 'cartões') + ' · ' + plural(visao.linhas.length, 'lançamento', 'lançamentos') })),
        h('div', { class: 'col resumo-destino-total' },
          h('span', { class: 'resumo-destino-periodo', text: 'Total geral' }),
          h('strong', { class: 'dsp tn', text: moeda(visao.total) }),
          botaoCopiar(visao.linhas.length, () => gerarMarkdown(dados, { destino: visao.nome }).markdown),
          h('span', { id: 'copia-erro', role: 'status' }))),
      visao.grupos.map(cartao => h('section', { class: 'card resumo-secao resumo-destino-cartao' },
        h('div', { class: 'row resumo-titulo' },
          h('h2', { class: 'dsp grow', text: cartao.nome }),
          h('span', { class: 'col resumo-destino-subtotal' },
            h('span', { class: 'mut', text: 'Subtotal do cartão' }),
            h('strong', { class: 'tn', text: moeda(cartao.total) }))),
        resumoTabela(cartao))));
  }
  const { liquido: total, fixos: fix, compras: gas } = relatorio;
  const pessoal = selecionadas.filter(l => !l.destino);
  const pend = pessoal.filter(l => l.pendente);
  const hero = h('div', { class: 'hero' },
    h('div', { class: 'col grow', style: { gap: '10px', position: 'relative', 'z-index': '1' } },
      h('span', { style: { 'font-size': '14px', color: 'rgba(255,255,255,.66)' }, text: nomeG(g) + ' · vencimento ' + mesTxt(S.leitura.mes) + (S.leitura.fonte === 'demo' ? ' · dados fictícios' : '') }),
      h('span', { style: { 'font-weight': '600' }, text: 'Seu líquido após ajustes' }),
      h('span', { class: 'dsp tn', style: { 'font-size': '60px', 'font-weight': '600', 'line-height': '1' }, text: moeda(total) }),
      h('span', { class: 'row', style: { gap: '8px', 'margin-top': '6px', 'flex-wrap': 'wrap' } },
        h('span', { class: 'chip', style: branco, text: plural(pessoal.length, 'lançamento seu', 'lançamentos seus') }),
        pend.length ? h('span', { class: 'chip', style: { background: 'rgba(208,138,30,.22)', color: '#F5C77E' } }, h('span', { class: 'dot', style: { background: '#F0A93A' } }), plural(pend.length, 'pendente', 'pendentes') + ' · ' + moeda(soma(pend))) : null)),
    h('div', { class: 'col', style: { 'align-items': 'flex-end', gap: '10px', position: 'relative', 'z-index': '1' } }, botaoCopiar(dados.linhas.length, () => gerarMarkdown(dados, { somentePessoal }).markdown), h('span', { id: 'copia-erro', style: { 'max-width': '260px', 'text-align': 'right' } })));
  return envoltorio(hero,
    h('div', { class: 'grid2' }, cartaoLimite(g, 'Parcelados e recorrentes', fix, g.limiteFixos), cartaoLimite(g, 'Compras do mês', gas, g.limiteCompras)),
    relatorio.secoes.filter(s => !s.somenteMarkdown && (!somentePessoal || !s.somenteGeral)).map(resumoSecao));
}

function cartaoLimite(g, rotulo, usado, txt) {
    const L = lerValor(txt);
    if (L.c === null) return h('div', { class: 'card lim-card' },
      h('span', { class: 'row', style: { 'justify-content': 'space-between' } }, h('span', { style: { 'font-weight': '600' }, text: rotulo }), h('span', { class: 'chip', text: 'Sem limite' })),
      h('span', { class: 'col', style: { gap: '2px' } }, h('span', { class: 'dsp tn', style: { 'font-size': '30px', 'font-weight': '600', 'line-height': '1.1' }, text: moeda(usado) }),
        h('span', { class: 'mut', style: { 'font-size': '13px' } }, 'Defina um limite em ', h('button', { type: 'button', class: 'btn ghost sm', style: { height: '24px', padding: '0 6px' }, onclick: () => abrirEd(g) }, 'Editar conjunto'))));
    const p = L.c ? Math.round(usado / L.c * 100) : 100, acima = usado > L.c, perto = !acima && p >= 85;
    const cor = acima ? '#C4352B' : perto ? '#D08A1E' : '#2F7D4F';
    return h('div', { class: 'card lim-card' },
      h('span', { class: 'row', style: { 'justify-content': 'space-between' } }, h('span', { style: { 'font-weight': '600' }, text: rotulo }),
        h('span', { class: 'chip ' + (acima ? 'c-err' : perto ? 'c-warn' : 'c-ok'), text: acima ? 'Estourou' : perto ? 'Quase no limite' : 'No limite' })),
      h('span', { class: 'row', style: { 'justify-content': 'space-between', 'align-items': 'flex-end', gap: '16px' } },
        h('span', { class: 'col', style: { gap: '2px' } }, h('span', { class: 'dsp tn', style: { 'font-size': '30px', 'font-weight': '600', 'line-height': '1.1' }, text: moeda(usado) }), h('span', { class: 'mut tn', style: { 'font-size': '13px' }, text: 'Limite ' + moeda(L.c) })),
        h('span', { class: 'col', style: { 'align-items': 'flex-end', gap: '2px' } }, h('span', { class: 'dsp tn', style: { 'font-size': '20px', 'font-weight': '600', color: cor, 'line-height': '1.1' }, text: moeda(Math.abs(L.c - usado)) }), h('span', { class: 'mut', style: { 'font-size': '13px' }, text: acima ? 'acima' : 'disponível' }))),
      h('div', { class: 'bar', role: 'meter', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.min(p, 100)), 'aria-label': rotulo + ': ' + p + '% do limite' }, h('div', { style: { width: Math.min(p, 100) + '%', background: cor } })));
}

function previsaoResumo(g, mes, aba, escolhidos, selecionadas) {
  const pessoal = aba.id === 'pessoal';
  const linhas = montarPrevisao({ previstos: S.leitura.previsoes?.[mes] ?? [], cartoes: escolhidos,
    originais: S.leitura.lancamentos, selecionadas, tipos: periodo().tipos, pessoal });
  const ultimas = linhas.filter(l => l.ultima);
  const creditos = linhas.filter(l => l.tipo === 'credito');
  const fixos = linhas.filter(l => l.tipo !== 'credito');
  const total = soma(linhas), totalFixos = soma(fixos), totalUltimas = soma(ultimas);
  const descricao = l => l.nome + (l.parcela ? ' (' + l.parcela + ')' : '');
  const porCartao = Map.groupBy(fixos, l => l.cartao);
  const grupos = escolhidos.filter(c => porCartao.has(c.id)).map(c => {
    const itens = porCartao.get(c.id);
    return {
      nome: c.nome + ' · ' + (/^\d{4}$/.test(c.final) ? 'final ' + c.final : c.final),
      total: soma(itens), cabecalho: ['Categoria', 'Valor'],
      linhas: [
        ['Parcelados', moeda(soma(itens.filter(l => l.tipo === 'parcela')))],
        ['Recorrentes previstos', moeda(soma(itens.filter(l => l.tipo === 'recorrente')))]
      ]
    };
  });
  const secoes = [
    { titulo: 'Últimas parcelas', total: totalUltimas, cabecalho: ['Lançamento', 'Valor', 'Cartão'],
      linhas: ultimas.map(l => [descricao(l), moeda(l.valor), cartaoTxt(l.cartao)]),
      vazio: 'Nenhuma última parcela nesta previsão.' },
    { titulo: 'Parcelados e recorrentes', total: totalFixos, grupos,
      vazio: pessoal ? 'Nenhum lançamento previsto vinculado a você.' : 'Nenhum parcelado ou recorrente disponível para este vencimento.' },
    ...(creditos.length ? [{ titulo: 'Estornos e créditos previstos', total: soma(creditos), cabecalho: ['Lançamento', 'Valor', 'Cartão'],
      linhas: creditos.map(l => [l.nome, moeda(l.valor), cartaoTxt(l.cartao)]) }] : [])
  ];
  const vencimento = inicialMaiuscula(mesTxt(mes));
  const demo = S.leitura.fonte === 'demo';
  const nota = (demo ? 'Dados fictícios. ' : 'Valores enviados pela Pluggy, sujeitos a mudança no fechamento. ') +
    (pessoal ? 'A visão Você usa os vínculos da revisão. Os créditos previstos ficam em Geral. ' : '') +
    'Recorrentes entram quando identificados na revisão e disponíveis neste vencimento.';
  return [
    h('div', { class: 'hero' },
      h('div', { class: 'col grow previsao-hero' },
        h('span', { class: 'previsao-vencimento', text: nomeG(g) + ' · vencimento ' + mesTxt(mes) }),
        h('span', { class: 'previsao-rotulo', text: 'Total previsto' }),
        h('span', { class: 'dsp tn previsao-valor', text: moeda(total) }),
        h('span', { class: 'chip', text: demo ? 'Previsão · dados fictícios' : 'Previsão · dados da Pluggy' })),
      h('div', { class: 'col previsao-copia' },
        botaoCopiar(linhas.length, () => gerarMarkdownPrevisao({ periodo: vencimento, visao: aba.nome, total, secoes, nota })),
        h('span', { id: 'copia-erro' }))),
    h('div', { class: 'grid2' },
      cartaoLimite(g, 'Parcelados e recorrentes', totalFixos, g.limiteFixos),
      h('div', { class: 'card lim-card' },
        h('div', { class: 'row previsao-ultimas-topo' },
          h('strong', { text: 'Últimas parcelas' }),
          h('span', { class: 'chip', text: plural(ultimas.length, 'parcela', 'parcelas') })),
        h('div', { class: 'col previsao-ultimas' },
          h('span', { class: 'dsp tn', text: moeda(totalUltimas) }),
          h('span', { class: 'mut', text: ultimas.length ? 'Libera no limite em ' + mesTxt(mesesSeguintes(mes)[0]).split(' de ')[0] : 'Nenhuma parcela termina neste mês' })))),
    secoes.map(resumoSecao),
    h('p', { class: 'mut previsao-nota', text: nota })
  ];
}
function resumoTabela({ cabecalho, linhas, destaque, colunasValor = [1] }) {
  const classeValor = i => colunasValor.includes(i) ? 'valor' : null;
  return h('div', { class: 'resumo-rolagem' }, h('table', { class: 'resumo-tabela' },
    h('thead', {}, h('tr', {}, cabecalho.map((nome, i) => h('th', { scope: 'col', class: classeValor(i), text: nome })))),
    h('tbody', {}, linhas.map((linha, i) => h('tr', { class: destaque && i === linhas.length - 1 ? 'total' : null },
      linha.map((celula, coluna) => h(coluna === 0 ? 'th' : 'td', { scope: coluna === 0 ? 'row' : null, class: classeValor(coluna), text: celula })))))));
}
function resumoSecao(secao) {
  return h('section', { class: 'card resumo-secao' },
    h('div', { class: 'row resumo-titulo' }, h('h2', { class: 'dsp grow', text: secao.titulo }),
      secao.total !== undefined ? h('strong', { class: 'tn', text: moeda(secao.total) }) : null),
    secao.grupos ? (secao.grupos.length ? secao.grupos.map(grupo => h('details', { class: 'resumo-grupo' },
      h('summary', { class: 'row' }, h('span', { class: 'grow', text: grupo.nome }),
        h('strong', { class: 'tn', text: moeda(grupo.total) }), ic('chev', 'chev')),
      grupo.linhas.length ? resumoTabela(grupo) : h('p', { class: 'mut resumo-vazio', text: 'Nenhum lançamento líquido.' })))
      : h('p', { class: 'mut resumo-vazio', text: secao.vazio })) :
      (secao.vazio && !secao.linhas.length ? h('p', { class: 'mut resumo-vazio', text: secao.vazio }) : resumoTabela(secao)));
}
function copiarAntigo(texto) {
  const t = h('textarea', { readonly: true, style: { position: 'fixed', top: '-1000px', opacity: '0' } });
  t.value = texto;
  document.body.append(t);
  t.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  t.remove();
  return ok;
}
function botaoCopiar(quantidade, gerarTexto) {
  const b = h('button', { type: 'button', class: 'btn gold', style: { 'min-width': '190px', height: '48px', 'font-size': '15px' }, disabled: !quantidade, 'data-foco': 'copiar' });
  let copiando = false, copiado = false;
  const pintar = () => {
    b.setAttribute('aria-busy', String(copiando));
    b.replaceChildren(...(copiando ? [spin(), 'Copiando…'] : copiado ? [ic('check'), 'Copiado'] : [ic('copiar'), 'Copiar resumo']));
  };
  b.addEventListener('click', async () => {
    if (copiando) return;
    copiando = true; copiado = false; pintar();
    const erro = $('copia-erro');
    erro.replaceChildren();
    const markdown = gerarTexto();
    const [r] = await Promise.allSettled([navigator.clipboard.writeText(markdown), esperar(400)]);
    try {
      if (r.status === 'rejected' && !copiarAntigo(markdown)) throw r.reason;
      copiado = true;
      if (b.isConnected) toast('Resumo copiado');
    } catch {
      erro.replaceChildren(h('span', { role: 'alert', style: { 'font-size': '13px', color: '#F2B4AC' }, text: 'O navegador bloqueou a cópia. Permita a área de transferência e tente de novo.' }));
    }
    copiando = false; pintar();
  });
  pintar();
  return b;
}

// ---------- painel de edição ----------
function abrirEd(g) {
  fecharMenu(false);
  S.ed = g ? { id: g.id, nome: g.nome, cartoes: new Set(g.cartoes), limiteFixos: g.limiteFixos, limiteCompras: g.limiteCompras, tentou: false, salvando: false, tocouNome: false }
    : { id: '', nome: '', cartoes: new Set(), ...LIMITES_INICIAIS, tentou: false, salvando: false, tocouNome: false };
  S.ed.origem = document.activeElement;
  montarEd();
}
function errosEd() {
  const d = S.ed, lf = lerValor(d.limiteFixos), lc = lerValor(d.limiteCompras);
  const presentes = cartoes().filter(c => d.cartoes.has(c.id));
  return {
    nome: d.nome.trim() ? '' : 'Dê um nome. Ele vira o título do resumo.',
    dup: d.nome.trim() && S.grupos.some(x => x.id !== d.id && norm(x.nome) === norm(d.nome)) ? 'Já existe um conjunto com esse nome. Os resumos sairão com o mesmo título.' : '',
    fixos: !lf.vazio && lf.c === null ? 'Valor inválido. Use o formato 1.600,00.' : '',
    compras: !lc.vazio && lc.c === null ? 'Valor inválido. Use o formato 1.600,00.' : '',
    cartoes: S.leitura && !presentes.length ? 'Escolha ao menos um cartão.' : ''
  };
}
function montarEd() {
  const d = S.ed;
  const nome = h('input', { id: 'ed-nome', class: 'inp', value: d.nome, placeholder: 'Ex.: Meus cartões', maxlength: '80', autocomplete: 'off' });
  nome.addEventListener('input', () => { d.nome = nome.value; d.tocouNome = true; validarEd(); });
  const dinheiro = (id, rotulo, campo) => {
    const i = h('input', { id, class: 'inp tn', value: d[campo], placeholder: '1.600,00', inputmode: 'decimal', autocomplete: 'off' });
    i.addEventListener('input', () => { d[campo] = i.value; validarEd(); });
    return h('div', { class: 'fld' }, h('label', { class: 'lab', for: id, text: rotulo }), h('div', { class: 'money' }, h('span', { text: 'R$' }), i), h('div', { 'data-slot': campo }));
  };
  const salvar = h('button', { type: 'button', class: 'btn gold', style: { 'min-width': '132px' }, onclick: salvarEd }, 'Salvar');
  const painel = h('aside', { class: 'drawer', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ed-t' },
    h('div', { class: 'row', style: { padding: '24px 28px 18px', 'align-items': 'flex-start', gap: '16px', 'border-bottom': '1px solid #F0F0F3' } },
      h('div', { class: 'grow' }, h('h2', { id: 'ed-t', class: 'dsp', style: { margin: '0', 'font-size': '24px', 'font-weight': '600' }, text: d.id ? 'Editar conjunto' : 'Novo conjunto' }),
        h('p', { class: 'mut', style: { margin: '4px 0 0', 'font-size': '14px' }, text: 'Toque nos cartões para incluir ou tirar.' })),
      h('button', { type: 'button', class: 'btn ghost ib', 'aria-label': 'Fechar', onclick: fecharEd }, ic('fechar'))),
    h('div', { class: 'col grow', style: { 'overflow-y': 'auto', padding: '24px 28px', gap: '26px' } },
      h('div', { class: 'fld' }, h('label', { class: 'lab', for: 'ed-nome', text: 'Nome do conjunto' }), nome, h('div', { 'data-slot': 'nome' })),
      h('div', { class: 'col', style: { gap: '18px' } },
        h('span', { class: 'row', style: { 'justify-content': 'space-between', 'align-items': 'baseline', 'flex-wrap': 'wrap' } },
          h('span', { class: 'dsp', style: { 'font-size': '17px', 'font-weight': '600' }, text: 'Cartões' }),
          h('span', { class: 'mut tn', id: 'ed-cont', style: { 'font-size': '13px' } }),
          h('button', { type: 'button', class: 'btn line sm', disabled: !cartoes().length, onclick: () => {
            d.cartoes = new Set(cartoes().map(c => c.id)); desenharBancos(); validarEd();
          } }, 'Selecionar todos os cartões')),
        h('div', { class: 'col', id: 'ed-bancos', style: { gap: '22px' } }), h('div', { 'data-slot': 'cartoes' })),
      h('div', { class: 'col', style: { gap: '14px' } },
        h('span', { class: 'col', style: { gap: '2px' } }, h('span', { class: 'dsp', style: { 'font-size': '17px', 'font-weight': '600' }, text: 'Limites' }), h('span', { class: 'mut', style: { 'font-size': '13px' }, text: 'Edite os valores ou deixe em branco para tirar o limite. O resumo avisa a partir de 85%.' })),
        h('div', { class: 'grid2', style: { gap: '14px' } }, dinheiro('ed-lf', 'Parcelados e recorrentes', 'limiteFixos'), dinheiro('ed-lc', 'Gastos do mês', 'limiteCompras')))),
    h('div', { class: 'row', style: { padding: '16px 28px', 'border-top': '1px solid #F0F0F3', gap: '10px' } },
      d.id && S.grupos.length > 1 ? h('button', { type: 'button', class: 'btn ghost red', onclick: excluirEd }, 'Excluir') : null,
      h('span', { class: 'grow', id: 'ed-resumo' }),
      h('button', { type: 'button', class: 'btn line', onclick: fecharEd }, 'Cancelar'), salvar));
  painel.addEventListener('keydown', prenderFoco);
  const scrim = h('div', { class: 'scrim', onclick: fecharEd });
  $('camadas').append(scrim, painel);
  S.ed.dom = { painel, scrim, salvar };
  desenharBancos();
  validarEd();
  document.body.style.setProperty('overflow', 'hidden');
  setTimeout(() => nome.focus(), 40);
}
function desenharBancos() {
  const d = S.ed, alvo = $('ed-bancos');
  if (!alvo) return;
  const cs = cartoes();
  if (!cs.length) { alvo.replaceChildren(h('p', { class: 'mut', style: { margin: '0', 'font-size': '14px' }, text: 'Puxe as faturas para listar os cartões.' })); return; }
  const bancos = [...new Set(cs.map(c => c.nome))];
  preservarFoco(() => alvo.replaceChildren(...bancos.map(b => {
    const doBanco = cs.filter(c => c.nome === b), n = doBanco.filter(c => d.cartoes.has(c.id)).length;
    return h('div', { class: 'col', style: { gap: '12px' } },
      h('span', { class: 'row', style: { gap: '10px' } }, h('span', { style: { 'font-weight': '600', 'font-size': '14px' }, text: b }), h('span', { class: 'chip', text: n + ' de ' + doBanco.length }),
        h('span', { class: 'grow' }), h('button', { type: 'button', class: 'btn ghost sm', 'data-foco': 'todos-' + b,
          onclick: () => { const todos = n === doBanco.length; doBanco.forEach(c => todos ? d.cartoes.delete(c.id) : d.cartoes.add(c.id)); anim = todos ? '' : 'banco-' + b; desenharBancos(); validarEd(); }
        }, n === doBanco.length ? 'Tirar todos' : 'Selecionar todos')),
      h('div', { class: 'grid2', style: { gap: '14px' } }, doBanco.map(c => {
        const on = d.cartoes.has(c.id), sk = skin(c.id), qtd = alocacoes().filter(l => l.cartao === c.id).length;
        return h('button', {
          type: 'button', class: 'pc', 'aria-pressed': String(on), 'data-foco': 'pc-' + c.id, 'aria-label': (on ? 'Tirar ' : 'Incluir ') + c.nome + ' final ' + c.final,
          style: { background: sk.bg, color: sk.tx, opacity: on ? '1' : '.55', 'box-shadow': on ? '0 0 0 2px #FFFFFF, 0 0 0 4px #B39049, 0 14px 28px rgba(14,14,16,.2)' : '0 6px 16px rgba(14,14,16,.10)' },
          onclick: () => { on ? d.cartoes.delete(c.id) : d.cartoes.add(c.id); anim = on ? '' : 'pc-' + c.id; desenharBancos(); validarEd(); }
        }, h('span', { style: { 'font-size': '12px', 'font-weight': '600' }, text: c.nome }), h('span', { class: 'chipcard' }),
        h('span', { class: 'row', style: { 'justify-content': 'space-between', 'align-items': 'flex-end' } }, h('span', { class: 'dsp tn', style: { 'font-size': '15px', 'letter-spacing': '.12em' }, text: /^\d{4}$/.test(c.final) ? '•••• ' + c.final : c.final }), h('span', { style: { 'font-size': '11px', opacity: '.75' }, text: plural(qtd, 'lançamento', 'lançamentos') })),
        on ? h('span', { class: 'badge' + (anim === 'pc-' + c.id || anim === 'banco-' + b ? ' anim' : '') }, ic('check')) : null);
      })));
  })));
  anim = '';
}
function slot(nome, tipo, texto) {
  const s = S.ed.dom.painel.querySelector('[data-slot="' + nome + '"]');
  const chave = tipo + '|' + texto;
  if (s.dataset.atual === chave) return;
  s.dataset.atual = chave;
  s.replaceChildren(...[msg(tipo, texto)].filter(Boolean));
}
function validarEd() {
  const d = S.ed, e = errosEd(), mostrarNome = d.tocouNome || d.tentou;
  slot('nome', e.nome && mostrarNome ? 'err' : 'warn', mostrarNome && e.nome ? e.nome : e.dup);
  $('ed-nome').setAttribute('aria-invalid', String(!!(e.nome && mostrarNome)));
  slot('limiteFixos', 'err', e.fixos); $('ed-lf').setAttribute('aria-invalid', String(!!e.fixos));
  slot('limiteCompras', 'err', e.compras); $('ed-lc').setAttribute('aria-invalid', String(!!e.compras));
  slot('cartoes', 'err', e.cartoes);
  const n = cartoes().filter(c => d.cartoes.has(c.id)).length;
  $('ed-cont').textContent = S.leitura ? plural(n, 'cartão selecionado', 'cartões selecionados') : '';
  const qtd = [e.nome, e.fixos, e.compras, e.cartoes].filter(Boolean).length;
  const r = $('ed-resumo'), txt = d.tentou && qtd ? plural(qtd, 'campo precisa', 'campos precisam') + ' de ajuste' : '';
  if (r.textContent !== txt) r.replaceChildren(txt ? h('span', { class: 'msg err', role: 'alert', text: txt }) : '');
  return qtd;
}
async function salvarEd() {
  const d = S.ed;
  if (d.salvando) return;
  d.tentou = true;
  if (validarEd()) { d.dom.painel.querySelector('[aria-invalid=true]')?.focus(); return; }
  d.salvando = true;
  const b = d.dom.salvar;
  b.setAttribute('aria-busy', 'true'); b.replaceChildren(spin(), 'Salvando…');
  await esperar(350);
  let g = S.grupos.find(x => x.id === d.id);
  if (!g) { g = novoGrupo(''); S.grupos.push(g); }
  Object.assign(g, { nome: d.nome.trim(), cartoes: new Set(d.cartoes), limiteFixos: d.limiteFixos.trim(), limiteCompras: d.limiteCompras.trim(), intocado: false });
  S.gid = g.id; S.tentou = false;
  fecharEd(true);
  render();
  toast(d.id ? 'Conjunto salvo' : 'Conjunto criado');
}
function excluirEd() {
  const id = S.ed.id;
  S.grupos = S.grupos.filter(x => x.id !== id);
  if (S.gid === id) S.gid = S.grupos[0].id;
  fecharEd(true);
  render();
  toast('Conjunto excluído');
}
function fecharEd(semFoco) {
  if (!S.ed) return;
  const { dom, origem } = S.ed;
  S.ed = null;
  fecharMenu(false);
  sair(dom.painel); sair(dom.scrim);
  document.body.style.removeProperty('overflow');
  if (!semFoco && origem?.isConnected) origem.focus();
}

// ---------- dividir valor ----------
function abrirRt(id) {
  fecharMenu(false);
  const p = periodo(), l = S.leitura.lancamentos.find(x => x.id === id), r = p.rateios.get(id);
  S.rt = { id, valor: (Math.abs(r ? r.valor : l.valor) / 100).toFixed(2).replace('.', ','), destino: r?.destino ?? '', tentou: false, aplicando: false, origem: document.activeElement };
  montarRt();
}
function calcRt() {
  const d = S.rt, l = S.leitura.lancamentos.find(x => x.id === d.id), orig = l.valor, sg = Math.sign(orig) || 1, g = grupo();
  const v0 = lerValor(d.valor), v = v0.c === null ? null : v0.c * sg;
  const erro = v0.vazio ? 'Informe quanto fica neste cartão.' : v0.c === null ? 'Valor inválido. Use o formato 60,00, sem sinal.' : Math.abs(v) > Math.abs(orig) ? 'Não pode passar do valor original, ' + moeda(Math.abs(orig)) + '.' : '';
  const restante = erro ? null : orig - v, precisa = restante !== null && restante !== 0;
  let aviso = '';
  if (!erro && restante === 0) aviso = 'Valor igual ao original: nada será dividido.';
  else if (!erro && v === 0 && d.destino !== l.cartao) aviso = 'O valor inteiro vai para o cartão escolhido.';
  if (!erro && precisa && d.destino && !g.cartoes.has(d.destino)) aviso = cartaoTxt(d.destino) + ' não está em “' + nomeG(g) + '”: ' + moeda(restante) + ' sai deste resumo.';
  return { l, orig, v, erro, restante, precisa, aviso, destErro: precisa && !d.destino && d.tentou ? 'Escolha o cartão que recebe o restante.' : '' };
}
function montarRt() {
  const d = S.rt, c = calcRt(), co = cartao(c.l.cartao);
  const valor = h('input', { id: 'rt-v', class: 'inp tn', value: d.valor, inputmode: 'decimal', autocomplete: 'off', style: { height: '52px', 'font-size': '20px', 'font-weight': '600' } });
  const atualizarValor = () => { d.valor = valor.value; atualizarRt(); };
  valor.addEventListener('input', atualizarValor);
  valor.addEventListener('keydown', e => { if (e.key === 'Enter') aplicarRt(); });
  const metade = h('button', { type: 'button', class: 'btn line',
    disabled: Math.abs(c.orig) < 2, 'aria-label': 'Preencher metade do valor',
    onclick: () => {
      valor.value = (Math.round(Math.abs(c.orig) / 2) / 100).toFixed(2).replace('.', ',');
      atualizarValor();
      valor.focus({ preventScroll: true });
      valor.select();
    }
  }, 'Metade');
  const aplicar = h('button', { type: 'button', class: 'btn gold', style: { 'min-width': '140px' }, onclick: aplicarRt }, 'Aplicar');
  const caixaD = h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'rt-t' },
    h('div', { class: 'row dialog-cabeca' },
      h('div', { class: 'grow' }, h('h2', { id: 'rt-t', class: 'dsp', style: { margin: '0', 'font-size': '22px', 'font-weight': '600' }, text: 'Dividir valor' }),
        h('p', { class: 'mut', style: { margin: '4px 0 0', 'font-size': '14px' }, text: 'Divida entre responsáveis no mesmo cartão ou envie o restante a outro cartão.' })),
      h('button', { type: 'button', class: 'btn ghost ib', 'aria-label': 'Fechar', onclick: () => fecharRt() }, ic('fechar'))),
    h('div', { class: 'col dialog-corpo' },
      h('div', { class: 'row dialog-lancamento' },
        h('span', { class: 'dialog-cartao', style: { background: skin(co.id).bg } }),
        h('span', { class: 'col grow', style: { gap: '2px' } }, h('span', { style: { 'font-weight': '600' }, text: c.l.nome }), h('span', { class: 'mut tn', style: { 'font-size': '13px' }, text: co.nome + ' ' + finalTxt(co.final) })),
        h('span', { class: 'dsp tn', style: { 'font-size': '20px', 'font-weight': '600' }, text: moeda(c.orig) })),
      h('div', { class: 'fld' },
        h('label', { class: 'lab', for: 'rt-v', text: 'Fica no ' + finalTxt(co.final) }),
        h('div', { class: 'row dialog-valor' }, h('div', { class: 'money grow' }, h('span', { text: 'R$' }), valor), metade),
        h('div', { id: 'rt-erro' })),
      h('div', { class: 'col', style: { gap: '8px' } },
        h('div', { class: 'row barra-rateio' }, h('div', { id: 'rt-w1', style: { background: '#0E0E10' } }), h('div', { id: 'rt-w2', style: { background: '#B39049' } })),
        h('div', { class: 'row', style: { 'justify-content': 'space-between', 'font-size': '13px' } },
          h('span', { class: 'row', style: { gap: '6px' } }, h('span', { class: 'dot', style: { background: '#0E0E10' } }), 'Fica ', h('b', { class: 'tn', id: 'rt-fica', style: { 'font-weight': '600' } })),
          h('span', { class: 'row', style: { gap: '6px' } }, h('span', { class: 'dot', style: { background: '#B39049' } }), 'Vai ', h('b', { class: 'tn', id: 'rt-vai', style: { 'font-weight': '600' } })))),
      h('div', { class: 'fld' }, h('span', { class: 'lab', id: 'lb-dest', text: 'Cartão que recebe' }), h('div', { id: 'rt-dest' }), h('div', { id: 'rt-desterro' })),
      h('div', { id: 'rt-aviso' })),
    h('div', { class: 'row dialog-acoes' },
      periodo().rateios.has(d.id) ? h('button', { type: 'button', class: 'btn ghost red', onclick: desfazerRt }, 'Desfazer divisão') : null,
      h('span', { class: 'grow' }), h('button', { type: 'button', class: 'btn line', onclick: () => fecharRt() }, 'Cancelar'), aplicar));
  caixaD.addEventListener('keydown', prenderFoco);
  const scrim = h('div', { class: 'scrim', onclick: () => fecharRt() });
  const modal = h('div', { class: 'modal' }, caixaD);
  $('camadas').append(scrim, modal);
  document.body.style.setProperty('overflow', 'hidden');
  d.dom = { scrim, modal, caixaD, aplicar };
  atualizarRt();
  setTimeout(() => { valor.focus(); valor.select(); }, 40);
}
function trocar(id, no, chave) {
  const el = $(id);
  if (el.dataset.atual === chave) return;
  el.dataset.atual = chave;
  el.replaceChildren(...[no].filter(Boolean));
}
function atualizarRt() {
  const d = S.rt, c = calcRt(), g = grupo();
  const pc = c.erro ? 100 : pct(c.v, c.orig);
  $('rt-v').setAttribute('aria-invalid', String(!!c.erro));
  trocar('rt-erro', msg('err', c.erro), c.erro);
  $('rt-w1').style.setProperty('width', pc + '%');
  $('rt-w2').style.setProperty('width', (100 - pc) + '%');
  $('rt-fica').textContent = c.erro ? '—' : moeda(c.v);
  $('rt-vai').textContent = c.restante === null ? '—' : moeda(c.restante);
  const opcoes = [{ valor: c.l.cartao, rotulo: 'Mesmo cartão · dividir responsável' },
    ...cartoes().filter(x => x.id !== c.l.cartao).map(x => ({ valor: x.id, rotulo: x.nome + ' · ' + x.final, bg: skin(x.id).bg, extra: g.cartoes.has(x.id) ? '' : 'Fora do conjunto' }))];
  const chaveDest = [d.destino, c.precisa, !!c.destErro].join('|');
  if ($('rt-dest').dataset.atual !== chaveDest) {
    $('rt-dest').dataset.atual = chaveDest;
    preservarFoco(() => $('rt-dest').replaceChildren(seletor({ rotulo: 'Cartão que recebe', rotuloId: 'lb-dest', valor: d.destino, opcoes, foco: 'dest', desabilitado: !c.precisa, invalido: !!c.destErro,
      vazio: c.precisa ? 'Escolha um cartão' : 'Nada a enviar', aoEscolher: v => { d.destino = v; atualizarRt(); } })));
  }
  trocar('rt-desterro', msg('err', c.destErro), c.destErro);
  trocar('rt-aviso', c.aviso ? alerta('warn', 'alerta', h('span', { text: c.aviso })) : null, c.aviso);
  return c;
}
async function aplicarRt() {
  const d = S.rt;
  if (!d || d.aplicando) return;
  d.tentou = true;
  const c = atualizarRt();
  if (c.erro) { $('rt-v').focus(); return; }
  if (c.precisa && !d.destino) { d.dom.caixaD.querySelector('[data-foco=dest]')?.focus(); return; }
  d.aplicando = true;
  d.dom.aplicar.setAttribute('aria-busy', 'true'); d.dom.aplicar.replaceChildren(spin(), 'Aplicando…');
  await esperar(350);
  const p = periodo();
  if (c.restante === 0) {
    p.rateios.delete(d.id);
    p.destinos.delete(d.id + '/restante');
  } else p.rateios.set(d.id, { valor: c.v, destino: d.destino });
  fecharRt();
  render();
  toast(c.restante === 0 ? 'Nada foi dividido' : 'Valor dividido');
}
function desfazerRt() {
  periodo().rateios.delete(S.rt.id);
  periodo().destinos.delete(S.rt.id + '/restante');
  fecharRt();
  render();
  toast('Divisão desfeita');
}
function fecharRt() {
  if (!S.rt) return;
  const { dom, origem, id } = S.rt;
  S.rt = null;
  fecharMenu(false);
  sair(dom.modal, 180); sair(dom.caixaD, 180); sair(dom.scrim);
  document.body.style.removeProperty('overflow');
  const alvo = document.querySelector('[data-foco="div-' + CSS.escape(id) + '"]') || origem;
  if (alvo?.isConnected) alvo.focus();
}

// ---------- teclado ----------
function prenderFoco(e) {
  if (e.key !== 'Tab') return;
  const itens = [...e.currentTarget.querySelectorAll('button:not(:disabled), input:not(:disabled), [tabindex="0"]')].filter(x => x.offsetParent !== null);
  if (!itens.length) return;
  const [primeiro, ultimo] = [itens[0], itens.at(-1)];
  if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
  else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
}
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (menuAberto) { fecharMenu(true); return; }
  if (S.rt) fecharRt(); else if (S.ed) fecharEd();
});

// ---------- carga ----------
async function carregar() {
  if (S.carregando) return;
  fecharMenu(false);
  S.carregando = true; S.erro = '';
  render();
  const { mes, fonte } = S;
  try {
    const [resposta] = await Promise.all([fetch('/api/fatura?' + new URLSearchParams({ mes, fonte })), esperar(500)]);
    const dados = await resposta.json();
    if (!resposta.ok) throw new Error(dados.erro || 'Não foi possível carregar a fatura.');
    const chave = fonte + '/' + mes;
    if (!periodos.has(chave)) periodos.set(chave, { tipos: new Map(), rateios: new Map(), fora: new Map(), destinos: new Map() });
    S.leitura = { ...dados, cartoes: dados.cartoes.sort(ordemCartoes), mes, fonte, chave };
    S.avisoFechado = false;
    for (const g of S.grupos) if (g.intocado) g.cartoes = new Set(dados.cartoes.map(c => c.id));
    anunciar('Faturas de ' + mesTxt(mes) + ' carregadas.');
    S.carregando = false;
    render();
    toast(fonte === 'demo' ? 'Demonstração de ' + mesTxt(mes) + ' carregada' : 'Faturas de ' + mesTxt(mes) + ' carregadas');
  } catch (erro) {
    S.erro = (erro instanceof TypeError ? 'O painel não respondeu. Ele ainda está rodando?' : erro.message) + (S.leitura ? ' A tela mantém a fatura anterior.' : '');
    S.carregando = false;
    render();
  }
}

montarTopo();
render();
carregar();
