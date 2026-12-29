import {testConnection} from './ai-connect-fixture.mjs';
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {setTimeout as wait} from 'node:timers/promises';
import {createApprovals} from '../src/services/ai-approval.js';
import {createWorkQueue} from '../src/services/work-queue.js';
import {encodeRgbPng} from '../src/services/generation-image-utils.js';
import {createBilling,payloadDigest} from '../src/services/ai-billing.js';

async function profile(t) {
  const base=await mkdtemp(path.join(tmpdir(),'bill-fixture-'));
  t.after(()=>rm(base,{force:true,recursive:true,maxRetries:3}));
  return base;
}
async function until(check) {
  for (let n=0;n<600;n++) {
    const value=await check();
    if (value) return value;
    await wait(20);
  }
  assert.fail('Timed out waiting for test job');
}
// Extend the offline fixture only. Every other URL is handled by the network-denying test provider.
const balanceFixture=`
  const offline=globalThis.fetch;
  let balance=100;
  globalThis.fetch=async(url,options)=>{
    if(String(url)==='https://image.novelai.net/user/data'){
      const account=await (await offline(url,options)).json();
      account.subscription.trainingStepsLeft.fixedTrainingStepsLeft=balance;
      return Response.json(account);
    }
    if(String(url).endsWith('/ai/generate-image-stream')){
      const p=JSON.parse(await options.body.get('request').text());
      if(p.input.includes('LOW_BALANCE')){
        process.send({channel:'synthetic-provider',tag:'insufficient'});
        return new Response('Insufficient Anlas',{status:402});
      }
    }
    if(String(url).endsWith('/ai/upscale'))balance--;
    return offline(url,options);
  };
`;
async function launch(t,root,trackBalance=false) {
  const child=fork(new URL('../server.mjs',import.meta.url),[],{
    silent:true,windowsHide:true,execArgv:['--import',new URL('queue402-provider.mjs',import.meta.url).href,
      ...(trackBalance?['--import','data:text/javascript,'+encodeURIComponent(balanceFixture)]:[])],
    env:{SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,PORT:'0',TEMP:root,TMP:root,USERPROFILE:root,APPDATA:root,LOCALAPPDATA:root,HOME:root,
      CHAESSI_ELECTRON_SERVER:'1',CHAESSI_PRIVATE_TEST_PROFILE:root,CHAESSI_USER_DATA_DIR:root,
      NAI_ACCESS_TOKEN:'synthetic-queue-fixture'},
  });
  const exit=once(child,'exit');
  const close=async()=>{if(child.connected)child.kill();await exit;};
  t.after(close);
  const calls=[],reviews=[];
  const state={allow:true};
  child.on('message',event=>{
    if (event.channel==='synthetic-provider') calls.push(event);
    if (event.channel==='app-render') {
      // Deterministic test fixture in place of a browser canvas.
      const {op,data,fileName}=event.payload;
      const result=op==='source' ? {width:64,height:64,originalWidth:64,originalHeight:64,
        base64:data,mimeType:'image/png',fileName} : {png:data,binary:data,coverage:1/4096};
      child.send({channel:'app-render-result',id:event.id,ok:true,result});
    }
    if (event.channel==='ai-approval') {
      reviews.push(event);
      if (state.allow==='hold') return;
      child.send({channel:'ai-approval-result',id:event.id,digest:'wrong',approved:true});
      child.send({channel:'ai-approval-result',id:event.id,digest:event.digest,approved:state.allow});
    }
  });
  await once(child,'message',{signal:AbortSignal.timeout(15000)});
  const {port,secret}=JSON.parse(await readFile(path.join(root,'automation-public-endpoint.json'),'utf8'));
  const connection=await testConnection(root);
  const raw=async(name,args={},actor='artist',access=connection)=>{
    const r=await fetch('http://127.0.0.1:'+port+'/api/automation',{
      method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+secret},
      body:JSON.stringify({actor,name,args,connection:access}),
    });
    return r.json();
  };
  const call=async(...params)=>{
    const r=await raw(...params);
    assert.equal(r.ok,true,JSON.stringify(r.error));
    return r.result;
  };
  const done=job=>until(async()=>{
    const receipt=await call('job_status',{id:job.id});
    return !['queued','running'].includes(receipt.status) && receipt;
  });
  return {call,raw,done,calls,reviews,state,close,child};
}

test('application approval binds a single request and refuses denial, changed targets and expiry',async()=>{
  let clock=100,version=0,accept=false;
  const checks=[];
  const approvals=createApprovals({api:async()=>({version}),now:()=>clock,
    decide:async event=>{checks.push(event);return accept===true || (typeof accept==='function' && accept());}});
  const action={actor:'operator',name:'library_delete',args:{kind:'base',id:'test'},ws:{},effect:'delete'};
  await assert.rejects(approvals.approve(action),{type:'approval_denied'});
  accept=()=>{clock+=300000;return true;};
  await assert.rejects(approvals.approve(action),{type:'approval_expired'});
  accept=()=>{version++;return true;};
  await assert.rejects(approvals.approve(action),{type:'review_changed'});
  accept=true;
  assert.equal((await approvals.approve(action)).approved,true);
  assert.equal(new Set(checks.map(r=>r.id)).size,4);
  assert.equal(new Set(checks.map(r=>r.digest)).size,4);
});

test('review expiry stops admission only and payload drift still stops dispatch',async()=>{
  let clock=1,network=0,mutate=false;
  const queue=createWorkQueue();
  const confirm=()=>assert.fail('Unexpected spending decision');
  const payload={model:'nai-diffusion-5-full',input:'synthetic',parameters:{seed:19,width:64,height:64,steps:23,n_samples:1}};
  const billing=createBilling({queue,confirm,now:()=>clock,generate:async(body,prepared)=>{
    if (!prepared) return {payload,preset:{params:{}},request_hash:payloadDigest(payload,{})};
    await prepared.guard(mutate?{...payload,input:'changed'}:payload,{});
    return {generation:{id:String(++network)}};
  }});
  const snapshot=()=>({mode:'text-to-image'});
  const preview=await billing.review('actor',{},snapshot());
  clock+=300001;
  await assert.rejects(billing.submit('actor',{preview_id:preview.preview_id,request_id:'late'},snapshot),{type:'preview_expired'});
  const next=await billing.review('actor',{count:30},snapshot());
  const job=await billing.submit('actor',{request_id:'batch',preview_id:next.preview_id,count:30},snapshot);
  clock+=300001;
  await until(()=>queue.get('actor',job.id).status==='completed');
  assert.equal(network,30);
  mutate=true;
  const drift=await billing.submit('actor',{request_id:'drift'},snapshot);
  await until(()=>queue.get('actor',drift.id).status==='failed');
  assert.equal(queue.get('actor',drift.id).error.type,'preview_changed');
  assert.equal(network,30);
});

test('501 · 30 requested images, free and paid costs, balance, rejection and uncertain delivery without cost IPC',async t=>{
  const app=await launch(t,await profile(t),true);
  const {call,raw,done,reviews,calls}=app;
  app.state.allow=false;
  const edit=(base,params={})=>call('workspace_edit',{base,params:{width:64,height:64,seed:321,qualityPreset:'none',ucPreset:4,...params}});
  await edit('batch');
  const status=await call('status');
  for(const name of ['generation_submit','image_run','execute_generate_image','execute_image_operation']){
    assert.ok(status.tools.includes(name));
    assert.ok(!status.approval_required.includes(name));
  }
  for(const name of ['library_delete','desktop_edit','execute_composite_inpaint','studio_execute_composite_inpaint'])
    assert.ok(status.approval_required.includes(name),name);
  const usage=await call('account_usage');
  assert.equal(usage.anlas_balance,100);assert.equal(usage.stamina_percent,80);
  const zero=await call('generation_preview',{opus_available:true});
  assert.equal(zero.cost.anlas,0);
  const free=await done(await call('generation_submit',{request_id:'free',max_anlas:0,preview_id:zero.preview_id}));
  assert.equal(free.status,'completed');assert.equal(free.estimated_anlas,0);
  assert.equal(calls.length,1);
  await edit('batch',{steps:31});
  const review=await call('generation_preview',{count:30});
  const args={preview_id:review.preview_id,request_id:'batch30',count:30,max_anlas:review.max_anlas};
  assert.ok(review.cost.anlas>0);
  assert.equal(review.max_anlas,30*review.cost.anlas);
  assert.equal((await raw('generation_submit',{...args,max_anlas:0})).error.type,'cost_limit');
  const receipt=await done(await call('generation_submit',args));
  assert.equal(receipt.status,'completed',JSON.stringify(receipt.error));
  assert.equal(receipt.completed,30);
  assert.equal(new Set(receipt.generation_ids).size,30);
  assert.equal(receipt.estimated_anlas,args.max_anlas);
  assert.deepEqual(await call('generation_submit',args),receipt);
  assert.equal(calls.length,31);
  const data=encodeRgbPng(Buffer.alloc(64*64*3,180),64,64).toString('base64');
  const prices=[];
  for(const tool of ['upscale','lineart','bg-removal']){
    const plan=await call('image_prepare',{tool,data});
    const job=await done(await call('image_run',{prepared_id:plan.prepared_id,request_id:tool,max_anlas:plan.max_anlas}));
    assert.equal(job.status,'completed',JSON.stringify(job.error));
    assert.equal(job.estimated_anlas,plan.max_anlas);
    assert.equal(job.actual_anlas,tool==='upscale'?1:0);
    prices.push(job.estimated_anlas);
  }
  assert.equal(prices[1],0);assert.ok(prices[0]>0&&prices[2]>prices[0]);
  assert.equal((await call('account_usage')).anlas_balance,99);
  await edit('LOW_BALANCE');
  const failed=await done(await call('generation_submit',{request_id:'insufficient'}));
  assert.equal(failed.status,'failed');
  assert.equal(failed.error.type,'novelai_request_failed');
  assert.equal(failed.automatic_retry,false);
  assert.deepEqual(await call('generation_submit',{request_id:'insufficient'}),failed);
  assert.equal(calls.filter(c=>c.tag==='insufficient').length,1);
  await edit('QUEUE_FAIL');
  const interrupted=await done(await call('generation_submit',{request_id:'uncertain'}));
  assert.equal(interrupted.delivery_unknown,true);
  assert.deepEqual(await call('generation_submit',{request_id:'uncertain'}),interrupted);
  assert.equal(calls.filter(c=>c.tag==='QUEUE_FAIL').length,1);
  assert.equal(reviews.length,0);
  t.diagnostic(JSON.stringify({costIPC:reviews.length,completed:receipt.completed,estimate:receipt.estimated_anlas,prices,free:free.estimated_anlas}));
});

test('unreadable durable receipt blocks new AI work and keeps direct UI generation available',async t=>{
  const rootDir=await profile(t);
  const queue=createWorkQueue({rootDir});
  queue.submit('artist','id',1,async()=>({generation:{id:'synthetic'}}));
  await until(()=>queue.lookup('artist','id').status==='completed');
  const folder=path.join(rootDir,'ai-job-receipts');
  await writeFile(path.join(folder,(await readdir(folder))[0]),'incomplete');
  const after=createWorkQueue({rootDir});
  assert.throws(()=>after.submit('artist','id',1,()=>{}),{type:'receipt_store_unavailable'});
  assert.equal((await after.runUser('id',async()=>({generation:{id:'saved'}}))).generation.id,'saved');
});

test('random text, automatic seed, sequential turns and raw text match the actual multipart request',async t=>{
  const root=await profile(t);
  const {call,raw,done,reviews,state,calls}=await launch(t,root);
  const edit=base=>call('workspace_edit',{base,params:{width:64,height:64,qualityPreset:'none',ucPreset:4}});
  const template='||sun|moon||, __palette__';
  await edit(template);
  assert.equal(reviews.length,0);
  const denied=await raw('generation_submit',{request_id:'not-allowed'},'artist',await testConnection(root,{readOnly:true}));
  assert.equal(denied.error.type,'permission_denied');
  assert.equal(reviews.length,0);
  const creating={kind:'wildcard',data:{key:'palette',entries:['red','blue','green']}};
  state.allow=false;
  assert.equal((await raw('library_create',creating)).error.type,'approval_denied');
  assert.equal((await call('library_list',{kind:'wildcard'})).total,0);
  state.allow=true;
  const {wildcard}=await call('library_create',creating);
  const index=async()=> (await call('library_get',{kind:'wildcard',id:wildcard.id})).wildcard.sequence.next_index;
  assert.equal(await index(),0);
  const p=await call('generation_preview',{count:2,opus_available:true});
  assert(p.preview_id && p.max_anlas>0 && p.expires_at>Date.now());
  assert.equal(await index(),0);
  const submit={preview_id:p.preview_id,request_id:'batch',count:2,max_anlas:p.max_anlas};
  const send=data=>raw('generation_submit',{...submit,...data});
  assert.equal((await send({count:3})).error.type,'preview_changed');
  assert.equal((await send({max_anlas:p.max_anlas-1})).error.type,'cost_limit');
  assert.equal((await raw('generation_submit',submit,'other')).error.type,'preview_expired');
  assert.equal((await send({approved:true})).ok,false);
  state.allow=false;
  const decisionCount=reviews.length;
  assert.equal(await index(),0);
  assert.equal(calls.length,0);
  const [a,b]=await Promise.all([call('generation_submit',submit),call('generation_submit',submit)]);
  assert.equal(a.id,b.id);
  const completed=await done(a);
  assert.equal(completed.status,'completed',JSON.stringify(completed.error));
  assert.equal(completed.completed,2);
  assert.equal(completed.max_anlas,p.max_anlas);
  assert.match(completed.review_hash,/^[0-9a-f]{64}$/);
  assert.ok(!('approval_id' in completed)&&!('expires_at' in completed));
  assert.equal(reviews.length,decisionCount);
  assert.deepEqual(calls[0].payload,p.payload);
  assert.match(calls[0].payload.input,/red/);
  assert.match(calls[1].payload.input,/blue/);
  assert.equal(await index(),2);
  assert.equal((await send({count:1})).error.type,'request_conflict');
  assert.equal((await send({request_id:'reuse'})).error.type,'preview_expired');
  assert.equal(calls.length,2);
  const literal=await call('generation_preview',{raw:true});
  assert.equal(literal.payload.input,template);
  const job=await call('generation_submit',{request_id:'literal',preview_id:literal.preview_id});
  const final=await done(job);
  assert.equal(final.status,'completed',JSON.stringify(final.error));
  assert.deepEqual(calls.at(-1).payload,literal.payload);
  assert.equal(await index(),2);
  const last=await call('generation_preview');
  await edit('different');
  assert.equal((await send({request_id:'changed',preview_id:last.preview_id})).error.type,'preview_changed');
  assert.equal(calls.length,3);
  await call('workspace_undo');
  assert.equal((await send({request_id:'stale-revision',preview_id:last.preview_id})).error.type,'revision_conflict');
  const folder=path.join(root,'ai-job-receipts');
  for(const file of await readdir(folder)) {
    const receipt=await readFile(path.join(folder,file),'utf8');
    assert(!receipt.includes('palette')&&!receipt.includes('synthetic-queue-fixture'));
  }
});

test('durable receipts survive both completed and interrupted delivery without replay or cross-actor access',async t=>{
  const root=await profile(t);
  const a=await launch(t,root), instance=(await a.call('status')).app_instance;
  assert(instance && instance===(await a.call('status')).app_instance);
  await a.call('workspace_edit',{base:'FIRST',params:{width:64,height:64,seed:87}});
  const first=await a.call('generation_submit',{request_id:'one'});
  assert.equal((await a.done(first)).status,'completed');
  await a.call('workspace_edit',{base:'QUEUE_STOP'});
  const running=await a.call('generation_submit',{request_id:'two'});
  await until(()=>a.calls.length===2);
  const waiting=await a.call('generation_submit',{request_id:'three'});
  await a.close();
  const b=await launch(t,root);
  assert.notEqual((await b.call('status')).app_instance,instance);
  for (const job of [first,running,waiting]) {
    const replay=await b.call('generation_submit',{request_id:job.request_id});
    assert.equal(replay.id,job.id);
    assert.equal(replay.status,job===first?'completed':'unknown');
    if (job!==first) assert.equal(replay.delivery_unknown,true);
    assert.deepEqual(replay,await b.call('job_status',{id:job.id}));
    assert.equal((await b.raw('job_status',{id:job.id},'other')).error.type,'job_not_found');
  }
  assert.equal((await b.raw('generation_submit',{request_id:'two',count:5})).error.type,'request_conflict');
  assert.equal((await b.raw('image_run',{request_id:'one',prepared_id:first.id})).error.type,'request_conflict');
  assert.equal(b.calls.length,0);
  assert.equal(b.reviews.length,0);
});

test('image plan requires the correct actor, estimated cap and unique request without a cost decision',async t=>{
  const root=await profile(t), app=await launch(t,root);
  const data=encodeRgbPng(Buffer.alloc(64*64*3,140),64,64).toString('base64');
  const plan=await app.call('image_prepare',{tool:'upscale',data});
  assert(plan.max_anlas>0);
  const args={prepared_id:plan.prepared_id,request_id:'tool'};
  assert.equal((await app.raw('image_run',args,'other')).error.type,'tool_plan_expired');
  assert.equal((await app.raw('image_run',{...args,max_anlas:0})).error.type,'cost_limit');
  app.state.allow=false;
  assert.equal(app.calls.length,0);
  const job=await app.call('image_run',args);
  assert.equal(app.reviews.length,0);
  const receipt=await app.done(job);
  assert.equal(receipt.status,'completed',JSON.stringify(receipt.error));
  assert.equal(receipt.actual_anlas,0);
  assert.equal((await app.raw('image_run',{...args,request_id:'again'})).error.type,'tool_plan_expired');
  await app.close();
  const next=await launch(t,root);
  assert.deepEqual(await next.call('image_run',args),receipt);
  assert.equal(next.calls.length,0);
});


test('inpaint review binds the padded mask PNG and exact V5 payload before external dispatch',async t=>{
  const app=await launch(t,await profile(t));
  const data=encodeRgbPng(Buffer.alloc(64*64*3,140),64,64).toString('base64');
  const bits=Buffer.alloc(64*64*3);
  bits.fill(255,0,3);
  const mask=encodeRgbPng(bits,64,64).toString('base64');
  await app.call('workspace_edit',{base:'corner',params:{seed:345}});
  await app.call('image_source',{data,mode:'inpaint'});
  await app.call('image_mask',{data:mask,channel:'rgb'});
  const preview=await app.call('generation_preview');
  assert(preview.generation_mask_png && preview.generation_mask_png!==mask);
  const job=await app.call('generation_submit',{preview_id:preview.preview_id,request_id:'mask'});
  const result=await app.done(job);
  assert.equal(result.status,'completed',JSON.stringify(result.error));
  assert.equal(app.calls.length,1);
  assert.equal(app.reviews.length,0);
  assert.equal(app.calls[0].mask,preview.generation_mask_png);
  assert.deepEqual(app.calls[0].payload,preview.payload);
});

test('persistent deletion requires current target consent and rejects reusing a prior IPC response',async t=>{
  const app=await launch(t,await profile(t));
  const {preset}=await app.call('library_create',{kind:'base',data:{name:'saved',prompt:'synthetic'}});
  const target={kind:'base',id:preset.id};
  app.state.allow=false;
  assert.equal((await app.raw('library_delete',target)).error.type,'approval_denied');
  const before=app.reviews.at(-1);
  assert.equal((await app.call('library_get',target)).preset.id,preset.id);
  app.state.allow='hold';
  const pending=app.raw('library_delete',target);
  await until(()=>app.reviews.at(-1).id!==before.id);
  const next=app.reviews.at(-1);
  app.child.send({channel:'ai-approval-result',id:before.id,digest:before.digest,approved:true});
  app.state.allow=true;
  const update=await app.call('library_update',{...target,updated_at:preset.updated_at,data:{name:'new',prompt:'next'}},'other');
  app.child.send({channel:'ai-approval-result',id:next.id,digest:next.digest,approved:true});
  assert.equal((await pending).error.type,'review_changed');
  assert.equal((await app.call('library_get',target)).preset.name,update.preset.name);
  await app.call('library_delete',target);
  assert.equal((await app.call('library_list',{kind:'base'})).total,0);
  assert.equal(app.calls.length,0);
});

test('revoking a connection after review prevents admission even without a cost dialog',async t=>{
  const root=await profile(t);
  const app=await launch(t,root);
  await app.call('workspace_edit',{base:'test',params:{width:64,height:64}});
  const {preview_id}=await app.call('generation_preview');
  await writeFile(path.join(root,'ai-connections.json'),JSON.stringify({format:1,targets:{},blocked:['artist']}));
  const denied=await app.raw('generation_submit',{request_id:'disconnect',preview_id});
  assert.equal(denied.error.type,'disconnected');
  assert.equal(app.calls.length+app.reviews.length,0);
});


test('desktop confirmation defaults to deny, localizes the decision and returns only a bound response',async()=>{
  const {showApproval}=await import('../src/services/ai-approval-dialog.js');
  const sent=[];
  const child={connected:true,send:reply=>sent.push(reply)};
  for (const [locale,button] of [['ko-KR','거절'],['en-US','Deny'],['ja-JP','拒否']]) {
    const review={actor:'artist',name:'library_delete',id:locale,digest:'abc',request_id:'one',
      expires_at:Date.now()+30000,count:2,effect:'delete',details:{name:'test'}};
    let view;
    const host={app:{getLocale:()=>locale},dialog:{showMessageBox:async options=>{
      view=options;
      return {response:options.defaultId};
    }}};
    await showApproval(child,review,host);
    assert.equal(view.defaultId,0);
    assert.equal(view.cancelId,0);
    assert.equal(view.buttons[0],button);
    assert.doesNotMatch(view.detail,/Anlas/);
    await showApproval(child,{...review,effect:'paid'}, {app:host.app,dialog:{showMessageBox:()=>assert.fail('cost dialog')}});
    assert.equal(sent.at(-1).approved,false);
    assert.deepEqual(sent.at(-1),{channel:'ai-approval-result',id:locale,digest:'abc',approved:false});
    host.dialog.showMessageBox=async()=>({response:1});
    await showApproval(child,{...review,id:locale+'2'},host);
    assert.equal(sent.at(-1).approved,true);
    await showApproval(child,{...review,id:locale+'3',expires_at:Date.now()-1},host);
    assert.equal(sent.at(-1).approved,false);
  }
});
