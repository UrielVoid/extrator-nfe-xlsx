const NFE_COLS = [
  ['codigo', 'Código Produto', 'text'],
  ['descricao', 'Descrição', 'text'],
  ['valor_unitario', 'Valor Unitário', 'currency'],
  ['base_icms', 'Base ICMS', 'currency'],
  ['aliq_icms', 'Alíquota ICMS', 'percent'],
  ['valor_icms', 'Valor ICMS', 'currency'],
  ['aliq_ipi', 'Alíquota IPI', 'percent'],
  ['valor_ipi', 'Valor IPI', 'currency'],
  ['valor_pis', 'PIS', 'currency'],
  ['valor_cofins', 'COFINS', 'currency'],
];

const ITEM_COLS = [
  ['numero_item', 'Item', 'int'],
  ['codigo', 'Código Produto', 'text'],
  ['descricao', 'Descrição', 'text'],
  ['ncm', 'NCM', 'text'],
  ['cfop', 'CFOP', 'text'],
  ['cst_icms', 'CST/CSOSN ICMS', 'text'],
  ['unidade', 'Unidade', 'text'],
  ['quantidade', 'Quantidade', 'quantity'],
  ['valor_unitario', 'Valor Unitário', 'currency'],
  ['valor_total', 'Valor Total', 'currency'],
  ['valor_desconto', 'Desconto', 'currency'],
  ['base_icms', 'Base ICMS', 'currency'],
  ['aliq_icms', 'Alíquota ICMS', 'percent'],
  ['valor_icms', 'Valor ICMS', 'currency'],
  ['base_ipi', 'Base IPI', 'currency'],
  ['aliq_ipi', 'Alíquota IPI', 'percent'],
  ['valor_ipi', 'Valor IPI', 'currency'],
  ['base_ii', 'Base II', 'currency'],
  ['valor_ii', 'Valor II', 'currency'],
  ['base_pis', 'Base PIS', 'currency'],
  ['aliq_pis', 'Alíquota PIS', 'percent'],
  ['valor_pis', 'PIS', 'currency'],
  ['base_cofins', 'Base COFINS', 'currency'],
  ['aliq_cofins', 'Alíquota COFINS', 'percent'],
  ['valor_cofins', 'COFINS', 'currency'],
];

const LABELS = Object.fromEntries([...NFE_COLS, ...ITEM_COLS].map(c => [c[0], c[1]]));
const FORMATS = Object.fromEntries([...NFE_COLS, ...ITEM_COLS].map(c => [c[0], c[2]]));

const TABS = [
  { id: 'nfe', title: 'NF-e', key: 'items', cols: NFE_COLS, star: 'NF-e' },
  { id: 'itens', title: 'Itens', key: 'items', cols: ITEM_COLS, star: 'Itens' },
  { id: 'impostos', title: 'Impostos', key: 'taxes' },
  { id: 'notas', title: 'Notas', key: 'note', single: true },
  { id: 'partes', title: 'Partes', key: 'parties' },
  { id: 'faturas', title: 'Faturas', key: 'invoices' },
  { id: 'pagamentos', title: 'Pagamentos', key: 'payments' },
  { id: 'volumes', title: 'Volumes', key: 'volumes' },
  { id: 'observacoes', title: 'Observações', key: 'observations' },
  { id: 'totais', title: 'Totais', key: 'totals', single: true },
  { id: 'validacao', title: 'Validação', key: 'validation' },
  { id: 'favoritos', title: 'Favoritos', key: 'items', favorite: true },
  { id: 'completo', title: 'Completo', key: 'complete', cols: [['xpath', 'XPath', 'text'], ['valor', 'Valor', 'text'], ['atributos', 'Atributos', 'text']] },
];

const state = { notes: [], selected: null, payload: null, favorites: [], tab: 'nfe', filter: '' };

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function money(v) {
  return Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
function fmt(v, type) {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v !== 'number') return String(v);
  if (type === 'currency') return money(v);
  if (type === 'percent') return (v * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
  if (type === 'quantity') return v.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  return String(v);
}
function guessFormat(key) {
  const k = String(key).toLowerCase();
  if (['aliq', 'picms', 'pipi', 'ppis', 'pcofins', 'pib', 'pcbs'].some(x => k.includes(x))) return 'percent';
  if (['valor', 'vbc', 'vicms', 'vipi', 'vpis', 'vcofins', 'vii', 'vprod', 'vnf', 'voutro', 'vdesc', 'vfrete', 'vseg', 'vst'].some(x => k.includes(x))) return 'currency';
  if (k.includes('quantidade') || /^q\w+$/.test(k)) return 'quantity';
  return 'text';
}
function pretty(key) {
  if (LABELS[key]) return LABELS[key];
  return String(key).replace(/_/g, ' ').replace(/\./g, ' / ').replace(/\b\w/g, c => c.toUpperCase());
}
async function api(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).detail || res.statusText);
  return res.status === 204 ? null : res.json();
}
function toast(msg, error = false) {
  const el = $('toast');
  el.textContent = msg;
  el.className = 'toast' + (error ? ' error' : '');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.add('hidden'), 5000);
}
function setStatus(text) { $('status').textContent = text; }

async function loadNotes(selectFirst = false) {
  state.notes = await api('/api/notes');
  $('noteCount').textContent = state.notes.length;
  renderNotes();
  if (selectFirst && state.notes.length) await selectNote(state.notes[0].chave);
}
function renderNotes() {
  const term = $('searchNotes').value.toLowerCase();
  const list = state.notes.filter(n => [n.numero, n.emitente, n.chave, n.arquivo].join(' ').toLowerCase().includes(term));
  $('notesList').innerHTML = list.map(n => `
    <div class="note-card ${state.selected === n.chave ? 'active' : ''}" data-chave="${esc(n.chave)}">
      <div class="n">NF ${esc(n.numero)} · Série ${esc(n.serie || '-')}</div>
      <div class="e" title="${esc(n.emitente)}">${esc(n.emitente || '—')}</div>
      <div class="v">${typeof n.valor_total === 'number' ? money(n.valor_total) : ''}</div>
    </div>`).join('') || '<div style="color:#888;padding:8px">Nenhuma nota encontrada.</div>';
  $('notesList').querySelectorAll('.note-card').forEach(el => el.onclick = () => selectNote(el.dataset.chave));
}
async function selectNote(chave) {
  setStatus('Carregando nota...');
  state.selected = chave;
  state.payload = await api('/api/notes/' + encodeURIComponent(chave));
  state.filter = '';
  $('rowFilter').value = '';
  state.tab = 'nfe';
  renderNotes();
  renderDetail();
  setStatus('Nota carregada');
}
function renderDetail() {
  const n = state.payload.note;
  const bad = state.payload.validation.some(v => v.situacao === 'DIVERGE');
  $('noteTitle').textContent = `NF-e nº ${n.numero} — ${n.emitente || ''}`;
  $('noteMeta').textContent = `Chave ${n.chave} · ${n.data_emissao || ''} · ${n.arquivo} · Valor ${n.valor_total != null ? money(n.valor_total) : '-'} · Validação ${bad ? 'com divergência' : 'OK'}`;
  $('emptyState').classList.add('hidden');
  $('detail').classList.remove('hidden');
  $('tabs').innerHTML = TABS.map(t => `<button class="tab ${t.id === state.tab ? 'active' : ''}" data-tab="${t.id}">${t.title}</button>`).join('');
  $('tabs').querySelectorAll('.tab').forEach(el => el.onclick = () => { state.tab = el.dataset.tab; renderDetail(); });
  renderTable();
}
function tabData(tab) {
  let rows = tab.single ? [state.payload[tab.key]] : (state.payload[tab.key] || []);
  if (tab.favorite) {
    const selected = state.favorites.filter(f => ['NF-e', 'Itens'].includes(f.sheet)).map(f => f.field);
    return { cols: selected.map(f => [f, pretty(f), FORMATS[f] || 'text']), rows };
  }
  let cols = tab.cols;
  if (!cols) {
    const keys = [];
    rows.slice(0, 200).forEach(r => Object.keys(r || {}).forEach(k => { if (!keys.includes(k)) keys.push(k); }));
    cols = keys.map(k => [k, pretty(k), FORMATS[k] || guessFormat(k)]);
  }
  return { cols, rows };
}
function renderTable() {
  const tab = TABS.find(t => t.id === state.tab);
  const { cols, rows } = tabData(tab);
  const term = state.filter.toLowerCase();
  const filtered = rows.filter(r => !term || JSON.stringify(r).toLowerCase().includes(term));
  $('rowCount').textContent = `${filtered.length} de ${rows.length} linhas`;

  const head = cols.map(([key, label, type]) => {
    const star = tab.star ? `<button class="star ${state.favorites.some(f => f.sheet === tab.star && f.field === key) ? 'on' : ''}" data-field="${esc(key)}" title="Favoritar coluna">★</button>` : '';
    return `<th><div class="th-inner">${star}<span>${esc(label)}</span></div></th>`;
  }).join('');
  const body = filtered.map(r => '<tr>' + cols.map(([key, , type]) => {
    const v = r ? r[key] : '';
    const cls = (type === 'currency' || type === 'percent' || type === 'quantity' || type === 'int') ? 'num' : '';
    let extra = '';
    if (key === 'situacao' || key.toLowerCase().includes('situa')) extra = v === 'DIVERGE' ? ' bad' : (v === 'OK' ? ' ok' : '');
    return `<td class="${cls}${extra}">${esc(fmt(v, type))}</td>`;
  }).join('') + '</tr>').join('');

  $('tableArea').innerHTML = `<table><thead><tr>${head}</tr></thead><tbody>${body || `<tr><td colspan="${Math.max(cols.length, 1)}">Sem dados nesta aba.</td></tr>`}</tbody></table>`;
  $('tableArea').querySelectorAll('.star').forEach(btn => btn.onclick = () => toggleFavorite(tab.star, btn.dataset.field));
}
async function toggleFavorite(sheet, field) {
  state.favorites = await api('/api/favorites', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sheet, field }),
  });
  renderTable();
}

async function importarArquivos(files) {
  if (!files.length) return;
  const form = new FormData();
  files.forEach(f => form.append('files', f));
  setStatus('Importando XMLs...');
  try {
    const r = await api('/api/import-files', { method: 'POST', body: form });
    toast(`${r.inseridas} inseridas, ${r.atualizadas} atualizadas, ${r.ignoradas} ignoradas${r.erros.length ? `, ${r.erros.length} erros` : ''}`);
    if (r.erros.length) console.warn(r.erros);
    await loadNotes(true);
  } catch (err) { toast(err.message, true); }
  setStatus('Pronto');
}

$('fileInput').addEventListener('change', async e => {
  await importarArquivos([...e.target.files]);
  e.target.value = '';
});
$('dropZone').addEventListener('click', () => $('fileInput').click());

async function arquivosDoDrop(dataTransfer) {
  const files = [];
  const seen = new Set();

  async function walk(entry, prefix) {
    if (!entry) return;
    if (entry.isFile) {
      if (!entry.name.toLowerCase().endsWith('.xml')) return;
      const key = entry.fullPath || prefix + entry.name;
      if (seen.has(key)) return;
      seen.add(key);
      const file = await new Promise((resolve, reject) => entry.file(resolve, reject));
      Object.defineProperty(file, 'relativePath', { value: prefix + entry.name });
      files.push(file);
    } else if (entry.isDirectory) {
      const reader = entry.createReader();
      for (;;) {
        const children = await new Promise((resolve, reject) => reader.readEntries(resolve, reject));
        if (!children.length) break;
        for (const child of children) await walk(child, prefix + entry.name + '/');
      }
    }
  }

  const entries = [...dataTransfer.items]
    .map(item => item.webkitGetAsEntry ? item.webkitGetAsEntry() : null)
    .filter(Boolean);
  if (entries.length) {
    for (const entry of entries) await walk(entry, '');
  } else {
    for (const file of dataTransfer.files) {
      const key = file.relativePath || file.name;
      if (file.name.toLowerCase().endsWith('.xml') && !seen.has(key)) {
        seen.add(key);
        files.push(file);
      }
    }
  }
  return files;
}

let dragDepth = 0;
window.addEventListener('dragenter', e => {
  e.preventDefault();
  dragDepth++;
  $('dropOverlay').classList.remove('hidden');
  $('dropZone').classList.add('over');
});
window.addEventListener('dragover', e => {
  e.preventDefault();
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
});
window.addEventListener('dragleave', e => {
  e.preventDefault();
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) {
    $('dropOverlay').classList.add('hidden');
    $('dropZone').classList.remove('over');
  }
});
window.addEventListener('drop', async e => {
  e.preventDefault();
  dragDepth = 0;
  $('dropOverlay').classList.add('hidden');
  $('dropZone').classList.remove('over');
  try {
    const files = await arquivosDoDrop(e.dataTransfer);
    if (!files.length) { toast('Nenhum arquivo .xml encontrado no arraste.', true); return; }
    await importarArquivos(files);
  } catch (err) { toast('Erro ao importar arraste: ' + err.message, true); }
});

$('folderBtn').addEventListener('click', async () => {
  const path = prompt('Caminho da pasta com os XMLs:');
  if (!path) return;
  setStatus('Importando pasta...');
  try {
    const r = await api('/api/import-folder', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path }),
    });
    toast(`${r.inseridas} inseridas, ${r.atualizadas} atualizadas${r.erros.length ? `, ${r.erros.length} erros` : ''}`);
    await loadNotes(true);
  } catch (err) { toast(err.message, true); }
  setStatus('Pronto');
});

$('exportAllBtn').addEventListener('click', () => { window.location.href = '/api/export-all'; });
$('downloadBtn').addEventListener('click', () => { window.location.href = '/api/export/' + encodeURIComponent(state.selected); });
$('openBtn').addEventListener('click', async () => {
  try {
    const r = await api('/api/open/' + encodeURIComponent(state.selected), { method: 'POST' });
    toast(r.mensagem || 'Planilha gerada.');
  } catch (err) { toast(err.message, true); }
});
$('deleteBtn').addEventListener('click', async () => {
  if (!confirm('Excluir esta nota do catálogo?')) return;
  await api('/api/notes/' + encodeURIComponent(state.selected), { method: 'DELETE' });
  state.selected = null; state.payload = null;
  $('detail').classList.add('hidden');
  $('emptyState').classList.remove('hidden');
  await loadNotes();
  toast('Nota excluída.');
});
$('searchNotes').addEventListener('input', renderNotes);
$('rowFilter').addEventListener('input', e => { state.filter = e.target.value; renderTable(); });

(async () => {
  try {
    state.favorites = await api('/api/favorites');
    await loadNotes();
  } catch (err) { toast('Erro ao iniciar: ' + err.message, true); }
})();
