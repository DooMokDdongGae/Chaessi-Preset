import {setTimeout as wait} from 'node:timers/promises';
import {check,sha,generationInput,operationInput} from './custody-input.js';
import {digest} from '../services/ai-receipts.js';
import {countTokens} from '../automation/editor-analysis.js';
import {estimateGeneration} from '../image-tools/contracts.js';
import {attachV5Precise} from '../adapters/novelai-v5-precise.js';

const holders=new WeakMap(), sessions=new WeakMap();
// The original Studio short job ID is session-local. Durable actor receipts
// remain available separately through the app's existing job_status action.
function jobs(ctx) {
  const key=ctx.session;
  check(key && typeof key==='object','session_required');
  if(!sessions.has(key)) sessions.set(key,new Map());
  return sessions.get(key);
}
function owner(ctx) {
  let owners=holders.get(ctx.billing);
  if (!owners) holders.set(ctx.billing,owners=new Map());
  if (!owners.has(ctx.actor)) owners.set(ctx.actor,{plans:new Map(),waiting:new Map()});
  return owners.get(ctx.actor);
}
function jobId(a) {
  check(/^[A-Za-z0-9_-]{8,80}$/.test(a.job_id) && !/^PRESET401-LIVE-/i.test(a.job_id),'invalid_job');
  return a.job_id;
}

async function freezeGeneration(item,a,ctx,body,raw) {
  const first=await ctx.billing.freezeGeneration(body,raw);
  const {payload,preset,camera_input:camera}=first;
  check(!camera?.needs_review || a.accept_camera_conflicts===true,'camera_review_required');
  const p=payload.parameters, count=a.repeat??1;
  const limits=await countTokens({raw:true,params:{model:preset.params.model,effort:'high'},
    prompt_parts:{base:payload.input,undesired:p.negative_prompt,
      characters:(p.characterPrompts??[]).map(c=>({prompt:c.prompt,undesired:c.uc}))}});
  const context={limit:limits.limit,positive:limits.positiveContext.max,negative:limits.negativeContext.max};
  check(Math.max(context.positive,context.negative)<=context.limit,'token_limit');
  const info=structuredClone(body.mode_state?.source_info);
  if(first.generation_mask_png) info.block_mask_sha256=sha(Buffer.from(first.generation_mask_png,'base64'));
  const refs=await attachV5Precise({parameters:{},model:payload.model,action:payload.action},body.precise_references);
  Object.assign(item,{body,raw,count,first,bodyHash:digest(body),name:'generation_submit'});
  return {mode:a.mode,source_info:info,execution_model:payload.model,positive:p.v4_prompt,negative:p.v4_negative_prompt,
    request_sha256:first.request_hash,settings:preset.params,context,reference_order:refs.summary,repeat:count,
    width:p.width,height:p.height,camera_review:camera?.conflicts,raw,max_anlas:first.unit*count,
    cost:{...estimateGeneration(payload,{legacyInpaint:a.mode==='inpaint'}),additional_reference_cost_possible:refs.images.length>0}};
}

async function freezeOperation(item,ctx,body,local) {
  const {plan:full,work,request_hash}=await ctx.billing.freezeImage(body,ctx.actor);
  check(work.local===local,'invalid_image_operation');
  const {preview,...plan}=full;
  const planHash=digest([item.binding,request_hash,plan]);
  Object.assign(item,{work,local,planHash,cost:plan.cost.anlas,name:'image_run',
    details:{tool:plan.tool,model:plan.model,request_size:plan.request_size,
      prompt:plan.prompt_preview?.slice(0,250),hash:planHash}});
  return {plan,source_sha256:sha(Buffer.from(body.source_png,'base64')),request_sha256:request_hash,
    preview_sha256:preview?digest(preview):null,max_anlas:plan.cost.anlas};
}

// The outer session verifies its review hash. This smaller cache keeps the
// actual random choices and image bytes private, independent of editor previews.
async function review(operation,a,ctx) {
  const job=jobId(a),{plans}=owner(ctx),now=Date.now();
  const draft=await ctx.call('workspace_get',{});
  const last=ctx.session?.draft;
  if(last) check(last.token===draft.revision,'snapshot_changed');
  const revision=last?.revision??0;
  check(a.revision===revision,'snapshot_changed');
  const preset=structuredClone(draft.preset), raw=Boolean(preset.raw ?? preset.params.raw);
  delete preset.params.raw;
  const image=operation==='image_operation';
  const {body,local=false,maskHash}=image ? await operationInput(a,ctx,preset,raw)
    : {body:await generationInput(a,ctx,preset,raw)};
  const definitions=!raw && body.preset && /__\S+?__/.test(JSON.stringify(preset.prompt_parts))
    ? await ctx.wildcardStore.all() : [];
  const binding=digest([a,draft.revision,preset,body,maskHash,definitions]);
  const key=digest([ctx.instance,operation,a]);
  for (const [k,p] of plans) if (p.deadline<=now || p.revision!==a.revision) {
    clearTimeout(p.timer);
    plans.delete(k);
  }
  const cached=plans.get(key);
  if (cached && cached.binding===binding) return structuredClone(cached.summary);
  if(cached) {
    clearTimeout(cached.timer);
    plans.delete(key);
  }
  check(plans.size<3,'too_many_reviews');
  const deadline=Math.min((ctx.expires??now+300000)-15000,now+285000);
  check(deadline>now,'expired');
  const item={actor:ctx.actor,revision:a.revision,job,binding,id:key,deadline};
  const summary=image?await freezeOperation(item,ctx,body,local):await freezeGeneration(item,a,ctx,body,raw);
  item.summary={operation,job_id:job,revision:a.revision,expires_at:item.deadline,requires_external_permission:!local,
    generation_available:!ctx.readOnly && ctx.can(item.name),automatic_retry:false,snapshot_sha256:binding,...summary};
  item.timer=setTimeout(()=>{if(plans.get(key)===item) plans.delete(key);},Math.max(0,item.deadline-Date.now())).unref();
  plans.set(key,item);
  return structuredClone(item.summary);
}

async function state(receipt,ctx) {
  const completed=[];
  for(const id of receipt.generation_ids) {
    const row=await ctx.generationStore.getGeneration(id).catch(()=>null);
    const op=row?.image_operation;
    completed.push(op ? {id,tool:op.tool,variants:op.variants?.length??0} :
      {id,model:row?.generation?.logical_model??row?.generation?.model,seed:row?.generation?.seed});
  }
  const phase=({queued:'waiting',running:'active',completed:'complete',cancelled:'stopped'})[receipt.status]??'blocked_or_unknown';
  return {job_id:receipt.request_id,phase,completed,stop:phase==='stopped'||Boolean(receipt.cancel_requested),
    delivery_unknown:Boolean(receipt.delivery_unknown),automatic_retry:false,receipt};
}

async function status(a,ctx,stop=false) {
  const job=jobId(a),entry=jobs(ctx).get(job);
  check(entry && entry.actor===ctx.actor && entry.instance===ctx.instance,'job_not_found');
  if(entry.pending) {
    if(stop) entry.pending.stopped=true;
    const stopped=Boolean(entry.pending.stopped);
    return {job_id:job,phase:stopped?'stopped':'waiting',completed:[],stop:stopped,automatic_retry:false};
  }
  if(entry.terminal) return structuredClone(entry.terminal);
  const receipt=await ctx.call('job_status',{id:entry.id});
  const result=await state(stop?await ctx.call('job_cancel',{id:receipt.id}):receipt,ctx);
  if(stop)entry.stop=true;
  if(entry.stop)result.stop=true;
  return result;
}

async function execute(operation,a,ctx,summary) {
  const {plans,waiting}=owner(ctx);
  const key=digest([ctx.instance,operation,a]),item=plans.get(key),job=jobId(a);
  check(item && digest(item.summary)===digest(summary) && item.deadline>Date.now(),'review_changed');
  check(!waiting.has(job),'already_consumed');
  const submitted=await ctx.call('job_status',{});
  check(!submitted.jobs.some(r=>r.request_id===job),'already_consumed');
  const args={request_id:job,max_anlas:item.summary.max_anlas,
    ...(item.local!==undefined?{prepared_id:key}:{preview_id:key,count:item.count,raw:item.raw,
      keep_camera_conflicts:a.accept_camera_conflicts===true})};
  let receipt;
  const history=jobs(ctx),entry={actor:ctx.actor,instance:ctx.instance,pending:item};
  if(history.size>=48) history.delete(history.keys().next().value);
  history.set(job,entry);
  waiting.set(job,item);
  try {
    receipt=await ctx.billing.withStudio(item,()=>ctx.call(item.name,args));
    entry.id=receipt.id;
  } catch(error) {
    entry.terminal={job_id:job,phase:item.stopped?'stopped':'blocked_or_unknown',completed:[],stop:!!item.stopped,automatic_retry:false};
    if (item.stopped) return structuredClone(entry.terminal);
    throw error;
  } finally {
    delete entry.pending;
    waiting.delete(job);
    clearTimeout(item.timer);
    if(plans.get(key)===item) plans.delete(key);
  }
  // Execution waits for the original result. Interrupt and status handlers
  // remain non-serial, and the underlying job outlives a disconnected stream.
  while (['queued','running'].includes(receipt.status)) {
    await wait(80);
    receipt=await ctx.call('job_status',{id:receipt.id});
  }
  return state(receipt,ctx);
}

function pair(name,description,requires) {
  return {name,description,effect:'paid',requires:['workspace_get','list_workspace_images','workspace_read',
    'history_images','background_read','job_status',...requires],
    review:(a,ctx)=>review(name,a,ctx),execute:(a,ctx,summary)=>execute(name,a,ctx,summary)};
}
export const operations=[
  pair('generate_image','Generate from a fixed V5 draft with optional source, mask, references and camera. Use job_id to check uncertain delivery. Never retry automatically.',['generation_preview','generation_submit']),
  pair('image_operation','Apply one fixed image plan to a workspace, history or saved background image. Canvas and pixel edits keep the local History write check. Other tools can consume Anlas.',['image_plan','image_prepare','image_run']),
  {name:'job_status',description:'Read the current operator’s receipt by job_id, including partial or uncertain results.',effect:'read',requires:['job_status'],serial:false,run:(a,ctx)=>status(a,ctx)},
  {name:'stop_job',description:'Stop by job_id. Already transmitted work can still be charged.',effect:'delete',requires:['job_status','job_cancel'],serial:false,run:(a,ctx)=>status(a,ctx,true)},
];
