import { review, execute, direct, read, edit, save } from './service.js';

const object=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false});
const choice=(...values)=>({type:'string',enum:values});
const number=(minimum,maximum)=>({type:'number',minimum,maximum});
const int={type:'integer',minimum:0},bool={type:'boolean'},str={type:'string'};
const id={...str,pattern:'^[A-Za-z0-9_-]+$'};
const coordinate=number(-33554432,33554432);
const image={
  description:'One PNG as an actor workspace PNG name, raw base64 or a selector. History variant index starts at zero. No paths.',
  oneOf:[{...str,minLength:1},object({
    data:{...str,minLength:1},history_id:id,asset:choice('image','source','requestSource','mask','generationMask','manualMask','applyMask','reference','variant'),index:int,
    background_id:id,mask_id:id,file_id:id,entry:str,
    from:choice('original','source','canvas','pixel','mask','binary','reference','composition','manual','result'),reference_id:id,
  })],
};
const layers={asset:image,overlay:image,mask:image};
const transform=object({
  x:{...coordinate,description:'Foreground center X in background pixels.'},
  y:{...coordinate,description:'Foreground center Y in background pixels.'},
  scale:{...number(.00000001,128),description:'Uniform scale. Default centers and shrinks to fit.'},
  angle:{...number(-360,360),description:'Clockwise degrees.'},flip:bool,
});
const feather={...int,maximum:64,description:'Gaussian mask blur in pixels. Zero disables.'};
const point=object({x:coordinate,y:coordinate},['x','y']);
const strokes={type:'array',minItems:1,maxItems:256,items:object({
  tool:choice('brush','eraser'),size:number(1,512),
  points:{type:'array',minItems:1,maxItems:8192,items:point},
},['tool','size','points'])};
const expected_revision={...int,description:'Current composite revision from composite_read. Stale writes fail.'};
const channel=choice('rgb','alpha');
const item=object({width:int,height:int,sha256:str},['width','height','sha256']);
const output={
  ...item.properties,transform,feather,channel,legacy:bool,coverage:number(0,1),
  inputs:object({asset:item,overlay:item,originalMask:item,mask:item,applied:item,result:item}),
  actual_anlas:{...int,maximum:0},external:{type:'boolean',const:false},
};
const state={active:bool,revision:int,can_undo:bool,can_redo:bool};
const images={type:'array',items:object({mimeType:str,data:str},['mimeType','data'])};
const saved=object({...output,history_id:id,image_path:str,variant:int},[...Object.keys(output),'history_id','image_path','variant']);
const sha={...str,pattern:'^[a-f0-9]{64}$'};
const digest=object({sha256:sha,size:int},['sha256','size']);
const info=object({...item.properties,size:int,mime:str},['width','height','sha256','size','mime']);
const reviewed=object({source:info,mask:info,overlay:info,result:digest},['source','mask','overlay','result']);
const receipt=object({...saved.properties,committed:bool,request_id:id,review_sha256:sha,file_id:sha,
  result:object({...digest.properties,asset:str},['asset','size','sha256']),result_sha256:sha},
  [...saved.required,'committed','file_id','result','result_sha256']);
const same=object(layers,Object.keys(layers));
function define(name,description,effect,inputSchema,outputSchema,handler,scope='actor') {
  return {name,description,effect,inputSchema,outputSchema,version:'1',models:['*'],
    conditions:'Local PNG composite. No account, model switch or external generation.',
    scope,undo:handler===edit,approval:effect==='write'&&scope==='shared'?'required':'none',execute:handler};
}

export const actions=[
  define('review_composite_inpaint','Review same-size PNG asset + overlay + mask as RGB. Returns a five-minute, single-use request_id and review_sha256, or use review_id. White reveals the overlay.','read',
    same,object({...output,review_id:id,expires_at:int,images,review:reviewed,request_id:id,review_sha256:sha,
      expires:int,executable:bool,local_approval_required:bool},
      [...Object.keys(output),'review_id','expires_at','review','request_id','review_sha256','expires','executable','local_approval_required']),review),
  define('execute_composite_inpaint','Save the reviewed RGB PNG to the workspace and History. This local write has no Anlas cost. Pass request_id + review_sha256 or review_id alone.','write',
    {...object({review_id:id,request_id:id,review_sha256:sha}),minProperties:1},receipt,execute,'shared'),
  define('composite_inpaint','Save a same-size RGB composite directly. Effective opacity = foreground alpha × mask brightness × mask alpha. No provider call.','write',
    same,receipt,direct,'shared'),
  define('composite_edit','Start with asset + overlay and optional canvas mask, continue with edits, or reopen restore_id. Reset centers and fits. Restore also resets the initial mask. Brush reveals and eraser hides in canvas pixels. Preserves background transparency.','write',
    object({...layers,transform,channel,feather,strokes,fill:{type:'integer',enum:[0,255]},expected_revision,restore_id:id,
      action:choice('edit','undo','redo','reset','restore')}),
    object({...output,...state,images},[...Object.keys(state),...Object.keys(output)]),edit),
  define('composite_read','Read the active composite, a layer or status. Optional byte range returns base64. Result is a clean PNG.','read',
    object({role:choice('status','result','asset','overlay','mask','applied','originalMask'),expected_revision,offset:int,length:{...int,minimum:1}}),
    object({...output,...state,images,role:str,bytes:int,mimeType:str,offset:int,next:int,data:str},Object.keys(state)),read),
  define('composite_save','Save an editable History item and independent PNG (variant 0). Reuse history_id in image_source, image_prepare with current prompt, or composite_edit restore_id.','write',
    object({expected_revision},['expected_revision']),saved,save,'shared'),
];
