import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtemp,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {_electron} from 'playwright';
import sharp from 'sharp';

const cwd=fileURLToPath(new URL('../',import.meta.url));
const make=(width,height,background)=>sharp({create:{width,height,channels:4,background}}).png().toBuffer();
const pixels=picture=>sharp(Buffer.from(picture.data,'base64')).ensureAlpha().raw().toBuffer();

async function fixture(t,dir) {
  const profile=path.join(dir,'isolated');
  const env={SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,USERPROFILE:dir,
    APPDATA:path.join(dir,'AppData','Roaming'),LOCALAPPDATA:path.join(dir,'AppData','Local'),TEMP:dir,TMP:dir,
    NODE:process.execPath,CHAESSI_PRIVATE_TEST_PROFILE:profile,CHAESSI_ELECTRON_TEST_DATA:profile,
    CHAESSI_TEST_PROVIDER_MODULE:new URL('./image402-provider.mjs',import.meta.url).href};
  for(const p of [env.APPDATA,env.LOCALAPPDATA,profile]) await mkdir(p,{recursive:true});
  const app=await _electron.launch({args:['tests/electron-fixture.cjs','--background','--disable-background-timer-throttling','--disable-renderer-backgrounding'],env,cwd,timeout:20000});
  app.process().stderr.on('data',b=>{if(/Error|not found|failed/i.test(String(b))) t.diagnostic(String(b).slice(0,700));});
  const clients=[];
  let closed=false;
  const close=async()=>{
    if(closed) return;
    closed=true;
    for(const client of clients) await client.close();
    await app.close();
  };
  t.after(close);
  const page=await app.firstWindow({timeout:20000});
  page.setDefaultTimeout(12000);
  page.on('pageerror',err=>t.diagnostic(err.message));
  await page.waitForURL(/^http:\/\/127\.0\.0\.1:/);
  await app.evaluate(({dialog,app},profile)=>{
    if(app.getPath('userData')!==profile) throw Error('Expected isolated profile.');
    dialog.showMessageBox=async options=>({response:options.detail?.includes('SHA-256')?1:0});
  },profile);
  const connect=async actor=>{
    const client=new Client({name:'composite-test',version:'1.0.0'});
    clients.push(client);
    await client.connect(new StdioClientTransport({command:process.execPath,args:['mcp/server.mjs','--actor',actor],env,cwd}));
    const names=[],seen=new Set();
    let cursor;
    do {
      assert.ok(!seen.has(cursor),'repeated tool-list cursor');
      seen.add(cursor);
      const page=await client.listTools(cursor?{cursor}:undefined);
      names.push(...page.tools.map(tool=>tool.name));
      cursor=page.nextCursor;
    } while(cursor);
    const current=['composite_edit','composite_read','composite_save','composite_inpaint',
      'review_composite_inpaint','execute_composite_inpaint'];
    const studio=['studio_review_composite_inpaint','studio_execute_composite_inpaint'];
    assert.deepEqual(names.filter(name=>name.includes('composite')).sort(),[...current,...studio].sort());
    return async (name,args={})=>{
      const r=await client.callTool({name,arguments:args});
      if(r.isError) throw Error(name+' '+r.content[0].text);
      return {...r.structuredContent,images:r.content.filter(c=>c.type==='image')};
    };
  };
  return {page,connect,close};
}

async function runMock(call,tool,history_id,settings={}) {
  const {prepared_id}=await call('image_prepare',{tool,history_id,settings,prompt_source:'current'});
  const {id}=await call('image_run',{request_id:'mock-'+tool,prepared_id});
  for(let i=0;i<300;i++) {
    const job=await call('job_status',{id});
    if(job.status==='completed') return job.generation_ids[0];
    if(job.status==='failed') throw Error(JSON.stringify(job.error));
    await delay(50);
  }
  assert.fail('Mock timed out');
}

test('Isolated Electron UI + MCP SDK, local pixels and restart, mock foreground removal and focused inpaint', {timeout:240000},async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'composite-live-'));
  const {page,connect,close}=await fixture(t,dir);
  const call=await connect('composite-a'),other=await connect('composite-b');
  const bg=await make(512,512,'#324461'),fg=await make(256,320,'#ead492aa');
  const layers={asset:{data:bg.toString('base64')},overlay:{data:fg.toString('base64')}};
  const first=await call('composite_edit',layers);
  assert.equal((await other('image_status')).composite.active,false);
  assert.equal((await call('image_status')).composite.sha256,first.sha256);
  const cp=key=>page.locator('[data-cp="'+key+'"]');
  async function wait() {
    await page.waitForSelector('#compositeEditor[open]:not([aria-busy])',{state:'attached'});
    assert.equal(await cp('status').evaluate(n=>n.classList.contains('error')),false,await cp('status').textContent());
  }
  async function click(key){await cp(key).click();await wait();}
  for(const [language,title] of [['ko','이미지 합성'],['ja','画像合成'],['en','Composite']]) {
    await page.selectOption('#uiLanguage',language);
    assert.equal(await page.textContent('#openComposite'),title);
    await page.click('#openComposite');await wait();
    assert.equal(await page.textContent('#compositeEditor h2'),title);
    if(language!=='en') await cp('close').click();
  }
  for(const [key,buffer] of [['asset',bg],['overlay',fg]]) {
    await cp(key+'File').setInputFiles({name:key+'.png',mimeType:'image/png',buffer});
  }
  await click('open');
  assert.ok((await cp('status').innerText()).includes(first.sha256.slice(0,12)));
  const ui=await page.evaluate(async()=> (await import('/src/actions/ui.js')).runAction('composite_read'));
  assert.equal(ui.images[0].data,first.images[0].data);
  await click('flip');await click('undo');await click('redo');
  await click('hide');await click('brush');
  const canvas=page.locator('#compositeEditor canvas');
  await canvas.click();await wait();
  await click('save');await click('resume');
  await click('restore');await click('preview');
  await cp('inpaint').click();
  await page.waitForSelector('#compositeEditor:not([open])',{state:'attached'});
  t.diagnostic('UI/SDK identical preview, localized controls, mask, undo/redo, resume and Inpaint handoff');
  const same={asset:layers.asset,overlay:layers.asset,mask:{data:(await make(512,512,'white')).toString('base64')}};
  const review=await call('review_composite_inpaint',same);
  const saved=await call('execute_composite_inpaint',{review_id:review.review_id});
  assert.equal(saved.sha256,review.sha256);
  assert.equal((await call('composite_inpaint',same)).sha256,saved.sha256);
  await call('workspace_edit',{base:'sunset castle'});
  await call('image_source',{...layers.asset,mode:'image-to-image'});
  const background=(await call('background_save',{name:'sunset'})).item;
  const initialBackground=(await call('background_read',{id:background.id})).images[0];
  assert.ok((await pixels(initialBackground)).equals(await pixels(layers.asset)));
  await call('image_source',{...layers.overlay,mode:'image-to-image'});
  const removal=await runMock(call,'bg-removal');
  const draft=await call('composite_edit',{asset:{background_id:background.id},overlay:{history_id:removal,asset:'variant',index:1},
    transform:{x:294,y:278,angle:9,scale:.34}});
  const final=await call('composite_save',{expected_revision:draft.revision});
  const id=final.history_id;
  await call('image_source',{history_id:id,mode:'image-to-image'});
  await call('image_source',{history_id:id,mode:'inpaint'});
  await call('image_mask',{strokes:[{tool:'brush',size:18,points:[{x:290,y:380}]}]});
  const selection={x:248,y:348,width:96,height:64};
  const after=await runMock(call,'focused-inpaint',id,{selection});
  assert.notEqual(after,id);
  const pair=await call('history_images',{ids:[id,after]});
  const [beforeBytes,afterBytes]=await Promise.all(pair.images.map(pixels));
  assert.equal(beforeBytes.length,afterBytes.length);
  assert.notDeepEqual(beforeBytes,afterBytes);
  for(let y=0;y<512;y++){
    const start=y*512*4;
    const inside=y>=348&&y<412;
    for(const [lo,hi] of inside?[[0,248],[344,512]]:[[0,512]])
      assert.ok(beforeBytes.subarray(start+lo*4,start+hi*4).equals(afterBytes.subarray(start+lo*4,start+hi*4)));
  }
  assert.ok((await call('background_read',{id:background.id})).images[0].data===initialBackground.data);
  assert.ok((await call('image_read',{history_id:id,asset:'source'})).images[0].data===initialBackground.data);
  await close();
  const restarted=await fixture(t,dir);
  const resume=await restarted.connect('composite-a');
  const reopened=await resume('composite_edit',{restore_id:id});
  assert.equal(reopened.sha256,draft.sha256);
  assert.equal((await resume('history_images',{ids:[id,after]})).images.length,2);
});
