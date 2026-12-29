import {AsyncLocalStorage} from 'node:async_hooks';
import {randomUUID,createHash} from 'node:crypto';
import {approvalScope} from './ai-approval.js';
import {digest} from './ai-receipts.js';
import {estimateGeneration} from '../image-tools/contracts.js';
import {storeError} from './file-store-utils.js';

const ttl = 5*60_000;
const paidImageTurn = new AsyncLocalStorage();
// Check live access again after the account lookup, immediately before POST.
export async function guardedImageFetch(url,options) {
  const check = paidImageTurn.getStore();
  if (check && options?.method==='POST') await check();
  return fetch(url,options);
}
function stop(type,message) {
  throw Object.assign(storeError(409,type,message),{beforeDispatch:true});
}
const changed = () => stop('preview_changed','Inputs have changed. Preview the operation again.');
const hashBytes = b => createHash('sha256').update(b).digest('hex');
export function payloadDigest(payload,assets) {
  const hashes = Object.fromEntries(Object.entries(assets).map(([key,bytes])=>
    [key,Array.isArray(bytes)?bytes.map(hashBytes):hashBytes(bytes)]));
  return digest([payload,hashes]);
}

function verifyCap(amount,cap) {
  if (!Number.isSafeInteger(amount) || amount<0 || !Number.isSafeInteger(cap) || cap<amount)
    stop('cost_limit','The estimated cost exceeds the allowed Anlas amount or cannot be verified.');
}

function price(payload,body,opusAvailable=false) {
  if (payload.parameters.n_samples!==1) stop('invalid_count','Expected one image per turn.');
  const base = estimateGeneration(payload,{opusAvailable,legacyInpaint:body.mode==='inpaint'});
  return base.anlas + 5*(body.precise_references?.length ?? 0);
}

// No immutable image or prompt data is written to the receipt store.
// Single-use review handles belong to the actor and expire across restarts.
export function createBilling({queue,confirm,generate,reserveImageTool,imageTools,now=Date.now,verifyAccess=async()=>{}}) {
  const reviews = new Map(), plans = new Map();
  // Only an in-process studio execution can supply a detached, reviewed draft.
  // Neither an MCP argument nor a regular editor preview can select this scope.
  const studio = new AsyncLocalStorage();
  function studioItem(actor,a,name) {
    const item=studio.getStore();
    if (item && (item.actor!==actor || item.job!==a.request_id || item.name!==name)) changed();
    return item;
  }
  function active(item) {
    if (item?.stopped) stop('generation_cancelled','Job stopped before submission.');
  }
  function validateTime(deadline) {
    if (!(deadline>now())) stop('preview_expired','Preview expired. Review this operation again.');
  }
  function assertTurn(actor,signal) {
    signal.throwIfAborted();
    if (!queue.ownsTurn(actor,signal)) stop('queue_required','Wait for the generation queue.');
  }
  async function checkAccess(actor,name) {
    try { await verifyAccess(actor,name,'paid'); }
    catch (error) { throw Object.assign(error,{beforeDispatch:true}); }
  }
  // Admission consumes a timely plan. A queued batch has no spending approval timer.
  async function admit(actor,name,item,frozen) {
    await checkAccess(actor,name);
    await approvalScope.getStore()?.studioVerify?.();
    active(frozen);
    validateTime(item.deadline);
  }
  async function prepare(body,raw) {
    const resolved = await generate({...body,raw},null,new AbortController().signal,true);
    resolved.preset.params.seed = resolved.payload.parameters.seed;
    return {...resolved,unit:price(resolved.payload,body)};
  }
  async function review(actor,args,body,verifyRevision) {
    // An unsuccessful new preview must never silently select an earlier one.
    clearTimeout(reviews.get(actor)?.timer);
    reviews.delete(actor);
    const raw = args.raw ?? false;
    const first = await prepare(body,raw);
    const count = args.count ?? 1;
    const max = first.unit*count;
    verifyCap(max,max);
    const revision = verifyRevision?.();
    const item = {id:randomUUID(),bodyHash:digest(body),raw,first,count:args.count,deadline:now()+ttl,
      verifyRevision,revision,freeEstimate:args.opus_available===true && price(first.payload,body,true)===0};
    reviews.set(actor,item);
    const timer=setTimeout(()=>{
      if (reviews.get(actor)===item) reviews.set(actor,{id:item.id,deadline:item.deadline});
    },ttl);
    item.timer=timer.unref();
    return {
      payload:structuredClone(first.payload),preset:structuredClone(first.preset),
      camera_input:structuredClone(first.camera_input),preview_id:item.id,raw,count,
      expires_at:item.deadline,max_anlas:max,request_hash:first.request_hash,
      repeat_changes:count>1 ? ['automatic_seed',...(raw ? [] : ['random_text','wildcard_selection'])] : [],
      ...(first.generation_mask_png ? {generation_mask_png:first.generation_mask_png} : {}),
    };
  }
  function rememberImage(actor,body,result) {
    if (actor==='user' || !result.prepared_id || result.plan.cost.kind==='local') return;
    for (const [id,p] of plans) if (p.deadline<=now()) plans.delete(id);
    const own = [...plans].filter(([,p])=>p.actor===actor);
    if (own.length>=3) plans.delete(own[0][0]);
    const {cost} = result.plan;
    const planHash=digest([actor,body,result]);
    plans.set(result.prepared_id,{actor,deadline:now()+ttl,planHash,cost:cost.anlas});
    result.max_anlas=cost.anlas;
  }
  async function submit(actor,a,snapshot) {
    const name='generation_submit', fingerprint=digest([name,a]);
    const previous=queue.lookup(actor,a.request_id,fingerprint);
    if (previous) return previous;
    const frozen=studioItem(actor,a,name);
    if (frozen) snapshot=()=>frozen.body;
    const body=snapshot();
    let item=frozen ?? reviews.get(actor);
    if (a.preview_id && item?.id!==a.preview_id) stop('preview_expired','Review this operation again.');
    if (!item) {
      await review(actor,a,body);
      item=reviews.get(actor);
    }
    validateTime(item.deadline);
    const {first,raw,bodyHash}=item;
    const count=a.count ?? item.count ?? 1;
    if (digest(body)!==bodyHash || (a.raw!==undefined && a.raw!==raw) ||
        (item.count!==undefined && item.count!==count)) changed();
    item.verifyRevision?.();
    // A conditional or paid preview cannot be silently switched to a free quote.
    const freeOnly=a.max_anlas===0 && item.freeEstimate===true;
    const unit=freeOnly ? price(first.payload,body,true) : first.unit;
    const cost=unit*count;
    verifyCap(cost,a.max_anlas ?? cost);
    if (first.camera_input?.needs_review && !a.keep_camera_conflicts)
      stop('camera_review_required','Review camera conflicts first.');
    await admit(actor,name,item,frozen);
    if (freeOnly) {
      if (await imageTools?.pricingEligibility()!==true)
        stop('cost_limit','The free allowance could not be verified.');
      validateTime(item.deadline);
    }
    const estimate={max_anlas:cost,estimated_anlas:cost,
      review_hash:digest([actor,fingerprint,item.id,bodyHash,raw,item.revision,first.request_hash,first.definitions,first.wildcardChoices,count,cost])};
    if ((!frozen && reviews.get(actor)!==item) || digest(snapshot())!==bodyHash) changed();
    item.verifyRevision?.();
    if (!frozen) {
      clearTimeout(item.timer);
      reviews.delete(actor);
    }
    let spent=0;
    return queue.submit(actor,a.request_id,count,async (index,signal)=>{
      assertTurn(actor,signal);
      // The first frame is the exact reviewed request. Repeat turns resolve only
      // the disclosed variable inputs from the same detached editor snapshot.
      const frame = index===0 ? first : await prepare(body,raw);
      if (frame.unit!==first.unit || frame.definitions!==first.definitions) changed();
      verifyCap(spent+unit,cost);
      spent+=unit;
      const guard=async(payload,assets,allowance=()=>imageTools.pricingEligibility())=>{
        if (freeOnly) await checkAccess(actor,name);
        if (freeOnly && (price(payload,body,true)!==0 || await allowance()!==true))
          stop('cost_limit','The free allowance could not be verified.');
        await checkAccess(actor,name);
        assertTurn(actor,signal);
        if (payloadDigest(payload,assets)!==frame.request_hash || price(payload,body)!==frame.unit) changed();
      };
      return generate({...body,raw,camera_ack:a.keep_camera_conflicts?frame.camera_input?.review_key:undefined},
        {preset:frame.preset,cameraInput:frame.camera_input,wildcardChoices:frame.wildcardChoices,guard,
          definitions:frame.definitions},signal);
    },{fingerprint,estimate});
  }
  async function runImage(actor,a) {
    const name='image_run', fingerprint=digest([name,a]);
    const previous=queue.lookup(actor,a.request_id,fingerprint);
    if (previous) return previous;
    const frozen=studioItem(actor,a,name);
    if (frozen && frozen.id!==a.prepared_id) changed();
    const item=frozen ?? plans.get(a.prepared_id);
    if (!item || item.actor!==actor) stop('tool_plan_expired','Prepare this operation again.');
    validateTime(item.deadline);
    verifyCap(item.cost,a.max_anlas ?? item.cost);
    // Canvas and pixel-snap write local History. Keep the existing data-write decision.
    if (item.local) await confirm({actor,name:'image_local_save',effect:'write',request_id:a.request_id,
      expires_at:item.deadline,details:item.details,binding:{fingerprint,plan:item.planHash},localImage:true});
    await admit(actor,name,item,frozen);
    const estimate={max_anlas:item.cost,estimated_anlas:item.cost,
      review_hash:digest([actor,fingerprint,item.planHash,item.cost])};
    if (!frozen && plans.get(a.prepared_id)!==item) changed();
    if (!frozen) plans.delete(a.prepared_id);
    const work=frozen ? frozen.work : reserveImageTool(actor,a.prepared_id);
    if (Boolean(work.local)!==Boolean(frozen?.local)) changed();
    return queue.submit(actor,a.request_id,1,async (index,signal)=>{
      assertTurn(actor,signal);
      if (work.local) {
        await checkAccess(actor,name);
        assertTurn(actor,signal);
        return work(index,signal);
      }
      await checkAccess(actor,name);
      if (item.cost===0 && await imageTools.pricingEligibility()!==true)
        stop('cost_limit','The free allowance could not be verified. Review this operation again.');
      assertTurn(actor,signal);
      return paidImageTurn.run(async()=>{
        await checkAccess(actor,name);
        assertTurn(actor,signal);
      },()=>work(index,signal));
    },{fingerprint,estimate});
  }
  async function freezeImage(body,actor) {
    const {run,plan,payload,assets}=await imageTools.prepare(body,actor,true);
    const work=(_index,signal)=>run(signal);
    work.local=run.local;
    return {work,plan,request_hash:payloadDigest(payload,assets)};
  }
  return {review,submit,rememberImage,runImage,freezeGeneration:prepare,freezeImage,
    withStudio:(item,run)=>studio.run(item,run)};
}
