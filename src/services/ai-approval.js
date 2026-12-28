import {AsyncLocalStorage} from 'node:async_hooks';
import {randomUUID} from 'node:crypto';
import {digest} from './ai-receipts.js';
import {sanitizeStoreId,storeError} from './file-store-utils.js';

// Recheck the reviewed record inside the exact same storage transaction
// as the mutation. This scope is created in the authenticated app route only.
export const approvalScope = new AsyncLocalStorage();

const paths = new Map(Object.entries({preset:'presets',base:'base-prompts',character:'character-presets',
  uc:'undesired-prompts',params:'params-presets',wildcard:'wildcards',history:'generations'}));
const fail = type => storeError(409,type,'Request was not approved. Review the current target and try again.');
const pending = new Map();
let listening = false;
function receive(message) {
  if (message?.channel !== 'ai-approval-result') return;
  const entry = pending.get(message.id);
  if (!entry || entry.digest !== message.digest) return;
  entry.finish(message.approved === true);
}

function desktopDecision(review) {
  if (!process.connected || !process.send) throw fail('approval_unavailable');
  if (!listening) {
    process.on('message',receive);
    process.once('disconnect',()=>{for(const entry of pending.values()) entry.finish(false);});
    listening = true;
  }
  return new Promise(resolve => {
    const finish = accepted => {
      clearTimeout(timer);
      pending.delete(review.id);
      resolve(accepted);
    };
    const timer = setTimeout(()=>finish(false), Math.max(0,review.expires_at-Date.now()));
    pending.set(review.id,{digest:review.digest,finish});
    try { process.send({channel:'ai-approval', ...review}, error=>{if(error)finish(false);}); }
    catch { finish(false); }
  });
}

// Decision channel is a private parent IPC pipe. No approval token or accept operation is exposed to tools.
export function createApprovals({api,generationStore,decide=desktopDecision,now=Date.now,verifyAccess=async()=>{}}) {
  async function confirm({actor,name,effect,request_id,count=1,max_anlas=0,estimated_anlas=0,
    expires_at=Infinity,details={},binding,localImage=false}) {
    const id = randomUUID();
    // Both paths use the image_run permission. A local canvas save cannot send
    // externally, so describe it as a write in the user decision.
    const local=localImage && name==='image_run' && effect==='paid' && max_anlas===0;
    const review = {id,actor,name:local?'image_local_save':name,effect:local?'write':effect,
      request_id:request_id ?? id,count,max_anlas,estimated_anlas,
      expires_at:Math.min(expires_at,now()+5*60_000),details};
    if (review.expires_at <= now()) throw fail('approval_expired');
    const hash = digest([review,binding]);
    const accepted = await decide(structuredClone({...review,digest:hash}));
    if (review.expires_at <= now()) throw fail('approval_expired');
    if (accepted !== true) throw fail('approval_denied');
    try { await verifyAccess(actor,name,effect); }
    catch(error) {
      // Preserve the existing in-flight denial contract after a managed disconnect.
      if(error?.type==='disconnected') throw storeError(403,'permission_denied','Connection revoked during approval.');
      throw error;
    }
    if (effect==='paid') await approvalScope.getStore()?.studioVerify?.();
    if (review.expires_at <= now()) throw fail('approval_expired');
    if (digest([review,binding]) !== hash) throw fail('review_changed');
    return {...review,digest:hash};
  }

  async function approve({actor,name,args:a,ws,effect}) {
    if (name==='background_lock' && (!a.lock || ws.backgroundId)) return {approved:true,temporary:true};
    if (!['write','delete'].includes(effect)) throw fail('approval_policy_missing');
    async function targets(inStore=false) {
      const get = route => api('GET','/api/'+route,undefined,actor,undefined,inStore);
      if (['library_delete','library_update','wildcard_reset'].includes(name)) {
        const route = name==='wildcard_reset' ? 'wildcards' : paths.get(a.kind);
        if (!route) throw fail('invalid_target');
        return get(route+'/'+sanitizeStoreId(a.id));
      }
      if (name.startsWith('reference_') && (a.items || a.id))
        return Promise.all((a.items || [a]).map(item=>get('reference-library/entries/'+sanitizeStoreId(item.id))));
      if (name.startsWith('background_') && (a.id || ws.backgroundId))
        return get('backgrounds/'+sanitizeStoreId(a.id ?? ws.backgroundId));
      if (name.startsWith('history_') || name==='image_variant') {
        const ids = new Set(a.ids || [a.id]);
        return (await generationStore.listGenerations()).filter(item=>a.all || ids.has(item.id));
      }
      if (name==='category_add') return get('character-preset-categories');
      return null;
    }
    const current = await targets();
    const version = digest(current);
    const summary = current?.preset?.metadata ?? current?.preset ?? current?.item ?? current?.wildcard;
    const count = a.items?.length ?? a.ids?.length ?? (a.all && Array.isArray(current) ? current.length : 1);
    const review = await confirm({actor,name,effect,count,details:{
      kind:a.kind, id:a.id ?? (name.startsWith('background_') ? ws.backgroundId : undefined),
      ids:(a.ids ?? a.items?.map(i=>i.id))?.slice(0,10),all:a.all,
      previous:summary?.name, name:a.name ?? a.data?.name, version:a.version ?? a.updated_at ?? version,
      change:JSON.stringify(a, (key,v)=>typeof v==='string' && v.length>180 ? v.slice(0,160)+'…' : v).slice(0,700),
    },binding:{args:a,version,workspace:ws}});
    const verify = async (inStore=false) => {
      if (version!==digest(await targets(inStore))) {
        if (name==='library_update') throw storeError(409,'save_conflict','The record changed. Review the current version.');
        throw fail('review_changed');
      }
      if (review.expires_at<=now()) throw fail('approval_expired');
    };
    await verify();
    const scope=approvalScope.getStore();
    if (scope) scope.verify=()=>verify(true);
    return {...review,approved:true};
  }
  return {confirm,approve};
}
