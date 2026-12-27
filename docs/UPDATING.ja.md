# Chaessi Preset v4.0.4 · 更新と復旧

[한국어](UPDATING.ko.md) · [English](UPDATING.en.md) · [日本語](UPDATING.ja.md)

[ダウンロード · Windows x64 ZIP](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v4.0.4/Chaessi-Preset-v4.0.4-Windows-x64.zip) · [Release / SHA-256](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v4.0.4) · [Reader 1.1.1](https://github.com/DooMokDdongGae/Chaessi-Metadata-Reader/releases/tag/v1.1.1) · [v3.9.1](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v3.9.1)

## v3.9.1 からの移行

1. 編集を保存し、受付済みの処理が終わったら AI の接続を解除し、すべての版をトレイから **完全に終了** します。Windows 標準のデータフォルダ `%APPDATA%\Chaessi Preset` 全体と変更した保存先を安全にバックアップします。旧 EXE と同梱ファイル、クライアントの設定も別に保管します。
2. 公式 Release から統合 ZIP と `SHA256SUMS.txt` を取得します。ダウンロード先で1つ目のコマンドの SHA-256 を同名の項目と照合します。一致したら新しいフォルダにすべて展開し、そこで2つ目のコマンドを実行して EXE も確認します。不一致なら実行せず公式ファイルを再取得してください。

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath './Chaessi-Preset-v4.0.4-Windows-x64.zip'
```

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath './Chaessi-Preset-v4.0.4-x64.exe'
```

3. データを維持して同じ Windows アカウントで新 EXE を開きます。同じデータフォルダを複数の版で同時に開かないでください。全体・人物プリセット、名前・分類・下位分類・サムネイル、履歴の原画、設定、ワイルドカード、参照・構成・背景を確認します。認証情報は OS の保護を受けます。別アカウントで読めない場合はアプリで再認証します。
4. Reader 1.1.1 で起動中の新しい Preset を選びます。以下の4ファイルを EXE の隣に置きます。拒否されたら版の混在を確認し、ZIP 全体を再展開します。Reader の署名と Windows Authenticode は別の仕組みです。検証を無効にしないでください。

```text
Chaessi-Preset-v4.0.4-x64.exe.chaessi-release.json
Chaessi-Preset-v4.0.4-x64.exe.chaessi-release.sig
chaessi-publisher-keys.json
chaessi-publisher-keys.sig
```

5. アプリ情報 → 起動とバックグラウンドで常駐とログイン時の起動を確認します。ログイン起動が有効なら EXE の移動や名前変更の前にオフにし、新しい場所で再度オンにします。AI を使う場合、v3.9.1 の読み取り専用登録を残し、新しい権限を確認してから接続します。次の更新では `mcp` フォルダ全体を同じ場所に置くかスクリプトのパスを修正し、再接続後に状態を2回確認します。アプリと MCP は独立したバージョンで手動更新です。

## 復旧

データが見えない場合は保存を止め、アカウントと実際の保存先を確認します。元に戻すには完全に終了し、現在のデータも別途保管してから以前のバックアップ全体を元の場所に復元し、対応する旧 EXE と同梱ファイルを使います。版の異なるフォルダを混ぜないでください。旧クライアント設定は元のサーバーにだけ復元します。バックアップ後の変更はそのコピーに含まれません。

## V4.5 · V5 · Camera

- **モデル選択** — テキスト生成と画像からの生成（I2I）では V5 Full は High・Medium、V5 Curated は High に対応します。Curated の結果を部分修正するには原画像に指定し、自分で Full に切り替えて Inpaint のマスクを塗ります。自動では切り替わりません。V4.5 の資料は読み込み・編集・保存が可能です。新規生成には V5 を選んでください。

既存のプリセット、人物・衣装、分類、Wildcard、設定、画像、履歴は保持し、一括強制変換しません。旧カメラ情報は履歴で読めますが、旧セッション・補正値の編集・再実行・変換には対応しません。以前のカメラ作業を実行するにはv3.8.1と対応するデータバックアップを使ってください。V4.5資料は読み込み・編集・保存でき、新しい生成にはV5を選びます。

画像や履歴から新しいカメラを始めると、正面0°のT2Iで開始します。保存済みのv3.8.2カメラ作業を明示的に再開すると角度と文章を復元します。再起動後の自動再開はありません。入力画像とマスクはカメラ作業に保存しないため、I2I/Inpaintでは別途準備してください。

名前を付けて保存は別のプリセットを作ります。自動更新と終了後の未保存編集の自動復旧はありません。トークン・個人履歴・原文・データフォルダ全体を共有しないでください。

[AI 接続ガイド](MCP.ja.md) · [開発者向け仕様](MCP-Developer.ja.md) · [tools.json](../mcp/tools.json) · [更新と復旧](UPDATING.ja.md) · [オンラインヘルプ](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=ja) · [Camera](CAMERA.ja.md) · [README](../README.ja.md)
