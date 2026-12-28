import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { AjvJsonSchemaValidator } from '@modelcontextprotocol/sdk/validation/ajv';

const script = fileURLToPath(new URL('../mcp/server.mjs', import.meta.url));
const reference = JSON.parse(await readFile(new URL('../mcp/tools.json', import.meta.url), 'utf8'));
const digest = createHash('sha256').update(JSON.stringify(reference)).digest('hex');
const client = new Client({ name: 'preset-read-check', version: '1.0.0' });
const env = {};
for (const key of ['CHAESSI_PRIVATE_TEST_PROFILE','CHAESSI_NEXT_REVIEW','CHAESSI_MCP_TOOLS']) {
  if (process.env[key]) env[key] = process.env[key];
}
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [script, '--actor', 'assistant-a', '--read-only'],
  env
});
try {
  await client.connect(transport);
  assert.ok(client.getServerCapabilities()?.tools);
  const tools = [];
  let cursor;
  do {
    const page = await client.listTools({ cursor });
    tools.push(...page.tools);
    cursor = page.nextCursor;
  } while (cursor);
  const validator = new AjvJsonSchemaValidator();
  const byName = new Map(tools.map(t => [t.name, t]));
  assert.equal(byName.size, tools.length);
  for (const tool of tools) {
    assert.equal(tool._meta?.['chaessi.dev/effect'], 'read');
    assert.deepEqual(tool, reference.find(t => t.name === tool.name));
  }
  async function read(name, args = {}) {
    const tool = byName.get(name);
    assert.ok(tool && ['status', 'library_list'].includes(name), 'Check access for ' + name);
    assert.ok(validator.getValidator(tool.inputSchema)(args).valid);
    const result = await client.callTool({ name, arguments: args });
    if (result.isError) throw Error(JSON.parse(result.content[0].text).type);
    assert.ok(validator.getValidator(tool.outputSchema)(result.structuredContent).valid);
    assert.ok(JSON.stringify(result.structuredContent) === result.content[0].text);
    return result.structuredContent;
  }
  const first = await read('status');
  const second = await read('status');
  for (const key of ['actor','app_version','mcp_version','app_instance','mcp_instance','contract_version']) {
    assert.ok(first[key] && first[key] === second[key], key);
  }
  assert.ok(first.connected && second.connected && first.mcp_instance === first.instance);
  assert.equal(first.contract_version, digest);
  assert.equal(first.actor, 'assistant-a');
  if (byName.has('library_list')) {
    const { total } = await read('library_list', { kind: 'preset', limit: 1 });
    assert.ok(Number.isInteger(total) && total >= 0);
    if (env.CHAESSI_PRIVATE_TEST_PROFILE && env.CHAESSI_NEXT_REVIEW === '1') {
      const history = await read('library_list',{kind:'history',limit:1});
      assert.match(history.list_hash,/^[a-f0-9]{64}$/);
      assert.ok(history.snapshot);
    }
  }
  console.log({ app: first.app_version, mcp: first.mcp_version,
    tools: tools.length, listedPresets: byName.has('library_list') });
} finally {
  await client.close();
}
