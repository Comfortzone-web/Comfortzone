const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),app=fs.readFileSync(path.join(root,'public/app.js'),'utf8');
const helpers=app.slice(app.indexOf('function workbookRowXml('),app.indexOf('async function ensureXlsxBlob('));
const context={window:{},Blob,TextEncoder};vm.createContext(context);
vm.runInContext(helpers+fs.readFileSync(path.join(root,'public/ool-export.js'),'utf8'),context);
function unzip(buffer){
 const files={};let offset=0;
 while(buffer.readUInt32LE(offset)===0x04034b50){
  const length=buffer.readUInt32LE(offset+18),nameLength=buffer.readUInt16LE(offset+26),extraLength=buffer.readUInt16LE(offset+28),start=offset+30+nameLength+extraLength;
  files[buffer.subarray(offset+30,offset+30+nameLength).toString()]=buffer.subarray(start,start+length).toString();offset=start+length;
 }
 return files;
}
const files=async lines=>unzip(Buffer.from(await context.window.OOLExcel.build(lines).arrayBuffer()));
const cell=(xml,ref)=>xml.match(new RegExp(`<c r="${ref}"[^>]*>[\\s\\S]*?</c>`))?.[0];
test('OOL export preserves separate identifiers, numeric values, dates and long literal model names',async()=>{
 const rows=[{sor:'5S123',sd:'0327879000',poNo:'PO & <123>',documentDate:'2026-12-23',project:'Long project '.repeat(10),model:'=1+1',orderQty:10,confirmedQty:10,requested:1,deliveryConfirmed:2,received:3,available:4,priceCents:12345,amountCents:86415,status:'Order Confirmed'},{sd:'000123',documentDate:'22/12/2026',orderQty:0,priceCents:0,amountCents:0}];
 const before=JSON.stringify(rows),result=await files(rows),xml=result['xl/worksheets/sheet1.xml'];
 assert.equal(JSON.stringify(rows),before);
 assert.match(cell(xml,'C2'),/t="inlineStr".*0327879000/);
 assert.match(cell(xml,'E2'),/PO &amp; &lt;123&gt;/);
 assert.match(cell(xml,'G2'),/t="inlineStr".*=1\+1/);assert.doesNotMatch(cell(xml,'G2'),/<f>/);
 assert.match(cell(xml,'D2'),/s="5"><v>46379<\/v>/);
 assert.match(cell(xml,'H2'),/<v>10<\/v>/);assert.match(cell(xml,'J2'),/<v>1<\/v>/);assert.match(cell(xml,'K2'),/<v>2<\/v>/);
 assert.match(cell(xml,'N2'),/<v>123\.45<\/v>/);assert.match(cell(xml,'O2'),/<v>864\.15<\/v>/);
 assert.match(cell(xml,'N3'),/<v>0<\/v>/);
 assert.match(cell(xml,'O4'),/<f>SUM\(O2:O3\)<\/f><v>864\.15<\/v>/);
 assert.match(xml,/<autoFilter ref="A1:P3"/);assert.match(xml,/<pane ySplit="1"/);
 assert.match(result['xl/styles.xml'],/formatCode="dd\/mm\/yyyy"/);
 assert.match(result['xl/workbook.xml'],/name="OOL List"/);
});
test('OOL export includes every supplied row across pages and handles an empty list without circular totals',async()=>{
 const rows=Array.from({length:61},(_,i)=>({model:'MODEL-'+i,orderQty:1,confirmedQty:1,available:1,priceCents:10,amountCents:10}));
 let result=await files(rows),xml=result['xl/worksheets/sheet1.xml'];
 assert.match(cell(xml,'G62'),/MODEL-60/);assert.match(cell(xml,'H63'),/<v>61<\/v>/);assert.match(cell(xml,'O63'),/<v>6\.1<\/v>/);
 result=await files([]);xml=result['xl/worksheets/sheet1.xml'];
 assert.match(cell(xml,'H2'),/<f>0<\/f><v>0<\/v>/);assert.match(xml,/<autoFilter ref="A1:P1"/);
});
