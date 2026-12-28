// Manual, local review updates. Only a verified copy of an app + server pair
// is published, via one same-directory rename. Never edit client registrations.
import {commands} from './update-commands.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {createHash, randomUUID} from 'node:crypto';

export const marker = 'chaessi-next-review/1';
export const legacyExe = 'Chaessi-Preset-v4.0.4-x64.exe';
const legacyHash = '3aa1d89b1a467971e850baaf096a7198040dd4b62bd3c2894e01444cc4be55c8';
const oldServer = '8b359745337c8b221c22d6fd0278564e629d33e3cc19f2908ab0f0fc0da38f7c';
const oldCatalog = 'd49f9e69858d6b422760ca4d13c90e79372fa660c862f863ba8181c9c4ca12c3';
const required = ['resources/app/mcp/server.mjs','resources/app/mcp/package.json',
  'resources/app/mcp/tools.json','resources/app/mcp/node_modules/@modelcontextprotocol/sdk/package.json'];
const controlFiles = ['Start.cmd','Update.cmd','Restore.cmd','mcp/server.mjs'];
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const valid = condition => { if (!condition) throw Error('INVALID_PACKAGE'); };
const idOK = id => typeof id === 'string' && /^[0-9a-f]{64}$/.test(id);
const activeFile = root => path.join(root,'current.json');
const entry = root => path.join(root,'mcp/server.mjs');
const backup = root => path.join(root,'mcp/server-404.backup');
export function directory(folder) {
  const full = path.resolve(folder);
  valid(full !== path.parse(full).root && fs.lstatSync(full).isDirectory());
  valid(path.relative(full,fs.realpathSync.native(full)) === '');
  return full;
}
function bytes(file) {
  valid(fs.lstatSync(file).isFile());
  return fs.readFileSync(file);
}
function sha(file) {
  valid(fs.lstatSync(file).isFile());
  if (fs.statSync(file).size<1048576) return digest(fs.readFileSync(file));
  const fd = fs.openSync(file,'r');
  try {
    const h=createHash('sha256'), block=Buffer.allocUnsafe(1024*1024);
    let n;
    while ((n=fs.readSync(fd,block)) > 0) h.update(block.subarray(0,n));
    return h.digest('hex');
  } finally { fs.closeSync(fd); }
}
function atomic(file,content) {
  const tmp = file + '.' + randomUUID() + '.tmp';
  fs.writeFileSync(tmp,content,{flag:'wx',flush:true});
  try { fs.renameSync(tmp,file); }
  catch (error) { fs.unlinkSync(tmp); throw error; }
}
function slot(root,id) {
  valid(idOK(id));
  return path.join(root,'releases',id.slice(0,16));
}
function inventory(dir,base='',files={}) {
  for (const name of fs.readdirSync(dir).sort()) {
    const rel = base ? base+'/'+name : name;
    if (rel === 'manifest.json') continue;
    valid(!/[\\:\x00-\x1f]/.test(name) && !/[ .]$/.test(name) && name !== '__proto__');
    const file = path.join(dir,name), stat=fs.lstatSync(file);
    if (stat.isDirectory()) inventory(file,rel,files);
    else {
      valid(stat.isFile() && !/(^|\/)(\.env($|\.)|\.git\/|\.npmrc$|secure-store\/|automation(-public)?-endpoint\.json$)|\.(log|sqlite|pfx|pem)$/i.test(rel));
      files[rel]=sha(file);
    }
  }
  return files;
}
export const isReviewVersion=version=>typeof version==='string' && /^0\.0\.0-next\.(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*))?$/.test(version);
export function seal(folder,{version,executable}) {
  directory(folder);
  valid(isReviewVersion(version) && /^[\w. -]+\.exe$/i.test(executable));
  const mcp=JSON.parse(bytes(path.join(folder,required[1])));
  const tools=JSON.parse(bytes(path.join(folder,required[2])));
  valid(mcp.name==='chaessi-preset-mcp' && typeof mcp.version==='string' && Array.isArray(tools) &&
    tools.some(t=>t.name==='status') && new Set(tools.map(t=>t.name)).size===tools.length);
  const files=inventory(folder);
  for(const key of [...required,executable]) valid(idOK(files[key]));
  const encoded = JSON.stringify({format:marker,version,mcp:mcp.version,executable,files});
  fs.writeFileSync(path.join(folder,'manifest.json'),encoded,{flag:'wx'});
  return digest(encoded);
}
export function verify(root,id) {
  directory(root);
  const dir=directory(slot(root,id));
  const buf=bytes(path.join(dir,'manifest.json'));
  valid(digest(buf)===id);
  const item=JSON.parse(buf);
  valid(item.format===marker && /^[\w. -]+\.exe$/i.test(item.executable));
  for(const key of [...required,item.executable]) valid(idOK(item.files[key]));
  valid(JSON.stringify(item.files)===JSON.stringify(inventory(dir)));
  return {...item,dir};
}
function legacyFiles(root,stored=false) {
  directory(path.join(root,'mcp'));
  if(!fs.existsSync(entry(root))) throw Error('REGISTRATION_PATH_MISSING');
  valid(sha(path.join(root,legacyExe))===legacyHash && sha(stored?backup(root):entry(root))===oldServer &&
    sha(path.join(root,'mcp/tools.json'))===oldCatalog);
}
function assertReview(root) {
  // A test archive must never adopt an ordinary installed folder.
  if (!fs.existsSync(path.join(root,'.review-only')) ||
      bytes(path.join(root,'.review-only')).toString()!==marker) throw Error('REVIEW_ONLY');
}
export function state(root) {
  directory(root);
  assertReview(root);
  const current=JSON.parse(bytes(activeFile(root)));
  valid(current.format===marker && idOK(current.active) &&
    (current.previous===null || current.previous==='legacy' || idOK(current.previous)));
  return current;
}
function publish(root,active,previous) {
  atomic(activeFile(root),JSON.stringify({format:marker,active,previous}));
}
export function initialize(root,id) {
  const launcher=bytes(new URL('./update-launcher.mjs',import.meta.url)), batch=commands();
  verify(root,id);
  fs.mkdirSync(path.join(root,'mcp'));
  fs.writeFileSync(entry(root),launcher,{flag:'wx'});
  for (const name of controlFiles.slice(0,3)) fs.writeFileSync(path.join(root,name),batch[name],{flag:'wx'});
  fs.writeFileSync(path.join(root,'.review-only'),marker,{flag:'wx'});
  publish(root,id,null);
}
// The live desktop keeps this lease until process exit. No waiting on a job,
// cancellation, stopping another process, or replay of an in-flight request.
export function lease(root) {
  directory(root);
  assertReview(root);
  const lock=path.join(root,'.desktop-lock');
  const stamp=JSON.stringify({pid:process.pid,nonce:randomUUID()});
  try { fs.writeFileSync(lock,stamp,{flag:'wx'}); }
  catch (error) {
    if(error.code!=='EEXIST') throw error;
    let owner;
    try { owner=JSON.parse(bytes(lock)); } catch { throw Error('CLOSE_APP_FIRST'); }
    if(!Number.isSafeInteger(owner.pid)||owner.pid<=0) throw Error('CLOSE_APP_FIRST');
    try { process.kill(owner.pid,0); throw Error('CLOSE_APP_FIRST'); }
    catch (probe) { if(probe.code!=='ESRCH') throw Error('CLOSE_APP_FIRST'); }
    // Serialize stale-lock recovery so a competing updater cannot erase a fresh lease.
    const recovery=lock+'.recovery';
    fs.writeFileSync(recovery,stamp,{flag:'wx'});
    try {
      if(bytes(lock).toString()!==JSON.stringify(owner)) throw Error('CLOSE_APP_FIRST');
      fs.unlinkSync(lock);
      fs.writeFileSync(lock,stamp,{flag:'wx'});
    } finally { fs.unlinkSync(recovery); }
  }
  return () => {
    if (fs.existsSync(lock) && bytes(lock).toString()===stamp) fs.unlinkSync(lock);
  };
}
function checkEntry(root) {
  for (const [name,code] of Object.entries(commands())) valid(bytes(path.join(root,name)).toString()===code);
  directory(path.join(root,'mcp'));
  if(!fs.existsSync(entry(root))) throw Error('REGISTRATION_PATH_MISSING');
  valid(bytes(entry(root)).equals(bytes(new URL('./update-launcher.mjs',import.meta.url))));
}
function copySlot(source,target,id) {
  const from=verify(source,id).dir;
  const releases=path.join(target,'releases');
  if(!fs.existsSync(releases)) fs.mkdirSync(releases);
  directory(releases);
  const to=slot(target,id);
  if (!fs.existsSync(to)) {
    const temp=fs.mkdtempSync(path.join(releases,'.incoming-'));
    fs.cpSync(from,temp,{recursive:true,errorOnExist:true,force:false,filter:f=>{
      valid(!fs.lstatSync(f).isSymbolicLink()); return true;
    }});
    fs.renameSync(temp,to);
  }
  verify(target,id);
}
function promoteLegacy(source,root,id) {
  legacyFiles(root);
  const original=bytes(entry(root));
  const created=[];
  try {
    for (const name of controlFiles.slice(0,3)) {
      const file=path.join(root,name);
      if(fs.existsSync(file)) valid(bytes(file).equals(bytes(path.join(source,name))));
      else { fs.copyFileSync(path.join(source,name),file,fs.constants.COPYFILE_EXCL); created.push(file); }
    }
    if(fs.existsSync(backup(root))) valid(sha(backup(root))===oldServer);
    else fs.writeFileSync(backup(root),original,{flag:'wx'});
    // No resource or registration is overwritten until the entire slot exists.
    atomic(entry(root),bytes(entry(source)));
    publish(root,id,'legacy');
  } catch(error) {
    if(!bytes(entry(root)).equals(original)) atomic(entry(root),original);
    for(const file of created) fs.unlinkSync(file);
    throw error;
  }
}
export function applyUpdate(source,root) {
  source=directory(source);root=directory(root);
  if([path.relative(root,source),path.relative(source,root)].some(rel=>!rel || (!path.isAbsolute(rel)&&!rel.startsWith('..'+path.sep)))) throw Error('OVERLAPPING_PATHS');
  const next=state(source);
  checkEntry(source);
  const release=lease(root);
  try {
    const installed=fs.existsSync(activeFile(root));
    const current=installed?state(root):null;
    if(installed) {
      checkEntry(root);
      if(current.active===next.active) { verify(root,current.active); return current; }
      verify(root,current.active);
    } else {
      if(fs.existsSync(path.join(root,'review-profile','automation-public-endpoint.json'))) throw Error('CLOSE_APP_FIRST');
      // Recover the only possible gap during the first 4.0.4 migration.
      if(fs.existsSync(backup(root)) && fs.existsSync(entry(root)) && sha(entry(root))!==oldServer) {
        legacyFiles(root,true);
        checkEntry(root);
        atomic(entry(root),bytes(backup(root)));
      }
      legacyFiles(root);
    }
    copySlot(source,root,next.active);
    if(installed) publish(root,next.active,current.active);
    else promoteLegacy(source,root,next.active);
    return state(root);
  } finally { release(); }
}
export function rollback(root) {
  root=directory(root);
  const release=lease(root);
  try {
    const current=state(root);
    checkEntry(root);
    if(!current.previous) throw Error('NO_PREVIOUS_VERSION');
    if(current.previous==='legacy') {
      legacyFiles(root,true);
      const launcher=bytes(entry(root));
      atomic(entry(root),bytes(backup(root)));
      try { fs.unlinkSync(activeFile(root)); }
      catch(error) { atomic(entry(root),launcher);throw error; }
      for(const name of controlFiles.slice(0,3)) fs.unlinkSync(path.join(root,name));
      return {active:'legacy'};
    }
    verify(root,current.previous);
    publish(root,current.previous,current.active);
    return state(root);
  } finally { release(); }
}
