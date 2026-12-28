import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {mkdir,mkdtemp,readFile} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {_electron} from 'playwright';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import sharp from 'sharp';

const root=fileURLToPath(new URL('../',import.meta.url));
const readPng=reply=>Buffer.from(reply.images[0].data,'base64');
test('isolated Electron, UI and STDIO agree on brush, model mask, preview and folder', {timeout:120000},async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'media-electron-'));
  const profile=path.join(dir,'isolated');
  const env={
    SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,USERPROFILE:dir,APPDATA:path.join(dir,'AppData','Roaming'),
    LOCALAPPDATA:path.join(dir,'AppData','Local'),TMP:dir,TEMP:dir,NODE:process.execPath,
    CHAESSI_PRIVATE_TEST_PROFILE:profile,CHAESSI_ELECTRON_TEST_DATA:profile,
    CHAESSI_TEST_PROVIDER_MODULE:new URL('./media-next-provider.mjs',import.meta.url).href,
  };
  for(const d of [profile,env.APPDATA,env.LOCALAPPDATA])await mkdir(d,{recursive:true});
  const app=await _electron.launch({args:['tests/electron-fixture.cjs','--background'],env,cwd:root});
  const client=new Client({name:'media-test',version:'1.0.0'});
  t.after(async()=>{
    await client.close();
    await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});
    await app.close().catch(()=>{});
  });
  const page=await app.firstWindow({timeout:15000});
  page.on('pageerror',e=>t.diagnostic(e.message));
  await page.waitForURL(/^http:\/\/127\.0\.0\.1:/);
  page.setDefaultTimeout(8000);
  await app.evaluate(({dialog})=>{
    dialog.showMessageBox=async options=>({response:/workspace_export|generation_submit/.test(options.message)?1:0});
  });
  await client.connect(new StdioClientTransport({command:process.execPath,args:[path.join(root,'mcp','server.mjs'),'--actor','media-test'],env,cwd:root}));
  const {tools}=await client.listTools();
  for(const name of ['workspace_export','prepare_inpaint_mask','image_plan','workspace_read','list_workspace_images'])assert.ok(tools.some(tool=>tool.name===name),name);
  async function call(name,args={}){
    const result=await client.callTool({name,arguments:args});
    if(result.isError)throw Error(name+' '+result.content[0].text);
    return {...result.structuredContent,images:result.content.filter(c=>c.type==='image')};
  }
  const bytes=await sharp({create:{width:512,height:512,channels:4,background:'#00000000'}}).png().toBuffer();
  const data=bytes.toString('base64');
  const file={name:'synthetic.png',mimeType:'image/png',buffer:bytes};
  await call('workspace_edit',{base:'synthetic',params:{seed:22}});
  await call('image_source',{data,mode:'inpaint'});
  const points=[{x:12,y:12},{x:25,y:12},{x:60,y:12}];
  const action={tool:'pen',size:12,color:'#ff000080',points};
  await call('image_canvas',{actions:[action]});
  const painted=readPng(await call('image_read',{from:'canvas'}));
  const pixel=async(png,x=25)=>[...await sharp(png).extract({left:x,top:12,width:1,height:1}).ensureAlpha().raw().toBuffer()];
  assert.deepEqual(await pixel(painted),[255,0,0,128]);
  await call('image_canvas',{actions:[{...action,tool:'fill',color:'#00ff0040',points:[{x:80,y:12}]}]});
  assert.deepEqual(await pixel(readPng(await call('image_read',{from:'canvas'})),80),[0,255,0,64]);
  const stroke={tool:'brush',size:1,points:[{x:7.5,y:0.5}]};
  await call('image_mask',{strokes:[stroke]});
  await call('image_settings',{generationPadding:4});
  const selection=readPng(await call('image_read',{from:'binary'}));
  const mask=readPng(await call('image_read',{from:'generationMask'}));
  assert.ok(!mask.equals(selection));
  assert.ok(mask.equals(readPng(await call('prepare_inpaint_mask'))));
  const plan=await call('image_plan',{tool:'lineart'});
  assert.ok(!plan.prepared_id && plan.local_only);
  const item=await call('workspace_export',{from:'generationMask'});
  assert.ok(mask.equals(readPng(await call('image_read',{file_id:item.file_id}))));
  assert.equal((await call('list_workspace_images')).total,1);
  const review=await call('generation_preview');
  assert.ok(mask.equals(Buffer.from(review.generation_mask_png,'base64')));
  const job=await call('generation_submit',{preview_id:review.preview_id,request_id:'media-synthetic'});
  let state;
  for(let n=0;n<200;n++){
    state=await call('job_status',{id:job.id});
    if(['completed','failed','cancelled'].includes(state.status))break;
    await delay(50);
  }
  assert.equal(state.status,'completed',JSON.stringify(state.error));
  assert.ok(mask.equals(await readFile(path.join(profile,'media-test-mask.png'))));
  const pair=await call('workspace_export',{pair_ids:[state.generation_ids[0]]});
  assert.ok(mask.equals(readPng(await call('image_read',{file_id:pair.file_id,entry:'05_generation-mask.png'}))));
  const wide={...stroke,size:512,points:[{x:256,y:256}]};
  assert.ok((await call('image_mask',{clear:true,strokes:[wide]})).coverage>.7);
  for(const size of [0,513])await assert.rejects(call('image_mask',{strokes:[{...stroke,size}]}));
  await call('composition_edit',{data,strokes:[stroke,wide]});
  assert.equal((await call('composition_export')).draft.brush_size,512);
  t.diagnostic('MCP checks passed including the simulated multipart mask.');
  await page.waitForSelector('#openImageTools',{state:'attached'});
  const labels=await page.evaluate(async()=>{
    const {setLanguage}=await import('/src/ui/i18n.js');
    return ['ko','ja','en'].map(lang=>{
      setLanguage(lang);return document.getElementById('previewGenerationMask').textContent;
    });
  });
  assert.deepEqual(labels,['생성 마스크 확인','生成マスクを確認','Preview generation mask']);
  for(const id of ['maskBrushSize','compositionBrushSize','toolBrushSize']){
    assert.deepEqual(await page.locator('#'+id).evaluate(el=>[el.min,el.max]),['1','512']);
  }
  await page.locator('[data-generation-mode="inpaint"]').dispatchEvent('click');
  await page.locator('#generationSourceInput').setInputFiles(file);
  await page.waitForFunction(()=>document.querySelector('#inpaintMaskCanvas').width===512);
  await page.evaluate(async stroke=>{
    const {paintMaskSegment}=await import('/src/ui/generation-mode-controller.js');
    const p=stroke.points[0];
    paintMaskSegment(document.querySelector('#inpaintMaskCanvas'),p,p,stroke.size,'brush');
    const slider=document.querySelector('#inpaintGenerationPadding');
    slider.value='4';slider.dispatchEvent(new Event('input'));
    document.querySelector('#previewGenerationMask').click();
  },stroke);
  const preview=await page.locator('#mediaPreview img').getAttribute('src');
  assert.ok(mask.equals(Buffer.from(preview.split(',')[1],'base64')));
  await page.locator('#mediaPreview header button').dispatchEvent('click');
  await page.locator('#openImageTools').dispatchEvent('click');
  await page.locator('#toolFile').setInputFiles(file);
  await page.waitForFunction(()=>document.querySelector('#toolCanvas').width===512);
  await page.locator('#toolDraw').dispatchEvent('click');
  await page.locator('#toolAlpha').fill('128');
  await page.locator('#toolBrushSize').fill('12');
  const bounds=await page.locator('#toolCanvas').boundingBox();
  const move=p=>page.mouse.move(bounds.x+p.x*bounds.width/512,bounds.y+p.y*bounds.height/512);
  await move(points[0]);await page.mouse.down();
  await move(points[1]);await move(points[2]);await page.mouse.up();
  const sample=()=>page.locator('#toolCanvas').evaluate(el=>[...el.getContext('2d').getImageData(25,12,1,1).data]);
  assert.deepEqual(await sample(),await pixel(painted));
  await page.locator('#toolUndo').dispatchEvent('click');
  assert.equal((await sample())[3],0);
  await page.locator('#toolRedo').dispatchEvent('click');
  assert.deepEqual(await sample(),await pixel(painted));
  await page.locator('#mediaCleanPreview').dispatchEvent('click');
  const clean=await page.locator('#mediaPreview img').getAttribute('src');
  assert.deepEqual(await pixel(Buffer.from(clean.split(',')[1],'base64')),[255,127,127,255]);
  await page.locator('#mediaPreview header button').dispatchEvent('click');
  await page.locator('#mediaWorkspace summary').dispatchEvent('click');
  await page.waitForFunction(()=>document.getElementById('mediaFiles').options.length===1);
  assert.equal(await page.locator('#mediaFiles').inputValue(),'');
  await page.locator('#mediaSave').dispatchEvent('click');
  await page.waitForFunction(()=>!!document.getElementById('mediaFiles').value);
  assert.equal((await call('list_workspace_images')).total,2);
  const zip=await call('workspace_read',{file_id:pair.file_id});
  await page.locator('#mediaWorkspace input').setInputFiles({name:'pair.zip',mimeType:zip.mimeType,buffer:Buffer.from(zip.data,'base64')});
  await page.waitForFunction(()=>document.querySelector('[data-entry="05_generation-mask.png"]'));
  await page.locator('#mediaFiles').evaluate(select=>{
    select.selectedIndex=[...select.options].findIndex(option=>option.dataset.entry==='05_generation-mask.png');
  });
  await page.locator('#mediaOpen').dispatchEvent('click');
  await page.waitForFunction(()=>document.querySelector('#toolCanvas').getContext('2d').getImageData(0,0,1,1).data[3]===255);
  const reopened=await page.locator('#toolCanvas').evaluate(el=>el.toDataURL().split(',')[1]);
  const rgba=png=>sharp(png).ensureAlpha().raw().toBuffer();
  assert.ok((await rgba(mask)).equals(await rgba(Buffer.from(reopened,'base64'))));
  await page.locator('#toolKind').selectOption('lineart');
  await page.locator('#toolLocalPlan').dispatchEvent('click');
  await page.waitForFunction(()=>document.querySelector('#toolStatus').textContent.startsWith('Offline estimate'));
  assert.equal(await page.locator('#toolRun').isDisabled(),true);
});
