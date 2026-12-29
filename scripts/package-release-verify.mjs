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

import {companions,receiver,folderFiles} from './package-folder.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const json=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const digest=data=>createHash('sha256').update(data).digest('hex');
// Keep the prior direction for the historical swap/rollback fixture only.
export const oldEntry='resources/app/mcp/server.mjs';
export const forwarder="import '../../../mcp/server.mjs';\n";

const read=file=>{
  assert(fs.lstatSync(file).isFile(),'Missing or linked release file');
  return fs.readFileSync(file);
};
function checkGates(){
  for(const args of [['mcp-catalog.mjs','--check'],['check-next-contract.mjs'],['next-docs.mjs','--check']]){
    execFileSync(process.execPath,[path.join(root,'scripts',args[0]),...args.slice(1)],
      {cwd:root,windowsHide:true,stdio:['ignore','inherit','inherit']});
  }
}

// Electron-builder edits the PE resources and renames Electron's license.
// Every other file outside the app must match the installed distribution
// or one of the seven folder-edition additions.
function checkFolder(runtime,files){
  const expected=folderFiles(runtime);
  const electron=path.join(root,'node_modules/electron/dist');
  for(const item of fs.readdirSync(electron,{recursive:true,withFileTypes:true})){
    if(item.isDirectory())continue;
    const source=path.join(item.parentPath,item.name);
    const name=path.relative(electron,source).split(path.sep).join('/');
    if(name==='electron.exe')continue;
    expected.set(name==='LICENSE'?'LICENSE.electron.txt':name,read(source));
  }
  const exe=read(path.join(runtime,receiver));
  const offset=exe.readUInt32LE(0x3c);
  assert(exe.toString('ascii',0,2)==='MZ'&&exe.readUInt32LE(offset)===0x4550&&
    exe.readUInt16LE(offset+4)===0x8664,'Expected Windows x64 receiver');
  for(const file of files){
    const name=file.path;
    assert(!/(^|\/)(\.env|\.git(?:\/|$)|\.codex|\.cache|secure-store|ai-connections\.json|automation-public-endpoint\.json|desktop-public\.json)|\.(lnk|log|toml)$/i.test(name),
      'Unexpected configuration or user data in package');
    if(name===receiver||name.startsWith('resources/app/'))continue;
    assert(expected.has(name)&&file.sha256===digest(expected.get(name)),'Unexpected or changed file: '+name);
    expected.delete(name);
  }
  assert.equal(expected.size,0,'Missing folder files: '+[...expected.keys()].join(', '));
  for(const name of [oldEntry,'resources/app/node_modules/@modelcontextprotocol/sdk/package.json',
    'resources/app/electron/ai-registration.mjs','resources/app/server.mjs','resources/app/index.html',
    'resources/app/styles.css','LICENSE.electron.txt','LICENSES.chromium.html']){
    assert(files.some(f=>f.path===name),'Missing release file: '+name);
  }
}

// The root MCP entry shares the app's node_modules. Rebuild the notice
// index from the actual folder, including every transitive SDK package.
function checkLicenses(app,lock,packages){
  const bundled=collectDependencies(app,{lock});
  const mcp=collectDependencies(app,{lock,manifest:json(path.join(app,'mcp/package.json'))});
  assert.deepEqual([...bundled.keys()].sort(),[...packages.keys()].sort());
  for(const key of mcp.keys())assert(bundled.has(key),'Missing MCP dependency: '+key);
  const index=[];
  for(const [location,pkg] of bundled){
    const names=fs.readdirSync(pkg.directory).filter(name=>/^(licen[cs]e|notice|copying|copyright)(\.|$)/i.test(name)).sort();
    assert(names.length,'Missing license for '+pkg.name);
    for(const name of names){
      const data=read(path.join(pkg.directory,name));
      const original=read(path.join(packages.get(location).directory,name));
      assert(data.length&&data.equals(original),'Empty or changed license for '+pkg.name);
      index.push([location,name,digest(data)]);
    }
  }
  return {packages:bundled.size,mcpPackages:mcp.size,files:index.length,sha256:digest(JSON.stringify(index.sort()))};
}

export async function inspectRuntime(dist,{signed}={}){
  const versions=await checkReleaseVersions(root);
  checkGates();
  const runtime=path.resolve(dist,'win-unpacked');
  const app=path.join(runtime,'resources/app');
  const exe=path.join(runtime,receiver);
  assert(!fs.readdirSync(dist).some(name=>/\.exe$/i.test(name)),'Unexpected external launcher or installer');
  if(signed){
    assert.equal(signed.channel,'public');
    assert.equal(signed.version,versions.app);
    assert.equal(signed.receiver,receiver);
    assert.equal(signed.layout,'unpacked');
    await verifyPackage(signed,runtime,exe,{channel:'public'});
  }else{
    assert(!companions.some(name=>fs.existsSync(path.join(runtime,name))),'Signed or partially signed directory');
  }
  const files=signed?.files??await inventoryTree(runtime);
  checkFolder(runtime,files);
  const comparison=compareRuntime(dist);
  const lock=json(path.join(root,'package-lock.json'));
  const packages=collectDependencies(root,{lock});
  const dependencies=verifyCopiedDependencies(app,packages);
  const licenses=checkLicenses(app,lock,packages);
  const catalog=json(path.join(app,'mcp/tools.json'));
  assert(Array.isArray(catalog)&&catalog.some(t=>t.name==='status')&&
    new Set(catalog.map(t=>t.name)).size===catalog.length,'Invalid packaged catalog');
  assert.equal(catalog.length,213);
  assert.equal(json(path.join(app,'mcp/package.json')).version,versions.mcp);
  const inventory=canonicalBytes(files);
  assert(inventory.length+4096<CONSUMER_LIMITS.jsonBytes,'Insufficient space for public release metadata');
  const info={...versions,receiver,launcher:receiver,source:comparison,dependencies,licenses,
    tools:catalog.length,contract:digest(JSON.stringify(catalog)),exe:await hashFile(exe),
    runtimeFiles:files.length,runtimeDigest:digest(inventory)};
  return {files,info};
}

export async function verifyExtraction(dist,stage,mode,anchor){
  const qa=mode==='--qa-unsigned';
  assert(qa?anchor===undefined:mode==='--publisher-root-base64'&&/^[a-zA-Z0-9+/]{43}=$/.test(anchor),
    'Specify --qa-unsigned or --publisher-root-base64 <trusted public anchor>');
  const runtime=path.resolve(dist,'win-unpacked');
  let signed;
  if(!qa){
    const bytes=companions.map(name=>{
      const data=read(path.join(stage,name));
      assert(data.equals(read(path.join(runtime,name))),'Unexpected companion bytes');
      return data;
    });
    signed=verifyReleaseBundle(...bytes,Buffer.from(anchor,'base64'),Date.now(),{channel:'public'}).release;
  }
  const {files,info}=await inspectRuntime(dist,{signed});
  if(path.resolve(stage)!==runtime){
    if(signed)await verifyPackage(signed,stage,path.resolve(stage,receiver),{channel:'public'});
    else assert(canonicalBytes(files).equals(canonicalBytes(await inventoryTree(stage))),'Extracted files differ from build');
  }
  return {...info,distribution:{entries:files.length+(qa?0:companions.length)},publisherSignaturesVerified:!qa};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [dist,stage,mode,anchor,...extra]=process.argv.slice(2);
  assert(dist&&!extra.length&&(!stage||mode),'Specify <dist> [<extracted> (--qa-unsigned | --publisher-root-base64 <public-anchor>)]');
  const result=stage?await verifyExtraction(dist,stage,mode,anchor):(await inspectRuntime(dist)).info;
  console.log(JSON.stringify(result,null,2));
}
