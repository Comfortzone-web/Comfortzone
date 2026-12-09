(() => {
  'use strict';
  const definitions=[{key:'eid',type:'Emirates ID',extra:[['issuePlace','Issue Place'],['occupation','Occupation']]},{key:'passport',type:'Passport',extra:[['country','Country of issue']]},{key:'visa',type:'Visa',extra:[]}];
  function render({field,icon,existingDocuments=[]}) {
    const saved=new Map(existingDocuments.map(doc=>[doc.type,doc]));
    return `<details class="adm-employee-documents" data-employee-documents><summary class="adm-employee-documents-summary">${icon('documents')}<strong>Employee Documents</strong><small>Upload and manage identity documents</small></summary><div class="adm-employee-documents-body">
      <div class="adm-employee-upload-bar"><p class="adm-help">PDF, JPG or PNG · up to 8 files, 15 MB each. Front/back copies and combined PDFs are supported. Review the extracted details before saving.</p><div class="adm-employee-upload-actions"><label class="adm-btn primary adm-employee-file-picker">${icon('plus')}Upload Documents<input type="file" data-employee-files multiple accept=".pdf,.jpg,.jpeg,.png" aria-label="Upload employee documents"></label><button type="button" class="adm-btn" data-employee-reread>${icon('renew')}Read Documents</button></div></div>
      <div class="adm-employee-upload-status" role="status" aria-live="polite"></div><div class="adm-employee-source-files"></div>
      <div class="adm-employee-document-grid">${definitions.map(d=>{const existing=saved.get(d.type);return `<details class="adm-employee-document-card ${existing?'adm-identity-saved':''}" data-identity-key="${d.key}"><summary>${icon('documents')}<strong>${d.type}</strong><small data-identity-count>${existing?'Saved':'No file selected'}</small></summary><div class="adm-form-grid">${field(`employeeDoc_${d.key}_reference`,`${d.type} number`,existing?.reference||'')}${field(`employeeDoc_${d.key}_holderName`,'Name on document',existing?.details?.holderName||'')}${field(`employeeDoc_${d.key}_issueDate`,'Issue date',existing?.issueDate||'','date')}${field(`employeeDoc_${d.key}_expiryDate`,'Expiry date',existing?.expiryDate||'','date')}${d.extra.map(([key,label])=>field(`employeeDoc_${d.key}_${key}`,label,existing?.details?.[key]||'')).join('')}</div><div class="adm-identity-attachments"><small>${existing?'Saved attachments':'Attachments saved with this document'}</small><div data-identity-attachments></div></div><p class="adm-identity-review-note">${existing?'Already saved. To change this document, use Renew / Replace from the profile’s Documents tab.':''}</p></details>`;}).join('')}</div>
      <p class="adm-help">Saving the employee also saves each reviewed document in their profile and the Documents library. Shared files are stored once.</p>
    </div></details>`;
  }
  function bind(dialog,{api,esc,icon,companies=[],existingDocuments=[]}) {
    const root=dialog.querySelector('[data-employee-documents]');if(!root)return null;
    const form=dialog.querySelector('form'),fileInput=root.querySelector('[data-employee-files]'),readButton=root.querySelector('[data-employee-reread]'),status=root.querySelector('.adm-employee-upload-status');
    const saved=new Map(existingDocuments.map(doc=>[doc.type,doc])),allSaved=definitions.every(doc=>saved.has(doc.type));
    const files=[],documents=new Map(definitions.map(d=>[d.key,{...d,existing:saved.get(d.type),attachments:new Set(),details:{}}]));let busy=false;
    const control=(key,field)=>form.elements[`employeeDoc_${key}_${field}`];
    const normalize=value=>String(value||'').normalize('NFKC').toUpperCase().replace(/[^\p{L}\p{N}]/gu,'');
    const card=key=>root.querySelector(`[data-identity-key="${key}"]`);
    function setBusy(value){busy=value;root.dataset.uploading=String(value);fileInput.disabled=value||allSaved;readButton.disabled=value||allSaved;readButton.setAttribute('aria-busy',String(value));for(const button of root.querySelectorAll('[data-remove-source], [data-file-assignment]'))button.disabled=value;}
    function renderFiles(){
      root.querySelector('.adm-employee-source-files').innerHTML=files.map(f=>`<div class="adm-employee-source"><button type="button" class="adm-file-link" data-file="${f.id}" title="${esc(f.name)}">${icon('eye')}<span>${esc(f.name)}</span></button><small>${esc(f.status||'Uploaded')}</small><button type="button" class="adm-icon-btn" data-remove-source="${f.id}" ${busy?'disabled':''} aria-label="Remove ${esc(f.name)}">${icon('close')}</button></div>`).join('');
      for(const doc of documents.values()){
        if(doc.existing){
          const section=card(doc.key);section.querySelector('[data-identity-count]').textContent='Saved';
          section.querySelector('[data-identity-attachments]').innerHTML=(doc.existing.attachmentIds||[]).map(id=>`<button type="button" class="adm-file-link" data-file="${esc(id)}">${icon('eye')}View saved file</button>`).join('')||'<span class="adm-muted">No attachment saved.</span>';
          for(const input of section.querySelectorAll('input,select,textarea'))input.disabled=true;
          continue;
        }
        const section=card(doc.key);section.querySelector('[data-identity-count]').textContent=doc.attachments.size?doc.attachments.size+' file'+(doc.attachments.size===1?'':'s'):'No file selected';
        section.querySelector('[data-identity-attachments]').innerHTML=files.length?files.map(f=>`<label><input type="checkbox" data-file-assignment="${doc.key}" data-source-id="${f.id}" ${doc.attachments.has(f.id)?'checked':''} ${busy?'disabled':''}><span title="${esc(f.name)}">${esc(f.name)}</span></label>`).join(''):'<span class="adm-muted">Upload documents above, or enter details manually.</span>';
      }
    }
    function fill(input,value,uncertain=false){if(!input||!value)return;const current=String(input.value||'').trim();if(current)return;if(input.tagName==='SELECT'){const option=Array.from(input.options).find(option=>normalize(option.value)===normalize(value));if(!option)return;value=option.value;}input.value=value;input.classList.add('adm-extracted');input.classList.toggle('uncertain',uncertain);}
    function applyReading(file,result){
      if(result.warning){file.status=result.warning;return;}
      const readings=Array.isArray(result.documents)?result.documents:result.extracted?.type?[result.extracted]:[];
      if(!readings.length){file.status='Choose its document type below and enter details manually.';return;}
      const matched=[];
      for(const reading of readings){
        const definition=definitions.find(d=>d.type.toLowerCase()===String(reading.type||'').toLowerCase());if(!definition)continue;
        const doc=documents.get(definition.key),section=card(doc.key);if(doc.existing){file.status=doc.type+' is already saved. Add missing document types here; renew existing documents from the profile.';continue;}const existing=control(doc.key,'reference').value;
        if(existing&&reading.reference&&normalize(existing)!==normalize(reading.reference)){file.status='Different '+doc.type+' number detected. Review this file and select the correct attachment manually.';section.querySelector('.adm-identity-review-note').textContent='A different document number was read. Existing details were kept; review before attaching this file.';section.open=true;continue;}
        doc.attachments.add(file.id);section.open=true;matched.push(doc.type);
        const uncertain=reading.uncertainFields||[];
        for(const key of ['reference','issueDate','expiryDate','issuePlace','occupation','country','visaType'])fill(control(doc.key,key),reading[key],uncertain.includes(key));
        const orderedName=doc.type==='Passport'?[reading.givenName,reading.surname].map(value=>String(value||'').trim()).filter(Boolean).join(' ')||reading.name:reading.name;
        fill(control(doc.key,'holderName'),orderedName,uncertain.some(key=>['name','givenName','surname'].includes(key)));
        for(const key of ['givenName','surname','nationality','birthDate','gender','issuePlace','occupation','employerName','companyName'])if(reading[key])doc.details[key]=reading[key];
        fill(form.elements.name,orderedName,uncertain.includes('name'));
        for(const key of ['nationality','birthDate','gender'])fill(form.elements[key],reading[key],uncertain.includes(key));
        fill(form.elements.designation,reading.occupation,uncertain.includes('occupation'));
        const employer=reading.employerName||reading.companyName||'';let employerNote='';
        if(form.elements.companyId&&(employer||doc.type==='Emirates ID')){
          const match=window.administrationCompanyMatching.matchCompany(employer,companies);form.elements.companyId.value=match.company?.id||'';form.elements.companyId.dispatchEvent(new Event('change'));form.elements.companyId.classList.toggle('adm-extracted',!!match.company);
          employerNote=match.company?'Employer matched to '+match.company.name+'.':(match.status==='ambiguous'?'Employer matches multiple companies. ':employer?'No matching company for '+employer+'. ':'Employer could not be read. ')+'Select company manually.';
        }
        section.querySelector('.adm-identity-review-note').textContent=(uncertain.length?'Review unclear or missing fields: '+uncertain.join(', '):'AI-filled details - please verify the number and dates.')+(employerNote?' '+employerNote:'');
        for(const key of ['reference','issueDate','expiryDate'])control(doc.key,key).classList.toggle('adm-missing',!control(doc.key,key).value);
      }
      if(matched.length)file.status='Read: '+[...new Set(matched)].join(', ');else if(!file.status)file.status='Choose its document type below.';
    }
    async function readFiles(selected){
      for(const [index,file]of selected.entries()){
        status.textContent=`Reading ${index+1} of ${selected.length}: ${file.name}…`;file.status='Reading…';renderFiles();
        try {const response=await api('files/'+file.id+'/extract',{method:'POST',body:JSON.stringify({mode:'employee-identity'})});applyReading(file,response);}
        catch(error){file.status='Could not read: '+error.message+'. Enter details manually or retry.';}
        renderFiles();
      }
      status.textContent='Ready for review. Check the matching documents and extracted details below.';
    }
    fileInput.onchange=async()=>{
      const selected=Array.from(fileInput.files);if(!selected.length||busy)return;
      if(files.length+selected.length>8){status.textContent='Upload up to 8 files for one employee.';fileInput.value='';return;}
      setBusy(true);const added=[],errors=[];
      try{
        for(const [index,file]of selected.entries()){
          if(!/\.(pdf|jpe?g|png)$/i.test(file.name)||file.size>15*1024*1024){errors.push(file.name+': use PDF, JPG or PNG up to 15 MB.');continue;}
          status.textContent=`Uploading ${index+1} of ${selected.length}: ${file.name}…`;
          const body=new FormData();body.append('file',file);body.append('purpose','employee-identity');
          try {const result=await api('files',{method:'POST',body});for(const meta of result.files){const uploaded={...meta,status:'Uploaded'};files.push(uploaded);added.push(uploaded);}renderFiles();}
          catch(error){errors.push('Upload failed: '+file.name+' · '+error.message);}
        }
        if(added.length)await readFiles(added);if(errors.length)status.textContent=(added.length?'Uploaded files are ready for review. ':'')+errors.join(' ');
      }finally{setBusy(false);fileInput.value='';}
    };
    readButton.onclick=async()=>{if(busy)return;if(!files.length){status.textContent='Upload at least one document first.';return;}setBusy(true);try{await readFiles(files);}finally{setBusy(false);}};
    root.addEventListener('click',event=>{const button=event.target.closest('[data-remove-source]');if(!button||busy)return;const at=files.findIndex(f=>f.id===button.dataset.removeSource);if(at<0)return;files.splice(at,1);for(const doc of documents.values())doc.attachments.delete(button.dataset.removeSource);renderFiles();status.textContent='Attachment removed. Reviewed field values are retained and can be edited.';});
    root.addEventListener('change',event=>{const input=event.target.closest('[data-file-assignment]');if(!input)return;const doc=documents.get(input.dataset.fileAssignment);if(input.checked)doc.attachments.add(input.dataset.sourceId);else doc.attachments.delete(input.dataset.sourceId);card(doc.key).querySelector('[data-identity-count]').textContent=doc.attachments.size?doc.attachments.size+' file'+(doc.attachments.size===1?'':'s'):'No file selected';});
    renderFiles();setBusy(false);if(allSaved)status.textContent='Emirates ID, Passport and Visa are already saved. Use Renew / Replace from the profile’s Documents tab to update them.';
    return {collect(){
      if(busy)throw Error('Wait for document uploading and AI reading to finish.');
      const unmatched=files.filter(f=>!Array.from(documents.values()).some(doc=>doc.attachments.has(f.id)));
      if(unmatched.length)throw Error('Choose Emirates ID, Passport or Visa attachments for: '+unmatched.map(f=>f.name).join(', ')+'. You can also remove unrelated files.');
      return Array.from(documents.values()).filter(doc=>!doc.existing).map(doc=>({type:doc.type,reference:control(doc.key,'reference').value,issueDate:control(doc.key,'issueDate').value,expiryDate:control(doc.key,'expiryDate').value,attachmentIds:[...doc.attachments],details:{...doc.details,holderName:control(doc.key,'holderName').value,...Object.fromEntries(doc.extra.map(([key])=>[key,control(doc.key,key).value]))}})).filter(doc=>doc.attachmentIds.length||doc.reference||doc.issueDate||doc.expiryDate||doc.details.holderName);
    }};
  }
  window.administrationEmployeeDocuments={render,bind};
})();
