const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../public/app.js'), 'utf8');
const functions = source.slice(source.indexOf('function refreshPurchaseDownloadState()'), source.indexOf('function refreshSupplierDnTitleSpinner()'))
  + source.slice(source.indexOf('async function downloadPurchasePdf(order)'), source.indexOf('function handleInventoryMenuAction('));

function fixture(api, timers = {}) {
  const label = { textContent: 'Download PDF' };
  const button = { dataset: {}, disabled: false, attributes: {}, querySelector: () => label,
    setAttribute(key, value) { this.attributes[key] = value; } };
  const menu = { ...button, dataset: { menuAction: 'download-po' }, querySelector: () => null };
  const indicator = { hidden: true, classList: { toggle(_name, value) { indicator.hidden = value; } } };
  const downloads = [], notices = [];
  const context = { purchaseDownloadPending: false, document: { querySelector: () => indicator, querySelectorAll: () => [button, menu] },
    api, downloadBlob: (blob, name) => downloads.push({ blob, name }), safeFile: name => name,
    toast: message => notices.push(message), alert: message => notices.push(message), AbortController, setTimeout, clearTimeout, ...timers };
  vm.runInNewContext(functions, context);
  return { context, button, menu, label, indicator, downloads, notices };
}
const order = { status: 'Created', poNo: 'TEST-PO', supplierName: 'Test Supplier' };

test('PO PDF download disables repeated clicks and shows progress until the file is ready', async () => {
  let finish, calls = 0;
  const view = fixture(() => { calls++; return new Promise(resolve => { finish = resolve; }); });
  const downloading = view.context.downloadPurchasePdf(order);
  assert.equal(view.button.disabled, true);
  assert.equal(view.menu.disabled, true);
  assert.equal(view.indicator.hidden, false);
  assert.equal(view.label.textContent, 'Downloading…');
  assert.equal(view.button.attributes['aria-busy'], 'true');
  await view.context.downloadPurchasePdf(order);
  assert.equal(calls, 1);
  // Refreshing the form must retain the in-progress state.
  view.button.disabled = false;
  view.context.refreshPurchaseDownloadState();
  assert.equal(view.button.disabled, true);
  finish('synthetic PDF');
  await downloading;
  assert.equal(view.downloads.length, 1);
  assert.equal(view.button.disabled, false);
  assert.equal(view.indicator.hidden, true);
  assert.equal(view.label.textContent, 'Download PDF');
});

test('failed PO PDF download restores the controls and permits a retry', async () => {
  let calls = 0;
  const view = fixture(async () => { if (++calls === 1) throw new Error('PDF unavailable'); return 'synthetic PDF'; });
  await view.context.downloadPurchasePdf(order);
  assert.equal(view.button.disabled, false);
  assert.equal(view.indicator.hidden, true);
  assert.equal(view.notices[0], 'PDF unavailable');
  await view.context.downloadPurchasePdf(order);
  assert.equal(calls, 2);
  assert.equal(view.downloads.length, 1);
});

test('a stalled PO download times out and releases its click lock', async () => {
  let expire;
  const view = fixture((_url, { signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })))),
    { setTimeout: callback => { expire = callback; return 1; }, clearTimeout() {} });
  const downloading = view.context.downloadPurchasePdf(order);
  expire();
  await downloading;
  assert.equal(view.button.disabled, false);
  assert.equal(view.indicator.hidden, true);
  assert.match(view.notices[0], /timed out/);
  assert.equal(view.downloads.length, 0);
});
