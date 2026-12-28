import path from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {randomUUID,createHash} from 'node:crypto';
import {readFile,writeFile,mkdir,mkdtemp,rename,rm,stat,lstat} from 'node:fs/promises';
import {isActor} from '../mcp/actor.mjs';
import {registrationFlags} from '../mcp/connection.mjs';
import {startupExecutable} from './desktop-settings.mjs';

const run = promisify(execFile);
const name = 'chaessi-preset';
export function stop(code) { throw Object.assign(Error(code),{reason:code}); }
const same = (a,b) => path.resolve(a).toLowerCase()===path.resolve(b).toLowerCase();
const exists = file => stat(file).then(s=>s.isFile(),()=>false);
const fingerprint = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
async function command(exe,args,env,cwd) {
  const {stdout} = await run(exe,args,{cwd,env,windowsHide:true,timeout:12000,maxBuffer:4*1024*1024});
  return stdout.trim();
}
async function findExe(env,exe) {
  for (const directory of (env.PATH||env.Path||'').split(path.delimiter)) {
    if (!path.isAbsolute(directory)) continue;
    const file = path.join(directory,exe);
    if (await exists(file)) return file;
    if (exe==='codex.exe') {
      const platform = 'win32-'+process.arch;
      const triple = (process.arch==='arm64'?'aarch64':'x86_64')+'-pc-windows-msvc';
      const base = path.join(directory,'node_modules','@openai','codex');
      for (const root of [base,path.join(base,'node_modules','@openai','codex-'+platform)]) {
        const native = path.join(root,'vendor',triple,'codex',exe);
        if (await exists(native)) return native;
      }
    }
  }
  stop(exe==='node.exe'?'runtime':'cli');
}

// Never run a client command from the working project or interpolate shell text.
export async function discover({isolated,packaged,env=process.env,invoke=command}) {
  if (isolated || !packaged || env.CHAESSI_NEXT_REVIEW==='1' || env.CHAESSI_PRIVATE_TEST_PROFILE) stop('review');
  if (process.platform!=='win32' || env.SSH_CONNECTION || env.SSH_CLIENT || !env.USERPROFILE) stop('desktop');
  const home = env.CODEX_HOME || path.join(env.USERPROFILE,'.codex');
  // Portable unpacks Electron to a temporary directory. Only the outer
  // executable identifies the stable, user-selected installation directory.
  const outer = startupExecutable({platform:process.platform,packaged,env});
  if (!outer || !path.isAbsolute(home)) stop('entry');
  const entry = path.join(path.dirname(outer),'mcp','server.mjs');
  if (!await exists(entry)) stop('entry');
  const shell = path.join(env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
  const installed = await invoke(shell,['-NoProfile','-NonInteractive','-Command',
    "Get-AppxPackage -Name 'OpenAI.ChatGPT*' | Select-Object -First 1 -ExpandProperty InstallLocation"],env,env.SystemRoot).catch(()=>'');
  if (!installed && !await exists(path.join(env.LOCALAPPDATA,'Programs','ChatGPT','ChatGPT.exe'))) stop('desktop');
  const node = await findExe(env,'node.exe');
  const cli = await findExe(env,'codex.exe');
  const version = await invoke(node,['--version'],env,env.SystemRoot);
  if (!/^v\d+\./.test(version) || Number(version.slice(1).split('.')[0])<22) stop('runtime');
  return registration({home,entry,node,invoke:(args,folder)=>invoke(cli,['mcp',...args],{...env,CODEX_HOME:folder},env.SystemRoot)});
}

async function config(file) {
  try {
    const s = await lstat(file);
    if (!s.isFile() || s.isSymbolicLink() || s.nlink!==1) stop('conflict');
    return await readFile(file,'utf8');
  } catch (e) { if (e.code==='ENOENT') return null; throw e; }
}
async function replace(file,before,after) {
  const tmp = file+'.'+randomUUID()+'.tmp';
  try {
    if (after!==null) await writeFile(tmp,after,{flag:'wx',mode:0o600});
    if (await config(file)!==before) stop('conflict');
    if (after!==null) await rename(tmp,file);
    else await rm(file);
  } finally { await rm(tmp,{force:true}); }
}

export function registration({home,node,entry,invoke}) {
  const file = path.join(home,'config.toml');
  // Installed Work setups can still point to this forwarder. It has no
  // package.json of its own. New registrations always use the root entry.
  const previousEntry = path.resolve(path.dirname(entry),'../resources/app/mcp/server.mjs');
  async function list(folder) {
    const rows = JSON.parse(await invoke(['list','--json'],folder));
    if (!Array.isArray(rows) || rows.some(r=>!r || typeof r.name!=='string')) stop('cli');
    return rows;
  }
  async function inspect(rows) {
    const found = [];
    for (const r of rows) {
      const t = r.transport ?? r;
      const [script,flag,actor,...tail] = Array.isArray(t.args)?t.args:[];
      const candidate = typeof script==='string' && /[\\/]mcp[\\/]server\.mjs$/i.test(script);
      let matches = candidate && path.isAbsolute(script) && (same(script,entry) || same(script,previousEntry));
      if (candidate && path.isAbsolute(script) && !matches) {
        const pkg = await readFile(path.join(path.dirname(script),'package.json'),'utf8').then(JSON.parse,()=>null);
        matches = pkg?.name==='chaessi-preset-mcp';
      }
      if (!matches && r.name!==name) continue;
      if (!matches || !/^node(?:\.exe)?$/i.test(path.basename(t.command||'')) ||
          flag!=='--actor' || !isActor(actor)) stop('conflict');
      let flags;
      try { flags=registrationFlags(tail); } catch { stop('conflict'); }
      if (r.enabled===false) stop('disabled');
      if (!await exists(script)) stop('entry');
      if (path.isAbsolute(t.command) && !await exists(t.command)) stop('runtime');
      found.push({actor,name:r.name,fingerprint:fingerprint(r),script,command:t.command,readOnly:flags.readOnly});
    }
    if (found.length>1) stop('conflict');
    return found[0];
  }
  async function current() { return inspect(await list(home)); }
  // Official CLI writes only to a private staging directory. Apply the verified
  // merge once, with a same-directory backup and compare-before-rollback.
  async function change(action,record,commit) {
    await mkdir(home,{recursive:true});
    const before = await config(file);
    const initial = await list(home);
    const existing = await inspect(initial);
    if (action==='add' ? existing : !existing || existing.name!==name ||
        existing.fingerprint!==record.fingerprint || !record.owned) stop('conflict');
    const stage = await mkdtemp(path.join(home,'.preset-stage-'));
    try {
      const staged = path.join(stage,'config.toml');
      if (before!==null) await writeFile(staged,before,{mode:0o600,flag:'wx'});
      const args = action==='add' ? ['add',name,'--',node,entry,'--actor',record.actor,...(record.access.readOnly?['--read-only']:[])] : ['remove',name];
      await invoke(args,stage);
      const after = await config(staged);
      const rows = await list(stage);
      const result = await inspect(rows);
      const others = rows=>fingerprint(rows.filter(r=>r.name!==name).sort((a,b)=>a.name.localeCompare(b.name)));
      if (after===null || before===after || others(rows)!==others(initial) ||
          (action==='add' ? result?.actor!==record.actor || result.name!==name || result.readOnly!==record.access.readOnly ||
            !same(result.command,node) || !same(result.script,entry) : result)) stop('conflict');
      if (before!==null) await writeFile(file+'.preset-'+randomUUID()+'.bak',before,{flag:'wx',mode:0o600});
      await replace(file,before,after);
      try {
        if (fingerprint(await list(home))!==fingerprint(rows)) stop('conflict');
        await commit(result);
      } catch (error) {
        await replace(file,after,before).catch(()=>stop('restore'));
        throw error;
      }
    } finally { await rm(stage,{recursive:true,force:true}).catch(()=>{}); }
  }
  return {current,change};
}
