const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');
const { spawn } = require('node:child_process');

test('Admin grants main-section access without changing the login role', { timeout: 30000 }, async () => {
  const root = path.join(__dirname, '..');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'cz-special-access-'));
  const probe = net.createServer();
  await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve));
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  const source = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
  fs.writeFileSync(path.join(temp, 'server.js'), source.replace('const PORTS = [5175, 5176, 5177, 8085];', `const PORTS = [${port}];`));
  for (const file of fs.readdirSync(root).filter(name => name.endsWith('.js') && name !== 'server.js'))
    fs.copyFileSync(path.join(root, file), path.join(temp, file));
  const child = spawn(process.execPath, ['server.js'], {
    cwd: temp, env: { ...process.env, SUPABASE_URL: '', SUPABASE_KEY: '' }, stdio: ['ignore', 'pipe', 'pipe']
  });
  let logs = '';
  child.stdout.on('data', chunk => { logs += chunk; });
  child.stderr.on('data', chunk => { logs += chunk; });
  const base = `http://127.0.0.1:${port}`;
  const json = (method, body) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const request = (cookie, endpoint, options = {}) => fetch(`${base}${endpoint}`, {
    ...options, headers: { Cookie: cookie, ...options.headers }
  });
  try {
    let ready = false;
    for (let attempt = 0; attempt < 50; attempt += 1) {
      if (child.exitCode !== null) throw new Error(logs);
      try { await fetch(`${base}/api/auth/me`); ready = true; break; } catch {}
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.ok(ready, logs);
    const login = async (email, password) => {
      const response = await fetch(`${base}/api/auth/login`, json('POST', { email, password }));
      assert.equal(response.status, 200, logs);
      return response.headers.get('set-cookie').split(';')[0];
    };
    const admin = await login('admin@comfortzone.local', 'admin123');
    const created = await request(admin, '/api/settings/users', json('POST', {
      name: 'Special Staff', email: 'special@example.test', role: 'Staff', password: 'test-password', active: true
    }));
    assert.equal(created.status, 200, logs);
    const staffId = (await created.json()).settings.users.find(item => item.email === 'special@example.test').id;
    const staff = await login('special@example.test', 'test-password');
    assert.equal((await request(staff, `/api/settings/users/${staffId}/special-access`, json('PUT', { specialAccess: { sales: 'edit' } }))).status, 403);
    const granted = await request(admin, `/api/settings/users/${staffId}/special-access`, json('PUT', {
      specialAccess: { sales: 'edit', maintenance: 'view', settings: 'view' }
    }));
    assert.equal(granted.status, 200, logs);
    const settingsResponse = await request(staff, '/api/settings');
    assert.equal(settingsResponse.status, 200, logs);
    const own = await settingsResponse.json();
    assert.equal(own.user.role, 'Staff');
    assert.equal(own.settings.users.length, 0);
    assert.deepEqual(own.settings.specialAccess, { sales: 'edit', maintenance: 'view', settings: 'view' });
    assert.equal((await request(staff, '/api/maintenance', json('POST', {}))).status, 403);
    assert.equal((await request(staff, '/api/settings/company', json('PUT', { name: 'No' }))).status, 403);
    assert.equal((await request(staff, '/api/sales-crm')).status, 200);
  } finally {
    child.kill();
    await new Promise(resolve => child.once('exit', resolve));
    fs.rmSync(temp, { recursive: true, force: true });
  }
});
