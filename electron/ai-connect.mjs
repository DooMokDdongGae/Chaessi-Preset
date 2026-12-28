import path from 'node:path';
import {readFile,writeFile,rename,rm} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {readConnections} from '../mcp/connection.mjs';
import {discover,stop} from './ai-registration.mjs';

const targets = ['chatgpt','muse','other'];
async function proof(profile,target,actor,after) {
  const {port,secret,instance} = JSON.parse(await readFile(path.join(profile,'automation-public-endpoint.json'),'utf8'));
  if (!Number.isInteger(port) || port<1 || port>65535 || !/^[a-f0-9]{64}$/.test(secret)) stop('offline');
  const response = await fetch('http://127.0.0.1:'+port+'/api/automation',{
    method:'POST',redirect:'error',headers:{authorization:'Bearer '+secret,'content-type':'application/json'},
    body:JSON.stringify({actor,name:'@evidence',args:{target,after}}),signal:AbortSignal.timeout(3000),
  });
  const data = await response.json();
  if (!response.ok || !data.ok || (data.result && data.result.appInstance!==instance)) stop('offline');
  return data.result;
}
async function save(profile,state) {
  const file = path.join(profile,'ai-connections.json');
  const tmp = file+'.'+randomUUID()+'.tmp';
  try {
    await writeFile(tmp,JSON.stringify(state),{flag:'wx',mode:0o600});
    await rename(tmp,file);
  } finally { await rm(tmp,{force:true}).catch(()=>{}); }
}
export function createConnections({profile,desktop,observe=proof,persist=save}) {
  let busy = false;
  const verified = new Map(), shared = new Map();
  async function handle(action,target,option) {
    const state = await readConnections(profile);
    // Observation is advisory. It never creates a registration or changes access.
    async function live(kind,actor,after){
      if(actor && state.blocked.includes(actor))return null;
      let result;
      try { result=await observe(profile,kind,actor,after); } catch { return null; }
      if(!result?.actor || !result.mcpInstance || (actor && result.actor!==actor) ||
         state.blocked.includes(result.actor))return null;
      return result;
    }
    if (action==='read') {
      const known=targets.filter(t=>state.targets[t]?.active);
      if(!known.includes('chatgpt')){
        try {
          const current=await (await desktop()).current();
          if(current && !state.blocked.includes(current.actor))known.push('chatgpt');
        } catch { /* Show discovery errors only when the user selects this target. */ }
      }
      if(!known.includes('muse') && await live('muse',undefined,state.targets.muse?.after))known.push('muse');
      const selected=known.includes(state.selected)?state.selected:['chatgpt','muse'].find(t=>known.includes(t));
      return {selected,known};
    }
    if (!targets.includes(target)) stop('invalid');
    const previous = state.targets[target];
    const chat = target==='chatgpt';
    const record = {...previous};
    const reconnectAccess = ()=>({tools:null,...record.access,readOnly:option || !!record.access?.readOnly});
    const commit = async result=>{
      if (result) record.fingerprint=result.fingerprint;
      state.targets[target]=record;
      state.selected=target;
      await persist(profile,state);
    };
    if (action==='disconnect') {
      if (option!==true) stop('invalid');
      if (shared.delete(target)) return {status:'shared'};
      if (!record.active) stop('invalid');
      record.active=false;
      record.after=Date.now();
      verified.delete(target);
      if (record.managed && !state.blocked.includes(record.actor)) state.blocked.push(record.actor);
      if (chat && record.owned) await (await desktop()).change('remove',record,commit);
      else await commit();
      return {status:record.managed?'removed':'shared'};
    }
    if (!['check','connect','confirm'].includes(action)) stop('invalid');
    if (action==='connect' && typeof option!=='boolean') stop('invalid');
    if (!record.active && action==='confirm' && !shared.has(target)) stop('invalid');
    let setup=false,match;
    shared.delete(target);
    if (chat) {
      const client=await desktop();
      const existing=await client.current();
      if (existing) {
        if (state.blocked.includes(existing.actor)) stop('disabled');
        if (record.owned && !existing.readOnlySnapshot && record.fingerprint!==existing.fingerprint) stop('conflict');
        if ((record.active || record.managed) && record.actor!==existing.actor) stop('conflict');
        record.actor=existing.actor;
        record.managed=!!record.managed;
        record.access={...record.access,readOnly:!!(existing.readOnly||record.access?.readOnly)};
      } else {
        if (action!=='connect') return {status:'ready'};
        if (!record.owned) record.actor = 'ai-'+randomUUID();
        record.access=reconnectAccess();
        record.active=record.owned=record.managed=true;
        record.after=Date.now();
        state.blocked=state.blocked.filter(a=>a!==record.actor);
        await client.change('add',record,commit);
        setup=true;
      }
    } else {
      if(target==='muse'){
        if(record.active)match=await live(target,record.actor,record.after);
        if(!match)match=await live(target,undefined,record.after);
        if(match && (!record.active || record.actor!==match.actor)){
          // A pre-existing relay is a display-only match. Keep the original
          // managed grant and blocked list unchanged, including on disconnect.
          record.actor=match.actor;
          record.managed=false;
          delete record.access;
        }
      }
      if(!match && !record.active){
        if (action!=='connect') return {status:'ready'};
        if (!record.managed) record.actor = 'ai-'+randomUUID();
        record.managed=true;
        record.access=reconnectAccess();
        record.after=Date.now();
        state.blocked=state.blocked.filter(a=>a!==record.actor);
        record.active=true;
        await commit();
      }
    }
    if(state.blocked.includes(record.actor))stop('disabled');
    if(!record.managed)shared.set(target,record.actor);
    if(!setup && !match && target!=='muse')match=await live(target,record.actor,record.after);
    let status=chat && !setup?'registered':'pending';
    if(match){
      if(target==='other'){
        const key=JSON.stringify([match.appInstance,match.mcpInstance]);
        if(action==='confirm' && option===match.mcpInstance)verified.set(target,key);
        status=verified.get(target)===key?'verified':'answer';
      } else status='verified';
    } else verified.delete(target);
    const {appVersion,mcpVersion,appInstance,mcpInstance,contractVersion} = match||{};
    return {status,active:true,setup,shared:!record.managed,readOnly:record.access?.readOnly,
      // Only newly generated, non-secret public connection IDs can enter copied instructions.
      publicId:!chat && record.managed && /^ai-[a-f0-9-]{36}$/.test(record.actor)?record.actor:undefined,
      details:match?{appVersion,mcpVersion,appInstance,mcpInstance,contractVersion}:null};
  }
  return async (...args)=>{
    if (busy) return {error:'busy'};
    busy=true;
    try { return await handle(...args); }
    catch (e) { return {error:e.reason || 'failed'}; }
    finally { busy=false; }
  };
}
export function attachConnections(contents,trusted,options) {
  const handle = createConnections({profile:options.profile,desktop:()=>discover(options)});
  contents.ipc.handle('desktop:ai-connect',(event,...args)=>{
    if (!trusted(event)) throw Error('Invalid sender');
    return handle(...args);
  });
}
