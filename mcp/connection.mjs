import {createHash} from 'node:crypto';
import {AsyncLocalStorage} from 'node:async_hooks';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {isActor} from './actor.mjs';

const pkg = JSON.parse(readFileSync(new URL('./package.json',import.meta.url),'utf8'));
const effects = ['read','online','write','delete','prepare','paid'];
export const digest = catalog => createHash('sha256').update(JSON.stringify(catalog)).digest('hex');
const sessions = new Map();
// The studio runtime creates a fresh approval scope for execution. Preserve
// the authenticated envelope independently through nested async calls.
const activeConnection = new AsyncLocalStorage();
const ttl = 5 * 60_000;
function fail(type,message) {
  throw Object.assign(Error(message),{type,statusCode:403,publicMessage:message});
}
function incompatible() {
  fail('incompatible_version','The app and AI tools differ. Reconnect the AI or restart the local session.');
}
export async function readConnections(profile) {
  try {
    const data = JSON.parse(await readFile(path.join(profile,'ai-connections.json'),'utf8'));
    if (data.format !== 1 || !data.targets || typeof data.targets!=='object' || Array.isArray(data.targets) ||
        !Array.isArray(data.blocked) || !data.blocked.every(isActor)) throw Error();
    for (const [key,target] of Object.entries(data.targets)) {
      if (!['chatgpt','muse','other'].includes(key) || !isActor(target.actor) ||
          typeof target.managed!=='boolean' || (target.owned && !target.managed)) throw Error();
      if (target.managed) allowed([],target.access);
    }
    return data;
  } catch (error) {
    if (error.code === 'ENOENT') return {format:1,targets:{},blocked:[]};
    fail('invalid_policy','Connection settings could not be read. Restore them before reconnecting.');
  }
}
const scopes = ['presets','settings','wildcards','history','images'];
// Studio section membership from v403's catalog, media and workbench modules.
// A registration may only narrow the app's policy. Unknown Studio scopes fail closed.
const section = new Map();
for (const [key,names] of Object.entries({
  presets:'list_categories add_category add_subcategory list_presets get_preset create_preset update_preset delete_preset list_preset_revisions get_preset_revision restore_preset_revision edit_character_slot edit_prompt_text apply_character_preset list_camera_works get_camera_work preview_camera save_camera_work preview_generation load_draft save_draft',
  settings:'list_models preview_settings inspect_tags manual read_draft edit_draft draft_history open_full_editor job_status stop_job',
  wildcards:'list_wildcards get_wildcard preview_wildcards create_wildcard update_wildcard reset_wildcard_sequence delete_wildcard',
  history:'list_history get_history get_history_image export_history export_history_pair select_history_variant delete_history export_all_history save_history_edit view_result load_history_draft generate_image image_operation',
  images:'list_references get_reference plan_references save_reference replace_reference rename_reference delete_references export_reference list_backgrounds get_background save_background rename_background add_background_mask remove_background_mask export_background delete_background list_workspace_images inspect_image_metadata detect_pixel_grid edit_workspace_image prepare_inpaint_mask composite_inpaint preview_image_mode preview_image_tool view_workspace import_draft edit_artboard preview_artboard export_artboard',
})) for (const name of names.split(' ')) section.set(name,key);
const levels = ['read','review','execute'];
const meta = tool=>tool._meta?.['chaessi.dev/action'];
const effect = tool=>tool._meta?.['chaessi.dev/effect'];
const invalid = ()=>fail('invalid_policy','Invalid connection permissions.');
const deny = ()=>fail('permission_denied','Tool unavailable for this connection.');
const subset = (list,permitted)=>list.every(key=>permitted.includes(key));
export function registrationFlags(argv) {
  if(argv.some(s=>typeof s!=='string') || argv.filter(s=>s==='--read-only').length>1)invalid();
  return {readOnly:argv.includes('--read-only'),grants:parseGrants(argv.filter(s=>s!=='--read-only'))};
}
export function parseGrants(argv) {
  if (!argv.length) return undefined;
  const grants={};
  for (const flag of argv) {
    const m=/^--(read|review|execute|character)=([a-zA-Z0-9,_-]+)$/.exec(flag);
    if (!m || Object.hasOwn(grants,m[1])) invalid();
    grants[m[1]]=m[1]==='character'?m[2]:m[2].split(',');
  }
  return validateGrants(grants);
}
function validateGrants(g) {
  if (!g || typeof g!=='object' || Array.isArray(g) ||
      Object.keys(g).some(k=>!levels.includes(k) && k!=='character')) invalid();
  const out={};
  for(const [i,key] of levels.entries()){
    const value=g[key]===undefined?[]:g[key];
    if (!Array.isArray(value) || value.length>5 || !subset(value,i?out[levels[i-1]]:scopes)) invalid();
    out[key]=[...new Set(value)];
  }
  if(g.character!==undefined){
    if(typeof g.character!=='string' || !/^[A-Za-z0-9_-]{1,180}$/.test(g.character) ||
        out.review.length || !subset(out.read,['presets'])) invalid();
    out.character=g.character;
  }
  return out;
}
function legacyAccess(legacy,phase,g) {
  if(legacy==='get_status')return true;
  if(g.character && legacy!=='get_preset')return false;
  const base=legacy.replace(/^(review|execute)_/,'');
  const scope=section.get(base);
  if(!g.read.includes(scope))return false;
  if(phase==='review' && !g.review.includes(scope))return false;
  if(phase==='execute' && !g.execute.includes(scope))return false;
  if(['generate_image','image_operation'].includes(base)){
    if(!subset(['settings','images','wildcards'],g.read))return false;
    if(phase==='execute' && !g.execute.includes('wildcards'))return false;
  }
  return true;
}
export function connectionAccess(catalog,...restrictions) {
  const grants={read:scopes,review:scopes,execute:scopes};
  let readOnly=false, scoped=false;
  const limits=[];
  for (const restriction of restrictions) {
    const {readOnly:ro,tools,grants:g}=restriction??{};
    if(typeof ro!=='boolean' || !(tools===null ||
        (Array.isArray(tools) && tools.every(x=>typeof x==='string' && /^[\w.-]+$/.test(x)))))invalid();
    if(tools)limits.push(new Set(tools));
    if(g!==undefined){
      scoped=true;
      const grant=validateGrants(g);
      if(grant.character){
        if(grants.character && grants.character!==grant.character)deny();
        grants.character=grant.character;
      }
      for(const level of levels)grants[level]=grants[level].filter(s=>grant[level].includes(s));
    } else if(ro)grants.review=[];
    if(ro){readOnly=true;grants.execute=[];}
  }
  const baseAllowed = new Set();
  for(const tool of catalog){
    const p=meta(tool),kind=effect(tool);
    if(!effects.includes(kind) || (readOnly && kind!=='read') || limits.some(s=>!s.has(tool.name)))continue;
    if(p?.legacy) {
      if(!['read','review','execute','session'].includes(p.phase) || !Array.isArray(p.requires) ||
         !legacyAccess(p.legacy,p.phase,grants))continue;
    } else if(tool.name.startsWith('review_') && !grants.review.includes('images'))continue;
    baseAllowed.add(tool.name);
  }
  const dependencies = tool=>meta(tool)?.requires??[];
  const available=catalog.filter(t=>baseAllowed.has(t.name) && dependencies(t).every(n=>baseAllowed.has(n)));
  const reviews=new Set(available.filter(t=>meta(t)?.phase==='review').map(t=>meta(t).legacy));
  const visible=available.filter(t=>{
    const p=meta(t);
    if(!p?.legacy) {
      if(scoped && t.name!=='status')return false;
      return t.name!=='execute_composite_inpaint'||baseAllowed.has('review_composite_inpaint');
    }
    return p.phase!=='execute' || reviews.has(p.legacy.replace(/^execute_/,'review_'));
  });
  const visibleTools=visible.map(t=>t.name);
  const tools=[...new Set([...visibleTools,...visible.flatMap(dependencies)])];
  // Only the exact command allow-list, never broad section grants, authorizes calls.
  if(limits.length)for(const level of levels){
    grants[level]=grants[level].filter(scope=>visible.some(t=>{
      const p=meta(t);
      return p?.legacy && (level==='read'||p.phase===level) && section.get(p.legacy.replace(/^(review|execute)_/,''))===scope;
    }));
  }
  return {readOnly,grants,tools,visibleTools,effects:readOnly?['read']:effects};
}
export function allowed(catalog,restriction) {
  const names=new Set(connectionAccess(catalog,restriction).visibleTools);
  return catalog.filter(t=>names.has(t.name));
}

async function accessFor(profile,actor,all,c) {
  const policy=await readConnections(profile);
  if(policy.blocked.includes(actor))fail('disconnected','This connection was disconnected.');
  const managed=Object.values(policy.targets).filter(t=>t.actor===actor && t.managed);
  return connectionAccess(all,c,...managed.map(t=>t.access));
}
export async function verifyManagedAccess(profile,actor,name,all) {
  const check=activeConnection.getStore();
  if(check)return check(actor,name);
  const access=await accessFor(profile,actor,all,{readOnly:false,tools:null});
  if(!access.visibleTools.includes(name))deny();
}
// The adapter probes every 2.5 seconds after first use. A probe can keep
// an established session live but cannot supply a list or a status reply.
const heartbeat = 15_000;
function observe(actor,c,name,appInstance,appVersion,contractVersion,access) {
  const now=Date.now();
  for(const [key,s] of sessions)if(now-s.last>heartbeat || now<s.last)sessions.delete(key);
  const id=c.instance,scope=digest([access.visibleTools,access.readOnly,access.grants]);
  let record=sessions.get(id);
  if(record && (record.actor!==actor || record.client!==c.client || record.appInstance!==appInstance ||
     record.contractVersion!==contractVersion || record.scope!==scope)){
    sessions.delete(id);
    record=undefined;
  }
  if(!record){
    if(name==='@probe')return;
    if(sessions.size>=128)sessions.delete(sessions.keys().next().value);
    record={actor,client:c.client,scope,appInstance,appVersion,mcpInstance:id,
      mcpVersion:pkg.version,contractVersion,replies:[]};
  }
  if(name==='@list')record.listed=now;
  if(name==='status')record.replies=[...record.replies.slice(-1),now];
  record.last=now;
  sessions.delete(id);
  sessions.set(id,record);
}
// Display only. A registered actor alone cannot identify the client.
export function evidence(target,actor,after=0) {
  const now=Date.now();
  // Only manually confirmed third-party clients need another confirmation
  // after five minutes. A continuous authenticated heartbeat keeps Work and
  // relay evidence valid until disconnect, restart or a permission change.
  const since=target==='other'?Math.max(after,now-ttl):after;
  for(const s of [...sessions.values()].reverse()){
    if(s.last>now || now-s.last>heartbeat || !(s.listed>=since) ||
       s.replies.length!==2 || s.replies[0]<since || (actor && actor!==s.actor))continue;
    const muse=/^(?:myussi|muse|뮤씨|뮤즈|ミューズ)(?:relay)?(?:$|[ ._/-])/i.test(s.client);
    if(target==='chatgpt' && (!actor || !/^(?:openai[ ._-])?(?:codex|chatgpt)(?:desktop)?(?:$|[ ._/-])/i.test(s.client)))continue;
    if(target==='muse' && !muse)continue;
    if(!actor && target!=='muse')continue;
    const {appVersion,mcpVersion,appInstance,mcpInstance,contractVersion}=s;
    return {actor:s.actor,appVersion,mcpVersion,appInstance,mcpInstance,contractVersion};
  }
  return null;
}

export async function dispatchConnection({execute,actor,name,args,connection:c,profile,appInstance,appVersion}) {
  if (!isActor(actor)) fail('invalid_automation_request','Invalid operator.');
  const all = execute.list();
  const contract=execute.contractVersion;
  if (!c || c.mcpVersion!==pkg.version || c.digest!==contract || contract!==digest(all) ||
      typeof c.instance!=='string' || !/^[a-f0-9-]{36}$/.test(c.instance) ||
      typeof c.client!=='string' || c.client.length>128 || c.appInstance!==appInstance) incompatible();
  const connection=Object.freeze({actor,instance:c.instance,appInstance,transport:'stdio',
    mcpVersion:pkg.version,contractVersion:contract});
  const permissions=await accessFor(profile,actor,all,c).catch(error=>{
    if(sessions.get(c.instance)?.actor===actor)sessions.delete(c.instance);
    throw error;
  });
  const access={...permissions,...connection,connection};
  const names=execute.list(access).map(t=>t.name);
  if (names.length!==access.visibleTools.length || names.some((n,i)=>n!==access.visibleTools[i])) incompatible();
  if (name==='@list' || name==='@probe') {
    observe(actor,c,name,appInstance,appVersion,contract,access);
    return {names,appInstance,appVersion,contract,mcpVersion:pkg.version};
  }
  if (c.contract!==contract || c.appVersion!==appVersion) incompatible();
  const session={app_instance:appInstance,app_version:appVersion,contract_version:contract,
    mcp_version:pkg.version,mcp_instance:c.instance,instance:c.instance};
  if(name==='@capabilities'){
    const generate=names.includes('execute_generate_image')||names.includes('generation_submit');
    return {...session,actor,transport:'stdio',profile_sha256:digest(profile),grants:access.grants,
      generation_enabled:generate,external_access:all.some(t=>names.includes(t.name)&&t.annotations?.openWorldHint),
      approval_lifetime_sec:300,tools:names};
  }
  if (!names.includes(name)) deny();
  const character=access.grants.character;
  if(character && name==='get_preset' && ((args.kind??'character')!=='character'||args.id!==character))deny();
  if(name==='review_save_draft' && args.thumbnail && !access.grants.read.includes('images'))deny();
  // Re-authorize the *wrapper* as well as the underlying operation after approval.
  // A stricter policy applied while a dialog is open must take effect immediately.
  const verifyConnection=async (requestedActor,requestedName)=>{
    const fresh=await accessFor(profile,actor,all,c);
    if(actor!==requestedActor || !fresh.visibleTools.includes(name) ||
        !fresh.tools.includes(requestedName) || digest(fresh.grants)!==digest(access.grants))deny();
  };
  const result = await activeConnection.run(verifyConnection,()=>execute(actor,name,args,access));
  if (name!=='status') return result;
  observe(actor,c,name,appInstance,appVersion,contract,access);
  return {...result,...session};
}
