const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const defer=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function harness(){
 const events={},storage=new Map(),gates=new Map(),writes=[];let html='',pathname='/estimation',dialog;
 const node=()=>({dataset:{},hidden:false,innerHTML:'',value:'',classList:{add(){},remove(){}},setAttribute(name,value){this[name]=value;},removeAttribute(){},addEventListener(){},focus(){}});
 const indicator=node(),priceIndicator=node(),element=node();
 const root={set innerHTML(value){html=value;},get innerHTML(){return html;},addEventListener(name,fn){events[name]=fn;},querySelector(selector){return selector==='[data-save-state]'?indicator:selector==='[data-price-state]'?priceIndicator:null;},querySelectorAll(){return[];},replaceChildren(){html='';}};
 const user={id:'u',name:'Engineer',role:'MTS'};
 const sheet=id=>({id,project:'Project '+id,number:'EST-'+id,customer:'Client',location:'Dubai',estimator:'Engineer',engineerIds:['u'],date:'2026-12-23',status:'Draft',version:1,revision:0,revisions:[],categories:[{id:'category-'+id,name:'Duct Work',items:[]}]});
 const records={a:sheet('a'),b:sheet('b')};
 const context={structuredClone,crypto,URL,Blob,console,setTimeout,clearTimeout,MutationObserver:class{observe(){}},confirm:()=>false,sessionStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)},history:{pushState(_a,_b,path){pathname=path;}},location:{get pathname(){return pathname;}},window:{addEventListener(){}},document:{addEventListener(){},querySelector:s=>s==='#estimationRoot'?root:element,body:{append(){}},createElement(){const form={},submit=node(),picker=node(),parts={'[data-engineer-tags]':node(),'[data-engineer-search]':node(),'[data-engineer-options]':node()};picker.querySelector=s=>parts[s];dialog={...node(),form,closed:false,querySelector:s=>s==='form'?form:s==='[type=submit]'?submit:s==='[data-engineer-picker]'?picker:node(),querySelectorAll:()=>[],showModal(){},close(){this.closed=true;},remove(){}};return dialog;}},FormData:class{constructor(target){this.fields=target.fields;}[Symbol.iterator](){return this.fields[Symbol.iterator]();}getAll(key){return this.fields.filter(([k])=>k===key).map(([,v])=>v);}}};
 context.fetch=async(url,options={})=>{
  const key=(options.method||'GET')+' '+url,gate=gates.get(key);if(gate){gates.delete(key);await gate.promise;}
  let value;if(options.method==='PUT'){const payload=JSON.parse(options.body);writes.push(payload);value={...payload,version:payload.version+1};records[value.id]=structuredClone(value);}else if(url.endsWith('/prices'))value={items:[],categories:[],version:1};else if(url.endsWith('/a')||url.endsWith('/b'))value=structuredClone(records[url.at(-1)]);else value={estimations:Object.values(records).map(r=>({...structuredClone(r),supply:0,installation:0,total:0,missing:0})),users:[user]};
  return {ok:true,headers:{get:()=> 'application/json'},json:async()=>value};
 };
 vm.runInNewContext(fs.readFileSync(require.resolve('../public/estimation.js'),'utf8'),context);
 const click=action=>{const button={dataset:typeof action==='string'?{est:action}:action,disabled:false};return events.click({target:{closest:()=>button}});};
 return {context,user,events,records,writes,indicator,storage,gates,click,get html(){return html;},get dialog(){return dialog;},setPath(path){pathname=path;}};
}
test('register appears before prices, cached projects open immediately, and metadata saves safely across navigation',async()=>{
 const h=harness(),prices=defer();h.gates.set('GET /api/estimation/prices',prices);
 const opened=h.context.window.estimationModule.open(h.user);assert.match(h.html,/All Estimations/);assert.match(h.html,/Search estimations/);await opened;await tick();assert.match(h.html,/Project a/);
 const read=defer();h.gates.set('GET /api/estimation/a',read);const opening=h.click({est:'open',id:'a'});assert.match(h.html,/Estimation Sheet/);assert.match(h.html,/Project a/);assert.equal(h.indicator.hidden,false);read.resolve();await opening;
 await h.click('metadata');const save=defer();h.gates.set('PUT /api/estimation/a',save);
 await h.dialog.form.onsubmit({preventDefault(){},target:{fields:[['customer','Client'],['project','Renamed project'],['location','Dubai'],['date','2026-12-23'],['status','Draft'],['engineerIds','u']]}});
 assert.equal(h.dialog.closed,true,'Confirmation should close before the PUT completes');assert.match(h.html,/Renamed project/);assert.equal(h.indicator.hidden,false);assert.equal(h.writes.length,0);
 const listing=h.click('list');assert.match(h.html,/All Estimations/);assert.match(h.html,/Renamed project/);await listing;
 const slowB=defer();h.gates.set('GET /api/estimation/b',slowB);const openingB=h.click({est:'open',id:'b'});assert.match(h.html,/Project b/);save.resolve();await tick();assert.match(h.html,/Project b/,'Saving A must not replace B');
 await h.click({est:'open',id:'a'});assert.match(h.html,/Renamed project/);slowB.resolve();await openingB;assert.match(h.html,/Renamed project/,'A late read must not restore the previous project');
 assert.equal(h.records.a.version,2);assert.equal(h.records.a.project,'Renamed project');assert.equal(h.storage.has('cz-estimation-draft:u:a'),false);
 prices.resolve();await tick();assert.equal(h.indicator.hidden,true,'Successful idle state hides the indicator');assert.equal(h.indicator.innerHTML,'','Successful saves must not show a tick');
 h.context.window.estimationModule.reset();
});
test('prefetch does not change the visible page and reset clears cached project details',async()=>{
 const h=harness();await h.context.window.estimationModule.warm(h.user);await tick();assert.equal(h.html,'');
 await h.context.window.estimationModule.open(h.user);await h.click({est:'open',id:'a'});assert.match(h.html,/Project a/);
 h.context.window.estimationModule.reset();h.setPath('/estimation/a');const gate=defer();h.gates.set('GET /api/estimation/a',gate);
 const reopened=h.context.window.estimationModule.open(h.user);assert.doesNotMatch(h.html,/Estimation Sheet/,'Reset must discard cached sheets');gate.resolve();await reopened;h.context.window.estimationModule.reset();
});

test('edits made during an in-flight save are queued with the new server version',async()=>{
 const h=harness();await h.context.window.estimationModule.open(h.user);await tick();await h.click({est:'open',id:'a'});
 const pending=defer();h.gates.set('PUT /api/estimation/a',pending);
 async function details(project){await h.click('metadata');await h.dialog.form.onsubmit({preventDefault(){},target:{fields:[['customer','Client'],['project',project],['location','Dubai'],['date','2026-12-23'],['status','Draft'],['engineerIds','u']]}});assert(h.dialog.closed);}
 await details('First edit');await details('Second edit');assert.equal(h.writes.length,0);pending.resolve();await tick();await tick();
 assert.deepEqual(h.writes.map(r=>[r.project,r.version]),[['First edit',1],['Second edit',2]]);assert.equal(h.records.a.version,3);assert.equal(h.records.a.project,'Second edit');assert.equal(h.indicator.hidden,true);
 h.context.window.estimationModule.reset();
});
