const CURRENCY = '"R$" #,##0.00', PERCENT = '0.00%', QTD = '#,##0.0000';

/* ---------- Catálogo de campos (identificadores estáveis) ---------- */
const F = {};
function def(id, label, fmt, source, get) { F[id] = { id, label, fmt, source, get }; }
function half(v) { return v === null || v === undefined ? null : v / 100; }
function guess(k) {
  k = String(k).toLowerCase();
  if (['aliq', 'picms', 'pipi', 'ppis', 'pcofins', 'pib', 'pcbs'].some(x => k.includes(x))) return PERCENT;
  if (['valor', 'vbc', 'vicms', 'vipi', 'vpis', 'vcofins', 'vii', 'vprod', 'vnf', 'voutro', 'vdesc', 'vfrete', 'vseg', 'vst', 'vfcp', 'viof', 'vdespadu'].some(x => k.includes(x))) return CURRENCY;
  if (k.includes('quantidade') || /^q\w+$/.test(k)) return QTD;
  return '';
}
function pretty(k) { return String(k).replace(/_/g, ' ').replace(/\./g, ' / ').replace(/\b\w/g, c => c.toUpperCase()); }
function field(id) {
  if (F[id]) return F[id];
  const [src, ...rest] = String(id).split('.'), key = rest.join('.');
  if (src === 'taxes') return { id, label: pretty(key), fmt: guess(key), source: 'item', get: (d, row) => d.taxes[row?.__i]?.[key] };
  if (src === 'totals') return { id, label: pretty(key), fmt: guess(key), source: 'totals', get: (d, row) => (row?.__note || d).totalsRow?.[key] };
  if (['parties', 'finance', 'transport', 'obs'].includes(src)) return { id, label: pretty(key), fmt: guess(key), source: src, get: (d, row) => row?.[key] };
  return { id, label: pretty(key), fmt: guess(key), source: 'item', get: (d, row) => d.items[row?.__i]?.[key] };
}
function cell(id, row, d) { return field(id).get(row?.__note || d || S.notes[S.sel], row); }

[['numero_item', 'Item', '0'], ['codigo', 'Código Produto', ''], ['descricao', 'Descrição', ''],
 ['ncm', 'NCM', ''], ['cest', 'CEST', ''], ['cfop', 'CFOP', ''], ['unidade', 'Unidade', ''],
 ['quantidade', 'Quantidade', QTD], ['valor_unitario', 'Valor Unitário', CURRENCY],
 ['valor_total', 'Valor Total', CURRENCY], ['valor_desconto', 'Desconto', CURRENCY],
 ['valor_frete', 'Frete', CURRENCY], ['valor_seguro', 'Seguro', CURRENCY], ['valor_outro', 'Outras Despesas', CURRENCY],
 ['unidade_tributaria', 'Unidade Tributária', ''], ['quantidade_tributaria', 'Quantidade Tributária', QTD],
 ['valor_unitario_tributario', 'Valor Unit. Tributário', CURRENCY], ['ean', 'EAN', ''],
 ['pedido', 'Pedido', ''], ['item_pedido', 'Item Pedido', '']
].forEach(([k, l, f]) => def('items.' + k, l, f, 'item', (d, row) => d.items[row.__i]?.[k]));

[['cst_icms', 'CST/CSOSN ICMS', ''], ['orig_icms', 'Origem ICMS', ''], ['mod_bc_icms', 'Mod. BC ICMS', ''],
 ['base_icms', 'Base ICMS', CURRENCY], ['aliq_icms', 'Alíquota ICMS', PERCENT], ['valor_icms', 'Valor ICMS', CURRENCY]
].forEach(([k, l, f]) => def('icms.' + k, l, f, 'item', (d, row) => d.items[row.__i]?.[k]));
[['cst_ipi', 'CST IPI', ''], ['base_ipi', 'Base IPI', CURRENCY], ['aliq_ipi', 'Alíquota IPI', PERCENT], ['valor_ipi', 'Valor IPI', CURRENCY]
].forEach(([k, l, f]) => def('ipi.' + k, l, f, 'item', (d, row) => d.items[row.__i]?.[k]));
[['cst_pis', 'CST PIS', ''], ['base_pis', 'Base PIS', CURRENCY], ['aliq_pis', 'Alíquota PIS', PERCENT], ['valor_pis', 'PIS', CURRENCY],
 ['cst_cofins', 'CST COFINS', ''], ['base_cofins', 'Base COFINS', CURRENCY], ['aliq_cofins', 'Alíquota COFINS', PERCENT], ['valor_cofins', 'COFINS', CURRENCY]
].forEach(([k, l, f]) => def('pis_cofins.' + k, l, f, 'item', (d, row) => d.items[row.__i]?.[k]));
[['base_ii', 'Base II', CURRENCY], ['valor_ii', 'Valor II', CURRENCY],
 ['despesas_aduaneiras', 'Despesas Aduaneiras', CURRENCY], ['iof_ii', 'IOF', CURRENCY]
].forEach(([k, l, f]) => def('ii.' + k, l, f, 'item', (d, row) => d.items[row.__i]?.[k]));

[['chave', 'Chave NF-e', ''], ['arquivo', 'Arquivo', ''], ['tipo', 'Tipo', ''], ['versao', 'Versão', ''],
 ['numero', 'Número', ''], ['serie', 'Série', ''], ['modelo', 'Modelo', ''], ['natureza_operacao', 'Natureza da Operação', ''],
 ['data_emissao', 'Data de Emissão', ''], ['data_saida', 'Data de Saída', ''], ['tipo_operacao', 'Tipo de Operação', ''],
 ['ambiente', 'Ambiente', ''], ['emitente', 'Emitente', ''], ['cnpj_emitente', 'CNPJ Emitente', ''],
 ['destinatario', 'Destinatário', ''], ['cnpj_destinatario', 'CNPJ/ID Destinatário', ''],
 ['valor_produtos', 'Valor dos Produtos', CURRENCY], ['valor_total', 'Valor Total da Nota', CURRENCY],
 ['protocolo', 'Protocolo', ''], ['status_protocolo', 'Status', ''], ['motivo_protocolo', 'Motivo', ''], ['data_protocolo', 'Data do Protocolo', '']
].forEach(([k, l, f]) => def('note.' + k, l, f, 'note', d => d.note[k]));

[['conceito', 'Conceito', ''], ['calculado', 'Calculado', CURRENCY], ['declarado', 'Declarado', CURRENCY],
 ['diferenca', 'Diferença', CURRENCY], ['situacao', 'Situação', '']
].forEach(([k, l, f]) => def('validation.' + k, l, f, 'validation', (d, row) => row?.[k]));
[['xpath', 'XPath', ''], ['valor', 'Valor', ''], ['atributos', 'Atributos', '']
].forEach(([k, l]) => def('complete.' + k, l, '', 'complete', (d, row) => row?.[k]));

/* ---------- Abas ---------- */
const TABS = [
  { id: 'favoritos', t: 'Favoritos', fav: 1 },
  { id: 'dados', t: 'Dados da NF-e', key: 'note', single: 1, cols: ['note.chave', 'note.numero', 'note.serie', 'note.modelo', 'note.natureza_operacao', 'note.data_emissao', 'note.data_saida', 'note.tipo_operacao', 'note.ambiente', 'note.emitente', 'note.cnpj_emitente', 'note.destinatario', 'note.cnpj_destinatario', 'note.valor_produtos', 'note.valor_total', 'note.protocolo', 'note.status_protocolo', 'note.motivo_protocolo', 'note.data_protocolo', 'note.arquivo', 'note.versao', 'note.tipo'] },
  { id: 'produtos', t: 'Produtos', key: 'items', cols: ['items.numero_item', 'items.codigo', 'items.descricao', 'items.ncm', 'items.cest', 'items.cfop', 'items.unidade', 'items.quantidade', 'items.valor_unitario', 'items.valor_total', 'items.valor_desconto', 'items.valor_frete', 'items.valor_seguro', 'items.valor_outro', 'items.unidade_tributaria', 'items.quantidade_tributaria', 'items.valor_unitario_tributario', 'items.ean', 'items.pedido', 'items.item_pedido'] },
  { id: 'icms', t: 'ICMS', key: 'items', cols: ['items.numero_item', 'items.codigo', 'items.descricao', 'icms.cst_icms', 'icms.orig_icms', 'icms.mod_bc_icms', 'icms.base_icms', 'icms.aliq_icms', 'icms.valor_icms'], taxPrefixes: ['ICMS.'] },
  { id: 'ipi', t: 'IPI', key: 'items', cols: ['items.numero_item', 'items.codigo', 'items.descricao', 'ipi.cst_ipi', 'ipi.base_ipi', 'ipi.aliq_ipi', 'ipi.valor_ipi'], taxPrefixes: ['IPI.'] },
  { id: 'pis_cofins', t: 'PIS e COFINS', key: 'items', cols: ['items.numero_item', 'items.codigo', 'items.descricao', 'pis_cofins.cst_pis', 'pis_cofins.base_pis', 'pis_cofins.aliq_pis', 'pis_cofins.valor_pis', 'pis_cofins.cst_cofins', 'pis_cofins.base_cofins', 'pis_cofins.aliq_cofins', 'pis_cofins.valor_cofins'], taxPrefixes: ['PIS.', 'COFINS.'] },
  { id: 'ii', t: 'Imposto de Importação', key: 'items', cols: ['items.numero_item', 'items.codigo', 'items.descricao', 'ii.base_ii', 'ii.valor_ii', 'ii.despesas_aduaneiras', 'ii.iof_ii'], taxPrefixes: ['II.'] },
  { id: 'partes', t: 'Emitente e Destinatário', key: 'parties', dynamic: 'parties' },
  { id: 'financeiro', t: 'Financeiro', key: 'finance', dynamic: 'finance' },
  { id: 'transporte', t: 'Transporte', key: 'transport', dynamic: 'transport' },
  { id: 'totais', t: 'Totais', key: 'totals', single: 1, dynamic: 'totals' },
  { id: 'obs', t: 'Informações adicionais', key: 'observations', dynamic: 'obs' },
  { id: 'validacao', t: 'Validação', key: 'validation', cols: ['validation.conceito', 'validation.calculado', 'validation.declarado', 'validation.diferenca', 'validation.situacao'] },
  { id: 'completo', t: 'XML completo', key: 'complete', cols: ['complete.xpath', 'complete.valor', 'complete.atributos'] },
];
const DEFAULT_FAV = ['items.codigo', 'items.descricao', 'items.valor_unitario', 'icms.base_icms', 'icms.aliq_icms',
  'icms.valor_icms', 'ipi.aliq_ipi', 'ipi.valor_ipi', 'pis_cofins.valor_pis', 'pis_cofins.valor_cofins'];
const OLD_FAV = { codigo: 'items.codigo', descricao: 'items.descricao', valor_unitario: 'items.valor_unitario',
  base_icms: 'icms.base_icms', aliq_icms: 'icms.aliq_icms', valor_icms: 'icms.valor_icms', aliq_ipi: 'ipi.aliq_ipi',
  valor_ipi: 'ipi.valor_ipi', valor_pis: 'pis_cofins.valor_pis', valor_cofins: 'pis_cofins.valor_cofins' };

/* ---------- Estado ---------- */
const S = {
  notes: [], sel: null, tab: 'favoritos', filter: '', fav: [], hidden: [], range: null, selecting: false,
  cols: [], rows: [], tables: [], activeTable: 0, db: null, storageOk: true, colDragging: false,
};
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
function fmt(v, t) {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v !== 'number') return String(v);
  if (t === CURRENCY) return money(v);
  if (t === PERCENT) return (v * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
  if (t === QTD) return v.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  return String(v);
}
function paraCopiar(v, t) {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v !== 'number') return String(v);
  if (t === PERCENT) return (v * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
  if (t === CURRENCY) return v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (t === QTD) return v.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  return String(v);
}
async function copiarTexto(texto) {
  try { await navigator.clipboard.writeText(texto); return true; } catch (e) {
    const ta = document.createElement('textarea'); ta.value = texto; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); let ok = false;
    try { ok = document.execCommand('copy'); } catch (e2) {}
    document.body.removeChild(ta); return ok;
  }
}
function toast(m, e) { const t = $('toast'); t.textContent = m; t.className = e ? 'err' : ''; t.style.display = 'block'; clearTimeout(t._t); t._t = setTimeout(() => t.style.display = 'none', 5500); }

/* ---------- Favoritos ---------- */
function loadFavorites() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem('nf_fav') || 'null'); } catch (e) {}
  if (raw === null) return DEFAULT_FAV.slice();
  if (!Array.isArray(raw)) return DEFAULT_FAV.slice();
  return raw.map(x => {
    if (typeof x === 'string') return x;
    if (x && x.id) return x.id;
    if (x && x.field) return OLD_FAV[x.field] || (x.sheet === 'Itens' ? 'items.' + x.field : 'items.' + x.field);
    return null;
  }).filter(Boolean);
}
function saveFavorites() { try { localStorage.setItem('nf_fav', JSON.stringify(S.fav)); } catch (e) { toast('Não foi possível salvar os favoritos.', true); } }

/* ---------- Colunas ocultas (globais) ---------- */
const FAV_MIME = 'application/x-nf-column';
function loadHidden() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem('nf_hidden') || 'null'); } catch (e) {}
  return Array.isArray(raw) ? raw.filter(x => typeof x === 'string') : [];
}
function saveHidden() { try { localStorage.setItem('nf_hidden', JSON.stringify(S.hidden)); } catch (e) { toast('Não foi possível salvar as colunas ocultas.', true); } }
function isHidden(id) { return S.hidden.includes(id); }
function setHidden(id, hide) {
  const i = S.hidden.indexOf(id);
  if (hide && i < 0) S.hidden.push(id);
  if (!hide && i >= 0) S.hidden.splice(i, 1);
  saveHidden(); render(); renderColsPanel();
}
function showAllColumns() {
  if (!S.hidden.length) return;
  S.hidden = []; saveHidden(); render(); renderColsPanel();
  toast('Todas as colunas foram exibidas novamente.');
}
function toggleFav(id) {
  const i = S.fav.indexOf(id);
  if (i >= 0) S.fav.splice(i, 1); else S.fav.push(id);
  saveFavorites(); render();
}
function moveFavTo(from, to, after) {
  const a = S.fav.indexOf(from);
  if (a < 0 || from === to) return;
  S.fav.splice(a, 1);
  const b = S.fav.indexOf(to);
  if (b < 0) { S.fav.splice(a, 0, from); return; }
  S.fav.splice(b + (after ? 1 : 0), 0, from);
  saveFavorites(); render();
}
function moveFav(from, to) { moveFavTo(from, to, false); }
function moveFavBy(id, delta) {
  const a = S.fav.indexOf(id), b = a + delta;
  if (a < 0 || b < 0 || b >= S.fav.length) return;
  S.fav.splice(a, 1); S.fav.splice(b, 0, id); saveFavorites(); render();
}

/* ---------- IndexedDB ---------- */
const IDB = {
  open() {
    return new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('IndexedDB indisponível'));
      const req = indexedDB.open('nf_extractor', 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('notes')) req.result.createObjectStore('notes', { keyPath: 'note.chave' }); };
      req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error);
    });
  },
  all(db) { return new Promise((res, rej) => { const q = db.transaction('notes').objectStore('notes').getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => rej(q.error); }); },
  put(db, d) { return new Promise((res, rej) => { const q = db.transaction('notes', 'readwrite').objectStore('notes').put(d); q.onsuccess = () => res(); q.onerror = () => rej(q.error); }); },
  del(db, ch) { return new Promise((res, rej) => { const q = db.transaction('notes', 'readwrite').objectStore('notes').delete(ch); q.onsuccess = () => res(); q.onerror = () => rej(q.error); }); },
  clear(db) { return new Promise((res, rej) => { const q = db.transaction('notes', 'readwrite').objectStore('notes').clear(); q.onsuccess = () => res(); q.onerror = () => rej(q.error); }); },
};

/* ---------- Parsing ---------- */
const kids = (el, n) => el ? Array.from(el.children).filter(c => c.localName === n) : [];
const find1 = (el, n) => el ? el.getElementsByTagNameNS('*', n)[0] || null : null;
function tx(el, n) { const e = find1(el, n); return e && e.textContent ? e.textContent.trim() : ''; }
function nm(el, n) { const s = tx(el, n); if (!s) return null; const v = Number(s.replace(',', '.')); return Number.isFinite(v) ? v : null; }
function flat(el, prefix = '', num = false) {
  const out = {};
  const walk = (node, base) => {
    const children = Array.from(node.children), counts = {}, seen = {};
    children.forEach(c => counts[c.localName] = (counts[c.localName] || 0) + 1);
    children.forEach(c => {
      const tag = c.localName; seen[tag] = (seen[tag] || 0) + 1;
      const name = counts[tag] > 1 ? tag + '[' + seen[tag] + ']' : tag, path = base ? base + '.' + name : name;
      if (c.children.length) walk(c, path);
      else { const v = c.textContent.trim(); out[path] = num && /^[+-]?\d+(\.\d+)?$/.test(v) ? Number(v) : v; }
      Array.from(c.attributes).forEach(a => out[path + '.@' + a.name] = a.value);
    });
  };
  if (el) walk(el, prefix); return out;
}
function flatList(el, base) {
  const out = [];
  const walk = (node, path) => {
    const children = Array.from(node.children), counts = {}, seen = {};
    children.forEach(c => counts[c.localName] = (counts[c.localName] || 0) + 1);
    children.forEach(c => {
      const tag = c.localName; seen[tag] = (seen[tag] || 0) + 1;
      const name = counts[tag] > 1 ? tag + '[' + seen[tag] + ']' : tag, p = path + '/' + name;
      if (c.children.length) walk(c, p);
      else out.push({ xpath: p, valor: c.textContent.trim(), atributos: Array.from(c.attributes).map(a => a.name + '=' + a.value).join(' ') });
      Array.from(c.attributes).forEach(a => out.push({ xpath: p + '/@' + a.name, valor: a.value, atributos: '' }));
    });
  };
  if (el) walk(el, base); return out;
}
function parseXML(text, filename) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('XML inválido');
  const root = doc.documentElement, inf = find1(root, 'infNFe') || root, prot = find1(root, 'infProt');
  const ide = find1(inf, 'ide'), emit = find1(inf, 'emit'), dest = find1(inf, 'dest'), total = find1(inf, 'total'), transp = find1(inf, 'transp');
  const totals = flat(total, '', true);
  const chave = (inf.getAttribute('Id') || '').replace('NFe', '') || tx(prot, 'chNFe') || filename.replace(/\.xml$/i, '').split('-')[0];
  const note = {
    chave, arquivo: filename, tipo: root.localName, versao: root.getAttribute('versao') || inf.getAttribute('versao') || '',
    numero: tx(ide, 'nNF'), serie: tx(ide, 'serie'), modelo: tx(ide, 'mod'), natureza_operacao: tx(ide, 'natOp'),
    data_emissao: tx(ide, 'dhEmi') || tx(ide, 'dEmi'), data_saida: tx(ide, 'dhSaiEnt') || tx(ide, 'dSaiEnt'),
    tipo_operacao: tx(ide, 'tpNF'), ambiente: tx(ide, 'tpAmb'), emitente: tx(emit, 'xNome'),
    cnpj_emitente: tx(emit, 'CNPJ') || tx(emit, 'CPF'), destinatario: tx(dest, 'xNome'),
    cnpj_destinatario: tx(dest, 'CNPJ') || tx(dest, 'CPF') || tx(dest, 'idEstrangeiro'),
    valor_total: totals['ICMSTot.vNF'] ?? null, valor_produtos: totals['ICMSTot.vProd'] ?? null,
    protocolo: tx(prot, 'nProt'), status_protocolo: tx(prot, 'cStat'), motivo_protocolo: tx(prot, 'xMotivo'), data_protocolo: tx(prot, 'dhRecbto'),
  };
  const items = [], taxes = [];
  kids(inf, 'det').forEach((det, idx) => {
    const prod = find1(det, 'prod'), imp = find1(det, 'imposto');
    const g = n => kids(imp, n)[0], detail = (group, pref) => group ? Array.from(group.children).find(c => c.localName.startsWith(pref)) : null;
    const icms = detail(g('ICMS'), 'ICMS'), ipi = detail(g('IPI'), 'IPI'), ii = g('II'), pis = detail(g('PIS'), 'PIS'), cof = detail(g('COFINS'), 'COFINS');
    const item = {
      __i: idx, numero_item: Number(det.getAttribute('nItem') || idx + 1), codigo: tx(prod, 'cProd'), descricao: tx(prod, 'xProd'),
      ncm: tx(prod, 'NCM'), cest: tx(prod, 'CEST'), cfop: tx(prod, 'CFOP'), unidade: tx(prod, 'uCom'),
      quantidade: nm(prod, 'qCom'), valor_unitario: nm(prod, 'vUnCom'), valor_total: nm(prod, 'vProd'),
      valor_desconto: nm(prod, 'vDesc'), valor_frete: nm(prod, 'vFrete'), valor_seguro: nm(prod, 'vSeg'), valor_outro: nm(prod, 'vOutro'),
      unidade_tributaria: tx(prod, 'uTrib'), quantidade_tributaria: nm(prod, 'qTrib'), valor_unitario_tributario: nm(prod, 'vUnTrib'),
      ean: tx(prod, 'cEAN'), pedido: tx(prod, 'xPed'), item_pedido: tx(prod, 'nItemPed'),
      cst_icms: tx(icms, 'CST') || tx(icms, 'CSOSN'), orig_icms: tx(icms, 'orig'), mod_bc_icms: tx(icms, 'modBC'),
      base_icms: nm(icms, 'vBC'), aliq_icms: half(nm(icms, 'pICMS')), valor_icms: nm(icms, 'vICMS'),
      cst_ipi: tx(ipi, 'CST'), base_ipi: nm(ipi, 'vBC'), aliq_ipi: half(nm(ipi, 'pIPI')), valor_ipi: nm(ipi, 'vIPI'),
      base_ii: nm(ii, 'vBC'), valor_ii: nm(ii, 'vII'), despesas_aduaneiras: nm(ii, 'vDespAdu'), iof_ii: nm(ii, 'vIOF'),
      cst_pis: tx(pis, 'CST'), base_pis: nm(pis, 'vBC'), aliq_pis: half(nm(pis, 'pPIS')), valor_pis: nm(pis, 'vPIS'),
      cst_cofins: tx(cof, 'CST'), base_cofins: nm(cof, 'vBC'), aliq_cofins: half(nm(cof, 'pCOFINS')), valor_cofins: nm(cof, 'vCOFINS'),
    };
    items.push(item);
    const t = { __i: idx, numero_item: item.numero_item, codigo: item.codigo, descricao: item.descricao };
    Array.from(imp ? imp.children : []).forEach(c => Object.assign(t, flat(c, c.localName, true))); taxes.push(t);
  });
  const parties = [];
  [['emit', 'Emitente'], ['dest', 'Destinatário'], ['retirada', 'Retirada'], ['entrega', 'Entrega']].forEach(([tag, label]) => {
    const e = find1(inf, tag); if (e) parties.push({ tipo: label, ...flat(e) });
  });
  const transportaEl = find1(transp, 'transporta');
  if (transportaEl) parties.push({ tipo: 'Transportadora', ...flat(transportaEl) });
  const cobr = find1(inf, 'cobr'), invoices = [];
  if (cobr) {
    const fat = flat(find1(cobr, 'fat')); if (Object.keys(fat).length) invoices.push({ tipo: 'Fatura', ...fat });
    kids(cobr, 'dup').forEach(d => invoices.push({ tipo: 'Duplicata', ...flat(d) }));
  }
  const payments = kids(inf, 'pag').map(p => ({ tipo: 'Pagamento', ...flat(p) }));
  const finance = invoices.concat(payments);
  const volumes = find1(transp, 'vol') ? kids(transp, 'vol').map(v => ({ tipo: 'Volume', ...flat(v) })) : [];
  const transport = volumes.slice();
  if (transportaEl) transport.push({ tipo: 'Transportadora', ...flat(transportaEl) });
  const observations = [], adic = find1(inf, 'infAdic');
  if (adic) observations.push({ tipo: 'Observações', ...flat(adic) });
  kids(inf, 'procRef').forEach(p => observations.push({ tipo: 'Processo referenciado', ...flat(p) }));
  if (prot) observations.push({ tipo: 'Protocolo', ...flat(prot) });
  const complete = flatList(inf, 'infNFe'); if (prot) complete.push(...flatList(prot, 'protNFe'));
  const sum = k => Math.round(items.reduce((a, i) => a + (i[k] || 0), 0) * 100) / 100;
  const validation = [];
  [['Valor dos produtos', 'vProd', sum('valor_total')], ['ICMS', 'vICMS', sum('valor_icms')], ['IPI', 'vIPI', sum('valor_ipi')],
   ['PIS', 'vPIS', sum('valor_pis')], ['COFINS', 'vCOFINS', sum('valor_cofins')], ['II', 'vII', sum('valor_ii')]
  ].forEach(([conceito, k, calculado]) => {
    const declarado = totals['ICMSTot.' + k];
    if (typeof declarado === 'number') validation.push({ conceito, calculado, declarado, diferenca: Math.round((calculado - declarado) * 100) / 100, situacao: Math.abs(calculado - declarado) <= 0.02 ? 'OK' : 'DIVERGE' });
  });
  if (typeof totals['ICMSTot.vNF'] === 'number') {
    const calculado = Math.round((sum('valor_total') - sum('valor_desconto') + sum('valor_ii') + sum('valor_ipi') + sum('valor_icms') + sum('valor_pis') + sum('valor_cofins')) * 100) / 100;
    const declarado = totals['ICMSTot.vNF'];
    validation.push({ conceito: 'Total da nota', calculado, declarado, diferenca: Math.round((calculado - declarado) * 100) / 100, situacao: Math.abs(calculado - declarado) <= 0.02 ? 'OK' : 'DIVERGE' });
  }
  return { note, items, taxes, parties, finance, transport, totals: Object.entries(totals).map(([campo, valor]) => ({ campo, valor })),
    totalsRow: totals, observations, complete, validation };
}

/* ---------- Dados por aba ---------- */
function rowsFor(tab, d) {
  if (tab.single) return [{ __note: d }];
  if (tab.key === 'items') return d.items;
  return (d[tab.key] || []).map(r => ({ ...r, __note: d }));
}
function keysOf(rows, exclude = []) {
  const keys = [];
  rows.slice(0, 300).forEach(r => Object.keys(r || {}).forEach(k => { if (!keys.includes(k) && !exclude.includes(k)) keys.push(k); }));
  return keys;
}
function allColsFor(tab, d) {
  let cols = (tab.cols || []).slice();
  if (tab.taxPrefixes) {
    const all = keysOf(d.taxes, ['__i', 'numero_item', 'codigo', 'descricao']);
    all.filter(k => tab.taxPrefixes.some(p => k.startsWith(p))).forEach(k => {
      const id = 'taxes.' + k; if (!cols.includes(id)) cols.push(id);
    });
  }
  if (tab.dynamic) {
    const rows = rowsFor(tab, d);
    keysOf(rows, ['__note', 'tipo']).forEach(k => {
      const id = tab.dynamic + '.' + k; if (!cols.includes(id)) cols.push(id);
    });
    if (tab.dynamic === 'obs') {
      const covered = TABS.filter(t => t.id !== 'obs' && t.taxPrefixes).flatMap(t => t.taxPrefixes);
      keysOf(d.taxes, ['__i', 'numero_item', 'codigo', 'descricao']).filter(k => !covered.some(p => k.startsWith(p))).forEach(k => {
        const id = 'taxes.' + k; if (!cols.includes(id)) cols.push(id);
      });
    }
  }
  return cols;
}
function colsFor(tab, d) { return allColsFor(tab, d).filter(id => !isHidden(id)); }

/* ---------- Favoritos em grupos ---------- */
function favoriteGroups(d) {
  const fav = S.fav.filter(id => !isHidden(id));
  const groups = [], item = fav.filter(id => field(id).source === 'item'), note = fav.filter(id => field(id).source === 'note');
  if (item.length || note.length) {
    groups.push({ titulo: item.length ? 'Produtos e impostos' : 'Dados da NF-e', cols: item.concat(note), rows: item.length ? d.items : [{ __note: d }] });
  }
  const map = {
    parties: ['Emitente e Destinatário', d.parties], finance: ['Financeiro', d.finance], transport: ['Transporte', d.transport],
    totals: ['Totais', [{ __note: d }]], obs: ['Informações adicionais', d.observations],
    validation: ['Validação', d.validation], complete: ['XML completo', d.complete],
  };
  Object.keys(map).forEach(src => {
    const cols = fav.filter(id => field(id).source === src);
    if (cols.length) groups.push({ titulo: map[src][0], cols, rows: map[src][1].map(r => ({ ...r, __note: d })) });
  });
  return groups;
}

/* ---------- Painel de colunas visíveis ---------- */
function columnCatalog() {
  const out = [];
  TABS.forEach(tab => {
    const ids = [];
    S.notes.forEach(d => allColsFor(tab, d).forEach(id => { if (!ids.includes(id)) ids.push(id); }));
    ids.forEach(id => {
      const found = out.find(x => x.id === id);
      if (!found) out.push({ id, tabs: [tab.t], label: field(id).label });
      else if (!found.tabs.includes(tab.t)) found.tabs.push(tab.t);
    });
  });
  S.hidden.forEach(id => { if (!out.some(x => x.id === id)) out.push({ id, tabs: ['Outras colunas'], label: field(id).label }); });
  return out;
}
function renderColsPanel() {
  const p = $('colsPanel'); if (!p) return;
  const groups = {};
  columnCatalog().forEach(c => c.tabs.forEach(t => { (groups[t] = groups[t] || []).push(c); }));
  $('colHiddenCount').textContent = S.hidden.length ? `(${S.hidden.length})` : '';
  p.innerHTML = `<div class="cols-head"><span>Marque as colunas que deseja ver em <b>todas</b> as abas.</span>
    <button class="link" id="showAllCols">Mostrar todas</button></div>` +
    Object.keys(groups).map(t => `<div class="cols-group"><div class="cols-group-t">${esc(t)}</div><div class="cols-items">${
      groups[t].map(c => `<label class="col-opt"><input type="checkbox" data-hid="${esc(c.id)}" ${isHidden(c.id) ? '' : 'checked'}><span>${esc(c.label)}</span></label>`).join('')
    }</div></div>`).join('');
  $('showAllCols').onclick = showAllColumns;
  p.querySelectorAll('input[data-hid]').forEach(ch => ch.onchange = () => setHidden(ch.dataset.hid, !ch.checked));
  posicionarColsPanel();
}
function posicionarColsPanel() {
  const p = $('colsPanel'); if (!p || p.hidden) return;
  const r = $('btnCols').getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
  p.style.left = Math.max(8, Math.min(r.right - w, window.innerWidth - w - 8)) + 'px';
  p.style.top = Math.max(8, Math.min(r.bottom + 6, window.innerHeight - h - 8)) + 'px';
}
function clearDropMarks() { document.querySelectorAll('th[data-fav]').forEach(x => x.classList.remove('over-drag', 'drop-before', 'drop-after')); }

/* ---------- Renderização ---------- */
function renderNotes() {
  $('noteCount').textContent = S.notes.length;
  $('notes').innerHTML = S.notes.map((d, i) => `<div class="card ${S.sel === i ? 'on' : ''}" data-i="${i}">
    <div class="n">NF ${esc(d.note.numero || '-')}</div><div class="e">${esc(d.note.emitente || '')}</div>
    <div class="v">${typeof d.note.valor_total === 'number' ? money(d.note.valor_total) : ''}
      <button class="del" data-del="${i}" title="Excluir nota">×</button></div></div>`).join('') || '<div style="color:#93a4bd;padding:6px">Nenhuma nota importada.</div>';
  $('notes').querySelectorAll('.card').forEach(el => el.onclick = e => {
    if (e.target.closest('.del')) return;
    selectNote(+el.dataset.i);
  });
  $('notes').querySelectorAll('.del').forEach(b => b.onclick = e => { e.stopPropagation(); excluirNota(+b.dataset.del); });
}
function selectNote(i) {
  S.sel = i; S.tab = 'favoritos'; S.filter = ''; $('filter').value = ''; render();
}
function pintarSelecao() {
  const r = S.range;
  const lo = r ? Math.min(r.r1, r.r2) : 0, hi = r ? Math.max(r.r1, r.r2) : -1;
  const lc = r ? Math.min(r.c1, r.c2) : 0, hc = r ? Math.max(r.c1, r.c2) : -1;
  $('grid').querySelectorAll('tbody td').forEach(td => {
    const tb = td.closest('table');
    const rr = td.parentElement.rowIndex - 1, cc = td.cellIndex;
    td.classList.toggle('sel', !!r && tb && +tb.dataset.ti === S.activeTable && rr >= lo && rr <= hi && cc >= lc && cc <= hc);
  });
}
function textoSelecao() {
  const r = S.range; if (!r) return ''; const rows = [];
  for (let i = Math.min(r.r1, r.r2); i <= Math.max(r.r1, r.r2); i++) {
    const cells = [];
    for (let j = Math.min(r.c1, r.c2); j <= Math.max(r.c1, r.c2); j++) {
      const id = S.cols[j]; cells.push(id ? paraCopiar(cell(id, S.rows[i], S.notes[S.sel]), field(id).fmt) : '');
    }
    rows.push(cells.join('\t'));
  }
  return rows.join('\n');
}
async function copiarSelecao() {
  const r = S.range; if (!r) return;
  const n = (Math.abs(r.r2 - r.r1) + 1) * (Math.abs(r.c2 - r.c1) + 1);
  const ok = await copiarTexto(textoSelecao());
  toast(ok ? `${n} células copiadas. Cole no Excel com Ctrl+V.` : 'Não foi possível copiar.', !ok);
}
async function copiarColuna(id, cols, rows) {
  const f = field(id), alvo = cols || S.cols, linhas = rows || S.rows;
  const texto = linhas.map(r => paraCopiar(cell(id, r, S.notes[S.sel]), f.fmt)).join('\n');
  const ok = await copiarTexto(texto);
  toast(ok ? `Coluna "${f.label}" copiada (${linhas.length} linhas).` : 'Não foi possível copiar.', !ok);
}
function buildTable(cols, rows, d, favDrag) {
  const head = cols.map(id => {
    const f = field(id), on = S.fav.includes(id);
    const moves = favDrag ? `<button class="move" data-mv="-1" data-fav="${esc(id)}" title="Mover para a esquerda">‹</button><button class="move" data-mv="1" data-fav="${esc(id)}" title="Mover para a direita">›</button>` : '';
    return `<th ${favDrag ? `data-fav="${esc(id)}"` : ''}><div class="th-inner"><button class="star ${on ? 'on' : ''}" data-f="${esc(id)}" title="${on ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}">★</button><button class="copy-col" data-k="${esc(id)}" title="Clique para copiar a coluna">${esc(f.label)}</button>${moves}<button class="eye" data-h="${esc(id)}" title="Ocultar esta coluna em todas as abas">👁</button></div></th>`;
  }).join('');
  const body = rows.map(r => '<tr>' + cols.map(id => {
    const v = cell(id, r, d), cls = typeof v === 'number' ? 'num' : '';
    const extra = id.endsWith('.situacao') ? (v === 'DIVERGE' ? ' bad' : (v === 'OK' ? ' ok' : '')) : '';
    return `<td class="${cls}${extra}">${esc(fmt(v, field(id).fmt))}</td>`;
  }).join('') + '</tr>').join('');
  return `<table><thead><tr>${head}</tr></thead><tbody>${body || `<tr><td colspan="${Math.max(cols.length, 1)}">Sem dados</td></tr>`}</tbody></table>`;
}
function render() {
  if (S.sel === null) return;
  S.range = null; S.cols = []; S.rows = []; S.tables = [];
  const d = S.notes[S.sel], tab = TABS.find(t => t.id === S.tab);
  $('title').textContent = `NF-e nº ${d.note.numero} — ${d.note.emitente || ''}`;
  $('meta').textContent = `${d.note.chave} · ${d.note.data_emissao || ''} · ${d.note.arquivo} · ${typeof d.note.valor_total === 'number' ? money(d.note.valor_total) : ''}`;
  $('tabs').innerHTML = TABS.map(t => `<button class="tab ${t.id === S.tab ? 'on' : ''}" data-id="${t.id}">${t.t}</button>`).join('');
  $('tabs').querySelectorAll('.tab').forEach(el => el.onclick = () => { S.tab = el.dataset.id; S.filter = ''; $('filter').value = ''; render(); });

  let html = '', tables = [];
  if (tab.fav) {
    const groups = favoriteGroups(d);
    groups.forEach((g, i) => {
      const term = S.filter.toLowerCase();
      const rows = g.rows.filter(r => !term || JSON.stringify(r).toLowerCase().includes(term));
      html += `<div class="group-title">${esc(g.titulo)}</div>` + buildTable(g.cols, rows, d, true);
      tables.push({ cols: g.cols, rows });
    });
    if (!groups.length) html = '<div class="group-title">Favoritos</div><table><tbody><tr><td>Nenhuma coluna favorita. Clique na ★ de uma coluna em qualquer aba.</td></tr></tbody></table>';
    $('favReset').style.display = 'inline-block';
  } else {
    const cols = colsFor(tab, d), rows = rowsFor(tab, d);
    const term = S.filter.toLowerCase(), filtered = rows.filter(r => !term || JSON.stringify(r).toLowerCase().includes(term));
    html = buildTable(cols, filtered, d, false); tables.push({ cols, rows: filtered });
    $('favReset').style.display = 'none';
  }
  $('count').textContent = `${tables.reduce((a, t) => a + t.rows.length, 0)} linha(s)`;
  $('grid').innerHTML = html; S.tables = tables;
  $('grid').querySelectorAll('table').forEach((tb, ti) => {
    tb.dataset.ti = ti; const info = tables[ti]; if (!info) return;
    tb.querySelectorAll('.copy-col').forEach(b => b.onclick = () => copiarColuna(b.dataset.k, info.cols, info.rows));
    tb.querySelectorAll('.star').forEach(b => b.onclick = () => toggleFav(b.dataset.f));
    tb.querySelectorAll('.eye').forEach(b => b.onclick = () => {
      setHidden(b.dataset.h, true);
      toast(`Coluna "${field(b.dataset.h).label}" oculta em todas as abas. Use "Ocultar colunas" para restaurar.`);
    });
    if (tab.fav) {
      tb.querySelectorAll('.move').forEach(b => b.onclick = e => { e.stopPropagation(); moveFavBy(b.dataset.fav, +b.dataset.mv); });
      tb.querySelectorAll('th[data-fav]').forEach(th => {
        th.draggable = true; th.title = 'Arraste para reordenar (use ‹ › como alternativa)';
        th.ondragstart = e => {
          S.colDragging = true;
          e.dataTransfer.setData(FAV_MIME, th.dataset.fav);
          e.dataTransfer.setData('text/plain', th.dataset.fav);
          e.dataTransfer.effectAllowed = 'move';
          th.classList.add('dragging'); e.stopPropagation();
        };
        th.ondragend = () => { S.colDragging = false; th.classList.remove('dragging'); clearDropMarks(); };
        const ehColuna = e => S.colDragging || (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes(FAV_MIME));
        const marcar = e => {
          if (!ehColuna(e)) return;
          e.preventDefault(); e.stopPropagation();
          if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
          const r = th.getBoundingClientRect();
          clearDropMarks();
          th.classList.add('over-drag', e.clientX > r.left + r.width / 2 ? 'drop-after' : 'drop-before');
        };
        th.ondragenter = marcar;
        th.ondragover = marcar;
        th.ondragleave = e => { if (!th.contains(e.relatedTarget)) th.classList.remove('over-drag', 'drop-before', 'drop-after'); };
        th.ondrop = e => {
          if (!ehColuna(e)) return;
          e.preventDefault(); e.stopPropagation();
          const r = th.getBoundingClientRect(), after = e.clientX > r.left + r.width / 2;
          const from = e.dataTransfer.getData(FAV_MIME) || e.dataTransfer.getData('text/plain');
          clearDropMarks(); S.colDragging = false;
          if (from) moveFavTo(from, th.dataset.fav, after);
        };
      });
    }
  });
  $('empty').style.display = 'none'; $('detail').style.display = 'block'; renderNotes();
  if ($('colsPanel') && !$('colsPanel').hidden) renderColsPanel();
}
function showEmpty() { $('empty').style.display = 'block'; $('detail').style.display = 'none'; renderNotes(); }

/* ---------- Importação e exclusão ---------- */
async function importFiles(files) {
  let ok = 0, dup = 0, err = 0;
  for (const f of files) {
    try {
      const d = parseXML(await f.text(), f.name);
      if (S.notes.some(n => n.note.chave === d.note.chave)) { dup++; continue; }
      if (S.db) { try { await IDB.put(S.db, d); } catch (e) { toast('Aviso: não foi possível salvar no navegador (' + e.message + ').', true); } }
      S.notes.push(d); ok++;
    } catch (e) { err++; toast(f.name + ': ' + e.message, true); }
  }
  if (ok) { S.sel = S.notes.length - 1; S.tab = 'favoritos'; render(); }
  else if (dup && !S.notes.length) showEmpty();
  if (ok || dup) toast(`${ok} nota(s) importada(s)${dup ? `, ${dup} duplicada(s) mantida(s)` : ''}${err ? `, ${err} erro(s)` : ''}.`);
}
async function excluirNota(i) {
  const d = S.notes[i]; if (!d) return;
  if (S.db) { try { await IDB.del(S.db, d.note.chave); } catch (e) { toast('Erro ao excluir do navegador.', true); } }
  S.notes.splice(i, 1);
  if (!S.notes.length) { S.sel = null; showEmpty(); }
  else { S.sel = Math.min(i, S.notes.length - 1); S.tab = 'favoritos'; render(); }
  toast('Nota excluída. Favoritos preservados.');
}
async function excluirTodas() {
  if (!S.notes.length) return;
  if (!confirm('Excluir todas as notas armazenadas neste navegador?')) return;
  if (S.db) { try { await IDB.clear(S.db); } catch (e) { toast('Erro ao limpar o armazenamento.', true); } }
  S.notes = []; S.sel = null; showEmpty(); toast('Todas as notas foram excluídas. Favoritos preservados.');
}

/* ---------- Exportação ---------- */
function sheet(wb, name, cols, rows) {
  const ws = wb.addWorksheet(name.slice(0, 31));
  ws.columns = cols.map(id => ({ header: field(id).label, key: id, width: Math.min(Math.max(field(id).label.length + 4, 14), 55) }));
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
  rows.forEach((r, i) => ws.addRow(Object.fromEntries(cols.map(id => [id, cell(id, r, r.__note)]))));
  cols.forEach((id, i) => {
    const f = field(id).fmt;
    if (f) ws.getColumn(i + 1).eachCell({ includeEmpty: false }, c => { if (typeof c.value === 'number') c.numFmt = f; });
  });
  ws.views = [{ state: 'frozen', ySplit: 1 }];
  if (rows.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: rows.length + 1, column: cols.length } };
  return ws;
}
function unionCols(tab, notes) {
  const ids = [];
  notes.forEach(d => allColsFor(tab, d).forEach(id => { if (!ids.includes(id)) ids.push(id); }));
  return ids.filter(id => !isHidden(id));
}
function saveWorkbook(wb, filename) {
  return wb.xlsx.writeBuffer().then(buf => {
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast('XLSX baixado!');
  }).catch(e => toast('Erro ao gerar o XLSX: ' + e.message, true));
}
async function exportar(todos) {
  if (!S.notes.length) { toast('Importe pelo menos um XML', true); return; }
  if (typeof ExcelJS === 'undefined') { toast('Biblioteca do Excel não carregou (internet?)', true); return; }
  const alvos = todos ? S.notes : [S.notes[S.sel]], wb = new ExcelJS.Workbook(); wb.creator = 'Extrator NF-e';
  const favCols = [...new Set(favoriteGroups(alvos[0]).flatMap(g => g.cols))];
  const favRows = []; alvos.forEach(d => favoriteGroups(d).forEach(g => g.rows.forEach(r => favRows.push({ ...r, __note: d, __group: g.titulo }))));
  sheet(wb, 'Favoritos', favCols, favRows);
  TABS.filter(t => !t.fav).forEach(tab => {
    const cols = unionCols(tab, alvos), rows = [];
    alvos.forEach(d => rowsFor(tab, d).forEach(r => rows.push({ ...r, __note: d })));
    if (cols.length && rows.length) sheet(wb, tab.t, cols, rows);
  });
  await saveWorkbook(wb, todos ? 'Todas-Notas-NFe.xlsx' : alvos[0].note.chave + '-NFe.xlsx');
}
async function exportarFavoritos() {
  if (S.sel === null) { toast('Selecione uma nota primeiro.', true); return; }
  if (typeof ExcelJS === 'undefined') { toast('Biblioteca do Excel não carregou (internet?)', true); return; }
  const d = S.notes[S.sel], wb = new ExcelJS.Workbook(); wb.creator = 'Extrator NF-e';
  const grupos = favoriteGroups(d);
  if (!grupos.length) { toast('Nenhuma coluna favorita visível para exportar.', true); return; }
  grupos.forEach((g, i) => {
    const name = i === 0 ? 'Favoritos' : ('Fav - ' + g.titulo).slice(0, 31);
    sheet(wb, name, g.cols, g.rows.map(r => ({ ...r, __note: d })));
  });
  await saveWorkbook(wb, 'Favoritos-NFe.xlsx');
}

/* ---------- Eventos ---------- */
$('file').onchange = e => { importFiles([...e.target.files]); e.target.value = ''; };
$('btnImport').onclick = () => $('file').click();
$('btnImportEmpty').onclick = () => $('file').click();
$('btnXlsx').onclick = () => exportar(false);
$('btnAll').onclick = () => exportar(true);
$('btnFavXlsx').onclick = () => exportarFavoritos();
$('favReset').onclick = () => { S.fav = DEFAULT_FAV.slice(); saveFavorites(); toast('Favoritos padrão restaurados.'); render(); };
$('btnCols').onclick = e => {
  e.stopPropagation();
  const p = $('colsPanel'); p.hidden = !p.hidden;
  if (!p.hidden) renderColsPanel(); else p.removeAttribute('style');
};
$('colsPanel').onclick = e => e.stopPropagation();
window.addEventListener('resize', posicionarColsPanel);
document.querySelector('main').addEventListener('scroll', () => { const p = $('colsPanel'); if (p && !p.hidden) p.hidden = true; });
document.addEventListener('click', e => {
  const p = $('colsPanel');
  if (p && !p.hidden && !e.target.closest('.cols-wrap')) p.hidden = true;
});
$('delAll').onclick = excluirTodas;
$('filter').oninput = e => { S.filter = e.target.value; render(); };
const celula = e => e.target.closest && e.target.closest('td');
$('grid').addEventListener('mousedown', e => {
  const td = celula(e); if (!td) return;
  const tb = td.closest('table'); S.activeTable = tb ? +tb.dataset.ti : 0;
  const info = S.tables[S.activeTable]; if (!info) return;
  S.cols = info.cols; S.rows = info.rows;
  const r = td.parentElement.rowIndex - 1, c = td.cellIndex;
  if (e.shiftKey && S.range) { S.range.r2 = r; S.range.c2 = c; } else S.range = { r1: r, c1: c, r2: r, c2: c };
  S.selecting = true; pintarSelecao(); e.preventDefault();
});
$('grid').addEventListener('mousemove', e => {
  if (!S.selecting) return; const td = celula(e); if (!td) return;
  S.range.r2 = td.parentElement.rowIndex - 1; S.range.c2 = td.cellIndex; pintarSelecao();
});
document.addEventListener('mouseup', () => { S.selecting = false; });
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && S.range) { e.preventDefault(); copiarSelecao(); }
  if (e.key === 'Escape' && S.range) { S.range = null; pintarSelecao(); }
});
let depth = 0;
function fileDrag(e) {
  if (S.colDragging || !e.dataTransfer) return false;
  const types = Array.from(e.dataTransfer.types || []);
  return types.includes('Files') || (e.dataTransfer.files && e.dataTransfer.files.length > 0);
}
window.addEventListener('dragenter', e => {
  if (!fileDrag(e)) return;
  e.preventDefault(); depth++; $('dropOverlay').classList.add('show');
});
window.addEventListener('dragover', e => {
  if (!fileDrag(e)) return;
  e.preventDefault(); e.dataTransfer.dropEffect = 'copy';
});
window.addEventListener('dragleave', e => {
  if (S.colDragging || !fileDrag(e)) return;
  e.preventDefault(); depth = Math.max(0, depth - 1); if (!depth) $('dropOverlay').classList.remove('show');
});
window.addEventListener('drop', async e => {
  if (S.colDragging || Array.from(e.dataTransfer?.types || []).includes(FAV_MIME)) { e.preventDefault(); return; }
  e.preventDefault(); depth = 0; $('dropOverlay').classList.remove('show');
  await importFiles([...e.dataTransfer.files]);
});

/* ---------- Início ---------- */
(async () => {
  S.fav = loadFavorites();
  S.hidden = loadHidden();
  try { S.db = await IDB.open(); S.notes = await IDB.all(S.db); }
  catch (e) { S.storageOk = false; toast('Armazenamento local indisponível: as notas valem só nesta sessão.', true); }
  if (S.notes.length) { S.sel = 0; S.tab = 'favoritos'; render(); } else showEmpty();
})();
