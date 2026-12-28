import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { fork } from 'node:child_process';
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import sharp from 'sharp';
import { createPresetStore } from '../src/services/preset-store.js';
import { createDefaultPreset } from '../src/state/preset-schema.js';
import { saveMedia } from '../src/automation/media-workspace.js';
import { estimateGeneration, directorSize, EMOTIONS } from '../src/image-tools/contracts.js';
import inputs from '../src/studio/inputs.json' with { type: 'json' };

const root = fileURLToPath(new URL('../', import.meta.url));
const actor = 'preview-stdio';
const full = 'nai-diffusion-5-full', curated = 'nai-diffusion-5-curated';
const text = '  1.5::rose::, ||blue|green||, __line__, "Hi"  ';
const ucIds = ['heavy','light','furryFocus','humanFocus','none'];
const names = ['list_models','inspect_tags','preview_settings','preview_generation','preview_image_tool','preview_image_mode'];
const wire = name => name === 'inspect_tags' ? 'studio_inspect_tags' : name;

function inputPaths(value, set, prefix = '') {
  if (Array.isArray(value)) {
    for (const item of value) inputPaths(item,set,prefix+'[]');
  } else if (value && typeof value === 'object') {
    for (const [key,child] of Object.entries(value)) {
      const path = prefix ? prefix+'.'+key : key;
      set.add(path);
      inputPaths(child,set,path);
    }
  }
}

function schemaPaths(schema, set, prefix = '') {
  for (const option of [...schema.oneOf??[],...schema.anyOf??[]]) schemaPaths(option,set,prefix);
  for (const [key,field] of Object.entries(schema.properties??{})) {
    const path = prefix ? prefix+'.'+key : key;
    set.add(path);
    schemaPaths(field,set,path);
  }
}

test('V5 STDIO • all six originals and all nested fields through the running app with read-only grants', {timeout:240000}, async t => {
  const profile = await mkdtemp(join(tmpdir(),'stdio-v5-'));
  const env = { SystemRoot:process.env.SystemRoot, USERPROFILE:profile, HOME:profile, APPDATA:profile,
    LOCALAPPDATA:profile, TMP:profile, TEMP:profile, CHAESSI_USER_DATA_DIR:profile, CHAESSI_PRIVATE_TEST_PROFILE:profile };
  const ctx = {rootDir:profile,actor};
  const store = createPresetStore(ctx);
  const center = {x:0.25,y:0.75};
  const saved = await store.savePreset(createDefaultPreset({params:{model:curated,seed:82},
    prompt_parts:{base:text,characters:[{name:'a',prompt:'rose',position_mode:'custom',centers:[center]}]}}));
  const id = saved.metadata.id;
  const bytes = await sharp({create:{width:512,height:512,channels:4,background:'#305072'}}).png().toBuffer();
  const pixels = Buffer.alloc(512*512*4);
  for (let y=50;y<80;y++) pixels.fill(255,4*(y*512+8),4*(y*512+38));
  const maskBytes = await sharp(pixels,{raw:{width:512,height:512,channels:4}}).png().toBuffer();
  const source = await saveMedia(ctx,bytes), asset = source.name, mask = (await saveMedia(ctx,maskBytes)).name;
  const client = new Client({name:'v5-readonly',version:'1.0.0'});
  const child = fork(join(root,'server.mjs'),[],{cwd:root,silent:true,windowsHide:true,
    execArgv:['--import',new URL('./mock-novelai.mjs',import.meta.url).href],
    env:{...env,PORT:'0',CHAESSI_ELECTRON_SERVER:'1'}});
  const exited = once(child,'exit');
  t.after(async()=>{
    await client.close();
    if (child.connected) child.disconnect();
    await exited;
    await rm(profile,{recursive:true,force:true});
  });
  const [ready] = await once(child,'message',{signal:AbortSignal.timeout(30000)});
  assert.equal(ready.channel,'server-ready');
  await client.connect(new StdioClientTransport({cwd:profile,command:process.execPath,
    args:[join(root,'mcp','server.mjs'),'--actor',actor,'--read-only'],env}));
  const tools = [];
  let cursor;
  do {
    const page = await client.listTools({cursor});
    tools.push(...page.tools);
    cursor = page.nextCursor;
  } while (cursor);
  for (const name of names) assert.deepEqual(tools.find(tool=>tool.name===wire(name))?.inputSchema,inputs[name]);
  assert.ok(!tools.some(tool=>['generation_submit','image_run','image_prepare','account_usage'].includes(tool.name)));
  const submit = (name,args={}) => client.callTool({name:wire(name),arguments:args});
  const baseline = (await submit('workspace_get')).structuredContent;
  assert.ok(baseline?.revision);
  const seen = new Map(names.map(name=>[name,new Set()]));
  let successes=0, rejected=0;
  async function run(name,args,check) {
    const sent = structuredClone(args);
    const reply = await submit(name,args);
    assert.ok(!reply.isError,name+' '+(args.operation?.kind??'')+' '+reply.content[0].text.slice(0,240));
    const {result,snapshot_sha256} = reply.structuredContent;
    assert.match(snapshot_sha256,/^[a-f0-9]{64}$/);
    assert.equal(reply.structuredContent.request_id,undefined);
    check(result);
    inputPaths(sent,seen.get(name));
    successes++;
    console.log('verified',name,JSON.stringify(sent).replaceAll(id,'preset').replaceAll(asset,'asset.png').replaceAll(mask,'mask.png'));
    return result;
  }
  async function refuse(name,args) {
    const reply = await submit(name,args);
    assert.equal(reply.isError,true,name);
    const code = JSON.parse(reply.content[0].text).type;
    assert.ok(code && !['connection_failed','permission_denied'].includes(code));
    console.log('rejected',name,args.operation?.kind??Object.keys(args.params??args).join(','),code);
    rejected++;
  }
  await run('list_models',{},r=>{
    assert.equal(r.external_generation,false);
    assert.deepEqual(r.models.map(m=>m.id),[full,curated]);
  });
  const terms = 'from above, {a,b}, x, x';
  const first = await run('inspect_tags',{text:terms,offset:0,limit:2},r=>assert.equal(r.next_offset,2));
  const page = {text:terms,limit:2,offset:2,expected_snapshot:first.snapshot};
  await run('inspect_tags',page,r=>assert.deepEqual(r.items.map(x=>x.text),[' x',' x']));
  await refuse('inspect_tags',{...page,text:terms+' '});
  const baseParams = {raw:false,model:full,width:1024,height:1024,steps:28,scale:4.5,cfg_rescale:0.2,seed:0,
    extra_noise_seed:4294967295,sampler:'k_euler',noise_schedule:'karras',ucPreset:4,effort:'high',
    qualityPreset:'light',transparentBackground:false,dataset:'anime',n_samples:1};
  let fingerprint;
  async function settings(params,source='explicit') {
    const medium=params.effort==='medium', model=medium?full+'-medium':params.model;
    const sampler=medium?'k_euler_ancestral':params.sampler, steps=medium?14:params.steps;
    const undesired=medium?'':'  manual uc  ';
    const summary = result=>{
      for (const key of ['width','height','seed']) assert.equal(result[key],params[key]);
      assert.deepEqual([result.steps,result.sampler,result.model],[steps,sampler,model]);
    };
    await run('preview_settings',{params,base:text,undesired},r=>{
      summary(r);
      assert.deepEqual([r.noise_schedule,r.scale,r.cfg_rescale],['karras',params.scale,medium?null:params.cfg_rescale]);
      assert.deepEqual([r.quality,r.uc_preset,r.custom_uc_used],[params.raw?'none':params.qualityPreset,
        params.raw?'none':medium?'heavy':ucIds[params.ucPreset],!medium]);
      if (params.raw) assert.deepEqual([r.input,r.negative_prompt],[text,undesired]);
      if (params.transparentBackground) assert.ok(r.input.includes('transparent background'));
      if (params.dataset==='furry') assert.ok(r.input.startsWith('fur dataset, '));
      if (!medium) assert.ok(r.negative_prompt.endsWith(undesired));
    });
    await run('preview_generation',{id,params},r=>{
      summary(r);
      assert.equal(r.settings_source,source);
      assert.deepEqual([r.sequence_consumed,r.external_generation,r.includes_reference_fee,r.charged],[false,false,false,0]);
      assert.deepEqual(r.characters,[{index:0,centers:[center]}]);
      fingerprint ??= r.template_sha256;
      assert.equal(r.template_sha256,fingerprint);
      assert.deepEqual(r.v5_base_cost,estimateGeneration({model,parameters:{steps,width:params.width,height:params.height}}));
    });
  }
  for (const [i,sampler] of inputs.preview_settings.properties.params.properties.sampler.enum.entries())
    await settings({...baseParams,sampler,ucPreset:i%5,seed:i===0?null:i,qualityPreset:['standard','light','none'][i%3]});
  await settings({...baseParams,raw:true,seed:4294967295});
  await settings({...baseParams,effort:'medium',extra_noise_seed:null,steps:50});
  await settings({...baseParams,transparentBackground:true,dataset:'furry'});
  const {effort,...curatedBase} = baseParams;
  await settings({...curatedBase,model:curated,scale:100});
  await settings({...curatedBase,model:curated,raw:true,scale:0});
  await run('preview_generation',{id},r=>assert.deepEqual([r.settings_source,r.model,r.seed],['default',full,null]));
  await run('preview_settings',{params:{steps:100}},r=>assert.equal(r.steps,100));
  await refuse('preview_generation',{id,params:{steps:51}});
  await refuse('preview_settings',{params:{effort:'medium'},undesired:'x'});
  await refuse('preview_generation',{id,params:{raw:true,dataset:'furry'}});
  await refuse('preview_settings',{params:{raw:true,transparentBackground:true}});
  await refuse('preview_generation',{id,params:{model:curated,effort:'medium'}});
  await refuse('preview_settings',{params:{n_samples:2}});
  for (const effort of ['high','medium']) for (const paint of [false,true]) {
    const model=full+(effort==='medium'?'-medium':'')+(paint?'-inpainting':'');
    const args={asset,effort,steps:40,strength:0.22,noise:0.17,...(paint?{mask,padding:12,inpaint_strength:0.85}:{})};
    await run('preview_image_mode',args,r=>{
      assert.deepEqual([r.model,r.action,r.charged,r.execution_enabled],[model,paint?'infill':'img2img',0,false]);
      assert.equal(r.input.sha256,source.sha256);
      if (paint) assert.ok(r.mask.padding===12 && r.mask.generation_coverage>r.mask.coverage);
      else assert.equal(r.mask,null);
      assert.deepEqual(r.estimate,estimateGeneration({model,parameters:{width:512,height:512,strength:0.22,
        steps:effort==='medium'?14:40}},{legacyInpaint:paint}));
    });
  }
  const kinds = new Set();
  const plans = [
    ...['upscale','bg-removal','lineart','sketch','declutter','declutter-keep-bubbles'].map(kind=>({kind})),
    {kind:'colorize',prompt:'green',defry:1},
    ...EMOTIONS.map((emotion,i)=>({kind:'emotion',prompt:'rose',emotion,defry:i%6})),
    ...[0,1,2,3,4].map((magnitude,i)=>({kind:'enhance',factor:[1,1.5,2][i%3],magnitude})),
    {kind:'enhance',factor:2,strength:0.33,noise:0.12,magnitude:2},
    {kind:'max-enhance',factor:2,strength:0.73,noise:0.2,magnitude:3},
    {kind:'outpaint',padding:12,extension:{left:16,right:8,top:16,bottom:8}},
    {kind:'outpaint',extension:{left:8}},
    {kind:'focused-inpaint',padding:8,context:16,selection:{x:24,y:24,width:48,height:32}},
    {kind:'composition',padding:16,manual_mask:mask,seam:6,frame:{width:560,height:560},
      transform:{x:280,y:280,scale:1.02,angle:Math.PI/18}},
  ];
  for (const [i,operation] of plans.entries()) {
    const {kind} = operation;
    const effort=i%2?'high':'medium';
    await run('preview_image_tool',{asset,effort,steps:31,operation},r=>{
      assert.deepEqual([r.operation,r.input.sha256,r.charged,r.execution_enabled,r.prompt_source],[kind,source.sha256,0,false,'sample']);
      assert.ok(r.estimate.anlas>=0 && r.assets.image.size>0);
      if (kind==='upscale'||kind==='max-enhance') assert.equal(r.output.width,1024);
      else if (kind==='enhance') {
        const side = 512*operation.factor;
        assert.deepEqual(r.request_size,{width:side,height:side});
        const strength = operation.strength??[0.2,0.4,0.5,0.6,0.7][operation.magnitude];
        assert.deepEqual(r.estimate,estimateGeneration({model:effort==='high'?full:full+'-medium',
          parameters:{steps:effort==='high'?31:14,strength,width:side,height:side}}));
      } else if (kind==='composition') {
        assert.deepEqual(r.geometry.transform,operation.transform);
        assert.deepEqual(r.geometry.frame,operation.frame);
        assert.ok(r.assets.mask.size>0);
      } else if (kind==='focused-inpaint') {
        assert.deepEqual(r.geometry.selection,operation.selection);
        assert.equal(r.geometry.context,operation.context);
        assert.deepEqual(r.request_size,r.geometry.target);
      } else if (kind==='outpaint') {
        assert.equal(r.output.width,512+operation.extension.left+(operation.extension.right??0));
        assert.equal(r.output.height,512+(operation.extension.top??0)+(operation.extension.bottom??0));
      } else assert.deepEqual(r.output,directorSize(512,512));
      kinds.add(kind);
    });
  }
  assert.equal(kinds.size,13);
  for (const operation of [{kind:'outpaint',extension:{}},{kind:'composition',manual_mask:mask,seam:20,padding:4},
    {kind:'focused-inpaint',selection:{x:510,y:0,width:10,height:20}},{kind:'upscale',command:'invalid'}])
    await refuse('preview_image_tool',{asset,operation});
  assert.deepEqual((await submit('workspace_get')).structuredContent,baseline);
  assert.deepEqual(await store.getPreset(id),saved);
  assert.ok(!(await readdir(profile)).includes('captured-request.json'));
  const rows = names.map(name=>{
    const all = new Set();
    schemaPaths(inputs[name],all);
    const fields = [...seen.get(name)].sort();
    assert.deepEqual(fields,[...all].sort(),name);
    return { name,fields,evidence:'tests/parity-v5-stdio.test.mjs · parity/V5/stdio.log · '+name };
  });
  console.log({successes,rejected,kinds:kinds.size,fields:rows.reduce((n,row)=>n+row.fields.length,0)});
  if (process.env.CHAESSI_V5_PARITY_EVIDENCE==='1') await writeFile(join(tmpdir(),'fields.json'),JSON.stringify(rows,null,2)+'\n');
});
