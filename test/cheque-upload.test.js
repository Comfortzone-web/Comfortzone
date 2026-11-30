const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('a file chosen after background cheque data loads still starts extraction', async () => {
  const listeners = {};
  const notice = {};
  const root = {
    innerHTML: '',
    addEventListener(name, handler) { listeners[name] = handler; },
    querySelector(selector) { return selector === '.chq-register-notice' ? notice : null; }
  };
  let picker;
  const document = {
    body: { appendChild(input) { picker = input; } },
    createElement() {
      return {
        files: [], value: '', listeners: {},
        addEventListener(name, handler) { this.listeners[name] = handler; },
        click() { this.opened = true; }
      };
    },
    getElementById(id) {
      return id === 'chequeManagementRoot' ? root : null;
    },
    querySelector() { return null; }
  };
  let finishLoad;
  let extractionCalls = 0;
  const requestedUrls = [];
  const fetch = async url => {
    requestedUrls.push(url);
    if (url === '/api/cheques') {
      await new Promise(resolve => { finishLoad = resolve; });
      return { ok: true, json: async () => ({ isAdmin: false, companies: [{ id: 'one', name: 'Test Company' }], records: [] }) };
    }
    if (url === '/api/cheques/extract') {
      extractionCalls += 1;
      return { ok: true, json: async () => ({ extracted: {}, warning: 'Needs review' }) };
    }
    throw new Error(`Unexpected request: ${url}`);
  };
  const window = {};
  const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'cheque-management.js'), 'utf8');
  vm.runInNewContext(source, { document, window, fetch, FormData, Date, Intl, setInterval: () => 1, URL });

  const loading = window.chequeManagement.open({ id: 'user-1', role: 'Staff' });
  window.chequeManagement.newCheque();
  assert.equal(picker.opened, true);
  finishLoad();
  await loading;
  assert.equal(notice.textContent, undefined, notice.textContent);
  assert.equal(root.innerHTML.includes('id="chqQuickFile"'), false);
  const file = new Blob(['fake PDF'], { type: 'application/pdf' });
  file.name = 'test.pdf';
  picker.files = [file];
  await picker.listeners.change();
  assert.equal(extractionCalls, 1, JSON.stringify({ requestedUrls, notice: notice.textContent }));
  assert.equal(picker.value, '');
});
