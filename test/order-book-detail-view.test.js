const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('Order Book View brings a staff-visible order into view on a narrow screen', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8');
  const start = source.indexOf('function openSalesOrderBookDetail(');
  assert.ok(start >= 0);
  const end = source.indexOf('\n}', start) + 2;
  const calls = [];
  const detail = {
    scrollIntoView: options => calls.push(['scroll', options.block]),
    focus: options => calls.push(['focus', options.preventScroll])
  };
  const context = vm.createContext({
    salesOrderBookRows: () => [{ id: 'staff-order' }],
    renderSalesDesk: () => calls.push(['render']),
    $: () => detail,
    window: { matchMedia: () => ({ matches: true }) },
    toast: message => calls.push(['toast', message])
  });
  vm.runInContext(`let salesOrderBookDetailId = '';\n${source.slice(start, end)}`, context);
  vm.runInContext("openSalesOrderBookDetail('staff-order')", context);
  assert.equal(vm.runInContext('salesOrderBookDetailId', context), 'staff-order');
  assert.deepEqual(calls, [['render'], ['scroll', 'start'], ['focus', true]]);
});
