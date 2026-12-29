# Chaessi Preset MCP · Developer reference

[한국어](MCP-Developer.ko.md) · [English](MCP-Developer.en.md) · [日本語](MCP-Developer.ja.md)

[Connect AI](MCP.en.md) · [Developer guide](MCP-Developer.en.md) · [Update and recovery](UPDATING.en.md)

[UI ↔ MCP](MCP-Catalog.md) · [JSON Schema](../mcp/tools.json)

## Connection and permissions

**Chaessi Preset 5.0.1 · MCP 5.0.1**

The Windows x64 release comes only as a portable folder. Extract the entire ZIP once, then run `Chaessi Preset.exe` directly in `Chaessi-Preset-5.0.1`. Launching the app does not extract it again. Keep the executable together with `resources`, `mcp` and all other files. Keep the same actor, permissions, fixed `mcp/server.mjs` path and Windows account. Never register a temporary path.

The full catalog has 213 calls. Each connection sees its own authorized subset. Call `status` twice on the same connection to check `app_version` and `mcp_version`, then read every page of `tools/list`. Plain `--read-only` lists 72 calls. Additional restrictions can reduce that count.

**Connect AI** manages the initial registration where supported. The diagnostic command uses Node.js 24 with `mcp/server.mjs --actor assistant-a --read-only` at the stable root. This restricts the connection to `read`, excluding even `online` account queries. A comma-separated `CHAESSI_MCP_TOOLS` narrows access further. Both adapter and app check permissions on calls.

Pass `--actor` at startup. The same ID shares an editor and request IDs. For a direct connection, use 1–48 NFC Unicode code points. Begin with a letter or decimal digit. Subsequent characters may include combining marks, hyphens or underscores. Names are case sensitive. Reserved names, path separators and default-ignorable characters are excluded. See [validation rules](../mcp/actor.mjs).

The official SDK handles initialization and capability exchange over STDIO. Send one UTF-8 JSON-RPC message per line. Reserve stdout for protocol data. Follow `nextCursor` on `tools/list` and refresh on a list change notification. Use the available subset, `inputSchema`, `outputSchema` and policies in `_meta["chaessi.dev/action"]`. Annotations grant no authority. On a compatibility error stop calls, restore a matching app/server pair and reconnect.

## App settings

Send an empty object to `desktop_get` to read tray behavior (`closeToTray`), sign-in startup (`launchAtLogin`), availability (`loginAvailable`), simulation (`simulated`) and display language (`language`). Send one `key` and `value` to `desktop_edit`. Use booleans for tray and sign-in options and `ko`, `en` or `ja` for language. Each change requires approval in the app. Read back the result. Changes affect all actors and have no Undo entry. Stop on errors or unavailable sign-in startup. Simulated results leave Windows settings untouched.

## Read examples

The [SDK example](mcp-read-check.mjs) checks status twice on one connection and reads at most one full preset listing when permitted. Only in the isolated test, it also checks the history list hash and snapshot. It prints no saved content. From the source root run `node --test tests/next-docs-sdk.test.mjs` to test two read scopes against an isolated app. Each line below is an independent `tools/call` params object.

```jsonl
{"name":"status","arguments":{}}
{"name":"library_list","arguments":{"kind":"preset","limit":1}}
{"name":"list_presets","arguments":{"kind":"full","limit":1}}
{"name":"inspect_tags","arguments":{"text":"  rain, 1.1::light::, rain"}}
{"name":"manual","arguments":{"language":"en"}}
```

Success returns matching JSON in the first text block and `structuredContent`, followed by image blocks when applicable. For `isError` check `type` and `message` in the text JSON. In `status`, `app_version` and `mcp_version` identify products, `app_instance` identifies the running app, `mcp_instance` and legacy `instance` identify the adapter process, and `contract_version` identifies the full registry. Check stability across two calls on one connection. Release it with `client.close()`.

## Editing and costs

- Pass `revision` from `workspace_get` as `expected_revision`. `workspace_batch` applies 1–128 commands in order. Failure rolls back the batch. Undo reverses a successful batch in one step. Reread after conflicts. `preset_apply` loads prompts and cards by default. Set `include_settings` to restore settings too. Save just the prompts with `prompt_only` in `library_create`.
- Use `generation_preview` for the first image and total ceiling. `raw` skips random groups, Wildcard expansion and automatic quality and UC additions. Preserve weights and spaces and follow the model’s token rules. Send matching conditions, single-use `preview_id`, unique `request_id`, `count` and `max_anlas` to `generation_submit`. Automatic seeds, random choices and sequential selections may change on later images.
- `image_plan` and `plan_references` give local estimates. `image_prepare` may query the account. `image_run` requires `prepared_id` and a fresh `request_id`. Respect the scope and lifetime of consent for saves, changes and deletions. Stop on denial, expiry or changed conditions.
- When you ask an AI to generate or edit images, your request authorizes the Anlas needed for that work. There is no extra cost prompt, even for the first image, whether the cost is zero or higher. Estimates, actual usage and your balance remain available. Paid operations spend real Anlas. Specify free-only work if needed. The AI must respect your spending and quantity limits and do only what you request.
- Do not wait for cost approval on `generation_submit`, `image_run`, `execute_generate_image` or `execute_image_operation`. Keep checking reviews, required identifiers such as `prepared_id`, expiry, single use and access. Do not submit if you cannot establish that a free-only or budget limit will be met. Local file writes by `execute_composite_inpaint` and `studio_execute_composite_inpaint` still require save approval. Later generative editing requested by the user needs no additional cost approval.
- Connecting alone does not request any image work. Shared saves, edits, deletions and settings changes still need app approval. AI clients retain their own permission checks.
- Poll `job_status` by job ID or `request_id` with backoff until terminal. Use `generation_ids` for partial results. Changing the payload for the same actor and ID is a conflict. Check receipts even after restarting. Do not automatically resend uncertain work. `job_cancel` cannot reverse charges already incurred.

## Originals and derivatives

`history_images` returns originals in order. Available roles below vary by record. Check counts with `library_get`, then select `asset` and zero-based `index`. For `history_chunk` decode each base64 segment and advance offset by its decoded length. Check total bytes and SHA-256. `preview=true` produces a metadata-free PNG on white up to 512 px. For bulk export pass unfiltered `library_list` values `total` and `list_hash` as `expected_count` and `expected_list_hash` to `history_export`. Use `expected_snapshot` on subsequent pages.

`review_composite_inpaint` checks equal-sized background, foreground and mask inputs. `execute_composite_inpaint` takes the `review_id` or the matching `request_id` and `review_sha256` pair. Use the review once within five minutes. For flexible edits transform the foreground in `composite_edit` and inspect `composite_read`. Pass the current composite `revision` as `expected_revision` to `composite_save`. Reuse the `history_id` from `composite_save` in `image_source` or reopen it via `restore_id`. Keep originals separate. Local compositing and paid inpainting are independent steps.

`image` · `source` · `requestSource` · `mask` · `generationMask` · `manualMask` · `applyMask` · `reference` · `variant`

## Migrating existing workflows

| Goal | Calls and constraints |
|---|---|
| Check prompts | `inspect_tags` uses end-exclusive UTF-16 ranges. Pass `text` to `wildcard_preview` to inspect choices without advancing the sequence. |
| Search and restore | `categories` in `library_list` matches a union. Send the last `updated_at` to `library_update`. Use `patch` for a partial edit or `revision_id` to restore a revision. |
| Inspect the generation mask | Use `prepare_inpaint_mask` or `image_read` with `from` set to `generationMask` to inspect padding and 8-pixel alignment. |
| Work folder | `list_workspace_images` lists file IDs and pair ZIP entries. Read bytes via `workspace_read` and save a new file via `workspace_export`. Do not supply arbitrary paths. |
| Help | `manual` returns contents and image IDs for a language. Add `chapter` for the full entry. |

Shared saves and deletion require consent. Consult each policy for temporary actor edits and cancellation. After restart, `unknown` or `delivery_unknown` indicates uncertain delivery. Check records and balance before considering any fresh request ID.

[MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) · [STDIO](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) · [SDK](https://github.com/modelcontextprotocol/typescript-sdk) · [QA](Release-checks.md)

## Review and commit a saved full preset

These examples show the request shape only. Plain `--read-only` excludes reviews. Use `--read=presets --review=presets` for review access. Add `--execute=presets` only for an authorized execution connection. Check the app policy and `tools/list`. Every dependency in `requires` must also be allowed.

1. Find a full preset with `list_presets` and read it with `get_preset`. Set `"kind":"full"` in both calls. The default is `character`. Substitute its ID and current `selection.value`. This inserts text at the start of the positive base prompt. Supply `character_id` for a character or set `field` to `negative` for the negative prompt. Offsets use UTF-16 code units. Omit the selection to append on a new line.

```json
{"name":"review_edit_prompt_text","arguments":{"id":"fixture_preset","field":"positive","mode":"insert","value":"rain, ","selection":{"value":"blue sky","start":0,"end":0,"direction":"none"}}}
```

2. Show the review to the user. Review makes no changes or external requests. Stop when `executable` is false. Otherwise replace both dummy values with `request_id` and `review_sha256` from that same response. Use the same actor and connection once within five minutes before `expires`. Check the approval prompt in the app.

```json
{"name":"execute_edit_prompt_text","arguments":{"request_id":"00000000-0000-4000-8000-000000000000","review_sha256":"0000000000000000000000000000000000000000000000000000000000000000"}}
```

3. Check `committed` and `result_sha256`, then read back the preset. After denial, expiry, reconnection or changed content, stop automatic retries. Check the current state and review again if needed.

Seven names already exist. These aliases accept the earlier request formats. Keep review and execution in the same family.

`studio_inspect_tags`, `studio_plan_references`, `studio_list_workspace_images`, `studio_review_composite_inpaint`, `studio_execute_composite_inpaint`, `studio_manual`, `studio_job_status`
