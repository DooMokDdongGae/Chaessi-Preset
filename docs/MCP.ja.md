# Chaessi Preset MCP v1.1.0 · 接続と活用

[한국어](MCP.ko.md) · [English](MCP.en.md) · [日本語](MCP.ja.md)

[ダウンロード · Windows x64 ZIP](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v4.0.4/Chaessi-Preset-v4.0.4-Windows-x64.zip) · [Release / SHA-256](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v4.0.4) · [README](../README.ja.md) · [開発者向け仕様](MCP-Developer.ja.md)

MCP は AI がアプリのツールを探して呼び出すための標準です。接続は任意です。**v3.9.1 の読み取り専用登録は上書きしないでください。** 新版は保存・削除・有料処理にも対応します。既存の設定をバックアップし、新しい項目の権限と承認設定を確認します。

## 1. ローカル接続の準備

1. ZIP をすべて展開し、同じ Windows アカウントで先にアプリを開きます。`mcp` フォルダは EXE の隣に置いたままにしてください。トレイに常駐していても使えます。MCP は起動中のアプリの生成エンジンを利用します。
2. [Node.js](https://nodejs.org/en/download) から Windows x64 用の 24 LTS をインストールします。SDK は ZIP に含まれます。PowerShell を開き直し、バージョンと両方のパスを確認します。例のフォルダを実際の展開先に変更してください。

```powershell
node.exe --version
(Get-Command node.exe).Source
Resolve-Path -LiteralPath 'C:\Apps\Chaessi Preset\mcp\server.mjs'
```

## 2. クライアントを1つ選ぶ

STDIO はクライアントが Node.js を直接起動し、標準入出力で通信する方式です。コマンドと引数を指定します。一時展開先や Electron の実行ファイルは使いません。

- [ChatGPT Desktop のローカル Work](https://learn.chatgpt.com/docs/extend/mcp) と [Codex](https://developers.openai.com/codex/mcp/) では **Settings → MCP servers → Add server → STDIO** で新しい名前を付け、以下の `command` と `args` の3項目を入力します。空白のあるパスも1項目です。同じホストでは設定を共有できるので CLI との重複登録を避けます。
- [Claude Desktop](https://modelcontextprotocol.io/docs/2026-07-28/develop/connect-local-servers) では **Settings → Developer → Edit Config** で `%APPDATA%\Claude\claude_desktop_config.json` を開き、既存の `mcpServers` に次の `preset-local` 項目だけを追加します。完全に終了してから開き直します。
- コマンドラインでは [Codex CLI](https://developers.openai.com/codex/mcp/)、[Claude Code](https://code.claude.com/docs/en/mcp)、[Antigravity CLI](https://antigravity.google/docs/mcp/) の該当する1行だけを実行してください。Claude Code と Antigravity では `/mcp` で確認します。

```json
{
  "mcpServers": {
    "preset-local": {
      "command": "C:\\Program Files\\nodejs\\node.exe",
      "args": [
        "C:\\Apps\\Chaessi Preset\\mcp\\server.mjs",
        "--actor",
        "assistant-a"
      ]
    }
  }
}
```

```powershell
codex mcp add preset-local -- 'C:\Program Files\nodejs\node.exe' 'C:\Apps\Chaessi Preset\mcp\server.mjs' --actor assistant-a
claude mcp add --transport stdio preset-local -- 'C:\Program Files\nodejs\node.exe' 'C:\Apps\Chaessi Preset\mcp\server.mjs' --actor assistant-b
agy mcp add preset-local -- 'C:\Program Files\nodejs\node.exe' 'C:\Apps\Chaessi Preset\mcp\server.mjs' --actor assistant-c
```

## 3. 無料での確認と接続解除

新しいローカル会話で「`status` を2回実行して、`library_list` で `kind=preset`、`limit=1` だけ確認して。個人情報の表示・変更・生成はしないで」と依頼します。空の一覧でも正常です。`connected=true`、作業者名、アプリ 4.0.4、MCP 1.1.0 を確認します。同じ接続なら `instance` は同じで、再接続すると変わる場合があります。

- ツールが見えないときは重複登録・権限・両方のパス・空白・Node.js のバージョンを確認し、クライアントを再起動します。一覧が見えても `connection_failed` が出たら同じアカウントでアプリを開き、まず状態を確認します。
- アカウント照会は外部通信です。費用は見積もりです。有料処理の切断時は同じ作業者で `job_status` と履歴・残高を確認します。自動再送しないでください。`job_cancel` 後も送信済みの処理には課金される場合があります。
- クライアントで対象のサーバーだけを無効化または削除し、再起動します。リモート接続なら連携を解除し、中継・トンネル・公開経路を停止して認証情報を失効させ、外部からアクセスできないことを確認します。

## AI 接続の互換性

| AI | 利用環境 | MCP 接続 |
| --- | --- | --- |
| ChatGPT | Desktop のローカル Work | ✅ 接続実証済み |
| Codex | Desktop・CLI | ✅ 接続実証済み |
| Claude | Desktop | 🟢 仕様上は直接接続可能 |
| Claude | Claude Code | 🟢 仕様上は直接接続可能 |
| Gemini | Antigravity CLI | 🟢 仕様上は直接接続可能 |
| Gemini | ウェブ・モバイル | 🟡 リモート MCP URL が必要 |
| ChatGPT | ウェブ・dot | 🟡 リモート接続が必要 |
| Muse | クラウド | 🟡 専用中継を使用 |

✅ 従来の非公開開発環境で接続を確認しました。今回の PUBLIC 版での各クライアントの実機試験や、すべての生成・編集・有料処理の検証を意味しません。🟢 公式仕様上はローカルで直接接続できますが、実機では未確認です。🟡 クラウドからの直接呼び出しにはリモート構成が必要です。Muse 専用中継は別途用意してください。OS・アカウント・プラン・地域・バージョン・プラットフォームの方針によって異なります。

**PUBLIC 版の試験範囲** — 隔離環境の公式 SDK で78ツールの取得、状態・プリセット一覧の照会、再接続を確認しました。v3.9.1 の読み取り専用登録を残し、新サーバーの権限を個別に確認してください。

**中継は必要ですか？** ローカル MCP を起動できるデスクトップ AI は Node.js で直接接続できます。クラウド AI にはリモート経路や中継が必要な場合があります。下記の公式ガイドと仕様書を AI に渡し、自分の PC に合う設定を依頼してください。中継・トンネルは同梱されず、自動登録もありません。

接続前にクライアントの権限を確認してください。AI はプリセット・履歴・画像・プロンプトを読み取って外部に送信したり、保存資料を変更・削除したりできます。生成・編集では Anlas を消費する場合があります。まず「状態とプリセット一覧だけ確認して。変更や生成はしないで」と依頼してください。

## 作業者名と共有範囲

起動時に `--actor` が必要です。`assistant-a`、`director`、`背景班` など役割ごとに別の名前を付けます。NFC 正規化後の Unicode コードポイントで1～48文字、大文字と小文字を区別します。先頭は文字（L）か十進数字（Nd）、2文字目以降は結合記号（M）・`-`・`_` も使用できます。空白・ドット・パス区切り・既定で無視される文字は不可です。NFKC 正規化後に大文字と小文字を区別せず、`user`、`constructor`、`prototype`、`CON`、`PRN`、`AUX`、`NUL`、`COM1`～`COM9`、`LPT1`～`LPT9` は予約されています。

同じ名前ではアプリの起動中、下書き・取り消し履歴・ジョブ・リクエスト ID を共有し、最後の編集が反映されます。別名ならプロンプト・人物・座標・モデル・設定・適用中の参照・画像・マスク・取り消し履歴が独立します。保存済みプリセット・分類・ライブラリ・履歴・結果は共通です。名前は認証には使えません。保存時に競合したら最新版を読み直して確認します。

生成は A → B → C → A の順に1枚ずつ、待機中の作業者が1人なら連続で処理します。現在の1枚が終わるとユーザーの依頼が優先されます。接続を切っても他の作業者や受付済みの処理は継続します。アプリの完全終了で一時編集と受付記録は消えます。

## 作りたいものを伝える

AI は使えるツールを探して組み合わせます。実行範囲や結果は権限・方針・画像対応によって異なります。費用がかかる処理は実行前に条件を確認してください。

1. 保存した画風とキャラクターを組み合わせて、衣装だけで3種類の雰囲気を提案して。
2. 昨日の場面を探して、モデルとシードを変えずに背景だけ変えて。
3. 指定箇所だけインペイントして、構図と雰囲気をできるだけ残して。
4. 作風を保ちながら重複・矛盾するプロンプトを整理して。
5. ライブラリからこの場面に合う人物と画風の参照を探して適用して。
6. 数枚生成して、構図と照明が一番自然なものを選んで。
7. Anlas を追加消費しない処理だけ進めて。不明なら止めて。
8. 履歴の設定とプロンプトを確認し、選んだ結果を原画のまま保存して。
9. この絵の改善に使えそうな機能を探して提案して。
10. 構図を保ってキャンバスを広げ、必要な部分だけ修正する方法を教えて。

**連続した場面を作る場合**、A に照明とカメラを設計してもらい、背景を生成して履歴に残します。ユーザーがその結果を B に指定し、衣装・表情・ポーズを組み立てます。A に光の向き・影・遠近感・前後の場面との整合性を確認してもらい、ユーザーが選んで仕上げます。各段階は自分で依頼します。AI 間の自動通信や引き継ぎはありません。

## リモート接続を選ぶとき

- ローカル AI クライアント → STDIO → Chaessi Preset MCP → 起動中のアプリ
- クラウド AI → 認証済みの外部接続経路 → 中継 → STDIO → Chaessi Preset MCP → 起動中のアプリ

経路は PC への通信を確保し、中継は外部の規格をローカル STDIO につなぎます。両方を兼ねるサービスもあります。以下は公式資料に基づく選択肢です。ローカル利用にトンネルの契約は不要です。

- [ChatGPT ウェブ](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) のフル MCP 対応は Business、Enterprise/Edu と管理者の方針を確認します。Plugins → Add custom MCP server で対応する HTTPS URL または Tunnel を指定します。[dot](https://help.openai.com/en/articles/20001530-getting-started-with-your-dot) が別のローカル Work を起動する機能とクラウドからの直接呼び出しは異なります。
- [OpenAI Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels) は対応製品、関連付けた組織・ワークスペースの権限、認証、外向き HTTPS 443 が必要です。Windows 環境で `tunnel-client` が Node.js を STDIO で直接起動できれば別の変換処理は不要です。非公開接続専用です。既定の上限は要求・応答各全体 10 MiB、待機込み120秒です。
- [Gemini ウェブ・モバイル](https://support.google.com/gemini/answer/17209137?hl=en) は現在、米国内の18歳以上、個人の Google アカウント、英語、履歴オンが条件です。ウェブの Connected Apps で標準 MCP URL を追加してからモバイルでも利用できます。
- [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve) はプライベートネットワーク内専用です。インストールだけでは外部 AI から届きません。[Funnel](https://tailscale.com/docs/features/tailscale-funnel) はインターネットに公開します。全プラン対象のベータ版で、MagicDNS・HTTPS 証明書・ポリシーの許可が必要です。TLS ポートは 443・8443・10000、帯域制限があります。認証付きの MCP ゲートウェイが必要です。他のトンネルでも STDIO 対応とアクセス制御を確認してください。
- Muse では専用中継を別途用意します。OS、アプリと Node.js の場所、通信規格・URL・認証・経路・画像とテキストの容量・時間制限を確認します。無料枠・転送量・AI や中継の料金はサービスによって異なります。

**情報の保護** — 未認証のアクセスを遮断し、必要なツールだけを許可します。PC やアプリを直接公開せず、接続先と認証情報を管理し、NovelAI トークンはアプリ内だけに保存します。ローカル接続でも画像やプロンプトがクラウドで処理される場合があります。OS の任意コマンド実行権限は不要です。アプリは外部サーバーを運営せず、安全性も保証しません。

## AI に渡せる接続依頼文

> PC にある Chaessi Preset の公式 MCP を今使っている AI に接続したい。以下の公式ガイドとツール仕様を読み、PC 環境と AI サービスの対応方式を調べて。ローカル直接接続を優先し、必要なら環境に合った安全なリモート経路と中継を構成して。既存の機能とデータを保ち、公式のツール一覧と呼び出し規格をそのまま使って。認証情報や個人資料を公開せず、登録や費用が必要なら先に教えて。設定後は状態とプリセット一覧だけ確認して。有料画像生成や既存データの変更はしないで。

[AI 接続ガイド](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP.ja.md) · [開発者向け仕様](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP-Developer.ja.md) · [tools.json](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/mcp/tools.json) · [更新と復旧](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/UPDATING.ja.md) · [オンラインヘルプ](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=ja)
