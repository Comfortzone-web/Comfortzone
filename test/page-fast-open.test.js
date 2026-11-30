const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function deferred() {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
}

test('Cheque Tracker shows its page before the first fetch completes and reuses prefetched data', async () => {
  const source = fs.readFileSync(path.join(__dirname, '../public/cheque-management.js'), 'utf8')
    .replace('  window.chequeManagement = {', '  window.fastOpenTest = { state, prefetch, renderInitial };\n  window.chequeManagement = {');
  const pending = deferred();
  const root = { innerHTML: '', addEventListener() {} };
  let fetches = 0;
  const window = {};
  vm.runInNewContext(source, {
    window, document: { getElementById: () => root, querySelector: () => null }, Intl, URL,
    fetch: () => { fetches += 1; return pending.promise; },
  });
  const view = window.fastOpenTest;
  const first = view.prefetch({ id: 'admin', role: 'Admin' });
  assert.equal(fetches, 1);
  view.renderInitial();
  assert.match(root.innerHTML, /Cheque Flow Preview \(AED\)/);
  assert.match(root.innerHTML, /Cheque Register/);
  assert.match(root.innerHTML, /Cheque No\.<\/th>/);
  pending.resolve({ ok: true, json: async () => ({ companies: [], records: [], isAdmin: true }) });
  await first;
  await view.prefetch({ id: 'admin', role: 'Admin' });
  assert.equal(fetches, 1);
  assert.equal(view.state.data.isAdmin, true);
});

test('OOL List shows real page sections before its first fetch completes', async () => {
  const source = fs.readFileSync(path.join(__dirname, '../public/ool-ui.js'), 'utf8')
    .replace('  return {mount,prefetch,reset,openOC,reviewReceipt};', '  window.fastOpenTest = { prefetch, renderInitial, getState: () => state, setRoot: value => { root = value; } };\n  return {mount,prefetch,reset,openOC,reviewReceipt};');
  const pending = deferred();
  let fetches = 0;
  const window = { addEventListener() {} };
  vm.runInNewContext(source, {
    window, document: { getElementById: () => null, addEventListener() {} }, Intl, URL,
    fetch: () => { fetches += 1; return pending.promise; },
  });
  const view = window.fastOpenTest;
  const root = { innerHTML: '' };
  view.setRoot(root);
  const first = view.prefetch({ id: 'admin', role: 'Admin' });
  assert.equal(fetches, 1);
  view.renderInitial();
  assert.match(root.innerHTML, /Total OOL Qty/);
  assert.match(root.innerHTML, /Delivery Requests/);
  assert.match(root.innerHTML, /SOR \/ SD/);
  assert.doesNotMatch(root.innerHTML, /ool-skeleton/);
  pending.resolve({ ok: true, json: async () => ({ revision: 1, lines: [], requests: [], receipts: [], kpis: {} }) });
  await first;
  await view.prefetch({ id: 'admin', role: 'Admin' });
  assert.equal(fetches, 1);
  assert.equal(view.getState().revision, 1);
});
