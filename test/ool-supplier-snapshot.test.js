const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),zlib=require('zlib');
const {parseImport,reconcileImportRows,balances}=require('../ool');
const header=['Document date','Sold-to name','SD Document','Customer Reference','Order','Item (SD)','Material','Cum.order qty','Delivered Qty.','Balance Qty','BALANCE','Net Price','Open Order Item Value','REMARKS'];
const rows=balance=>[header,[46360,'Synthetic Company','SD1','PO1','5S1','10','MODEL',5,1,4,balance,100,400,'3 TAKEN']];
const empty=()=>({lines:[],requests:[],receipts:[],ocs:[]});
test('available quantity always equals order minus delivered, ignoring old staff overrides',()=>{
 for(const [input,expected] of [['',4],[1,4],[0,4]]){
  const warnings=[],parsed=parseImport(rows(input),{warnings,filename:'OOL as of 10 DEC.xlsx'});assert.equal(warnings.length,0);assert.equal(parsed[0].snapshotDate,'2026-12-10');
  const state=empty();reconcileImportRows(state,parsed);let view=balances(state);assert.equal(view.lines[0].orderQty,5);assert.equal(view.lines[0].received,1);assert.equal(view.lines[0].available,expected);assert.equal(view.lines[0].status,expected?'Order Confirmed':'Delivered');
  reconcileImportRows(state,parsed);view=balances(state);assert.equal(state.lines.length,1);assert.equal(view.lines[0].available,expected);assert.equal(state.receipts.length,0);
 }
});
test('snapshot receipt baselines avoid double deduction and preserve later receipts',()=>{
 const state=empty(),parsed=parseImport(rows(1),{filename:'OOL as of 10 DEC.xlsx'});reconcileImportRows(state,parsed);const line=state.lines[0];
 state.receipts=[{id:'before',dnDate:'2026-12-09',allocations:[{lineId:line.id,qty:1}]}];reconcileImportRows(state,parsed);assert.equal(balances(state).lines[0].available,4);assert.equal(balances(state).lines[0].received,1);
 state.receipts.push({id:'after',dnDate:'2026-12-11',allocations:[{lineId:line.id,qty:1}]});reconcileImportRows(state,parsed);assert.equal(balances(state).lines[0].available,3);assert.equal(balances(state).lines[0].received,2);assert.equal(state.receipts.length,2);
});
test('snapshot refuses quantities below active requests',()=>{
 const state=empty(),parsed=parseImport(rows(''),{filename:'OOL as of 10 DEC.xlsx'});reconcileImportRows(state,parsed);state.requests=[{lines:[{lineId:state.lines[0].id,qty:2,confirmed:0,cancelled:0}]}];
 const smallerRows=rows(1);smallerRows[1][8]=4;smallerRows[1][9]=1;const smaller=parseImport(smallerRows,{filename:'OOL as of 10 DEC.xlsx'});assert.throws(()=>reconcileImportRows(state,smaller),/active requests/);
});
test('XLSX table reader preserves empty self-closing cells and picks detailed supplier sheet',()=>{
 const source=fs.readFileSync(require.resolve('../server'),'utf8'),context={Buffer,zlib,require:require('module').createRequire(require.resolve('../server'))};vm.createContext(context);vm.runInContext(source.slice(source.indexOf('function decodeXmlText('),source.indexOf('function csvTableRows('))+';this.readRows=xlsxTableRows;',context);
 const xml='<worksheet><sheetData><row r="2"><c r="J2"><v>4</v></c><c r="K2" s="1"/><c r="L2"><v>100</v></c></row></sheetData></worksheet>';
 const result=context.readRows(Buffer.alloc(0),'sheet',new Map([['sheet',Buffer.from(xml)]]));assert.equal(result[0][9],'4');assert.equal(result[0][10],'');assert.equal(result[0][11],'100');
});
test('supplier reconciliation preserves original PO quantity when workbook order quantity changes',()=>{
 const state=empty();reconcileImportRows(state,parseImport(rows(''),{filename:'OOL as of 10 DEC.xlsx'}));const changed=rows('');changed[1][7]=9;changed[1][8]=2;changed[1][9]=7;reconcileImportRows(state,parseImport(changed,{filename:'OOL as of 10 DEC.xlsx'}));const view=balances(state);assert.equal(view.lines[0].orderQty,5);assert.equal(view.lines[0].received,2);assert.equal(view.lines[0].available,3);
 const invalid=rows('');invalid[1][7]=9;invalid[1][8]=6;invalid[1][9]=3;assert.throws(()=>reconcileImportRows(state,parseImport(invalid,{filename:'OOL as of 10 DEC.xlsx'})),/original PO quantity/);
});
