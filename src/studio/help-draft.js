// Numeric studio revisions track the live operator workspace. A native edit or
// another connection invalidates the outstanding revision and its undo branch.
import {randomUUID} from 'node:crypto';
import {assertNoSecretMaterial,storeError} from '../services/file-store-utils.js';
import {createCharacterPart,createPresetMetadata} from '../state/preset-schema.js';
import {getModelProfile,NOVELAI_V5_FULL_MODEL as FULL} from '../state/model-profiles.js';
import {switchPresetModel} from '../state/model-state.js';
import {switchPresetEffort} from '../state/effort-state.js';
import {applySavedPreset,promptRecord} from '../state/preset-content.js';
import {withHistoryParams} from '../state/editor-state.js';
import {applyImportToPreset} from '../importers/import-to-preset.js';
import {parseNovelAiPngMetadata} from '../importers/nai-metadata.js';
import {parseWebpMetadataAsync} from '../importers/webp-metadata.js';
import {parseRawJsonImport} from '../importers/raw-json-import.js';

const sessions=new WeakMap();
const key=ctx=>ctx.session ?? ctx.ws;
const copy=structuredClone;
export function requireDraft(ok,type='invalid_input') {
  if(!ok) throw storeError(type==='snapshot_changed'?409:400,type,
    type==='snapshot_changed'?'Read the latest draft revision before editing.':'Check the draft, slot, selection and requested fields.');
}
function observe(ctx,token) {
  const last=sessions.get(key(ctx));
  if(last?.token===token)return last;
  return {revision:last?last.revision+1:0,token,undo:[],redo:[],slots:new Map()};
}
export async function checkedDraft(ctx,revision) {
  const view=await ctx.call('workspace_get',{});
  const state=observe(ctx,view.revision);
  const last=sessions.get(key(ctx));
  requireDraft(revision===state.revision && (!last || last.token===view.revision),'snapshot_changed');
  return {preset:copy(view.preset),token:view.revision,state};
}
function remember(ctx,state) {
  sessions.set(key(ctx),state);
  if(ctx.session)ctx.session.draft={revision:state.revision,token:state.token};
}
function view(state,preset) {
  return {revision:state.revision,preset:copy(preset)};
}
export async function readDraft(args,ctx) {
  const {revision,preset}=await ctx.call('workspace_get',{});
  const state=observe(ctx,revision);
  remember(ctx,state);
  const {characters}=preset.prompt_parts;
  const limit=getModelProfile(preset.params.model).maxCharacters;
  const fields=preset.params.effort==='medium'?['positive']:['positive','undesired'];
  const targets=[{slot:'base',number:0,fields}];
  // Catalogue handles are local to a connection and never expose ambiguous card IDs.
  const slots=new Map();
  for(const [index,{id}] of characters.entries()){
    if(!id || characters.some((c,i)=>i!==index && c.id===id))continue;
    const slot=state.slots.get(id)??randomUUID();
    slots.set(id,slot);
    targets.push({slot,number:index+1,fields});
  }
  state.slots=slots;
  return {...view(state,preset),catalogue:{limit,canCreate:Math.max(0,limit-characters.length),targets,revision:String(state.revision)}};
}

async function commit(ctx,state,preset,direction) {
  const profile=getModelProfile(preset.params.model);
  requireDraft(preset.prompt_parts.characters.length<=profile.maxCharacters,'character_limit');
  assertNoSecretMaterial(preset,'draft');
  const current=await ctx.call('workspace_get',{});
  requireDraft(current.revision===state.token,'snapshot_changed');
  const next=await ctx.commitDraft({preset,expected_revision:state.token});
  // Retain only prompt documents, not other workbench assets, per connection.
  const dest=direction==='undo'?state.redo:state.undo;
  if(direction)state[direction].pop();
  else state.redo.length=0;
  dest.push(current.preset);
  if(dest.length>60)dest.shift();
  state.token=next.revision;
  state.revision++;
  remember(ctx,state);
  return view(state,next.preset);
}

// The old append contract uses the moving end of a textarea selection. It
// preserves raw whitespace, and repeated contiguous tags are a no-op.
function append(current='',value='',selection) {
  const tags=s=>s.split(/[,\n\r]/u).map(t=>t.trim()).filter(Boolean);
  const a=tags(current),b=tags(value);
  if(!value||(b.length && a.some((_,i)=>b.every((t,j)=>a[i+j]===t))))return current;
  if(!selection)return current?current+'\n'+value:value;
  const at=selection.direction==='backward'?selection.start:selection.end;
  return current.slice(0,at)+value+current.slice(at);
}
function applyText(p,edit) {
  const parts=p.prompt_parts;
  const negative=edit.field==='negative';
  const dest=edit.index===undefined?parts:parts.characters[edit.index];
  requireDraft(dest && !(negative && p.params.effort==='medium'));
  const field=negative?'undesired':dest===parts?'base':'prompt';
  const current=dest[field];
  if(edit.selection) {
    const {start,end,direction,value}=edit.selection;
    const at=direction==='backward'?start:end;
    requireDraft(current===value && start<=end && end<=current.length && (start===end||direction!=='none')
      && !(at>0 && current.codePointAt(at-1)>0xffff));
  }
  dest[field]=edit.mode==='append'?append(current,edit.value,edit.selection):edit.value;
}

function settings(p,patch) {
  if(patch.model && patch.model!==p.params.model) {
    const previous=p.model_states?.[patch.model];
    p=switchPresetModel(p,patch.model);
    // This operation resumes the destination model's previous Effort.
    if(patch.model===FULL && previous?.params?.effort==='medium') {
      p=switchPresetEffort(p,'medium');
      Object.assign(p.params,previous.params);
    }
  }
  if(patch.effort)p=switchPresetEffort(p,patch.effort);
  Object.assign(p.params,patch);
  if(Object.hasOwn(p.params,'raw'))p.raw=p.params.raw;
  else if(patch.model)delete p.raw;
  return p;
}
function applyEdit(p,edit) {
  const cards=p.prompt_parts.characters;
  const i=edit.index;
  switch(edit.type) {
    case 'settings':return settings(p,edit.patch);
    case 'text':applyText(p,edit);break;
    case 'insert':
      requireDraft(cards.length<getModelProfile(p.params.model).maxCharacters,'character_limit');
      requireDraft(i<=cards.length);
      cards.splice(i,0,createCharacterPart(edit.card));
      break;
    case 'slot':requireDraft(cards[i]);Object.assign(cards[i],copy(edit.patch));break;
    case 'move':requireDraft(cards[i] && cards[edit.to]);cards.splice(edit.to,0,cards.splice(i,1)[0]);break;
    case 'remove':requireDraft(cards[i]);cards.splice(i,1);break;
    case 'position':
      requireDraft(edit.positions.length===cards.length);
      cards.forEach((card,index)=>Object.assign(card,{position_mode:edit.mode,centers:[copy(edit.positions[index])]}));
      break;
    default:requireDraft(false);
  }
  return p;
}
export async function editDraft({revision,edits},ctx) {
  const {state,preset}=await checkedDraft(ctx,revision);
  requireDraft(edits.length>=1 && edits.length<=128);
  return commit(ctx,state,edits.reduce(applyEdit,preset));
}
export async function draftHistory({revision,direction},ctx) {
  const {state}=await checkedDraft(ctx,revision);
  const prior=state[direction].at(-1);
  requireDraft(prior,'invalid_record');
  return commit(ctx,state,prior,direction);
}
export async function openFull({revision,confirm},ctx) {
  requireDraft(confirm===true);
  const {state,preset}=await checkedDraft(ctx,revision);
  const next=settings(preset,{model:FULL});
  requireDraft(next.params.effort!=='unknown');
  return commit(ctx,state,next);
}
const kinds={full:'preset',base:'base',negative:'uc',character:'character',settings:'params'};
export async function loadDraft({revision,id,kind,index,mode='replace'},ctx) {
  const {state,preset}=await checkedDraft(ctx,revision);
  const {preset:item}=await ctx.call('library_get',{id,kind:kinds[kind]});
  requireDraft(item,'not_found');
  if(kind==='full'||kind==='settings')requireDraft(mode==='replace');
  if(kind==='full') {
    const next=applySavedPreset(preset,item);
    const parts=next.prompt_parts;
    requireDraft(next.params.effort!=='medium'||!(parts.undesired||parts.characters.some(c=>c.undesired)),'medium_explicit_uc');
    return commit(ctx,state,next);
  }
  if(kind==='settings')return commit(ctx,state,settings(preset,item.params));
  if(kind==='character') {
    const card=preset.prompt_parts.characters[index];
    requireDraft(card);
    for(const field of ['prompt','undesired'])card[field]=mode==='append'?append(card[field],item[field]):item[field]??'';
  }else {
    const value=item.undesired??item.prompt;
    requireDraft(typeof value==='string','invalid_record');
    applyText(preset,{mode,field:kind==='negative'?'negative':'positive',value});
  }
  return commit(ctx,state,preset);
}
export async function historyDraft({revision,id,part},ctx) {
  const {state,preset}=await checkedDraft(ctx,revision);
  const {generation:row}=await ctx.call('library_get',{kind:'history',id});
  const seed=row?.generation?.seed;
  if(part==='seed'){
    requireDraft(Number.isSafeInteger(seed),'invalid_record');
    preset.params.seed=seed;
    return commit(ctx,state,preset);
  }
  const next=withHistoryParams(preset,row);
  requireDraft(next,'invalid_record');
  const source=row.image_operation?row.internal_preset?.params:row.generation;
  if(typeof source?.raw==='boolean')next.raw=next.params.raw=source.raw;
  if(next.params.model!==FULL)next.params.effort='high';
  if(part==='work'){
    const saved=row.internal_preset;
    requireDraft(saved?.prompt_parts && saved.params,'invalid_record');
    next.prompt_parts=promptRecord(saved).prompt_parts;
    next.metadata=createPresetMetadata();
    next.sources={imported_raw_payload:null,imported_image_metadata:null};
    if(seed!=null)next.params.seed=seed;
  }
  return commit(ctx,state,next);
}
export async function importDraft({revision,apply,asset,metadata},ctx) {
  const {state,preset}=await checkedDraft(ctx,revision);
  requireDraft(Boolean(asset)!==Boolean(metadata));
  let parsed;
  if(asset){
    const image=await readImage(ctx,asset);
    requireDraft(image.mimeType!=='image/jpeg','invalid_media_type');
    const bytes=Buffer.from(image.data,'base64');
    parsed=image.mimeType==='image/png'?parseNovelAiPngMetadata(bytes,{localOnly:true})
      :await parseWebpMetadataAsync(bytes,{localOnly:true});
    // Avoid replacing prompts with empty text on an unsupported/empty image.
    requireDraft(parsed.detected?.has_json_candidate,'invalid_record');
  }else parsed=parseRawJsonImport(metadata);
  const result=applyImportToPreset(preset,parsed,apply);
  result.preset.sources={imported_raw_payload:null,imported_image_metadata:null};
  return {...await commit(ctx,state,result.preset),warnings:result.warnings};
}
export async function readImage(ctx,name) {
  requireDraft(/^[A-Za-z0-9_-]{1,96}\.(?:png|webp|jpg|jpeg)$/.test(name),'invalid_media_type');
  if(ctx.access?.grants)requireDraft(ctx.access.grants.read.includes('images'),'unknown_or_forbidden');
  let offset=0;
  for(;;) {
    const {items,total}=await ctx.call('list_workspace_images',{offset,limit:100});
    const found=items.find(item=>item.name===name);
    if(found && ['image/png','image/jpeg','image/webp'].includes(found.mimeType)){
      const file=await ctx.call('workspace_read',{file_id:found.file_id});
      requireDraft(file.fileName===found.name && file.mimeType===found.mimeType && file.next===found.bytes,'media_changed');
      return {data:file.data,mimeType:file.mimeType};
    }
    offset+=items.length;
    if(!items.length||offset>=total)requireDraft(false,'not_found');
  }
}
