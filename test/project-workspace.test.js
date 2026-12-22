const test=require('node:test'),assert=require('node:assert/strict');
const {createProjectWorkspace,margin,received}=require('../project-workspace');
function fixture(){let store={projects:[{id:'p',name:'Test Project',projectNo:'100',customer:'Customer',boq:[{model:'MODEL',qty:2}],workspace:{}}],orderBook:[{id:'o',projectNo:'100',customer:'Customer',orderValue:1050,paymentReceived:300,payments:[],invoices:[]}],quotations:[]};let costing={sheets:[],priceItems:[{model:'MODEL',finalPrice:100}]};
const d={readSalesCrm:async()=>structuredClone(store),writeSalesCrm:async s=>{store=s;},salesCrmView:async(s,u)=>u.id==='denied'?{projects:[],orderBook:[],quotations:[]} : s,salesProjectAssignedTo:(_project,user)=>user.id!=='denied',staffOwns:()=>true,readCostingSheets:async()=>structuredClone(costing),writeCostingSheets:async s=>{costing=s;},normalizeCostingSheet:s=>s,readInventory:async()=>({deliveryNotes:[{id:'dn',projectName:'Test Project',customerName:'Customer',status:'Delivered',lines:[{modelNo:'MODEL',qtyGoingOut:1}]}],returnDeliveryNotes:[]}),send:(res,status,body)=>Object.assign(res,{status,body}),readJson:async req=>req.body,saveUpload:async()=>{},readUpload:async()=>Buffer.from('file'),collect:async()=>Buffer.alloc(0),parseMultipart:()=>[]};const api=createProjectWorkspace(d);return{deps:d,store:()=>store,costing:()=>costing,call:async(part,body,user={id:'admin',role:'Admin',name:'Admin'})=>{const res={writeHead(status,headers){this.status=status;this.headers=headers;},end(bytes){this.bytes=bytes;}};await api.route({method:body?'POST':'GET',headers:{},body},res,new URL('http://local/api/project-workspace/p/'+part),user);return res;}};}
test('costing uses BOQ and snapshots retained prices in one canonical sheet',async()=>{const f=fixture();let r=await f.call('costing');assert.equal(r.body.rows[0].cost,100);assert.equal(r.body.totalCost,200);r=await f.call('costing',{rows:[{cost:100,selling:200}],totalSale:''});assert.equal(r.status,200);f.costing().priceItems[0].finalPrice=999;r=await f.call('costing');assert.equal(r.body.rows[0].cost,100);assert.equal(r.body.margin,50);await f.call('costing',{rows:[{cost:100,selling:200}],totalSale:1000});r=await f.call('costing');assert.equal(r.body.totalSale,1000);assert.equal(r.body.margin,80);assert.equal(f.costing().sheets.length,1);assert.equal(f.store().projects.length,1);});

test('Project costing automatically records its creator and retains shared access after another person edits',async()=>{
 const f=fixture(),creator={id:'creator',name:'Creator',role:'Staff'},salesperson={id:'salesperson',name:'Sales Person',role:'Staff'};
 const body={rows:[{cost:100,selling:200}],createdById:'forged',createdByName:'Forged'};
 assert.equal((await f.call('costing',body,creator)).status,200);
 const first=f.costing().sheets[0];
 assert.equal(first.createdById,creator.id);assert.equal(first.createdByName,creator.name);assert.equal(first.salesPerson,creator.name);
 Object.assign(first,{ownerId:salesperson.id,salesPersonId:salesperson.id,salesPerson:salesperson.name});
 assert.equal((await f.call('costing',body,salesperson)).status,200);
 const saved=f.costing().sheets[0],{sharedSalesAccess}=require('../sales-document-access');
 assert.equal(saved.createdById,creator.id);assert.equal(saved.createdByName,creator.name);assert.equal(saved.salesPerson,salesperson.name);
 assert.ok(sharedSalesAccess(saved,creator));assert.ok(sharedSalesAccess(saved,salesperson));
});
test('invoice upload does not confirm payment and historical received is preserved',async()=>{const f=fixture();await f.call('order',{invoice:{invoiceNo:'INV',totalAmount:500}});let r=await f.call('order');assert.equal(r.body.order.paymentReceived,300);await f.call('order',{payment:{amount:100,status:'Pending'}});r=await f.call('order');assert.equal(r.body.order.paymentReceived,300);await f.call('order',{payment:{amount:100,status:'Received'}});r=await f.call('order');assert.equal(r.body.order.paymentReceived,400);assert.equal(received(r.body.order),400);});
test('BOQ history is project scoped and denied users cannot read or mutate',async()=>{const f=fixture();const r=await f.call('boq');assert.equal(r.body.rows[0].delivered,1);assert.equal(r.body.deliveries.length,1);for(const part of ['overview','costing','order','documents','links'])assert.equal((await f.call(part,null,{id:'denied',role:'Staff'})).status,404);assert.equal((await f.call('links',{orderId:'o'},{id:'denied',role:'Staff'})).status,404);});
test('removing a linked document hides only its link, preserving the source',async()=>{const f=fixture();await f.call('documents',{id:'dn:dn',remove:true});assert.equal((await f.call('documents')).body.documents.length,0);assert.equal((await f.call('boq')).body.deliveries.length,1);});
test('missing prices and gross margin are explicit',async()=>{assert.equal(margin(0,100),null);assert.equal(margin(200,100),50);assert.equal(margin(100,120),-20);const f=fixture();f.costing().priceItems=[];assert.equal((await f.call('costing')).body.totalCost,null);assert.equal((await f.call('costing',{rows:[{cost:null,selling:100}]})).status,400);});

test('FWW configuration suffixes use the matching size and family price', async () => {
 const f=fixture();
 f.store().projects[0].boq=[
  {model:'FWW1000VFNLEH-A0AE',qty:2},
  {model:'FWW1000VANL',qty:1},
  {model:'FWW2000TF-R',qty:1},
  {model:'FWW1800TA-L',qty:1}
 ];
 f.costing().priceItems=[
  {model:'FWW1000VF',finalPrice:1602},
  {model:'FWW1000VA',finalPrice:1700},
  {model:'FWW2000TF',finalPrice:2200},
  {model:'FWW1800TA',finalPrice:1800}
 ];
 const rows=(await f.call('costing')).body.rows;
 assert.deepEqual(rows.map(row=>row.cost),[1602,1700,2200,1800]);
 assert.equal(rows[0].model,'FWW1000VFNLEH-A0AE');
 f.store().projects[0].workspace.costingDraft={rows:[{model:'FWW1000VFNLEH-A0AE',cost:null,selling:null}],totalSale:50000};
 assert.equal((await f.call('costing')).body.rows[0].cost,1602);
 delete f.store().projects[0].workspace.costingDraft;
 f.costing().priceItems.unshift({model:'FWW1000VFNLEH-A0AE',finalPrice:1900});
 assert.equal((await f.call('costing')).body.rows[0].cost,1900);
});


test('restricted costing remains private even when its project is visible',async()=>{
 const f=fixture();f.store().projects[0].workspace.costingSheetId='private';f.costing().sheets=[{id:'private',customer:'Customer',rows:[{model:'MODEL',increasedFinalPrice:999,sellingPrice:2000}]}];f.deps.staffOwns=()=>false;
 const staff={id:'staff',role:'Staff'};
 assert.equal((await f.call('costing',null,staff)).status,403);
 const overview=(await f.call('overview',null,staff)).body;
 assert.equal(overview.totalCost,null);assert.equal(overview.margin,null);assert.equal(overview.project.workspace,undefined);
 assert.equal((await f.call('links',null,staff)).body.sheets.length,0);
 assert.equal((await f.call('costing',{rows:[{cost:1,selling:2}]},staff)).status,403);
});

test('read-only project viewers cannot change records',async()=>{
 const f=fixture();f.deps.salesProjectAssignedTo=()=>false;
 assert.equal((await f.call('overview',null,{id:'staff',role:'Staff'})).body.editable,false);
 assert.equal((await f.call('order',{payment:{amount:100,status:'Received'}},{id:'staff',role:'Staff'})).status,403);
});

test('record links reject another customer and another project',async()=>{
 const f=fixture();f.store().orderBook.push({id:'other',customer:'Someone Else'});
 assert.equal((await f.call('links',{orderId:'other'})).status,400);
 f.store().quotations.push({id:'q',customer:'Customer',salesProjectId:'another-project'});
 assert.equal((await f.call('links',{quotationId:'q'})).status,403);
 assert.equal((await f.call('links')).body.quotes.length,0);
});

test('linked quotation uses manual subtotal less discount without VAT',async()=>{
 const f=fixture();f.store().orderBook[0].orderValue=0;f.store().quotations.push({id:'q',salesProjectId:'p',customer:'Customer',manualSubtotal:'1,000',discount:100,items:[{description:'MODEL',qty:2,unitPrice:600}]});
 const result=(await f.call('costing')).body;
 assert.equal(result.rows[0].selling,600);assert.equal(result.totalSale,900);assert.equal(result.totalOverride,900);
 assert.ok(Math.abs(result.margin-77.7777777778)<0.00001);
});

test('zero saved cost remains retained and missing model prices stay explicit',async()=>{
 const f=fixture();await f.call('costing',{rows:[{cost:0,selling:100}]});
 assert.equal((await f.call('costing')).body.rows[0].cost,0);
 f.store().projects[0].boq.push({model:'MISSING',qty:1});
 const result=(await f.call('costing')).body;assert.equal(result.rows[1].cost,null);assert.equal(result.totalCost,null);
});


test('autosave preserves unfinished costing without treating missing prices as zero',async()=>{
 const f=fixture();
 assert.equal((await f.call('costing',{autosave:true,rows:[{model:'MODEL',qty:2,cost:125,selling:null}],totalSale:null})).status,200);
 let result=(await f.call('costing')).body;
 assert.equal(result.rows[0].cost,125);assert.equal(result.rows[0].selling,null);assert.equal(result.totalCost,250);assert.equal(result.totalSale,1000);
 assert.equal(f.costing().sheets.length,0);
 assert.equal((await f.call('costing',{autosave:true,rows:[{model:'MODEL',qty:2,cost:null,selling:null}],totalSale:1000})).status,200);
 result=(await f.call('costing')).body;assert.equal(result.totalCost,null);assert.equal(result.totalSale,1000);assert.equal(result.margin,null);
 assert.equal((await f.call('costing',{autosave:true,rows:[{model:'MODEL',qty:2,cost:100,selling:null}],totalSale:1000})).status,200);
 result=(await f.call('costing')).body;assert.equal(result.totalSale,1000);assert.equal(result.margin,80);assert.equal(f.costing().sheets.length,1);
 assert.equal(f.store().projects[0].workspace.costingDraft,undefined);
});

test('autosave can clear saved prices without replacing canonical prices with zero',async()=>{
 const f=fixture();await f.call('costing',{rows:[{cost:100,selling:200}]});
 await f.call('costing',{autosave:true,rows:[{model:'MODEL',qty:2,cost:null,selling:200}],totalSale:null});
 const result=(await f.call('costing')).body;assert.equal(result.rows[0].cost,null);assert.equal(result.totalCost,null);
 assert.equal(f.costing().sheets[0].rows[0].increasedFinalPrice,100);
 await f.call('costing',{autosave:true,rows:[{model:'MODEL',qty:2,cost:150,selling:200}],totalSale:null});
 assert.equal(f.costing().sheets.length,1);assert.equal((await f.call('costing')).body.rows[0].cost,150);
});

test('autosave rejects stale BOQ mapping and invalid prices',async()=>{
 const f=fixture();
 assert.equal((await f.call('costing',{autosave:true,rows:[{model:'CHANGED',qty:2,cost:1,selling:2}]})).status,400);
 assert.equal((await f.call('costing',{autosave:true,rows:[{model:'MODEL',qty:3,cost:1,selling:2}]})).status,400);
 assert.equal((await f.call('costing',{autosave:true,rows:[{model:'MODEL',qty:2,cost:-1,selling:2}]})).status,400);
 assert.equal(f.store().projects[0].workspace.costingDraft,undefined);
 assert.equal(f.costing().sheets.length,0);
});


test('order references list only the current customer and save supplier and selected records',async()=>{
 const f=fixture();f.store().quotations=[{id:'q1',no:'Q-1',customer:'Customer',selectionNo:'SEL-Q',project:'Project One'},{id:'q2',no:'Q-OTHER',customer:'Other Customer'}];
 let requestedUser;f.deps.listProjects=async(query,hidden,user)=>{requestedUser=user;return [{id:'s1',selectionNumber:'SEL-1',customer:'Customer',project:'Project One'},{id:'s2',selectionNumber:'SEL-OTHER',customer:'Other Customer'}];};
 const before=(await f.call('order')).body;
 assert.deepEqual(before.references.quotations.map(q=>q.no),['Q-1']);assert.deepEqual(before.references.selections.map(p=>p.no),['SEL-1','SEL-Q']);assert.equal(requestedUser.id,'admin');
 assert.equal((await f.call('order',{quotationNo:'Q-1',quotationId:'q1',selectionNo:'SEL-1',selectionId:'s1',supplier:'Daikin Middle East FZE'})).status,200);
 const order=(await f.call('order')).body.order;assert.equal(order.quotationNo,'Q-1');assert.equal(order.selectionNo,'SEL-1');assert.equal(order.selectionWorkflowId,'s1');assert.equal(order.supplier,'Daikin Middle East FZE');assert.equal(f.store().projects[0].workspace.quotationId,'q1');assert.equal(order.paymentReceived,300);
 assert.equal((await f.call('order',{quotationNo:'Q-OTHER',quotationId:'q2'})).status,400);
 assert.equal((await f.call('order',{selectionNo:'SEL-OTHER',selectionId:'s2'})).status,400);
});

test('order reference text can be entered manually and cleared',async()=>{
 const f=fixture();
 await f.call('order',{quotationNo:'Manual Quotation',selectionNo:'Manual Selection',supplier:'Manual Supplier'});
 let order=(await f.call('order')).body.order;assert.equal(order.quotationNo,'Manual Quotation');assert.equal(order.selectionNo,'Manual Selection');assert.equal(order.supplier,'Manual Supplier');
 await f.call('order',{quotationNo:'',selectionNo:'',supplier:''});
 order=(await f.call('order')).body.order;assert.equal(order.quotationNo,'');assert.equal(order.selectionNo,'');assert.equal(order.supplier,'');assert.equal(order.orderValue,1050);assert.equal(order.paymentReceived,300);
});

test('choosing a quotation retains saved project prices and honors the explicit quotation',async()=>{
 const f=fixture();await f.call('costing',{rows:[{cost:100,selling:200}]});const sheetId=f.store().projects[0].workspace.costingSheetId;
 f.costing().sheets.unshift({id:'quote-sheet',customer:'Customer',rows:[{model:'MODEL',increasedFinalPrice:999,sellingPrice:2000}]});
 f.store().quotations=[{id:'chosen',no:'Q-CHOSEN',customer:'Customer',sourceCostingSheetId:'quote-sheet',manualSubtotal:'1,000',discount:100,date:'2025-01-01'},{id:'newer',no:'Q-NEWER',customer:'Customer',salesProjectId:'p',date:'2026-01-01'}];
 await f.call('order',{quotationNo:'Q-CHOSEN',quotationId:'chosen'});
 const result=(await f.call('costing')).body;assert.equal(result.sheetId,sheetId);assert.equal(result.rows[0].cost,100);assert.equal(result.totalSale,400);assert.equal(f.store().projects[0].workspace.quotationId,'chosen');
});


test('references assigned to another project are excluded and rejected on save',async()=>{
 const f=fixture();f.store().projects.push({id:'other',projectNo:'200',customer:'Customer',workspace:{quotationId:'claimed'}});
 f.store().quotations.push({id:'claimed',no:'Q-CLAIMED',customer:'Customer',selectionNo:'SEL-CLAIMED'});
 f.store().orderBook.push({id:'other-order',projectNo:'200',customer:'Customer',selectionNo:'SEL-WORKFLOW',selectionWorkflowId:'workflow'});
 f.deps.listProjects=async()=>[{id:'workflow',selectionNumber:'SEL-WORKFLOW',customer:'Customer'},{id:'quote-workflow',selectionNumber:'SEL-CLAIMED',customer:'Customer'}];
 const references=(await f.call('order')).body.references;assert.equal(references.quotations.length,0);assert.equal(references.selections.length,0);
 assert.equal((await f.call('order',{quotationNo:'Q-CLAIMED',quotationId:'claimed'})).status,400);
 assert.equal((await f.call('order',{quotationNo:'Q-CLAIMED'})).status,400);
 assert.equal((await f.call('order',{selectionNo:'SEL-WORKFLOW',selectionId:'workflow'})).status,400);
 assert.equal((await f.call('order',{selectionNo:'SEL-CLAIMED'})).status,400);
 assert.equal((await f.call('links',{quotationId:'claimed'})).status,403);
});

test('an existing linked quotation preserves the existing selling total and later bulk edits',async()=>{
 const f=fixture();await f.call('costing',{rows:[{cost:100,selling:200}],totalSale:400});
 f.store().quotations.push({id:'q',no:'Q-NET',customer:'Customer',manualSubtotal:'2,000',discount:100,items:[{qty:1,unitPrice:2500}]});f.store().projects[0].workspace.quotationId='q';
 let result=(await f.call('costing')).body;assert.equal(result.totalOverride,400);assert.equal(result.totalSale,400);assert.equal(result.rows[0].cost,100);
 await f.call('costing',{autosave:true,rows:[{model:'MODEL',qty:2,cost:100,selling:200}],totalSale:1700});
 await f.call('order',{quotationNo:'Q-NET',quotationId:'q',supplier:'Daikin'});
 result=(await f.call('costing')).body;assert.equal(result.totalSale,1700);
});


test('quotation fills empty or zero selling totals and preserves non-zero manual totals',async()=>{
 for(const value of [null,0,777]){
  const f=fixture();f.store().quotations.push({id:'q',no:'Q-NET',customer:'Customer',manualSubtotal:1000,discount:100});
  await f.call('costing',{autosave:true,rows:[{model:'MODEL',qty:2,cost:null,selling:null}],totalSale:value});
  await f.call('order',{quotationNo:'Q-NET',quotationId:'q'});
  const result=(await f.call('costing')).body;assert.equal(result.totalSale,value==null||value===0?900:value);assert.equal(result.totalOverride,value==null||value===0?900:value);
 }
});


test('linked quotations fill zero explicit totals and zero row totals without overwriting non-zero amounts',async()=>{
 for(const total of [0,null]){
  const f=fixture();f.store().orderBook[0].orderValue=0;await f.call('costing',{rows:[{cost:100,selling:0}],totalSale:total});
  f.store().quotations.push({id:'q',no:'Q-NET',customer:'Customer',manualSubtotal:1000,discount:100});f.store().projects[0].workspace.quotationId='q';
  assert.equal((await f.call('costing')).body.totalSale,900);
  await f.call('order',{quotationNo:'Q-NET',quotationId:'q'});
  assert.equal(f.store().projects[0].workspace.sellingTotal,900);
 }
});


test('BOQ stock uses current inventory quantities with standard model matching',async()=>{
 const f=fixture();let calls=0;f.deps.computeInventory=inventory=>{calls++;assert.ok(inventory.deliveryNotes);return {stockByModel:{MODEL:{qty:7,reservedQty:2,freeStock:5}}};};
 assert.equal((await f.call('boq')).body.rows[0].stock,7);assert.equal(calls,1);
 f.store().projects[0].boq[0].model='M-O_D EL';assert.equal((await f.call('boq')).body.rows[0].stock,7);
 f.deps.computeInventory=()=>({stockByModel:{}});assert.equal((await f.call('boq')).body.rows[0].stock,0);
});


test('register edits update canonical order rows without changing historical receipts',async()=>{
 const f=fixture(),order=f.store().orderBook[0];
 order.invoices=[{id:'i',invoiceNo:'INV',totalAmount:300,remarks:'Old',status:'Pending'}];
 order.payments=[{id:'pay',amount:50,status:'Pending',method:'Cheque'}];
 assert.equal((await f.call('order',{registerEdit:{kind:'invoice',id:'i',method:'Bank Transfer',remarks:''}})).status,200);
 let result=(await f.call('order')).body.order;
 assert.equal(result.invoices[0].method,'Bank Transfer');assert.equal(result.invoices[0].remarks,'');
 assert.equal(result.paymentReceived,300);assert.equal(result.paymentTrackingVersion,undefined);
 assert.equal((await f.call('order',{registerEdit:{kind:'payment',id:'pay',method:'Cash',remarks:'Paid at desk'}})).status,200);
 result=(await f.call('order')).body.order;assert.equal(result.payments[0].remarks,'Paid at desk');assert.equal(result.payments[0].status,'Pending');assert.equal(result.paymentReceived,300);
 assert.equal((await f.call('order',{registerEdit:{kind:'invoice',id:'missing',method:'Cash'}})).status,404);
 assert.equal((await f.call('order',{registerEdit:{kind:'invoice',id:'i',method:'Other'}})).status,400);
 f.store().orderBook[0].invoices[0].totalAmount=400;f.store().orderBook[0].paymentReceived=400;
 assert.equal((await f.call('order')).body.order.invoices[0].totalAmount,400);
 assert.equal((await f.call('order')).body.order.paymentReceived,400);
});

test('new invoice uploads default to cash without confirming payment',async()=>{
 const f=fixture();assert.equal((await f.call('order',{invoice:{invoiceNo:'NEW',totalAmount:250,method:'Cheque'}})).status,200);
 const order=(await f.call('order')).body.order;assert.equal(order.invoices[0].method,'Cash');assert.equal(order.invoices[0].paymentConfirmed,false);assert.equal(order.paymentReceived,300);
});


test('received rows keep status and remarks editable while protecting other fields',async()=>{
 const f=fixture();await f.call('order',{invoice:{invoiceNo:'NEW',totalAmount:200}});
 const invoice=(await f.call('order')).body.order.invoices[0];
 assert.equal((await f.call('order',{registerEdit:{kind:'invoice',id:invoice.id,status:'Received'}})).status,200);
 assert.equal((await f.call('order')).body.order.paymentReceived,500);
 for(const patch of [{amount:999},{date:'2026-01-01'},{invoiceNo:'OTHER'}])assert.equal((await f.call('order',{registerEdit:{kind:'invoice',id:invoice.id,...patch}})).status,400);
 assert.equal((await f.call('order',{registerEdit:{kind:'invoice',id:invoice.id,remarks:'Confirmed'}})).status,200);
 await f.call('order',{payment:{id:'payment',amount:100,status:'Pending'}});
 assert.equal((await f.call('order',{registerEdit:{kind:'payment',id:'payment',amount:150,invoiceNo:'EDIT'}})).status,200);
 await f.call('order',{registerEdit:{kind:'payment',id:'payment',status:'Received'}});
 assert.equal((await f.call('order')).body.order.paymentReceived,650);
 assert.equal((await f.call('order',{payment:{id:'payment',amount:10,status:'Received'}})).status,400);
 assert.equal((await f.call('order',{registerEdit:{kind:'payment',id:'payment',remarks:'Checked'}})).status,200);
 assert.equal((await f.call('order',{registerEdit:{kind:'payment',id:'payment',remove:true}})).status,200);assert.equal((await f.call('order')).body.order.paymentReceived,500);
});

test('invoice reconciliation changes only the edited invoice contribution',()=>{
 const {reconcileInvoiceReceipts}=require('../project-workspace');
 const original={legacyPaymentReceived:500,invoices:[{id:'a',totalAmount:200},{id:'b',totalAmount:100,paymentConfirmed:false}]};
 assert.equal(reconcileInvoiceReceipts(original,[{id:'a',totalAmount:200}]),500);
 assert.equal(reconcileInvoiceReceipts(original,[{id:'a',totalAmount:200,status:'Pending'}]),300);
 assert.equal(reconcileInvoiceReceipts(original,[{id:'a',totalAmount:250,status:'Received'}]),550);
});


test('project tabs load without rebuilding the full Sales Desk view',async()=>{
 const f=fixture();let inventoryReads=0;
 f.deps.salesCrmView=async()=>{throw Error('Full Sales Desk view must not load for a tab');};
 const readInventory=f.deps.readInventory;
 f.deps.readInventory=async()=>{inventoryReads++;return readInventory();};
 for(const part of ['boq','costing','order','documents'])assert.equal((await f.call(part)).status,200,part);
 assert.equal(inventoryReads,2);
 assert.equal((await f.call('order',null,{id:'denied',role:'Staff'})).status,404);
});

test('Payments sends attachment metadata without embedded files and reuses the loaded Sales store',async()=>{
 const f=fixture(),fileData='data:application/pdf;base64,'+'A'.repeat(2000);
 f.store().orderBook[0].invoices=[{id:'invoice-1',invoiceNo:'INV-1',fileName:'invoice.pdf',fileData}];
 f.store().orderBook[0].po={fileName:'order.pdf',fileData};
 let reusedStore=false;
 f.deps.listProjects=async(_query,_hidden,_user,_users,store)=>{reusedStore=!!store;return [];};
 const result=await f.call('order');
 assert.equal(result.status,200);
 assert.equal(reusedStore,true);
 assert.equal(result.body.order.invoices[0].fileData,undefined);
 assert.equal(result.body.order.invoices[0].hasAttachment,true);
 assert.match(result.body.order.invoices[0].attachmentUrl,/attachment\/invoice\/invoice-1$/);
 assert.equal(result.body.order.po.fileData,undefined);
 assert.equal(result.body.order.po.hasAttachment,true);
 assert.equal(JSON.stringify(result.body).includes(fileData),false);
});

test('payments reads skip inventory and costing work and writes return updated shared data',async()=>{
 const f=fixture();f.deps.readInventory=async()=>{throw Error('Inventory must not load for payments');};f.deps.readCostingSheets=async()=>{throw Error('Costing must not load for payments');};
 assert.equal((await f.call('order')).status,200);
 const write=await f.call('order',{payment:{id:'fast',amount:50,status:'Received'}});
 assert.equal(write.body.order.paymentReceived,350);
 const edit=await f.call('order',{registerEdit:{kind:'payment',id:'fast',remarks:'Fast edit'}});
 assert.equal(edit.body.paymentSummary.paymentReceived,350);
});

test('complete costing saves return canonical allocation without a second read',async()=>{
 const f=fixture();const write=await f.call('costing',{rows:[{cost:100,selling:null}],totalSale:1000});
 assert.deepEqual(write.body.costing,(await f.call('costing')).body);
});

test('linked Order Book defaults only the bulk total to its value excluding VAT',async()=>{
 const f=fixture();f.store().orderBook[0].orderValue=441000;
 let result=(await f.call('costing')).body;
 assert.equal(result.totalOverride,420000);assert.equal(result.totalSale,420000);
 assert.equal(result.rows[0].selling,null);
 assert.equal((await f.call('bundle')).body.sections.costing.totalOverride,420000);
 const saved=await f.call('costing',{autosave:true,rows:result.rows,totalSale:result.totalOverride});
 assert.equal(saved.status,200);assert.equal(saved.body.costing.totalOverride,420000);
 assert.equal(saved.body.costing.rows[0].selling,0);
 assert.equal(f.costing().sheets[0].rows[0].sellingPrice,0);
 result=(await f.call('costing')).body;
 assert.equal(result.totalSale,420000);assert.equal(result.rows[0].selling,0);
});

test('bulk totals preserve individual selling prices and a non-zero existing total',async()=>{
 const f=fixture();f.store().orderBook[0].orderValue=441000;
 await f.call('costing',{rows:[{cost:100,selling:350}],totalSale:390000});
 let result=(await f.call('costing')).body;
 assert.equal(result.totalOverride,390000);assert.equal(result.rows[0].selling,350);
 assert.equal(f.costing().sheets[0].rows[0].sellingPrice,350);
 f.store().orderBook[0].orderValue=525000;
 result=(await f.call('costing')).body;assert.equal(result.totalSale,390000);assert.equal(result.rows[0].selling,350);
 await f.call('costing',{rows:[{cost:100,selling:350}],totalSale:0});
 result=(await f.call('costing')).body;assert.equal(result.totalOverride,500000);assert.equal(result.rows[0].selling,350);
});

test('Order Book defaults use its saved excluding-VAT value, round fallback cents and preserve row totals',async()=>{
 const f=fixture();f.store().orderBook[0].orderValue=441000;f.store().orderBook[0].valueWithoutVat=420000;
 assert.equal((await f.call('costing')).body.totalSale,420000);
 f.store().orderBook[0].orderValue=100;delete f.store().orderBook[0].valueWithoutVat;
 assert.equal((await f.call('costing')).body.totalSale,95.24);
 await f.call('costing',{rows:[{cost:100,selling:250}]});
 const result=(await f.call('costing')).body;assert.equal(result.totalOverride,null);assert.equal(result.totalSale,500);assert.equal(result.rows[0].selling,250);
});

test('Orderbook received-row protection permits remarks and equivalent date formatting only',()=>{
 const {receivedRowsChanged}=require('../project-workspace');
 const previous={payments:[{id:'p',status:'Received',date:'2026-12-16',amount:50,invoiceNo:'I'}],invoices:[]};
 assert.equal(receivedRowsChanged(previous,{...previous,payments:[{...previous.payments[0],remarks:'Updated',date:'16/12/2026',method:'Cash'}]}),false);
 assert.equal(receivedRowsChanged(previous,{payments:[],invoices:[]}),false);
 assert.equal(receivedRowsChanged(previous,{...previous,payments:[{...previous.payments[0],status:'Pending'}]}),false);
});

test('Received status can return to Pending before further edits',async()=>{
 const f=fixture();await f.call('order',{payment:{id:'toggle',amount:100,status:'Received'}});
 assert.equal((await f.call('order',{registerEdit:{kind:'payment',id:'toggle',status:'Pending'}})).status,200);
 assert.equal((await f.call('order')).body.order.paymentReceived,300);
 assert.equal((await f.call('order',{registerEdit:{kind:'payment',id:'toggle',amount:150}})).status,200);
 assert.equal((await f.call('order',{registerEdit:{kind:'payment',id:'toggle',status:'Received'}})).status,200);
 assert.equal((await f.call('order')).body.order.paymentReceived,450);
});

test('received row checks allow equivalent legacy and timestamp dates without weakening amount locks',()=>{
 const {receivedRowsChanged}=require('../project-workspace');
 for(const date of ['1/2/2026','2026-02-01T00:00:00.000Z','2026-2-1']){
  const previous={invoices:[{id:'invoice',invoiceDate:date,totalAmount:4000}],payments:[]};
  const next={...previous,invoices:[{...previous.invoices[0],invoiceDate:'01/02/2026',remarks:'Updated'}]};
  assert.equal(receivedRowsChanged(previous,next),false);
  next.invoices[0].totalAmount=3999;assert.equal(receivedRowsChanged(previous,next),true);
 }
});

test('Received and Pending invoice rows can be deleted without changing unrelated receipts',async()=>{
 const f=fixture();await f.call('order',{invoice:{totalAmount:200,invoiceNo:'I'}});
 const invoice=(await f.call('order')).body.order.invoices[0];
 await f.call('order',{registerEdit:{kind:'invoice',id:invoice.id,status:'Received'}});
 const deleted=await f.call('order',{registerEdit:{kind:'invoice',id:invoice.id,remove:true}});
 assert.equal(deleted.status,200);assert.equal(deleted.body.paymentSummary.paymentReceived,300);
 assert.equal((await f.call('order')).body.order.invoices.length,0);
});

test('AI invoice uploads mark Received, leave remarks blank and update receipts once',async()=>{
 const f=fixture();const saved=await f.call('order',{invoice:{invoiceNo:'AI-INVOICE',totalAmount:250,status:'Received',remarks:'Do not keep AI remarks'}});
 assert.equal(saved.status,200);assert.equal(saved.body.order.paymentReceived,550);
 assert.equal(saved.body.order.invoices[0].remarks,'');assert.equal(saved.body.order.invoices[0].status,'Received');assert.equal(saved.body.order.invoices[0].paymentConfirmed,true);
 assert.equal((await f.call('order')).body.order.paymentReceived,550);
});


test('bundle loads all four sections with one shared read of each source and no file bytes',async()=>{
 const f=fixture(),counts={};
 for(const name of ['readSalesCrm','readCostingSheets','readInventory','salesCrmView']){const original=f.deps[name];f.deps[name]=async(...args)=>{counts[name]=(counts[name]||0)+1;return original(...args);};}
 f.store().orderBook[0].invoices=[{id:'invoice',fileName:'synthetic.pdf',fileData:'data:application/pdf;base64,U1lOVEhFVElD',invoiceNo:'INV'}];
 f.store().orderBook[0].po={fileName:'synthetic-po.pdf',fileData:'data:application/pdf;base64,U1lOVEhFVElD'};
 const bundle=await f.call('bundle');assert.equal(bundle.status,200);assert.deepEqual(Object.keys(bundle.body.sections).sort(),['boq','costing','documents','order']);
 assert.deepEqual(counts,{readSalesCrm:1,readCostingSheets:1,readInventory:1});
 assert.equal(bundle.body.sections.boq.rows[0].delivered,1);assert.equal(bundle.body.sections.costing.totalCost,200);
 const invoice=bundle.body.sections.order.order.invoices[0];assert.equal(invoice.hasAttachment,true);assert.ok(invoice.attachmentUrl.includes('/attachment/invoice/'));
 assert.equal(JSON.stringify(bundle.body).includes('U1lOVEhFVElD'),false);assert.equal(JSON.stringify(bundle.body).includes('fileData'),false);
 const preview=await f.call('attachment/invoice/invoice');assert.equal(preview.status,200);assert.equal(preview.bytes.toString(),'SYNTHETIC');assert.equal(preview.headers['Cache-Control'],'private, no-store');
 assert.equal((await f.call('attachment/invoice/invoice',null,{id:'denied',role:'Staff'})).status,404);
});

test('bundle keeps other tabs available if costing fails or is restricted',async()=>{
 const f=fixture();f.deps.readCostingSheets=async()=>{throw Error('Synthetic unavailable');};
 let result=(await f.call('bundle')).body;assert.equal(result.sections.costing,undefined);assert.ok(result.errors.costing);assert.ok(result.sections.boq);assert.ok(result.sections.order);assert.ok(result.sections.documents);
 const privateFixture=fixture();privateFixture.store().projects[0].workspace.costingSheetId='private';privateFixture.costing().sheets=[{id:'private',rows:[{model:'MODEL',cost:99999}]}];privateFixture.deps.staffOwns=()=>false;
 result=(await privateFixture.call('bundle',null,{id:'staff',role:'Staff'})).body;assert.equal(result.sections.costing,undefined);assert.match(result.errors.costing,/access/);assert.equal(JSON.stringify(result).includes('99999'),false);
 assert.equal((await privateFixture.call('bundle',null,{id:'denied',role:'Staff'})).status,404);
});
test('combined indoor/outdoor price-list entries split equally and direct OOL prices override retained costing',async()=>{
 const f=fixture(),p=f.store().projects[0];p.boq=[{model:'FDMF24AVMK9',qty:1},{model:'RZF24AVMK9',qty:1}];f.costing().priceItems=[{model:'FDMF24AVMK9 - RZF24AVMK9',finalPrice:4000}];let r=await f.call('costing');assert.deepEqual(r.body.rows.map(row=>row.cost),[2000,2000]);
 await f.call('costing',{rows:[{cost:2100,selling:2500},{cost:2200,selling:2600}]});
 const project=f.store().projects[0];project.directDeliveryUploads=[{id:'u',lines:[{modelNo:'FDMF24AVMK9',sdDocument:'SD1',quantity:1},{modelNo:'RZF24AVMK9',sdDocument:'SD1',quantity:1}]}];
 f.deps.readOol=async()=>({lines:[{id:'indoor',model:'FDMF24AVMK9',sd:'SD1',priceCents:150000},{id:'outdoor',model:'RZF24AVMK9',sd:'SD1',priceCents:240000},{id:'wrong',model:'FDMF24AVMK9',sd:'OTHER',priceCents:999999}],requests:[],receipts:[]});
 r=await f.call('costing');assert.deepEqual(r.body.rows.map(row=>row.cost),[1500,2400]);assert.ok(r.body.rows.every(row=>row.costSource==='ool'));assert.equal(r.body.totalCost,3900);assert.deepEqual(r.body.rows.map(row=>row.selling),[2500,2600]);
 r=await f.call('bundle');assert.equal(r.body.sections.costing.totalCost,3900);
});
test('direct OOL costing uses receipt allocation prices and avoids ambiguous SD prices',async()=>{
 const f=fixture(),p=f.store().projects[0];p.directDeliveryUploads=[{id:'u',lines:[{modelNo:'MODEL',sdDocument:'SD',quantity:2}]}];f.deps.readOol=async()=>({lines:[{id:'a',model:'MODEL',sd:'SD',priceCents:15000},{id:'b',model:'MODEL',sd:'SD',priceCents:25000}],requests:[],receipts:[]});let r=await f.call('costing');assert.equal(r.body.rows[0].cost,100);assert.notEqual(r.body.rows[0].costSource,'ool');
 f.deps.readOol=async()=>({lines:[{id:'a',model:'MODEL',sd:'SD',priceCents:99999}],requests:[{lines:[{id:'request',priceCents:15000}]}],receipts:[{sourceId:'direct:p:u',allocations:[{lineId:'a',requestLineId:'request',qty:2}]}]});r=await f.call('costing');assert.equal(r.body.rows[0].cost,150);assert.equal(r.body.rows[0].costSource,'ool');
});
test('pending recorded deliveries do not change BOQ totals or costing sources before verification',async()=>{
 const f=fixture();f.store().projects[0].directDeliveryUploads=[{id:'pending',verified:false,lines:[{modelNo:'MODEL',sdDocument:'SD',quantity:2}]}];f.deps.readOol=async()=>({lines:[{id:'l',model:'MODEL',sd:'SD',priceCents:99900}],requests:[],receipts:[]});assert.equal((await f.call('costing')).body.rows[0].cost,100);assert.equal((await f.call('boq')).body.deliveries.filter(line=>line.direct).length,0);
});

test('per-delivery unit price edits override receipt and OOL prices for project costing only',async()=>{const f=fixture(),p=f.store().projects[0];p.directDeliveryUploads=[{id:'u',lines:[{modelNo:'MODEL',sdDocument:'SD',quantity:2,unitPriceCents:12345}]}];f.deps.readOol=async()=>({lines:[{id:'a',model:'MODEL',sd:'SD',priceCents:99999}],requests:[],receipts:[{sourceId:'direct:p:u',allocations:[{lineId:'a',sourceIndex:0,qty:2}]}]});assert.equal((await f.call('costing')).body.rows[0].cost,123.45);assert.equal((await f.deps.readOol()).lines[0].priceCents,99999);});

test('direct delivery costing matches numeric SD references with leading zeros',async()=>{const f=fixture();f.store().projects[0].directDeliveryUploads=[{id:'zero',lines:[{modelNo:'MODEL',sdDocument:'0327879000',quantity:1}]}];f.deps.readOol=async()=>({lines:[{id:'l',model:'MODEL',sd:'327879000',priceCents:31000}],requests:[],receipts:[]});assert.equal((await f.call('costing')).body.rows[0].cost,310);});
