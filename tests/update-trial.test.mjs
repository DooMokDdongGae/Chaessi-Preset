// Real old launcher and STDIO adapters. The desktop is a synthetic loopback
// responder. Neither the original extraction nor any client settings are edited.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import http from 'node:http';
import {randomBytes,randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {listAllTools} from '../scripts/package-review-tools.mjs';
import {stageAdapter} from '../scripts/package-next.mjs';
import {seal,initialize,applyUpdate,state,rollback,verify} from '../electron/update-store.mjs';

test('installed review launcher follows a numbered trial and rollback at the same absolute registration',
 {skip:!process.env.PRESET_REVIEW_FIXTURE,timeout:420000},async t=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'판 ')),root=path.join(tmp,'a'),fresh=path.join(tmp,'b');
  const profile=path.join(root,'review-profile'),entry=path.join(root,'mcp/server.mjs');
  const actor='시험-02',registration=JSON.stringify({command:process.execPath,args:[entry,'--actor',actor,'--read-only']});
  const reg=path.join(tmp,'registration.json'),active=()=>state(root).active;
  const secret=randomBytes(32).toString('hex');
  const clients=new Set();
  let dispatch;
  const app=http.createServer(async(req,res)=>{
    try {
      assert.equal(req.url,'/api/automation');
      assert.equal(req.headers.authorization,'Bearer '+secret);
      let data='';
      for await(const part of req)data+=part;
      const result=await dispatch(JSON.parse(data));
      res.end(JSON.stringify({ok:true,result}));
    }catch(error){
      res.statusCode=403;
      res.end(JSON.stringify({ok:false,error:{type:error.type||'denied',message:'Denied'}}));
    }
  });
  t.after(async()=>{
    for(const c of clients)await c.close();
    app.closeAllConnections();
    app.close();
    await fs.promises.rm(tmp,{recursive:true,force:true,maxRetries:8,retryDelay:200});
  });
  app.listen(0,'127.0.0.1');
  await once(app,'listening');
  const prior=path.resolve(process.env.PRESET_REVIEW_FIXTURE);
  for(const folder of ['review-profile','review-home','.desktop-lock'])assert(!fs.existsSync(path.join(prior,folder)));
  fs.cpSync(prior,root,{recursive:true,errorOnExist:true,force:false,filter:f=>{
    assert(!fs.lstatSync(f).isSymbolicLink());return true;
  }});
  const initial=active(),oldEntry=fs.readFileSync(entry);
  const slot=path.join(fresh,'releases','new'),mcp=path.join(slot,'resources/app/mcp');
  const version=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url))).version;
  const staged=stageAdapter(mcp);
  const tool=(name,effect,properties={})=>({name,description:'Offline trial fixture',
    _meta:{'chaessi.dev/effect':effect},inputSchema:{type:'object',properties,additionalProperties:false}});
  const tools=[tool('status','read'),tool('trial_probe','read',{label:{type:'string'}}),tool('trial_change','write')];
  fs.writeFileSync(path.join(mcp,'tools.json'),JSON.stringify(tools));
  const executable='Test.exe';
  fs.writeFileSync(path.join(slot,executable),'Non-executable fixture');
  const id=seal(slot,{version,executable});
  fs.renameSync(slot,path.join(fresh,'releases',id.slice(0,16)));
  initialize(fresh,id);
  fs.mkdirSync(profile);
  fs.writeFileSync(reg,registration);
  const library=path.join(profile,'library.json');
  fs.writeFileSync(library,'["synthetic"]');
  async function probe(trial){
    const info=verify(root,active());
    const dir=path.join(info.dir,'resources/app/mcp');
    const {digest,dispatchConnection}=await import(pathToFileURL(path.join(dir,'connection.mjs')).href);
    const all=JSON.parse(fs.readFileSync(path.join(dir,'tools.json')));
    const appInstance=randomUUID();
    const execute=async (who,name,args)=>{
      assert.equal(who,actor);
      assert(['status','trial_probe'].includes(name));
      return {connected:true,actor:who,app_version:info.version,args};
    };
    execute.list=access=>all.filter(x=>!access||(access.visibleTools??access.tools).includes(x.name));
    execute.contractVersion=digest(all);
    dispatch=input=>dispatchConnection({...input,execute,profile,appInstance,appVersion:info.version});
    fs.writeFileSync(path.join(profile,'automation-public-endpoint.json'),JSON.stringify({secret,port:app.address().port,instance:appInstance}));
    assert.equal(fs.readFileSync(reg,'utf8'),registration);
    assert(fs.readFileSync(entry).equals(oldEntry));
    assert.equal(fs.readFileSync(library,'utf8'),'["synthetic"]');
    const c=new Client({name:'Codex local test',version:'1.0.0'});
    clients.add(c);
    await c.connect(new StdioClientTransport({...JSON.parse(registration),cwd:tmp,
      env:{HOME:tmp,APPDATA:tmp,LOCALAPPDATA:tmp,USERPROFILE:tmp,TEMP:tmp,TMP:tmp,
        CHAESSI_PRIVATE_TEST_PROFILE:tmp,NODE_OPTIONS:'',NODE_PATH:''}}));
    const names=(await listAllTools(c)).map(t=>t.name);
    assert.equal(c.getServerVersion().version,info.mcp);
    assert(!names.includes('trial_change'));
    assert.equal(names.includes('trial_probe'),trial);
    const call=async(name,args={})=>{
      const reply=await c.callTool({name,arguments:args});
      assert(!reply.isError,reply.content[0].text);
      return JSON.parse(reply.content[0].text);
    };
    const a=await call('status'),b=await call('status');
    assert.equal(a.actor,actor);
    assert.equal(a.app_version,info.version);
    assert(a.instance&&a.instance===b.instance);
    if(trial){
      assert.equal(info.version,version);
      assert.equal(info.mcp,staged.version);
      assert.equal((await call('trial_probe',{label:'new'})).args.label,'new');
      assert.equal((await c.callTool({name:'trial_change',arguments:{}})).isError,true);
    } else assert.notEqual(info.version,version);
    let closed=false;
    c.onclose=()=>{closed=true};
    return async()=>{
      for(let i=0;!closed&&i<80;i++)await delay(100);
      assert(closed,'Old STDIO process did not retire');
    };
  }
  const retired=await probe(false);
  assert.equal(applyUpdate(fresh,root).active,id);
  await retired();
  const rolledBack=await probe(true);
  assert.equal(rollback(root).active,initial);
  await rolledBack();
  await probe(false);
  t.diagnostic('Old launcher unchanged; numbered trial read tool called; restricted write denied; rollback reconnected.');
});
