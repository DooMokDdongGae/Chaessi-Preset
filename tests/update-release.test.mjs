import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,mkdir,readFile,writeFile,rename,rm} from 'node:fs/promises';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {reviewBootstrap} from '../electron/update-review.mjs';
import {guardReviewBuild} from '../scripts/package-review-guards.cjs';
import {stageMcp} from '../scripts/package-mcp.cjs';
import {oldEntry,forwarder} from '../scripts/package-release-verify.mjs';
import {listAllTools} from '../scripts/package-review-tools.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const pkg=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));

test('release retains the installed Node command and APPDATA during a manual swap and rollback',
  {timeout:180000,skip:pkg.version.startsWith('0.0.0-next.')},async t=>{
  const tmp=await mkdtemp(path.join(tmpdir(),'Portable & 데이터 '));
  const appData=path.join(tmp,'AppData','Roaming');
  const profile=path.join(appData,'Chaessi Preset');
  const existing=path.join(tmp,'installed'),stage=path.join(tmp,'next'),backup=path.join(tmp,'backup');
  const entry=path.join(existing,'mcp','server.mjs');
  assert.equal(oldEntry,'resources/app/mcp/server.mjs');
  const legacy=path.join(existing,oldEntry);
  const reg=path.join(tmp,'registered.json'),relay=path.join(tmp,'muse.mjs');
  const policy=path.join(profile,'ai-connections.json');
  const data=path.join(profile,'data','presets','unchanged.txt');
  const actor='work-fixture';
  const rows=[{command:process.execPath,args:[entry,'--actor',actor]},
    {command:process.execPath,args:[legacy,'--actor','old-work','--read-only']},
    {command:process.execPath,args:[relay,'--actor','Muse-local']}];
  const settings=JSON.stringify({format:1,targets:{other:{active:true,actor,managed:true,
    access:{readOnly:false,tools:null}}},blocked:[]});
  const env={SystemRoot:process.env.SystemRoot,HOME:tmp,USERPROFILE:tmp,APPDATA:appData,
    LOCALAPPDATA:tmp,TEMP:tmp,TMP:tmp,NODE_PATH:'',NODE_OPTIONS:''};
  let child,exited,client;
  async function close(){
    if(client){await client.close();client=null;}
    if(child?.connected)child.disconnect();
    if(exited)await exited;
  }
  t.after(async()=>{
    await close();
    await rm(tmp,{recursive:true,force:true,maxRetries:5});
  });
  assert.equal(pkg.productName,'Chaessi Preset');
  assert.equal(pkg.build.appId,'app.chaessi.preset');
  assert.deepEqual(reviewBootstrap({isPackaged:true},root),{});
  await mkdir(path.dirname(data),{recursive:true});
  await mkdir(path.dirname(entry),{recursive:true});
  // Only the layout and configuration of the prior version are simulated.
  await writeFile(entry,'// previous adapter fixture');
  await mkdir(path.dirname(legacy),{recursive:true});
  await writeFile(legacy,'// previous unpacked adapter fixture');
  await writeFile(reg,JSON.stringify(rows));
  await writeFile(relay,'// dedicated relay fixture');
  await writeFile(data,'previous preset bytes');
  await writeFile(policy,settings);
  const check=async()=>{
    assert.equal(await readFile(reg,'utf8'),JSON.stringify(rows));
    assert.equal(await readFile(relay,'utf8'),'// dedicated relay fixture');
    assert.equal(await readFile(data,'utf8'),'previous preset bytes');
    assert.equal(await readFile(policy,'utf8'),settings);
  };
  const staged=stageMcp(path.join(stage,'mcp'));
  await mkdir(path.join(stage,path.dirname(oldEntry)),{recursive:true});
  await writeFile(path.join(stage,oldEntry),forwarder);
  await writeFile(path.join(stage,'package.json'),JSON.stringify(pkg));
  await writeFile(path.join(stage,'server.mjs'),'// release fixture');
  guardReviewBuild(stage);
  assert.equal(await readFile(path.join(stage,'server.mjs'),'utf8'),'// release fixture');
  await rename(existing,backup);
  await rename(stage,existing);
  await check();
  assert.deepEqual(await readFile(entry),await readFile(path.join(root,'mcp','server.mjs')));
  // The server is sandboxed. The actual staged adapter must find it solely
  // through APPDATA and the same absolute command and arguments as before.
  child=fork(path.join(root,'server.mjs'),[],{cwd:root,silent:true,windowsHide:true,
    env:{...env,PORT:'0',CHAESSI_ELECTRON_SERVER:'1',CHAESSI_USER_DATA_DIR:profile,CHAESSI_PRIVATE_TEST_PROFILE:profile}});
  child.stderr.pipe(process.stderr);
  exited=once(child,'exit');
  await once(child,'message',{signal:AbortSignal.timeout(30000)});
  const [saved,prior]=JSON.parse(await readFile(reg,'utf8'));
  client=new Client({name:'local-sdk',version:'1.0.0'});
  await client.connect(new StdioClientTransport({...saved,cwd:tmp,env}));
  const tools=await listAllTools(client);
  assert.equal(tools.length,213);
  for(const tool of ['status','get_status','studio_manual','execute_add_category'])assert(tools.some(t=>t.name===tool));
  async function call(name){
    const response=await client.callTool({name,arguments:{}});
    assert(!response.isError,response.content[0].text);
    return response.structuredContent;
  }
  const status=await call('status');
  assert.deepEqual(await call('status'),status);
  assert.equal(status.app_version,pkg.version);
  assert.equal(status.mcp_version,staged.version);
  assert.equal(status.actor,actor);
  assert.deepEqual((await call('get_status')).result.tools,tools.map(t=>t.name));
  await client.close();
  client=new Client({name:'local-sdk',version:'1.0.0'});
  await client.connect(new StdioClientTransport({...prior,cwd:tmp,env}));
  const restricted=await listAllTools(client);
  assert.equal(restricted.length,72);
  assert(!restricted.some(t=>/^(studio_)?(review|execute)_/.test(t.name)));
  const second=await call('status');
  assert.deepEqual(await call('status'),second);
  assert.equal(second.actor,'old-work');
  assert.equal(second.app_instance,status.app_instance);
  assert.notEqual(second.mcp_instance,status.mcp_instance);
  assert.equal(second.contract_version,status.contract_version);
  assert.equal(second.mcp_version,staged.version);
  assert.deepEqual(second.tools,restricted.map(t=>t.name));
  await close();
  await check();
  await rename(existing,stage);
  await rename(backup,existing);
  assert.equal(await readFile(entry,'utf8'),'// previous adapter fixture');
  assert.equal(await readFile(legacy,'utf8'),'// previous unpacked adapter fixture');
  await check();
});

