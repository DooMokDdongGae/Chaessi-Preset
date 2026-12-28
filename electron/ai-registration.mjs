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

// A Store build can keep the Codex package identity. Require the publisher
// family, a healthy Store installation and the actual ChatGPT application.
// Older desktop packages and the per-user installer remain supported.
const desktopProbe = String.raw`
$ErrorActionPreference = 'Stop'
$legacy = Get-AppxPackage -Name 'OpenAI.ChatGPT*' | Where-Object { $_.InstallLocation } | Select-Object -First 1
if ($legacy) { return 'Desktop' }
foreach ($pkg in (Get-AppxPackage -Name 'OpenAI.Codex')) {
  if ($pkg.PackageFamilyName -cne 'OpenAI.Codex_2p2nqsd0c76g0' -or
      $pkg.SignatureKind -ne 'Store' -or $pkg.Status -ne 'Ok' -or
      $pkg.IsDevelopmentMode -ne $false -or !$pkg.InstallLocation) { continue }
  $manifest = Get-AppxPackageManifest -Package $pkg.PackageFullName
  foreach ($app in $manifest.Package.Applications.Application) {
    if ($app.Id -ceq 'App' -and ([string]$app.Executable).Replace('\','/') -eq 'app/ChatGPT.exe' -and
        (Test-Path -LiteralPath (Join-Path $pkg.InstallLocation 'app\ChatGPT.exe') -PathType Leaf)) {
      return 'Desktop'
    }
  }
}
`;

export async function hasChatGPTDesktop(env=process.env,invoke=command) {
  const shell = path.join(env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
  const found = await invoke(shell,['-NoProfile','-NonInteractive','-Command',desktopProbe],env,env.SystemRoot).catch(()=>'');
  if (found==='Desktop') return true;
  return !!env.LOCALAPPDATA && exists(path.join(env.LOCALAPPDATA,'Programs','ChatGPT','ChatGPT.exe'));
}

// Locate only the CLI inside the current user's signed Store package.
// This is used for explicit changes, never for reading a local registration.
const storeCliProbe = String.raw`
$ErrorActionPreference = 'Stop'
foreach ($pkg in (Get-AppxPackage -Name 'OpenAI.Codex')) {
  if ($pkg.PackageFamilyName -cne 'OpenAI.Codex_2p2nqsd0c76g0' -or
      $pkg.SignatureKind -ne 'Store' -or $pkg.Status -ne 'Ok' -or
      $pkg.IsDevelopmentMode -ne $false -or !$pkg.InstallLocation) { continue }
  $file = Join-Path $pkg.InstallLocation 'app\resources\codex.exe'
  if (Test-Path -LiteralPath $file -PathType Leaf) { return $file }
}
`;
async function storeCli(env,invoke) {
  const shell=path.join(env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
  const file=await invoke(shell,['-NoProfile','-NonInteractive','-Command',storeCliProbe],env,env.SystemRoot).catch(()=>'');
  if (!path.isAbsolute(file) || !/\\OpenAI\.Codex_[^\\]+_2p2nqsd0c76g0\\app\\resources\\codex\.exe$/i.test(file) ||
      !await exists(file))stop('cli');
  return file;
}

// Never run a client command from the working project or interpolate shell text.
export async function discover({isolated,packaged,env=process.env,invoke=command}) {
  if (isolated || !packaged || env.CHAESSI_NEXT_REVIEW==='1' || env.CHAESSI_PRIVATE_TEST_PROFILE) stop('review');
  if (process.platform!=='win32' || env.SSH_CONNECTION || env.SSH_CLIENT || !env.USERPROFILE) stop('desktop');
  const home = env.CODEX_HOME || path.join(env.USERPROFILE,'.codex');
  // Portable unpacks Electron to a temporary directory. Only the outer
  // executable identifies the stable, user-selected installation directory.
  const outer = startupExecutable({platform:process.platform,packaged,env});
  if (!path.isAbsolute(home)) stop('entry');
  const entry = outer && path.join(path.dirname(outer),'mcp','server.mjs');
  let cli=await findExe(env,'codex.exe').catch(()=>null);
  // An absolute Node command in an existing registration need not be on PATH.
  const runtime=async()=>{
    const node=await findExe(env,'node.exe');
    const version=await invoke(node,['--version'],env,env.SystemRoot).catch(()=>'');
    if (!/^v\d+\./.test(version) || Number(version.slice(1).split('.')[0])<22) stop('runtime');
    return node;
  };
  const prepareAdd=async()=>{
    if (!entry || !await exists(entry)) stop('entry');
    if (!await hasChatGPTDesktop(env,invoke)) stop('desktop');
    return runtime();
  };
  return registration({home,entry,runtime,prepareAdd,local:!cli,
    invoke:async(args,folder)=>{
      cli??=await storeCli(env,invoke);
      return invoke(cli,['mcp',...args],{...env,CODEX_HOME:folder},env.SystemRoot);
    }});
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

// Read-only fallback when Explorer's PATH does not include the CLI. Parse
// only simple stdio registration fields. Never execute a command from TOML,
// infer ownership from this view, or use it to stage a change.
function localRows(text) {
  if (!text) return [];
  const rows=[];
  const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/);
  const quoted= /^(?:'([^']*)'|"(?:[^"\\]|\\.)*")/;
  const take=value=>{
    const m=quoted.exec(value);
    if(!m)stop('conflict');
    let parsed;
    try { parsed=m[1]??JSON.parse(m[0]); } catch { stop('conflict'); }
    return [parsed,value.slice(m[0].length).trimStart()];
  };
  let row,multi;
  for(let i=0;i<lines.length;i++){
    const line=lines[i].trim();
    if(multi){if(line.includes(multi))multi=null;continue;}
    if(!line || line.startsWith('#'))continue;
    const marker=line.match(/=\s*("""|''')/);
    if(marker){
      if(row)stop('conflict');
      if(line.split(marker[1]).length===2)multi=marker[1];
      continue;
    }
    if(line.startsWith('[')){
      const match=/^\[\s*mcp_servers\s*\.\s*(?:([A-Za-z0-9_-]+)|"([^"]+)"|'([^']+)')\s*\]\s*(?:#.*)?$/.exec(line);
      row=match?{name:match[1]??match[2]??match[3]}:null;
      if(row)rows.push(row);
      continue;
    }
    if(!row)continue;
    const pair=/^(command|args|enabled)\s*=\s*(.*)$/.exec(line);
    if(!pair)continue;
    const key=pair[1];
    if(Object.hasOwn(row,key))stop('conflict');
    let rest=pair[2];
    if(key==='enabled'){
      if(!/^(true|false)\s*(?:#.*)?$/.test(rest))stop('conflict');
      row.enabled=rest.startsWith('true');
      continue;
    }
    if(key==='command'){
      [row.command,rest]=take(rest);
    }else{
      if(!rest.startsWith('['))stop('conflict');
      rest=rest.slice(1).trimStart();
      row.args=[];
      let comma=false;
      while(!rest.startsWith(']')){
        if(!rest || rest.startsWith('#')){
          if(++i>=lines.length)stop('conflict');
          rest=lines[i].trim();
          continue;
        }
        if(comma){
          if(!rest.startsWith(','))stop('conflict');
          rest=rest.slice(1).trimStart();
          comma=false;
          continue;
        }
        const [value,next]=take(rest);
        row.args.push(value);
        rest=next;
        comma=true;
      }
      rest=rest.slice(1).trimStart();
    }
    if(rest && !rest.startsWith('#'))stop('conflict');
  }
  if(multi)stop('conflict');
  return rows;
}

export function registration({home,node,entry,invoke,runtime,prepareAdd,local=false}) {
  const file = path.join(home,'config.toml');
  // Installed Work setups can still point to this forwarder. It has no
  // package.json of its own. New registrations always use the root entry.
  const previousEntry = entry && path.resolve(path.dirname(entry),'../resources/app/mcp/server.mjs');
  async function list(folder) {
    let rows;
    try { rows=JSON.parse(await invoke(['list','--json'],folder)); }
    catch (e) { if(e.reason)throw e; stop('cli'); }
    if (!Array.isArray(rows) || rows.some(r=>!r || typeof r.name!=='string')) stop('cli');
    return rows;
  }
  async function inspect(rows) {
    const found = [];
    for (const r of rows) {
      const t = r.transport ?? r;
      const [script,flag,actor,...tail] = Array.isArray(t.args)?t.args:[];
      const candidate = typeof script==='string' && /[\\/]mcp[\\/]server\.mjs$/i.test(script);
      let matches = candidate && path.isAbsolute(script) && entry && (same(script,entry) || same(script,previousEntry));
      if (r.name===name && candidate && path.isAbsolute(script) && !await exists(script)) stop('entry');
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
      if (path.isAbsolute(t.command)) {
        if (!await exists(t.command)) stop('runtime');
      } else {
        if (!/^node(?:\.exe)?$/i.test(t.command)) stop('runtime');
        if (runtime) await runtime();
      }
      found.push({actor,name:r.name,fingerprint:fingerprint(r),script,command:t.command,readOnly:flags.readOnly});
    }
    if (found.length>1) stop('conflict');
    return found[0];
  }
  async function current() {
    if(!local){
      try { if(!(await stat(home)).isDirectory())stop('entry'); }
      catch(error){ if(error.code==='ENOENT')return undefined;throw error; }
      return inspect(await list(home));
    }
    const found=await inspect(localRows(await config(file)));
    return found && {...found,readOnlySnapshot:true};
  }
  // Official CLI writes only to a private staging directory. Apply the verified
  // merge once, with a same-directory backup and compare-before-rollback.
  async function change(action,record,commit) {
    if(action==='add')await mkdir(home,{recursive:true});
    const before = await config(file);
    const initial = await list(home);
    const existing = await inspect(initial);
    if (action==='add' ? existing : !existing || existing.name!==name ||
        existing.fingerprint!==record.fingerprint || !record.owned) stop('conflict');
    const executable = action==='add' && prepareAdd ? await prepareAdd() : node;
    const stage = await mkdtemp(path.join(home,'.preset-stage-'));
    try {
      const staged = path.join(stage,'config.toml');
      if (before!==null) await writeFile(staged,before,{mode:0o600,flag:'wx'});
      const args = action==='add' ? ['add',name,'--',executable,entry,'--actor',record.actor,...(record.access.readOnly?['--read-only']:[])] : ['remove',name];
      await invoke(args,stage);
      const after = await config(staged);
      const rows = await list(stage);
      const result = await inspect(rows);
      const others = rows=>fingerprint(rows.filter(r=>r.name!==name).sort((a,b)=>a.name.localeCompare(b.name)));
      if (after===null || before===after || others(rows)!==others(initial) ||
          (action==='add' ? result?.actor!==record.actor || result.name!==name || result.readOnly!==record.access.readOnly ||
            !same(result.command,executable) || !same(result.script,entry) : result)) stop('conflict');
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
