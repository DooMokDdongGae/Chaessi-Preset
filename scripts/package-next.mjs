// Local review ZIP only. Production signatures are never generated here.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {stageMcp} from './package-mcp.cjs';
import {guardAdapter,serverGuard} from './package-review-guards.cjs';
import {collectDependencies} from './package-dependencies.cjs';
import {compareRuntime} from './package-review-verify.mjs';
import {makeZip} from './package-404-distribution.mjs';
import {hashFile} from './signed-release.mjs';
import {directory,isReviewVersion,seal,initialize} from '../electron/update-store.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const json=file=>JSON.parse(fs.readFileSync(file));
const version=json(path.join(root,'package.json')).version;
const exe='Chaessi-Preset-v'+version+'-x64.exe';
const file=name=>{
  assert(fs.lstatSync(name).isFile()&&fs.statSync(name).size>0,'Missing input '+name);
  return name;
};
export function stageAdapter(folder){
  const info=stageMcp(folder);
  guardAdapter(folder);
  const deps=collectDependencies(folder,{lock:json(path.join(root,'package-lock.json'))});
  const notices=[];
  for(const [location,pkg] of deps){
    const licenses=fs.readdirSync(pkg.directory).filter(n=>/^(licen[cs]e|notice|copying|copyright)(\.|$)/i.test(n));
    assert(licenses.length,'Missing dependency license for '+pkg.name);
    notices.push(pkg.name+'@'+pkg.version+'  '+licenses.map(n=>location+'/'+n).join(', '));
  }
  fs.writeFileSync(path.join(folder,'LICENSES.txt'),notices.sort().join('\n')+'\n',{flag:'wx'});
  return info;
}
export async function assembleReview(input,destination){
  assert(input&&destination&&isReviewVersion(version),'Usage: node scripts/package-next.mjs <dist> <new-output>');
  const dist=directory(input),app=directory(path.join(dist,'win-unpacked/resources/app'));
  const output=path.resolve(destination);
  assert(!fs.existsSync(output),'Output must be a new folder');
  const rel=path.relative(path.join(dist,'win-unpacked'),output);
  assert(rel.startsWith('..'+path.sep)||path.isAbsolute(rel),'Output inside runtime');
  assert.equal(json(path.join(app,'package.json')).version,version);
  assert(fs.readFileSync(path.join(app,'server.mjs'),'utf8').startsWith(serverGuard),'Missing review network guard');
  assert(fs.readFileSync(path.join(app,'src/state/build-version.js'),'utf8').includes(JSON.stringify(version)));
  for(const name of ['electron/update-store.mjs','electron/update-launcher.mjs','electron/update-review.mjs',
    'electron/update-network.mjs','electron/update-commands.mjs','electron/main.mjs']){
    assert(fs.readFileSync(file(path.join(root,name))).equals(fs.readFileSync(file(path.join(app,name)))),'Stale desktop '+name);
  }
  const portable=file(path.join(dist,exe));
  const stage=path.join(output,'stage');
  const slot=path.join(stage,'releases','new');
  fs.mkdirSync(output);
  fs.mkdirSync(slot,{recursive:true});
  const copy=(from,to)=>fs.copyFileSync(file(from),to,fs.constants.COPYFILE_EXCL);
  copy(portable,path.join(slot,exe));
  for(const name of ['LICENSE','THIRD_PARTY_NOTICES.md'])copy(path.join(app,name),path.join(slot,name));
  const mcp=path.join(slot,'resources/app/mcp');
  const server=stageAdapter(mcp);
  for(const name of fs.readdirSync(mcp).filter(n=>/\.(mjs|json)$/.test(n))){
    assert(fs.readFileSync(path.join(mcp,name)).equals(fs.readFileSync(file(path.join(app,'mcp',name)))),'Stale adapter '+name);
  }
  const id=seal(slot,{version,executable:exe});
  fs.renameSync(slot,path.join(stage,'releases',id.slice(0,16)));
  initialize(stage,id);
  const filename='Chaessi-Preset-v'+version+'-REVIEW-Windows-x64.zip';
  const archive=path.join(output,filename);
  makeZip(stage,archive);
  const zip=await hashFile(archive);
  fs.writeFileSync(path.join(output,'SHA256SUMS.txt'),zip.sha256+'  '+filename+'\n',{flag:'wx'});
  return {filename,zip,server,id,version,signed:false};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  assert.equal(process.argv.length,4,'Specify dist and a new output folder');
  for(const args of [['mcp-catalog.mjs','--check'],['check-next-contract.mjs'],['next-docs.mjs','--check']]){
    execFileSync(process.execPath,[path.join(root,'scripts',args[0]),...args.slice(1)],{cwd:root,stdio:'inherit',windowsHide:true});
  }
  console.log('Source comparison',compareRuntime(path.resolve(process.argv[2])));
  console.log(JSON.stringify(await assembleReview(...process.argv.slice(2)),null,2));
}
