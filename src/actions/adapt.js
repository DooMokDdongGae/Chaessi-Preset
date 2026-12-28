// Adapt the original tuple definitions without maintaining a second tool list.
// Schema and handler ownership remain with each domain.
const destructive=new Set(['library_update','reference_replace','wildcard_reset']);
const shared=/^(library_|category_|wildcard_|history_(?!apply)|camera_save$|background_(?!use|read)|reference_(list|asset|save|replace|rename|delete)$|image_(local_save|variant)$|workspace_export$)/;
const draft=/^(workspace_(edit|batch|previous|restore|reset)|character_(edit|remove)|prompt_edit|preset_apply|history_apply|import_apply|camera_(edit|load)|image_(source|settings|mask|canvas)|reference_(add|edit|remove|use)|composition_edit|pixel_snap|background_use)$/;
const object={type:'object'},string={type:'string'},bool={type:'boolean'},number={type:'number'};
const array={type:'array'};
const image={type:'object',properties:{data:{type:'string',minLength:1},mimeType:{type:'string',pattern:'^image/(png|jpeg|webp|gif)$'}},required:['data','mimeType']};
const imageList={type:'array',items:image};
function shape(properties,required=Object.keys(properties)){
  return {type:'object',properties,required,minProperties:1};
}
function resultSchema(name,group){
  if(group==='editor'&&draft.test(name)||name==='workspace_get'||name==='workspace_undo'||name==='workspace_redo')
    return shape({preset:object,mode:string,can_undo:bool,can_redo:bool});
  switch(name){
    case 'status':return shape({connected:bool,actor:string,app_version:string});
    case 'generation_submit':case 'image_run':case 'job_cancel':return shape({id:string,status:string});
    case 'job_status':return {...shape({jobs:array,id:string,status:string},[]),anyOf:[{required:['id']},{required:['jobs']}]};
    case 'library_list':case 'list_workspace_images':return shape({items:array,total:{type:'integer',minimum:0}});
    case 'image_canvas':return shape({width:number,height:number});
    case 'pixel_snap':return shape({geometry:object,paletteSize:number});
    case 'composition_edit':return shape({recipe:object,settings:object,coverage:number});
    case 'generation_cost':return shape({reference_anlas:number});
    case 'prepare_inpaint_mask':return shape({mimeType:string,images:imageList},['mimeType']);
    case 'reference_asset':return shape({mimeType:string,images:imageList},['mimeType']);
    case 'background_use':return shape({item:object,locked:bool,coverage:number});
    case 'background_lock':return shape({locked:bool});
    case 'history_images':return shape({records:array,images:imageList},['records']);
    case 'history_chunk':return shape({data:string,offset:number});
    case 'history_export':return shape({saved:number,failed:number});
    case 'library_thumbnail':return shape({id:string,images:imageList},['id']);
    case 'editor_options':return shape({models:array,camera:object});
    case 'generation_preview':return shape({payload:object});
    case 'image_status':case 'image_source':case 'image_settings':return shape({mode:string,settings:object,coverage:number,cards:array});
    case 'image_read':case 'background_read':return shape({images:imageList,mimeType:string,bytes:number},['mimeType']);
    case 'image_mask':return shape({coverage:number});
    case 'image_metadata':case 'import_parse':return shape({import_result:object});
    case 'director_tokens':return shape({tokens:number,limit:number});
    case 'composition_export':return shape({draft:object});
    case 'image_prepare':return shape({prepared_id:string,plan:object,images:imageList},['prepared_id','plan']);
    case 'reference_add':case 'reference_edit':return shape({id:string,index:number});
    case 'reference_remove':return shape({remaining:number});
    case 'reference_use':return shape({ids:array,count:number});
    case 'reference_save':case 'reference_replace':case 'background_spot_save':return shape({item:object});
    case 'background_pairs':return shape({mimeType:string,data:string,bytes:number});
    default:return shape({ok:bool,images:imageList},[]);
  }
}
export function adapt(group,tuples,handler){
  if(typeof handler!=='function')throw Error('Missing handler for '+group);
  return Object.entries(tuples).map(([name,[description,effect,properties,required=[],options={}]])=>{
    const scope=shared.test(name)?'shared':'actor';
    if(scope==='actor'&&['write','delete'].includes(effect)&&!draft.test(name)&&
        !['workspace_undo','workspace_redo','job_cancel'].includes(name)&&!Object.hasOwn(options,'scope'))
      throw Error('Explicit write scope required: '+name);
    const persistent=scope==='shared'&&['write','delete'].includes(effect);
    return {name,description,effect,version:'1',models:['*'],scope,
      conditions:'V5 workspace; operation-specific model, mode and asset checks are applied before use.',
      approval:persistent||effect==='paid'?'required':'none',
      undo:draft.test(name),destructive:destructive.has(name),
      inputSchema:{type:'object',properties,required,additionalProperties:false},
      outputSchema:resultSchema(name,group),source:group,
      serial:group!=='control'||name==='generation_submit',...options,
      execute:(args,ctx)=>handler(name,args,ctx)};
  });
}
