// Audit only. Never import the historical server into the app or derive the reference from the candidate.
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile, realpath } from 'node:fs/promises';
import { dirname, join, resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual as equal } from 'node:util';
import { AjvJsonSchemaValidator } from '@modelcontextprotocol/sdk/validation/ajv';
import { baseline } from './next-contract-baseline.mjs';
import { canonicalInput } from '../tests/sdk-input.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const folder=resolve(root,'../parity');
const pinned={
  original:'9ab9c4f65efad49b575f035a8875e0be4f4aa34a3545352e47ff6e8cbaa308b4',
  retained:'ba129a08d1ea5b52307e27101d6d8b31e5a656997e60ba37e3f2de05dd2ea765',
  inputs:'625b51814b69fa851f5b7631709b4ba955cf7c0a203bb4d220b17c6325c2ce83'
};
const digest=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
const json=async file=>JSON.parse((await readFile(file,'utf8')).replace(/^\uFEFF/,''));
const fail=s=>{throw Error(s)};
const object=o=>o!==null && typeof o==='object' && !Array.isArray(o);
const effect=t=>t?._meta?.['chaessi.dev/effect'];
const action=t=>t?._meta?.['chaessi.dev/action'];
const omitted=baseline.retired.legacy;
const rows=baseline.operations.flatMap(op=>op.calls.map(name=>({name,id:op.id,module:op.module})));
const expected=rows.filter(r=>r.name!==omitted);
function index(tools) {
  if(!Array.isArray(tools))fail('Expected tools array');
  const result=new Map();
  for(const t of tools){
    if(!t?.name||result.has(t.name))fail('Missing or duplicate tool name '+t?.name);
    result.set(t.name,t);
  }
  return result;
}

// JSON Pointer diagnostics include nested unions, bounds, defaults, closed objects and local definitions.
export function differences(a,b,p='',out=[]){
  if(equal(a,b))return out;
  if((object(a)&&object(b))||(Array.isArray(a)&&Array.isArray(b))){
    for(const k of new Set([...Object.keys(a),...Object.keys(b)])){
      const path=p+'/'+k.replaceAll('~','~0').replaceAll('/','~1');
      if(!Object.hasOwn(a,k)||!Object.hasOwn(b,k))out.push(path);
      else differences(a[k],b[k],path,out);
    }
  }else out.push(p||'/');
  return out;
}
function exact(a,b,label){
  const changed=differences(a,b);
  if(changed.length)fail(label+' differs at '+changed.slice(0,10).join(', ')+' ('+changed.length+')');
}

export function validateInputs(map){
  exact(expected.map(r=>r.name).sort(),Object.keys(map).sort(),'Studio names');
  const validator=new AjvJsonSchemaValidator();
  for(const [name,schema] of Object.entries(map)){
    if(schema?.type!=='object'||!object(schema.properties)||schema.additionalProperties!==false)
      fail(name+' must be a closed draft-7 object');
    if(/nai-diffusion-4|4[._-]5|normalizeStrength|vibe/i.test(JSON.stringify(schema)))
      fail('Retired option in '+name);
    validator.getValidator(schema);
  }
  if(digest(map)!==pinned.inputs)fail('Input reference fingerprint mismatch');
}
export function recoverOriginal(tools){
  if(digest(tools)!==pinned.original)fail('Unverified original tools/list');
  const old=index(tools);
  exact(rows.map(r=>r.name).sort(),[...old.keys()].sort(),'Appendix vs Studio');
  if(baseline.operations.length!==82 || old.size!==120 || old.get(omitted)?.name!==rows.find(t=>t.id===71)?.name)
    fail('Invalid historical operation index');
  const result={};
  for(const {name,inputSchema} of tools){
    if(name===omitted)continue;
    const schema=structuredClone(inputSchema);
    if(name==='review_save_reference'||name==='review_replace_reference'){
      exact({default:true,type:'boolean'},schema.properties.normalizeStrength,name);
      delete schema.properties.normalizeStrength;
    }
    if(name==='plan_references'){
      exact(['nai-diffusion-5-full','nai-diffusion-4-5-full'],schema.properties.model.enum,name);
      schema.properties.model.enum=['nai-diffusion-5-full'];
    }
    result[name]=schema;
  }
  return result;
}

export function inventory(schema){
  const fields=[];
  function walk(s,p){
    if(!s||typeof s!=='object')return;
    for(const [k,v] of Object.entries(s)){
      if(k==='properties'){
        for(const [field,node] of Object.entries(v)){
          const path=p+'/'+field;
          fields.push({path,required:s.required?.includes(field)??false});
          walk(node,path);
        }
      }else walk(v,p+'/'+k);
    }
  }
  walk(schema,'');
  return fields;
}

export function verifyPhase(t,name){
  const meta=action(t);
  if(meta?.legacy!==name || meta.id!==t.name)fail('Wrong legacy binding '+name);
  const review=name.startsWith('review_'), execute=name.startsWith('execute_');
  if(review||execute){
    const phase=review?'review':'execute';
    if(meta.phase!==phase || (review ? effect(t)!=='read' : !['write','delete','paid'].includes(effect(t))))
      fail('Incorrect phase or effect '+name);
    const keys=review?['review','request_id','review_sha256','expires','executable','local_approval_required']:
      ['committed','request_id','review_sha256','result','result_sha256'];
    for(const k of keys)if(!Object.hasOwn(t.outputSchema?.properties??{},k))
      fail('Missing '+name+' output '+k);
    const provider=['execute_generate_image','execute_image_operation'].includes(name);
    if(execute && ((effect(t)==='paid')!==provider || meta.approval!==(provider?'none':'required')))fail('Invalid approval '+name);
  }else if(!['read','session'].includes(meta.phase))fail('Invalid phase '+name);
}

export function compareCatalog(inputs,retained,tools){
  if(digest(retained)!==pinned.retained)fail('Pre-restoration contract mismatch');
  const before=index(retained),now=index(tools);
  const targets=new Map(expected.map(({name})=>[name,before.has(name)?'studio_'+name:name]));
  const names=[...before.keys(),...targets.values()];
  const desired=new Set(names);
  const missing=names.filter(name=>!now.has(name)),extra=[...now.keys()].filter(name=>!desired.has(name));
  if(missing.length||extra.length)
    fail('Registration drift. Missing ('+missing.length+'): '+missing.join(', ')+'. Unexpected ('+extra.length+'): '+extra.join(', '));
  for(const t of before.values()){
    const actual=now.get(t.name);
    const input=structuredClone(t.inputSchema);
    if(t.name==='generation_submit')input.properties.max_anlas.description='Maximum total estimated Anlas for the entire batch. For free only, preview with opus_available=true, require cost.anlas=0 and set max_anlas=0. The app verifies allowance before each free-only send.';
    exact(input,actual.inputSchema,t.name+' retained input');
    exact(t.outputSchema,actual.outputSchema,t.name+' retained output');
    const approval=['generation_submit','image_run'].includes(t.name)?'none':action(t).approval;
    if(effect(t)!==effect(actual)||approval!==action(actual)?.approval)
      fail('Retained policy drift '+t.name);
  }
  for(const [name,target] of targets){
    const t=now.get(target);
    exact(inputs[name],t.inputSchema,target);
    verifyPhase(t,name);
    if(!Array.isArray(action(t).requires)||action(t).requires.some(n=>!before.has(n)))
      fail('Missing or invalid dependencies '+name);
  }
  return targets;
}

export function compareDiscovery(catalog,actual,{sdk=false}={}){
  const a=index(catalog),b=index(actual);
  exact([...a.keys()].sort(),[...b.keys()].sort(),'SDK discovery names');
  for(const [name,definition] of a){
    let tool=b.get(name);
    // Only --sdk can supply the equivalent single-items representation.
    // Original SDK captures and on-disk artifacts still compare verbatim.
    if(sdk && name==='edit_artboard' && !equal(definition.inputSchema,tool.inputSchema)){
      tool={...tool,inputSchema:canonicalInput(tool)};
    }
    exact(definition,tool,'SDK '+name);
  }
}

export function collectEvidence(files,inputs){
  const byName=new Map(),issues=[];
  const info=v=>typeof v==='string'&&v.trim().length>0;
  for(const [file,records] of files){
    if(!Array.isArray(records))fail('Expected evidence array in '+file);
    for(const item of records){
      const name=item?.name,op=expected.find(r=>r.name===name);
      if(!op||!Object.hasOwn(inputs,name)){issues.push(file+' unknown '+name);continue}
      if(byName.has(name))issues.push('Duplicate evidence '+name);
      if(Number(item.id)!==op.id)issues.push('Wrong operation id '+name);
      for(const k of ['evidence','limits'])if(!info(item[k]))issues.push(name+' missing '+k);
      if(!object(item.options))issues.push(name+' missing options');
      for(const key of Object.keys(inputs[name].properties))
        if(!info(item.options?.[key]))issues.push(name+' missing evidence for '+key);
      byName.set(name,{...item,file});
    }
  }
  for(const name of Object.keys(inputs))if(!byName.has(name))issues.push('No evidence '+name);
  return {byName,issues};
}

const cell=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('|','&#124;').replace(/\r?\n/g,' ');
export function render({inputs,targets,proof,sdk,summary,retained}){
  const lines=['# Studio 호출 대조','',
    '구판 120개 호출에서 71번을 제외했습니다. 42번 모델 선택지 한 개와 77·78번 구형 정규화 옵션만 제거했습니다.',
    '기존 94개는 별도로 대조했습니다. 두 이름이 충돌하면 구판 호출에 studio_를 붙입니다. 검토와 실행은 별도 행입니다.',
    '입력은 전체 스키마를 원본과 대조합니다. *는 해당 객체에서 필수인 필드입니다. 중첩 경로의 배열 인덱스는 스키마의 분기 번호입니다.',
    'SDK 전권 목록 대조 '+(sdk?'통과':'미실시')+'. 팀별 실행 결과와 미검증 범위는 각 증거의 진술입니다. 이 명령은 업무 동작을 재실행하지 않습니다.',
    '',JSON.stringify(summary),'',
    '|번호|원본 모듈|원본 호출|복구 호출|입력 필드 수|증거 파일|',
    '|---|---|---|---|---:|---|'];
  for(const {name,id,module} of expected){
    lines.push('|'+[id,module,name,targets.get(name),inventory(inputs[name]).length,proof.byName.get(name)?.file].map(cell).join('|')+'|');
  }
  lines.push('','## 기존 작업','',retained.map(t=>t.name).join(', '),'','## 세부 근거','');
  for(const {name,id} of expected){
    const evidence=proof.byName.get(name),fields=inventory(inputs[name]);
    lines.push('### '+id+' · '+name,'',
      '호출 '+targets.get(name)+' · 입력 SHA-256 '+digest(inputs[name]),'',
      '검증 '+cell(evidence?.evidence??'미제출'),'','한계 '+cell(evidence?.limits??'미제출'),'');
    for(const k of Object.keys(inputs[name].properties))
      lines.push('- '+k+' — '+cell(evidence?.options?.[k]??'미제출'));
    lines.push('','필드 '+(fields.map(f=>cell(f.path)+(f.required?'*':'')).join(', ')||'없음'),'');
  }
  if(proof.issues.length)lines.push('## 미충족','',...proof.issues.map(i=>'- '+cell(i)));
  return lines.join('\n')+'\n';
}
export async function writeNew(path,content){
  if(!/\.md$/i.test(path))fail('Output must be a new Markdown file');
  await writeFile(path,content,{flag:'wx'});
}
async function readEvidence(inputs,sdk){
    const files=[];
    for(const entry of (await readdir(folder,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){
      const name=entry.name;
      if(!entry.isFile()||!name.endsWith('.json')||name==='original.json'||(sdk&&basename(sdk)===name))continue;
      const records=await json(join(folder,name));
      if(!Array.isArray(records)||!records.some(r=>r&&(Object.hasOwn(r,'options')||Object.hasOwn(r,'evidence')||Object.hasOwn(r,'limits'))))continue;
      files.push([name,records]);
    }
    return collectEvidence(files,inputs);
}
async function run(args){
  const [mode,...options]=args;
  if(!['--inputs','--evidence','--registry','--check','--report'].includes(mode))fail('Use --inputs | --evidence | --registry | --check | --report ../parity/NEW.md [--sdk FILE]');
  const report=mode==='--report'?options.shift():null;
  if(mode==='--report'&&!report)fail('Missing output path');
  const sdk=options[0]==='--sdk'?options[1]:null;
  if(options.length && (!sdk||options.length!==2||['--inputs','--evidence'].includes(mode)))fail('Invalid options');
  const inputs=await json(join(root,'src/studio/inputs.json'));
  const original=await json(join(folder,'original.json'));
  exact(recoverOriginal(original),inputs,'Original vs inputs.json');
  validateInputs(inputs);
  const summary={original:original.length,restored:expected.length,operations:new Set(expected.map(r=>r.id)).size,
    pairs:expected.filter(r=>r.name.startsWith('execute_')).length,
    options:Object.values(inputs).reduce((n,s)=>n+Object.keys(s.properties).length,0),
    fields:Object.values(inputs).reduce((n,s)=>n+inventory(s).length,0),inputDigest:digest(inputs)};
  if(mode==='--inputs')return summary;
  if(mode==='--evidence'){
    const {byName,issues}=await readEvidence(inputs);
    if(issues.length)fail('Evidence coverage '+byName.size+'/'+expected.length+'; '+issues.join(', '));
    return {...summary,records:byName.size};
  }
  const retained=await json(join(folder,'docs/baseline94.json'));
  const {catalog}=await import('../src/automation/engine.js');
  const registry=JSON.parse(JSON.stringify(catalog));
  const targets=compareCatalog(inputs,retained,registry);
  if(mode!=='--registry')compareDiscovery(registry,await json(join(root,'mcp/tools.json')));
  if(sdk){
    const live=await json(resolve(sdk));
    compareDiscovery(registry,live.tools??live,{sdk:true});
  }
  Object.assign(summary,{retained:retained.length,total:registry.length,artifact:mode!=='--registry',catalogDigest:digest(registry),sdk:!!sdk});
  if(report){
    const proof=await readEvidence(inputs,sdk);
    Object.assign(summary,{records:proof.byName.size,issues:proof.issues.length});
    const dest=resolve(report);
    if((await realpath(dirname(dest)))!==(await realpath(folder)))fail('Output must be directly in the audit folder');
    await writeNew(dest,render({inputs,targets,proof,sdk,summary,retained}));
    if(proof.issues.length)fail('Incomplete evidence, see '+basename(dest)+': '+proof.issues.slice(0,12).join(', '));
  }
  return summary;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{console.log(JSON.stringify(await run(process.argv.slice(2))))}
  catch(error){console.error(error.message);process.exitCode=1}
}
