const {randomUUID}=require('crypto');
const text=value=>String(value??'').trim();
const header=value=>text(value).toLowerCase().replace(/[^a-z0-9]/g,'');
const number=value=>Number(text(value).replace(/,/g,''));
const whole=value=>{const n=number(value);if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid whole-number quantity');return n;};
function dateKey(value){const s=text(value);let m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return m.slice(1).join('-');m=s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);return m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:'';}
function snapshotHeader(rows){return rows.findIndex(row=>row.map(header).includes('cumorderqty')&&row.map(header).includes('balanceqty')&&row.map(header).includes('material'));}
function parseSupplierSnapshot(rows,{warnings=[],filename=''}={}){
 const start=snapshotHeader(rows);if(start<0)return null;
 const columns=rows[start].map(header),column=name=>columns.indexOf(name),get=(row,name)=>row[column(name)];
 const docDates=rows.slice(start+1).map(row=>number(get(row,'documentdate'))).filter(n=>n>30000&&n<80000);
 const year=docDates.length?new Date(Date.UTC(1899,11,30)+Math.max(...docDates)*86400000).getUTCFullYear():new Date().getFullYear();
 const asOf=filename.match(/as\s*of\s*(\d{1,2})\s*([a-z]{3,9})(?:\s+(20\d{2}))?/i),months=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
 const month=asOf?months.indexOf(asOf[2].slice(0,3).toLowerCase()):-1;
 const snapshotDate=asOf&&month>=0?`${asOf[3]||year}-${String(month+1).padStart(2,'0')}-${asOf[1].padStart(2,'0')}`:new Date().toISOString().slice(0,10);
 const result=[];
 for(let i=start+1;i<rows.length;i++){
  const row=rows[i];if(!text(get(row,'material')))continue;
  try{
   const model=text(get(row,'material')),sd=text(get(row,'sddocument')),sor=text(get(row,'order')),poNo=text(get(row,'customerreference')),supplierItem=text(get(row,'itemsd'));
   if(!sd||!/^5S/i.test(sor)||!poNo||!supplierItem)throw Error('SD Document, SOR, Customer Reference and Item (SD) are required');
   const orderQty=whole(get(row,'cumorderqty')),deliveredQty=whole(get(row,'deliveredqty')),supplierBalance=whole(get(row,'balanceqty'));
   const availableQty=orderQty-deliveredQty;
   if(availableQty<0)throw Error('Order, delivered and balance quantities do not reconcile');
   const rawDate=get(row,'documentdate'),serial=number(rawDate);
   const documentDate=serial>30000&&serial<80000?new Date(Date.UTC(1899,11,30)+Math.floor(serial)*86400000).toISOString().slice(0,10):dateKey(rawDate);
   const price=number(get(row,'netprice')),amount=number(get(row,'openorderitemvalue'));if(!Number.isFinite(price)||price<0||!Number.isFinite(amount)||amount<0)throw Error('Valid price and supplier amount are required');
   result.push({id:randomUUID(),sourceKey:[sd,sor,poNo,supplierItem,model].join('|'),sd,sor,poNo,supplierItem,model,documentDate,project:'',plant:'',orderQty,confirmedQty:availableQty,priceCents:Math.round(price*100),supplierPriceRaw:text(get(row,'netprice')),supplierAmountRaw:text(get(row,'openorderitemvalue')),supplierAmountCents:Math.round(amount*100),opening:true,snapshotDate,snapshotOrderQty:orderQty,snapshotDeliveredQty:deliveredQty,snapshotSupplierBalance:supplierBalance,snapshotAvailableQty:availableQty,staffBalanceUsed:false,staffRemarks:text(get(row,'remarks')),excelRow:row.excelRow||i+1});
  }catch(error){warnings.push({row:row.excelRow||i+1,model:text(get(row,'material')),qty:null,amountCents:null,missing:[error.message],message:'Row skipped: '+error.message});}
 }
 return result;
}
function applySupplierSnapshot(state,row,old,balances){
 const prior=old?balances(state).lines.find(line=>line.id===old.id):null;
 if(old?.snapshotDate&&old.snapshotDate>row.snapshotDate)throw Error('A newer supplier snapshot is already applied');
 let included=0,received=0;
 for(const receipt of state.receipts||[]){const n=(receipt.allocations||[]).filter(a=>a.lineId===old?.id).reduce((sum,a)=>sum+a.qty,0);if(!n)continue;const date=dateKey(receipt.dnDate||receipt.date);if(!date)throw Error('Receipt date must be reviewed before updating this snapshot');received+=n;if(date<=row.snapshotDate)included+=n;}
 const orderQty=old?.orderQty??row.snapshotOrderQty;
 if(row.snapshotDeliveredQty>orderQty)throw Error('Delivered quantity exceeds the original PO quantity');
 const availableQty=orderQty-row.snapshotDeliveredQty;
 const openingDeliveredQty=Math.max(0,row.snapshotDeliveredQty-included),openingAdjustmentQty=orderQty-availableQty-included-openingDeliveredQty;
 if(openingAdjustmentQty<0)throw Error('Recorded receipts exceed the supplier snapshot quantities');
 const remaining=availableQty-(received-included);
 if(remaining<0||remaining<(prior?.requested||0)+(prior?.deliveryConfirmed||0))throw Error('Supplier balance is below recorded receipts or active requests');
 const project=old?.projectOverride??old?.project??row.project;
 if(!old){old={id:randomUUID()};state.lines.push(old);}
 const id=old.id;Object.assign(old,row,{id,project,model:old.poModel?old.model:row.model,confirmedQty:orderQty,orderQty,openingDeliveredQty,openingAdjustmentQty});
 balances(state);
 return {...row,matchType:prior?'existing':'new',matchedLineId:prior?.id,currentRemaining:prior?.remaining??null,review:!prior?'New supplier snapshot':prior.remaining!==remaining?'Quantity differs':prior.priceCents!==row.priceCents?'Price differs':'Unchanged'};
}
module.exports={snapshotHeader,parseSupplierSnapshot,applySupplierSnapshot};
