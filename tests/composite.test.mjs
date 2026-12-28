import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import sharp from 'sharp';
import {AjvJsonSchemaValidator} from '@modelcontextprotocol/sdk/validation/ajv';
import {actions} from '../src/composite/composite.action.js';
import {createGenerationStore} from '../src/services/generation-store.js';
import {appendPngText} from '../src/services/generation-png.js';

const validator=new AjvJsonSchemaValidator();
const registry=new Map(actions.map(action=>[action.name,{
  input:validator.getValidator(action.inputSchema),output:validator.getValidator(action.outputSchema),run:action.execute,
}]));
function client(ctx={ws:{}}) {
  return async(name,args={})=>{
    const {input,output,run}=registry.get(name);
    const parsed=input(args);
    assert.ok(parsed.valid,parsed.errorMessage);
    const result=await run(args,ctx);
    const check=output(result);
    assert.ok(check.valid,check.errorMessage);
    return result;
  };
}
async function setup(t) {
  const rootDir=await mkdtemp(path.join(os.tmpdir(),'chaessi-composite-'));
  t.after(()=>rm(rootDir,{recursive:true,force:true}));
  const generationStore=createGenerationStore({rootDir});
  return {rootDir,generationStore,actor:'test',ws:{},api(){throw Error('Unexpected network or account lookup');}};
}
const image=(pixels,width=pixels.length)=>sharp(Buffer.from(pixels.flat()),{
  raw:{width,height:pixels.length/width,channels:4},
}).png().toBuffer();
const data=bytes=>bytes.toString('base64');
const resultBytes=r=>Buffer.from(r.images[0].data,'base64');
const pixels=async bytes=>[...await sharp(bytes).ensureAlpha().raw().toBuffer()];
const red=[255,0,0,255],black=[0,0,0,255],white=[255,255,255,255],blue=[0,0,255,255];
const marked=bytes=>appendPngText(bytes,'Comment','PRIVATE_SIGNATURE');
async function inputs() {
  const asset=marked(await image([black,blue,black,black]));
  const overlay=marked(await image([red,[255,0,0,0],[255,0,0,128],red]));
  const mask=marked(await image([black,white,[128,128,128,255],white]));
  return {asset:data(asset),overlay:data(overlay),mask:data(mask)};
}

test('Same-size RGB, original alpha and mask math, single-use review and actor isolation',async t=>{
  const ctx=await setup(t),call=client(ctx),layers=await inputs();
  const r=await call('review_composite_inpaint',layers);
  const clean=resultBytes(r);
  assert.equal((await sharp(clean).metadata()).channels,3);
  assert.equal(clean.includes('PRIVATE_SIGNATURE'),false);
  assert.deepEqual(await pixels(clean),[...black,...blue,64,0,0,255,...red]);
  const execute={review_id:r.review_id};
  await assert.rejects(client({...ctx,ws:{}})('execute_composite_inpaint',execute),/expired/);
  const saved=await call('execute_composite_inpaint',execute);
  await assert.rejects(call('execute_composite_inpaint',execute),/already used/);
  assert.equal(saved.actual_anlas,0);
  assert.deepEqual(await ctx.generationStore.readGenerationAsset(saved.history_id,'variant'),clean);
  const direct=await call('composite_inpaint',layers);
  assert.notEqual(saved.history_id,direct.history_id);
  assert.equal(saved.sha256,direct.sha256);
  await assert.rejects(call('composite_inpaint',{...layers,overlay:data(await image([red]))}),/match/);
});

test('RGBA, hidden RGB, translation, fit, rotation, reflection, clipping, reset, masks and conflicts',async()=>{
  const call=client(),hidden=[71,82,93,0];
  const asset=data(await image(Array(9).fill(hidden),3));
  const overlay=data(await image([red,blue]));
  const edit=args=>call('composite_edit',args);
  const raw=async args=>pixels(resultBytes(await edit(args)));
  const first=await raw({asset,overlay,transform:{x:1,y:1.5}});
  assert.deepEqual(first.slice(12,24),[...red,...blue,...hidden]);
  const flipped=await raw({transform:{flip:true}});
  assert.deepEqual(flipped.slice(12,24),[...blue,...red,...hidden]);
  const rotated=await raw({transform:{x:1.5,y:1,angle:90,flip:false}});
  assert.deepEqual(rotated.slice(4,8),red);
  assert.deepEqual(rotated.slice(16,20),blue);
  assert.deepEqual(await raw({transform:{x:-4}}),Array(9).fill(hidden).flat());
  assert.deepEqual(await raw({action:'undo'}),rotated);
  assert.deepEqual(await raw({action:'redo'}),Array(9).fill(hidden).flat());
  assert.equal((await edit({action:'reset'})).transform.angle,0);
  const masked=await raw({fill:0,transform:{scale:2},strokes:[{tool:'brush',size:1,points:[{x:1,y:1}]}]});
  assert.equal(masked[19],255);
  assert.deepEqual(masked.slice(0,16),Array(4).fill(hidden).flat());
  const blurred=await raw({feather:1});
  assert.ok(blurred[19]>0&&blurred[19]<255);
  assert.deepEqual(await raw({strokes:[{tool:'eraser',size:512,points:[{x:1,y:1}]}]}),Array(9).fill(hidden).flat());
  await assert.rejects(edit({expected_revision:1,fill:255}),/changed/);
  const restored=await edit({action:'restore'});
  assert.equal(restored.coverage,1);
  assert.equal(restored.feather,0);
  await assert.rejects(edit({mask:data(await image([white]))}),/match/);
  assert.equal((await call('composite_read')).revision,restored.revision);
  const shrunk=await edit({asset,overlay:data(await image(Array(6).fill(red)))});
  assert.equal(shrunk.transform.scale,.5);
});

test('Partial foreground over partial background, alpha-only mask and hidden-color interpolation',async()=>{
  const call=client();
  const r=await call('composite_edit',{asset:data(await image([[0,0,255,128]])),
    overlay:data(await image([[255,0,0,128]])),mask:data(await image([black])),channel:'alpha'});
  assert.deepEqual(await pixels(resultBytes(r)),[170,0,85,192]);
  const edge=await call('composite_edit',{asset:data(await image([[0,0,0,0]])),
    overlay:data(await image([red,[0,255,0,0]]))});
  assert.deepEqual(await pixels(resultBytes(edge)),[255,0,0,128]);
});

test('History preserves exact inputs, clean variant, editable masks across restart, chaining and failed restore',async t=>{
  const ctx=await setup(t),call=client(ctx),layers=await inputs();
  const r=await call('composite_edit',{...layers,feather:1,transform:{angle:1},strokes:[{tool:'brush',size:1,points:[{x:0,y:0}]}]});
  const saved=await call('composite_save',{expected_revision:r.revision});
  const id=saved.history_id,store=ctx.generationStore;
  for(const [role,key] of [['source','asset'],['requestSource','overlay'],['manualMask','mask']])
    assert.equal(data(await store.readGenerationAsset(id,role)),layers[key]);
  assert.equal((await store.readGenerationAsset(id)).includes('PRIVATE_SIGNATURE'),false);
  const record=await store.getGeneration(id);
  assert.equal(record.internal_preset,null);
  assert.equal(record.image_operation.actual_anlas,0);
  assert.equal(record.image_operation.api_model,null);
  const other=client({...ctx,ws:{},generationStore:createGenerationStore(ctx)});
  assert.equal((await other('composite_read',{role:'status'})).active,false);
  const reopened=await other('composite_edit',{restore_id:id});
  assert.deepEqual(resultBytes(reopened),resultBytes(r));
  const chunk=await other('composite_read',{role:'originalMask',offset:0,length:8});
  assert.equal(chunk.next,8);
  const next=await other('composite_edit',{asset:{from:'result'},overlay:{history_id:id},fill:0});
  assert.equal(next.inputs.asset.sha256,saved.sha256);
  await writeFile(path.join(ctx.rootDir,record.source_assets.request_source_image_filename),await image([red]));
  await assert.rejects(other('composite_edit',{restore_id:id}),/changed/);
  assert.equal((await other('composite_read')).sha256,next.sha256);
});

test('Background library + current input and 1 MP transform timing',async t=>{
  const create=(width,height,background)=>sharp({create:{width,height,channels:4,background}}).png().toBuffer();
  const bg=await create(1024,1024,'#194862'),source=await create(768,896,'#ffcc7788');
  const call=client({ws:{source:{original:data(source)}},api:async(method,route)=>{
    assert.equal(method,'GET');assert.equal(route,'/data/backgrounds/sky/background.png');return bg;
  }});
  const begin=performance.now();
  const r=await call('composite_edit',{asset:{background_id:'sky'},overlay:{from:'original'},transform:{x:580,angle:12,scale:.7}});
  t.diagnostic('1024 x 1024 full local edit: '+Math.round(performance.now()-begin)+' ms');
  assert.equal(r.width,1024);assert.equal(r.external,false);
  assert.equal(r.actual_anlas,0);
  assert.deepEqual((await pixels(resultBytes(r))).slice(0,4),[25,72,98,255]);
});
