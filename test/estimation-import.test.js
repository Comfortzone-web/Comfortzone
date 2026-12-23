const test=require('node:test'),assert=require('node:assert/strict');
const {previewRows}=require('../estimation-import');
const prices=[{id:'p',description:'GI Duct',category:'Duct Work',unit:'m²',supplyRate:80,installRate:100,supplier:''}];
test('BOQ headings group subsequent materials and are never imported as material rows',()=>{
 const numbered=previewRows([['Item','Description','Qty','Unit'],['A','DUCT'],['1','GI Duct',2,'m²']],prices,'boq');assert.equal(numbered.columns.description,1);assert.equal(numbered.preview[0].description,'GI Duct');assert.equal(numbered.preview[0].category,'DUCT');
 const lettered=previewRows([['Item','Description','Qty','Unit'],['H','GI Duct'],['1','GI Duct',2,'m²'],['K','AC UNITS(DX & PACKAGE Units)'],['1','FCU',1,'Nos'],['','To Collection AED']],prices,'boq');assert.equal(lettered.preview.length,2);assert.equal(lettered.headings.length,2);assert.equal(lettered.preview[1].category,'AC UNITS(DX & PACKAGE Units)');
 const rows=[['Description','Unit','Qty','Supply Rate','Install Rate'],['HVAC'],['DUCT'],['GI Duct','m²',2],['New unpriced material'],['AIR OUTLETS'],['Linear slot','Mtr',3,30,20],['FANS'],['Inline fan','Nos',1]];
 const result=previewRows(rows,prices,'boq');
 assert.deepEqual(result.preview.map(r=>[r.description,r.category]),[['GI Duct','DUCT'],['New unpriced material','DUCT'],['Linear slot','AIR OUTLETS'],['Inline fan','FANS']]);
 assert.equal(result.preview[0].supplyRate,80);assert.equal(result.preview[1].supplyRate,null);assert.equal(result.preview[1].unit,'');assert.equal(result.headings.length,4);
 const plain=previewRows([['Material Name'],['DUCT'],['Custom material'],['Air Outlets'],['Another material']],[],'boq');
 assert.deepEqual(plain.preview.map(r=>r.category),['DUCT','Air Outlets']);
 const named=previewRows([['Description'],['PVC PIPE'],['GI DUCT 26GA']],[],'boq');assert.equal(named.preview.length,2,'Uppercase name-only materials remain materials');
 const explicit=previewRows([['Description','Category','Unit'],['DUCT'],['Valve','Pipework','Nos']],[],'boq');assert.equal(explicit.preview[0].category,'Pipework');
 const material=previewRows([['Description'],['DUCT']],[{...prices[0],description:'DUCT'}],'boq');assert.equal(material.preview.length,1,'Known master material is not mistaken for a heading');
});
test('BOQ imports material names alone, with common headings or without headings',()=>{
 for(const rows of [[['Material Name'],['New material']],[['Materials / Work Description'],['New material']],[['New material']]]){
  const result=previewRows(rows,prices,'boq');assert.equal(result.preview.length,1);
  const row=result.preview[0];assert.equal(row.description,'New material');assert.equal(row.error,'');assert.equal(row.unit,'');assert.equal(row.qty,0);assert.equal(row.supplyRate,null);assert.equal(row.installRate,null);assert.equal(row.category,'General Works');
 }
 assert.deepEqual(previewRows([[1,'Duct A'],[2,'Duct B']],[],'boq').preview.map(r=>r.description),['Duct A','Duct B']);
});
test('BOQ fills unique matches, preserves file rates and zero, and leaves ambiguous materials unpriced',()=>{
 const nameOnly=previewRows([['Material'],['GI Duct']],prices,'boq').preview[0];assert.equal(nameOnly.unit,'m²');assert.equal(nameOnly.category,'Duct Work');assert.equal(nameOnly.supplyRate,80);assert.equal(nameOnly.priceId,'p');
 const file=previewRows([['Description','Unit','Quantity','Supply Rate','Install Rate'],['GI Duct','m²','1,200','0','AED 50.25']],prices,'boq').preview[0];assert.equal(file.qty,1200);assert.equal(file.supplyRate,0);assert.equal(file.installRate,50.25);
 const ambiguous=previewRows([['Description'],['GI Duct']],[...prices,{...prices[0],id:'other',supplyRate:200}],'boq').preview[0];assert.equal(ambiguous.matched,false);assert.equal(ambiguous.supplyRate,null);assert.equal(ambiguous.unit,'');
});
test('BOQ tolerates missing or nonnumeric fields and reports skipped rows using original Excel row numbers',()=>{
 const result=previewRows([['Project title'],['Item Description','Category','Qty','Supply Rate','Installation Rate'],['Unpriced item','','TBC','-','N/A'],[],['','Duct Work'],['Second item','Duct Work','-2','invalid','1,000']],[],'boq');
 assert.equal(result.skipped,0);assert.equal(result.headings[0].name,'Duct Work');assert.deepEqual(result.preview.map(r=>r.row),[3,6]);assert(result.preview.every(r=>r.error===''&&r.warning));assert.equal(result.preview[0].qty,0);assert.equal(result.preview[0].supplyRate,null);assert.equal(result.preview[1].installRate,1000);
 assert.throws(()=>previewRows([[],['']],[],'boq'),/No material names/);
 // Price-list validation remains separate from flexible project BOQ imports.
 assert.throws(()=>previewRows([['Duct']],[],'price'),/Description column/);
 assert.match(previewRows([['Description'],['Duct']],[],'price').preview[0].error,/unit required/);
});

test('name-only BOQ preview saves as a draft without changing existing materials or project rows',async()=>{
 const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
 const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'cz-boq-import-')),user={id:'admin',name:'Admin',role:'Admin'};
 const api=require('../estimation-api').createEstimationApi({dataDir,send:(res,status,body)=>Object.assign(res,{status,body}),readJson:async req=>req.body,readSettings:async()=>({users:[user]}),csv:()=>[['Material Name'],['New unpriced material']]});
 async function call(method,suffix,body={}){const response={};await api.route({method,body},response,new URL('http://localhost/api/estimation'+suffix),user);assert(response.status<300,JSON.stringify(response.body));return response.body;}
 try{
  const existing=await call('POST','',{customer:'Client',project:'Villa',location:'Dubai',date:'2026-12-23',engineerIds:['admin']});
  const result=await call('POST','/import',{kind:'boq',filename:'names.csv',content:Buffer.from('Material Name\nNew unpriced material').toString('base64')});
  assert.equal(result.preview[0].error,'');existing.categories[0].items.push({...result.preview[0],id:'imported'});
  await call('PUT','/'+existing.id,existing);const restored=await call('GET','/'+existing.id);
  assert.equal(restored.categories[0].items[0].description,'New unpriced material');assert.equal(restored.categories[0].items[0].unit,'');assert.equal(restored.categories[0].items[0].supplyRate,null);assert.equal(restored.status,'Draft');assert.equal((await call('GET','/prices')).items.length,0);
 }finally{fs.rmSync(dataDir,{recursive:true,force:true});}
});
