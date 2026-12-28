// Compare the whole shipped application with the current tree. The manifest
// is normalized by electron-builder. Only test packages receive review guards.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {adapterGuard,guardedServer} from './package-review-guards.cjs';
const root=fileURLToPath(new URL('../',import.meta.url));
export function compareRuntime(dist){
  const app=path.join(dist,'win-unpacked/resources/app');
  const review=JSON.parse(fs.readFileSync(path.join(root,'package.json'))).version.startsWith('0.0.0-next.');
  const sha=createHash('sha256'),mismatches=[];
  const files=[];
  function collect(base){
    for(const name of fs.readdirSync(path.join(app,base)).sort()){
      if(!base&&name==='node_modules')continue;
      const rel=base?base+'/'+name:name;
      const stat=fs.lstatSync(path.join(app,rel));
      if(stat.isDirectory())collect(rel);
      else {
        assert(stat.isFile());
        files.push(rel);
      }
    }
  }
  collect('');
  for(const key of files){
    const target=fs.readFileSync(path.join(app,key));
    sha.update(key+'\0').update(createHash('sha256').update(target).digest());
    if(!fs.existsSync(path.join(root,key))){mismatches.push(key);continue}
    let source=fs.readFileSync(path.join(root,key));
    if(key==='package.json'){
      const {scripts,build,devDependencies,...pkg}=JSON.parse(source);
      assert.deepEqual(JSON.parse(target),pkg);
      continue;
    }
    if(review&&key==='server.mjs')source=Buffer.from(guardedServer(source.toString()));
    if(review&&key==='mcp/server.mjs')source=Buffer.from(adapterGuard+source);
    if(!target.equals(source))mismatches.push(key);
  }
  for(const base of ['src','electron','assets','manuals','mcp']){
    for(const name of fs.readdirSync(path.join(root,base),{recursive:true,withFileTypes:true})){
      if(!name.isFile())continue;
      const rel=path.relative(root,path.join(name.parentPath,name.name)).split(path.sep).join('/');
      if(base==='mcp'&&!/^mcp\/([^/]+\.mjs|package\.json|tools\.json)$/.test(rel))continue;
      if(base==='manuals'&&!/^manuals\/[^/]+\.pdf$/.test(rel))continue;
      if(/(^|\/)(\.env($|\.)|[^/]*private[^/]*$|v5-quality-.*\.jpg|v5-reference-provenance\.json)|\.txt$/i.test(rel))continue;
      if(!files.includes(rel))mismatches.push(rel);
    }
  }
  assert.equal(mismatches.length,0,'Stale or missing app files: '+mismatches.join(', '));
  return {files:files.length,sha256:sha.digest('hex')};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  console.log(JSON.stringify(compareRuntime(process.argv[2])));
}
