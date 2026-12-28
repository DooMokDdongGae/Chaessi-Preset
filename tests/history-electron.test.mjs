import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,rm} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {_electron} from 'playwright';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import sharp from 'sharp';
import {appendPngText} from '../src/services/generation-png.js';

test('Hidden Electron History saves identical large PNG originals via UI, SDK and selection picker', {timeout:100000}, async t=>{
  const dir = await mkdtemp(path.join(tmpdir(),'history-electron-'));
  const cwd = fileURLToPath(new URL('../',import.meta.url));
  const profile = path.join(dir,'profile'), destination = path.join(dir,'exports');
  const env = {SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,USERPROFILE:dir,
    APPDATA:path.join(dir,'AppData','Roaming'),LOCALAPPDATA:path.join(dir,'AppData','Local'),
    TMP:dir,TEMP:dir,CHAESSI_PRIVATE_TEST_PROFILE:profile,NODE:process.execPath,
    CHAESSI_ELECTRON_TEST_DATA:profile,CHAESSI_TEST_PROVIDER_MODULE:new URL('./image402-provider.mjs',import.meta.url).href};
  for (const folder of [destination,env.APPDATA,env.LOCALAPPDATA]) await mkdir(folder,{recursive:true});
  const app = await _electron.launch({args:['tests/electron-fixture.cjs','--background'],env,cwd});
  const client = new Client({name:'history-test',version:'1.0.0'});
  t.after(async()=>{await client.close();await app.close();await rm(dir,{recursive:true,force:true,maxRetries:5});});
  const page = await app.firstWindow();
  page.setDefaultTimeout(15000);
  // Wait for the isolated loopback server.
  await page.waitForURL(/^http:\/\/127\.0\.0\.1:/);
  await app.evaluate(({dialog},folder)=>{
    dialog.showOpenDialog=async()=>({canceled:false,filePaths:[folder]});
    dialog.showMessageBox=async()=>({response:1});
  },destination);
  assert.equal(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().some(w=>w.isVisible())),false);
  await page.waitForFunction(()=>document.querySelector('#presetName')?.value);
  const original = appendPngText(await sharp({create:{width:3072,height:2048,channels:4,background:'teal'}})
    .png().toBuffer(),'History','synthetic-local-only');
  const data = original.toString('base64');
  const click = selector=>page.locator(selector).evaluate(el=>{if(el.disabled) throw Error(el.id+' disabled');el.click();});
  await page.locator('#preciseReferenceInput').setInputFiles({name:'large.png',mimeType:'image/png',buffer:original});
  await page.waitForSelector('#preciseReferenceList article',{state:'attached'});
  const response = page.waitForResponse(r=>r.url().endsWith('/api/novelai/generate'));
  await click('#generateButton');
  const result = await (await response).json();
  assert.ok(result.ok,JSON.stringify(result.error));
  const id = result.generation.id;
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('#presetName')?.value);
  await click('#loadHistoryButton');
  await page.waitForSelector('[data-generation-id]',{state:'attached'});
  await click('#historyEnterSelectionButton');
  await click('#historySelectAllButton');
  await page.locator('#historySaveRole').evaluate(el=>{el.value='reference';el.dispatchEvent(new Event('change'));});
  assert.equal(await page.locator('#historySaveNumberLabel').evaluate(el=>el.hidden),false);
  await click('#historySaveSelectedButton');
  await page.waitForFunction(()=>!document.querySelector('#historySaveSelectedButton').disabled);
  assert.deepEqual(await readFile(path.join(destination,id+'.reference-0.png')),original);
  await client.connect(new StdioClientTransport({command:process.execPath,
    args:[process.env.CHAESSI_TEST_MCP_SCRIPT || path.join(cwd,'mcp','server.mjs'),'--actor','history-test'],env,cwd}));
  const call = async (name,args={})=>{
    const result = await client.callTool({name,arguments:args});
    if(result.isError)assert.fail(name+' '+result.content[0].text);
    return result.structuredContent;
  };
  await call('workspace_edit',{base:'synthetic',params:{seed:1234}});
  await call('reference_add',{data,fileName:'large.png',type:'style',strength:1});
  const preview = await call('generation_preview');
  const receipt = await call('generation_submit',{request_id:'history-1',preview_id:preview.preview_id});
  let job;
  for(let i=0;i<250;i++) {
    job=await call('job_status',{id:receipt.id});
    if(!['queued','running'].includes(job.status))break;
    await delay(60);
  }
  assert.equal(job.status,'completed',JSON.stringify(job.error));
  const details = await call('library_get',{kind:'history',id:job.generation_ids[0]});
  const [ref] = details.generation.reference_assets;
  assert.equal(ref.original_width,3072);
  assert.deepEqual(await readFile(path.join(profile,ref.image_filename)),original);
});
