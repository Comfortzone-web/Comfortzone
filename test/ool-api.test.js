const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),net=require('net');const {spawn}=require('child_process');
test('OOL integrates future POs and SD-based Supplier DN receipts without doubling stock',{timeout:30000},async()=>{
 const root=path.join(__dirname,'..'),temp=fs.mkdtempSync(path.join(os.tmpdir(),'ool-api-'));
 const probe=net.createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));const port=probe.address().port;await new Promise(r=>probe.close(r));
 fs.writeFileSync(path.join(temp,'server.js'),fs.readFileSync(path.join(root,'server.js'),'utf8').replace('const PORTS = [5175, 5176, 5177, 8085];',`const PORTS = [${port}];`));
 for(const file of fs.readdirSync(root).filter(file=>file.endsWith('.js')&&file!=='server.js'))fs.copyFileSync(path.join(root,file),path.join(temp,file));fs.mkdirSync(path.join(temp,'public'));fs.copyFileSync(path.join(root,'public/dx-boq.js'),path.join(temp,'public/dx-boq.js'));fs.mkdirSync(path.join(temp,'data'));fs.writeFileSync(path.join(temp,'data/ool-opening.json'),JSON.stringify(require('./fixtures/ool-opening')));
 const server=spawn(process.execPath,['server.js'],{cwd:temp,env:{...process.env,NODE_PATH:[path.join(root,'node_modules'),process.env.NODE_PATH].filter(Boolean).join(path.delimiter),SUPABASE_URL:'',SUPABASE_KEY:''},stdio:['ignore','pipe','pipe']});let logs='';server.stdout.on('data',x=>logs+=x);server.stderr.on('data',x=>logs+=x);
 try{const base=`http://127.0.0.1:${port}`;for(let i=0;i<60;i++){try{await fetch(base+'/api/auth/me');break;}catch{}await new Promise(r=>setTimeout(r,100));}
 const json=b=>({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});const login=await fetch(base+'/api/auth/login',json({email:'admin@comfortzone.local',password:'admin123'}));assert.equal(login.status,200,logs);const cookie=login.headers.get('set-cookie').split(';')[0];
 const req=async(url,b,method)=>{const o=b?json(b):{};if(method)o.method=method;const r=await fetch(base+url,{...o,headers:{...o.headers,Cookie:cookie}});return {status:r.status,data:await r.json()};};const ok=async(url,b)=>{const r=await req(url,b);assert.equal(r.status,200,JSON.stringify(r.data));return r.data;};
 let s=await ok('/api/ool');assert.equal(s.kpis.total,887);
 if(process.env.OOL_SAMPLE_XLSX){const form=new FormData();form.append('file',new Blob([fs.readFileSync(process.env.OOL_SAMPLE_XLSX)]),'ool.xlsx');const response=await fetch(base+'/api/ool/import-preview',{method:'POST',headers:{Cookie:cookie},body:form});const preview=await response.json();assert.equal(response.status,200,JSON.stringify(preview));assert.equal(preview.lines.length,184);assert.equal(preview.lines.reduce((n,l)=>n+l.confirmedQty,0),887);assert.deepEqual(preview.lines.map(l=>l.sourceKey),s.lines.map(l=>l.sourceKey));s=await ok('/api/ool/reconcile',{...preview,revision:s.revision});assert.equal(s.lines.length,184);assert.equal(s.kpis.total,887);assert.equal(s.kpis.valueCents,298522418);}
 const {order}=await ok('/api/purchase-orders',{createOfficial:true,order:{supplierName:'DAIKIN AIR CONDITIONING LLC',projectName:'OOL QA',items:[{modelNo:'OOL-QA-M',qty:5,unitPrice:100}]}});
 const preparedOC=await ok('/api/ool/prepare-oc',{poId:order.id});assert.equal(preparedOC.selectedPoId,order.id);assert.equal(preparedOC.selectedPoNo,order.poNo);
 s=await ok('/api/ool');const l=s.lines.find(l=>l.poId===order.id);assert.ok(l);assert.equal(l.documentDate,order.poDate);assert.equal(l.available,0);assert.equal(l.status,'Awaiting OC');assert.equal(l.sd,'');assert.equal(l.sor,'');assert.equal(l.orderQty,5);
 s=await ok('/api/ool/oc',{revision:s.revision,date:'2026-11-20',sd:'SD-QA',sor:'5S-QA',lines:[{id:l.id,confirmedQty:5,price:'100.00'}]});
 // Editing a tracked PO updates OOL and the OC picker without duplicating existing lines.
 const extraItem={id:'added-po-model',modelNo:'OOL-ADDED',qty:3,unitPrice:75};
 const editedPo=(await ok('/api/purchase-orders',{createOfficial:true,order:{...order,projectName:'OOL QA Edited',items:[...order.items,extraItem]}})).order;
 s=await ok('/api/ool');const added=s.lines.find(x=>x.poId===order.id&&x.poLineId===extraItem.id);assert.ok(added);assert.equal(added.status,'Awaiting OC');assert.equal(added.sd,'');assert.equal(added.sor,'');assert.equal(added.orderQty,3);assert.equal(s.lines.find(x=>x.id===l.id).confirmedQty,5);assert.equal(s.orders.find(x=>x.id===order.id).items.length,2);
 const editedAgain=(await ok('/api/purchase-orders',{createOfficial:true,order:{...editedPo,items:editedPo.items.map(i=>i.id===extraItem.id?{...i,qty:4}:i)}})).order;
 s=await ok('/api/ool');assert.equal(s.lines.find(x=>x.id===added.id).orderQty,4);assert.equal(s.lines.filter(x=>x.poId===order.id).length,2);
 const rejected=await req('/api/purchase-orders',{createOfficial:true,order:{...editedAgain,items:editedAgain.items.map(i=>i.id===order.items[0].id?{...i,qty:1}:i)}});assert.equal(rejected.status,409);assert.match(rejected.data.error,/cannot be below/);
 const persisted=JSON.parse(fs.readFileSync(path.join(temp,'data/purchase-orders.json'),'utf8')).orders.find(p=>p.id===order.id);assert.equal(persisted.items.find(i=>i.id===order.items[0].id).qty,5);assert.equal((await ok('/api/ool')).lines.find(x=>x.id===l.id).orderQty,5);
 await ok('/api/purchase-orders',{createOfficial:true,order:{...editedAgain,items:editedAgain.items.filter(i=>i.id!==extraItem.id)}});s=await ok('/api/ool');assert.equal(s.lines.some(x=>x.id===added.id),false);
 assert.deepEqual((await ok('/api/inventory')).oolRequestMatches,[]);
 s=await ok('/api/ool/request',{revision:s.revision,token:'dn-match',lines:[{lineId:l.id,qty:2}]});
 assert.deepEqual((await ok('/api/inventory')).oolRequestMatches,[{model:'OOL-QA-M',sd:'SD-QA',sor:'5S-QA',poNo:order.poNo,remainingQty:2}]);
 const inventoryPath=path.join(temp,'data/inventory.json');const fixtureInventory=fs.existsSync(inventoryPath)?JSON.parse(fs.readFileSync(inventoryPath,'utf8')):{uploads:[],models:[],supplierDns:[],deliveryNotes:[],customers:[]};fixtureInventory.uploads.push({id:'dn-file',storedName:'dn-test.pdf',originalName:'Supplier-DN.pdf',mimeType:'application/pdf'});fs.writeFileSync(inventoryPath,JSON.stringify(fixtureInventory));fs.mkdirSync(path.join(temp,'data/uploads/inventory'),{recursive:true});fs.writeFileSync(path.join(temp,'data/uploads/inventory/dn-test.pdf'),'%PDF-1.4 Supplier fixture');
 const inv=await ok('/api/inventory/supplier-dns',{supplierDnNo:'DN-QA',uploadId:'dn-file',uploadedDate:'2026-11-23',lines:[{modelNo:'OOL-QA-M',detectedQty:2,finalQty:2,sdDocument:'SD-QA'}]});const dn=inv.supplierDns.find(d=>d.supplierDnNo==='DN-QA');
 assert.equal((await ok('/api/ool')).lines.find(x=>x.id===l.id).received,0);
 const confirmed=await ok(`/api/inventory/supplier-dns/${dn.id}/confirm`,{});assert.equal(confirmed.oolAutoAllocation.allocatedQty,2);
 const deliveryData=await ok('/api/ool');assert.equal(deliveryData.receipts[0].dnNo,'DN-QA');assert.equal(deliveryData.receipts[0].dnDate,'2026-11-23');assert.equal(deliveryData.sources.find(x=>x.id==='supplier:'+dn.id).date,'2026-11-23');
 const warehouseLink=deliveryData.sources.find(x=>x.id==='supplier:'+dn.id).downloadUrl;const warehouseFile=await fetch(base+warehouseLink,{headers:{Cookie:cookie}});assert.equal(warehouseFile.status,200);assert.ok(warehouseFile.headers.get('content-disposition').includes('Supplier-DN.pdf'));assert.equal(await warehouseFile.text(),'%PDF-1.4 Supplier fixture');assert.equal((await req('/api/ool/delivery-note?sourceId=supplier:unallocated')).status,404);
 s=await ok('/api/ool');assert.ok(s.sources.some(x=>x.id==='supplier:'+dn.id));assert.equal(s.lines.find(x=>x.id===l.id).remaining,3);assert.equal(s.receipts.length,1);
 const repeat=await ok(`/api/inventory/supplier-dns/${dn.id}/confirm`,{});assert.equal(repeat.oolAutoAllocation.allocatedQty,0);assert.equal((await ok('/api/ool')).receipts.length,1);
 const inventory=await ok('/api/inventory');assert.equal(inventory.dashboard.stock.find(x=>x.modelNo==='OOL-QA-M').qty,2);
 s=await ok('/api/ool');await ok('/api/ool/request',{revision:s.revision,token:'extra-supplier-request',lines:[{lineId:l.id,qty:1}]});
 const alreadyConfirmed=await ok('/api/inventory/supplier-dns',{supplierDnNo:'DN-QA-CONFIRMED',status:'Confirmed',lines:[{modelNo:'OOL-QA-M',detectedQty:1,finalQty:1,sdDocument:'SD-QA'}]});assert.equal(alreadyConfirmed.oolAutoAllocation.allocatedQty,1);assert.equal((await ok('/api/ool')).lines.find(x=>x.id===l.id).remaining,2);assert.equal(alreadyConfirmed.dashboard.stock.find(x=>x.modelNo==='OOL-QA-M').qty,3);
 s=await ok('/api/ool');await ok('/api/ool/request',{revision:s.revision,token:'direct-request',lines:[{lineId:l.id,qty:1}]});
 const direct=await ok('/api/sales-crm/projects',{name:'OOL Direct QA',customer:'QA Customer',boq:[{model:'OOL-QA-M',qty:1,deliveredQty:1}],directDeliveryUploads:[{id:'direct-upload',storedName:'direct-test.pdf',originalName:'Direct-DN.pdf',mimeType:'application/pdf',deliveryNoteNo:'DIRECT-QA',date:'23/11/2026',lines:[{modelNo:'OOL-QA-M',sdDocument:'SD-QA',quantity:1}]}]});
 assert.equal(direct.oolAutoAllocation.allocatedQty,1);let afterDirect=await ok('/api/ool');assert.equal(afterDirect.lines.find(x=>x.id===l.id).remaining,1);assert.ok(afterDirect.receipts.some(r=>r.sourceId===`direct:${direct.savedItemId}:direct-upload`));assert.equal((await ok('/api/inventory')).dashboard.stock.find(x=>x.modelNo==='OOL-QA-M').qty,3);
 const directDir=path.join(temp,'data/uploads/sales-project-deliveries',direct.savedItemId);fs.mkdirSync(directDir,{recursive:true});fs.writeFileSync(path.join(directDir,'direct-test.pdf'),'%PDF-1.4 Direct fixture');const directLink=afterDirect.sources.find(x=>x.id===`direct:${direct.savedItemId}:direct-upload`).downloadUrl;const directFile=await fetch(base+directLink,{headers:{Cookie:cookie}});assert.equal(directFile.status,200);assert.ok(directFile.headers.get('content-disposition').includes('Direct-DN.pdf'));assert.equal(await directFile.text(),'%PDF-1.4 Direct fixture');
 const savedProject=direct.projects.find(x=>x.id===direct.savedItemId);assert.equal((await ok('/api/sales-crm/projects',savedProject)).oolAutoAllocation.allocatedQty,0);
 assert.equal(afterDirect.sources.find(x=>x.id===`direct:${direct.savedItemId}:direct-upload`).projectName,'OOL Direct QA');assert.equal(afterDirect.receipts.find(x=>x.sourceId===`direct:${direct.savedItemId}:direct-upload`).projectName,'OOL Direct QA');
 const ocOnlyPo=await ok('/api/purchase-orders',{createOfficial:true,order:{supplierName:'Daikin Airconditioning LLC',items:[{modelNo:'OC-ONLY',qty:3,unitPrice:50}]}});s=await ok('/api/ool');const ocLine=s.lines.find(x=>x.poId===ocOnlyPo.order.id);
 s=await ok('/api/ool/oc',{revision:s.revision,date:'2026-11-23',sd:'SD-OC',sor:'5S-OC',lines:[{id:ocLine.id,confirmedQty:3,price:'50.00'}]});assert.equal(s.lines.find(x=>x.id===ocLine.id).status,'Order Confirmed');
 const ocMatches=await ok('/api/inventory');assert.ok(ocMatches.oolOrderMatches.some(x=>x.model==='OC-ONLY'&&x.sd==='SD-OC'&&x.remainingQty===3));assert.ok(!ocMatches.oolRequestMatches.some(x=>x.model==='OC-ONLY'));
 const ocDn=await ok('/api/inventory/supplier-dns',{supplierDnNo:'DN-OC',lines:[{modelNo:'OC-ONLY',sdDocument:'SD-OC',detectedQty:1,finalQty:1}]});const ocDnId=ocDn.supplierDns.find(x=>x.supplierDnNo==='DN-OC').id;assert.equal((await ok(`/api/inventory/supplier-dns/${ocDnId}/confirm`,{})).oolAutoAllocation.allocatedQty,1);
 const ocDirect=await ok('/api/sales-crm/projects',{name:'OC Only Direct',customer:'QA Customer',boq:[{model:'OC-ONLY',qty:2,deliveredQty:2}],directDeliveryUploads:[{id:'oc-direct',deliveryNoteNo:'DIRECT-OC',date:'23/11/2026',lines:[{modelNo:'OC-ONLY',sdDocument:'SD-OC',quantity:2}]}]});assert.equal(ocDirect.oolAutoAllocation.allocatedQty,2);
 const ocDelivered=(await ok('/api/ool')).lines.find(x=>x.id===ocLine.id);assert.equal(ocDelivered.received,3);assert.equal(ocDelivered.status,'Delivered');assert.equal((await ok('/api/inventory')).dashboard.stock.find(x=>x.modelNo==='OC-ONLY').qty,1);
 // Saving an unmatched SD releases just this note; restoring its match allocates again.
 let dnEdit=(await ok('/api/inventory')).supplierDns.find(x=>x.id===dn.id);
 dnEdit.lines[0].sdDocument='';await ok('/api/inventory/supplier-dns',dnEdit);
 let synced=await ok('/api/ool');assert.equal(synced.receipts.some(r=>r.sourceId==='supplier:'+dn.id),false);assert.equal(synced.lines.find(x=>x.id===l.id).received,2);
 dnEdit.lines[0].sdDocument='SD-QA';await ok('/api/inventory/supplier-dns',dnEdit);assert.equal((await ok('/api/ool')).lines.find(x=>x.id===l.id).received,4);
 assert.equal((await req(`/api/inventory/supplier-dns/${dn.id}`,undefined,'DELETE')).status,200);synced=await ok('/api/ool');assert.equal(synced.receipts.some(r=>r.sourceId==='supplier:'+dn.id),false);assert.equal(synced.lines.find(x=>x.id===l.id).received,2);
 // Upload edits and deletion release direct receipts without changing warehouse stock.
 assert.equal((await req(`/api/sales-crm/projects/${direct.savedItemId}/direct-delivery/uploads/direct-upload`,{date:'23/11/2026',deliveryNoteNo:'DIRECT-QA',lines:[{modelNo:'OOL-QA-M',sdDocument:'',quantity:1}]},'PATCH')).status,200);
 synced=await ok('/api/ool');assert.equal(synced.receipts.some(r=>r.sourceId===`direct:${direct.savedItemId}:direct-upload`),false);
 assert.equal((await req(`/api/sales-crm/projects/${direct.savedItemId}/direct-delivery/uploads/direct-upload`,{date:'23/11/2026',deliveryNoteNo:'DIRECT-QA',lines:[{modelNo:'OOL-QA-M',sdDocument:'SD-QA',quantity:1}]},'PATCH')).status,200);
 assert.equal((await req(`/api/sales-crm/projects/${direct.savedItemId}/direct-delivery/uploads/direct-upload`,undefined,'DELETE')).status,200);
 synced=await ok('/api/ool');assert.equal(synced.receipts.some(r=>r.sourceId===`direct:${direct.savedItemId}:direct-upload`),false);assert.equal(synced.lines.find(x=>x.id===l.id).received,1);
 // Removing uploads through a full project save also releases receipts, including OC-only matches.
 const ocProject=ocDirect.projects.find(x=>x.id===ocDirect.savedItemId);await ok('/api/sales-crm/projects',{...ocProject,directDeliveryUploads:[]});
 assert.equal((await ok('/api/ool')).lines.find(x=>x.id===ocLine.id).received,1);
 await ok('/api/sales-crm/projects',ocProject);assert.equal((await ok('/api/ool')).lines.find(x=>x.id===ocLine.id).received,3);
 assert.equal((await req(`/api/sales-crm/projects/${ocProject.id}`,undefined,'DELETE')).status,200);assert.equal((await ok('/api/ool')).lines.find(x=>x.id===ocLine.id).received,1);
 await ok(`/api/inventory/supplier-dns/${ocDnId}/cancel`,{});synced=await ok('/api/ool');assert.equal(synced.lines.find(x=>x.id===ocLine.id).received,0);assert.equal(synced.lines.find(x=>x.id===ocLine.id).available,3);
 assert.equal(synced.receipts.some(r=>r.sourceId==='supplier:'+ocDnId),false);

 // PO revision saves promote the active OOL order without changing its original document or deliveries.
 const originalSnapshot=(await ok('/api/purchase-orders')).orders.find(po=>po.id===order.id);
 const beforeRevision=await ok('/api/ool'),originalLine=beforeRevision.lines.find(line=>line.id===l.id);
 const draftRevision=(await ok('/api/purchase-orders',{createOfficial:false,order:{...originalSnapshot,id:'',poNo:order.poNo+'-R1',items:originalSnapshot.items.map(item=>({...item,qty:item.qty+1}))}})).order;
 assert.equal((await ok('/api/ool')).lines.find(line=>line.id===l.id).poId,order.id);
 const officialRevision=(await ok('/api/purchase-orders',{createOfficial:true,order:draftRevision})).order;
 const afterRevision=await ok('/api/ool'),revisedLine=afterRevision.lines.find(line=>line.id===l.id);
 assert.equal(revisedLine.poId,officialRevision.id);assert.equal(revisedLine.poNo,officialRevision.poNo);assert.equal(revisedLine.confirmedQty,originalLine.confirmedQty);assert.equal(revisedLine.received,originalLine.received);
 assert.deepEqual(afterRevision.receipts,beforeRevision.receipts);assert.equal(afterRevision.lines.filter(line=>line.model==='OOL-QA-M'&&line.confirmedQty>0).length,1);
 assert.deepEqual((await ok('/api/purchase-orders')).orders.find(po=>po.id===order.id),originalSnapshot);
 const badRevision=await req('/api/purchase-orders',{createOfficial:true,order:{...officialRevision,id:'',poNo:order.poNo+'-R2',items:officialRevision.items.map(item=>({...item,qty:0}))}});
 assert.equal(badRevision.status,409);assert.equal((await ok('/api/ool')).revision,afterRevision.revision);
 assert.equal((await ok('/api/purchase-orders')).orders.some(po=>po.poNo===order.poNo+'-R2'),false);

 }finally{if(server.exitCode===null&&server.signalCode===null){server.kill();await new Promise(r=>server.once('exit',r));}fs.rmSync(temp,{recursive:true,force:true});}
});
