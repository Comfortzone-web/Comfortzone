const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('Project tab prefetch uses one background bundle and isolates login changes', async () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'project-workspace.js'), 'utf8');
  const start = source.indexOf('function warmOtherSections(');
  const end = source.indexOf('function cacheSection(', start);
  assert.ok(start >= 0 && end > start);
  const calls = [], applied = [];
  let scheduled, resolveBundle;
  const scope = { value: 'staff-1' };
  const context = {
    S: { id: 'project-1', tab: 'boq', cache: new Map([['project-1:order', {}]]), errors: new Map(), loading: new Map() },
    userScope: () => scope.value, salesProjectMode: 'overview',
    loadVersions: new Map([['project-1', 2]]), bundleLoading: new Map(), staleSections: new Set(),
    sectionNames: ['boq', 'costing', 'order', 'documents'], sectionFresh: () => true,
    api: url => { calls.push(url); return new Promise(resolve => { resolveBundle = resolve; }); },
    applySection: (id, part, data) => applied.push([id, part, data]),
    cacheKey: part => `project-1:${part}`, editingWorkspace: () => false, paint: () => {},
    load: () => {}, clearTimeout: () => {}, setTimeout: callback => { scheduled = callback; return 1; }
  };
  vm.runInNewContext(`let warmTimer; ${source.slice(start, end)}`, context);
  context.warmOtherSections('project-1', 'staff-1', 2);
  assert.equal(calls.length, 0);
  scheduled();
  assert.deepEqual(calls, ['/api/project-workspace/project-1/bundle']);
  assert.deepEqual([...context.S.loading.keys()], ['project-1:costing', 'project-1:documents']);
  context.warmOtherSections('project-1', 'staff-1', 2);
  scheduled();
  assert.equal(calls.length, 1);
  resolveBundle({ sections: { costing: { rows: [] }, documents: { documents: [] } } });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(applied.map(([,part]) => part), ['costing', 'documents']);
  assert.equal(context.S.loading.size, 0);
  context.warmOtherSections('project-1', 'staff-1', 2);
  scope.value = 'staff-2';
  scheduled();
  assert.equal(calls.length, 1);
});
