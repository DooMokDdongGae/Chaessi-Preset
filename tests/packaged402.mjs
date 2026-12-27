// Synthetic packaged Windows test. Always uses fresh app, session and Reader profiles.
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,readdir,writeFile,rm} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {_electron as electron} from 'playwright';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';

const dir = path.resolve(process.argv[2] || fileURLToPath(new URL('../dist/win-unpacked',import.meta.url)));
const executablePath = path.join(dir,'Chaessi Preset.exe');
const folder = await mkdtemp(path.join(tmpdir(),'packed402-'));
const env = {
  SystemRoot:process.env.SystemRoot, PATH:process.env.PATH, TEMP:folder, TMP:folder,
  USERPROFILE:folder,LOCALAPPDATA:path.join(folder,'AppData','Local'),APPDATA:path.join(folder,'AppData','Roaming'),CHAESSI_PRIVATE_TEST_PROFILE:path.join(folder,'profile'),
  CHAESSI_TRANSFER_REGISTRY:path.join(folder,'reader'),
};
await mkdir(env.APPDATA,{recursive:true});
await mkdir(env.LOCALAPPDATA,{recursive:true});
const endpoint = path.join(env.CHAESSI_PRIVATE_TEST_PROFILE,'automation-public-endpoint.json');
const launch = () => electron.launch({executablePath,args:['--background'],env,cwd:dir,timeout:30000});
const connect = async actor => {
  const client = new Client({name:'package-check',version:'1.0.0'});
  await client.connect(new StdioClientTransport({
    command:process.execPath,args:[path.join(dir,'resources','app','mcp','server.mjs'),'--actor',actor],
    env,cwd:folder,
  }));
  const call = async (name,args={},image=false) => {
    const result = await client.callTool({name,arguments:args},undefined,{timeout:30000});
    if (result.isError) assert.fail(name+' '+result.content[0].text);
    return image ? result.content[1].data : result.structuredContent;
  };
  return {client,call};
};
async function waitFor(fn) {
  for(let i=0;i<150;i++){
    if (await fn().catch(()=>false)) return;
    await delay(100);
  }
  assert.fail('Condition not ready: '+fn.toString());
}
let app, a, b;
const visible = () => app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().filter(w=>w.isVisible()).length);
try {
  app = await launch();
  const page = await app.firstWindow();
  page.on('pageerror',e=>console.error('page error:',e.message));
  await page.waitForFunction(()=>document.querySelector('#presetName')?.value);
  assert.equal(await visible(),0);
  await waitFor(async()=> (await readdir(path.join(env.CHAESSI_TRANSFER_REGISTRY,'instances'))).some(n=>n.endsWith('.json')));
  const {port} = JSON.parse(await readFile(endpoint));
  console.log('PASS hidden startup and Metadata Reader receiver');
  const initial = await page.locator('#basePrompt').inputValue();
  a = await connect('assistant-a');
  b = await connect('assistant-b');
  const info = await a.call('status');
  assert.equal(info.actor,'assistant-a');
  assert.equal(info.instance,(await a.call('status')).instance);
  assert.equal((await b.call('status')).actor,'assistant-b');
  await a.call('workspace_edit',{base:'synthetic isolated draft'});
  assert.notEqual((await b.call('workspace_get')).preset.prompt_parts.base,'synthetic isolated draft');
  assert.equal(await page.locator('#basePrompt').inputValue(),initial);
  console.log('PASS two packaged STDIO processes, independent drafts, untouched UI');
  const png = await sharp({create:{width:832,height:1216,channels:4,background:'orange'}}).png().toBuffer();
  const data = png.toString('base64');
  await a.call('image_source',{data,mode:'inpaint'});
  assert.equal(await a.call('image_read',{from:'original'},true),data);
  const mask = await a.call('image_mask',{strokes:[{tool:'brush',points:[{x:55,y:55}]}]});
  assert.ok(mask.coverage>0);
  const preview = await a.call('generation_preview');
  assert.ok(preview.payload.model.includes('inpainting'));
  await a.call('image_canvas',{actions:[{tool:'pen',size:4,color:'#123456',points:[{x:14,y:14},{x:45,y:60}]}]});
  const canvas = await a.call('image_read',{from:'canvas'},true);
  const saved = await a.call('image_local_save',{tool:'canvas'});
  const history = Buffer.from(await b.call('history_images',{ids:[saved.generation.id]},true),'base64');
  const record = await b.call('library_get',{kind:'history',id:saved.generation.id});
  const stored = await readFile(path.join(env.CHAESSI_PRIVATE_TEST_PROFILE,record.generation.output.image_filename));
  assert.ok(stored.equals(history),'History bytes must match the stored PNG with its metadata.');
  const pixels = bytes => sharp(bytes).ensureAlpha().raw().toBuffer();
  assert.ok((await pixels(history)).equals(await pixels(Buffer.from(canvas,'base64'))),'Pixels changed during save.');
  assert.equal(await visible(),0);
  assert.equal(await page.locator('#basePrompt').inputValue(),initial);
  console.log('PASS hidden renderer, original bytes, mask, preview, local save and shared History');
  const manual = spawn(executablePath,[],{cwd:folder,env,windowsHide:true,stdio:'ignore'});
  await once(manual,'exit',{signal:AbortSignal.timeout(18000)});
  await waitFor(async()=>await visible()===1);
  assert.equal(JSON.parse(await readFile(endpoint)).port,port);
  await page.locator('#healthStatus').click();
  await page.locator('#closeToTray:enabled').waitFor();
  assert.equal(await page.locator('#closeToTray').isChecked(),false);
  await page.locator('#closeToTray').check();
  await page.locator('#closeToTray:enabled:checked').waitFor();
  await page.locator('#aboutCloseButton').click();
  await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close());
  await waitFor(async()=>await visible()===0);
  assert.equal((await a.call('status')).instance,info.instance);
  assert.equal((await a.call('workspace_get')).preset.prompt_parts.base,'synthetic isolated draft');
  console.log('PASS manual relaunch, single instance, close to tray and continued work');
  await page.evaluate(() => window.addEventListener('beforeunload', event => {
    event.preventDefault();
    event.returnValue = '';
  }, {once:true}));
  await app.evaluate(({app}) => { setTimeout(()=>app.quit(),10); });
  await waitFor(async()=>await visible()===1);
  await app.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows()[0].close());
  await waitFor(async()=>await visible()===0);
  assert.equal((await a.call('status')).instance,info.instance);
  console.log('PASS cancelled quit restores X-to-tray behavior');
  await app.close();
  app=null;
  await assert.rejects(readFile(endpoint));
  app=await launch();
  await (await app.firstWindow()).waitForFunction(()=>document.querySelector('#presetName')?.value);
  assert.equal(await visible(),0);
  assert.equal((await a.call('status')).instance,info.instance);
  assert.equal((await a.call('library_list',{kind:'history'})).total,1);
  assert.notEqual((await a.call('workspace_get')).preset.prompt_parts.base,'synthetic isolated draft');
  const foreign = JSON.stringify({port:JSON.parse(await readFile(endpoint)).port,instance:'another-app'});
  await writeFile(endpoint,foreign);
  await app.close();
  app=null;
  assert.equal(await readFile(endpoint,'utf8'),foreign);
  console.log('PASS preserved a replaced descriptor');
  console.log('PASS full quit, fresh startup, existing adapter, persisted history, transient workspace');
} finally {
  await a?.client.close();
  await b?.client.close();
  await app?.close();
  await rm(folder,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
