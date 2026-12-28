import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import sharp from 'sharp';
import {operations} from '../src/studio/help.studio.js';
import {createEngine} from '../src/automation/engine.js';
import {createWorkspace,edit,commitDraft} from '../src/automation/editor.js';
import {imageAction} from '../src/automation/image.js';
import {libraryAction} from '../src/automation/library.js';
import {createPresetStore} from '../src/services/preset-store.js';
import {createDefaultPreset} from '../src/state/preset-schema.js';
import {APP_VERSION} from '../src/state/build-version.js';
import {readManual} from '../src/automation/next-manual.js';
import {NOVELAI_V5_CURATED_MODEL as curated,NOVELAI_V5_FULL_MODEL as full} from '../src/state/model-profiles.js';
import {crc32} from '../src/services/background-pair-export.js';

const ops=new Map(operations.map(o=>[o.name,o]));
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const text=(value,extra={})=>({type:'text',mode:'replace',field:'positive',value,...extra});
const actor='help-check';
const fields={applyBasePrompt:true,applyUndesired:false,applyCharacters:false,applyParams:false};
async function fixture(t){
  const rootDir=await mkdtemp(join(tmpdir(),'guide-studio-'));
  t.after(()=>rm(rootDir,{recursive:true,force:true}));
  const store=createPresetStore({rootDir});
  const records=new Map(), history=new Map(),writes=[];
  const api=async(method,path,body)=>{
    if(method==='POST'&&path==='/api/presets'){
      writes.push(path);
      return {preset:await store.savePreset(body.preset,{thumbnail:body.thumbnail})};
    }
    assert.equal(method,'GET');
    if(path.startsWith('/api/presets/'))return {preset:await store.getPreset(path.split('/').at(-1))};
    assert.ok(records.has(path),path);
    return {preset:structuredClone(records.get(path))};
  };
  const generationStore={getGeneration:async id=>structuredClone(history.get(id)),describeGenerationAssets:async()=>({})};
  const ws=createWorkspace(),session={};
  const ctx={rootDir,actor,ws,api,generationStore,session,digest,transport:'stdio',can:()=>true,
    toolNames:['get_status','read_draft','studio_manual'],approvalLifetimeSec:300,
    call:async(name,a)=>{
      if(name==='manual')return readManual(a);
      if(name==='status')return {app_version:APP_VERSION};
      if(name.startsWith('library_'))return libraryAction(name,a,ctx);
      if(['list_workspace_images','workspace_read','workspace_export'].includes(name))return imageAction(name,a,ctx);
      return edit(name,a,ctx);
    },
    commitDraft:args=>commitDraft(args,ctx)};
  const run=(name,args={})=>ops.get(name).run(args,ctx);
  const change=(revision,...edits)=>run('edit_draft',{revision,edits});
  const read=()=>run('read_draft');
  return {ctx,read,run,change,records,history,store,writes,api,generationStore,rootDir};
}

test('67/68/79 manual localization, status grant filtering, stable profile fingerprint and draft catalogue',async t=>{
  const {ctx,read,run}=await fixture(t);
  for(const language of ['ko','ja','en']){
    const toc=await run('manual',{language});
    const chapter=toc.chapters[0].id;
    assert.deepEqual(await run('manual',{language,chapter}),readManual({language,chapter}));
    assert.ok(toc.chapters.every(c=>c.image_ids.length));
  }
  await assert.rejects(run('manual',{language:'ja',chapter:'missing'}),{type:'not_found'});
  ctx.readOnly=true;
  ctx.access={grants:{read:['presets'],review:[],execute:[],character:'one'}};
  const status=await run('get_status');
  assert.equal(status.app_version,APP_VERSION);
  assert.equal(status.transport,'stdio');
  assert.equal(status.approval_lifetime_sec,300);
  assert.equal(status.profile_sha256,digest(ctx.rootDir));
  assert.equal(status.external_access,false);
  assert.equal(status.generation_enabled,false);
  assert.deepEqual(status.tools,ctx.toolNames);
  assert.deepEqual(status.grants,ctx.access.grants);
  assert.equal((await read()).revision,0);
  assert.equal((await read()).catalogue.canCreate,32);
  assert.deepEqual(ctx.session.draft,{revision:0,token:(await ctx.call('workspace_get',{})).revision});
  await ctx.call('workspace_edit',{base:'external'});
  await assert.rejects(run('edit_draft',{revision:0,edits:[text('stale')]}),{type:'snapshot_changed'});
  await assert.rejects(run('edit_draft',{revision:1,edits:[text('guess')]}),{type:'snapshot_changed'});
  assert.equal((await read()).revision,1);
  await run('edit_draft',{revision:1,edits:[text('ok')]});
  assert.deepEqual(ctx.session.draft,{revision:2,token:(await ctx.call('workspace_get',{})).revision});
});

test('69 all edit variants, stable IDs, selections, exact tag deduplication and atomic failures',async t=>{
  const {read,change}=await fixture(t);
  const base='🌻, red\nblue';
  const selection={start:2,end:7,value:base,direction:'backward'};
  const card={name:'one',enabled:true,prompt:'p',undesired:'n',position_mode:'custom',centers:[{x:.2,y:.5},{x:.6,y:1}]};
  const first=await change(0,text(base),text('!',{selection,mode:'append'}),{type:'insert',index:0,card},
    {type:'insert',index:1,card:{name:'two'}},text('negative',{field:'negative',index:1}));
  assert.equal(first.preset.prompt_parts.base,'🌻!, red\nblue');
  assert.deepEqual(first.preset.prompt_parts.characters[0].centers,card.centers);
  const id=first.preset.prompt_parts.characters[0].id;
  const handle=(await read()).catalogue.targets[1].slot;
  assert.notEqual(handle,id);assert.equal(handle,(await read()).catalogue.targets[1].slot);
  const updated=await change(1,{type:'move',index:0,to:1},{type:'slot',index:1,patch:{enabled:false,name:'edited'}},
    {type:'position',mode:'custom',positions:[{x:0,y:1},{x:.7,y:.3}]},{type:'remove',index:0},
    text('red, blue',{mode:'append'}),text('black',{mode:'append',index:0}));
  const [slot]=updated.preset.prompt_parts.characters;
  assert.equal((await read()).catalogue.targets[1].slot,handle);
  assert.equal(slot.id,id);assert.equal(slot.enabled,false);
  assert.equal(slot.name,'edited');assert.equal(slot.prompt,'p\nblack');
  assert.deepEqual(slot.centers,[{x:.7,y:.3}]);
  assert.equal(updated.preset.prompt_parts.base,'🌻!, red\nblue');
  const forward={...selection,value:updated.preset.prompt_parts.base,start:2,end:3,direction:'forward'};
  const next=await change(2,text('*',{mode:'append',selection:forward}));
  assert.equal(next.preset.prompt_parts.base,'🌻!*, red\nblue');
  const caret={value:next.preset.prompt_parts.base,start:0,end:0,direction:'none'};
  const before=await read();
  for(const bad of [{...caret,start:1,end:1},{...caret,value:'stale'},{...caret,end:4},{...caret,end:99}]){
    await assert.rejects(change(3,text('test',{selection:bad,mode:'append'})));
  }
  await assert.rejects(change(3,text('unexpected'),{type:'remove',index:4}));
  await assert.rejects(change(3,{type:'position',mode:'auto',positions:[]}));
  await assert.rejects(change(3,...Array(129).fill(text('oversize'))));
  assert.deepEqual(await read(),before);
  assert.equal((await change(3,text('abc',{mode:'append',selection:caret}))).preset.prompt_parts.base,'abc'+caret.value);
  await change(4,...Array(128).fill(text('set')));
  assert.equal((await read()).revision,5);
});

test('69/76 explicit model memory, settings including raw, unknown model and Medium UC protection',async t=>{
  const {read,run,change}=await fixture(t);
  const patch={raw:false,model:full,width:832,height:1216,steps:18,scale:5,cfg_rescale:.3,
    sampler:'k_euler',seed:123,extra_noise_seed:8,noise_schedule:'karras',ucPreset:2,
    effort:'high',qualityPreset:'standard',transparentBackground:false,dataset:'anime',n_samples:1};
  const first=await change(0,{type:'settings',patch},text('first'));
  for(const [k,v] of Object.entries(patch))assert.equal(first.preset.params[k],v,k);
  await change(1,{type:'settings',patch:{effort:'medium'}});
  await assert.rejects(change(2,text('no',{field:'negative'})));
  await change(2,{type:'settings',patch:{model:curated,seed:567}},text('second'));
  await assert.rejects(run('open_full_editor',{revision:3,confirm:false}));
  await assert.rejects(change(3,{type:'settings',patch:{model:'unsupported'}}));
  const back=await run('open_full_editor',{revision:3,confirm:true});
  assert.equal(back.preset.params.effort,'medium');
  assert.equal(back.preset.params.seed,123);
  assert.equal(back.preset.prompt_parts.base,'first');
  await change(4,{type:'settings',patch:{model:curated}});
  assert.equal((await read()).preset.prompt_parts.base,'second');
});

test('70 sixty undo and redo steps, finite stacks, redo invalidation and conflicts with native workspaces',async t=>{
  const {ctx,read,run,change}=await fixture(t);
  const step=(revision,direction)=>run('draft_history',{revision,direction});
  for(let i=0;i<61;i++)await change(i,text(String(i+1)));
  for(let i=0;i<60;i++)assert.equal((await step(61+i,'undo')).preset.prompt_parts.base,String(60-i));
  await assert.rejects(step(121,'undo'));
  for(let i=0;i<60;i++)assert.equal((await step(121+i,'redo')).preset.prompt_parts.base,String(i+2));
  await assert.rejects(step(181,'redo'));
  await step(181,'undo');await change(182,text('new'));await assert.rejects(step(183,'redo'));
  const old=await ctx.call('workspace_get',{});
  await ctx.call('workspace_edit',{base:'native',expected_revision:old.revision});
  await assert.rejects(change(183,text('stale')),{type:'snapshot_changed'});
  const fresh=await read();
  assert.equal(fresh.revision,184);
  await assert.rejects(step(184,'undo'));
  await change(184,text('current'));
  await assert.rejects(ctx.call('workspace_edit',{base:'stale',expected_revision:old.revision}));
  assert.equal((await ctx.call('workspace_get',{})).preset.prompt_parts.base,'current');
});

test('72 load five record types, preserve active settings, slot properties and replace vs append',async t=>{
  const {read,run,change,store,records}=await fixture(t);
  const original=createDefaultPreset({params:{model:full,seed:456}});
  original.prompt_parts.base='from full';
  const saved=await store.savePreset(original);
  records.set('/api/params-presets/s',{params:{seed:987,raw:true}});
  records.set('/api/base-prompts/b',{prompt:'day'});
  records.set('/api/undesired-prompts/n',{undesired:'rain'});
  records.set('/api/character-presets/c',{name:'saved',prompt:'hat',undesired:'scarf'});
  const load=(revision,kind,id,extra={})=>run('load_draft',{revision,kind,id,...extra});
  await change(0,{type:'settings',patch:{model:curated,seed:123}});
  const {preset}=await load(1,'full',saved.metadata.id);
  assert.equal(preset.params.seed,123);
  assert.equal(preset.params.model,curated);
  assert.equal(preset.prompt_parts.base,'from full');
  await assert.rejects(load(2,'settings','s',{mode:'append'}));
  const changed=await load(2,'settings','s');
  assert.equal(changed.preset.params.seed,987);assert.equal(changed.preset.raw,true);
  await load(3,'base','b',{mode:'append'});
  await load(4,'negative','n');
  const card={name:'own',enabled:false,prompt:'own',undesired:'shoes'};
  await change(5,{type:'insert',index:0,card});
  await load(6,'character','c',{index:0,mode:'append'});
  const parts=(await read()).preset.prompt_parts;
  assert.equal(parts.base,'from full\nday');assert.equal(parts.undesired,'rain');
  assert.equal(parts.characters[0].name,'own');
  assert.equal(parts.characters[0].prompt,'own\nhat');
  assert.equal(parts.characters[0].undesired,'shoes\nscarf');
  await load(7,'character','c',{index:0,mode:'replace'});
  assert.equal((await read()).preset.prompt_parts.characters[0].prompt,'hat');
  await assert.rejects(load(8,'character','c',{index:1}));
});

test('74 history seed, settings, transformed image and work restore independent fields',async t=>{
  const {run,change,history}=await fixture(t);
  const snapshot=createDefaultPreset({params:{model:full,seed:100,steps:21}});
  snapshot.prompt_parts.base='rendered';
  history.set('h',{generation:{model:full,seed:77,steps:19,raw:true},internal_preset:snapshot});
  const load=(revision,part,id='h')=>run('load_history_draft',{revision,id,part});
  await change(0,text('keep'));
  const seed=await load(1,'seed');
  assert.equal(seed.preset.params.seed,77);
  assert.equal(seed.preset.prompt_parts.base,'keep');
  const settings=await load(2,'settings');
  assert.equal(settings.preset.params.steps,19);assert.equal(settings.preset.raw,true);
  assert.equal(settings.preset.prompt_parts.base,'keep');
  history.set('op',{image_operation:{},internal_preset:snapshot,generation:{seed:56}});
  const work=await load(3,'work','op');
  assert.equal(work.preset.params.steps,21);assert.equal(work.preset.params.seed,56);
  assert.equal(work.preset.prompt_parts.base,'rendered');
  assert.equal(work.preset.metadata.id,null);
  assert.equal(work.preset.sources.imported_raw_payload,null);
  history.set('bad',{generation:{}});
  await assert.rejects(load(4,'seed','bad'));await assert.rejects(load(4,'work','bad'));
});

async function png(ctx) {
  const image=await sharp({create:{width:16,height:16,channels:4,background:'#654321ff'}}).png().toBuffer();
  const payload=Buffer.from('tEXtComment\0'+JSON.stringify({model:full,input:'from png',parameters:{seed:12}}));
  const len=Buffer.alloc(4),crc=Buffer.alloc(4);
  len.writeUInt32BE(payload.length-4);crc.writeUInt32BE(crc32(payload));
  const bytes=Buffer.concat([image.subarray(0,33),len,payload,crc,image.subarray(33)]);
  const item=await ctx.call('workspace_export',{data:bytes.toString('base64')});
  return {item,bytes};
}

test('75 selected JSON and PNG fields, discarded sources, actor isolation and exclusive inputs',async t=>{
  const {ctx,run,read,change}=await fixture(t);
  const metadata=JSON.stringify({model:curated,input:'from json',parameters:{seed:10,negative_prompt:'nothing'}});
  const apply=(revision,input,opts=fields)=>run('import_draft',{revision,apply:opts,...input});
  await change(0,text('preserve',{field:'negative'}),{type:'insert',index:0,card:{}});
  const imported=await apply(1,{metadata});
  assert.equal(imported.preset.prompt_parts.base,'from json');assert.equal(imported.preset.params.model,full);
  assert.equal(imported.preset.prompt_parts.undesired,'preserve');
  assert.equal(imported.preset.prompt_parts.characters.length,1);
  assert.deepEqual(imported.preset.sources,{imported_image_metadata:null,imported_raw_payload:null});
  assert.ok(Array.isArray(imported.warnings));
  const {item}=await png(ctx);
  await assert.rejects(apply(2,{asset:item.name,metadata}));
  await assert.rejects(apply(2,{}));await assert.rejects(apply(2,{asset:'../x.png'}));
  await assert.rejects(apply(2,{asset:'bad.webp'}));await assert.rejects(apply(2,{metadata:'{'}));
  const other={...ctx,actor:'different'};
  const imageList=await imageAction('list_workspace_images',{},other);assert.equal(imageList.total,0);
  const bare=await sharp({create:{width:16,height:16,channels:4,background:'#123456ff'}}).png().toBuffer();
  const blank=await ctx.call('workspace_export',{data:bare.toString('base64')});
  await assert.rejects(apply(2,{asset:blank.name}),{type:'invalid_record'});
  const picture=await apply(2,{asset:item.name});
  assert.equal(picture.preset.prompt_parts.base,'from png');
  await apply(3,{metadata},{applyBasePrompt:false,applyParams:true,applyCharacters:true,applyUndesired:true});
  const end=(await read()).preset;
  assert.equal(end.prompt_parts.base,'from png');
  assert.equal(end.params.model,curated);assert.equal(end.params.seed,10);
  assert.notEqual(end.prompt_parts.undesired,'preserve');
});

const ticket=({request_id,review_sha256})=>({request_id,review_sha256});
async function integrated(t) {
  const f=await fixture(t);
  let approved=true,time=10;
  const approvals=[];
  const execute=createEngine({version:APP_VERSION,appInstance:randomUUID(),rootDir:f.rootDir,
    api:f.api,generationStore:f.generationStore,now:()=>time,
    approve:async event=>{approvals.push(event.name);return {approved};}});
  const access={instance:randomUUID(),transport:'stdio',effects:['read','write','delete','online','prepare','paid']};
  const call=(name,args={},who=actor,grant=access)=>execute(who,name,args,grant);
  return {...f,call,approvals,access,execute,deny:()=>{approved=false;},expire:()=>{time+=300001;}};
}

test('73 real engine reviews have no writes, stable summaries, immutable thumbnails and single approval',async t=>{
  const {ctx,call,writes,approvals,store,access}=await integrated(t);
  const {item}=await png(ctx);
  const input={revision:0,name:'card',category:'group',thumbnail:item.name};
  const before=await call('workspace_get');
  const first=await call('review_save_draft',input);
  assert.equal(first.executable,true);assert.equal(first.review.thumbnail_sha256,item.sha256);
  assert.deepEqual((await call('review_save_draft',input)).review,first.review);
  assert.deepEqual(await call('workspace_get'),before);
  assert.equal(writes.length,0);assert.equal(approvals.length,0);
  await assert.rejects(call('execute_save_draft',ticket(first),'another'));
  await assert.rejects(call('execute_save_draft',ticket(first),actor,{...access,instance:randomUUID()}));
  await assert.rejects(call('execute_save_draft',{...ticket(first),review_sha256:'0'.repeat(64)}));
  const saved=await call('execute_save_draft',ticket(first));
  const id=saved.result.id;
  assert.equal(saved.committed,true);
  assert.equal(approvals.length,1);assert.equal(writes.length,1);
  await assert.rejects(call('execute_save_draft',ticket(first)),{type:'already_consumed'});
  const card=await store.getPreset(id);
  assert.equal(card.metadata.category,'group');assert.equal(card.metadata.name,'card');
  assert.equal(card.metadata.prompt_only,true);assert.equal(card.params,undefined);
  assert.ok(card.metadata.thumbnail_path);
  const loaded=(await call('load_draft',{revision:0,id,kind:'full'})).result;
  assert.equal(loaded.preset.metadata.id,id);
  await assert.rejects(call('review_save_draft',{revision:1,name:'card',replace_id:'wrong'}));
  const clone=await call('review_save_draft',{revision:1,name:'copy'});
  assert.equal(clone.review.thumbnail_sha256,item.sha256);
  const newId=(await call('execute_save_draft',ticket(clone))).result.id;
  assert.notEqual(newId,id);assert.ok((await store.getPreset(newId)).metadata.thumbnail_path);
  const update=await call('review_save_draft',{revision:1,replace_id:id,name:'new name'});
  assert.equal(update.review.operation,'update');
  await call('execute_save_draft',ticket(update));
  const changed=await store.getPreset(id);
  assert.equal(changed.metadata.name,'new name');
  assert.equal(changed.metadata.thumbnail_path,card.metadata.thumbnail_path);
  assert.equal(approvals.length,3);
});

test('73 denied, expired, stale revision, replaced file and review-only paths have no writes',async t=>{
  const {ctx,call,writes,approvals,access,deny,expire,rootDir}=await integrated(t);
  const input={revision:0,name:'candidate'};
  const preview=await call('review_save_draft',input,actor,{...access,effects:['read']});
  assert.equal(preview.executable,false);
  assert.equal(preview.request_id,undefined);
  const stale=await call('review_save_draft',input);
  await call('workspace_edit',{base:'new'});
  await assert.rejects(call('execute_save_draft',ticket(stale)));
  await call('read_draft');
  const revision=(await call('read_draft')).result.revision;
  const {item}=await png(ctx);
  const file=await call('review_save_draft',{...input,revision,thumbnail:item.name});
  const target=join(rootDir,'media-'+createHash('sha256').update(actor).digest('hex'),item.name);
  await writeFile(target,await sharp({create:{width:32,height:16,channels:3,background:'red'}}).png().toBuffer());
  await assert.rejects(call('execute_save_draft',ticket(file)));
  const pending=await call('review_save_draft',{...input,revision});
  expire();await assert.rejects(call('execute_save_draft',ticket(pending)));
  assert.equal(approvals.length,0);
  const rejected=await call('review_save_draft',{...input,revision});
  deny();await assert.rejects(call('execute_save_draft',ticket(rejected)),{type:'approval_denied'});
  await assert.rejects(call('execute_save_draft',ticket(rejected)),{type:'already_consumed'});
  assert.equal(approvals.length,1);assert.equal(writes.length,0);
});

test('67–76/79 SDK nested fields and mixed native/studio revision handling',async t=>{
  const {exerciseStudio}=await import('./parity-help-sdk.mjs');
  await exerciseStudio(await fixture(t),actor,png,text);
});
