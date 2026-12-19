const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const sourceFunction = (source, name) => {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0, name);
  const end = source.indexOf('\n}', start);
  assert.ok(end > start, name);
  return source.slice(start, end + 2);
};

test('an older VRV save cannot clear another login’s extracted report or schedule', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  const context = vm.createContext({});
  vm.runInContext(sourceFunction(source, 'preserveVrvContent'), context);
  const saved = {
    workflowMode: 'vrv',
    extracted: { vrv: { vrvRows: [{ name: 'FCU-01' }] } },
    tables: { vrvSchedule: { rows: [{ Name: 'FCU-01' }] } }
  };
  const stale = { workflowMode: 'vrv', vrv: {}, extracted: { vrv: { vrvRows: [] } }, tables: { vrvSchedule: { rows: [] } } };
  const merged = context.preserveVrvContent(saved, stale);
  assert.equal(merged.extracted.vrv.vrvRows[0].name, 'FCU-01');
  assert.equal(merged.tables.vrvSchedule.rows[0].Name, 'FCU-01');
  const cleared = context.preserveVrvContent(saved, {
    workflowMode: 'vrv', vrv: { reportCleared: true, scheduleCleared: true },
    extracted: { vrv: { vrvRows: [] } }, tables: { vrvSchedule: { rows: [] } }
  });
  assert.equal(cleared.extracted.vrv.vrvRows.length, 0);
  assert.equal(cleared.tables.vrvSchedule.rows.length, 0);
});

test('VRV saves are serialized and an earlier response does not replace later local edits', async () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8');
  const requests = [];
  let finishFirst;
  const state = {
    id: 'shared-vrv', workflowMode: 'vrv', selectionNumber: 'VRV-2026-019',
    details: { project: 'Villa' }, tables: { vrvSchedule: { rows: [] } }
  };
  const context = vm.createContext({
    state, projectTouched: true, projectPersisted: true,
    workflowSaveChain: Promise.resolve(), workflowSaveInFlight: 0, workflowProjectCache: new Map(),
    isDxWorkflow: () => false, workflowMode: () => 'vrv', workflowAutosaveReady: () => true,
    api: async (_url, options) => {
      const body = JSON.parse(options.body);
      requests.push(body);
      if (requests.length === 1) return new Promise(resolve => { finishFirst = () => resolve({ ...body, updatedAt: 'first' }); });
      return { ...body, updatedAt: 'second' };
    },
    structuredClone, URLSearchParams, canvas: { querySelector: () => null }, document: { activeElement: null },
    debounceSaveProject() {},
    location: { search: '?project=shared-vrv' }, history: { replaceState() {} }, toast() {}
  });
  vm.runInContext(sourceFunction(source, 'saveProject'), context);
  const first = context.saveProject();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(requests.length, 1);
  state.tables.vrvSchedule.rows.push({ Name: 'FCU-01' });
  context.projectTouched = true;
  const second = context.saveProject();
  finishFirst();
  await Promise.all([first, second]);
  assert.equal(requests.length, 2);
  assert.equal(requests[1].tables.vrvSchedule.rows[0].Name, 'FCU-01');
  assert.equal(context.state.tables.vrvSchedule.rows[0].Name, 'FCU-01');
});
