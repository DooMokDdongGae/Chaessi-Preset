import test from 'node:test';
import assert from 'node:assert/strict';
import {audit,exercise} from '../scripts/parity-fields.mjs';
import {createEngine} from '../src/automation/engine.js';

test('COVER | legacy input projection, field mutations, defaults and bridge delivery',async t=>{
  const {summary:s,failures,rows}=await audit();
  t.diagnostic(JSON.stringify(s));
  assert.deepEqual(failures,[]);
  assert.deepEqual(s.missing,[]);
  assert.deepEqual([s.base,s.registered,s.checked,s.aliases],[94,119,119,7]);
  assert.equal(new Set(rows.map(r=>r.number)).size,81);
  for(const phase of ['review','execute']) assert.equal(rows.filter(r=>r.phase===phase).length,38);
  assert.deepEqual([s.options,s.properties,s.paths],[308,745,979]);
  assert.equal(s.accepts,s.handed);
  assert.ok(s.accepts>=3991 && s.rejects>=3614);
  for (const {name,paths} of rows) for (const p of paths) {
    assert.ok(p.accept.length>0,name+' '+p.path);
    if (/\/properties\/[^/]+$/.test(p.path))
      assert.ok(p.reject.includes('missing-required')||p.accept.includes('omit-optional'),name+' '+p.path);
  }
});

test('COVER | negative controls catch silent deletion, default drift, coercion and excessive refusal',()=>{
  const input={type:'object',properties:{f:{type:'boolean',default:true}},additionalProperties:false};
  const checks=[
    [()=>({}),'option-or-default-changed'],
    [()=>({f:false}),'option-or-default-changed'],
    [v=>v,'accepted-invalid'],
    [()=>{throw Object.assign(Error(),{type:'invalid_arguments'});},'invalid_arguments'],
    [v=>{if(v&&typeof v==='object')v.f=true;return v;},'caller-mutated'],
  ];
  for (const [prepare,expected] of checks)
    assert.ok(exercise(input,prepare).failures.some(x=>x.error===expected),expected);
  assert.ok(exercise(input,v=>({f:true,...v}),()=>false).failures.some(x=>x.error==='dispatch-altered'));
});

test('COVER | dispatch preserves weighted literal, explicit zero and null, stale tag snapshot fails',async ()=>{
  const blocked=()=>assert.fail('read-only preview requested an external or privileged dependency');
  const invoke=createEngine({version:'synthetic',api:blocked,approve:blocked,confirm:blocked});
  const rights={readOnly:true,effects:['read'],instance:'cover-fields'};
  const call=async (name,args)=>(await invoke('cover-fields',name,args,rights)).result;
  const base='  1.2::하늘::, rain,\n rain, 🌈  ',undesired='  fog  ';
  for(const model of ['nai-diffusion-5-full','nai-diffusion-5-curated']) {
    for(const seed of [0,null,4294967295]) {
      const p=await call('preview_settings',{base,undesired,params:{raw:true,model,seed,width:832,height:1216}});
      assert.deepEqual([p.model,p.seed,p.width,p.height,p.input,p.negative_prompt],[model,seed,832,1216,base,undesired]);
    }
  }
  const first=await call('studio_inspect_tags',{text:base,limit:1});
  assert.equal(first.next_offset,1);
  const next=await call('studio_inspect_tags',{text:base,offset:1,limit:2,expected_snapshot:first.snapshot});
  assert.equal(next.items.length,2);
  assert.equal(next.snapshot,first.snapshot);
  await assert.rejects(call('studio_inspect_tags',{text:base+'new',expected_snapshot:first.snapshot}),{type:'snapshot_changed'});
  await assert.rejects(call('preview_settings',{base,params:{width:833}}),{type:'invalid_arguments'});
  await assert.rejects(call('preview_settings',{base,params:{raw:true,effort:'medium'}}),{type:'raw_conflict'});
  await assert.rejects(call('preview_settings',{base,params:{model:'nai-diffusion-5-curated',effort:'high'}}),{type:'invalid_input'});
});

test('COVER | synthetic input assembly before billing: camera, inpaint, locked source and recursive settings',async ()=>{
  const {generationInput,operationInput}=await import('../src/studio/custody-input.js');
  const {default:sharp}=await import('sharp');
  const image=async background=>(await sharp({create:{width:512,height:512,channels:4,background}}).png().toBuffer()).toString('base64');
  const [picture,mask]=await Promise.all([image('#357bd3'),image('#ffffff')]);
  const model='nai-diffusion-5-full',preset={params:{model}};
  const background_id='bg_0123456789ab',mask_id='spot_9876543210ab';
  const seen=[];
  const ctx={call:async(name,query)=>{
    assert.equal(name,'background_read');
    seen.push(query);
    return {images:[{data:query.mask_id?mask:picture}]};
  }};
  const source={background_id,mask_id};
  const args={source,mode:'inpaint',model,confirm_full_edit:true,
    strength:0.5,image_strength:0.25,padding:0,noise:0};
  for(const bad of [{confirm_full_edit:false},{mask:'cover.png'},{model:'nai-diffusion-5-curated'}])
    await assert.rejects(generationInput({...args,...bad},ctx,preset,true),{type:bad.model?'model_mismatch':'invalid_input'});
  seen.length=0;
  const {mode_state:m}=await generationInput(args,ctx,preset,true);
  assert.deepEqual(seen,[{id:background_id},{id:background_id,mask_id}]);
  assert.deepEqual(m.background_lock,source);
  assert.deepEqual([m.generation_padding,m.strength,m.i2i_strength,m.i2i_noise,m.noise],[0,0.5,0.25,0,0]);
  assert.equal(m.mask_image_base64,mask);
  assert.equal(m.source_image_base64,picture);
  const camera={yaw:-180,elevation:90,pan:-100,tilt:90,roll:180,enabled:true,
    excludeBaseTags:false,shot:'wide shot',height:'eye-level',
    overrides:{roll:'synthetic'},weights:{roll:-10,shot:0}};
  const text={mode:'text-to-image',model,camera};
  const {camera_input:c}=await generationInput(text,ctx,preset,false);
  for (const [k,v] of Object.entries(camera)) {
    if (typeof v==='object') for (const [axis,x] of Object.entries(v)) assert.equal(c[k][axis],x);
    else assert.equal(c[k],v);
  }
  await assert.rejects(generationInput({...text,repeat:2},ctx,preset,false),{type:'unsupported_repeat'});
  const settings={nested:[0,null,false,'한글',{more:[true,123]}]};
  const result=await operationInput({tool:'canvas',source,settings},ctx,preset,false);
  assert.deepEqual(result.body.settings,settings);
  assert.notEqual(result.body.settings.nested,settings.nested);
  for (const k of ['edited_png','manual_mask_png','source_png'])
    await assert.rejects(operationInput({tool:'canvas',source,settings:{[k]:'fake'}},ctx,preset,false),
      {type:'invalid_input'});
});

test('COVER | both job reviews stop at synthetic planning, retaining media options and camera consent',async t=>{
  const {mkdtemp,realpath,rm}=await import('node:fs/promises');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  const {saveMedia}=await import('../src/automation/media-workspace.js');
  const {operations}=await import('../src/studio/custody.studio.js');
  const {default:sharp}=await import('sharp');
  const rootDir=await mkdtemp(join(await realpath(tmpdir()),'parity-fields-'));
  t.after(()=>rm(rootDir,{recursive:true,force:false}));
  const model='nai-diffusion-5-full';
  const end=new Error('end of synthetic inspection');
  let captured,raw=true;
  const ctx={rootDir,actor:'cover-fields',instance:'cover-only',session:{},
    call:async name=>{
      assert.equal(name,'workspace_get');
      return {revision:'synthetic',preset:{raw,params:{model,effort:'high'},prompt_parts:{base:'test'}}};
    },
    billing:{
      freezeGeneration:async body=>{
        captured=body;
        if(!body.camera_input) throw end;
        // Observe whether the review checks explicit conflict acceptance.
        return {camera_input:{needs_review:true},payload:{get parameters(){throw end;}}};
      },
      freezeImage:async body=>{captured=body;throw end;},
    }};
  const image=async background=>(await saveMedia(ctx,await sharp({
    create:{width:128,height:128,channels:4,background},
  }).png().toBuffer())).name;
  const asset=await image('#122336'),mask=await image('#ffffff'),edited=await image('#448844');
  const base={revision:0,job_id:'cover-case-01'};
  const review=async (name,args,type)=>{
    captured=undefined;
    const op=operations.find(op=>op.name===name);
    await assert.rejects(op.review({...base,...args},ctx),type?{type}:e=>e===end);
    return captured;
  };
  const text={model,mode:'text-to-image',camera:{enabled:true,roll:-20}};
  const status=operations.find(op=>op.name==='job_status');
  await assert.rejects(status.run({job_id:base.job_id},{...ctx,session:undefined}),{type:'session_required'});
  await assert.rejects(status.run({job_id:base.job_id},ctx),{type:'job_not_found'});
  // Raw forbids camera changes even with explicit conflict acceptance.
  assert.equal(await review('generate_image',{...text,accept_camera_conflicts:true},'raw_conflict'),undefined);
  raw=false;
  await review('generate_image',{...text,accept_camera_conflicts:false},'camera_review_required');
  const ok=await review('generate_image',{...text,accept_camera_conflicts:true});
  assert.equal(ok.camera_input.roll,-20);
  raw=true;
  const references=[{asset,type:'character',strength:0,prefer_same_outfit:false},
    {asset:edited,type:'style',strength:4}];
  const refs=await review('generate_image',{model,mode:'text-to-image',references});
  assert.deepEqual(refs.precise_references.map(({image_base64,source_info,...fields})=>
    ({...fields,asset:source_info.file_name})),references);
  const source={asset};
  const g=await review('generate_image',{source,model,mode:'inpaint',mask,confirm_full_edit:true,
    strength:0.75,image_strength:0.5,noise:0.25,padding:12});
  const m=g.mode_state;
  assert.deepEqual([m.strength,m.i2i_strength,m.i2i_noise,m.generation_padding],[0.75,0.5,0.25,12]);
  assert.notEqual(m.mask_image_base64,m.source_image_base64);
  const local=await review('image_operation',{tool:'canvas',source,edited});
  assert.ok(local.settings.edited_png);
  assert.notEqual(local.settings.edited_png,local.source_png);
  const compose={tool:'composition',source,mask};
  await review('image_operation',compose,'model_mismatch');
  const r=await review('image_operation',{...compose,confirm_full_edit:true});
  assert.equal(r.settings.manual_mask_png,m.mask_image_base64);
  assert.equal(r.source_png,m.source_image_base64);
});
