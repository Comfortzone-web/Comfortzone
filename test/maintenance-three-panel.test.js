const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'../public',name),'utf8');
async function harness(storage=new Map([['maintenance-service-report-view','standard']])){
 const summary={viewerRole:'admin',contracts:[],visits:[],schedules:[],workOrders:[],attendance:[],notifications:[],activity:[],technicians:[{id:'t1',name:'Hasan Khan',active:true}],
  reports:[{id:'r1',number:'REPORT-1',type:'Handwritten Upload',status:'Pending Review',submittedAt:'2026-12-24T12:00:00Z',fileIds:['image','photo'],originalFileId:'image',details:{workCarriedOut:'Cleaned the first unit',materialsUsed:'Filter'},extracted:{customerName:'First Customer',siteName:'First Site',serviceDate:'2026-12-24',technicianName:'Hasan Khan'},history:[{action:'Submitted first',at:'2026-12-24T12:00:00Z'}]},
   {id:'r2',number:'REPORT-2',type:'Handwritten Upload',status:'Approved',submittedAt:'2026-12-23T12:00:00Z',fileIds:['pdf'],originalFileId:'pdf',details:{workCarriedOut:'Second report work'},extracted:{customerName:'Second Customer',siteName:'Second Site',serviceDate:'2026-12-23'},history:[]},
   {id:'r3',number:'REPORT-3',type:'Digital Checklist',status:'Submitted',submittedAt:'2026-12-22T12:00:00Z',fileIds:[],details:{},extracted:{},history:[]}],
  files:[{id:'image',mimeType:'image/jpeg',originalName:'original.jpg',kind:'original'},{id:'photo',mimeType:'image/png',originalName:'service.png',kind:'photo'},{id:'pdf',mimeType:'application/pdf',originalName:'original.pdf',kind:'original'}]};
 const listeners={},writes=[],image={style:{}},zoom={textContent:''};let fullscreen=0;
 const root={innerHTML:'',closest:()=>({scrollTop:0}),contains:()=>false,querySelector:selector=>selector==='.maint-page'?{insertAdjacentHTML:(_position,html)=>root.innerHTML+=html}:selector==='[data-sr-document-image]'?image:selector==='.sr-document-zoom'?zoom:selector==='.sr-document-panel'?{requestFullscreen:async()=>fullscreen++}:null,addEventListener:(name,fn)=>listeners[name]=fn};
 const ctx={document:{querySelector:()=>root,body:{classList:{remove(){},toggle(){}}},addEventListener(){},activeElement:null},window:{scrollY:0,scrollTo(){},setTimeout(){}},localStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)},fetch:async(url,options={})=>{if(options.method&&options.method!=='GET')writes.push({url,options});return {ok:true,headers:{get:()=> 'application/json'},json:async()=>summary};},Intl,Date,FormData,CSS:{escape:v=>v},setTimeout};
 vm.createContext(ctx);
 for(const name of ['maintenance-name-matching.js','maintenance-billing.js','maintenance-three-panel.js','maintenance-report-grid.js','maintenance.js'])vm.runInContext(read(name),ctx);
 await ctx.window.maintenanceModule.open('reports');
 const click=async(action,extra={})=>{const button={dataset:{action,...extra},classList:{contains:()=>false}};button.closest=()=>button;await listeners.click({target:button});};
 const change=(selector,value)=>listeners.change({target:{value,matches:pattern=>pattern===selector,dataset:{}}});
 return {summary,root,ctx,click,change,writes,image,zoom,storage,listeners,fullscreen:()=>fullscreen};
}

test('standard view remains available; the optional three-panel view reuses records and controls without data writes',async()=>{
 const h=await harness(),before=JSON.stringify(h.summary);
 assert.match(h.root.innerHTML,/class="sr-report-list"/);assert.doesNotMatch(h.root.innerHTML,/class="sr-document-panel"/);
 await h.click('sr-view',{view:'three-panel'});
 assert.match(h.root.innerHTML,/sr-three-view/);assert.match(h.root.innerHTML,/Scrollable report list/);assert.match(h.root.innerHTML,/Original Report/);assert.match(h.root.innerHTML,/Images \(2\)/);assert.match(h.root.innerHTML,/Materials Used/);assert.match(h.root.innerHTML,/Filter<\/p>/);
 assert.match(h.root.innerHTML,/data-action="review-approve" data-id="r1"/);assert.match(h.root.innerHTML,/data-tab="Report Details"[^>]*>Details<\/button>/);assert.doesNotMatch(h.root.innerHTML,/data-tab="Images"/);
 await h.click('sr-document-in');assert.equal(h.image.style.width,'125%');assert.equal(h.zoom.textContent,'125%');
 await h.click('sr-document-next');assert.match(h.root.innerHTML,/service.png/);assert.match(h.root.innerHTML,/2 \/ 2/);
 await h.click('sr-document-fullscreen');assert.equal(h.fullscreen(),1);
 await h.click('open-report',{id:'r2'});assert.match(h.root.innerHTML,/data-sr-pdf-preview="pdf"/);assert.match(h.root.innerHTML,/Second report work/);assert.doesNotMatch(h.root.innerHTML,/Cleaned the first unit/);assert.doesNotMatch(h.root.innerHTML,/data-action="review-approve"/);
 await h.click('report-tab',{tab:'History'});assert.match(h.root.innerHTML,/No report activity recorded/);
 await h.click('sr-more');assert.match(h.root.innerHTML,/Re-Edit/);
 h.summary.viewerRole='mts';await h.ctx.window.maintenanceModule.refresh();assert.doesNotMatch(h.root.innerHTML,/Re-Edit/);h.summary.viewerRole='admin';
 await h.click('open-report',{id:'r3'});assert.match(h.root.innerHTML,/No original image or PDF/);
 await h.click('sr-view',{view:'standard'});assert.match(h.root.innerHTML,/class="sr-report-list"/);assert.doesNotMatch(h.root.innerHTML,/class="sr-detail"/);await h.click('open-report',{id:'r3'});assert.match(h.root.innerHTML,/data-tab="Images"/);
 assert.equal(h.writes.length,0);assert.equal(JSON.stringify(h.summary),before);
});

test('view preference survives a fresh module and status/sort filters use the same report selection',async()=>{
 const storage=new Map(),h=await harness(storage);
 await h.click('sr-view',{view:'three-panel'});assert.equal(storage.get('maintenance-service-report-view'),'three-panel');
 const reloaded=await harness(storage);assert.match(reloaded.root.innerHTML,/sr-three-view/);
 reloaded.change('[data-report-quick-status]','Approved');assert.match(reloaded.root.innerHTML,/data-sr-pdf-preview="pdf"/);assert.doesNotMatch(reloaded.root.innerHTML,/data-action="open-report" data-id="r1"/);
 await reloaded.click('sr-clear');reloaded.change('[data-report-sort]','oldest');assert.match(reloaded.root.innerHTML,/No original image or PDF/);
 await reloaded.click('sr-view',{view:'standard'});assert.equal(storage.get('maintenance-service-report-view'),'standard');assert.doesNotMatch((await harness(storage)).root.innerHTML,/sr-page sr-three-view/);
});

test('PDF preview reads the existing authenticated file route and releases the temporary URL',async()=>{
 let frame={dataset:{srPdfPreview:'pdf'}},removed=false;const requests=[],revoked=[];
 const ctx={window:{},AbortController,URL:{createObjectURL:()=> 'blob:preview',revokeObjectURL:url=>revoked.push(url)},fetch:async(url,options)=>{requests.push({url,options});return {ok:true,blob:async()=>({})};}};
 vm.createContext(ctx);vm.runInContext(read('maintenance-three-panel.js'),ctx);
 const root={querySelector:selector=>selector==='[data-sr-pdf-preview]'?frame:selector==='.sr-document-loading'?{remove:()=>removed=true}:null};
 ctx.window.maintenanceReportPanels.syncPdf(root,{reportDocumentZoom:125});await new Promise(resolve=>setImmediate(resolve));
 assert.equal(requests[0].url,'/api/maintenance/files/pdf');assert.equal(requests[0].options.credentials,'same-origin');assert.equal(frame.src,'blob:preview#zoom=125&navpanes=0');assert.equal(removed,true);
 frame=null;ctx.window.maintenanceReportPanels.syncPdf(root,{});assert.deepEqual(revoked,['blob:preview']);
});

test('numbered pagination navigates pages, disables unavailable arrows and retains page-size control',async()=>{
 const h=await harness();
 h.summary.reports=Array.from({length:25},(_,index)=>({...h.summary.reports[0],id:`report-${index}`,number:`REPORT-${index+1}`}));
 await h.click('sr-view',{view:'three-panel'});
 assert.match(h.root.innerHTML,/class="sr-pagination-count">1–10 of 25/);
 const arrow=action=>h.root.innerHTML.match(new RegExp(`<button[^>]*data-action="${action}"[^>]*>`))[0];
 assert.match(arrow('sr-page-prev'),/disabled/);assert.doesNotMatch(arrow('sr-page-next'),/disabled/);
 assert.match(h.root.innerHTML,/data-page="1" class="active"/);
 await h.click('sr-page',{page:'2'});assert.match(h.root.innerHTML,/11–20 of 25/);assert.match(h.root.innerHTML,/data-page="2" class="active"/);
 await h.click('sr-page-next');assert.match(h.root.innerHTML,/21–25 of 25/);assert.match(arrow('sr-page-next'),/disabled/);
 await h.click('sr-page-prev');assert.match(h.root.innerHTML,/11–20 of 25/);
 h.change('[data-report-page-size]','20');assert.match(h.root.innerHTML,/1–20 of 25/);
 const row=h.root.innerHTML.match(/<button class="sr-three-report selected[\s\S]*?<\/button>/)[0];
 const copy=row.match(/class="sr-three-report-copy">([\s\S]*?)<\/span>/)[1];
 assert.doesNotMatch(copy,/24 Dec 2026/);assert.match(row,/sr-three-report-meta">[\s\S]*Pending Review[\s\S]*sr-three-report-date">24 Dec 2026/);
 assert.equal(h.writes.length,0);
});

test('Grid View has 50 lazy thumbnail cards per page, guarded menus and return navigation to the same page',async()=>{
 const h=await harness();
 const source=h.summary.reports[0],statuses=['Pending Review','Approved','Submitted','Revision','Rejected'];
 h.summary.reports=Array.from({length:125},(_,index)=>({...source,id:`grid-${index}`,number:`GRID-${index+1}`,status:statuses[index%5],
  originalFileId:index===1?'pdf':index===2?'':'image',fileIds:index===1?['pdf']:index===2?[]:['image']}));
 const before=JSON.stringify(h.summary);
 h.change('[data-report-page-size]','20');
 await h.click('sr-view',{view:'grid'});
 assert.match(h.root.innerHTML,/sr-grid-view/);assert.match(h.root.innerHTML,/1–50 of 125/);
 assert.equal((h.root.innerHTML.match(/<article class="sr-grid-card/g)||[]).length,50);
 assert.match(h.root.innerHTML,/loading="lazy" decoding="async"/);assert.match(h.root.innerHTML,/PDF report/);assert.match(h.root.innerHTML,/sr-grid-document-placeholder/);
 assert.match(h.root.innerHTML,/sr-grid-card green/);assert.match(h.root.innerHTML,/sr-grid-card amber/);assert.match(h.root.innerHTML,/sr-grid-card blue/);assert.match(h.root.innerHTML,/sr-grid-card red/);assert.match(h.root.innerHTML,/sr-grid-card violet/);
 assert.match(h.root.innerHTML,/Hasan Khan/);assert.match(h.root.innerHTML,/Not linked/);
 await h.click('sr-grid-menu',{id:'grid-1'});assert.match(h.root.innerHTML,/Re-Edit/);assert.match(h.root.innerHTML,/data-kind="reports" data-id="grid-1"/);
 h.summary.viewerRole='mts';await h.ctx.window.maintenanceModule.refresh();assert.doesNotMatch(h.root.innerHTML,/Re-Edit/);assert.doesNotMatch(h.root.innerHTML,/data-action="edit-report" data-id="grid-1"/);assert.doesNotMatch(h.root.innerHTML,/data-kind="reports" data-id="grid-1"/);
 h.summary.viewerRole='admin';
 await h.click('sr-page',{page:'2'});assert.match(h.root.innerHTML,/51–100 of 125/);assert.equal((h.root.innerHTML.match(/<article class="sr-grid-card/g)||[]).length,50);
 await h.click('sr-grid-open',{id:'grid-50',reportIndex:'50'});assert.match(h.root.innerHTML,/sr-grid-layout has-detail/);assert.match(h.root.innerHTML,/class="sr-detail"/);assert.match(h.root.innerHTML,/GRID-51/);assert.match(h.root.innerHTML,/data-action="review-approve" data-id="grid-50"/);assert.match(h.root.innerHTML,/class="sr-grid-directory"/);
 assert.equal(h.storage.get('maintenance-service-report-view'),'grid');
 await h.click('close-report');assert.match(h.root.innerHTML,/51–100 of 125/);
 await h.click('sr-grid-open',{id:'grid-51',reportIndex:'51'});await h.click('close-report');assert.match(h.root.innerHTML,/51–100 of 125/);assert.doesNotMatch(h.root.innerHTML,/sr-grid-layout has-detail/);
 await h.click('sr-page-next');assert.match(h.root.innerHTML,/101–125 of 125/);assert.equal((h.root.innerHTML.match(/<article class="sr-grid-card/g)||[]).length,25);
 assert.match(h.root.innerHTML.match(/<button[^>]*data-action="sr-page-next"[^>]*>/)[0],/disabled/);
 const fallback={hidden:true},brokenImage={hidden:false,matches:selector=>selector==='[data-sr-grid-thumbnail]',parentElement:{querySelector:()=>fallback}};
 h.listeners.error({target:brokenImage});assert.equal(brokenImage.hidden,true);assert.equal(fallback.hidden,false);
 assert.equal(h.writes.length,0);assert.equal(JSON.stringify(h.summary),before);
 const reloaded=await harness(h.storage);assert.match(reloaded.root.innerHTML,/sr-grid-view/);
 await h.click('sr-view',{view:'three-panel'});assert.match(h.root.innerHTML,/sr-three-view/);assert.doesNotMatch(h.root.innerHTML,/class="sr-grid-directory"/);
 await h.click('sr-view',{view:'standard'});assert.match(h.root.innerHTML,/class="sr-report-list"/);assert.match(h.root.innerHTML,/>20<\/option>/);
});

test('Grid View keeps live search, status filtering, sorting and empty results connected',async()=>{
 const h=await harness();await h.click('sr-view',{view:'grid'});
 await h.click('sr-status',{status:'Approved'});assert.equal((h.root.innerHTML.match(/<article class="sr-grid-card/g)||[]).length,1);assert.match(h.root.innerHTML,/Service report REPORT-2/);
 await h.click('sr-clear');h.change('[data-report-sort]','oldest');assert(h.root.innerHTML.indexOf('Service report REPORT-3')<h.root.innerHTML.indexOf('Service report REPORT-1'));
 const search=value=>h.listeners.input({target:{dataset:{search:'reports'},value,matches:()=>false,closest:()=>null}});
 search('First Customer');assert.equal((h.root.innerHTML.match(/<article class="sr-grid-card/g)||[]).length,1);assert.match(h.root.innerHTML,/Service report REPORT-1/);
 search('No such report');assert.match(h.root.innerHTML,/No matching service reports/);assert.match(h.root.innerHTML,/0–0 of 0/);assert.equal(h.writes.length,0);
});


test('Grid thumbnails open a full image preview and close without changing report data',async()=>{
 const h=await harness(),before=JSON.stringify(h.summary);
 await h.click('sr-view',{view:'grid'});
 assert.match(h.root.innerHTML, /class="sr-grid-thumbnail" data-action="sr-preview" data-id="image"/);
 assert.match(h.root.innerHTML, /class="sr-grid-thumbnail" disabled aria-label="No report image available"/);
 assert.match(h.root.innerHTML, /title="Grid View" aria-label="Grid View"/);
 assert.doesNotMatch(h.root.innerHTML, /<span>Grid View<\/span>/);
 await h.click('sr-preview',{id:'image'});
 assert.match(h.root.innerHTML, /class="sr-preview sr-grid-preview" role="dialog" aria-modal="true"/);
 assert.match(h.root.innerHTML, /data-action="sr-preview-close" aria-label="Close image preview"/);
 assert.match(h.root.innerHTML, /alt="original.jpg"/);
 await h.click('sr-preview-close');
 assert.doesNotMatch(h.root.innerHTML, /class="sr-preview sr-grid-preview"/);
 assert.match(h.root.innerHTML, /sr-grid-view/);
 assert.equal(h.writes.length,0);assert.equal(JSON.stringify(h.summary),before);
});


test('Grid details stay beside cards and switch reports without leaving the grid or its page',async()=>{
 const h=await harness(),before=JSON.stringify(h.summary);
 await h.click('sr-view',{view:'grid'});
 assert.doesNotMatch(h.root.innerHTML,/sr-grid-layout has-detail/);
 await h.click('sr-grid-open',{id:'r1'});
 assert.match(h.root.innerHTML,/sr-grid-layout has-detail/);
 assert.match(h.root.innerHTML,/class="sr-grid-directory"/);
 assert.match(h.root.innerHTML,/data-action="review-approve" data-id="r1"/);
 await h.click('report-tab',{tab:'History'});assert.match(h.root.innerHTML,/Submitted first/);
 await h.click('sr-grid-open',{id:'r2'});
 assert.match(h.root.innerHTML,/Second report work/);
 assert.doesNotMatch(h.root.innerHTML,/data-action="review-approve"/);
 await h.click('sr-preview',{id:'image'});
 assert.equal((h.root.innerHTML.match(/role="dialog"/g)||[]).length,1);
 await h.click('sr-preview-close');
 await h.click('close-report');
 assert.doesNotMatch(h.root.innerHTML,/class="sr-detail"/);
 assert.match(h.root.innerHTML,/class="sr-grid-directory"/);
 assert.equal(h.storage.get('maintenance-service-report-view'),'grid');
 assert.equal(h.writes.length,0);assert.equal(JSON.stringify(h.summary),before);
});


test('Total Reports KPI clears filters and search in every view',async()=>{
 for(const view of ['standard','three-panel','grid']){
  const h=await harness();await h.click('sr-view',{view});
  assert.match(h.root.innerHTML,/<button class="sr-kpi blue" data-action="sr-clear" data-status="all"/);
  await h.click('sr-status',{status:'Approved'});
  h.listeners.input({target:{dataset:{search:'reports'},value:'No such report',matches:()=>false,closest:()=>null}});
  await h.click('sr-clear');
  assert.match(h.root.innerHTML,/REPORT-1/);assert.match(h.root.innerHTML,/REPORT-2/);assert.match(h.root.innerHTML,/REPORT-3/);
  assert.equal(h.writes.length,0);
 }
});


test('Grid is the first-use default, view icons are ordered Grid/Three/Current and all share compact KPIs',async()=>{
 const h=await harness(new Map());
 assert.match(h.root.innerHTML,/sr-grid-view/);
 const controls=h.root.innerHTML.match(/class="sr-view-switch"[\s\S]*?<\/div>/)[0];
 assert(controls.indexOf('data-view="grid"')<controls.indexOf('data-view="three-panel"'));
 assert(controls.indexOf('data-view="three-panel"')<controls.indexOf('data-view="standard"'));
 await h.click('sr-view',{view:'standard'});
 assert.match(h.root.innerHTML,/sr-kpis sr-compact-summary/);
 assert.doesNotMatch(h.root.innerHTML,/sr-mini-bars/);
 assert.match((await harness(h.storage)).root.innerHTML,/class="sr-report-list"/);
 assert.equal(h.writes.length,0);
});


test('Current View starts full-width and opens details only after a report is clicked',async()=>{
 const h=await harness();assert.match(h.root.innerHTML,/sr-standard-view/);assert.doesNotMatch(h.root.innerHTML,/class="sr-detail"/);
 await h.click('open-report',{id:'r1'});assert.match(h.root.innerHTML,/class="sr-detail"/);
 await h.click('close-report');assert.doesNotMatch(h.root.innerHTML,/class="sr-detail"/);
 await h.click('sr-status',{status:'Approved'});assert.doesNotMatch(h.root.innerHTML,/class="sr-detail"/);
 await h.click('sr-view',{view:'three-panel'});await h.click('sr-view',{view:'standard'});assert.doesNotMatch(h.root.innerHTML,/class="sr-detail"/);
 assert.equal(h.writes.length,0);
});


test('Report controls render immediately from loaded data without waiting for network requests',async()=>{
 const h=await harness(),requests=[];
 h.ctx.fetch=(url)=>{requests.push(url);return new Promise(()=>{});};
 let pending=h.click('sr-view',{view:'grid'});
 assert.match(h.root.innerHTML,/sr-grid-view/);await pending;
 pending=h.click('sr-grid-open',{id:'r1'});
 assert.match(h.root.innerHTML,/sr-grid-layout has-detail/);await pending;
 pending=h.click('report-tab',{tab:'History'});
 assert.match(h.root.innerHTML,/Submitted first/);await pending;
 pending=h.click('sr-grid-menu',{id:'r1'});
 assert.match(h.root.innerHTML,/sr-grid-action-menu/);await pending;
 pending=h.click('sr-view',{view:'three-panel'});
 assert.match(h.root.innerHTML,/sr-three-view/);await pending;
 pending=h.click('sr-document-in');assert.equal(h.zoom.textContent,'125%');await pending;
 pending=h.click('sr-status',{status:'Pending Review'});
 assert.match(h.root.innerHTML,/REPORT-1/);await pending;
 pending=h.click('sr-clear');assert.match(h.root.innerHTML,/REPORT-3/);await pending;
 pending=h.click('sr-view',{view:'standard'});
 assert.match(h.root.innerHTML,/sr-standard-view/);await pending;
 pending=h.click('open-report',{id:'r1'});
 assert.match(h.root.innerHTML,/class="sr-detail"/);await pending;
 assert.deepEqual(requests,[]);assert.equal(h.writes.length,0);
});

test('Indexed report lookups preserve linked fields and numeric sorting with a large register',async()=>{
 const h=await harness(),base=h.summary.reports[0];
 h.summary.technicians.push({id:'t2',name:'Other Engineer',active:true});
 h.summary.workOrders=[{id:'job-1',contractId:'contract-1',number:'WO-LINKED',serviceDate:'2026-12-24',technicianIds:['t2']}];
 h.summary.contracts=[{id:'contract-1',customerId:'customer-1',customerName:'Linked Customer',site:'Linked Site'}];
 h.summary.reports=Array.from({length:1200},(_,i)=>({...base,id:`large-${i}`,number:`REPORT-${i+1}`,workOrderId:'job-1',extracted:{...base.extracted,technicianName:'Other Engineer, Hasan Khan'}}));
 await h.click('sr-view',{view:'grid'});
 h.change('[data-report-sort]','number');
 assert.match(h.root.innerHTML,/1–50 of 1200/);
 assert.match(h.root.innerHTML,/Linked Customer/);assert.match(h.root.innerHTML,/Linked Site/);assert.match(h.root.innerHTML,/WO-LINKED/);
 assert(h.root.innerHTML.indexOf('Service report REPORT-2')<h.root.innerHTML.indexOf('Service report REPORT-9'));
 await h.click('sr-page-next');assert.match(h.root.innerHTML,/51–100 of 1200/);assert.match(h.root.innerHTML,/Service report REPORT-51/);
 assert.equal(h.writes.length,0);
});


test('Approve submits once without a drawer and updates only after server confirmation',async()=>{
 const h=await harness();h.summary.reports[2].status='Pending Review';await h.click('sr-view',{view:'grid'});await h.click('sr-status',{status:'Pending Review'});await h.click('sr-grid-open',{id:'r1'});
 const requests=[];let confirmApproval;
 h.ctx.fetch=(url,options={})=>{
  if(options.method==='POST'){
   requests.push({url,body:JSON.parse(options.body)});
   return new Promise(resolve=>{confirmApproval=()=>resolve({ok:true,headers:{get:()=> 'application/json'},json:async()=>({...h.summary.reports[0],status:'Approved',reviewedBy:'Admin',history:[{action:'Approved'}]})});});
  }
  return new Promise(()=>{});
 };
 const pending=h.click('review-approve',{id:'r1'});
 assert.equal(requests.length,1);assert.deepEqual(requests[0].body,{decision:'Approved',reason:''});
 assert.doesNotMatch(h.root.innerHTML,/Approve Service Report|maintReviewForm|Service report approved/);
 assert.equal(h.summary.reports[0].status,'Pending Review');
 await h.click('review-approve',{id:'r1'});assert.equal(requests.length,1);
 confirmApproval();await pending;
 assert.equal(h.summary.reports[0].status,'Approved');assert.match(h.root.innerHTML,/Service report approved/);
 assert.doesNotMatch(h.root.innerHTML,/data-action="review-approve"/);
 assert.doesNotMatch(h.root.innerHTML,/class="sr-detail"|sr-grid-layout has-detail/);
 assert.match(h.root.innerHTML,/REPORT-3/);
 assert.equal(h.summary.reports[2].status,'Pending Review');
 await h.click('review-approve',{id:'r1'});assert.equal(requests.length,1);
});

test('Failed direct approval keeps the report pending and permits retry',async()=>{
 const h=await harness();await h.click('open-report',{id:'r1'});
 h.ctx.fetch=async()=>({ok:false,status:403,json:async()=>({error:'Approval not permitted'})});
 await h.click('review-approve',{id:'r1'});
 assert.equal(h.summary.reports[0].status,'Pending Review');
 assert.match(h.root.innerHTML,/Approval not permitted/);assert.match(h.root.innerHTML,/data-action="review-approve"/);
 assert.match(h.root.innerHTML,/class="sr-detail"/);
 assert.doesNotMatch(h.root.innerHTML,/Service report approved|Approve Service Report/);
 await h.click('review-revision',{id:'r1'});assert.match(h.root.innerHTML,/Request Revision Service Report/);
 await h.click('close-drawer');await h.click('review-reject',{id:'r1'});assert.match(h.root.innerHTML,/Reject Service Report/);
});
test("office upload shows saved progress and opens the original beside flagged fields", async () => {
 const h = await harness();
 const image = h.summary.files[0];
 const submitted = {...h.summary.reports[0], id:"r-uploaded", number:"SR-REVIEW",
  extraction:{status:"pending"}, details:{}, extracted:{}};
 const confirmed = {...submitted, extracted:{technicianName:"Hasan Khan, Outside Engineer", unitNumber:"AHU-27"}, extraction:{status:"ready", confidence:{customerName:{level:"uncertain",blank:false}},
  suggestions:{customerName:[{value:"Cedar Villa"}]}}};
 let release, extractStarted;
 const waiting = new Promise(resolve => { extractStarted = resolve; });
 h.ctx.fetch = async (url) => {
  const json = value => ({ok:true,headers:{get:()=> "application/json"},json:async()=>value});
  if (url.includes("extract=deferred")) return json({report:submitted, file:image});
  if (url.endsWith("/r-uploaded/extract")) {
   return new Promise(resolve => { release = () => resolve(json(confirmed)); extractStarted(); });
  }
  return json(h.summary);
 };
 await h.click("upload-report");
 const pending = h.listeners.change({target:{files:[new Blob(["test"], {type:"image/jpeg"})], dataset:{},
  matches:selector=>selector==="[data-report-upload]"}});
 await waiting;
 assert.match(h.root.innerHTML,/Original saved. Reading handwriting/);
 release();
 await pending;
 assert.match(h.root.innerHTML,/sr-extraction-drawer/);
 assert.match(h.root.innerHTML,/Original uploaded service report/);
 assert.match(h.root.innerHTML,/Uncertain · check original/);
 assert.match(h.root.innerHTML,/Possible matches: Cedar Villa/);
 assert.match(h.root.innerHTML,/name="extracted_customerName" value=""/);
 assert.doesNotMatch(h.root.innerHTML,/name="extracted_unitNumber"/);
 assert.match(h.root.innerHTML,/class="maint-report-tech-tag" title="Registered technician">Hasan Khan/);
 assert.match(h.root.innerHTML,/class="maint-report-tech-tag is-external" title="Outside technician">Outside Engineer/);
});


test("existing reports match customer and technician names when opened and flag unmatched names",async()=>{
 const h=await harness(),item=h.summary.reports[0];
 h.summary.customers=[{id:"customer",name:"Citymax"}];
 item.extracted.customerName="Citymx Hotel Sharjah";
 item.extracted.technicianName="Mr. Hasan Ali Khan, Outside Engineer";
 const before=JSON.stringify(item);
 await h.click('edit-report',{id:'r1'});
 assert.match(h.root.innerHTML,/value="Citymax" class=""/);
 assert.match(h.root.innerHTML,/Registered technician">Hasan Khan/);
 assert.match(h.root.innerHTML,/Outside technician">Outside Engineer/);
 assert.equal(JSON.stringify(item),before);
 await h.click('close-drawer');
 item.extracted.customerName="Unknown new customer";
 await h.click('edit-report',{id:'r1'});
 assert.match(h.root.innerHTML,/value="Unknown new customer" class="is-unmatched"/);
 assert.equal(h.writes.length,0);
});

test("blank work notes can be reread without reopening the full extraction workflow",async()=>{
 const h=await harness(),item=h.summary.reports[0];
 item.type="Handwritten Upload";
 item.extracted={...item.extracted,workCarriedOut:""};
 item.details={...item.details,workCarriedOut:""};
 item.extraction={status:"reviewed",corrections:[]};
 await h.click('open-report',{id:item.id});
 assert.match(h.root.innerHTML,/Read work notes/);
 const urls=[];
 h.ctx.fetch=async url=>{
  urls.push(url);
  return {ok:true,headers:{get:()=>"application/json"},json:async()=>({...item,
   extracted:{...item.extracted,workCarriedOut:"Replaced the compressor."},
   details:{...item.details,workCarriedOut:"Replaced the compressor."},
   extraction:{status:"ready",confidence:{workCarriedOut:{level:"uncertain",blank:false}}}})};
 };
 await h.click('sr-run-extraction',{id:item.id,field:'workCarriedOut'});
 assert.equal(urls[0],`/api/maintenance/reports/${item.id}/extract?field=workCarriedOut`);
 assert.match(h.root.innerHTML,/Replaced the compressor/);
 assert.match(h.root.innerHTML,/Uncertain · check original/);
});
