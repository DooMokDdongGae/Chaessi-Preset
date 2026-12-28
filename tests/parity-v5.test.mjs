import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { AjvJsonSchemaValidator } from '@modelcontextprotocol/sdk/validation/ajv';
import inputs from '../src/studio/inputs.json' with { type: 'json' };
import { operations } from '../src/studio/v5.studio.js';
import { createWorkspace, edit } from '../src/automation/editor.js';
import { imageAction } from '../src/automation/image.js';
import { libraryAction } from '../src/automation/library.js';
import { saveMedia } from '../src/automation/media-workspace.js';
import { createPresetStore } from '../src/services/preset-store.js';
import { createDefaultPreset } from '../src/state/preset-schema.js';
import { promptRecord } from '../src/state/preset-content.js';
import { createInpaintGenerationMask } from '../src/services/inpaint-composite-utils.js';
import { NOVELAI_V5_FULL_MODEL as full, NOVELAI_V5_CURATED_MODEL as curated } from '../src/state/model-profiles.js';

const ops = new Map(operations.map(op => [op.name, op]));
const validator = new AjvJsonSchemaValidator();
const verify = new Map(operations.map(op => [op.name, validator.getValidator(inputs[op.name])]));
const hash = data => createHash('sha256').update(data).digest('hex');
const typed = type => error => error.type === type;
const raw = '  1.23::rose, red::, __line__, ||X|Y||, "unchanged"  ';
const params = { model: full, width: 768, height: 512, effort: 'high', steps: 31, scale: 5.5,
  sampler: 'k_euler', cfg_rescale: 0.25, qualityPreset: 'light', dataset: 'anime', ucPreset: 4,
  seed: 0, extra_noise_seed: 12, n_samples: 1, noise_schedule: 'karras', transparentBackground: false, raw: false };

async function fixture(t) {
  const rootDir = await mkdtemp(join(tmpdir(), 'parity-v5-'));
  t.after(() => rm(rootDir, { recursive: true, force: true }));
  const store = createPresetStore({ rootDir });
  const ws = createWorkspace();
  ws.preset.prompt_parts.base = 'unrelated editor';
  ws.preset.params.seed = 555;
  const before = structuredClone(ws);
  t.mock.method(globalThis, 'fetch', () => assert.fail('offline preview made a network request'));
  const ctx = { rootDir, actor: 'v5-test', ws, can: () => false,
    api: async (method, url) => {
      assert.equal(method, 'GET');
      assert.match(url, /^\/api\/presets\/[a-zA-Z0-9_-]+$/);
      return { preset: await store.getPreset(url.split('/').at(-1)) };
    } };
  const handlers = { editor_options: edit, inspect_tags: edit, library_get: libraryAction,
    list_workspace_images: imageAction, workspace_read: imageAction };
  async function run(name, args = {}) {
    const op = ops.get(name);
    assert.equal(op.effect, 'read');
    assert.ok(verify.get(name)(args).valid, 'invalid fixture for ' + name);
    const copy = structuredClone(args);
    const value = await op.run(args, { ...ctx, call: (method, data) => {
      assert.ok(op.requires.includes(method));
      assert.ok(Object.hasOwn(handlers, method), 'unexpected action ' + method);
      return handlers[method](method, data, ctx);
    } });
    assert.deepEqual(args, copy);
    assert.deepEqual(ws, before);
    return value;
  }
  return { run, ctx, store };
}

test('18 • V5 defaults, limits, choices and actual connection grant', async t => {
  const { run, ctx } = await fixture(t);
  assert.equal(ops.size, 6);
  for (const op of operations) assert.ok(!op.execute && !op.review && op.effect === 'read');
  const result = await run('list_models');
  assert.deepEqual(result.models.map(m => [m.id,m.legacy,m.max_characters,m.prompt_limit,m.effort]),
    [[full,false,32,1471,['high','medium']], [curated,false,32,703,[]]]);
  assert.equal(result.models[0].defaults.scale, 7);
  assert.equal(Object.hasOwn(result.models[1].defaults,'effort'),false);
  assert.deepEqual(result.resolutions.Normal.Portrait, [832,1216]);
  assert.ok(result.models.every(m => m.samplers.includes('k_euler') && m.modes.includes('text-to-image')));
  assert.equal(result.external_generation,false);
  ctx.can = name => name === 'generation_submit';
  assert.equal((await run('list_models')).external_generation,false);
  ctx.toolNames = ['execute_generate_image'];
  assert.equal((await run('list_models')).external_generation,true);
  ctx.readOnly = true;
  assert.equal((await run('list_models')).external_generation,false);
});

test('19 • explicit settings, automatic seed, fixed Medium, raw and Curated', async t => {
  const { run } = await fixture(t);
  const preview = (p, base = raw, undesired = '') => run('preview_settings', {params:p,base,undesired});
  assert.deepEqual(await preview(params,'flower','noise'), {
    model:full,width:768,height:512,steps:31,scale:5.5,sampler:'k_euler',noise_schedule:'karras',
    seed:0,cfg_rescale:0.25,quality:'light',uc_preset:'none',custom_uc_used:true,
    input:'flower, very aesthetic, amazing quality, no text',negative_prompt:'noise',
  });
  assert.equal((await preview({steps:100,seed:null})).seed,null);
  const quoted = await preview({model:curated,scale:100,qualityPreset:'none'},'sign "Welcome"');
  assert.equal(quoted.input,'sign "Welcome"');
  assert.equal(quoted.scale,100);
  const medium = await preview({effort:'medium',steps:44,cfg_rescale:0.5});
  assert.deepEqual([medium.model,medium.steps,medium.cfg_rescale,medium.uc_preset,medium.custom_uc_used],
    [full+'-medium',14,null,'heavy',false]);
  for (const model of [full,curated]) {
    const plain = await preview({model,raw:true},raw,'  uc  ');
    assert.deepEqual([plain.input,plain.negative_prompt,plain.quality,plain.model],[raw,'  uc  ','none',model]);
  }
  assert.match((await preview({dataset:'furry',transparentBackground:true},'blue')).input,/^fur dataset, blue, transparent background/);
  await assert.rejects(preview({effort:'medium'},'x','explicit'),typed('medium_explicit_uc'));
  for (const conflict of [{effort:'medium'},{dataset:'furry'},{transparentBackground:true}])
    await assert.rejects(preview({raw:true,...conflict}),typed('raw_conflict'));
  await assert.rejects(preview({model:curated,effort:'high'}));
  await assert.rejects(preview({width:4096,height:4096}));
  await assert.rejects(preview({model:curated,raw:true},' word'.repeat(800)),typed('token_limit'));
  await assert.rejects(preview({raw:true},' word'.repeat(1500)),typed('token_limit'));
});

test('20 • original offsets, grouped tags, duplicates, paging and stale snapshot rejection', async t => {
  const { run } = await fixture(t);
  const text = '🍀, {a,b}, , a, a, from above';
  const first = await run('inspect_tags',{text,limit:2});
  assert.deepEqual(first.items,[{start:0,end:2,text:'🍀'},{start:3,end:9,text:' {a,b}'}]);
  assert.equal(first.next_offset,2);
  const next = await run('inspect_tags',{text,offset:2,expected_snapshot:first.snapshot});
  assert.deepEqual(next.items.map(v=>v.text),[' ',' a',' a',' from above']);
  assert.equal(next.next_offset,null);
  assert.equal(next.total,6);
  assert.equal(next.snapshot,hash(JSON.stringify([null,first.items.concat(next.items)])));
  assert.equal(next.camera_total,1);
  await assert.rejects(run('inspect_tags',{text:text+' ',expected_snapshot:first.snapshot}),typed('snapshot_changed'));
  const many = await run('inspect_tags',{text:Array(101).fill('from above').join(',')});
  assert.deepEqual([many.limit,many.camera.length,many.camera_total],[50,100,101]);
});

async function assets(ctx) {
  const source = await sharp({create:{width:128,height:128,channels:4,background:'#936f50'}}).png().toBuffer();
  const data = Buffer.alloc(128*128*4);
  data.fill(255,4*5100,4*5104);
  const logical = await sharp(data,{raw:{width:128,height:128,channels:4}}).png().toBuffer();
  return {asset:(await saveMedia(ctx,source)).name,mask:(await saveMedia(ctx,logical)).name,logical,source};
}

test('61 • actor-bound PNG, image strength, mask padding, hashes, no writes or other actor access', async t => {
  const { run, ctx } = await fixture(t);
  const {asset,mask,logical,source} = await assets(ctx);
  const before = await readdir(ctx.rootDir,{recursive:true});
  for (const effort of ['high','medium']) {
    const args = {asset,effort,steps:29,strength:0.2,noise:0.3,inpaint_strength:0.8};
    const img = await run('preview_image_mode',args);
    assert.deepEqual([img.action,img.mask,img.input.sha256,img.input.size,img.input.mime],['img2img',null,hash(source),source.length,'image/png']);
    assert.equal(img.model,effort==='high'?full:full+'-medium');
    const fill = await run('preview_image_mode',{...args,mask,padding:9});
    assert.deepEqual([fill.action,fill.model,fill.charged,fill.execution_enabled],['infill',img.model+'-inpainting',0,false]);
    assert.equal(fill.mask.generation_mask.sha256,hash(createInpaintGenerationMask(logical,9)));
    assert.equal(fill.mask.logical_mask.sha256,hash(logical));
    assert.ok(fill.mask.generation_coverage>fill.mask.coverage && fill.estimate.anlas>0);
  }
  assert.deepEqual(await readdir(ctx.rootDir,{recursive:true}),before);
  await assert.rejects(run('preview_image_mode',{asset:'other.jpg'}),typed('invalid_media_type'));
  const tiny = await sharp(source).resize(64,64).png().toBuffer();
  await assert.rejects(run('preview_image_mode',{asset,mask:(await saveMedia(ctx,tiny)).name}));
  const empty = await sharp({create:{width:128,height:128,channels:3,background:'black'}}).png().toBuffer();
  await assert.rejects(run('preview_image_mode',{asset,mask:(await saveMedia(ctx,empty)).name}));
  ctx.actor = 'other-test';
  await assert.rejects(run('preview_image_mode',{asset}),typed('workspace_file_unavailable'));
});

test('62 • all 13 offline plans including frame, transform, mask, extension and focused region', async t => {
  const { run, ctx } = await fixture(t);
  const {asset,mask} = await assets(ctx);
  const before = await readdir(ctx.rootDir,{recursive:true});
  for (const operation of [
    ...['upscale','bg-removal','lineart','sketch','declutter','declutter-keep-bubbles'].map(kind=>({kind})),
    {kind:'colorize',prompt:'green',defry:1},{kind:'emotion',prompt:'cat',emotion:'happy',defry:4},
    {kind:'enhance',factor:1.5,magnitude:4,strength:0.4,noise:0.25},{kind:'max-enhance',magnitude:0},
    {kind:'outpaint',padding:12,extension:{left:16,right:8,top:16,bottom:8}},
    {kind:'focused-inpaint',padding:12,context:16,selection:{x:8,y:8,width:48,height:32}},
    {kind:'composition',padding:16,manual_mask:mask,seam:6,frame:{width:160,height:160},transform:{x:80,y:80,scale:1,angle:Math.PI/18}},
  ]) {
    const args = {asset,operation,effort:'medium',steps:17};
    const value = await run('preview_image_tool',args);
    assert.deepEqual(value, await run('preview_image_tool',args));
    assert.equal(value.operation,operation.kind);
    assert.deepEqual([value.input.width,value.prompt_source,value.execution_enabled,value.charged],[128,'sample',false,0]);
    assert.ok(value.output.width>0 && value.request_size.height>0 && value.estimate.anlas>=0);
    assert.match(value.assets.image.sha256,/^[a-f0-9]{64}$/);
    if (operation.kind==='enhance') assert.equal(value.output.width,192);
    if (operation.kind==='composition') assert.deepEqual(value.output,{width:160,height:160,hasAlpha:true});
    if (operation.kind==='focused-inpaint') assert.ok(value.assets.mask.size>0 && value.geometry);
  }
  assert.deepEqual(await readdir(ctx.rootDir,{recursive:true}),before);
  await assert.rejects(run('preview_image_tool',{asset,operation:{kind:'composition',manual_mask:mask,seam:10,padding:4}}));
});

test('80 • store and prompt-only records use detached defaults or explicit inputs, preserve all source bytes and positions', async t => {
  const { run, store } = await fixture(t);
  const center = {x:0.2,y:0.75};
  const preset = createDefaultPreset({params:{model:curated,seed:1234},prompt_parts:{base:raw,
    characters:[{id:'card',name:'A',prompt:'rose',position_mode:'custom',centers:[center]}]}});
  for (const input of [preset,promptRecord(preset)]) {
    const saved = await store.savePreset(input);
    const id = saved.metadata.id;
    const first = await run('preview_generation',{id});
    assert.deepEqual(first,await run('preview_generation',{id}));
    assert.deepEqual([first.settings_source,first.model,first.width,first.height,first.seed],['default',full,832,1216,null]);
    const result = await run('preview_generation',{id,params:{...params,raw:true}});
    assert.deepEqual([result.settings_source,result.width,result.height,result.sampler,result.seed],['explicit',768,512,'k_euler',0]);
    assert.deepEqual(result.characters,[{index:0,centers:[center]}]);
    assert.deepEqual([result.sequence_consumed,result.external_generation,result.includes_reference_fee,result.charged],[false,false,false,0]);
    assert.ok(result.v5_base_cost.anlas>0);
    const ordered = {base:raw,undesired:'',characters:[{id:'card',name:'A',enabled:true,prompt:'rose',undesired:'',position_mode:'custom',centers:[center]}]};
    assert.equal(result.template_sha256,hash(JSON.stringify(ordered)));
    assert.deepEqual(await store.getPreset(id),saved);
    assert.equal((await run('preview_generation',{id,params:{effort:'medium'}})).steps,14);
  }
  const uc = await store.savePreset(createDefaultPreset({prompt_parts:{base:'blue',undesired:'explicit'}}));
  await assert.rejects(run('preview_generation',{id:uc.metadata.id,params:{effort:'medium'}}),typed('medium_explicit_uc'));
  const invalid = await store.savePreset(createDefaultPreset({prompt_parts:{base:'rose',characters:[
    {prompt:'a',centers:[center,center]},
  ]}}));
  await assert.rejects(run('preview_generation',{id:invalid.metadata.id}),typed('multiple_centers'));
  await assert.rejects(run('preview_generation',{id:'missing'}),typed('preset_not_found'));
});

test('SDK schemas reject undeclared options, impermissible operations, bad model settings and paths', () => {
  for (const [name,args] of [
    ['list_models',{change:true}],['preview_settings',{params:{model:'unknown'}}],
    ['preview_settings',{params:{n_samples:2}}],['preview_generation',{id:'../file'}],
    ['inspect_tags',{text:'sample',limit:101}],['preview_image_mode',{asset:'a.png',noise:-1}],
    ['preview_image_tool',{asset:'a.png',operation:{kind:'upscale',url:'remote'}}],
    ['preview_image_tool',{asset:'a.png',operation:{kind:'unknown'}}],
  ]) assert.equal(verify.get(name)(args).valid,false);
});

test('SDK • six read-only calls using current registry, original input schemas, restricted grants and no reservations', async t => {
  const { createEngine, catalog } = await import('../src/automation/engine.js');
  const { connectionAccess } = await import('../mcp/connection.mjs');
  const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
  const { Server } = await import('@modelcontextprotocol/sdk/server/index.js');
  const { ListToolsRequestSchema, CallToolRequestSchema } = await import('@modelcontextprotocol/sdk/types.js');
  const { InMemoryTransport } = await import('@modelcontextprotocol/sdk/inMemory.js');
  const { ctx, store } = await fixture(t);
  const { asset, mask } = await assets(ctx);
  const saved = await store.savePreset(createDefaultPreset({prompt_parts:{base:raw}}));
  const forbid = () => assert.fail('preview attempted execution, preparation or approval');
  const engine = createEngine({ rootDir:ctx.rootDir, api:ctx.api, approve:forbid, confirm:forbid,
    billing:{review:forbid,submit:forbid} });
  const access = connectionAccess(catalog,{readOnly:true,tools:null,
    grants:{read:['images','settings','presets'],review:[],execute:[]}});
  const names = ['list_models','preview_settings','studio_inspect_tags','preview_image_mode','preview_image_tool','preview_generation'];
  const visible = engine.list(access).filter(tool => names.includes(tool.name));
  assert.deepEqual(visible.map(v=>v.name).sort(),[...names].sort());
  assert.ok(!access.visibleTools.includes('generation_submit'));
  assert.ok(!access.visibleTools.includes('library_get'));
  const server = new Server({name:'v5-fixture',version:'1.0.0'},{capabilities:{tools:{}}});
  const client = new Client({name:'v5-read',version:'1.0.0'});
  const [left, right] = InMemoryTransport.createLinkedPair();
  t.after(async()=>{await client.close(); await server.close();});
  server.setRequestHandler(ListToolsRequestSchema,()=>({tools:visible}));
  server.setRequestHandler(CallToolRequestSchema,async ({params})=>{
    const result = await engine(ctx.actor,params.name,params.arguments,access);
    return {content:[{type:'text',text:JSON.stringify(result)}],structuredContent:result};
  });
  await server.connect(left);
  await client.connect(right);
  const list = await client.listTools();
  for (const tool of list.tools) {
    const original = tool.name==='studio_inspect_tags'?'inspect_tags':tool.name;
    assert.deepEqual(tool.inputSchema,inputs[original]);
  }
  const calls = [
    [{},r=>assert.equal(r.external_generation,false)],
    [{params:{raw:true},base:raw},r=>assert.equal(r.input,raw)],
    [{text:'a,b,c',offset:1},r=>assert.equal(r.items[0].text,'b')],
    [{asset,mask},r=>assert.equal(r.mask.padding,16)],
    [{asset,operation:{kind:'outpaint',extension:{left:16}}},r=>assert.equal(r.operation,'outpaint')],
    [{id:saved.metadata.id},r=>assert.equal(r.sequence_consumed,false)],
  ];
  const before = await engine(ctx.actor,'workspace_get',{});
  for (const [i,[args,check]] of calls.entries()) {
    const result = await client.callTool({name:names[i],arguments:args});
    assert.ok(!result.isError,names[i]);
    assert.match(result.structuredContent.snapshot_sha256,/^[a-f0-9]{64}$/);
    check(result.structuredContent.result);
  }
  assert.deepEqual(await engine(ctx.actor,'workspace_get',{}),before);
  await assert.rejects(engine(ctx.actor,'preview_settings',{params:{unknown:1}},access));
  await assert.rejects(engine(ctx.actor,'library_get',{kind:'preset',id:saved.metadata.id},access));
  const limited = connectionAccess(catalog,{readOnly:true,tools:['preview_generation','generation_preview']});
  assert.ok(!limited.visibleTools.includes('preview_generation'));
});
