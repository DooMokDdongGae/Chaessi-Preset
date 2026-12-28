// Isolated Electron smoke. The desktop CLI and clipboard are never invoked.
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {_electron} from 'playwright';
import {labels} from '../src/ui/ai-connect-text.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const dir=await mkdtemp(path.join(tmpdir(),'connect-ui-'));
const env={TEMP:dir,TMP:dir,USERPROFILE:dir,SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,
  APPDATA:path.join(dir,'AppData','Roaming'),LOCALAPPDATA:path.join(dir,'AppData','Local'),
  CHAESSI_PRIVATE_TEST_PROFILE:path.join(dir,'profile'),CHAESSI_NEXT_REVIEW:'1'};
let app;
try {
  for(const folder of [env.APPDATA,env.LOCALAPPDATA])await mkdir(folder,{recursive:true});
  app=await _electron.launch({cwd:root,args:['.'],timeout:20000,env});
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
  const ko=labels('ko');
  await locale('ko');
  await page.locator('#openAIConnect').click();
  await choose('chatgpt');
  await dialog.getByText(ko.review).waitFor();
  assert.equal(await dialog.locator('#copyAIRequest').count(),0);
  for(const target of ['muse','other']){
    await choose(target);
    await click(ko.connect);
    await dialog.locator('#copyAIRequest').click();
    const text=await page.evaluate(()=>window.copied);
    assert.ok(text.includes('docs/MCP.ko.md') && text.includes('mcp/tools.json'));
    assert.ok(!text.includes(dir));
    await click(ko.remove);
    await click(ko.remove);
    await dialog.getByText(ko.removed).waitFor();
  }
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
  await click(labels('ja').close);
  await page.locator('#openAIConnect').click();
  await page.evaluate(()=>window.failCopy=true);
  await click(labels('ja').copy);
  await dialog.getByText(labels('ja').manual).waitFor();
  assert.equal(await dialog.locator('textarea').evaluate(el=>el.value.slice(el.selectionStart,el.selectionEnd)),labels('ja').first);
  console.log('PASS synthetic setup, cancel, restart, three locales, exact clipboard, reopen, copy failure');
} finally {
  if (app) {
    const closed=app.waitForEvent('close',{timeout:10000});
    await app.evaluate(({app})=>{ setTimeout(()=>app.quit(),20); }).catch(()=>{});
    await closed.catch(()=>app.close());
  }
  await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
