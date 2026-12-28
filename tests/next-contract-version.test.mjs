import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,rm,cp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {checkReleaseVersions} from '../scripts/sync-version.mjs';

test('stable release: reject review identity, stale lock, wrong build, and a moved MCP entry',async t=>{
  const root=fileURLToPath(new URL('../',import.meta.url));
  const dir=await mkdtemp(join(tmpdir(),'stable-version-'));
  t.after(()=>rm(dir,{recursive:true,force:true,maxRetries:3}));
  await mkdir(join(dir,'src/state'),{recursive:true});
  await mkdir(join(dir,'mcp'));
  for(const file of ['package.json','package-lock.json','src/state/build-version.js','mcp/package.json'])
    await cp(join(root,file),join(dir,file));
  const original=await checkReleaseVersions(dir);
  for(const [name,mutate,expected] of [
    ['package.json',pkg=>pkg.build.appId+='.next.review',/application identity/],
    ['package.json',pkg=>pkg.build.buildVersion='0.0.0.1228',/Windows buildVersion/],
    ['package-lock.json',lock=>lock.packages[''].version='0.0.0',/package-lock/],
    ['package-lock.json',lock=>lock.version='0.0.0',/package-lock/],
    ['mcp/package.json',pkg=>pkg.version='0.0.0-next.20301231',/stable/],
    ['mcp/package.json',pkg=>pkg.main='unstable.mjs',/entry point/],
    ['mcp/package.json',pkg=>pkg.dependencies['@modelcontextprotocol/sdk']='0.0.1',/SDK/]
  ]){
    const file=join(dir,name),text=await readFile(file,'utf8');
    const pkg=JSON.parse(text);
    mutate(pkg);
    await writeFile(file,JSON.stringify(pkg));
    await assert.rejects(checkReleaseVersions(dir),expected);
    await writeFile(file,text);
  }
  const generated=join(dir,'src/state/build-version.js');
  await writeFile(generated,'stale');
  await assert.rejects(checkReleaseVersions(dir),/Stale desktop version/);
  assert.equal(await readFile(generated,'utf8'),'stale');
  assert.deepEqual(await checkReleaseVersions(dir,{write:true}),original);
  assert.equal((await readFile(generated,'utf8')).trimEnd(),
    (await readFile(join(root,'src/state/build-version.js'),'utf8')).replaceAll('\r\n','\n').trimEnd());
});
