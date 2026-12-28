import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AjvJsonSchemaValidator } from '@modelcontextprotocol/sdk/validation/ajv';
import { baseline } from '../scripts/next-contract-baseline.mjs';
import { validateInputs, differences, inventory, verifyPhase, compareDiscovery,
  collectEvidence, render, writeNew } from '../scripts/parity-report.mjs';

const inputs=JSON.parse(await readFile(new URL('../src/studio/inputs.json',import.meta.url),'utf8'));
const validator=new AjvJsonSchemaValidator();
const valid=(schema,value)=>validator.getValidator(schema)(value).valid;
const operation=id=>baseline.operations.find(o=>o.id===id);

test('the reviewed Studio subset preserves 81 operations with 38 distinct review and execute pairs',()=>{
  validateInputs(inputs);
  const operations=baseline.operations.filter(o=>o.id!==71);
  assert.equal(operations.length,81);
  assert.equal(operations.filter(o=>o.calls.length===2).length,38);
  assert.equal(Object.keys(inputs).length,119);
  assert.equal(Object.values(inputs).reduce((n,s)=>n+Object.keys(s.properties).length,0),308);
  assert.equal(Object.values(inputs).reduce((n,s)=>n+inventory(s).length,0),745);
  for(const {calls} of operations.filter(o=>o.calls.length===2)){
    const [review,execute]=calls;
    assert.equal(review.replace(/^review_/,'execute_'),execute);
    assert.notDeepEqual(inputs[review],inputs[execute]);
    const receipt={request_id:'11111111-1111-4111-8111-111111111111',review_sha256:'a'.repeat(64)};
    assert.ok(valid(inputs[execute],receipt));
    for(const mutation of [{...receipt,request_id:'bad'},{...receipt,review_sha256:'a'.repeat(63)},
      {request_id:receipt.request_id},{review_sha256:receipt.review_sha256},{...receipt,extra:false}]){
      assert.equal(valid(inputs[execute],mutation),false,execute);
    }
  }
});

test('retired input choices cannot be reintroduced and retained choices cannot be removed',()=>{
  const model=inputs.plan_references.properties.model;
  assert.deepEqual(model.enum,['nai-diffusion-5-full']);
  assert.equal(valid(model,'nai-diffusion-4-5-full'),false);
  for(const edit of [
    copy=>copy.plan_references.properties.model.enum.push('nai-diffusion-4-5-full'),
    copy=>{copy[operation(71).calls[0]]={type:'object',properties:{},additionalProperties:false}},
    ...[77,78].map(id=>copy=>{copy[operation(id).calls[0]].properties.normalizeStrength={type:'boolean',default:true}}),
    copy=>{delete copy.review_generate_image.properties.mode},
    copy=>{copy.review_generate_image.properties.model.enum.pop()}
  ]){
    const copy=structuredClone(inputs);edit(copy);
    assert.throws(()=>validateInputs(copy),/Retired|Studio names|fingerprint/);
  }
});

test('nested fields, branch choices, defaults, bounds and required flags are compared recursively',()=>{
  const original=inputs.edit_draft;
  const next=structuredClone(original);
  next.properties.edits.maxItems=127;
  next.properties.edits.items.oneOf[0].properties.mode.enum.pop();
  delete next.properties.edits.items.oneOf[0].properties.field;
  next.required=[];
  const changes=differences(original,next);
  for(const path of ['/properties/edits/maxItems','/properties/edits/items/oneOf/0/properties/mode/enum/',
    '/properties/edits/items/oneOf/0/properties/field','/required/']){
    assert.ok(changes.some(c=>c.startsWith(path)),path);
  }
  const list=structuredClone(inputs.list_presets);
  list.properties.query.default='changed';
  assert.deepEqual(differences(inputs.list_presets,list),['/properties/query/default']);
});

test('the recursive settings schema resolves locally, including arrays and objects',()=>{
  const s=inputs.review_image_operation;
  const a={revision:0,job_id:'abcdefgh',source:{asset:'sample.png'},tool:'canvas',
    settings:{layers:[{filter:[0,1,false,null,'value']},[]]}};
  assert.ok(valid(s,a));
  assert.equal(valid(s,{...a,settings:false}),false);
  const broken=structuredClone(s);
  delete broken.definitions.__schema0;
  assert.throws(()=>validator.getValidator(broken));
});

test('same-size discovery drift, duplicate names, phase confusion and missing approval fail',()=>{
  const name='execute_add_category';
  const t={name,inputSchema:inputs[name],_meta:{'chaessi.dev/effect':'write',
    'chaessi.dev/action':{id:name,legacy:name,phase:'execute',approval:'required'}},
    outputSchema:{properties:{committed:{},request_id:{},review_sha256:{},result:{},result_sha256:{}}}};
  verifyPhase(t,name);
  compareDiscovery([t],[structuredClone(t)]);
  assert.throws(()=>compareDiscovery([t],[t,t]),/duplicate/);
  assert.throws(()=>compareDiscovery([t],[{...t,inputSchema:inputs.review_add_category}]),/inputSchema/);
  for(const change of [x=>{x._meta['chaessi.dev/action'].phase='review'},
    x=>{x._meta['chaessi.dev/action'].approval='none'},x=>{delete x.outputSchema.properties.review_sha256}]){
    const bad=structuredClone(t);change(bad);
    assert.throws(()=>verifyPhase(bad,name));
  }
});

test('only --sdk accepts the exact RGBA projection alongside the original tuple',()=>{
  const board={name:'edit_artboard',inputSchema:inputs.edit_artboard,annotations:{readOnlyHint:false}};
  const other={name:'list_presets',inputSchema:inputs.list_presets};
  const original=[board,other];
  const rgba=t=>t.inputSchema.properties.action.oneOf.find(s=>s.properties.type.const==='stroke').properties.rgba;
  const listed=structuredClone(original);
  rgba(listed[0]).items=rgba(listed[0]).items[0];
  delete rgba(listed[0]).additionalItems;
  const sdk=tools=>compareDiscovery(original,tools,{sdk:true});
  sdk(original);
  sdk(listed);
  assert.throws(()=>compareDiscovery(original,listed),/edit_artboard.*rgba/);
  assert.ok(!Array.isArray(rgba(listed[0]).items));
  assert.ok(Array.isArray(rgba(board).items));
  for(const change of [
    x=>rgba(x[0]).items.maximum=256,
    x=>rgba(x[0]).minItems=3,
    x=>rgba(x[0]).maxItems=5,
    x=>rgba(x[0]).additionalItems=false,
    x=>x[0].inputSchema.required=[],
    x=>x[0].annotations.readOnlyHint=true,
    x=>x[1].inputSchema.properties.query.default='changed',
    x=>x.pop(), x=>x.push(x[0])
  ]){
    const bad=structuredClone(listed);
    change(bad);
    assert.throws(()=>sdk(bad));
  }
  const mixed=structuredClone(original);
  rgba(mixed[0]).items[3].maximum=254;
  assert.throws(()=>sdk(mixed));
});

test('report evidence is per call and option, rejects duplicates and preserves an existing report',async()=>{
  const name='review_add_category';
  const row={name,id:5,options:{name:'input assertion'},evidence:'example.test.mjs',limits:'mock only'};
  const fixture={[name]:inputs[name]};
  const inspect=rows=>collectEvidence([['team.json',rows]],fixture).issues;
  assert.deepEqual(inspect([row]),[]);
  assert.ok(inspect([row,row]).some(s=>s.startsWith('Duplicate')));
  assert.ok(inspect([{...row,options:{}}]).some(s=>s.includes('evidence for name')));
  assert.ok(inspect([]).length);
  const dir=await mkdtemp(join(tmpdir(),'studio-report-'));
  try{
    const out=join(dir,'report.md');
    await writeNew(out,'first');
    await assert.rejects(writeNew(out,'second'),{code:'EEXIST'});
    assert.equal(await readFile(out,'utf8'),'first');
  }finally{await rm(dir,{recursive:true,force:true})}
});

test('a complete synthetic ledger renders one section for every approved call, including nested fields',()=>{
  const fixture=baseline.operations.flatMap(op=>op.calls.filter(name=>Object.hasOwn(inputs,name)).map(name=>({
    id:op.id,name,evidence:'synthetic evidence',limits:'synthetic fixture only',
    options:Object.fromEntries(Object.keys(inputs[name].properties).map(key=>[key,'example '+key]))
  })));
  const proof=collectEvidence([['synthetic.json',fixture]],inputs);
  assert.deepEqual(proof.issues,[]);
  const targets=new Map(fixture.map(({name})=>[name,name]));
  const report=render({inputs,targets,proof,sdk:false,summary:{},retained:[]});
  assert.equal(report.match(/^### /gm).length,119);
  assert.match(report,/\/edits\/items\/oneOf\/0\/mode/);
  assert.match(report,/example review_sha256/);
  assert.doesNotMatch(report,/미제출/);
});
