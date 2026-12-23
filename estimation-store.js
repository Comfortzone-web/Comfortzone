const fs=require("fs");
const path=require("path");
const crypto=require("crypto");
const emptyStore=()=>({sequence:0,estimations:[],prices:[],priceCategories:[],priceLocked:false});
const normalize=v=>({...emptyStore(),...(v||{})});
function createEstimationStore({ dataDir, supabase, table = "administration_state" }) {
  const file = path.join(dataDir, "estimation.json");
  const lockFile = `${file}.lock`;
  const key = "estimation-v1";
  let pending = Promise.resolve();

  async function read() {
    if (supabase) {
      const { data, error } = await supabase.from(table).select("value").eq("key", key).maybeSingle();
      if (error) throw new Error(`Estimation read failed: ${error.message}`);
      return normalize(data?.value);
    }
    if (!fs.existsSync(file)) return emptyStore();
    return normalize(JSON.parse(await fs.promises.readFile(file, "utf8")));
  }

  async function localMutation(change) {
    await fs.promises.mkdir(dataDir, { recursive: true });
    let lock;
    for (let attempt = 0; attempt < 120; attempt += 1) {
      try {
        lock = await fs.promises.open(lockFile, "wx");
        break;
      } catch (error) {
        if (error.code !== "EEXIST") throw error;
        const stat = await fs.promises.stat(lockFile).catch(() => null);
        if (stat && Date.now() - stat.mtimeMs > 30000) await fs.promises.unlink(lockFile).catch(() => {});
        await new Promise(resolve => setTimeout(resolve, 30 + Math.min(attempt, 20) * 5));
      }
    }
    if (!lock) throw new Error("Estimation store is busy. Please retry.");
    try {
      const state = await read();
      const result = await change(state);
      const temp = `${file}.${crypto.randomUUID()}.tmp`;
      try {
        await fs.promises.writeFile(temp, JSON.stringify(state, null, 2), { flag: "wx" });
        await fs.promises.rename(temp, file);
      } finally {
        await fs.promises.unlink(temp).catch(() => {});
      }
      return result;
    } finally {
      await lock.close();
      await fs.promises.unlink(lockFile).catch(() => {});
    }
  }

  async function remoteMutation(change) {
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const { data, error } = await supabase.from(table).select("value,updated_at").eq("key", key).maybeSingle();
      if (error) throw new Error(`Estimation read failed: ${error.message}`);
      const state = normalize(data?.value);
      const result = await change(state);
      const prior = Date.parse(data?.updated_at || "") || 0;
      const stamp = new Date(Math.max(Date.now(), prior + 1)).toISOString();
      const query = supabase.from(table);
      const saved = data
        ? await query.update({value:state,updated_at:stamp}).eq('key',key).eq('updated_at',data.updated_at).select('key')
        : await query.insert({key,value:state,updated_at:stamp});
      if(saved.error?.code==='23505')continue;
      if(saved.error)throw new Error(`Estimation save failed: ${saved.error.message}`);
      if(!data||saved.data?.length)return result;
    }
    throw new Error("Estimation data changed during saving. Please retry.");
  }

  function mutate(change) {
    const run = pending.then(() => supabase ? remoteMutation(change) : localMutation(change));
    pending = run.catch(() => {});
    return run;
  }

  return { read, mutate };
}

module.exports = { createEstimationStore };
