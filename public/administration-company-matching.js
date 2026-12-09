(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.administrationCompanyMatching=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const legal=new Set(['llc','ltd','limited','inc','incorporated','fze','fzc','co','company','est','establishment']);
  const generic=new Set(['al','the','and','ac','tr','technical','services','service','devices','device','contracting','installation','systems','system','equipment','equipments','general','group','international']);
  function normalizeCompanyName(value){
    return String(value||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase()
      .replace(/\ba\s*[/.]\s*c\b/g,' ac ').replace(/\bl\s*\.\s*l\s*\.\s*c\.?/g,' llc ')
      .replace(/\bair\s*conditioning\b/g,' ac ').replace(/\btrading\b/g,' tr ').replace(/\btech\b/g,' technical ').replace(/\b(?:svcs|svc)\b/g,' services ')
      .replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().split(/\s+/).filter(token=>token&&!legal.has(token)).join(' ');
  }
  function similarity(a,b){
    if(a===b)return 1;if(!a||!b)return 0;let row=Array.from({length:b.length+1},(_,i)=>i);
    for(let i=1;i<=a.length;i++){const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));row=next;}
    return 1-row[b.length]/Math.max(a.length,b.length);
  }
  function scoreName(read,name){
    const a=normalizeCompanyName(read),b=normalizeCompanyName(name),compactA=a.replace(/ /g,''),compactB=b.replace(/ /g,'');
    if(!compactA||!compactB)return 0;if(compactA===compactB)return 1;
    const left=a.split(' '),right=b.split(' '),distinctA=left.filter(t=>t.length>=3&&!generic.has(t)).join(''),distinctB=right.filter(t=>t.length>=3&&!generic.has(t)).join('');
    if(distinctA===distinctB&&distinctB.length>=6)return .94;
    const anchors=right.filter(t=>t.length>=4&&!generic.has(t));
    if(!anchors.length||!anchors.some(t=>compactA.includes(t)||left.some(word=>similarity(word,t)>=.8)))return 0;
    const ordered=similarity(compactA,compactB),reordered=similarity([...left].sort().join(''),[...right].sort().join(''));
    return Math.max(ordered,reordered);
  }
  function matchCompany(read,companies=[]){
    if(!normalizeCompanyName(read))return {status:'unmatched',company:null,score:0};
    const ranked=companies.filter(c=>c.id&&c.name&&!c.archivedAt&&String(c.status||'Active').toLowerCase()!=='inactive').map(company=>({company,score:Math.max(scoreName(read,company.name),company.shortName?scoreName(read,company.shortName):0)})).sort((a,b)=>b.score-a.score);
    const best=ranked[0],next=ranked.find(candidate=>candidate.company.id!==best?.company.id);
    if(!best||best.score<.86)return {status:'unmatched',company:null,score:best?.score||0};
    if(next&&(best.score===1?next.score===1:best.score-next.score<.06))return {status:'ambiguous',company:null,score:best.score};
    return {status:'matched',company:best.company,score:best.score,approximate:best.score<1};
  }
  return {normalizeCompanyName,matchCompany};
});
