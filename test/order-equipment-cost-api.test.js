const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');

test('connected Order Book receives the project cost on create and reload while manual values survive', { timeout: 45000 }, async () => {
  const root = path.join(__dirname, '..');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'order-equipment-cost-'));
  const probe = net.createServer();
  await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve));
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  for (const file of fs.readdirSync(root).filter(file => file.endsWith('.js'))) {
    fs.copyFileSync(path.join(root, file), path.join(dir, file));
  }
  const serverSource = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  fs.writeFileSync(path.join(dir, 'server.js'), serverSource.replace('const PORTS = [5175, 5176, 5177, 8085];', `const PORTS = [${port}];`));
  const server = spawn(process.execPath, ['server.js'], {
    cwd: dir, env: { ...process.env, NODE_PATH: path.join(root, 'node_modules'), SUPABASE_URL: '', SUPABASE_KEY: '', OPENAI_API_KEY: '' },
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

    const settings = await ok(admin, '/api/settings');
    const person = settings.settings.users.find(user => user.role === 'Admin');
    await ok(admin, '/api/sales-crm/customers', { name: 'Cost Customer' });
    await ok(admin, '/api/costing/price-items', { model: 'COST-MODEL', finalPrice: 178127.83 });
    const projectResponse = await ok(admin, '/api/sales-crm/projects', {
      name: 'Cost Project', projectNo: 'COST-P1', customer: 'Cost Customer', boq: [{ model: 'COST-MODEL', qty: 2 }]
    });
    const project = projectResponse.projects.find(project => project.id === projectResponse.savedItemId);
    const create = await ok(admin, '/api/sales-crm/orderBook', {
      createNew: true, customer: 'Cost Customer', projectNo: project.projectNo, salesPersonId: person.id,
      orderValue: 441000, equipmentValue: 420000, equipmentCost: 0
    });
    let order = create.orderBook.find(order => order.id === create.savedItemId);
    assert.equal(order.equipmentCost, 356255.66);
    const raw = JSON.parse(fs.readFileSync(path.join(dir, 'data/sales-crm.json'), 'utf8'));
    assert.equal(raw.orderBook.find(record => record.id === order.id).equipmentCost, 356255.66);
    assert.equal((await ok(admin, `/api/project-workspace/${project.id}/costing`)).totalCost, order.equipmentCost);
    assert.equal((await ok(admin, '/api/sales-crm')).orderBook.find(record => record.id === order.id).equipmentCost, 356255.66);
    await ok(admin, '/api/sales-crm/orderBook', { ...order, equipmentCost: 6115 });
    await ok(admin, `/api/project-workspace/${project.id}/costing`, {
      autosave: true, rows: [{ model: 'COST-MODEL', qty: 2, cost: 100000, selling: null }], totalSale: 420000
    });
    order = (await ok(admin, '/api/sales-crm')).orderBook.find(record => record.id === order.id);
    assert.equal(order.equipmentCost, 6115);
    const refill = await ok(admin, '/api/sales-crm/orderBook', { ...order, equipmentCost: '' });
    assert.equal(refill.orderBook.find(record => record.id === order.id).equipmentCost, 200000);
    const persisted = JSON.parse(fs.readFileSync(path.join(dir, 'data/sales-crm.json'), 'utf8'));
    assert.equal(persisted.orderBook.find(record => record.id === order.id).equipmentCost, 200000);
  } finally {
    server.kill();
    if (server.exitCode === null) await new Promise(resolve => server.once('exit', resolve));
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
