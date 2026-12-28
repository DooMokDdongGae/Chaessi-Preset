// Pre-signing inspection and independent post-extraction verification.
// The trusted root is passed by the publisher, never read from the ZIP.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {checkReleaseVersions} from './sync-version.mjs';
import {compareRuntime} from './package-review-verify.mjs';
import {collectDependencies,verifyCopiedDependencies} from './package-dependencies.cjs';
import {inventoryTree,canonicalBytes,CONSUMER_LIMITS,verifyReleaseBundle,verifyPackage,hashFile} from './signed-release.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const json=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const digest=data=>createHash('sha256').update(data).digest('hex');
const receiver='Chaessi Preset.exe';
export const oldEntry='resources/app/mcp/server.mjs';
export const forwarder="import '../../../mcp/server.mjs';\n";
// The source guide links to repository-relative files outside a Portable ZIP.
// Include only the public, version-pinned entry instructions in the archive.
export function adapterGuide({app,mcp}){
  const docs='https://github.com/DooMokDdongGae/Chaessi-Preset/blob/main/docs/MCP.';
  return [
    '# Chaessi Preset '+app+' · MCP '+mcp,
    '',
    '앱에서 **AI 연결**을 열어 등록하세요. 기존 등록은 그대로 두고 업데이트할 때 앱과 이 폴더를 함께 교체하세요.',
    '',
    "> Chaessi Preset MCP를 살펴보고 제 환경에 맞게 연결해 주세요. 기존 설정과 권한은 유지해 주세요. 설치, 가입, 외부 접속 허용이나 공개, 추가 권한 또는 비용이 필요하면 먼저 이유를 설명하고 제 동의를 받아 주세요.",
    '',
    "**뮤즈에 부탁하기**를 눌러 뮤즈에게 요청하세요. 중계기가 없으면 먼저 만들어 연결하고, 있으면 재사용해 달라고 하세요. **다른 AI**는 **연결 요청 복사**를 눌러 해당 AI에게 보내세요. 가능하면 직접 연결하고 필요할 때만 중계기를 쓰도록 요청하세요.",
    '',
    'Use **Connect AI** in the app. Keep your existing registration and update this folder together with the app.',
    '',
    "> Please review the Chaessi Preset MCP server and connect it for my setup. Keep my existing settings and permissions. Explain why and get my approval before installing anything, signing up, enabling external or public access, adding permissions or incurring costs.",
    '',
    "Select **Ask Muse** to have Muse create a relay and connect, or reuse an existing relay. For **Another AI**, select **Copy connection request** and send it to that AI. Ask it to connect directly if supported and use a relay only if needed.",
    '',
    'アプリで **AI 接続** を開きます。登録はそのままにし、更新時はアプリとこのフォルダーを一緒に交換してください。',
    '',
    "> Chaessi Preset の MCP サーバーを確認し、私の環境に合った方法で接続してください。既存の設定と権限は維持してください。インストール、利用登録、外部からの接続許可や一般公開、権限の追加、費用の発生については、事前に理由を説明し、私の同意を得てください。",
    '',
    "**ミューズに依頼**で、中継プログラムがなければ作成して接続し、あれば再利用するよう頼みます。**その他の AI** では **接続依頼をコピー** を選び、その AI に送ります。可能なら直接接続し、必要な場合だけ中継を使ってもらいます。",
    '',
    'Node.js · STDIO · mcp/server.mjs --actor <ID>',
    '',
    '[한국어]('+docs+'ko.md) · [English]('+docs+'en.md) · [日本語]('+docs+'ja.md)',
    '',
  ].join('\n');
}
const launcher=version=>'Chaessi-Preset-v'+version+'-x64.exe';
const companions=exe=>[exe+'.chaessi-release.json',exe+'.chaessi-release.sig',
  'chaessi-publisher-keys.json','chaessi-publisher-keys.sig'];
const regular=file=>{
  assert(fs.lstatSync(file).isFile(),'Missing or linked release input: '+path.basename(file));
  return file;
};
const read=file=>fs.readFileSync(regular(file));
function checkGates(){
  for(const args of [['mcp-catalog.mjs','--check'],['check-next-contract.mjs'],['next-docs.mjs','--check']]){
    execFileSync(process.execPath,[path.join(root,'scripts',args[0]),...args.slice(1)],
      {cwd:root,windowsHide:true,stdio:['ignore','inherit','inherit']});
  }
}
export async function inspectRuntime(dist,{signed}={}){
  const versions=await checkReleaseVersions(root);
  checkGates();
  const runtime=path.resolve(dist,'win-unpacked');
  const app=path.join(runtime,'resources/app');
  const name=launcher(versions.app);
  const portable=regular(path.resolve(dist,name));
  regular(path.join(runtime,receiver));
  const comparison=compareRuntime(dist);
  const lock=json(path.join(root,'package-lock.json'));
  const packages=collectDependencies(root,{lock});
  const dependencies=verifyCopiedDependencies(app,packages);
  const catalog=json(path.join(app,'mcp/tools.json'));
  assert(Array.isArray(catalog)&&catalog.some(t=>t.name==='status')&&
    new Set(catalog.map(t=>t.name)).size===catalog.length,'Invalid packaged catalog');
  assert.equal(json(path.join(app,'mcp/package.json')).version,versions.mcp);
  if(signed){
    assert.equal(signed.channel,'public');
    assert.equal(signed.version,versions.app);
    assert.equal(signed.receiver,receiver);
    assert.equal(signed.layout,'portable');
    await verifyPackage(signed,runtime,portable,{channel:'public'});
  }
  const files=signed?.files??await inventoryTree(runtime);
  const inventory=canonicalBytes(files);
  assert(inventory.length+4096<CONSUMER_LIMITS.jsonBytes,'Insufficient space for public release metadata');
  const info={...versions,receiver,launcher:name,source:comparison,dependencies,
    tools:catalog.length,contract:digest(JSON.stringify(catalog)),exe:await hashFile(portable),
    runtimeFiles:files.length,runtimeDigest:digest(inventory)};
  return {files,info};
}

// All executable MCP files, including the SDK's transitive dependencies,
// must match the app's runtime inventory. Only two informational files are
// generated separately. This also rejects extraneous configuration or code.
export async function checkDistribution(stage,inspection,publicFiles=[]){
  const {files,info}=inspection;
  const expected=new Map(files.map(f=>[f.path,f]));
  const exe=info.launcher;
  const rootFiles=[exe,'LICENSE','THIRD_PARTY_NOTICES.md','mcp','resources'];
  const sidecars=publicFiles.length?companions(exe):[];
  assert.equal(sidecars.length,publicFiles.length);
  assert.deepEqual(fs.readdirSync(stage).sort(),[...rootFiles,...sidecars].sort());
  const required=new Set([oldEntry,'mcp/server.mjs','mcp/actor.mjs','mcp/connection.mjs',
    'mcp/tools.json','mcp/package.json','mcp/README.md','mcp/LICENSES.txt',
    'mcp/node_modules/@modelcontextprotocol/sdk/package.json']);
  const staged=await inventoryTree(stage);
  const mcp=path.join(stage,'mcp');
  const adapter=json(path.join(mcp,'package.json'));
  const packages=collectDependencies(root,{lock:json(path.join(root,'package-lock.json')),manifest:adapter});
  const deps=verifyCopiedDependencies(mcp,packages);
  const notices=licenseIndex(mcp);
  let bound=0;
  for(const file of staged){
    const key=file.path;
    required.delete(key);
    if(key===exe){
      assert(file.sha256===info.exe.sha256&&file.size===info.exe.size,'Portable differs from frozen launcher');
    }else if(sidecars.includes(key)){
      assert.equal(file.sha256,digest(publicFiles[sidecars.indexOf(key)]),'Changed signature companion');
    }else if(key===oldEntry){
      assert.equal(file.sha256,digest(forwarder),'Existing registration forwarder changed');
    }else if(key==='mcp/README.md'){
      assert.equal(file.sha256,digest(adapterGuide(info)),'Changed adapter documentation');
    }else if(key==='mcp/LICENSES.txt'){
      assert.equal(file.sha256,digest(notices),'Changed dependency notices');
    }else{
      const relative=key.startsWith('mcp/node_modules/')?key.slice(4):key;
      const item=expected.get('resources/app/'+relative);
      assert(item&&item.sha256===file.sha256&&item.size===file.size,'File outside release inventory or mismatched: '+key);
      bound++;
    }
  }
  assert.equal(required.size,0,'Missing public MCP entry or notices');
  for(const file of files.filter(f=>/^resources\/app\/mcp\/[^/]+\.(mjs|json)$/.test(f.path))){
    regular(path.join(stage,file.path.slice('resources/app/'.length)));
  }
  return {entries:staged.length,bound,dependencies:deps,treeSha256:digest(canonicalBytes(staged))};
}

export function licenseIndex(mcp){
  const packages=collectDependencies(mcp,{lock:json(path.join(root,'package-lock.json'))});
  const notices=[];
  for(const [location,pkg] of packages){
    const licenses=fs.readdirSync(pkg.directory).filter(n=>/^(licen[cs]e|notice|copying|copyright)(\.|$)/i.test(n)).sort();
    assert(licenses.length,'Missing dependency license for '+pkg.name);
    notices.push(pkg.name+'@'+pkg.version+'  '+licenses.map(n=>location+'/'+n).join(', '));
  }
  return notices.sort().join('\n')+'\n';
}

export async function verifyExtraction(dist,stage,mode,anchor){
  const exe=launcher((await checkReleaseVersions(root)).app);
  const qa=mode==='--qa-unsigned';
  assert(qa?anchor===undefined:mode==='--publisher-root-base64'&&/^[a-zA-Z0-9+/]{43}=$/.test(anchor),
    'Specify --qa-unsigned or --publisher-root-base64 <trusted public anchor>');
  let signed;
  const publicFiles=[];
  if(!qa){
    for(const name of companions(exe)){
      const bytes=read(path.join(stage,name));
      assert(bytes.equals(read(path.join(dist,name))),'Unexpected companion bytes');
      publicFiles.push(bytes);
    }
    signed=verifyReleaseBundle(...publicFiles,Buffer.from(anchor,'base64'),Date.now(),{channel:'public'}).release;
  }
  const inspection=await inspectRuntime(dist,{signed});
  return {...inspection.info,distribution:await checkDistribution(stage,inspection,publicFiles),publisherSignaturesVerified:!qa};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [dist,stage,mode,anchor,...extra]=process.argv.slice(2);
  assert(dist&&!extra.length&&(!stage||mode),'Specify <dist> [<extracted> (--qa-unsigned | --publisher-root-base64 <public-anchor>)]');
  const result=stage?await verifyExtraction(dist,stage,mode,anchor):(await inspectRuntime(dist)).info;
  console.log(JSON.stringify(result,null,2));
}
