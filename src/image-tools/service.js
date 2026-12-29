import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {hasOpusAllowance} from '../services/novelai-account-usage.js';
import {buildToolPlan,publicToolPlan} from './plan.js';
import {base64Png,composeFocus,inspectToolPng,shaOptions} from './image-assets.js';
import {decodeToolZip} from './zip-images.js';
import {saveImageOperation} from './store.js';
import {parseNovelAiPngMetadata} from '../importers/nai-metadata.js';
import {applyImportToPreset} from '../importers/import-to-preset.js';
import {createNovelAiMultipartBody} from '../services/novelai-multipart-request.js';
import {extractFinalNovelAiImage} from '../services/novelai-msgpack-stream.js';
import {resolveGenerationPrompts} from '../services/generation-prompt-resolver.js';
import {assertNoSecretMaterial,storeError} from '../services/file-store-utils.js';
import sharp from 'sharp';
import {switchPresetEffort} from '../state/effort-state.js';
import {keepToolReceipt,readToolResponse} from './receipt.js';
import {composeComposition} from './composition-assets.js';

export function createImageToolService({rootDir,generationStore,wildcardStore,getToken,fetchImpl=fetch,withStore=operation=>operation()}) {
  const prepared=new Map();let busy=false;
  function storedPath(value){const base=path.resolve(rootDir,'data','generations'),full=path.resolve(rootDir,String(value));if(!full.startsWith(base+path.sep))throw new Error('Invalid stored image path.');return full;}
  async function prepare(body,actor='user',freeze=false) {
    let source,origin=null;
    if(body.source_id){const record=await generationStore.getGeneration(body.source_id);source=await readFile(storedPath(record.output.image_filename));origin=record.internal_preset;}
    else {source=base64Png(body.source_png);const parsed=parseNovelAiPngMetadata(source,{localOnly:freeze});if(parsed.detected?.has_json_candidate&&parsed.detected?.has_params&&parsed.parsed?.params?.model){origin=applyImportToPreset(null,parsed,{applyBasePrompt:true,applyUndesired:true,applyCharacters:true,applyParams:true}).preset;}}
    const sourceOrigin=origin?structuredClone(origin):null;
    if(sourceOrigin)sourceOrigin.sources={};
    if(body.prompt_source==='current'&&body.tool!=='pixel-snap')origin=resolveGenerationPrompts(body.settings?.effort?switchPresetEffort(body.preset,body.settings.effort):body.preset,await wildcardStore.all(),undefined,{raw:freeze && body.raw===true,mode:['outpaint','focused-inpaint','composition'].includes(body.tool)?'inpaint':'image-to-image'});
    // Presets only: discard imported binary references and transient UI state.
    if(origin){origin=structuredClone(origin);origin.sources={};origin.prompt_parts.characters=(origin.prompt_parts.characters??[]).map(({activeTab,...c})=>c);}
    assertNoSecretMaterial({origin,settings:body.settings??{}},'tool input');
    let usage=null;
    if(!freeze && body.local_only!==true && !['canvas','pixel-snap'].includes(body.tool)) { try { usage=await account(getToken()); } catch {} }
    if(body.composition_parent_id){if(body.tool!=='composition')throw new Error('Invalid composition parent.');await generationStore.getGeneration(body.composition_parent_id);}
    const plan=await buildToolPlan({tool:body.tool,source,origin,settings:body.settings,parentId:body.source_id??body.composition_parent_id??null,opusAvailable:usage?.opus??null});
    plan.sourceOrigin=sourceOrigin;
    // An internal frozen plan must never displace the user's normal prepared items.
    // Only the billing service receives this handle. HTTP bodies cannot set freeze.
    if(freeze) return {plan:publicToolPlan(plan),payload:plan.payload,assets:plan.assets,run:claim(plan,actor)};
    if(body.local_only===true) return {ok:true,local_only:true,plan:publicToolPlan(plan)};
    // Bounded memory and expiration; abandoned estimates can never execute later.
    for(const [id,item] of prepared)if(item.expires<Date.now())prepared.delete(id);
    const owned=[...prepared.keys()].filter(id=>prepared.get(id).actor===actor);
    if(owned.length>=3)prepared.delete(owned[0]);
    const id=randomUUID();prepared.set(id,{actor,plan,expires:Date.now()+5*60_000});
    return {ok:true,prepared_id:id,plan:publicToolPlan(plan)};
  }
  async function account(token,signal){try{const r=await fetchImpl('https://image.novelai.net/user/data',{headers:{Authorization:`Bearer ${token}`},signal:signal?AbortSignal.any([signal,AbortSignal.timeout(12_000)]):AbortSignal.timeout(12_000)});if(!r.ok)return null;const sub=(await r.json()).subscription,b=sub?.trainingStepsLeft;return {anlas:typeof b==='number'?b:Number(b?.fixedTrainingStepsLeft??0)+Number(b?.purchasedTrainingSteps??0),opus:hasOpusAllowance(sub)};}catch{return null;}}
  // Claim a reviewed plan at admission, before its expiry. Waiting in the
  // shared app queue must never invalidate it or evict another actor's plan.
  function reserve(id,actor='user'){
    const item=prepared.get(id);
    if(!item||item.actor!==actor||item.expires<Date.now())throw storeError(410,'tool_plan_expired','Review the image operation again before executing.');
    prepared.delete(id);
    return claim(item.plan,actor);
  }
  function claim(plan,actor) {
    let used=false;
    const run=signal=>{
      if(used)throw storeError(410,'tool_plan_expired','This image operation was already submitted.');
      used=true;
      return execute(plan,signal,actor);
    };
    run.local = ['canvas','pixel-snap'].includes(plan.tool);
    return run;
  }
  async function run(id){return reserve(id)();}
  async function execute(plan,signal,actor){
    signal?.throwIfAborted();
    const local=['canvas','pixel-snap'].includes(plan.tool);
    if(!local && busy)throw storeError(409,'image_tool_busy','An image operation is already running.');
    if(!local)busy=true;
    try {
      let variants,responseInfo={},actual=null;
      if(local){actual=0;variants=[{bytes:plan.edited,label:plan.tool==='canvas'?'Canvas':'Pixel Snap'}];}
      else {
        const token=getToken(),before=await account(token,signal),started=Date.now();
        signal?.throwIfAborted();
        // The account can change after a free plan was queued. Use the same
        // token and last balance snapshot that will be used for this send.
        if(actor!=='user' && plan.cost.anlas===0 && before?.opus!==true)
          throw Object.assign(storeError(409,'cost_limit','The free allowance could not be verified.'),{beforeDispatch:true});
        const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),180_000);
        let response,bytes;
        try{response=await fetchImpl(plan.endpoint,{method:'POST',headers:{Authorization:`Bearer ${token}`,Origin:'https://novelai.net',Referer:'https://novelai.net/','x-correlation-id':randomUUID().slice(0,6),'x-initiated-at':new Date().toISOString()},body:createNovelAiMultipartBody(plan.payload,plan.assets),redirect:"error",signal:signal?AbortSignal.any([controller.signal,signal]):controller.signal});bytes=await readToolResponse(response);}
        catch(error){
          if(error?.beforeDispatch===true)throw error;
          throw storeError(502,'tool_result_unknown','The image operation response was interrupted. It may have been charged. No automatic retry was made.');}
        finally{clearTimeout(timeout);}
        const after=await account(token,signal);actual=before&&after?before.anlas-after.anlas:null;
        responseInfo={elapsed_ms:Date.now()-started,http_status:response.status,response_container:plan.endpoint.endsWith('generate-image-stream')?'msgpack':'zip'};
        plan.receiptFiles=await keepToolReceipt(rootDir,plan,bytes,responseInfo,actual);
        if(!response.ok)throw storeError(response.status,'image_tool_failed','NovelAI image operation failed.',bytes.toString('utf8').slice(0,1500));
        try {
          if(responseInfo.response_container==='zip')variants=decodeToolZip(bytes);
          else {const result=extractFinalNovelAiImage(bytes);const png=await sharp(result.imageBytes,shaOptions).ensureAlpha().png().toBuffer();variants=[{bytes:plan.tool==='focused-inpaint'?await composeFocus(plan.source,png,plan.geometry):png,label:plan.tool}];}
        } catch(error) { throw storeError(502,'unusable_tool_response','No usable PNG was returned. The response was kept for recovery; no automatic retry was made.',`${error.message}. Observed Anlas change: ${actual??'unknown'}.`); }
        for(const v of variants)await inspectToolPng(v.bytes);
        if(plan.tool==='composition') {
          if(variants.length!==1)throw storeError(502,'unexpected_composition_result','Expected one composition result.');
          const raw=variants[0].bytes;
          variants=[{bytes:await composeComposition(plan,raw),label:'Preserved original'},{bytes:raw,label:'Full generated result'}];
        }
        if(plan.tool==='upscale'&&(variants.length!==1||(await inspectToolPng(variants[0].bytes)).width!==plan.output_size.width||(await inspectToolPng(variants[0].bytes)).height!==plan.output_size.height))throw storeError(502,'unexpected_upscale_result','Upscale output size did not match the official factor.');
        if(plan.tool==='bg-removal')variants.forEach((v,i)=>v.label=['Masked','Generated','Blend'][i]??`Result ${i+1}`);
      }
      const saved=await withStore(()=>saveImageOperation(rootDir,{plan,variants,costActual:actual,responseInfo}));
      return {ok:true,generation:{id:saved.id,image_path:saved.image_path},operation:saved.sidecar.image_operation,variants:saved.sidecar.image_operation.variants};
    } finally {if(!local)busy=false;}
  }
  async function selectVariant(id,index){
    const record=await generationStore.getGeneration(id),op=record.image_operation;
    if(!op||!Number.isInteger(index)||!op.variants[index])throw storeError(400,'invalid_tool_variant','Choose an available result.');
    const source=await readFile(storedPath(record.source_assets.source_image_filename));
    const variants=await Promise.all(op.variants.map(async v=>({bytes:await readFile(storedPath(v.image_filename)),label:v.label})));
    const plan={tool:op.tool,source,sourceHash:op.input_sha256,parentId:op.parent_id,origin:record.internal_preset,sourceOrigin:op.source_prompt_origin,settings:op.settings,input_size:op.input_size,assets:{},geometry:op.geometry,payload:null,endpoint:null,cost:{anlas:0,kind:'local',basis:'existing-variant-selection'}};
    if(op.tool==='composition') {
      plan.compositionPreset=op.composition_preset;
      for(const [key,fileKey] of [['manualMask','manual_mask_image_filename'],['applyMask','apply_mask_image_filename']])plan[key]=await readFile(storedPath(record.source_assets[fileKey]));
      plan.assets.image=await readFile(storedPath(record.source_assets.request_source_image_filename));
      plan.assets.mask=await readFile(storedPath(record.source_assets.generation_mask_image_filename));
      plan.logicalMask=await readFile(storedPath(record.source_assets.mask_image_filename));
    }
    const saved=await withStore(()=>saveImageOperation(rootDir,{plan,variants,selected:index,costActual:0,responseInfo:{variant_selection_of:id,original_api_model:op.api_model,response_container:'existing'}}));
    return {ok:true,generation:{id:saved.id,image_path:saved.image_path},operation:saved.sidecar.image_operation,variants:saved.sidecar.image_operation.variants};
  }
  async function restoreComposition(id){
    const record=await generationStore.getGeneration(id),op=record.image_operation;
    if(op?.tool!=='composition'||!op.composition_preset)throw storeError(400,'not_composition','This History item has no editable composition session.');
    return {ok:true,session:{schema:'chaessi.composition-draft.v1',source_png:(await readFile(storedPath(record.source_assets.source_image_filename))).toString('base64'),manual_mask_png:(await readFile(storedPath(record.source_assets.manual_mask_image_filename))).toString('base64'),recipe:op.settings.composition,preset:op.composition_preset,settings:op.settings,parent_id:id}};
  }
  return {prepare,run,reserve,selectVariant,restoreComposition,isBusy:()=>busy,async pricingEligibility(token,signal){try{const state=await account(token??getToken(),signal);return state?.opus??null;}catch{return null;}}};
}
