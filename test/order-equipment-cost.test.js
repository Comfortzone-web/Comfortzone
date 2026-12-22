const test = require('node:test');
const assert = require('node:assert/strict');
const { fillOrderEquipmentCosts } = require('../project-workspace');

test('equipment cost defaults use each linked project total and retain entered amounts', () => {
  const store = {
    projects: [
      { id: 'p1', projectNo: '100', customer: 'Customer', boq: [{ model: 'MODEL', qty: 2 }], workspace: {} },
      { id: 'p2', projectNo: '200', customer: 'Customer', boq: [{ model: 'MODEL', qty: 1 }], workspace: {} }
    ], quotations: [], orderBook: [
      { id: 'o1', projectNo: '100', customer: 'Customer', equipmentValue: 420000 },
      { id: 'o2', projectNo: '200', customer: 'Customer', equipmentCost: 0 },
      { id: 'manual', projectNo: '100', customer: 'Customer', equipmentCost: 6115 },
      { id: 'other', projectNo: '100', customer: 'Other customer' },
      { id: 'unlinked', customer: 'Customer' }
    ]
  };
  const costing = { sheets: [], priceItems: [{ model: 'MODEL', finalPrice: 178127.83 }] };
  assert.equal(fillOrderEquipmentCosts(store, costing), 2);
  assert.equal(store.orderBook[0].equipmentCost, 356255.66);
  assert.equal(store.orderBook[0].equipmentProfit, 63744.34);
  assert.equal(store.orderBook[1].equipmentCost, 178127.83);
  assert.equal(store.orderBook[2].equipmentCost, 6115);
  assert.equal(store.orderBook[3].equipmentCost, undefined);
  assert.equal(store.orderBook[4].equipmentCost, undefined);
  assert.equal(fillOrderEquipmentCosts(store, costing), 0);
});

test('equipment cost respects saved costing, unfinished drafts and verified OOL prices', () => {
  const project = { id: 'p', projectNo: '100', customer: 'Customer', boq: [{ model: 'MODEL', qty: 2 }], workspace: { costingSheetId: 'sheet' } };
  const order = { id: 'o', projectNo: '100', customer: 'Customer' };
  const store = { projects: [project], orderBook: [order], quotations: [] };
  const costing = { sheets: [{ id: 'sheet', rows: [{ model: 'MODEL', increasedFinalPrice: 123 }] }], priceItems: [{ model: 'MODEL', finalPrice: 999 }] };
  fillOrderEquipmentCosts(store, costing); assert.equal(order.equipmentCost, 246);
  order.equipmentCost = 0;
  project.workspace.costingDraft = { rows: [{ model: 'MODEL', cost: null, costCleared: true }] };
  assert.equal(fillOrderEquipmentCosts(store, costing), 0);
  delete project.workspace.costingDraft;
  project.directDeliveryUploads = [{ id: 'u', lines: [{ modelNo: 'MODEL', quantity: 2, sdDocument: '0327879000' }] }];
  const ledger = { lines: [{ id: 'line', model: 'MODEL', sd: '327879000', priceCents: 31000 }], requests: [], receipts: [] };
  fillOrderEquipmentCosts(store, costing, ledger); assert.equal(order.equipmentCost, 620);
  order.equipmentCost = 0; project.directDeliveryUploads[0].verified = false;
  fillOrderEquipmentCosts(store, costing, ledger); assert.equal(order.equipmentCost, 246);
  order.equipmentCost = 0; costing.sheets = [];
  assert.equal(fillOrderEquipmentCosts(store, costing, ledger), 0);
});

test('saving project costing fills an empty linked Equipment Cost independently of selling prices', async () => {
  const { createProjectWorkspace } = require('../project-workspace');
  let store = { projects: [{ id: 'p', projectNo: '100', customer: 'Customer', boq: [{ model: 'MODEL', qty: 2 }], workspace: {} }], quotations: [], orderBook: [{ id: 'o', projectNo: '100', customer: 'Customer', equipmentCost: 0 }] };
  let costing = { sheets: [], priceItems: [] };
  const api = createProjectWorkspace({
    readSalesCrm: async () => structuredClone(store), writeSalesCrm: async value => { store = value; }, salesCrmView: async value => value,
    salesProjectAssignedTo: () => true, staffOwns: () => true, readCostingSheets: async () => structuredClone(costing),
    writeCostingSheets: async value => { costing = value; }, normalizeCostingSheet: value => value,
    readJson: async req => req.body, send: (res, status, body) => Object.assign(res, { status, body })
  });
  const save = async cost => {
    const response = {};
    await api.route({ method: 'POST', body: { autosave: true, rows: [{ model: 'MODEL', qty: 2, cost, selling: null }], totalSale: null } }, response, new URL('http://local/api/project-workspace/p/costing'), { id: 'admin', name: 'Admin', role: 'Admin' });
    assert.equal(response.status, 200);
  };
  await save(178127.83); assert.equal(store.orderBook[0].equipmentCost, 356255.66);
  store.orderBook[0].equipmentCost = 6115;
  await save(1000); assert.equal(store.orderBook[0].equipmentCost, 6115);
});
