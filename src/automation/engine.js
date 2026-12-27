import {AjvJsonSchemaValidator} from '@modelcontextprotocol/sdk/validation/ajv';
import {storeError,assertNoSecretMaterial} from '../services/file-store-utils.js';
import {editorTools, edit, checkpoint, createWorkspace, snapshot} from './editor.js';
import {imageTools, imageAction} from './image.js';
import {libraryTools, libraryAction} from './library.js';
import {isActor} from '../../mcp/actor.mjs';

const key = {type:'string',minLength:1};
const controls = {
  status:['Check connection, running app version and operator. No account call.','read',{}],
  account_usage:['Query NovelAI Anlas balance and subscription usage. No purchase.','online',{}],
  generation_submit:['Queue the current workspace, one image per turn. May consume Anlas. Use a new unique request_id per intent. Check job_status after uncertain delivery. IDs deduplicate per actor during this app run only.','paid',
    {request_id:key,count:{type:'integer',minimum:1},keep_camera_conflicts:{type:'boolean',description:'Keep conflicting manual terms after reviewing generation_preview.'}},['request_id']],
  job_status:['Look up a receipt by job id or request_id. Omit both to list this operator’s jobs. Retrieve results separately with history_images.','read',{id:key,request_id:key}],
  job_cancel:['Stop this operator’s queued or running request. Already sent work may still incur charges.','delete',{id:key},['id']],
};

const overwrites = new Set(['library_update','reference_replace','wildcard_reset']);
const registry = new Map();
export const catalog = [];
const validator = new AjvJsonSchemaValidator();
for (const [group,handler] of [[controls,control],[libraryTools,libraryAction],[editorTools,edit],[imageTools,imageAction]]) {
  for (const [name,[description,kind,properties,required=[]]] of Object.entries(group)) {
    if (registry.has(name) || !['read','online','write','delete','paid','prepare'].includes(kind)) throw Error('Invalid tool: '+name);
    const inputSchema = {type:'object',properties,required,additionalProperties:false};
    const readOnlyHint = ['read','online'].includes(kind);
    const annotations = {
      readOnlyHint, destructiveHint:kind === 'delete' || kind === 'paid' || overwrites.has(name),
      idempotentHint:readOnlyHint, openWorldHint:kind === 'prepare' || kind === 'online' || kind === 'paid',
    };
    catalog.push({name,description,inputSchema,annotations,_meta:{'chaessi.dev/effect':kind}});
    registry.set(name,{handler,validate:validator.getValidator(inputSchema)});
  }
}

function control(name,a,ctx) {
  const {queue,actor,api} = ctx;
  switch (name) {
    case 'status': return {connected:true,actor,app_version:ctx.version};
    case 'account_usage': return api('GET','/api/novelai/account-usage');
    case 'job_status':
      if (a.id) return queue.get(actor,a.id);
      if (a.request_id) {
        const job = queue.lookup(actor,a.request_id);
        if (!job) throw storeError(404,'job_not_found','No such request in this app run.');
        return job;
      }
      return {jobs:queue.list(actor)};
    case 'job_cancel': return queue.cancel(actor,a.id);
    case 'generation_submit': {
      const previous = queue.lookup(actor,a.request_id);
      if (previous) return previous;
      const body = structuredClone(snapshot(ctx.ws));
      return queue.submit(actor,a.request_id,a.count ?? 1,async (_index,signal) => {
        signal.throwIfAborted();
        const {preset, prepared_id, camera_input} = await api('POST','/api/novelai/prepare',body,actor,signal);
        signal.throwIfAborted();
        return api('POST','/api/novelai/generate',{
          ...body,preset,prepared_id,camera_ack:a.keep_camera_conflicts ? camera_input?.review_key : undefined,
        },actor,signal);
      });
    }
  }
}

function rejectUnsafeKeys(value) {
  if (!value || typeof value !== 'object') return;
  for (const k of Object.keys(value)) {
    if (['__proto__','prototype','constructor'].includes(k)) throw storeError(400,'invalid_key','Reserved property name.');
    rejectUnsafeKeys(value[k]);
  }
}

export function createEngine(context) {
  const workspaces = new Map();
  const tails = new Map();
  return async (actor,name,args) => {
    const entry = registry.get(name);
    if (!isActor(actor) || !entry) throw storeError(400,'unknown_operation','Unknown operator or operation.');
    // A receipt includes the actor. Fail before accepting work if the response guard would reject it.
    assertNoSecretMaterial(actor,"actor");
    rejectUnsafeKeys(args);
    assertNoSecretMaterial(args,"operation input");
    const validation = entry.validate(args);
    if (!validation.valid) throw storeError(400,'invalid_arguments',validation.errorMessage);
    if (!workspaces.has(actor)) workspaces.set(actor,createWorkspace());
    const ws = workspaces.get(actor);
    const ctx = {...context,ws,actor,checkpoint:() => checkpoint(ws),
      api:(method,path,body,_actor,signal) => context.api(method,path,body,actor,signal)};
    const run = () => entry.handler(name,args,ctx);
    // Serialize edits and snapshots per actor. The queue keeps its own immutable
    // request, so no editor lock is held during generation or status polling.
    if (entry.handler === control && name !== 'generation_submit') return run();
    if (entry.handler === libraryAction && !['library_create','library_update'].includes(name)) return run();
    const task = (tails.get(actor) || Promise.resolve()).then(run);
    tails.set(actor,task.then(() => {},() => {}));
    return task;
  };
}
