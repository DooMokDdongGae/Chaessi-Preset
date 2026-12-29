import {setTimeout as delay} from 'node:timers/promises';
// Independent SDK acceptance test for the restored Studio tools.
// The fixture owns a fresh app server, real offscreen renderer and synthetic
// provider. Never attach an installed adapter, production profile or account.
import test from 'node:test';
import {canonicalInput} from './sdk-input.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import {fixture,hash} from './next-journey-fixture.mjs';
import {exercise,seed} from './parity-sdk-scenarios.mjs';

const json=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
const {operations}=await json('./next-contract-baseline.json');
const inputs=await json('../src/studio/inputs.json');
const valid=operations.filter(o=>o.id!==71);
const collisions=new Set(['inspect_tags','plan_references','list_workspace_images',
  'review_composite_inpaint','execute_composite_inpaint','manual','job_status']);
const wire=name=>collisions.has(name)?'studio_'+name:name;
const canonical=value=>JSON.stringify(value,(_,v)=>v && v.constructor===Object
  ? Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
// Independently calculated from the original SDK capture. Excludes #71
// and the retired #42 model and #77/78 normalizeStrength. Includes nested
// alternatives, required keys, recursive refs, limits and default values.
const signature='21e0174416e4afe02865a072fdc3d82353fe2265e102ba8a7e4bcf11e6f52e14';
test('Studio | frozen Appendix A and independent legacy input fingerprint',()=>{
  assert.equal(operations.length,82);
  assert.equal(valid.length,81);
  assert.equal(valid.filter(o=>o.calls.length===2).length,38);
  assert.equal(Object.keys(inputs).length,119);
  assert.deepEqual(valid.flatMap(o=>o.calls).sort(),Object.keys(inputs).sort());
  assert.equal(new Set(Object.keys(inputs).map(wire)).size,119);
  assert.equal(hash(canonical(inputs)),signature);
});

const providerCall=(id,args)=>id===63 || (id===64 && !['canvas','pixel-snap'].includes(args.tool));

function paths(obj,root='',out=new Set()) {
  if(Array.isArray(obj)) for(const item of obj) paths(item,root+'[]',out);
  else if(obj && typeof obj==='object') for(const [key,value] of Object.entries(obj)) {
    if(value===undefined) continue;
    const path=root?root+'.'+key:key;
    out.add(path);
    paths(value,path,out);
  }
  return [...out].sort();
}

const short=e=>String(e.message??e).replace(/\s+/g,' ').slice(0,260);
const sha=/^[a-f0-9]{64}$/;
function report(t,rows) {
  const all=[...rows.values()];
  const count=key=>all.filter(r=>r[key]).length;
  t.diagnostic('Studio SDK '+JSON.stringify(Object.fromEntries(
    ['listed','schema','invalid','success','noEffects','foreign','tamper','denied','approval','noCostDialog','replay'].map(k=>[k,count(k)]))));
  for(const r of all) if(process.env.PARITY_SDK_REPORT==='1'||r.errors.length)
    t.diagnostic('SDK-ROW '+JSON.stringify(r));
}

test('Studio | all 119 SDK names, invalid inputs, isolated reviews, denial, approval and replay',
  {timeout:600000},async t=>{
  const rows=new Map(valid.flatMap(({id,calls})=>calls.map(name=>[name,{
    id,name,wire:wire(name),listed:false,schema:false,invalid:false,success:false,fields:[],errors:[],
  }])));
  const fail=(r,e)=>r.errors.push(short(e));
  const f=await fixture(t);
  const actor='sdk-studio';
  const a=await f.connect(actor);
  const other=await f.connect(actor); // intentionally same actor, different MCP process
  const restricted=await f.connect('sdk-observer',true);
  const issues=[];
  const check=(id,ok,message)=>{
    if(!ok) fail(rows.get(operations.find(op=>op.id===id).calls.at(-1)),message);
  };
  const get=id=>operations.find(op=>op.id===id).calls.map(k=>rows.get(k));
  const observe=(row,args)=>{row.fields=[...new Set([...row.fields,...paths(args)])].sort();};
  const counters=()=>[f.events.length,f.decisions.length];
  async function invoke(row,args) {
    const response=await a(row.wire,args);
    assert.ok(Object.hasOwn(response,'result'),'missing result envelope');
    assert.ok(response.result!=null,'empty result');
    if([2,65,66].includes(row.id)) {
      assert.ok(response.images.some(img=>img.mimeType==='image/png' && img.data?.startsWith('iVBOR')),
        'missing SDK PNG content');
    }
    observe(row,args);
    return response;
  }
  async function read(id,args={}) {
    const [row]=get(id);
    if(!row.listed) return;
    try {
      const r=await invoke(row,args);
      assert.match(r.snapshot_sha256,sha);
      row.success=true;
      return r.result;
    } catch(e) {fail(row,e);}
  }
  async function review(row,args) {
    const before=await a('workspace_get');
    const counts=counters();
    const response=await a(row.wire,args);
    assert.equal(response.executable,true);
    assert.equal(response.local_approval_required,!providerCall(row.id,args));
    assert.ok(response.review!=null && response.request_id && response.expires>Date.now());
    assert.match(response.review_sha256,sha);
    assert.deepEqual(counters(),counts,'review called provider or requested consent');
    const after=await a('workspace_get');
    assert.equal(after.revision,before.revision,'review mutated draft revision');
    assert.ok(isDeepStrictEqual(after.preset,before.preset),'review mutated draft content');
    observe(row,args);
    row.noEffects=true;
    row.success=true;
    return {request_id:response.request_id,review_sha256:response.review_sha256};
  }
  async function write(id,args) {
    const [pre,run]=get(id);
    if(!pre.listed||!run.listed) return;
    let target=pre;
    try {
      const external=providerCall(id,args);
      const deniedArgs=!external&&args.job_id?{...args,job_id:args.job_id+'-deny'}:args;
      const token=await review(pre,deniedArgs);
      target=run;
      const n=f.decisions.length,sends=f.sends().length;
      f.setApproval(false);
      await other.deny(run.wire,token);
      assert.equal(f.decisions.length,n,'review transferred across sessions');
      run.foreign=true;
      const altered=(token.review_sha256[0]==='a'?'b':'a')+token.review_sha256.slice(1);
      await a.deny(run.wire,{...token,review_sha256:altered});
      assert.equal(f.decisions.length,n,'altered review reached approval');
      run.tamper=true;
      // An unrelated or tampered request must not consume the valid review.
      let accepted=token;
      if(!external){
        const rejected=token;
        await a.deny(run.wire,rejected,/approval_denied|approval_required|declined|cancelled/);
        assert.deepEqual(f.decisions.slice(n),[false],'expected one denied local decision');
        assert.equal(f.sends().length,sends,'denied request dispatched');
        await a.deny(run.wire,rejected,/already_consumed/);
        assert.equal(f.decisions.length,n+1,'rejected review was reusable');
        run.denied=true;
        f.setApproval(true);
        accepted=await review(pre,args);
        assert.notEqual(accepted.request_id,rejected.request_id);
      }
      const reply=await invoke(run,accepted);
      assert.equal(reply.committed,true);
      assert.equal(reply.request_id,accepted.request_id);
      assert.equal(reply.review_sha256,accepted.review_sha256);
      assert.match(reply.result_sha256,sha);
      assert.deepEqual(f.decisions.slice(n),external?[]:[false,true],'unexpected local approval count');
      assert.equal(f.sends().length-sends,external?1:0,'unexpected provider dispatch count');
      if(id===63 && args.references) assert.deepEqual(f.sends().at(-1).payload.parameters.director_reference_strength_values,
        args.references.map(ref=>ref.strength));
      if(args.mask && external) assert.match(f.sends().at(-1).parts.mask,sha);
      if(external) run.noCostDialog=true;
      else run.approval=true;
      run.success=true;
      const before=counters();
      f.setApproval(false);
      await a.deny(run.wire,accepted,/already_consumed/);
      assert.deepEqual(counters(),before,'replay reached approval/provider');
      run.replay=true;
      return reply.result;
    } catch(e) {
      fail(target,e);
    } finally { f.setApproval(true); }
  }
  try {
    for(const key of ['receive_text','prompt_transfer','studio_receive_text'])
      if(a.tools.has(key)) issues.push('retired tool '+key);
    const names=[...rows.values()].map(r=>r.wire);
    const base=[...a.tools.keys()].filter(k=>!names.includes(k));
    t.diagnostic('SDK list '+a.tools.size+', existing '+base.length+', read-only '+restricted.tools.size);
    if(base.length!==94) issues.push('expected 94 base tools, found '+base.length);
    for(const name of collisions) if(!base.includes(name)) issues.push('lost original base tool '+name);
    const before=counters();
    for(const row of rows.values()) {
      const tool=a.tools.get(row.wire);
      if(!tool){fail(row,'not listed');continue;}
      row.listed=true;
      row.schema=isDeepStrictEqual(canonicalInput(tool),inputs[row.name]);
      if(!row.schema) fail(row,'SDK schema differs from approved legacy input');
      if(/^(review_|execute_)/.test(row.name)&&restricted.tools.has(row.wire)) fail(row,'visible to ungranted reader');
      try {
        await a.deny(row.wire,{unexpected_input:true},/invalid_arguments|invalid_input/);
        row.invalid=true;
      } catch(e) {fail(row,e);}
    }
    assert.deepEqual(counters(),before,'invalid call caused side effects');
    if([...rows.values()].some(r=>r.listed)) {
      const data=await seed(a);
      await exercise({read,write,check},data);
    }
  } finally {
    for(const row of rows.values()) {
      if(!row.success && !row.errors.length) fail(row,'no successful call');
      if(row.name.startsWith('execute_') && !(row.tamper&&row.foreign&&row.replay&&
        (row.id===63||row.denied&&row.approval)&&(![63,64].includes(row.id)||row.noCostDialog)))
        fail(row,'incomplete execution checks');
    }
    const fields=Object.keys(inputs).flatMap(name=>Object.keys(inputs[name].properties)
      .filter(key=>!rows.get(name).fields.includes(key)).map(key=>name+'.'+key));
    if(fields.length) issues.push('unexercised fields: '+fields.join(', '));
    report(t,rows);
  }
  const failed=[...rows.values()].filter(r=>r.errors.length);
  assert.equal(failed.length+issues.length,0,[...issues,...failed.map(r=>r.name+': '+r.errors[0])].join('\n'));
});
// A queued cancellation proves stop_job does more than return an already
// completed receipt. The provider holds the first synthetic delivery until
// the private fixture disconnects; no timeout or race with a real service.
test('Studio | stale review, queued stop and no second delivery',{timeout:120000},async t=>{
  const f=await fixture(t);
  const a=await f.connect('sdk-interrupt');
  const b=await f.connect('sdk-unrelated');
  const {request_id,review_sha256}=await a('review_add_category',{name:'Stale'});
  const token={request_id,review_sha256};
  const params={model:'nai-diffusion-5-full',effort:'high',width:512,height:512,seed:718};
  await a('workspace_edit',{base:'journey-interrupt',params});
  await a.deny('execute_add_category',token,/review_changed/);
  await a.deny('execute_add_category',token,/already_consumed/);
  assert.equal(f.decisions.length,0);
  const start=async (id)=>{
    const {preview_id}=await a('generation_preview',{raw:true});
    return a('generation_submit',{request_id:id,preview_id,raw:true});
  };
  await start('sdk-hold');
  for(let i=0;i<200&&!f.sends().length;i++) await delay(50);
  assert.equal(f.sends().length,1);
  assert.equal(f.sends()[0].payload.input,'journey-interrupt');
  const job_id='sdk-stop-pending';
  await a('workspace_edit',{base:'never transmitted'});
  const draft=await a('read_draft');
  const reviewed=await a('review_generate_image',{job_id,model:params.model,
    revision:draft.result.revision,mode:'text-to-image'});
  const pending=a('execute_generate_image',{request_id:reviewed.request_id,
    review_sha256:reviewed.review_sha256}).catch(error=>({error}));
  // Wait for admission to the app queue before cancelling.
  for(let i=0;i<120;i++) {
    const {jobs}=await a('job_status');
    if(jobs.some(j=>j.request_id===job_id && j.status==='queued')) break;
    await delay(30);
  }
  const status=async()=> (await a('studio_job_status',{job_id})).result;
  assert.equal((await status()).phase,'waiting');
  await b.deny('stop_job',{job_id});
  assert.equal((await status()).phase,'waiting');
  const {result}=await a('stop_job',{job_id});
  const settled=await pending;
  if(settled.error) throw settled.error;
  assert.equal(settled.result.phase,'stopped');
  assert.equal(result.stop,true);
  assert.equal(result.phase,'stopped');
  assert.deepEqual((await status()).completed,[]);
  assert.equal(f.sends().length,1);
  assert.deepEqual(f.decisions,[]);
});
