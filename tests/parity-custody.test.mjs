import test from 'node:test';
import sharp from 'sharp';
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,rm,readFile,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {operations} from '../src/studio/custody.studio.js';
import {sha} from '../src/studio/custody-input.js';
import {createBilling,payloadDigest} from '../src/services/ai-billing.js';
import {approvalScope,createApprovals} from '../src/services/ai-approval.js';
import {createWorkQueue} from '../src/services/work-queue.js';
import {createImageToolService} from '../src/image-tools/service.js';
import {createWorkspace} from '../src/automation/editor.js';
import {createGenerationStore} from '../src/services/generation-store.js';
import {createBackgroundLibrary} from '../src/services/background-library.js';
import {saveMedia} from '../src/automation/media-workspace.js';
import {encodeRgbPng} from '../src/services/generation-image-utils.js';
import {buildModeGeneratePayload} from '../src/adapters/generation-modes.js';
import {NOVELAI_V5_FULL_MODEL as full,NOVELAI_V5_CURATED_MODEL as curated} from '../src/state/model-profiles.js';

const image=(size=64,color=121)=>encodeRgbPng(Buffer.alloc(size*size*3,color),size,size);
const selection=()=>encodeRgbPng(Buffer.alloc(64*64*3).fill(255,0,3),64,64);
const [generate,operation,lookup,stop]=operations;
const generation={job_id:'test-run-1',revision:0,model:full,mode:'text-to-image'};

async function temp(t) {
  const root=await mkdtemp(path.join(tmpdir(),'studio-jobs-'));
  t.after(()=>rm(root,{recursive:true,force:true,maxRetries:5}));
  return root;
}

async function direct(t) {
  const rootDir=await temp(t),actor='artist',ws=createWorkspace();
  ws.preset.prompt_parts.base='orchard';
  Object.assign(ws.preset.params,{seed:123,width:64,height:64});
  const queue=createWorkQueue({rootDir}),generationStore=createGenerationStore({rootDir});
  const stats={queries:0,decisions:0,posts:0,verify:0};
  const imageTools=createImageToolService({rootDir,generationStore,wildcardStore:{all:async()=>[]},
    getToken(){stats.queries++;throw Error('No credentials in fixture');},
    fetchImpl:async()=>{throw Error('Network disabled');}});
  const {confirm}=createApprovals({decide:async()=>{stats.decisions++;return true;}});
  const billing=createBilling({queue,confirm,imageTools,
    generate:async(body,prepared,signal,preview)=>{
      const preset=structuredClone(prepared?.preset??body.preset);
      const payload=buildModeGeneratePayload(preset,body.mode_state);
      if(preview) return {preset,payload,request_hash:payloadDigest(payload,{}),wildcardChoices:[]};
      await prepared.guard(payload,{});
      stats.posts++;
      return {generation:{id:'synthetic-'+stats.posts}};
    }});
  const ctx={actor,instance:'local',rootDir,billing,session:{},generationStore,ws,can:()=>true,
    call:async(name,a)=>{
      if(name==='workspace_get')return {preset:structuredClone(ws.preset),revision:'token'};
      if(name==='job_status')return a.id?queue.get(actor,a.id):a.request_id?queue.lookup(actor,a.request_id):{jobs:queue.list(actor)};
      if(name==='job_cancel')return queue.cancel(actor,a.id);
      if(name==='generation_submit')return billing.submit(actor,a,()=>{throw Error('Never use the live preset');});
      if(name==='image_run')return billing.runImage(actor,a);
      assert.fail(name);
    }};
  const run=(fn,a,r)=>approvalScope.run({studioVerify:async()=>{
    stats.verify++;
    assert.deepEqual(await fn.review(a,ctx),r);
  }},()=>fn.execute(a,ctx,r));
  return {ctx,run,stats,queue};
}

test('63 and 81: fixed draft, revision, verification without cost approval, repeat, receipt ownership and duplicate lock',async t=>{
  const {ctx,stats,run,queue}=await direct(t);
  const args={...generation,repeat:2};
  const review=await generate.review(args,ctx);
  assert.deepEqual(await generate.review(args,ctx),review);
  assert.deepEqual(stats,{queries:0,decisions:0,posts:0,verify:0});
  assert.equal(review.settings.seed,123);
  await assert.rejects(generate.review({...generation,job_id:'expired-test'},{...ctx,expires:Date.now()+500}),{type:'expired'});
  const result=await run(generate,args,review);
  assert.equal(result.phase,'complete');
  assert.equal(result.completed.length,2);
  assert.equal(stats.verify,1);
  assert.equal(stats.decisions,0);
  assert.equal(stats.posts,2);
  assert.deepEqual(await lookup.run(args,ctx),result);
  assert.equal(queue.lookup('other',args.job_id),null);
  const again=await generate.review(args,ctx);
  await assert.rejects(generate.execute(args,ctx,again),{type:'already_consumed'});
  const restart=createWorkQueue({rootDir:ctx.rootDir});
  assert.equal(restart.lookup(ctx.actor,args.job_id).completed,2);
  for(const invalid of [{revision:1},{model:curated},{mode:'inpaint'},{job_id:'PRESET401-LIVE-synthetic'},
    {repeat:2,camera:{enabled:true}},{strength:.3},{source:{asset:'bad.png'}}])
    await assert.rejects(generate.review({...generation,...invalid},ctx));
  ctx.session.draft={token:'token',revision:8};
  await assert.rejects(generate.review(generation,ctx),{type:'snapshot_changed'});
  assert.equal((await generate.review({...generation,revision:8},ctx)).revision,8);
});

test('64: frozen remote and local plans, no account reads or editor reservations, edited PNG saved exactly once',async t=>{
  const {ctx,stats,run}=await direct(t);
  const asset=(await saveMedia(ctx,image())).name;
  const edited=(await saveMedia(ctx,image(64,22))).name;
  const a={revision:0,source:{asset},tool:'canvas',edited,job_id:'canvas-001'};
  const remote={revision:0,source:{asset},job_id:'enhance-01',tool:'enhance',settings:{factor:1.5,magnitude:3},confirm_full_edit:true};
  const plan=await operation.review(remote,ctx);
  assert.equal(plan.plan.expected_output_size.width,96);
  assert.equal(plan.requires_external_permission,true);
  assert.deepEqual(await operation.review(remote,ctx),plan);
  const r=await operation.review(a,ctx);
  assert.equal(r.requires_external_permission,false);
  assert.equal(stats.queries,0);
  assert.equal(stats.decisions,0);
  assert.equal((await readdir(ctx.rootDir)).some(x=>x==='data'),false);
  const result=await run(operation,a,r);
  assert.equal(result.phase,'complete',JSON.stringify(result.receipt.error));
  assert.equal(result.completed[0].variants,1);
  const saved=await ctx.generationStore.readGenerationAsset(result.completed[0].id);
  assert.deepEqual(await sharp(saved).removeAlpha().raw().toBuffer(),Buffer.alloc(64*64*3,22));
  assert.equal(stats.queries,0);
  for(const invalid of [{settings:{source_png:'x'}},{mask:asset},{source:{asset:'../in.png'}}])
    await assert.rejects(operation.review({...a,...invalid},ctx));
  await assert.rejects(operation.review({...remote,confirm_full_edit:false},ctx));
});

test('82: stopping during pre-dispatch verification prevents queue admission',async t=>{
  const {ctx,stats}=await direct(t);
  const review=await generate.review(generation,ctx);
  let held,release;
  const gate=new Promise(done=>{release=done;});
  const started=new Promise(done=>{held=done;});
  const pending=approvalScope.run({studioVerify:async()=>{held();await gate;}},()=>generate.execute(generation,ctx,review));
  await started;
  assert.equal((await lookup.run(generation,ctx)).phase,'waiting');
  assert.equal((await stop.run(generation,ctx)).stop,true);
  release();
  assert.equal((await pending).phase,'stopped');
  assert.equal(stats.posts,0);
});


async function appFixture(t) {
  const {fileURLToPath}=await import('node:url');
  const {Client}=await import('@modelcontextprotocol/sdk/client/index.js');
  const {StdioClientTransport}=await import('@modelcontextprotocol/sdk/client/stdio.js');
  const rootDir=await temp(t),actor='artist',events=[],reviews=[],state={approve:true};
  const child=fork(new URL('../server.mjs',import.meta.url),[],{
    silent:true,windowsHide:true,execArgv:['--import',new URL('queue402-provider.mjs',import.meta.url).href],
    env:{SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,PORT:'0',TEMP:rootDir,TMP:rootDir,
      USERPROFILE:rootDir,APPDATA:rootDir,LOCALAPPDATA:rootDir,HOME:rootDir,
      CHAESSI_ELECTRON_SERVER:'1',CHAESSI_PRIVATE_TEST_PROFILE:rootDir,CHAESSI_USER_DATA_DIR:rootDir,
      NAI_ACCESS_TOKEN:'synthetic-provider-only'},
  });
  const exit=once(child,'exit');
  t.after(async()=>{if(child.connected)child.kill();await exit;});
  child.on('message',m=>{
    if(m.channel==='synthetic-provider')events.push(m);
    if(m.channel==='ai-approval') {
      reviews.push(m);
      if(state.approve==='hold')return;
      child.send({channel:'ai-approval-result',id:m.id,digest:m.digest,approved:state.approve});
    }
  });
  await once(child,'message',{signal:AbortSignal.timeout(30000)});
  async function connect() {
  const client=new Client({name:'custody-sdk',version:'1.0.0'});
  t.after(()=>client.close());
  await client.connect(new StdioClientTransport({command:process.execPath,
    args:[fileURLToPath(new URL('../mcp/server.mjs',import.meta.url)),'--actor',actor],
    env:{SystemRoot:process.env.SystemRoot,TEMP:rootDir,TMP:rootDir,HOME:rootDir,USERPROFILE:rootDir,
      APPDATA:rootDir,LOCALAPPDATA:rootDir,CHAESSI_PRIVATE_TEST_PROFILE:rootDir}}));
  async function raw(name,args={}) {
    const r=await client.callTool({name,arguments:args},undefined,{timeout:120000});
    if (r.isError) return {ok:false,error:JSON.parse(r.content[0].text)};
    return {ok:true,result:r.structuredContent};
  }
  return raw;
  }
  const raw=await connect();
  const coverage=new Map();
  function paths(value,prefix,set) {
    if (Array.isArray(value)) for (const child of value) paths(child,prefix+'[]',set);
    else if (value && typeof value==='object') for(const [key,v] of Object.entries(value)){
      if(v===undefined)continue;
      const field=prefix?prefix+'.'+key:key;
      set.add(field);
      paths(v,field,set);
    }
  }
  async function call(...args) {
    const r=await raw(...args);
    assert.equal(r.ok,true,args[0]+' '+JSON.stringify(r.error));
    const name=args[0].replace(/^studio_job_status$/,'job_status');
    if(['review_generate_image','execute_generate_image','review_image_operation','execute_image_operation','job_status','stop_job'].includes(name)){
      if(!coverage.has(name))coverage.set(name,new Set());
      paths(args[1],'',coverage.get(name));
    }
    return r.result;
  }
  return {rootDir,actor,events,reviews,raw,call,state,child,coverage,connect};
}

const permit=({request_id,review_sha256})=>({request_id,review_sha256});
async function until(f) {
  for(let i=0;i<800;i++){if(f())return;await wait(25);}
  assert.fail('Timed out waiting for the isolated provider');
}

test('SDK: separate review, one-time execution, camera and ordered references, history mask, background, image operation and stop',async t=>{
  const app=await appFixture(t);
  const {call,raw,events,reviews,state,rootDir}=app;
  await call('workspace_edit',{base:'orchard, from front',params:{seed:444,width:64,height:64}});
  const source=(await saveMedia(app,image())).name;
  const mask=(await saveMedia(app,selection())).name;
  const ref=(await saveMedia(app,image(1024))).name;
  const library=createBackgroundLibrary({rootDir});
  const {item}=await library.create({name:'scene',image_base64:image().toString('base64')});
  const bg=await library.addMask(item.id,{name:'corner',mask_base64:selection().toString('base64')});
  const base={...generation,camera:{enabled:true,yaw:77,elevation:15,pan:22,tilt:11,roll:5,shot:'full body',
    height:'eye-level',weights:{direction:1.25,shot:1.1,elevation:1.2,height:1.3,pan:1.4,tilt:1.5,roll:1.6},
    overrides:{shot:'full body',direction:'from side',elevation:'gentle rise',height:'classic framing',
      pan:'left framing',tilt:'camera tilt',roll:'slight roll'},excludeBaseTags:false},accept_camera_conflicts:true};
  assert.equal((await raw('review_generate_image',{...base,accept_camera_conflicts:false})).ok,false);
  const r=await call('review_generate_image',base);
  assert.equal(r.executable,true);
  assert.equal(events.length+reviews.length,0);
  assert.equal((await raw('execute_generate_image',{...permit(r),review_sha256:'0'.repeat(64)})).ok,false);
  const approved=await call('review_generate_image',base);
  const job=(await call('execute_generate_image',permit(approved))).result;
  assert.equal(job.phase,'complete',JSON.stringify(job.receipt.error));
  assert.equal(approved.local_approval_required,false);
  assert.equal(reviews.length,0);
  assert.deepEqual(events[0].payload.parameters.v4_prompt,approved.review.positive);
  for(const [axis,wording] of Object.entries(base.camera.overrides)){
    assert.ok(events[0].payload.input.includes(base.camera.weights[axis]+'::'+wording+'::'),axis);
  }
  assert.ok(approved.review.camera_review.length>0);
  assert.equal((await raw('execute_generate_image',permit(approved))).ok,false);
  assert.equal(events.length,1);
  assert.equal((await call('studio_job_status',{job_id:base.job_id})).result.phase,'complete');
  const peer=await app.connect();
  assert.equal((await peer('studio_job_status',{job_id:base.job_id})).ok,false);
  assert.equal((await peer('stop_job',{job_id:base.job_id})).ok,false);
  assert.equal((await peer('job_status',{request_id:base.job_id})).result.status,'completed');
  const edit={...generation,job_id:'edit-0001',mode:'inpaint',source:{generation_id:job.completed[0].id},mask,
    confirm_full_edit:true,strength:.4,image_strength:.6,noise:.12,padding:4};
  const pre=await call('review_generate_image',edit);
  assert.equal(pre.review.source_info.origin_model,full);
  const edited=(await call('execute_generate_image',permit(pre))).result;
  assert.equal(edited.phase,'complete',JSON.stringify(edited.receipt.error));
  assert.equal(sha(Buffer.from(events.at(-1).mask,'base64')),pre.review.source_info.block_mask_sha256);
  const params=events.at(-1).payload.parameters;
  assert.deepEqual([params.inpaintImg2ImgStrength,params.strength,params.noise],[.4,.6,.12]);
  const background=await call('review_generate_image',{...edit,job_id:'background-01',mask:undefined,
    source:{background_id:item.id,mask_id:bg.masks[0].id},repeat:2});
  assert.equal((await call('execute_generate_image',permit(background))).result.completed.length,2);
  const refs=['character','style','character&style','outfit'].map((type,i)=>({asset:ref,type,strength:.5+i,
    ...([0,2].includes(i)?{prefer_same_outfit:i===0}:{})}));
  const checked=await call('review_generate_image',{...generation,job_id:'reference-01',references:refs});
  assert.deepEqual(checked.review.reference_order.map(x=>x.type),refs.map(x=>x.type));
  assert.equal((await call('execute_generate_image',permit(checked))).result.phase,'complete');
  assert.deepEqual(events.at(-1).payload.parameters.director_reference_strength_values,[.5,1.5,2.5,3.5]);
  const i2i={...generation,job_id:'image-edit-01',source:{asset:source},confirm_full_edit:true,
    mode:'image-to-image',strength:.37,noise:.15};
  const img=await call('review_generate_image',i2i);
  assert.equal((await call('execute_generate_image',permit(img))).result.phase,'complete');
  assert.deepEqual([events.at(-1).payload.parameters.strength,events.at(-1).payload.parameters.noise],[.37,.15]);
  const op={job_id:'upscale-01',revision:0,source:{asset:source},tool:'upscale'};
  const plan=await call('review_image_operation',op);
  assert.equal(plan.review.plan.expected_output_size.width,128);
  const up=(await call('execute_image_operation',permit(plan))).result;
  assert.equal(up.phase,'complete',JSON.stringify(up.receipt.error));
  const local=await call('review_image_operation',{...op,job_id:'canvas-01',tool:'canvas',edited:mask,
    settings:{edit_summary:{output_size:{width:64,height:64}}}});
  assert.equal(reviews.length,0,'no approval for generation or remote editing');
  assert.equal(plan.local_approval_required,false);
  assert.equal(local.local_approval_required,true);
  const before=events.length;
  assert.equal((await call('execute_image_operation',permit(local))).result.completed[0].variants,1);
  assert.equal(events.length,before);
  assert.equal(reviews.at(-1).effect,'write');
  const {initialComposition}=await import('../src/image-tools/composition-geometry.js');
  const rgba=Buffer.alloc(64*64*4);
  rgba[3]=255;
  const png=await sharp(rgba,{raw:{width:64,height:64,channels:4}}).png().toBuffer();
  const manual=(await saveMedia(app,png)).name;
  const compose={...op,job_id:'compose-01',tool:'composition',confirm_full_edit:true,mask:manual,
    settings:{composition:initialComposition(64,64),seam:2,padding:4,image_strength:.51,image_noise:.22}};
  const noConfirm=await raw('review_image_operation',{...compose,confirm_full_edit:false});
  assert.equal(noConfirm.ok,false);
  const preview=await call('review_image_operation',compose);
  assert.ok(preview.review.preview_sha256);
  const applied=(await call('execute_image_operation',permit(preview))).result;
  assert.equal(applied.phase,'complete',JSON.stringify(applied.receipt.error));
  assert.equal(events.length,before+1);
  assert.deepEqual([events.at(-1).payload.parameters.strength,events.at(-1).payload.parameters.noise],[.51,.22]);
  const stored=createGenerationStore({rootDir});
  const maskBytes=await stored.readGenerationAsset(applied.completed[0].id,'generationMask');
  assert.equal(events.at(-1).mask,maskBytes.toString('base64'));
  const tools={
    'pixel-snap':{gridX:1,gridY:1,offsetX:0,offsetY:0,edges:'keep',palette:'limit',colors:16,alpha:'binary',threshold:120,scale:1},
    'focused-inpaint':{selection:{x:8,y:8,width:32,height:32},context:16,padding:8,effort:'high'},
    outpaint:{extension:{left:8,top:8,right:16,bottom:8},inpaint_strength:.85,padding:4},
    enhance:{magnitude:3,factor:1.5,strength:.62,noise:.08},'max-enhance':{magnitude:2},
    colorize:{defry:2,prompt:'green'},emotion:{emotion:'happy',defry:3,prompt:'blue'},
    'bg-removal':{},lineart:{},sketch:{},declutter:{},'declutter-keep-bubbles':{},
  };
  for(const [tool,settings] of Object.entries(tools)) {
    const local=tool==='pixel-snap';
    const a={...op,job_id:'sdk-matrix-'+tool,tool,settings,confirm_full_edit:true,
      source:tool==='enhance'?{generation_id:job.completed[0].id}:tool==='outpaint'?{background_id:item.id,mask_id:bg.masks[0].id}:op.source,
      ...(local?{edited:mask}:{})};
    const next=await call('review_image_operation',a);
    const count=events.length, prompts=reviews.length;
    assert.equal(next.local_approval_required,local,tool);
    assert.equal(next.review.plan.tool,tool);
    const executed=(await call('execute_image_operation',permit(next))).result;
    assert.equal(executed.phase,'complete',tool+' '+JSON.stringify(executed.receipt.error));
    assert.equal(executed.completed[0].tool,tool);
    assert.equal(events.length-count,local?0:1);
    assert.equal(reviews.length-prompts,local?1:0,tool);
    const payload=events.at(-1).payload;
    if(tool==='enhance')assert.deepEqual([payload.parameters.strength,payload.parameters.noise,payload.parameters.width],[.62,.08,96]);
    if(tool==='outpaint')assert.equal(payload.parameters.width,88);
    if(tool==='emotion')assert.equal(payload.prompt,'happy;;blue');
    if(tool==='colorize')assert.equal(payload.defry,2);
    if(tool==='bg-removal')assert.equal(executed.completed[0].variants,3);
    if(tool==='max-enhance')assert.equal(payload.parameters.upscaled_enhance,true);
    if(payload.req_type)assert.equal(payload.req_type,tool);
  }
  const after=events.length;
  const localArgs={...op,job_id:'local-stop-1',tool:'canvas',edited:mask,settings:{edit_summary:{output_size:{width:64,height:64}}}};
  const localReview=await call('review_image_operation',localArgs);
  const localId={job_id:localArgs.job_id};
  assert.equal((await raw('stop_job',localId)).ok,false);
  state.approve='hold';
  const countBefore=reviews.length;
  const localWait=call('execute_image_operation',permit(localReview));
  await until(()=>reviews.length>countBefore);
  assert.equal((await peer('studio_job_status',localId)).ok,false);
  assert.equal((await peer('stop_job',localId)).ok,false);
  assert.equal((await call('studio_job_status',localId)).result.phase,'waiting');
  assert.equal((await call('stop_job',localId)).result.stop,true);
  const approve=()=>{
    const {id,digest}=reviews.at(-1);
    app.child.send({channel:'ai-approval-result',id,digest,approved:true});
  };
  approve();
  assert.equal((await localWait).result.phase,'stopped');
  assert.equal((await call('studio_job_status',localId)).result.phase,'stopped');
  assert.equal((await raw('job_status',{request_id:localId.job_id})).ok,false);
  const stale=await call('review_generate_image',{...i2i,job_id:'changed-1'});
  const countBeforeStale=reviews.length;
  await saveMedia(app,image(64,14));
  state.approve=false;
  assert.equal((await raw('execute_generate_image',permit(stale))).error.type,'review_changed');
  assert.equal(reviews.length,countBeforeStale);
  assert.equal(events.length,after);
  const deniedLocal=await call('review_image_operation',{...localArgs,job_id:'denied-01'});
  assert.equal((await raw('execute_image_operation',permit(deniedLocal))).error.type,'approval_denied');
  assert.equal(reviews.length,countBeforeStale+1);
  assert.equal(reviews.at(-1).effect,'write');
  assert.equal(events.length,after);
  state.approve=true;
  const current=await call('read_draft');
  const changed=await call('edit_draft',{revision:current.result.revision,edits:[{type:'text',field:'positive',mode:'replace',value:'QUEUE_STOP'}]});
  const stopArgs={job_id:'cancel-01'};
  const held=await call('review_generate_image',{...generation,...stopArgs,repeat:2,revision:changed.result.revision});
  const pending=call('execute_generate_image',permit(held));
  await until(()=>events.length>after);
  assert.equal((await peer('stop_job',stopArgs)).ok,false);
  assert.equal((await peer('studio_job_status',stopArgs)).ok,false);
  assert.equal((await call('stop_job',stopArgs)).result.stop,true);
  assert.equal((await pending).result.phase,'stopped');
  assert.equal(events.length,after+1);
  const editSettings=async(patch,text)=>{
    const revision=(await call('read_draft')).result.revision;
    return (await call('edit_draft',{revision,edits:[{type:'settings',patch},
      {type:'text',field:'positive',mode:'replace',value:text}]})).result.revision;
  };
  const literal='||sky|earth||, __fruit__';
  const rawRevision=await editSettings({raw:true,seed:619},literal);
  const literalArgs={...generation,job_id:'literal-01',revision:rawRevision};
  assert.equal((await raw('review_generate_image',{...literalArgs,camera:{enabled:true}})).ok,false);
  const rawPlan=await call('review_generate_image',literalArgs);
  assert.equal((await call('execute_generate_image',permit(rawPlan))).result.phase,'complete');
  assert.equal(events.at(-1).payload.input,literal);
  await call('library_create',{kind:'wildcard',data:{key:'fruit',selection_mode:'sequential',entries:['plum','kiwi']}});
  const fixed=await editSettings({raw:false},literal);
  for(const word of ['plum','kiwi']){
    const a={...generation,revision:fixed,job_id:'choice-'+word};
    const first=await call('review_generate_image',a);
    assert.ok(first.review.positive.caption.base_caption.includes(word));
    const result=await call('execute_generate_image',permit(first));
    assert.equal(result.result.phase,'complete');
    assert.deepEqual(first.review.positive,events.at(-1).payload.parameters.v4_prompt);
  }
  const cv=await editSettings({model:curated,width:64,height:64},'orchard');
  const args={...generation,revision:cv,model:curated,job_id:'curated-01'};
  assert.equal((await raw('review_generate_image',{...args,references:refs.slice(0,1)})).ok,false);
  const plain=await call('review_generate_image',args);
  const curatedResult=(await call('execute_generate_image',permit(plain))).result;
  assert.equal(curatedResult.phase,'complete');
  assert.equal(events.at(-1).payload.model,curated);
  assert.equal(curatedResult.completed[0].model,curated);
  assert.ok(reviews.every(event=>event.effect==='write'),'unexpected billing approval');
  for(const [name,fields] of app.coverage)t.diagnostic('CUSTODY-FIELDS '+JSON.stringify({
    name,fields:[...fields].sort(),evidence:'tests/parity-custody.test.mjs · SDK STDIO · isolated server, mock approval and provider',
  }));
});


test('64: every declared image tool is reviewed locally with nested settings forwarded',async t=>{
  const {initialComposition}=await import('../src/image-tools/composition-geometry.js');
  const inputs=JSON.parse(await readFile(new URL('../src/studio/inputs.json',import.meta.url),'utf8'));
  const tools=inputs.review_image_operation.properties.tool.enum;
  const {ctx,stats}=await direct(t);
  const source={asset:(await saveMedia(ctx,image(128))).name};
  const edited=(await saveMedia(ctx,image(128,77))).name;
  const settings={
    'pixel-snap':{gridX:4,gridY:4,scale:4,palette:'limit',colors:16,alpha:'binary',threshold:120},
    canvas:{edit_summary:{output_size:{width:128,height:128}}},
    'focused-inpaint':{selection:{x:32,y:24,width:40,height:32},context:16,padding:8,effort:'high'},
    outpaint:{extension:{right:16},image_strength:.55,image_noise:.12,inpaint_strength:.9,padding:12},
    composition:{composition:initialComposition(128,128),seam:3,padding:8},
    enhance:{factor:1.5,magnitude:3,noise:.12,strength:.5},
    'max-enhance':{magnitude:2},
    colorize:{prompt:'green',defry:2},emotion:{prompt:'blue',emotion:'happy',defry:1},
  };
  const mask=(await saveMedia(ctx,await sharp(image(128)).ensureAlpha(0).raw().toBuffer().then(p=>{
    p[3]=255;
    return sharp(p,{raw:{width:128,height:128,channels:4}}).png().toBuffer();
  }))).name;
  for(const [i,tool] of tools.entries()){
    // A separate actor session per tool exercises the three-review bound.
    const user={...ctx,billing:{...ctx.billing}};
    const local=['canvas','pixel-snap'].includes(tool);
    const a={revision:0,job_id:'tool-case-'+i,source,tool,confirm_full_edit:true,settings:settings[tool]??{},
      ...(local?{edited}:{}),...(tool==='composition'?{mask}:{})};
    const r=await operation.review(a,user);
    assert.equal(r.plan.tool,tool);
    assert.equal(r.requires_external_permission,!local);
    assert.match(r.request_sha256,/^[0-9a-f]{64}$/);
    if(tool==='composition')assert.match(r.preview_sha256,/^[0-9a-f]{64}$/);
    if(tool==='outpaint')assert.equal(r.plan.request_size.width,144);
    if(tool==='enhance')assert.equal(r.plan.request_size.width,192);
    if(tool==='emotion'||tool==='colorize')assert.ok(r.plan.director_prompt_tokens>0);
  }
  assert.deepEqual(stats,{queries:0,decisions:0,posts:0,verify:0});
});
