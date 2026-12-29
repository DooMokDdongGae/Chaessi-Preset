// node --test tests/404-distribution.test.mjs
// Optionally set PRESET_EXTRACTED to a trusted, already extracted ZIP root.
// The STDIO probe uses its own empty profile and never starts the desktop app.
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {listAllTools} from '../scripts/package-review-tools.mjs';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {assemble,makeZip} from '../scripts/package-404-distribution.mjs';
import {collectDependencies} from '../scripts/package-dependencies.cjs';

const version=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url))).version;
const temp = t => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(),'배포 시험-'));
  t.after(() => fs.rmSync(folder,{recursive:true,force:true,maxRetries:4}));
  return folder;
};
test('distribution mode is explicit and production cannot omit publisher signatures', async t => {
  const folder = temp(t);
  const output = path.join(folder,'out');
  for (const args of [[],['--publisher-root-base64'],['--qa-unsigned','other']]) {
    await assert.rejects(assemble([folder,output,...args]), /Specify/);
  }
  const app = path.join(folder,'win-unpacked/resources/app');
  fs.mkdirSync(app,{recursive:true});
  fs.writeFileSync(path.join(app,'package.json'),JSON.stringify({version}));
  fs.writeFileSync(path.join(folder,'win-unpacked','Chaessi Preset.exe'),'empty fixture');
  await assert.rejects(assemble([folder,output,'--publisher-root-base64',Buffer.alloc(32).toString('base64')]),/ENOENT/);
  assert.equal(fs.existsSync(output),false);
});
test('ZIP is byte-stable when file timestamps change',{skip:process.platform!=='win32'}, t => {
  const folder = temp(t);
  const source = path.join(folder,'stage');
  fs.mkdirSync(path.join(source,'mcp'),{recursive:true});
  const data = path.join(source,'mcp/한글 공백.txt');
  fs.writeFileSync(data,'Windows x64\n');
  fs.writeFileSync(path.join(source,'LICENSE'),'test');
  const first = path.join(folder,'first.zip'), second = path.join(folder,'second.zip');
  const prefix='Chaessi-Preset-'+version;
  makeZip(source,first,prefix);
  assert.ok(fs.readFileSync(first).includes(Buffer.from(prefix+'/mcp/한글 공백.txt')));
  fs.utimesSync(data,new Date(2001,0,1),new Date(2001,0,1));
  makeZip(source,second,prefix);
  assert(fs.readFileSync(first).equals(fs.readFileSync(second)));
});
test('folder MCP reports a missing app and lists all tools through the isolated app server',
  {skip:!process.env.PRESET_EXTRACTED,timeout:30000}, async t => {
    const folder = temp(t);
    const mcp = path.resolve(process.env.PRESET_EXTRACTED,'mcp');
    const app = path.resolve(process.env.PRESET_EXTRACTED,'resources/app');
    assert.ok(fs.statSync(path.resolve(process.env.PRESET_EXTRACTED,'Chaessi Preset.exe')).isFile());
    const json=file=>JSON.parse(fs.readFileSync(file,'utf8'));
    const manifest=json(path.join(app,'mcp/package.json'));
    assert.equal(json(path.join(app,'package.json')).version,version);
    assert.equal(manifest.version,version);
    assert.deepEqual(json(path.join(mcp,'package.json')),manifest);
    const expected=json(path.join(app,'mcp/tools.json'));
    assert.equal(expected.length,213);
    assert.deepEqual(expected,json(path.join(mcp,'tools.json')));
    assert.deepEqual(expected,json(new URL('../mcp/tools.json',import.meta.url)));
    const runtime=collectDependencies(app);
    assert(runtime.has('node_modules/sharp'));
    assert(!runtime.has('node_modules/electron'));
    const packages = collectDependencies(app,{manifest});
    assert(packages.has('node_modules/@modelcontextprotocol/sdk'));
    assert(!packages.has('node_modules/electron'));
    assert(!packages.has('node_modules/sharp'));
    const client = new Client({name:'distribution-check',version:'1.0.0'});
    const env={CHAESSI_PRIVATE_TEST_PROFILE:folder,APPDATA:folder,LOCALAPPDATA:folder,USERPROFILE:folder,
      HOME:folder,TEMP:folder,TMP:folder,NODE_OPTIONS:'',NODE_PATH:'',SystemRoot:process.env.SystemRoot};
    const transport = new StdioClientTransport({
      command:process.execPath,
      args:['--no-global-search-paths',path.join(mcp,'server.mjs'),'--actor','검사-01'],
      cwd:folder,
      env,
    });
    try {
      await client.connect(transport);
      assert.equal(client.getServerVersion().version,version);
      assert.deepEqual(await listAllTools(client),[]);
      const result = await client.callTool({name:'status',arguments:{}});
      assert.equal(result.isError,true);
      assert.equal(JSON.parse(result.content[0].text).type,'connection_failed');
      const child=fork(path.join(app,'server.mjs'),[],{cwd:app,silent:true,windowsHide:true,
        env:{...env,PORT:'0',CHAESSI_ELECTRON_SERVER:'1',CHAESSI_USER_DATA_DIR:folder}});
      const stopped=once(child,'exit');
      try {
        await once(child,'message',{signal:AbortSignal.timeout(15000)});
        const tools=await listAllTools(client);
        assert.deepEqual(tools.map(t=>t.name),expected.map(t=>t.name));
      } finally {
        if(child.connected)child.disconnect();
        await stopped;
      }
    } finally { await client.close(); }
  });
