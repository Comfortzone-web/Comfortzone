(() => {
  const S={id:'',tab:'boq',filter:'all',search:'',page:1,cache:new Map(),loading:new Map(),errors:new Map(),busy:false,user:'',fingerprints:new Map(),docSearch:'',category:''};
  const costingSaves=new Map(),referenceSaves=new Map(),invoiceUploads=new Map();
  const E=v=>escapeHtml(String(v??'')), amount=v=>v==null?'—':Number(v).toLocaleString('en-AE',{minimumFractionDigits:2,maximumFractionDigits:2}), money=v=>v==null?'—':`AED ${amount(v)}`;
  const icon=n=>`<img src="/assets/maintenance-icons/${n}.svg" alt="">`;
  const btn=(label,action,extra='')=>`<button type="button" data-pw="${action}" ${extra}>${label}</button>`;
  const cats=['Quotation','Selection Sheet','BOQ','Costing Sheet','Purchase Order','Delivery Note','Invoice','Drawings','Other Documents'];
  const tabs=[['boq','BOQ','list'],['costing','Costing','clipboard-list'],['order','Payments','file-text'],['documents','Documents','file-text']];
  const cacheKey=part=>`${S.id}:${part}`;
  const userScope=()=>JSON.stringify([currentUser?.id,currentUser?.role,currentUser?.specialAccess,appSettings?.specialAccess]);
  const request=(part,options)=>api(`/api/project-workspace/${encodeURIComponent(S.id)}/${part}`,options);
  const paint=()=>{if(salesProjectMode==='overview'){const top=document.querySelector('.pw-projects')?.scrollTop||0;renderSalesDesk();const list=document.querySelector('.pw-projects');if(list)list.scrollTop=top;}};
  const loadVersions=new Map(),fingerprintCache=new WeakMap();
  const projectOrders=p=>(salesData().orderBook||[]).filter(o=>o.id===p.workspace?.orderId||p.orderBookNo&&String(o.orderNo).trim().toLowerCase()===String(p.orderBookNo).trim().toLowerCase()||p.projectNo&&String(o.projectNo)===String(p.projectNo)&&String(o.customer).trim().toLowerCase()===String(p.customer).trim().toLowerCase());
  function projectFingerprint(p){
    const orders=projectOrders(p),memo=fingerprintCache.get(p);
    if(memo&&memo.orders.length===orders.length&&memo.orders.every((o,i)=>o===orders[i]))return memo.value;
    const value=JSON.stringify([p,orders],(name,value)=>['fileData','data'].includes(name)?undefined:value);
    fingerprintCache.set(p,{orders,value});return value;
  }
  function retainPaymentDrafts(current,incoming){
    if(!incoming)return incoming;
    const drafts=(current?.payments||[]).filter(row=>row.isDraft&&!(incoming.payments||[]).some(saved=>saved.id===row.id));
    return drafts.length?{...incoming,payments:[...(incoming.payments||[]),...drafts]}:incoming;
  }
  const staleSections=new Set(),sectionTimes=new Map(),rowWrites=new Map(),bundleLoading=new Map();
  const sectionNames=['boq','costing','order','documents'];
  const sectionFresh=(id,part)=>Date.now()-(sectionTimes.get(id+':'+part)||0)<30000;
  let warmTimer;
  function warmOtherSections(id,scope,version){
    clearTimeout(warmTimer);
    warmTimer=setTimeout(()=>{
      if(S.id!==id||userScope()!==scope||(loadVersions.get(id)||0)!==version||salesProjectMode!=='overview'||bundleLoading.get(id)===version)return;
      const parts=sectionNames.filter(part=>part!==S.tab&&(!S.cache.has(id+':'+part)||staleSections.has(id+':'+part)||!sectionFresh(id,part))&&!S.errors.has(id+':'+part)&&S.loading.get(id+':'+part)!==version);
      if(!parts.length)return;
      bundleLoading.set(id,version);
      for(const part of parts)S.loading.set(id+':'+part,version);
      api(`/api/project-workspace/${encodeURIComponent(id)}/bundle`).then(result=>{
        if(userScope()!==scope||(loadVersions.get(id)||0)!==version)return;
        for(const part of parts)if(result.sections?.[part])applySection(id,part,result.sections[part]);
      }).catch(()=>{/* An opened tab retries its own request if prefetch fails. */}).finally(()=>{
        if(userScope()!==scope)return;
        if(bundleLoading.get(id)===version)bundleLoading.delete(id);
        for(const part of parts)if(S.loading.get(id+':'+part)===version)S.loading.delete(id+':'+part);
        if(S.id===id&&userScope()===scope){
          if(!S.cache.has(cacheKey(S.tab))&&!S.errors.has(cacheKey(S.tab)))load(S.tab,true,id,false);
          if(!editingWorkspace())paint();
        }
      });
    },120);
  }
  function cacheSection(id,part,data){const k=id+':'+part;S.cache.set(k,data);sectionTimes.set(k,Date.now());staleSections.delete(k);S.errors.delete(k);}
  function markStale(id,parts){for(const part of parts)staleSections.add(id+':'+part);}
  function applySection(id,part,data){
    const k=id+':'+part,save=part==='costing'?costingSaves.get(id):part==='order'?referenceSaves.get(id):null;
    if(part==='order'&&rowWrites.get(currentUser?.id+':'+id)?.size){staleSections.add(k);return;}
    if(part==='order'&&data.order)data.order=retainPaymentDrafts(S.cache.get(k)?.order,data.order);
    cacheSection(id,part,save?.dirty?save.view:data);
  }
  function sectionError(id,part,message){
    const k=id+':'+part,denied=/access|not found|sign in|unauthoriz|forbidden/i.test(message);
    staleSections.delete(k);
    if(!denied&&S.cache.has(k)){sectionTimes.set(k,Date.now());return;}
    S.errors.set(k,message);
    if(denied)S.cache.delete(k);
  }
  function editingWorkspace(){return !!document.activeElement?.closest('.pw-content input,.pw-content select');}
  function load(part,refresh=false,id=S.id,startWarm=true){
    const k=id+':'+part,scope=userScope(),userId=currentUser?.id,version=loadVersions.get(id)||0;
    if(part==='order'&&rowWrites.get(userId+':'+id)?.size)return;
    if(!refresh&&S.cache.has(k)||S.loading.get(k)===version)return;
    S.loading.set(k,version);
    api(`/api/project-workspace/${encodeURIComponent(id)}/${part}`).then(data=>{if(userScope()===scope&&(loadVersions.get(id)||0)===version)applySection(id,part,data);})
      .catch(error=>{if(userScope()===scope&&(loadVersions.get(id)||0)===version)sectionError(id,part,error.message);})
      .finally(()=>{if(userScope()!==scope)return;if(S.loading.get(k)===version)S.loading.delete(k);if(S.id===id&&S.tab===part&&!editingWorkspace())paint();});
    if(startWarm&&S.id===id)warmOtherSections(id,scope,version);
  }
  function invalidate(parts=sectionNames){
    loadVersions.set(S.id,(loadVersions.get(S.id)||0)+1);markStale(S.id,parts);
    for(const part of parts)S.errors.delete(S.id+':'+part);
  }
  function mergeOrderMetadata(shared,order){
    const merged={...shared,...order};
    if(order.invoices)merged.invoices=order.invoices.map(invoice=>({...shared?.invoices?.find(existing=>existing.id===invoice.id),...invoice}));
    if(order.po)merged.po={...shared?.po,...order.po};
    return merged;
  }
  function syncLinkedOrder(order){
    const shared=(salesData().orderBook||[]).find(o=>o.id===order.id);if(shared)Object.assign(shared,mergeOrderMetadata(shared,order));
    for(const project of salesData().projects||[])if(projectOrders(project).some(o=>o.id===order.id)){
      project.linkedOrderPayment={orderNo:order.orderNo||shared?.orderNo,orderValue:order.orderValue??shared?.orderValue,paymentReceived:order.paymentReceived};
      fingerprintCache.delete(project);S.fingerprints.set(project.id,projectFingerprint(project));
    }
  }
  function updatePaymentSummary(order){
    if(S.tab!=='order')return;
    const cards=document.querySelectorAll('.pw-order-card .pw-kpi strong');
    if(cards[1])cards[1].textContent=money(order.paymentReceived);
    if(cards[2])cards[2].textContent=money(Number(order.orderValue)-Number(order.paymentReceived));
    const note=document.querySelector('.pw-payments > .pw-muted');
    if(note&&order.legacyPaymentReceived!=null)note.textContent='Preserved historical receipts: '+money(order.legacyPaymentReceived);
  }
  const card=(label,value,i='file-text',tone='')=>`<div class="pw-kpi ${tone}"><span>${icon(i)}</span><div><small>${label}</small><strong>${value}</strong></div></div>`;
  const table=(heads,rows,foot='')=>`<div class="pw-table-wrap"><table><thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows||`<tr><td colspan="${heads.length}" class="pw-empty">No records to display.</td></tr>`}</tbody>${foot?`<tfoot>${foot}</tfoot>`:''}</table></div>`;
  const field=(label,name,value='',type='text')=>`<label>${label}<input name="${name}" type="${type}" value="${E(value)}" ${type==='number'?'min="0" step="0.01"':''}></label>`;
  function referenceField(label,name,value,options,editable){
    const selected=options.find(option=>String(option.no).toLowerCase()===String(value||'').toLowerCase());
    return `<div class="pw-order-field"><label for="pw-${name}">${label}</label>
      <div class="pw-reference" data-pw-reference="${name}">
        <input id="pw-${name}" name="${name}" value="${E(value||'')}" placeholder="Select or enter ${name==='quotationNo'?'quotation':'selection'} no." role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="pw-options-${name}" autocomplete="off" data-record-id="${E(selected?.id||'')}" ${editable?'':'disabled'}>
        <button type="button" data-pw="reference-toggle" aria-label="Show customer ${name==='quotationNo'?'quotations':'selections'}" ${editable?'':'disabled'}>${icon('chevron-down')}</button>
        <div id="pw-options-${name}" class="pw-reference-options" role="listbox" aria-label="${label} options" hidden>
          ${options.map(option=>`<button type="button" role="option" aria-selected="${selected===option}" tabindex="-1" data-pw="reference-option" data-id="${E(option.id||'')}" data-value="${E(option.no)}"><strong>${E(option.no)}</strong>${option.project?`<small>${E(option.project)}</small>`:''}</button>`).join('')}
          <div data-pw-reference-empty ${options.length?'hidden':''}>No matching records. You can enter a reference.</div>
        </div>
      </div></div>`;
  }
  function boq(d){const deliveryStarted=d.rows.some(r=>r.delivered>0);const totals=d.rows.reduce((a,r)=>[a[0]+r.qty,a[1]+r.delivered,a[2]+Math.max(0,r.qty-r.delivered)],[0,0,0]);return `<section class="pw-card pw-boq-card"><h3 class="pw-boq-heading"><span class="pw-boq-title">${icon('package')}BOQ (Bill of Quantities)</span>${d.rows.some(r=>r.directQty>0)?`<span class="pw-boq-legends">${d.rows.some(r=>r.directQty>0&&r.directQty>=r.qty)?'<span class="pw-color-legend"><i aria-hidden="true"></i>Direct Delivery</span>':''}${d.rows.some(r=>r.directQty>0&&r.directQty<r.qty)?'<span class="pw-color-legend"><i class="pw-partial-swatch" aria-hidden="true"></i>Partial Direct delivery</span>':''}</span>`:'<span></span>'}<span class="pw-right"><details class="pw-boq-menu"><summary aria-label="BOQ actions" title="BOQ actions"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="19" r="1.7"/></svg></summary><div>${btn('Export','export')}</div></details></span></h3>${table(['S.No.','Model','BOQ','Delivered Qty','Pending Qty','Stock'],d.rows.map((r,i)=>`<tr class="${deliveryStarted&&r.qty>r.delivered?'pw-boq-pending':''}"><td>${i+1}</td><td><strong>${E(r.model)}</strong></td><td>${r.qty}</td><td class="pw-green ${r.directQty>0?(r.directQty<r.qty?'pw-partial-direct-delivery':'pw-direct-delivery'):''}" ${r.directQty>0?`title="Direct deliveries: ${r.directQty}"`:''}>${r.delivered}</td><td class="${r.qty>r.delivered?'pw-red':'pw-green'}">${Math.max(0,r.qty-r.delivered)}</td><td>${r.stock??0}</td></tr>`).join(''),`<tr><td colspan="2">Total</td>${totals.map(x=>`<td>${x}</td>`).join('')}<td></td></tr>`)}</section><section class="pw-card pw-soft"><h3>${icon('truck')}Delivery History</h3>${table(['Date','DN No.','Model','Delivered Qty'],d.deliveries.map(r=>`<tr class="${r.direct?'pw-direct-history':''}"><td>${E(formatInventoryDate(r.date))}</td><td>${r.direct?E(r.dnNo):btn(E(r.dnNo),'download-dn',`data-id="${E(r.id)}"`)}</td><td>${E(r.model)}</td><td>${r.qty}</td></tr>`).join(''))}</section>`;}
  function projectPreview(project, tab) {
    const label = { boq: 'BOQ', costing: 'Costing', order: 'Payments', documents: 'Documents' }[tab] || 'Project';
    const progress = `<p class="pw-preview-progress" role="status"><span class="pw-preview-spinner" aria-hidden="true"></span>Updating ${label.toLowerCase()} details…</p>`;
    const items = project.boq || [];
    if (tab === 'boq' || tab === 'costing') {
      const rows = items.map((item, index) => {
        const quantity = Number(item.qty ?? item.quantity) || 0;
        const delivered = Number(item.deliveredQty) || 0;
        return `<tr><td>${index + 1}</td><td><strong>${E(item.model || item.modelNo)}</strong></td><td>${quantity}</td>${tab === 'boq' ? `<td>${delivered}</td><td>${Math.max(0, quantity - delivered)}</td><td>${E(item.stock === '' || item.stock == null ? '—' : item.stock)}</td>` : ''}</tr>`;
      }).join('');
      return `${progress}<section class="pw-card pw-preview-card"><h3>${icon('package')}${tab === 'boq' ? 'BOQ (Bill of Quantities)' : 'Project BOQ Items'}</h3>${table(tab === 'boq' ? ['S.No.', 'Model', 'BOQ', 'Delivered Qty', 'Pending Qty', 'Stock'] : ['S.No.', 'Model', 'BOQ'], rows)}</section>`;
    }
    if (tab === 'order') {
      const order = projectOrders(project)[0] || project.linkedOrderPayment;
      return `${progress}<section class="pw-card pw-preview-card"><h3>${icon('file-text')}Order Book</h3>${order ? `<div class="pw-kpis three">${card('Order No.', E(order.orderNo || '—'))}${card('Order Value', money(order.orderValue))}${card('Received', money(order.paymentReceived), 'circle-check', 'green')}</div>` : '<p class="pw-muted">No linked order is available in the current project list.</p>'}</section>`;
    }
    const uploads = project.directDeliveryUploads || [];
    return `${progress}<section class="pw-card pw-preview-card"><h3>${icon('file-text')}Available Project Documents</h3>${uploads.length ? table(['File Name', 'Uploaded On'], uploads.map(file => `<tr><td>${E(file.originalName || 'Delivery Note')}</td><td>${E(formatInventoryDate(file.uploadedAt || file.date) || '—')}</td></tr>`).join('')) : '<p class="pw-muted">Checking linked project documents…</p>'}</section>`;
  }
  function costing(d){
    const enabled=d.editable?'':'disabled';
    const rows=d.rows.map((r,i)=>`<tr data-pw-cost-row="${i}">
      <td>${i+1}</td>
      <td><strong>${E(r.model)}</strong>${r.cost==null?'<small class="pw-red">Price missing</small>':''}</td>
      <td>${r.qty}</td>
      <td class="${r.costSource==='ool'?'pw-ool-cost':''}" title="${r.costSource==='ool'?'Price from OOL direct delivery':''}"><input aria-label="Unit cost ${E(r.model)}" data-cost="cost" type="number" min="0" step="0.01" value="${r.cost??''}" ${enabled}></td>
      <td>${amount(r.cost==null?null:r.qty*r.cost)}</td>
      <td><input aria-label="Selling price ${E(r.model)}" data-cost="selling" type="number" min="0" step="0.01" value="${r.selling==null||r.selling===0?'':Math.round(r.selling*r.qty*100)/100}" ${enabled}></td>
      <td class="${r.cost==null||r.selling==null?'':r.selling>=r.cost?'pw-green':'pw-red'}">${r.selling>0&&r.cost!=null?((r.selling-r.cost)/r.selling*100).toFixed(1)+'%':'—'}</td>
    </tr>`).join('');
    const footer=`<tr>
      <td colspan="2">Total</td><td>${d.rows.reduce((sum,r)=>sum+r.qty,0)}</td><td></td>
      <td data-pw-cost-total>${amount(d.totalCost)}</td>
      <td><input aria-label="Total selling price" name="sellingTotal" type="number" min="0" step="0.01" placeholder="Enter bulk total" data-pw-total-override="${d.totalOverride!=null}" value="${d.totalOverride??(d.totalSale==null?'':Math.round(d.totalSale*100)/100)}" ${enabled}></td>
      <td>${d.margin==null?'—':d.margin.toFixed(1)+'%'}</td>
    </tr>`;
    return `<div class="pw-kpis three">${card('Total Unit Cost',money(d.totalCost))}${card('Selling Price',money(d.totalSale),'tag','green')}${card('Overall Margin',d.margin==null?'—':d.margin.toFixed(1)+'%','tag')}</div>
      <section class="pw-card pw-costing">
        <h3>Costing Sheet<span class="pw-right">${costingSaveStatus(S.id,d.editable)}</span></h3>
        <div class="pw-costing-note"><p class="pw-muted">BOQ quantities come from the project. Selling prices exclude VAT.</p>${d.rows.some(row=>row.costSource==='ool')?'<span class="pw-color-legend"><i aria-hidden="true"></i>Price taken from OOL</span>':''}</div>
        ${table(['S.No.','Model','BOQ','Unit Price (AED)','Total Amount (AED)','Selling Price (AED)','Margin %'],rows,footer)}
        <p class="pw-muted pw-costing-help">Enter a bulk selling price in the total row, or edit individual selling prices.</p>
      </section>`;
  }
  function registerFields(row,editable){
    const status=row.status||(row.paymentConfirmed===false?'Pending':'Received');
    return `<td><select class="pw-register-status payment-status-select ${status==='Received'?'is-received':'is-pending'}" aria-label="Payment status" ${editable?'':'disabled'}>${['Received','Pending'].map(value=>`<option value="${value}" ${value===status?'selected':''}>${value}</option>`).join('')}</select></td><td class="pw-payment-remarks"><input class="pw-register-remarks" aria-label="Payment remarks" value="${E(row.remarks||'')}" placeholder="Enter remarks" maxlength="2000" ${editable?'':'disabled'}><small class="pw-register-state" role="status"></small>${editable&&status==='Pending'?btn('×','register-remove','class="payment-row-remove" aria-label="Delete payment row"'):''}</td>`;
  }
  function paymentRow(item,kind,editable){
    const received=(item.status||(item.paymentConfirmed===false?'Pending':'Received'))==='Received',locked=!editable||received;
    const input=(field,value,type='text')=>`<input data-register-field="${field}" aria-label="Payment ${field}" type="${field==='date'&&locked?'text':type}" value="${E(field==='date'&&locked?String(value||'').split('-').reverse().join('/'):value??'')}" ${type==='number'?'min="0.01" step="0.01"':''} ${locked?'disabled':''}>`;
    return `<tr data-register-kind="${kind}" data-register-id="${E(item.id)}"><td>${paymentDateInput(nativeDateValue(kind==='invoice'?item.invoiceDate:item.date),'data-register-field="date" aria-label="Payment date"',locked)}</td><td>${input('amount',kind==='invoice'?item.totalAmount??item.amount:item.amount,'number')}</td><td><div class="pw-invoice-field">${kind==='invoice'&&(item.fileData||item.hasAttachment)?btn(E(item.invoiceNo||item.fileName||'Invoice'),'invoice-open',`class="pw-invoice-number" data-id="${E(item.id)}" title="View invoice"`):input('invoiceNo',item.invoiceNo)}</div></td>${registerFields(item,editable)}</tr>`;
  }
  async function saveRegisterRow(row,patch){
    const projectId=S.id,kind=row.dataset.registerKind,id=row.dataset.registerId,userId=currentUser?.id;
    const dateField=row.querySelector('[data-payment-date-text]');if(dateField&&paymentDateIso(dateField.value)===null){dateField.setCustomValidity('Enter a valid date as DD/MM/YYYY.');dateField.reportValidity();return;}
    const cached=S.cache.get(projectId+':order'),entry=(kind==='payment'?cached?.order?.payments:cached?.order?.invoices)?.find(item=>item.id===id);
    if(entry?.isDraft){for(const field of row.querySelectorAll('[data-register-field]'))entry[field.dataset.registerField]=field.dataset.registerField==='date'?paymentDateIso(field.value):field.value;entry.status=row.querySelector('.pw-register-status').value;entry.remarks=row.querySelector('.pw-register-remarks').value;Object.assign(entry,patch);if(!(Number(entry.amount)>0)){row.querySelector('.pw-register-state').dataset.state='invalid';row.querySelector('.pw-register-state').textContent='Enter amount to save';return;}}
    const revision=Number(row.dataset.saveRevision||0)+1;row.dataset.saveRevision=revision;
    const status=row.querySelector('.pw-register-state');status.dataset.state='saving';status.textContent='';
    const writeKey=userId+':'+projectId,token={};if(!rowWrites.has(writeKey))rowWrites.set(writeKey,new Set());rowWrites.get(writeKey).add(token);
    try{
      const result=await api(`/api/project-workspace/${encodeURIComponent(projectId)}/order`,{method:'POST',body:JSON.stringify(entry?.isDraft?{payment:{...entry,amount:Number(entry.amount)}}:{registerEdit:{kind,id,...patch}})});
      if(currentUser?.id!==userId||Number(row.dataset.saveRevision)!==revision)return;
      loadVersions.set(projectId,(loadVersions.get(projectId)||0)+1);
      const view=S.cache.get(projectId+':order'),record=(kind==='payment'?view?.order?.payments:view?.order?.invoices)?.find(record=>record.id===id);
      if(record){Object.assign(record,patch);if(kind==='invoice'){if(patch.date!==undefined)record.invoiceDate=patch.date;if(patch.amount!==undefined)record.totalAmount=Number(patch.amount);}if(record.isDraft)delete record.isDraft;}
      if(entry){const locked=entry.status==='Received';row.querySelectorAll('[data-register-field]').forEach(field=>{field.disabled=locked;if(field.dataset.registerField==='date'){field.value=nativeDateValue(entry.date||entry.invoiceDate);}});setPaymentDateLocked(row,locked);if(locked)row.querySelector('.payment-row-remove')?.remove();else if(!row.querySelector('.payment-row-remove'))row.querySelector('.pw-payment-remarks').insertAdjacentHTML('beforeend',btn('×','register-remove','class="payment-row-remove" aria-label="Delete payment row"'));}

      const ref=referenceSaves.get(projectId),refRecord=(kind==='payment'?ref?.view?.order?.payments:ref?.view?.order?.invoices)?.find(record=>record.id===id);if(refRecord)Object.assign(refRecord,patch);

      if(Number(row.dataset.saveRevision)===revision){status.dataset.state='saved';status.textContent='';}
      if(view?.order&&(result.paymentSummary||result.order)){Object.assign(view.order,result.paymentSummary||retainPaymentDrafts(view.order,result.order));if(ref?.view?.order)Object.assign(ref.view.order,result.paymentSummary||result.order);syncLinkedOrder(view.order);if(S.id===projectId)updatePaymentSummary(view.order);}

    }catch(error){if(currentUser?.id===userId){status.dataset.state='error';status.textContent='Not saved — change the field to retry';toast(error.message);}}finally{const writes=rowWrites.get(writeKey);writes?.delete(token);if(!writes?.size)rowWrites.delete(writeKey);}
  }
  document.addEventListener('change',e=>{if(e.target.matches('[data-register-field]'))void saveRegisterRow(e.target.closest('[data-register-id]'),{[e.target.dataset.registerField]:e.target.dataset.registerField==='date'?paymentDateIso(e.target.value):e.target.value});if(e.target.matches('.pw-register-status')){e.target.classList.toggle('is-received',e.target.value==='Received');e.target.classList.toggle('is-pending',e.target.value==='Pending');void saveRegisterRow(e.target.closest('[data-register-id]'),{status:e.target.value});}if(e.target.matches('.pw-register-remarks'))void saveRegisterRow(e.target.closest('[data-register-id]'),{remarks:e.target.value});});
  function order(d){
    const o=d.order;if(!o)return '<section class="pw-card pw-empty">No Order Book record is linked to this project. Select an Orderbook No. in Edit Project.</section>';
    const references=d.references||{quotations:[],selections:[]},enabled=d.editable?'':'disabled';
    return `<section class="pw-card pw-order-card">
      <h3>${icon('file-text')}Order Book<span class="pw-right">${referenceSaveStatus(S.id,d.editable)}</span></h3>
      <div class="pw-form pw-order-fields">
        <label>Order No.<input value="${E(o.orderNo)}" readonly aria-readonly="true"></label>
        <label>Order Date<input value="${E(o.date||'—')}" readonly aria-readonly="true"></label>
        <div class="pw-order-field"><label>Order Status</label><div class="pw-order-status">${statusPill(o.deliveryStatus||o.status)}</div></div>
        ${referenceField('Quotation No.','quotationNo',o.quotationNo,references.quotations,d.editable)}
        ${referenceField('Selection No.','selectionNo',o.selectionNo,references.selections,d.editable)}
        <label>Supplier<input name="supplier" value="${E(o.supplier||'')}" placeholder="Enter supplier name" ${enabled}></label>
      </div>
      <div class="pw-kpis three">${card('Order Value',money(o.orderValue))}${card('Received',money(o.paymentReceived),'circle-check','green')}${card('Balance',money(Number(o.orderValue)-Number(o.paymentReceived)),'clock-3','orange')}</div>
      <dl><div><dt>Payment Terms</dt><dd>${E(o.paymentTerms||'—')}</dd></div></dl>
    </section><section class="pw-card pw-payments"><h3>Payment Register${invoiceUploads.has(S.id)?'<span class="payment-reading-spinner" role="status" aria-label="Reading invoice"></span>':''}<span class="pw-right">${btn('+ Add Payment','payment')}${btn('Upload Invoice','invoice',invoiceUploads.has(S.id)||!d.editable?'disabled':'')}</span></h3>${o.paymentTrackingVersion!==2&&Number(o.paymentReceived)>0?`<p class="pw-muted">Previously recorded receipts: ${money(o.paymentReceived)}</p>`:o.legacyPaymentReceived?`<p class="pw-muted">Preserved historical receipts: ${money(o.legacyPaymentReceived)}</p>`:''}${table(['Date','Payment (AED)','Invoice No.','Status','Remarks'],(o.payments||[]).map(p=>paymentRow(p,'payment',d.editable)).join('')+(o.invoices||[]).map(i=>paymentRow(i,'invoice',d.editable)).join(''))}</section>`;
  }
  function documents(d){const rows=d.documents.filter(f=>(!S.category||f.category===S.category)&&String(f.name).toLowerCase().includes(S.docSearch.toLowerCase()));return `<section class="pw-card"><div class="pw-doc-toolbar"><h3>${icon('file-text')}Project Documents</h3><div class="pw-doc-filters"><input aria-label="Search Documents" placeholder="Search Documents…" data-pw-search-doc value="${E(S.docSearch)}"><select aria-label="Document category" data-pw-category><option value="">All Categories</option>${cats.map(c=>`<option ${S.category===c?'selected':''}>${c}</option>`).join('')}</select>${btn('Upload Files','upload')}</div></div>${table(['','File Name','Category','Uploaded On','Size','Uploaded By','Actions'],rows.map(f=>`<tr><td><input type="checkbox" aria-label="Select ${E(f.name)}" data-pw-doc-select="${E(f.id)}"></td><td>${icon(/\.(png|jpe?g)$/i.test(f.name)?'image':'file-text')}<span class="pw-file-type">${E(String(f.name).split('.').length>1?String(f.name).split('.').pop().toUpperCase():'FILE')}</span>${btn(E(f.name),'doc-open',`data-id="${E(f.id)}"`)}</td><td><span class="pw-category">${E(f.category)}</span></td><td>${E(formatInventoryDate(f.date)||'—')}</td><td>${f.size?(f.size/1024).toFixed(0)+' KB':'—'}</td><td>${E(f.uploadedBy||'—')}</td><td><details><summary aria-label="Document actions">•••</summary><div>${[['Preview / Open','doc-open'],['Download','doc-download'],['Rename','doc-edit'],['Change Category','doc-edit'],['Remove Project Link','doc-remove']].map(([a,b])=>btn(a,b,`data-id="${E(f.id)}"`)).join('')}</div></details></td></tr>`).join(''))}${btn('Download Selected','docs-download')}</section>`;}
  function render(){if(S.user!==userScope()){clearTimeout(warmTimer);for(const save of [...costingSaves.values(),...referenceSaves.values()])clearTimeout(save.timer);costingSaves.clear();referenceSaves.clear();S.cache.clear();S.loading.clear();staleSections.clear();sectionTimes.clear();bundleLoading.clear();loadVersions.clear();S.id='';S.user=userScope();}let projects=(salesData().projects||[]).filter(p=>(S.filter==='all'||S.filter==='completed'&&salesProjectStatus(p)==='Completed'||S.filter==='ongoing'&&salesProjectStatus(p)!=='Completed')&&[p.name,p.customer,salesProjectNo(p),p.location].join(' ').toLowerCase().includes((S.search||salesSearchQuery).toLowerCase()));if(!projects.some(p=>p.id===S.id)){S.id=projects[0]?.id||'';S.tab='boq';}const p=projects.find(p=>p.id===S.id);if(p){const fingerprint=projectFingerprint(p);if(S.fingerprints.get(p.id)!==fingerprint){invalidate();S.fingerprints.set(p.id,fingerprint);}}const pages=Math.max(1,Math.ceil(projects.length/10));S.page=Math.min(S.page,pages);const k=cacheKey(S.tab),data=S.cache.get(k);if(p&&data&&!sectionFresh(p.id,S.tab)&&!editingWorkspace())markStale(p.id,[S.tab]);if(p&&!S.errors.has(k)&&(!data||staleSections.has(k)))load(S.tab,true);const contents=data?({boq,costing,order,documents}[S.tab])(data):S.errors.has(k)?`<div class="pw-empty">${E(S.errors.get(k))}${btn('Retry','retry')}</div>`:projectPreview(p,S.tab);
    return `<div class="pw-workspace"><aside class="pw-sidebar"><div class="pw-filter-tabs">${[['all','All Projects'],['ongoing','Ongoing'],['completed','Completed']].map(([id,label])=>btn(`${label} <b>${(salesData().projects||[]).filter(p=>id==='all'||(salesProjectStatus(p)==='Completed')===(id==='completed')).length}</b>`,'filter',`data-filter="${id}" class="${id===S.filter?'active':''}"`)).join('')}</div><div class="pw-search"><input data-pw-search placeholder="Search project…" value="${E(S.search)}" aria-label="Search project">${btn(icon('filter'),'filters','title="Filter projects"')}</div><div class="pw-projects">${projects.slice((S.page-1)*10,S.page*10).map(p=>btn(`<strong>${E(p.name||salesProjectNo(p))}</strong><small>${E(p.customer)}</small><div><b>#${E(salesProjectNo(p))}</b>${salesProjectStatusHtml(p)}</div>`,'project',`data-id="${E(p.id)}" class="pw-project ${S.id===p.id?'selected':''}"`)).join('')||'<div class="pw-empty">No projects found.</div>'}</div><footer>${btn('‹','page',`data-page="${S.page-1}" ${S.page===1?'disabled':''}`)}<span>${S.page} / ${pages}</span>${btn('›','page',`data-page="${S.page+1}" ${S.page===pages?'disabled':''}`)}</footer></aside><main class="pw-detail">${p?`<header class="pw-project-head"><div><small>${icon('file-text')}Project #${E(salesProjectNo(p))}</small><h2>${E(p.name)}</h2><p>${E(p.customer)}</p></div><div><small>Sales Person</small><strong>${E(salesProjectPeople(p)||'—')}</strong>${salesProjectStatusHtml(p)}</div></header><nav class="pw-tabs">${tabs.map(([id,name,i])=>btn(`${icon(i)}${name}`,'tab',`data-tab="${id}" class="${S.tab===id?'active':''}"`)).join('')}</nav><div class="pw-content" aria-busy="${!data}">${data&&S.errors.has(k)?`<div class="pw-refresh-error" role="status">Could not refresh. Showing saved data. ${btn('Retry','retry')}</div>`:''}${contents}</div>`:'<div class="pw-empty">Select a project to view its workspace.</div>'}</main></div>`;
  }
  function dialog(title,html,save){document.querySelector('[data-pw-modal]')?.remove();const shell=document.createElement('div');shell.className='pw-backdrop';shell.dataset.pwModal='';shell.innerHTML=`<form class="pw-dialog"><h2>${title}</h2><div class="pw-form">${html}</div><p role="alert" class="pw-red"></p><footer><button type="button" data-cancel>Cancel</button><button type="submit" class="primary-button">Save</button></footer></form>`;document.body.appendChild(shell);shell.querySelector('[data-cancel]').onclick=()=>shell.remove();shell.querySelector('form').onsubmit=async e=>{e.preventDefault();const button=shell.querySelector('[type=submit]');if(button.disabled)return;button.disabled=true;try{await save(new FormData(e.target));shell.remove();}catch(err){shell.querySelector('[role=alert]').textContent=err.message;}finally{button.disabled=false;}};}
  function chooseInvoices(projectId){
    const input=document.createElement('input');input.type='file';input.accept='.pdf,.jpg,.jpeg,.png,.doc,.docx';input.multiple=true;
    input.onchange=async()=>{
      const files=[...input.files||[]];if(!files.length||invoiceUploads.has(projectId))return;
      const upload={userId:currentUser?.id};invoiceUploads.set(projectId,upload);if(S.id===projectId)paint();
      try{
        for(const file of files){
          const form=new FormData();form.append('file',file);
          const [extracted,attachment]=await Promise.all([api('/api/sales-crm/order-book/extract-invoice',{method:'POST',body:form}),fileToStoredAttachment(file)]);
          if(currentUser?.id!==upload.userId)return;
          const result=await api(`/api/project-workspace/${encodeURIComponent(projectId)}/order`,{method:'POST',body:JSON.stringify({invoice:{...attachment,...extracted.invoice,status:'Received',paymentConfirmed:true,remarks:''}})});
          if(currentUser?.id!==upload.userId)return;
          loadVersions.set(projectId,(loadVersions.get(projectId)||0)+1);
          if(result.order)updateOrder(result.order);
        }
      }catch(error){if(currentUser?.id===upload.userId)toast(error.message||'Could not read invoice. Please try again.');}
      finally{if(invoiceUploads.get(projectId)===upload)invoiceUploads.delete(projectId);if(S.id===projectId&&currentUser?.id===upload.userId)paint();}
    };
    input.click();
  }
  async function mutate(part,body){
    const id=S.id,result=await request(part,{method:'POST',body:JSON.stringify(body)});
    if(part==='order'&&result.order){loadVersions.set(id,(loadVersions.get(id)||0)+1);const view=S.cache.get(id+':order');if(view)view.order=retainPaymentDrafts(view.order,result.order);markStale(id,['documents']);syncLinkedOrder(result.order);if(S.id===id)paint();}
    else{if(S.id===id){invalidate(part==='documents'?['documents']:sectionNames);if(part==='documents')load('documents',true);paint();}if(part!=='documents')loadSalesCrm({force:true}).then(paint).catch(()=>{});}
  }
  async function openDoc(f,download=false){
    if(!f)return;
    if(f.quoteId){const q=(salesData().quotations||[]).find(q=>q.id===f.quoteId);if(q){if(download)await downloadSalesQuotationPdf(q.id);else openSalesQuotationViewModal(q.id);}return;}
    if(!f.data&&!f.url)return toast('No attachment available.');
    const blob=f.data?await (await fetch(f.data)).blob():await api(f.url);
    if(download)return downloadBlob(blob,f.name);
    const url=URL.createObjectURL(blob),shell=document.createElement('div');shell.className='pw-backdrop';
    shell.innerHTML=`<section class="pw-preview"><header><strong>${E(f.name)}</strong><button type="button" data-download>Download</button><button type="button" data-close aria-label="Close preview">×</button></header><iframe title="Document preview" sandbox="allow-same-origin" src="${url}"></iframe></section>`;
    document.body.appendChild(shell);shell.querySelector('[data-close]').onclick=()=>{URL.revokeObjectURL(url);shell.remove();};shell.querySelector('[data-download]').onclick=()=>downloadBlob(blob,f.name);
  }
  document.addEventListener('click',async e=>{const b=e.target.closest('[data-pw]');if(!b||b.disabled||S.busy)return;const a=b.dataset.pw,id=b.dataset.id,d=S.cache.get(cacheKey(S.tab));b.disabled=true;try{
    if(['project','tab','filter','page'].includes(a)){void flushCosting(S.id);void flushReferences(S.id);}
    if(a==='retry-cost'){await flushCosting(S.id);return;}
    if(a==='retry-references'){await flushReferences(S.id);return;}
    if(a==='project'){clearTimeout(warmTimer);S.id=id;S.tab='boq';paint();warmOtherSections(id,userScope(),loadVersions.get(id)||0);return;}if(a==='tab'){S.tab=b.dataset.tab;const scope=userScope(),version=loadVersions.get(S.id)||0;if(S.cache.has(cacheKey(S.tab)))warmOtherSections(S.id,scope,version);return paint();}if(a==='filter'){S.filter=b.dataset.filter;S.page=1;return paint();}if(a==='page'){S.page=Number(b.dataset.page);return paint();}if(a==='retry'){S.errors.delete(cacheKey(S.tab));load(S.tab,true);return paint();}if(a==='filters'){return dialog('Filter Projects',field('Search name, customer or location','query',S.search),async f=>{S.search=f.get('query');S.page=1;paint();});}
    if(a==='export'){return downloadBlob(new Blob(['Model,BOQ,Delivered,Pending,Stock\n'+d.rows.map(r=>`"${String(r.model).replace(/"/g,'""')}",${r.qty},${r.delivered},${Math.max(0,r.qty-r.delivered)},${r.stock??0}`).join('\n')],{type:'text/csv'}),'BOQ.csv');}
    if(a==='reference-toggle'){const wrapper=b.closest('[data-pw-reference]');if(wrapper.querySelector('[role=listbox]').hidden)openReference(wrapper,true);else closeReferences();return;}
    if(a==='reference-option'){
      const wrapper=b.closest('[data-pw-reference]'),input=wrapper.querySelector('input');input.value=b.dataset.value;input.dataset.recordId=id||'';
      if(input.name==='quotationNo'){
        const selected=d.references.quotations.find(q=>q.id===id),selection=document.querySelector('.pw-order-fields input[name=selectionNo]');
        if(selected?.selectionNo&&!selection.value){selection.value=selected.selectionNo;selection.dataset.recordId=d.references.selections.find(p=>p.no===selected.selectionNo)?.id||'';}
      }
      closeReferences();input.focus();queueReferenceSave(true);return;
    }
    if(a==='register-remove'){const row=b.closest('[data-register-id]');const entry=(d.order.payments||[]).find(item=>item.id===row.dataset.registerId);if(entry?.isDraft){d.order.payments=d.order.payments.filter(item=>item!==entry);paint();return;}await mutate('order',{registerEdit:{kind:row.dataset.registerKind,id:row.dataset.registerId,remove:true}});return;}
    if(a==='payment'){
      if(!d.editable)return;
      const draft={id:crypto.randomUUID(),date:new Date().toISOString().slice(0,10),amount:null,status:'Pending',invoiceNo:'',remarks:'',isDraft:true};
      d.order.payments=[...(d.order.payments||[]),draft];paint();
      document.querySelector(`[data-register-id="${draft.id}"] [data-register-field="amount"]`)?.focus();return;
    }
    if(a==='invoice'){if(d.editable&&!invoiceUploads.has(S.id))chooseInvoices(S.id);return;}
    if(a==='upload'){return dialog('Upload Files','<label>File<input type="file" name="file" required></label><label>Category<select name="category">'+cats.map(c=>`<option>${c}</option>`).join('')+'</select></label>',async f=>{await request('upload',{method:'POST',body:f});invalidate(['documents']);load('documents',true);paint();});}
    if(a==='invoice-open'){const f=(d.order.invoices||[]).find(f=>f.id===id);if(f)await openDoc({data:f.fileData,url:f.attachmentUrl,name:f.fileName||f.invoiceNo});return;}
    if(a==='download-dn'){const blob=await request('delivery/'+id);return downloadBlob(blob,'Delivery Note.pdf');}
    if(a==='docs-download'){for(const checkbox of document.querySelectorAll('[data-pw-doc-select]:checked')){const f=d.documents.find(f=>f.id===checkbox.dataset.pwDocSelect);if(f)await openDoc(f,true);}return;}
    const f=d?.documents?.find(f=>f.id===id);if(a==='doc-open'||a==='doc-download')return await openDoc(f,a==='doc-download');if(a==='doc-edit')return dialog('Document Details',field('File Name','name',f.name)+`<label>Category<select name="category">${cats.map(c=>`<option ${c===f.category?'selected':''}>${c}</option>`).join('')}</select></label>`,async data=>mutate('documents',{id,...Object.fromEntries(data)}));if(a==='doc-remove')return dialog('Remove Project Link','<p>The original file remains available in its source module.</p>',async()=>mutate('documents',{id,remove:true}));
  }catch(err){toast(err.message);}finally{S.busy=false;b.disabled=false;}});

  function closeReferences(){
    for(const wrapper of document.querySelectorAll('[data-pw-reference]')){wrapper.querySelector('[role=listbox]').hidden=true;wrapper.querySelector('input').setAttribute('aria-expanded','false');}
  }
  function openReference(wrapper,showAll=false){
    closeReferences();const input=wrapper.querySelector('input'),query=showAll?'':input.value.trim().toLowerCase();
    const options=[...wrapper.querySelectorAll('[role=option]')];
    for(const option of options)option.hidden=!option.textContent.toLowerCase().includes(query);
    wrapper.querySelector('[data-pw-reference-empty]').hidden=options.some(option=>!option.hidden);
    wrapper.querySelector('[role=listbox]').hidden=false;input.setAttribute('aria-expanded','true');
  }
  document.addEventListener('click',e=>{const wrapper=e.target.closest('[data-pw-reference]');if(!wrapper)closeReferences();else if(e.target.matches('input'))openReference(wrapper,true);});
  document.addEventListener('focusin',e=>{if(!e.target.closest('[data-pw-reference]'))closeReferences();});
  document.addEventListener('input',e=>{const wrapper=e.target.closest('[data-pw-reference]');if(wrapper&&e.target.matches('input')){e.target.dataset.recordId='';openReference(wrapper);}});
  document.addEventListener('keydown',e=>{
    const wrapper=e.target.closest('[data-pw-reference]');if(!wrapper)return;
    if(e.key==='Escape'){e.preventDefault();closeReferences();wrapper.querySelector('input').focus();return;}
    if(!['ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();if(wrapper.querySelector('[role=listbox]').hidden)openReference(wrapper,true);
    const options=[...wrapper.querySelectorAll('[role=option]')].filter(option=>!option.hidden);if(!options.length)return;
    const index=options.indexOf(document.activeElement),next=e.key==='ArrowDown'?(index+1)%options.length:(index<=0?options.length-1:index-1);options[next].focus();
  });

  function referenceSaveStatus(id,editable=true){
    const save=referenceSaves.get(id),state=save?.status||'idle';
    const label=!editable?'View only':state==='saving'?'Saving…':state==='saved'?'Saved':state==='error'?'Not saved':'Autosave on';
    return `<span class="pw-save-status" data-pw-reference-status data-state="${state}" role="status" aria-live="polite" title="${E(save?.error||'')}">${label}${state==='error'?btn('Retry','retry-references'):''}</span>`;
  }
  function showReferenceStatus(id){
    if(S.id!==id||S.tab!=='order'||activeView!=='salesDesk'||salesDeskScreen!=='projects')return;
    const status=document.querySelector('[data-pw-reference-status]');if(status)status.outerHTML=referenceSaveStatus(id);
  }
  function queueReferenceSave(immediate=false){
    const view=S.cache.get(cacheKey('order')),fields=document.querySelector('.pw-order-fields');if(!view?.editable||!fields)return;
    const quotation=fields.querySelector('[name=quotationNo]'),selection=fields.querySelector('[name=selectionNo]'),supplier=fields.querySelector('[name=supplier]');
    const id=S.id,save=referenceSaves.get(id)||{revision:0,inFlight:false,userId:currentUser.id};clearTimeout(save.timer);
    save.affectsQuote=save.affectsQuote||String(view.order.quotationNo||'')!==quotation.value;
    save.payload={quotationNo:quotation.value,quotationId:quotation.dataset.recordId||'',selectionNo:selection.value,selectionId:selection.dataset.recordId||'',supplier:supplier.value};
    Object.assign(view.order,{quotationNo:quotation.value,selectionNo:selection.value,selectionWorkflowId:selection.dataset.recordId||'',supplier:supplier.value});
    save.view=structuredClone(view);save.revision++;save.dirty=true;save.status='saving';save.error='';referenceSaves.set(id,save);showReferenceStatus(id);
    if(immediate){save.timer=null;void flushReferences(id);}else save.timer=setTimeout(()=>{save.timer=null;void flushReferences(id);},600);
  }
  async function flushReferences(id,keepalive=false){
    const save=referenceSaves.get(id);if(!save?.dirty||save.inFlight||save.userId!==currentUser?.id)return;
    clearTimeout(save.timer);save.timer=null;const revision=save.revision,body=JSON.stringify(save.payload);
    save.inFlight=true;save.status='saving';save.error='';showReferenceStatus(id);
    try{
      const result=await api(`/api/project-workspace/${encodeURIComponent(id)}/order`,{method:'POST',body,keepalive:keepalive&&new Blob([body]).size<60000});
      if(save.userId!==currentUser?.id||referenceSaves.get(id)!==save)return;
      if(save.revision===revision){
        loadVersions.set(id,(loadVersions.get(id)||0)+1);save.dirty=false;save.status='saved';
        for(const k of S.cache.keys())if(k.endsWith(':order')&&k!==id+':order')staleSections.add(k);if(save.affectsQuote){markStale(id,['costing','documents']);load('costing',true,id);load('documents',true,id);save.affectsQuote=false;}
        try{const latest=result.order?{...save.view,order:retainPaymentDrafts(S.cache.get(id+':order')?.order,result.order)}:await api(`/api/project-workspace/${encodeURIComponent(id)}/order`);if(save.revision===revision&&save.userId===currentUser?.id&&referenceSaves.get(id)===save){save.view=structuredClone(latest);cacheSection(id,'order',latest);syncLinkedOrder(latest.order);}}catch{/* The reference write already succeeded. */}
      }
    }catch(error){save.status='error';save.error=error.message;}
    finally{save.inFlight=false;if(referenceSaves.get(id)===save&&save.userId===currentUser?.id){showReferenceStatus(id);if(save.dirty&&save.revision!==revision&&!save.timer)void flushReferences(id);}}
  }
  document.addEventListener('input',e=>{if(e.target.matches('.pw-order-fields input[name=quotationNo], .pw-order-fields input[name=selectionNo], .pw-order-fields input[name=supplier]'))queueReferenceSave();});
  document.addEventListener('change',e=>{if(e.target.matches('.pw-order-fields input[name=quotationNo], .pw-order-fields input[name=selectionNo], .pw-order-fields input[name=supplier]'))void flushReferences(S.id);});

  function costingVisible(id){
    return S.id===id&&S.tab==='costing'&&activeView==='salesDesk'&&salesDeskScreen==='projects'&&salesProjectMode==='overview'&&!!document.querySelector('.pw-costing');
  }
  function costingSaveStatus(id,editable=true){
    const save=costingSaves.get(id),state=save?.status||'idle';
    const label=!editable?'View only':state==='saving'?'Saving…':state==='saved'?'Saved':state==='error'?'Not saved':'Autosave on';
    return `<span class="pw-save-status" data-pw-save-status data-state="${state}" role="status" aria-live="polite" title="${E(save?.error||'')}">${label}${state==='error'?btn('Retry','retry-cost'):''}</span>`;
  }
  function showCostingSaveStatus(id){
    if(!costingVisible(id))return;
    const element=document.querySelector('[data-pw-save-status]');
    if(element)element.outerHTML=costingSaveStatus(id);
  }
  function queueCostingSave(){
    const view=S.cache.get(cacheKey('costing'));if(!view?.editable)return;
    const id=S.id,save=costingSaves.get(id)||{revision:0,inFlight:false,userId:currentUser.id};
    clearTimeout(save.timer);
    save.revision++;save.dirty=true;save.status='saving';save.error='';save.view=structuredClone(view);
    save.payload={autosave:true,rows:view.rows.map(({model,qty,cost,selling})=>({model,qty,cost,selling})),totalSale:view.totalOverride??null};
    costingSaves.set(id,save);showCostingSaveStatus(id);
    save.timer=setTimeout(()=>{save.timer=null;void flushCosting(id);},600);
  }
  function showSavedCosting(id,latest){
    cacheSection(id,'costing',latest);
    if(!costingVisible(id))return;
    const active=document.activeElement;
    if(!active?.matches('.pw-costing input')){paint();return;}
    for(const row of document.querySelectorAll('[data-pw-cost-row]')){
      const r=latest.rows[Number(row.dataset.pwCostRow)];if(!r)continue;
      const cost=row.querySelector('[data-cost="cost"]'),selling=row.querySelector('[data-cost="selling"]');
      if(cost!==active)cost.value=r.cost??'';
      if(selling!==active)selling.value=r.selling==null||r.selling===0?'':Math.round(r.selling*r.qty*100)/100;
    }
    const total=document.querySelector('[name=sellingTotal]');
    total.dataset.pwTotalOverride=String(latest.totalOverride!=null);
    if(total!==active)total.value=latest.totalOverride??(latest.totalSale==null?'':Math.round(latest.totalSale*100)/100);
    previewCosting();
  }
  async function flushCosting(id,keepalive=false){
    const save=costingSaves.get(id);
    if(!save?.dirty||save.inFlight||save.userId!==currentUser?.id)return;
    clearTimeout(save.timer);save.timer=null;
    const revision=save.revision,payload=structuredClone(save.payload);
    if(payload.rows.some(r=>[r.cost,r.selling].some(v=>v!=null&&(!Number.isFinite(v)||v<0)))||payload.totalSale!=null&&(!Number.isFinite(payload.totalSale)||payload.totalSale<0)){
      save.status='error';save.error='Enter valid non-negative prices';showCostingSaveStatus(id);return;
    }
    save.inFlight=true;save.status='saving';save.error='';showCostingSaveStatus(id);
    try{
      const body=JSON.stringify(payload);
      const result=await api(`/api/project-workspace/${encodeURIComponent(id)}/costing`,{method:'POST',body,keepalive:keepalive&&new Blob([body]).size<60000});
      if(save.userId!==currentUser?.id||costingSaves.get(id)!==save)return;
      for(const defaults of result.equipmentCostDefaults||[]){
        const order=(salesData().orderBook||[]).find(order=>order.id===defaults.id);
        if(order&&Number(String(order.equipmentCost||0).replace(/,/g,''))===0)Object.assign(order,defaults);
      }
      if(save.revision===revision){
        loadVersions.set(id,(loadVersions.get(id)||0)+1);save.dirty=false;save.status='saved';
        markStale(id,['documents']);
        // Refresh allocated bulk prices without replacing an input that is being edited.
        try{
          const latest=result.costing||await api(`/api/project-workspace/${encodeURIComponent(id)}/costing`);
          if(save.revision===revision&&save.userId===currentUser?.id&&costingSaves.get(id)===save){save.view=structuredClone(latest);showSavedCosting(id,latest);}
        }catch{/* The write succeeded; a later tab load can refresh its display. */}
      }
    }catch(error){
      save.status='error';save.error=error.message;
    }finally{
      save.inFlight=false;
      if(costingSaves.get(id)===save&&save.userId===currentUser?.id){
        showCostingSaveStatus(id);
        if(save.dirty&&save.revision!==revision&&!save.timer)void flushCosting(id);
      }
    }
  }
  function flushWorkspaceSaves(keepalive=false){for(const id of costingSaves.keys())void flushCosting(id,keepalive);for(const id of referenceSaves.keys())void flushReferences(id,keepalive);}
  window.addEventListener('beforeunload',event=>{
    if([...costingSaves.values(),...referenceSaves.values()].some(save=>save.dirty&&save.userId===currentUser?.id)){
      flushWorkspaceSaves(true);event.preventDefault();event.returnValue='';
    }
  });
  window.addEventListener('pagehide',()=>flushWorkspaceSaves(true));
  window.addEventListener('online',()=>flushWorkspaceSaves());
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushWorkspaceSaves(true);});

  function previewCosting(changedInput){
    const d=S.cache.get(cacheKey('costing'));if(!d)return;
    let cost=0,sale=0,missing=false,missingSale=false;
    for(const row of document.querySelectorAll('[data-pw-cost-row]')){const r=d.rows[Number(row.dataset.pwCostRow)],c=row.querySelector('[data-cost="cost"]').value,v=row.querySelector('[data-cost="selling"]').value;r.cost=c===''?null:Number(c);r.selling=v===''?(r.selling===0?0:null):Number(v)/(r.qty||1);missing ||=r.cost==null;missingSale ||=r.selling==null;cost+=r.qty*(r.cost||0);sale+=r.qty*(r.selling||0);row.cells[4].textContent=amount(r.cost==null?null:r.qty*r.cost);row.cells[6].className=r.cost==null||r.selling==null?'':r.selling>=r.cost?'pw-green':'pw-red';row.cells[6].textContent=r.selling>0&&r.cost!=null?((r.selling-r.cost)/r.selling*100).toFixed(1)+'%':'—';}
    const totalInput=document.querySelector('[name="sellingTotal"]');
    if(changedInput===totalInput)totalInput.dataset.pwTotalOverride=String(totalInput.value!=='');
    else if(changedInput?.dataset.cost==='selling')totalInput.dataset.pwTotalOverride='false';
    const total=totalInput.dataset.pwTotalOverride==='true'?totalInput.value:'';
    d.totalOverride=total===''?null:Number(total);d.totalCost=missing?null:cost;d.totalSale=total!==''?Number(total):missingSale?null:sale;d.margin=d.totalSale>0&&d.totalCost!=null?(d.totalSale-d.totalCost)/d.totalSale*100:null;
    const values=document.querySelectorAll('.pw-content .pw-kpi strong');if(values[0])values[0].textContent=money(d.totalCost);if(values[1])values[1].textContent=money(d.totalSale);if(values[2])values[2].textContent=d.margin==null?'—':d.margin.toFixed(1)+'%';
    const foot=document.querySelector('.pw-content tfoot tr');if(foot){foot.children[3].textContent=amount(d.totalCost);if(totalInput.dataset.pwTotalOverride!=='true')totalInput.value=d.totalSale==null?'':Math.round(d.totalSale*100)/100;foot.children[5].textContent=d.margin==null?'—':d.margin.toFixed(1)+'%';}
  }
  document.addEventListener('input',e=>{if(e.target.matches('[data-cost], .pw-content [name="sellingTotal"]')){previewCosting(e.target);queueCostingSave();}if(e.target.matches('[data-pw-search]')){S.search=e.target.value;S.page=1;const pos=e.target.selectionStart;paint();const field=document.querySelector('[data-pw-search]');field?.focus();field?.setSelectionRange(pos,pos);}if(e.target.matches('[data-pw-search-doc]')){S.docSearch=e.target.value;const pos=e.target.selectionStart;paint();const field=document.querySelector('[data-pw-search-doc]');field?.focus();field?.setSelectionRange(pos,pos);}});
  document.addEventListener('change',e=>{if(e.target.matches('[data-cost], .pw-content [name="sellingTotal"]'))void flushCosting(S.id);if(e.target.matches('[data-pw-category]')){S.category=e.target.value;paint();}});
  document.addEventListener('toggle',e=>{if(!e.target.matches('.pw-workspace details')||!e.target.open)return;const panel=e.target.querySelector('div'),r=e.target.getBoundingClientRect();Object.assign(panel.style,{position:'fixed',right:'auto',left:Math.max(12,r.right-panel.offsetWidth)+'px',top:Math.max(12,Math.min(r.bottom+4,innerHeight-panel.offsetHeight-12))+'px'});},true);
  function updateOrder(order){
    for(const [key,view] of S.cache)if(key.endsWith(':order')&&view.order?.id===order.id){
      view.order=retainPaymentDrafts(view.order,order);markStale(key.slice(0,-6),['boq','costing','documents']);
      sectionTimes.set(key,Date.now());
      const save=referenceSaves.get(key.slice(0,-6));
      if(save?.dirty){for(const field of ['quotationNo','selectionNo','supplier'])view.order[field]=save.payload[field];save.view=structuredClone(view);}
    }
    syncLinkedOrder(order);
    if(activeView==='salesDesk'&&salesDeskScreen==='projects'&&salesProjectMode==='overview'){
      if(!document.activeElement?.matches('.pw-content input,.pw-content select'))paint();
      else if(S.cache.get(cacheKey('order'))?.order?.id===order.id)updatePaymentSummary(order);
    }
  }
  window.projectWorkspace={render,invalidate,updateOrder};
})();
