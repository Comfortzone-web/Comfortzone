const clean=value=>String(value??'').trim().replace(/\s+/g,' ');
function passportHolderName(document={}) {
  const parts=[clean(document.givenName),clean(document.surname)].filter(Boolean);
  return parts.length?parts.join(' '):clean(document.name);
}
function normalizeIdentityReading(document) {
  if(!document||typeof document!=='object')return document;
  const normalized={...document},gender=clean(document.gender).toLowerCase();
  if(['m','male'].includes(gender))normalized.gender='Male';else if(['f','female'].includes(gender))normalized.gender='Female';
  if(clean(document.type).toLowerCase()==='passport')normalized.name=passportHolderName(document);
  if(clean(document.type).toLowerCase()==='emirates id'){
    const employer=clean(document.employerName||document.companyName);
    if(employer){normalized.employerName=employer;normalized.companyName=employer;}
  }
  return normalized;
}
function employeeDocumentName(document={}) {
  const name=String(document.name??'').trim();
  if(document.relatedType!=='employees'||!['Emirates ID','Passport','Visa'].includes(document.type))return name;
  const prefix=new RegExp('^'+document.type+'\\s*[·:–—-]\\s*','i');
  return name.replace(prefix,'').trim()||name;
}
module.exports={passportHolderName,normalizeIdentityReading,employeeDocumentName};
