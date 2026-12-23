const test=require('node:test');
const assert=require('node:assert/strict');
const importer=require('../costing-import');
const {buildRows,findPrice}=require('../public/costing-material-import');

test('AI import keeps arbitrary material names, repeated rows, missing quantities and explicit zero prices',()=>{
  const result=importer.normalizeExtraction({notes:'Review unclear sizes.',items:[
    {material:'Copper pipe 3/4 inch',qty:12,unitPrice:22.5},
    {material:'  GI\n duct support  ',qty:null,unitPrice:null},
    {material:'Copper pipe 3/4 inch',qty:2,unitPrice:0}
  ]});
  assert.deepEqual(result.items,[{material:'Copper pipe 3/4 inch',qty:12,unitPrice:22.5},{material:'GI duct support',qty:1,unitPrice:null},{material:'Copper pipe 3/4 inch',qty:2,unitPrice:0}]);
  assert.match(result.notes,/Missing quantities/);
});

test('AI import validates files and rejects empty, invalid and oversized extraction results',()=>{
  assert.throws(()=>importer.validateFile({filename:'file.exe',body:Buffer.from('data')}),/Choose a PDF/);
  assert.throws(()=>importer.validateFile({filename:'file.pdf',body:Buffer.from('not a PDF')}),/contents/);
  assert.throws(()=>importer.validateFile({filename:'list.csv',body:Buffer.alloc(importer.MAX_FILE_BYTES+1)}),/15 MB/);
  assert.throws(()=>importer.normalizeExtraction({items:[]}),/No material/);
  assert.throws(()=>importer.normalizeExtraction({items:[{material:'Pipe',qty:2,unitPrice:-10}]}),/invalid/);
  assert.throws(()=>importer.normalizeExtraction({items:Array(501).fill({material:'Pipe',qty:1})}),/500/);
});

test('AI payload uses spreadsheet text and native PDF/image content with no invented catalog names',()=>{
  const csv={filename:'materials.csv',body:Buffer.from('Material,Qty\nCopper Pipe,10')};
  const text=importer.extractionContent(csv,file=>file.body.toString());
  assert.match(text[0].text,/do not restrict results to HVAC/);
  assert.match(text[1].text,/Copper Pipe,10/);
  const pdf=importer.extractionContent({filename:'materials.pdf',body:Buffer.from('%PDF-1.4')});
  assert.equal(pdf[1].type,'input_file');
  const png=importer.extractionContent({filename:'materials.png',body:Buffer.from([137,80,78,71,13,10,26,10])});
  assert.equal(png[1].type,'input_image');
});

test('import rows use recognized prices and existing margin calculations, including non-catalog materials',()=>{
  let sequence=0;const listed={model:'MODEL',listPrice:200,multiplier:.5,costPrice:100,finalPrice:100};
  const rows=buildRows([{material:'MODEL',qty:2,unitPrice:100},{material:'Copper pipe 3/4',qty:10,unitPrice:22.5},{material:'No price material',qty:1,unitPrice:''}],10,()=>String(++sequence),name=>name==='MODEL'?listed:null);
  assert.equal(rows[0].priceSource,'Price List');assert.equal(rows[0].listPrice,200);
  assert.equal(rows[1].model,'Copper pipe 3/4');assert.equal(rows[1].qty,10);assert.equal(rows[1].sellingPrice,25);
  assert.equal(rows[2].increasedFinalPrice,0);
  const edited=buildRows([{material:'MODEL',qty:1,unitPrice:85}],0,()=>'',()=>listed);
  assert.equal(edited[0].priceSource,'Imported');assert.equal(edited[0].increasedFinalPrice,85);
  assert.throws(()=>buildRows([{material:'',qty:1}],10,()=>'',()=>null),/material name/);
});


test('automatic price matching recognizes normalized model names and unique FWW families without crossing capacities',()=>{
  const prices=[{model:'MODEL-100',finalPrice:1000},{model:'FWW200VA',finalPrice:2000},{model:'FWW2000VA',finalPrice:4000}];
  assert.equal(findPrice('model 100',prices).finalPrice,1000);
  assert.equal(findPrice('FWW200VAN',prices).finalPrice,2000);
  assert.equal(findPrice('FWW2000VAN',prices).finalPrice,4000);
  assert.equal(findPrice('FWW300VAN',prices),null);
  assert.equal(findPrice('FWW200VF',prices),null);
  assert.equal(findPrice('Unlisted material',prices),null);
  assert.equal(findPrice('MODEL-100',[...prices,{model:'MODEL 100',finalPrice:2000}]),null);
});

test('automatic import splits a unique indoor/outdoor set price equally and rejects ambiguous sets',()=>{
  const prices=[{model:'FDMF24AVMK9 - RZF24AVMK9',listPrice:6000,costPrice:4000,finalPrice:5000}];
  for(const model of ['FDMF24AVMK9','RZF24AVMK9']){
    const match=findPrice(model,prices);assert.equal(match.finalPrice,2500);assert.equal(match.costPrice,2000);assert.equal(match.listPrice,3000);
  }
  assert.equal(findPrice('FDMF24AVMK9',[...prices,{model:'FDMF24AVMK9 - OTHER',finalPrice:6000}]),null);
});
