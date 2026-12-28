import test from 'node:test';
import assert from 'node:assert/strict';
import {cp,writeFile,readFile,mkdtemp,mkdir,symlink,unlink,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {once} from 'node:events';
import {fork,spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {chromium} from 'playwright';
import {comparePeer} from '../scripts/action-audit.mjs';
import {renderCatalog} from '../scripts/next-docs.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
async function pages(client) {
  const tools=[],seen=new Set();
  let cursor;
  do{
    assert.ok(!seen.has(cursor),'repeated cursor');
    seen.add(cursor);
    const page=await client.listTools(cursor?{cursor}:undefined);
    tools.push(...page.tools);
    cursor=page.nextCursor;
  }while(cursor);
  return tools;
}
const sample=advanced=>`
export const actions=[{
  name:'fixture_flip',version:'1',effect:'read',description:'Flip a two by two grid.',conditions:'Four integer samples',scope:'actor',models:['*'],undo:false,approval:'none',
  inputSchema:{type:'object',additionalProperties:false,properties:{
    pixels:{type:'array',minItems:4,maxItems:4,items:{type:'integer'}},
    ${advanced?"axis:{type:'string',enum:['x','y'],default:'y',description:'Flip axis.'}":""}
  },required:['pixels']},
  outputSchema:{type:'object',properties:{pixels:{type:'array',items:{type:'integer'}}},required:['pixels']},
  execute:({pixels:[a,b,c,d],axis})=>({pixels:axis==='y'?[c,d,a,b]:[b,a,d,c]})
}];`;

test('one action file and one option: real browser, STDIO lists, calls, docs and failed permission checks',async t=>{
  const stage=await mkdtemp(path.join(tmpdir(),'action-contract-'));
  const deps=path.join(stage,'node_modules');
  const bin=path.join(stage,'scripts/mcp-catalog.mjs');
  const toolsPath=path.join(stage,'mcp/tools.json');
  let linked=false;
  t.after(async()=>{
    if(linked)await unlink(deps);
    assert.equal(path.dirname(stage),path.resolve(tmpdir()));
    await rm(stage,{recursive:true,force:true,maxRetries:3});
  });
  for(const f of ['src','server.mjs','mcp','package.json','package-lock.json','styles.css','electron','scripts/sync-version.mjs','scripts/mcp-catalog.mjs','scripts/check-next-contract.mjs','scripts/action-audit.mjs',
    'scripts/next-contract-baseline.mjs','scripts/next-docs.mjs','tests/next-contract-baseline.json',
    'tests/next-contract-reviewed.json','tests/next-contract-origin.json','docs/MCP-Catalog.md','index.html']){
    await cp(path.join(root,f),path.join(stage,f),{recursive:true});
  }
  await symlink(path.join(root,'node_modules'),deps,'junction');linked=true;
  const samplePath=path.join(stage,'src/ui/synthetic.action.js');
  const app=path.join(stage,'index.html');
  const check=()=>spawnSync(process.execPath,['scripts/check-next-contract.mjs'],{cwd:stage,encoding:'utf8',windowsHide:true});
  const clean=check();
  assert.equal(clean.status,0,clean.stderr);
  const artifact=JSON.parse(await readFile(toolsPath));
  await comparePeer(root,stage,artifact);
  const impl=path.join(stage,'src/actions/adapt.js');
  const original=await readFile(impl,'utf8');
  await writeFile(impl,original.replace("'library_update'","'unreviewed_edit'"));
  await assert.rejects(comparePeer(root,stage,artifact),/implementation mismatch: src\/actions\/adapt\.js/);
  await writeFile(impl,original);
  const registration=path.join(stage,'electron/ai-registration.mjs');
  const stable=await readFile(registration,'utf8');
  await writeFile(registration,stable+'\n// independent candidate change\n');
  await assert.rejects(comparePeer(root,stage,artifact),/implementation mismatch: electron\/ai-registration\.mjs/);
  await writeFile(registration,stable);
  t.diagnostic('Identical catalogs with differences in handlers or registration code BLOCKED');
  const exerciseBlocked=async(relative,mutate,reason)=>{
    const file=path.join(stage,relative);
    const before=await readFile(file,'utf8'),after=mutate(before);
    assert.notEqual(before,after);
    try{
      await writeFile(file,after);
      await assert.rejects(comparePeer(root,stage,artifact),/implementation mismatch/);
      const result=check();
      assert.notEqual(result.status,0);
      assert.match(result.stderr,reason);
    }finally{await writeFile(file,before);}
    const recovered=check();
    assert.equal(recovered.status,0,recovered.stderr);
  };
  await exerciseBlocked('package.json',text=>text.replace('"app.chaessi.preset"','"app.chaessi.preset.next.review"'),
    /Unexpected desktop application identity/);
  await exerciseBlocked('mcp/package.json',text=>text.replace('"server.mjs"','"different.mjs"'),
    /Stable MCP entry point changed/);
  await exerciseBlocked('src/studio/inputs.json',text=>{
    const schemas=JSON.parse(text);
    const selection=schemas.review_edit_prompt_text.properties.selection;
    delete selection.properties.direction;
    selection.required=selection.required.filter(k=>k!=='direction');
    return JSON.stringify(schemas);
  },/review_edit_prompt_text.*original input changed/);
  await exerciseBlocked('src/studio/history.studio.js',text=>
    text+'\noperations.splice(operations.findIndex(op=>op.name==="delete_history"),1);\n',
    /review_delete_history.*missing call/);
  await exerciseBlocked('src/studio/history.studio.js',text=>
    text+"\nexport const bypassProbe=()=>window.fetch('/api/presets');\n",/Unreviewed action side effect/);
  t.diagnostic('Studio: nested option, pair removal and direct request blocked independently; restored after each');
  const bypass=path.join(stage,'src/ui/fixture-bypass.js');
  await writeFile(bypass,"document.querySelector('#extra').addEventListener('click',()=>fetch('/api/presets',{method:'POST'}));");
  const blocked=check();
  assert.notEqual(blocked.status,0);
  assert.match(blocked.stderr,/Unreviewed UI binding or bypass: src\/ui\/fixture-bypass\.js/);
  await unlink(bypass);
  const restored=check();
  assert.equal(restored.status,0,restored.stderr);
  t.diagnostic('Release CLI: clean PASS, UI-only storage handler BLOCKED, removed PASS');
  await writeFile(app,`<!doctype html><button id="go">Flip</button><output></output><script type="module">
    import {runAction} from '/src/actions/ui.js';
    document.querySelector('button').onclick=async()=>{
      document.querySelector('output').textContent=JSON.stringify(await runAction('fixture_flip',{pixels:[1,2,3,4]}));
    };
    window.call=runAction;
  </script>`);
  const env={SystemRoot:process.env.SystemRoot??'',TMP:stage,TEMP:stage,TMPDIR:stage,HOME:stage,USERPROFILE:stage,
    APPDATA:path.join(stage,'AppData','Roaming'),LOCALAPPDATA:path.join(stage,'AppData','Local'),
    CHAESSI_PRIVATE_TEST_PROFILE:path.join(stage,'profile'),CHAESSI_USER_DATA_DIR:path.join(stage,'profile'),
    CHAESSI_ELECTRON_SERVER:'1',PORT:'0'};
  for(const dir of [env.APPDATA,env.LOCALAPPDATA,env.CHAESSI_USER_DATA_DIR])await mkdir(dir,{recursive:true});
  const run=mode=>spawnSync(process.execPath,[bin,mode],{env,cwd:stage,encoding:'utf8',windowsHide:true});
  // Store one synthetic registration before the first connection. Reuse those
  // exact bytes and the original adapter path after each application update.
  const registrationPath=path.join(stage,'test-registration.json');
  const saved=JSON.stringify({command:process.execPath,args:[path.join(stage,'mcp/server.mjs'),'--actor','Fixture-A']});
  await writeFile(registrationPath,saved);
  const appFile=path.join(stage,'package.json'),lockFile=path.join(stage,'package-lock.json');
  const adapterVersion=JSON.parse(await readFile(path.join(stage,'mcp/package.json'))).version;
  const appVersion=JSON.parse(await readFile(appFile)).version;
  const browser=await chromium.launch({channel:process.env.CI?undefined:'chrome',headless:true,env:{...env,PATH:process.env.PATH}});
  try{
    for(const advanced of [null,false,true]){
      if(advanced!==null){
        const appManifest=JSON.parse(await readFile(appFile)),lock=JSON.parse(await readFile(lockFile));
        const parts=appManifest.version.split('.').map(Number);
        parts[2]++;
        appManifest.version=lock.version=lock.packages[''].version=parts.join('.');
        appManifest.build.buildVersion=appManifest.version+'.0';
        await writeFile(appFile,JSON.stringify(appManifest));
        await writeFile(lockFile,JSON.stringify(lock));
        const sync=spawnSync(process.execPath,['scripts/sync-version.mjs'],{cwd:stage,env,encoding:'utf8',windowsHide:true});
        assert.equal(sync.status,0,sync.stderr);
        await writeFile(samplePath,sample(advanced));
        assert.notEqual(run('--check').status,0);
        const built=run('--write');
        assert.equal(built.status,0,built.stderr);
      }
      assert.equal(run('--check').status,0);
      const expected=JSON.parse(await readFile(toolsPath));
      const help=renderCatalog(expected,{app:'fixture',mcp:'fixture'});
      assert.equal(help.includes('fixture_flip'),advanced!==null);
      assert.equal(help.includes('axis="y"'),advanced===true);
      const server=fork(path.join(stage,'server.mjs'),[],{cwd:stage,execArgv:[],env,silent:true,windowsHide:true});
      const done=once(server,'exit');
      server.stderr.pipe(process.stderr);
      const clients=[];
      try{
        const [{port}]=await once(server,'message',{signal:AbortSignal.timeout(20000)});
        const base='http://127.0.0.1:'+port;
        const connect=async extra=>{
          const client=new Client({name:'contract-qa',version:'1.0.0'});
          const stored=await readFile(registrationPath,'utf8');
          assert.equal(stored,saved);
          const {command,args}=JSON.parse(stored);
          await client.connect(new StdioClientTransport({command,args:[...args,...extra],cwd:stage,env}));
          clients.push(client);return client;
        };
        const full=await connect([]),reader=await connect(['--read-only']);
        const all=await pages(full),limited=await pages(reader);
        assert.deepEqual(all.map(t=>t.name),expected.map(t=>t.name));
        assert.deepEqual(limited.map(t=>t.name),expected.filter(t=>t._meta['chaessi.dev/effect']==='read'&&!/^(?:studio_)?review_/.test(t.name)).map(t=>t.name));
        assert.equal((await reader.callTool({name:'review_edit_prompt_text',arguments:{}})).isError,true);
        const reviewer=await connect(['--read=presets','--review=presets']);
        const reviewNames=(await pages(reviewer)).map(t=>t.name);
        assert.ok(reviewNames.includes('review_edit_prompt_text'));
        assert.ok(!reviewNames.some(name=>/^(?:studio_)?execute_/.test(name)));
        assert.equal((await reviewer.callTool({name:'execute_edit_prompt_text',arguments:{
          request_id:'00000000-0000-4000-8000-000000000000',review_sha256:'0'.repeat(64)}})).isError,true);
        const status=(await reader.callTool({name:'status',arguments:{}})).structuredContent;
        assert.deepEqual(status.tools,limited.map(t=>t.name));
        assert.deepEqual(status.permissions,['read']);
        assert.deepEqual(status.approval_required,[]);
        const repeated=(await reader.callTool({name:'status',arguments:{}})).structuredContent;
        assert.equal(repeated.instance,status.instance);
        assert.equal(status.actor,'Fixture-A');
        assert.equal(status.app_version,JSON.parse(await readFile(appFile)).version);
        assert.equal(status.mcp_version,adapterVersion);
        t.diagnostic('Stable registration: app='+status.app_version+' MCP='+status.mcp_version+' tools='+all.length);
        if(advanced===null){
          assert.equal(status.app_version,appVersion);
          assert(!all.some(t=>t.name==='fixture_flip'));
          continue;
        }
        assert.notEqual(status.app_version,appVersion);
        const listed=all.find(t=>t.name==='fixture_flip');
        assert.equal(listed.inputSchema.properties.axis?.default,advanced?'y':undefined);
        const pixels=[1,2,3,4];
        const invoke=args=>reader.callTool({name:'fixture_flip',arguments:args});
        const reply=await invoke({pixels});
        assert.equal(reply.isError,undefined,reply.content[0].text);
        const result=reply.structuredContent;
        assert.deepEqual(result.pixels,advanced?[3,4,1,2]:[2,1,4,3]);
        assert.equal((await invoke({pixels,axis:'bad'})).isError,true);
        assert.equal((await reader.callTool({name:'workspace_reset',arguments:{}})).isError,true);
        const page=await browser.newPage();
        await page.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort());
        await page.goto(base+'/');
        await page.click('#go');
        await page.waitForFunction(()=>document.querySelector('output').textContent);
        assert.deepEqual(JSON.parse(await page.locator('output').textContent()),result);
        const ui=await page.evaluate(async pixels=>window.call('fixture_flip',{pixels,axis:'x'}).catch(e=>e.type),pixels);
        if(advanced)assert.deepEqual(ui,(await invoke({pixels,axis:'x'})).structuredContent);
        else assert.equal(ui,'invalid_arguments');
        const blocked=await fetch(base+'/api/actions',{method:'POST',headers:{'content-type':'application/json','x-chaessi-action':'1'},body:'{}'});
        assert.equal(blocked.status,403);
        assert.equal(await page.evaluate(async()=> (await fetch('/api/actions',{method:'POST',headers:{'content-type':'application/json','x-chaessi-action':'1'},body:JSON.stringify({name:'status',actor:'fake'})})).status),400);
        await page.close();
        t.diagnostic('option='+advanced+' SDK='+all.length+' read-only='+limited.length+' UI and MCP '+result.pixels.join(','));
      }finally{
        await Promise.all(clients.map(c=>c.close()));
        if(server.connected)server.disconnect();
        await done;
      }
    }
  }finally{await browser.close();}
});
