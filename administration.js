const crypto = require('crypto');
const path = require('path');
const { createAdministrationStore } = require('./administration-store');
const {supported:deletable,previewDeletion,stageDeletion,createDeletionCleanup}=require('./administration-deletion');
const {employeeDocumentName}=require('./administration-identity');
const text = v => String(v ?? '').trim();
const fail = (message, status=400) => { throw Object.assign(new Error(message), { status }); };
const dateOnly = now => new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dubai',year:'numeric',month:'2-digit',day:'2-digit'}).format(now || new Date());
const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value+'T00:00:00Z')) && new Date(value+'T00:00:00Z').toISOString().slice(0,10) === value;
function expiry(document, today=dateOnly()) {
  if(document.noExpiry)return {status:'No Expiry',tone:'grey',days:null};
  if(!document.expiryDate)return {status:'Missing Expiry',tone:'grey',days:null};
  const days=Math.round((Date.parse(document.expiryDate+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/86400000);
  return {days,status:days<0?'Expired':days<=7?'Urgent':days<=30?'Upcoming':days<=60?'Attention':'Valid',tone:days<=7?'red':days<=30?'orange':days<=60?'yellow':'green'};
}
const fields = {
  companies:'name shortName businessActivity address emirate tradeLicenseNo authority trn corporateTaxNo phone email website status remarks logoId masterKey',
  employees:'name employeeNo photoId nationality birthDate gender phone email address companyId workingCompanyId designation department joiningDate status remarks technicianId',
  vehicles:'name photoId plateNo plateCode emirate make model year category colour chassisNo engineNo companyId driverId odometer status remarks',
  agreements:'name reference type companyId address landlord landlordContact startDate expiryDate annualRent contractValue deposit paymentTerms numberOfCheques status remarks',
  documents:'name type folderId companyId relatedType relatedId reference issueDate expiryDate noExpiry responsibleId remarks details',
  services:'vehicleId serviceDate type odometer provider cost nextDate nextOdometer remarks attachmentIds',
  cheques:'agreementId companyId chequeNo chequeDate bank beneficiary amount attachmentIds remarks'
};
const categories = ['Trade Licenses','Certificates','Contracts','Insurance','Vehicle Documents','Employee Documents','Other Documents'];
const visibleFolders=s=>[...categories.map((name,i)=>({id:'default-'+i,name:s.folderNames?.['default-'+i]||name,builtin:true})).filter(f=>!(s.deletedFolderIds||[]).includes(f.id)),...s.folders.filter(active)].map(f=>({...f,canDelete:!s.documents.some(d=>d.folderId===f.id)}));
const licenseTypes=new Set(['Trade License','Establishment Card','Chamber of Commerce','Civil Defence Certificate','Municipality Approval','Other License / Permit']);
const isLicense=d=>d.relatedType==='companies'&&(licenseTypes.has(d.type)||d.folderId==='default-0');
const active = r => !r.archivedAt;
const numberFields = new Set('annualRent contractValue deposit numberOfCheques year odometer cost nextOdometer amount'.split(' '));
const dateFields = new Set('birthDate joiningDate startDate expiryDate issueDate serviceDate nextDate chequeDate'.split(' '));
const id = () => crypto.randomUUID();
// Small, dependency-free ZIP writer for authorized bulk downloads (stored entries).
function zipFiles(files){
 const chunks=[],central=[];let offset=0;
 const crc=bytes=>{let n=0xffffffff;for(const b of bytes){n^=b;for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);}return (n^0xffffffff)>>>0;};
 for(const [index,file]of files.entries()){const name=Buffer.from(String(index+1).padStart(2,'0')+'-'+file.name.replace(/[\\/]/g,'_')),bytes=file.bytes,c=crc(bytes),header=Buffer.alloc(30);header.writeUInt32LE(0x04034b50,0);header.writeUInt16LE(20,4);header.writeUInt16LE(0x800,6);header.writeUInt32LE(c,14);header.writeUInt32LE(bytes.length,18);header.writeUInt32LE(bytes.length,22);header.writeUInt16LE(name.length,26);chunks.push(header,name,bytes);
  const entry=Buffer.alloc(46);entry.writeUInt32LE(0x02014b50,0);entry.writeUInt16LE(20,4);entry.writeUInt16LE(20,6);entry.writeUInt16LE(0x800,8);entry.writeUInt32LE(c,16);entry.writeUInt32LE(bytes.length,20);entry.writeUInt32LE(bytes.length,24);entry.writeUInt16LE(name.length,28);entry.writeUInt32LE(offset,42);central.push(entry,name);offset+=header.length+name.length+bytes.length;
 }
 const directory=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);return Buffer.concat([...chunks,directory,end]);
}
function createAdministration(ctx) {
  const store = ctx.store || createAdministrationStore(ctx);
  const deletionCleanup=createDeletionCleanup({store,deleteFile:ctx.deleteFile});
  async function companies(state,knownSettings) {
    const settings=knownSettings||await ctx.readSettings(); const result=state.companies.map(r=>({...r}));
    for(const r of result){const master=settings[r.masterKey];if(master?.name){for(const key of ['name','shortName','address','phone','email','trn','logoUploadId'])if(master[key]!==undefined)r[key]=master[key];}}
    for(const key of ['company','company2','company3']) { const source=settings[key]; if(!source?.name)continue; const known=result.find(r=>r.id===key || text(r.name).toLowerCase()===text(source.name).toLowerCase()); if(!known)result.push({id:key,masterKey:key,name:source.name,shortName:source.shortName||'',status:'Active',address:source.address||'',phone:source.phone||'',email:source.email||'',trn:source.trn||'',logoUploadId:source.logoUploadId||''}); }
    for(const source of settings.chequeManagement?.companies||[])if(!result.some(r=>r.id===source.id||text(r.name).toLowerCase()===text(source.name).toLowerCase()))result.push({id:source.id,name:source.name,status:'Active'});
    return result;
  }
  const audit=(s,user,action,kind,recordId)=>{ s.audit.unshift({id:id(),at:new Date().toISOString(),userId:user.id,userName:user.name,action,kind,recordId}); };
  function parent(s,d) { return d.relatedType && s[d.relatedType]?.find(r=>r.id===d.relatedId); }
  function tracked(s,d) { const p=parent(s,d); return active(d) && (!p || active(p) && !['Inactive','Sold','Ended','Expired'].includes(p.status)); }
  function pruneNotifications(s){s.notifications=s.notifications.filter(n=>{const d=s.documents.find(v=>v.id===n.documentId),valid=d&&tracked(s,d)&&d.currentVersionId===n.versionId&&d.expiryDate===n.expiryDate;if(!valid)s.notificationHistory.push({...n,obsoleteAt:new Date().toISOString()});return valid;});}
  const documentView=(s,d)=>({...d,name:employeeDocumentName(d),...expiry(d),tracking:tracked(s,d),fileMime:s.files.find(f=>f.id===d.attachmentIds?.[0])?.mime||'',versionCount:(d.versions||[]).length,versions:undefined});
  async function context(s) {
    const [settings,technicians]=await Promise.all([ctx.readSettings(),ctx.technicians?ctx.technicians():Promise.resolve([])]);
    return {companies:(await companies(s,settings)).filter(active),employees:s.employees.filter(active).map(r=>({id:r.id,name:r.name,employeeNo:r.employeeNo,companyId:r.companyId})),vehicles:s.vehicles.filter(active).map(r=>({id:r.id,companyId:r.companyId,name:r.name||[r.make,r.model,r.plateNo].filter(Boolean).join(' ')})),agreements:s.agreements.filter(active).map(r=>({id:r.id,name:r.name,companyId:r.companyId})),documentLinks:s.documents.filter(active).map(d=>({id:d.id,type:d.type,relatedType:d.relatedType,relatedId:d.relatedId})),folderCounts:Object.fromEntries([...categories.map((_,i)=>'default-'+i),...s.folders.map(f=>f.id)].map(key=>[key,s.documents.filter(d=>active(d)&&d.folderId===key).length])),chequeCounts:Object.fromEntries(s.agreements.map(a=>[a.id,s.cheques.filter(c=>active(c)&&c.agreementId===a.id).length])),folders:visibleFolders(s),admins:(settings.users||[]).filter(u=>u.active!==false&&String(u.role).toLowerCase()==='admin').map(u=>({id:u.id,name:u.name,email:u.email})),technicians};
  }
  function validate(s,kind,input,previous,knownCompanies) {
    const result={}; for(const key of fields[kind].split(' ')) { if(input[key]===undefined)continue; const value=input[key];
      if(key==='noExpiry')result[key]=value===true;
      else if(key==='attachmentIds')result[key]=Array.isArray(value)?[...new Set(value.map(text))]:[];
      else if(key==='details') { result[key]={}; for(const name of ['holderName','givenName','surname','gender','nationality','birthDate','issuePlace','occupation','employerName','companyName','country','visaType','insurer','policyType','insuranceAmount'])if(value?.[name]!==undefined)result[key][name]=text(value[name]).slice(0,250); }
      else if(numberFields.has(key)) { if(value==='')result[key]=''; else {const n=Number(value);if(!Number.isFinite(n)||n<0)fail('Enter a valid '+key);result[key]=n;} }
      else { result[key]=text(value).slice(0,key==='remarks'?5000:500); if(dateFields.has(key)&&result[key]&&!validDate(result[key]))fail('Enter a valid '+key); }
    }
    const next={...previous,...result};
    if(kind==='documents'){
      if(next.type==='Trade License'){
        const company=knownCompanies.find(c=>c.id===next.companyId&&active(c));
        if(company){result.name=next.name=company.name;result.relatedType=next.relatedType='companies';}
      }
      if(next.relatedType==='companies')result.relatedId=next.relatedId=next.companyId;
    }
    const statuses={employees:['Active','Inactive'],companies:['Active','Inactive'],vehicles:['Active','In Service','Inactive','Sold'],agreements:['Active','Ended','Inactive']};
    if(statuses[kind]){if(next.status&&!statuses[kind].includes(next.status))fail('Invalid operational status');if(!next.status)result.status='Active';}
    if(['companies','employees','documents','agreements'].includes(kind)&&!next.name)fail('Name is required');
    if(kind==='vehicles'&&!next.plateNo)fail('Plate number is required');
    if(['employees','vehicles','agreements','documents','cheques'].includes(kind)&&!knownCompanies.some(c=>c.id===next.companyId&&active(c)))fail('Select a company');
    for(const key of ['photoId','logoId',...(kind==='services'||kind==='cheques'?['attachmentIds']:[])]) { const ids=Array.isArray(next[key])?next[key]:next[key]?[next[key]]:[]; if(ids.some(v=>!s.files.some(f=>f.id===v)))fail('Attachment not found'); }
    for(const key of ['photoId','logoId'])if(next[key]&&!s.files.some(f=>f.id===next[key]&&['image/png','image/jpeg'].includes(f.mime)&&(key!=='logoId'||f.purpose==='logoId')))fail('Choose an image uploaded for this photo or logo field');
    if(kind==='companies'&&next.masterKey&&next.masterKey!==previous?.masterKey)fail('Company master identity cannot be changed');
    if(kind==='employees') {
      if(next.workingCompanyId&&!knownCompanies.some(c=>c.id===next.workingCompanyId&&active(c)))fail('Working company not found');
      if(next.employeeNo&&s.employees.some(r=>active(r)&&r.id!==previous?.id&&r.employeeNo.toLowerCase()===next.employeeNo.toLowerCase()))fail('Employee ID already exists',409);
      if(next.technicianId&&s.employees.some(r=>active(r)&&r.id!==previous?.id&&r.technicianId===next.technicianId))fail('This technician already has an employee profile',409);
    }
    if(kind==='vehicles'&&s.vehicles.some(r=>active(r)&&r.id!==previous?.id&&[r.emirate,r.plateCode,r.plateNo].map(text).join('|').toLowerCase()===[next.emirate,next.plateCode,next.plateNo].map(text).join('|').toLowerCase()))fail('This vehicle plate is already registered',409);
    if(kind==='vehicles'&&next.driverId&&!s.employees.some(e=>active(e)&&e.id===next.driverId))fail('Assigned driver not found');
    if(kind==='companies'&&knownCompanies.some(r=>r.id!==previous?.id&&active(r)&&r.name.toLowerCase()===next.name.toLowerCase()))fail('Company already exists',409);
    if(kind==='documents') {
      result.name=employeeDocumentName(next);
      if(next.type==='Visa'){result.folderId=next.folderId='default-5';result.relatedType=next.relatedType='employees';}
      if(next.folderId&&![...categories.map((_,i)=>'default-'+i),...s.folders.filter(active).map(f=>f.id)].includes(next.folderId))fail('Folder not found');
      if(!next.folderId)result.folderId='default-'+(next.relatedType==='employees'?5:next.relatedType==='vehicles'?4:next.relatedType==='agreements'?2:licenseTypes.has(next.type)?0:next.type?.includes('Insurance')?3:next.type?.includes('Certificate')?1:6);
      s.deletedFolderIds=(s.deletedFolderIds||[]).filter(id=>id!==(result.folderId||next.folderId));
      if(input.expiryDate&&input.noExpiry!==true){result.noExpiry=false;next.noExpiry=false;}
      if(next.noExpiry)result.expiryDate='';
      if(!['general','employees','companies','vehicles','agreements'].includes(next.relatedType))fail('Select a related record type');
      const p=next.relatedType==='companies'?knownCompanies.find(c=>c.id===next.relatedId):s[next.relatedType]?.find(r=>r.id===next.relatedId&&active(r));
      if(next.relatedType!=='general'&&(!p||(next.relatedType==='companies'?p.id:p.companyId)!==next.companyId))fail('Related record must belong to the selected company');
      if(next.issueDate&&next.expiryDate&&next.issueDate>next.expiryDate)fail('Expiry date must be on or after issue date');
      if(next.reference&&s.documents.some(r=>active(r)&&r.id!==previous?.id&&r.companyId===next.companyId&&r.type===next.type&&text(r.reference).toLowerCase()===next.reference.toLowerCase()&&r.relatedId===next.relatedId))fail('This document already exists. Renew the existing document instead.',409);
      if(['Emirates ID','Passport','Visa','Mulkiya','Vehicle Insurance','Rental Agreement','Trade License'].includes(next.type)&&next.relatedType!=='general'&&s.documents.some(d=>active(d)&&d.id!==previous?.id&&d.type===next.type&&d.relatedType===next.relatedType&&d.relatedId===next.relatedId))fail('This record already has '+next.type+'. Open that document and use Renew / Replace.',409);
      const identity=v=>text(v).toUpperCase().replace(/[^A-Z0-9]/g,'');
      if(['Emirates ID','Passport'].includes(next.type)&&next.reference&&s.documents.some(d=>active(d)&&d.id!==previous?.id&&d.type===next.type&&identity(d.reference)===identity(next.reference)&&d.relatedId!==next.relatedId))fail('This identity document belongs to an existing employee profile. Link that profile instead of creating a duplicate.',409);
    }
    if(kind==='cheques') { const agreement=s.agreements.find(r=>active(r)&&r.id===next.agreementId); if(!agreement||agreement.companyId!==next.companyId)fail('Select an agreement in this company'); if(!next.chequeNo||!next.chequeDate||!next.amount)fail('Cheque number, date and amount are required'); if(s.cheques.some(r=>active(r)&&r.id!==previous?.id&&r.companyId===next.companyId&&text(r.bank).toLowerCase()===text(next.bank).toLowerCase()&&r.chequeNo===next.chequeNo))fail('This rental cheque is already recorded',409); }
    if(kind==='services'){const vehicle=s.vehicles.find(r=>active(r)&&r.id===next.vehicleId);if(!vehicle)fail('Select a vehicle');result.companyId=vehicle.companyId;}
    if(kind==='agreements'&&next.startDate&&next.expiryDate&&next.startDate>next.expiryDate)fail('Agreement expiry must follow its start date');
    return result;
  }
  const safeFiles=(s,ids)=>{ if(!Array.isArray(ids)||ids.some(v=>!s.files.some(f=>f.id===v)))fail('Invalid attachments'); return [...new Set(ids)]; };
  async function reminders() {
    await deletionCleanup.cleanup();
    const settings=await ctx.readSettings(), admins=new Set((settings.users||[]).filter(u=>u.active!==false&&String(u.role).toLowerCase()==='admin').map(u=>u.id)),today=dateOnly();
    const companyNames=new Map((await companies(await store.read())).map(c=>[c.id,c.name]));
    const created=await store.mutate(s=>{
      const queued=[];
      pruneNotifications(s);
      for(const d of s.documents.filter(d=>tracked(s,d))) { const e=expiry(d,today); if(e.days===null)continue; const threshold=s.config.days.filter(day=>day>=e.days).sort((a,b)=>a-b)[0];const step=e.days<0?'overdue:'+Math.floor((Math.abs(e.days)-1)/s.config.overdueDays):threshold!==undefined?String(threshold):null; if(step===null)continue;
        for(const recipientId of s.config.recipients.filter(v=>admins.has(v))) { const key=[d.id,d.currentVersionId,recipientId,step].join('|'); if(s.notifications.some(n=>n.key===key))continue; const related=parent(s,d);const n={id:id(),key,recipientId,documentId:d.id,versionId:d.currentVersionId,companyId:d.companyId,companyName:companyNames.get(d.companyId)||'',relatedName:related?.name||related?.plateNo||'',title:d.name,expiryDate:d.expiryDate,remaining:e.days,createdAt:new Date().toISOString(),read:false,pushStatus:'pending'};s.notifications.unshift(n);queued.push(n); }
      }
      pruneNotifications(s); return queued;
    });
    const state=await store.read();
    for(const n of state.notifications.filter(n=>n.pushStatus==='pending')) {
      const targets=state.subscriptions.filter(sub=>sub.userId===n.recipientId);
      if(!ctx.push||!targets.length)continue;
      const lease=await store.mutate(s=>{const current=s.notifications.find(v=>v.id===n.id),doc=s.documents.find(d=>d.id===n.documentId);if(!current||!doc||!tracked(s,doc)||doc.currentVersionId!==n.versionId||doc.expiryDate!==n.expiryDate||!s.config.recipients.includes(n.recipientId)||current.pushStatus!=='pending'||current.pushLease&&Date.now()-Date.parse(current.pushLease)<900000)return false;current.pushLease=new Date().toISOString();return true;});if(!lease)continue;
      let sent=false;
      for(const sub of targets)try { await ctx.push(sub.subscription,{title:'Administration · '+n.title,body:`${n.relatedName} · ${n.companyName} · Expires ${n.expiryDate} · ${n.remaining<0?Math.abs(n.remaining)+' days overdue':n.remaining+' days remaining'}`,url:'/administration/documents?record='+n.documentId});sent=true; }catch(error){ if([404,410].includes(error.statusCode))await store.mutate(s=>{s.subscriptions=s.subscriptions.filter(v=>v.id!==sub.id);}); }
      await store.mutate(s=>{const record=s.notifications.find(v=>v.id===n.id);if(record){if(sent)record.pushStatus='sent';record.pushLease=null;}});
    }
    return {created:created.length};
  }
  async function route(req,res,url,user) {
    res.setHeader('Cache-Control','private, no-store');
    if(String(user?.role).toLowerCase()!=='admin')return ctx.send(res,user?403:401,{error:'Administration is available to Admin accounts only.'});
    try {
      const parts=url.pathname.split('/').filter(Boolean).slice(2), kind=parts[0]||'bootstrap',recordId=parts[1];
      if(kind==='bootstrap') { let s=await store.read();if(s.pendingFileDeletes?.length){await deletionCleanup.cleanup();s=await store.read();}return ctx.send(res,200,{...(await context(s)),revision:s.revision,config:s.config,notifications:s.notifications.filter(n=>{const d=s.documents.find(d=>d.id===n.documentId);return n.recipientId===user.id&&d&&tracked(s,d)&&d.currentVersionId===n.versionId&&d.expiryDate===n.expiryDate;}).map(n=>({...n,remaining:expiry(s.documents.find(d=>d.id===n.documentId)).days})).slice(0,100),pushPublicKey:process.env.VAPID_PUBLIC_KEY||''}); }
      if(kind==='file-cleanup'&&req.method==='POST'){const body=await ctx.readJson(req);return ctx.send(res,200,await deletionCleanup.cleanup(body?.operationKey));}
      if(parts[2]==='delete-preview'&&req.method==='GET')return ctx.send(res,200,previewDeletion(await store.read(),kind,recordId));
      if(parts[2]==='permanent'){
        if(req.method!=='DELETE')fail('Method not allowed',405);
        if(!deletable(kind))fail('Permanent deletion is available for employees and documents only.');
        const body=await ctx.readJson(req);
        const result=await store.mutate(s=>stageDeletion(s,kind,recordId,body,user,audit));
        const cleanup=await deletionCleanup.cleanup(result.operationKey);
        return ctx.send(res,200,{...result,...cleanup});
      }
      if(kind==='reminders'&&req.method==='POST')return ctx.send(res,200,await reminders());
      if(kind==='subscriptions'&&req.method==='POST') { const body=await ctx.readJson(req);const sub=body.subscription; if(!sub?.endpoint||!/^https:\/\//.test(sub.endpoint)||!sub.keys?.p256dh||!sub.keys?.auth)fail('Invalid push subscription'); const host=new URL(sub.endpoint).hostname;if(!['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com'].some(h=>host===h||host.endsWith('.'+h)))fail('Unsupported push provider'); await store.mutate(s=>{s.subscriptions=s.subscriptions.filter(v=>v.subscription.endpoint!==sub.endpoint);s.subscriptions.push({id:id(),userId:user.id,subscription:sub});}); return ctx.send(res,200,{ok:true}); }
      if(kind==='notifications'&&req.method==='POST') { const b=await ctx.readJson(req);await store.mutate(s=>{s.notifications.filter(n=>n.recipientId===user.id&&(!b.id||n.id===b.id)).forEach(n=>n.read=true);}); return ctx.send(res,200,{ok:true}); }
      if(kind==='config'&&req.method==='PUT') { const b=await ctx.readJson(req),s=await store.read(), c=await context(s); const config={recipients:[...new Set((b.recipients||[]).filter(v=>c.admins.some(a=>a.id===v)))],days:[...new Set((b.days||[]).map(Number))].sort((a,b)=>b-a),overdueDays:Number(b.overdueDays)||7}; if(config.days.some(v=>!Number.isInteger(v)||v<0||v>365)||config.overdueDays<1||config.overdueDays>365)fail('Invalid reminder intervals');await store.mutate(s=>{s.config=config;audit(s,user,'Updated','config','reminders');});return ctx.send(res,200,{ok:true}); }
      if(kind==='files') {
        if(req.method==='POST'&&!recordId) { const parts=ctx.parseMultipart(await ctx.collect(req),req.headers['content-type']||''),uploaded=parts.filter(p=>p.filename),purpose=text(parts.find(p=>p.name==='purpose')?.body?.toString());if(!uploaded.length||uploaded.length>8)fail('Select 1–8 attachments'); const metadata=[];
          for(const part of uploaded) { const ext=path.extname(part.filename).toLowerCase(), bytes=part.body;const types={'.pdf':'application/pdf','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.docx':'application/vnd.openxmlformats-officedocument.wordprocessingml.document','.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
            if(!types[ext]||bytes.length>15*1024*1024||!bytes.length)fail('Use PDF, PNG, JPG, DOCX or XLSX files up to 15 MB each');
            const valid=ext==='.pdf'?bytes.subarray(0,5).toString()==='%PDF-':ext==='.png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):['.jpg','.jpeg'].includes(ext)?bytes[0]===255&&bytes[1]===216:bytes[0]===80&&bytes[1]===75;
            if(!valid)fail('The file contents do not match its type');const fileId=id(),storedName=fileId+ext;await ctx.saveFile(storedName,bytes,types[ext]);metadata.push({id:fileId,name:path.basename(part.filename).replace(/[\r\n"<>]/g,''),storedName,mime:types[ext],purpose,size:bytes.length,createdAt:new Date().toISOString()});
          }
          await store.mutate(s=>{s.files.push(...metadata);for(const file of metadata)audit(s,user,'Uploaded','files',file.id);});return ctx.send(res,200,{files:metadata.map(({storedName,...f})=>f)});
        }
        const s=await store.read(),f=s.files.find(v=>v.id===recordId);if(!f)fail('File not found',404);
        if(parts[2]==='info'&&req.method==='GET'){const {storedName,...meta}=f;return ctx.send(res,200,meta);}
        if(parts[2]==='extract'&&req.method==='POST') { const options=await ctx.readJson(req),bytes=await ctx.readFile(f.storedName);const extracted=options.mode==='employee-identity'&&ctx.extractEmployeeIdentity?await ctx.extractEmployeeIdentity(f,bytes):await ctx.extract(f,bytes,options);return ctx.send(res,200,extracted); }
        if(req.method!=='GET')fail('Method not allowed',405);await store.mutate(s=>audit(s,user,url.searchParams.has('download')?'Downloaded':'Viewed','files',f.id));const bytes=await ctx.readFile(f.storedName);res.writeHead(200,{'Content-Type':f.mime,'Content-Length':bytes.length,'Content-Disposition':`${url.searchParams.has('download')?'attachment':'inline'}; filename="${f.name.replace(/[^\x20-\x7E]/g,'_')}"; filename*=UTF-8''${encodeURIComponent(f.name)}`,'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; frame-ancestors 'self'"});return res.end(bytes);
      }
      if(kind==='folders'&&req.method!=='GET') { const b=await ctx.readJson(req);const folder=await store.mutate(s=>{if(req.method==='DELETE'){const f=visibleFolders(s).find(r=>r.id===recordId);if(!f)fail('Folder not found',404);if(s.documents.some(d=>d.folderId===recordId))fail('This folder contains documents, including archived records. Move or delete them first.',409);if(f.builtin)s.deletedFolderIds=[...new Set([...(s.deletedFolderIds||[]),recordId])];else s.folders=s.folders.filter(r=>r.id!==recordId);audit(s,user,'Deleted','folders',recordId);return {id:recordId,deleted:true};}const name=text(b.name).slice(0,100);if(!name)fail('Folder name is required');const reserved=[...categories.map((n,i)=>({id:'default-'+i,name:s.folderNames?.['default-'+i]||n})),...s.folders.filter(active)];if(reserved.some(f=>f.id!==recordId&&f.name.toLowerCase()===name.toLowerCase()))fail('Folder already exists',409);const current=recordId?visibleFolders(s).find(f=>f.id===recordId):null;if(recordId&&!current)fail('Folder not found',404);if(current?.builtin){s.folderNames={...s.folderNames,[recordId]:name};audit(s,user,'Renamed','folders',recordId);return {...current,name};}const f=recordId?s.folders.find(r=>r.id===recordId):{id:id()};f.name=name;if(!recordId)s.folders.push(f);audit(s,user,recordId?'Renamed':'Created','folders',f.id);return f;});return ctx.send(res,200,folder); }
      if(kind==='dashboard') { const s=await store.read(),co=url.searchParams.get('companyId'),docs=s.documents.filter(d=>tracked(s,d)&&(!co||d.companyId===co)).map(d=>documentView(s,d));
        const count=k=>s[k].filter(r=>active(r)&&(!co||r.companyId===co)).length;
        return ctx.send(res,200,{kpis:[count('employees'),count('vehicles'),docs.filter(isLicense).length,count('agreements'),docs.filter(d=>d.days!==null&&d.days>=0&&d.days<=30).length],documents:docs,cheques:s.cheques.filter(r=>active(r)&&(!co||r.companyId===co)&&r.chequeDate>=dateOnly()).sort((a,b)=>a.chequeDate.localeCompare(b.chequeDate)).slice(0,8),revision:s.revision});
      }
      if(kind==='audit'&&req.method==='GET')return ctx.send(res,200,{records:(await store.read()).audit.slice(0,150)});
      if(kind==='bulk-download'&&req.method==='POST'){
        const b=await ctx.readJson(req),s=await store.read();if(!Array.isArray(b.ids)||!b.ids.length||b.ids.length>50)fail('Select up to 50 documents');
        const documents=b.ids.map(value=>s.documents.find(d=>d.id===value));if(documents.some(d=>!d))fail('Document not found',404);
        const ids=[...new Set(documents.flatMap(d=>d.attachmentIds||[]))],entries=ids.map(value=>s.files.find(f=>f.id===value));if(!entries.length)fail('Selected documents have no attachments');if(entries.some(f=>!f)||entries.reduce((n,f)=>n+f.size,0)>75*1024*1024)fail('Download up to 75 MB at a time');
        const files=[];for(const f of entries)files.push({name:f.name,bytes:await ctx.readFile(f.storedName)});const zipped=zipFiles(files);await store.mutate(s=>{for(const d of documents)audit(s,user,'Bulk Downloaded','documents',d.id);});res.writeHead(200,{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="administration-documents.zip"','Content-Length':zipped.length});return res.end(zipped);
      }
      if(!fields[kind])fail('Not found',404);
      if(req.method==='GET') { const s=await store.read(),all=kind==='companies'?await companies(s):s[kind];
        if(recordId) { const r=all.find(r=>r.id===recordId);if(!r)fail('Record not found',404);if(kind==='documents')await store.mutate(s=>audit(s,user,'Viewed','documents',recordId));return ctx.send(res,200,{record:kind==='documents'?{...r,name:employeeDocumentName(r)}:r,documents:s.documents.filter(d=>d.relatedType===kind&&d.relatedId===recordId&&active(d)).map(d=>documentView(s,d)),services:kind==='vehicles'?s.services.filter(v=>v.vehicleId===recordId&&active(v)):[],cheques:kind==='agreements'?s.cheques.filter(v=>v.agreementId===recordId&&active(v)):[],files:s.files.filter(f=>f.id===r.photoId||f.id===r.logoId||r.attachmentIds?.includes(f.id)).map(({storedName,...f})=>f)}); }
        const co=url.searchParams.get('companyId'),q=text(url.searchParams.get('q')).toLowerCase(),status=url.searchParams.get('status'),relatedType=url.searchParams.get('relatedType'),relatedId=url.searchParams.get('relatedId');
        const source=all.filter(r=>(url.searchParams.get('archive')==='true'?!!r.archivedAt:active(r))&&(!co||(kind==='companies'?r.id:r.companyId)===co)&&(!relatedType||r.relatedType===relatedType)&&(!relatedId||r.relatedId===relatedId));
        let records=source.map(r=>kind==='documents'?documentView(s,r):{...r});
        if(['employees','vehicles','companies'].includes(kind))records=records.map(r=>({...r,documents:s.documents.filter(d=>active(d)&&d.relatedType===kind&&d.relatedId===r.id).map(d=>documentView(s,d))}));
        const kpis=kind==='documents'?[source.length,records.filter(r=>r.status==='Valid').length,records.filter(r=>r.days>=0&&r.days!==null&&r.days<=30).length,records.filter(r=>r.days<0).length,visibleFolders(s).length]:kind==='companies'?[source.length,s.documents.filter(d=>active(d)&&isLicense(d)&&(!co||d.companyId===co)).length,records.filter(r=>r.documents.some(d=>d.days!==null&&d.days>=0&&d.days<=30)).length,records.filter(r=>r.documents.some(d=>d.days<0)).length,s.documents.filter(d=>active(d)&&d.relatedType==='companies'&&(!co||d.companyId===co)).length]:kind==='agreements'?[source.length,source.filter(r=>r.status==='Active').length,source.filter(r=>{const e=expiry(r);return e.days!==null&&e.days>=0&&e.days<=30;}).length,s.cheques.filter(c=>active(c)&&c.chequeDate>=dateOnly()&&(!co||c.companyId===co)).length,source.filter(r=>expiry(r).days<0).length]:[source.length,source.filter(r=>r.status==='Active').length,source.filter(r=>r.status===(kind==='vehicles'?'In Service':'Inactive')).length,records.filter(r=>r.documents?.some(d=>d.days!==null&&d.days>=0&&d.days<=30)).length,records.filter(r=>r.documents?.some(d=>d.days<0)).length];
        records=records.filter(r=>(!q||Object.values(r).some(v=>typeof v==='string'&&v.toLowerCase().includes(q))||r.documents?.some(d=>text(d.reference).toLowerCase().includes(q)))&&(!status||r.status===status||status==='expiring'&&(r.documents?.some(d=>d.days!==null&&d.days>=0&&d.days<=30)||kind==='documents'&&r.days!==null&&r.days>=0&&r.days<=30||kind==='agreements'&&expiry(r).days!==null&&expiry(r).days>=0&&expiry(r).days<=30)||status==='expired'&&(r.documents?.some(d=>d.days<0)||kind==='documents'&&r.days<0||kind==='agreements'&&expiry(r).days<0))&&(!relatedType||r.relatedType===relatedType)&&(!relatedId||r.relatedId===relatedId)&&(!url.searchParams.get('folderId')||r.folderId===url.searchParams.get('folderId'))&&(!url.searchParams.get('from')||r.expiryDate>=url.searchParams.get('from'))&&(!url.searchParams.get('to')||r.expiryDate<=url.searchParams.get('to')));
        records.sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||'')||text(a.name).localeCompare(text(b.name)));const total=records.length,limit=Math.min(100,Math.max(1,Number(url.searchParams.get('limit'))||20)),page=Math.max(1,Number(url.searchParams.get('page'))||1); return ctx.send(res,200,{records:records.slice((page-1)*limit,page*limit),total,page,limit,kpis,folderCounts:kind==='documents'?Object.fromEntries([...categories.map((_,i)=>'default-'+i),...s.folders.map(f=>f.id)].map(key=>[key,source.filter(d=>d.folderId===key).length])):undefined,revision:s.revision});
      }
      const b=req.method==='DELETE'?{}:await ctx.readJson(req),known=await companies(await store.read());
      const record=await store.mutate(s=>{
        const existing=recordId?(kind==='companies'?s.companies.find(r=>r.id===recordId)||known.find(r=>r.id===recordId):s[kind].find(r=>r.id===recordId)):null;
        if(recordId&&!existing)fail('Record not found',404);
        if(b.updatedAt&&existing?.updatedAt!==b.updatedAt)fail('This record changed. Reopen it before saving.',409);
        if(!recordId&&b.requestId){const saved=s[kind].find(r=>r.requestId===b.requestId);if(saved)return saved;}
        if(req.method==='DELETE'||parts[2]==='restore') { if(kind==='companies'&&req.method==='DELETE'&&['employees','vehicles','agreements','documents'].some(k=>s[k].some(r=>active(r)&&r.companyId===recordId)))fail('Archive or reassign this company’s active records first');existing.archivedAt=req.method==='DELETE'?new Date().toISOString():null;existing.updatedAt=new Date().toISOString();if(kind==='companies'&&!s.companies.some(c=>c.id===recordId))s.companies.push(existing);audit(s,user,req.method==='DELETE'?'Archived':'Restored',kind,recordId);return existing; }
        if(!['POST','PUT'].includes(req.method))fail('Method not allowed',405);
        const normalized=validate(s,kind,b,existing,known),now=new Date().toISOString(),r={...existing,...normalized,id:existing?.id||id(),updatedAt:now,createdAt:existing?.createdAt||now,requestId:existing?.requestId||text(b.requestId)};
        if(kind==='documents') {
          const attachmentIds=b.attachmentIds===undefined?existing?.attachmentIds||[]:safeFiles(s,b.attachmentIds);const renewing=parts[2]==='renew';if(renewing&&!attachmentIds.length)fail('Attach the renewed document');
          if(!existing||renewing){r.versions=[...(existing?.versions||[]),...(existing?[{versionId:existing.currentVersionId,name:existing.name,reference:existing.reference,type:existing.type,details:existing.details,remarks:existing.remarks,issueDate:existing.issueDate,expiryDate:existing.expiryDate,noExpiry:existing.noExpiry,attachmentIds:existing.attachmentIds,at:now,by:user.name}]:[])];r.currentVersionId=id();}
          else {r.versions=existing.versions||[];r.currentVersionId=existing.currentVersionId;if(JSON.stringify(attachmentIds)!==JSON.stringify(existing.attachmentIds))fail('Use Renew / Replace to preserve the previous document files');}
          r.attachmentIds=attachmentIds;
          if(r.sourceAgreementId){const agreement=s.agreements.find(a=>a.id===r.sourceAgreementId);if(agreement){agreement.startDate=r.issueDate;agreement.expiryDate=r.expiryDate;agreement.updatedAt=now;}}
        }
        if(!existing&&kind==='employees'&&!r.employeeNo){s.sequence.employee=(s.sequence.employee||0)+1;r.employeeNo='EMP-'+String(s.sequence.employee).padStart(4,'0');while(s.employees.some(e=>e.employeeNo===r.employeeNo)){s.sequence.employee++;r.employeeNo='EMP-'+String(s.sequence.employee).padStart(4,'0');}}
        if(!existing&&kind==='agreements'){s.sequence.agreement=(s.sequence.agreement||0)+1;r.reference='AGR-'+String(s.sequence.agreement).padStart(4,'0');}
        const at=s[kind].findIndex(v=>v.id===r.id);if(at<0)s[kind].push(r);else s[kind][at]=r;
        // Save the profile and all reviewed identity documents in one transaction.
        // Combined files share attachment IDs; their bytes are never duplicated.
        if(kind==='employees'&&(b.additionalDocuments!==undefined||b.initialDocuments!==undefined||b.initialDocument)){
          const documents=b.additionalDocuments!==undefined?b.additionalDocuments:b.initialDocuments!==undefined?b.initialDocuments:[b.initialDocument];
          if(!Array.isArray(documents)||documents.length>3)fail('Provide up to three identity documents: Emirates ID, Passport and Visa');
          const seen=new Set();
          for(const source of documents){
            if(!source||!['Emirates ID','Passport','Visa'].includes(source.type))fail('Select an identity document type');
            if(seen.has(source.type))fail('Use one reviewed record per identity document type');seen.add(source.type);
            const input={...source,companyId:r.companyId,relatedType:'employees',relatedId:r.id,name:r.name};
            const doc=validate(s,'documents',input,null,known),attachmentIds=safeFiles(s,input.attachmentIds||[]),documentId=id();
            s.documents.push({...doc,id:documentId,attachmentIds,versions:[],currentVersionId:id(),createdAt:now,updatedAt:now});audit(s,user,'Created','documents',documentId);
          }
        }
        // An agreement's dates are a document record even before its PDF is uploaded.
        // The same ID is used by the profile, document library and expiry dashboard.
        if(kind==='agreements') {
          s.deletedFolderIds=(s.deletedFolderIds||[]).filter(id=>id!=='default-2');
          let doc=s.documents.find(d=>d.sourceAgreementId===r.id);const hadDocument=!!doc;
          if(!doc){doc={id:id(),sourceAgreementId:r.id,type:'Rental Agreement',relatedType:'agreements',relatedId:r.id,attachmentIds:[],versions:[],currentVersionId:id(),createdAt:now};s.documents.push(doc);}
          const contractAttachments=b.contractAttachmentIds===undefined?doc.attachmentIds:safeFiles(s,b.contractAttachmentIds),filesChanged=JSON.stringify(contractAttachments)!==JSON.stringify(doc.attachmentIds);
          if(hadDocument&&(doc.expiryDate&&doc.expiryDate!==r.expiryDate||filesChanged)){doc.versions.push({versionId:doc.currentVersionId,name:doc.name,reference:doc.reference,issueDate:doc.issueDate,expiryDate:doc.expiryDate,attachmentIds:doc.attachmentIds,at:now,by:user.name});doc.currentVersionId=id();}
          Object.assign(doc,{attachmentIds:contractAttachments,name:r.name+' · Rental Agreement',reference:r.reference,companyId:r.companyId,issueDate:r.startDate||'',expiryDate:r.expiryDate||'',folderId:'default-2',noExpiry:false,updatedAt:now});
        }
        pruneNotifications(s);audit(s,user,existing?(parts[2]==='renew'?'Renewed':'Updated'):'Created',kind,r.id);return r;
      });
      let warning;
      if(kind==='companies'&&record.masterKey&&req.method!=='DELETE')try{await ctx.syncCompany?.(record,(await store.read()).files.find(f=>f.id===record.logoId));}catch{warning='Administration profile saved. Shared company details could not be synchronized; retry the company edit when the Settings service is available.';}
      return ctx.send(res,200,{record,warning});
    }catch(error){return ctx.send(res,error.status||500,{error:error.status?error.message:'Administration could not complete this operation. Please retry.'});}
  }
  async function cron(req,res) { const secret=process.env.CRON_SECRET;if(!secret||req.headers.authorization!==`Bearer ${secret}`)return ctx.send(res,401,{error:'Unauthorized'});try{return ctx.send(res,200,await reminders());}catch(error){return ctx.send(res,error.status||503,{error:'Administration reminders could not run. Check storage configuration.'});} }
  return {route,cron,store,reminders};
}
module.exports={createAdministration,expiry,dateOnly,validDate,zipFiles};
