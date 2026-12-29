import {createHash,randomUUID} from 'node:crypto';
import {lstat,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {digest} from '../services/ai-receipts.js';
import {assertNoSecretMaterial,storeError} from '../services/file-store-utils.js';
import {approvalScope} from '../services/ai-approval.js';
import {checkDraftRevision,commitDraft} from '../automation/editor.js';

const deny=type=>{throw storeError(type==='permission_denied'?403:409,type,'Check permissions and request a fresh review.');};
const action=t=>t._meta['chaessi.dev/action'];
const effect=t=>t._meta['chaessi.dev/effect'];
const clean=value=>{
  if(!value||typeof value!=='object'||Array.isArray(value))deny('invalid_result');
  assertNoSecretMaterial(value,'studio result');
  return JSON.parse(JSON.stringify(value));
};
const attach=(value,payload)=>{
  if(payload.images?.length)value.images=payload.images;
  else if(typeof payload.preview_png==='string'&&payload.preview_png.startsWith('iVBORw0KGgo'))
    value.images=[{mimeType:'image/png',data:payload.preview_png}];
  return value;
};

// Inventory only the app-owned data families used by this operation. Do not
// follow filesystem links, inspect credentials or touch other actors' exports.
function families(op,actor){
  const roots=new Set();
  const data=(...names)=>names.forEach(n=>roots.add('data/'+n));
  for(const n of op.requires){
    if(/^library_|^category_/.test(n))data('presets','character-presets','base-prompts','undesired-prompts','params-presets','character-preset-categories');
    if(/^wildcard_|^generation_/.test(n))data('wildcards','wildcard-sequence');
    if(/^camera_/.test(n))data('camera-input-v382');
    if(/^history_|^image_variant/.test(n)||op.name.includes('history'))data('generations');
    if(/^background_/.test(n))data('backgrounds');
    if(/^reference_/.test(n))data('reference-library');
    if(/^workspace_(export|read)$|^list_workspace_images$/.test(n))roots.add('media-'+createHash('sha256').update(actor).digest('hex'));
  }
  return [...roots].sort();
}
async function stamp(ctx,op){
  const hash=createHash('sha256');
  hash.update(digest([checkDraftRevision(ctx.ws),ctx.ws.preset,ctx.ws.mode]));
  if(!ctx.rootDir)return hash.digest('hex');
  let count=0;
  const stat=async path=>{
    try{
      const s=await lstat(path,{bigint:true});
      if(s.isSymbolicLink())deny('unsafe_profile');
      return s;
    }catch(e){if(e.code==='ENOENT')return null;throw e;}
  };
  const walk=async (key,level)=>{
    if(level>12||++count>100000)deny('size_limit');
    const path=join(ctx.rootDir,key);
    const s=await stat(path);
    if(!s)return;
    // Empty directories may be provisioned lazily by existing list handlers.
    if(s.isDirectory()){
      for(const child of (await readdir(path)).sort())await walk(key+'/'+child,level+1);
    }else{
      if(!s.isFile()||s.nlink!==1n)deny('unsafe_profile');
      hash.update(JSON.stringify([key,String(s.ino),String(s.size),String(s.mtimeNs),String(s.ctimeNs)]));
    }
  };
  if(await stat(ctx.rootDir)){
    const roots=families(op,ctx.actor);
    if(roots.some(k=>k.startsWith('data/')))await stat(join(ctx.rootDir,'data'));
    for(const root of roots)await walk(root,0);
  }
  return hash.digest('hex');
}

const readApi=(method,path)=>method==='GET'&&typeof path==='string'&&/^\/api\//.test(path)&&
  !/^\/api\/(?:settings|novelai|automation|actions|generate)(?:[/?]|$)/.test(path)&&!path.includes('..');
const writeRoutes={
  save_camera_work:['/api/camera-input/work'],
  save_background:['/api/backgrounds'],
  add_background_mask:[/^\/api\/backgrounds\/[a-z0-9_-]+\/masks$/i],
};
const canWrite=(name,method,path)=>method==='POST'&&writeRoutes[name]?.some(route=>
  typeof route==='string'?path===route:route.test(path));

export function createStudio(registry,context){
  const now=context.now??Date.now;
  const sessions=new Map();
  const consumed=new Set();
  const engineId=randomUUID();
  const profile=digest([context.rootDir??'',context.appInstance??engineId]);
  function session(key){
    if(!sessions.has(key)){
      if(sessions.size>=128){
        const free=[...sessions].find(([,s])=>!s.busy&&!s.pending.size);
        if(!free)deny('profile_busy');
        sessions.delete(free[0]);
      }
      sessions.set(key,{state:{},pending:new Map(),busy:0});
    }
    return sessions.get(key);
  }
  return async function runStudio({ctx,access,entry,nested,op,phase,data,executeName,reviewName}){
    const actor=ctx.actor,tool=entry.tool,policy=action(tool);
    const visible=()=>registry.list(access);
    const can=name=>visible().some(t=>t.name===name);
    const instance=access?.instance??access?.connection?.instance??engineId;
    const key=digest([engineId,profile,actor,instance,access?.appInstance,ctx.contractVersion]);
    const state=session(key);
    const {pending}=state;
    const requireAccess=async name=>{
      if(!can(name))deny('permission_denied');
      const t=registry.resolve(name,access).tool;
      if(context.verifyAccess)await context.verifyAccess(actor,name,effect(t));
    };
    const available=()=>can(reviewName)&&can(executeName);
    const verifyTime=record=>{if(now()>=record.expires)deny('expired');};
    const recheck=async record=>{
      verifyTime(record);
      if(!available())deny('permission_denied');
      await requireAccess(executeName);
      await requireAccess(reviewName);
      verifyTime(record);
    };
    const purge=()=>{for(const [id,r] of pending)if(now()>=r.expires)pending.delete(id);};
    if(access?.grants?.character&&policy.legacy!=='get_status'&&
      (policy.legacy!=='get_preset'||data.kind!=='character'||data.id!==access.grants.character))deny('permission_denied');
    const build=(mode,record)=>{
      const read=mode==='review'||mode==='read';
      const allowed=mode==='review'?action(registry.resolve(reviewName,access).tool).requires:policy.requires;
      let live=true;
      const usable=()=>{if(!live)deny('invalid_request');};
      const uses=async name=>{
        usable();
        if(!allowed.includes(name))deny('permission_denied');
        const target=registry.resolve(name,access).tool;
        if(action(target).legacy)deny('permission_denied');
        if(!read&&mode==='execute'&&!(record.dispatched&&name==='job_status'))await recheck(record);
        if(!can(tool.name))deny('permission_denied');
        if(context.verifyAccess)await context.verifyAccess(actor,name,effect(target));
        usable();
        return target;
      };
      const call=async(name,args={})=>{
        const target=await uses(name);
        const kind=effect(target);
        const paid=op.effect==='paid'&&mode==='execute';
        const temporary=action(target).scope==='actor'&&action(target).approval==='none';
        if(kind==='online'||(kind==='prepare'&&!paid)||
          (read&&(kind!=='read'||['generation_preview','review_composite_inpaint'].includes(name)))||
          (mode==='session'&&(!temporary&&kind!=='read'))||
          (kind==='delete'&&op.effect!=='delete')||
          (kind==='paid'&&(!paid||record.dispatched||
            name!==(op.name==='generate_image'?'generation_submit':'image_run')))||
          (paid&&kind==='write'&&!temporary))deny('permission_denied');
        if(kind==='paid')record.dispatched=true;
        return nested(name,args,mode==='execute'&&op.effect!=='paid');
      };
      const atomic=async draft=>{
        if(mode!=='session'||op.effect!=='write'||op.serial===false)deny('permission_denied');
        await uses('workspace_edit');
        return registry.resolve('workspace_edit',access).result(await commitDraft(draft,ctx));
      };
      const api=async(method,path,body,_actor,signal)=>{
        usable();
        if(!readApi(method,path)){
          if(mode!=='execute'||op.effect!=='write'||!canWrite(op.name,method,path))deny('permission_denied');
          await recheck(record);
        }
        return ctx.api(method,path,body,actor,signal);
      };
      const {approve,confirm,verifyAccess,checkpoint,studio,ws,...base}=ctx;
      const exposed={...base,access:structuredClone(access??{}),connection:structuredClone(access?.connection??{instance}),
        get ws(){return structuredClone(ws);},session:state.state,instance,actor,
        transport:access?.transport??'stdio',readOnly:access?.readOnly===true,approvalLifetimeSec:300,
        toolNames:visible().map(t=>t.name),list:visible,
        can:name=>{try{return !!registry.resolve(name,access);}catch{return false;}},
        digest,call,api,commitDraft:atomic,
        requestId:record?.id,expires:record?.expires};
      return {ctx:exposed,close(){live=false;}};
    };
    async function invoke(mode,args,record,review){
      const local=build(mode,record);
      try{
        const method=mode==='review'?op.review:mode==='execute'?op.execute:op.run;
        return clean(await method(structuredClone(args),local.ctx,structuredClone(review)));
      }finally{local.close();}
    }

    async function plan(record){
      const before=await stamp(ctx,op);
      const review=await invoke('review',record.args,record);
      if(before!==await stamp(ctx,op))deny('review_changed');
      const hash=digest({id:record.id,expires:record.expires,actor,connection:key,profile,
        operation:op.name,args:record.args,review,snapshot:before});
      return {hash,review};
    }
    async function unchanged(record){
      await recheck(record);
      const {hash,review}=await plan(record);
      if(hash!==record.hash)deny('review_changed');
      await recheck(record);
      return review;
    }
    async function execute(record){
      const review=await unchanged(record);
      const scope=approvalScope.getStore();
      if(op.effect==='paid'){
        scope.studioVerify=async()=>{
          if(!record.dispatched||record.verified)deny('invalid_request');
          await unchanged(record);
          record.verified=true;
        };
      }else{
        if(typeof context.approve!=='function')deny('approval_required');
        const decision=await context.approve({actor,name:executeName,effect:op.effect,ws:ctx.ws,
          args:{request_id:record.id,review_sha256:record.hash,review:structuredClone(review),input:structuredClone(record.args)}});
        if(decision?.approved!==true)deny('approval_denied');
        await unchanged(record);
        // Preserve the normal store-transaction guard on the authenticated route.
        const verify=scope.verify;
        scope.verify=async()=>{await recheck(record);if(verify)await verify();};
      }
      const result=await invoke('execute',record.args,record,review);
      if(op.effect==='paid'&&(!record.dispatched||!record.verified))deny('invalid_request');
      return attach({committed:true,request_id:record.id,review_sha256:record.hash,
        result,result_sha256:digest(result)},result);
    }
    state.busy++;
    try{
      await requireAccess(tool.name);
      if(phase==='execute'){
        const {request_id:id,review_sha256:hash}=data;
        if(consumed.has(key+id))deny('already_consumed');
        const record=pending.get(id);
        if(!record||record.name!==op.name||record.hash!==hash)deny('invalid_request');
        // Claim before the first await. Denial, timeout and uncertain failures all
        // require a new review. Never return the token to a replayable pool.
        pending.delete(id);
        consumed.add(key+id);
        if(consumed.size>512)consumed.delete(consumed.values().next().value);
        return await approvalScope.run({...approvalScope.getStore()},()=>execute(record));
      }
      purge();
      if(phase==='review'){
        const executable=available();
        if(executable&&pending.size>=32)deny('too_many_reviews');
        const record={id:randomUUID(),name:op.name,args:structuredClone(data),expires:now()+300_000};
        const {review,hash}=await plan(record);
        await requireAccess(tool.name);
        if(!executable||!available())return attach({review,executable:false},review);
        verifyTime(record);
        record.hash=hash;
        pending.set(record.id,record);
        return attach({review,executable:true,request_id:record.id,review_sha256:hash,
          expires:record.expires,local_approval_required:op.effect!=='paid'||review.requires_external_permission===false},review);
      }
      const snapshot_sha256=await stamp(ctx,op);
      const result=await invoke(phase,data);
      return attach({result,snapshot_sha256},result);
    }finally{state.busy--;}
  };
}
