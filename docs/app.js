const CURRENCY='"R$" #,##0.00', PERCENT='0.00%', QTD='#,##0.0000';
const NFE=[['codigo','Código Produto',''],['descricao','Descrição',''],['valor_unitario','Valor Unitário',CURRENCY],
 ['base_icms','Base ICMS',CURRENCY],['aliq_icms','Alíquota ICMS',PERCENT],['valor_icms','Valor ICMS',CURRENCY],
 ['aliq_ipi','Alíquota IPI',PERCENT],['valor_ipi','Valor IPI',CURRENCY],['valor_pis','PIS',CURRENCY],['valor_cofins','COFINS',CURRENCY]];
const ITENS=[['numero_item','Item','0'],['codigo','Código Produto',''],['descricao','Descrição',''],['ncm','NCM',''],['cfop','CFOP',''],
 ['unidade','Unidade',''],['quantidade','Quantidade',QTD],['valor_unitario','Valor Unitário',CURRENCY],['valor_total','Valor Total',CURRENCY],
 ['base_icms','Base ICMS',CURRENCY],['aliq_icms','Alíquota ICMS',PERCENT],['valor_icms','Valor ICMS',CURRENCY],
 ['aliq_ipi','Alíquota IPI',PERCENT],['valor_ipi','Valor IPI',CURRENCY],['valor_pis','PIS',CURRENCY],['valor_cofins','COFINS',CURRENCY]];
const LABEL=Object.fromEntries([...NFE,...ITENS].map(c=>[c[0],c[1]]));
const FMT=Object.fromEntries([...NFE,...ITENS].map(c=>[c[0],c[2]]));
const TABS=[{id:'nfe',t:'NF-e',k:'items',cols:NFE,star:'NF-e'},{id:'itens',t:'Itens',k:'items',cols:ITENS,star:'Itens'},
 {id:'impostos',t:'Impostos',k:'taxes'},{id:'notas',t:'Notas',k:'note',single:1},{id:'partes',t:'Partes',k:'parties'},
 {id:'faturas',t:'Faturas',k:'invoices'},{id:'pagamentos',t:'Pagamentos',k:'payments'},{id:'volumes',t:'Volumes',k:'volumes'},
 {id:'observacoes',t:'Observações',k:'observations'},{id:'totais',t:'Totais',k:'totals',single:1},
 {id:'validacao',t:'Validação',k:'validation'},{id:'favoritos',t:'Favoritos',k:'items',fav:1},
 {id:'completo',t:'Completo',k:'complete',cols:[['xpath','XPath',''],['valor','Valor',''],['atributos','Atributos','']]}];
const S={notes:[],sel:null,tab:'nfe',filter:'',fav:JSON.parse(localStorage.getItem('nf_fav')||'[]'),range:null,selecting:false};
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>Number(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
function paraCopiar(v,f){if(v===null||v===undefined||v==='')return'';if(typeof v!=='number')return String(v);
 if(f===PERCENT)return(v*100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+'%';
 if(f===CURRENCY)return v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
 if(f===QTD)return v.toLocaleString('pt-BR',{minimumFractionDigits:4,maximumFractionDigits:4});return String(v)}
async function copiarTexto(texto){try{await navigator.clipboard.writeText(texto);return true}catch(e){
 const ta=document.createElement('textarea');ta.value=texto;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();
 let ok=false;try{ok=document.execCommand('copy')}catch(e){}document.body.removeChild(ta);return ok}}
function pintarSelecao(){const g=$('grid');if(!g)return;
 const r=S.range;const lo=r?Math.min(r.r1,r.r2):0,hi=r?Math.max(r.r1,r.r2):-1;
 const lc=r?Math.min(r.c1,r.c2):0,hc=r?Math.max(r.c1,r.c2):-1;
 g.querySelectorAll('tbody td').forEach(td=>{const rr=td.parentElement.rowIndex-1,cc=td.cellIndex;
  td.classList.toggle('sel',!!r&&rr>=lo&&rr<=hi&&cc>=lc&&cc<=hc)})}
function textoSelecao(){const r=S.range;if(!r)return'';const rows=[];
 for(let i=Math.min(r.r1,r.r2);i<=Math.max(r.r1,r.r2);i++){const cells=[];
  for(let j=Math.min(r.c1,r.c2);j<=Math.max(r.c1,r.c2);j++){const col=S.cols[j],row=S.rows[i];
   cells.push(col&&row?paraCopiar(row[col[0]],col[2]):'')}rows.push(cells.join('\t'))}return rows.join('\n')}
async function copiarSelecao(){const r=S.range;if(!r)return;const n=(Math.abs(r.r2-r.r1)+1)*(Math.abs(r.c2-r.c1)+1);
 const ok=await copiarTexto(textoSelecao());toast(ok?`${n} células copiadas. Cole no Excel com Ctrl+V.`:'Não foi possível copiar.',!ok)}
async function copiarColuna(k){const col=S.cols.find(c=>c[0]===k);if(!col)return;
 const texto=S.rows.map(r=>paraCopiar(r?r[k]:'',col[2])).join('\n');
 const ok=await copiarTexto(texto);
 toast(ok?`Coluna "${col[1]}" copiada (${S.rows.length} linhas).`:'Não foi possível copiar. Verifique as permissões do navegador.',!ok)}
function fmt(v,t){if(v===null||v===undefined||v==='')return'';if(typeof v!=='number')return String(v);
 if(t===CURRENCY)return money(v);if(t===PERCENT)return(v*100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+'%';
 if(t===QTD)return v.toLocaleString('pt-BR',{minimumFractionDigits:4,maximumFractionDigits:4});return String(v)}
function guess(k){k=String(k).toLowerCase();if(['aliq','picms','pipi','ppis','pcofins','pib','pcbs'].some(x=>k.includes(x)))return PERCENT;
 if(['valor','vbc','vicms','vipi','vpis','vcofins','vii','vprod','vnf','voutro','vdesc','vfrete','vseg'].some(x=>k.includes(x)))return CURRENCY;
 if(k.includes('quantidade')||/^q\w+$/.test(k))return QTD;return''}
function pretty(k){return LABEL[k]||String(k).replace(/_/g,' ').replace(/\./g,' / ').replace(/\b\w/g,c=>c.toUpperCase())}
function toast(m,e){const t=$('toast');t.textContent=m;t.className=e?'err':'';t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>t.style.display='none',5000)}
const kids=(el,n)=>el?Array.from(el.children).filter(c=>c.localName===n):[];
const find1=(el,n)=>el?el.getElementsByTagNameNS('*',n)[0]||null:null;
function tx(el,n){const e=find1(el,n);return e&&e.textContent?e.textContent.trim():''}
function nm(el,n){const s=tx(el,n);if(!s)return null;const v=Number(s.replace(',','.'));return Number.isFinite(v)?v:null}
function flat(el,prefix='',num=false){const out={};
 const walk=(node,base)=>{const children=Array.from(node.children);
  const counts={};children.forEach(c=>counts[c.localName]=(counts[c.localName]||0)+1);const seen={};
  children.forEach(c=>{const tag=c.localName;seen[tag]=(seen[tag]||0)+1;
   const name=counts[tag]>1?tag+'['+seen[tag]+']':tag;const path=base?base+'.'+name:name;
   if(c.children.length)walk(c,path);else{const v=c.textContent.trim();out[path]=num&&/^[+-]?\d+(\.\d+)?$/.test(v)?Number(v):v}
   Array.from(c.attributes).forEach(a=>out[path+'.@'+a.name]=a.value)})};
 if(el)walk(el,prefix);return out}
function flatList(el,base){const out=[];
 const walk=(node,path)=>{const counts={};Array.from(node.children).forEach(c=>counts[c.localName]=(counts[c.localName]||0)+1);const seen={};
  Array.from(node.children).forEach(c=>{const tag=c.localName;seen[tag]=(seen[tag]||0)+1;
   const name=counts[tag]>1?tag+'['+seen[tag]+']':tag;const p=path+'/'+name;
   if(c.children.length)walk(c,p);else out.push({xpath:p,valor:c.textContent.trim(),atributos:Array.from(c.attributes).map(a=>a.name+'='+a.value).join(' ')});
   Array.from(c.attributes).forEach(a=>out.push({xpath:p+'/@'+a.name,valor:a.value,atributos:''}))})};
 if(el)walk(el,base);return out}
function parseXML(text,filename){const doc=new DOMParser().parseFromString(text,'application/xml');
 if(doc.querySelector('parsererror'))throw new Error('XML inválido');const root=doc.documentElement;
 const inf=find1(root,'infNFe')||root,prot=find1(root,'infProt');
 const ide=find1(inf,'ide'),emit=find1(inf,'emit'),dest=find1(inf,'dest'),total=find1(inf,'total'),transp=find1(inf,'transp');
 const totals=flat(total,'',true);
 const chave=(inf.getAttribute('Id')||'').replace('NFe','')||tx(prot,'chNFe')||filename.replace(/\.xml$/i,'').split('-')[0];
 const note={chave,arquivo:filename,tipo:root.localName,numero:tx(ide,'nNF'),serie:tx(ide,'serie'),modelo:tx(ide,'mod'),
  natureza_operacao:tx(ide,'natOp'),data_emissao:tx(ide,'dhEmi')||tx(ide,'dEmi'),emitente:tx(emit,'xNome'),
  cnpj_emitente:tx(emit,'CNPJ')||tx(emit,'CPF'),destinatario:tx(dest,'xNome'),valor_total:totals['ICMSTot.vNF']??null,
  valor_produtos:totals['ICMSTot.vProd']??null,protocolo:tx(prot,'nProt')};
 const items=[],taxes=[];
 kids(inf,'det').forEach((det,idx)=>{const prod=find1(det,'prod'),imp=find1(det,'imposto');
  const g=n=>kids(imp,n)[0],det2=(group,pref)=>group?Array.from(group.children).find(c=>c.localName.startsWith(pref)):null;
  const icms=det2(g('ICMS'),'ICMS'),ipi=det2(g('IPI'),'IPI'),ii=g('II'),pis=det2(g('PIS'),'PIS'),cof=det2(g('COFINS'),'COFINS');
  const item={numero_item:Number(det.getAttribute('nItem')||idx+1),codigo:tx(prod,'cProd'),descricao:tx(prod,'xProd'),
   ncm:tx(prod,'NCM'),cfop:tx(prod,'CFOP'),cst_icms:tx(icms,'CST')||tx(icms,'CSOSN'),unidade:tx(prod,'uCom'),
   quantidade:nm(prod,'qCom'),valor_unitario:nm(prod,'vUnCom'),valor_total:nm(prod,'vProd'),valor_desconto:nm(prod,'vDesc'),
   base_icms:nm(icms,'vBC'),aliq_icms:(nm(icms,'pICMS')??null)/100||null,valor_icms:nm(icms,'vICMS'),
   base_ipi:nm(ipi,'vBC'),aliq_ipi:(nm(ipi,'pIPI')??null)/100||null,valor_ipi:nm(ipi,'vIPI'),
   base_ii:nm(ii,'vBC'),valor_ii:nm(ii,'vII'),base_pis:nm(pis,'vBC'),valor_pis:nm(pis,'vPIS'),
   base_cofins:nm(cof,'vBC'),valor_cofins:nm(cof,'vCOFINS')};
  ['aliq_icms','aliq_ipi'].forEach(k=>{if(!isFinite(item[k]))item[k]=null});
  items.push(item);
  const t={numero_item:item.numero_item,codigo:item.codigo};Array.from(imp?imp.children:[]).forEach(c=>Object.assign(t,flat(c,c.localName,true)));taxes.push(t)});
 const parties=[];[['emit','Emitente'],['dest','Destinatário'],['retirada','Retirada'],['entrega','Entrega']].forEach(([tag,label])=>{
  const e=find1(inf,tag);if(e)parties.push({tipo:label,...flat(e)})});
 const transporta=find1(transp,'transporta');if(transporta)parties.push({tipo:'Transportadora',...flat(transporta)});
 const cobr=find1(inf,'cobr'),invoices=[];
 if(cobr){const fat=flat(find1(cobr,'fat'));if(Object.keys(fat).length)invoices.push({tipo:'Fatura',...fat});
  kids(cobr,'dup').forEach(d=>invoices.push({tipo:'Duplicata',...flat(d)}))}
 const payments=kids(inf,'pag').map(p=>flat(p)),volumes=find1(transp,'vol')?kids(transp,'vol').map(v=>flat(v)):[];
 const observations=[],adic=find1(inf,'infAdic');if(adic)observations.push({tipo:'Observações',...flat(adic)});
 kids(inf,'procRef').forEach(p=>observations.push({tipo:'Processo',...flat(p)}));
 if(prot)observations.push({tipo:'Protocolo',...flat(prot)});
 const complete=flatList(inf,'infNFe');if(prot)complete.push(...flatList(prot,'protNFe'));
 const sum=k=>Math.round(items.reduce((a,i)=>a+(i[k]||0),0)*100)/100;
 const validation=[];
 [['Valor dos produtos','vProd',sum('valor_total')],['ICMS','vICMS',sum('valor_icms')],['IPI','vIPI',sum('valor_ipi')],
  ['PIS','vPIS',sum('valor_pis')],['COFINS','vCOFINS',sum('valor_cofins')],['II','vII',sum('valor_ii')]].forEach(([c,k,calc])=>{
  const dec=totals['ICMSTot.'+k];if(typeof dec==='number')validation.push({conceito:c,calculado:calc,declarado:dec,diferenca:Math.round((calc-dec)*100)/100,situacao:Math.abs(calc-dec)<=.02?'OK':'DIVERGE'})});
 if(typeof totals['ICMSTot.vNF']==='number'){const calc=Math.round((sum('valor_total')-sum('valor_desconto')+sum('valor_ii')+sum('valor_ipi')+sum('valor_icms')+sum('valor_pis')+sum('valor_cofins'))*100)/100;
  const dec=totals['ICMSTot.vNF'];validation.push({conceito:'Total da nota',calculado:calc,declarado:dec,diferenca:Math.round((calc-dec)*100)/100,situacao:Math.abs(calc-dec)<=.02?'OK':'DIVERGE'})}
 return {note,items,taxes,parties,invoices,payments,volumes,observations,
  totals:Object.entries(totals).map(([campo,valor])=>({campo,valor})),complete,validation}}
function renderNotes(){const list=S.notes;
 $('notes').innerHTML=list.map((d,i)=>`<div class="card ${S.sel===i?'on':''}" data-i="${i}"><div class="n">NF ${esc(d.note.numero||'-')}</div><div class="e">${esc(d.note.emitente||'')}</div><div class="v">${typeof d.note.valor_total==='number'?money(d.note.valor_total):''}</div></div>`).join('');
 $('notes').querySelectorAll('.card').forEach(el=>el.onclick=()=>{S.sel=+el.dataset.i;S.tab='nfe';$('filter').value='';S.filter='';render()})}
function tabData(tab){let rows=tab.single?[S.notes[S.sel][tab.k]]:(S.notes[S.sel][tab.k]||[]);
 if(tab.fav){const f=S.fav.map(x=>x.field);return{cols:f.map(k=>[k,pretty(k),FMT[k]||guess(k)]),rows}}
 let cols=tab.cols;if(!cols){const keys=[];rows.slice(0,200).forEach(r=>Object.keys(r||{}).forEach(k=>{if(!keys.includes(k))keys.push(k)}));cols=keys.map(k=>[k,pretty(k),FMT[k]||guess(k)])}return{cols,rows}}
function render(){if(S.sel===null)return;S.range=null;const d=S.notes[S.sel],tab=TABS.find(t=>t.id===S.tab),{cols,rows}=tabData(tab);
 const term=S.filter.toLowerCase(),filtered=rows.filter(r=>!term||JSON.stringify(r).toLowerCase().includes(term));
 S.cols=cols;S.rows=filtered;
 $('title').textContent=`NF-e nº ${d.note.numero} — ${d.note.emitente||''}`;
 $('meta').textContent=`${d.note.chave} · ${d.note.data_emissao||''} · ${d.note.arquivo} · ${typeof d.note.valor_total==='number'?money(d.note.valor_total):''}`;
 $('tabs').innerHTML=TABS.map(t=>`<button class="tab ${t.id===S.tab?'on':''}" data-id="${t.id}">${t.t}</button>`).join('');
 $('tabs').querySelectorAll('.tab').forEach(el=>el.onclick=()=>{S.tab=el.dataset.id;render()});
 $('count').textContent=`${filtered.length} de ${rows.length} linhas`;
 const head=cols.map(([k,l,f])=>`<th><div class="th-inner">${tab.star?`<button class="star ${S.fav.some(x=>x.sheet===tab.star&&x.field===k)?'on':''}" data-f="${esc(k)}" title="Favoritar coluna">★</button>`:''}<button class="copy-col" data-k="${esc(k)}" title="Clique para copiar a coluna">${esc(l)}</button></div></th>`).join('');
 const body=filtered.map(r=>'<tr>'+cols.map(([k,,f])=>{const v=r?r[k]:'';let cls=typeof v==='number'?'num':'';if(k==='situacao')cls+=v==='DIVERGE'?' bad':(v==='OK'?' ok':'');return `<td class="${cls}">${esc(fmt(v,f))}</td>`}).join('')+'</tr>').join('');
 $('grid').innerHTML=`<table><thead><tr>${head}</tr></thead><tbody>${body||`<tr><td colspan="${Math.max(cols.length,1)}">Sem dados</td></tr>`}</tbody></table>`;
 $('grid').querySelectorAll('.copy-col').forEach(b=>b.onclick=()=>copiarColuna(b.dataset.k));
 $('grid').querySelectorAll('.star').forEach(b=>b.onclick=()=>{const key=b.dataset.f,idx=S.fav.findIndex(x=>x.sheet===tab.star&&x.field===key);
  if(idx>=0)S.fav.splice(idx,1);else S.fav.push({sheet:tab.star,field:key});localStorage.setItem('nf_fav',JSON.stringify(S.fav));render()});
 $('empty').style.display='none';$('detail').style.display='block';renderNotes()}
async function importFiles(files){let ok=0;for(const f of files){try{const d=parseXML(await f.text(),f.name);S.notes.push(d);ok++}catch(e){toast(f.name+': '+e.message,true)}}if(ok){toast(ok+' nota(s) importada(s)');S.sel=S.notes.length-1;render()}else if(files.length)renderNotes()}
$('drop').onclick=()=>$('file').click();$('file').onchange=e=>{importFiles([...e.target.files]);e.target.value=''};
let depth=0;window.addEventListener('dragenter',e=>{e.preventDefault();depth++;$('drop').classList.add('over')});
window.addEventListener('dragover',e=>e.preventDefault());
window.addEventListener('dragleave',e=>{e.preventDefault();depth=Math.max(0,depth-1);if(!depth)$('drop').classList.remove('over')});
window.addEventListener('drop',async e=>{e.preventDefault();depth=0;$('drop').classList.remove('over');await importFiles([...e.dataTransfer.files])});
$('filter').oninput=e=>{S.filter=e.target.value;render()};
function sheet(wb,name,cols,rows,pref){const ws=wb.addWorksheet(name);ws.columns=cols.map(([k,l,f])=>({header:l,key:k,width:Math.min(Math.max(l.length+4,14),55)}));
 ws.getRow(1).font={bold:true,color:{argb:'FFFFFFFF'}};ws.getRow(1).fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF1F4E78'}};
 rows.forEach(r=>ws.addRow(r));cols.forEach(([k,,f],i)=>{if(f)ws.getColumn(i+1).eachCell({includeEmpty:false},c=>{if(typeof c.value==='number')c.numFmt=f})});
 ws.views=[{state:'frozen',ySplit:1}];if(rows.length)ws.autoFilter={from:{row:1,column:1},to:{row:rows.length+1,column:cols.length}};return ws}
async function exportar(todos){if(!S.notes.length){toast('Importe pelo menos um XML',true);return}
 if(typeof ExcelJS==='undefined'){toast('Biblioteca de Excel não carregou (internet?)',true);return}
 const wb=new ExcelJS.Workbook();wb.creator='Extrator NF-e';
 const alvos=todos?S.notes:[S.notes[S.sel]];
 const linhas=[];alvos.forEach(d=>d.items.forEach(i=>linhas.push({chave_nfe:d.note.chave,...i})));
 sheet(wb,'NF-e',NFE,linhas);
 sheet(wb,'Notas',[['chave','Chave'],['numero','Número'],['emitente','Emitente'],['destinatario','Destinatário'],['valor_total','Valor Total',CURRENCY]],
  alvos.map(d=>({chave:d.note.chave,numero:d.note.numero,emitente:d.note.emitente,destinatario:d.note.destinatario,valor_total:d.note.valor_total})));
 sheet(wb,'Itens',ITENS,linhas);
 const gen=(name,key)=>{const rows=[];alvos.forEach(d=>(d[key]||[]).forEach(r=>rows.push({chave_nfe:d.note.chave,...r})));
  if(rows.length){const keys=[];rows.slice(0,200).forEach(r=>Object.keys(r).forEach(k=>{if(!keys.includes(k))keys.push(k)}));
   sheet(wb,name,keys.map(k=>[k,pretty(k),FMT[k]||guess(k)]),rows)}};
 gen('Impostos','taxes');gen('Partes','parties');gen('Faturas','invoices');gen('Pagamentos','payments');gen('Volumes','volumes');gen('Observações','observations');
 gen('Totais','totals');gen('Completo','complete');
 const vr=[];alvos.forEach(d=>d.validation.forEach(v=>vr.push({chave_nfe:d.note.chave,...v})));
 if(vr.length){const ws=sheet(wb,'Validação',[['chave_nfe','Chave'],['conceito','Conceito'],['calculado','Calculado',CURRENCY],['declarado','Declarado',CURRENCY],['diferenca','Diferença',CURRENCY],['situacao','Situação']],vr);
  ws.getColumn(6).eachCell(c=>{if(c.value==='DIVERGE')c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFFFC7CE'}};if(c.value==='OK')c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFC6EFCE'}}})}
 const fav=S.fav.filter(f=>['NF-e','Itens'].includes(f.sheet)).map(f=>f.field).filter((v,i,a)=>a.indexOf(v)===i);
 if(fav.length)sheet(wb,'Favoritos',fav.map(k=>[k,pretty(k),FMT[k]||guess(k)]),linhas);
 else sheet(wb,'Favoritos',[['dica','Dica']],[{dica:'Marque a estrela ★ numa coluna para incluí-la aqui.'}]);
 const buf=await wb.xlsx.writeBuffer(),blob=new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=todos?'Todas-Notas-NFe.xlsx':(alvos[0].note.chave+'-NFe.xlsx');a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('XLSX baixado!')}
$('btnXlsx').onclick=()=>exportar(false);$('btnAll').onclick=()=>exportar(true);
const celula=e=>e.target.closest&&e.target.closest('td');
$('grid').addEventListener('mousedown',e=>{const td=celula(e);if(!td)return;
 const r=td.parentElement.rowIndex-1,c=td.cellIndex;
 if(e.shiftKey&&S.range){S.range.r2=r;S.range.c2=c}else S.range={r1:r,c1:c,r2:r,c2:c};
 S.selecting=true;pintarSelecao();e.preventDefault()});
$('grid').addEventListener('mousemove',e=>{if(!S.selecting)return;const td=celula(e);if(!td)return;
 S.range.r2=td.parentElement.rowIndex-1;S.range.c2=td.cellIndex;pintarSelecao()});
document.addEventListener('mouseup',()=>{S.selecting=false});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='c'&&S.range){e.preventDefault();copiarSelecao()}
 if(e.key==='Escape'&&S.range){S.range=null;pintarSelecao()}});
