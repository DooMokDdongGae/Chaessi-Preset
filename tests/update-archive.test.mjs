// Exercise ZIP assembly independently of electron-builder. The launcher here
// is deliberately non-executable. The official build gets a separate smoke test.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {assembleReview} from '../scripts/package-next.mjs';
import {guardReviewBuild} from '../scripts/package-review-guards.cjs';
import {state,verify} from '../electron/update-store.mjs';

test('staged review ZIP verifies every file, runtime notices, schema and launch guards',
  {skip:!process.env.PRESET_REVIEW_PACKAGE||process.platform!=='win32',timeout:420000},async t=>{
  const src=path.resolve(import.meta.dirname,'..');
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'zip-'));
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true,maxRetries:8}));
  const dist=path.join(tmp,'d'),app=path.join(dist,'win-unpacked/resources/app'),out=path.join(tmp,'out');
  for(const name of ['package.json','electron','server.mjs','mcp','src/state/build-version.js','LICENSE','THIRD_PARTY_NOTICES.md']){
    fs.cpSync(path.join(src,name),path.join(app,name),{recursive:true,filter:file=>path.basename(file)!=='node_modules'});
  }
  const {version}=JSON.parse(fs.readFileSync(path.join(app,'package.json')));
  const exe='Chaessi-Preset-v'+version+'-x64.exe';
  fs.writeFileSync(path.join(dist,exe),'Not executable: ZIP unit test');
  await assert.rejects(assembleReview(dist,out),/guard/);
  guardReviewBuild(app);
  const result=await assembleReview(dist,out);
  assert.equal(result.signed,false);
  assert(fs.statSync(path.join(out,result.filename)).size>1024);
  const root=path.join(out,'stage');
  const {dir,files}=verify(root,state(root).active);
  assert.equal(state(root).active,result.id);
  assert(files[exe]);
  const mcp=path.join(dir,'resources/app/mcp');
  assert(fs.readFileSync(path.join(mcp,'LICENSES.txt'),'utf8').includes('@modelcontextprotocol/sdk'));
  const direct=spawnSync(process.execPath,[path.join(mcp,'server.mjs'),'--actor','inspection'],
    {cwd:tmp,encoding:'utf8',windowsHide:true,env:{TMP:tmp,TEMP:tmp,APPDATA:tmp,USERPROFILE:tmp},timeout:15000});
  assert.notEqual(direct.status,0);
  assert.match(direct.stderr,/Use the review folder/);
  await assert.rejects(assembleReview(dist,out),/new folder/);
  t.diagnostic(Object.keys(files).length+' verified slot files; '+result.server.packages+' runtime packages');
});
