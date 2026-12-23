const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');

test('serial-number dragging preserves item data, supports category boundaries, autosaves and respects revisions',async()=>{
 const handlers={},writes=[];let html='',path='/estimation/e';
 const inert={dataset:{},classList:{add(){},remove(){}},setAttribute(){},querySelector(){return inert;},textContent:'',hidden:false};
 const body={innerHTML:''},popup={...inert,dataset:{},style:{},innerHTML:'',hidden:true};
 const root={set innerHTML(v){html=v;},get innerHTML(){return html;},addEventListener(name,fn){handlers[name]=fn;},querySelector(selector){if(selector==='.est-sheet tbody')return body;if(selector==='.est-autocomplete')return popup;return inert;},querySelectorAll(){return[];},replaceChildren(){html='';}};
 const item=(id,description)=>({id,description,unit:'m²',qty:2.5,supplyRate:80,installRate:100,priceId:'master'});
 const original=item('a','Duct A');let saved={id:'e',project:'Villa',number:'EST-1',customer:'Client',location:'Dubai',estimator:'Engineer',engineerIds:['u'],date:'2026-12-23',status:'Draft',version:1,revision:1,revisions:[{revision:0,status:'Draft',categories:[{id:'old',name:'Preserved',items:[item('old-item','Old duct')]}]}],categories:[{id:'duct',name:'Duct Work',items:[original,item('b','Duct B'),item('c','Duct C')]},{id:'outlets',name:'Air Outlets',items:[item('d','Linear slot')]},{id:'empty',name:'Empty Category',items:[]}]};
 const user={id:'u',name:'Engineer',role:'MTS'};
 const context={console,structuredClone,crypto,URL,Blob,setTimeout,clearTimeout,confirm:()=>false,prompt:()=>null,MutationObserver:class{observe(){}},sessionStorage:{getItem(){return null;},setItem(){},removeItem(){}},document:{addEventListener(){},querySelector:s=>s==='#estimationRoot'?root:inert},history:{pushState(_a,_b,p){path=p;}},location:{get pathname(){return path;}},window:{innerWidth:1400,addEventListener(){}},fetch:async(url,options={})=>{
  if(options.method==='PUT'){saved={...JSON.parse(options.body),version:saved.version+1};writes.push(structuredClone(saved));}
  return {ok:true,headers:{get:()=> 'application/json'},json:async()=>url.endsWith('/prices')?{items:[{id:'master',description:'Linear slot',category:'Air Outlets',unit:'Mtr',supplyRate:30,installRate:20}],categories:['Air Outlets'],version:1}:url.endsWith('/e')?structuredClone(saved):{estimations:[],users:[user]}};
 }};
 vm.runInNewContext(fs.readFileSync(require.resolve('../public/estimation.js'),'utf8'),context);
 await context.window.estimationModule.open(user);
 async function click(action,attrs={}){const button={dataset:{est:action,...attrs},disabled:false};await handlers.click({target:{closest:()=>button}});}
 await click('open',{id:'e'});assert.match(html,/draggable="true" data-row-drag="0:0"/);
 const transfer={setData(){},setDragImage(){}};
 function row(dataset){return {dataset,classList:{add(){},remove(){}},closest:s=>s==='.est-sheet'?{}:null,getBoundingClientRect:()=>({top:100,height:40}),contains:()=>false};}
 function start(ci,ri){const element=row({row:`${ci}:${ri}`}),handle={dataset:{rowDrag:`${ci}:${ri}`},closest:()=>element};handlers.dragstart({target:{closest:()=>handle},dataTransfer:transfer,preventDefault(){throw Error('Valid drag rejected');}});}
 function drop(dataset,after=false){const element=row(dataset);let accepted=false;const event={target:{closest:()=>element},clientY:after?139:101,dataTransfer:transfer,preventDefault(){accepted=true;}};handlers.dragover(event);handlers.drop(event);assert(accepted);}
 start(0,0);drop({row:'0:2'},true);await handlers.click({target:{closest:()=>({dataset:{est:'save'},disabled:false})}});
 assert.deepEqual(writes.at(-1).categories[0].items.map(r=>r.id),['b','c','a']);assert.deepEqual(writes.at(-1).categories[0].items[2],original);
 start(0,2);drop({row:'0:0'});await click('save');assert.deepEqual(writes.at(-1).categories[0].items.map(r=>r.id),['a','b','c']);
 // A collapsed category header is a valid destination and opens after the move.
 start(0,0);drop({category:'1'});await click('save');assert.deepEqual(writes.at(-1).categories[1].items.map(r=>r.id),['d','a']);assert.match(html,/data-row="1:1"/);
 start(1,1);drop({category:'2'});await click('save');assert.deepEqual(writes.at(-1).categories[2].items,[original]);
 start(2,0);drop({subtotal:'0'});await new Promise(resolve=>setTimeout(resolve,900));assert.deepEqual(writes.at(-1).categories[0].items.map(r=>r.id),['b','c','a']);
 const before=writes.length;start(0,0);drop({row:'0:0'});await click('save');assert.equal(writes.length,before,'Dropping in the same position must not save');
 // Searching by category includes its rows even when the category was collapsed.
 handlers.input({target:{matches:s=>s==='[data-sheet-search]',value:'AIR OUTLETS',dataset:{}}});assert.match(body.innerHTML,/Linear slot/);assert.doesNotMatch(body.innerHTML,/Duct B|Duct C/);
 handlers.input({target:{matches:s=>s==='[data-sheet-search]',value:'',dataset:{}}});
 // Material suggestions match the category as well as the description.
 handlers.input({target:{matches:()=>false,dataset:{field:'description',ci:'0',ri:'0'},type:'text',value:'air outlets',getBoundingClientRect:()=>({left:100,bottom:200})}});
 assert.equal(popup.hidden,false);assert.match(popup.innerHTML,/Linear slot/);assert.match(popup.innerHTML,/Air Outlets/);await click('save');
 await handlers.change({target:{matches:s=>s==='[data-revision]',value:'0'}});assert.doesNotMatch(html,/draggable="true"/);
 let rejected=false;handlers.dragstart({target:{closest:()=>({dataset:{rowDrag:'0:0'}})},dataTransfer:transfer,preventDefault(){rejected=true;}});assert(rejected);
 context.window.estimationModule.reset();
});
