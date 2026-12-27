# Chaessi Preset v4.0.4 PUBLIC · MCP v1.1.0 PUBLIC

[한국어](RELEASE-v4.0.4.ko.md) · [English](RELEASE-v4.0.4.en.md) · [日本語](RELEASE-v4.0.4.ja.md)

### プロンプトを作るAIから、画像制作ツールを使いこなすAIへ。

<img width="100%" alt="背景とキャラクターを分担して描き、一つの作品に仕上げる三つのAI" src="https://raw.githubusercontent.com/DooMokDdongGae/Chaessi-Preset/v4.0.4/.github/assets/chaessi-preset-hero.webp">

**この画像もChaessi Presetで制作しました。**

左のAIは背景を、右のAIはキャラクターを描いています。
中央のAIは、その二つの要素を一つの作品に仕上げて披露しています。

このメインビジュアルも、人とAIの共同作業によって生まれました。
AIが構図を考え、プロンプトを作成し、MCPを通じてChaessi Presetを直接操作して画像を生成しました。
その後、ユーザーがプロンプトを調整し、インペイントを施して完成させました。

Chaessi PresetにAIを接続すると、保存したプリセットの検索から画像生成、参照画像の設定、部分修正、仕上がりの比較やチェックまで、自然な言葉で依頼できます。

すべての機能の場所や使い方を覚える必要はありません。
思い描いたシーンを伝えて、AIと一緒に完成させましょう。

## 主な変更点

[ダウンロード · Windows x64 ZIP](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v4.0.4/Chaessi-Preset-v4.0.4-Windows-x64.zip) · [Release / SHA-256](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v4.0.4)

**Windows x64** 用の統合 ZIP を固定のフォルダにすべて展開し、`Chaessi-Preset-v4.0.4-x64.exe` を実行してください。通常の利用に AI・MCP・Node.js は不要です。オンライン生成にはご自身の NovelAI アカウントと利用権限が必要です。更新前に編集を保存してトレイから完全に終了し、データフォルダ全体をバックアップしてください。

- **モデル選択** — テキスト生成と画像からの生成（I2I）では V5 Full は High・Medium、V5 Curated は High に対応します。Curated の結果を部分修正するには原画像に指定し、自分で Full に切り替えて Inpaint のマスクを塗ります。自動では切り替わりません。V4.5 の資料は読み込み・編集・保存が可能です。新規生成には V5 を選んでください。
- **キャラクター編集** — 読み込みでは保存した名前と肯定・否定プロンプトを一緒に反映します。追加では名前を残し、各欄の直近の有効なカーソル位置に挿入します。範囲選択中や位置が無効な場合は改行して追加します。連続追加や取り消しでも座標・有効状態・モデル・解像度・シードを保ちます。
- **画像と履歴** — PNG メタデータから適用する項目を選べます。外部画像・JSON の入力に成功すると入力画面が閉じます。履歴の画像は単体・選択分・全件を原画のままメタデータごと保存できます。同名の場合は番号が付きます。
- **起動設定** — アプリ情報 → 起動とバックグラウンドで、ウィンドウを閉じた後のトレイ常駐と Windows サインイン時のバックグラウンド起動を個別に設定できます。初期値は両方オフです。再起動操作で既存の画面を開き、トレイの **完全に終了** で終了できます。
- **Chaessi Preset MCP v1.1.0** — 検索・編集・生成・確認に使える 78 のツールを提供します。作業者ごとに編集領域が独立し、保存資料とキューを共有します。処理中の1枚が終わるとユーザーの依頼を優先し、その後は各 AI が1枚ずつ交代します。アプリと MCP のバージョンは独立しています。

### AI 接続の互換性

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

[README](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/README.ja.md) · [AI 接続ガイド](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP.ja.md) · [開発者向け仕様](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP-Developer.ja.md) · [tools.json](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/mcp/tools.json) · [更新と復旧](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/UPDATING.ja.md) · [オンラインヘルプ](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=ja)
