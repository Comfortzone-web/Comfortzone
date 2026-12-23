// Uses only scripts/estimation-preview.cjs on port 4186 and its disposable data.
const assert=require('node:assert/strict');
async function run(){
 const base='http://127.0.0.1:4186';
 const login=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'admin@comfortzone.local',password:'admin123'})});
 assert.equal(login.status,200);const cookie=login.headers.getSetCookie().map(c=>c.split(';')[0]).join(';');
 async function call(route,method='GET',body){const r=await fetch(base+route,{method,headers:{Cookie:cookie,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});if(!r.ok)throw new Error(`${route}: ${r.status} ${await r.text()}`);return r;}
 for(const route of ['/estimation','/estimation/prices','/estimation.css','/estimation.js'])assert.equal((await call(route)).status,200);
 const initial=await (await call('/api/estimation')).json();assert(initial.users.length);
 const e=await (await call('/api/estimation','POST',{project:'Local Review Villa',customer:'Preview Customer',location:'Dubai',date:'2026-12-22',engineerIds:['admin']})).json();
 e.categories[0].items=[{id:'preview-item',description:'GI Duct 26ga',unit:'m²',qty:12.5,supplyRate:80,installRate:100}];
 const saved=await (await call('/api/estimation/'+e.id,'PUT',e)).json();assert.equal(saved.version,2);
 const register=await (await call('/api/estimation')).json();assert.equal(register.estimations.find(r=>r.id===e.id).total,2250);
 const excel=Buffer.from(await (await call('/api/estimation/'+e.id+'/export')).arrayBuffer());assert.equal(excel.readUInt32LE(0),0x04034b50);
 const template=Buffer.from(await (await call('/api/estimation/template')).arrayBuffer());assert.equal(template.readUInt32LE(0),0x04034b50);
 console.log('PASS: local auth, deep links, assets, register, create/save, totals, XLSX export and template.');
}
run().catch(e=>{console.error(e.message);process.exitCode=1;});
