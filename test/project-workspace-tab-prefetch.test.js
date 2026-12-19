const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('Projects warms unvisited tabs only after the selected tab and for the current login', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'public', 'project-workspace.js'), 'utf8');
  const start = source.indexOf('function warmOtherSections(');
  const end = source.indexOf('function cacheSection(', start);
  assert.ok(start >= 0 && end > start);
  const loads = [];
  let scheduled;
  const context = {
    S: { id: 'project-1', tab: 'boq', cache: new Map([['project-1:order', {}]]), errors: new Map() },
    currentUser: { id: 'staff-1' }, salesProjectMode: 'overview',
    loadVersions: new Map([['project-1', 2]]),
    sectionNames: ['boq', 'costing', 'order', 'documents'],
    load: (...args) => loads.push(args), clearTimeout: () => {}, setTimeout: callback => { scheduled = callback; return 1; }
  };
  vm.runInNewContext(`let warmTimer; ${source.slice(start, end)}`, context);
  context.warmOtherSections('project-1', 'staff-1', 2);
  assert.equal(loads.length, 0);
  scheduled();
  assert.deepEqual(loads.map(([part]) => part), ['costing', 'documents']);
  loads.length = 0;
  context.warmOtherSections('project-1', 'staff-1', 2);
  context.currentUser.id = 'staff-2';
  scheduled();
  assert.equal(loads.length, 0);
});
