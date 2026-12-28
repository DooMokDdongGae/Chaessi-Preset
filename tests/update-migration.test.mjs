// Optional migration exercise. PRESET_404_FIXTURE is an extracted, official
// 4.0.4 archive. Only copies inside a fresh temporary directory are changed.
// The real adapters speak STDIO to the SDK and HTTP to a synthetic loopback app.
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import {randomUUID,randomBytes} from 'node:crypto';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {listAllTools} from '../scripts/package-review-tools.mjs';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {stageAdapter} from '../scripts/package-next.mjs';
import {digest,dispatchConnection,evidence} from '../mcp/connection.mjs';
import {marker,applyUpdate,rollback,seal,initialize,state} from '../electron/update-store.mjs';

const tool=(name,effect,properties={})=>({name,description:'Synthetic update probe',
  _meta:{'chaessi.dev/effect':effect},inputSchema:{type:'object',properties,additionalProperties:false}});
const catalog=[tool('status','read',{detail:{type:'boolean'}}),tool('probe_new','read',{label:{type:'string'}}),tool('review_new','read'),tool('probe_change','write')];
const actor='검사-01';
const version=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url))).version;
test('4.0.4 → review → 4.0.4 retains registration, policy and data',
  {skip:!process.env.PRESET_404_FIXTURE,timeout:420000},async t=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'전환 '));
  const target=path.join(tmp,'4.0.4 기존'),source=path.join(tmp,'새 검수판');
  const profile=path.join(target,'review-profile');
  const file=path.join(profile,'automation-public-endpoint.json');
  const policy=path.join(profile,'ai-connections.json');
  const reg=path.join(tmp,'client.json');
  const entry=path.join(target,'mcp/server.mjs');
  const connections=new Set();
  const appInstance=randomUUID(),secret=randomBytes(32).toString('hex');
  let old=true,calls=0;
  const execute=async (operator,name,args)=>{
    calls++;
    assert.equal(operator,actor);
    return {actor:operator,app_version:old?'4.0.4':version,tool:name,args};
  };
  execute.list=access=>catalog.filter(x=>!access||(access.visibleTools??access.tools).includes(x.name));
  execute.contractVersion=digest(catalog);
  const app=http.createServer(async(req,res)=>{
    try{
      assert.equal(req.method,'POST');
      assert.equal(req.url,'/api/automation');
      assert.equal(req.headers.authorization,'Bearer '+secret);
      let body='';
      for await(const c of req)body+=c;
      const input=JSON.parse(body);
      const result=old?await execute(input.actor,input.name,input.args):
        await dispatchConnection({...input,execute,profile,appInstance,appVersion:version});
      res.end(JSON.stringify({ok:true,result}));
    }catch(err){res.statusCode=403;res.end(JSON.stringify({ok:false,error:{type:err.type||'denied',message:'Denied'}}));}
  });
  t.after(async()=>{
    for(const client of connections)await client.close();
    app.closeAllConnections();app.close();
    fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5});
  });
  app.listen(0,'127.0.0.1');
  await once(app,'listening');
  const endpoint=()=>fs.writeFileSync(file,JSON.stringify({port:app.address().port,secret,instance:appInstance}));
  const registration=JSON.stringify({name:'chaessi-preset',command:process.execPath,args:[entry,'--actor',actor]});
  const preferences=JSON.stringify({format:1,blocked:[],targets:{chatgpt:{
    actor,managed:true,access:{readOnly:true,tools:null}}}});
  fs.writeFileSync(reg,registration);
  fs.cpSync(path.resolve(process.env.PRESET_404_FIXTURE),target,{recursive:true});
  const original=fs.readFileSync(entry);
  fs.mkdirSync(profile);
  fs.writeFileSync(policy,preferences);
  fs.writeFileSync(path.join(profile,'library.json'),'["synthetic"]');
  const check=()=>{
    assert.equal(fs.readFileSync(policy,'utf8'),preferences);
    assert.equal(fs.readFileSync(reg,'utf8'),registration);
    assert.equal(fs.readFileSync(path.join(profile,'library.json'),'utf8'),'["synthetic"]');
  };
  const connect=async(env={})=>{
    const {command,args}=JSON.parse(fs.readFileSync(reg));
    const client=new Client({name:'Codex synthetic',version:'1.0.0'});
    const transport=new StdioClientTransport({command,args,cwd:tmp,env:{
      HOME:tmp,USERPROFILE:tmp,TEMP:tmp,TMP:tmp,LOCALAPPDATA:tmp,APPDATA:tmp,
      NODE_OPTIONS:'',NODE_PATH:'',CHAESSI_PRIVATE_TEST_PROFILE:profile,...env}});
    connections.add(client);
    await client.connect(transport);
    return client;
  };
  const call=async(client,name,args={})=>{
    const result=await client.callTool({name,arguments:args});
    assert(!result.isError,result.content[0].text);
    return JSON.parse(result.content[0].text);
  };
  endpoint();
  const before=await connect();
  assert.equal(before.getServerVersion().version,'1.1.0');
  const list=await listAllTools(before);
  assert(list.some(x=>x.name==='status')&&!list.some(x=>x.name==='probe_new'));
  const first=await call(before,'status');
  assert.equal(first.app_version,'4.0.4');
  assert.equal(first.instance,(await call(before,'status')).instance);
  const slot=path.join(source,'releases','new'),mcp=path.join(slot,'resources/app/mcp');
  const staged=stageAdapter(mcp);
  fs.writeFileSync(path.join(mcp,'tools.json'),JSON.stringify(catalog));
  const executable='Fixture.exe';
  fs.writeFileSync(path.join(slot,executable),'Non-executable test marker');
  const id=seal(slot,{version,executable});
  fs.renameSync(slot,path.join(source,'releases',id.slice(0,16)));
  initialize(source,id);
  assert.throws(()=>applyUpdate(source,target),/REVIEW_ONLY/);
  fs.writeFileSync(path.join(target,'.review-only'),marker);
  assert.throws(()=>applyUpdate(source,target),/CLOSE_APP_FIRST/);
  fs.unlinkSync(file);
  assert.equal(applyUpdate(source,target).previous,'legacy');
  assert.equal(state(target).active,id);
  check();
  old=false;endpoint();
  // The original 4.0.4 process cannot observe current.json. Require reconnect.
  const stale=await before.callTool({name:'status',arguments:{}});
  assert.equal(stale.isError,true);
  assert.equal(JSON.parse(stale.content[0].text).type,'incompatible_version');
  await before.close();
  const client=await connect({CHAESSI_PRIVATE_TEST_PROFILE:tmp});
  assert.equal(client.getServerVersion().version,staged.version);
  const current=await listAllTools(client);
  assert.deepEqual(current.map(x=>x.name),['status','probe_new']);
  assert.equal(current[0].inputSchema.properties.detail.type,'boolean');
  const a=await call(client,'status',{detail:true}),b=await call(client,'status');
  assert.equal(a.actor,actor);
  assert.equal(a.app_version,version);
  assert.equal(a.args.detail,true);
  assert.equal(a.instance,b.instance);
  assert.notEqual(a.instance,first.instance);
  assert.equal(evidence('chatgpt',actor).mcpInstance,b.instance);
  assert.equal((await call(client,'probe_new',{label:'ok'})).args.label,'ok');
  const limited=await connect({CHAESSI_MCP_READ_ONLY:'1',CHAESSI_MCP_TOOLS:'status,probe_change'});
  assert.deepEqual((await listAllTools(limited)).map(x=>x.name),['status']);
  const previousCalls=calls;
  // Read-only access excludes the review phase as well as writes.
  assert.equal((await client.callTool({name:'review_new',arguments:{}})).isError,true);
  assert.equal((await client.callTool({name:'probe_change',arguments:{}})).isError,true);
  assert.equal((await limited.callTool({name:'probe_new',arguments:{}})).isError,true);
  assert.equal(calls,previousCalls);
  await limited.close();
  let closed=false;
  client.onclose=()=>{closed=true};
  fs.unlinkSync(file);
  assert.equal(rollback(target).active,'legacy');
  for(let n=0;!closed&&n<40;n++)await delay(100);
  assert(closed,'stale review session should exit on pointer change');
  assert(fs.readFileSync(entry).equals(original));
  assert(!fs.existsSync(path.join(target,'Start.cmd')));
  old=true;endpoint();
  const restored=await connect();
  assert.equal((await call(restored,'status')).app_version,'4.0.4');
  check();
  t.diagnostic('Original tools '+list.length+'; runtime packages '+staged.packages+'; calls '+calls);
});
