// Isolated Electron smoke. The desktop CLI and clipboard are never invoked.
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
const {_electron}=createRequire(import.meta.url)(process.env.CHAESSI_PLAYWRIGHT||'playwright');
import {labels} from '../src/ui/ai-connect-text.js';
import {createConnections} from '../electron/ai-connect.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const dir=await mkdtemp(path.join(tmpdir(),'connect-ui-'));
const env={TEMP:dir,TMP:dir,USERPROFILE:dir,SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,
  APPDATA:path.join(dir,'AppData','Roaming'),LOCALAPPDATA:path.join(dir,'AppData','Local'),
  CHAESSI_PRIVATE_TEST_PROFILE:path.join(dir,'profile'),CHAESSI_NEXT_REVIEW:'1'};
let app;
try {
  for(const folder of [env.APPDATA,env.LOCALAPPDATA,env.CHAESSI_PRIVATE_TEST_PROFILE])await mkdir(folder,{recursive:true});
  if(process.platform==='win32'){
    const ps=path.join(env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
    execFileSync(ps,['-NoProfile','-NonInteractive','-Command',
      "if([Environment]::GetFolderPath('ApplicationData') -ne $env:APPDATA -or [Environment]::GetFolderPath('LocalApplicationData') -ne $env:LOCALAPPDATA){throw 'Invalid isolated Windows folders'}"],
      {windowsHide:true,env});
  }
  app=await _electron.launch({cwd:root,args:['.'],timeout:20000,env,executablePath:process.env.CHAESSI_ELECTRON});
  const page=await app.firstWindow({timeout:15000});
  page.on('pageerror',error=>console.error(error.message));
  page.setDefaultTimeout(8000);
  await page.locator('#openAIConnect').waitFor();
  await page.evaluate(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{
      if (window.failCopy)throw Error('copy unavailable');
      window.copied=text;
    }}});
  });
  const dialog=page.locator('#aiConnectDialog');
  const choose=target=>dialog.locator('[data-target="'+target+'"]').click();
  const click=text=>dialog.getByRole('button',{name:text,exact:true}).click();
  const locale=lang=>page.evaluate(async locale=>(await import('/src/ui/i18n.js')).setLanguage(locale),lang);
  const capture=async id=>{
    if(process.env.CHAESSI_CONNECT_UI_CAPTURE)await dialog.screenshot({path:path.join(process.env.CHAESSI_CONNECT_UI_CAPTURE,id+'.png')});
  };
  const ko=labels('ko');
  await locale('ko');
  await page.locator('#openAIConnect').click();
  await dialog.getByText(ko.waiting).waitFor({state:'hidden'});
  assert.equal(await dialog.locator('[role=alert],.ai-error').count(),0);
  await choose('chatgpt');
  await dialog.getByText(ko.review).waitFor();
  assert.equal(await dialog.locator('#copyAIRequest').count(),0);
  for(const lang of ['ko','en','ja']){
    await locale(lang);
    const t=labels(lang);
    for(const target of ['muse','other']){
      const muse=target==='muse';
      const guide=muse?t.museGuide:t.otherGuide;
      await choose(target);
      await dialog.getByText(guide,{exact:true}).waitFor();
      assert.equal(await dialog.locator('#copyAIRequest').count(),0);
      assert.equal(await dialog.getByRole('checkbox').isChecked(),true);
      await capture(lang+'-'+target+'-start');
      await click(t.connect);
      await dialog.getByText(muse?t.askMuseCopy:t.ask,{exact:true}).waitFor();
      assert.ok(await dialog.getByText(guide,{exact:true}).isVisible());
      assert.equal(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
      const expected=await dialog.locator('textarea').inputValue();
      assert.ok(expected.startsWith(t.intro+'\n'+(muse?t.museText:t.otherText)));
      await capture(lang+'-'+target+'-copy');
      await click(muse?t.askMuse:t.request);
      const text=await page.evaluate(()=>window.copied);
      assert.equal(text,expected);
      assert.ok(text.includes('/main/docs/MCP.'+lang+'.md') && text.includes('/v5.0.0/mcp/tools.json'));
      assert.ok(text.includes('--read-only') && !text.includes(dir));
      await click(t.remove);
      await click(t.remove);
      await dialog.getByText(t.removed).waitFor();
    }
  }
  await locale('ko');
  console.log('PASS isolated live IPC, operational guard, Muse / other copy and disconnect');
  // Synthetic successful registration replies exercise the real UI without a client.
  await app.evaluate(({BrowserWindow})=>{
    const ipc=BrowserWindow.getAllWindows()[0].webContents.ipc;
    ipc.removeHandler('desktop:ai-connect');
    let active=false;
    ipc.handle('desktop:ai-connect',(_,op)=>{
      if (op==='read')return {selected:active?'chatgpt':undefined};
      if (op==='connect')active=true;
      return active?{status:'pending',active,setup:op==='connect'}:{status:'ready'};
    });
  });
  await choose('chatgpt');
  await click(ko.cancel);
  assert.equal(await dialog.isVisible(),false);
  await page.locator('#openAIConnect').click();
  await choose('chatgpt');
  await click(ko.connect);
  await dialog.getByText(ko.restart).waitFor();
  for(const lang of ['ko','en','ja']){
    const t=labels(lang);
    await locale(lang);
    await dialog.getByText(t.done).waitFor();
    await click(t.copy);
    assert.equal(await page.evaluate(()=>window.copied),t.first);
    await dialog.getByText(t.copied).waitFor();
    assert.equal(await dialog.getByText(t.verified).count(),0);
    assert.equal(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  }
  await page.evaluate(()=>window.failCopy=true);
  await click(labels('ja').copy);
  await dialog.getByText(labels('ja').manual).waitFor();
  assert.equal(await dialog.locator('textarea').evaluate(el=>el.value.slice(el.selectionStart,el.selectionEnd)),labels('ja').first);
  console.log('PASS synthetic setup, cancel, restart, three locales, exact clipboard, copy failure');
  await click(labels('ja').close);
  await page.evaluate(()=>window.failCopy=false);
  const open=()=>page.locator('#openAIConnect').click();
  const fixture=data=>app.evaluate(({BrowserWindow},data)=>{
    const ipc=BrowserWindow.getAllWindows()[0].webContents.ipc;
    ipc.removeHandler('desktop:ai-connect');
    globalThis.connectCalls=[];
    ipc.handle('desktop:ai-connect',(_,op,id,option)=>{
      globalThis.connectCalls.push([op,id??null]);
      if(op==='read')return data.initial;
      if(op==='check')return data[id]??{status:'ready'};
      if(op==='confirm' && id==='other' && option==='fixture')return {active:true,status:'verified'};
      return {error:'invalid'};
    });
  },data);
  const calls=()=>app.evaluate(()=>globalThis.connectCalls);
  const quiet=async(t,label)=>{
    await dialog.getByText(label,{exact:true}).waitFor();
    assert.equal(await dialog.locator('strong.ai-status').textContent(),label);
    assert.equal(await dialog.locator('textarea,#copyAIRequest,.ai-restart').count(),0);
    const contents=await dialog.textContent();
    for(const hidden of ['work','restart','confirm','answer','verify','cached','done','ask','copy','askMuse','museGuide','otherGuide','askMuseCopy']){
      assert.ok(!contents.includes(t[hidden]),hidden+' should be hidden');
    }
    assert.equal(await dialog.locator('[data-target]').count(),3);
    assert.ok(await dialog.getByRole('button',{name:t.remove,exact:true}).isVisible());
    assert.ok(await dialog.getByRole('button',{name:t.check,exact:true}).isVisible());
  };
  // Feed the actual backend's read/check results to the window. Only the local
  // registration and response evidence are fixtures. Checking must not persist.
  const serviceDir=await mkdtemp(path.join(dir,'evidence-'));
  let observed=false,installed=true,broken=false,writes=0;
  const service=createConnections({
    profile:serviceDir,
    desktop:async()=>({current:async()=>{
      if(broken)throw Object.assign(Error('fixture'),{reason:'entry'});
      return installed?{actor:'ui-local',readOnly:true}:undefined;
    }}),
    observe:async(_,id)=>observed?{actor:id==='muse'?'ui-relay':'ui-local',
      appVersion:'5.0.0',mcpVersion:'5.0.0',appInstance:'app',mcpInstance:'fixture'}:null,
    persist:async()=>{writes++;},
  });
  const initial=await service('read');
  assert.equal(initial.selected,'chatgpt');
  const registered=await service('check','chatgpt');
  assert.equal(registered.status,'registered');
  observed=true;
  const verified=await service('check','chatgpt');
  const relay=await service('check','muse');
  for(const reply of [verified,relay])assert.equal(reply.status,'verified');
  installed=false;
  const museOnly=await service('read');
  assert.equal(museOnly.selected,'muse');
  broken=true;
  const repair=await service('check','chatgpt');
  assert.equal(repair.error,'entry');
  observed=false;
  const none=await service('read');
  assert.equal(none.selected,undefined);
  assert.deepEqual(none.known,[]);
  assert.equal(writes,0);
  console.log('PASS backend read/check, no selection, registered vs live, relay only, broken entry and zero writes');
  for(const lang of ['ko','en','ja']){
    await locale(lang);
    const t=labels(lang);
    await fixture({initial:none});
    await open();
    await dialog.getByText(t.waiting).waitFor({state:'hidden'});
    assert.equal(await dialog.locator('[aria-pressed=true],.ai-error,.ai-status,textarea').count(),0);
    assert.deepEqual(await calls(),[['read',null]]);
    await click(t.close);
    await fixture({initial:{known:initial.known},chatgpt:registered,muse:relay});
    await open();
    await quiet(t,t.registered);
    assert.deepEqual(await calls(),[['read',null],['check','chatgpt']]);
    await capture(lang+'-registered');
    await choose('muse');
    await quiet(t,t.verified);
    await capture(lang+'-muse');
    await click(t.close);
    await fixture({initial,chatgpt:verified});
    await open();
    await quiet(t,t.verified);
    assert.deepEqual(await calls(),[['read',null],['check','chatgpt']]);
    await capture(lang+'-connected');
    await click(t.remove);
    await click(t.cancel);
    await quiet(t,t.verified);
    await click(t.close);
    await fixture({initial:museOnly,muse:relay,chatgpt:repair});
    await open();
    await quiet(t,t.verified);
    assert.deepEqual(await calls(),[['read',null],['check','muse']]);
    await choose('chatgpt');
    await dialog.getByText(t.repair,{exact:true}).waitFor();
    assert.equal(await dialog.locator('[role=alert]').textContent(),t.entry);
    assert.equal(await dialog.locator('textarea,#copyAIRequest').count(),0);
    await capture(lang+'-repair');
    await click(t.close);
    await fixture({initial:{selected:'other',known:['chatgpt']},other:{...verified,status:'answer'}});
    await open();
    await click(t.confirm);
    await dialog.getByText(t.verified,{exact:true}).waitFor();
    await click(t.request);
    assert.ok((await page.evaluate(()=>window.copied)).includes('docs/MCP.'+lang+'.md'));
    await click(t.close);
    console.log('PASS',lang,'empty, registered, verified ChatGPT/Muse, automatic read/check, repair, other confirmation and copy');
  }
} finally {
  if (app) {
    const closed=app.waitForEvent('close',{timeout:10000});
    await app.evaluate(({app})=>{ setTimeout(()=>app.quit(),20); }).catch(()=>{});
    await closed.catch(()=>app.close());
  }
  await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
