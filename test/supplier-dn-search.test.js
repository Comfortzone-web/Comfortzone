const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function functionSource(source, name) {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `${name} exists`);
  return source.slice(start, source.indexOf('\n}', start) + 2);
}

test('Supplier DN search finds model and DN matches beyond the current page', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8');
  const records = Array.from({ length: 120 }, (_, index) => ({
    supplierDnNo: `DN-${String(index + 1).padStart(3, '0')}`,
    projectName: index < 60 ? 'Warehouse' : 'Project',
    lines: [{ modelNo: index === 84 ? 'FDMRN30AVKU' : `MODEL-${index + 1}` }]
  }));
  const context = vm.createContext({ inventoryState: { supplierDns: records }, supplierSearchQuery: '', supplierAllPage: 1 });
  for (const name of ['supplierDnModels', 'supplierDnPagination', 'supplierDnListState']) {
    vm.runInContext(functionSource(source, name), context);
  }
  assert.equal(context.supplierDnListState(false).rows.length, 5);
  context.supplierSearchQuery = 'FDMRN30AVKU';
  assert.equal(context.supplierDnListState(false).rows[0].supplierDnNo, 'DN-085');
  assert.equal(context.supplierDnListState(true).countLabel, '1 matching record');
  context.supplierSearchQuery = 'DN-119';
  assert.equal(context.supplierDnListState(true).rows[0].supplierDnNo, 'DN-119');
  context.supplierSearchQuery = 'Warehouse';
  context.supplierAllPage = 2;
  const secondPage = context.supplierDnListState(true);
  assert.equal(secondPage.rows.length, 10);
  assert.equal(secondPage.rows[0].supplierDnNo, 'DN-051');
  assert.equal(secondPage.countLabel, '60 matching records');
});
