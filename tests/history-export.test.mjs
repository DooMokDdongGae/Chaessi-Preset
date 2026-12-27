import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, symlink } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { exportHistory, attachHistoryExport } from '../electron/history-export.mjs';
import { syntheticProviderPng } from './png-preservation-fixture.mjs';

async function fixture(t) {
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'chaessi-export-'));
  t.after(() => rm(tmp, { recursive: true, force: true }));
  const profile = path.join(tmp, 'profile');
  const folder = path.join(profile, 'data', 'generations', '2026-12-18');
  const target = path.join(tmp, 'export');
  await mkdir(folder, {recursive: true});
  await mkdir(target);
  const bytes = syntheticProviderPng();
  async function record(id, override) {
    await writeFile(path.join(folder, id+'.json'), JSON.stringify({ generation_id:id,
      output:{image_filename:override || 'data/generations/2026-12-18/'+id+'.png'} }));
    await writeFile(path.join(folder, id+'.png'), bytes);
  }
  return {profile, folder, target, bytes, record};
}

test('raw PNG, metadata, collision, partial failure and selection isolation', async t => {
  const {profile, folder, target, bytes, record} = await fixture(t);
  for (const id of ['one','two','keep','missing']) await record(id);
  await record('outside', '../outside.png');
  await rm(path.join(folder, 'missing.png'));
  await writeFile(path.join(target, 'one.png'), 'original');
  const before = await readdir(folder);
  assert.deepEqual(await exportHistory(profile,target,['one','missing','two','one','outside','../escape']),{saved:2,failed:3});
  assert.deepEqual((await readdir(target)).sort(),['one (1).png','one.png','two.png']);
  assert.equal(await readFile(path.join(target,'one.png'),'utf8'),'original');
  for (const file of ['one (1).png','two.png']) assert.deepEqual(await readFile(path.join(target,file)),bytes);
  assert.deepEqual(await readdir(folder),before);
  assert.deepEqual(await readFile(path.join(folder,'one.png')),bytes);
  await assert.rejects(exportHistory(profile, folder,['one']), /PROFILE_DESTINATION/);
  const link = path.join(target,'linked');
  await symlink(folder,link,process.platform==='win32'?'junction':'dir');
  await assert.rejects(exportHistory(profile, link,['one']), /PROFILE_DESTINATION/);
});

test('one picker per batch, cancellation, busy exclusion and main frame only', async t => {
  const {profile,target,record} = await fixture(t);
  await record('a'); await record('b');
  let handle, resolve, calls=0;
  const mainFrame = {url:'http://127.0.0.1:5555/'};
  const window = {webContents:{mainFrame,ipc:{handle(_name,fn){ handle=fn; }}}};
  attachHistoryExport(window,mainFrame.url.slice(0,-1),profile,{
    showOpenDialog(){ calls++; return new Promise(r=>{resolve=r;}); }
  });
  const sender={senderFrame:mainFrame};
  assert.deepEqual(await handle({senderFrame:{...mainFrame}},['a']),{error:true});
  assert.deepEqual(await handle(sender,['../a']),{error:true});
  const waiting=handle(sender,['a','b']);
  assert.deepEqual(await handle(sender,['a']),{error:true});
  resolve({canceled:true});assert.deepEqual(await waiting,{canceled:true});
  assert.deepEqual(await readdir(target),[]);
  const saving=handle(sender,['a','b']);
  resolve({canceled:false,filePaths:[target]});
  assert.deepEqual(await saving,{saved:2,failed:0});assert.equal(calls,2);
});
