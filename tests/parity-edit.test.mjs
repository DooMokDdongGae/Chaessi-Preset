import test from 'node:test';
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { operations } from '../src/studio/edit.studio.js';
import { createDefaultPreset } from '../src/state/preset-schema.js';
import { NOVELAI_V5_CURATED_MODEL as curated, NOVELAI_V5_FULL_MODEL as full } from '../src/state/model-profiles.js';
import { SORT_MODES } from '../src/state/preset-sorting.js';

const ops = Object.fromEntries(operations.map(op => [op.name, op]));
const centers = [{x:0,y:1},{x:.42,y:.75}];
const caret = (value,start,end=start,direction='none') => ({value,start,end,direction});
const json = async file => JSON.parse(await readFile(file,'utf8'));

async function fixture(t) {
  const rootDir = await mkdtemp(path.join(tmpdir(),'parity-edit-'));
  const data = path.join(rootDir,'data');
  const server = fork(new URL('../server.mjs', import.meta.url), [], {
    execArgv:[], silent:true, windowsHide:true,
    env:{SystemRoot:process.env.SystemRoot || '', PORT:'0', TEMP:rootDir, TMP:rootDir, USERPROFILE:rootDir,
      APPDATA:rootDir, LOCALAPPDATA:rootDir, CHAESSI_USER_DATA_DIR:rootDir,
      CHAESSI_PRIVATE_TEST_PROFILE:rootDir, CHAESSI_ELECTRON_SERVER:'1'},
  });
  t.after(async () => {
    if (server.exitCode === null && !server.signalCode) {
      const exit = once(server,'exit');
      server.kill();
      await exit;
    }
    await rm(rootDir,{recursive:true,force:true});
  });
  const [ready] = await once(server,'message',{signal:AbortSignal.timeout(60000)});
  assert.equal(ready.channel,'server-ready');
  const {port} = await json(path.join(rootDir,'automation-public-endpoint.json'));
  const origin = 'http://127.0.0.1:' + port;
  async function call(name,args = {}) {
    const response = await fetch(origin+'/api/actions',{method:'POST',headers:{origin,
      'content-type':'application/json','sec-fetch-site':'same-origin','x-chaessi-action':'1'},
      body:JSON.stringify({name,args})});
    const body = await response.json();
    assert.equal(response.ok,true,name+' '+JSON.stringify(body.error));
    return body.result;
  }
  const ctx = {call,rootDir};
  const run = (name,args = {}) => ops[name].run(args,ctx);
  const review = (name,args) => ops[name].review(args,ctx);
  const execute = (name,args,prior) => ops[name].execute(args,ctx,prior);
  async function save(name,args) {
    const before = await review(name,args);
    assert.deepEqual(await review(name,args),before);
    return execute(name,args,before);
  }
  const create = async (kind,name,data) => (await save('create_preset',{kind,name,data})).id;
  const get = (kind,id) => run('get_preset',{kind,id});
  return {server,rootDir,data,call,run,review,execute,save,create,get};
}

test('4–8 · category totals, corrupt records, filters, localized paging and drift', async t => {
  const {run,review,save,create,get,data} = await fixture(t);
  const category = 'Team', subcategory = 'Blue';
  const tree = () => readdir(data,{recursive:true}).catch(e => {if(e.code==='ENOENT') return []; throw e;});
  const before = await tree();
  await review('add_category',{name:category});
  await review('create_preset',{kind:'character',name:'First',data:{}});
  assert.deepEqual(await tree(),before);
  assert.deepEqual(await save('add_category',{name:' Team '}),{category,subcategory:null,saved:true});
  await assert.rejects(review('add_category',{name:'team'}),{type:'category_exists'});
  await assert.rejects(review('add_subcategory',{category:'unknown',name:'X'}),{type:'category_not_found'});
  await save('add_subcategory',{category,name:subcategory});
  await assert.rejects(review('add_subcategory',{category,name:'blue'}),{type:'category_exists'});
  const id = await create('character','Card 2',{category,subcategory,enabled:false,centers,prompt:'  1.3::red:: ',undesired:'UC'});
  await create('character','Card 10',{category,subcategory:'Red'});
  await create('character','Else',{category:'Other',subcategory,prompt:'Card'});
  const character = await get('character',id);
  assert.deepEqual(character.centers,centers);
  assert.equal(character.enabled,false);
  assert.equal(character.subcategory,subcategory);
  assert.equal(character.prompt,'  1.3::red:: ');
  assert.equal('thumbnail_path' in character,false);
  const broken = path.join(data,'character-presets','broken');
  await mkdir(broken);
  await writeFile(path.join(broken,'character-preset.json'),'{');
  const counts = await run('list_categories',{locale:'ja'});
  assert.equal(counts.skipped_count,1);
  assert.equal(counts.config_warning,false);
  const group = counts.items.find(c => c.name === category);
  assert.equal(group.preset_count,2);
  assert.deepEqual(group.subcategories,[{name:'Blue',preset_count:1},{name:'Red',preset_count:1}]);
  const options = {query:'caRD',locale:'en',filters:[{category,subcategory},{subcategory:'Red'}],limit:1};
  const first = await run('list_presets',options);
  assert.equal(first.total,2);
  assert.equal(first.items[0].id,id);
  assert.equal(first.next_offset,1);
  const second = {...options,offset:1,expected_snapshot:first.snapshot};
  assert.equal((await run('list_presets',second)).items[0].ordinal,2);
  for (const sort of SORT_MODES) assert.equal((await run('list_presets',{sort})).sort,sort);
  await save('update_preset',{kind:'character',id,patch:{category:'Other',prompt:'new'}});
  assert.equal((await get('character',id)).subcategory,'');
  await assert.rejects(run('list_presets',second),{type:'snapshot_changed'});
  const config = path.join(data,'character-preset-categories','categories.json');
  const prior = await json(config);
  prior.categories[0].subcategories.push(123);
  await writeFile(config,JSON.stringify(prior));
  await assert.rejects(review('add_category',{name:'No overwrite'}),{type:'invalid_record'});
  await writeFile(config,'{');
  assert.equal((await run('list_categories')).config_warning,true);
  await assert.rejects(review('add_category',{name:'Other'}),{type:'category_config_corrupt'});
});

test('9–11 · section options, guarded updates, settings round trip and approved file scope', async t => {
  const {run,get,create,review,execute,save,data,call} = await fixture(t);
  const params = {model:full,raw:true,width:832,height:1216,steps:20,scale:4.5,cfg_rescale:.2,
    sampler:'k_euler',seed:0,extra_noise_seed:4294967295,noise_schedule:'karras',ucPreset:2,effort:'medium',
    qualityPreset:'light',transparentBackground:true,dataset:'furry',n_samples:1};
  const id = await create('settings','Settings',{params});
  const settings = await get('settings',id);
  for (const [key,value] of Object.entries(params)) assert.equal(settings.params[key],value,key);
  await assert.rejects(review('update_preset',{kind:'settings',id,patch:{params:{width:129}}}));
  await assert.rejects(review('create_preset',{kind:'settings',name:'X',data:{params:{model:curated,effort:'high'}}}));
  await save('update_preset',{kind:'settings',id,patch:{name:'Changed',params:{model:curated,seed:null,raw:false}}});
  const next = (await get('settings',id)).params;
  assert.equal(next.raw,false);
  assert.equal(next.model,curated);
  assert.equal(next.seed,null);
  assert.equal('effort' in next,false);
  assert.equal(next.extra_noise_seed,4294967295);
  await assert.rejects(review('create_preset',{kind:'base',name:'X',data:{}}));
  await assert.rejects(review('update_preset',{kind:'settings',id,patch:{base:'no'}}));
  await assert.rejects(run('get_preset',{kind:'base',id:'CON'}),{type:'invalid_id'});
  for (const [kind,key] of [['base','prompt'],['negative','undesired']]) {
    const id = await create(kind,'Text',{[key]:' x\r\n '});
    assert.equal((await get(kind,id))[key],' x\r\n ');
    const pending = {kind,id,patch:{[key]:' second '}};
    const prior = await review('update_preset',pending);
    await save('update_preset',{kind,id,patch:{name:'New name'}});
    await assert.rejects(execute('update_preset',pending,prior),{type:'snapshot_changed'});
    await save('update_preset',pending);
    assert.equal((await get(kind,id))[key],' second ');
    assert.equal((await save('update_preset',pending)).unchanged,true);
    assert.deepEqual(await save('delete_preset',{kind,id}),{id,deleted:true});
  }
  const char = await create('character','Pair',{enabled:false,centers});
  const current = (await call('library_get',{kind:'character',id:char})).preset;
  const saved = (await call('library_update',{kind:'character',id:char,updated_at:current.updated_at,
    data:{name:'ordinary UI save',prompt:'ok'},from_workspace:false})).preset;
  assert.equal(saved.enabled,false);
  assert.deepEqual(saved.centers,centers);
  const file = path.join(data,'character-presets',char,'character-preset.json');
  await writeFile(file,JSON.stringify({...saved,future:true}));
  await assert.rejects(review('update_preset',{kind:'character',id:char,patch:{name:'reject'}}),{type:'invalid_record'});
  const folder = path.join(data,'presets',await create('full','Test',{base:'a'}));
  const args = {kind:'full',id:path.basename(folder)};
  await save('update_preset',{...args,patch:{base:'b'}});
  await writeFile(path.join(folder,'thumbnail.png'),'synthetic preview');
  const prior = await review('delete_preset',args);
  assert.deepEqual([prior.files,prior.revisions,prior.thumbnails],[3,1,1]);
  await writeFile(path.join(folder,'thumbnail.png'),'changed');
  await assert.rejects(execute('delete_preset',args,prior),{type:'snapshot_changed'});
  const extra = path.join(folder,'other.txt');
  await writeFile(extra,'unowned');
  await assert.rejects(review('delete_preset',args),{type:'unexpected_file'});
  await rm(extra);
  await save('delete_preset',args);
  await assert.rejects(readdir(folder),{code:'ENOENT'});
});

test('12–14 · old cards, category-only revision, selected restore and current snapshot preservation', async t => {
  const {data,get,call,run,save,review,execute} = await fixture(t);
  const id = 'preset_original', folder = path.join(data,'presets',id);
  await mkdir(folder,{recursive:true});
  const thumbnail_path = 'data/presets/'+id+'/thumbnail.png';
  const metadata = {schema:'chaessi-prompt/v1',name:'Old',id,category:'A',subCategory:'Night',thumbnail_path,
    created_at:'2026-01-01T00:00:00Z',updated_at:'2026-01-02T00:00:00Z'};
  const old = {metadata,prompt_parts:{base:'  literal ',undesired:'N',characters:[]}};
  await writeFile(path.join(folder,'preset.json'),JSON.stringify(old));
  await writeFile(path.join(folder,'thumbnail.png'),'old preview');
  const first = await get('full',id);
  assert.equal(first.category,'A');
  assert.equal(first.subCategory,'Night');
  assert.equal('thumbnail_path' in first,false);
  const update = patch => save('update_preset',{id,kind:'full',patch});
  await update({category:'B',subcategory:'Day'});
  const updated = (await call('library_get',{kind:'preset',id})).preset;
  assert.equal(updated.metadata.prompt_only,true);
  assert.equal(updated.metadata.schema,'chaessi-preset/v3');
  assert.equal('params' in updated,false);
  const page = await run('list_preset_revisions',{id,offset:0,limit:1});
  assert.equal(page.total,1);
  const args = {id,revision_id:page.items[0].revision_id};
  assert.deepEqual(await run('get_preset_revision',args),first);
  await update({base:'changed',name:'New'});
  await assert.rejects(run('list_preset_revisions',{id,expected_snapshot:page.snapshot}),{type:'snapshot_changed'});
  const version = path.join(folder,'revisions',args.revision_id+'.json');
  const prior = await review('restore_preset_revision',args);
  await writeFile(version,JSON.stringify(old)+'\n');
  await assert.rejects(execute('restore_preset_revision',args,prior),{type:'snapshot_changed'});
  await save('restore_preset_revision',args);
  const restored = (await call('library_get',{kind:'preset',id})).preset;
  assert.equal(restored.metadata.name,'Old');
  assert.equal(restored.metadata.category,'A');
  assert.equal(restored.metadata.thumbnail_path,thumbnail_path);
  assert.deepEqual(restored.prompt_parts,old.prompt_parts);
  const initial = createDefaultPreset({params:{seed:137,steps:39},prompt_parts:{base:'Old snapshot'}});
  const complete = (await call('library_create',{kind:'preset',data:initial,from_workspace:false})).preset;
  const savedId = complete.metadata.id;
  await save('update_preset',{kind:'full',id:savedId,patch:{base:'edited'}});
  const after = (await call('library_get',{kind:'preset',id:savedId})).preset;
  assert.deepEqual(after.params,complete.params);
  assert.equal(after.prompt_parts.base,'edited');
  assert.equal('params' in await get('full',savedId),false);
});

test('15–17 · slot identity, UTF-16 caret direction, fallback, duplicate and stale source handling', async t => {
  const {get,create,save,review,execute,call} = await fixture(t);
  const initial = await call('workspace_get');
  const id = await create('full','Test',{base:'A🌷B',undesired:'UC',category:'Group',subcategory:'One',
    position_mode:'custom',characters:[{name:'One',enabled:false,centers},{name:'Two'}]});
  const read = async () => (await get('full',id)).prompt_parts;
  const edit = action => save('edit_character_slot',{id,action});
  await edit({type:'remove',character_id:'character_1'});
  await edit({type:'add',slot:{name:'Add',enabled:true,centers,prompt:'P',undesired:'N'}});
  const character_id = 'character_3';
  await edit({type:'move',character_id,to_index:0});
  await edit({type:'update',character_id,patch:{name:'Edited',enabled:false,prompt:'P1',undesired:'N1',centers}});
  let c = (await read()).characters[0];
  assert.deepEqual(c,{id:character_id,name:'Edited',enabled:false,prompt:'P1',undesired:'N1',position_mode:'custom',centers});
  await save('update_preset',{kind:'full',id,patch:{position_mode:'auto',undesired:'UC2'}});
  assert.ok((await read()).characters.every(c => c.position_mode === 'auto'));
  await assert.rejects(review('edit_character_slot',{id,action:{type:'move',character_id,to_index:2}}));
  await assert.rejects(review('edit_character_slot',{id,action:{type:'remove',character_id:'bad'}}),{type:'character_not_found'});
  const max = await create('full','Maximum',{characters:Array.from({length:32},() => ({}))});
  await assert.rejects(review('edit_character_slot',{id:max,action:{type:'add',slot:{}}}),{type:'character_limit'});
  const text = {id,field:'positive',mode:'insert',value:' 1.5::파랑:: '};
  const insert = selection => save('edit_prompt_text',{...text,selection});
  await insert(caret('A🌷B',1,3,'backward'));
  assert.equal((await read()).base,'A 1.5::파랑:: 🌷B');
  await assert.rejects(review('edit_prompt_text',{...text,selection:caret('A🌷B',2)}),{type:'snapshot_changed'});
  const reset = () => save('edit_prompt_text',{...text,mode:'replace',value:'A🌷B'});
  await reset();
  await insert(caret('A🌷B',1,3,'forward'));
  assert.equal((await read()).base,'A🌷 1.5::파랑:: B');
  for (const selection of [caret('A🌷B',2),caret('A🌷B',0,4),caret('A🌷B',8),undefined]) {
    await reset();
    assert.equal((await review('edit_prompt_text',{...text,selection})).fallback,true);
    await insert(selection);
    assert.equal((await read()).base,'A🌷B\n 1.5::파랑:: ');
  }
  assert.equal((await insert()).unchanged,true);
  const negative = {...text,field:'negative',character_id,mode:'replace',value:'a,\r\nb, c'};
  await save('edit_prompt_text',negative);
  assert.equal((await save('edit_prompt_text',{...negative,mode:'insert',value:'b,c'})).unchanged,true);
  const source_id = await create('character','Source',{prompt:'  SRC ',undesired:' U ',enabled:false,centers});
  const pair = {id,source_id,character_id,mode:'insert',active:'undesired',caret:caret(negative.value,1)};
  await save('apply_character_preset',pair);
  c = (await read()).characters[0];
  assert.equal(c.prompt,'P1\n  SRC ');
  assert.equal(c.undesired,'a U ,\r\nb, c');
  assert.equal(c.name,'Edited');
  await assert.rejects(review('apply_character_preset',pair),{type:'snapshot_changed'});
  const replace = {id,source_id,character_id,mode:'replace'};
  const prior = await review('apply_character_preset',replace);
  await save('update_preset',{kind:'character',id:source_id,patch:{name:'Updated',enabled:true,centers:[{x:.1,y:.8}]}});
  await assert.rejects(execute('apply_character_preset',replace,prior),{type:'snapshot_changed'});
  await save('apply_character_preset',replace);
  c = (await read()).characters[0];
  assert.deepEqual(c,{id:character_id,name:'Updated',enabled:true,centers:[{x:.1,y:.8}],position_mode:'auto',prompt:'  SRC ',undesired:' U '});
  await save('apply_character_preset',{id,source_id,mode:'replace'});
  assert.equal((await get('full',id)).name,'Updated');
  assert.equal((await read()).base,'  SRC ');
  assert.equal((await read()).undesired,' U ');
  assert.deepEqual(await call('workspace_get'),initial);
});

test('4–17 · SDK, 23 calls, synthetic one-time approval, no effects on review or stale execution', {timeout:120000}, async t => {
  const {server,rootDir} = await fixture(t);
  const decisions = [];
  let approve = true;
  server.on('message',m => {
    if (m.channel !== 'ai-approval') return;
    decisions.push(m.id);
    server.send({channel:'ai-approval-result',id:m.id,digest:m.digest,approved:approve});
  });
  const client = new Client({name:'integration',version:'1.0.0'});
  await client.connect(new StdioClientTransport({command:process.execPath,cwd:rootDir,
    args:[fileURLToPath(new URL('../mcp/server.mjs',import.meta.url)),'--actor','edit-fixture',
      '--read=presets','--review=presets','--execute=presets'],
    env:{SystemRoot:process.env.SystemRoot || '',TEMP:rootDir,TMP:rootDir,USERPROFILE:rootDir,APPDATA:rootDir,
      LOCALAPPDATA:rootDir, CHAESSI_PRIVATE_TEST_PROFILE:rootDir, CHAESSI_USER_DATA_DIR:rootDir}}));
  try {
    const seen = new Set();
    const observed = new Map();
    function observe(name,input) {
      const keys = observed.get(name) ?? new Set();
      function visit(value,path) {
        if (Array.isArray(value)) value.forEach(item => visit(item,path+'[]'));
        else if (value && typeof value === 'object') {
          for (const [key,child] of Object.entries(value)) {
            const label = path ? path+'.'+key : key;
            keys.add(label);
            visit(child,label);
          }
        }
      }
      visit(input,'');
      observed.set(name,keys);
    }
    const send = (name,args) => client.callTool({name,arguments:args});
    async function call(name,args = {}) {
      const reply = await send(name,args);
      assert.ok(!reply.isError,name+' '+reply.content[0].text);
      seen.add(name);
      observe(name,args);
      return reply.structuredContent;
    }
    async function read(name,args) {
      const response = await call(name,args);
      assert.match(response.snapshot_sha256,/^[a-f0-9]{64}$/);
      return response.result;
    }
    async function review(name,args) {
      const count = decisions.length;
      const {request_id,review_sha256,executable} = await call('review_'+name,args);
      assert.equal(executable,true);
      assert.equal(decisions.length,count);
      return {request_id,review_sha256};
    }
    async function save(name,args) {
      const count = decisions.length;
      const receipt = await review(name,args);
      const response = await call('execute_'+name,receipt);
      assert.equal(response.committed,true);
      assert.equal(decisions.length,count+1);
      assert.ok((await send('execute_'+name,receipt)).isError);
      assert.equal(decisions.length,count+1);
      return response.result;
    }
    const category = 'Studio', subcategory = 'Blue';
    const denied = await review('add_category',{name:category});
    approve = false;
    assert.ok((await send('execute_add_category',denied)).isError);
    approve = true;
    assert.ok(!(await read('list_categories',{locale:'ko'})).items.some(c => c.name === category));
    await save('add_category',{name:category});
    await save('add_subcategory',{category,name:subcategory});
    const {id:source_id} = await save('create_preset',{kind:'character',name:'Pair',
      data:{category,subcategory,prompt:'x',undesired:'z',centers,enabled:false}});
    assert.equal((await read('list_presets',{filters:[{category,subcategory}]})).items[0].id,source_id);
    assert.deepEqual((await read('get_preset',{id:source_id})).centers,centers);
    const kind = 'full';
    const {id} = await save('create_preset',{kind,name:'Page',data:{base:'A',category,subcategory,characters:[{name:'First'}]}});
    const pending = await review('update_preset',{id,kind,patch:{base:'stale'}});
    await save('update_preset',{id,kind,patch:{base:'B'}});
    assert.ok((await send('execute_update_preset',pending)).isError);
    const {revision_id} = (await read('list_preset_revisions',{id})).items[0];
    assert.equal((await read('get_preset_revision',{id,revision_id})).prompt_parts.base,'A');
    await save('restore_preset_revision',{id,revision_id});
    await save('edit_character_slot',{id,action:{type:'add',slot:{prompt:'😀',enabled:false,centers}}});
    const character_id = 'character_2';
    await save('edit_prompt_text',{id,character_id,field:'positive',mode:'insert',value:'👋',selection:caret('😀',2)});
    await save('apply_character_preset',{id,source_id,character_id,mode:'insert',active:'prompt',caret:caret('😀👋',0)});
    assert.equal((await read('get_preset',{kind,id})).prompt_parts.characters[1].prompt,'x😀👋');

    // Record a field only after a successful SDK response. Emit evidence at
    // the very end so a failed postcondition cannot produce a successful row.
    const create = async (kind,data) => (await save('create_preset',{kind,name:'SDK '+kind,data})).id;
    const get = (kind,id) => read('get_preset',{kind,id});
    const update = async (kind,id,patch) => {
      await save('update_preset',{kind,id,patch});
      return get(kind,id);
    };
    const args = {id,kind};
    const card = {name:'Hero',prompt:'A🌷B',undesired:'xx',enabled:false,centers};
    const fullData = {base:' base ',undesired:' U ',category,subcategory,position_mode:'custom',characters:[card]};
    const doc = await create('full',fullData);
    const readDoc = () => get('full',doc);
    const first = await readDoc();
    const slotId = first.prompt_parts.characters[0].id;
    assert.deepEqual(first.prompt_parts.characters[0],{id:slotId,...card,position_mode:'custom'});
    assert.deepEqual([first.category,first.subCategory,first.prompt_parts.base,first.prompt_parts.undesired],
      [category,subcategory,' base ',' U ']);
    const patch = {name:'Changed',category:'New',subcategory:'Sub',base:'1',undesired:'2',position_mode:'auto'};
    const edited = await update('full',doc,patch);
    assert.deepEqual([edited.name,edited.category,edited.subCategory,edited.prompt_parts.base,edited.prompt_parts.undesired,
      edited.prompt_parts.characters[0].position_mode],['Changed','New','Sub','1','2','auto']);
    for (const [type,key] of [['base','prompt'],['negative','undesired']]) {
      const section = await create(type,{[key]:' first '});
      assert.equal((await get(type,section))[key],' first ');
      assert.equal((await update(type,section,{name:'Second',[key]:' 2 '}))[key],' 2 ');
    }
    const params = {model:full,raw:true,width:832,height:1216,steps:27,scale:5.5,cfg_rescale:.2,
      sampler:'k_euler_ancestral',seed:0,extra_noise_seed:4294967295,noise_schedule:'karras',ucPreset:4,
      effort:'high',qualityPreset:'standard',transparentBackground:false,dataset:'anime',n_samples:1};
    const setting = await create('settings',{params});
    function compare(record,expected) {
      for (const [k,v] of Object.entries(expected)) assert.deepEqual(record[k],v,k);
    }
    compare((await get('settings',setting)).params,params);
    const changeParams = {...params,width:1216,height:832,steps:14,raw:false,scale:7,cfg_rescale:1,
      sampler:'k_euler',seed:null,extra_noise_seed:null,ucPreset:0,effort:'medium',qualityPreset:'light',
      transparentBackground:true,dataset:'furry'};
    compare((await update('settings',setting,{params:changeParams})).params,changeParams);
    for (const sampler of ['k_dpmpp_2s_ancestral','k_dpmpp_2m_sde','k_dpmpp_2m','k_dpmpp_sde']) {
      compare((await update('settings',setting,{params:{sampler,qualityPreset:'none',effort:'high'}})).params,
        {sampler,qualityPreset:'none',effort:'high'});
    }
    const curatedId = await create('settings',{params:{model:curated}});
    assert.equal((await get('settings',curatedId)).params.model,curated);
    assert.equal((await update('settings',setting,{params:{model:curated}})).params.model,curated);
    const replacement = {name:'New source',prompt:'  R ',undesired:' Z ',enabled:true,centers:[{x:1,y:0}]};
    const charPatch = {...replacement,category:'Other',subcategory:'Orange'};
    compare(await update('character',source_id,charPatch),charPatch);
    const slotEdit = action => save('edit_character_slot',{id:doc,action});
    await slotEdit({type:'add',slot:card});
    const slots = async () => (await readDoc()).prompt_parts.characters;
    const added = (await slots())[1];
    compare(added,card);
    await slotEdit({type:'update',character_id:added.id,patch:replacement});
    compare((await slots())[1],replacement);
    await slotEdit({type:'move',character_id:added.id,to_index:0});
    assert.equal((await slots())[0].id,added.id);
    await slotEdit({type:'remove',character_id:added.id});
    assert.deepEqual((await slots()).map(c => c.id),[slotId]);
    const insert = {id:doc,character_id:slotId,mode:'insert',field:'negative',value:' U '};
    await save('edit_prompt_text',{...insert,selection:caret('xx',0,1,'backward')});
    assert.equal((await slots())[0].undesired,' U xx');
    await save('edit_prompt_text',{...insert,field:'positive',selection:caret('A🌷B',1,3,'forward')});
    assert.equal((await slots())[0].prompt,'A🌷 U B');
    await save('edit_prompt_text',{id:doc,mode:'replace',field:'negative',value:'Base UC'});
    assert.equal((await readDoc()).prompt_parts.undesired,'Base UC');
    const apply = {id:doc,source_id,mode:'insert'};
    await save('apply_character_preset',{...apply,active:'undesired',caret:caret('Base UC',0,4,'backward')});
    assert.equal((await readDoc()).prompt_parts.undesired,' Z Base UC');
    assert.equal((await readDoc()).prompt_parts.base,'1\n  R ');
    await save('apply_character_preset',{...apply,mode:'replace',character_id:slotId});
    compare((await slots())[0],{...replacement,id:slotId,position_mode:'auto'});
    await save('apply_character_preset',{...apply,mode:'replace'});
    const applied = await readDoc();
    assert.deepEqual([applied.name,applied.prompt_parts.base,applied.prompt_parts.undesired],
      [replacement.name,replacement.prompt,replacement.undesired]);
    for (const sort of SORT_MODES) {
      const listing = {kind:'full',query:'',filters:[],sort,locale:'ja',offset:0,limit:1};
      const firstPage = await read('list_presets',listing);
      const next = await read('list_presets',{...listing,expected_snapshot:firstPage.snapshot,offset:1});
      assert.equal(next.items[0].ordinal,2);
      assert.equal(next.sort,sort);
      assert.notEqual(next.items[0].id,firstPage.items[0].id);
    }
    const history = await read('list_preset_revisions',{id:doc,offset:0,limit:1});
    const page = await read('list_preset_revisions',{id:doc,offset:1,limit:1,expected_snapshot:history.snapshot});
    assert.notEqual(history.items[0].revision_id,page.items[0].revision_id);
    const count = decisions.length;
    for (const [name,input] of [
      ['create_preset',{kind:'settings',name:'Bad',data:{params:{model:curated,effort:'medium'}}}],
      ['create_preset',{kind:'full',name:'Bad',data:{params:{raw:true}}}],
      ['create_preset',{kind:'full',name:'Bad',data:{characters:[{name:'  '}]}}],
      ['update_preset',{...args,patch:{enabled:true}}],
      ['edit_character_slot',{id:doc,action:{type:'move',character_id:slotId,to_index:31}}],
      ['edit_prompt_text',{...insert,selection:caret('stale',0)}],
      ['apply_character_preset',{...apply,active:'prompt'}],
    ]) assert.ok((await send('review_'+name,input)).isError,name);
    assert.equal(decisions.length,count);
    await save('delete_preset',{id:doc,kind:'full'});
    await save('delete_preset',{id,kind});
    assert.equal((await read('list_presets',{kind})).total,0);
    assert.equal(seen.size,23);
    if (process.env.PARITY_EDIT_EVIDENCE === '1') {
      for (const [name,keys] of observed) t.diagnostic('EDIT-FIELDS '+JSON.stringify({name,
        fields:[...keys].sort(),evidence:'tests/parity-edit.test.mjs SDK 4–17, parity/EDIT/fields.log'}));
    }
  } finally { await client.close(); }
});
