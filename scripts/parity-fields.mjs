// Independent SDK input oracle. Pin canonical schema content across repositories.
// Neither this module nor the test invokes an operation, provider, or approval.
import assert from 'node:assert/strict';
import {isDeepStrictEqual as same} from 'node:util';
import {createHash} from 'node:crypto';
import {readFileSync, existsSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {makeRegistry} from '../src/actions/registry.js';

const sha = data => createHash('sha256').update(data).digest('hex');
const canonical = value => Array.isArray(value) ? value.map(canonical)
  : value && typeof value === 'object'
    ? Object.fromEntries(Object.keys(value).sort().map(k => [k,canonical(value[k])])) : value;
const fingerprint = value => sha(JSON.stringify(canonical(value)));
const originalPin = 'ae4ecb01f11740d159e7c5d4ca72e7c42b42076cf0a1e61b4f2fc4568ea410a1';
const contractPin = '21e0174416e4afe02865a072fdc3d82353fe2265e102ba8a7e4bcf11e6f52e14';
const originalFile = new URL('../../parity/original.json',import.meta.url);
const file = path => new URL('../'+path,import.meta.url);
const collisions = new Set(['manual','job_status','inspect_tags','plan_references',
  'list_workspace_images','review_composite_inpaint','execute_composite_inpaint']);
const exposed = n => collisions.has(n) ? 'studio_'+n : n;
const has = Object.hasOwn;

// With no external archive (e.g. a clean source checkout), require the exact
// canonical projection digest before generating even a single fixture.
export function contract(requireArchive = false) {
  const inputBytes = readFileSync(file('src/studio/inputs.json'));
  const input = JSON.parse(inputBytes);
  let oracle = input, archived = false;
  if (requireArchive || existsSync(originalFile)) {
    const raw = readFileSync(originalFile);
    assert.equal(sha(raw),originalPin,'original SDK export');
    const tools = JSON.parse(raw);
    assert.equal(tools.length,120);
    oracle = Object.fromEntries(tools.map(t => [t.name,t.inputSchema]));
    assert.equal(Object.keys(oracle).length,120);
    assert.ok(oracle.receive_text);
    delete oracle.receive_text;
    const model = oracle.plan_references.properties.model;
    assert.deepEqual(model.enum,['nai-diffusion-5-full','nai-diffusion-4-5-full']);
    model.enum.pop();
    for (const name of ['review_save_reference','review_replace_reference']) {
      assert.deepEqual(oracle[name].properties.normalizeStrength,{default:true,type:'boolean'});
      delete oracle[name].properties.normalizeStrength;
    }
    archived = true;
  }
  assert.equal(fingerprint(oracle),contractPin,'unexpected SDK projection');
  assert.deepEqual(input,oracle);
  return {oracle,archived,originalPin,contractPin,inputSha:sha(inputBytes)};
}

const typesOf = s => [].concat(s.type??[]);
const matches = (t,v) => t==='null' ? v===null : t==='array' ? Array.isArray(v)
  : t==='integer' ? Number.isInteger(v) : t==='object' ? !!v && typeof v==='object' && !Array.isArray(v)
  : typeof v===t;
const deref = (s,root) => {
  assert.equal(s.$ref,'#/definitions/__schema0');
  return root.definitions.__schema0;
};
const parts = (s,i) => Array.isArray(s.items) ? s.items[i]??s.additionalItems : s.items;

// Implement only the pinned draft-7 vocabulary here, independently of SDK Ajv.
function valid(s,v,root) {
  if (s===false || s===true) return s;
  if (s.$ref) return valid(deref(s,root),v,root);
  if (s.anyOf && !s.anyOf.some(x=>valid(x,v,root))) return false;
  if (s.oneOf && s.oneOf.filter(x=>valid(x,v,root)).length!==1) return false;
  if (has(s,'const') && v!==s.const || s.enum && !s.enum.includes(v)) return false;
  if (!s.type) return true;
  if (!typesOf(s).some(t=>matches(t,v))) return false;
  if (typeof v==='string') {
    const length = [...v].length;
    return !(length<s.minLength || length>s.maxLength ||
      s.pattern && !new RegExp(s.pattern,'u').test(v) ||
      s.format==='uuid' && !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v));
  }
  if (typeof v==='number') return !(v<s.minimum || v>s.maximum ||
    v<=s.exclusiveMinimum || s.multipleOf && v%s.multipleOf!==0);
  if (Array.isArray(v)) return !(v.length<s.minItems || v.length>s.maxItems) &&
    v.every((x,i)=>valid(parts(s,i),x,root));
  if (v && typeof v==='object') return (s.required??[]).every(k=>has(v,k)) &&
    Object.entries(v).every(([k,x])=>(!s.propertyNames || valid(s.propertyNames,k,root)) &&
      valid(s.properties?.[k]??s.additionalProperties,x,root));
  return true;
}

// Default materialization may add absent fields, never replace explicit values.
function normalized(s,v,root) {
  if (s.$ref) return v; // recursive plain JSON has no defaults
  for (const choice of s.anyOf??s.oneOf??[]) if (valid(choice,v,root)) return normalized(choice,v,root);
  if (Array.isArray(v)) return v.map((x,i)=>normalized(parts(s,i),x,root));
  if (v && typeof v==='object') {
    const out={...v};
    for (const [k,x] of Object.entries(s.properties??{})) {
      if (has(out,k)) out[k]=normalized(x,out[k],root);
      else if (has(x,'default')) out[k]=normalized(x,structuredClone(x.default),root);
    }
    return out;
  }
  return v;
}

const id = '00000000-0000-4000-8000-000000000001';
function textOf(s,length) {
  const pattern=s.pattern??'';
  if (s.format || pattern.includes('{8}-')) return id;
  if (pattern.includes('{64}')) return 'b'.repeat(64);
  if (pattern.startsWith('^bg_')) return 'bg_abcdef012345';
  if (pattern.startsWith('^spot_')) return 'spot_abcdef012345';
  if (pattern.includes('webp')) return 'cover.png';
  if (pattern.endsWith('json$')) return 'cover.json';
  return 'a'.repeat(length??Math.max(8,s.minLength??0));
}

function sample(s,rich=false,type=typesOf(s)[0]) {
  if (s.$ref) return {nested:['한글',false,1,null,[],{a:'x'}]};
  if (s.oneOf || s.anyOf) return sample((s.oneOf??s.anyOf)[0],rich);
  if (s.enum) return s.enum.at(rich?-1:0);
  if (has(s,'const')) return s.const;
  switch (type) {
    case 'object': return Object.fromEntries(Object.entries(s.properties??{})
      .filter(([k])=>rich||s.required?.includes(k)).map(([k,x])=>[k,sample(x,rich)]));
    case 'array': return Array.from({length:Math.max(s.minItems??0,1)},(_,i)=>sample(parts(s,i),rich));
    case 'integer': case 'number': return s.minimum??(s.exclusiveMinimum===0 ? 1 : 0);
    case 'string': return textOf(s);
    case 'boolean': return rich;
    case 'null': return null;
    default: throw Error('Unhandled schema: '+JSON.stringify(s).slice(0,150));
  }
}

const vocabulary = new Set(('type properties additionalProperties default enum minLength maxLength pattern required maxItems items minimum maximum anyOf const minItems multipleOf oneOf format exclusiveMinimum additionalItems propertyNames $ref definitions').split(' '));
function visit(root,test) {
  let definitionVisited=false;
  function walk(s,path,wrap,omit,required) {
    for (const k of Object.keys(s)) assert.ok(vocabulary.has(k),'Uncovered keyword '+k);
    const send=(label,v)=>test(path,label,wrap(v));
    const value=sample(s);
    send('fixture',value);
    if (omit) test(path,required?'missing-required':'omit-optional',omit());
    if (has(s,'default')) send('explicit-default',s.default);
    if (s.$ref) {
      send('deep-json',[[{levels:[{ok:false,amount:0},'✨']}],null]);
      if (!definitionVisited) {
        definitionVisited=true;
        walk(deref(s,root),'#/definitions/__schema0',wrap);
      }
      return;
    }
    for (const alt of [null,false,0,'',[],{}]) {
      if (!valid(s,alt,root)) {send('wrong-type',alt);break;}
    }
    if (s.enum) {
      s.enum.forEach((v,i)=>send('enum-'+i,v));
      send('invalid-enum','invalid-choice-xyz');
    }
    if (has(s,'const')) send('invalid-const',typeof s.const==='number'?41:'invalid-choice-xyz');
    for (const key of ['oneOf','anyOf']) {
      s[key]?.forEach((choice,i)=>walk(choice,path+'/'+key+'/'+i,wrap));
    }
    for (const t of typesOf(s)) {
      if (typesOf(s).length>1) send('type-'+t,sample(s,false,t));
      if (t==='object') {
        send('rich',sample(s,true));
        send('extra-key',{...value,cover_probe:'synthetic'});
        for (const [k,child] of Object.entries(s.properties??{})) {
          walk(child,path+'/properties/'+k,x=>wrap({...value,[k]:x}),()=>{
            const obj={...value};delete obj[k];return wrap(obj);
          },s.required?.includes(k));
        }
        if (s.propertyNames) {
          for (const name of ['','한글','scalar-key']) test(path+'/propertyNames','key-'+name,wrap({[name]:'safe'}));
          test(path+'/propertyNames','reserved-key',wrap({constructor:'safe'}),true);
        }
        if (typeof s.additionalProperties==='object') {
          walk(s.additionalProperties,path+'/additionalProperties',x=>wrap({key:x}));
        }
      }
      if (t==='array') {
        const lengths=new Set([0,1,2]);
        for (const n of [s.minItems,s.maxItems]) if (Number.isInteger(n)) {
          lengths.add(n);lengths.add(n+1);if (n>0) lengths.add(n-1);
        }
        for (const count of lengths) {
          send('items-'+count,Array.from({length:count},(_,i)=>sample(parts(s,i)||s.items[0])));
        }
        if (Array.isArray(s.items)) {
          s.items.forEach((child,i)=>walk(child,path+'/items/'+i,x=>wrap(value.map((a,j)=>i===j?x:a))));
        } else walk(s.items,path+'/items',x=>wrap([x,...value.slice(1)]));
      }
      if (t==='boolean') {send('true',true);send('false',false);}
      if (t==='number'||t==='integer') {
        const step=s.multipleOf??1;
        for(const b of ['minimum','maximum','exclusiveMinimum']) if(has(s,b)) {
          for(const delta of [-step,0,step]) send(b+(delta===0?'':delta>0?'+':'-'),s[b]+delta);
        }
        send('fraction',0.5);send('nonzero',step);
        if (s.multipleOf) send('nonmultiple',value+1);
      }
      if (t==='string') {
        send('empty','');send('weights','1.25::하늘🌈::,  rain\n구름');
        if (s.pattern) send('bad-pattern','\0');
        if (s.format) send('bad-format',id.slice(1));
        for(const b of ['minLength','maxLength']) if (has(s,b)) {
          for(const n of [s[b]-1,s[b],s[b]+1]) if(n>=0) send(b+'-'+n,'a'.repeat(n));
          if (b==='maxLength') send('unicode-max','🌈'.repeat(s[b]));
        }
        const bound=s.pattern?.match(/\{(\d+),(\d+)\}/);
        if (bound) {
          const suffix=s.pattern.includes('webp')?'.png':s.pattern.endsWith('json$')?'.json':'';
          for (const n of new Set([+bound[1]-1,+bound[1],+bound[2],+bound[2]+1]))
            if (n>=0) send('regex-length-'+n,'a'.repeat(n)+suffix);
          if (s.pattern.includes('prn')) send('device-name','con');
        }
      }
    }
  }
  walk(root,'#',v=>v);
  assert.equal(Boolean(root.definitions),definitionVisited);
}

export function exercise(schema,prepare,forward) {
  const paths = new Map(), failures=[];
  let accepted=0,rejected=0,guards=0,handed=0;
  visit(schema,(path,label,args,reserved=false)=>{
    if (!paths.has(path)) paths.set(path,{path,accept:[],reject:[]});
    const row=paths.get(path);
    const expected=!reserved&&valid(schema,args,schema);
    row[expected?'accept':'reject'].push(label);
    if (expected) accepted++;else rejected++;
    if (reserved) guards++;
    const before=structuredClone(args);
    let data,reason;
    try {data=prepare(args);} catch (err) {reason=err.type??err.code??err.name;}
    const fail=error=>failures.push({path,label,error});
    if (!same(before,args)) fail('caller-mutated');
    if (['fixture','rich','explicit-default'].includes(label)&&!expected) fail('invalid-control');
    if (!expected) {
      if(reason!==(reserved?'invalid_key':'invalid_arguments')) fail(reason??'accepted-invalid');
    } else if(reason) fail(reason);
    else if (!same(data,normalized(schema,before,schema))) fail('option-or-default-changed');
    else if(forward) {
      const copy = structuredClone(data);
      if (!forward(data,copy)) fail('dispatch-altered');
      else handed++;
    }
  });
  return {accepted,rejected,guards,handed,failures,paths:[...paths.values()]};
}

function appendix() {
  const f = new URL('../../DOCS.md',import.meta.url);
  const index = {};
  if (existsSync(f)) for (const line of readFileSync(f,'utf8').split(/\r?\n/)) {
    const [,n,version,source,operation] = line.split('|');
    if (!/^\d+$/.test(n)||!/^(391|40\d)$/.test(version)) continue;
    const group=operation.endsWith('*')?['review_'+operation.slice(0,-1),'execute_'+operation.slice(0,-1)]:[operation];
    for (const key of group) index[key]={number:Number(n),source};
  }
  return index;
}

export async function audit({baseline=false,archive=false}={}) {
  const {oracle,...pins}=contract(archive);
  const appendixMap=appendix();
  const reference=JSON.parse(readFileSync(file('tests/next-contract-baseline.json')));
  const origin=JSON.parse(readFileSync(file('tests/next-contract-origin.json')));
  const {operations,tools}=reference;
  assert.equal(reference.inputsSha256,contractPin);
  assert.equal(origin.inputsSha256,contractPin);
  assert.equal(reference.operationsSha256,'3bc984cd9d47b3348bf077844c858d52687f245ac06e98074752b38d9c891c77');
  assert.equal(reference.toolsSha256,'57589e44292b88e37b520120c494db208bda215ca645f9eb9dd658a7fcfebb2f');
  assert.equal(fingerprint(operations),reference.operationsSha256);
  assert.equal(fingerprint(tools),reference.toolsSha256);
  assert.equal(origin.operations,reference.operationsSha256);
  assert.deepEqual(origin.inputs,Object.fromEntries(Object.entries(oracle).map(([name,s])=>[name,fingerprint(s)])));
  const applicable=operations.filter(op=>op.id!==71);
  assert.equal(applicable.length,81);
  assert.deepEqual(applicable.flatMap(op=>op.calls).sort(),Object.keys(oracle).sort());
  for (const op of applicable) for (const name of op.calls) {
    if (!appendixMap[name]) appendixMap[name]={number:op.id,source:op.module};
    assert.equal(appendixMap[name].number,op.id);
  }
  const {catalog,contractVersion}=await import('../src/automation/engine.js');
  const {buildActions}=await import('../src/studio/bridge.action.js');
  const original=catalog.filter(t=>!t._meta['chaessi.dev/action'].legacy);
  const studio=catalog.filter(t=>t._meta['chaessi.dev/action'].legacy);
  const base=original.map(t=>({name:t.name,effect:t._meta['chaessi.dev/effect']}));
  const definitions=baseline?Object.entries(JSON.parse(readFileSync(file('src/studio/inputs.json'))))
    .map(([name,inputSchema])=>({name:exposed(name),description:'schema test',effect:'read',
      inputSchema,outputSchema:{type:'object'},models:['*'],scope:'actor',approval:'none',
      version:'1',undo:false,conditions:'test only',execute(){throw Error('no execution');}}))
    :(await buildActions(base)).map(a=>({...a,source:'studio/bridge.action.js'}));
  const registry=makeRegistry(definitions);
  if (!baseline) assert.deepEqual(registry.catalog,studio,'engine catalog vs registered definitions');
  assert.equal(base.length,94);
  assert.ok(!catalog.some(t=>t.name==='receive_text'||t.name==='studio_receive_text'));
  const rows=[],missing=[],failures=[];
  for (const [name,schema] of Object.entries(oracle)) {
    const id=exposed(name);
    if (!registry.catalog.some(t=>t.name===id)) {missing.push(name);continue;}
    const entry=registry.resolve(id);
    assert.deepEqual(entry.tool.inputSchema,schema,name);
    const policy=entry.tool._meta['chaessi.dev/action'];
    if (!baseline) {
      assert.equal(policy.legacy,name);
      assert.equal(base.some(t=>t.name===name),collisions.has(name));
    }
    const forward=baseline?undefined:(data,copy)=>{
      // Intercept the real registered callback at ctx.studio, before any
      // approval, actor state, user file access, or invocation of a handler.
      let deliveries=0,ok=false;
      entry.execute(data,{studio(op,phase,received){
        deliveries++;
        const dispatch=['review','execute'].includes(phase)?phase+'_'+op.name:op.name;
        ok=dispatch===name&&phase===policy.phase&&same(received,copy);
      }});
      return deliveries===1&&ok;
    };
    const {failures:issues,...row}=exercise(schema,entry.prepare,forward);
    failures.push(...issues.map(issue=>({name,...issue})));
    rows.push({name,id,...appendixMap[name],phase:policy.phase??'baseline',
      fixtureSha:fingerprint(sample(schema)),options:Object.keys(schema.properties),...row});
  }
  for (const [name,key,value] of [['plan_references','model','nai-diffusion-4-5-full'],
    ['review_save_reference','normalizeStrength',true],['review_replace_reference','normalizeStrength',false]]) {
    if (missing.includes(name)) continue;
    const args={...sample(oracle[name]),[key]:value};
    assert.throws(()=>registry.resolve(exposed(name)).prepare(args),{type:'invalid_arguments'});
  }
  const sum=fn=>rows.reduce((n,r)=>n+fn(r),0);
  const summary={mode:baseline?'schema-only':'engine+registry+bridge',...pins,contractVersion,
    base:base.length,registered:studio.length,checked:rows.length,
    aliases:rows.filter(t=>t.name!==t.id).length,options:sum(t=>t.options.length),
    paths:sum(t=>t.paths.length),properties:sum(t=>t.paths.filter(x=>/\/properties\/[^/]+$/.test(x.path)).length),
    accepts:sum(t=>t.accepted),rejects:sum(t=>t.rejected),guards:sum(t=>t.guards),
    handed:sum(t=>t.handed),failures:failures.length,missing,
    handlersRun:false};
  return {summary,failures,rows};
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const args=process.argv.slice(2);
  assert.ok(args.every(a=>a==='--baseline'||/^--evidence=[a-z0-9-]+$/.test(a)));
  const target=args.find(a=>a.startsWith('--evidence='));
  const result=await audit({baseline:args.includes('--baseline'),archive:Boolean(target)});
  console.log(JSON.stringify(result.summary));
  if (target) writeFileSync(new URL('../../parity/COVER/'+target.split('=')[1]+'.json',import.meta.url),
    JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  if (result.failures.length) console.error(result.failures.slice(0,8));
  if (result.summary.missing.length||result.failures.length||
    (!args.includes('--baseline')&&result.summary.registered!==119)) process.exitCode=1;
}
