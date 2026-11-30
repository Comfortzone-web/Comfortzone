const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const start = source.indexOf('function computeInventory(');
const end = source.indexOf('function salesProjectReservationDetails(', start);
const { computeInventory, returnEditKeepsStockAvailable } = vm.runInNewContext(`${source.slice(start, end)}; ({ computeInventory, returnEditKeepsStockAvailable })`, {
  inventoryNorm: value => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, ''),
  parseServerDate: value => value ? new Date(value) : null,
});

test('editing a confirmed return cannot withdraw stock already delivered again', () => {
  const existing = { id: 'return', status: 'Confirmed', date: '2026-11-03', rdnNo: 'RDN-0001', lines: [{ id: 'r1', modelNo: 'FCU-1', qty: 2, usableQty: 2 }] };
  const inventory = {
    models: [{ modelNo: 'FCU-1', reservedQty: 0 }],
    supplierDns: [{ id: 'supplier', status: 'Confirmed', uploadedDate: '2026-11-01', supplierDnNo: 'SD-1', lines: [{ id: 's1', modelNo: 'FCU-1', finalQty: 3 }] }],
    deliveryNotes: [{ id: 'delivery', status: 'Delivered', date: '2026-11-04', dnNo: 'DN-1', lines: [{ modelNo: 'FCU-1', qtyGoingOut: 4 }] }],
    returnDeliveryNotes: [existing],
  };
  assert.equal(computeInventory(inventory).stockByModel.FCU1.qty, 1);
  assert.equal(returnEditKeepsStockAvailable(inventory, existing, [{ modelNo: 'FCU-1', usableQty: 0 }]), false);
  assert.equal(returnEditKeepsStockAvailable(inventory, existing, [{ modelNo: 'FCU-1', usableQty: 1 }]), true);
  assert.equal(returnEditKeepsStockAvailable(inventory, existing, []), false);
});

test('saving a confirmed return as draft reverses its unused stock movement', () => {
  const existing = { id: 'return', status: 'Confirmed', date: '2026-11-03', rdnNo: 'RDN-0001', lines: [{ id: 'r1', modelNo: 'FCU-1', qty: 2, usableQty: 2 }] };
  const inventory = {
    models: [{ modelNo: 'FCU-1', reservedQty: 0 }],
    supplierDns: [{ id: 'supplier', status: 'Confirmed', uploadedDate: '2026-11-01', supplierDnNo: 'SD-1', lines: [{ id: 's1', modelNo: 'FCU-1', finalQty: 5 }] }],
    deliveryNotes: [],
    returnDeliveryNotes: [existing],
  };
  assert.equal(returnEditKeepsStockAvailable(inventory, existing, []), true);
  assert.equal(computeInventory(inventory).stockByModel.FCU1.qty, 7);
  existing.status = 'Draft';
  assert.equal(computeInventory(inventory).stockByModel.FCU1.qty, 5);
  assert.equal(computeInventory(inventory).movements.some(movement => movement.referenceNo === 'RDN-0001'), false);
});

test('a confirmed return adds only usable units and keeps its RDN in stock movements', () => {
  const inventory = {
    models: [{ modelNo: 'FCU-1', description: 'Fan coil', reservedQty: 0 }],
    supplierDns: [{ id: 'supplier', status: 'Confirmed', uploadedDate: '2026-11-01', supplierDnNo: 'SD-1', lines: [{ id: 's1', modelNo: 'FCU-1', finalQty: 5 }] }],
    deliveryNotes: [{ id: 'delivery', status: 'Delivered', date: '2026-11-02', dnNo: 'DN-1', lines: [{ modelNo: 'FCU-1', qtyGoingOut: 3 }] }],
    returnDeliveryNotes: [{ id: 'return', status: 'Confirmed', date: '2026-11-03', rdnNo: 'RDN-0001', lines: [{ id: 'r1', modelNo: 'FCU-1', qty: 2, usableQty: 1 }] }],
  };
  const confirmed = computeInventory(inventory);
  assert.equal(confirmed.stockByModel.FCU1.qty, 3);
  assert.ok(confirmed.movements.some(movement => movement.referenceNo === 'RDN-0001' && movement.quantity === 1));
  inventory.returnDeliveryNotes[0].status = 'Cancelled';
  assert.equal(computeInventory(inventory).stockByModel.FCU1.qty, 2);
});

test('an unlinked customer return adds usable stock without an outbound Delivery Note', () => {
  const inventory = {
    models: [{ modelNo: 'FCU-1', description: 'Fan coil', reservedQty: 0 }],
    supplierDns: [],
    deliveryNotes: [],
    returnDeliveryNotes: [{ id: 'manual-return', deliveryNoteId: '', status: 'Confirmed', date: '2026-11-30', rdnNo: 'RDN-0002', customerName: 'Customer A', lines: [{ id: 'r2', modelNo: 'FCU-1', qty: 3, usableQty: 2 }] }],
  };
  assert.equal(computeInventory(inventory).stockByModel.FCU1.qty, 2);
  inventory.returnDeliveryNotes[0].status = 'Draft';
  assert.equal(computeInventory(inventory).stockByModel.FCU1.qty, 0);
});
