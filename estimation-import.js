'use strict';
const D=require('./estimation-domain');
const aliases={category:['category','section','worksection','trade'],description:['productdescription','productmaterialdescription','materialworkdescription','materialsworkdescription','materialdescription','materialsdescription','workdescription','itemdescription','descriptionofwork','description','product','productname','material','materials','materialname','item','itemname','particulars'],unit:['unit','units','uom'],qty:['qty','quantity','boqqty','boqquantity'],supplyRate:['supplyrate','supplyrateaed','materialsupplyrate','materialrate'],installRate:['installationrate','installrate','installationrateaed','installrateaed','labourrate','laborrate'],supplier:['supplier']};
const norm=v=>String(v??'').toLowerCase().replace(/[^a-z]/g,'');
const numeric=(v,nullable)=>{const text=String(v??'').trim().replace(/,/g,'').replace(/^AED\s*/i,'').trim();return D.number(text,nullable);};
function previewRows(rows,prices,kind){
 const flexible=kind==='boq';
 const header=rows.findIndex(r=>r.some(v=>aliases.description.includes(norm(v))));
 if(header<0&&!flexible)D.fail('A Product Description or Description column is required.');
 let columns=Object.fromEntries(Object.entries(aliases).map(([key,names])=>[key,header<0?-1:rows[header].findIndex(v=>names.includes(norm(v)))]));
 if(header<0){
  // Headerless BOQs commonly contain a serial-number column followed by names.
  const scores=[];for(const row of rows)row.forEach((v,i)=>{const text=String(v??'').trim();if(text&&!/^[\d\s.,()+\-/]+$/.test(text))scores[i]=(scores[i]||0)+1;});
  columns.description=scores.reduce((best,score,i)=>score>(scores[best]||0)?i:best,0);
 }
 const preview=[];let skipped=0;
 rows.slice(header+1).forEach((row,index)=>{
  if(!row.some(v=>String(v??'').trim()))return;
  const values=Object.fromEntries(Object.entries(columns).map(([key,i])=>[key,i<0?'':row[i]??'']));
  values.description=D.text(values.description);values.category=D.text(values.category);values.unit=D.text(values.unit);values.supplier=D.text(values.supplier);
  if(flexible&&!values.description){skipped++;return;}
  const warnings=[];let error='';
  if(!flexible&&(!values.description||!values.unit))error='Description and unit required';
  for(const field of ['qty','supplyRate','installRate']){
   try{values[field]=numeric(values[field],field!=='qty');}
   catch(e){if(flexible){values[field]=field==='qty'?0:null;warnings.push(`${field==='qty'?'Quantity':field==='supplyRate'?'Supply rate':'Installation rate'} left blank for review`);}else error=error||e.message;}
  }
  const matches=prices.filter(p=>D.key(p.description)===D.key(values.description)&&(!flexible||values.unit?D.key(p.unit)===D.key(values.unit):true)&&(!values.category||D.key(p.category)===D.key(values.category)));
  const match=matches.length===1?matches[0]:null;
  if(flexible&&match){values.unit=values.unit||match.unit;values.category=values.category||match.category;values.supplyRate=values.supplyRate??match.supplyRate;values.installRate=values.installRate??match.installRate;values.priceId=match.id;}
  values.category=values.category||'General Works';
  preview.push({...values,row:header+index+2,error,warning:warnings.join(' · '),matched:!!match,duplicate:prices.some(p=>D.duplicateKey(p)===D.duplicateKey(values))});
 });
 if(flexible&&!preview.length)D.fail('No material names found. Add a material name in at least one row.');
 return {preview,columns,skipped,headerDetected:header>=0};
}
module.exports={previewRows};
