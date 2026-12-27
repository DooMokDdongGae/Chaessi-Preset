// Usage: node tests/packaged404.mjs <win-unpacked> <staged-mcp> [actor ...]
// Never use the installed app or an existing user profile in this test.
import assert from 'node:assert/strict';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {_electron} from 'playwright';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';

const [runtime,staged,...extra] = process.argv.slice(2);
const executablePath = path.resolve(runtime,'Chaessi Preset.exe');
const script = path.resolve(staged,'server.mjs');
const actors = ['assistant-a','한글','日本語','Art_01',...extra];
const folder = await mkdtemp(path.join(tmpdir(),'public404-'));
const env = {
  TEMP:folder,TMP:folder,USERPROFILE:folder,SystemRoot:process.env.SystemRoot,
  PATH:path.join(process.env.SystemRoot,'System32'),APPDATA:path.join(folder,'AppData','Roaming'),
  LOCALAPPDATA:path.join(folder,'AppData','Local'),CHAESSI_PRIVATE_TEST_PROFILE:path.join(folder,'시험 프로필'),
  CHAESSI_TRANSFER_REGISTRY:path.join(folder,'reader'),PORT:'0',
};
for(const p of [env.APPDATA,env.LOCALAPPDATA,env.CHAESSI_PRIVATE_TEST_PROFILE]) await mkdir(p,{recursive:true});
const legacy = path.join(env.CHAESSI_PRIVATE_TEST_PROFILE,'automation-endpoint.json');
const endpoint = path.join(env.CHAESSI_PRIVATE_TEST_PROFILE,'automation-public-endpoint.json');
const untouched = '{"unrelated":"not an MCP endpoint"}';
await writeFile(legacy,untouched);
const clients = [];
let app;
async function connect(actor) {
  const client = new Client({name:'isolated-test',version:'1.0.0'});
  clients.push(client);
  await client.connect(new StdioClientTransport({command:process.execPath,args:[script,'--actor',actor],cwd:folder,env}));
  const call = async(name,args={})=>{
    const result=await client.callTool({name,arguments:args});
    assert.ok(!result.isError,name);
    return result.structuredContent;
  };
  return {client,call};
}
try {
  const visible=spawnSync(path.join(env.PATH,'where.exe'),['node.exe'],{env,windowsHide:true,cwd:folder});
  assert.equal(visible.status,1);
  app=await _electron.launch({executablePath,args:[],cwd:runtime,env,timeout:30000});
  const page=await app.firstWindow();
  await page.waitForFunction(()=>document.querySelector('#presetName')?.value);
  assert.equal(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isVisible()),true);
  assert.equal(await readFile(legacy,'utf8'),untouched);
  await page.locator('[data-workbench-pane="edit"]').first().evaluate(el=>el.click());
  await page.locator('#basePrompt').fill('UI only before any connection');
  await page.locator('#addCharacterButton').click();
  assert.equal(await page.locator('[data-character-field="name"]').first().inputValue(),'Character 1');
  console.log('PASS fresh profile, manual start, ordinary editor with no Node in PATH and no MCP client');
  const connections=await Promise.all(actors.map(connect));
  await Promise.all(connections.map(async({client,call},i)=>{
    const before=await call('status');
    assert.equal(before.actor,actors[i].normalize('NFC'));
    assert.equal(before.app_version,'4.0.4');
    assert.equal(before.mcp_version,'1.1.0');
    assert.equal((await call('status')).instance,before.instance);
    assert.equal((await client.listTools()).tools.length,78);
    for(const kind of ['preset','character','history']) assert.equal((await call('library_list',{kind})).total,0);
    await call('workspace_edit',{base:'isolated '+i});
  }));
  for(const [i,{call}] of connections.entries()) assert.equal((await call('workspace_get')).preset.prompt_parts.base,'isolated '+i);
  assert.equal(await page.locator('#basePrompt').inputValue(),'UI only before any connection');
  console.log('PASS standalone Node adapter and '+connections.length+' distinct clients, versions, repeated status and isolated drafts');
  await app.close();
  app=null;
  await assert.rejects(readFile(endpoint),{code:'ENOENT'});
  assert.equal(await readFile(legacy,'utf8'),untouched);
  const disconnected=await clients[0].callTool({name:'status',arguments:{}});
  assert.equal(disconnected.isError,true);
  assert.equal(JSON.parse(disconnected.content[0].text).type,'connection_failed');
  console.log('PASS endpoint separation, clean shutdown, no fallback to the other descriptor');
}finally{
  await Promise.all(clients.map(c=>c.close()));
  await app?.close();
  if(path.dirname(folder)===path.resolve(tmpdir()) && path.basename(folder).startsWith('public404-')) {
    await rm(folder,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  }
}
