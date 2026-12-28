import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {EventEmitter} from 'node:events';
import {guardReviewBuild,adapterGuard,serverGuard} from '../scripts/package-review-guards.cjs';
import {reviewBootstrap,reviewDialog} from '../electron/update-review.mjs';
import {applyUpdate,rollback,state,lease,verify,seal,initialize} from '../electron/update-store.mjs';

const executable='Fixture App.exe';
// These slots exercise review-only isolation independently of the release version.
const version='0.0.0-next.20261228.2';
const folder=t=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'검수 폴더 & '));
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5}));
  return tmp;
};
function setup(tmp,name){
  const root=path.join(tmp,name),slot=path.join(root,'releases','new');
  const mcp=path.join(slot,'resources/app/mcp'),sdk=path.join(mcp,'node_modules/@modelcontextprotocol/sdk');
  fs.mkdirSync(sdk,{recursive:true});
  fs.writeFileSync(path.join(slot,executable),name);
  fs.writeFileSync(path.join(mcp,'server.mjs'),'// '+name);
  fs.writeFileSync(path.join(mcp,'package.json'),JSON.stringify({name:'chaessi-preset-mcp',version}));
  fs.writeFileSync(path.join(mcp,'tools.json'),'[{"name":"status"}]');
  fs.writeFileSync(path.join(sdk,'package.json'),'{}');
  const id=seal(slot,{version,executable});
  const dir=path.join(root,'releases',id.slice(0,16));
  fs.renameSync(slot,dir);
  initialize(root,id);
  return {root,id,dir};
}
test('atomic activation, idempotence, concurrent lock, corrupt payload, rollback',t=>{
  const tmp=folder(t),old=setup(tmp,'old'),next=setup(tmp,'next');
  const original=state(old.root);
  assert.throws(()=>rollback(old.root),/NO_PREVIOUS/);
  assert.throws(()=>applyUpdate(old.root,old.root),/OVERLAPPING/);
  assert.throws(()=>applyUpdate(next.root,tmp),/OVERLAPPING/);
  const release=lease(old.root);
  assert.throws(()=>applyUpdate(next.root,old.root),/CLOSE_APP_FIRST/);
  release();
  const bin=path.join(next.dir,executable);
  fs.appendFileSync(bin,'corrupt');
  assert.throws(()=>applyUpdate(next.root,old.root),/INVALID_PACKAGE/);
  assert.deepEqual(state(old.root),original);
  fs.writeFileSync(bin,'next');
  const active=applyUpdate(next.root,old.root);
  assert.equal(active.active,next.id);
  assert.equal(active.previous,old.id);
  assert.deepEqual(applyUpdate(next.root,old.root),active);
  const damaged=path.join(verify(old.root,next.id).dir,'resources/app/mcp/server.mjs');
  fs.appendFileSync(damaged,'damaged');
  assert.throws(()=>verify(old.root,next.id),/INVALID_PACKAGE/);
  assert.equal(rollback(old.root).active,old.id);
  assert.throws(()=>rollback(old.root),/INVALID_PACKAGE/);
  assert.equal(state(old.root).active,old.id);
  fs.unlinkSync(path.join(old.root,'mcp/server.mjs'));
  assert.throws(()=>applyUpdate(next.root,old.root),/REGISTRATION_PATH_MISSING/);
});
test('invalid pointer, modified control files and a missing review marker fail closed',t=>{
  const tmp=folder(t),old=setup(tmp,'old'),next=setup(tmp,'next');
  fs.appendFileSync(path.join(next.root,'Start.cmd'),'echo changed');
  assert.throws(()=>applyUpdate(next.root,old.root),/INVALID_PACKAGE/);
  fs.copyFileSync(path.join(old.root,'Start.cmd'),path.join(next.root,'Start.cmd'));
  fs.unlinkSync(path.join(old.root,'.review-only'));
  assert.throws(()=>applyUpdate(next.root,old.root),/REVIEW_ONLY/);
  fs.writeFileSync(path.join(next.root,'current.json'),JSON.stringify({...state(next.root),active:'../bad'}));
  assert.throws(()=>state(next.root),/INVALID_PACKAGE/);
});
test('only an explicit user confirmation can update or restore a chosen folder',async t=>{
  const tmp=folder(t),old=setup(tmp,'old'),next=setup(tmp,'next');
  let yes=false,quit=0;
  const app={getLocale:()=>'ko-KR',quit:()=>quit++};
  const dialog={showOpenDialog:async()=>({filePaths:[old.root]}),showMessageBox:async options=>{
    assert.notEqual(options.type,'error');
    if(options.buttons){
      assert.equal(options.defaultId,0);assert.equal(options.cancelId,0);
      assert.equal(options.detail,old.root);
      return {response:Number(yes)};
    }
  }};
  const run=action=>reviewDialog({app,dialog},{root:next.root,action});
  await run('--review-update');
  assert.equal(state(old.root).active,old.id);
  yes=true;
  await run('--review-update');
  assert.equal(state(old.root).active,next.id);
  await run('--review-restore');
  assert.equal(state(old.root).active,old.id);
  assert.equal(quit,3);
});
test('portable and direct desktop launches force isolated paths; inactive app is refused',t=>{
  const tmp=folder(t),old=setup(tmp,'old'),next=setup(tmp,'next');
  const paths={};
  const app=Object.assign(new EventEmitter(),{isPackaged:true,getPath(){throw Error('No default AppData')},
    setPath(key,value){paths[key]=value},setAppLogsPath(value){paths.logs=value}});
  const saved=process.env;
  process.env={PORTABLE_EXECUTABLE_FILE:path.join(old.dir,executable),NAI_ACCESS_TOKEN:'test',
    CHAESSI_PRIVATE_TEST_PROFILE:tmp};
  try{
    const bootstrap=reviewBootstrap(app,path.join(old.dir,'resources/app/mcp'));
    assert.equal(process.env.CHAESSI_PRIVATE_TEST_PROFILE,path.join(old.root,'review-profile'));
    assert.equal(process.env.CHAESSI_MCP_ENTRY,path.join(old.root,'mcp/server.mjs'));
    assert.equal(process.env.CHAESSI_NEXT_REVIEW,'1');
    assert.equal(process.env.NAI_ACCESS_TOKEN,undefined);
    assert.equal(process.env.TEMP,path.join(old.root,'review-home/USERPROFILE/AppData/Local/Temp'));
    assert.equal(paths.appData,path.join(process.env.USERPROFILE,'AppData/Roaming'));
    assert.equal(paths.userData,process.env.CHAESSI_PRIVATE_TEST_PROFILE);
    assert.equal(paths.logs,path.join(paths.userData,'logs'));
    for(const dir of Object.values(paths))assert(fs.statSync(dir).isDirectory());
    bootstrap.acquire();
    assert.throws(()=>applyUpdate(next.root,old.root),/CLOSE_APP_FIRST/);
    app.emit('quit');
    applyUpdate(next.root,old.root);
    assert.throws(()=>bootstrap.acquire(),/Inactive version/);
    process.env.PORTABLE_EXECUTABLE_FILE=path.join(tmp,'standalone.exe');
    reviewBootstrap(app,path.join(old.dir,'resources/app/mcp'));
    assert.equal(process.env.CHAESSI_PRIVATE_TEST_PROFILE,path.join(tmp,'.next-review/profile'));
  }finally{process.env=saved}
});
test('Windows launch commands verify the pair and pass only fixed switches without Node',
  {skip:process.platform!=='win32'},t=>{
  const tmp=folder(t),old=setup(tmp,'작업 !');
  for(const [name,option] of [['Start',''],['Update','--review-update'],['Restore','--review-restore']]){
    const batch=fs.readFileSync(path.join(old.root,name+'.cmd'),'utf8');
    const command=batch.match(/-Command "([^"]+)"/)[1];
    // Substitute a local recorder for the final process creation, never run the EXE.
    const probe="function Start-Process($FilePath,$WorkingDirectory,$ArgumentList){if($FilePath -ne $env:EXPECTED_EXE){throw 'path'};Write-Output ('OK'+$ArgumentList)};";
    const ps=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
    const result=spawnSync(ps,['-NoProfile','-NonInteractive','-Command',probe+command],
      {env:{...process.env,PATH:process.env.SystemRoot+'\\System32',CHAESSI_REVIEW_BASE:old.root+path.sep,
      EXPECTED_EXE:path.join(old.dir,executable)},cwd:tmp,encoding:'utf8',windowsHide:true});
    assert.equal(result.status,0,result.stderr);
    assert.equal(result.stdout.trim(),'OK'+option);
  }
});
test('review-only packaging prevents direct MCP fallback, saving credentials and external fetch',t=>{
  const tmp=folder(t),app=path.join(tmp,'app');
  fs.mkdirSync(path.join(app,'electron'),{recursive:true});
  fs.mkdirSync(path.join(app,'mcp'));
  fs.writeFileSync(path.join(app,'package.json'),JSON.stringify({version}));
  fs.copyFileSync(new URL('../server.mjs',import.meta.url),path.join(app,'server.mjs'));
  fs.copyFileSync(new URL('../mcp/server.mjs',import.meta.url),path.join(app,'mcp/server.mjs'));
  const network=path.join(app,'electron/update-network.mjs');
  fs.copyFileSync(new URL('../electron/update-network.mjs',import.meta.url),network);
  guardReviewBuild(app);
  const data=fs.readFileSync(path.join(app,'server.mjs'),'utf8');
  assert(data.startsWith(serverGuard)&&data.includes('Credential storage is disabled'));
  assert(fs.readFileSync(path.join(app,'mcp/server.mjs'),'utf8').startsWith(adapterGuard));
  const code="import assert from 'node:assert/strict';globalThis.fetch=async(x,init)=>init.redirect;await import("+
    JSON.stringify(pathToFileURL(network).href)+");await assert.rejects(fetch('https://example.invalid'),/disabled/);"+
    "assert.equal(await fetch('http://127.0.0.1:12345'),'error');assert.equal(process.env.NAI_ACCESS_TOKEN,undefined);";
  const result=spawnSync(process.execPath,['--input-type=module','-e',code],{cwd:tmp,windowsHide:true,encoding:'utf8',
    env:{TEMP:tmp,TMP:tmp,HOME:tmp,APPDATA:tmp,LOCALAPPDATA:tmp,NAI_ACCESS_TOKEN:'test',
      CHAESSI_PRIVATE_TEST_PROFILE:tmp,CHAESSI_USER_DATA_DIR:tmp,CHAESSI_NEXT_REVIEW:'1'}});
  assert.equal(result.status,0,result.stderr);
});
