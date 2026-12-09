const crypto = require('crypto');
const fail = (message,status=400) => { throw Object.assign(new Error(message),{status}); };
const supported = kind => ['employees','documents'].includes(kind);
function fileIds(record) {
  const ids=new Set();
  const visit=value=>{if(!value||typeof value!=='object')return;for(const key of ['photoId','logoId'])if(value[key])ids.add(value[key]);for(const id of value.attachmentIds||[])ids.add(id);for(const version of value.versions||[])visit(version);};
  visit(record);return ids;
}
function referencedFileIds(state) {
  const ids=new Set();for(const kind of ['companies','employees','vehicles','agreements','documents','services','cheques'])for(const record of state[kind]||[])for(const id of fileIds(record))ids.add(id);return ids;
}
function planDeletion(state,kind,recordId) {
  if(!supported(kind))fail('Permanent deletion is available for employees and documents only.');
  const record=state[kind].find(r=>r.id===recordId);if(!record)fail('Record not found',404);
  const documents=kind==='employees'?state.documents.filter(d=>d.relatedType==='employees'&&d.relatedId===recordId):[record];
  const documentIds=new Set(documents.map(d=>d.id)),candidates=new Set([...fileIds(record),...documents.flatMap(d=>[...fileIds(d)])]);
  const remaining={...state,documents:state.documents.filter(d=>!documentIds.has(d.id)),employees:kind==='employees'?state.employees.filter(e=>e.id!==recordId):state.employees};
  const references=referencedFileIds(remaining),unused=state.files.filter(file=>candidates.has(file.id)&&!references.has(file.id));
  const drivers=kind==='employees'?state.vehicles.filter(v=>v.driverId===recordId).map(v=>v.id).sort():[];
  const fingerprint=crypto.createHash('sha256').update(JSON.stringify({kind,record,documents:documents.slice().sort((a,b)=>a.id.localeCompare(b.id)),drivers})).digest('hex');
  return {record,documents,unused,candidates,drivers,fingerprint,documentIds};
}
function previewDeletion(state,kind,recordId) {
  const p=planDeletion(state,kind,recordId);
  return {kind,recordId,name:p.record.name||p.record.employeeNo||'Document',fingerprint:p.fingerprint,documentCount:p.documents.length,archivedDocumentCount:p.documents.filter(d=>d.archivedAt).length,versionCount:p.documents.reduce((n,d)=>n+(d.versions||[]).length,0),fileCount:p.unused.length,sharedFileCount:[...p.candidates].filter(id=>state.files.some(f=>f.id===id)&&!p.unused.some(f=>f.id===id)).length,assignedVehicleCount:p.drivers.length};
}
function stageDeletion(state,kind,recordId,body,user,audit) {
  if(!supported(kind))fail('Permanent deletion is available for employees and documents only.');
  if(body?.confirmed!==true||!body.fingerprint)fail('Review and confirm permanent deletion first.');
  const operationKey=kind+':'+recordId;
  if(!state[kind].some(r=>r.id===recordId)){
    if(state.audit.some(a=>a.action==='Permanently Deleted'&&a.kind===kind&&a.recordId===recordId))return {deleted:true,alreadyDeleted:true,operationKey};
    fail('Record not found',404);
  }
  const p=planDeletion(state,kind,recordId);
  if(body.fingerprint!==p.fingerprint)fail('This record or its linked documents changed. Close this dialog and review the deletion details again.',409);
  state.documents=state.documents.filter(d=>!p.documentIds.has(d.id));
  if(kind==='employees'){
    state.employees=state.employees.filter(e=>e.id!==recordId);
    for(const vehicle of state.vehicles)if(vehicle.driverId===recordId){vehicle.driverId='';vehicle.updatedAt=new Date().toISOString();}
  }
  state.notifications=state.notifications.filter(n=>!p.documentIds.has(n.documentId));
  state.notificationHistory=state.notificationHistory.filter(n=>!p.documentIds.has(n.documentId));
  const removeIds=new Set(p.unused.map(f=>f.id));state.files=state.files.filter(f=>!removeIds.has(f.id));
  state.pendingFileDeletes=state.pendingFileDeletes||[];
  for(const file of p.unused)if(!state.pendingFileDeletes.some(pending=>pending.fileId===file.id))state.pendingFileDeletes.push({fileId:file.id,storedName:file.storedName,operationKey,queuedAt:new Date().toISOString()});
  for(const document of p.documents)audit(state,user,'Permanently Deleted','documents',document.id);
  if(kind==='employees')audit(state,user,'Permanently Deleted',kind,recordId);
  return {deleted:true,operationKey,documentCount:p.documents.length,filesToRemove:p.unused.length,sharedFilesPreserved:[...p.candidates].filter(id=>!removeIds.has(id)).length};
}
function createDeletionCleanup({store,deleteFile}) {
  async function cleanup(operationKey) {
    const state=await store.read(),pending=(state.pendingFileDeletes||[]).filter(p=>!operationKey||p.operationKey===operationKey),references=referencedFileIds(state),completed=new Set();
    if(!pending.length)return {filesRemoved:0,filesPending:0};
    let cursor=0;
    const work=async()=>{while(cursor<Math.min(pending.length,100)){const entry=pending[cursor++];if(references.has(entry.fileId))continue;try{if(typeof deleteFile!=='function')throw Error('File deletion is unavailable');await deleteFile(entry.storedName);completed.add(entry.fileId);}catch{/* Retry from the durable queue; deleted file IDs are already inaccessible. */}}};
    await Promise.all(Array.from({length:Math.min(4,pending.length)},work));
    if(completed.size)await store.mutate(s=>{s.pendingFileDeletes=(s.pendingFileDeletes||[]).filter(p=>!completed.has(p.fileId));});
    const latest=await store.read();return {filesRemoved:completed.size,filesPending:(latest.pendingFileDeletes||[]).filter(p=>!operationKey||p.operationKey===operationKey).length};
  }
  return {cleanup};
}
module.exports={supported,previewDeletion,stageDeletion,createDeletionCleanup};
