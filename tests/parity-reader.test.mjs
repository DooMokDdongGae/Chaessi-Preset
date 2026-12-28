import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tmpdir } from 'node:os';
import { link, mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { AjvJsonSchemaValidator } from '@modelcontextprotocol/sdk/validation/ajv';
import { operations } from '../src/studio/reader.studio.js';
import { createWildcardStore } from '../src/services/wildcard-store.js';
import { createCameraInputStore } from '../src/services/camera-input-service.js';
import { createPresetStore } from '../src/services/preset-store.js';
import { createDefaultPreset } from '../src/state/preset-schema.js';
import { libraryAction } from '../src/automation/library.js';
import { createWorkspace, edit } from '../src/automation/editor.js';

const schemas = JSON.parse(await readFile(new URL('../src/studio/inputs.json',import.meta.url)));
const byName = Object.fromEntries(operations.map(op=>[op.name,op]));
const validator = new AjvJsonSchemaValidator();
const valid = (name,args)=>validator.getValidator(schemas[name])(args).valid;
const enter = async (t) => {
  const rootDir = await mkdtemp(path.join(tmpdir(),'studio-wildcard-camera-'));
  t.after(()=>rm(rootDir,{recursive:true,force:true}));
  const wc = createWildcardStore({rootDir});
  const camera = createCameraInputStore(rootDir);
  const presets = createPresetStore({rootDir});
  const ws = createWorkspace();
  const ctx = {rootDir,ws,
    async api(method,route,data) {
      if (route==='/api/camera-input/work' && method==='POST') return {work:await camera.save(data)};
      if (route==='/api/camera-input/work' && method==='GET') return {items:await camera.list()};
      if (route.startsWith('/api/camera-input/work/') && method==='GET') return {work:await camera.get(route.split('/').at(-1))};
      if (route==='/api/wildcards' && method==='POST') {
        if (data.id) assert.equal(data.updated_at,(await wc.get(data.id)).updated_at);
        return {wildcard:await wc.save(data)};
      }
      if (route.endsWith('/reset') && method==='POST') return {wildcard:await wc.resetSequence(route.split('/').at(-2))};
      if (route.startsWith('/api/wildcards/') && method==='DELETE') return {result:await wc.delete(route.split('/').at(-1))};
      assert.fail('Unexpected route '+route);
    },
    call(name,args) {
      return name==='camera_get' ? edit(name,args,ctx) : libraryAction(name,args,ctx);
    },
  };
  async function reviewed(name,args) {
    const op = byName[name];
    assert(valid('review_'+name,args));
    const before=structuredClone(ws);
    const review = await op.review(args,ctx);
    assert.deepEqual(review,await op.review(args,ctx));
    assert.deepEqual(before,ws);
    return {review,save:()=>op.execute(args,ctx,review)};
  }
  return {rootDir,ctx,wc,camera,presets,reviewed,run:(name,args={})=>byName[name].run(args,ctx)};
};

test('21–31 cover exactly the original sixteen calls and typed arguments',async()=>{
  const original=JSON.parse(await readFile(new URL('./next-contract-baseline.json',import.meta.url)));
  const expected=original.operations.filter(o=>o.id>=21&&o.id<=31).flatMap(o=>o.calls);
  assert.equal(expected.length,16);
  assert.deepEqual(operations.flatMap(o=>o.run?[o.name]:['review_'+o.name,'execute_'+o.name]),expected);
  for (const name of expected.filter(n=>n.startsWith('execute_'))) {
    const pair = {request_id:'ce4b7264-b671-4183-8e10-b232e648935e',review_sha256:'a'.repeat(64)};
    assert(valid(name,pair));
    for (const invalid of [{},{...pair,request_id:'bad'},{...pair,review_sha256:'bad'},{...pair,id:'different'}])
      assert(!valid(name,invalid));
  }
  assert(!valid('list_wildcards',{limit:101}));
  assert(!valid('get_wildcard',{id:'../x'}));
  assert(!valid('preview_wildcards',{text:'\0'}));
  assert(!valid('review_update_wildcard',{id:'test',key:'other'}));
  assert(!valid('review_create_wildcard',{key:'sky',entries:['x\ny']}));
  for (const camera of [{yaw:181},{weights:{pan:11}},{overrides:{unknown:'test'}},{height:'other'}])
    assert(!valid('preview_camera',{preset_id:'test',camera}));
  assert(!valid('preview_camera',{preset_id:'test',camera:{},params:{height:65}}));
});

test('21–27 normalize, search and page without consuming sequence, then reset, update and delete',async t=>{
  const {rootDir,ctx,wc,run,reviewed}=await enter(t);
  assert.equal((await run('list_wildcards')).total,0);
  const create = await reviewed('create_wildcard',{key:'cloud',name:' Sky ',entries:[' rain ','sun','sun','fog']});
  assert.equal(create.review.count,3);
  assert.equal(create.review.selection_mode,'sequential');
  assert.deepEqual(await readdir(rootDir),[]);
  const {id,definition_sha256} = await create.save();
  assert.equal((await wc.get(id)).sequence.definition_hash,definition_sha256);
  await assert.rejects(create.save(),{type:'wildcard_key_exists'});
  const other = await reviewed('create_wildcard',{key:'flower',entries:['rose'],selection_mode:'random'});
  await other.save();
  const first = await run('list_wildcards',{limit:1});
  assert.equal(first.next_offset,1);
  assert.equal((await run('list_wildcards',{query:'SKY'})).items[0].key,'cloud');
  const last = await run('list_wildcards',{offset:1,limit:1,expected_snapshot:first.snapshot});
  assert.equal(last.items[0].selection_mode,'random');
  assert(!Object.hasOwn(last.items[0],'sequence'));
  await assert.rejects(byName.reset_wildcard_sequence.review({id:last.items[0].id},ctx));
  const one = await run('get_wildcard',{id,limit:1});
  assert.deepEqual(one.items,['rain']);
  assert.deepEqual((await run('get_wildcard',{id,offset:1,limit:2,expected_snapshot:one.snapshot})).items,['sun','fog']);
  const preview = await run('preview_wildcards',{text:'||x|x|| __cloud__ __cloud__ __flower__'});
  assert.deepEqual(preview,{text:'x rain rain rose',sequential:[{id,key:'cloud',index:0}],consumed:false});
  assert.deepEqual(await run('get_wildcard',{id,limit:1}),one);
  await assert.rejects(run('preview_wildcards',{text:'__missing__'}),{type:'wildcard_missing'});
  const reset = await reviewed('reset_wildcard_sequence',{id});
  assert.equal(reset.review.next_index,0);
  assert.deepEqual(await reset.save(),{id,next_index:0,revision:1});
  await assert.rejects(run('list_wildcards',{expected_snapshot:first.snapshot}),{type:'snapshot_changed'});
  await assert.rejects(run('get_wildcard',{id,expected_snapshot:one.snapshot}),{type:'snapshot_changed'});
  const stale = await reviewed('update_wildcard',{id,name:'changed'});
  const update = await reviewed('update_wildcard',{id,entries:['fog','rain'],name:'New sky',selection_mode:'random'});
  assert.equal(update.review.previous_count,3);
  await update.save();
  await assert.rejects(stale.save(),{type:'snapshot_changed'});
  assert.equal((await wc.get(id)).key,'cloud');
  const resume = await reviewed('update_wildcard',{id,selection_mode:'sequential'});
  await resume.save();
  assert.equal((await run('get_wildcard',{id})).sequence.next_index,1);
  assert.equal((await run('preview_wildcards',{text:'__cloud__'})).text,'rain');
  await assert.rejects(byName.update_wildcard.review({id},ctx));
  await assert.rejects(byName.create_wildcard.review({key:'bad',entries:['__cloud__']},ctx),{type:'nested_wildcard'});
  const deletion = await reviewed('delete_wildcard',{id});
  assert.equal(deletion.review.files,1);
  const extra = path.join(rootDir,'data','wildcards',id,'unexpected.txt');
  await writeFile(extra,'preserve');
  await assert.rejects(deletion.save(),{type:'unexpected_file'});
  assert.equal(await readFile(extra,'utf8'),'preserve');
  await rm(extra);
  assert.deepEqual(await (await reviewed('delete_wildcard',{id})).save(),{id,deleted:true});
  assert.equal((await run('list_wildcards')).total,1);
});

test('read-only snapshot refuses pending recovery, corrupt rows, hard links and invalid paths',async t=>{
  const {rootDir,run,wc,ctx}=await enter(t);
  const {id}=await wc.save({key:'sample',entries:['a','b'],selection_mode:'sequential'});
  const dir=path.join(rootDir,'data','wildcard-sequence');
  await mkdir(dir,{recursive:true});
  const file=path.join(dir,'state.json');
  const state={schema:'chaessi-wildcard-sequence/v1',pending:null,cursors:{[id]:{entries:['gone','b','a'],next_index:0,revision:3}}};
  await writeFile(file,JSON.stringify(state));
  assert.equal((await run('get_wildcard',{id})).sequence.next_index,1);
  await writeFile(file,JSON.stringify({...state,pending:{}}));
  await assert.rejects(run('list_wildcards'),{type:'wildcard_sequence_busy'});
  assert.deepEqual(JSON.parse(await readFile(file,'utf8')).pending,{});
  state.cursors[id].next_index=3;
  await writeFile(file,JSON.stringify(state));
  await assert.rejects(run('list_wildcards'),{type:'invalid_record'});
  await rm(file);
  const wcFile=path.join(rootDir,'data','wildcards',id,'wildcard.json');
  const data=JSON.parse(await readFile(wcFile,'utf8'));
  delete data.selection_mode;
  await writeFile(wcFile,JSON.stringify({...data,future:1}));
  assert.equal((await run('get_wildcard',{id})).selection_mode,'random');
  await assert.rejects(byName.update_wildcard.review({id,name:'edit'},ctx),{type:'invalid_record'});
  await writeFile(wcFile,JSON.stringify({...data,entries:['a','a']}));
  await assert.rejects(run('list_wildcards'),{type:'invalid_record'});
  await link(wcFile,path.join(rootDir,'second.json'));
  await assert.rejects(run('list_wildcards'),{type:'invalid_path'});
  await assert.rejects(run('get_camera_work',{id:'../x'}),{type:'invalid_id'});
});

test('28–31 camera draft is detached, uses V5 overrides and saves active cards without expanding references',async t=>{
  const {rootDir,ctx,run,presets,reviewed,camera}=await enter(t);
  assert.equal((await run('list_camera_works')).total,0);
  assert.deepEqual(await readdir(rootDir),[]);
  const preset = createDefaultPreset({metadata:{name:'portrait'},params:{seed:88},prompt_parts:{
    base:'from behind, __literal__',undesired:'fog',characters:[{name:'A',prompt:'from above',centers:[{x:.3,y:.7}],position_mode:'custom'}]}});
  const saved=await presets.savePreset(preset);
  const preset_id=saved.metadata.id;
  const cameraInput={enabled:true,yaw:45,elevation:20,shot:'wide shot',height:'eye-level',pan:-25,tilt:-21,roll:16,
    excludeBaseTags:true,weights:{shot:1.5,direction:2,elevation:1.1,height:.5,pan:1.1,tilt:1.5,roll:.25},
    overrides:{shot:'wide shot',direction:'from side',elevation:'from above',height:'eye-level',pan:'left',tilt:'up',roll:'dutch angle'}};
  const params={model:'nai-diffusion-5-full',raw:true,effort:'high',width:832,height:1216,steps:25,scale:6,cfg_rescale:.1,
    sampler:'k_euler',seed:77,extra_noise_seed:null,noise_schedule:'karras',ucPreset:3,qualityPreset:'light',
    transparentBackground:true,dataset:'furry',n_samples:1};
  const args={preset_id,camera:cameraInput,params};
  assert(valid('preview_camera',args));
  const before=structuredClone(ctx.ws);
  const preview=await run('preview_camera',args);
  assert.equal(preview.needs_review,true);
  assert.equal(preview.excluded[0].tag,'from behind');
  assert.match(preview.block,/2::from side::/);
  assert.deepEqual(preview.camera.weights,cameraInput.weights);
  assert.deepEqual(preview.camera.overrides,cameraInput.overrides);
  assert.equal((await run('preview_camera',{preset_id,camera:{enabled:false}})).block,'');
  const save=await reviewed('save_camera_work',{...args,name:' View '});
  assert.equal((await run('list_camera_works')).total,0);
  assert.equal(save.review.needs_review,true);
  const {id}=await save.save();
  const work=await camera.get(id);
  const {raw,...expected}=params;
  assert.equal(work.preset.raw,raw);
  for(const [key,value] of Object.entries(expected)) assert.equal(work.preset.params[key],value,key);
  assert.deepEqual(work.preset.prompt_parts,preset.prompt_parts);
  const source=await run('get_camera_work',{id});
  assert.equal(source.name,'View');
  assert.equal(source.preset.kind,'full');
  assert.deepEqual(source.preset.prompt_parts,preset.prompt_parts);
  assert(!source.preset.params && !source.preset.sources);
  const page=await run('list_camera_works',{limit:1});
  const second=await reviewed('save_camera_work',{name:'Two',preset_id,camera:{},params:{model:'nai-diffusion-5-curated'}});
  const two=await second.save();
  assert.equal((await camera.get(two.id)).preset.params.model,'nai-diffusion-5-curated');
  await assert.rejects(run('list_camera_works',{expected_snapshot:page.snapshot}),{type:'snapshot_changed'});
  const both=await run('list_camera_works',{limit:1});
  assert.equal((await run('list_camera_works',{limit:1,offset:1,expected_snapshot:both.snapshot})).items.length,1);
  for(const invalid of [{effort:'medium'},{model:'nai-diffusion-5-curated',effort:'high'},{width:49152,height:128}])
    await assert.rejects(run('preview_camera',{...args,params:invalid}));
  await assert.rejects(run('preview_camera',{...args,camera:{overrides:{shot:'__bad__'}}}));
  assert.deepEqual(await presets.getPreset(preset_id),saved);
  const stale=await reviewed('save_camera_work',{name:'test',...args});
  const file=path.join(rootDir,'data','presets',preset_id,'preset.json');
  await writeFile(file,await readFile(file,'utf8')+'\n');
  await assert.rejects(stale.save(),{type:'snapshot_changed'});
  assert.deepEqual(ctx.ws,before);
});

test('legacy prompt-only cards preserve classification and Medium settings without inventing timestamps',async t=>{
  const {rootDir,run,reviewed,camera}=await enter(t);
  const preset_id='prompt_legacy';
  const dir=path.join(rootDir,'data','presets',preset_id);
  await mkdir(dir,{recursive:true});
  const card={metadata:{id:preset_id,name:'Night',schema:'chaessi-prompt/v1',category:'Light',subCategory:'Blue'},
    prompt_parts:{base:'night',undesired:'',characters:[]}};
  const file=path.join(dir,'preset.json');
  await writeFile(file,JSON.stringify(card));
  const args={name:'밤',preset_id,params:{effort:'medium',seed:null,extra_noise_seed:0},camera:{yaw:90}};
  const {id}=await (await reviewed('save_camera_work',args)).save();
  const current=await camera.get(id);
  assert.equal(current.preset.params.effort,'medium');
  assert.equal(current.preset.params.extra_noise_seed,0);
  assert.equal(current.preset.metadata.created_at,undefined);
  assert.equal(current.preset.metadata.updated_at,undefined);
  const got=await run('get_camera_work',{id});
  assert.equal(got.preset.category,'Light');
  assert.equal(got.preset.subCategory,'Blue');
  assert.deepEqual(got.preset.prompt_parts,card.prompt_parts);
  assert.deepEqual(JSON.parse(await readFile(file,'utf8')),card);
  card.prompt_parts.characters=[{id:'a',name:'A',enabled:true,prompt:'x',undesired:'',centers:[{x:2,y:0}]}];
  await writeFile(file,JSON.stringify(card));
  await assert.rejects(run('preview_camera',args),{type:'invalid_preset'});
});
