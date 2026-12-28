// Optional Windows integration. A private copy is instrumented for graceful
// shutdown only. No desktop installation, builder, real service or app profile.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {once} from 'node:events';
import {execFileSync,spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {listAllTools} from '../scripts/package-review-tools.mjs';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {copyDependencies} from '../scripts/package-dependencies.cjs';
import {guardReviewBuild} from '../scripts/package-review-guards.cjs';
import {stageAdapter} from '../scripts/package-next.mjs';
import {initialize,seal} from '../electron/update-store.mjs';
const src=path.resolve(import.meta.dirname,'..');
test('review live: real isolated Node server, Electron paths and stable STDIO status',
 {skip:process.platform!=='win32'||!process.env.PRESET_REVIEW_LIVE,timeout:420000},async t=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'실행 ')),dir=path.join(tmp,'app');
  const root=path.join(tmp,'검수 설치'),profile=path.join(root,'review-profile');
  const endpoint=path.join(profile,'automation-public-endpoint.json');
  const home=path.join(tmp,'user'),appData=path.join(home,'AppData/Roaming'),local=path.join(home,'AppData/Local');
  const env={PATH:process.env.PATH,SystemRoot:process.env.SystemRoot,windir:process.env.SystemRoot,
    TEMP:tmp,TMP:tmp,HOME:home,USERPROFILE:home,APPDATA:appData,LOCALAPPDATA:local,
    CHAESSI_USER_DATA_DIR:profile,CHAESSI_PRIVATE_TEST_PROFILE:profile,CHAESSI_NEXT_REVIEW:'1',
    PORT:'0',NODE:process.execPath,NAI_ACCESS_TOKEN:'synthetic-test-value'};
  const children=new Set();
  t.after(async()=>{
    for(const proc of children)if(proc.exitCode===null)proc.kill();
    // Electron may have exited while a Windows helper still holds the cwd.
    // Wait for the real handle to close. Only this test's own mkdtemp is removed.
    for(let retry=0;;retry++){
      await delay(Math.min(2000,500*(retry+1)));
      try { await fs.promises.rm(tmp,{recursive:true,force:true}); break; }
      catch(error){
        if(retry>=15||!['EBUSY','EPERM','ENOTEMPTY','EACCES'].includes(error.code))throw error;
      }
    }
    assert(!fs.existsSync(tmp));
  });
  for(const folder of [profile,appData,local,dir])fs.mkdirSync(folder,{recursive:true});
  for(const name of ['src','electron','mcp','package.json','index.html','styles.css',
     'server.mjs','assets/branding/chaessi-preset.ico','scripts/mcp-catalog.mjs']){
    fs.cpSync(path.join(src,name),path.join(dir,name),{recursive:true,filter:f=>path.basename(f)!=='node_modules'});
  }
  copyDependencies(src,dir);
  execFileSync(process.execPath,['scripts/mcp-catalog.mjs'],{cwd:dir,env,windowsHide:true});
  guardReviewBuild(dir);
  const slot=path.join(root,'releases','new'),mcp=path.join(slot,'resources/app/mcp');
  stageAdapter(mcp);
  fs.copyFileSync(path.join(dir,'mcp/tools.json'),path.join(mcp,'tools.json'));
  const executable='Fixture.exe',version=JSON.parse(fs.readFileSync(path.join(dir,'package.json'))).version;
  fs.writeFileSync(path.join(slot,executable),'Test marker; not an executable');
  const id=seal(slot,{version,executable});
  fs.renameSync(slot,path.join(root,'releases',id.slice(0,16)));
  initialize(root,id);
  fs.writeFileSync(path.join(dir,'probe.mjs'),[
    "import {app,BrowserWindow} from 'electron';import fs from 'node:fs';",
    "process.on('uncaughtException',error=>{console.error(error.stack);app.exit(2)});",
    "process.on('unhandledRejection',error=>{console.error(error.stack);app.exit(3)});",
    "BrowserWindow.prototype.show=function(){};",
    "setInterval(()=>{if(fs.existsSync('close-probe'))app.quit()},100);",
    "await import('./electron/main.mjs');",
    "app.whenReady().then(()=>fs.writeFileSync('report.json',JSON.stringify(Object.fromEntries(['appData','userData','sessionData','logs','crashDumps'].map(k=>[k,app.getPath(k)])))));",
  ].join('\n'));
  for(const desktop of [false,true]){
    fs.rmSync(endpoint,{force:true});
    const program=desktop?path.join(src,'node_modules/electron/dist/electron.exe'):process.execPath;
    const proc=spawn(program,desktop?['probe.mjs']:['server.mjs'],
      {env,cwd:dir,windowsHide:true,stdio:['ignore','pipe','pipe']});
    children.add(proc);
    const exited=once(proc,'exit').then(()=>true);
    let report,stderr='';
    proc.stderr.on('data',chunk=>{stderr+=chunk.toString().slice(0,500)});
    proc.stdout.resume();
    try{
      for(let i=0;i<400&&!fs.existsSync(endpoint)&&proc.exitCode===null;i++)await delay(100);
      assert(fs.existsSync(endpoint),String(desktop)+' startup: '+stderr.slice(-800));
      if(desktop){
        report=JSON.parse(fs.readFileSync(path.join(dir,'report.json')));
        assert.equal(report.userData,profile);
        assert.equal(report.appData,path.join(profile,'review-home/USERPROFILE/AppData/Roaming'));
        assert.equal(report.logs,path.join(profile,'logs'));
        for(const d of Object.values(report)){
          assert(fs.statSync(d).isDirectory());
          assert(d===profile||d.startsWith(profile+path.sep));
        }
      }
      const base='http://127.0.0.1:'+JSON.parse(fs.readFileSync(endpoint)).port;
      assert.equal((await fetch(base+'/api/health')).status,200);
      const token=await fetch(base+'/api/settings/token',{method:'POST',headers:{'content-type':'application/json',origin:base},
        body:JSON.stringify({provider:'novelai',token:'synthetic-test-value'})});
      assert.equal(token.status,403);
      assert.match(await token.text(),/review_only|Credential storage/);
      const client=new Client({name:'Codex isolated review',version:'1.0.0'});
      try{
        await client.connect(new StdioClientTransport({command:process.execPath,
          args:[path.join(root,'mcp/server.mjs'),'--actor','검수-02','--read-only'],env,cwd:tmp}));
        const tools=await listAllTools(client);
        assert(tools.some(x=>x.name==='status'));
        assert(!tools.some(x=>x.name==='generation_submit'));
        const status=async()=>{
          const response=await client.callTool({name:'status',arguments:{}});
          assert(!response.isError,response.content[0].text);
          return JSON.parse(response.content[0].text);
        };
        const a=await status(),b=await status();
        assert.equal(a.app_version,version);
        assert(a.mcp_instance&&a.mcp_instance===b.mcp_instance);
        t.diagnostic((desktop?'Electron':'Node')+' health OK; storage rejected; read-only tools '+tools.length+'; status x2');
      }finally{await client.close()}
    }finally{
      if(desktop)fs.writeFileSync(path.join(dir,'close-probe'),'');
      else if(proc.exitCode===null)proc.kill();
      if(!await Promise.race([exited,delay(4000,false,{ref:false})]))proc.kill();
      await exited;
      children.delete(proc);
    }
  }
});
