import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm,mkdir,readdir,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {registration,discover,hasChatGPTDesktop} from '../electron/ai-registration.mjs';
import {createConnections} from '../electron/ai-connect.mjs';
import {labels,requestText} from '../src/ui/ai-connect-text.js';
import {randomUUID} from 'node:crypto';
import {readConnections,dispatchConnection,evidence,digest} from '../mcp/connection.mjs';

async function setup(t,options={}) {
  const profile=await mkdtemp(path.join(tmpdir(),'ai profile '));
  t.after(()=>rm(profile,{force:true,recursive:true,maxRetries:3}));
  const home=path.join(profile,'client');
  const entry=path.join(profile,'fixed path','mcp','server.mjs');
  const installed=options.legacy?path.join(profile,'fixed path','resources/app/mcp/server.mjs'):entry;
  await mkdir(home);
  await mkdir(path.dirname(entry),{recursive:true});
  await writeFile(entry,'');
  if(options.legacy){
    await mkdir(path.dirname(installed),{recursive:true});
    await writeFile(installed,"import '../../../mcp/server.mjs';");
  }
  const file=path.join(home,'config.toml');
  const rows=[{name:'unchanged',transport:{command:'unrelated'}}];
  if(options.shared)rows.push({name:'existing',transport:{command:process.execPath,args:[installed,'--actor','oldName',...(options.flags??['--read-only'])]}});
  if(options.conflict)rows.push({name:'chaessi-preset',transport:{command:'other'}});
  const original=JSON.stringify(rows);
  await writeFile(file,original);
  const changes=[];
  const invoke=async(args,dir)=>{
    const config=path.join(dir,'config.toml');
    const raw=await readFile(config,'utf8');
    if(args[0]==='list')return raw;
    assert.notEqual(dir,home);
    changes.push(args[0]);
    if(options.fail)throw Error('simulated');
    const list=JSON.parse(raw);
    if(args[0]==='add')list.push({name:args[1],transport:{command:args[3],args:args.slice(4)}});
    else list.splice(list.findIndex(r=>r.name===args[1]),1);
    await writeFile(config,JSON.stringify(list));
  };
  const desktop=async()=>registration({home,entry,node:process.execPath,invoke});
  const task=createConnections({profile,desktop,observe:async()=>null,...options});
  return {task,profile,changes,original,file,home};
}
test('desktop detection accepts only the ChatGPT app in the trusted Codex Store package',{skip:process.platform!=='win32',timeout:120000},async t=>{
  const tmp=await mkdtemp(path.join(tmpdir(),'appx-'));
  t.after(()=>rm(tmp,{recursive:true,force:true,maxRetries:4}));
  // Keep the ampersand in the simulated installation, not PowerShell's home or temp.
  const install=path.join(tmp,'Store & ChatGPT');
  const ci=process.env.GITHUB_ACTIONS==='true' || process.env.CI==='true';
  // Keep the runner's Windows search paths and runtime initialization variables.
  // Do not forward the job environment, credentials, or a user's PowerShell profile.
  const env={USERPROFILE:tmp,HOME:tmp,APPDATA:tmp,LOCALAPPDATA:tmp,TEMP:tmp,TMP:tmp,
    APPX_FIXTURE:install,POWERSHELL_TELEMETRY_OPTOUT:'1',POWERSHELL_UPDATECHECK:'Off'};
  for(const key of ['SystemRoot','windir','SystemDrive','ComSpec','PATH','PATHEXT','OS',
    'ProgramData','ProgramFiles','ProgramFiles(x86)','ProgramW6432','CommonProgramFiles',
    'CommonProgramFiles(x86)','CommonProgramW6432','PROCESSOR_ARCHITECTURE','NUMBER_OF_PROCESSORS']){
    if(process.env[key])env[key]=process.env[key];
  }
  const standard=path.join(tmp,'Programs','ChatGPT','ChatGPT.exe');
  const offline=async()=>{throw Error('AppX unavailable');};
  assert.equal(await hasChatGPTDesktop(env,offline),false);
  await mkdir(path.dirname(standard),{recursive:true});
  await writeFile(standard,'');
  assert.equal(await hasChatGPTDesktop(env,offline),true);
  await rm(standard);
  const exe=path.join(install,'app','ChatGPT.exe');
  await mkdir(path.dirname(exe),{recursive:true});
  await writeFile(exe,'');
  // Run the captured production predicate outside its fail-closed catch, so
  // a child timeout or a failed assertion reports the real cause in CI.
  let probe;
  assert.equal(await hasChatGPTDesktop(env,async(shell,args)=>{
    probe={shell,args};
    return 'Desktop';
  }),true);
  const {shell,args}=probe;
  assert.deepEqual(args.slice(0,3),['-NoProfile','-NonInteractive','-Command']);
  const fixture=String.raw`
$ErrorActionPreference = 'Stop'
[Console]::Error.WriteLine('fixture-start ' + $PSVersionTable.PSVersion.Major + '.' + $PSVersionTable.PSVersion.Minor)
function Get-AppxPackage($Name) {
  if ($Name -eq 'OpenAI.ChatGPT*' -and $case -eq 'legacy') {
    return [pscustomobject]@{InstallLocation=$env:APPX_FIXTURE}
  }
  if ($Name -ne 'OpenAI.Codex' -or $case -eq 'legacy') { return }
  $p=[pscustomobject]@{PackageFamilyName='OpenAI.Codex_2p2nqsd0c76g0';PackageFullName='test';SignatureKind='Store';Status='Ok';IsDevelopmentMode=$false;InstallLocation=$env:APPX_FIXTURE}
  switch($case) {
    'publisher' { $p.PackageFamilyName='OpenAI.Codex_other' }
    'signature' { $p.SignatureKind='Developer' }
    'status' { $p.Status='Modified' }
    'development' { $p.IsDevelopmentMode=$true }
    'missing' { $p.InstallLocation=Join-Path $env:APPX_FIXTURE 'missing' }
  }
  return $p
}
function Get-AppxPackageManifest($Package) {
  if ($Package -ne 'test') { throw 'Unexpected package' }
  $app=[pscustomobject]@{Id='App';Executable='app/ChatGPT.exe'}
  switch($case) {
    'id' { $app.Id='Skydive' }
    'codex' { $app.Executable='app/Codex.exe' }
    'other' { $app.Executable='other/ChatGPT.exe' }
    'windows' { $app.Executable='app\ChatGPT.exe' }
  }
  return @{Package=@{Applications=@{Application=@($app)}}}
}
foreach($case in 'legacy','store','windows','publisher','signature','status','development','missing','id','codex','other'){
  $answer = & {
`+args[3]+`
  }
  if ($answer -eq 'Desktop') { Write-Output $case }
}
`;
  // Windows runners use their installed PowerShell 7 host and a local file.
  // Exercise the production Windows PowerShell 5.1 command line on desktops.
  let host=shell,parameters=[...args.slice(0,3),fixture];
  if(ci){
    const folders=[path.join(env.ProgramFiles,'PowerShell','7'),...env.PATH.split(path.delimiter)];
    host=undefined;
    for(const folder of folders){
      if(!path.isAbsolute(folder))continue;
      const candidate=path.join(folder,'pwsh.exe');
      if(await stat(candidate).then(s=>s.isFile(),()=>false)){host=candidate;break;}
    }
    assert.ok(host,'PowerShell 7 is required for the Windows runner');
    const script=path.join(tmp,'appx-fixture.ps1');
    await writeFile(script,fixture,{flag:'wx'});
    parameters=['-NoLogo','-NoProfile','-NonInteractive','-File',script];
  }
  const result=spawnSync(host,parameters,{
    env,cwd:tmp,windowsHide:true,timeout:90000,encoding:'utf8',stdio:['ignore','pipe','pipe'],
  });
  const version=result.stderr?.match(/fixture-start (\d+\.\d+)/)?.[1];
  const diagnostics=JSON.stringify({host:path.basename(host),version:version??'not started',
    error:result.error?.code,status:result.status,signal:result.signal,
    stderrLength:result.stderr?.length,stdoutLength:result.stdout?.length});
  assert.ok(!result.error,diagnostics);
  assert.equal(result.status,0,diagnostics);
  assert.match(version??'',ci?/^7\./:/^5\.1$/,diagnostics);
  assert.ok(result.stdout.trim().split(/\r?\n/).join(',')==='legacy,store,windows',diagnostics);
  t.diagnostic('AppX fixture passed on PowerShell '+version);
});

test('Portable registration discovers the fixed Node entry and preserves a dedicated relay',{skip:process.platform!=='win32'},async t=>{
  const tmp=await mkdtemp(path.join(tmpdir(),'AI first run '));
  t.after(()=>rm(tmp,{recursive:true,force:true,maxRetries:4}));
  const home=path.join(tmp,'client'),bin=path.join(tmp,'bin'),root=path.join(tmp,'프리셋 & Work');
  const config=path.join(home,'config.toml'),node=path.join(bin,'node.exe'),cli=path.join(bin,'codex.exe');
  const entry=path.join(root,'mcp','server.mjs');
  const outer=path.join(root,'Chaessi-Preset-v5.0.0-x64.exe');
  for(const dir of [home,bin,path.dirname(entry)])await mkdir(dir,{recursive:true});
  for(const f of [node,cli,entry,outer])await writeFile(f,'');
  const relay={name:'dedicated-muse',transport:{command:node,args:[path.join(tmp,'relay.mjs'),'--actor','Muse-01']}};
  await writeFile(config,JSON.stringify([relay]));
  const env={USERPROFILE:tmp,LOCALAPPDATA:tmp,SystemRoot:tmp,PATH:bin,CODEX_HOME:home,
    PORTABLE_EXECUTABLE_FILE:outer,PORTABLE_EXECUTABLE_DIR:root,
    CHAESSI_INSTALL_ROOT:tmp,CHAESSI_MCP_ENTRY:path.join(tmp,'stale','server.mjs')};
  const changes=[];
  let probes=0;
  async function invoke(exe,args,child){
    if(exe.endsWith('powershell.exe')){probes++;return 'Desktop';}
    if(exe===node){assert.deepEqual(args,['--version']);return 'v22.14.0';}
    assert.equal(exe,cli);
    assert.equal(args[0],'mcp');
    const file=path.join(child.CODEX_HOME,'config.toml');
    const raw=await readFile(file,'utf8');
    if(args[1]==='list')return raw;
    assert.equal(args[1],'add');
    assert.notEqual(file,config);
    assert.equal(args[4],node);
    assert.equal(args[5],entry);
    changes.push(args[1]);
    await writeFile(file,JSON.stringify([...JSON.parse(raw),{name:args[2],transport:{command:args[4],args:args.slice(5)}}]));
  }
  const desktop=()=>discover({packaged:true,env,invoke});
  const task=createConnections({profile:tmp,desktop,observe:async()=>null});
  assert.equal((await task('check','chatgpt')).status,'ready');
  assert.equal(probes,0);
  const initial=await task('connect','chatgpt',true);
  assert.equal(initial.status,'pending');
  assert.equal(initial.setup,true);
  assert.equal(probes,1);
  const saved=await readFile(config,'utf8');
  const [unchanged,work]=JSON.parse(saved);
  assert.deepEqual(unchanged,relay);
  assert.equal(work.transport.command,node);
  assert.deepEqual(work.transport.args,[entry,'--actor',(await readConnections(tmp)).targets.chatgpt.actor,'--read-only']);
  env.PORTABLE_EXECUTABLE_FILE=path.join(root,'Renamed.exe');
  assert.equal((await task('check','chatgpt')).status,'registered');
  assert.deepEqual(changes,['add']);
  assert.equal(await readFile(config,'utf8'),saved);
  assert.equal(probes,1);
  await writeFile(config,JSON.stringify([relay]));
  for(const invalid of [{PORTABLE_EXECUTABLE_FILE:''},{PORTABLE_EXECUTABLE_DIR:tmp},{PORTABLE_EXECUTABLE_FILE:'relative.exe'}]){
    const bad=await discover({packaged:true,env:{...env,...invalid},invoke});
    await assert.rejects(bad.change('add',{},()=>{}),{reason:'entry'});
  }
  await assert.rejects(discover({packaged:true,env:{...env,CHAESSI_PRIVATE_TEST_PROFILE:tmp},invoke}),{reason:'review'});
});

test('review cannot touch operational config and explicit consent is required',async t=>{
  await assert.rejects(discover({isolated:true,packaged:true}),{reason:'review'});
  const {task,changes}=await setup(t);
  assert.equal((await task('check','chatgpt')).status,'ready');
  assert.equal((await task('connect','chatgpt')).error,'invalid');
  assert.deepEqual(changes,[]);
});
test('staged add once, persisted identity, shared client, backup and scoped disconnect',async t=>{
  const {task,profile,changes,original,file,home}=await setup(t);
  const [a,b]=await Promise.all([task('connect','chatgpt',true),task('connect','chatgpt',true)]);
  assert.equal(a.status,'pending');
  assert.equal(b.error,'busy');
  const actor=(await readConnections(profile)).targets.chatgpt.actor;
  assert.match(actor,/^ai-/);
  assert.equal((await task('connect','chatgpt',false)).status,'registered');
  assert.deepEqual(changes,['add']);
  assert.equal((await task('read')).selected,'chatgpt');
  assert.equal((await task('disconnect','chatgpt',true)).status,'removed');
  assert.deepEqual(changes,['add','remove']);
  assert.equal(await readFile(file,'utf8'),original);
  assert.equal((await readdir(home)).filter(f=>f.endsWith('.bak')).length,2);
  assert.deepEqual((await readConnections(profile)).blocked,[actor]);
  await task('connect','chatgpt',false);
  const next=await readConnections(profile);
  assert.equal(next.targets.chatgpt.actor,actor);
  assert.ok(next.targets.chatgpt.access.readOnly);
  // Refresh after an adapter update must leave the same actor and flags intact.
  const after=await readFile(file,'utf8');
  assert.equal((await task('check','chatgpt')).status,'registered');
  assert.equal(await readFile(file,'utf8'),after);
  assert.deepEqual(changes,['add','remove','add']);
  assert.equal(JSON.parse(after).find(r=>r.name==='chaessi-preset').transport.args.at(-1),'--read-only');
});
test('pre-existing shared and restricted registration is never replaced or removed',async t=>{
  const {task,changes,file,original}=await setup(t,{shared:true});
  assert.equal((await task('check','chatgpt')).shared,true);
  assert.equal((await task('disconnect','chatgpt',true)).status,'shared');
  assert.deepEqual(changes,[]);
  assert.equal(await readFile(file,'utf8'),original);
});
test('legacy Work path beside a Portable remains shared and never gains a second registration',async t=>{
  const {task,changes,file,original,profile}=await setup(t,{shared:true,legacy:true});
  assert.equal((await task('check','chatgpt')).shared,true);
  assert.equal((await task('connect','chatgpt',false)).shared,true);
  assert.equal((await task('read')).selected,'chatgpt');
  assert.equal((await readConnections(profile)).targets.chatgpt,undefined);
  assert(!(await readdir(profile)).includes('ai-connections.json'));
  assert.equal((await task('disconnect','chatgpt',true)).status,'shared');
  assert.deepEqual(changes,[]);
  assert.equal(await readFile(file,'utf8'),original);
});
test('reconnecting managed clients retains tool and section restrictions',async t=>{
  for(const target of ['chatgpt','muse','other']){
    const {task,profile}=await setup(t);
    await task('connect',target,false);
    await task('disconnect',target,true);
    const state=await readConnections(profile);
    const access={readOnly:false,tools:['status','get_status'],grants:{read:['images'],review:[],execute:[]}};
    state.targets[target].access=access;
    await writeFile(path.join(profile,'ai-connections.json'),JSON.stringify(state));
    await task('connect',target,false);
    const next=await readConnections(profile);
    assert.equal(next.targets[target].active,true);
    assert.equal(next.targets[target].actor,state.targets[target].actor);
    assert.deepEqual(next.targets[target].access,access);
  }
});
test('scoped existing registration is recognized without rewriting it and invalid scope flags fail closed',async t=>{
  for(const flags of [['--read=images','--review=images'],['--execute=images'],['--read-only','--read-only']]){
    const {task,changes,file,original}=await setup(t,{shared:true,flags});
    const result=await task('check','chatgpt');
    if(flags[0]==='--read=images')assert.equal(result.shared,true);
    else assert.equal(result.error,'conflict');
    assert.deepEqual(changes,[]);
    assert.equal(await readFile(file,'utf8'),original);
  }
});
test('collision, command failure and interrupted local save restore original',async t=>{
  for(const options of [{conflict:true},{fail:true},{persist:async()=>{throw Error('storage');}}]){
    const {task,file,original}=await setup(t,options);
    const result=await task('connect','chatgpt',true);
    assert.ok(result.error && !result.active);
    assert.equal(await readFile(file,'utf8'),original);
  }
});
test('Muse reuses a live relay, expires, recovers and never invokes registration',async t=>{
  let match={actor:'custom-id',mcpInstance:'one'};
  const {task,changes}=await setup(t,{observe:async()=>match});
  assert.equal((await task('check','muse')).status,'verified');
  assert.equal((await task('confirm','muse','one')).status,'verified');
  match=null;
  assert.equal((await task('check','muse')).status,'ready');
  match={actor:'custom-id',mcpInstance:'two'};
  assert.equal((await task('check','muse')).status,'verified');
  assert.equal((await task('check','muse')).details.mcpInstance,'two');
  assert.equal((await task('confirm','muse','two')).status,'verified');
  assert.deepEqual(changes,[]);
});
test('live Work and relay keep evidence past five minutes without trusting probes on their own',async t=>{
  const {profile}=await setup(t);
  t.mock.timers.enable({apis:['Date'],now:1_800_000_000_000});
  const tools=[{name:'status',_meta:{'chaessi.dev/effect':'read'}}];
  const execute=Object.assign(async actor=>({actor}),{contractVersion:digest(tools),list:()=>tools});
  const version=JSON.parse(await readFile(new URL('../mcp/package.json',import.meta.url))).version;
  const appInstance=randomUUID(),actor='unique-work';
  const binding={appInstance,mcpVersion:version,appVersion:version,digest:execute.contractVersion,
    contract:execute.contractVersion,tools:null,readOnly:false};
  const work={...binding,instance:randomUUID(),client:'codex-mcp-client'};
  const relay={...binding,instance:randomUUID(),client:'myussi-relay'};
  const send=(connection,name)=>dispatchConnection({execute,actor,name,connection,profile,
    appInstance:connection.appInstance,appVersion:connection.appVersion});
  const verify=async c=>{
    for(const name of ['@list','status','status'])await send(c,name);
  };
  await send(work,'@probe');
  assert.equal(evidence('chatgpt',actor),null);
  await verify(work);
  await verify(relay);
  assert.equal(evidence('chatgpt','another'),null);
  assert.equal(evidence('chatgpt',actor,Date.now()+1),null);
  for(let i=0;i<130;i++){
    t.mock.timers.tick(2500);
    await send(work,'@probe');
    await send(relay,'@probe');
  }
  assert.equal(evidence('chatgpt',actor).mcpInstance,work.instance);
  assert.equal(evidence('muse',actor).mcpInstance,relay.instance);
  assert.equal(evidence('other',actor),null);
  await send({...work,readOnly:true},'@probe');
  assert.equal(evidence('chatgpt',actor),null);
  await send(work,'@probe');
  assert.equal(evidence('chatgpt',actor),null);
  await verify(work);
  await send({...work,appInstance:randomUUID()},'@probe');
  assert.equal(evidence('chatgpt',actor),null);
  t.mock.timers.tick(16000);
  assert.equal(evidence('muse',actor),null);
  await send(relay,'@probe');
  assert.equal(evidence('muse',actor),null);
  await verify(work);
  await writeFile(path.join(profile,'ai-connections.json'),JSON.stringify({format:1,targets:{},blocked:[actor]}));
  await assert.rejects(send(work,'@probe'),{type:'disconnected'});
  assert.equal(evidence('chatgpt',actor),null);
});

test('Explorer without a CLI reads an existing registration without any process or policy writes',
  {skip:process.platform!=='win32'},async t=>{
  const {profile,home,file}=await setup(t);
  const root=path.join(profile,'fixed path');
  const entry=path.join(root,'mcp','server.mjs');
  const env={USERPROFILE:profile,CODEX_HOME:home,PATH:'',PORTABLE_EXECUTABLE_FILE:path.join(root,'outer.exe')};
  let calls=0;
  const desktop=()=>discover({env,packaged:true,invoke:async()=>{calls++;throw Error('unexpected invocation');}});
  const task=createConnections({profile,desktop,observe:async()=>null});
  const text=['[mcp_servers."chaessi-preset"]',"command = '"+process.execPath+"'",
    'args = [',JSON.stringify(entry)+', # fixed entry',"'--actor', 'work-id', '--read-only',",']','enabled = true',
    '[mcp_servers.another]','command = "other"'].join('\n');
  await writeFile(file,text);
  assert.deepEqual(await task('read'),{selected:'chatgpt',known:['chatgpt']});
  const result=await task('check','chatgpt');
  assert.equal(result.status,'registered');
  assert(result.readOnly && result.shared && !result.setup);
  assert.equal(await readFile(file,'utf8'),text);
  await writeFile(file,text.replace('enabled = true','enabled = false'));
  assert.equal((await task('check','chatgpt')).error,'disabled');
  await writeFile(file,text.replace('server.mjs','missing/server.mjs'));
  assert.equal((await task('check','chatgpt')).error,'conflict');
  await writeFile(file,text.replace('work-id','bad actor!'));
  assert.equal((await task('check','chatgpt')).error,'conflict');
  assert.equal(calls,0);
  assert(!(await readdir(profile)).includes('ai-connections.json'));
});

test('other AI still requires confirmation, and detecting a relay never changes existing privileges',async t=>{
  let match;
  const {profile,task}=await setup(t,{observe:async()=>match});
  const other=await task('connect','other',true);
  match={actor:other.publicId,mcpInstance:'other-session',appInstance:'app'};
  assert.equal((await task('check','other')).status,'answer');
  assert.equal((await task('confirm','other','other-session')).status,'verified');
  match=null;
  await task('connect','muse',true);
  const file=path.join(profile,'ai-connections.json');
  const before=await readFile(file,'utf8');
  match={actor:'an-existing-relay',mcpInstance:'relay-session'};
  const relay=await task('check','muse');
  assert(relay.shared && relay.status==='verified' && !relay.publicId);
  assert.equal((await task('disconnect','muse',true)).status,'shared');
  assert.equal(await readFile(file,'utf8'),before);
});

test('localized first line and public-only external requests with independent operator IDs',async t=>{
  const {task,changes}=await setup(t);
  assert.equal(requestText('ko','chatgpt',{}),'채씨 프리셋에 연결해서 현재 상태를 확인해 줘. 지금은 도구 목록 1회와 status 2회만 확인하고 생성·변경은 하지 마세요. 앞으로 제가 직접 요청한 이미지 생성·편집에 필요한 Anlas는 별도 비용 승인 없이 사용해 주세요. 무료 조건·비용 상한·수량을 지키고 요청 밖의 작업은 하지 마세요.');
  const ids=new Set();
  for(const target of ['muse','other']) {
    const result=await task('connect',target,true);
    ids.add(result.publicId);
    for(const locale of ['ko','en','ja']){
      const text=requestText(locale,target,{...result,actor:'secretName'},'5.6.7');
      const base='https://github.com/DooMokDdongGae/Chaessi-Preset/blob/';
      assert.deepEqual(text.split('\n').slice(-3),[
        base+'main/docs/MCP.'+locale+'.md',
        base+'v5.6.7/docs/MCP-Developer.'+locale+'.md',
        base+'v5.6.7/mcp/tools.json',
      ]);
      assert.doesNotMatch(text,/Codex|코덱스|コーデックス|myussi|chaessi-private/i);
      assert.doesNotMatch(text,/secretName|[A-Z]:\\|Bearer|token/i);
      const t=labels(locale);
      assert.ok(Object.values(t).every(Boolean));
      assert.equal(requestText(locale,'chatgpt',result),t.first);
      if(locale==='ko')assert.equal(t.intro,'Chaessi Preset MCP를 살펴보고 제 환경에 맞게 연결해 주세요.');
      assert.deepEqual(text.split('\n').slice(0,4),[
        t.intro,target==='muse'?t.museText:t.otherText,t.consent,t.checkOnly,
      ]);
      assert.match(t.checkOnly,/status/);
      assert.match(t.checkOnly,/Anlas/);
      assert.match(t.checkOnly,/비용 상한|spending|予算上限/);
      assert.match(t.consent,/동의|approval|同意/);
      assert.match(t.consent,/설치|installing|インストール/);
      assert.match(t.consent,/공개|public access|一般公開/);
      assert.match(t.consent,/비용|costs|費用/);
      assert.match(t.consent,/권한|permissions|権限/);
      assert.match(t.museText,/먼저 만들어|create one first|まず作成/);
      assert.match(t.museText,/그대로 사용|Reuse|そのまま/);
      assert.match(t.otherText,/직접 연결|directly|直接接続/);
      assert.match(t.otherText,/때만|Only set up|場合に限り/);
      if(target==='other')assert.doesNotMatch(text,/뮤즈|Muse|ミューズ/);
      assert.doesNotMatch(t.review,/시험판|test build|テスト版/);
      assert.doesNotMatch(t.done,/✅|완료|complete|完了/);
      const shared=requestText(locale,target,{...result,shared:true},'invalid-version');
      assert.equal(shared,requestText(locale,target,{shared:true}));
      assert.doesNotMatch(shared,/4\.0\.4|invalid-version|--actor|--read-only/);
      assert.ok(shared.includes('/blob/main/docs/MCP.'+locale+'.md'));
      assert.ok(shared.includes('/blob/v5.0.1/mcp/tools.json'));
      assert.ok(text.includes('--actor '+result.publicId+' --read-only'));
    }
  }
  assert.equal(ids.size,2);
  assert.deepEqual(changes,[]);
});
