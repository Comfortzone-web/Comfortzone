const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function fixture() {
  const source = fs.readFileSync(path.join(__dirname, '../public/app.js'), 'utf8');
  const context = { inventoryState: { deliveryNotes: [
    { id: 'a-1', dnNo: 'DN-A1', customerName: 'Customer Alpha', status: 'Delivered' },
    { id: 'a-2', dnNo: 'DN-A2', customerName: ' Customer   Alpha ', status: 'Issued' },
    { id: 'b-1', dnNo: 'DN-B1', customerName: 'Customer Beta', status: 'Delivered' },
    { id: 'draft', dnNo: 'DN-DRAFT', customerName: 'Customer Alpha', status: 'Draft' },
    { id: 'cancelled', dnNo: 'DN-CANCELLED', customerName: 'Customer Alpha', status: 'Cancelled' }
  ] }, norm: value => String(value || '').toUpperCase(), escapeHtml: value => String(value || '') };
  vm.runInNewContext(source.slice(source.indexOf('function returnSourceOptions('), source.indexOf('function returnStockModels(')), context);
  return context;
}

test('return source list contains only eligible notes for the selected customer', () => {
  const view = fixture();
  const options = view.returnSourceOptions('a-1', 'customer alpha');
  assert.match(options, /DN-A1/);
  assert.match(options, /DN-A2/);
  assert.match(options, /value="a-1" selected/);
  assert.doesNotMatch(options, /DN-B1|DN-DRAFT|DN-CANCELLED/);
  assert.equal(view.returnSourceOptions('', 'Customer without deliveries'), '');
  assert.match(view.returnSourceOptions(), /DN-B1/);
});

test('customer filter retains a matching source and clears a source belonging to another customer', () => {
  const view = fixture();
  const select = { value: 'a-1', options: [],
    set innerHTML(html) { this.html = html; this.options = [...html.matchAll(/value="([^"]*)"/g)].map(match => ({ value: match[1] })); } };
  const customer = { value: 'Customer Alpha' };
  const modal = { querySelector: selector => selector === '#returnSource' ? select : customer };
  view.refreshReturnSourceOptions(modal);
  assert.equal(select.value, 'a-1');
  assert.doesNotMatch(select.html, /DN-B1/);
  customer.value = 'Customer Beta';
  view.refreshReturnSourceOptions(modal);
  assert.equal(select.value, '');
  assert.match(select.html, /DN-B1/);
  assert.doesNotMatch(select.html, /DN-A1|DN-A2/);
  customer.value = '';
  view.refreshReturnSourceOptions(modal);
  assert.match(select.html, /DN-A1/);
  assert.match(select.html, /DN-B1/);
});
