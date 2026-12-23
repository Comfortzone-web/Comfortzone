const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path');
const {createOol}=require('../ool');
const admin={id:'admin',name:'Admin',role:'Admin'};
test('Purchase Order OC preparation creates only the selected PO materials and is idempotent',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'purchase-oc-'));
 const source=id=>({id,poNo:'PO-'+id,status:'Created',supplierName:'Daikin Air Conditioning LLC',items:[{id:'item-'+id,modelNo:'MODEL-'+id,qty:3,unitPrice:100}]});
 const orders=[source('first'),source('selected')],before=JSON.stringify(orders);
 const ledger=createOol({dataDir:dir,openingLines:[],readPO:async()=>({orders}),readJson:async req=>req.body,send:(res,status,data)=>Object.assign(res,{status,data})});await ledger.ready;
 const open=async(poId,user=admin)=>{const res={};await ledger.route({method:'POST',body:{poId},headers:{}},res,{pathname:'/api/ool/prepare-oc'},user);return res;};
 try{
  let result=await open('selected');assert.equal(result.status,200,JSON.stringify(result.data));
  assert.equal(result.data.selectedPoId,'selected');assert.equal(result.data.selectedPoNo,'PO-selected');
  assert.equal(result.data.lines.length,1);assert.equal(result.data.lines[0].poId,'selected');assert.equal(result.data.lines[0].model,'MODEL-selected');assert.equal(result.data.lines[0].confirmedQty,0);
  const material=result.data.lines[0],beforeZero=JSON.stringify(await ledger.read()),zero={};
  await ledger.route({method:'POST',body:{lines:[{id:material.id,date:'2026-12-23',confirmedQty:0,price:100,model:material.model}]},headers:{}},zero,{pathname:'/api/ool/edit-oc'},admin);
  assert.equal(zero.status,409);assert.match(zero.data.error,/confirmed quantity greater than zero/);assert.equal(JSON.stringify(await ledger.read()),beforeZero);
  const revision=result.data.revision;
  result=await open('selected');assert.equal(result.status,200);assert.equal(result.data.revision,revision);assert.equal(result.data.lines.length,1);
  assert.equal(JSON.stringify(orders),before);
  assert.equal((await open('missing')).status,404);
  assert.equal((await open('first',{id:'staff',role:'Staff',oolAccess:'view'})).status,403);
  assert.equal((await open('first',{id:'staff',role:'Staff',oolAccess:'edit',purchaseSupplierAccess:[]})).status,403);
  assert.equal((await open('first',{id:'staff',role:'Staff',oolAccess:'edit',purchaseSupplierAccess:[{supplierName:'Daikin Air Conditioning LLC',view:true}]})).status,200);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});

test('Purchase Order OC preparation reuses legacy PO references and rejects fully allocated materials',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'purchase-oc-legacy-'));
 const order={id:'selected',poNo:'AMTS-26-LPO-721',status:'Created',supplierName:'Daikin Air Conditioning LLC',items:[{id:'item',modelNo:'MODEL',qty:3,unitPrice:100}]};
 const ledger=createOol({dataDir:dir,openingLines:[],readPO:async()=>({orders:[order]}),readJson:async req=>req.body,send:(res,status,data)=>Object.assign(res,{status,data})});await ledger.ready;
 const open=async()=>{const res={};await ledger.route({method:'POST',body:{poId:'selected'},headers:{}},res,{pathname:'/api/ool/prepare-oc'},admin);return res;};
 try{
  await ledger.transaction(admin,'Legacy fixture',state=>state.lines.push({id:'legacy',poNo:'#AMTS/26/LPO/721',model:'MODEL',orderQty:3,confirmedQty:3,priceCents:10000,sd:'SD',sor:'5S'}));
  let result=await open();assert.equal(result.status,200);assert.equal(result.data.lines.length,1);assert.equal(result.data.lines[0].id,'legacy');
  await ledger.transaction(admin,'Delivered fixture',state=>state.receipts.push({id:'receipt',sourceId:'supplier:dn',allocations:[{lineId:'legacy',qty:3}]}));
  const before=JSON.stringify(await ledger.read());result=await open();assert.equal(result.status,409);assert.match(result.data.error,/already delivery requested or delivered/);assert.equal(JSON.stringify(await ledger.read()),before);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
