import test from 'node:test';
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {ToolListChangedNotificationSchema} from '@modelcontextprotocol/sdk/types.js';
import {catalog,contractVersion} from '../src/automation/engine.js';
import {createConnections} from '../electron/ai-connect.mjs';
import {testConnection} from './ai-connect-fixture.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
function rejectTupleItems(schema,path) {
  if (!schema || typeof schema!=='object') return;
  assert.ok(!Array.isArray(schema.items),path+'.items must be a single schema for tool discovery');
  for (const [key,value] of Object.entries(schema)) rejectTupleItems(value,path+'.'+key);
}
async function list(client) {
  const tools=[];
  let cursor;
  do {
    const page=await client.listTools({cursor});
    tools.push(...page.tools);
    cursor=page.nextCursor;
  } while(cursor);
  return tools;
}
test('real app + SDK: policy, two status replies, listChanged, restart and stale adapter', {timeout:60000},async t=>{
  const profile=await mkdtemp(path.join(tmpdir(),'sdk connection '));
  const env={SystemRoot:process.env.SystemRoot,TEMP:profile,TMP:profile,USERPROFILE:profile,
    APPDATA:profile,LOCALAPPDATA:profile,CHAESSI_PRIVATE_TEST_PROFILE:profile,CHAESSI_USER_DATA_DIR:profile};
  let child,exited;
  const clients=[];
  async function start(){
    child=fork(path.join(root,'server.mjs'),[],{cwd:root,env:{...env,PORT:'0',CHAESSI_ELECTRON_SERVER:'1'},windowsHide:true,silent:true});
    child.stderr.pipe(process.stderr);
    exited=once(child,'exit');
    await once(child,'message',{signal:AbortSignal.timeout(15000)});
  }
  async function stop(){
    if(child?.connected)child.disconnect();
    await exited;
  }
  t.after(async()=>{
    await Promise.all(clients.map(c=>c.close()));
    await stop();
    await rm(profile,{recursive:true,force:true,maxRetries:4});
  });
  await start();
  async function connect(actor,flags=[],extra={},name='integration') {
    const client=new Client({name,version:'1.0.0'});
    clients.push(client);
    await client.connect(new StdioClientTransport({cwd:profile,command:process.execPath,
      args:[path.join(root,'mcp','server.mjs'),'--actor',actor,...flags],env:{...env,...extra}}));
    return client;
  }
  const actor='chaessi';
  const a=await connect(actor,['--read-only']);
  const b=await connect('test-fig',[],{CHAESSI_MCP_TOOLS:'status,workspace_get'});
  assert.deepEqual((await list(a)).map(t=>t.name),catalog.filter(t=>t._meta['chaessi.dev/effect']==='read' && !/^(studio_)?review_/.test(t.name) &&
    (t._meta['chaessi.dev/action'].requires??[]).every(name=>catalog.some(dep=>dep.name===name && dep._meta['chaessi.dev/effect']==='read' && !/^(studio_)?review_/.test(name)))).map(t=>t.name));
  assert.deepEqual((await list(b)).map(t=>t.name).sort(),['status','workspace_get']);
  for(const c of [a,b]){
    for(const name of ['workspace_edit','generation_submit','account_usage']){
      assert.ok((await c.callTool({name,arguments:{}})).isError);
    }
  }
  const status=async c=>{
    const r=await c.callTool({name:'status',arguments:{}});
    assert.ok(!r.isError,r.content[0].text);
    return r.structuredContent;
  };
  const first=await status(a);
  assert.deepEqual(first,await status(a));
  assert.equal(first.actor,actor);
  assert.equal(first.instance,first.mcp_instance);
  assert.notEqual(first.app_instance,first.mcp_instance);
  assert.equal(first.contract_version,contractVersion);
  const second=await status(b);
  assert.equal(second.app_instance,first.app_instance);
  assert.notEqual(second.mcp_instance,first.mcp_instance);
  const observe=createConnections({profile,desktop:async()=>({current:async()=>({actor})})});
  assert.equal((await observe('check','chatgpt')).status,'registered');
  const mockAI=await connect(actor,[],{},'codex-simulated');
  await status(mockAI);
  await status(mockAI);
  assert.equal((await observe('check','chatgpt')).status,'registered');
  const listed=await list(mockAI);
  assert.deepEqual(listed.map(t=>t.name),catalog.map(t=>t.name));
  for(const tool of listed) {
    rejectTupleItems(tool.inputSchema,tool.name+'.inputSchema');
    rejectTupleItems(tool.outputSchema,tool.name+'.outputSchema');
  }
  assert.ok(listed.some(t=>t.name==='edit_artboard'));
  t.diagnostic('Discovery: '+listed.length+' tools, no tuple items in listed schemas');
  const seen=await observe('check','chatgpt');
  assert.equal(seen.status,'verified');
  assert.equal(seen.setup,false);
  assert.equal(seen.details.appInstance,first.app_instance);
  assert.equal(seen.details.contractVersion,contractVersion);
  const relay=await connect('myussi',[],{},'generic-sdk');
  await list(relay);
  await status(relay);
  await status(relay);
  assert.equal((await observe('check','muse')).status,'ready');
  const muse=await connect('relay-user',[],{},'myussi-relay');
  await list(muse);
  await status(muse);
  assert.equal((await observe('check','muse')).status,'ready');
  const reply=await status(muse);
  const linked=await observe('check','muse');
  assert.equal(linked.status,'verified');
  assert.equal(linked.shared,true);
  assert.equal(linked.details.mcpInstance,reply.mcp_instance);
  assert.equal((await observe('read')).selected,'chatgpt');
  await assert.rejects(readFile(path.join(profile,'ai-connections.json')),{code:'ENOENT'});
  const endpoint=JSON.parse(await readFile(path.join(profile,'automation-public-endpoint.json')));
  const direct=async(connection,name='status')=>{
    const response=await fetch('http://127.0.0.1:'+endpoint.port+'/api/automation',{
      method:'POST',headers:{'Content-Type':'application/json',authorization:'Bearer '+endpoint.secret},
      body:JSON.stringify({name,actor,connection,args:{}}),
    });
    return (await response.json()).error?.type;
  };
  const connection=await testConnection(profile,{readOnly:true});
  for(const bad of [undefined,{...connection,mcpVersion:'old'},{...connection,digest:'old'},
    {...connection,appVersion:'old'},{...connection,appInstance:'old'},{...connection,contract:'old'}]){
    assert.equal(await direct(bad),'incompatible_version');
  }
  assert.equal(await direct(connection,'workspace_edit'),'permission_denied');
  assert.ok(a.getServerCapabilities().tools.listChanged);
  const notified=Promise.withResolvers();
  a.setNotificationHandler(ToolListChangedNotificationSchema,()=>notified.resolve());
  const policy={format:1,targets:{chatgpt:{actor,managed:true,access:{readOnly:true,tools:['status']}}},blocked:[]};
  await writeFile(path.join(profile,'ai-connections.json'),JSON.stringify(policy));
  await notified.promise;
  assert.deepEqual((await list(a)).map(x=>x.name),['status']);
  assert.equal(await direct({...connection,readOnly:false},'workspace_edit'),'permission_denied');
  await stop();
  assert.ok((await a.callTool({name:'status'})).isError);
  await start();
  assert.equal((await observe('check','chatgpt')).status,'registered');
  assert.equal((await observe('check','muse')).status,'ready');
  const restarted=await status(a);
  assert.notEqual(restarted.app_instance,first.app_instance);
  assert.equal(restarted.mcp_instance,first.mcp_instance);
  assert.deepEqual((await list(a)).map(x=>x.name),['status']);
  await writeFile(path.join(profile,'ai-connections.json'),JSON.stringify({...policy,blocked:[actor]}));
  assert.equal((await observe('check','chatgpt')).error,'disabled');
  assert.deepEqual(await list(a),[]);
  assert.ok((await a.callTool({name:'status'})).isError);
});
