// Verify an extracted distribution against the matching local build BEFORE
// launching it. Use fresh synthetic profiles only. No client registration,
// account refresh, credential changes, online actions or paid requests.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {chromium} from 'playwright';
import {canonicalInput} from '../tests/sdk-input.mjs';
import {freePort} from './portable-test-utils.mjs';
import {listAllTools} from './package-review-tools.mjs';
import {oldEntry,verifyExtraction} from './package-release-verify.mjs';

const [dist,input,output,mode,anchor,...extra]=process.argv.slice(2);
assert(dist&&input&&output&&mode&&!extra.length,
  'Usage: node scripts/package-release-smoke.mjs <dist> <extracted> <new-test-profile-root> (--qa-unsigned | --publisher-root-base64 <anchor>)');
const folder=fs.realpathSync.native(input),test=path.resolve(output);
assert(!fs.existsSync(test),'Use a fresh test location');
const parent=path.dirname(test);
assert(!path.relative(parent,fs.realpathSync.native(parent)),'Use a physical test path');
for(const base of [folder,path.resolve(dist)]){
  const rel=path.relative(base,test);
  assert(path.isAbsolute(rel)||rel.startsWith('..'+path.sep),'Keep tests outside the distribution');
}
const info=await verifyExtraction(dist,folder,mode,anchor);
console.log(JSON.stringify(info));
const expected=JSON.parse(fs.readFileSync(path.join(folder,'mcp/tools.json'),'utf8'));
const home=path.join(test,'u'),appData=path.join(home,'AppData/Roaming'),local=path.join(home,'AppData/Local');
const tmp=path.join(local,'Temp'),profile=path.join(test,'profile');
fs.mkdirSync(test);
for(const d of [appData,tmp,profile])fs.mkdirSync(d,{recursive:true});
const env={SystemRoot:process.env.SystemRoot,windir:process.env.SystemRoot,USERPROFILE:home,HOME:home,
  APPDATA:appData,LOCALAPPDATA:local,TEMP:tmp,TMP:tmp,PATH:path.join(process.env.SystemRoot,'System32'),
  CHAESSI_PRIVATE_TEST_PROFILE:profile,CHAESSI_USER_DATA_DIR:profile,PORT:'0',NODE_OPTIONS:'',NODE_PATH:''};
const debug=await freePort();
const endpointFile=path.join(profile,'automation-public-endpoint.json');
const child=spawn(path.join(folder,info.launcher),
  ['--background','--remote-debugging-port='+debug,'--user-data-dir='+profile],
  {cwd:folder,env,windowsHide:true,stdio:'ignore'});
let browser,page,spawnError;
child.once('error',error=>{spawnError=error});
async function waitUntil(flag,seconds){
  const deadline=Date.now()+seconds*1000;
  while(!flag()){
    if(spawnError)throw spawnError;
    assert(Date.now()<deadline,'Timed out waiting for isolated folder app');
    await delay(250);
  }
}
const sessions=new Set();
async function checkAdapter(entry,actor,readOnly,instance) {
  const client=new Client({name:'Codex isolated distribution test',version:'1.0.0'});
  const args=['--no-global-search-paths',path.join(folder,entry),'--actor',actor];
  if(readOnly)args.push('--read-only');
  try{
    await client.connect(new StdioClientTransport({command:process.execPath,args,cwd:test,env}));
    assert.equal(client.getServerVersion().version,info.mcp);
    const tools=await listAllTools(client);
    const names=tools.map(t=>t.name);
    assert.equal(names.length,readOnly?72:213);
    if(readOnly){
      assert(names.includes('status')&&names.length<expected.length);
      assert(!names.includes('generation_submit')&&!names.includes('review_add_category')&&!names.includes('execute_add_category'));
      assert(names.every(name=>expected.find(t=>t.name===name)?._meta?.['chaessi.dev/effect']==='read'));
    }else assert.deepEqual(names,expected.map(t=>t.name));
    for(const tool of tools){
      const reference=expected.find(t=>t.name===tool.name);
      assert.deepEqual(canonicalInput(tool),reference.inputSchema,tool.name+' input schema');
      assert.deepEqual(tool.outputSchema,reference.outputSchema,tool.name+' output schema');
    }
    async function status(){
      const r=await client.callTool({name:'status',arguments:{}});
      assert(!r.isError,'Isolated status failed');
      const s=r.structuredContent??JSON.parse(r.content[0].text);
      assert.equal(s.actor,actor);
      assert.equal(s.app_version,info.app);
      assert.equal(s.mcp_version,info.mcp);
      assert.equal(s.app_instance,instance);
      assert.equal(s.contract_version,info.contract);
      assert(s.mcp_instance);
      return s.mcp_instance;
    }
    const first=await status();
    assert.equal(first,await status());
    assert(!sessions.has(first),'MCP process identity was reused');
    sessions.add(first);
    console.log(JSON.stringify({entry,actor,readOnly,tools:names.length,schemas:true,statusTwice:true}));
  }finally{await client.close()}
}
try{
  await waitUntil(()=>{
    assert.equal(child.exitCode,null,'Folder app exited before the isolated server was ready');
    return fs.existsSync(endpointFile);
  },300);
  const endpoint=JSON.parse(fs.readFileSync(endpointFile,'utf8'));
  const url='http://127.0.0.1:'+endpoint.port;
  const health=await (await fetch(url+'/api/health',{redirect:'error'})).json();
  assert.equal(health.version,info.app);
  assert.equal(health.accountRefreshOnStartup,false);
  assert.equal(health.app_instance,endpoint.instance);
  browser=await chromium.connectOverCDP('http://127.0.0.1:'+debug,{timeout:45000});
  const context=browser.contexts()[0];
  page=context.pages()[0]||await context.waitForEvent('page',{timeout:60000});
  await page.waitForURL(url+'/**',{timeout:90000});
  await page.waitForFunction(()=>document.querySelector('#presetName')?.value,undefined,{timeout:90000});
  for(const entry of ['mcp/server.mjs',oldEntry]){
    for(const actor of ['chaessi','myussi'])await checkAdapter(entry,actor,false,endpoint.instance);
    await checkAdapter(entry,'myussi',true,endpoint.instance);
  }
  console.log(JSON.stringify({app:info.app,mcp:info.mcp,appWithoutNode:true,ready:true,isolated:true,sessions:sessions.size}));
}finally{
  if(page)await page.close().catch(()=>{});
  if(browser)await browser.close().catch(()=>{});
  await waitUntil(()=>child.exitCode!==null,150);
  assert(!fs.existsSync(endpointFile),'Test server did not stop');
}
