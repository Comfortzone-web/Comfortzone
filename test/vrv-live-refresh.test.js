const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8');
function sourceFunction(name) {
  const asyncStart = source.indexOf(`async function ${name}(`);
  const start = asyncStart >= 0 ? asyncStart : source.indexOf(`function ${name}(`);
  assert.ok(start >= 0, name);
  const end = source.indexOf('\n}', start);
  assert.ok(end > start, name);
  return source.slice(start, end + 2);
}

test('VRV extraction publishes the schedule before waiting for BOQ pricing', async () => {
  let finishPriceList;
  const saved = [];
  const state = {
    id: 'shared-vrv', vrv: {}, details: { project: 'Villa' },
    tables: { vrvSchedule: { rows: [] }, costing: { rows: [] }, boq: { rows: [] } }
  };
  const context = vm.createContext({
    state, workflowSaveChain: Promise.resolve(), activeView: 'canvas', projectTouched: false,
    api: async () => ({ vrvRows: [{ name: 'FCU-01' }], materialRows: [{ model: 'FXSQ25A', qty: 1 }] }),
    buildVrvSchedule: rows => { state.tables.vrvSchedule.rows = rows; },
    saveProject: async () => { saved.push(structuredClone(state)); },
    ensureWorkflowCostingPriceList: () => new Promise(resolve => { finishPriceList = resolve; }),
    buildCosting: () => {}, buildBoqFromCosting: () => {}, autoLayoutWorkflow: () => {},
    render: () => {}, toast: () => {}
  });
  vm.runInContext(sourceFunction('extractVrvUpload'), context);
  const extraction = context.extractVrvUpload('upload-1');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(saved.length, 1);
  assert.equal(saved[0].tables.vrvSchedule.rows[0].name, 'FCU-01');
  assert.equal(typeof finishPriceList, 'function');
  finishPriceList();
  await extraction;
});

test('an open VRV page accepts another login’s schedule without changing the viewer’s step', async () => {
  const state = { id: 'shared-vrv', updatedAt: 'old', vrv: { step: 3, reportTab: 'system' } };
  let renders = 0;
  let reads = 0;
  const context = vm.createContext({
    state, activeView: 'canvas', projectPersisted: true, projectTouched: false,
    workflowSaveInFlight: 0, vrvBusy: false, vrvUploading: false, workflowUploadLoading: false,
    canvas: { contains: () => false, querySelectorAll: () => [] },
    document: { hidden: false, activeElement: null, querySelector: () => null },
    isDxWorkflow: () => false,
    api: async () => { reads += 1; return { id: 'shared-vrv', updatedAt: 'new', vrv: { step: 2 }, tables: { vrvSchedule: { rows: [{ Name: 'FCU-01' }] } } }; },
    workflowProjectCache: new Map(), structuredClone,
    renderVrvWorkspace: () => { renders += 1; }, console
  });
  vm.runInContext('let vrvRefreshPromise = null;\n' + sourceFunction('refreshOpenVrvWorkflow'), context);
  await context.refreshOpenVrvWorkflow();
  assert.equal(reads, 1);
  assert.equal(renders, 1);
  assert.equal(context.state.vrv.step, 3);
  assert.equal(context.state.tables.vrvSchedule.rows[0].Name, 'FCU-01');
  context.projectTouched = true;
  context.refreshOpenVrvWorkflow();
  assert.equal(reads, 1);
});
