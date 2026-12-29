import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {setTimeout as wait} from 'node:timers/promises';
import {createBilling,payloadDigest} from '../src/services/ai-billing.js';
import {createApprovals} from '../src/services/ai-approval.js';
import {createWorkQueue} from '../src/services/work-queue.js';
import {encodeRgbPng} from '../src/services/generation-image-utils.js';
import {createImageToolService} from '../src/image-tools/service.js';

const actor='artist',snapshot=()=>({mode:'text-to-image'});
const confirm=()=>assert.fail('Unexpected decision');
async function finish(queue,{id}) {
  for(let i=0;i<300;i++) {
    const row=queue.get(actor,id);
    if(!['running','queued'].includes(row.status))return row;
    await wait(10);
  }
  assert.fail('Timed out');
}

test('501 | paid actions retain effects and permissions, with no cost approval channel',async()=>{
  const tools=JSON.parse(await readFile(new URL('../mcp/tools.json',import.meta.url),'utf8'));
  const policy=t=>t._meta['chaessi.dev/action'];
  const paid=tools.filter(t=>t._meta['chaessi.dev/effect']==='paid');
  assert.equal(tools.length,213);
  assert.deepEqual(paid.map(t=>t.name).sort(),['execute_generate_image','execute_image_operation','generation_submit','image_run']);
  for(const tool of paid){
    const p=policy(tool);
    assert.equal(p.approval,'none');
    assert.equal(p.external,true);
    assert.equal(p.cost,'possible');
    assert.ok(p.errors.includes('cost_limit')&&!p.errors.includes('approval_required'));
    assert.equal(tool.annotations.destructiveHint,true);
    assert.equal(tool.annotations.openWorldHint,true);
  }
  for(const name of ['library_delete','desktop_edit','execute_composite_inpaint','studio_execute_composite_inpaint'])
    assert.equal(policy(tools.find(t=>t.name===name)).approval,'required');
  const review=name=>tools.find(t=>t.name===name).outputSchema.properties.local_approval_required;
  assert.deepEqual(review('review_generate_image'),{const:false});
  assert.deepEqual(review('review_image_operation'),{type:'boolean'});
  const {confirm:decide}=createApprovals({decide:confirm});
  await assert.rejects(decide({actor,name:'generation_submit',effect:'paid'}),{type:'approval_policy_missing'});
});

function generation() {
  const queue=createWorkQueue(),log={posts:0,checks:0,access:true,eligible:true};
  const payload={model:'nai-diffusion-5-full',input:'synthetic',parameters:{seed:1,n_samples:1,width:64,height:64,steps:20}};
  const billing=createBilling({queue,confirm,
    verifyAccess:async()=>{
      if(!log.access)throw Object.assign(new Error('revoked'),{publicMessage:'revoked',type:'permission_denied'});
    },
    imageTools:{pricingEligibility:async()=>{log.checks++;return log.eligible;}},
    generate:async(body,prepared)=>{
      if(!prepared)return {payload,preset:{params:{}},request_hash:payloadDigest(payload,{})};
      await prepared.guard(payload,{});
      log.posts++;
      if(log.posts===2)log.eligible=false;
      return {generation:{id:String(log.posts)}};
    }});
  return {queue,log,billing};
}

test('501 | a free-only cap rejects conditional estimates, failed checks and paid references',async()=>{
  const {billing,log}=generation();
  const quote=await billing.review(actor,{},snapshot());
  const request={request_id:'free',preview_id:quote.preview_id,max_anlas:0};
  await assert.rejects(billing.submit(actor,request,snapshot),{type:'cost_limit'});
  const ref=()=>({...snapshot(),precise_references:[{}]});
  request.preview_id=(await billing.review(actor,{opus_available:true},ref())).preview_id;
  await assert.rejects(billing.submit(actor,request,ref),{type:'cost_limit'});
  assert.equal(log.checks,0);
  request.preview_id=(await billing.review(actor,{opus_available:true},snapshot())).preview_id;
  for(const state of [null,false]){
    log.eligible=state;
    await assert.rejects(billing.submit(actor,request,snapshot),{type:'cost_limit'});
  }
  assert.equal(log.checks,2);
  assert.equal(log.posts,0);
});

test('501 | losing free allowance stops a repeat before frame three, no retry or approval',async()=>{
  const {billing,queue,log}=generation();
  const {preview_id}=await billing.review(actor,{opus_available:true,count:5},snapshot());
  const request={request_id:'quota',preview_id,max_anlas:0,count:5};
  const row=await finish(queue,await billing.submit(actor,request,snapshot));
  assert.equal(row.error.type,'cost_limit');
  assert.equal(row.completed,2);
  assert.equal(row.delivery_unknown,false);
  assert.equal(row.automatic_retry,false);
  assert.deepEqual(await billing.submit(actor,request,snapshot),row);
  assert.equal(log.posts,2);
});

test('501 | disconnect between admission and dispatch prevents a send',async()=>{
  const {billing,queue,log}=generation();
  const job=await billing.submit(actor,{request_id:'revoked'},snapshot);
  log.access=false;
  const row=await finish(queue,job);
  assert.equal(row.error.type,'permission_denied');
  assert.equal(row.delivery_unknown,false);
  assert.equal(log.posts,0);
});

test('501 | image plan expires before admission only, final account snapshot blocks a repriced send',async()=>{
  let checks=0,posts=0,clock=1;
  const imageTools=createImageToolService({getToken:()=>'fixture',fetchImpl:async(url,options)=>{
    if(options.method==='POST'){posts++;throw Error('Unexpected POST');}
    assert.equal(String(url),'https://image.novelai.net/user/data');
    return Response.json({subscription:{active:true,tier:3,usage:{isNegative:++checks===4}}});
  }});
  const queue=createWorkQueue();
  const billing=createBilling({queue,confirm,imageTools,now:()=>clock,reserveImageTool:(owner,id)=>{
    const run=imageTools.reserve(id,owner);
    return (_,signal)=>run(signal);
  }});
  const body={tool:'lineart',source_png:encodeRgbPng(Buffer.alloc(64*64*3,150),64,64).toString('base64')};
  const plan=async()=>{
    const result=await imageTools.prepare(body,actor);
    assert.equal(result.plan.cost.anlas,0);
    billing.rememberImage(actor,body,result);
    return {prepared_id:result.prepared_id,request_id:'image',max_anlas:0};
  };
  const expired=await plan();
  clock+=300001;
  await assert.rejects(billing.runImage(actor,expired),{type:'preview_expired'});
  const job=await billing.runImage(actor,await plan());
  clock+=300001;
  const row=await finish(queue,job);
  assert.equal(row.error.type,'cost_limit');
  assert.equal(row.delivery_unknown,false);
  assert.equal(checks,4);
  assert.equal(posts,0);
  assert.equal(imageTools.isBusy(),false);
});
