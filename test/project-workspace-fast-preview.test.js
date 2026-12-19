const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'project-workspace.js'), 'utf8');
const start = source.indexOf('function projectPreview(');
const end = source.indexOf('\n  }', start);
assert.ok(start >= 0 && end > start);

test('Projects shows existing BOQ rows while live details load', () => {
  const context = vm.createContext({
    E: value => String(value ?? ''), icon: () => '',
    table: (heads, rows) => `<table><thead>${heads.join('|')}</thead><tbody>${rows}</tbody></table>`,
    projectOrders: () => [{ orderNo: 'CZ-1028', orderValue: 1200, paymentReceived: 300 }],
    card: (label, value) => `${label}: ${value}`, money: value => `AED ${value}`, formatInventoryDate: value => value
  });
  vm.runInContext(source.slice(start, end + 4), context);
  const preview = context.projectPreview({ boq: [{ model: 'FXSQ140A', qty: 3, deliveredQty: 1, stock: '5' }] }, 'boq');
  assert.match(preview, /FXSQ140A/);
  assert.match(preview, /Updating boq details/);
  assert.match(preview, /<td>2<\/td><td>5<\/td>/);
  assert.doesNotMatch(preview, /pw-skeleton|edit-boq/);
  assert.match(context.projectPreview({ boq: [{ model: 'FXSQ140A', qty: 3 }] }, 'costing'), /FXSQ140A/);
  assert.match(context.projectPreview({}, 'order'), /CZ-1028/);
  assert.match(context.projectPreview({ directDeliveryUploads: [{ originalName: 'DN-1028.pdf', uploadedAt: '2026-12-19' }] }, 'documents'), /DN-1028\.pdf/);
  assert.match(source, /:projectPreview\(p,S\.tab\)/);
});
