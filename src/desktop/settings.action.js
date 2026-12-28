import { randomUUID } from 'node:crypto';
import { approvalScope } from '../services/ai-approval.js';
import { storeError } from '../services/file-store-utils.js';

const bool = {type:'boolean'};
const language = {type:'string',enum:['ko','en','ja']};
const input = (properties,required=[]) => ({type:'object',properties,required,additionalProperties:false});
const result = input({
  closeToTray:bool,launchAtLogin:bool,loginAvailable:bool,simulated:bool,language,
  error:{type:'string',enum:['login']},
},['closeToTray','launchAtLogin','loginAvailable','simulated','language']);

const pending = new Map();
const unavailable = () => storeError(503,'desktop_unavailable','Open the desktop app and check its current settings.');
function receive(reply) {
  if (reply?.channel === 'desktop-result') pending.get(reply.id)?.(reply);
}
function disconnected() {
  for (const finish of pending.values()) finish();
}
function request(actor,change) {
  if (!process.connected || !process.send || pending.size >= 64) throw unavailable();
  const id = randomUUID();
  const expires = Date.now()+10000;
  return new Promise((resolve,reject)=>{
    const finish = reply => {
      if (!pending.delete(id)) return;
      clearTimeout(timer);
      if (!pending.size) {
        process.off('message',receive);
        process.off('disconnect',disconnected);
      }
      if (reply?.ok === true) resolve(reply.state);
      else if (reply?.error === 'conflict') reject(storeError(409,'review_changed','Desktop settings changed. Review them again.'));
      else if (reply?.error === 'save') reject(storeError(409,'desktop_change_failed','Check the current desktop settings. The change could not be confirmed.'));
      else reject(unavailable());
    };
    const timer = setTimeout(()=>finish(),expires-Date.now());
    if (!pending.size) {
      process.on('message',receive);
      process.on('disconnect',disconnected);
    }
    pending.set(id,finish);
    try { process.send({channel:'desktop-request',id,actor,expires,change},err=>{if(err)finish();}); }
    catch { finish(); }
  });
}

// UI calls come from the trusted preload, never the unauthenticated HTTP
// action route. Only the authenticated automation route creates this scope.
const common = {
  models:['*'],version:'1',scope:'shared',undo:false,outputSchema:result,
  conditions:'Running desktop app with an authenticated connection.',
  canRun:(_,ctx)=>ctx.actor!=='user' && !!approvalScope.getStore() && process.connected===true,
};
export const actions = [
  {
    ...common,name:'desktop_get',effect:'read',approval:'none',
    description:'Read app language, close-to-tray and startup settings. Simulated startup never changes Windows.',
    inputSchema:input({}),execute:(_,ctx)=>request(ctx.actor),
  },
  {
    ...common,name:'desktop_edit',effect:'write',approval:'required',
    description:'Change one shared desktop setting after one-time approval in the app. Set language to ko, en or ja. Set closeToTray or launchAtLogin to a boolean. Read back after uncertain delivery.',
    inputSchema:{
      ...input({key:{type:'string',enum:['closeToTray','launchAtLogin','language']},value:{anyOf:[bool,language]}},['key','value']),
      oneOf:[
        {properties:{key:{enum:['closeToTray','launchAtLogin']},value:bool}},
        {properties:{key:{enum:['language']},value:language}},
      ],
    },
    async execute(args,ctx) {
      const review=approvalScope.getStore();
      if (typeof review?.verify !== 'function') throw storeError(403,'approval_required','Desktop approval required.');
      await review.verify();
      return request(ctx.actor,args);
    },
  },
];
