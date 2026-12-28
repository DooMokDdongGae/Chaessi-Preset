import {createHash} from 'node:crypto';
import {promptRecord} from '../state/preset-content.js';
import {checkedDraft,draftHistory,editDraft,readImage,historyDraft,importDraft,
  loadDraft,openFull,readDraft,requireDraft} from './help-draft.js';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');

async function prepareSave(args,ctx) {
  const {preset,token}=await checkedDraft(ctx,args.revision);
  const data=promptRecord(preset);
  const m=data.metadata;
  const id=args.replace_id;
  requireDraft(id===undefined || (id && id===m.id),'invalid_record');
  let stored,thumbnail;
  if(id) {
    stored=(await ctx.call('library_get',{kind:'preset',id})).preset;
    requireDraft(stored?.metadata?.id===id && stored.metadata.updated_at===m.updated_at,'snapshot_changed');
  }
  if(args.thumbnail) {
    thumbnail=await readImage(ctx,args.thumbnail);
  }else if(!id && m.thumbnail_path){
    if(ctx.access?.grants)requireDraft(ctx.access.grants.read.includes('images'),'unknown_or_forbidden');
    thumbnail=(await ctx.call('library_thumbnail',{kind:'preset',id:m.id})).images[0];
    requireDraft(thumbnail?.data,'invalid_record');
  }
  if(!id){
    delete m.thumbnail_path;
    delete m.created_at;
    delete m.updated_at;
    m.id=null;
  }
  m.name=args.name;
  if(args.category!==undefined)m.category=args.category;
  const request={kind:'preset',data,prompt_only:true,from_workspace:false,expected_revision:token,
    ...(id?{id,updated_at:stored.metadata.updated_at}:{}),...(thumbnail?{thumbnail}:{})};
  const review={operation:id?'update':'create',revision:args.revision,sha256:ctx.digest(data),
    name:m.name,id:id??null,category:m.category??'',
    thumbnail_sha256:thumbnail?sha(Buffer.from(thumbnail.data,'base64')):null,
    target_sha256:stored?ctx.digest(stored):null,workspace_sha256:ctx.digest(token)};
  return {review,request};
}
async function save(args,ctx,approved) {
  const {request,review}=await prepareSave(args,ctx);
  requireDraft(ctx.digest(review)===ctx.digest(approved),'review_changed');
  const saved=await ctx.call(args.replace_id?'library_update':'library_create',request);
  return {id:saved.preset.metadata.id};
}
async function getStatus(args,ctx) {
  const status=await ctx.call('status',{});
  const tools=Array.from(ctx.toolNames??[]), visible=new Set(tools);
  const generation_enabled=!ctx.readOnly && ctx.can('generation_submit') &&
    (visible.has('generation_submit')||visible.has('execute_generate_image'));
  const sections=['presets','settings','wildcards','history','images'];
  const scopes=ctx.access?.grants;
  const writable=!ctx.readOnly && (!ctx.access?.effects || ctx.access.effects.includes('write'));
  const grants=scopes?structuredClone(scopes):{
    read:sections,
    review:ctx.readOnly?[]:[...sections],
    execute:writable?[...sections]:[]
  };
  return {app_version:status.app_version,transport:ctx.transport??'stdio',
    profile_sha256:ctx.digest(ctx.rootDir??''),grants,generation_enabled,
    external_access:ctx.list?ctx.list().some(t=>t.annotations?.openWorldHint===true):generation_enabled,approval_lifetime_sec:ctx.approvalLifetimeSec??300,tools};
}
const read=(name,description,requires,run)=>({name,description,requires,run,effect:'read',scope:'actor',serial:true});
const draft=(name,description,requires,run)=>({
  name,description,requires:['workspace_get','workspace_edit',...requires],run,
  effect:'write',scope:'actor',undo:true,serial:true
});
const saveReads=['workspace_get','library_get','library_thumbnail','list_workspace_images','workspace_read'];
export const operations=[
  read('manual','Read the localized contents or a chapter with picture identifiers.', ['manual'],
    (args,ctx)=>ctx.call('manual',args)),
  read('read_draft','Read the operator draft, numeric revision and available character fields.', ['workspace_get'],readDraft),
  draft('edit_draft','Apply an ordered batch of up to 128 text, selection, card, position or settings edits atomically.',
    ['workspace_batch','character_edit','character_remove','prompt_edit'],editDraft),
  draft('draft_history','Undo or redo one revision of this connection’s draft.', ['workspace_undo','workspace_redo'],draftHistory),
  draft('load_draft','Apply a saved prompt card, settings or selected prompt fields. Full cards keep current generation settings.',
    ['library_get','preset_apply'],loadDraft),
  {name:'save_draft',description:'Review a prompt-only preset and optional workspace PNG, then save the reviewed revision with local approval.',
    effect:'write',scope:'shared',requires:[...saveReads,'library_create','library_update'],reviewRequires:saveReads,
    review:async(args,ctx)=>(await prepareSave(args,ctx)).review,execute:save},
  draft('load_history_draft','Restore only a seed, recorded settings or the entire recorded work.',
    ['library_get','history_apply'],historyDraft),
  draft('import_draft','Import selected fields from workspace PNG metadata or supplied JSON.',
    ['image_metadata','list_workspace_images','workspace_read','import_apply'],importDraft),
  draft('open_full_editor','Explicitly resume the Full editor while preserving the other model’s draft.',[],openFull),
  read('get_status','Show allowed tools, grants, profile fingerprint, transport and generation availability.', ['status'],getStatus)
];
