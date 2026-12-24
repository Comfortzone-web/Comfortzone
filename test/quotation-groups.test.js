const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Q=require('../public/quotation-groups');
const quote=(id,no,status,amount,extra={})=>({id,no,status,amount,date:'24/12/2026',customer:'Client',project:'Villa',items:[],...extra});
const versions=()=>[quote('original','CZ-QTN-26-013','Approved',100),quote('r1','CZ-QTN-26-013-R01','Sent',150),quote('r2','CZ-QTN-26-013-R02','Draft',900),quote('single','CZ-QTN-26-014','Sent',200)];

test('groups originals and numeric revisions newest first without changing any source records',()=>{
 const records=versions(),before=JSON.stringify(records);records.forEach(Object.freeze);Object.freeze(records);
 const groups=Q.group(records);assert.equal(groups.length,2);assert.deepEqual(groups[0].versions.map(r=>r.id),['r2','r1','original']);assert.equal(groups[0].latest.id,'r2');assert.equal(groups[0].issued.id,'r1');assert.equal(groups[0].approved.id,'original');assert.equal(JSON.stringify(records),before);
 assert.equal(Q.group([quote('one','','Draft',0),quote('two','','Draft',0)]).length,2);
 const promoted=Q.group([...records,quote('r10','CZ-QTN-26-013-R10','Sent',175)])[0];assert.equal(promoted.latest.id,'r10');assert.equal(promoted.history[0].id,'r2');
});
test('KPIs count each group once and use the latest issued price instead of historical values or draft revisions',()=>{
 assert.deepEqual(Q.metrics(Q.group(versions())),{totalValue:350,pendingDrafts:1,conversionRate:0,sent:2,groups:2});
 const approved=versions().map(r=>r.id==='r1'?{...r,status:'Approved'}:r);assert.equal(Q.metrics(Q.group(approved)).conversionRate,50);
 const draftOnly=Q.metrics(Q.group([quote('d','OTHER','Draft',999)]));assert.equal(draftOnly.totalValue,0);assert.equal(draftOnly.pendingDrafts,1);assert.equal(draftOnly.sent,0);
});
test('search and tabs match all versions but keep the latest parent and its complete expandable history',()=>{
 const records=versions();records[0].project='Original project keyword';const groups=Q.group(records);
 const searched=Q.filter(groups,'keyword','all');assert.equal(searched.length,1);assert.equal(searched[0].latest.id,'r2');assert.equal(searched[0].historyMatch,true);assert.equal(searched[0].visibleHistory.length,2);
 const sent=Q.filter(groups,'','sent');assert.equal(sent.length,2);assert.equal(sent[0].latest.id,'r2');assert.equal(sent[0].historyMatch,true);assert.equal(Q.filter(groups,'does not exist','all').length,0);
});
const source=fs.readFileSync(require.resolve('../public/app.js'),'utf8');
function renderContext(records){const ctx={quotationGroups:Q,salesQuotationExpandedGroups:new Map(),salesData:()=>({quotations:records}),salesSearchQuery:'',salesQuotationTab:'all',escapeHtml:v=>String(v??'').replace(/[&<>"']/g,'_'),salesCompactMoney:v=>'AED '+v,salesMoney:v=>'AED '+v,salesBadge:v=>v,salesChip:(label,attrs)=>`<button data-sales-quotation-tab="${attrs['data-sales-quotation-tab']}">${label}</button>`,rowMenu:items=>items.map(item=>`<button data-menu-id="${item.id}" data-menu-action="${item.action}">${item.label}</button>`).join('')};vm.createContext(ctx);vm.runInContext(source.slice(source.indexOf('function salesQuotationListHtml()'),source.indexOf('function salesQuotePersonUsers()')),ctx);return ctx;}
test('table starts collapsed, expands every version with its own actions, and labels original/history without a Latest badge',()=>{
 const ctx=renderContext(versions());let html=ctx.salesQuotationListHtml();assert.match(html,/data-quotation-version="r2"/);assert.doesNotMatch(html,/data-quotation-version="original"/);assert.match(html,/2 Revisions/);assert.equal((html.match(/data-quotation-group=/g)||[]).length,1);assert.doesNotMatch(html,/quotation-revision-toggle|quotation-latest-badge|>Latest</);
 ctx.salesQuotationExpandedGroups.set('cz-qtn-26-013',true);html=ctx.salesQuotationListHtml();assert(html.indexOf('data-quotation-version="r2"')<html.indexOf('data-quotation-version="r1"'));assert(html.indexOf('data-quotation-version="r1"')<html.indexOf('data-quotation-version="original"'));assert.match(html,/Previous Revision/);assert.match(html,/Original/);assert.doesNotMatch(html,/quotation-latest-badge/);
 for(const record of versions())assert.match(html,new RegExp('data-menu-id="'+record.id+'" data-menu-action="pdf-quote"'));
 ctx.salesSearchQuery='-R01';ctx.salesQuotationExpandedGroups.clear();html=ctx.salesQuotationListHtml();assert.match(html,/data-quotation-version="original"/);ctx.salesQuotationExpandedGroups.set('cz-qtn-26-013',false);assert.doesNotMatch(ctx.salesQuotationListHtml(),/data-quotation-version="original"/);
});
test('row toggles close other groups and repeated clicks collapse history, including search matches',()=>{
 const records=[...versions(),quote('secondRevision','CZ-QTN-26-014-R01','Sent',250)];
 const ctx=renderContext(records);let renders=0;ctx.renderSalesDesk=()=>{renders++;};
 ctx.toggleSalesQuotationGroup({dataset:{quotationGroup:'cz-qtn-26-013',expanded:'false'}});
 let html=ctx.salesQuotationListHtml();assert.match(html,/data-quotation-version="original"/);assert.doesNotMatch(html,/data-quotation-version="single"/);
 ctx.toggleSalesQuotationGroup({dataset:{quotationGroup:'cz-qtn-26-014',expanded:'false'}});
 html=ctx.salesQuotationListHtml();assert.doesNotMatch(html,/data-quotation-version="original"/);assert.match(html,/data-quotation-version="single"/);
 ctx.toggleSalesQuotationGroup({dataset:{quotationGroup:'cz-qtn-26-014',expanded:'true'}});
 assert.doesNotMatch(ctx.salesQuotationListHtml(),/data-quotation-version="single"/);assert.equal(renders,3);
 ctx.salesQuotationExpandedGroups.clear();ctx.salesQuotationTab='sent';
 html=ctx.salesQuotationListHtml();assert.equal((html.match(/data-expanded="true"/g)||[]).length,1);
});
test('order conversion refreshes data and uses the latest approved version, never an unapproved revision',async()=>{
 const records=versions(),writes=[],messages=[];const store={quotations:records,orderBook:[]};let refreshed=0,failRefresh=false;
 const ctx={quotationGroups:Q,crypto:require('node:crypto'),currentUser:{name:'Admin'},salesNumber:v=>Number(v)||0,blankOrderBookOrder:()=>({}),findSalesQuotation:id=>records.find(r=>r.id===id),loadSalesCrm:async()=>{refreshed++;if(failRefresh)throw Error('Offline');},salesData:()=>store,findSalesCustomerByName:()=>null,orderBookStatusFromPayment:()=> 'Pending Payment',todaySalesDateInput:()=> '2026-12-24',showSalesDesk:()=>{},toast:text=>messages.push(text),api:async(path,options)=>{writes.push(JSON.parse(options.body));return {...store,orderBook:[{id:writes.at(-1).id,orderNo:'ORDER-1'}]};}};
 vm.createContext(ctx);vm.runInContext(source.slice(source.indexOf('function salesQuotationOrderTotals('),source.indexOf('function splitQuotationModelDescription(')),ctx);
 await ctx.createOrderBookFromQuotation('r2');assert.equal(refreshed,1);assert.equal(writes[0].quotationNo,'CZ-QTN-26-013');assert.equal(writes[0].orderValue,100);
 records.push(quote('approved-r1','CZ-QTN-26-013-R01','Approved',180));await ctx.createOrderBookFromQuotation('original');assert.equal(writes[1].quotationNo,'CZ-QTN-26-013-R01');assert.equal(writes[1].orderValue,180);
 await ctx.createOrderBookFromQuotation('single');assert.equal(writes.length,2);assert.match(messages.at(-1),/Approve a quotation/);
 failRefresh=true;await ctx.createOrderBookFromQuotation('r2');assert.equal(writes.length,2);assert.match(messages.at(-1),/Could not verify/);
});
