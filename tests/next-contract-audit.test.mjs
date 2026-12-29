import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalog} from '../src/automation/engine.js';
import {auditContracts,checkHandlers,captureUI,checkUI,equalSurfaces} from '../scripts/action-audit.mjs';
import {verifyBaseline} from '../scripts/next-contract-baseline.mjs';
const reviewed=JSON.parse(readFileSync(new URL('./next-contract-reviewed.json',import.meta.url)));
test('removing only a required approval, handler or input option blocks the build',async()=>{
  const altered=structuredClone(catalog);
  const policy=altered.find(t=>t.name==='library_delete')._meta['chaessi.dev/action'];
  policy.approval='none';
  assert.throws(()=>auditContracts(altered,reviewed.contracts),/permissions changed/);
  assert.throws(()=>equalSurfaces(altered,catalog),/PRIVATE/);
  const removed=structuredClone(catalog);
  delete removed.find(t=>t.name==='composite_edit').inputSchema.properties.transform;
  assert.throws(()=>auditContracts(removed,reviewed.contracts),/transform/);
  const handlers=(await captureUI()).handlers;
  handlers.delete('status');
  assert.throws(()=>checkHandlers(handlers,catalog),/status/);
  const reversed=structuredClone(catalog);
  reversed.find(t=>t.name==='library_delete')._meta['chaessi.dev/effect']='read';
  assert.throws(()=>verifyBaseline(reversed),/effect/);
});
test('only four provider actions skip local cost prompts and all retain the cost boundary',()=>{
  const billed=catalog.filter(t=>t._meta['chaessi.dev/effect']==='paid');
  assert.deepEqual(billed.map(t=>t.name).sort(),['execute_generate_image','execute_image_operation','generation_submit','image_run']);
  for(const tool of billed){
    const p=tool._meta['chaessi.dev/action'];
    assert.deepEqual([p.approval,p.external,p.cost],['none',true,'possible']);
    assert.ok(p.errors.includes('cost_limit')&&!p.errors.includes('approval_required'));
    for(const drift of [{cost:'none'},{external:false},{approval:'required'}]){
      const altered=structuredClone(tool);
      Object.assign(altered._meta['chaessi.dev/action'],drift);
      assert.throws(()=>auditContracts(catalog.map(t=>t===tool?altered:t),reviewed.contracts),/permissions changed|Unsafe billing/);
    }
  }
  for(const name of ['execute_composite_inpaint','studio_execute_composite_inpaint','image_local_save','library_delete']){
    const tool=catalog.find(t=>t.name===name);
    assert.equal(tool._meta['chaessi.dev/action'].approval,'required',name);
  }
});
test('independent reviewed controls and declared option coverage detect UI-only changes',async()=>{
  const actual=await captureUI();
  checkUI(actual,reviewed.ui,catalog);
  assert.ok(actual.ui['src/ui/manual-next.js']);
  actual.names.set('composite_edit',[{file:'test',field:'missing_option'}]);
  assert.throws(()=>checkUI(actual,reviewed.ui,catalog),/missing_option/);
  actual.names.delete('composite_edit');
  actual.names.set('unlisted',[{file:'test'}]);
  assert.throws(()=>checkUI(actual,reviewed.ui,catalog),/unlisted/);
});
