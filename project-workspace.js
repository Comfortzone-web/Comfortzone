const {sdReferenceKey:sdKey}=require('./sd-reference');
const {assignSalesDocument}=require('./sales-document-access');
const crypto = require('crypto');
const key = value => String(value || '').trim().toLowerCase();
function priceListItemForModel(model, pricesByModel) {
  const exact = pricesByModel.get(key(model));
  if (exact) return exact;
  const paired=[...pricesByModel.values()].filter(item=>{const parts=String(item.model||'').split(/\s+-\s+|\s*\/\s*|\s*\+\s*/).map(key);return parts.length===2&&parts.includes(key(model));});
  if(paired.length===1){const item=paired[0];return {...item,finalPrice:Math.round(num(item.finalPrice??item.costPrice)*100/2)/100};}
  // FWW project models include configuration suffixes; price lists use the size and family.
  const normalized = String(model || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const family = /^FWW\d+(?:VF|VA|TF|TA)/.exec(normalized)?.[0];
  return family ? pricesByModel.get(key(family)) : null;
}
const num = value => Number(String(value ?? '').replace(/[^\d.-]/g, '')) || 0;
const margin = (sale, cost) => sale > 0 ? (sale - cost) / sale * 100 : null;
const received = order => order?.paymentTrackingVersion === 2
  ? num(order.legacyPaymentReceived) + (order.payments || []).filter(p => p.status === 'Received').reduce((s,p) => s + num(p.amount), 0)
  : num(order?.paymentReceived);
function directOolCosts(project,ledger){
 const result=new Map(),materials=new Map((ledger?.lines||[]).map(line=>[line.id,line])),requests=new Map((ledger?.requests||[]).flatMap(request=>request.lines).map(line=>[line.id,line]));
 const add=(model,price,qty)=>{if(!Number.isFinite(price)||price<0||!(qty>0))return;const k=key(model),row=result.get(k)||{value:0,qty:0};row.value+=price*qty;row.qty+=qty;result.set(k,row);};
 for(const upload of project.directDeliveryUploads||[]){if(upload.verified===false)continue;const receipts=(ledger?.receipts||[]).filter(receipt=>receipt.sourceId===`direct:${project.id}:${upload.id}`);const allocated=new Set();for(const receipt of receipts)for(const allocation of receipt.allocations){const line=materials.get(allocation.lineId);if(!line)continue;allocated.add(key(line.model));const sourceRow=(upload.lines||[])[allocation.sourceIndex];const custom=sourceRow&&key(sourceRow.modelNo)===key(line.model)&&sdKey(sourceRow.sdDocument)===sdKey(line.sd)?sourceRow.unitPriceCents:null;add(line.model,(custom??requests.get(allocation.requestLineId)?.priceCents??line.priceCents)/100,num(allocation.qty));}
  for(const row of upload.lines||[]){const model=row.modelNo||row.model;if(allocated.has(key(model))||!sdKey(row.sdDocument))continue;const matches=(ledger?.lines||[]).filter(line=>key(line.model)===key(model)&&sdKey(line.sd)===sdKey(row.sdDocument));const prices=new Set(matches.map(line=>line.priceCents).filter(Number.isFinite));if(row.unitPriceCents!=null)add(model,row.unitPriceCents/100,num(row.quantity??row.qty));else if(prices.size===1)add(model,[...prices][0]/100,num(row.quantity??row.qty));}
 }
 return new Map([...result].map(([model,row])=>[model,Math.round(row.value/row.qty*100)/100]));
}
const firstByModel=items=>{const map=new Map();for(const item of items||[])if(!map.has(key(item.model)))map.set(key(item.model),item);return map;};
function projectCostingRows(project,sheet,priceItems,quote,oolCosts=new Map()) {
  const savedByModel=firstByModel(sheet?.rows),draftByModel=firstByModel(project.workspace?.costingDraft?.rows),priceByModel=firstByModel(priceItems);
  return (project.boq || []).map((b,index) => {
      const model = b.model || b.modelNo || '', saved = savedByModel.get(key(model));
      const draft = draftByModel.get(key(model));
      const price = priceListItemForModel(model, priceByModel);
      const q = quote?.items?.find(i => key(i.model || i.modelNo) === key(model) || key(i.description) === key(model) || key(i.description).startsWith(key(model)+' -'));
      const priceCost = price ? num(price.finalPrice ?? price.costPrice) : null;
      const cost = oolCosts.has(key(model)) ? oolCosts.get(key(model)) : draft?.cost != null ? num(draft.cost)
        : draft && (draft.costCleared || saved) ? null
        : saved ? num(saved.increasedFinalPrice ?? saved.finalPrice) : priceCost;
      return { id: saved?.id || 'boq-'+index, model, qty:num(b.qty ?? b.quantity), cost,costSource:oolCosts.has(key(model))?'ool':'',
        selling: draft ? (draft.selling==null?null:num(draft.selling)) : saved?.sellingPrice != null ? num(saved.sellingPrice) : q ? num(q.unitPrice) : null };
    });
}
function equipmentCostCandidates(store, includeFilled=false) {
  return (store.orderBook||[]).filter(order=>includeFilled||num(order.equipmentCost)===0).flatMap(order=>{
    const matches=(store.projects||[]).filter(project=>key(project.customer)===key(order.customer)&&(
      key(project.orderBookNo)&&key(project.orderBookNo)===key(order.orderNo)
      || project.workspace?.orderId&&project.workspace.orderId===order.id
      || key(project.projectNo||project.projectId)&&key(project.projectNo||project.projectId)===key(order.projectNo)));
    return matches.length===1&&matches[0].boq?.length?[{order,project:matches[0]}]:[];
  });
}
function fillEquipmentCost(order,total) {
  if(num(order.equipmentCost)!==0||!Number.isFinite(total)||total<=0)return false;
  order.equipmentCost=Math.round(total*100)/100;
  order.equipmentProfit=Math.round((num(order.equipmentValue)-order.equipmentCost)*100)/100;
  order.grossMargin=num(order.equipmentValue)>0?order.equipmentProfit/num(order.equipmentValue)*100:0;
  return true;
}
function fillOrderEquipmentCosts(store,costing,ledger) {
  let changed=0;
  for(const {order,project} of equipmentCostCandidates(store)){
    const w=project.workspace||{},quote=(store.quotations||[]).find(q=>q.id===w.quotationId)||(store.quotations||[]).filter(q=>q.salesProjectId===project.id).sort((a,b)=>String(b.updatedAt||b.date).localeCompare(String(a.updatedAt||a.date)))[0];
    const sheetId=w.costingSheetId||quote?.sourceCostingSheetId,sheet=(costing.sheets||[]).find(s=>s.id===sheetId);
    if(sheetId&&!sheet)continue;
    const rows=projectCostingRows(project,sheet,costing.priceItems,quote,project.directDeliveryUploads?.length?directOolCosts(project,ledger):new Map());
    if(rows.some(row=>row.cost==null||row.cost<0||row.qty<0))continue;
    if(fillEquipmentCost(order,rows.reduce((sum,row)=>sum+row.qty*row.cost,0)))changed++;
  }
  return changed;
}
const quotationNet = quote => Math.max(0,(quote.manualSubtotal!=null&&String(quote.manualSubtotal).trim()!==''?num(quote.manualSubtotal):(quote.items||[]).reduce((sum,item)=>sum+num(item.qty)*num(item.unitPrice),0))-num(quote.discount));
const invoiceStatus = invoice => invoice.status || (invoice.paymentConfirmed === false ? 'Pending' : 'Received');
const invoiceReceipts = invoices => (invoices || []).filter(i=>invoiceStatus(i)==='Received').reduce((sum,i)=>sum+num(i.totalAmount??i.amount),0);
function reconcileInvoiceReceipts(previous,nextInvoices){
  return num(previous.legacyPaymentReceived)+invoiceReceipts(nextInvoices)-invoiceReceipts(previous.invoices);
}
function receivedRowsChanged(previous,next){
  const dateKey=value=>{const text=String(value||'').trim();let match=text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:T.*)?$/);if(match)return `${match[1]}-${match[2].padStart(2,'0')}-${match[3].padStart(2,'0')}`;match=text.match(/^(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})$/);return match?`${match[3]}-${match[2].padStart(2,'0')}-${match[1].padStart(2,'0')}`:text;};
  for(const kind of ['payments','invoices'])for(const row of previous?.[kind]||[]){
    if((kind==='invoices'?invoiceStatus(row):row.status)!=='Received')continue;
    const updated=(next?.[kind]||[]).find(r=>r.id===row.id);if(!updated)continue;
    if((kind==='invoices'?invoiceStatus(updated):updated.status)==='Pending')continue;
    if(num(kind==='invoices'?row.totalAmount??row.amount:row.amount)!==num(kind==='invoices'?updated.totalAmount??updated.amount:updated.amount))return true;
    if(dateKey(kind==='invoices'?row.invoiceDate||row.date:row.date)!==dateKey(kind==='invoices'?updated.invoiceDate||updated.date:updated.date))return true;
    for(const field of ['invoiceNo','fileData','fileName','method'])if(String(row[field]||(field==='method'?'Cash':''))!==String(updated[field]||(field==='method'?'Cash':'')))return true;
  }
  return false;
}
function createProjectWorkspace(d) {
  let queue = Promise.resolve();
  async function referenceOptions(project,visible,user,store){
    if(!key(project.customer))return {quotations:[],selections:[]};
    const usedQuotes=new Set(),usedSelections=new Set();
    for(const other of store.projects.filter(p=>p.id!==project.id)){
      const order=store.orderBook.find(o=>o.id===other.workspace?.orderId||other.orderBookNo&&key(o.orderNo)===key(other.orderBookNo)||key(o.projectNo)&&key(o.projectNo)===key(other.projectNo)&&key(o.customer)===key(other.customer));
      if(other.workspace?.quotationId)usedQuotes.add('id:'+other.workspace.quotationId);
      if(order?.quotationNo)usedQuotes.add('no:'+key(order.quotationNo));
      const linkedQuotes=store.quotations.filter(q=>q.id===other.workspace?.quotationId||q.salesProjectId===other.id||order?.quotationNo&&key(q.no||q.quotationNo)===key(order.quotationNo));
      for(const linkedQuote of linkedQuotes){usedQuotes.add('id:'+linkedQuote.id);usedQuotes.add('no:'+key(linkedQuote.no||linkedQuote.quotationNo));const selection=linkedQuote.dxSelectionNumber||linkedQuote.selectionNo;if(selection)usedSelections.add('no:'+key(selection));if(linkedQuote.sourceDxWorkflowId)usedSelections.add('id:'+linkedQuote.sourceDxWorkflowId);}
      if(order?.selectionWorkflowId)usedSelections.add('id:'+order.selectionWorkflowId);
      if(order?.selectionNo)usedSelections.add('no:'+key(order.selectionNo));
    }
    const quotations=visible.quotations.filter(q=>(q.no||q.quotationNo)&&key(q.customer)===key(project.customer)&&(!q.salesProjectId||q.salesProjectId===project.id)&&!usedQuotes.has('id:'+q.id)&&!usedQuotes.has('no:'+key(q.no||q.quotationNo)));
    const workflows=d.listProjects?await d.listProjects('',false,user,[],store):[];
    const selections=workflows.filter(p=>key(p.customer)===key(project.customer)&&p.selectionNumber&&!usedSelections.has('id:'+p.id)&&!usedSelections.has('no:'+key(p.selectionNumber))).map(p=>({id:p.id,no:p.selectionNumber,project:p.project||p.title||''}));
    for(const q of quotations){const no=q.dxSelectionNumber||q.selectionNo;if(no&&!usedSelections.has('no:'+key(no))&&!selections.some(p=>key(p.no)===key(no)))selections.push({id:'',no,project:q.project||''});}
    return {usedQuotes,usedSelections,quotations:quotations.map(q=>({id:q.id,no:q.no||q.quotationNo,project:q.project||'',selectionNo:q.dxSelectionNumber||q.selectionNo||''})),selections};
  }
  async function run(req,res,url,user) {
    const match = url.pathname.match(/^\/api\/project-workspace\/([^/]+)(?:\/(.*))?$/);
    if (!match) return;
    const part = match[2] || 'overview';
    const fastSection = req.method === 'GET' && ['boq', 'costing', 'order', 'documents', 'bundle'].includes(part);
    const inventoryNeeded = ['boq', 'bundle', 'overview', 'documents'].includes(part);
    const [store, inventoryStore] = await Promise.all([d.readSalesCrm(), inventoryNeeded ? d.readInventory() : Promise.resolve(null)]);
    const project = store.projects.find(p => p.id === decodeURIComponent(match[1]));
    if (!project || !['admin','staff'].includes(key(user.role)) || fastSection && key(user.role) === 'staff' && !d.salesProjectAssignedTo(project,user)) return d.send(res,404,{error:'Project not found'});
    const visible = fastSection ? {
      projects: [project], orderBook: [],
      quotations: key(user.role) === 'admin' ? store.quotations : store.quotations.filter(quote => d.staffOwns(quote,user))
    } : await d.salesCrmView(store,user,inventoryStore || undefined);
    if (!visible.projects.some(entry => entry.id === project.id)) return d.send(res,404,{error:'Project not found'});
    const w = project.workspace || {}, editable = key(user.role) === 'admin' || d.salesProjectAssignedTo(project,user);
    // Access to this project is checked above; its linked payment details remain
    // visible even when the order is assigned to another sales person.
    const order = store.orderBook.find(o => project.orderBookNo && key(o.orderNo) === key(project.orderBookNo)
      || key(o.projectNo) && key(o.projectNo) === key(project.projectNo) && key(o.customer) === key(project.customer))
      || (!project.orderBookNo && w.orderId ? store.orderBook.find(o => o.id === w.orderId && key(o.customer) === key(project.customer)) : null);
    const orderMetadata=()=>{
      if(!order)return null;
      const metadata={...order,paymentReceived:received(order)};
      metadata.invoices=(order.invoices||[]).map(({fileData,...invoice})=>({...invoice,hasAttachment:!!fileData,attachmentUrl:fileData?'/api/project-workspace/'+project.id+'/attachment/invoice/'+encodeURIComponent(invoice.id):undefined}));
      if(order.po){const {fileData,...po}=order.po;metadata.po={...po,hasAttachment:!!fileData};}
      return metadata;
    };
    if(req.method==='GET'&&part==='order'){const {quotations,selections}=await referenceOptions(project,visible,user,store);return d.send(res,200,{order:orderMetadata(),references:{quotations,selections},editable});}
    if(req.method==='GET'&&part.startsWith('attachment/')){
      const [,kind,id]=part.split('/'),file=kind==='invoice'?order?.invoices?.find(file=>file.id===decodeURIComponent(id||'')):kind==='po'?order?.po:null;
      const data=String(file?.fileData||''),match=data.match(/^data:([^;,]*)(;base64)?,([\s\S]*)$/);
      if(!match)return d.send(res,404,{error:'Attachment unavailable'});
      const bytes=match[2]?Buffer.from(match[3],'base64'):Buffer.from(decodeURIComponent(match[3]));
      const mime=['application/pdf','image/png','image/jpeg'].includes(match[1])?match[1]:'application/octet-stream';
      const name=String(file.fileName||file.invoiceNo||'Attachment').replace(/["\r\n]/g,'');
      res.writeHead(200,{'Content-Type':mime,'Cache-Control':'private, no-store','Content-Disposition':`inline; filename="${name}"`,'X-Content-Type-Options':'nosniff'});return res.end(bytes);
    }
    const bundled=part==='bundle',bundleErrors={};
    let sharedCosting,sharedInventory,sharedReferences;
    if(bundled){
      const results=await Promise.allSettled([d.readCostingSheets(),referenceOptions(project,visible,user,store)]);
      if(results[0].status==='fulfilled')sharedCosting=results[0].value;else bundleErrors.costing='Costing could not load. Retry this section.';
      sharedInventory=inventoryStore;
      if(results[1].status==='fulfilled')sharedReferences=results[1].value;else bundleErrors.order='Payments could not load. Retry this section.';
    }
    const quote = visible.quotations.find(q=>q.id===w.quotationId) || visible.quotations.filter(q => q.salesProjectId === project.id).sort((a,b) => String(b.updatedAt || b.date).localeCompare(String(a.updatedAt || a.date)))[0];
    const costing = bundled?sharedCosting:['costing','overview','links'].includes(part) ? await d.readCostingSheets() : null;
    const sheets = costing ? costing.sheets.filter(s => key(user.role) === 'admin' || d.staffOwns(s,user)) : [];
    const sheet = w.costingSheetId ? sheets.find(s=>s.id===w.costingSheetId) : sheets.find(s=>s.id===quote?.sourceCostingSheetId);
    const costingRestricted = !!(w.costingSheetId || quote?.sourceCostingSheetId) && !sheet;
    if(part==='costing'&&costingRestricted)return d.send(res,403,{error:'You do not have access to the linked costing sheet'});
    const draftByModel=firstByModel(w.costingDraft?.rows);
    const oolCosts=project.directDeliveryUploads?.length&&d.readOol&&['bundle','costing','overview'].includes(part)?directOolCosts(project,await d.readOol()):new Map();
    const rows=projectCostingRows(project,sheet,costing?.priceItems,quote,oolCosts);
    const totalCost = rows.some(r => r.cost == null) ? null : rows.reduce((s,r) => s+r.qty*r.cost,0);
    const quoteSubtotal = quote?.manualSubtotal != null && String(quote.manualSubtotal).trim() !== '' ? num(quote.manualSubtotal) : (quote?.items||[]).reduce((s,i)=>s+num(i.qty)*num(i.unitPrice),0);
    const quoteTotal = quote ? Math.max(0,quoteSubtotal-num(quote.discount)) : null;
    const orderNet = order ? num(order.valueWithoutVat)>0 ? num(order.valueWithoutVat) : Math.round(num(order.orderValue)/1.05*100)/100 : null;
    const savedTotal=w.costingDraft?w.costingDraft.totalSale:w.sellingTotal;
    const hasSavedTotal=savedTotal!=null&&savedTotal!=='';
    const hasSavedRowTotal=!!(sheet||w.costingDraft)&&rows.length>0&&rows.every(r=>r.selling!=null);
    const zeroTotal=hasSavedTotal?num(savedTotal)===0:hasSavedRowTotal&&rows.reduce((sum,r)=>sum+r.qty*r.selling,0)===0;
    const savedRowTotal=hasSavedRowTotal?rows.reduce((sum,row)=>sum+row.qty*row.selling,0):null;
    const totalOverride=hasSavedTotal&&num(savedTotal)>0?num(savedTotal):!hasSavedTotal&&savedRowTotal>0?null:orderNet>0?orderNet:quote&&zeroTotal?quoteTotal:hasSavedTotal?num(savedTotal):hasSavedRowTotal?null:quoteTotal;
    const totalSale = totalOverride != null ? num(totalOverride) : (rows.some(r => r.selling == null) ? null : rows.reduce((s,r) => s+r.qty*r.selling,0));
    const inventory = bundled?sharedInventory:['boq','overview','documents'].includes(part) ? inventoryStore : null;
    const stockByModel=inventory&&['boq','overview','bundle'].includes(part)&&d.computeInventory?d.computeInventory(inventory).stockByModel:{};
    const notes = inventory?.deliveryNotes.filter(n => ['Issued','Delivered'].includes(n.status) && (n.projectId === project.id || key(n.projectNo) && key(n.projectNo) === key(project.projectNo) || key(n.projectName) === key(project.name) && key(n.customerName) === key(project.customer))) || [];
    const deliveries = notes.flatMap(n => (n.lines || []).map(l => ({date:n.date,dnNo:n.dnNo,id:n.id,model:l.modelNo,qty:num(l.qtyGoingOut)})));
    for (const u of (project.directDeliveryUploads || []).filter(upload=>upload.verified!==false)) for (const l of u.lines || []) deliveries.push({date:u.date || u.uploadedAt,dnNo:u.deliveryNoteNo || u.originalName,model:l.modelNo,qty:num(l.quantity ?? l.qty),direct:true,id:u.id});
    const boq = (project.boq || []).map(b => {
      const model = b.model || b.modelNo, outbound = deliveries.filter(l => key(l.model) === key(model)).reduce((s,l) => s+l.qty,0);
      const returned = (inventory?.returnDeliveryNotes || []).filter(r => r.status === 'Confirmed' && notes.some(n=>n.id===r.deliveryNoteId)).flatMap(r=>r.lines||[]).filter(l=>key(l.modelNo)===key(model)).reduce((s,l)=>s+num(l.qty),0);
      return {model,directQty:deliveries.filter(line=>line.direct&&key(line.model)===key(model)).reduce((total,line)=>total+line.qty,0),stock:Math.max(0,num(stockByModel[String(model||'').toUpperCase().replace(/[\s_\-]/g,'')]?.qty)),qty:num(b.qty ?? b.quantity),delivered:Math.max(0,Math.max(num(b.deliveredQty),outbound)-returned)};
    });
    const documents = [...(w.documents || [])];
    for (const n of notes) documents.push({id:'dn:'+n.id,name:n.dnNo+'.pdf',category:'Delivery Note',date:n.date,url:'/api/project-workspace/'+project.id+'/delivery/'+n.id,linked:true});
    for (const u of project.directDeliveryUploads || []) documents.push({id:'direct:'+u.id,name:u.originalName,category:'Delivery Note',date:u.uploadedAt,url:'/api/sales-crm/projects/'+project.id+'/direct-delivery/uploads/'+u.id,linked:true});
    for (const q of visible.quotations.filter(q=>q.salesProjectId===project.id || q.id===w.quotationId)) documents.push({id:'quote:'+q.id,name:(q.no||'Quotation')+'.pdf',category:'Quotation',date:q.date,linked:true,quoteId:q.id});
    if (order?.po?.fileData) documents.push({id:'po:'+order.id,name:order.po.fileName||'Purchase Order',category:'Purchase Order',url:'/api/project-workspace/'+project.id+'/attachment/po',linked:true});
    if (order) for (const i of order.invoices || []) if(i.fileData) documents.push({id:'invoice:'+i.id,name:i.fileName || i.invoiceNo,category:'Invoice',date:i.invoiceDate,url:'/api/project-workspace/'+project.id+'/attachment/invoice/'+encodeURIComponent(i.id),linked:true});
    const docs = documents.filter(f=>!(w.hiddenDocuments||[]).includes(f.id)).map(f=>({...f,...w.documentOverrides?.[f.id]}));
    if(req.method==='GET'&&bundled){
      const sections={};
      if(!bundleErrors.boq)sections.boq={editable,rows:boq,deliveries:deliveries.sort((a,b)=>String(b.date).localeCompare(String(a.date)))};
      if(costingRestricted)bundleErrors.costing='You do not have access to the linked costing sheet';
      if(!bundleErrors.costing)sections.costing={rows,totalCost,totalSale,totalOverride:totalOverride??null,margin:totalCost==null||totalSale==null?null:margin(totalSale,totalCost),sheetId:sheet?.id,editable};
      if(!bundleErrors.order){
        const {quotations,selections}=sharedReferences;
        const metadataOrder=orderMetadata();
        sections.order={order:metadataOrder,references:{quotations,selections},editable};
      }
      if(!bundleErrors.documents)sections.documents={documents:docs.map(({data,...file})=>file)};
      return d.send(res,200,{sections,errors:bundleErrors});
    }
    if(req.method === 'GET') {
      if (part.startsWith('file/')) {
        const file=(w.documents||[]).find(f=>f.id===part.slice(5)); if(!file)return d.send(res,404,{error:'File not found'});
        const bytes=await d.readUpload('project-workspace/'+project.id,file.storedName); if(!bytes)return d.send(res,404,{error:'File unavailable'});
        res.writeHead(200,{'Content-Type':file.mimeType,'Cache-Control':'private, no-store','Content-Disposition':`inline; filename="${file.name.replace(/["\r\n]/g,'')}"`,'X-Content-Type-Options':'nosniff'});return res.end(bytes);
      }
      if(part.startsWith('delivery/')) {
        const inv=await d.readInventory(), n=inv.deliveryNotes.find(n=>n.id===part.slice(9));
        if(!n || !(n.projectId===project.id || key(n.projectName)===key(project.name)&&key(n.customerName)===key(project.customer)))return d.send(res,404,{error:'Delivery not found'});
        const pdf=await d.deliveryNotePdfBuffer({deliveryNote:n});res.writeHead(200,{'Content-Type':'application/pdf','Cache-Control':'private, no-store'});return res.end(pdf);
      }
      if(part==='links') return d.send(res,200,{orders:visible.orderBook.filter(o=>(!o.projectNo||key(o.projectNo)===key(project.projectNo))&&key(o.customer)===key(project.customer)),sheets:sheets.filter(s=>key(s.customer)===key(project.customer)).map(s=>({id:s.id,title:s.title,customer:s.customer})),quotes:visible.quotations.filter(q=>key(q.customer)===key(project.customer)&&(!q.salesProjectId||q.salesProjectId===project.id)).map(q=>({id:q.id,no:q.no}))});
      if(part==='costing')return d.send(res,200,{rows,totalCost,totalSale,totalOverride:totalOverride??null,margin:totalCost==null||totalSale==null?null:margin(totalSale,totalCost),sheetId:sheet?.id,editable});
      if(part==='boq')return d.send(res,200,{editable,rows:boq,deliveries:deliveries.sort((a,b)=>String(b.date).localeCompare(String(a.date)))});
      if(part==='order'){const {quotations,selections}=await referenceOptions(project,visible,user,store);return d.send(res,200,{order:order?{...order,paymentReceived:received(order)}:null,references:{quotations,selections},editable});}
      if(part==='documents')return d.send(res,200,{documents:docs});
      const {linkedOrderPayment,workspace,...safeProject}=visible.projects.find(p=>p.id===project.id);
      return d.send(res,200,{project:safeProject,order:order?{orderNo:order.orderNo,date:order.date,supplier:order.supplier,orderValue:order.orderValue,paymentReceived:received(order)}:null,totalCost:costingRestricted?null:totalCost,totalSale:costingRestricted?null:totalSale,margin:costingRestricted||totalCost==null||totalSale==null?null:margin(totalSale,totalCost),boq,documentCount:docs.length,editable});
    }
    if(!editable)return d.send(res,403,{error:'Access denied'});
    let body,mutationResult={};
    if(part==='upload') {
      const parts=d.parseMultipart(await d.collect(req),req.headers['content-type']||''),file=parts.find(p=>p.filename);
      if(!file||file.body.length>15*1024*1024)return d.send(res,400,{error:'Choose a file under 15 MB'});
      const extension=file.filename.split('.').pop().toLowerCase(); if(!['pdf','png','jpg','jpeg','xlsx','docx','csv','zip'].includes(extension))return d.send(res,400,{error:'Unsupported document type'});
      const mimeType=({pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg'})[extension]||'application/octet-stream';
      if(extension==='pdf'&&!file.body.subarray(0,5).equals(Buffer.from('%PDF-')) || extension==='png'&&(file.body.length<4||file.body.readUInt32BE(0)!==0x89504e47) || ['jpg','jpeg'].includes(extension)&&file.body.subarray(0,2).toString('hex')!=='ffd8')return d.send(res,400,{error:'File contents do not match the selected file type'});
      const fid=crypto.randomUUID(),storedName=fid+'.'+extension;
      await d.saveUpload('project-workspace/'+project.id,storedName,file.body,mimeType);
      const document={id:fid,storedName,name:file.filename,mimeType,size:file.body.length,category:parts.find(p=>p.name==='category')?.body.toString()||'Other Documents',date:new Date().toISOString(),uploadedBy:user.name,url:'/api/project-workspace/'+project.id+'/file/'+fid};
      w.documents=[...(w.documents||[]),document];
    } else {
      body=await d.readJson(req);
      if(part==='links') {
        if(body.orderId) {const linked=visible.orderBook.find(o=>o.id===body.orderId);if(!linked||key(linked.customer)!==key(project.customer)||linked.projectNo&&key(linked.projectNo)!==key(project.projectNo))return d.send(res,400,{error:'Choose an accessible unlinked order for this customer'});linked.projectNo=project.projectNo;project.orderBookNo=linked.orderNo;w.orderId=linked.id;}
        if(body.costingSheetId) {if(!sheets.some(s=>s.id===body.costingSheetId&&key(s.customer)===key(project.customer)))return d.send(res,403,{error:'Costing unavailable for this customer'});w.costingSheetId=body.costingSheetId;}
        if(body.quotationId) {if(!(await referenceOptions(project,visible,user,store)).quotations.some(q=>q.id===body.quotationId))return d.send(res,403,{error:'Quotation unavailable for this project'});w.quotationId=body.quotationId;}
      } else if(part==='costing') {
        if(w.costingSheetId&&!sheet)return d.send(res,403,{error:'Costing access denied'});
        if(!Array.isArray(body.rows)||body.rows.length!==rows.length||body.rows.some((r,i)=>r.model!==undefined&&key(r.model)!==key(rows[i].model)||r.qty!==undefined&&Number(r.qty)!==rows[i].qty))return d.send(res,400,{error:'BOQ changed. Reload costing.'});
        const next=rows.map((r,i)=>({...r,cost:r.costSource==='ool'?r.cost:body.rows[i].cost==null||body.rows[i].cost===''?null:Number(body.rows[i].cost),selling:body.rows[i].selling==null||body.rows[i].selling===''?null:Number(body.rows[i].selling)}));
        if(next.some(r=>r.cost!=null&&(!Number.isFinite(r.cost)||r.cost<0)||r.selling!=null&&(!Number.isFinite(r.selling)||r.selling<0)))return d.send(res,400,{error:'Prices must be valid non-negative numbers'});
        if(w.quotationId)w.quotationSellingSourceId=w.quotationId;
        const hasTotal=body.totalSale!==null&&body.totalSale!==''&&body.totalSale!==undefined,total=hasTotal?Number(body.totalSale):null;
        if(hasTotal&&(!Number.isFinite(total)||total<0))return d.send(res,400,{error:'Invalid selling total'});
        const incomplete=next.some(r=>r.cost==null)||!hasTotal&&next.some(r=>r.selling==null);
        if(body.autosave===true&&incomplete){
          // Preserve unfinished entries without inventing zero prices in the canonical sheet.
          w.costingDraft={rows:next.map(({model,cost,selling},index)=>({model,cost,selling,
            ...(cost==null && (draftByModel.get(key(model))?.costCleared || rows[index].cost!=null) ? {costCleared:true} : {})
          })),totalSale:total};
        }else{
          if(next.some(r=>r.cost==null))return d.send(res,400,{error:'Enter every cost price'});
          if(hasTotal)w.sellingTotal=total;else delete w.sellingTotal;
          if(!hasTotal&&next.some(r=>r.selling==null))return d.send(res,400,{error:'Enter selling prices or a total selling amount'});
          // Bulk totals are independent of individual selling prices.
          for(const row of next)if(row.selling==null)row.selling=0;
          const assignment=assignSalesDocument({salesPersonId:sheet?.salesPersonId||sheet?.ownerId||user.id},sheet,user,req.authSettings?.users||[user],'costing');
          const result=d.normalizeCostingSheet({...sheet,...assignment,id:sheet?.id||crypto.randomUUID(),title:project.name,project:project.name,customer:project.customer,isSaved:true,rows:next.map(r=>({id:r.id,model:r.model,qty:r.qty,listPrice:r.cost,multiplier:1,costPrice:r.cost,finalPrice:r.cost,increasedFinalPrice:r.cost,sellingPrice:r.selling||0,defaultMargin:0}))},[]);
          result.rows.forEach((r,i)=>{r.sellingPrice=next[i].selling??0;});
          costing.sheets=costing.sheets.filter(s=>s.id!==result.id);costing.sheets.push(result);await d.writeCostingSheets(costing);w.costingSheetId=result.id;
          delete w.costingDraft;
          const totalCost=next.reduce((sum,row)=>sum+row.qty*row.cost,0),rowSale=next.reduce((sum,row)=>sum+row.qty*row.selling,0);
          const totalOverride=hasTotal&&total>0?total:!hasTotal&&rowSale>0?null:orderNet>0?orderNet:quote&&(hasTotal?total===0:rowSale===0)?quoteTotal:hasTotal?total:null,totalSale=totalOverride??rowSale;
          mutationResult.costing={rows:next,totalCost,totalSale,totalOverride,margin:margin(totalSale,totalCost),sheetId:result.id,editable};
        }
        if(next.length&&next.every(row=>row.cost!=null)){
          const total=next.reduce((sum,row)=>sum+row.qty*row.cost,0);
          for(const candidate of equipmentCostCandidates(store))if(candidate.project.id===project.id)fillEquipmentCost(candidate.order,total);
          mutationResult.equipmentCostDefaults=equipmentCostCandidates(store,true).filter(candidate=>candidate.project.id===project.id).map(({order})=>({id:order.id,equipmentCost:order.equipmentCost,equipmentProfit:order.equipmentProfit,grossMargin:order.grossMargin}));
        }
      } else if(part==='order') {
        if(!order)return d.send(res,400,{error:'Link an Order Book record first'});
        const target=store.orderBook.find(o=>o.id===order.id);
        if(body.registerEdit){
          const edit=body.registerEdit;
          if(!['payment','invoice'].includes(edit.kind))return d.send(res,400,{error:'Invalid register row'});
          const row=(edit.kind==='payment'?target.payments:target.invoices)?.find(row=>row.id===edit.id);
          if(!row)return d.send(res,404,{error:'Payment register row not found'});
          if(edit.status!==undefined&&!['Received','Pending'].includes(edit.status))return d.send(res,400,{error:'Choose Received or Pending'});
          const previous=structuredClone(target);
          if((edit.kind==='invoice'?invoiceStatus(row):row.status)==='Received'&&edit.remove!==true&&Object.keys(edit).some(field=>!['id','kind','remarks','status'].includes(field)))return d.send(res,400,{error:'Received rows are locked. Change status to Pending to edit other fields.'});
          if(edit.method!==undefined&&!['Cash','Cheque','Bank Transfer'].includes(edit.method))return d.send(res,400,{error:'Choose Cash, Cheque or Bank Transfer'});
          if(edit.method!==undefined)row.method=edit.method;
          if(edit.amount!==undefined){if(!Number.isFinite(Number(edit.amount))||Number(edit.amount)<=0)return d.send(res,400,{error:'Enter a valid payment amount'});if(edit.kind==='invoice'){row.totalAmount=Number(edit.amount);row.amount=Number(edit.amount);}else row.amount=Number(edit.amount);}
          if(edit.date!==undefined)row[edit.kind==='invoice'?'invoiceDate':'date']=String(edit.date);
          if(edit.invoiceNo!==undefined)row.invoiceNo=String(edit.invoiceNo).slice(0,200);
          if(edit.status!==undefined)row.status=edit.status;
          if(edit.remove===true)target[edit.kind==='payment'?'payments':'invoices']=target[edit.kind==='payment'?'payments':'invoices'].filter(r=>r.id!==edit.id);
          if(edit.remarks!==undefined)row.remarks=String(edit.remarks).slice(0,2000);
          if(edit.status!==undefined||edit.remove===true||edit.amount!==undefined){
            if(target.paymentTrackingVersion!==2){target.legacyPaymentReceived=num(target.paymentReceived)-(target.payments||[]).filter(p=>p.status==='Received').reduce((sum,p)=>sum+num(p.amount),0);target.paymentTrackingVersion=2;}
            if(edit.kind==='invoice')target.legacyPaymentReceived=reconcileInvoiceReceipts({...previous,legacyPaymentReceived:target.legacyPaymentReceived},target.invoices);
            target.paymentReceived=received(target);
          }
          row.updatedBy=user.name;project.workspace=w;await d.writeSalesCrm(store);return d.send(res,200,{ok:true,paymentSummary:{id:target.id,paymentReceived:received(target),legacyPaymentReceived:target.legacyPaymentReceived,paymentTrackingVersion:target.paymentTrackingVersion}});
        }
        if(target.paymentTrackingVersion!==2){target.legacyPaymentReceived=num(target.paymentReceived);target.paymentTrackingVersion=2;}
        if(body.payment) {const p=body.payment;const candidate={...target,payments:[...(target.payments||[]).filter(row=>row.id!==p.id),p]};if(receivedRowsChanged(target,candidate))return d.send(res,400,{error:'Received rows are locked. Change status to Pending to edit other fields.'}); if(!Number.isFinite(Number(p.amount))||Number(p.amount)<=0||!['Received','Pending'].includes(p.status))return d.send(res,400,{error:'Enter a valid payment and status'});const entry={id:p.id||crypto.randomUUID(),date:String(p.date||''),amount:Number(p.amount),status:p.status,method:String(p.method||'Cash'),remarks:String(p.remarks||''),invoiceNo:String(p.invoiceNo||''),updatedBy:user.name};target.payments=[...(target.payments||[]).filter(x=>x.id!==entry.id),entry];}
        if(body.invoice){
          const status=body.invoice.status||'Pending';if(!['Received','Pending'].includes(status))return d.send(res,400,{error:'Choose Received or Pending'});
          const invoice={...body.invoice,id:crypto.randomUUID(),method:'Cash',status,remarks:'',paymentConfirmed:status==='Received'};
          target.invoices=[...(target.invoices||[]),invoice];
          if(status==='Received')target.legacyPaymentReceived=num(target.legacyPaymentReceived)+num(invoice.totalAmount??invoice.amount);
        }
        if(body.quotationNo!==undefined||body.selectionNo!==undefined){
          const choices=await referenceOptions(project,visible,user,store);
          if(body.quotationNo!==undefined){
            const no=String(body.quotationNo).trim(),selected=choices.quotations.find(q=>body.quotationId?q.id===body.quotationId:key(q.no)===key(no));
            if(body.quotationId&&(!selected||key(selected.no)!==key(no))||!selected&&no&&visible.quotations.some(q=>key(q.no||q.quotationNo)===key(no)))return d.send(res,400,{error:'Select a quotation belonging to this customer and project'});
            if(choices.usedQuotes?.has('no:'+key(no))||body.quotationId&&choices.usedQuotes?.has('id:'+body.quotationId))return d.send(res,400,{error:'This quotation is already assigned to another project'});
            if(selected&&w.quotationSellingSourceId!==selected.id){
              let existingTotal=w.costingDraft?w.costingDraft.totalSale:w.sellingTotal;
              if(existingTotal==null||existingTotal===''){
                const savedSheet=w.costingDraft?null:(await d.readCostingSheets()).sheets.find(s=>s.id===(w.costingSheetId||quote?.sourceCostingSheetId));
                const savedRows=w.costingDraft?.rows||savedSheet?.rows||[];
                const prices=(project.boq||[]).map(b=>({qty:num(b.qty??b.quantity),row:savedRows.find(r=>key(r.model)===key(b.model||b.modelNo))}));
                if(prices.length&&prices.every(p=>p.row?.selling!=null||p.row?.sellingPrice!=null))existingTotal=prices.reduce((sum,p)=>sum+p.qty*num(p.row.selling??p.row.sellingPrice),0);
              }
              if(existingTotal==null||existingTotal===''||num(existingTotal)===0){w.sellingTotal=quotationNet(visible.quotations.find(q=>q.id===selected.id));if(w.costingDraft)w.costingDraft.totalSale=w.sellingTotal;}
              w.quotationSellingSourceId=selected.id;
            }
            target.quotationNo=selected?.no||no;
            if(selected)w.quotationId=selected.id;else delete w.quotationId;
          }
          if(body.selectionNo!==undefined){
            const no=String(body.selectionNo).trim(),selected=choices.selections.find(p=>body.selectionId?p.id===body.selectionId:key(p.no)===key(no));
            if(body.selectionId&&(!selected||key(selected.no)!==key(no)))return d.send(res,400,{error:'Select a selection belonging to this customer'});
            if(choices.usedSelections?.has('no:'+key(no))||body.selectionId&&choices.usedSelections?.has('id:'+body.selectionId))return d.send(res,400,{error:'This selection is already assigned to another project'});
            target.selectionNo=selected?.no||no;target.selectionWorkflowId=selected?.id||'';
          }
        }
        if(body.supplier!==undefined)target.supplier=String(body.supplier).trim().slice(0,200);
        target.paymentReceived=received(target);
      } else if(part==='documents') {
        const file=docs.find(f=>f.id===body.id);if(!file)return d.send(res,404,{error:'Document not found'});
        if(body.remove)w.hiddenDocuments=[...new Set([...(w.hiddenDocuments||[]),file.id])];
        else {w.documentOverrides={...w.documentOverrides,[file.id]:{name:String(body.name||file.name).slice(0,200),category:String(body.category||file.category).slice(0,80)}};}
      } else return d.send(res,400,{error:'Unknown workspace action'});
    }
    project.workspace=w;await d.writeSalesCrm(store);return d.send(res,200,{ok:true,...mutationResult,...(part==='order'?{order:store.orderBook.find(o=>o.id===order.id)}:{})});
  }
  return {route(req,res,url,user){if(req.method==='GET')return run(req,res,url,user);const operation=queue.then(()=>run(req,res,url,user));queue=operation.catch(()=>{});return operation;}};
}
module.exports={equipmentCostCandidates,fillOrderEquipmentCosts,createProjectWorkspace,margin,received,invoiceStatus,reconcileInvoiceReceipts,receivedRowsChanged};
