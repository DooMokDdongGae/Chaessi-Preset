import test from 'node:test';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {access,link,mkdir,mkdtemp,readFile,readdir,rename,rm,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import sharp from 'sharp';
import {operations} from '../src/studio/history.studio.js';
import {createGenerationStore} from '../src/services/generation-store.js';
import {createImageToolService} from '../src/image-tools/service.js';
import {initialComposition} from '../src/image-tools/composition-geometry.js';
import {saveImageOperation} from '../src/image-tools/store.js';
import {exportPairs} from '../src/services/background-library-route.js';
import {createDefaultPreset} from '../src/state/preset-schema.js';
import {buildV5GeneratePayload} from '../src/adapters/novelai-v5-full.js';
import {appendPngText} from '../src/services/generation-png.js';
import {catalog,createEngine} from '../src/automation/engine.js';
import {readMedia,listMedia} from '../src/automation/media-workspace.js';

const map = Object.fromEntries(operations.map(op=>[op.name,op]));
const digest = value=>createHash('sha256').update(value).digest('hex');
const png = async tag=>appendPngText(await sharp({create:{width:128,height:128,channels:3,background:'white'}})
  .png().toBuffer(),'marker',tag);
const blocked = ()=>assert.fail('No external generation, token or account access');
async function setup(t) {
  const rootDir=await mkdtemp(path.join(tmpdir(),'parity-history-'));
  t.after(()=>rm(rootDir,{recursive:true,force:true,maxRetries:4}));
  const generationStore=createGenerationStore({rootDir});
  const images=createImageToolService({rootDir,generationStore,getToken:blocked,fetchImpl:blocked});
  const api=async(method,url,body)=>{
    assert.equal(method,'POST');
    if (url==='/api/image-tools/variant') return images.selectVariant(body.id,body.index);
    if (url==='/api/generations/delete-batch') return {result:await generationStore.deleteGenerations(body.ids)};
    if (url==='/api/background-pairs/export') return (await exportPairs(body.ids,generationStore)).bytes;
    assert.fail('Undeclared action '+url);
  };
  const engine=createEngine({rootDir,generationStore,api});
  const ctx={rootDir,generationStore,actor:'user',call:(name,args)=>engine.ui(name,args)};
  const bytes={};
  for(const key of ['result','source','request-source','mask','generation-mask','manual-mask','apply-mask','variant1','reference0','reference1'])
    bytes[key]=await png(key);
  const preset=createDefaultPreset({params:{width:128,height:128,seed:123},prompt_parts:{base:'  saved sentinel  ',undesired:'negative',
    characters:[{prompt:'portrait',undesired:'noise'}]}});
  async function create() {
    const payload=buildV5GeneratePayload(preset);
    payload.input='final sentinel';
    const saved=await generationStore.saveGeneration({preset,payload,imageBytes:bytes.result,mode:'inpaint',
      responseInfo:{created_at:'2026-01-02T03:04:05Z'},sourceAssets:{sourceBytes:bytes.source,maskBytes:bytes.mask,
        requestSourceBytes:bytes['request-source'],generationMaskBytes:bytes['generation-mask'],
        referenceAssets:[{bytes:bytes.reference0},{bytes:bytes.reference1}]}});
    const input_size={width:128,height:128};
    const operation=await saveImageOperation(rootDir,{plan:{tool:'composition',input_size,
      source:bytes.source,sourceHash:digest(bytes.source),origin:preset,compositionPreset:preset,
      settings:{composition:initialComposition(128,128)},logicalMask:bytes.mask,manualMask:bytes['manual-mask'],
      applyMask:bytes['apply-mask'],assets:{image:bytes['request-source'],mask:bytes['generation-mask']}},
      variants:[{bytes:bytes.result},{bytes:bytes.variant1}]});
    return {saved,operation};
  }
  async function output(asset) {
    const file=(await listMedia(ctx,{})).items.find(item=>item.name===asset);
    assert.ok(file);
    return (await readMedia(ctx,file,true)).bytes;
  }
  return {ctx,create,bytes,output,api};
}

test('32–39 original call surface, deterministic empty listing, no first-read writes',async t=>{
  const {ctx}=await setup(t);
  const names=operations.flatMap(op=>op.run?[op.name]:['review_'+op.name,'execute_'+op.name]);
  const baseline=JSON.parse(await readFile(new URL('./next-contract-baseline.json',import.meta.url)));
  assert.deepEqual(names,baseline.operations.filter(row=>row.id>=32 && row.id<=39).flatMap(row=>row.calls));
  const list=await map.list_history.run({},ctx);
  assert.deepEqual(list,{total:0,offset:0,items:[],order:'oldest-first',next_offset:null,skipped_count:0,snapshot:digest('[]')});
  await assert.rejects(map.export_history.review({ids:['absent']},ctx),{type:'history_not_found'});
  assert.deepEqual(await readdir(ctx.rootDir),[]);
});

test('33–35 page/order/snapshot, prompt opt-in, composition and byte descriptions for all nine roles',async t=>{
  const {ctx,create,bytes}=await setup(t);
  const {saved,operation}=await create();
  const page=await map.list_history.run({limit:1},ctx);
  assert.equal(page.items[0].id,saved.id);
  assert.equal(page.next_offset,1);
  const next=await map.list_history.run({offset:1,expected_snapshot:page.snapshot},ctx);
  assert.equal(next.items[0].id,operation.id);
  assert.equal(next.next_offset,null);
  assert.equal(page.snapshot,digest(JSON.stringify([...page.items,...next.items])));
  assert.equal((await map.list_history.run({order:'newest-first'},ctx)).items[0].id,operation.id);
  await assert.rejects(map.list_history.run({order:'newest-first',expected_snapshot:page.snapshot},ctx),{type:'history_changed'});
  const id=saved.id;
  for (const include_prompts of [undefined,false,true]) {
    const detail=await map.get_history.run({id,include_prompts},ctx);
    if (!include_prompts) assert.ok(!JSON.stringify(detail).includes('sentinel'));
    else {
      assert.equal(detail.final.base,'final sentinel');
      assert.equal(detail.saved.base,'  saved sentinel  ');
      assert.equal(detail.saved.characters[0].undesired,'noise');
    }
    assert.deepEqual(detail.assets,['result','source','request-source','mask','generation-mask','reference0','reference1']);
  }
  const detail=await map.get_history.run({id:operation.id},ctx);
  assert.deepEqual(detail.composition.frame,{width:128,height:128});
  for (const role of ['result','source','request-source','mask','generation-mask','manual-mask','apply-mask','reference','variant']) {
    const indexed=['variant','reference'].includes(role);
    const key=indexed ? role+'1' : role;
    const item=['manual-mask','apply-mask','variant'].includes(role)?operation:saved;
    const args={id:item.id,role,index:indexed?1:0};
    const info=await map.get_history_image.run(args,ctx);
    assert.deepEqual(info,{id:item.id,role:key,width:128,height:128,mime:'image/png',size:bytes[key].length,sha256:digest(bytes[key])});
  }
  await assert.rejects(map.get_history_image.run({id,role:'reference',index:63},ctx),{type:'history_asset_missing'});
  const file=path.join(ctx.rootDir,saved.sidecar_path);
  await writeFile(file,JSON.stringify({...saved.sidecar,custom:1}));
  await assert.rejects(map.list_history.run({expected_snapshot:page.snapshot},ctx),{type:'history_changed'});
});

test('32,36,37 bind all results, preserve selected originals and pair ZIP, report partial failures',async t=>{
  const {ctx,create,output,bytes}=await setup(t);
  const {saved,operation}=await create();
  const id=saved.id;
  const list=await map.list_history.run({order:'newest-first'},ctx);
  const all={expected_count:2,order:list.order,expected_snapshot:list.snapshot};
  const exp=map.export_all_history;
  await assert.rejects(exp.review({...all,expected_count:1},ctx),{type:'history_changed'});
  await assert.rejects(exp.review({...all,expected_snapshot:'0'.repeat(64)},ctx),{type:'history_changed'});
  const reviewed=await exp.review(all,ctx);
  assert.deepEqual(reviewed,await exp.review(all,ctx));
  const args={ids:['absent',id,operation.id],role:'reference',index:1};
  const partial=await map.export_history.review(args,ctx);
  assert.deepEqual(partial.failed_ids,['absent',operation.id]);
  await assert.rejects(map.export_history.review({ids:[id,id]},ctx));
  await assert.rejects(map.export_history.review({ids:['absent','gone']},ctx));
  const pair=await map.export_history_pair.review({id},ctx);
  assert.equal(pair.includes_prompts,true);
  await assert.rejects(map.export_history_pair.review({id:operation.id},ctx),{type:'not_inpaint_pair'});
  assert.equal((await listMedia(ctx,{})).total,0);
  const selected=await map.export_history.execute(args,ctx,partial);
  assert.equal(selected.count,1);
  assert.deepEqual(await output(selected.items[0].asset),bytes.reference1);
  assert.deepEqual(selected.failed_ids,partial.failed_ids);
  const archive=await map.export_history_pair.execute({id},ctx,pair);
  const zip=await output(archive.asset);
  assert.ok(zip.includes(Buffer.from('01_background.png')) && zip.includes(bytes.source));
  assert.equal(digest(zip),archive.sha256);
  const exported=await exp.execute(all,ctx,reviewed);
  assert.deepEqual(exported.items.map(item=>item.id),[operation.id,id]);
  for(const item of exported.items) assert.equal(digest(await output(item.asset)),item.sha256);
  const before=(await listMedia(ctx,{})).total;
  await writeFile(path.join(ctx.rootDir,saved.image_path),bytes.reference1);
  await assert.rejects(exp.execute(all,ctx,reviewed),{type:'history_changed'});
  assert.equal((await listMedia(ctx,{})).total,before);
});

test('38–39 zero-cost variant creates a new record and deletion protects unowned assets and receipts',async t=>{
  const {ctx,create,bytes}=await setup(t);
  const {saved,operation}=await create();
  const args={id:operation.id,index:1};
  const reviewed=await map.select_history_variant.review(args,ctx);
  assert.equal(reviewed.cost,0);
  assert.equal(reviewed.adds_history,true);
  assert.equal((await map.list_history.run({},ctx)).total,2);
  const result=await map.select_history_variant.execute(args,ctx,reviewed);
  assert.notEqual(result.id,args.id);
  assert.deepEqual(await ctx.generationStore.readGenerationAsset(args.id,'variant',1),bytes.variant1);
  const ids=[result.id];
  const review=await map.delete_history.review({ids},ctx);
  assert.equal(review.irreversible,true);
  assert.equal((await map.list_history.run({},ctx)).total,3);
  assert.deepEqual(await map.delete_history.execute({ids},ctx,review),{deleted_ids:ids,missing_ids:[],failed_ids:[]});
  const sidecar=path.join(ctx.rootDir,operation.sidecar_path);
  const corrupt=operation.sidecar;
  const attempt=async type=>{
    await writeFile(sidecar,JSON.stringify(corrupt));
    await assert.rejects(map.delete_history.review({ids:[operation.id]},ctx),{type});
  };
  corrupt.image_operation.provider_receipt_files=['other.receipt-response.bin'];
  await attempt('history_receipt_requires_app');
  corrupt.image_operation.provider_receipt_files=[];
  corrupt.output.image_filename=saved.image_path;
  await attempt('unowned_history_asset');
  assert.deepEqual(await ctx.generationStore.readGenerationAsset(saved.id),bytes.result);
});

test('33,35,39 corrupt and duplicate records, hard links and missing files fail safely',async t=>{
  const {ctx,create}=await setup(t);
  const {saved,operation}=await create();
  const sidecar=path.join(ctx.rootDir,saved.sidecar_path);
  const image=path.join(ctx.rootDir,saved.image_path);
  const missing=image+'.hold';
  await rename(image,missing);
  const list=await map.list_history.run({},ctx);
  assert.equal(list.items[0].image_available,false);
  await assert.rejects(map.get_history_image.run({id:saved.id},ctx),{type:'history_asset_missing'});
  assert.equal((await map.delete_history.review({ids:[saved.id]},ctx)).count,1);
  await link(missing,image);
  await assert.rejects(map.get_history_image.run({id:saved.id},ctx),{type:'unsafe_media_path'});
  await rm(image);
  await rename(missing,image);
  const directory=path.join(ctx.rootDir,'data','generations','2000-01-01');
  await mkdir(directory);
  await writeFile(path.join(directory,'broken.json'),'{');
  const page=await map.list_history.run({},ctx);
  assert.equal(page.skipped_count,1);
  await assert.rejects(map.export_all_history.review({expected_snapshot:page.snapshot,expected_count:page.total},ctx));
  await writeFile(path.join(directory,path.basename(sidecar)),await readFile(sidecar));
  await assert.rejects(map.list_history.run({},ctx),{type:'ambiguous_history'});
  await access(path.join(ctx.rootDir,operation.image_path));
});

test('32–39 authenticated engine covers 13 calls, rechecks approvals, isolates actors and consumes requests',async t=>{
  const {ctx,create,bytes,api}=await setup(t);
  const {saved,operation}=await create();
  const id=saved.id, actor='history-parity';
  const approvals=[];
  let decision=()=>({approved:true});
  const engine=createEngine({rootDir:ctx.rootDir,generationStore:ctx.generationStore,api,
    approve:async request=>{
      assert.equal(request.actor,actor);
      approvals.push(request.name);
      return decision();
    }});
  const policy={tools:catalog.map(t=>t.name),instance:'history-session',appInstance:'fixture'};
  const call=(name,args={},connection=policy)=>engine(actor,name,args,connection);
  const request=({request_id,review_sha256})=>({request_id,review_sha256});
  const media=()=>listMedia({...ctx,actor},{});
  const pair=async(name,args)=>{
    const count=approvals.length;
    const review=await call('review_'+name,args);
    assert.equal(review.executable,true);
    assert.equal(approvals.length,count);
    const token=request(review);
    const result=await call('execute_'+name,token);
    assert.equal(result.committed,true);
    assert.deepEqual(approvals.slice(count),['execute_'+name]);
    await assert.rejects(call('execute_'+name,token),{type:'already_consumed'});
    return result.result;
  };
  const {result:list}=await call('list_history');
  assert.equal(list.total,2);
  assert.equal(list.order,'oldest-first');
  assert.equal((await call('get_history',{id})).result.saved,undefined);
  assert.equal((await call('get_history',{id,include_prompts:true})).result.final.base,'final sentinel');
  assert.equal((await call('get_history_image',{id})).result.sha256,digest(bytes.result));
  await assert.rejects(call('get_history_image',{id,role:'reference',index:64}));
  await assert.rejects(call('review_export_history',{ids:[id,id]}));
  await assert.rejects(call('review_export_all_history',{expected_count:5001,expected_snapshot:list.snapshot}));
  assert.equal(approvals.length,0);
  const all=await pair('export_all_history',{expected_count:list.total,expected_snapshot:list.snapshot});
  assert.deepEqual(all.items.map(row=>row.id),list.items.map(row=>row.id));
  const one=await pair('export_history',{ids:[id],role:'reference',index:1});
  assert.equal(one.items[0].sha256,digest(bytes.reference1));
  const zip=await pair('export_history_pair',{id});
  assert.ok(zip.asset.endsWith('.zip'));
  assert.equal((await media()).total,4);
  assert.equal((await listMedia(ctx,{})).total,0);
  const variant=await pair('select_history_variant',{id:operation.id,index:1});
  assert.notEqual(variant.id,operation.id);
  assert.deepEqual((await pair('delete_history',{ids:[variant.id]})).deleted_ids,[variant.id]);
  assert.equal((await call('list_history')).result.total,2);

  const review=async()=>request(await call('review_delete_history',{ids:[id]}));
  const token=await review();
  const execute='execute_delete_history';
  await assert.rejects(call(execute,token,{...policy,instance:'other'}),{type:'invalid_request'});
  await assert.rejects(call(execute,{...token,review_sha256:'0'.repeat(64)}),{type:'invalid_request'});
  decision=()=>({approved:false});
  await assert.rejects(call(execute,token),{type:'approval_denied'});
  await assert.rejects(call(execute,token),{type:'already_consumed'});
  decision=async()=>{
    await writeFile(path.join(ctx.rootDir,saved.image_path),bytes.source);
    return {approved:true};
  };
  await assert.rejects(call(execute,await review()),{type:'review_changed'});
  assert.equal((await call('list_history')).result.total,2);
  assert.equal((await media()).total,4);
});

test('32–39 isolated app and MCP SDK preserve original bytes and one approval per write',async t=>{
  const {ctx,create,bytes}=await setup(t);
  const {saved,operation}=await create();
  const actor='history-sdk',profile=ctx.rootDir;
  const env={SystemRoot:process.env.SystemRoot,TEMP:profile,TMP:profile,USERPROFILE:profile,HOME:profile,
    APPDATA:profile,LOCALAPPDATA:profile,CHAESSI_PRIVATE_TEST_PROFILE:profile};
  const app=fork(new URL('../server.mjs',import.meta.url),[],{
    windowsHide:true,silent:true,execArgv:['--import',new URL('./mock-401r.mjs',import.meta.url).href],
    env:{...env,PORT:'0',CHAESSI_USER_DATA_DIR:profile,CHAESSI_ELECTRON_SERVER:'1',NAI_ACCESS_TOKEN:'synthetic-local-only'}
  });
  const exited=once(app,'exit');
  const client=new Client({name:'history-fixture',version:'1.0.0'});
  let approvals=0;
  app.stderr.pipe(process.stderr);
  app.on('message',msg=>{
    if(msg?.channel==='ai-approval'){
      approvals++;
      app.send({channel:'ai-approval-result',id:msg.id,digest:msg.digest,approved:true});
    }
  });
  try {
    await Promise.race([once(app,'message',{signal:AbortSignal.timeout(60000)}),
      exited.then(()=>{throw Error('Isolated server startup failed.');})]);
    const script=fileURLToPath(new URL('../mcp/server.mjs',import.meta.url));
    await client.connect(new StdioClientTransport({command:process.execPath,args:[script,'--actor',actor],env}));
    const call=async(name,args={})=>{
      const reply=await client.callTool({name,arguments:args});
      if(reply.isError) assert.fail(name+' '+reply.content[0].text);
      return reply.structuredContent;
    };
    const pair=async(name,args)=>{
      const count=approvals;
      const {request_id,review_sha256,executable}=await call('review_'+name,args);
      assert.equal(executable,true);
      assert.equal(approvals,count);
      const answer=await call('execute_'+name,{request_id,review_sha256});
      assert.equal(answer.committed,true);
      assert.equal(count+1,approvals);
      return answer.result;
    };
    const id=saved.id;
    const {result:list}=await call('list_history',{limit:1});
    assert.equal(list.total,2);
    assert.equal((await call('get_history',{id})).result.final,undefined);
    const info=await call('get_history_image',{id,role:'reference',index:1});
    assert.equal(info.result.sha256,digest(bytes.reference1));
    const all=await pair('export_all_history',{expected_snapshot:list.snapshot,expected_count:2});
    assert.equal(all.count,2);
    const selected=await pair('export_history',{ids:[id],role:'reference',index:1});
    const archive=await pair('export_history_pair',{id});
    const files=await listMedia({...ctx,actor},{});
    assert.equal(files.total,4);
    for(const entry of [...all.items,...selected.items,archive]){
      const file=files.items.find(item=>item.name===entry.asset);
      const actual=(await readMedia({...ctx,actor},file,true)).bytes;
      assert.equal(digest(actual),entry.sha256);
      if(entry===selected.items[0]) assert.deepEqual(actual,bytes.reference1);
    }
    const variant=await pair('select_history_variant',{id:operation.id,index:1});
    assert.notEqual(operation.id,variant.id);
    assert.deepEqual((await pair('delete_history',{ids:[variant.id]})).deleted_ids,[variant.id]);
    assert.equal((await call('list_history')).result.total,2);
    assert.equal(approvals,5);
  } finally {
    await client.close();
    if(app.connected)app.disconnect();
    await exited;
  }
});

test('34–36 preserve 16,777,216-pixel V5 originals, cap captions and guard batch permissions',async t=>{
  const {ctx,create}=await setup(t);
  const {saved,operation}=await create();
  const row=saved.sidecar;
  const id=saved.id;
  const original=appendPngText(await sharp({create:{width:4096,height:4096,channels:3,background:'blue'}})
    .png().toBuffer(),'marker','full-resolution');
  await writeFile(path.join(ctx.rootDir,row.reference_assets[1].image_filename),original);
  row.generation.characterPrompts=Array.from({length:33},(_,i)=>({prompt:String(i)}));
  await writeFile(path.join(ctx.rootDir,saved.sidecar_path),JSON.stringify(row));
  const detail=await map.get_history.run({id,include_prompts:true},ctx);
  assert.equal(detail.final.characters.length,32);
  assert.equal(detail.final.characters.at(-1).prompt,'31');
  const exp=map.export_history;
  const args={ids:[id],role:'reference',index:1};
  const plan=await exp.review(args,ctx);
  assert.equal(plan.items[0].width*plan.items[0].height,16_777_216);
  const copied=await exp.execute(args,ctx,plan);
  assert.equal(copied.items[0].sha256,digest(original));
  await assert.rejects(exp.review({ids:[id,'CON']},ctx),{type:'invalid_media'});
  const batch={ids:[id,operation.id]};
  const accepted=await exp.review(batch,ctx);
  let count=0;
  const denied={...ctx,call:async()=>{count++;throw Object.assign(new Error(),{type:'permission_denied'});}};
  await assert.rejects(exp.execute(batch,denied,accepted),{type:'permission_denied'});
  assert.equal(count,1);
});
