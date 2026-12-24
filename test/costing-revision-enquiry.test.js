const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../public/app.js'), 'utf8');

test('revising a costing sheet keeps the enquiry number and independent original rows', async () => {
  const original = {id:'original',project:'Villa',customer:'Customer',enquiryNo:'EN-COST-1',rows:[{model:'AC-1',qty:2,sellingPrice:100}],isSaved:true};
  const before = JSON.stringify(original);
  let nextId = 0;
  const context = {structuredClone,costingState:{sheets:[original]},currentUser:{id:'admin',name:'Admin'},costingId:()=>`revision-${++nextId}`,renderSalesDesk:()=>{}};
  vm.createContext(context);
  vm.runInContext(source.slice(source.indexOf('function costingRevisionName('), source.indexOf('function costingRowHtml(')),context);
  vm.runInContext(source.slice(source.indexOf('async function handleCostingClick('), source.indexOf('async function saveCostingPriceFromRow(')),context);
  await context.handleCostingClick('revise-sheet',{dataset:{costingSheetId:'original'}});
  const r1 = context.costingState.sheets[0];
  assert.equal(r1.enquiryNo,'EN-COST-1');
  assert.equal(r1.project,'Villa -R1');
  assert.notEqual(r1.id,original.id);
  r1.rows[0].qty=4;
  assert.equal(JSON.stringify(original),before);
  await context.handleCostingClick('revise-sheet',{dataset:{costingSheetId:r1.id}});
  const r2=context.costingState.sheets[0];
  assert.equal(r2.enquiryNo,'EN-COST-1');
  assert.equal(r2.project,'Villa -R2');
  assert.notEqual(r2.rows,r1.rows);
  assert.equal(JSON.stringify(original),before);
});
