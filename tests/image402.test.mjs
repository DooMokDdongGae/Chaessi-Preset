import test from 'node:test';
import {setTimeout as delay} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {_electron} from 'playwright';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import sharp from 'sharp';
import {appendPngText} from '../src/services/generation-png.js';

const root = fileURLToPath(new URL('../',import.meta.url));
const pick = ({id,version})=>({id,version});
const png = async () => appendPngText(
  await sharp({create:{width:512,height:512,channels:4,background:'teal'}}).png().toBuffer(),
  'Comment', JSON.stringify({prompt:'test, stars',uc:'mist',steps:20,width:512,height:512,seed:42})).toString('base64');

async function fixture(t) {
  const dir = await mkdtemp(path.join(tmpdir(),'image402-'));
  const roaming = path.join(dir,'AppData','Roaming'),local = path.join(dir,'AppData','Local');
  await mkdir(roaming,{recursive:true});
  await mkdir(local,{recursive:true});
  const env = {
    SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,USERPROFILE:dir,APPDATA:roaming,LOCALAPPDATA:local,
    TMP:dir,TEMP:dir,CHAESSI_PRIVATE_TEST_PROFILE:path.join(dir,'isolated'),NODE:process.execPath,
    CHAESSI_ELECTRON_TEST_DATA:path.join(dir,'isolated'),
    CHAESSI_TEST_PROVIDER_MODULE:new URL('./image402-provider.mjs',import.meta.url).href,
  };
  const app = await _electron.launch({args:['tests/electron-fixture.cjs','--background'],env,cwd:root});
  const clients = [];
  t.after(async()=>{
    for (const c of clients) await c.close();
    await app.close();
  });
  const page = await app.firstWindow();
  await page.waitForURL(/^http:\/\/127\.0\.0\.1:/);
  assert.equal(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().some(w=>w.isVisible())),false);
  // Mock the decision only inside this temporary Electron process. The app
  // still constructs its real review and checks the IPC reply and digest.
  await app.evaluate(({app,dialog},profile)=>{
    if(app.getPath('userData')!==profile || process.env.CHAESSI_PRIVATE_TEST_PROFILE!==profile)
      throw Error('Expected isolated image test profile.');
    const reviews=[];
    const allowed=new Set(['background_save','background_spot_save','background_rename','background_delete',
      'reference_save','reference_rename','reference_replace','reference_delete','image_local_save',
      'image_variant','generation_submit','image_run']);
    dialog.showMessageBox=async options=>{
      const name=options.message?.split(' · ').at(-1);
      const digest=options.detail?.match(/^SHA-256  ([a-f0-9]{64})$/m)?.[1];
      const actor=options.detail?.match(/"(assistant-[ab])"/)?.[1];
      const valid=allowed.has(name) && digest && actor && options.type==='warning' &&
        options.defaultId===0 && options.cancelId===0 && options.buttons?.length===2 &&
        !reviews.some(item=>item.digest===digest);
      const approved=Boolean(valid && !(name==='background_save' && !reviews.some(r=>r.name===name)));
      reviews.push({name,digest,actor,approved});
      return {response:approved?1:0};
    };
    globalThis.imageTestReviews=reviews;
  },env.CHAESSI_PRIVATE_TEST_PROFILE);
  async function connect(actor) {
    const client = new Client({name:'image-tests',version:'1.0.0'});
    clients.push(client);
    await client.connect(new StdioClientTransport({
      command:process.execPath,args:[path.join(root,'mcp','server.mjs'),'--actor',actor],env,cwd:root,
    }));
    return async (name,args={})=>{
      const reply=await client.callTool({name,arguments:args}).catch(e=>{throw new Error(name+': '+e.message);});
      if(reply.isError) throw new Error(name+': '+reply.content[0].text);
      return {...reply.structuredContent,images:reply.content.filter(c=>c.type==='image')};
    };
  }
  return {a:await connect('assistant-a'),b:await connect('assistant-b'),app,page};
}

// All provider requests are served by the isolated, network-denying preload.
test('hidden Electron renderer + two SDK streams + local image, library, mask and composition workflows', {timeout:120000},async t=>{
  const {a,b,app,page} = await fixture(t);
  const data=await png();
  async function complete(client,job) {
    for(let i=0;i<250;i++){
      const state=await client('job_status',{id:job.id});
      if(state.status==='completed') return state.generation_ids[0];
      if(state.status==='failed') throw new Error(JSON.stringify(state.error));
      await delay(50);
    }
    assert.fail('Mock job timeout');
  }
  await a('workspace_edit',{base:'stars',params:{seed:42}});
  await a('image_source',{data,fileName:'original.png',mode:'inpaint'});
  assert.equal((await b('image_status')).source,null);
  assert.equal((await a('image_read')).images[0].data,data);
  assert.equal((await a('image_metadata')).import_result.parsed.base_prompt,'test, stars');
  const range = await a('image_read',{offset:4,length:17});
  assert.deepEqual(Buffer.from(range.data,'base64'),Buffer.from(data,'base64').subarray(4,21));
  for(const format of ['webp','jpeg']) {
    const bytes = await sharp(Buffer.from(data,'base64'))[format]().toBuffer();
    await b('image_source',{data:bytes.toString('base64')});
    const picture=(await b('image_read')).images[0];
    assert.equal(picture.mimeType,'image/'+format);
    assert.ok(picture.data===bytes.toString('base64'));
  }
  await assert.rejects(a('image_source',{data:'https://127.0.0.1/'}));
  await assert.rejects(a('image_mask',{strokes:[{tool:'brush',points:[{x:10000000,y:1}]}]}));
  const strokes=[{tool:'brush',points:[{x:62,y:62},{x:106,y:170}],size:48}];
  const {coverage}=await a('image_mask',{strokes});
  assert.ok(coverage>0 && coverage<1);
  const originalMask=(await a('image_read',{from:'binary'})).images[0].data;
  const viaUI=await page.evaluate(async strokes=>{
    const {paintMaskSegment,exportMaskPngBase64}=await import('/src/ui/generation-mode-controller.js');
    const layer=document.createElement('canvas');
    layer.width=layer.height=512;
    const [{points:[from,to],size,tool}]=strokes;
    paintMaskSegment(layer,from,from,size,tool);
    paintMaskSegment(layer,from,to,size,tool);
    return exportMaskPngBase64(layer.getContext('2d').getImageData(0,0,512,512));
  },strokes);
  assert.ok(originalMask === viaUI, 'mask pixels and PNG encoding must match UI');
  await a('image_mask',{strokes:[{...strokes[0],tool:'eraser'}]});
  assert.ok((await a('image_status')).coverage<coverage);
  await a('workspace_undo');
  assert.equal((await a('image_status')).coverage,coverage);
  await a('image_settings',{i2iStrength:.6,i2iNoise:.2,inpaintStrength:.8,generationPadding:12});
  await assert.rejects(a('background_save',{name:'Backdrop',lock:true}),/approval_denied/);
  assert.equal((await b('background_list')).items.length,0);
  assert.equal((await a('image_status')).locked,false);
  const {item:bg}=await a('background_save',{name:'Backdrop',lock:true});
  const backgroundReviews=await app.evaluate(()=>globalThis.imageTestReviews.filter(r=>r.name==='background_save'));
  assert.deepEqual(backgroundReviews.map(r=>[r.actor,r.approved]),[['assistant-a',false],['assistant-a',true]]);
  await assert.rejects(a('image_source',{clear:true}));
  const {mask_id}=await a('background_spot_save',{name:'Spot'});
  const used=await b('background_use',{id:bg.id,mask_id,lock:true});
  assert.equal(used.coverage,coverage);
  assert.ok((await b('image_read',{from:'binary'})).images[0].data===originalMask,'restored spot');
  assert.equal((await b('background_read',{id:bg.id})).images[0].mimeType,'image/png');
  await a('generation_preview');
  const resultId=await complete(a,await a('generation_submit',{request_id:'masked'}));
  const pairs=await a('background_pairs',{ids:[resultId]});
  assert.equal(Buffer.from(pairs.data,'base64').toString('ascii',0,2),'PK');
  await a('background_lock',{lock:false});
  await a('background_rename',{id:bg.id,name:'Backdrop 2'});
  await a('background_delete',{id:bg.id,mask_id});
  await a('background_delete',{id:bg.id});
  assert.equal((await b('background_list')).items.length,0);
  await a('image_settings',{mode:'text-to-image'});
  const card=await a('reference_add',{type:'style',strength:1.25});
  const {item:single}=await a('reference_save',{card_id:card.id,name:'style'});
  assert.equal((await b('reference_asset',{...pick(single),slot:0})).images[0].data,data);
  const renamed=(await b('reference_rename',{...pick(single),name:'new style'})).item;
  await assert.rejects(a('reference_use',pick(single)));
  await a('reference_use',pick(renamed));
  await a('reference_edit',{id:card.id,index:1,enabled:false});
  assert.equal((await a('image_status')).cards[1].id,card.id);
  assert.equal((await a('generation_preview')).cost.reference_anlas,5);
  await a('workspace_edit',{params:{model:'nai-diffusion-5-curated'}});
  await a('image_settings',{mode:'image-to-image'});
  const curated=await a('generation_preview');
  assert.equal(curated.payload.model,'nai-diffusion-5-curated');
  assert.deepEqual(curated.payload.parameters.director_reference_strength_values,[1.25]);
  assert.equal(curated.payload.parameters.director_reference_descriptions[0].caption.base_caption,'style');
  await assert.rejects(a('image_settings',{mode:'inpaint'}));
  await a('workspace_edit',{params:{model:'nai-diffusion-5-full'}});
  await a('image_settings',{mode:'inpaint'});
  assert.equal((await a('generation_preview')).cost.reference_anlas,0);
  await a('image_settings',{mode:'text-to-image'});
  const {item:set}=await a('reference_save',{name:'pair'});
  await b('reference_use',pick(set));
  assert.equal((await b('image_status')).cards.length,2);
  await a('reference_remove',{all:true});
  const replaced=(await b('reference_replace',{...pick(set),name:'updated pair'})).item;
  await a('reference_delete',{items:[pick(replaced),pick(renamed)]});
  assert.equal((await a('reference_list')).items.length,0);
  assert.equal((await b('image_status')).cards.length,2);

  const actions=[
    {tool:'fill',points:[{x:0,y:0}],color:'#272727'},
    {tool:'pen',points:[{x:10,y:10},{x:48,y:48}],color:'#ff0000',size:12},
    {tool:'eraser',points:[{x:10,y:10}],size:8},
    {tool:'crop',x:0,y:0,width:96,height:80},{tool:'resize',width:144,height:120},
  ];
  assert.equal((await a('image_canvas',{actions})).width,144);
  const saved=await a('image_local_save',{tool:'canvas'});
  assert.equal(saved.operation.actual_anlas,0);
  assert.equal((await a('image_read',{history_id:saved.generation.id,asset:'source'})).images[0].data,data);
  await a('image_variant',{id:saved.generation.id,index:0});
  await a('pixel_detect',{from:'canvas'});
  await a('pixel_snap',{from:'canvas',settings:{gridX:4,scale:2,palette:'limit',colors:8}});
  const snap=await a('image_local_save',{tool:'pixel-snap'});
  assert.equal(snap.operation.actual_output_size.width,72);
  await a('image_source',{history_id:snap.generation.id});
  assert.equal((await a('image_status')).source.width,72);
  await a('image_source',{data});
  await a('composition_edit',{edges:[{edge:'left',delta:-64}],strokes,transform:{angle:.05}});
  const {draft}=await a('composition_export');
  assert.equal(draft.recipe.frame.width,576);
  await b('composition_edit',{draft});
  const composed=await b('image_prepare',{tool:'composition'});
  assert.equal(composed.images.length,3);
  assert.equal(composed.plan.expected_output_size.width,576);
  const run={prepared_id:composed.prepared_id,request_id:'composite'};
  await assert.rejects(a('image_run',run));
  const job=await b('image_run',run);
  assert.equal(job.id,(await b('image_run',run)).id);
  const id=await complete(b,job);
  assert.equal((await a('composition_edit',{restore_id:id})).recipe.frame.width,576);
  await a('image_variant',{id,index:1});
  assert.ok((await a('director_tokens',{prompt:'happy'})).tokens>0);
  for(const tool of ['upscale','enhance','max-enhance','lineart','sketch','bg-removal','colorize','emotion','declutter','declutter-keep-bubbles','outpaint','focused-inpaint']) {
    const settings=tool==='outpaint'?{extension:{left:0,right:128,top:0,bottom:0}}:
      tool==='focused-inpaint'?{selection:{x:32,y:32,width:96,height:96}}:{};
    const plan=await a('image_prepare',{tool,settings,prompt_source:'current'});
    assert.equal(plan.plan.tool,tool);
    assert.equal(plan.plan.automatic_retry,false);
    const id=await complete(a,await a('image_run',{prepared_id:plan.prepared_id,request_id:tool}));
    assert.ok(id);
    if(tool==='bg-removal') await a('image_variant',{id,index:2});
  }
  const reviews=await app.evaluate(()=>globalThis.imageTestReviews);
  assert.equal(reviews.filter(r=>!r.approved).length,1);
  assert.equal(new Set(reviews.map(r=>r.digest)).size,reviews.length);
  assert.equal(reviews.filter(r=>r.name==='generation_submit' && r.approved).length,1);
  assert.equal(reviews.filter(r=>r.name==='image_run' && r.approved).length,13);
  t.diagnostic('Isolated approval dialogs: '+reviews.length+' (one rejected, remaining approved)');
  assert.equal(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().some(w=>w.isVisible())),false);
});
