const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const blank = () => ({ revision: 0, companies: [], employees: [], vehicles: [], agreements: [], documents: [], files: [], pendingFileDeletes: [], services: [], cheques: [], folders: [], deletedFolderIds: [], folderNames: {}, notifications: [], notificationHistory: [], subscriptions: [], audit: [], sequence: {}, config: { recipients: [], days: [60,30,15,7,1,0], overdueDays: 7 } });
const normalize = input => { const base = blank(); return { ...base, ...input, config: { ...base.config, ...input?.config } }; };
function createAdministrationStore({ dataDir, client, remote = false }) {
  const file = path.join(dataDir, 'administration.json');
  let pending = Promise.resolve(),cachedState=null,cachedAt=0,readPending=null,readGeneration=0;
  function invalidateRead(){readGeneration++;cachedState=null;cachedAt=0;readPending=null;}
  function cacheRead(state){readGeneration++;cachedState=structuredClone(state);cachedAt=Date.now();readPending=null;}
  async function remoteRead() {
    if (!client) throw Object.assign(new Error('Administration storage needs SUPABASE_ADMINISTRATION_KEY and the Administration database migration.'), { status: 503 });
    const { data, error } = await client.from('administration_state').select('value,updated_at').eq('key', 'v1').maybeSingle();
    if (error) throw Object.assign(new Error('Administration database is unavailable. Apply the Administration migration and check its server key.'), { status: 503 });
    return data;
  }
  async function read(fresh=false) {
    if (remote) {
      if(fresh)invalidateRead();
      if(cachedState&&Date.now()-cachedAt<1000)return structuredClone(cachedState);
      if(readPending)return structuredClone(await readPending);
      const generation=readGeneration,request=remoteRead().then(result=>{const state=normalize(result?.value);if(generation===readGeneration){cachedState=structuredClone(state);cachedAt=Date.now();}return state;}).finally(()=>{if(readPending===request)readPending=null;});
      readPending=request;return structuredClone(await request);
    }
    try { return normalize(JSON.parse(await fs.promises.readFile(file, 'utf8'))); } catch (error) { if (error.code === 'ENOENT') return blank(); throw error; }
  }
  async function commit(change) {
    invalidateRead();
    if (remote) {
      for (let attempt = 0; attempt < 10; attempt++) {
        const previous = await remoteRead(), state = normalize(previous?.value);
        const result = await change(state); state.revision++;
        const stamp = new Date(Math.max(Date.now(), (Date.parse(previous?.updated_at) || 0) + 1)).toISOString();
        const query = client.from('administration_state');
        const saved = previous ? await query.update({ value: state, updated_at: stamp }).eq('key', 'v1').eq('updated_at', previous.updated_at).select('key') : await query.insert({ key: 'v1', value: state, updated_at: stamp });
        if (saved.error && saved.error.code !== '23505') throw Object.assign(new Error('Administration could not be saved. Please retry.'), { status: 503 });
        if (!saved.error && (!previous || saved.data?.length)) {cacheRead(state);return result;}
      }
      throw Object.assign(new Error('Administration changed while saving. Please retry.'), { status: 409 });
    }
    await fs.promises.mkdir(dataDir, { recursive: true });
    let lock;
    for (let attempt=0;attempt<100;attempt++) {
      try { lock=await fs.promises.open(file+'.lock','wx'); break; }
      catch(error) {
        // Windows can report a short-lived delete-pending lock as EPERM/EACCES
        // while another writer releases it. Keep the same bounded wait; never
        // remove or take over another writer's lock.
        const releasing=process.platform==='win32'&&['EPERM','EACCES'].includes(error.code);
        if(error.code!=='EEXIST'&&!releasing)throw error;
        await new Promise(resolve=>setTimeout(resolve,40));
      }
    }
    if(!lock)throw Object.assign(new Error('Administration is busy. Please retry.'),{status:409});
    try { const state = await read(), result = await change(state); state.revision++; const temp = file+'.'+crypto.randomUUID()+'.tmp'; await fs.promises.writeFile(temp, JSON.stringify(state)); await fs.promises.rename(temp,file); return result; }
    finally { await lock.close(); await fs.promises.unlink(file+'.lock').catch(()=>{}); }
  }
  const mutate = change => { const run = pending.then(()=>commit(change)); pending = run.catch(()=>{invalidateRead();}); return run; };
  return { read, mutate };
}
module.exports = { createAdministrationStore, blank };
