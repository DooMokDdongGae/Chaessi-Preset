// Isolated desktop + SDK test. Only the native approval button is simulated.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { _electron } from 'playwright';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { messages } from '../src/ui/translations.js';

const cwd = path.resolve(import.meta.dirname,'..');
const dir = fs.mkdtempSync(path.join(tmpdir(),'desktop-settings-'));
const profile = path.join(dir,'profile');
const home = path.join(dir,'home');
const env = {
  SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,TEMP:dir,TMP:dir,
  USERPROFILE:home,HOME:home,APPDATA:path.join(home,'AppData','Roaming'),LOCALAPPDATA:path.join(home,'AppData','Local'),
  CHAESSI_USER_DATA_DIR:profile,CHAESSI_PRIVATE_TEST_PROFILE:profile,CHAESSI_NEXT_REVIEW:'1',PORT:'0',
  npm_node_execpath:process.execPath,
};
for (const folder of [env.APPDATA,env.LOCALAPPDATA,profile]) fs.mkdirSync(folder,{recursive:true});
let app;
const clients = [];
async function connect(id,readOnly=false) {
  const client = new Client({name:'settings-integration',version:'1.0.0'});
  clients.push(client);
  await client.connect(new StdioClientTransport({command:process.execPath,cwd:dir,env,
    args:[path.join(cwd,'mcp','server.mjs'),'--actor',id,...(readOnly?['--read-only']:[])]}));
  const names = (await client.listTools()).tools.map(t=>t.name);
  assert(names.includes('desktop_get'));
  assert.equal(names.includes('desktop_edit'),!readOnly);
  const call = async(name,args={},error) => {
    const reply = await client.callTool({name,arguments:args},undefined,{timeout:15000});
    if (error) {
      assert.equal(reply.isError,true);
      assert.equal(JSON.parse(reply.content[0].text).type,error);
      return;
    }
    if (reply.isError) throw Error(name+' failed '+JSON.parse(reply.content[0].text).type);
    return reply.structuredContent;
  };
  const a = await call('status'), b = await call('status');
  assert(a.app_instance && a.app_instance===b.app_instance && a.mcp_instance===b.mcp_instance);
  return call;
}
try {
  app = await _electron.launch({cwd,env,args:['.'],timeout:30000});
  const page = await app.firstWindow({timeout:20000});
  page.setDefaultTimeout(12000);
  await page.waitForFunction(()=>document.querySelector('#presetName')?.value && window.desktopPreferences);
  assert.equal(await app.evaluate(({app})=>app.getPath('userData')),profile);
  const ui = () => page.evaluate(()=>window.desktopPreferences.read());
  assert.equal((await ui()).simulated,true);
  await app.evaluate(({dialog})=>{
    if (!process.env.CHAESSI_PRIVATE_TEST_PROFILE) throw Error('Test profile required');
    globalThis.settingsDialogs = [];
    globalThis.settingsDecision = 0;
    const original = dialog.showMessageBox.bind(dialog);
    dialog.showMessageBox = async (...args) => {
      const options = args.at(-1);
      if (!options.message?.endsWith(' · desktop_edit')) return original(...args);
      globalThis.settingsDialogs.push({title:options.title,detail:options.detail,buttons:options.buttons,
        cancel:options.cancelId,default:options.defaultId});
      return {response:globalThis.settingsDecision};
    };
  });
  const dialogs = () => app.evaluate(()=>globalThis.settingsDialogs);
  const decide = response => app.evaluate((_,response)=>{globalThis.settingsDecision=response;},response);
  const call = await connect('settings-test');
  const readOnly = await connect('settings-read',true);
  const get = ()=>call('desktop_get');
  const edit = (key,value,error)=>call('desktop_edit',{key,value},error);
  const initial = await get();
  assert.deepEqual(initial,await ui());
  assert.deepEqual(Object.keys(initial).sort(),['closeToTray','language','launchAtLogin','loginAvailable','simulated']);
  assert.equal(initial.simulated,true);
  assert.deepEqual(initial,await readOnly('desktop_get'));
  await readOnly('desktop_edit',{key:'launchAtLogin',value:true},'permission_denied');
  for (const edit of [{key:'language',value:'fr'},{key:'launchAtLogin',value:'true'},{key:'other',value:false},
    {key:'closeToTray',value:true,approved:true}]) await call('desktop_edit',edit,'invalid_arguments');
  const forbidden = await page.evaluate(async()=>{
    const result = await fetch('/api/actions',{method:'POST',headers:{'content-type':'application/json','x-chaessi-action':'1'},
      body:JSON.stringify({name:'desktop_edit',args:{key:'launchAtLogin',value:true}})});
    return result.status;
  });
  assert.equal(forbidden,409);
  assert.equal((await dialogs()).length,0);
  await edit('launchAtLogin',true,'approval_denied');
  assert.deepEqual(await get(),initial);
  assert.equal((await dialogs()).length,1);
  console.log('PASS isolated desktop and read-only SDK, invalid arguments, HTTP action refusal and approval denial');
  await decide(1);
  const languages = [['ko','en','AI 작업 승인'],['en','ja','Review AI action'],['ja','ko','AI 操作の確認']];
  for (const [lang,next,title] of languages) {
    await page.locator('#uiLanguage').selectOption(lang);
    assert.equal((await get()).language,lang);
    await page.locator('#healthStatus').click();
    await page.locator('#aboutDialog[open]').waitFor();
    assert.equal(await page.locator('#desktopHeading').textContent(),messages['Startup and background'][lang]);
    const changed = await edit('language',next);
    assert.equal(changed.language,next);
    await page.waitForFunction(locale=>document.documentElement.lang===locale && document.querySelector('#uiLanguage').value===locale,next);
    assert.equal(await page.locator('#desktopHeading').textContent(),messages['Startup and background'][next]);
    const last = (await dialogs()).at(-1);
    assert.equal(last.title,title);
    assert.equal(last.cancel,0);
    assert.equal(last.default,0);
    assert.match(last.detail,/settings-test/);
    assert.match(last.detail,/→/);
    assert.deepEqual(await ui(),changed);
    await page.locator('#aboutCloseButton').click();
    console.log('PASS UI to MCP and approved MCP to UI language',lang,next);
  }
  await page.locator('#healthStatus').click();
  for (const key of ['launchAtLogin','closeToTray']) {
    const box = page.locator('#'+key);
    await box.check();
    await page.waitForFunction(k=>!document.getElementById(k).disabled,key);
    const state = await get();
    assert.equal(state[key],true);
    assert.deepEqual(await ui(),state);
    assert.equal((await edit(key,false))[key],false);
    await page.waitForFunction(k=>!document.getElementById(k).checked,key);
    assert.equal((await readOnly('desktop_get'))[key],false);
    console.log('PASS trusted UI and approved MCP change',key);
  }
  assert.equal((await dialogs()).length,6);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(profile,'desktop-public.json'),'utf8')),{closeToTray:false,language:'ko'});
  console.log('PASS exact settings persistence and no real login changes');
} finally {
  for (const client of clients) await client.close();
  if (app) {
    const child = app.process();
    const exited = child.exitCode===null && child.signalCode===null ? new Promise(resolve=>child.once('exit',resolve)) : null;
    await app.close();
    if (exited) await exited;
    assert.equal(child.exitCode,0);
    assert.equal(path.dirname(fs.realpathSync(dir)),fs.realpathSync(tmpdir()));
    fs.rmSync(dir,{recursive:true,maxRetries:4});
    console.log('PASS clean application exit and removal of isolated test profile');
  }
}
