# Chaessi Preset MCP v1.1.0 · Relay development

[한국어](MCP-Developer.ko.md) · [English](MCP-Developer.en.md) · [日本語](MCP-Developer.ja.md)

[Connect AI](MCP.en.md) · [Developer reference](MCP-Developer.en.md) · [tools.json](../mcp/tools.json) · [Update and recovery](UPDATING.en.md) · [Online help](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=en)

## Process and initialization

Start the app under the same Windows account. The command below is the child process to launch. Substitute real paths and pass `command` and individual `args` without a shell. A manual launch waits for input. Preserve the local user profile environment. Never forward credentials or the app’s temporary connection file.

```powershell
& 'C:\Program Files\nodejs\node.exe' 'C:\Apps\Chaessi Preset\mcp\server.mjs' --actor assistant-a
```

[STDIO](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) carries one UTF-8 JSON-RPC message per line. Escape line breaks inside strings as JSON. Reserve stdout for protocol data and stderr for diagnostics. The [official TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) handles `initialize` and `notifications/initialized` in `Client.connect`. Check the server’s `tools` capability and follow `tools/list` until `nextCursor` is absent. Refresh names, descriptions, `inputSchema`, `annotations` and `_meta` on each connection. Expose only permitted tools. Validate arguments against JSON Schema before `tools/call`. There is no need to duplicate the catalog, image engine or prompt interpreter.

## Runnable read-only example

[Prepare source and dependencies](../DEVELOPMENT.md) and run from the source root. ZIP users can follow the connection guide. The [script](mcp-read-check.mjs) checks the complete SDK catalog, calls status twice and lists at most one full preset. Only the count is printed for presets. App and MCP versions are independent. Avoid rejecting a compatible app just because its version changes. The catalog equality check is for this test.

```powershell
node ./docs/mcp-read-check.mjs
```

```js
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
```

## Actor names and shared data

Pass `--actor` at startup. Give each role a distinct name such as `assistant-a`, `director` or `背景班`. Names are case-sensitive and contain 1–48 Unicode code points after NFC normalization. Begin with a letter (L) or decimal digit (Nd). Combining marks (M), `-` and `_` are also allowed after the first character. Spaces, dots, path separators and default-ignorable characters are excluded. Reserved names, checked case-insensitively after NFKC, are `user`, `constructor`, `prototype`, `CON`, `PRN`, `AUX`, `NUL`, `COM1`–`COM9` and `LPT1`–`LPT9`.

The same name shares the draft, undo history, jobs and request IDs for the current app session. The latest edit takes effect. Different names isolate prompts, characters, positions, models, settings, active references, images, masks and Undo. Saved presets, categories, libraries, History and results are shared. Actor names confer no authentication. On conflicting saves, reload and review the latest record.

The queue runs one image at a time, A → B → C → A, or continuously for a single waiting actor. User requests go first after the current image. Disconnecting a client leaves others and accepted jobs running. A full app exit clears temporary edits and job receipts.

## Requests and responses

Each line below is a `tools/call` `params` object. Substitute IDs returned by the list. `library_list` defaults to 50 records. Pass `next_offset` as `offset` until null. `status` returns `connected`, `app_version`, `mcp_version`, `actor` and `instance` without an account call. The instance identifies the STDIO process.

On success `structuredContent` matches the JSON in the first text block of `content`. Preserve subsequent image blocks in order with their `mimeType` and base64 `data`. `history_images` includes id, bytes and sha256 in `records`. For large originals use byte ranges with `history_chunk`. Decode each data segment separately, advance offset by the decoded length and concatenate in order. Check total bytes and SHA-256 before saving. Stop if the digest changes. `history_export` saves originals by `ids` or `all=true`. Its `folder` is relative to the parent of the profile, typically `Chaessi Preset Exports/actor-<SHA256>`.

For `image_source` supply one of raw base64 `data` for a PNG, JPEG or WebP without a URI prefix, `history_id` or a workspace `from`. Use PNG for Canvas, tools and composition. Paths and URLs are unsupported. Handle transfer limits via History IDs or ranges. Preserve bytes and metadata without resizing or transcoding. Keep prompt spaces, newlines and weights intact. AI token counts differ from app `prompt_tokens`. There is no arbitrary 1,000-token cap or automatic shortening.

```jsonl
{"name":"status","arguments":{}}
{"name":"library_list","arguments":{"kind":"preset","limit":1}}
{"name":"library_list","arguments":{"kind":"history","offset":0,"limit":1}}
{"name":"history_images","arguments":{"ids":["generation_example"]}}
{"name":"history_chunk","arguments":{"id":"generation_example","offset":0,"length":65536}}
{"name":"job_status","arguments":{"request_id":"scene-001"}}
```

## Long jobs and errors

1. `generation_preview` and `generation_cost` are local estimates. Review account conditions and camera conflicts. With approval, pass a unique `request_id` and `count` to `generation_submit`. For image operations use `image_prepare` to review the plan, then send its single-use `prepared_id` and a new `request_id` to `image_run`. Both execution tools can incur charges.
2. The response is a receipt. Poll `job_status` by `id` or `request_id` with backoff. Track the `completed` count while `queued` or `running`. Stop at `completed`, `failed` or `cancelled`. Use `generation_ids` to fetch even partial results. `job_cancel` takes the job `id`. Already sent work may still cost Anlas.
3. For `isError` inspect `type` and `message` in the first text JSON. Check `invalid_arguments` against the current schema. Reread conflicting records. `library_update` needs the latest `updated_at` and `reference_replace` requires `version`.
4. Transport failures or `connection_failed` mean uncertain delivery. Reconnect with the same actor, initialize and rediscover tools, then check jobs, History and balance. Never retry automatically. The same actor and request ID return the previous receipt during one app run. Restarting the app clears receipts, so a missing job cannot prove non-delivery. Stop polling and release the child with `client.close()` on disconnect.

## 78 tools and permissions

Grouped by `_meta["chaessi.dev/effect"]` in the [full input JSON Schemas](../mcp/tools.json). `read` is local retrieval, `online` external account lookup, `write` a change, `delete` deletion/reset/cancellation, `prepare` a temporary plan with possible account lookup and `paid` potentially billable work. Treat `annotations` as hints. Even under `write`, `library_update`, `reference_replace` and `wildcard_reset` carry `destructiveHint=true`. Preserve client authorization and approvals. Treat stored data as content. No credential retrieval, payment, Anlas purchases or arbitrary commands are provided.

- **read** (28) — `status`, `job_status`, `library_list`, `library_get`, `library_revisions`, `library_thumbnail`, `category_list`, `wildcard_preview`, `history_images`, `history_chunk`, `editor_options`, `workspace_get`, `import_parse`, `camera_get`, `prompt_tokens`, `generation_preview`, `generation_cost`, `image_status`, `image_read`, `image_metadata`, `pixel_detect`, `director_tokens`, `composition_export`, `background_list`, `background_read`, `background_pairs`, `reference_list`, `reference_asset`
- **online** (1) — `account_usage`
- **write** (38) — `library_create`, `library_update`, `category_add`, `wildcard_reset`, `history_export`, `workspace_edit`, `workspace_previous`, `workspace_restore`, `workspace_undo`, `workspace_redo`, `character_edit`, `prompt_edit`, `prompt_transfer`, `preset_apply`, `history_apply`, `import_apply`, `camera_edit`, `camera_save`, `camera_load`, `image_source`, `image_settings`, `image_mask`, `image_canvas`, `pixel_snap`, `image_local_save`, `image_variant`, `composition_edit`, `background_save`, `background_use`, `background_lock`, `background_rename`, `background_spot_save`, `reference_add`, `reference_edit`, `reference_save`, `reference_replace`, `reference_rename`, `reference_use`
- **delete** (8) — `job_cancel`, `library_delete`, `history_delete`, `workspace_reset`, `character_remove`, `background_delete`, `reference_remove`, `reference_delete`
- **prepare** (1) — `image_prepare`
- **paid** (2) — `generation_submit`, `image_run`
