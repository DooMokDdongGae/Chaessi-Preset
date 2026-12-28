import test from 'node:test';
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp, readFile, writeFile, rm, access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import sharp from 'sharp';
import {createGenerationStore, originalReference} from '../src/services/generation-store.js';
import {keepToolReceipt} from '../src/image-tools/receipt.js';
import {saveImageOperation} from '../src/image-tools/store.js';
import {historyRoles} from '../src/services/history-assets.js';
import {appendPngText} from '../src/services/generation-png.js';
import {createDefaultPreset} from '../src/state/preset-schema.js';
import {createEngine} from '../src/automation/engine.js';
import {libraryPage} from '../src/automation/library-history.js';
import {actorFolder} from '../mcp/actor.mjs';
import {exportHistory} from '../electron/history-export.mjs';

const actor = 'history-test';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const png = async (tag,width=24,height=19) => appendPngText(await sharp({
  create:{width,height,channels:4,background:{r:136,g:24,b:42,alpha:0}}
}).png().toBuffer(),'test',tag);
const b64 = bytes => bytes.toString('base64');

async function fixture(t, external = false) {
  const dir = await mkdtemp(path.join(tmpdir(),'next-history-'));
  const cleanup = ()=>rm(dir,{recursive:true,force:true,maxRetries:4});
  if (!external) t.after(cleanup);
  const rootDir = path.join(dir,'profile');
  const generationStore = createGenerationStore({rootDir});
  const target = path.join(dir,'profile Exports',actorFolder(actor));
  return {rootDir,generationStore,target,cleanup};
}

async function operation(rootDir) {
  const files = {};
  for (const role of historyRoles) files[role] = await png('synthetic-'+role);
  const saved = await saveImageOperation(rootDir,{
    plan:{tool:'composition',source:files.source,sourceHash:hash(files.source),
      assets:{image:files.requestSource,mask:files.generationMask},logicalMask:files.mask,
      manualMask:files.manualMask,applyMask:files.applyMask,settings:{},origin:createDefaultPreset({
        prompt_parts:{base:'nested-prompt-sentinel'}})},
    variants:[{bytes:files.image},{bytes:files.variant}]
  });
  files.image = await readFile(path.join(rootDir,saved.image_path));
  return {saved,files};
}

test('History roles, original bytes, chunks, safe preview, index export and unavailable references',async t=>{
  const f = await fixture(t);
  const {saved,files} = await operation(f.rootDir);
  const id = saved.id;
  const run = createEngine({...f,approve:async()=>({approved:true})});
  const invoke = (name,args)=>run(actor,name,args);
  const details = await invoke('library_get',{kind:'history',id,include_prompts:false});
  assert.equal(JSON.stringify(details).includes('nested-prompt-sentinel'),false);
  assert.equal(details.asset_counts.variant,2);
  assert.equal(details.asset_counts.reference,0);
  for (const asset of historyRoles.filter(role=>role!=='reference')) {
    const index = asset==='variant' ? 1 : 0;
    const args = {asset,index};
    const {images,records} = await invoke('history_images',{ids:[id],...args});
    assert.equal(images[0].data,b64(files[asset]));
    assert.equal(records[0].sha256,hash(files[asset]));
    const chunk = await invoke('history_chunk',{id,...args,offset:3,length:22});
    assert.equal(chunk.data,b64(files[asset].subarray(3,25)));
    const result = await invoke('history_export',{ids:[id],...args});
    assert.equal(result.saved,1);
    const suffix = asset==='image' ? '' : '.'+asset+(asset==='variant'?'-1':'');
    assert.deepEqual(await readFile(path.join(f.target,id+suffix+'.png')),files[asset]);
  }
  const uiExport = await run.ui('history_export',{ids:[id],asset:'variant',index:1});
  assert.equal(uiExport.folder,'profile Exports/user');
  assert.deepEqual(await readFile(path.join(f.target,'../user',id+'.variant-1.png')),files.variant);
  await assert.rejects(invoke('history_images',{ids:[id],asset:'source',index:1}));
  await assert.rejects(invoke('history_chunk',{id,asset:'variant',index:2,offset:0,length:1}));
  const preview = await invoke('history_images',{ids:[id],asset:'source',preview:true});
  const pixels = Buffer.from(preview.images[0].data,'base64');
  assert.equal(pixels.includes(Buffer.from('synthetic-source')),false);
  const decoded = await sharp(pixels).raw().toBuffer({resolveWithObject:true});
  assert.equal(decoded.info.width,24);
  assert.ok(decoded.data.every(n=>n===255));
  const sidecar = path.join(f.rootDir,saved.sidecar_path);
  saved.sidecar.precise_reference_usage = [{type:'style'}];
  saved.sidecar.source_assets.source_image_filename = saved.image_path;
  await writeFile(sidecar,JSON.stringify(saved.sidecar));
  await rm(path.join(f.rootDir,saved.sidecar.source_assets.manual_mask_image_filename));
  const reopened = createGenerationStore({rootDir:f.rootDir});
  const {assets} = await reopened.describeGenerationAssets(id);
  assert.equal(assets.find(v=>v.asset==='reference').status,'not_stored');
  assert.equal(assets.find(v=>v.asset==='manualMask').status,'missing');
  assert.equal(assets.find(v=>v.asset==='source').status,'unsafe');
  await assert.rejects(reopened.readGenerationAsset(id,'source'));
  assert.deepEqual(await exportHistory(f.rootDir,f.target,[id],{asset:'source'}),{saved:0,failed:1});
});

test('Category unions are deduplicated before paging and stale snapshots reject changes',()=>{
  const chars = [{id:'1',category:'coat',subCategory:'winter',name:'Z'},
    {id:'2',category:'coat',subCategory:'summer',name:'X'},
    {id:'3',category:'hat',name:'A'}];
  const args = {kind:'character',categories:[{category:'coat',subCategory:'winter'},{category:'hat'},{category:'hat'}],
    language:'ja',limit:1,sort:'name-asc'};
  const first = libraryPage(chars,args);
  assert.equal(first.total,2);
  assert.equal(first.items[0].id,'3');
  const next = {...args,offset:first.next_offset,expected_snapshot:first.snapshot};
  assert.equal(libraryPage(chars,next).items[0].id,'1');
  chars[0].name = 'Changed';
  assert.throws(()=>libraryPage(chars,next),{type:'snapshot_conflict'});
});

test('Approval binds all-history selection and refuses same-count sidecar edits before export',async t=>{
  const f = await fixture(t);
  const {saved} = await operation(f.rootDir);
  const run = createEngine({...f,approve:async({args})=>{
    assert.equal(args.expected_count,1);
    assert.match(args.expected_list_hash,/^[0-9a-f]{64}$/);
    saved.sidecar.image_operation.selected_variant=1;
    await writeFile(path.join(f.rootDir,saved.sidecar_path),JSON.stringify(saved.sidecar));
    return {approved:true};
  }});
  await assert.rejects(run(actor,'history_export',{all:true}),{type:'snapshot_conflict'});
  await assert.rejects(access(f.target),{code:'ENOENT'});
});

test('Reference originals use their own 16,777,216 pixel bound and reject invalid files',async()=>{
  const bytes = await png('full-resolution',4096,4096);
  assert.deepEqual((await originalReference(b64(bytes))).bytes,bytes);
  await assert.rejects(originalReference(b64(await png('too-large',4097,4096))),{type:'invalid_reference_original'});
  await assert.rejects(originalReference(b64(bytes.subarray(0,40))),{type:'invalid_reference_original'});
});

test('Isolated UI endpoint, V5 originals, MCP SDK reads, guarded export, saved patches and revision restore',async t=>{
  const {rootDir,generationStore,target,cleanup} = await fixture(t,true);
  const env = {SystemRoot:process.env.SystemRoot,TEMP:rootDir,TMP:rootDir,CHAESSI_PRIVATE_TEST_PROFILE:rootDir};
  const child = fork(new URL('../server.mjs',import.meta.url),[],{
    windowsHide:true,silent:true,execArgv:['--import',new URL('./mock-401r.mjs',import.meta.url).href],
    env:{...env,PORT:'0',CHAESSI_USER_DATA_DIR:rootDir,CHAESSI_ELECTRON_SERVER:'1',NAI_ACCESS_TOKEN:'synthetic-local-only'}
  });
  const exit = once(child,'exit');
  const client = new Client({name:'history-fixture',version:'1.0.0'});
  t.after(async()=>{await client.close();if(child.connected) child.disconnect();await exit;await cleanup();});
  child.stderr.pipe(process.stderr);
  child.on('message',msg=>{
    if (msg?.channel==='ai-approval') child.send({channel:'ai-approval-result',id:msg.id,digest:msg.digest,approved:true});
  });
  const [{port}] = await Promise.race([once(child,'message',{signal:AbortSignal.timeout(20000)}),
    exit.then(()=>{throw Error('Isolated server startup failed.');})]);
  const post = async body=>{
    const response = await fetch('http://127.0.0.1:'+port+'/api/novelai/generate',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const value = await response.json();
    assert.equal(response.status,200,JSON.stringify(value.error));
    return value.generation.id;
  };
  const preset = createDefaultPreset({params:{model:'nai-diffusion-5-full',effort:'high',width:512,height:512,seed:654321}});
  preset.prompt_parts.base='  original-prompt-sentinel  ';
  const original = await png('original-only',3072,2048);
  const crop = await png('crop-only',1024,1024);
  const ref = {type:'style',strength:1,fidelity:0.7,image_base64:b64(crop)};
  const id = await post({preset,mode:'text-to-image',precise_references:[
    ref,{enabled:false},{...ref,original_image_base64:b64(original)}]});
  const record = await generationStore.getGeneration(id);
  assert.equal(record.reference_assets.length,2);
  const selected = record.reference_assets[1];
  assert.equal(selected.original_width,3072);
  assert.equal(selected.transmitted_width,1024);
  assert.equal(selected.sha256,hash(original));
  assert.deepEqual(await generationStore.readGenerationAsset(id,'reference',0),crop);
  assert.deepEqual(await generationStore.readGenerationAsset(id,'reference',1),original);
  const wire = await readFile(path.join(rootDir,'1-director_ref_0.png'));
  assert.deepEqual(await readFile(path.join(rootDir,selected.request_image_filename)),wire);
  assert.equal(wire.includes(Buffer.from('original-only')),false);
  assert.equal(wire.includes(Buffer.from('crop-only')),false);
  assert.equal(JSON.stringify(record).includes(b64(original)),false);
  const source = await png('source-only',512,512);
  const mask = appendPngText(await sharp({create:{width:512,height:512,channels:3,background:'white'}}).png().toBuffer(),'mask','mask-only');
  const painted = await post({preset,mode:'inpaint',mode_state:{mode:'inpaint',width:512,height:512,
    source_image_base64:b64(source),mask_image_base64:b64(mask),strength:0.5,generation_padding:16}});
  assert.deepEqual(await generationStore.readGenerationAsset(painted,'source'),source);
  assert.deepEqual(await generationStore.readGenerationAsset(painted,'mask'),mask);
  assert.deepEqual(await generationStore.readGenerationAsset(painted,'requestSource'),await readFile(path.join(rootDir,'2-image.png')));
  assert.deepEqual(await generationStore.readGenerationAsset(painted,'generationMask'),await readFile(path.join(rootDir,'2-mask.png')));
  const script = process.env.CHAESSI_TEST_MCP_SCRIPT || fileURLToPath(new URL('../mcp/server.mjs',import.meta.url));
  await client.connect(new StdioClientTransport({command:process.execPath,args:[script,'--actor',actor],env,cwd:rootDir}));
  const raw = (name,args)=>client.callTool({name,arguments:args});
  const call = async (name,args)=>{
    const result = await raw(name,args);
    if (result.isError) assert.fail(name+' '+result.content[0].text);
    return result.structuredContent;
  };
  const list = await call('library_list',{kind:'history',limit:1});
  assert.equal(list.total,2);
  assert.equal((await call('library_list',{kind:'history',offset:1,expected_snapshot:list.snapshot})).items.length,1);
  const info = await call('library_get',{kind:'history',id,include_prompts:false});
  assert.equal(info.asset_counts.reference,2);
  assert.ok(!JSON.stringify(info).includes('original-prompt-sentinel'));
  const selector = {asset:'reference',index:1};
  const images = await raw('history_images',{ids:[id],...selector});
  assert.equal(images.content[1].data,b64(original));
  const view = await raw('history_images',{ids:[id],...selector,preview:true});
  assert.equal((await sharp(Buffer.from(view.content[1].data,'base64')).metadata()).width,512);
  const part = await call('history_chunk',{id,...selector,offset:12,length:50});
  assert.equal(part.sha256,hash(original));
  assert.equal(part.data,b64(original.subarray(12,62)));
  assert.equal((await raw('history_export',{all:true,expected_count:1})).isError,true);
  assert.equal((await raw('history_export',{all:true,expected_list_hash:'0'.repeat(64)})).isError,true);
  await assert.rejects(access(target),{code:'ENOENT'});
  const result = await call('history_export',{all:true,expected_count:list.total,expected_list_hash:list.list_hash,...selector});
  assert.deepEqual([result.saved,result.failed],[1,1]);
  assert.deepEqual(await readFile(path.join(target,id+'.reference-1.png')),original);
  const thumbnail = {data:b64(await png('thumb')),mimeType:'image/png'};
  const {preset:created} = await call('library_create',{kind:'preset',name:'first',data:preset,thumbnail});
  const key = {kind:'preset',id:created.metadata.id};
  const {preset:edited} = await call('library_update',{...key,updated_at:created.metadata.updated_at,
    patch:{name:'second',prompt_parts:{base:'new-prompt'}}});
  assert.equal(edited.params.seed,preset.params.seed);
  const {revision_id} = (await call('library_revisions',{id:key.id})).items[0];
  const {preset:restored} = await call('library_update',{...key,updated_at:edited.metadata.updated_at,revision_id});
  assert.equal(restored.prompt_parts.base,preset.prompt_parts.base);
  assert.equal((await raw('library_thumbnail',key)).content[1].data,thumbnail.data);
  const {preset:base} = await call('library_create',{kind:'base',name:'saved',data:{prompt:'positive',undesired:'negative'}});
  const edit = {kind:'base',id:base.id,updated_at:base.updated_at,patch:{prompt:'edited'}};
  const changed = (await call('library_update',edit)).preset;
  assert.equal(changed.prompt,'edited');
  assert.equal(changed.undesired,'negative');
  assert.equal((await raw('library_update',edit)).isError,true);
  await call('history_delete',{ids:[id]});
  await assert.rejects(access(path.join(rootDir,selected.request_image_filename)),{code:'ENOENT'});
  assert.equal((await raw('library_list',{kind:'history',expected_snapshot:list.snapshot})).isError,true);
  assert.deepEqual(await generationStore.readGenerationAsset(painted,'source'),source);
});
test('A damaged attachment path cannot remove another History record', async t=>{
  const {rootDir,generationStore} = await fixture(t);
  const {saved} = await operation(rootDir);
  const other = await operation(rootDir);
  saved.sidecar.source_assets.request_source_image_filename = other.saved.image_path;
  await writeFile(path.join(rootDir,saved.sidecar_path),JSON.stringify(saved.sidecar));
  await assert.rejects(generationStore.deleteGeneration(saved.id),{type:'invalid_generation_path'});
  assert.deepEqual(await generationStore.readGenerationAsset(other.saved.id),other.files.image);
  assert.deepEqual(await generationStore.readGenerationAsset(saved.id),await readFile(path.join(rootDir,saved.image_path)));
});

test('Capture receipts are bound to the saved operation and never deleted by another record',async t=>{
  const {rootDir,generationStore} = await fixture(t);
  const source = await png('shared-input');
  async function save() {
    const plan = {tool:'upscale',source,sourceHash:hash(source),settings:{},assets:{image:source},payload:{image:'image'}};
    plan.receiptFiles = await keepToolReceipt(rootDir,plan,Buffer.from('synthetic'),{},1);
    return saveImageOperation(rootDir,{plan,variants:[{bytes:source}]});
  }
  const a = await save(), b = await save();
  const foreign = b.sidecar.image_operation.provider_receipt_files;
  assert.ok(foreign.every(file=>path.basename(file).startsWith(b.id+'.receipt-')));
  const write = item=>writeFile(path.join(rootDir,item.sidecar_path),JSON.stringify(item.sidecar));
  const own = a.sidecar.image_operation.provider_receipt_files;
  a.sidecar.image_operation.provider_receipt_files=foreign;
  await write(a);
  await assert.rejects(generationStore.deleteGeneration(a.id),{type:'invalid_generation_path'});
  // Independent-ID receipts used in older records also need ownership checks.
  delete a.sidecar.image_operation.provider_receipt_id;
  await write(a);
  await assert.rejects(generationStore.deleteGeneration(a.id),{type:'invalid_generation_path'});
  for (const file of [...foreign,...own]) await access(path.join(rootDir,file));
  a.sidecar.image_operation.provider_receipt_files=own;
  await write(a);
  await generationStore.deleteGeneration(a.id);
  for (const file of own) await assert.rejects(access(path.join(rootDir,file)),{code:'ENOENT'});
  for (const file of foreign) await access(path.join(rootDir,file));
  const legacy = await keepToolReceipt(rootDir,{tool:'upscale',source,sourceHash:hash(source),
    settings:{},assets:{image:source},payload:{image:'image'}},Buffer.from('legacy'),{},1);
  b.sidecar.image_operation.provider_receipt_files=legacy;
  delete b.sidecar.image_operation.provider_receipt_id;
  await write(b);
  await generationStore.deleteGeneration(b.id);
  for (const file of legacy) await assert.rejects(access(path.join(rootDir,file)),{code:'ENOENT'});
  for (const file of foreign) await access(path.join(rootDir,file));
});
