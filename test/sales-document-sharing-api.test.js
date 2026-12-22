const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');

test('Costing and Quotation share access with creator and selected staff, preserving creator on edits', { timeout: 45000 }, async () => {
  const root = path.join(__dirname, '..');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sales-document-sharing-'));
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
    const people = [];
    for (const name of ['Creator', 'Salesperson', 'Other', 'Inactive']) {
      const email = `${name.toLowerCase()}@example.test`;
      const data = await ok(admin, '/api/settings/users', { name, email, role: 'Staff', password: 'test-password', active: name !== 'Inactive' });
      people.push(data.settings.users.find(user => user.email === email));
    }
    const [a, b, c, inactive] = people;
    const [creator, salesperson, other] = await Promise.all(people.slice(0, 3).map(person => login(person.email, 'test-password')));
    const viewSettings = await ok(creator, '/api/settings');
    assert.ok(viewSettings.settings.salesPeople.some(person => person.id === b.id));
    assert.ok(!viewSettings.settings.salesPeople.some(person => person.id === inactive.id));
    assert.ok(!JSON.stringify(viewSettings.settings.salesPeople).includes('passwordHash'));

    await ok(admin, '/api/sales-crm/customers', { name: 'Shared Customer' });
    for (const kind of ['costing', 'quotation']) {
      const isCosting = kind === 'costing';
      const endpoint = isCosting ? '/api/costing/sheets' : '/api/sales-crm/quotations';
      const view = isCosting ? '/api/costing' : '/api/sales-crm';
      const key = isCosting ? 'sheets' : 'quotations';
      const selection = person => isCosting ? { salesPersonId: person.id, salesPerson: person.name } : { ownerId: person.id, salesperson: person.name };
      const forged = { createdById: c.id, createdByName: 'Forged' };
      const body = { id: `shared-${kind}`, project: 'Shared project', customer: 'Shared Customer', rows: [], items: [], ...selection(b), ...forged };
      const saved = (await ok(creator, endpoint, body))[key].find(record => record.id === body.id);
      assert.ok(saved, 'creator retains record after assigning another staff member');
      assert.equal(saved.createdById, a.id);
      assert.equal(saved.createdByName, a.name);
      assert.equal(saved.ownerId, b.id);
      assert.ok((await ok(salesperson, view))[key].some(record => record.id === saved.id));
      assert.ok(!(await ok(other, view))[key].some(record => record.id === saved.id));
      assert.equal((await request(other, endpoint, { ...saved, ...selection(c), ...forged })).status, 403);
      assert.equal((await request(creator, endpoint, { ...saved, ...selection(inactive) })).status, 400);
      assert.equal((await request(creator, endpoint, { ...saved, ...selection({ id: 'unknown', name: 'Unknown' }) })).status, 400);

      await ok(salesperson, endpoint, { ...saved, ...selection(c), ...forged, project: 'Reassigned project' });
      const reassigned = (await ok(creator, view))[key].find(record => record.id === saved.id);
      assert.equal(reassigned.createdById, a.id);
      assert.equal(reassigned.createdByName, a.name);
      assert.equal(reassigned.ownerId, c.id);
      assert.ok((await ok(other, view))[key].some(record => record.id === saved.id));
      assert.ok(!(await ok(salesperson, view))[key].some(record => record.id === saved.id));
      const adminEdited = (await ok(admin, endpoint, { ...reassigned, ...selection(b), ...forged }))[key].find(record => record.id === saved.id);
      assert.equal(adminEdited.createdById, a.id);
      assert.equal(adminEdited.createdByName, a.name);
      assert.ok((await ok(creator, view))[key].some(record => record.id === saved.id));
    }
  } finally {
    server.kill();
    if (server.exitCode === null) await new Promise(resolve => server.once('exit', resolve));
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
