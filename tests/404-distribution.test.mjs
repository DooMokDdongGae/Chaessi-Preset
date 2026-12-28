// node --test tests/404-distribution.test.mjs
// Optionally set PRESET_EXTRACTED to a trusted, already extracted ZIP root.
// The STDIO probe uses its own empty profile and never starts the desktop app.
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {listAllTools} from '../scripts/package-review-tools.mjs';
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
  fs.writeFileSync(path.join(folder,'Chaessi-Preset-v'+version+'-x64.exe'),'empty fixture');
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
  makeZip(source,first);
  fs.utimesSync(data,new Date(2001,0,1),new Date(2001,0,1));
  makeZip(source,second);
  assert(fs.readFileSync(first).equals(fs.readFileSync(second)));
});
test('standalone MCP starts, lists the catalog and reports a missing desktop app',
  {skip:!process.env.PRESET_EXTRACTED,timeout:30000}, async t => {
    const folder = temp(t);
    const mcp = path.resolve(process.env.PRESET_EXTRACTED,'mcp');
    const packages = collectDependencies(mcp);
    assert(packages.has('node_modules/@modelcontextprotocol/sdk'));
    assert(!packages.has('node_modules/electron'));
    assert(!packages.has('node_modules/sharp'));
    const client = new Client({name:'distribution-check',version:'1.0.0'});
    const transport = new StdioClientTransport({
      command:process.execPath,
      args:['--no-global-search-paths',path.join(mcp,'server.mjs'),'--actor','검사-01'],
      cwd:folder,
      env:{CHAESSI_PRIVATE_TEST_PROFILE:folder,APPDATA:folder,LOCALAPPDATA:folder,USERPROFILE:folder,
        HOME:folder,TEMP:folder,TMP:folder,NODE_OPTIONS:'',NODE_PATH:''},
    });
    try {
      await client.connect(transport);
      assert.equal(client.getServerVersion().version,'1.1.0');
      const tools = await listAllTools(client);
      const expected = JSON.parse(fs.readFileSync(path.join(mcp,'tools.json'),'utf8'));
      assert.deepEqual(tools.map(t=>t.name),expected.map(t=>t.name));
      assert(tools.length>=78);
      const result = await client.callTool({name:'status',arguments:{}});
      assert.equal(result.isError,true);
      assert.equal(JSON.parse(result.content[0].text).type,'connection_failed');
    } finally { await client.close(); }
  });
