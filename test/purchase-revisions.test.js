const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {createOol,balances,reconcileImportRows}=require('../ool');
const admin={id:'admin',role:'Admin',name:'Admin'};
const order=(id,poNo,extra={})=>({id,poNo,status:'Created',supplierName:'Daikin Air Conditioning LLC',projectName:'Villa',items:[{id:'item',modelNo:'MODEL',qty:5,unitPrice:100}],...extra});
const source=fs.readFileSync(require.resolve('../public/app.js'),'utf8');

test('PO register shows latest parent, toggles one history, searches previous versions and retains per-version actions',()=>{
 const original=order('original','PO-1',{quotationNo:'OLD-REFERENCE'}),r1=order('r1','PO-1-R1'),r2=order('r2','PO-1-R2'),single=order('single','PO-2'),other=order('other','PO-2-R1');
 const records=[original,r2,r1,single,other],before=JSON.stringify(records);
 const ctx={quotationGroups:require('../public/quotation-groups'),purchaseState:{orders:records},purchaseSearchQuery:'',purchaseExpandedGroups:new Map(),escapeHtml:v=>String(v??''),formatInventoryDate:v=>v||'',money:v=>String(v??0),statusPill:v=>v,purchaseOrderActionMenu:o=>`<button data-order-id="${o.id}">Actions</button>`,renderPurchaseOrders:()=>{},purchaseOrderShell:v=>v};
 vm.createContext(ctx);
 vm.runInContext(source.slice(source.indexOf('function purchaseOrderListHtml()'),source.indexOf('function purchaseSupplierListHtml()')),ctx);
 vm.runInContext(source.slice(source.indexOf('function purchasePoRevisionNo('),source.indexOf('function nextPurchaseRevisionNo(')),ctx);
 let html=ctx.purchaseOrderListHtml();assert.match(html,/data-po-version="r2"/);assert.doesNotMatch(html,/data-po-version="original"/);assert.match(html,/2 Revisions/);assert.doesNotMatch(html,/>Latest</);
 ctx.togglePurchaseRevisionGroup({dataset:{poGroup:'po-1',expanded:'false'}});
 html=ctx.purchaseOrderListHtml();assert(html.indexOf('data-po-version="r2"')<html.indexOf('data-po-version="r1"'));assert(html.indexOf('data-po-version="r1"')<html.indexOf('data-po-version="original"'));assert.match(html,/Original/);assert.match(html,/data-order-id="original"/);
 ctx.togglePurchaseRevisionGroup({dataset:{poGroup:'po-2',expanded:'false'}});html=ctx.purchaseOrderListHtml();assert.doesNotMatch(html,/data-po-version="original"/);assert.match(html,/data-po-version="single"/);
 ctx.togglePurchaseRevisionGroup({dataset:{poGroup:'po-2',expanded:'true'}});assert.doesNotMatch(ctx.purchaseOrderListHtml(),/data-po-version="single"/);
 ctx.purchaseExpandedGroups.clear();ctx.purchaseSearchQuery='OLD-REFERENCE';html=ctx.purchaseOrderListHtml();assert.match(html,/data-po-version="r2"/);assert.match(html,/data-po-version="original"/);assert.doesNotMatch(html,/data-po-version="other"/);assert.equal(JSON.stringify(records),before);
});

test('official PO revisions reuse OOL identities and preserve confirmations, requests, receipts and OC history',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'po-revision-ledger-')),orders=[];
 const ledger=createOol({dataDir:dir,openingLines:[],readPO:async()=>({orders}),readJson:async req=>req.body,send:(res,status,data)=>Object.assign(res,{status,data})});await ledger.ready;
 try{
  const original=order('original','PO-1');await ledger.po(original,null,admin);orders.push(original);
  let state=await ledger.read();const id=state.lines[0].id;
  await ledger.transaction(admin,'Delivery fixture',s=>{Object.assign(s.lines[0],{confirmedQty:3,sd:'SD',sor:'5S'});s.requests.push({id:'request',lines:[{id:'request-line',lineId:id,poNo:'PO-1',model:'MODEL',qty:1,confirmed:0,cancelled:0}]});s.receipts.push({id:'receipt',sourceId:'supplier:dn',allocations:[{lineId:id,qty:1}]});s.ocs.push({id:'oc',lines:[{id,poNo:'PO-1',confirmedQty:3}]});});
  const before=await ledger.read(),revision=order('r1','PO-1-R1',{projectName:'Updated villa',items:[{id:'new-item-id',modelNo:'MODEL',qty:6,unitPrice:120}]});
  await ledger.po(revision,null,admin);orders.push(revision);state=balances(await ledger.read());
  const line=state.lines.find(l=>l.id===id);assert.equal(line.poId,'r1');assert.equal(line.poNo,'PO-1-R1');assert.equal(line.confirmedQty,3);assert.equal(line.received,1);assert.equal(line.requested,1);assert.equal(line.sd,'SD');assert.equal(line.priceCents,10000);assert.equal(state.lines.reduce((n,l)=>n+l.orderQty,0),6);assert.equal(state.lines.filter(l=>l.confirmedQty>0).length,1);
  assert.deepEqual(state.receipts,before.receipts);assert.deepEqual(state.ocs,before.ocs);assert.equal(state.requests[0].lines[0].poNo,'PO-1-R1');
  const stable=JSON.stringify(await ledger.read());
  await ledger.po({...original,projectName:'Edited historical document'},original,admin);assert.equal(JSON.stringify(await ledger.read()),stable);
  await ledger.po(order('draft','PO-1-R2',{status:'Draft'}),null,admin);assert.equal(JSON.stringify(await ledger.read()),stable);
  await assert.rejects(ledger.po(order('invalid','PO-1-R2',{items:[{id:'new-item-id',modelNo:'MODEL',qty:1,unitPrice:120}]}),null,admin),/cannot be below/);assert.equal(JSON.stringify(await ledger.read()),stable);
  await assert.rejects(ledger.po(order('removed','PO-1-R2',{items:[{id:'other',modelNo:'DIFFERENT',qty:5,unitPrice:120}]}),null,admin),/Cannot remove/);assert.equal(JSON.stringify(await ledger.read()),stable);
  const res={};await ledger.route({method:'POST',headers:{},body:{poId:'original'}},res,{pathname:'/api/ool/prepare-oc'},admin);assert.equal(res.status,200);assert.equal(res.data.selectedPoId,'r1');assert.equal(res.data.selectedPoNo,'PO-1-R1');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('startup promotes an already tracked PO to its latest official revision once, preserving line history',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'po-revision-startup-')),orders=[];
 try{
  const original=order('original','PO-1'),first=createOol({dataDir:dir,openingLines:[],readPO:async()=>({orders})});await first.ready;await first.po(original,null,admin);orders.push(original);
  const id=(await first.read()).lines[0].id;
  orders.push(order('r1','PO-1-R1'),order('draft','PO-1-R2',{status:'Draft'}));
  const restarted=createOol({dataDir:dir,readPO:async()=>({orders})});await restarted.ready;
  const state=await restarted.read();assert.equal(state.lines.length,1);assert.equal(state.lines[0].id,id);assert.equal(state.lines[0].poId,'r1');
  const stable=JSON.stringify(state),again=createOol({dataDir:dir,readPO:async()=>({orders})});await again.ready;assert.equal(JSON.stringify(await again.read()),stable);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('supplier imports can reference the original PO while OOL retains the latest official PO number',()=>{
 const state={lines:[{id:'material',poId:'revision',poNo:'PO-1-R1',model:'MODEL',orderQty:5,confirmedQty:3,priceCents:10000,sd:'SD',sor:'5S'}],requests:[],receipts:[],ocs:[]};
 const supplier={sourceKey:'supplier-original-po',poNo:'PO-1',model:'MODEL',sd:'SD',sor:'5S',supplierItem:'1',confirmedQty:3,priceCents:10000};
 reconcileImportRows(state,[supplier]);
 assert.equal(state.lines.length,1);assert.equal(state.lines[0].id,'material');assert.equal(state.lines[0].poNo,'PO-1-R1');
 const snapshot={...supplier,sourceKey:'supplier-snapshot-original-po',snapshotDate:'2026-12-24',snapshotOrderQty:5,snapshotDeliveredQty:1,snapshotAvailableQty:4};
 reconcileImportRows(state,[snapshot]);
 assert.equal(state.lines.length,1);assert.equal(state.lines[0].poId,'revision');assert.equal(state.lines[0].poNo,'PO-1-R1');assert.equal(balances(state).lines[0].received,1);
});
