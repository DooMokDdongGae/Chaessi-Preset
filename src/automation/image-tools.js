import {DIRECTOR_TOOLS, EMOTIONS} from '../image-tools/contracts.js';

const str = {type:'string'}, bool = {type:'boolean'}, num = {type:'number'}, int = {type:'integer'};
const index = {...int,minimum:0}, version = {...int,minimum:1};
const id = {...str,pattern:'^[A-Za-z0-9_-]+$'};
const item = {id,version};
const choice = (...values) => ({type:'string',enum:values});
const record = (properties,required=[]) => ({type:'object',properties,required,additionalProperties:false});
const array = items => ({type:'array',items,minItems:1});
const mode = choice('text-to-image','image-to-image','inpaint');
const input = {
  data:{...str,description:'Raw base64 PNG, JPEG or WebP, without data URI prefix. Canvas/tools/composition require PNG.'},
  fileName:str, history_id:id, asset:choice('image','source','requestSource','mask','generationMask','manualMask','applyMask','reference','variant'),index,
  file_id:{...str,pattern:'^[a-f0-9]{64}$'},entry:{...str,minLength:1,maxLength:180},
  from:choice('original','source','canvas','pixel','mask','binary','generationMask','reference','composition','manual'),
  reference_id:id,
};
const points = array(record({x:num,y:num},['x','y']));
const strokes = array(record({tool:choice('brush','eraser'),size:{...num,minimum:1,maximum:512},points},['tool','points']));
const rect = {x:index,y:index,width:version,height:version};
const settings = {
  effort:choice('high','medium'),inpaint_strength:num,image_strength:num,image_noise:num,padding:int,seam:int,
};
const card = {type:choice('character','character&style','style','outfit'),strength:num,fidelity:{...num,minimum:0,maximum:1},preferSameOutfit:bool,enabled:bool};
const scope = choice('single','set');
const source = 'Choose one of data, history_id (optional asset and index), file_id (entry for a pair ZIP) or from. Defaults to original. Indices start at 0.';
const stored = {name:str,card_id:id};
export const imageTools = {
  image_status:['Inspect working source, model-specific controls, mask coverage, background, local edits, independent composite, composition and reference cards.','read',{}],
  image_source:['Set or clear the generation source and reset mask. Original bytes are kept. '+source,'write',{...input,clear:bool,mode}],
  image_settings:['Change generation mode and per-model image settings. Fixed backgrounds use Inpaint strength 1.','write',{
    mode,i2iStrength:{...num,minimum:.01,maximum:1},i2iNoise:{...num,minimum:0,maximum:.99},
    inpaintStrength:{...num,minimum:.01,maximum:1},generationPadding:{...int,minimum:0,maximum:32,multipleOf:4},
  }],
  image_mask:['Replace with matching PNG, clear, or paint on the current mask in source pixels. RGB selects white on black, alpha selects opaque pixels. History masks use RGB.','write',{
    ...input,channel:choice('rgb','alpha'),clear:bool,strokes,
  }],
  image_read:['Return image bytes, optionally by byte range. from=generationMask uses current padding and 8px alignment. preview=true returns a metadata-free PNG on white within 512px. '+source,'read',{...input,preview:bool,offset:index,length:version}],
  prepare_inpaint_mask:['Get the exact padded 8px-aligned PNG before generation. Supply a black/white selection PNG or use the current selection.','read',{data:str,padding:{...index,maximum:32,multipleOf:4}}],
  list_workspace_images:['List images and stored pair ZIPs in this operator’s app folder. Use file_id and the listed entry for ZIP images.','read',{offset:index,limit:{...version,maximum:100}}],
  workspace_read:['Read original file bytes (including ZIP) as base64, optionally by byte range.','read',{file_id:input.file_id,offset:index,length:version},['file_id']],
  workspace_export:['Save a new file in this operator’s folder. Supply one image input, background_id with optional mask_id, saved_reference, pair_ids of Inpaint results, or pair_zip base64. preview saves only a clean thumbnail.','write',{
    ...input,preview:bool,pair_ids:array(id),pair_zip:str,background_id:id,mask_id:id,saved_reference:record({...item,slot:index},['id','version','slot']),
  }],
  image_metadata:['Read metadata with the app importer for later import_result application. Set include_prompts=false for detection flags only. '+source,'read',{...input,include_prompts:bool}],
  image_canvas:['Apply ordered edits. Omit input to continue on Canvas or start from original. Use image_read from canvas for preview.','write',{
    ...input,actions:array(record({tool:choice('pen','eraser','fill','crop','resize'),color:{...str,pattern:'^#[a-fA-F0-9]{6}([a-fA-F0-9]{2})?$',description:'RGB or RGBA hex. Pen blends once per stroke. Fill replaces RGBA.'},size:{...num,minimum:1,maximum:512},points,...rect},['tool'])),
  },['actions']],
  pixel_detect:['Suggest Pixel Snap grid and confidence without mutating the workspace. '+source,'read',input],
  pixel_snap:['Create Pixel Snap preview. Use image_read from pixel for PNG. '+source,'write',{...input,settings:record({
    gridX:num,gridY:num,offsetX:num,offsetY:num,edges:choice('keep','crop'),palette:choice('preserve','auto','limit'),
    alpha:choice('binary','preserve'),colors:int,threshold:int,scale:int,
  })}],
  image_local_save:['Store current Canvas or Pixel Snap result in History with no NovelAI call.','write',{
    tool:choice('canvas','pixel-snap'),prompt_source:choice('original','current'),
  },['tool']],
  director_tokens:['Count a Director prompt with the app CLIP tokenizer.','read',{prompt:str},['prompt']],
  image_prepare:['Review a fixed image operation and estimate Anlas. Use prepared_id once within the requested limits. May check account, never generates. Use composition_edit first for composition. '+source,'prepare',{
    ...input,tool:choice('enhance','max-enhance','upscale','outpaint','focused-inpaint','composition',...DIRECTOR_TOOLS),
    prompt_source:choice('current','original'),settings:record({
      ...settings,magnitude:{...index,maximum:4},strength:num,noise:num,factor:num,prompt:str,emotion:choice(...EMOTIONS),defry:int,
      extension:record({top:index,left:index,right:index,bottom:index}),selection:record(rect,Object.keys(rect)),context:index,
    }),
  },['tool']],
  image_run:['Run the prepared image operation once. A direct image request covers necessary Anlas within its limits. Do not ask again about cost. Check job_status after uncertain delivery. Request IDs persist across restarts per actor.','paid',{prepared_id:id,request_id:str,max_anlas:{type:'integer',minimum:0,description:'Maximum estimated Anlas.'}},['prepared_id','request_id']],
  image_variant:['Save an existing alternate result to a new History item at zero cost.','write',{id,index},['id','index']],
  composition_edit:['Start with image input, current source, draft or restore_id. Continue by omitting inputs. Transform in frame pixels and radians, paint in frame pixels, set source/frame character bindings.','write',{
    ...input,restore_id:id,draft:{type:'object'},use_current_preset:bool,transform:record({x:num,y:num,angle:num,scale:num}),
    bindings:{type:'array',items:choice('source','frame')},edges:array(record({edge:choice('top','bottom','left','right'),delta:num},['edge','delta'])),
    settings:record(settings),strokes,clear_mask:bool,
  }],
  composition_export:['Return the current composition as the app’s editable JSON draft including original PNG and manual mask.','read',{}],
  background_list:['List shared backgrounds and saved spots, or read one by id.','read',{id}],
  background_read:['Read a shared background or spot PNG.','read',{id,mask_id:id},['id']],
  background_save:['Save the current source to the shared background library. Optionally lock and switch to Inpaint.','write',{name:str,lock:bool}],
  background_use:['Load a saved background in Inpaint. Optional mask_id applies a saved spot. Set lock to fix or release the source.','write',{id,mask_id:id,lock:bool},['id']],
  background_lock:['Toggle fixed background. Locking saves an unsaved source and selects Inpaint.','write',{lock:bool,name:str},['lock']],
  background_rename:['Rename a saved background.','write',{id,name:str},['id','name']],
  background_spot_save:['Add the current mask as a named spot on the current saved background.','write',{name:str}],
  background_delete:['Delete the shared background with its spots, or just mask_id if given. History is preserved.','delete',{id,mask_id:id},['id']],
  background_pairs:['Export selected Inpaint results and original backgrounds in the existing ZIP format.','read',{ids:array(id)},['ids']],
  reference_add:['Register a Precise Reference. Original bytes remain separate from V5 request crop. '+source,'write',{...input,...card}],
  reference_edit:['Update a reference card and/or move it to index (zero based).','write',{id,...card,index},['id']],
  reference_remove:['Remove one registered reference or clear the current list with all=true. Leaves saved entries intact.','delete',{id,all:bool}],
  reference_list:['List shared saved reference entries or read a single entry with asset slot numbers.','read',{id,scope}],
  reference_asset:['Get original image or thumbnail bytes by entry id, version and asset slot.','read',{...item,slot:index},['id','version','slot']],
  reference_save:['Save one registered card by card_id, or the whole current set if omitted.','write',stored,['name']],
  reference_replace:['Replace a saved entry of the same scope. Requires the current version.','write',{...stored,...item},['name','id','version']],
  reference_rename:['Rename a shared entry using its current version.','write',{...item,name:str},['id','version','name']],
  reference_use:['Append a saved single reference or load a set in place of the current cards.','write',item,['id','version']],
  reference_delete:['Delete saved entries by id and version.','delete',{items:array(record(item,['id','version']))},['items']],
};
imageTools.image_plan = ['Estimate locally without checking the account, reserving a job or generating. '+source,'read',imageTools.image_prepare[2],['tool']];
