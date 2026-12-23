const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
// Exercise the real module event handlers without opening a production browser session.
test('register, sheet buttons, category rows and price list render through real event handlers',async()=>{
 const handlers={},windowHandlers={};let html='',path='/estimation/e';const root={set innerHTML(v){html=v;},get innerHTML(){return html;},addEventListener(k,fn){handlers[k]=fn;},querySelector(){return null;},querySelectorAll(){return[];},replaceChildren(){html='';}},element={classList:{add(){},remove(){}}};
 const user={id:'u',name:'Engineer',role:'MTS'},e={id:'e',number:'EST-0001',project:'Villa',customer:'Client',location:'Dubai',estimator:'Engineer',engineerIds:['u'],date:'2026-12-22',status:'Draft',version:1,revision:0,revisions:[],categories:[{id:'c',name:'Duct Work',items:[{id:'i',description:'Duct',unit:'m2',qty:2,supplyRate:80,installRate:100}]}]};
 const context={console,structuredClone,crypto,setTimeout,clearTimeout,URL,Blob,confirm:()=>false,prompt:()=>null,MutationObserver:class{observe(){}},sessionStorage:{getItem(){return null;},setItem(){},removeItem(){}},document:{addEventListener(){},querySelector:s=>s==='#estimationRoot'?root:element},history:{pushState(_a,_b,p){path=p;}},location:{get pathname(){return path;}},window:{addEventListener(name,fn){windowHandlers[name]=fn;}},fetch:async url=>({ok:true,headers:{get:()=> 'application/json'},json:async()=>url.endsWith('/prices')?{items:[],categories:[],version:0}:url.endsWith('/e')?structuredClone(e):{estimations:[{...e,supply:160,installation:200,total:360}],users:[user],defaults:['Duct Work']}})};
 let conflict=false,retained=null;context.sessionStorage.setItem=(_key,value)=>{retained=JSON.parse(value);};
 const writes=[],originalFetch=context.fetch;context.fetch=async(url,options={})=>{if(options.method==='PUT'){writes.push(JSON.parse(options.body));if(conflict)return {ok:false,json:async()=>({error:'Another engineer saved changes. Your edits are retained; reload to reconcile.'})};}return originalFetch(url,options);};
 vm.runInNewContext(fs.readFileSync(require.resolve('../public/estimation.js'),'utf8'),context);
 await context.window.estimationModule.open(user);assert.match(html,/All Estimations/);assert.match(html,/Villa/);
 async function click(action,attrs={}){const b={dataset:{est:action,...attrs},disabled:false};await handlers.click({target:{closest:()=>b}});assert.equal(b.disabled,false);}
 await click('open',{id:'e'});assert.match(html,/Estimation Sheet/);assert.match(html,/data-field="qty"/);assert.match(html,/360.00/);assert.match(html,/data-category-supply/);
 await click('collapse',{ci:'0'});assert.match(html,/aria-expanded="false"/);assert.doesNotMatch(html,/data-row="0:0"/);
 await click('collapse',{ci:'0'});assert.match(html,/aria-expanded="true"/);assert.match(html,/data-row="0:0"/);
 await click('add-item',{ci:'0'});assert.match(html,/data-ri="1"/);assert.match(html,/data-field="qty"[^>]*data-ri="1"[^>]*value=""/);
 assert.doesNotMatch(html,/Save Estimation/);assert.match(html,/More estimation actions/);assert.match(html,/1 item needs prices/);
 await click('remove-item',{ci:'0',ri:'1'});assert.doesNotMatch(html,/data-row="0:1"/);
 await click('remove-category',{ci:'0'});assert.match(html,/Duct Work/);
 await new Promise(resolve=>setTimeout(resolve,950));assert.equal(writes.length,1);assert.equal(writes[0].categories[0].items.length,1);
 await handlers.input({target:{matches:selector=>selector==='[data-category-name]',dataset:{categoryName:'0'},value:'Duct Work Revised'}});await new Promise(resolve=>setTimeout(resolve,950));assert.equal(writes[1].categories[0].name,'Duct Work Revised');
 conflict=true;await click('duplicate-item',{ci:'0',ri:'0'});await new Promise(resolve=>setTimeout(resolve,950));assert.equal(retained.categories[0].items.length,2);assert.doesNotMatch(html,/Another engineer saved|Save failed/);assert.doesNotMatch(html,/<small>Estimation/);
 // Refresh must not register a browser confirmation or ask to restore a draft.
 assert.equal(windowHandlers.beforeunload,undefined);assert.equal(typeof windowHandlers.pagehide,'function');
 context.window.estimationModule.reset();assert.equal(html,'');
 const recovered={...structuredClone(e),categories:[{id:'c',name:'Recovered Work',items:[]}]};
 context.sessionStorage.getItem=key=>key==='cz-estimation-draft:u:e'?JSON.stringify(recovered):null;
 context.confirm=()=>{throw new Error('Restoration must not prompt');};conflict=false;
 await context.window.estimationModule.open(user);assert.match(html,/Recovered Work/);
 const writesBefore=writes.length;windowHandlers.pagehide();await new Promise(resolve=>setTimeout(resolve,20));assert.equal(writes.length,writesBefore+1);assert.equal(writes.at(-1).categories[0].name,'Recovered Work');
 context.window.estimationModule.reset();
 const stale={...recovered,version:0};context.sessionStorage.getItem=key=>key==='cz-estimation-draft:u:e'?JSON.stringify(stale):null;
 await context.window.estimationModule.open(user);assert.match(html,/Duct Work/);assert.doesNotMatch(html,/Recovered Work/);
 context.window.estimationModule.reset();
});
