import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalog} from '../src/automation/engine.js';
import {verifyBaseline, compareInputs, baseline} from '../scripts/next-contract-baseline.mjs';

test('historical operations are distinct from registration count and explicitly retired scope',()=>{
  const {operations,tools,retired}=baseline;
  assert.equal(operations.length,82);
  assert.deepEqual(operations.map(x=>x.id),Array.from({length:82},(_,i)=>i+1));
  assert.equal(new Set(operations.flatMap(x=>x.calls)).size,120);
  assert.equal(operations.filter(x=>x.calls.length===2).length,38);
  for (const row of operations) {
    if (row.calls.length===2) assert.equal(row.calls[1],row.calls[0].replace(/^review_/,'execute_'));
    for (const name of row.via) assert.ok(tools.some(t=>t.name===name),name);
  }
  assert.deepEqual(['mapped','partial','absent','G'].map(tag=>operations.filter(x=>x.comparison===tag).length),[39,38,4,1]);
  assert.deepEqual(operations.filter(x=>x.comparison==='absent').map(x=>x.id),[20,54,60,67]);
  assert.deepEqual(operations.find(x=>x.comparison==='G').calls,[retired.legacy]);
  assert.equal(new Set(tools.map(t=>t.name)).size,78);
  assert.equal(tools.filter(t=>t.name!==retired.tool).length,77);
});
test('public contract remains a superset of the shared baseline',()=>{
  verifyBaseline(catalog);
  const published=JSON.parse(readFileSync(new URL('../mcp/tools.json',import.meta.url)));
  assert.deepEqual(published,catalog);
});
test('silent rename, narrower nested options and deleted enum choices block a release',()=>{
  const list=structuredClone(baseline.tools);
  list.find(t=>t.name==='status').name='status_other';
  assert.throws(()=>verifyBaseline(list),/status/);
  const old={type:'object',properties:{xs:{type:'array',items:{type:'integer',enum:[1,2]}}},required:[]};
  for (const mutate of [s=>s.properties.xs.items.enum.pop(),s=>s.required.push('xs'),s=>s.properties.xs.items.minimum=2,s=>delete s.properties.xs]) {
    const next=structuredClone(old);mutate(next);
    assert.throws(()=>compareInputs(old,next,'probe'),/probe/);
  }
});
test('only the reviewed RGBA extension and V5 normalized fidelity domain are recognized',()=>{
  const before=baseline.tools.find(x=>x.name==='image_canvas').inputSchema.properties.actions.items.properties.color;
  const path='image_canvas.actions[].color';
  const next=catalog.find(x=>x.name==='image_canvas').inputSchema.properties.actions.items.properties.color;
  compareInputs(before,next,path);
  for(const color of ['#AABBCC','#aBbCcD','#000000','#ffffff','#0044227F'])assert.match(color,new RegExp(next.pattern));
  assert.throws(()=>compareInputs(before,{...next,pattern:'^#[a-fA-F0-9]{8}$'},path),/pattern/);
  assert.throws(()=>compareInputs(before,next,'unrelated'),/pattern/);
  for(const name of ['reference_add','reference_edit']){
    const field=catalog.find(x=>x.name===name).inputSchema.properties.fidelity;
    assert.equal(field.minimum,0);
    assert.equal(field.maximum,1);
    assert.throws(()=>compareInputs({type:'number'},{...field,maximum:0.99},name+'.fidelity'),/fidelity/);
  }
});

test('an existing default is protected independently of the option type',()=>{
  const old={type:'string',default:'x'};
  assert.throws(()=>compareInputs(old,{type:'string'},'flip.axis'),/default/);
  assert.throws(()=>compareInputs(old,{...old,default:'y'},'flip.axis'),/default/);
});
