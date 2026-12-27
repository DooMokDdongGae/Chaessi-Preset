import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { AjvJsonSchemaValidator } from '@modelcontextprotocol/sdk/validation/ajv';

const script = fileURLToPath(new URL('../mcp/server.mjs', import.meta.url));
const reference = JSON.parse(await readFile(new URL('../mcp/tools.json', import.meta.url), 'utf8'));
const client = new Client({ name: 'preset-read-check', version: '1.0.0' });
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [script, '--actor', 'assistant-a']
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
  assert.deepEqual(tools, reference, 'Check server and tools.json versions');
  const validator = new AjvJsonSchemaValidator();
  const byName = new Map(tools.map(tool => [tool.name, tool]));
  assert.equal(byName.size, tools.length);
  async function read(name, args = {}) {
    const tool = byName.get(name);
    assert.ok(['status', 'library_list'].includes(name));
    assert.equal(tool?._meta?.['chaessi.dev/effect'], 'read');
    assert.ok(validator.getValidator(tool.inputSchema)(args).valid);
    const result = await client.callTool({ name, arguments: args });
    if (result.isError) throw Error(JSON.parse(result.content[0].text).type);
    assert.deepEqual(result.structuredContent, JSON.parse(result.content[0].text));
    return result.structuredContent;
  }
  const first = await read('status');
  const second = await read('status');
  assert.ok(first.connected && first.instance && first.instance === second.instance);
  assert.equal(first.actor, 'assistant-a');
  const { total } = await read('library_list', { kind: 'preset', limit: 1 });
  assert.ok(Number.isInteger(total) && total >= 0);
  console.log({ app: first.app_version, mcp: first.mcp_version,
    actor: first.actor, tools: tools.length, presets: total });
} finally {
  await client.close();
}
