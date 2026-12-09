const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

test('related records rank name matches and exclude existing unique documents',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../public/administration.js'),'utf8');
  const script=source.replace(/\}\)\(\);\s*$/,'window.testRelatedOptions=relatedOptions;window.setTestBootstrap=value=>{state.bootstrap=value;};})();');
  assert.notEqual(script,source);
  const window={};
  vm.runInNewContext(script,{window,document:{querySelectorAll:()=>[]}});
  window.setTestBootstrap({
    employees:[
      {id:'other',name:'Zain Khan',companyId:'company'},
      {id:'used',name:'Muhammad Iqbal',companyId:'company'},
      {id:'match',name:'Muhammad Aftab Iqbal',companyId:'company'},
      {id:'foreign',name:'Muhammad Aftab',companyId:'other'}
    ],
    documentLinks:[{id:'saved-visa',type:'Visa',relatedType:'employees',relatedId:'used'}]
  });
  const ids=(type,current='')=>window.testRelatedOptions('employees','company',type,'Muhammad Aftab Iqbal',current).map(([id])=>id);
  assert.deepEqual(ids('Visa'),['match','other']);
  assert.deepEqual(ids('Visa','saved-visa'),['match','used','other']);
  assert.deepEqual(ids('Custom Document'),['match','used','other']);
});
