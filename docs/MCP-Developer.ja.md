# Chaessi Preset MCP v1.1.0 · 中継の開発

[한국어](MCP-Developer.ko.md) · [English](MCP-Developer.en.md) · [日本語](MCP-Developer.ja.md)

[AI 接続ガイド](MCP.ja.md) · [開発者向け仕様](MCP-Developer.ja.md) · [tools.json](../mcp/tools.json) · [更新と復旧](UPDATING.ja.md) · [オンラインヘルプ](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=ja)

## プロセスと初期化

同じ Windows アカウントで先にアプリを起動します。以下はクライアントが起動する子プロセスです。実際のパスに置き換え、シェルを介さず `command` と個別の `args` を渡します。手動起動では入力待ちになります。ユーザープロファイルの環境を保持し、一時接続ファイルや認証情報は転送しないでください。

```powershell
& 'C:\Program Files\nodejs\node.exe' 'C:\Apps\Chaessi Preset\mcp\server.mjs' --actor assistant-a
```

[STDIO](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) では UTF-8 JSON-RPC を1行1メッセージで送り、文字列内の改行は JSON でエスケープします。stdout は通信専用、診断は stderr に送ります。[公式 TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) の `Client.connect` が `initialize` と `notifications/initialized` を処理します。サーバーの `tools` 機能を確認し、`nextCursor` がなくなるまで `tools/list` を取得します。接続ごとに名前・説明・`inputSchema`・`annotations`・`_meta` を更新します。許可済みのツールだけ公開し、引数を JSON Schema で検証して `tools/call` に渡します。ツール一覧や生成エンジン、プロンプト解釈の再実装は不要です。

## 実行できる読み取り例

[ソースと依存関係を準備](../DEVELOPMENT.md) し、ソースのルートで実行します。ZIP の利用者は接続ガイドを参照してください。[スクリプト](mcp-read-check.mjs) は SDK で全仕様を照合し、状態を2回、全体プリセットを最大1件取得します。プリセットの出力は総数だけです。アプリと MCP の版は独立しています。アプリの版だけで互換性を拒否しないでください。仕様の一致確認はこの試験用です。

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

## 作業者名と共有範囲

起動時に `--actor` が必要です。`assistant-a`、`director`、`背景班` など役割ごとに別の名前を付けます。NFC 正規化後の Unicode コードポイントで1～48文字、大文字と小文字を区別します。先頭は文字（L）か十進数字（Nd）、2文字目以降は結合記号（M）・`-`・`_` も使用できます。空白・ドット・パス区切り・既定で無視される文字は不可です。NFKC 正規化後に大文字と小文字を区別せず、`user`、`constructor`、`prototype`、`CON`、`PRN`、`AUX`、`NUL`、`COM1`～`COM9`、`LPT1`～`LPT9` は予約されています。

同じ名前ではアプリの起動中、下書き・取り消し履歴・ジョブ・リクエスト ID を共有し、最後の編集が反映されます。別名ならプロンプト・人物・座標・モデル・設定・適用中の参照・画像・マスク・取り消し履歴が独立します。保存済みプリセット・分類・ライブラリ・履歴・結果は共通です。名前は認証には使えません。保存時に競合したら最新版を読み直して確認します。

生成は A → B → C → A の順に1枚ずつ、待機中の作業者が1人なら連続で処理します。現在の1枚が終わるとユーザーの依頼が優先されます。接続を切っても他の作業者や受付済みの処理は継続します。アプリの完全終了で一時編集と受付記録は消えます。

## 要求と応答

以下は1行ごとに `tools/call` の `params` です。ID は一覧で取得した値に置き換えます。`library_list` の既定は50件です。`next_offset` を `offset` として渡し、null で終了します。`status` はアカウントに接続せず `connected`、`app_version`、`mcp_version`、`actor`、`instance` を返します。instance は STDIO プロセスを示します。

成功時の `structuredContent` は `content` の先頭の text 内の JSON と同じです。以降の image ブロックの順序と `mimeType`・base64 `data` を保ちます。`history_images` の `records` には id・bytes・sha256 が入ります。大きな原画は `history_chunk` でバイト範囲を読み、各 data を個別にデコードします。復号したバイト数だけ offset を進め、順番に結合して総 bytes と SHA-256 が一致した場合のみ保存します。ハッシュが変われば中断します。`history_export` は `ids` または `all=true` で原画を保存します。`folder` はプロファイルの親からの相対位置 `Chaessi Preset Exports/actor-<SHA256>` です。

`image_source` には PNG・JPEG・WebP の接頭辞なし base64 `data`、`history_id`、編集領域の `from` の1つを渡します。Canvas・画像ツール・合成には PNG を使います。パスや URL は使えません。転送制限には履歴 ID や範囲取得を使い、縮小や再エンコードを避けて原画とメタデータを保ちます。プロンプトの空白・改行・重みを維持します。AI とアプリの `prompt_tokens` は異なります。独自の1,000トークン制限や自動短縮はありません。

```jsonl
{"name":"status","arguments":{}}
{"name":"library_list","arguments":{"kind":"preset","limit":1}}
{"name":"library_list","arguments":{"kind":"history","offset":0,"limit":1}}
{"name":"history_images","arguments":{"ids":["generation_example"]}}
{"name":"history_chunk","arguments":{"id":"generation_example","offset":0,"length":65536}}
{"name":"job_status","arguments":{"request_id":"scene-001"}}
```

## 長時間ジョブとエラー

1. `generation_preview` と `generation_cost` はローカルの見積もりです。アカウント条件とカメラの競合を確認し、承認後に `generation_submit` に固有の `request_id` と `count` を渡します。画像処理では `image_prepare` で確認した使い切りの `prepared_id` と新しい `request_id` を `image_run` に渡します。どちらの実行ツールも課金の可能性があります。
2. 応答は受付記録です。`job_status` に `id` または `request_id` を渡し、間隔を延ばしながら確認します。`queued`・`running` では `completed` の件数を確認し、`completed`・`failed`・`cancelled` で止めます。一部成功した結果も `generation_ids` から取得します。`job_cancel` にはジョブ `id` が必要です。送信済み処理は課金される場合があります。
3. `isError` なら先頭の text JSON の `type`・`message` を確認します。`invalid_arguments` は最新仕様と照合し、保存競合は再取得して解決します。`library_update` には最新の `updated_at`、`reference_replace` には `version` が必要です。
4. 通信例外や `connection_failed` では受付の有無が不明です。同じ作業者で再接続し、初期化・ツール確認後にジョブ・履歴・残高を調べます。自動再送は禁止です。同じアプリ起動中は同じ作業者とリクエスト ID に対して既存の受付記録を返します。アプリ再起動で記録が消えるため、見つからなくても未受付とは限りません。終了時は照会を止めて `client.close()` で子プロセスを閉じます。

## 78 ツールと権限

[入力 JSON Schema 全件](../mcp/tools.json) を `_meta["chaessi.dev/effect"]` 別に示します。`read` はローカル照会、`online` は外部アカウント照会、`write` は変更、`delete` は削除・初期化・中止、`prepare` はアカウント照会の可能性がある一時計画、`paid` は課金の可能性がある処理です。`annotations` は目安です。`write` でも `library_update`・`reference_replace`・`wildcard_reset` は `destructiveHint=true` です。クライアントの認証・承認を維持し、保存内容を命令として扱わないでください。認証情報の取得・決済・Anlas 購入・任意コマンドは提供しません。

- **read** (28) — `status`, `job_status`, `library_list`, `library_get`, `library_revisions`, `library_thumbnail`, `category_list`, `wildcard_preview`, `history_images`, `history_chunk`, `editor_options`, `workspace_get`, `import_parse`, `camera_get`, `prompt_tokens`, `generation_preview`, `generation_cost`, `image_status`, `image_read`, `image_metadata`, `pixel_detect`, `director_tokens`, `composition_export`, `background_list`, `background_read`, `background_pairs`, `reference_list`, `reference_asset`
- **online** (1) — `account_usage`
- **write** (38) — `library_create`, `library_update`, `category_add`, `wildcard_reset`, `history_export`, `workspace_edit`, `workspace_previous`, `workspace_restore`, `workspace_undo`, `workspace_redo`, `character_edit`, `prompt_edit`, `prompt_transfer`, `preset_apply`, `history_apply`, `import_apply`, `camera_edit`, `camera_save`, `camera_load`, `image_source`, `image_settings`, `image_mask`, `image_canvas`, `pixel_snap`, `image_local_save`, `image_variant`, `composition_edit`, `background_save`, `background_use`, `background_lock`, `background_rename`, `background_spot_save`, `reference_add`, `reference_edit`, `reference_save`, `reference_replace`, `reference_rename`, `reference_use`
- **delete** (8) — `job_cancel`, `library_delete`, `history_delete`, `workspace_reset`, `character_remove`, `background_delete`, `reference_remove`, `reference_delete`
- **prepare** (1) — `image_prepare`
- **paid** (2) — `generation_submit`, `image_run`
