import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync,fork} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import sharp from 'sharp';
import {isActor} from '../mcp/actor.mjs';
import {catalog} from '../src/automation/engine.js';
import {testConnection} from './ai-connect-fixture.mjs';

const root = fileURLToPath(new URL('../',import.meta.url));
const versionOf=async file=>JSON.parse(await readFile(new URL(file,import.meta.url))).version;
const appVersion=await versionOf('../package.json');
const mcpVersion=await versionOf('../mcp/package.json');
async function allTools(client) {
  const tools=[],seen=new Set();
  let cursor;
  do {
    assert.ok(!seen.has(cursor),'Repeated tools cursor');
    seen.add(cursor);
    const page=await client.listTools({cursor});
    tools.push(...page.tools);
    cursor=page.nextCursor;
  } while(cursor);
  return tools;
}
const script = process.env.CHAESSI_TEST_MCP_SCRIPT || path.join(root,'mcp','server.mjs');
async function fixture(t,{version=false}={}) {
  const sandbox = await mkdtemp(path.join(tmpdir(),'mcp402-'));
  const folder = path.join(sandbox,'profile');
  const env = {SystemRoot:process.env.SystemRoot,TEMP:folder,TMP:folder,CHAESSI_PRIVATE_TEST_PROFILE:folder};
  const child = fork(path.join(root,'server.mjs'),[],{
    cwd:root,windowsHide:true,silent:true,
    execArgv:['--import',new URL('./mock-401r.mjs',import.meta.url).href,
      ...(version ? ['--import',new URL('./mock-version402.mjs',import.meta.url).href] : [])],
    env:{...env,PORT:'0',CHAESSI_USER_DATA_DIR:folder,CHAESSI_ELECTRON_SERVER:'1',NAI_ACCESS_TOKEN:'synthetic-local-only'},
  });
  child.stderr.pipe(process.stderr);
  // This fixture has a private temporary profile and a local mock provider.
  child.on('message',m=>{
    if(m?.channel==='ai-approval')child.send({channel:'ai-approval-result',id:m.id,digest:m.digest,approved:true});
  });
  const clients = [];
  const exited = once(child,'exit');
  t.after(async () => {
    await Promise.all(clients.map(c => c.close()));
    if (child.connected) child.disconnect();
    await exited;
    await rm(sandbox,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  });
  const [{port}] = await once(child,'message',{signal:AbortSignal.timeout(20000)});
  const base = 'http://127.0.0.1:'+port;
  const connect = async actor => {
    const client = new Client({name:'integration',version:'1.0.0'});
    clients.push(client);
    await client.connect(new StdioClientTransport({command:process.execPath,args:[script,'--actor',actor],env,cwd:folder}));
    const raw = (name,args={}) => client.callTool({name,arguments:args});
    const call = async (name,args) => {
      const reply = await raw(name,args);
      if (reply.isError) assert.fail(name+' '+reply.content[0].text);
      return reply.structuredContent;
    };
    return {call,raw,client};
  };
  return {folder,base,connect};
}

test('frozen adapter contract, honest annotations, version-only app update',async t => {
  assert.deepEqual(JSON.parse(await readFile(path.join(root,'mcp','tools.json'))),catalog);
  const {connect} = await fixture(t,{version:true});
  const {client,call} = await connect('assistant-a');
  const list = await allTools(client);
  assert.equal(list.length,catalog.length);
  for (const tool of list) {
    const kind = tool._meta['chaessi.dev/effect'];
    assert.equal(tool.annotations.readOnlyHint,['read','online'].includes(kind));
    assert.equal(tool.annotations.destructiveHint,/^(studio_)?execute_/.test(tool.name) && tool.name!=='execute_composite_inpaint' || ['delete','paid'].includes(kind) || ['library_update','reference_replace','wildcard_reset'].includes(tool.name));
    assert.equal(tool.annotations.openWorldHint,['online','paid','prepare'].includes(kind));
  }
  const status = await call('status');
  assert.equal(status.app_version,'4.0.99');
  assert.equal(status.mcp_version,mcpVersion);
  assert.equal(status.instance,(await call('status')).instance);
  assert.equal((await call('library_list',{kind:'preset'})).total,0);
});

test('two SDK streams, actual app storage, isolation, revisions, original bytes and paid mock queue',async t => {
  const {folder,base,connect} = await fixture(t);
  const {call,raw,client} = await connect('assistant-a');
  const b = (await connect('assistant-b')).call;
  assert.equal((await fetch(base+'/api/automation',{method:'POST'})).status,403);
  assert.equal((await raw('status',{actor:'user'})).isError,true);
  assert.equal((await raw('library_get',{kind:'preset',id:'../settings'})).isError,true);
  assert.equal((await raw('workspace_edit',{base:'Bearer pst-fake'})).isError,true);
  await call('workspace_reset');
  const ui = (await (await fetch(base+'/api/preset/default')).json()).preset;
  const long = '  별, 1.25::A&B::\n\t'+('원본! 🌙 x '.repeat(2500))+'\n ';
  assert.equal((await call('workspace_edit',{base:long})).preset.prompt_parts.base,long);
  await b('workspace_edit',{base:'different'});
  assert.equal((await b('workspace_get')).preset.prompt_parts.base,'different');
  assert.equal((await call('workspace_get')).preset.prompt_parts.base,long);
  assert.deepEqual((await (await fetch(base+'/api/preset/default')).json()).preset.prompt_parts.base,ui.prompt_parts.base);
  const thumb = await sharp({create:{width:10,height:8,channels:3,background:'teal'}}).png().toBuffer();
  const {preset} = await call('library_create',{kind:'preset',name:'공유',thumbnail:{mimeType:'image/png',data:thumb.toString('base64')}});
  const {id,updated_at} = preset.metadata;
  assert.equal((await b('library_get',{kind:'preset',id})).preset.prompt_parts.base,long);
  assert.equal((await b('library_list',{kind:'preset',query:'공유'})).total,1);
  assert.equal((await raw('library_thumbnail',{kind:'preset',id})).content[1].data,thumb.toString('base64'));
  const update = {kind:'preset',id,updated_at,name:'revision'};
  await call('library_update',update);
  await assert.rejects(b('library_update',update),/save_conflict/);
  const rev = (await b('library_revisions',{id})).items[0].revision_id;
  assert.equal((await b('library_get',{kind:'preset',id,revision_id:rev})).preset.metadata.name,'공유');
  for (const kind of ['base','character','uc','params']) {
    const {preset:item} = await call('library_create',{kind,name:kind});
    assert.equal((await b('library_get',{kind,id:item.id})).preset.name,kind);
    await call('library_delete',{kind,id:item.id});
  }
  await call('workspace_edit',{base:'first draft'});
  await call('preset_apply',{kind:'preset',id});
  assert.equal((await call('workspace_previous')).preset.prompt_parts.base,'first draft');
  assert.equal((await call('workspace_previous')).preset.prompt_parts.base,long);
  const {wildcard} = await call('library_create',{kind:'wildcard',data:{key:'days',entries:['Monday','Tuesday']}});
  assert.equal(wildcard.selection_mode,'sequential');
  assert.deepEqual(await call('wildcard_preview',{id:wildcard.id,export_text:true}),{sample:'Monday',text:'Monday\nTuesday'});
  await call('workspace_edit',{base:'test __days__',params:{seed:27345}});
  const preview = await call('generation_preview');
  assert.match(preview.payload.input,/Monday/);
  const submit = {request_id:'unique',count:2};
  const receipt = await call('generation_submit',submit);
  assert.equal(receipt.id,(await call('generation_submit',submit)).id);
  await client.close();
  const next = await connect('assistant-a');
  let job;
  for (let i=0;i<120;i++) {
    job = await next.call('job_status',{request_id:'unique'});
    if (!['queued','running'].includes(job.status)) break;
    await delay(100);
  }
  assert.equal(job.status,'completed',JSON.stringify(job));
  assert.equal(job.generation_ids.length,2);
  assert.equal((await b('job_status')).jobs.length,0);
  const first = JSON.parse(await readFile(path.join(folder,'1.json')));
  assert.deepEqual(first,preview.payload);
  assert.match(JSON.parse(await readFile(path.join(folder,'2.json'))).input,/Tuesday/);
  const ids = job.generation_ids;
  const images = await next.raw('history_images',{ids});
  assert.equal(images.content.length,3);
  assert.equal(images.content[1].type,'image');
  const record = (await b('library_get',{kind:'history',id:ids[0]})).generation;
  const original = await readFile(path.join(folder,record.output.image_filename));
  assert.equal(images.content[1].data,original.toString('base64'));
  assert.equal((await b('history_chunk',{id:ids[0],offset:2,length:73})).data,original.subarray(2,75).toString('base64'));
  assert.equal((await b('history_export',{all:true})).saved,2);
  await b('history_delete',{ids});
  assert.equal((await b('library_list',{kind:'history'})).total,0);
  await b('library_delete',{kind:'preset',id});
  await b('library_delete',{kind:'wildcard',id:wildcard.id});
});

test('concurrent public STDIO clients, canonical reconnects, independent drafts and shared data',async t => {
  const {connect,folder} = await fixture(t);
  const actors = ['Atlas','atlas','그림-2','編集_3'];
  const clients = await Promise.all(actors.map(connect));
  const states = await Promise.all(clients.map(async({client,call},i)=>{
    const status = await call('status');
    assert.equal(status.app_version,appVersion);
    assert.equal(status.mcp_version,mcpVersion);
    assert.equal(status.actor,actors[i]);
    const list = await allTools(client);
    assert.deepEqual(list.map(t=>t.name),catalog.map(t=>t.name));
    await call('workspace_edit',{base:actors[i],params:{width:832,height:1216,seed:i+10},
      characters:[{name:actors[i],prompt:'actor '+i,centers:[{x:i/5,y:0.6}]}]});
    return (await call('workspace_get')).preset;
  }));
  assert.equal(new Set(states.map(s=>s.prompt_parts.base)).size,4);
  const same = await connect(actors[2].normalize('NFD'));
  assert.equal((await same.call('status')).actor,actors[2]);
  assert.deepEqual((await same.call('workspace_get')).preset,states[2]);
  await same.call('workspace_edit',{base:'shared draft'});
  assert.equal((await clients[2].call('workspace_get')).preset.prompt_parts.base,'shared draft');
  assert.deepEqual((await same.call('workspace_undo')).preset,states[2]);
  const saved=(await same.call('library_create',{kind:'preset',name:'shared'})).preset;
  await same.client.close();
  for (const [i,c] of clients.entries()) {
    assert.deepEqual((await c.call('workspace_get')).preset,i === 2 ? saved : states[i]);
    assert.equal((await c.call('library_get',{kind:'preset',id:saved.metadata.id})).preset.metadata.name,'shared');
  }
  const request={request_id:'shared-1',count:1};
  const [first,second] = await Promise.all([clients[0].call('generation_submit',request),clients[1].call('generation_submit',request)]);
  assert.notEqual(first.id,second.id);
  await clients[0].client.close();
  const next=await connect(actors[0]);
  assert.equal((await next.call('generation_submit',request)).id,first.id);
  for (const c of [next,clients[1]]) {
    let job;
    for(let n=0;n<150;n++){
      job=await c.call('job_status',{request_id:request.request_id});
      if (!['queued','running'].includes(job.status)) break;
      await delay(100);
    }
    assert.equal(job.status,'completed',JSON.stringify(job.error));
    assert.equal(job.generation_ids.length,1);
    assert.equal((await c.call('generation_submit',request)).id,job.id);
  }
  assert.equal((await clients[3].raw('job_status',{id:first.id})).isError,true);
  assert.equal((await clients[2].call('library_list',{kind:'history'})).total,2);
  const exports = await Promise.all([next,clients[1]].map(c=>c.call('history_export',{all:true})));
  assert.notEqual(exports[0].folder,exports[1].folder);
  for(const result of exports) {
    assert.equal(result.saved,2);
    assert.match(result.folder,/\/actor-[a-f0-9]{64}$/);
  }
  const repeated=await next.call('history_export',{all:true});
  assert.equal(repeated.folder,exports[0].folder);
  const names=await readdir(path.join(path.dirname(folder),repeated.folder));
  assert.equal(names.filter(f=>f.endsWith(' (1).png')).length,2);
  assert.equal((await readdir(folder)).filter(f=>/^\d+\.json$/.test(f)).length,2);
});

test('invalid operators rejected at both the adapter and authenticated app boundary', async t => {
  const {folder,base,connect} = await fixture(t);
  const {secret} = JSON.parse(await readFile(path.join(folder,'automation-public-endpoint.json')));
  const refused = ['user','USER','ＵＳＥＲ','CON','nul','prn','Aux','lpt2','com1','constructor','prototype','__proto__',
    'test.txt','..','..\\evil','a/b','B:c','a b','a\u200bb','a\u0000b','a\n','a\uFE0F','-first','x'.repeat(49),'',null,42,{}];
  for(const actor of refused){
    assert.equal(isActor(actor),false);
    const result=await fetch(base+'/api/automation',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+secret},
      body:JSON.stringify({actor,name:'status'})});
    assert.equal((await result.json()).error.type,'invalid_automation_request');
  }
  for(const actor of ['A','1','그림作家','Á'.normalize('NFC'),'a-b_5','𠀋'.repeat(48)]) assert.equal(isActor(actor),true);
  // Never accept a paid job if its receipt would be blocked by the app's response filter.
  const connection=await testConnection(folder);
  const blocked=await fetch(base+'/api/automation',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+secret},
    body:JSON.stringify({connection,actor:'Bearer',name:'generation_submit',args:{request_id:'blocked'}})});
  assert.equal((await blocked.json()).error.type,'secret_leak_prevented');
  const viewer=await connect('inspector');
  assert.equal((await viewer.call('library_list',{kind:'history'})).total,0);
  for(const args of [[],['--actor','user'],['--actor','../escape'],['--actor','a','--actor','b']]){
    const p=spawnSync(process.execPath,[script,...args],{cwd:folder,windowsHide:true,timeout:8000,encoding:'utf8',
      env:{SystemRoot:process.env.SystemRoot,TEMP:folder,TMP:folder,CHAESSI_PRIVATE_TEST_PROFILE:folder}});
    assert.equal(p.status,2);
    assert.equal(p.stdout,'');
  }
});

test('explicit Full switch preserves editable content and revisions over STDIO',async t=>{
  const {connect}=await fixture(t);
  const {call,raw}=await connect('switch-test');
  const original=await call('workspace_edit',{base:'Full draft',params:{seed:421}});
  const before=await call('workspace_edit',{base:'  A, B  ',undesired:'C',params:{model:'nai-diffusion-5-curated',seed:873},
    characters:[{name:'First',prompt:'red scarf',centers:[{x:0.4,y:0.6}]}]});
  const params={model:'nai-diffusion-5-full'};
  assert.equal((await raw('workspace_edit',{params,expected_revision:before.revision+1})).isError,true);
  assert.equal((await call('workspace_get')).revision,before.revision);
  const full=await call('workspace_edit',{params,expected_revision:before.revision});
  assert.equal(full.preset.params.model,params.model);
  // A model has its own editor. Switching restores its earlier draft.
  assert.equal(full.preset.params.seed,421);
  assert.deepEqual(full.preset.prompt_parts,original.preset.prompt_parts);
  const curated=full.preset.model_states[before.preset.params.model];
  assert.equal(curated.params.seed,873);
  assert.deepEqual(curated.prompt_parts,before.preset.prompt_parts);
  assert.equal(full.preset.metadata.id,before.preset.metadata.id);
  const undone=await call('workspace_undo');
  assert.equal(undone.preset.params.model,before.preset.params.model);
  assert.equal(undone.preset.params.seed,873);
  assert.deepEqual(undone.preset.prompt_parts,before.preset.prompt_parts);
  const redone=await call('workspace_redo');
  assert.deepEqual(redone.preset.prompt_parts,full.preset.prompt_parts);
  assert.equal(redone.preset.params.seed,421);
  const back=await call('workspace_edit',{params:{model:before.preset.params.model}});
  assert.deepEqual(back.preset.prompt_parts,before.preset.prompt_parts);
  assert.equal(back.preset.params.seed,873);
  // Transfer only when the caller asks for the explicit source content.
  const {base,undesired,characters}=back.preset.prompt_parts;
  const transferred=await call('workspace_edit',{expected_revision:back.revision,
    params:{...params,seed:873},base,undesired,characters});
  assert.equal(transferred.preset.params.seed,873);
  assert.deepEqual(transferred.preset.prompt_parts,back.preset.prompt_parts);
});
