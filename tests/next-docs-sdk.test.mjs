import test from 'node:test';
import {canonicalInput} from './sdk-input.mjs';
import assert from 'node:assert/strict';
import { fork, execFile } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { checkPage } from '../scripts/next-docs.mjs';
import app from '../package.json' with {type:'json'};
import adapter from '../mcp/package.json' with {type:'json'};
import { catalog } from '../src/automation/engine.js';

test('published read example uses real STDIO, an isolated app and filtered discovery', async t => {
  const folder = await mkdtemp(join(tmpdir(),'docs SDK 시험 '));
  const env = {SystemRoot:process.env.SystemRoot, TEMP:folder, TMP:folder, APPDATA:folder,
    LOCALAPPDATA:folder, USERPROFILE:folder, HOME:folder, CHAESSI_PRIVATE_TEST_PROFILE:folder,
    CHAESSI_NEXT_REVIEW:'1', CHAESSI_USER_DATA_DIR:folder};
  const child = fork(new URL('../server.mjs',import.meta.url),[],{
    cwd:folder, windowsHide:true, silent:true,
    execArgv:['--import',new URL('./mock-401r.mjs',import.meta.url).href],
    env:{...env, PORT:'0', CHAESSI_ELECTRON_SERVER:'1'}
  });
  const exited = once(child,'exit');
  t.after(async()=>{
    if(child.connected) child.disconnect();
    await exited;
    await rm(folder,{recursive:true,force:true});
  });
  child.stderr.pipe(process.stderr);
  await Promise.race([once(child,'message',{signal:AbortSignal.timeout(20000)}),
    exited.then(()=>{throw Error('Fixture stopped before initialization')})]);
  const full = new Client({ name:'documentation-discovery', version:'1.0.0' });
  const transport = new StdioClientTransport({ command:process.execPath,
    args:[fileURLToPath(new URL('../mcp/server.mjs',import.meta.url)),'--actor','docs-discovery'],
    env:{...env, CHAESSI_MCP_READ_ONLY:'0'},cwd:folder });
  try {
    await full.connect(transport);
    assert.equal(full.getServerVersion().version,adapter.version);
    const actual=[];
    let cursor;
    do {
      const page=await full.listTools({cursor});
      actual.push(...page.tools);
      cursor=page.nextCursor;
    } while (cursor);
    const expected=JSON.parse(JSON.stringify(catalog));
    assert.deepEqual(actual.map(t=>t.name).sort(),expected.map(t=>t.name).sort());
    const byName=new Map(actual.map(t=>[t.name,t]));
    for (const tool of expected) {
      const wire=byName.get(tool.name);
      assert.deepEqual({...wire,inputSchema:canonicalInput(wire)},tool,tool.name);
    }
    for (let attempt=0;attempt<2;attempt++){
      const status=await full.callTool({name:'status',arguments:{}});
      assert.ok(!status.isError);
      const value=status.structuredContent;
      assert.equal(value.app_version,app.version);
      assert.equal(value.mcp_version,adapter.version);
      assert.deepEqual(value.tools,actual.map(tool=>tool.name));
    }
    t.diagnostic('App '+app.version+' MCP '+adapter.version+' full list '+actual.length+' status x2');
    for (const lang of ['ko','en','ja']) {
      const page=new URL('../docs/MCP-Developer.'+lang+'.md',import.meta.url);
      const text=(await readFile(page,'utf8')).replaceAll('\r\n','\n');
      for (const call of checkPage(text,expected,page.href)) {
        assert.ok(['status','library_list','list_presets','manual','inspect_tags'].includes(call.name));
        const response=await full.callTool(call);
        assert.ok(!response.isError,call.name);
        assert.deepEqual(JSON.parse(response.content[0].text),response.structuredContent);
      }
    }
  } finally {
    await full.close();
  }
  for(const filter of [null,'status']) {
    const {stdout}=await promisify(execFile)(process.execPath,
      [fileURLToPath(new URL('../docs/mcp-read-check.mjs',import.meta.url))],{
        cwd:folder, windowsHide:true, timeout:30000,
        env:filter ? {...env,CHAESSI_MCP_TOOLS:filter} : env
      });
    const count=filter ? 1 : catalog.filter(t=>t._meta['chaessi.dev/effect']==='read'&&!/^(?:studio_)?review_/.test(t.name)).length;
    assert.match(stdout,new RegExp('tools: '+count+','));
    assert.ok(stdout.includes("app: '"+app.version+"'"));
    assert.ok(stdout.includes("mcp: '"+adapter.version+"'"));
    t.diagnostic('Read-only list '+count+' status x2');
    assert.ok(stdout.includes('listedPresets: '+String(!filter)));
  }
});
