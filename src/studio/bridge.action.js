import {readFile,readdir} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';

const directory=fileURLToPath(new URL('.',import.meta.url));
const inputs=JSON.parse(await readFile(join(directory,'inputs.json'),'utf8'));
const collisions=new Set(['inspect_tags','plan_references','list_workspace_images',
  'review_composite_inpaint','execute_composite_inpaint','manual','job_status']);
export const publicName=name=>collisions.has(name)?'studio_'+name:name;
const hash={type:'string',pattern:'^[a-f0-9]{64}$'};
const id={type:'string',pattern:'^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'};
const images={type:'array',items:{type:'object',required:['data','mimeType'],
  properties:{data:{type:'string',minLength:1},mimeType:{type:'string',pattern:'^image/'}}}};
const result={type:'object'};
const shape=(properties,extra={})=>({type:'object',properties:{...properties,images},
  required:Object.keys(properties),additionalProperties:false,...extra});
const readOutput=shape({result,snapshot_sha256:hash});
const commitOutput=shape({committed:{const:true},request_id:id,review_sha256:hash,result,result_sha256:hash});
const reviewOutput=decision=>({type:'object',properties:{review:result,executable:{type:'boolean'},
  request_id:id,review_sha256:hash,expires:{type:'integer'},local_approval_required:decision,images},
  required:['review','executable'],additionalProperties:false,
  if:{properties:{executable:{const:true}}},then:{required:['request_id','review_sha256','expires','local_approval_required']},
  else:{not:{anyOf:['request_id','review_sha256','expires','local_approval_required'].map(key=>({required:[key]}))}}});

export function bindOperations(operations,base){
  const current=new Map(base.map(a=>[a.name,a]));
  return operations.flatMap(op=>{
    const {name,description,effect,requires}=op;
    const pair=typeof op.review==='function';
    if(!/^[a-z][a-z0-9_]*$/.test(name)||!description?.trim()||!Array.isArray(requires)||
        !['read','write','delete','paid'].includes(effect))throw Error('Incomplete studio policy: '+name);
    if(pair?(typeof op.execute!=='function'||op.run||effect==='read'):
       (typeof op.run!=='function'||op.review||op.execute||effect==='paid'))throw Error('Invalid studio handler: '+name);
    if(requires.some(n=>!current.has(n)))throw Error('Unregistered dependency of '+name+': '+requires.filter(n=>!current.has(n)));
    if(effect==='paid'&&!requires.includes(name==='generate_image'?'generation_submit':'image_run'))
      throw Error('Missing approved provider dependency: '+name);
    const preview=op.reviewRequires??requires.filter(n=>current.get(n).effect==='read');
    if(preview.some(n=>!requires.includes(n)||current.get(n)?.effect!=='read'))throw Error('Unsafe preview dependency: '+name);
    return (pair?['review','execute']:[effect==='read'?'read':'session']).map(phase=>{
      const legacy=pair?phase+'_'+name:name;
      const inputSchema=inputs[legacy];
      const review=phase==='review',commit=phase==='execute';
      if(!inputSchema||legacy==='receive_text')throw Error('Unavailable studio schema: '+legacy);
      const dependencies=[...new Set(review?preview:requires)];
      const prefix=review?'Review only. No changes or external requests. ':commit?
        effect==='paid'?'Execute one unchanged review on this connection within the requested quantity and Anlas limits. No separate cost confirmation. ':
        'Execute one unchanged review on this connection after local approval. ':'';
      const exposed=publicName(legacy);
      return {name:exposed,legacy,phase,requires:dependencies,version:'1',
        description:prefix+description,effect:review?'read':effect,
        models:['*'],conditions:'Authorized studio session; original operation and model constraints apply.',
        scope:op.scope??(pair?'shared':'actor'),undo:!review&&!!op.undo,
        approval:commit&&effect!=='paid'?'required':'none',destructive:commit||(effect==='delete'&&!review),
        serial:pair||op.serial!==false,
        inputSchema,outputSchema:review?reviewOutput(name==='image_operation'?{type:'boolean'}:{const:effect!=='paid'}):commit?commitOutput:readOutput,
        execute:(args,ctx)=>ctx.studio(op,phase,args,publicName('execute_'+name),publicName('review_'+name))};
    });
  });
}

export async function buildActions(base){
  const operations=[];
  const files=await readdir(directory,{withFileTypes:true});
  for(const file of files.map(f=>f.name).sort()){
    if(!file.endsWith('.studio.js'))continue;
    if(!files.find(f=>f.name===file).isFile())throw Error('Invalid studio module '+file);
    const mod=await import(pathToFileURL(join(directory,file)).href);
    if(!Array.isArray(mod.operations)||!mod.operations.length)throw Error('Missing operations in '+file);
    operations.push(...mod.operations);
  }
  return bindOperations(operations,base);
}
