const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createOol}=require('../ool');

test('removing an OC attachment persists for its PO without changing confirmation or delivery data',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ool-oc-file-'));
 const admin={id:'admin',role:'Admin'},ledger=createOol({dataDir:dir,openingLines:[],readPO:async()=>({orders:[]}),readJson:async req=>req.body,send:(res,status,data)=>Object.assign(res,{status,data})});
 await ledger.ready;
 const run=async(body,user=admin)=>{const res={};await ledger.route({method:'POST',headers:{'x-ool-view':'compact'},body:{...body,revision:(await ledger.read()).revision}},res,{pathname:'/api/ool/remove-oc-attachment'},user);return res;};
 try{
  await ledger.transaction(admin,'Fixture',state=>{
   state.lines.push(...['a','b','other'].map(id=>({id,poId:id==='other'?'other-po':'po',poNo:id==='other'?'OTHER':'PO',model:'MODEL-'+id,orderQty:3,confirmedQty:3,priceCents:10000,sd:'12345',sor:'5S123'})));
   state.ocs.push({id:'oc',hash:'a'.repeat(64),attachment:{filename:'OC.pdf',storedName:'a'.repeat(64)+'.pdf'},lines:[{id:'a'},{id:'other'}]});
   state.receipts.push({id:'receipt',sourceId:'supplier:dn',allocations:[{lineId:'a',qty:1}]});
  });
  const before=await ledger.read();
  assert.equal((await run({ocId:'oc',lineIds:['a','b']},{id:'viewer',role:'Staff',oolAccess:'view'})).status,403);
  assert.equal((await run({ocId:'oc',lineIds:['a','other']})).status,409);
  assert.equal((await run({ocId:'missing',lineIds:['a']})).status,409);
  assert.deepEqual(await ledger.read(),before);
  const result=await run({ocId:'oc',lineIds:['a','b']});
  assert.equal(result.status,200,JSON.stringify(result.data));
  const after=await ledger.read();
  for(const key of ['lines','requests','receipts'])assert.deepEqual(after[key],before[key]);
  assert.deepEqual(after.ocs[0],before.ocs[0]);
  const removed=result.data.ocs.at(-1);
  assert.equal(removed.attachmentRemoved,true);assert.equal(removed.sourceOcId,'oc');assert.deepEqual(removed.lineIds,['a','b']);
  const reopened=createOol({dataDir:dir,openingLines:[],readPO:async()=>({orders:[]})});await reopened.ready;
  const persisted=await reopened.read();
  assert.equal(persisted.ocs.at(-1).attachmentRemoved,true);
  const latest=id=>[...persisted.ocs].reverse().find(oc=>(oc.attachment||oc.attachmentRemoved)&&oc.lines.some(line=>line.id===id));
  assert.equal(latest('a').attachmentRemoved,true);assert.equal(latest('other').attachment.filename,'OC.pdf');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
