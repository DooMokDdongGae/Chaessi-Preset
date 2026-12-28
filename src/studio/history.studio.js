import {readMedia} from '../automation/media-workspace.js';
import {details,validId,hash,indexHistory,listing,manifest,readImage,record,requireHistory,sha} from './history-records.js';

const shared = {scope:'shared'};
const originals = {original_bytes:true,includes_embedded_metadata:true};
const exportAccess = ['history_images','history_export','workspace_export'];

function validateSelection(ids) {
  requireHistory(ids.length>0 && ids.length<=50 && ids.every(id=>validId.test(id)) && new Set(ids).size===ids.length,'invalid_media');
}

// No output files are created until the common executor verifies and approves
// the review. Preserve the order of successes and identify individual failures.
async function selection(ids,args,ctx) {
  const index=await indexHistory(ctx);
  const items=[],failed_ids=[];
  for (const id of ids) {
    try {
      const entry=await record(ctx,id,index);
      items.push((await readImage(entry,args)).info);
    } catch (error) {
      if (ids.length===1) throw error;
      failed_ids.push(id);
    }
  }
  requireHistory(items.length>0,'history_asset_missing');
  return {items,count:items.length,failed_ids,...originals};
}

async function allPlan(args,ctx) {
  const list=await listing({...args,offset:0,limit:5000},ctx);
  requireHistory(!list.skipped_count && list.total===args.expected_count && list.items.length===list.total);
  const plan=await selection(list.items.map(item=>item.id),{},ctx);
  const summary={expected_snapshot:list.snapshot,count:plan.count,failed_ids:plan.failed_ids,
    ...originals,manifest_sha256:hash(plan.items)};
  return {plan,summary};
}

async function save(ctx,bytes,zip=false) {
  const data=bytes.toString('base64');
  const file=await ctx.call('workspace_export',zip ? {pair_zip:data} : {data});
  requireHistory(file.sha256===sha(bytes) && file.bytes===bytes.length,'media_write_mismatch');
  const saved=await readMedia(ctx,file,true);
  requireHistory(saved.name===file.name && saved.bytes.equals(bytes),'media_write_mismatch');
  return {asset:file.name,sha256:file.sha256,size:file.bytes};
}

async function exportPlan(args,ctx,plan,all=false) {
  const index=await indexHistory(ctx);
  const items=[],failed_ids=[...plan.failed_ids];
  for (const info of plan.items) {
    try {
      // Write only the very buffer that passed verification. Passing an ID
      // instead would reopen an asset which could change during a batch.
      const {bytes}=await readImage(await record(ctx,info.id,index),args);
      requireHistory(sha(bytes)===info.sha256);
      const saved=await save(ctx,bytes);
      items.push(all ? {id:info.id,asset:saved.asset,sha256:info.sha256} : {...info,...saved});
    } catch (error) {
      if ((!all && args.ids.length===1) || ['permission_denied','expired','disconnected','approval_denied','review_changed'].includes(error.type)) throw error;
      failed_ids.push(info.id);
    }
  }
  return {items,count:items.length,failed_ids,...(all?{original_bytes:true}:originals)};
}

async function reviewPair({id},ctx) {
  const entry=await record(ctx,id);
  requireHistory(entry.row.generation?.mode==='inpaint' && entry.files.has('source'),'not_inpaint_pair');
  return {...await manifest(entry),includes_prompts:true,includes_originals:true};
}

async function reviewVariant({id,index},ctx) {
  const entry=await record(ctx,id);
  const required=['source','variant'+index];
  if (entry.row.image_operation?.tool==='composition')
    required.push('manual-mask','apply-mask','request-source','generation-mask','mask');
  requireHistory(required.every(role=>entry.files.has(role)),'history_asset_missing');
  return {...await manifest(entry),index,cost:0,adds_history:true};
}

async function reviewDeletion({ids},ctx) {
  validateSelection(ids);
  const index=await indexHistory(ctx);
  const items=[];
  for (const id of ids) items.push(await manifest(await record(ctx,id,index),true));
  return {items,count:items.length,irreversible:true};
}

export const operations = [
  {...shared,name:'export_all_history',effect:'write',requires:['library_list',...exportAccess],
    description:'Export up to 5000 original result PNGs in the reviewed order. Supply total and snapshot from list_history.',
    review:async(args,ctx)=>(await allPlan(args,ctx)).summary,
    async execute(args,ctx,review) {
      const {plan,summary}=await allPlan(args,ctx);
      requireHistory(summary.manifest_sha256===review.manifest_sha256 && summary.expected_snapshot===review.expected_snapshot);
      return exportPlan({},ctx,plan,true);
    }},
  {...shared,name:'list_history',effect:'read',requires:['library_list'],
    description:'Page through History in chronological or reverse order. Pass expected_snapshot to reject changes.',
    run:listing},
  {...shared,name:'get_history',effect:'read',requires:['library_get'],
    description:'Read History settings and declared assets. Final and saved prompts require include_prompts=true.',
    run:details},
  {...shared,name:'get_history_image',effect:'read',requires:['history_images'],
    description:'Inspect an original History PNG by role and zero-based index. Returns dimensions, size, MIME type and SHA256 only.',
    run:async(args,ctx)=>(await readImage(await record(ctx,args.id),args)).info},
  {...shared,name:'export_history',effect:'write',requires:exportAccess,
    description:'Export one role and index for 1–50 distinct History IDs into this operator’s workspace, preserving original PNG metadata.',
    async review(args,ctx) {
      validateSelection(args.ids);
      return selection(args.ids,args,ctx);
    },
    execute:exportPlan},
  {...shared,name:'export_history_pair',effect:'write',requires:['library_get','background_pairs','workspace_export'],
    description:'Save a single Inpaint result, its background, masks and prompts as a workspace ZIP.',
    review:reviewPair,
    async execute({id},ctx) {
      const pair=await ctx.call('background_pairs',{ids:[id]});
      return save(ctx,Buffer.from(pair.data,'base64'),true);
    }},
  {...shared,name:'select_history_variant',effect:'write',requires:['library_get','history_images','image_variant'],
    description:'Select an existing zero-based variant as a new local History record. Preserve the original at zero cost.',
    review:reviewVariant,
    async execute({id,index},ctx) {
      const saved=await ctx.call('image_variant',{id,index});
      return (await record(ctx,saved.generation.id)).summary;
    }},
  {...shared,name:'delete_history',effect:'delete',requires:['library_get','history_delete'],
    description:'Permanently delete the reviewed records and their owned attachments. Records with provider receipts require the app.',
    review:reviewDeletion,
    async execute({ids},ctx) {
      const {result}=await ctx.call('history_delete',{ids});
      return {deleted_ids:result.deleted_ids,missing_ids:result.missing_ids,failed_ids:result.failed.map(item=>item.id)};
    }},
];
