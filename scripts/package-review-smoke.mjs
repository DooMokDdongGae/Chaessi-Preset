// Exercise a fresh, disposable copy of the review ZIP. No client registration.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from 'playwright';
import {listAllTools} from './package-review-tools.mjs';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {freePort} from './portable-test-utils.mjs';
import {directory,state,verify} from '../electron/update-store.mjs';

assert.equal(process.argv.length,3,'Provide a fresh extraction of the review ZIP');
const root=directory(process.argv[2]),profile=path.join(root,'review-profile');
assert(!fs.existsSync(profile)&&!fs.existsSync(path.join(root,'review-home')),'Use a new, disposable folder');
const active=state(root);
const info=verify(root,active.active);
const home=path.join(root,'review-home/USERPROFILE');
const appData=path.join(home,'AppData/Roaming'),local=path.join(home,'AppData/Local'),tmp=path.join(local,'Temp');
for(const d of [profile,appData,tmp])fs.mkdirSync(d,{recursive:true});
const env={SystemRoot:process.env.SystemRoot,windir:process.env.SystemRoot,USERPROFILE:home,HOME:home,
  APPDATA:appData,LOCALAPPDATA:local,TEMP:tmp,TMP:tmp,PATH:path.join(process.env.SystemRoot,'System32')};
const debug=await freePort();
const file=path.join(profile,'automation-public-endpoint.json');
const lock=path.join(root,'.desktop-lock');
const child=spawn(path.join(info.dir,info.executable),['--background','--remote-debugging-port='+debug,
  '--user-data-dir='+profile],{cwd:root,env,windowsHide:true,stdio:'ignore'});
let browser,page;
const client=new Client({name:'Codex review ZIP',version:'1.0.0'});
const waitFor=async(flag,seconds=120)=>{
  const deadline=Date.now()+seconds*1000;
  while(!await flag()){
    assert(Date.now()<deadline,'Timeout: '+String(flag).slice(0,100));
    await delay(250);
  }
};
try{
  await waitFor(()=>{
    assert.equal(child.exitCode,null,'Portable exited before server startup');
    return fs.existsSync(lock)&&fs.existsSync(file);
  },200);
  const endpoint=JSON.parse(fs.readFileSync(file));
  const url='http://127.0.0.1:'+endpoint.port;
  const health=await (await fetch(url+'/api/health')).json();
  assert.equal(health.version,info.version);
  console.log('Isolated desktop healthy',health.version);
  browser=await chromium.connectOverCDP('http://127.0.0.1:'+debug,{timeout:30000});
  const context=browser.contexts()[0];
  page=context.pages()[0]||await context.waitForEvent('page',{timeout:60000});
  await page.waitForURL(url+'/**',{timeout:90000});
  await page.waitForFunction(()=>document.querySelector('#presetName')?.value,undefined,{timeout:90000});
  for(const name of ['primary-window','logs','crash-dumps'])assert(fs.statSync(path.join(profile,name)).isDirectory());
  const token=await fetch(url+'/api/settings/token',{method:'POST',headers:{'content-type':'application/json',origin:url},
    body:JSON.stringify({provider:'novelai',token:'synthetic-test-value'})});
  assert.equal(token.status,403);
  assert.match(await token.text(),/review_only|Credential storage/);
  await client.connect(new StdioClientTransport({command:process.execPath,
    args:[path.join(root,'mcp/server.mjs'),'--actor','검수-03'],cwd:root,env}));
  const tools=await listAllTools(client);
  const expected=JSON.parse(fs.readFileSync(path.join(info.dir,'resources/app/mcp/tools.json')));
  assert.deepEqual(tools.map(x=>x.name),expected.map(x=>x.name));
  const status=async()=>{
    const result=await client.callTool({name:'status',arguments:{}});
    assert(!result.isError,result.content[0].text);
    return JSON.parse(result.content[0].text);
  };
  const first=await status(),second=await status();
  assert.equal(first.app_version,info.version);
  assert.equal(first.mcp_version,info.mcp);
  assert(first.mcp_instance&&first.mcp_instance===second.mcp_instance);
  assert.equal(first.app_instance,endpoint.instance);
  console.log(JSON.stringify({version:info.version,mcp:info.mcp,tools:tools.length,statusTwice:true,tokenRejected:true,appWithoutNode:true,ready:true}));
}finally{
  await client.close().catch(()=>{});
  if(page)await page.close().catch(()=>{});
  if(browser)await browser.close().catch(()=>{});
  await waitFor(()=>child.exitCode!==null,100);
  assert(!fs.existsSync(file)&&!fs.existsSync(lock),'Isolated app did not exit cleanly');
}
