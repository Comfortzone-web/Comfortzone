const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path');
const {createOol,balances}=require('../ool');
const admin={id:'admin',name:'Admin',role:'Admin'};

test('OC model corrections persist against the original PO line, requests and receipt history',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ool-model-edit-'));
 const order={id:'po',poNo:'PO-MODEL',status:'Created',supplierName:'Daikin Air Conditioning LLC',items:[{id:'po-item',modelNo:'FAHU - 1238 LPS WITH HW & HP INCLUDING UV LAMP',qty:3,unitPrice:70000}]};
 let orders=[];
 const config={dataDir:dir,openingLines:[],readPO:async()=>({orders}),readJson:async req=>req.body,send:(res,status,data)=>Object.assign(res,{status,data})};
 let ledger=createOol(config);await ledger.ready;
 const run=async(action,body)=>{const res={};await ledger.route({method:'POST',body:{...body,revision:(await ledger.read()).revision}},res,{pathname:'/api/ool/'+action},admin);return res;};
 try{
  orders=[order];await ledger.po(order,null,admin);
  const original=(await ledger.read()).lines.find(line=>line.poId===order.id),id=original.id;
  const edit=model=>({lines:[{id,model,date:'2026-12-23',confirmedQty:3,sd:'328000000',sor:'5S-MODEL',price:70000}]});
  let result=await run('edit-oc',edit('  FAHU-SERIAL-1238  '));assert.equal(result.status,200,JSON.stringify(result.data));
  let saved=(await ledger.read()).lines.find(line=>line.id===id);
  assert.equal(saved.model,'FAHU-SERIAL-1238');assert.equal(saved.poModel,order.items[0].modelNo);assert.equal(saved.poLineId,'po-item');assert.equal(saved.confirmedQty,3);
  assert.equal(order.items[0].modelNo,'FAHU - 1238 LPS WITH HW & HP INCLUDING UV LAMP');
  await ledger.po(order,order,admin);
  assert.equal((await ledger.read()).lines.filter(line=>line.poId===order.id).length,1);
  ledger=createOol(config);await ledger.ready;
  assert.equal((await ledger.read()).lines.find(line=>line.id===id).model,'FAHU-SERIAL-1238');
  result=await run('request',{token:'model-request',lines:[{lineId:id,qty:2}]});assert.equal(result.status,200,JSON.stringify(result.data));
  result=await run('edit-oc',edit('FAHU-CORRECTED-1238'));assert.equal(result.status,200);
  const request=(await ledger.read()).requests[0].lines[0];assert.equal(request.model,'FAHU-CORRECTED-1238');assert.equal(request.lineId,id);
  const before=JSON.stringify(await ledger.read());assert.equal((await run('edit-oc',edit('  '))).status,409);assert.equal(JSON.stringify(await ledger.read()),before);
  const dn={id:'old-reference',supplierDnNo:'DN-OLD',status:'Confirmed',lines:[{modelNo:'FAHU-CORRECTED-1238',sdDocument:'0328000000',finalQty:1}]};
  assert.equal((await ledger.autoAllocateSupplierDn(dn,admin)).allocatedQty,1);
  result=await run('edit-oc',edit('FAHU-FINAL-1238'));assert.equal(result.status,200);
  const view=balances(await ledger.read()).lines.find(line=>line.id===id);assert.equal(view.received,1);assert.equal(view.model,'FAHU-FINAL-1238');assert.equal(view.confirmedQty,3);
  assert.equal((await ledger.autoAllocateSupplierDn(dn,admin)).allocatedQty,0);
  assert.equal(balances(await ledger.read()).lines.find(line=>line.id===id).received,1);
  await ledger.po(order,order,admin);assert.equal((await ledger.read()).lines.find(line=>line.id===id).model,'FAHU-FINAL-1238');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('additional OC model corrections affect only the new split confirmation',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ool-additional-model-'));
 const ledger=createOol({dataDir:dir,openingLines:[],readPO:async()=>({orders:[]}),readJson:async req=>req.body,send:(res,status,data)=>Object.assign(res,{status,data})});await ledger.ready;
 try{
  const order={id:'po',poNo:'PO',status:'Created',supplierName:'Daikin Air Conditioning LLC',items:[{id:'item',modelNo:'ORIGINAL',qty:5,unitPrice:100}]};await ledger.po(order,null,admin);
  const line=(await ledger.read()).lines[0];
  const run=async(body)=>{const res={};await ledger.route({method:'POST',body:{...body,revision:(await ledger.read()).revision}},res,{pathname:'/api/ool/oc'},admin);assert.equal(res.status,200,JSON.stringify(res.data));};
  await run({date:'2026-12-23',lines:[{id:line.id,confirmedQty:2,price:100,sd:'SD-1'}]});
  await run({quantityMode:'additional',date:'2026-12-23',lines:[{id:line.id,model:'NEW-SERIAL',confirmedQty:3,price:100,sd:'SD-2'}]});
  const lines=(await ledger.read()).lines;
  assert.equal(lines.find(row=>row.id===line.id).model,'ORIGINAL');
  assert.equal(lines.find(row=>row.id!==line.id).model,'NEW-SERIAL');
  assert.equal(lines.reduce((sum,row)=>sum+row.orderQty,0),5);
  await ledger.po(order,order,admin);assert.equal((await ledger.read()).lines.length,2);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
