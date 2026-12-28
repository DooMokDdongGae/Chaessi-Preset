import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readdir,writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import {operations} from '../src/studio/composite.studio.js';
import {createGenerationStore} from '../src/services/generation-store.js';
import {listMedia,readMedia,saveMedia} from '../src/automation/media-workspace.js';
import {appendPngText} from '../src/services/generation-png.js';
import {createInpaintGenerationMask} from '../src/services/inpaint-composite-utils.js';
import {hash} from '../src/composite/pixels.js';

function equalBytes(a,b) {
  assert.equal(a.length,b.length);
  const i=a.findIndex((value,i)=>value!==b[i]);
  if(i!==-1) assert.equal(a[i],b[i],'byte '+i);
}
const op=Object.fromEntries(operations.map(o=>[o.name,o]));
const make=(background,width=128,height=128)=>sharp({create:{width,height,channels:4,background}}).png().toBuffer();
const rgba=bytes=>sharp(bytes).ensureAlpha().raw().toBuffer();
const decode=r=>Buffer.from(r.preview_png,'base64');
async function setup(t) {
  const rootDir=await mkdtemp(path.join(os.tmpdir(),'studio-art-'));
  t.after(()=>rm(rootDir,{recursive:true,force:true,maxRetries:3}));
  const actor='art-test';
  const ctx={actor,rootDir,session:{},ws:{},generationStore:createGenerationStore({rootDir}),
    api:()=>assert.fail('Unexpected API request')};
  const original=appendPngText(await make('#102030'),'Comment','synthetic signer');
  const asset=(await saveMedia(ctx,original)).name;
  const read=async name=>{
    const record=(await listMedia(ctx,{})).items.find(i=>i.name===name);
    return (await readMedia(ctx,record)).bytes;
  };
  const snapshot=async()=>({workspace:await listMedia(ctx,{}),folders:await readdir(rootDir)});
  const commit=async(name,args)=>{
    const before=await snapshot();
    const review=await op[name].review(args,ctx);
    assert.deepEqual(await op[name].review(args,ctx),review);
    assert.deepEqual(await snapshot(),before);
    const result=await op[name].execute(args,ctx,structuredClone(review));
    return {result,review};
  };
  return {ctx,asset,read,original,commit,snapshot};
}

test('Studio artboard: connection isolation, revision, exact RGBA stamps, undo, frame coordinates and cancel',async t=>{
  const {ctx,asset,original,read}=await setup(t);
  const edit=(revision,action)=>op.edit_artboard.run({revision,action},ctx);
  const open={type:'open',asset};
  const initial=await edit(0,open);
  assert.equal(initial.source_sha256,hash(original));
  await assert.rejects(edit(0,{type:'cancel'}),/snapshot_changed/);
  await assert.rejects(edit(1,open),/write_conflict/);
  const stroke={type:'stroke',layer:'mask',points:[{x:1,y:1},{x:32,y:32}],diameter:4,tool:'brush'};
  const drawn=await edit(1,stroke);
  assert.ok(drawn.selected>0);
  assert.equal((await edit(2,{...stroke,tool:'eraser'})).selected,0);
  assert.equal((await edit(3,{type:'undo'})).mask_sha256,drawn.mask_sha256);
  assert.equal((await edit(4,{type:'redo'})).selected,0);
  const resized=await edit(5,{type:'frame',edge:'left',delta:-8});
  assert.equal(resized.recipe.frame.width,136);
  const transform={x:72,y:64,scale:.5,angle:Math.PI/2};
  await edit(6,{type:'transform',transform});
  const bindings=['frame','source'];
  assert.deepEqual((await edit(7,{type:'bindings',bindings})).recipe.bindings,bindings);
  const brush={...stroke,layer:'canvas',space:'frame',diameter:1,points:[{x:72,y:64}],rgba:[1,2,3,77]};
  await assert.rejects(edit(8,{...brush,points:[...brush.points,{x:-100,y:1}]}));
  const painted=await edit(8,brush);
  const view={revision:9,kind:'canvas'};
  await assert.rejects(op.preview_artboard.run(view,{...ctx,session:{}}));
  const pixel=async revision=>(await rgba(decode(await op.preview_artboard.run({...view,revision},ctx)))).subarray(4*(64*128+64),4*(64*128+65));
  assert.deepEqual([...await pixel(9)],brush.rgba);
  assert.equal(painted.mask_sha256,initial.mask_sha256);
  await edit(9,{...brush,tool:'eraser'});
  assert.deepEqual([...await pixel(10)],[0,0,0,0]);
  assert.equal((await edit(10,{...stroke,diameter:512,points:[{x:64,y:64}]})).selected,128**2);
  assert.equal((await edit(11,{type:'clear_mask'})).selected,0);
  const reset=await edit(12,{type:'reset'});
  assert.deepEqual(reset.recipe,initial.recipe);
  assert.equal(reset.canvas_sha256,initial.canvas_sha256);
  assert.equal((await edit(13,{type:'cancel'})).open,false);
  await assert.rejects(op.preview_artboard.run({revision:14,kind:'manual'},ctx));
  assert.deepEqual(await read(asset),original);
});

test('Studio artboard: eight preview and export kinds, seam, padding, grid and changed target',async t=>{
  const {ctx,asset,read,commit,snapshot}=await setup(t);
  const edit=(revision,action)=>op.edit_artboard.run({revision,action},ctx);
  await edit(0,{type:'open',asset});
  await edit(1,{type:'stroke',layer:'mask',tool:'brush',points:[{x:56,y:66}],diameter:6});
  await edit(2,{type:'frame',edge:'bottom',delta:16});
  const renders={};
  for(const kind of ['selection','generation','manual','composition','logical','apply','canvas','pixel']) {
    const args={kind,revision:3,seam:4,padding:8,pixel:{gridX:4,gridY:2,scale:2}};
    const preview=await op.preview_artboard.run(args,ctx);
    const {review,result}=await commit('export_artboard',args);
    assert.equal(review.sha256,preview.sha256);
    const bytes=await read(result.asset);
    assert.equal(hash(bytes),result.sha256);
    assert.equal(result.sha256,preview.sha256);
    equalBytes(await rgba(decode(preview)),await rgba(bytes));
    if(kind==='pixel') {assert.ok(preview.grid.level); assert.equal(preview.width,64);}
    assert.equal(preview.height,['logical','composition','apply'].includes(kind)?144:128);
    renders[kind]=bytes;
  }
  assert.deepEqual(renders.generation,createInpaintGenerationMask(renders.selection,8));
  assert.notDeepEqual(renders.apply,renders.logical);
  assert.equal((await rgba(renders.manual))[3],0);
  await assert.rejects(op.preview_artboard.run({revision:3,kind:'apply',seam:8,padding:4},ctx));
  const args={revision:3,kind:'manual'};
  const reviewed=await op.export_artboard.review(args,ctx);
  const before=await snapshot();
  await edit(3,{type:'clear_mask'});
  await assert.rejects(op.export_artboard.execute(args,ctx,reviewed),/snapshot_changed/);
  assert.deepEqual(await snapshot(),before);
});

test('Studio local edits: crop then resize, Pixel Snap settings, exact History source and immutable reviews',async t=>{
  const {ctx,asset,original,read,commit,snapshot}=await setup(t);
  const crop={kind:'canvas',crop:{x:2,y:4,width:32,height:64},resize:{width:64,height:80}};
  const pixel={kind:'pixel-snap',gridX:4,gridY:8,offsetX:1,offsetY:2,edges:'crop',scale:2,
    palette:'limit',colors:8,alpha:'binary',threshold:77};
  for(const edit of [crop,pixel]) {
    const args={asset,edit};
    const {review,result}=await commit('edit_workspace_image',args);
    assert.deepEqual(review.operation,edit);
    assert.equal(review.cost,0);
    assert.equal(result.sha256,hash(await read(result.asset)));
    assert.equal(result.sha256,review.edited_pixels.sha256);
    assert.equal(review.edited_pixels.width,edit===pixel?62:64);
    assert.equal(review.edited_pixels.height,edit===pixel?30:80);
    const saved=(await commit('save_history_edit',args)).result;
    assert.equal(saved.source_sha256,hash(original));
    assert.equal(saved.cost,0);
    const store=ctx.generationStore;
    assert.deepEqual(await store.readGenerationAsset(saved.id,'source'),original);
    assert.equal(hash(await store.readGenerationAsset(saved.id,'image')),saved.result.sha256);
    assert.equal(hash(await store.readGenerationAsset(saved.id,'variant')),result.sha256);
  }
  await assert.rejects(op.edit_workspace_image.review({asset,edit:{kind:'canvas'}},ctx));
  await assert.rejects(op.edit_workspace_image.review({asset,edit:{...pixel,offsetX:4}},ctx));
  await assert.rejects(op.edit_workspace_image.review({asset,edit:{...crop,resize:{width:4096,height:4096}}},ctx));
  const args={asset,edit:crop};
  const reviewed=await op.edit_workspace_image.review(args,ctx);
  await writeFile(path.join(ctx.rootDir,'media-'+hash(ctx.actor),asset),await make('red'));
  const before=await snapshot();
  await assert.rejects(op.edit_workspace_image.execute(args,ctx,reviewed),/review_changed/);
  assert.deepEqual(await snapshot(),before);
});

test('Studio logical vs generation masks, legacy composite and no implicit History write',async t=>{
  const {ctx,asset,original,read,commit}=await setup(t);
  const data=Buffer.alloc(128*128*4);
  const index=(64*128+64)*4;
  data.set([255,255,255,128],index);
  const png=await sharp(data,{raw:{width:128,height:128,channels:4}}).png().toBuffer();
  const mask=(await saveMedia(ctx,png)).name;
  for(const padding of [undefined,0,3,32]) {
    const {result,review}=await commit('prepare_inpaint_mask',{asset,mask,padding});
    assert.equal(review.padding,padding??16);
    assert.ok(review.generation_coverage>review.coverage);
    assert.equal(review.generation_mask.sha256,result.sha256);
    assert.deepEqual(await read(result.asset),createInpaintGenerationMask(png,padding??16));
  }
  const overlay=(await saveMedia(ctx,appendPngText(await make('#f0203080'),'Comment','synthetic signer'))).name;
  const empty=(await saveMedia(ctx,await make('black'))).name;
  const bad=(await saveMedia(ctx,await make('white',32,32))).name;
  for(const invalid of [bad,empty]) {
    await assert.rejects(op.prepare_inpaint_mask.review({asset,mask:invalid},ctx));
    await assert.rejects(op.composite_inpaint.review({asset,mask:invalid,overlay},ctx));
  }
  const {result,review}=await commit('composite_inpaint',{asset,mask,overlay});
  const bytes=await read(result.asset);
  assert.equal((await sharp(bytes).metadata()).channels,3);
  assert.equal(bytes.includes('synthetic signer'),false);
  assert.equal(hash(bytes),review.result.sha256);
  const expected=await rgba(original);
  expected[index]=72;
  equalBytes(await rgba(bytes),expected);
  assert.deepEqual(await read(asset),original);
  assert.deepEqual(await read(mask),png);
  assert.deepEqual(await readdir(ctx.rootDir),['media-'+hash(ctx.actor)]);
});

test('Studio previews: no hidden RGB, no metadata, original hashes, no upscaling or path access',async t=>{
  const {ctx,asset,original,commit}=await setup(t);
  const hidden=appendPngText(await make('#682f4100',1000,750),'Comment','synthetic signer');
  const name=(await saveMedia(ctx,hidden)).name;
  const result=await op.view_workspace.run({asset:name},ctx);
  const preview=decode(result);
  assert.equal(result.original,false);
  assert.equal(result.sha256,hash(hidden));
  assert.equal(result.preview_sha256,hash(preview));
  const meta=await sharp(preview).metadata();
  assert.equal(meta.width,512);assert.equal(meta.height,384);
  assert.equal(meta.hasAlpha,false);
  assert.equal(preview.includes('synthetic signer'),false);
  assert.ok((await rgba(preview)).every(c=>c===255));
  for(const bad of ['../x.png','NUL.png','a.webp','C:/foo.png','https://invalid/xx.png'])
    await assert.rejects(op.view_workspace.run({asset:bad},ctx));
  await assert.rejects(op.view_workspace.run({asset},{...ctx,actor:'other'}));
  const {result:{id,result:record}}=await commit('save_history_edit',{asset,edit:{kind:'canvas',resize:{width:64,height:32}}});
  const history=await op.view_result.run({id},ctx);
  assert.equal(history.sha256,record.sha256);
  assert.equal(history.preview_sha256,hash(decode(history)));
  const small=await sharp(decode(history)).metadata();
  assert.equal(small.width,64);assert.equal(small.height,32);
  assert.equal(small.hasAlpha,false);assert.equal(small.comments?.length??0,0);
  assert.deepEqual(await ctx.generationStore.readGenerationAsset(id,'source'),original);
  for(const bad of ['NUL','COM1','../escape']) await assert.rejects(op.view_result.run({id:bad},ctx),/invalid_input/);
});

test('Studio composite SDK: all 14 legacy calls, one approval, denied, stale and replayed requests',{timeout:90000},async t=>{
  const {fixture,imageOf}=await import('./next-journey-fixture.mjs');
  const f=await fixture(t);
  const call=await f.connect('studio-paint');
  const names=operations.flatMap(o=>o.review?['review_'+o.name,'execute_'+o.name]:[o.name]);
  const exposed=n=>/^(review|execute)_composite_inpaint$/.test(n)?'studio_'+n:n;
  assert.equal(names.length,14);
  for(const name of names) assert.ok(call.tools.has(exposed(name)),name);
  const upload=async color=>(await call('workspace_export',{data:(await make(color)).toString('base64')})).name;
  const asset=await upload('#223344'),overlay=await upload('#aa556680');
  const edit=(revision,action)=>call('edit_artboard',{revision,action});
  const token=({request_id,review_sha256})=>({request_id,review_sha256});
  async function save(name,args) {
    const count=f.decisions.length;
    const plan=await call(exposed('review_'+name),args);
    assert.equal(plan.executable,true);
    assert.equal(f.decisions.length,count);
    const execute=exposed('execute_'+name);
    const ticket=token(plan);
    await call.deny(execute,{...ticket,review_sha256:'0'.repeat(64)});
    const output=await call(execute,ticket);
    assert.equal(output.committed,true);
    assert.equal(output.request_id,ticket.request_id);
    await call.deny(execute,ticket);
    assert.equal(f.decisions.length,count+1);
    return output.result;
  }
  await edit(0,{type:'open',asset});
  await edit(1,{type:'stroke',layer:'mask',tool:'brush',points:[{x:32,y:32}],diameter:8});
  const args={revision:2,kind:'selection'};
  const view=await call('preview_artboard',args);
  assert.equal(view.result.preview_png,imageOf(view).toString('base64'));
  const stale=await call('review_export_artboard',args);
  await edit(2,{type:'clear_mask'});
  await call.deny('execute_export_artboard',token(stale));
  await edit(3,{type:'undo'});
  const {asset:mask,sha256}=await save('export_artboard',{...args,revision:4});
  assert.equal(sha256,view.result.sha256);
  const maskPng=await save('prepare_inpaint_mask',{asset,mask});
  assert.equal((await call('view_workspace',{asset:maskPng.asset})).result.sha256,maskPng.sha256);
  const composite=await save('composite_inpaint',{asset,mask,overlay});
  const snapped=await save('edit_workspace_image',{asset:composite.asset,edit:{kind:'pixel-snap',gridX:2}});
  const history=await save('save_history_edit',{asset:snapped.asset,edit:{kind:'canvas',resize:{width:96,height:96}}});
  const record=await call('view_result',{id:history.id});
  assert.equal(record.result.sha256,history.result.sha256);
  assert.equal((await sharp(imageOf(record)).metadata()).width,96);
  const count=(await call('list_workspace_images')).total;
  const denied=await call('studio_review_composite_inpaint',{asset,mask,overlay});
  f.setApproval(false);
  await call.deny('studio_execute_composite_inpaint',token(denied));
  f.setApproval(true);
  await call.deny('studio_execute_composite_inpaint',token(denied));
  assert.equal((await call('list_workspace_images')).total,count);
  assert.equal(f.events.length,0);
});
