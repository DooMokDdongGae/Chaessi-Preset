# Chaessi Preset MCP · 開発者向け仕様

[한국어](MCP-Developer.ko.md) · [English](MCP-Developer.en.md) · [日本語](MCP-Developer.ja.md)

[AI 接続](MCP.ja.md) · [技術仕様](MCP-Developer.ja.md) · [更新と復旧](UPDATING.ja.md)

[UI ↔ MCP](MCP-Catalog.md) · [JSON Schema](../mcp/tools.json)

## 接続と権限

**Chaessi Preset 5.0.1 · MCP 5.0.1**

Windows x64 版はフォルダー型ポータブルのみです。ZIP 全体を任意の場所に一度だけ展開し、`Chaessi-Preset-5.0.1` 内の `Chaessi Preset.exe` を直接起動してください。起動のたびに再展開する必要はありません。実行ファイルだけを移動せず、`resources`、`mcp`、ほかの構成ファイルと一緒に保管してください。 既存の作業者、権限、固定の `mcp/server.mjs` パスを維持し、同じ Windows アカウントで起動します。一時パスは登録しないでください。

全体の仕様には213件の呼び出しがあります。表示される範囲は接続ごとに異なります。同じ接続で `status` を2回呼び出して `app_version` と `mcp_version` を確認し、`tools/list` の全ページを取得します。`--read-only` 単独では72件です。追加の制限がある場合はさらに少なくなります。

対応環境では **AI 接続** で初回登録を行います。技術確認では Node.js 24 から固定ルートの `mcp/server.mjs --actor assistant-a --read-only` を呼び出します。この読み取り専用設定は `read` に限定され、`online` のアカウント照会も除外されます。`CHAESSI_MCP_TOOLS` に名前をカンマ区切りで指定するとさらに絞り込めます。アプリとアダプターの両方で実行権限を確認します。

`--actor` は起動引数です。同じ ID は編集領域と要求 ID を共有します。直接接続では NFC 正規化後の Unicode コードポイントで1～48文字です。先頭は文字または十進数字で、以降は結合記号・ハイフン・下線も使えます。大文字と小文字を区別し、予約名・パス区切り・既定で無視される文字は拒否します。[検証規則](../mcp/actor.mjs)を参照してください。

公式 SDK が STDIO で初期化と機能交換を処理します。UTF-8 JSON-RPC は1行1メッセージで標準出力は通信専用です。`tools/list` の `nextCursor` を最後まで追い、一覧変更通知後は再取得します。許可された一覧、`inputSchema`・`outputSchema`、`_meta["chaessi.dev/action"]` の方針を確認します。注釈は権限を与えません。互換性エラーでは処理を止め、対応するアプリとサーバーを復元して再接続します。

## アプリ設定

`desktop_get` に空のオブジェクトを渡し、トレイ常駐（`closeToTray`）、ログイン時の起動（`launchAtLogin`）、対応状況（`loginAvailable`）、模擬処理（`simulated`）、表示言語（`language`）を確認します。`desktop_edit` は `key` と `value` の1組だけを受け付けます。トレイと起動は真偽値、言語は `ko`、`en`、`ja` です。毎回アプリで承認し、結果を再取得します。全作業者に反映され、取り消し履歴には残りません。エラーや起動設定非対応時は中止します。模擬処理では Windows の設定は変わりません。

## 読み取り例

[SDK 例](mcp-read-check.mjs) は同じ接続で状態を2回確認し、許可された場合だけ全体プリセットを最大1件照会します。隔離試験時のみ履歴一覧のハッシュとスナップショットも照合します。保存内容は出力しません。ソースのルートから `node --test tests/next-docs-sdk.test.mjs` を実行し、隔離アプリで2種類の読み取り権限を確認します。以下は1行ごとに独立した `tools/call` の params です。

```jsonl
{"name":"status","arguments":{}}
{"name":"library_list","arguments":{"kind":"preset","limit":1}}
{"name":"list_presets","arguments":{"kind":"full","limit":1}}
{"name":"inspect_tags","arguments":{"text":"  rain, 1.1::light::, rain"}}
{"name":"manual","arguments":{"language":"ja"}}
```

成功時は先頭の text JSON と `structuredContent` が一致し、必要に応じて image ブロックが続きます。`isError` なら text JSON の `type` と `message` を確認します。`status` の `app_version`・`mcp_version` は製品の版、`app_instance` は起動中のアプリ、`mcp_instance` と従来の `instance` は接続プロセス、`contract_version` は全機能の仕様を識別します。同一接続で2回確認し、終了時は `client.close()` を呼びます。

## 編集と費用

- `workspace_get` の `revision` を `expected_revision` に渡します。`workspace_batch` は1～128件を順番に適用します。失敗時は全体を取り消し、成功後も一度に元に戻せます。競合時は再取得します。`preset_apply` は通常、文章とカードだけを適用します。設定も復元するには `include_settings` を有効にします。`library_create` の `prompt_only` で文章だけ保存できます。
- `generation_preview` で1枚目と総額上限を確認します。`raw` はランダムグループ・ワイルドカード展開・品質と UC の自動追加を止めます。重みと空白を保ち、モデルごとのトークン規則に従います。`generation_submit` には同じ条件と使い切りの `preview_id`、固有の `request_id`、`count`、`max_anlas` を渡します。2枚目以降は自動シード・ランダム選択・順次選択が変わる場合があります。
- `image_plan` と `plan_references` はローカル見積もりです。`image_prepare` はアカウント照会を伴う場合があります。`image_run` は `prepared_id` と新しい `request_id` を必要とします。保存・変更・削除の承認範囲と期限を守り、拒否・期限切れ・条件変更時には停止します。
- AI に画像生成や編集を直接依頼すると、その作業に必要な Anlas の使用に同意したものとして扱います。0 Anlas の処理も有料の処理も、1枚目から費用の再確認はありません。見積もり、実際の消費量、残高は引き続き確認できます。有料処理では実際に Anlas を消費します。無料の作業だけを希望する場合は明示してください。AI は無料条件・上限額・枚数を守り、依頼の範囲内でのみ作業します。
- `generation_submit`、`image_run`、`execute_generate_image`、`execute_image_operation` では費用承認の返答を待ちません。確認結果、`prepared_id` などの必要な ID、有効期限、単回使用、権限の検証は維持します。無料限定や予算を守れるか不明な場合は送信しません。`execute_composite_inpaint` と `studio_execute_composite_inpaint` によるローカルファイル保存には引き続き保存の承認が必要です。その後に依頼された生成編集で費用の再確認はしません。
- 接続だけでは画像処理の依頼にはなりません。共有データの保存・編集・削除や設定変更には引き続きアプリでの承認が必要です。外部 AI の権限確認も変わりません。
- `job_status` でジョブ ID または `request_id` を指定し、間隔を延ばして終了まで照会します。一部成功した結果も `generation_ids` で取得します。同じ作業者と ID で内容を変えると競合します。再起動後も受付記録を確認し、受付不明の処理は自動再送しません。`job_cancel` でも発生済みの料金は戻りません。

## 原画と派生画像

`history_images` は原画を順番に返します。下記の役割は記録ごとに異なります。`library_get` で保存数を確認し、`asset` と0から始まる `index` を選びます。`history_chunk` は base64 を個別にデコードし、そのバイト数だけ offset を進めます。合計 bytes と SHA-256 を照合します。`preview=true` は白背景・最大512px・メタデータなしの PNG です。全件保存ではフィルタなしの `library_list` の `total`・`list_hash` を `history_export` の `expected_count`・`expected_list_hash` に渡します。次ページから `expected_snapshot` を使います。

`review_composite_inpaint` で同じ大きさの背景・前景・マスクを確認し、`execute_composite_inpaint` に `review_id` または同じ確認で得た `request_id` と `review_sha256` の組を渡します。5分以内に1回だけ使用できます。別途 `composite_edit` で前景を変形し、`composite_read` で確認します。保存時は最新の合成 `revision` を `composite_save` の `expected_revision` に渡します。`composite_save` の `history_id` を `image_source` に渡すか `restore_id` で再編集します。原画を残し、ローカル合成と有料の部分修正を区別します。

`image` · `source` · `requestSource` · `mask` · `generationMask` · `manualMask` · `applyMask` · `reference` · `variant`

## 従来の操作を移行する

| 目的 | 呼び出しと注意点 |
|---|---|
| 文章の確認 | `inspect_tags` の範囲は UTF-16 で終端を含みません。`wildcard_preview` に `text` を渡すと順番を進めずに選択内容を確認できます。 |
| 検索と復元 | `library_list` の `categories` は和集合で検索します。`library_update` には直近の `updated_at` が必要です。部分変更には `patch`、版の復元には `revision_id` を使います。 |
| 生成マスク | `prepare_inpaint_mask` または `image_read` の `from` に `generationMask` を指定し、パディングと8ピクセル整列後の結果を確認します。 |
| 作業フォルダ | `list_workspace_images` でファイル ID とペア ZIP の項目を確認し、`workspace_read` で読み、`workspace_export` で新しいファイルを作ります。任意のパスは渡しません。 |
| ヘルプ | `manual` は言語だけで目次と画像 ID、`chapter` を加えると本文を返します。 |

共有資料の保存・削除には同意が必要です。個別の一時編集や中止は各方針に従います。再起動後の `unknown` または `delivery_unknown` は受付不明です。記録と残高を確認するまで新しい ID で再送しないでください。

[MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) · [STDIO](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) · [SDK](https://github.com/modelcontextprotocol/typescript-sdk) · [QA](Release-checks.md)

## 保存済みの全体プリセットを確認してから実行する

以下は書式の例です。`--read-only` 単独では事前確認もできません。確認までなら `--read=presets --review=presets` を指定します。実行が許可された接続に限り `--execute=presets` を追加します。アプリの権限と `tools/list` を確認してください。`requires` にある依存操作の権限も必要です。

1. `list_presets` で全体プリセットを探し、`get_preset` で最新の内容を読みます。どちらにも `"kind":"full"` を指定します。既定値は `character` です。 例の ID と `selection.value` を置き換えます。例ではベースの肯定文の先頭に挿入します。キャラクターには `character_id`、否定文には `field` に `negative` を指定します。位置は UTF-16 単位です。選択を省くと改行して末尾に追加します。

```json
{"name":"review_edit_prompt_text","arguments":{"id":"fixture_preset","field":"positive","mode":"insert","value":"rain, ","selection":{"value":"blue sky","start":0,"end":0,"direction":"none"}}}
```

2. 確認結果を利用者に示します。確認時に保存や外部送信は行いません。`executable` が偽なら終了します。真なら例の仮の値を同じ応答の `request_id` と `review_sha256` に両方置き換えます。同じ作業者と接続で `expires` を過ぎる前の5分以内に一度だけ実行し、アプリで承認内容を確認します。

```json
{"name":"execute_edit_prompt_text","arguments":{"request_id":"00000000-0000-4000-8000-000000000000","review_sha256":"0000000000000000000000000000000000000000000000000000000000000000"}}
```

3. `committed` と `result_sha256` を確認し、再度読み込みます。拒否、期限切れ、再接続、内容変更の後は自動再送せず、状態を調べて必要なら確認をやり直します。

既存の名前と重なる7件では、次の別名で従来の形式を使えます。確認と実行は同じ系列を使ってください。

`studio_inspect_tags`, `studio_plan_references`, `studio_list_workspace_images`, `studio_review_composite_inpaint`, `studio_execute_composite_inpaint`, `studio_manual`, `studio_job_status`
