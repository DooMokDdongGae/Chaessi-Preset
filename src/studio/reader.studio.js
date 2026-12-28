import { readdir } from 'node:fs/promises';
import { CAMERA_SCHEMA, compileCamera, defaultCamera, normalizeCamera } from '../camera-input/model.js';
import { validatePreset } from '../adapters/preset.js';
import { getModelProfile, NOVELAI_V5_FULL_MODEL as full, NOVELAI_V5_CURATED_MODEL as curated } from '../state/model-profiles.js';
import { applySavedPreset } from '../state/preset-content.js';
import { createDefaultPreset, READABLE_PRESET_SCHEMAS } from '../state/preset-schema.js';
import { assertResolution } from '../state/resolutions.js';
import { assertNoSecretMaterial } from '../services/file-store-utils.js';
import { check, displayName, folder, hash, identifier, page, record } from './reader-files.js';
import { wildcardOperations } from './reader-wildcards.js';

const cameraDir = 'camera-input-v382';
const uuid = /^(?:[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}|00000000-0000-0000-0000-000000000000|ffffffff-ffff-ffff-ffff-ffffffffffff)$/i;
const only = (obj,allowed) => obj && typeof obj==='object' && !Array.isArray(obj) &&
  Object.keys(obj).every(k=>allowed.includes(k));
const metadataFields = ['id','name','created_at','updated_at','category','subCategory'];

// Project just the active cards. Never copy unrelated sources, imported files,
// other models' drafts or generation parameters into a camera work.
function project(saved) {
  const {metadata:m, prompt_parts:p} = saved;
  check(m && [...READABLE_PRESET_SCHEMAS,'chaessi-prompt/v1'].includes(m.schema) &&
    typeof m.name==='string' && only(p,['base','undesired','characters']) &&
    typeof p.base==='string' && typeof p.undesired==='string' && Array.isArray(p.characters),'invalid_preset');
  const fields = {};
  for (const key of metadataFields) {
    if (m[key]==null) continue;
    check(typeof m[key]==='string','invalid_record');
    fields[key]=m[key];
  }
  if (m.id) identifier(m.id);
  const ids = new Set();
  for (const card of p.characters) {
    check(only(card,['id','name','enabled','prompt','undesired','centers','position_mode','activeTab']) &&
      typeof card.id==='string' && card.id && !ids.has(card.id) && typeof card.enabled==='boolean' &&
      ['name','prompt','undesired'].every(k=>typeof card[k]==='string') &&
      ['auto','custom'].includes(card.position_mode ?? 'auto') &&
      Array.isArray(card.centers) && card.centers.length>0 && card.centers.length<=32 &&
      card.centers.every(point=>only(point,['x','y']) && [point.x,point.y].every(n=>Number.isFinite(n)&&n>=0&&n<=1)),
      'invalid_preset');
    ids.add(card.id);
  }
  const clean = applySavedPreset(createDefaultPreset(),{metadata:{prompt_only:true},prompt_parts:p});
  clean.prompt_parts.characters.forEach((card,i)=>{card.name=p.characters[i].name;});
  return {kind:'full',...fields,prompt_parts:clean.prompt_parts};
}

async function listWorks(args,ctx) {
  const dir = await folder(ctx,cameraDir);
  if (!dir) return page([],args);
  // The shared list route initializes storage. It must not be called on first read.
  for (const file of await readdir(dir)) {
    if (/^[a-f0-9-]+\.json$/.test(file)) {
      const {data}=await record(dir,file,false,Infinity);
      check(uuid.test(data.id) && data.id+'.json'===file,'invalid_record');
    }
  }
  const {items} = await ctx.call('camera_get',{list:true});
  return page(items.map(({id,name,saved_at})=>{
    check(uuid.test(id) && typeof saved_at==='string','invalid_record');
    return {id,name:displayName(name),saved_at};
  }),args);
}

async function getWork({id},ctx) {
  check(uuid.test(id),'invalid_id');
  await record(await folder(ctx,cameraDir),id+'.json',false,Infinity);
  const {work} = await ctx.call('camera_get',{id});
  check(work.id===id && work.schema===CAMERA_SCHEMA,'invalid_record');
  return {id,name:displayName(work.name),camera:normalizeCamera(work.camera),preset:project(work.preset)};
}

async function cameraDraft({preset_id,camera,params={}},ctx) {
  const {raw,model=full,...patch} = params;
  check(model!==curated || patch.effort===undefined);
  const dir = await folder(ctx,'presets',identifier(preset_id));
  const {data,sha256} = await record(dir,'preset.json');
  check(data.metadata?.id===preset_id,'invalid_record');
  const {prompt_parts,kind,...metadata} = project(data);
  if (data.metadata.thumbnail_path != null) {
    const file = data.metadata.thumbnail_path;
    check(['webp','png','jpg','jpeg'].some(ext=>file==='data/presets/'+preset_id+'/thumbnail.'+ext),'invalid_path');
    metadata.thumbnail_path = file;
  }
  check(patch.effort!=='medium' || (!prompt_parts.undesired && !prompt_parts.characters.some(c=>c.undesired)),
    'invalid_preset');
  // Missing timestamps on imported cards must not make successive reviews differ.
  const preset = createDefaultPreset({params:{model,...getModelProfile(model).defaults,...patch}});
  preset.metadata = {schema:preset.metadata.schema,app:preset.metadata.app,...metadata};
  preset.prompt_parts = prompt_parts;
  if (raw!==undefined) preset.raw=raw;
  assertResolution(preset.params.width,preset.params.height);
  const validation = validatePreset(preset);
  check(validation.ok && validation.warnings.length===0,'invalid_preset');
  const defaults = defaultCamera(true);
  const compiled = compileCamera(preset,{...defaults,...camera,weights:{...defaults.weights,...camera.weights}});
  const {block,conflicts,excluded,needsReview} = compiled;
  return {preset,sha256,preview:{camera:compiled.camera,block,conflicts,excluded,needs_review:needsReview}};
}

async function prepareWork(args,ctx) {
  await folder(ctx,cameraDir);
  const {preset,sha256,preview} = await cameraDraft(args,ctx);
  const work = {name:displayName(args.name),preset,camera:preview.camera};
  assertNoSecretMaterial(work,'camera work');
  return {work,review:{operation:'create',kind:'camera',id:null,fields:['name','preset','camera'],
    name:work.name,preset_id:args.preset_id,needs_review:preview.needs_review,
    source_sha256:sha256,before_sha256:hash(preset),after_sha256:hash(work)}};
}

export const operations = [
  ...wildcardOperations,
  {name:'list_camera_works',description:'Page through saved camera work names and timestamps.',effect:'read',requires:['camera_get'],run:listWorks},
  {name:'get_camera_work',description:'Return a saved camera and its active prompt cards without changing the editor.',effect:'read',requires:['camera_get'],run:getWork},
  {name:'preview_camera',description:'Inspect camera tags, conflicts and exclusions on a saved preset. Keep wildcard text literal.',
    effect:'read',requires:['library_get','camera_get'],run:async(args,ctx)=>(await cameraDraft(args,ctx)).preview},
  {name:'save_camera_work',description:'Save a separate camera work from a saved prompt and explicit V5 settings.',
    effect:'write',requires:['library_get','camera_save'],
    review:async(args,ctx)=>(await prepareWork(args,ctx)).review,
    async execute(args,ctx,review) {
      const fresh = await prepareWork(args,ctx);
      check(hash(fresh.review)===hash(review),'snapshot_changed');
      // The existing camera_save uses the active workspace. Submit this detached
      // copy to the very same app route without loading it into the editor.
      const {work} = await ctx.api('POST','/api/camera-input/work',fresh.work);
      return {id:work.id,saved:true};
    }},
].map(operation=>({...operation,scope:'shared'}));
