(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.quotationGroups=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const status=quote=>String(quote.status||'').trim().toLowerCase().replace(/[\s_-]+/g,'');
 const base=quote=>String(quote.baseQuotationNo||quote.no||quote.quotationNo||'').trim().replace(/-R\d+$/i,'');
 const revision=quote=>{const match=String(quote.no||quote.quotationNo||'').match(/-R(\d+)$/i);return match?Number(match[1]):Number(quote.revisionNo)||0;};
 const key=quote=>base(quote).toLowerCase()||'id:'+String(quote.id||'');
 const approved=quote=>['approved','won','confirmed','accepted'].includes(status(quote));
 const issued=quote=>['sent','quotationsent','approved','won','confirmed','accepted','lost','rejected'].includes(status(quote));
 function group(quotations){
  const groups=new Map();
  quotations.forEach((quote,index)=>{const id=base(quote)?key(quote):'id:'+String(quote.id||index);if(!groups.has(id))groups.set(id,{key:id,versions:[]});groups.get(id).versions.push(quote);});
  return [...groups.values()].map(entry=>{const versions=[...entry.versions].sort((a,b)=>revision(b)-revision(a)||(Date.parse(b.createdAt||b.updatedAt)||0)-(Date.parse(a.createdAt||a.updatedAt)||0));return {...entry,versions,latest:versions[0],history:versions.slice(1),issued:versions.find(issued)||null,approved:versions.find(approved)||null};});
 }
 function metrics(groups){
  let totalValue=0,pendingDrafts=0,won=0,sent=0;
  for(const entry of groups){if(!issued(entry.latest)&&['','draft','revised','pending','pendingdraft'].includes(status(entry.latest)))pendingDrafts++;if(entry.issued){const amount=Number(entry.issued.amount);if(Number.isFinite(amount))totalValue+=amount;if(approved(entry.issued))won++;if(['sent','quotationsent'].includes(status(entry.issued)))sent++;}}
  return {totalValue,pendingDrafts,conversionRate:groups.length?won/groups.length*100:0,sent,groups:groups.length};
 }
 function matches(quote,query='',tab='all'){
  const text=[quote.no,quote.quotationNo,quote.customer,quote.project,quote.location,quote.status,quote.salesperson,quote.salesPerson,quote.preparedBy,...(Array.isArray(quote.items)?quote.items.map(item=>item?.description||''):[])].join(' ').toLowerCase();
  return (!query.trim()||text.includes(query.trim().toLowerCase()))&&(tab==='all'||status(quote)===String(tab).toLowerCase());
 }
 function filter(groups,query='',tab='all'){
  const active=!!query.trim()||tab!=='all';
  return groups.flatMap(entry=>{const matching=entry.versions.filter(quote=>matches(quote,query,tab));if(!matching.length)return [];return [{...entry,visibleHistory:entry.history,historyMatch:active&&!matching.includes(entry.latest)}];});
 }
 return {base,revision,key,status,approved,issued,group,metrics,matches,filter};
});
