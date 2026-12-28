import test from 'node:test';
import assert from 'node:assert/strict';
import {createApprovals} from '../src/services/ai-approval.js';
import {adapt} from '../src/actions/adapt.js';
import {makeRegistry} from '../src/actions/registry.js';
import {catalog,createEngine,contractVersion} from '../src/automation/engine.js';
import {createHash} from 'node:crypto';

const shape={type:'object',properties:{axis:{type:'string',enum:['x','y'],default:'x'}},required:[],additionalProperties:false};
const action={name:'probe',description:'Check an axis.',version:'1',models:['*'],conditions:'Local only',
  scope:'actor',undo:false,approval:'none',effect:'read',inputSchema:shape,outputSchema:{...shape,required:['axis']},execute:a=>a};

test('closed policy and schema, including invalid handlers, defaults and undeclared effects',()=>{
  for(const key of Object.keys(action)){
    const broken={...action};delete broken[key];
    assert.throws(()=>makeRegistry([broken]),undefined,key);
  }
  for(const patch of [{effect:'unknown'},{effect:'paid',approval:'required'},{effect:'delete',scope:'shared'},
    {version:''},{name:'__proto__'},{execute:0},{approval:'unspecified'},{canRun:true},{inputSchema:{...shape,additionalProperties:true}},
    {inputSchema:{...shape,properties:{axis:{type:'integer',default:'x'}}}}]){
    assert.throws(()=>makeRegistry([{...action,...patch}]));
  }
  assert.throws(()=>makeRegistry([action,action]),/duplicate/);
  const registry=makeRegistry([action]);
  const entry=registry.resolve('probe');
  assert.deepEqual(entry.prepare({}),{axis:'x'});
  assert.throws(()=>entry.prepare({side:'x'}),{type:'invalid_arguments'});
  assert.throws(()=>entry.result({axis:'z'}),{type:'invalid_result'});
  assert.throws(()=>entry.result(undefined),{type:'invalid_result'});
  assert.throws(()=>entry.result({axis:'x',secret:'Bearer example'}));
});
test('actor cannot request the user lane; list and dispatch both reject restricted actions',async()=>{
  const engine=createEngine({version:'qa'});
  assert.equal(contractVersion,createHash('sha256').update(JSON.stringify(catalog)).digest('hex'));
  assert.equal(engine.contractVersion,contractVersion);
  const granted={effects:['read'],tools:['status','library_create','account_usage']};
  assert.deepEqual(engine.list(granted).map(t=>t.name),['status']);
  for(const invalid of [null,{},true,{tools:null},{effects:null},{tools:[]},{effects:['missing']}]){
    assert.equal(engine.list(invalid).length,0);
    await assert.rejects(engine('reader','status',{},invalid),{type:'permission_denied'});
  }
  for(const name of ['library_create','account_usage','generation_submit','job_cancel','workspace_get'])
    await assert.rejects(engine('reader',name,{},granted),{type:'permission_denied'});
  await assert.rejects(engine('user','status',{}),{type:'unknown_operation'});
  assert.equal((await engine.ui('status')).actor,'user');
  const limited=await engine('reader','status',{},granted);
  assert.equal(limited.actor,'reader');
  assert.deepEqual(limited.tools,['status']);
  assert.deepEqual(limited.permissions,['read']);
  assert.deepEqual(limited.approval_required,[]);
  assert.equal(limited.approval_max_seconds,300);
  const {confirm}=createApprovals({now:()=>1000,decide:async()=>true});
  const decision=await confirm({actor:'tester',name:'category_add',effect:'write',binding:{}});
  assert.equal(decision.expires_at,1000+limited.approval_max_seconds*1000);
  assert.throws(()=>adapt('test',{unspecified:['X','write',{}]},()=>{}),/Explicit write scope/);
  await assert.rejects(engine('reader','category_add',{name:'sample'}),{type:'approval_required'});
});
test('denied or revoked approval never calls the handler and an isolated user action never grants MCP access',async()=>{
  let calls=0;
  const access={effects:['write'],tools:['category_add']};
  const engine=createEngine({api:async()=>{calls++;return {ok:true};},approve:async ({actor})=>{
    if(actor==='revoked'){access.tools.length=0;return {approved:true,digest:'review'};}
    if(actor==='incomplete')return {};
    return false;
  }});
  await assert.rejects(engine('denied','category_add',{name:'x'},access),{type:'approval_denied'});
  await assert.rejects(engine('incomplete','category_add',{name:'x'},access),{type:'approval_denied'});
  await assert.rejects(engine('revoked','category_add',{name:'x'},access),{type:'permission_denied'});
  assert.equal(calls,0);
  assert.deepEqual(await engine.ui('category_add',{name:'x'}),{ok:true});
  assert.equal(calls,1);
  await assert.rejects(engine('denied','category_add',{name:'x'},access),{type:'permission_denied'});
});
test('every discovered input rejects extra properties and every result rejects an invalid envelope',async()=>{
  const engine=createEngine({});
  for(const tool of engine.list()){
    await assert.rejects(engine('probe',tool.name,{unknown_action_field:1}),{type:'invalid_arguments'});
    assert.equal(tool.outputSchema.type,'object');
    assert.equal(tool._meta['chaessi.dev/action'].id,tool.name);
  }
});
