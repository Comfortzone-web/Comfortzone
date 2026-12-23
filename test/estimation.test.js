const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const D=require('../estimation-domain'),{createEstimationApi}=require('../estimation-api');
test('money, unknown rates and invalid inputs',()=>{
 assert.deepEqual(D.totals([{items:[{qty:3,supplyRate:.335,installRate:.335},{qty:2,supplyRate:null,installRate:10}]}]),{supply:1.01,installation:21.01,total:22.02,missing:1});
 assert.throws(()=>D.number(-1));assert.throws(()=>D.number('oops'));assert.equal(D.number('',true),null);assert.equal(D.number(0,true),0);
});
test('engineer isolation, CAS, concurrent saves, independent prices and preserved revisions',async()=>{
 const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'cz-estimation-'));
 const admin={id:'a',name:'Admin',role:'Admin'},mts={id:'m',name:'Engineer',role:'MTS'},other={id:'o',name:'Other',role:'MTS'},staff={id:'s',role:'Staff'};
 const ctx={dataDir,send:(res,status,body)=>{res.status=status;res.body=body;},readJson:async req=>req.body,readSettings:async()=>({users:[admin,mts,other,staff]}),workbook:v=>Buffer.from(JSON.stringify(v)),csv:()=>[['Description','Unit','Quantity'],['Duct','m2','3']],xlsx:()=>[]};
 const api=createEstimationApi(ctx),api2=createEstimationApi(ctx);
 async function call(u,method,suffix='',body={},instance=api){const res={writeHead(status){this.status=status;},end(body){this.body=body;}};await instance.route({method,body},res,new URL('http://localhost/api/estimation'+suffix),u);return res;}
 try{
  assert.equal((await call(staff,'GET')).status,403);
  let created=await call(mts,'POST','',{project:'Villa',customer:'Customer',location:'Dubai',date:'2026-12-22',engineerIds:[]});assert.equal(created.status,201);let e=created.body;
  assert.deepEqual(e.engineerIds,['m']);assert.equal((await call(other,'GET','/'+e.id)).status,404);assert.equal((await call(other,'DELETE','/'+e.id)).status,404);assert.equal((await call(admin,'GET','/'+e.id)).status,200);
  assert.equal((await call(other,'GET')).body.estimations.length,0);
  let r=await call(mts,'PUT','/prices',{version:0,categories:['Duct Work'],items:[{id:'p',category:'Duct Work',description:'Duct',unit:'m2',supplier:'',supplyRate:80,installRate:100}]});assert.equal(r.status,200);
  e.categories[0].items.push({id:'i',description:'Duct',unit:'m2',qty:3,supplyRate:80,installRate:100,priceId:'p'});
  const concurrent=await Promise.all([call(mts,'PUT','/'+e.id,e),call(mts,'PUT','/'+e.id,e,api2)]);assert.deepEqual(concurrent.map(r=>r.status).sort(),[200,409]);e=concurrent.find(r=>r.status===200).body;
  assert.equal(D.totals(e.categories).total,540);
  r=await call(mts,'PUT','/prices',{version:1,categories:['Duct Work'],items:[{id:'p',category:'Duct Work',description:'Duct',unit:'m2',supplier:'',supplyRate:999,installRate:999}]});assert.equal(r.status,200);
  assert.equal((await call(mts,'GET','/'+e.id)).body.categories[0].items[0].supplyRate,80);
  r=await call(mts,'PUT','/prices/lock',{version:2,locked:true});assert.equal(r.status,200);assert.equal(r.body.locked,true);
  assert.equal((await call(other,'GET','/prices')).body.locked,true);
  assert.equal((await call(mts,'PUT','/prices',{version:3,items:[],categories:[]})).status,423);
  assert.equal((await call(admin,'PUT','/prices',{version:3,items:[],categories:[]})).status,423);
  assert.equal((await call(staff,'PUT','/prices/lock',{version:3,locked:false})).status,403);
  assert.equal((await call(mts,'PUT','/prices/lock',{version:2,locked:false})).status,409);
  r=await call(admin,'PUT','/prices/lock',{version:3,locked:false});assert.equal(r.status,200);assert.equal(r.body.locked,false);
  assert.equal(r.body.items[0].supplyRate,999);
  assert.equal((await call(mts,'PUT','/prices',{version:2,items:[],categories:[]})).status,409);

  e.status='Submitted';r=await call(mts,'PUT','/'+e.id,e);assert.equal(r.status,200);e=r.body;
  assert.equal((await call(mts,'PUT','/'+e.id,e)).status,409);
  r=await call(mts,'POST','/'+e.id+'/revision',{version:e.version});assert.equal(r.status,200);e=r.body;assert.equal(e.revision,1);assert.equal(e.revisions[0].categories[0].items[0].supplyRate,80);
  e.categories[0].items[0].supplyRate=90;r=await call(mts,'PUT','/'+e.id,e);assert.equal(r.status,200);e=r.body;assert.equal(e.revisions[0].categories[0].items[0].supplyRate,80);
  e.categories[0].items[0].installRate=null;e.status='Submitted';assert.equal((await call(mts,'PUT','/'+e.id,e)).status,400);
  const preview=await call(mts,'POST','/import',{filename:'boq.csv',content:Buffer.from('x').toString('base64'),kind:'boq'});assert.equal(preview.status,200);assert.equal(preview.body.preview[0].supplyRate,999);
  r=await call(admin,'GET','/'+e.id+'/export?revision=0');assert.equal(r.status,200);assert.match(r.body.toString(),/80/);
  const fresh=(await call(admin,'GET','/'+e.id)).body;fresh.engineerIds=['o'];r=await call(admin,'PUT','/'+e.id,fresh);assert.equal(r.status,200);assert.equal((await call(mts,'GET','/'+e.id)).status,404);assert.equal((await call(other,'GET','/'+e.id)).status,200);
 }finally{fs.rmSync(dataDir,{recursive:true,force:true});}
});

test('existing protected table: isolated key, remote insert/update races and unchanged Administration',async()=>{
 const {createEstimationStore}=require('../estimation-store');
 const rows=new Map([['v1',{key:'v1',value:{employees:[{id:'existing'}]},updated_at:'2026-12-21T00:00:00Z'}]]);
 const before=JSON.stringify(rows.get('v1'));
 const client={from(table){assert.equal(table,'administration_state');let mode='read',payload,filters=[];const q={
  select(){return q;},eq(k,v){filters.push([k,v]);return q;},update(v){mode='update';payload=v;return q;},insert(v){mode='insert';payload=v;return q;},
  async maybeSingle(){await new Promise(r=>setImmediate(r));const row=[...rows.values()].find(r=>filters.every(([k,v])=>r[k]===v));return {data:row?structuredClone(row):null,error:null};},
  then(resolve,reject){return (async()=>{await new Promise(r=>setImmediate(r));if(mode==='insert'){if(rows.has(payload.key))return {error:{code:'23505'}};rows.set(payload.key,structuredClone(payload));return {data:null,error:null};}const row=[...rows.values()].find(r=>filters.every(([k,v])=>r[k]===v));if(!row)return {data:[],error:null};Object.assign(row,structuredClone(payload));return {data:[{key:row.key}],error:null};})().then(resolve,reject);}
 };return q;}};
 const a=createEstimationStore({dataDir:'.',supabase:client}),b=createEstimationStore({dataDir:'.',supabase:client});
 await Promise.all([a.mutate(s=>++s.sequence),b.mutate(s=>++s.sequence)]);
 assert.equal((await a.read()).sequence,2);
 await Promise.all([a.mutate(s=>{s.prices.push({id:'one'});}),b.mutate(s=>{s.estimations.push({id:'two'});})]);
 const saved=await a.read();assert.equal(saved.prices.length,1);assert.equal(saved.estimations.length,1);assert.equal(JSON.stringify(rows.get('v1')),before);
 assert.deepEqual([...rows.keys()].sort(),['estimation-v1','v1']);
});
