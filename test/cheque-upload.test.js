const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function reviewFixture(fetch, timers = {}) {
  const fields = Object.entries({ companyId: 'one', type: 'Received', chequeNo: '000123', chequeDate: '09/01/2027', amount: '100', party: 'Test Customer', payee: 'Test Company', notes: '' }).map(([name, value]) => ({ name, value }));
  const root = {
    innerHTML: '', addEventListener() {},
    querySelector(selector) {
      if (selector === '.chq-modal') return { querySelectorAll: () => fields };
      if (selector === 'input[name="chequeDate"]') return fields.find(field => field.name === 'chequeDate');
      return null;
    }
  };
  const document = { body: { appendChild() {} }, createElement: () => ({ addEventListener() {} }), querySelector: () => null, getElementById: id => id === 'chequeManagementRoot' ? root : { classList: { contains: () => true } } };
  const window = {};
  const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'cheque-management.js'), 'utf8').replace('  window.chequeManagement = {', '  window.reviewTest = { state, saveCheque, request };\n  window.chequeManagement = {');
  vm.runInNewContext(source, { document, window, fetch, FormData, Date, Intl, URL, AbortController, setTimeout, clearTimeout, ...timers });
  const { state } = window.reviewTest;
  state.user = { id: 'reviewer', role: 'Staff' };
  state.data = { isAdmin: false, companies: [{ id: 'one', name: 'Test Company' }], records: [] };
  state.file = new Blob(['synthetic cheque'], { type: 'application/pdf' });
  state.pendingUploads = [{ id: 'review-upload', stage: 'Needs review', details: {} }];
  state.modal = { fresh: true, editing: true, pendingUploadId: 'review-upload', reviewMessage: 'Could not confirm cheque type', record: {} };
  return { ...window.reviewTest, root, fields };
}

test('confirmed review leaves Need attention immediately after save even while refresh is pending', async () => {
  let posted;
  const view = reviewFixture(async (url, options) => {
    if (options?.method === 'POST') {
      posted = JSON.parse(options.body.get('record'));
      return { ok: true, json: async () => ({ record: { ...posted, id: 'saved', status: 'Pending' } }) };
    }
    return new Promise(() => {});
  }, { setTimeout: () => 1, clearTimeout() {} });
  await view.saveCheque();
  assert.equal(posted.chequeDate, '2027-01-09');
  assert.equal(view.state.busy, false);
  assert.equal(view.state.modal, null);
  assert.equal(view.state.pendingUploads.length, 0);
  assert.equal(view.state.data.records[0].id, 'saved');
  assert.match(view.root.innerHTML, /Cheque saved/);
});

test('failed manual save displays the current error in the popup and keeps edited upload details', async () => {
  const view = reviewFixture(async () => ({ ok: false, status: 503, json: async () => ({ error: 'Storage temporarily unavailable' }) }));
  view.fields.find(field => field.name === 'party').value = 'Corrected party';
  await view.saveCheque();
  assert.equal(view.state.busy, false);
  assert.equal(view.state.pendingUploads.length, 1);
  assert.equal(view.state.pendingUploads[0].details.party, 'Corrected party');
  assert.match(view.root.innerHTML, /role="alert">Storage temporarily unavailable/);
  assert.match(view.root.innerHTML, /Confirm & Save/);
  assert.doesNotMatch(view.root.innerHTML, /Could not confirm cheque type/);
});

test('a hung save times out and restores the save button without losing the review', async () => {
  let expire;
  const view = reviewFixture(async (_url, { signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })))) , { setTimeout: callback => { expire = callback; return 1; }, clearTimeout() {} });
  const saving = view.saveCheque();
  assert.equal(view.state.busy, true);
  expire();
  await saving;
  assert.equal(view.state.busy, false);
  assert.equal(view.state.pendingUploads.length, 1);
  assert.match(view.state.modal.reviewMessage, /timed out/);
  assert.match(view.root.innerHTML, /Confirm & Save/);
});

test('an unconfirmed success response does not silently discard the pending cheque', async () => {
  const view = reviewFixture(async () => ({ ok: true, json: async () => ({}) }));
  await view.saveCheque();
  assert.equal(view.state.pendingUploads.length, 1);
  assert.equal(view.state.busy, false);
  assert.match(view.state.modal.reviewMessage, /did not confirm/);
});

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
  vm.runInNewContext(source, { document, window, fetch, FormData, Date, Intl, setInterval: () => 1, URL, AbortController, setTimeout, clearTimeout });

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
