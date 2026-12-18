const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const source=fs.readFileSync('public/app.js','utf8');
test('project Direct Delivery shows recorded notes in a distinct recorder with Allocate',()=>{
 const c={currentUser:{role:'Admin'},norm:value=>String(value||'').toUpperCase(),escapeHtml:value=>String(value??''),formatSalesDateInput:value=>value,nativeDateValue:value=>value,todaySalesDateInput:()=>''};vm.createContext(c);const start=source.indexOf('function salesProjectDirectDeliverySection('),end=source.indexOf('function salesProjectDirectStatusClass(',start);vm.runInContext(source.slice(start,end),c);
 const upload={id:'pending',recordedDeliveryId:'record',verified:false,deliveryNoteNo:'DN-REC',date:'18/12/2026',totalQuantity:1,lines:[]};const html=c.salesProjectDirectDeliverySection({id:'p',directDeliveryUploads:[upload]});assert.ok(html.includes('Delivery Recorder'));assert.ok(html.includes('data-project-recorded-editor'));assert.ok(html.includes('data-edit-project-direct-upload="pending">Allocate'));assert.ok(html.includes('Not Allocated'));assert.ok(html.indexOf('Delivery Recorder')<html.indexOf('DN-REC'));assert.equal((html.match(/DN-REC/g)||[]).length,1);
 assert.ok(html.includes('class="sales-project-recorded-note-link"'));
 assert.ok(!c.salesProjectRecordedDeliveriesHtml([upload],'p').includes('>Download'));
 upload.verified=true;assert.ok(!c.salesProjectRecordedDeliveriesHtml([upload],'p').includes('DN-REC'));
 const verified=c.salesProjectDirectDeliverySection({id:'p',directDeliveryUploads:[upload]});assert.ok(verified.includes('sales-project-delivery-recorder" hidden'));assert.ok(verified.indexOf('DN-REC')<verified.indexOf('Delivery Recorder'));
 const body={innerHTML:''},pending={innerHTML:''},section={hidden:false};c.salesProjectRenderDirectUploads=undefined;
 const renderStart=source.indexOf('function salesProjectRenderDirectUploads('),renderEnd=source.indexOf('function ',renderStart+10);vm.runInContext(source.slice(renderStart,renderEnd),c);
 c.salesProjectRenderDirectUploads({_directDeliveryUploads:[upload],querySelector:selector=>selector==='[data-project-direct-uploaded-body]'?body:selector==='[data-project-recorded-body]'?pending:selector==='.sales-project-delivery-recorder'?section:null},{id:'p'});
 assert.equal(section.hidden,true);assert.ok(!pending.innerHTML.includes('DN-REC'));

});

test('allocation editor has four cells and a small external delete control',()=>{
 const c={escapeHtml:value=>String(value??'')};vm.createContext(c);const start=source.indexOf('function salesProjectDirectEditLineHtml('),end=source.indexOf('function refreshSalesProjectDirectEditor(',start);vm.runInContext(source.slice(start,end),c);const html=c.salesProjectDirectEditLineHtml({modelNo:'MODEL',quantity:2});assert.equal((html.match(/<td/g)||[]).length,4);assert.ok(html.includes('sales-project-direct-row-remove'));assert.ok(html.includes('aria-label="Delete material row"'));
});
test('matching OOL PO numbers follow the edited model and SD document',()=>{
 const c={sdReferenceKey:require('../sd-reference').sdReferenceKey,norm:value=>String(value||'').trim().toUpperCase()};vm.createContext(c);const start=source.indexOf('function salesProjectRefreshDirectOolMatch('),end=source.indexOf('function openSalesProjectDirectEditor(',start);vm.runInContext(source.slice(start,end),c);const box={textContent:''},values={'[data-edit-direct-model]':{value:'model'},'[data-edit-direct-sd]':{value:'SD1'}},row={querySelector:selector=>values[selector]},editor={querySelector:()=>box,querySelectorAll:()=>[row]},modal={_activeDirectEditor:editor,_directOolLines:[{model:'MODEL',sd:'SD1',poNo:'PO-1'},{model:'MODEL',sd:'SD2',poNo:'PO-2'}]};c.salesProjectRefreshDirectOolMatch(modal);assert.equal(box.textContent,'Matching OOL Purchase Order: PO-1');values['[data-edit-direct-sd]'].value='OTHER';c.salesProjectRefreshDirectOolMatch(modal);assert.equal(box.textContent,'No matching OOL Purchase Order found.');
});

test('direct delivery review stays hidden until upload and hides after clearing',()=>{
 const review={hidden:false},body={innerHTML:''},c={salesProjectDirectDetectedRowsHtml:()=>'<tr>Detected</tr>'};vm.createContext(c);const start=source.indexOf('function salesProjectRenderDirectDetected('),end=source.indexOf('function salesProjectRenderDirectUploads(',start);vm.runInContext(source.slice(start,end),c);const modal={_directDeliveryPendingUpload:null,querySelector:selector=>selector==='[data-project-direct-review]'?review:body};c.salesProjectRenderDirectDetected(modal);assert.equal(review.hidden,true);modal._directDeliveryPendingUpload={id:'uploaded'};c.salesProjectRenderDirectDetected(modal);assert.equal(review.hidden,false);modal._directDeliveryPendingUpload=null;c.salesProjectRenderDirectDetected(modal);assert.equal(review.hidden,true);assert.ok(source.includes('data-project-direct-review hidden'));
});
