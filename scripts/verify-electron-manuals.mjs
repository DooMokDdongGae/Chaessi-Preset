import assert from 'node:assert/strict';
import path from 'node:path';
import {mkdir, mkdtemp, readFile, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';

const root=fileURLToPath(new URL('../',import.meta.url));
const packaged=process.env.CHAESSI_PACKAGED==='1';
const folder=await mkdtemp(path.join(tmpdir(),'manuals-'));
const profile=path.join(folder,'profile');
const env={TEMP:folder,TMP:folder,USERPROFILE:folder,HOME:folder,
  APPDATA:path.join(folder,'AppData','Roaming'),LOCALAPPDATA:path.join(folder,'AppData','Local'),
  XDG_CACHE_HOME:path.join(folder,'cache'),SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,
  PORT:'0',CHAESSI_PRIVATE_TEST_PROFILE:profile};
for(const dir of [env.APPDATA,env.LOCALAPPDATA,env.XDG_CACHE_HOME,profile])await mkdir(dir,{recursive:true});
if(process.platform==='win32'){
  const ps=path.join(env.SystemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
  execFileSync(ps,['-NoProfile','-NonInteractive','-Command',
    "if([Environment]::GetFolderPath('ApplicationData') -ne $env:APPDATA -or [Environment]::GetFolderPath('LocalApplicationData') -ne $env:LOCALAPPDATA){throw 'Invalid isolated Windows folders'}"],
    {windowsHide:true,env});
}
const require=createRequire(import.meta.url);
const {_electron}=require(process.env.CHAESSI_PLAYWRIGHT||'playwright');
const app=await _electron.launch({
  executablePath:process.env.CHAESSI_ELECTRON||require('electron'),
  args:packaged?['--user-data-dir='+profile]:['.'],cwd:root,env,timeout:45000,
});
const checks=[];
console.log(folder);
try{
  const runtime=await app.evaluate(({app})=>({packaged:app.isPackaged,userData:app.getPath('userData')}));
  assert.equal(runtime.packaged,packaged);
  assert.equal(path.resolve(runtime.userData).toLowerCase(),profile.toLowerCase());
  const page=await app.firstWindow({timeout:20000});
  page.setDefaultTimeout(12000);
  await page.locator('#healthStatus').click();
  await page.locator('#aboutDialog details > summary').click();
  const base=new URL(page.url());
  assert.equal(base.hostname,'127.0.0.1');
  const names=['app-ko','app-en','app-ja','wildcard-ko','wildcard-en','wildcard-ja'];
  assert.equal(await page.locator('#aboutDialog a[href^="/manuals/"]').count(),names.length);
  await page.screenshot({path:path.join(folder,'links.png')});
  for(const name of names){
    const url=new URL('/manuals/'+name+'.pdf',base);
    const response=await fetch(url);
    assert.equal(response.status,200);
    assert.match(response.headers.get('content-type'),/application\/pdf/);
    const actual=Buffer.from(await response.arrayBuffer());
    assert.ok(actual.equals(await readFile(path.join(root,'manuals',name+'.pdf'))),name);
    const [viewer]=await Promise.all([app.waitForEvent('window',{timeout:15000}),
      page.locator('#aboutDialog a[href="'+url.pathname+'"]').click()]);
    await viewer.waitForLoadState('domcontentloaded',{timeout:15000});
    assert.equal(viewer.url(),url.href);
    await viewer.waitForTimeout(1200);
    await viewer.screenshot({path:path.join(folder,name+'.png')});
    await viewer.close();
    checks.push({name,bytes:actual.length,opened:true});
    console.log('PASS',name,actual.length);
  }
  for(const leaf of ['app-fr.pdf','wildcard-ja.pdf.bak','notes-ja.pdf','screenshots/about.png']){
    const response=await fetch(new URL('/manuals/'+leaf,base));
    assert.equal(response.ok,false,leaf);
    console.log('DENIED',leaf,response.status);
  }
  await writeFile(path.join(folder,'results.json'),JSON.stringify({checks},null,2));
}finally{await app.close();}

