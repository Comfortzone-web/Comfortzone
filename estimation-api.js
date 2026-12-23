'use strict';
const D=require('./estimation-domain');
function createEstimationApi(ctx){
 const store=require('./estimation-store').createEstimationStore({dataDir:ctx.dataDir,supabase:ctx.client});
 const summary=e=>{const {categories,revisions,...rest}=e;return {...rest,...D.totals(categories),revisions:revisions.map(r=>({revision:r.revision,status:r.status,savedAt:r.savedAt}))};};
 async function route(req,res,url,u){
  try{
   if(!D.allowed(u))return ctx.send(res,403,{error:'Estimation requires MTS or Admin access.'});
   if(ctx.remote&&!ctx.client)return ctx.send(res,503,{error:'Estimation database service credentials are not configured.'});
   const suffix=url.pathname.slice('/api/estimation'.length), method=req.method;
   const settings=await ctx.readSettings(),users=(settings.users||[]).filter(v=>v.active!==false&&D.allowed(v)).map(({id,name,role,active})=>({id,name,role,active}));
   if(suffix==='/import'&&method==='POST'){
    const body=await ctx.readJson(req);if(typeof body.content!=='string'||body.content.length>14000000)D.fail('Upload must be under 10 MB.');
    const bytes=Buffer.from(body.content,'base64');const rows=/\.csv$/i.test(body.filename)?ctx.csv(bytes.toString('utf8')):/\.xlsx$/i.test(body.filename)?ctx.xlsx(bytes):D.fail('Choose .xlsx or .csv.');
    if(rows.length>5001)D.fail('Import at most 5,000 rows.');
    const aliases={category:['category','section'],description:['productdescription','productmaterialdescription','materialworkdescription','materialdescription','description','product','material'],unit:['unit','uom'],qty:['qty','quantity','boqqty'],supplyRate:['supplyrate','supplyrateaed'],installRate:['installationrate','installrate','installationrateaed','installrateaed'],supplier:['supplier']};
    const norm=v=>String(v||'').toLowerCase().replace(/[^a-z]/g,'');let header=rows.findIndex(r=>r.some(v=>aliases.description.includes(norm(v))));if(header<0)D.fail('A Product Description or Description column is required.');
    const columns=Object.fromEntries(Object.entries(aliases).map(([k,vs])=>[k,rows[header].findIndex(v=>vs.includes(norm(v)))]));
    const state=await store.read();const preview=rows.slice(header+1).filter(r=>r.some(v=>String(v??'').trim())).map((r,index)=>{const v=Object.fromEntries(Object.entries(columns).map(([k,i])=>[k,i<0?'':r[i]]));v.category=D.text(v.category)||'General Works';v.description=D.text(v.description);v.unit=D.text(v.unit);let error='';try{if(!v.description||!v.unit)D.fail('Description and unit required');v.qty=D.number(v.qty||0);v.supplyRate=D.number(v.supplyRate,true);v.installRate=D.number(v.installRate,true);}catch(e){error=e.message;}
    const matches=state.prices.filter(p=>D.key(p.description)===D.key(v.description)&&D.key(p.unit)===D.key(v.unit));const match=matches.length===1?matches[0]:null;
    if(body.kind==='boq'&&match){v.supplyRate=match.supplyRate;v.installRate=match.installRate;v.priceId=match.id;}
    return {...v,row:header+index+2,error,matched:!!match,duplicate:state.prices.some(p=>D.duplicateKey(p)===D.duplicateKey(v))};});
    return ctx.send(res,200,{preview,columns});
   }
   if(suffix==='/template'&&method==='GET')return workbook(res,{title:'Material Prices',columns:['Category','Product Description','Unit','Supply Rate','Installation Rate','Supplier'],rows:[]},'Material Price Template.xlsx');
   if(suffix===''&&method==='GET'){const s=await store.read();return ctx.send(res,200,{estimations:s.estimations.filter(e=>D.visible(u,e)).map(summary),users,defaults:D.defaults});}
   if(suffix==='/prices'&&method==='GET'){const s=await store.read();return ctx.send(res,200,{items:s.prices,categories:s.priceCategories,version:s.priceVersion||0,locked:s.priceLocked===true});}
   if(suffix==='/prices/lock'&&method==='PUT'){
    const b=await ctx.readJson(req);if(typeof b.locked!=='boolean')D.fail('Select lock or unlock.');
    const result=await store.mutate(s=>{if(b.version!==(s.priceVersion||0))D.fail('Prices changed in another session. Reload before changing the lock.',409);s.priceLocked=b.locked;s.priceVersion=(s.priceVersion||0)+1;return {items:s.prices,categories:s.priceCategories,version:s.priceVersion,locked:s.priceLocked};});return ctx.send(res,200,result);
   }
   if(suffix==='/prices'&&method==='PUT'){
    const b=await ctx.readJson(req);const result=await store.mutate(s=>{if(s.priceLocked===true)D.fail('Material Price List is locked. Unlock it before making changes.',423);if(b.version!==(s.priceVersion||0))D.fail('Prices changed in another session. Reload before saving.',409);if(!Array.isArray(b.items)||b.items.length>10000)D.fail('Invalid price list.');const prior=new Map(s.prices.map(p=>[p.id,p]));const items=b.items.map(D.price);const keys=new Set(),ids=new Set();for(const p of items){if(ids.has(p.id))D.fail('Duplicate material ID.');ids.add(p.id);const k=D.duplicateKey(p);if(keys.has(k))D.fail('Duplicate material: '+p.description);keys.add(k);const old=prior.get(p.id);if(old&&['description','category','unit','supplier','supplyRate','installRate'].every(k=>old[k]===p[k]))p.updatedAt=old.updatedAt;}
    s.prices=items;s.priceCategories=[...new Set([...(b.categories||[]).map(D.text).filter(Boolean),...items.map(p=>p.category)])];s.priceVersion=(s.priceVersion||0)+1;return {items:s.prices,categories:s.priceCategories,version:s.priceVersion,locked:s.priceLocked===true};});return ctx.send(res,200,result);
   }
   if(suffix===''&&method==='POST'){const b=await ctx.readJson(req);const result=await store.mutate(s=>{const meta=D.metadata(b,users,u,true);const e={...meta,id:D.id(),number:`EST-${String(++s.sequence).padStart(4,'0')}`,createdBy:u.id,estimator:u.name,revision:0,status:'Draft',version:1,categories:D.defaults.map(name=>({id:D.id(),name,items:[]})),revisions:[],updatedAt:new Date().toISOString()};s.estimations.unshift(e);return e;});return ctx.send(res,201,result);}
   const m=suffix.match(/^\/([^/]+)(?:\/(revision|duplicate|export))?$/);if(!m)return ctx.send(res,404,{error:'Not found'});
   const eid=decodeURIComponent(m[1]),action=m[2];
   if(method==='GET'){const s=await store.read(),e=s.estimations.find(e=>e.id===eid&&D.visible(u,e));if(!e)D.fail('Estimation not found.',404);if(action==='export'){const rev=url.searchParams.get('revision');const source=rev===null||Number(rev)===e.revision?e:e.revisions.find(r=>r.revision===Number(rev));if(!source)D.fail('Revision not found.',404);return exportSheet(res,source,users);}return ctx.send(res,200,e);}
   const b=method==='DELETE'?{}:await ctx.readJson(req);
   const result=await store.mutate(s=>{const e=s.estimations.find(e=>e.id===eid&&D.visible(u,e));if(!e)D.fail('Estimation not found.',404);
    if(method==='DELETE'){s.estimations=s.estimations.filter(v=>v!==e);return {deleted:true};}
    if(b.version!==e.version)D.fail('Another engineer saved changes. Your edits are retained; reload to reconcile.',409);
    if(action==='duplicate'&&method==='POST'){const copy=structuredClone(e);Object.assign(copy,{id:D.id(),number:`EST-${String(++s.sequence).padStart(4,'0')}`,project:e.project+' (Copy)',revision:0,status:'Draft',version:1,revisions:[],createdBy:u.id,estimator:u.name});if(!D.admin(u)&&!copy.engineerIds.includes(u.id))copy.engineerIds.push(u.id);s.estimations.unshift(copy);return copy;}
    if(action==='revision'&&method==='POST'){e.revisions.push({...structuredClone(e),revisions:undefined,savedAt:new Date().toISOString()});e.revision++;e.status='Draft';e.version++;e.updatedAt=new Date().toISOString();return e;}
    if(method!=='PUT'||action)D.fail('Unsupported action.',405);if(e.status!=='Draft'&&e.status!=='Under Review')D.fail('Create a new revision to edit a finalized estimation.',409);
    const meta=D.metadata(b,users,u);if(!D.admin(u)&&!meta.engineerIds.includes(u.id))D.fail('You must remain tagged while editing. Ask Admin to remove your access.');
    const cs=D.categories(b.categories);if(!D.statuses.includes(b.status))D.fail('Invalid status.');if(b.status!=='Draft'&&cs.some(c=>c.items.some(r=>!r.description||!r.unit)))D.fail('Every item needs a description and unit.');if(b.status!=='Draft'&&D.totals(cs).missing)D.fail('Review missing prices before changing status.');Object.assign(e,meta,{categories:cs,status:b.status,version:e.version+1,updatedAt:new Date().toISOString()});return e;
   });return ctx.send(res,200,result);
  }catch(e){return ctx.send(res,e.status||500,{error:e.message});}
 }
 function workbook(res,payload,name){const bytes=ctx.workbook(payload);res.writeHead(200,{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':`attachment; filename="${name}"`});res.end(bytes);}
 function exportSheet(res,e,users){const columns=['Description','Unit','Qty','Supply Rate','Supply Amount','Installation Rate','Installation Amount','Total Amount'];const rows=[{Description:e.project},{Description:`${e.number} / Rev ${String(e.revision).padStart(2,'0')}`},{Description:`Customer: ${e.customer}`},{Description:`Location: ${e.location}`},{Description:`Estimator: ${e.estimator} | Date: ${e.date}`},{Description:`Engineers: ${(e.engineerIds||[]).map(id=>users.find(u=>u.id===id)?.name||id).join(', ')}`}];for(const c of e.categories){rows.push({Description:c.name});for(const r of c.items)rows.push({'Description':r.description,'Unit':r.unit,'Qty':r.qty,'Supply Rate':r.supplyRate??'MISSING','Supply Amount':r.supplyRate==null?'MISSING':D.round(r.qty*r.supplyRate),'Installation Rate':r.installRate??'MISSING','Installation Amount':r.installRate==null?'MISSING':D.round(r.qty*r.installRate),'Total Amount':r.supplyRate==null||r.installRate==null?'INCOMPLETE':D.round(D.round(r.qty*r.supplyRate)+D.round(r.qty*r.installRate))});const t=D.totals([c]);rows.push({Description:'Category Subtotal','Supply Amount':t.supply,'Installation Amount':t.installation,'Total Amount':t.total});}const t=D.totals(e.categories);rows.push({Description:t.missing?'PROVISIONAL TOTAL — MISSING PRICES':'GRAND TOTAL (AED)','Supply Amount':t.supply,'Installation Amount':t.installation,'Total Amount':t.total});return workbook(res,{title:'Estimation',columns,rows},`${e.number}-R${e.revision}.xlsx`);}
 return {route,store};
}
module.exports={createEstimationApi};
