const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');

test('Staff AI material import reads arbitrary items without mutating costing or Price List', { timeout: 45000 }, async () => {
  const root = path.join(__dirname, '..');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'costing-material-import-'));
  const probe = net.createServer();
  await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve));
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  for (const file of fs.readdirSync(root).filter(file => file.endsWith('.js'))) {
    fs.copyFileSync(path.join(root, file), path.join(dir, file));
  }
  const serverSource = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  fs.writeFileSync(path.join(dir, 'server.js'), serverSource.replace('const PORTS = [5175, 5176, 5177, 8085];', `const PORTS = [${port}];`));
  fs.writeFileSync(path.join(dir,'ai-fixture.json'),JSON.stringify({items:[{material:'Copper pipe 3/4 inch',qty:12,unitPrice:22.5},{material:'MODEL-100',qty:2,unitPrice:null}],notes:''}));
  fs.writeFileSync(path.join(dir,'ai-preload.cjs'),`const fs=require('fs');const original=global.fetch;global.fetch=async(url,options)=>{if(String(url)==='https://api.openai.com/v1/responses'){fs.writeFileSync('ai-request.json',options.body);const data=JSON.parse(fs.readFileSync('ai-fixture.json','utf8'));return new Response(JSON.stringify(data.error?{error:{message:'Synthetic provider error'}}:{output_text:JSON.stringify(data)}),{status:data.error?401:200,headers:{'Content-Type':'application/json'}});}return original(url,options);};`);
  const server = spawn(process.execPath, ['--require', './ai-preload.cjs', 'server.js'], {
    cwd: dir, env: { ...process.env, NODE_PATH: path.join(root, 'node_modules'), SUPABASE_URL: '', SUPABASE_KEY: '', OPENAI_API_KEY: 'synthetic-test-token' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let logs = '';
  server.stdout.on('data', chunk => { logs += chunk; });
  server.stderr.on('data', chunk => { logs += chunk; });
  const base = `http://127.0.0.1:${port}`;
  const request = (cookie, endpoint, body) => fetch(base + endpoint, {
    method: body ? 'POST' : 'GET', headers: { Cookie: cookie || '', 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  const ok = async (cookie, endpoint, body) => {
    const response = await request(cookie, endpoint, body);
    assert.equal(response.status, 200, await response.clone().text());
    return response.json();
  };
  try {
    for (let i = 0; i < 80; i++) {
      if (server.exitCode !== null) throw Error(logs);
      try { await fetch(base + '/api/auth/me'); break; } catch {}
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    const login = async (email, password) => {
      const response = await request('', '/api/auth/login', { email, password });
      assert.equal(response.status, 200, logs);
      return response.headers.get('set-cookie').split(';')[0];
    };
    const admin = await login('admin@comfortzone.local', 'admin123');

    await ok(admin,'/api/settings/users',{name:'Import Staff',email:'import@example.test',role:'Staff',password:'test-password'});
    const staff=await login('import@example.test','test-password');
    const before=await ok(staff,'/api/costing');
    const upload=async(cookie,filename='materials.csv',content='Material,Qty\nCopper pipe 3/4 inch,12')=>{
      const form=new FormData();form.append('file',new Blob([content],{type:'text/csv'}),filename);
      return fetch(base+'/api/costing/import',{method:'POST',headers:cookie?{Cookie:cookie}:{},body:form});
    };
    assert.equal((await upload('')).status,401);
    const response=await upload(staff);assert.equal(response.status,200,await response.clone().text());
    const result=await response.json();assert.equal(result.items.length,2);assert.equal(result.items[0].material,'Copper pipe 3/4 inch');
    const sent=JSON.parse(fs.readFileSync(path.join(dir,'ai-request.json'),'utf8'));
    assert.equal(sent.text.format.name,'costing_material_import');assert.match(sent.input[0].content[1].text,/Copper pipe/);
    const workbook=Buffer.from('UEsDBBQAAAAIAIZ2l11PcLdIgAAAAAABAAAYAAAAeGwvd29ya3NoZWV0cy9zaGVldDEueG1ssynPL8ouzkhNLbGzAVMuiSWJdjZF+eUKRbZKhkp2NskghqOhkkKJrVJmXk5mXmpwSRFQPLPYzqbEzjexJLUoMzHHRh9ogD5ITD8ZqscJl57AkkpU5fpA6+B2GsHtNMKh3zm/oCC1SKEgsyAVm7UgA8rsjGz0y5BN10fynT7C0wBQSwMEFAAAAAgAhnaXXVw3sxaFAAAACQEAABgAAAB4bC93b3Jrc2hlZXRzL3NoZWV0Mi54bWx1j9EKwjAMRX+l9AfC5msWUHz1QfYFYRQWLC20ccW/txWZE7anhEvuPblYYnrk2Tkl/IwrKxOmWEwabGcJp7acO2t0sBK8BDdqqrpkQqUbq0vCHqEGQNNg+nouR567vv7PoeJWZr8y+wP/2P40WqKRkJ+eVWLY47ekhU4IyxYDm5rwa/8GUEsBAhQAFAAAAAgAhnaXXU9wt0iAAAAAAAEAABgAAAAAAAAAAAAAAIABAAAAAHhsL3dvcmtzaGVldHMvc2hlZXQxLnhtbFBLAQIUABQAAAAIAIZ2l11cN7MWhQAAAAkBAAAYAAAAAAAAAAAAAACAAbYAAAB4bC93b3Jrc2hlZXRzL3NoZWV0Mi54bWxQSwUGAAAAAAIAAgCMAAAAcQEAAAAA','base64');
    assert.equal((await upload(staff,'materials.xlsx',workbook)).status,200);
    const excelRequest=JSON.parse(fs.readFileSync(path.join(dir,'ai-request.json'),'utf8'));
    assert.match(excelRequest.input[0].content[1].text,/Sheet two insulation/);
    const after=await ok(staff,'/api/costing');assert.deepEqual(after.sheets,before.sheets);assert.deepEqual(after.priceItems,before.priceItems);
    assert.equal((await upload(staff,'bad.exe')).status,415);
    assert.equal((await upload(staff,'bad.pdf')).status,400);
    fs.writeFileSync(path.join(dir,'ai-fixture.json'),JSON.stringify({error:true}));
    assert.equal((await upload(staff)).status,502);
    assert.equal((await request(staff,'/api/auth/me')).status,200);
    const settings=await ok(admin,'/api/settings');
    const person=settings.settings.users.find(user=>user.email==='import@example.test');
    const permission=await fetch(base+`/api/settings/users/${person.id}/special-access`,{method:'PUT',headers:{Cookie:admin,'Content-Type':'application/json'},body:JSON.stringify({specialAccess:{sales:'view'}})});
    assert.equal(permission.status,200);
    assert.equal((await upload(staff)).status,403);
  } finally {
    server.kill();
    if (server.exitCode === null) await new Promise(resolve => server.once('exit', resolve));
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
