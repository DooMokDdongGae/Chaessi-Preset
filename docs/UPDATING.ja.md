# Chaessi Preset 5.0.0 · 更新と復旧

[한국어](UPDATING.ko.md) · [English](UPDATING.en.md) · [日本語](UPDATING.ja.md)

**AI 接続修正版 · 5.0.0** — [Chaessi-Preset-v5.0.0-AI-Fix-Windows-x64.zip](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v5.0.0/Chaessi-Preset-v5.0.0-AI-Fix-Windows-x64.zip) · [SHA256SUMS-AI-Fix.txt](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v5.0.0/SHA256SUMS-AI-Fix.txt)

復旧用の元のファイル — [Chaessi-Preset-v5.0.0-Windows-x64.zip](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v5.0.0/Chaessi-Preset-v5.0.0-Windows-x64.zip) · [README](../README.ja.md) · [MCP](MCP.ja.md) · [開発者向け仕様](MCP-Developer.ja.md)

[アプリガイド PDF](../manuals/app-ja.pdf) · [ワイルドカードガイド PDF](../manuals/wildcard-ja.pdf) · [カメラ](CAMERA.ja.md)

## 初回起動

1. 配布ページから Windows x64 用 ZIP をダウンロードし、公開された SHA-256 と照合します。一致しない場合は実行しないでください。
2. ZIP 全体を固定フォルダーに展開します。次のファイルと `mcp` フォルダー全体、ライセンスと案内を一緒に保管します。EXE だけを移動したり改名したりしないでください。
3. `Chaessi-Preset-v5.0.0-x64.exe` をダブルクリックします。通常の編集には AI 接続も Node.js の別途インストールも不要です。新規作業は V5 Full High で始まり、Full Medium と Curated High も選べます。

- `Chaessi-Preset-v5.0.0-x64.exe`
- `Chaessi-Preset-v5.0.0-x64.exe.chaessi-release.json`
- `Chaessi-Preset-v5.0.0-x64.exe.chaessi-release.sig`
- `chaessi-publisher-keys.json` · `chaessi-publisher-keys.sig`
- `mcp/server.mjs`

## 既存のアプリを入れ替える

1. 作業を保存し、実行中と待機中の処理が完了するまで待ちます。ログイン時の自動起動を使っている場合は「アプリ情報」で先にオフにします。トレイから完全に終了し、接続先の AI アプリも閉じます。
2. アプリの全ファイル、ユーザーデータ（既定は `%APPDATA%\Chaessi Preset`）、接続設定を個別にバックアップします。公開せず安全に保管してください。
3. 新しい ZIP は別の空フォルダーに展開します。旧版をバックアップとして保管し、新版一式を**元の固定パス**に置きます。版を混在させないでください。Node.js のコマンド、`mcp/server.mjs` の絶対パス、作業者と読み取り専用の制限を維持します。既存の登録先が違う場合は上書きや重複登録を避け、先に確認します。
4. 同じ Windows アカウントで新しい EXE を起動します。「アプリ情報」の版、プリセット、キャラクター、参照、背景、ワイルドカードの順番、履歴を確認します。ショートカットや自動起動を使う場合は新しい EXE を指定してください。
5. AI を再接続したら、新しい会話でツール一覧を1回、`status` を2回だけ依頼します。アプリと MCP はともに 5.0.0 です。全213個のうち権限に応じたものだけが表示されます。接続確認のために画像を生成する必要はありません。

## 復旧

データが見つからない場合や版が一致しない場合は保存や初期化を中止します。現在のデータのコピーを保管し、アプリと接続を完全に終了します。検証済みの旧版アプリと MCP を一緒に元のパスに戻し、同じアカウントでデータと権限を確認します。データの復旧が必要な場合に限り、該当する版のバックアップを使います。有料処理が受け付けられたか不明な場合は再送せず、同じ作業者で進行状況と履歴を確認してください。
