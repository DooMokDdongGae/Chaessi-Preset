import {discover,makeRegistry} from '../actions/registry.js';
import {createStudio} from '../studio/runtime.js';
import {adapt} from '../actions/adapt.js';
import {storeError,assertNoSecretMaterial} from '../services/file-store-utils.js';
import {editorTools, edit, checkpoint, createWorkspace, snapshot} from './editor.js';
import {imageTools, imageAction} from './image.js';
import {libraryTools, libraryAction} from './library.js';
import {isActor} from '../../mcp/actor.mjs';

const key = {type:'string',minLength:1};
const controls = {
  status:['Check connection, running app version and operator. No account call.','read',{}],
  account_usage:['Query NovelAI Anlas balance and subscription usage. No purchase.','online',{}],
  generation_submit:['Queue a reviewed generation. Use generation_preview first and pass preview_id to bind the first image. A direct image request covers necessary Anlas within the requested limits. Do not ask again about cost. Automatic seeds and random or sequential selections may vary on repeat turns. Request IDs persist per actor across app restarts. Check job_status after uncertain delivery, never retry automatically.','paid',
    {request_id:key,preview_id:key,raw:{type:'boolean'},max_anlas:{type:'integer',minimum:0,description:'Maximum total estimated Anlas for the entire batch. For free only, preview with opus_available=true, require cost.anlas=0 and set max_anlas=0. The app verifies allowance before each free-only send.'},count:{type:'integer',minimum:1},keep_camera_conflicts:{type:'boolean',description:'Keep conflicting manual terms after reviewing generation_preview.'}},['request_id']],
  job_status:['Look up a receipt by job id or request_id. Omit both to list this operator’s jobs. Retrieve results separately with history_images.','read',{id:key,request_id:key}],
  job_cancel:['Stop this operator’s queued or running request. Already sent work may still incur charges.','delete',{id:key},['id']],
};

const domains=[
  ...adapt('control',controls,control),
  ...adapt('library',libraryTools,libraryAction),
  ...adapt('editor',editorTools,edit),
  ...adapt('image',imageTools,imageAction),
];
const registry=makeRegistry([...domains,...await discover(undefined,domains)]);
export const {catalog,contractVersion}=registry;

function control(name,a,ctx) {
  const {queue,actor,api} = ctx;
  switch (name) {
    case 'status': return {connected:true,actor,app_version:ctx.version,app_instance:ctx.appInstance,contract_version:ctx.contractVersion};
    case 'account_usage': return api('GET','/api/novelai/account-usage');
    case 'job_status':
      if (a.id) return queue.get(actor,a.id);
      if (a.request_id) {
        const job = queue.lookup(actor,a.request_id);
        if (!job) throw storeError(404,'job_not_found','No such recorded request.');
        return job;
      }
      return {jobs:queue.list(actor)};
    case 'job_cancel': return queue.cancel(actor,a.id);
    case 'generation_submit': {
      if (!a.request_id.trim()) throw storeError(400,'invalid_job','Supply a unique request_id.');
      return ctx.billing.submit(actor,a,()=>snapshot(ctx.ws));
    }
  }
}

export function createEngine(context) {
  const studio=createStudio(registry,context);
  const workspaces=new Map();
  const tails=new Map();
  async function dispatch(actor,name,args,access,ui,parent=null) {
    if(!ui&&!isActor(actor))throw storeError(400,'unknown_operation','Unknown operator or operation.');
    assertNoSecretMaterial(actor,'actor');
    const entry=registry.resolve(name,access);
    let data=entry.prepare(args);
    const policy=entry.tool._meta['chaessi.dev/action'];
    const effect=entry.tool._meta['chaessi.dev/effect'];
    if((parent||ui)&&policy.legacy)throw storeError(403,'permission_denied','Use an authorized studio connection.');
    if(!parent&&access?.visibleTools&&!access.visibleTools.includes(name))
      throw storeError(403,'permission_denied','Operation not permitted for this connection.');
    if(!workspaces.has(actor))workspaces.set(actor,createWorkspace());
    const ws=workspaces.get(actor);
    const ctx={...context,ws,actor,contractVersion,checkpoint:()=>checkpoint(ws),
      api:(method,path,body,_actor,signal)=>context.api(method,path,body,actor,signal)};
    const run=async ()=>{
      registry.resolve(name,access);
      if(!policy.models.includes('*')&&!policy.models.includes(ws.preset.params.model))
        throw storeError(400,'unsupported_model','Unsupported model for this operation.');
      if(entry.canRun&&!await entry.canRun(data,ctx))throw storeError(409,'unsupported_condition','Requirements not met.');
      if(name==='history_export'&&data.all){
        const {reviewHistoryExport}=await import('./library.js');
        data=entry.prepare(await reviewHistoryExport(data,ctx));
      }
      if(!ui&&!policy.legacy&&!parent?.approved&&policy.approval==='required'){
        if(typeof context.approve!=='function')throw storeError(403,'approval_required','Approval is unavailable.');
        const decision=await context.approve({actor,name,args:data,ws,effect});
        if(decision?.approved!==true)throw storeError(403,'approval_denied','Approval denied.');
        registry.resolve(name,access);
      }
      if(policy.legacy){
        ctx.studio=(op,phase,input,executeName,reviewName)=>studio({
          ctx,access,entry,op,phase,data:input,executeName,reviewName,
          nested:(child,body,approved)=>dispatch(actor,child,body,access,false,{approved})});
      }
      const value=await entry.execute(data,ctx);
      if(name==='status'&&!ui){
        // Only disclose permissions of the authenticated connection. A particular
        // review can expire sooner than the local one-time confirmation limit.
        const visible=registry.list(access);
        return entry.result({...value,tools:visible.map(t=>t.name),
          permissions:[...new Set(visible.map(t=>t._meta['chaessi.dev/effect']))],
          approval_required:visible.filter(t=>t._meta['chaessi.dev/action'].approval==='required').map(t=>t.name),
          approval_max_seconds:300});
      }
      return entry.result(value);
    };
    if(parent||!entry.serial)return run();
    const task=(tails.get(actor)||Promise.resolve()).then(run);
    tails.set(actor,task.then(()=>{},()=>{}));
    return task;
  }
  const invoke=(actor,name,args,access)=>dispatch(actor,name,args,access,false);
  invoke.ui=(name,args={})=>dispatch('user',name,args,undefined,true);
  invoke.list=registry.list;
  invoke.contractVersion=contractVersion;
  return invoke;
}
