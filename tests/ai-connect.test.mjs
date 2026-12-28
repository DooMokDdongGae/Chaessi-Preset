import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm,mkdir,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {registration,discover} from '../electron/ai-registration.mjs';
import {createConnections} from '../electron/ai-connect.mjs';
import {labels,requestText} from '../src/ui/ai-connect-text.js';
import {readConnections} from '../mcp/connection.mjs';

async function setup(t,options={}) {
  const profile=await mkdtemp(path.join(tmpdir(),'ai profile '));
  t.after(()=>rm(profile,{force:true,recursive:true,maxRetries:3}));
  const home=path.join(profile,'client');
  const entry=path.join(profile,'fixed path','mcp','server.mjs');
  const installed=options.legacy?path.join(profile,'fixed path','resources/app/mcp/server.mjs'):entry;
  await mkdir(home);
  await mkdir(path.dirname(entry),{recursive:true});
  await writeFile(entry,'');
  if(options.legacy){
    await mkdir(path.dirname(installed),{recursive:true});
    await writeFile(installed,"import '../../../mcp/server.mjs';");
  }
  const file=path.join(home,'config.toml');
  const rows=[{name:'unchanged',transport:{command:'unrelated'}}];
  if(options.shared)rows.push({name:'existing',transport:{command:process.execPath,args:[installed,'--actor','oldName',...(options.flags??['--read-only'])]}});
  if(options.conflict)rows.push({name:'chaessi-preset',transport:{command:'other'}});
  const original=JSON.stringify(rows);
  await writeFile(file,original);
  const changes=[];
  const invoke=async(args,dir)=>{
    const config=path.join(dir,'config.toml');
    const raw=await readFile(config,'utf8');
    if(args[0]==='list')return raw;
    assert.notEqual(dir,home);
    changes.push(args[0]);
    if(options.fail)throw Error('simulated');
    const list=JSON.parse(raw);
    if(args[0]==='add')list.push({name:args[1],transport:{command:args[3],args:args.slice(4)}});
    else list.splice(list.findIndex(r=>r.name===args[1]),1);
    await writeFile(config,JSON.stringify(list));
  };
  const desktop=async()=>registration({home,entry,node:process.execPath,invoke});
  const task=createConnections({profile,desktop,observe:async()=>null,...options});
  return {task,profile,changes,original,file,home};
}
test('Portable registration discovers the fixed Node entry and preserves a dedicated relay',{skip:process.platform!=='win32'},async t=>{
  const tmp=await mkdtemp(path.join(tmpdir(),'AI first run '));
  t.after(()=>rm(tmp,{recursive:true,force:true,maxRetries:4}));
  const home=path.join(tmp,'client'),bin=path.join(tmp,'bin'),root=path.join(tmp,'프리셋 & Work');
  const config=path.join(home,'config.toml'),node=path.join(bin,'node.exe'),cli=path.join(bin,'codex.exe');
  const entry=path.join(root,'mcp','server.mjs');
  const outer=path.join(root,'Chaessi-Preset-v5.0.0-x64.exe');
  for(const dir of [home,bin,path.dirname(entry)])await mkdir(dir,{recursive:true});
  for(const f of [node,cli,entry,outer])await writeFile(f,'');
  const relay={name:'dedicated-muse',transport:{command:node,args:[path.join(tmp,'relay.mjs'),'--actor','Muse-01']}};
  await writeFile(config,JSON.stringify([relay]));
  const env={USERPROFILE:tmp,LOCALAPPDATA:tmp,SystemRoot:tmp,PATH:bin,CODEX_HOME:home,
    PORTABLE_EXECUTABLE_FILE:outer,PORTABLE_EXECUTABLE_DIR:root,
    CHAESSI_INSTALL_ROOT:tmp,CHAESSI_MCP_ENTRY:path.join(tmp,'stale','server.mjs')};
  const changes=[];
  async function invoke(exe,args,child){
    if(exe.endsWith('powershell.exe'))return 'Desktop';
    if(exe===node){assert.deepEqual(args,['--version']);return 'v22.14.0';}
    assert.equal(exe,cli);
    assert.equal(args[0],'mcp');
    const file=path.join(child.CODEX_HOME,'config.toml');
    const raw=await readFile(file,'utf8');
    if(args[1]==='list')return raw;
    assert.equal(args[1],'add');
    assert.notEqual(file,config);
    assert.equal(args[4],node);
    assert.equal(args[5],entry);
    changes.push(args[1]);
    await writeFile(file,JSON.stringify([...JSON.parse(raw),{name:args[2],transport:{command:args[4],args:args.slice(5)}}]));
  }
  const desktop=()=>discover({packaged:true,env,invoke});
  const task=createConnections({profile:tmp,desktop,observe:async()=>null});
  assert.equal((await task('check','chatgpt')).status,'ready');
  assert.equal((await task('connect','chatgpt',true)).status,'pending');
  const saved=await readFile(config,'utf8');
  const [unchanged,work]=JSON.parse(saved);
  assert.deepEqual(unchanged,relay);
  assert.equal(work.transport.command,node);
  assert.deepEqual(work.transport.args,[entry,'--actor',(await readConnections(tmp)).targets.chatgpt.actor,'--read-only']);
  env.PORTABLE_EXECUTABLE_FILE=path.join(root,'Renamed.exe');
  assert.equal((await task('check','chatgpt')).status,'pending');
  assert.deepEqual(changes,['add']);
  assert.equal(await readFile(config,'utf8'),saved);
  for(const invalid of [{PORTABLE_EXECUTABLE_FILE:''},{PORTABLE_EXECUTABLE_DIR:tmp},{PORTABLE_EXECUTABLE_FILE:'relative.exe'}]){
    await assert.rejects(discover({packaged:true,env:{...env,...invalid},invoke}),{reason:'entry'});
  }
  await assert.rejects(discover({packaged:true,env:{...env,CHAESSI_PRIVATE_TEST_PROFILE:tmp},invoke}),{reason:'review'});
});

test('review cannot touch operational config and explicit consent is required',async t=>{
  await assert.rejects(discover({isolated:true,packaged:true}),{reason:'review'});
  const {task,changes}=await setup(t);
  assert.equal((await task('check','chatgpt')).status,'ready');
  assert.equal((await task('connect','chatgpt')).error,'invalid');
  assert.deepEqual(changes,[]);
});
test('staged add once, persisted identity, shared client, backup and scoped disconnect',async t=>{
  const {task,profile,changes,original,file,home}=await setup(t);
  const [a,b]=await Promise.all([task('connect','chatgpt',true),task('connect','chatgpt',true)]);
  assert.equal(a.status,'pending');
  assert.equal(b.error,'busy');
  const actor=(await readConnections(profile)).targets.chatgpt.actor;
  assert.match(actor,/^ai-/);
  assert.equal((await task('connect','chatgpt',false)).status,'pending');
  assert.deepEqual(changes,['add']);
  assert.equal((await task('read')).selected,'chatgpt');
  assert.equal((await task('disconnect','chatgpt',true)).status,'removed');
  assert.deepEqual(changes,['add','remove']);
  assert.equal(await readFile(file,'utf8'),original);
  assert.equal((await readdir(home)).filter(f=>f.endsWith('.bak')).length,2);
  assert.deepEqual((await readConnections(profile)).blocked,[actor]);
  await task('connect','chatgpt',false);
  const next=await readConnections(profile);
  assert.equal(next.targets.chatgpt.actor,actor);
  assert.ok(next.targets.chatgpt.access.readOnly);
  // Refresh after an adapter update must leave the same actor and flags intact.
  const after=await readFile(file,'utf8');
  assert.equal((await task('check','chatgpt')).status,'pending');
  assert.equal(await readFile(file,'utf8'),after);
  assert.deepEqual(changes,['add','remove','add']);
  assert.equal(JSON.parse(after).find(r=>r.name==='chaessi-preset').transport.args.at(-1),'--read-only');
});
test('pre-existing shared and restricted registration is never replaced or removed',async t=>{
  const {task,changes,file,original}=await setup(t,{shared:true});
  assert.equal((await task('check','chatgpt')).shared,true);
  assert.equal((await task('disconnect','chatgpt',true)).status,'shared');
  assert.deepEqual(changes,[]);
  assert.equal(await readFile(file,'utf8'),original);
});
test('legacy Work path beside a Portable remains shared and never gains a second registration',async t=>{
  const {task,changes,file,original,profile}=await setup(t,{shared:true,legacy:true});
  assert.equal((await task('check','chatgpt')).shared,true);
  assert.equal((await task('connect','chatgpt',false)).shared,true);
  assert.equal((await readConnections(profile)).targets.chatgpt.actor,'oldName');
  assert.equal((await task('disconnect','chatgpt',true)).status,'shared');
  assert.deepEqual(changes,[]);
  assert.equal(await readFile(file,'utf8'),original);
});
test('reconnecting managed clients retains tool and section restrictions',async t=>{
  for(const target of ['chatgpt','muse','other']){
    const {task,profile}=await setup(t);
    await task('connect',target,false);
    await task('disconnect',target,true);
    const state=await readConnections(profile);
    const access={readOnly:false,tools:['status','get_status'],grants:{read:['images'],review:[],execute:[]}};
    state.targets[target].access=access;
    await writeFile(path.join(profile,'ai-connections.json'),JSON.stringify(state));
    await task('connect',target,false);
    const next=await readConnections(profile);
    assert.equal(next.targets[target].active,true);
    assert.equal(next.targets[target].actor,state.targets[target].actor);
    assert.deepEqual(next.targets[target].access,access);
  }
});
test('scoped existing registration is recognized without rewriting it and invalid scope flags fail closed',async t=>{
  for(const flags of [['--read=images','--review=images'],['--execute=images'],['--read-only','--read-only']]){
    const {task,changes,file,original}=await setup(t,{shared:true,flags});
    const result=await task('check','chatgpt');
    if(flags[0]==='--read=images')assert.equal(result.shared,true);
    else assert.equal(result.error,'conflict');
    assert.deepEqual(changes,[]);
    assert.equal(await readFile(file,'utf8'),original);
  }
});
test('collision, command failure and interrupted local save restore original',async t=>{
  for(const options of [{conflict:true},{fail:true},{persist:async()=>{throw Error('storage');}}]){
    const {task,file,original}=await setup(t,options);
    const result=await task('connect','chatgpt',true);
    assert.ok(result.error && !result.active);
    assert.equal(await readFile(file,'utf8'),original);
  }
});
test('Muse reuses a live relay, expires, recovers and never invokes registration',async t=>{
  let match={actor:'custom-id',mcpInstance:'one'};
  const {task,changes}=await setup(t,{observe:async()=>match});
  assert.equal((await task('check','muse')).status,'answer');
  assert.equal((await task('confirm','muse','one')).status,'verified');
  match=null;
  assert.equal((await task('check','muse')).status,'pending');
  match={actor:'custom-id',mcpInstance:'two'};
  assert.equal((await task('check','muse')).status,'answer');
  assert.equal((await task('confirm','muse','one')).status,'answer');
  assert.equal((await task('confirm','muse','two')).status,'verified');
  assert.deepEqual(changes,[]);
});
test('localized first line and public-only external requests with independent operator IDs',async t=>{
  const {task,changes}=await setup(t);
  assert.equal(requestText('ko','chatgpt',{}),'채씨 프리셋에 연결해서 현재 상태를 확인해 줘.');
  const ids=new Set();
  for(const target of ['muse','other']) {
    const result=await task('connect',target,true);
    ids.add(result.publicId);
    for(const locale of ['ko','en','ja']){
      const text=requestText(locale,target,{...result,actor:'secretName'},'5.6.7');
      assert.ok(text.includes('v5.6.7/docs/MCP.'+locale+'.md') && text.includes('mcp/tools.json'));
      assert.doesNotMatch(text,/secretName|[A-Z]:\\|Bearer|token/i);
      const t=labels(locale);
      assert.ok(Object.values(t).every(Boolean));
      assert.doesNotMatch(t.review,/시험판|test build|テスト版/);
      assert.doesNotMatch(t.done,/✅|완료|complete|完了/);
      const shared=requestText(locale,target,{...result,shared:true},'invalid-version');
      assert.equal(shared,requestText(locale,target,{shared:true}));
      assert.doesNotMatch(shared,/4\.0\.4|invalid-version|--actor|--read-only/);
      assert.ok(shared.includes('/blob/v5.0.0/docs/MCP.'+locale+'.md'));
      assert.ok(text.includes('--actor '+result.publicId+' --read-only'));
    }
  }
  assert.equal(ids.size,2);
  assert.deepEqual(changes,[]);
});
