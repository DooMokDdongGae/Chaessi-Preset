import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog} from '../src/automation/engine.js';
import {verifyOrigins} from '../scripts/action-audit.mjs';
import {baseline} from '../scripts/next-contract-baseline.mjs';
import origin from './next-contract-origin.json' with {type:'json'};
import schemas from '../src/studio/inputs.json' with {type:'json'};
import {connectionAccess} from '../mcp/connection.mjs';

const policy=t=>t._meta['chaessi.dev/action'];
const wire=n=>Object.hasOwn(origin.modern,n)?'studio_'+n:n;
const restored=baseline.operations.filter(o=>o.id!==71).flatMap(o=>o.calls).map(wire);
const alter=(name,mutate)=>catalog.map(t=>{
  if(t.name!==name)return t;
  const copy=structuredClone(t);
  mutate(copy);return copy;
});

test('each old call is required, including both halves of every pair and all seven aliases',()=>{
  assert.deepEqual(verifyOrigins(catalog,schemas),{frozen:94,restored:119,pairs:38});
  for(const name of restored)
    assert.throws(()=>verifyOrigins(catalog.filter(t=>t.name!==name)),new RegExp(name+'.*missing call'));
  for(const name of Object.keys(origin.modern))
    assert.throws(()=>verifyOrigins(alter(name,t=>{t.description+=' drift';})),/Frozen action changed/);
});

test('equal counts cannot hide option loss, a changed transition, an unbound receipt or weakened billing',()=>{
  for(const [name,mutation,expected] of [
    ['review_edit_prompt_text',t=>{delete t.inputSchema.properties.selection.properties.direction;},/original input/],
    ['studio_plan_references',t=>{t.inputSchema.properties.model.enum.push('unsupported');},/original input/],
    ['review_image_operation',t=>{t.inputSchema.additionalProperties=true;},/original input/],
    ['execute_delete_history',t=>{t.inputSchema.required.pop();},/original input/],
    ['review_delete_history',t=>{policy(t).phase='read';},/wrong handler/],
    ['review_delete_history',t=>{policy(t).requires.push('history_delete');},/unsafe dependency/],
    ['review_delete_history',t=>{delete t.outputSchema.else;},/unsafe review/],
    ['execute_delete_history',t=>{policy(t).approval='none';},/approval changed/],
    ['execute_delete_history',t=>{t.outputSchema.required.pop();},/missing receipt/],
    ['review_generate_image',t=>{t.outputSchema.properties.local_approval_required.const=true;},/unsafe review/],
    ['review_image_operation',t=>{t.outputSchema.properties.local_approval_required={const:false};},/unsafe review/],
    ['execute_generate_image',t=>{policy(t).approval='required';},/approval changed/],
    ['execute_image_operation',t=>{policy(t).approval='required';},/approval changed/],
    ['execute_image_operation',t=>{policy(t).requires=[];},/effect changed/],
    ['execute_generate_image',t=>{t._meta['chaessi.dev/effect']='write';},/effect changed/]
  ])assert.throws(()=>verifyOrigins(alter(name,mutation)),expected,name);
  const inputs=structuredClone(schemas);
  delete inputs.review_edit_prompt_text.properties.selection;
  assert.throws(()=>verifyOrigins(catalog,inputs),/original input/);
});

test('actual permission filter separates read, review and execute on all 38 pairs',()=>{
  const all=['presets','settings','wildcards','history','images'];
  const access=(readOnly,grants,tools=null)=>new Set(connectionAccess(catalog,{readOnly,grants,tools}).visibleTools);
  const reader=access(true),reviewer=access(false,{read:all,review:all}),executor=access(false,{read:all,review:all,execute:all});
  const names=catalog.map(t=>t.name);
  for(const op of baseline.operations.filter(o=>o.calls.length===2)){
    const [preview,commit]=op.calls.map(wire);
    assert.ok(!reader.has(preview)&&!reader.has(commit),preview);
    assert.ok(reviewer.has(preview)&&!reviewer.has(commit),preview);
    assert.ok(executor.has(preview)&&executor.has(commit),commit);
    assert.ok(!access(false,undefined,names.filter(n=>n!==preview)).has(commit),commit);
    for(const dep of policy(catalog.find(t=>t.name===commit)).requires)
      assert.ok(!access(false,undefined,names.filter(n=>n!==dep)).has(commit),commit+' depends on '+dep);
  }
});
