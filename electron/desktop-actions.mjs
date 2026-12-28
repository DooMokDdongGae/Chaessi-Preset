import { showApproval } from '../src/services/ai-approval-dialog.js';
import { isActor } from '../mcp/actor.mjs';
import { validPreference } from './desktop-settings.mjs';

const labels = {
  ko: { closeToTray:'창을 닫으면 트레이로 최소화', launchAtLogin:'로그인할 때 시작', language:'앱 언어', on:'켬', off:'끔', simulated:'모의 시작 설정' },
  en: { closeToTray:'Close to tray', launchAtLogin:'Start at login', language:'App language', on:'On', off:'Off', simulated:'Simulated startup' },
  ja: { closeToTray:'閉じるとトレイに格納', launchAtLogin:'ログイン時に起動', language:'アプリの言語', on:'オン', off:'オフ', simulated:'起動設定のシミュレーション' },
};

function describe(state,{key,value}) {
  const l = labels[state.language];
  const text = v => typeof v === 'boolean' ? (v ? l.on : l.off) : {ko:'한국어',en:'English',ja:'日本語'}[v];
  const title = key === 'launchAtLogin' && state.simulated ? l.simulated : l[key];
  return title+'   '+text(state[key])+' → '+text(value);
}

function valid(change) {
  return change && Object.keys(change).length === 2 && validPreference(change.key,change.value);
}

// Keep approval and mutation separate. The server rechecks access after the
// dialog. The parent consumes exactly one matching grant when the check passes.
export function desktopActions({settings,ready,changed,dialog}) {
  const grants = new Map();
  function change(key,value) {
    const state = settings.change(key,value);
    if (state[key] === value) changed(state,key);
    return state;
  }
  function review(child,m) {
    const deny = () => child.send({channel:'ai-approval-result',id:m.id,digest:m.digest,approved:false},()=>{});
    let edit;
    try { edit = JSON.parse(m.details.change); } catch { return deny(); }
    if (!ready() || !isActor(m.actor) || m.effect !== 'write' || !valid(edit)) return deny();
    grants.delete(m.actor);
    const state = settings.read();
    if (edit.key === 'launchAtLogin' && !state.loginAvailable) return deny();
    const target = {
      get connected() { return child.connected; },
      send(reply,done) {
        if (reply.approved && ready() && Date.now() < m.expires_at) {
          const grant = {child,edit,before:state[edit.key],expires:Math.min(m.expires_at,Date.now()+10000)};
          grants.set(m.actor,grant);
          setTimeout(()=>{if(grants.get(m.actor)===grant) grants.delete(m.actor);},10000).unref();
        } else reply.approved = false;
        child.send(reply,done);
      },
    };
    return showApproval(target,{...m,details:{...m.details,setting:describe(state,edit)}},
      {app:{getLocale:()=>state.language},dialog});
  }
  function request(child,m) {
    const reply = payload => child.send({channel:'desktop-result',id:m.id,...payload},()=>{});
    if (!ready() || !isActor(m.actor) || !(m.expires>Date.now())) return reply({ok:false});
    if (m.change === undefined) return reply({ok:true,state:settings.read()});
    const grant = grants.get(m.actor);
    grants.delete(m.actor);
    if (!grant || grant.child!==child || !valid(m.change) || grant.expires<=Date.now() ||
        grant.edit.key!==m.change.key || grant.edit.value!==m.change.value) return reply({ok:false});
    const {key,value} = grant.edit;
    const current = settings.read();
    if (current[key]!==grant.before || (key==='launchAtLogin' && !current.loginAvailable))
      return reply({ok:false,error:'conflict'});
    const state = change(key,value);
    if (state[key]!==value || state.error==='save' || (key==='launchAtLogin' && state.error))
      return reply({ok:false,error:'save'});
    reply({ok:true,state});
  }
  return {change,request,review};
}
