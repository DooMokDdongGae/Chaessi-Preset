import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { desktopSettings, createLoginControl } from '../electron/desktop-settings.mjs';
import { desktopActions } from '../electron/desktop-actions.mjs';
import { actions } from '../src/desktop/settings.action.js';
import { makeRegistry } from '../src/actions/registry.js';

const actor = 'sandbox-ai';
const change = {key:'launchAtLogin',value:true};
function fixture(t) {
  const dir = mkdtempSync(path.join(tmpdir(),'desktop-actions-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const login = createLoginControl(new Proxy({}, {get(){assert.fail('OS login API accessed');}}),{isolated:true});
  const settings = desktopSettings(dir,login);
  settings.initializeLanguage('ko');
  const replies = [], updates = [], prompts = [];
  const child = {connected:true,send(message){replies.push(message);}};
  const control = {response:1,ready:true};
  const desktop = desktopActions({settings,ready:()=>control.ready,changed:state=>updates.push(state),
    dialog:{async showMessageBox(options){prompts.push(options);return {response:control.response};}}});
  const review = (edit=change,extra={}) => desktop.review(child,{
    actor,effect:'write',name:'desktop_edit',id:'one',request_id:'test',digest:'synthetic',count:1,
    expires_at:Date.now()+60000,details:{change:JSON.stringify(edit)},...extra,
  });
  const request = (edit,extra={},sender=child)=>{
    desktop.request(sender,{actor,id:'request',change:edit,expires:Date.now()+5000,...extra});
    return replies.at(-1);
  };
  return {dir,login,settings,replies,updates,prompts,child,control,desktop,review,request};
}

test('desktop contract admits only one typed setting and rejects extra or secret fields', async()=>{
  const registry = makeRegistry(actions);
  assert.deepEqual(registry.catalog.map(t=>t.name),['desktop_get','desktop_edit']);
  const get = registry.resolve('desktop_get'), edit = registry.resolve('desktop_edit');
  assert.deepEqual(registry.list({effects:['read']}).map(t=>t.name),['desktop_get']);
  assert.equal(edit.tool._meta['chaessi.dev/action'].approval,'required');
  assert.equal(edit.tool._meta['chaessi.dev/action'].scope,'shared');
  assert.equal(edit.canRun(change,{actor:'user'}),false);
  assert.throws(()=>get.prepare({key:'language'}));
  for (const args of [{}, {key:'other',value:false},{key:'language',value:false}, {key:'language',value:'zh'},
    {key:'closeToTray',value:'en'}, {...change,confirmed:true}, {...change,actor:'user'}, {...change,token:'test'}])
    assert.throws(()=>edit.prepare(args));
  const state = {language:'ja',launchAtLogin:false,closeToTray:true,simulated:true,loginAvailable:true};
  assert.deepEqual(get.result(state),state);
  assert.throws(()=>get.result({...state,settings:{}}));
  assert.throws(()=>edit.result({...state,profile:'test'}));
  await assert.rejects(edit.execute(change,{actor}),e=>e.type==='approval_required');
});

test('denied, expired, unready or malformed requests never change settings',async t=>{
  const f = fixture(t);
  const before = f.request().state;
  assert.equal(before.simulated,true);
  assert.equal(f.request(change).ok,false);
  f.control.response = 0;
  await f.review();
  assert.equal(f.replies.at(-1).approved,false);
  assert.equal(f.request(change).ok,false);
  f.control.response = 1;
  await f.review(change,{expires_at:Date.now()-1});
  assert.equal(f.replies.at(-1).approved,false);
  await f.review({...change,extra:true});
  assert.equal(f.replies.at(-1).approved,false);
  f.control.ready=false;
  await f.review();
  assert.equal(f.request().ok,false);
  assert.equal(f.prompts.length,1);
  assert.deepEqual(f.settings.read(),before);
  assert.equal(f.updates.length,0);
});

test('one grant binds operator, child and exact values, expires and is never reusable',async t=>{
  const f = fixture(t);
  await f.review();
  assert.equal(f.request(change,{actor:'different'}).ok,false);
  assert.equal(f.request(change,{}, {...f.child}).ok,false);
  await f.review();
  assert.equal(f.request({key:'closeToTray',value:true}).ok,false);
  assert.equal(f.request(change).ok,false);
  await f.review();
  assert.equal(f.request({...change,value:false}).ok,false);
  await f.review();
  assert.equal(f.request(change,{expires:Date.now()-1}).ok,false);
  assert.equal(f.login.read(),false);
  await f.review();
  assert.equal(f.request(change).state.launchAtLogin,true);
  assert.equal(f.request(change).ok,false);
  assert.equal(f.updates.length,1);
  assert.equal(f.prompts[0].defaultId,0);
  assert.equal(f.prompts[0].cancelId,0);
  assert.match(f.prompts[0].detail,/모의 시작 설정/);
});

test('local language edits during review win and the desktop profile persists only app preferences',async t=>{
  const f=fixture(t);
  const lang={key:'language',value:'ja'};
  await f.review(lang);
  f.desktop.change('language','en');
  assert.equal(f.request(lang).error,'conflict');
  assert.equal(f.request().state.language,'en');
  f.desktop.change('closeToTray',true);
  await f.review(lang);
  assert.deepEqual(f.request(lang).state,f.settings.read());
  assert.deepEqual(JSON.parse(readFileSync(path.join(f.dir,'desktop-public.json'),'utf8')),
    {closeToTray:true,language:'ja'});
  const reopened=desktopSettings(f.dir,f.login);
  assert.equal(reopened.initializeLanguage('ko'),'ja');
  assert.deepEqual(reopened.read(),f.settings.read());
});
