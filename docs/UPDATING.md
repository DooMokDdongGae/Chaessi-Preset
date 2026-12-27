# Chaessi Preset v4.0.4 · MCP v1.1.0

## 한국어

[한국어](UPDATING.ko.md) · [English](UPDATING.en.md) · [日本語](UPDATING.ja.md)

[다운로드 · Windows x64 ZIP](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v4.0.4/Chaessi-Preset-v4.0.4-Windows-x64.zip) · [Release / SHA-256](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v4.0.4) · [Reader 1.1.1](https://github.com/DooMokDdongGae/Chaessi-Metadata-Reader/releases/tag/v1.1.1) · [v3.9.1](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v3.9.1)

## v3.9.1에서 옮기기

1. 편집을 저장하고 접수 작업을 마친 뒤 AI 연결을 끄고 모든 버전을 트레이에서 **완전 종료**하세요. Windows 기본 데이터 폴더 `%APPDATA%\Chaessi Preset` 전체와 별도 지정한 실제 저장 위치를 안전하게 백업하세요. 기존 EXE와 동봉 파일, 클라이언트 설정도 따로 보관하세요.
2. 공식 Release에서 통합 ZIP과 `SHA256SUMS.txt`를 받습니다. 다운로드 폴더에서 첫 명령의 SHA-256을 같은 이름의 항목과 대조합니다. 일치하면 새 폴더에 전부 풀고 그 폴더에서 둘째 명령으로 EXE도 대조하세요. 하나라도 다르면 실행하지 말고 공식 파일을 다시 받으세요.

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath './Chaessi-Preset-v4.0.4-Windows-x64.zip'
```

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath './Chaessi-Preset-v4.0.4-x64.exe'
```

3. 기존 데이터를 유지한 채 같은 Windows 계정으로 새 EXE를 실행하세요. 여러 버전이 한 데이터 폴더를 동시에 열지 않게 하세요. 전체·캐릭터 프리셋, 이름·분류·하위 분류·썸네일, 히스토리 원본, 설정, 와일드카드, 참조·구성·배경을 확인합니다. 저장된 인증정보는 OS 보호를 받습니다. 다른 계정에서 열리지 않으면 앱에서 직접 인증을 다시 설정하세요.
4. Reader 1.1.1에서 실행 중인 새 Preset을 선택하세요. 아래 네 파일은 EXE와 함께 둡니다. Reader가 거부하면 버전을 섞지 않았는지 확인하고 전체 ZIP을 다시 푸세요. Reader 검증용 서명과 Windows Authenticode는 별개입니다. 검증을 끄지 마세요.

```text
Chaessi-Preset-v4.0.4-x64.exe.chaessi-release.json
Chaessi-Preset-v4.0.4-x64.exe.chaessi-release.sig
chaessi-publisher-keys.json
chaessi-publisher-keys.sig
```

5. 앱 정보 → 실행 설정에서 트레이와 로그인 시작 여부를 확인합니다. 로그인 시작을 사용 중이면 EXE를 이동하거나 이름을 바꾸기 전에 끄고 새 위치에서 다시 켜세요. AI가 필요하다면 v3.9.1 읽기 전용 등록을 보존하고 새 권한을 검토한 뒤 연결하세요. 이후 업데이트는 `mcp` 폴더 전체를 같은 고정 위치에 두거나 스크립트 경로를 새 위치로 고칩니다. 재연결 후 상태를 두 번 확인합니다. 앱·MCP는 독립 버전이며 자동 업데이트하지 않습니다.

## 문제가 생기면

자료가 비어 보이면 저장을 중단하고 계정과 실제 폴더를 확인합니다. 복구하려면 완전히 종료하고 현재 데이터도 따로 보존한 뒤 이전 버전의 백업 전체를 원래 위치에 복원하고 그 버전의 EXE와 동봉 파일을 사용하세요. 서로 다른 버전의 폴더를 합치지 마세요. 이전 클라이언트 설정은 기존 서버에만 복원합니다. 백업 시점 이후 변경은 해당 사본에 없습니다.

## V4.5 · V5 · Camera

- **모델 선택** — V5 Full은 High·Medium, V5 Curated는 High로 텍스트 생성과 이미지 기반 생성(I2I)을 지원합니다. Curated 결과를 부분 수정하려면 원본으로 지정하고 직접 Full로 바꾼 뒤 Inpaint 마스크를 칠하세요. 자동 전환은 없습니다. V4.5 자료는 읽고 편집·저장할 수 있지만 새 생성에는 V5가 필요합니다.

기존 프리셋, 캐릭터·의상, 분류, Wildcard, 설정, 이미지와 History는 유지됩니다. 기존 데이터를 일괄 변환하지 않습니다. 구형 카메라 정보는 History에서 읽을 수 있지만 이전 세션·보정값의 편집·재실행·변환은 지원하지 않습니다. 이전 카메라 작업을 실행하려면 v3.8.1과 해당 버전의 데이터 백업을 사용하세요. V4.5 자료는 읽기·편집·저장할 수 있으며 새 생성에는 V5를 선택해야 합니다.

이미지나 History에서 새 카메라를 시작하면 정면 0°의 T2I로 시작합니다. 저장된 v3.8.2 카메라 작업을 직접 재개하면 저장한 각도·문구를 복원합니다. 앱 재시작 후 자동으로 재개하지 않으며 입력 이미지와 마스크는 카메라 작업에 저장하지 않습니다. I2I/Inpaint로 작업할 때는 따로 준비하세요.

다른 이름으로 저장은 별도 프리셋을 만듭니다. 자동 업데이트나 종료 후 미저장 편집의 자동 복구는 제공하지 않습니다. 토큰·개인 History·원본 프롬프트·전체 데이터 폴더를 공유하지 마세요.

[AI 연결 안내](MCP.ko.md) · [개발자 명세](MCP-Developer.ko.md) · [tools.json](../mcp/tools.json) · [업데이트·복구](UPDATING.ko.md) · [온라인 도움말](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=ko) · [Camera](CAMERA.ko.md) · [README](../README.ko.md)

## English

[한국어](UPDATING.ko.md) · [English](UPDATING.en.md) · [日本語](UPDATING.ja.md)

[Download · Windows x64 ZIP](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v4.0.4/Chaessi-Preset-v4.0.4-Windows-x64.zip) · [Release / SHA-256](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v4.0.4) · [Reader 1.1.1](https://github.com/DooMokDdongGae/Chaessi-Metadata-Reader/releases/tag/v1.1.1) · [v3.9.1](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v3.9.1)

## Moving from v3.9.1

1. Save edits, let accepted work finish, disconnect AI clients and **Quit** every version from the tray. Securely back up the entire default Windows data folder `%APPDATA%\Chaessi Preset` and any custom data location. Keep the previous EXE, its companion files and client configuration separately.
2. Download the ZIP and `SHA256SUMS.txt` from the official Release. In the download folder compare the first command’s SHA-256 with the matching entry. If it matches, extract everything into a new folder. From that folder run the second command to check the EXE too. On any mismatch, stop and download again from the official release.

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath './Chaessi-Preset-v4.0.4-Windows-x64.zip'
```

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath './Chaessi-Preset-v4.0.4-x64.exe'
```

3. Run the new EXE under the same Windows account with the existing data intact. Only one version may use a data folder at a time. Check full and character presets, names, categories, subcategories, thumbnails, History originals, settings, Wildcards, references, sets and backgrounds. Saved credentials use OS protection. If they cannot be read under another account, authenticate again in the app.
4. Choose the new running Preset in Reader 1.1.1. Keep the four files below beside the EXE. If Reader refuses it, check for mixed versions and extract the whole ZIP again. Reader signatures and Windows Authenticode are separate. Leave verification enabled.

```text
Chaessi-Preset-v4.0.4-x64.exe.chaessi-release.json
Chaessi-Preset-v4.0.4-x64.exe.chaessi-release.sig
chaessi-publisher-keys.json
chaessi-publisher-keys.sig
```

5. Review tray and sign-in options under App info → Startup and background. If sign-in startup is enabled, switch it off before moving or renaming the EXE, then enable it again from the new location. Keep the v3.9.1 read-only entry separate and review new permissions before connecting AI. On later updates keep the complete `mcp` folder at the same stable path or update the script path. Reconnect and check status twice. App and MCP are independently versioned and update manually.

## Recovery

If records appear missing, avoid saving and check the account and actual data folder. To roll back, quit fully, keep the current data separately, restore the earlier backup in full to the original location and use its matching EXE and companions. Avoid merging version folders. Restore the earlier client configuration only for its original server. The backup excludes later changes.

## V4.5 · V5 · Camera

- **Models** — V5 Full offers High and Medium, and V5 Curated offers High for Text to Image and Image to Image (I2I). To inpaint a Curated result, set it as the source, select Full yourself and paint the Inpaint mask. The model never switches automatically. You can read, edit and save V4.5 records. Choose V5 for new images.

Existing presets, characters/outfits, categories, Wildcards, settings, images and History remain available without a forced batch conversion. Legacy camera details can be read in History, but old sessions/calibration cannot be edited, rerun or converted. Use v3.8.1 with a matching data backup to run earlier camera work. V4.5 records remain readable, editable and saveable; select V5 for new generation.

Starting a new camera from an image or History starts in T2I at front 0°. Explicitly resuming saved v3.8.2 camera work restores its angles and wording. Work does not resume automatically after restart. Camera work does not save input images or masks: prepare those separately for I2I/Inpaint.

Save As creates a separate preset. Automatic updates and recovery of unsaved edits after exit are unavailable. Never share tokens, personal History, original prompts or the full data folder.

[Connect AI](MCP.en.md) · [Developer reference](MCP-Developer.en.md) · [tools.json](../mcp/tools.json) · [Update and recovery](UPDATING.en.md) · [Online help](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=en) · [Camera](CAMERA.en.md) · [README](../README.en.md)

## 日本語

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
