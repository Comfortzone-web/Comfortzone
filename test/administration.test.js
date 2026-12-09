const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path');
const {createAdministration,expiry,dateOnly,validDate}=require('../administration');
const {blank,createAdministrationStore}=require('../administration-store');
const {passportHolderName,normalizeIdentityReading,employeeDocumentName}=require('../administration-identity');
const admin={id:'admin-a',name:'Test Admin',role:'Admin'};
function fixture(options={}){let state=blank(),queue=Promise.resolve();const files=new Map();const store={read:async()=>structuredClone(state),mutate:change=>{const run=queue.then(async()=>{const draft=structuredClone(state),result=await change(draft);draft.revision++;state=draft;return structuredClone(result);});queue=run.catch(()=>{});return run;}};const settings={company:{name:'Synthetic Company'},users:[admin,{id:'admin-b',name:'Second Admin',role:'Admin'},{id:'staff',role:'Staff'}]};const api=createAdministration({store,readSettings:async()=>settings,readJson:async req=>req.body,collect:async req=>req.body,parseMultipart:body=>body,saveFile:async(n,b)=>files.set(n,b),readFile:async n=>files.get(n),deleteFile:async n=>{if(options.failDeletes?.())throw Error('Synthetic storage failure');files.delete(n);},send:(res,status,body)=>{res.status=status;res.body=structuredClone(body);},extract:async()=>({extracted:{name:'Verified synthetic document'}}),extractEmployeeIdentity:async()=>({documents:[{type:'Passport',reference:'SYNTHETIC-EXTRACTED',name:'Synthetic Holder'}]})});
const request=async(method,url,body={},user=admin)=>{const req={method,body,headers:{}},res={setHeader(){},writeHead(status,headers){this.status=status;this.headers=headers;},end(bytes){this.bytes=bytes;}};await api.route(req,res,new URL('https://erp.example/api/administration/'+url),user);return res;};const ok=async(...args)=>{const r=await request(...args);assert.equal(r.status,200,JSON.stringify(r.body));return r.body;};return {api,store,request,ok,files};}
test('passport holder names use labeled given names before surname without guessing unlabeled names',()=>{
 const source={type:'Passport',name:'FAMILY GIVEN MIDDLE',givenName:'  GIVEN   MIDDLE ',surname:'FAMILY',reference:'000123'};
 const normalized=normalizeIdentityReading(source);assert.equal(normalized.name,'GIVEN MIDDLE FAMILY');assert.equal(normalized.reference,'000123');assert.equal(source.name,'FAMILY GIVEN MIDDLE');
 assert.equal(passportHolderName({givenName:'GIVEN',surname:'FAMILY SECOND'}),'GIVEN FAMILY SECOND');
 assert.equal(passportHolderName({givenName:'GIVEN MIDDLE'}),'GIVEN MIDDLE');assert.equal(passportHolderName({surname:'FAMILY'}),'FAMILY');
 assert.equal(passportHolderName({name:'UNLABELED NAME'}),'UNLABELED NAME');assert.equal(passportHolderName({}),'');
 const visa={type:'Visa',name:'PRINTED ORDER',givenName:'OTHER',surname:'ORDER'};assert.deepEqual(normalizeIdentityReading(visa),visa);
});
test('employee identity document names omit only the matching type prefix',()=>{
 for(const type of ['Emirates ID','Passport','Visa'])for(const separator of [' \u00b7 ', ' - ', ': '])assert.equal(employeeDocumentName({type,relatedType:'employees',name:type+separator+'Synthetic Person'}),'Synthetic Person');
 assert.equal(employeeDocumentName({type:'Passport',relatedType:'employees',name:'Passport Services Person'}),'Passport Services Person');
 assert.equal(employeeDocumentName({type:'Passport',relatedType:'general',name:'Passport \u00b7 Manual title'}),'Passport \u00b7 Manual title');
 assert.equal(employeeDocumentName({type:'Medical Insurance',relatedType:'employees',name:'Medical Insurance \u00b7 Plan'}),'Medical Insurance \u00b7 Plan');
});
test('legacy employee identity names display without prefixes and save cleanly without changing history',async()=>{
 const f=fixture(),employee=(await f.ok('POST','employees',{name:'Synthetic Holder',companyId:'company',initialDocuments:[{type:'Passport',reference:'NAME-TEST',attachmentIds:[]}]})).record;
 const doc=(await f.ok('GET','employees/'+employee.id)).documents[0];assert.equal(doc.name,'Synthetic Holder');
 await f.store.mutate(s=>{const saved=s.documents.find(d=>d.id===doc.id);saved.name='Passport \u00b7 Synthetic Holder';saved.versions=[{name:'Passport \u00b7 Earlier name',versionId:'earlier'}];});
 assert.equal((await f.ok('GET','documents/'+doc.id)).record.name,'Synthetic Holder');assert.equal((await f.ok('GET','documents?relatedId='+employee.id)).records[0].name,'Synthetic Holder');assert.equal((await f.ok('GET','employees/'+employee.id)).documents[0].name,'Synthetic Holder');
 assert.equal((await f.store.read()).documents[0].name,'Passport \u00b7 Synthetic Holder');
 const updated=(await f.ok('PUT','documents/'+doc.id,{remarks:'Reviewed'})).record;assert.equal(updated.name,'Synthetic Holder');assert.equal(updated.versions[0].name,'Passport \u00b7 Earlier name');
});
test('employer company matching tolerates abbreviations and minor OCR errors but rejects unknown or ambiguous employers',()=>{
 const {matchCompany}=require('../public/administration-company-matching');const companies=[{id:'north',name:'North Breeze AC Devices Tr. LLC'},{id:'mahira',name:'Al Mahira Technical Services'}];
 for(const name of ['North Breeze A/C Devices Tr Llc','North Breze A/C Devics Trading LLC','AC Devices North Breeze Trading LLC'])assert.equal(matchCompany(name,companies).company?.id,'north');
 assert.equal(matchCompany('Al Mahera Technical Services LLC',companies).company?.id,'mahira');
 const tenant='CITY WAY AIR CONDITIONING SYSTEMS INSTALLATION CONTRACTING L L C S.P';assert.equal(matchCompany(tenant,[{id:'city',name:'City way Airconditioning LLC'}]).company?.id,'city');assert.equal(matchCompany(tenant,[{id:'city',name:'City way Airconditioning LLC'},{id:'other-city',name:'City Way Technical Services LLC'}]).status,'ambiguous');
 for(const name of ['', 'Different Refrigeration LLC','Technical Services LLC','Government Identity Authority'])assert.equal(matchCompany(name,companies).company,null);
 const ambiguous=matchCompany('North Breeze AC Devices Trading LLC',[...companies,{id:'another',name:'North Breeze AC Devices Tr Ltd'}]);assert.equal(ambiguous.status,'ambiguous');assert.equal(ambiguous.company,null);
 assert.equal(matchCompany('North Breeze AC Devices Tr LLC',[{...companies[0],status:'Inactive'}]).company,null);
});
test('Emirates ID back-side employer and occupation metadata are retained with the front-side identity',async()=>{
 const normalized=normalizeIdentityReading({type:'Emirates ID',name:'Synthetic Holder',reference:'EID-SYNTHETIC',gender:'M',employerName:'North Breeze A/C Devices Tr Llc',issuePlace:'Sharjah',occupation:'Light Vehicle Driver'});assert.equal(normalized.gender,'Male');assert.equal(normalized.companyName,normalized.employerName);assert.equal(normalized.reference,'EID-SYNTHETIC');
 const f=fixture(),employee=(await f.ok('POST','employees',{name:normalized.name,companyId:'company',initialDocuments:[{type:normalized.type,reference:normalized.reference,details:{holderName:normalized.name,employerName:normalized.employerName,companyName:normalized.companyName,occupation:normalized.occupation,issuePlace:normalized.issuePlace},attachmentIds:[]}]})).record;
 const doc=(await f.ok('GET','employees/'+employee.id)).documents[0];assert.equal(doc.details.employerName,normalized.employerName);assert.equal(doc.details.occupation,'Light Vehicle Driver');assert.equal(doc.details.issuePlace,'Sharjah');
});
test('Dubai expiry boundaries, no expiry, missing dates and invalid input',()=>{
 for(const [date,status]of [['2026-12-04','Expired'],['2026-12-05','Urgent'],['2026-12-12','Urgent'],['2026-12-13','Upcoming'],['2027-01-04','Upcoming'],['2027-01-05','Attention'],['2027-02-03','Attention'],['2027-02-04','Valid']])assert.equal(expiry({expiryDate:date},'2026-12-05').status,status);
 assert.equal(dateOnly(new Date('2026-12-04T21:00:00Z')),'2026-12-05');assert.equal(expiry({noExpiry:true}).status,'No Expiry');assert.equal(expiry({}).status,'Missing Expiry');assert.equal(validDate('2026-02-30'),false);assert.equal(validDate('2026-99-40'),false);
});
test('all administration routes and files require Admin access',async()=>{const f=fixture();for(const role of ['Staff','MTS','PO'])for(const [method,url]of [['GET','bootstrap'],['GET','files/sensitive'],['POST','employees'],['GET','dashboard'],['PUT','config'],['POST','reminders']])assert.equal((await f.request(method,url,{}, {id:'other',role})).status,403);assert.equal((await f.request('GET','bootstrap',{},null)).status,401);});
test('company identities, employee numbers, validation, duplicate prevention and conflict protection',async()=>{
 const f=fixture(),boot=await f.ok('GET','bootstrap');assert.equal(boot.companies[0].id,'company');assert.equal((await f.store.read()).companies.length,0);
 const body={name:'Synthetic Employee',companyId:'company',employeeNo:'LEGACY-9',status:'Active',requestId:'retry-id'};const a=(await f.ok('POST','employees',body)).record,b=(await f.ok('POST','employees',body)).record;assert.equal(a.id,b.id);assert.equal((await f.store.read()).employees.length,1);
 assert.equal((await f.request('POST','employees',{...body,requestId:'different'})).status,409);
 const generated=(await f.ok('POST','employees',{name:'Automatic',companyId:'company'})).record;assert.equal(generated.employeeNo,'EMP-0001');
 assert.equal((await f.request('PUT','employees/'+a.id,{...body,updatedAt:'stale'})).status,409);
 assert.equal((await f.request('POST','employees',{name:'Bad',companyId:'missing'})).status,400);assert.equal((await f.request('POST','employees',{name:'Bad',companyId:'company',birthDate:'2026-99-40'})).status,400);
});
test('trade licenses use the selected company name and company documents keep related company aligned',async()=>{
 const f=fixture(),other=(await f.ok('POST','companies',{name:'Second Synthetic LLC'})).record;
 const license=(await f.ok('POST','documents',{type:'Trade License',companyId:'company',reference:'LICENSE-001',attachmentIds:[]})).record;
 assert.equal(license.name,'Synthetic Company');assert.equal(license.relatedType,'companies');assert.equal(license.relatedId,'company');
 const moved=(await f.ok('PUT','documents/'+license.id,{companyId:other.id,relatedId:'company',name:'Trade License'})).record;assert.equal(moved.name,other.name);assert.equal(moved.relatedId,other.id);assert.equal(moved.reference,'LICENSE-001');
 const policy=(await f.ok('POST','documents',{name:'Policy name',type:'Company Insurance',companyId:other.id,relatedType:'companies',relatedId:'company',attachmentIds:[]})).record;assert.equal(policy.name,'Policy name');assert.equal(policy.relatedId,other.id);
 const employee=(await f.ok('POST','employees',{name:'Linked employee',companyId:other.id})).record;
 const passport=(await f.ok('POST','documents',{name:'Linked employee',type:'Passport',companyId:other.id,relatedType:'employees',relatedId:employee.id,attachmentIds:[]})).record;assert.equal(passport.relatedType,'employees');assert.equal(passport.relatedId,employee.id);
});
test('documents have one authoritative record; renewals preserve attachments and reference history',async()=>{
 const f=fixture(),e=(await f.ok('POST','employees',{name:'Synthetic Employee',companyId:'company'})).record;
 const upload=await f.ok('POST','files',[{filename:'fixture.pdf',body:Buffer.from('%PDF-synthetic'),mimeType:'application/pdf'}]);const file=upload.files[0];assert.equal(file.storedName,undefined);
 assert.equal((await f.ok('POST','files/'+file.id+'/extract')).extracted.name,'Verified synthetic document');
 const document=(await f.ok('POST','documents',{name:'Synthetic ID',type:'Emirates ID',reference:'SYNTH-0001',companyId:'company',relatedType:'employees',relatedId:e.id,issueDate:'2025-01-01',expiryDate:'2026-01-01',attachmentIds:[file.id]})).record;
 assert.equal((await f.ok('GET','employees/'+e.id)).documents.length,1);assert.equal((await f.ok('GET','documents')).total,1);
 assert.equal((await f.request('PUT','documents/'+document.id,{attachmentIds:[]})).status,400);
 const replacement=(await f.ok('POST','files',[{filename:'renewed.pdf',body:Buffer.from('%PDF-renewed')}])).files[0];
 const renewed=(await f.ok('POST','documents/'+document.id+'/renew',{issueDate:'2026-12-01',expiryDate:'2028-12-01',reference:'SYNTH-0002',attachmentIds:[replacement.id],updatedAt:document.updatedAt})).record;
 assert.equal(renewed.id,document.id);assert.equal(renewed.versions[0].reference,'SYNTH-0001');assert.equal(renewed.versions[0].attachmentIds[0],file.id);assert.equal((await f.ok('GET','documents')).total,1);
 const download=await f.request('GET','files/'+file.id+'?download=1');assert.equal(download.status,200);assert.match(download.headers['Content-Disposition'],/attachment/);
 assert.equal((await f.request('POST','files',[{filename:'payload.svg',body:Buffer.from('<svg>')}])).status,400);assert.equal((await f.request('POST','files',[{filename:'spoof.pdf',body:Buffer.from('<html>')}])).status,400);
});
test('related record/company integrity and rental cheques remain an independent details register',async()=>{
 const f=fixture(),other=(await f.ok('POST','companies',{name:'Other Synthetic Company'})).record;
 const agreement=(await f.ok('POST','agreements',{name:'Synthetic Warehouse',companyId:'company',status:'Active',annualRent:12000})).record;
 assert.equal((await f.request('POST','documents',{name:'Wrong Company',companyId:other.id,relatedType:'agreements',relatedId:agreement.id})).status,400);
 const body={agreementId:agreement.id,companyId:'company',chequeNo:'000099',chequeDate:'2027-01-01',amount:3000,bank:'Synthetic Bank',beneficiary:'Synthetic Landlord'};
 const cheque=(await f.ok('POST','cheques',body)).record;assert.equal(cheque.status,undefined);assert.equal((await f.ok('GET','agreements/'+agreement.id)).cheques.length,1);assert.equal((await f.request('POST','cheques',body)).status,409);
 await f.ok('DELETE','cheques/'+cheque.id);assert.equal((await f.ok('GET','cheques')).total,0);await f.ok('POST','cheques/'+cheque.id+'/restore');assert.equal((await f.ok('GET','cheques')).total,1);
});
test('reminders target selected Admins, deduplicate, stop after renewal and inactive parent',async()=>{
 const f=fixture(),employee=(await f.ok('POST','employees',{name:'Synthetic Person',companyId:'company',status:'Active'})).record;
 const doc=(await f.ok('POST','documents',{name:'Due document',type:'Passport',reference:'TEST',companyId:'company',relatedType:'employees',relatedId:employee.id,expiryDate:dateOnly(),attachmentIds:[]})).record;
 await f.ok('PUT','config',{recipients:['admin-a','staff'],days:[0],overdueDays:7});assert.equal((await f.api.reminders()).created,1);assert.equal((await f.api.reminders()).created,0);let boot=await f.ok('GET','bootstrap');assert.equal(boot.notifications.length,1);assert.deepEqual(boot.config.recipients,['admin-a']);
 await f.store.mutate(s=>{s.documents.find(d=>d.id===doc.id).continueTracking=true;s.employees.find(e=>e.id===employee.id).continueTracking=true;});
 await f.ok('PUT','employees/'+employee.id,{status:'Inactive'});assert.equal((await f.ok('GET','dashboard')).documents.length,0);assert.equal((await f.ok('GET','bootstrap')).notifications.length,0);assert.equal((await f.api.reminders()).created,0);assert.equal((await f.ok('GET','documents?relatedId='+employee.id)).total,1);
 await f.ok('PUT','employees/'+employee.id,{status:'Active'});await f.ok('DELETE','documents/'+doc.id);assert.equal((await f.ok('GET','documents?archive=true')).total,1);assert.equal((await f.ok('GET','bootstrap')).notifications.length,0);
});
test('ended agreements stop reminders even with legacy tracking overrides; reactivation restores tracking',async()=>{
 const f=fixture(),agreement=(await f.ok('POST','agreements',{name:'Legacy tracking',companyId:'company',status:'Active',expiryDate:dateOnly()})).record;
 await f.ok('PUT','config',{recipients:['admin-a'],days:[0]});assert.equal((await f.api.reminders()).created,1);
 await f.store.mutate(s=>{s.agreements.find(a=>a.id===agreement.id).continueTracking=true;s.documents.find(d=>d.relatedId===agreement.id).continueTracking=true;});
 await f.ok('PUT','agreements/'+agreement.id,{status:'Ended',continueTracking:true});assert.equal((await f.api.reminders()).created,0);assert.equal((await f.ok('GET','bootstrap')).notifications.length,0);assert.equal((await f.ok('GET','dashboard')).documents.length,0);
 await f.ok('PUT','agreements/'+agreement.id,{status:'Active'});assert.equal((await f.ok('GET','dashboard')).documents.length,1);assert.equal((await f.api.reminders()).created,1);
});

test('entering an expiry date updates legacy No Expiry documents without a checkbox',async()=>{
 const f=fixture(),document=(await f.ok('POST','documents',{name:'Legacy certificate',type:'Custom Document',companyId:'company',relatedType:'general',noExpiry:true,attachmentIds:[]})).record;
 await f.ok('PUT','documents/'+document.id,{remarks:'Preserve legacy designation'});assert.equal((await f.ok('GET','documents/'+document.id)).record.noExpiry,true);
 const updated=(await f.ok('PUT','documents/'+document.id,{expiryDate:dateOnly(),continueTracking:true})).record;assert.equal(updated.noExpiry,false);assert.equal(updated.expiryDate,dateOnly());assert.equal(updated.continueTracking,undefined);
 await f.ok('PUT','config',{recipients:['admin-a'],days:[0]});assert.equal((await f.api.reminders()).created,1);
 await f.ok('PUT','documents/'+document.id,{expiryDate:''});assert.equal((await f.api.reminders()).created,0);assert.equal((await f.ok('GET','bootstrap')).notifications.length,0);
});

test('local Administration storage serializes concurrent writers and survives reopening',async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cz-administration-'));try{const a=createAdministrationStore({dataDir:dir}),b=createAdministrationStore({dataDir:dir});await Promise.all(Array.from({length:16},(_,i)=>(i%2?a:b).mutate(s=>{s.employees.push({id:String(i)});})));const reopened=await createAdministrationStore({dataDir:dir}).read();assert.equal(reopened.employees.length,16);assert.equal(reopened.revision,16);}finally{fs.rmSync(dir,{recursive:true,force:true});}});
test('agreement dates appear once in central documents and renewal updates the original agreement',async()=>{
 const f=fixture(),agreement=(await f.ok('POST','agreements',{name:'Synthetic tenancy',companyId:'company',startDate:'2026-01-01',expiryDate:'2026-12-31',status:'Active'})).record;
 const docs=(await f.ok('GET','dashboard')).documents;assert.equal(docs.length,1);assert.equal(docs[0].relatedId,agreement.id);
 assert.equal((await f.request('POST','documents',{name:'Duplicate rental agreement',type:'Rental Agreement',companyId:'company',relatedType:'agreements',relatedId:agreement.id,attachmentIds:[]})).status,409);
 const file=(await f.ok('POST','files',[{filename:'new.pdf',body:Buffer.from('%PDF-synthetic')}])).files[0];await f.ok('POST','documents/'+docs[0].id+'/renew',{expiryDate:'2028-01-01',issueDate:'2027-01-01',attachmentIds:[file.id]});
 assert.equal((await f.ok('GET','agreements/'+agreement.id)).record.expiryDate,'2028-01-01');assert.equal((await f.ok('GET','documents')).total,1);
});
test('agreement contract uploads share one document and preserve replaced files in history',async()=>{
 const f=fixture(),first=(await f.ok('POST','files',[{filename:'contract.pdf',body:Buffer.from('%PDF-contract')}])).files[0];
 const agreement=(await f.ok('POST','agreements',{name:'Contract upload',companyId:'company',expiryDate:'2028-01-01',contractAttachmentIds:[first.id]})).record;
 let documents=(await f.ok('GET','agreements/'+agreement.id)).documents;assert.equal(documents.length,1);const docId=documents[0].id;assert.deepEqual(documents[0].attachmentIds,[first.id]);assert.equal((await f.ok('GET','documents/'+docId)).record.versions.length,0);
 const second=(await f.ok('POST','files',[{filename:'updated.pdf',body:Buffer.from('%PDF-updated')}])).files[0];await f.ok('PUT','agreements/'+agreement.id,{contractAttachmentIds:[second.id],landlord:'Updated owner'});
 const doc=(await f.ok('GET','documents/'+docId)).record;assert.deepEqual(doc.attachmentIds,[second.id]);assert.deepEqual(doc.versions[0].attachmentIds,[first.id]);assert.equal((await f.ok('GET','documents?relatedId='+agreement.id)).total,1);
 await f.ok('PUT','agreements/'+agreement.id,{remarks:'Metadata only'});assert.deepEqual((await f.ok('GET','documents/'+docId)).record.attachmentIds,[second.id]);
 assert.equal((await f.request('PUT','agreements/'+agreement.id,{name:'Must not save',contractAttachmentIds:['missing']})).status,400);assert.equal((await f.ok('GET','agreements/'+agreement.id)).record.name,'Contract upload');
});
test('vehicle operational status and services respect company filtering; sensitive files cannot become public logos',async()=>{
 const f=fixture(),vehicle=(await f.ok('POST','vehicles',{plateNo:'T01',companyId:'company',status:'In Service'})).record;
 const service=(await f.ok('POST','services',{vehicleId:vehicle.id,type:'Oil change',serviceDate:'2026-12-01',cost:100})).record;assert.equal(service.companyId,'company');assert.equal((await f.ok('GET','services?companyId=other')).total,0);
 assert.equal((await f.request('POST','vehicles',{plateNo:'T02',companyId:'company',status:'Unknown'})).status,400);
 const file=(await f.ok('POST','files',[{filename:'sensitive.pdf',body:Buffer.from('%PDF-synthetic')}])).files[0];assert.equal((await f.request('PUT','companies/company',{name:'Synthetic Company',logoId:file.id})).status,400);
});
test('authorized bulk download returns one ZIP, validates records, and records access without identity values',async()=>{
 const f=fixture(),file=(await f.ok('POST','files',[{filename:'fixture.pdf',body:Buffer.from('%PDF-synthetic')}])).files[0];const doc=(await f.ok('POST','documents',{name:'Synthetic',type:'Custom Document',companyId:'company',relatedType:'general',reference:'PRIVATE-IDENTIFIER',attachmentIds:[file.id]})).record;
 const response=await f.request('POST','bulk-download',{ids:[doc.id]});assert.equal(response.headers['Content-Type'],'application/zip');assert.equal(response.bytes.readUInt32LE(0),0x04034b50);assert.ok(response.bytes.includes(Buffer.from('%PDF-synthetic')));assert.equal((await f.request('POST','bulk-download',{ids:['missing']})).status,404);
 await f.ok('GET','documents/'+doc.id);const audit=await f.ok('GET','audit');assert.ok(audit.records.some(r=>r.action==='Viewed'&&r.recordId===doc.id));assert.equal(JSON.stringify(audit).includes('PRIVATE-IDENTIFIER'),false);
});
test('cloud storage fails closed when its service key or migration is missing',async()=>{const missing=createAdministrationStore({dataDir:'unused',remote:true});await assert.rejects(()=>missing.read(),/storage needs/);const forbidden=createAdministrationStore({dataDir:'unused',remote:true,client:{from(){return{select(){return{eq(){return{maybeSingle:async()=>({error:{message:'denied'}})}}}}}}}});await assert.rejects(()=>forbidden.read(),/database is unavailable/);});
test('initial employee identity document is saved atomically; identity conflicts leave no duplicate profile',async()=>{
 const f=fixture(),body={name:'Synthetic Employee',companyId:'company',nationality:'Synthetic',initialDocument:{type:'Emirates ID',reference:'SYNTH-IDENTITY',expiryDate:'2028-01-01',attachmentIds:[]}};
 const employee=(await f.ok('POST','employees',body)).record;assert.equal((await f.ok('GET','employees/'+employee.id)).documents.length,1);assert.equal((await f.request('POST','employees',{...body,name:'Accidental duplicate'})).status,409);assert.equal((await f.ok('GET','employees')).total,1);
});
test('all three employee documents are stored once in the shared library, with a combined attachment reused',async()=>{
 const f=fixture(),file=(await f.ok('POST','files',[{filename:'combined.pdf',body:Buffer.from('%PDF-synthetic-combined')}])).files[0];
 const initialDocuments=['Emirates ID','Passport','Visa'].map((type,i)=>({type,reference:'MULTI-'+i,issueDate:'2026-01-01',expiryDate:'2028-01-01',attachmentIds:[file.id],details:{holderName:'Synthetic Person',country:i===1?'Synthetic':''}}));
 const employee=(await f.ok('POST','employees',{name:'Synthetic Person',companyId:'company',initialDocuments,requestId:'multi-retry'})).record;
 const linked=(await f.ok('GET','employees/'+employee.id)).documents;assert.equal(linked.length,3);assert.ok(linked.every(doc=>doc.name==='Synthetic Person'));assert.deepEqual(linked.map(d=>d.type).sort(),['Emirates ID','Passport','Visa'].sort());
 const library=await f.ok('GET','documents?relatedType=employees&relatedId='+employee.id);assert.equal(library.total,3);for(const doc of linked)assert.deepEqual(doc.attachmentIds,[file.id]);assert.equal((await f.store.read()).files.length,1);
 const retried=await f.ok('POST','employees',{name:'Synthetic Person',companyId:'company',initialDocuments,requestId:'multi-retry'});assert.equal(retried.record.id,employee.id);assert.equal((await f.ok('GET','documents')).total,3);
});
test('invalid or duplicate documents roll back the complete employee/document transaction',async()=>{
 const f=fixture(),body={name:'Atomic Employee',companyId:'company',initialDocuments:[{type:'Emirates ID',reference:'VALID',attachmentIds:[]},{type:'Passport',reference:'INVALID',attachmentIds:['missing-file']}]};
 assert.equal((await f.request('POST','employees',body)).status,400);assert.equal((await f.ok('GET','employees')).total,0);assert.equal((await f.ok('GET','documents')).total,0);
 assert.equal((await f.request('POST','employees',{...body,initialDocuments:[{type:'Visa'},{type:'Visa'}]})).status,400);assert.equal((await f.ok('GET','employees')).total,0);
 assert.equal((await f.request('POST','employees',{...body,initialDocuments:{type:'Passport'}})).status,400);
});

test('employee identity extraction uses the multi-document reader while ordinary extraction stays compatible',async()=>{const f=fixture(),file=(await f.ok('POST','files',[{filename:'identity.pdf',body:Buffer.from('%PDF-synthetic')}])).files[0];const read=await f.ok('POST','files/'+file.id+'/extract',{mode:'employee-identity'});assert.equal(read.documents[0].type,'Passport');assert.equal(read.documents[0].reference,'SYNTHETIC-EXTRACTED');assert.equal((await f.ok('POST','files/'+file.id+'/extract',{})).extracted.name,'Verified synthetic document');});

test('permanent deletion requires Admin access, explicit confirmation and a current deletion preview',async()=>{
 const f=fixture(),employee=(await f.ok('POST','employees',{name:'Delete Test',companyId:'company'})).record;
 for(const role of ['Staff','MTS'])for(const [method,url]of [['GET','employees/'+employee.id+'/delete-preview'],['DELETE','employees/'+employee.id+'/permanent'],['POST','file-cleanup']])assert.equal((await f.request(method,url,{confirmed:true},{id:'other',role})).status,403);
 const preview=await f.ok('GET','employees/'+employee.id+'/delete-preview');assert.equal((await f.request('DELETE','employees/'+employee.id+'/permanent',{})).status,400);
 await f.ok('POST','documents',{name:'Added after preview',type:'Custom Document',companyId:'company',relatedType:'employees',relatedId:employee.id,attachmentIds:[]});
 assert.equal((await f.request('DELETE','employees/'+employee.id+'/permanent',{confirmed:true,fingerprint:preview.fingerprint})).status,409);assert.equal((await f.ok('GET','employees')).total,1);
 assert.equal((await f.request('GET','companies/company/delete-preview')).status,400);
});

test('document permanent deletion removes current and historical files and cannot be restored',async()=>{
 const f=fixture(),oldFile=(await f.ok('POST','files',[{filename:'old.pdf',body:Buffer.from('%PDF-old')}])).files[0],newFile=(await f.ok('POST','files',[{filename:'new.pdf',body:Buffer.from('%PDF-new')}])).files[0];
 const document=(await f.ok('POST','documents',{name:'Private Delete Fixture',type:'Custom Document',companyId:'company',relatedType:'general',reference:'SECRET-REFERENCE',attachmentIds:[oldFile.id]})).record;
 await f.ok('POST','documents/'+document.id+'/renew',{reference:'NEW-SECRET',attachmentIds:[newFile.id]});await f.ok('DELETE','documents/'+document.id);
 const preview=await f.ok('GET','documents/'+document.id+'/delete-preview');assert.equal(preview.versionCount,1);assert.equal(preview.fileCount,2);
 const body={confirmed:true,fingerprint:preview.fingerprint},deleted=await f.ok('DELETE','documents/'+document.id+'/permanent',body);assert.equal(deleted.filesPending,0);assert.equal(deleted.filesRemoved,2);assert.equal(f.files.size,0);
 assert.equal((await f.request('GET','documents/'+document.id)).status,404);assert.equal((await f.request('POST','documents/'+document.id+'/restore')).status,404);assert.equal((await f.request('GET','files/'+oldFile.id)).status,404);assert.equal((await f.request('GET','files/'+newFile.id)).status,404);
 assert.equal((await f.ok('GET','documents?archive=true')).total,0);assert.equal((await f.ok('DELETE','documents/'+document.id+'/permanent',body)).alreadyDeleted,true);
 assert.equal(JSON.stringify((await f.ok('GET','audit'))).includes('SECRET-REFERENCE'),false);
});

test('employee deletion cascades archived documents and versions, removes reminders, and preserves shared files and other records',async()=>{
 const f=fixture(),shared=(await f.ok('POST','files',[{filename:'combined.pdf',body:Buffer.from('%PDF-shared')}])).files[0],photo=(await f.ok('POST','files',[{filename:'photo.png',body:Buffer.from([137,80,78,71,13,10,26,10,0])}])).files[0];
 const employee=(await f.ok('POST','employees',{name:'Cascade Test',companyId:'company',photoId:photo.id,technicianId:'EXTERNAL-TECHNICIAN',initialDocuments:['Emirates ID','Passport','Visa'].map((type,i)=>({type,reference:'CASCADE-'+i,expiryDate:dateOnly(),attachmentIds:[shared.id]}))})).record;
 const other=(await f.ok('POST','employees',{name:'Preserved Employee',companyId:'company'})).record;
 const keeper=(await f.ok('POST','documents',{name:'Archived shared document',type:'Custom Document',companyId:'company',relatedType:'employees',relatedId:other.id,attachmentIds:[shared.id]})).record;await f.ok('DELETE','documents/'+keeper.id);
 const vehicle=(await f.ok('POST','vehicles',{companyId:'company',plateNo:'CASCADE-PLATE',driverId:employee.id})).record;
 await f.ok('PUT','config',{recipients:['admin-a'],days:[0],overdueDays:7});await f.api.reminders();
 const docs=(await f.ok('GET','employees/'+employee.id)).documents,passport=docs.find(d=>d.type==='Passport'),visa=docs.find(d=>d.type==='Visa');
 const latest=(await f.ok('POST','files',[{filename:'current.pdf',body:Buffer.from('%PDF-current')}])).files[0];await f.ok('POST','documents/'+passport.id+'/renew',{reference:'CASCADE-RENEWED',attachmentIds:[latest.id],expiryDate:'2029-01-01'});await f.ok('DELETE','documents/'+visa.id);
 const preview=await f.ok('GET','employees/'+employee.id+'/delete-preview');assert.equal(preview.documentCount,3);assert.equal(preview.archivedDocumentCount,1);assert.equal(preview.sharedFileCount,1);assert.equal(preview.assignedVehicleCount,1);
 const result=await f.ok('DELETE','employees/'+employee.id+'/permanent',{confirmed:true,fingerprint:preview.fingerprint});assert.equal(result.filesPending,0);assert.equal(result.filesRemoved,2);
 const state=await f.store.read();assert.equal(state.employees.length,1);assert.equal(state.employees[0].id,other.id);assert.equal(state.documents.length,1);assert.equal(state.documents[0].id,keeper.id);assert.equal(state.vehicles.find(v=>v.id===vehicle.id).driverId,'');assert.equal(state.notifications.length,0);assert.equal(state.notificationHistory.length,0);assert.equal(state.files.length,1);assert.equal(state.files[0].id,shared.id);assert.equal(f.files.size,1);
 assert.equal((await f.request('POST','employees/'+employee.id+'/restore')).status,404);assert.equal((await f.ok('GET','files/'+shared.id+'/info')).id,shared.id);
});

test('storage failures leave a durable inaccessible-file cleanup queue and retry completes physical removal',async()=>{
 let failing=true;const f=fixture({failDeletes:()=>failing}),file=(await f.ok('POST','files',[{filename:'pending.pdf',body:Buffer.from('%PDF-pending')}])).files[0];
 const doc=(await f.ok('POST','documents',{name:'Pending removal',type:'Custom Document',companyId:'company',relatedType:'general',attachmentIds:[file.id]})).record,preview=await f.ok('GET','documents/'+doc.id+'/delete-preview');
 const result=await f.ok('DELETE','documents/'+doc.id+'/permanent',{confirmed:true,fingerprint:preview.fingerprint});assert.equal(result.filesPending,1);assert.equal((await f.store.read()).pendingFileDeletes.length,1);assert.equal(f.files.size,1);assert.equal((await f.request('GET','files/'+file.id)).status,404);
 failing=false;const retry=await f.ok('POST','file-cleanup',{operationKey:result.operationKey});assert.equal(retry.filesPending,0);assert.equal(f.files.size,0);assert.equal((await f.store.read()).pendingFileDeletes.length,0);
});

test('Edit Employee adds missing Passport and Visa atomically and preserves the existing Emirates ID',async()=>{
 const f=fixture(),eidFile=(await f.ok('POST','files',[{filename:'eid.pdf',body:Buffer.from('%PDF-eid')}])).files[0];
 const employee=(await f.ok('POST','employees',{name:'Existing Employee',companyId:'company',phone:'Original phone',initialDocuments:[{type:'Emirates ID',reference:'EXISTING-EID',expiryDate:'2029-01-01',attachmentIds:[eidFile.id]}]})).record;
 const before=(await f.ok('GET','employees/'+employee.id)).documents[0];
 const combined=(await f.ok('POST','files',[{filename:'passport-visa.pdf',body:Buffer.from('%PDF-passport-visa')}])).files[0];
 await f.ok('PUT','employees/'+employee.id,{updatedAt:employee.updatedAt,phone:'Edited phone',additionalDocuments:[{type:'Passport',reference:'EDIT-PASSPORT',attachmentIds:[combined.id],details:{holderName:'GIVEN MIDDLE FAMILY',givenName:'GIVEN MIDDLE',surname:'FAMILY'}},{type:'Visa',reference:'EDIT-VISA',attachmentIds:[combined.id]}]});
 const after=await f.ok('GET','employees/'+employee.id);assert.equal(after.record.id,employee.id);assert.equal(after.record.phone,'Edited phone');assert.equal(after.documents.length,3);
 assert.deepEqual(after.documents.find(d=>d.type==='Passport').details,{holderName:'GIVEN MIDDLE FAMILY',givenName:'GIVEN MIDDLE',surname:'FAMILY'});
 const savedEid=after.documents.find(d=>d.type==='Emirates ID');assert.equal(savedEid.id,before.id);assert.equal(savedEid.reference,before.reference);assert.equal(savedEid.currentVersionId,before.currentVersionId);assert.deepEqual(savedEid.attachmentIds,before.attachmentIds);
 assert.equal((await f.ok('GET','documents?relatedId='+employee.id)).total,3);assert.equal((await f.ok('GET','employees')).total,1);assert.equal((await f.store.read()).files.length,2);
});

test('Edit Employee rejects overwriting existing identity documents and rolls back invalid additions with profile edits',async()=>{
 const f=fixture(),employee=(await f.ok('POST','employees',{name:'Protected Employee',companyId:'company',phone:'Original',initialDocuments:[{type:'Emirates ID',reference:'PROTECTED-EID',attachmentIds:[]}]})).record;
 const rejected=await f.request('PUT','employees/'+employee.id,{phone:'Must not save',additionalDocuments:[{type:'Passport',reference:'ROLLBACK-PASSPORT',attachmentIds:[]},{type:'Emirates ID',reference:'OVERWRITE',attachmentIds:[]}]});assert.equal(rejected.status,409);
 const current=await f.ok('GET','employees/'+employee.id);assert.equal(current.record.phone,'Original');assert.equal(current.documents.length,1);assert.equal(current.documents[0].reference,'PROTECTED-EID');
 assert.equal((await f.request('PUT','employees/'+employee.id,{phone:'Must not save',additionalDocuments:[{type:'Visa',attachmentIds:['missing']}]})).status,400);assert.equal((await f.ok('GET','employees/'+employee.id)).record.phone,'Original');
});

test('saving employee details does not restore deleted documents or a permanently deleted employee',async()=>{
 const f=fixture(),employee=(await f.ok('POST','employees',{name:'No Resurrection',companyId:'company',initialDocuments:[{type:'Emirates ID',reference:'REMOVE-ME',attachmentIds:[]}]})).record;
 const document=(await f.ok('GET','employees/'+employee.id)).documents[0],preview=await f.ok('GET','documents/'+document.id+'/delete-preview');await f.ok('DELETE','documents/'+document.id+'/permanent',{confirmed:true,fingerprint:preview.fingerprint});
 await f.ok('PUT','employees/'+employee.id,{phone:'Still editable',additionalDocuments:[]});assert.equal((await f.ok('GET','documents?relatedId='+employee.id)).total,0);
 const employeePreview=await f.ok('GET','employees/'+employee.id+'/delete-preview');await f.ok('DELETE','employees/'+employee.id+'/permanent',{confirmed:true,fingerprint:employeePreview.fingerprint});assert.equal((await f.request('PUT','employees/'+employee.id,{additionalDocuments:[{type:'Passport',reference:'STALE',attachmentIds:[]}]})).status,404);
});

test('Emirates ID issue place and occupation persist through document edits',async()=>{
 const f=fixture();
 const created=(await f.ok('POST','documents',{name:'Synthetic Emirates ID',type:'Emirates ID',companyId:'company',relatedType:'general',details:{nationality:'UAE',birthDate:'1990-01-01',issuePlace:'Dubai',occupation:'Engineer'},attachmentIds:[]})).record;
 assert.equal(created.details.issuePlace,'Dubai');assert.equal(created.details.occupation,'Engineer');
 const updated=(await f.ok('PUT','documents/'+created.id,{details:{...created.details,issuePlace:'Sharjah',occupation:'Manager'}})).record;
 assert.equal(updated.details.issuePlace,'Sharjah');assert.equal(updated.details.occupation,'Manager');
 const saved=(await f.ok('GET','documents/'+created.id)).record;
 assert.equal(saved.details.issuePlace,'Sharjah');assert.equal(saved.details.occupation,'Manager');
});

test('Visa documents use the Employee Documents folder and an employee link',async()=>{
 const f=fixture(),employee=(await f.ok('POST','employees',{name:'Visa Holder',companyId:'company'})).record;
 const visa=(await f.ok('POST','documents',{name:'Visa Holder',type:'Visa',companyId:'company',relatedType:'general',relatedId:employee.id,folderId:'default-6',attachmentIds:[]})).record;
 assert.equal(visa.relatedType,'employees');assert.equal(visa.relatedId,employee.id);assert.equal(visa.folderId,'default-5');
 const links=(await f.ok('GET','bootstrap')).documentLinks;
 assert.deepEqual(links.find(link=>link.id===visa.id),{id:visa.id,type:'Visa',relatedType:'employees',relatedId:employee.id});
 assert.equal((await f.request('POST','documents',{name:'Second visa',type:'Visa',companyId:'company',relatedType:'employees',relatedId:employee.id,attachmentIds:[]})).status,409);
});

test('empty folders can be deleted; active and archived documents prevent deletion; default folders return when needed',async()=>{
 const f=fixture();let boot=await f.ok('GET','bootstrap');assert.equal(boot.folders.find(v=>v.id==='default-6').canDelete,true);
 await f.ok('DELETE','folders/default-6');assert.equal((await f.ok('GET','bootstrap')).folders.some(v=>v.id==='default-6'),false);assert.equal((await f.ok('GET','documents')).kpis[4],6);
 const doc=(await f.ok('POST','documents',{name:'Folder test',type:'Custom Document',companyId:'company',relatedType:'general',attachmentIds:[]})).record;assert.equal(doc.folderId,'default-6');assert.equal((await f.ok('GET','bootstrap')).folders.find(v=>v.id==='default-6').canDelete,false);assert.equal((await f.request('DELETE','folders/default-6')).status,409);
 await f.ok('DELETE','documents/'+doc.id);assert.equal((await f.request('DELETE','folders/default-6')).status,409);assert.equal((await f.ok('GET','bootstrap')).folders.find(v=>v.id==='default-6').canDelete,false);
 const custom=await f.ok('POST','folders',{name:'Empty custom folder'});await f.ok('DELETE','folders/'+custom.id);assert.equal((await f.ok('GET','bootstrap')).folders.some(v=>v.id===custom.id),false);assert.equal((await f.request('DELETE','folders/default-0',{}, {id:'staff',role:'Staff'})).status,403);
});

test('default and custom folders can be renamed without changing their document links',async()=>{
 const f=fixture(),doc=(await f.ok('POST','documents',{name:'Folder rename',companyId:'company',relatedType:'general',type:'Custom Document',attachmentIds:[]})).record;
 await f.ok('PUT','folders/default-6',{name:'Company records'});assert.equal((await f.ok('GET','bootstrap')).folders.find(v=>v.id==='default-6').name,'Company records');assert.equal((await f.ok('GET','documents/'+doc.id)).record.folderId,'default-6');assert.equal((await f.request('PUT','folders/default-0',{name:'Company records'})).status,409);
 const folder=await f.ok('POST','folders',{name:'Custom folder'});await f.ok('PUT','folders/'+folder.id,{name:'Renamed folder'});assert.equal((await f.ok('GET','bootstrap')).folders.find(v=>v.id===folder.id).name,'Renamed folder');
});
