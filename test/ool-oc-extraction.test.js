const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const source=fs.readFileSync('public/ool-ui.js','utf8'),context={};vm.createContext(context);vm.runInContext(source.slice(source.indexOf('  const ocModelKey='),source.indexOf('  function splitParent('))+';this.match=matchOcMaterials',context);
test('OC model matching uses Qty and unit price and refuses ambiguous or invalid extracted rows',()=>{
 const lines=[{id:'a',model:'FTKF12TVMVZK'},{id:'b',model:'RKFG18TVMUZK'}];
 const result=context.match([{model:'ftkf12 tvmvzk',confirmedQty:10,price:606,totalPrice:6060},{model:'RKFG18TVMUZK',confirmedQty:10,price:1764,totalPrice:17640}],lines);
 assert.equal(result[0].line.id,'a');assert.equal(result[0].row.confirmedQty,10);assert.equal(result[0].row.price,606);assert.equal(result[1].line.id,'b');
 for(const row of [{model:'Unknown',confirmedQty:1,price:2},{model:lines[0].model,confirmedQty:null,price:606},{model:lines[0].model,confirmedQty:10,price:606,totalPrice:116130}])assert.equal(context.match([row],lines)[0].line,null);
 const repeated={model:lines[0].model,confirmedQty:10,price:606};assert.equal(context.match([repeated,repeated],lines)[0].line,null);assert.equal(context.match([repeated],[...lines,lines[0]])[0].line,null);
});
test('OC selector excludes fully allocated POs and locks fully delivered models',()=>{
 const c={};vm.createContext(c);vm.runInContext(source.slice(source.indexOf('  const ocCanEdit='),source.indexOf('  const ocModelKey='))+';this.can=ocCanEdit;this.delivered=ocDelivered',c);
 assert.equal(c.can({orderQty:10,confirmedQty:0,available:0}),true);
 assert.equal(c.can({orderQty:10,confirmedQty:10,available:3}),true);
 assert.equal(c.can({orderQty:10,confirmedQty:10,available:0}),false);
 assert.equal(c.delivered({orderQty:10,received:10}),true);
 assert.equal(c.delivered({orderQty:10,received:4}),false);
});
test('manual OC reference copies only completed values into empty cells of the same column',()=>{
 const c={};vm.createContext(c);vm.runInContext(source.slice(source.indexOf('  function fillEmptyOcReferences('),source.indexOf('  const ocModelKey='))+';this.fill=fillEmptyOcReferences',c);
 const field=(value,column)=>({value,dataset:{},disabled:false,matches:selector=>selector.includes(column)});
 const first=field('328034349','data-oc-sd'),empty=field('','data-oc-sd'),custom=field('OTHER','data-oc-sd'),sor=field('5S1','data-oc-sor');
 const dialog={querySelectorAll:selector=>selector==='[data-oc-sd]'?[first,empty,custom]:[sor]};c.fill(dialog,first);assert.equal(empty.value,'328034349');assert.equal(custom.value,'OTHER');assert.equal(sor.value,'5S1');
 empty.value='CUSTOM';c.fill(dialog,empty);assert.equal(first.value,'328034349');assert.equal(custom.value,'OTHER');
 first.value='';c.fill(dialog,first);assert.equal(empty.value,'CUSTOM');
});
