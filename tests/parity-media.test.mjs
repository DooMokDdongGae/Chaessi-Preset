import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,writeFile,link} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {deflateSync,gzipSync} from 'node:zlib';
import sharp from 'sharp';
import {operations} from '../src/studio/media.studio.js';
import {sha} from '../src/studio/media-files.js';
import {imageAction,imageWorkspace} from '../src/automation/image.js';
import {saveMedia} from '../src/automation/media-workspace.js';
import {createBackgroundLibrary} from '../src/services/background-library.js';
import {handleBackgroundRoute} from '../src/services/background-library-route.js';
import {buildPairEntries,createStoredZip,PAIR_FILES,PAIR_README,crc32} from '../src/services/background-pair-export.js';
import {appendPngText} from '../src/services/generation-png.js';
import {parseNovelAiPngMetadata} from '../src/importers/nai-metadata.js';
import {parseWebpMetadataAsync} from '../src/importers/webp-metadata.js';
import {detectPixelGrid} from '../src/image-tools/pixel-snap-core.js';

const get=name=>operations.find(o=>o.name===name);
const png=(background='teal',width=32,height=32)=>sharp({create:{width,height,channels:4,background}}).png().toBuffer();
const sample={params:{model:'nai-diffusion-5-full',seed:123,width:512,height:512,effort:'medium'},
  prompt_parts:{base:'  1.2::blue::  ',undesired:'clouds',characters:[{prompt:'hi',undesired:'rain',enabled:false}]}};
const text=JSON.stringify(sample);

async function fixture(){
  const rootDir=await mkdtemp(path.join(tmpdir(),'parity-media-'));
  const library=createBackgroundLibrary({rootDir});
  const ctx={rootDir,actor:'example',ws:imageWorkspace(),backgroundLibrary:library,
    checkpoint(){assert.fail('Unexpected edit');},
    async api(method,route,body){
      if(route.startsWith('/data/backgrounds/'))return readFile(path.join(rootDir,route));
      let result;
      await handleBackgroundRoute({
        req:{method,headers:{host:'127.0.0.1'}},res:{setHeader(){}},url:new URL(route,'http://127.0.0.1'),
        library,readJsonBody:async()=>body,sendJson:(_,status,data)=>{assert.equal(status,200);result=data;},
      });
      return result;
    },
    call(name,args){return imageAction(name,args,ctx);},
  };
  const save=async bytes=>(await saveMedia(ctx,bytes)).name;
  const run=(name,args={})=>get(name).run(args,ctx);
  async function review(name,args){
    const before=structuredClone(ctx.ws);
    const inventory=await library.list();
    const data=await get(name).review(args,ctx);
    assert.deepEqual(await get(name).review(args,ctx),data);
    assert.deepEqual(ctx.ws,before);
    assert.deepEqual(await library.list(),inventory);
    return data;
  }
  const commit=async(name,args)=>get(name).execute(args,ctx,await review(name,args));
  return {ctx,save,run,review,commit,folder:path.join(rootDir,'media-'+sha(ctx.actor))};
}

test('46–53 · reviewed PNG save, duplicate pixels, snapshot, rename, named mask, both exports and deletion',async()=>{
  const {ctx,save,run,review,commit}=await fixture();
  const before=structuredClone(ctx.ws);
  const blue=await png(),asset=await save(blue);
  const add={asset,name:'  Ocean  '};
  const first=await review('save_background',add);
  assert.equal(first.existing,null);
  assert.deepEqual(await readdir(ctx.rootDir),['media-'+sha(ctx.actor)]);
  const {item,duplicate}=await commit('save_background',add);
  assert.equal(duplicate,false);assert.equal(item.name,'Ocean');assert.equal(item.sha256,first.normalized_sha256);
  const {id}=item;
  const same=await save(appendPngText(blue,'Label','metadata'));
  const second=await commit('save_background',{asset:same,name:'Other'});
  assert.equal(second.duplicate,true);assert.deepEqual(second.item,item);
  const bg=await run('get_background',{id});
  assert.match(bg.revision_sha256,/^[0-9a-f]{64}$/);
  const list=await run('list_backgrounds',{limit:1});
  assert.deepEqual(list.items,[item]);assert.equal(list.total,1);
  assert.deepEqual((await run('list_backgrounds',{offset:1,limit:1})).items,[]);
  assert.equal((await commit('rename_background',{id,name:'Sky'})).name,'Sky');
  assert.notEqual((await run('list_backgrounds')).snapshot,list.snapshot);
  const spot={id,name:'subject',asset:await save(await png('white'))};
  const result=await commit('add_background_mask',spot);
  const mask_id=result.masks[0].id;
  assert.equal(result.masks[0].coverage,1);
  assert.equal(result.masks[0].name,'subject');
  for(const args of [{id},{id,mask_id}]){
    const check=await review('export_background',args);
    const file=await commit('export_background',args);
    assert.equal(file.sha256,check.sha256);
    assert.equal(file.size,check.size);
    assert.ok(Number.isFinite((await run('detect_pixel_grid',{asset:file.asset})).grid.gridX));
  }
  const removed=await commit('remove_background_mask',{id,mask_id});
  assert.deepEqual(removed.masks,[]);
  await assert.rejects(review('remove_background_mask',{id,mask_id}));
  await commit('add_background_mask',spot);
  assert.equal((await review('delete_background',{id})).hashes.length,1);
  assert.deepEqual(await commit('delete_background',{id}),{id,deleted:true});
  assert.equal((await run('list_backgrounds')).total,0);
  assert.deepEqual(ctx.ws,before);
});

test('48–53 · stale inputs, wrong mask size, empty spot, foreign files and changed background fail closed',async()=>{
  const {ctx,save,review,commit,folder}=await fixture();
  const args={asset:await save(await png()),name:'A'};
  const initial=await review('save_background',args);
  await writeFile(path.join(folder,args.asset),await png('green'));
  await assert.rejects(get('save_background').execute(args,ctx,initial),{type:'media_changed'});
  const {item:{id}}=await commit('save_background',args);
  for(const bytes of [await png('white',16,16),await png('black')])
    await assert.rejects(review('add_background_mask',{id,name:'mask',asset:await save(bytes)}));
  const rename={id,name:'B'},stale=await review('rename_background',rename);
  await commit('rename_background',{id,name:'C'});
  await assert.rejects(get('rename_background').execute(rename,ctx,stale),{type:'media_changed'});
  const plan=await review('delete_background',{id});
  const dir=path.join(ctx.rootDir,'data','backgrounds',id);
  await writeFile(path.join(dir,'masks','extra.png'),await png());
  await assert.rejects(get('delete_background').execute({id},ctx,plan),{type:'unowned_background_asset'});
  await writeFile(path.join(dir,'other.txt'),'keep');
  await assert.rejects(review('delete_background',{id}),{type:'unowned_background_asset'});
  assert.equal(await readFile(path.join(dir,'other.txt'),'utf8'),'keep');
  await writeFile(path.join(dir,'background.png'),await png('red'));
  await assert.rejects(review('export_background',{id}),{type:'media_changed'});
  await assert.rejects(review('save_background',{...args,name:'   '}));
  await assert.rejects(review('save_background',{...args,asset:'../a.png'}));
});

test('54–56 · named images and ZIP, pagination, local PNG/WebP/JPEG/JSON, explicit captions, grid, actor and path boundaries',async()=>{
  const {ctx,save,run,folder}=await fixture();
  const img=await png();
  const asset=await save(appendPngText(img,'Comment',text));
  const webp=await save(await sharp(img).withExif({IFD0:{ImageDescription:text}}).webp().toBuffer());
  const jpg=await save(await sharp(img).jpeg().toBuffer());
  const pair=await save(createStoredZip([...buildPairEntries({source:img,image:img,sidecar:{generation:{mode:'inpaint'}}}),
    {name:PAIR_FILES.readme,bytes:Buffer.from(PAIR_README)}]));
  await writeFile(path.join(folder,'work.json'),text);
  const all=await run('list_workspace_images');
  assert.deepEqual(all.items.map(v=>v.asset),[pair,asset,webp,jpg].sort());
  const p=await run('list_workspace_images',{offset:1,limit:2});
  assert.deepEqual(p.items,all.items.slice(1,3));assert.equal(p.snapshot,all.snapshot);
  assert.equal(p.total,4);assert.equal(p.offset,1);
  for(const name of [asset,'work.json',webp]){
    const info=await run('inspect_image_metadata',{asset:name});
    assert.ok(info.found && info.metadata_supported,name);
    assert.equal(info.parameters.seed,123);
    assert.equal(info.characters,1);
    assert.ok(!JSON.stringify(info).includes('blue')&&!('prompts' in info)&&!('raw_payload' in info));
    assert.deepEqual((await run('inspect_image_metadata',{asset:name,include_prompts:true})).prompts,sample.prompt_parts);
  }
  const operation={schema:'chaessi.image-operation.v1',prompt_origin:sample,operation:{kind:'resize'}};
  const edited=await save(appendPngText(img,'Chaessi Image Operation',JSON.stringify(operation)));
  const summary=await run('inspect_image_metadata',{asset:edited});
  assert.equal(summary.edited,true);
  assert.equal(summary.parameters.seed,123);
  assert.ok(!JSON.stringify(summary).includes('blue'));
  const jpeg=await run('inspect_image_metadata',{asset:jpg});
  assert.ok(!jpeg.found&&!jpeg.metadata_supported);
  assert.equal((await run('inspect_image_metadata',{asset:await save(img)})).found,false);
  const grid=await run('detect_pixel_grid',{asset});
  assert.deepEqual(grid.grid,detectPixelGrid({width:32,height:32,data:await sharp(img).ensureAlpha().raw().toBuffer()}));
  for(const name of [webp,jpg,pair,'CON.png','../work.png'])await assert.rejects(run('detect_pixel_grid',{asset:name}));
  await link(path.join(folder,'work.json'),path.join(folder,'linked.json'));
  await writeFile(path.join(folder,'large.json'),Buffer.alloc(1048577));
  for(const name of ['linked.json','../work.json','large.json'])await assert.rejects(run('inspect_image_metadata',{asset:name}));
  ctx.actor='other';
  assert.equal((await run('list_workspace_images')).total,0);
  await assert.rejects(run('inspect_image_metadata',{asset}));
});

function compressedText(image,type,value){
  const payload=Buffer.concat([Buffer.from('Comment'),Buffer.from(type==='zTXt'?[0,0]:[0,1,0,0,0]),deflateSync(value)]);
  const chunk=Buffer.alloc(payload.length+12);
  chunk.writeUInt32BE(payload.length);chunk.write(type,4);payload.copy(chunk,8);
  chunk.writeUInt32BE(crc32(chunk.subarray(4,-4)),chunk.length-4);
  return Buffer.concat([image.subarray(0,-12),chunk,image.subarray(-12)]);
}
async function stealth(value,format){
  const bytes=gzipSync(value),size=Buffer.alloc(4);size.writeUInt32BE(bytes.length*8);
  const body=Buffer.concat([Buffer.from('stealth_pngcomp'),size,bytes]);
  const width=128,height=128,data=Buffer.alloc(width*height*4,255);
  for(let i=0;i<body.length*8;i++)data[((i%height)*width+Math.floor(i/height))*4+3]=254|((body[i>>3]>>(7-i%8))&1);
  return sharp(data,{raw:{width,height,channels:4}})[format]({lossless:true}).toBuffer();
}
test('55 · local-only compressed text and alpha payload limits preserve normal metadata and default callers',async()=>{
  const image=await png();
  for(const [format,parse] of [['png',parseNovelAiPngMetadata],['webp',parseWebpMetadataAsync]]){
    const exif=await sharp(image).withExif({IFD0:{ImageDescription:JSON.stringify(sample,null,2)}})[format]().toBuffer();
    const info=await parse(exif,{localOnly:true});
    assert.equal(info.parsed.params.seed,123);
    assert.deepEqual(info,await parse(exif));
  }
  const large=JSON.stringify({prompt:'a'.repeat(1048576)});
  for(const kind of ['zTXt','iTXt']){
    const valid=compressedText(image,kind,text);
    assert.deepEqual(parseNovelAiPngMetadata(valid,{localOnly:true}),parseNovelAiPngMetadata(valid));
    assert.equal(parseNovelAiPngMetadata(valid,{localOnly:true}).parsed.params.seed,123);
    assert.equal(parseNovelAiPngMetadata(compressedText(image,kind,large),{localOnly:true}).detected.has_json_candidate,false);
  }
  for(const [format,parse] of [['png',parseNovelAiPngMetadata],['webp',parseWebpMetadataAsync]]){
    const bytes=await stealth(text,format);
    const result=await parse(bytes,{localOnly:true});
    assert.equal(result.detected.has_stealth_metadata,true);assert.equal(result.parsed.params.seed,123);
    assert.deepEqual(result,await parse(bytes));
    const tooLarge=await stealth(large,format);
    assert.equal((await parse(tooLarge,{localOnly:true})).detected.has_json_candidate,false);
  }
});

test('46–56 · SDK and engine exercise every legacy input and six approved pairs, no editor writes',async t=>{
  const {createEngine}=await import('../src/automation/engine.js');
  const {ctx,save}=await fixture();
  const approvals=[];
  const engine=createEngine({...ctx,approve:async({name,args})=>{
    approvals.push(name);
    assert.ok(args.review && args.review_sha256);
    return {approved:true};
  }});
  const {Client}=await import('@modelcontextprotocol/sdk/client/index.js');
  const {Server}=await import('@modelcontextprotocol/sdk/server/index.js');
  const {InMemoryTransport}=await import('@modelcontextprotocol/sdk/inMemory.js');
  const {ListToolsRequestSchema,CallToolRequestSchema}=await import('@modelcontextprotocol/sdk/types.js');
  const {connectionAccess}=await import('../mcp/connection.mjs');
  const schemas=JSON.parse(await readFile(new URL('../src/studio/inputs.json',import.meta.url),'utf8'));
  const names=operations.flatMap(op=>op.review?['review_'+op.name,'execute_'+op.name]:[op.name]);
  const access=connectionAccess(engine.list(),{tools:null,readOnly:false,
    grants:{read:['images'],review:['images'],execute:['images']}});
  const tools=engine.list(access).filter(t=>names.includes(t._meta['chaessi.dev/action'].legacy));
  assert.equal(tools.length,17);
  const server=new Server({name:'media-server',version:'1.0.0'},{capabilities:{tools:{}}});
  const client=new Client({name:'media-client',version:'1.0.0'});
  const [left,right]=InMemoryTransport.createLinkedPair();
  t.after(async()=>{await client.close();await server.close();});
  server.setRequestHandler(ListToolsRequestSchema,()=>({tools}));
  server.setRequestHandler(CallToolRequestSchema,async({params})=>{
    const result=await engine(ctx.actor,params.name,params.arguments,access);
    return {structuredContent:result,content:[{type:'text',text:JSON.stringify(result)}]};
  });
  await server.connect(left);
  await client.connect(right);
  const {tools:listed}=await client.listTools();
  assert.equal(listed.length,17);
  for(const tool of listed)assert.deepEqual(tool.inputSchema,schemas[tool._meta['chaessi.dev/action'].legacy]);
  const used=new Set();
  const call=async(name,args={})=>{
    used.add(name);
    const result=await client.callTool({name,arguments:args});
    assert.ok(!result.isError,name);
    return result.structuredContent;
  };
  async function commit(name,args){
    const count=approvals.length;
    const {request_id,review_sha256,executable}=await call('review_'+name,args);
    assert.equal(executable,true);
    assert.equal(approvals.length,count);
    const token={request_id,review_sha256};
    const data=await call('execute_'+name,token);
    assert.equal(data.committed,true);
    assert.deepEqual(approvals.slice(count),['execute_'+name]);
    await assert.rejects(engine(ctx.actor,'execute_'+name,token,access),{type:'already_consumed'});
    return data.result;
  }
  const workspace=()=>engine(ctx.actor,'workspace_get',{});
  const before=await workspace();
  const asset=await save(appendPngText(await png(),'Comment',text));
  const mask=await save(await png('white'));
  assert.equal((await call('studio_list_workspace_images')).result.total,2);
  assert.equal((await call('inspect_image_metadata',{asset})).result.prompts,undefined);
  assert.equal((await call('inspect_image_metadata',{asset,include_prompts:true})).result.prompts.base,sample.prompt_parts.base);
  assert.ok((await call('detect_pixel_grid',{asset})).result.grid);
  assert.equal((await call('list_backgrounds')).result.total,0);
  const {item:{id}}=await commit('save_background',{name:'Sea',asset});
  assert.equal((await call('get_background',{id})).result.name,'Sea');
  assert.equal((await commit('rename_background',{id,name:'Waves'})).name,'Waves');
  const {masks:[{id:mask_id}]}=await commit('add_background_mask',{id,name:'White',asset:mask});
  await assert.rejects(engine(ctx.actor,'review_remove_background_mask',{id},access),{type:'invalid_arguments'});
  assert.ok((await commit('export_background',{id,mask_id})).asset.endsWith('.png'));
  assert.equal((await commit('remove_background_mask',{id,mask_id})).masks.length,0);
  assert.equal((await commit('delete_background',{id})).deleted,true);
  assert.equal(used.size,17);
  assert.equal(approvals.length,6);
  assert.deepEqual(await workspace(),before);
});

test('48 · engine denies cross-connection use, stale state, missing permissions, denial and replays',async()=>{
  const {createEngine}=await import('../src/automation/engine.js');
  const {ctx,save,folder}=await fixture();
  const access={instance:'a',effects:['read','write']};
  const args={asset:await save(await png()),name:'Sea'};
  let count=0;
  const engine=createEngine({...ctx,approve:async()=>{count++;return {approved:false};}});
  const review=(a=access)=>engine(ctx.actor,'review_save_background',args,a);
  const execute=(token,a=access)=>engine(ctx.actor,'execute_save_background',token,a);
  const token=async()=>{const {request_id,review_sha256}=await review();return {request_id,review_sha256};};
  const only=await review({instance:'review',effects:['read']});
  assert.equal(only.executable,false);
  assert.ok(!('request_id' in only)&&!('review_sha256' in only));
  const first=await token();
  await assert.rejects(execute(first,{...access,instance:'b'}),{type:'invalid_request'});
  await assert.rejects(execute({...first,review_sha256:'0'.repeat(64)}),{type:'invalid_request'});
  await assert.rejects(execute({...first,name:'changed'}),{type:'invalid_arguments'});
  await assert.rejects(execute(first,{...access,readOnly:true}),{type:'permission_denied'});
  await assert.rejects(review({...access,tools:['review_save_background']}),{type:'permission_denied'});
  await writeFile(path.join(folder,args.asset),await png('red'));
  await assert.rejects(execute(first),{type:'review_changed'});
  assert.equal(count,0);
  const second=await token();
  await assert.rejects(execute(second),{type:'approval_denied'});
  await assert.rejects(execute(second),{type:'already_consumed'});
  assert.equal(count,1);
  assert.deepEqual(await readdir(ctx.rootDir),['media-'+sha(ctx.actor)]);
});

test('55 · localOnly does not probe Python or user-installed fallback paths',async t=>{
  const {default:child}=await import('node:child_process');
  const {default:fs}=await import('node:fs');
  const {syncBuiltinESMExports}=await import('node:module');
  const image=await png(),webp=await sharp(image).webp().toBuffer();
  let probes=0;
  t.mock.method(child,'spawnSync',()=>{probes++;return {status:1};});
  t.mock.method(fs,'existsSync',()=>{probes++;return false;});
  syncBuiltinESMExports();
  try{
    assert.equal(parseNovelAiPngMetadata(image,{localOnly:true}).detected.has_json_candidate,false);
    assert.equal((await parseWebpMetadataAsync(webp,{localOnly:true})).detected.has_json_candidate,false);
    assert.equal((await parseWebpMetadataAsync(Buffer.from('broken'),{localOnly:true})).detected.has_json_candidate,false);
    assert.equal(probes,0);
  }finally{t.mock.restoreAll();syncBuiltinESMExports();}
});
