# Chaessi Preset MCP v1.1.0 PUBLIC · Windows x64

## 한국어

[AI 연결 안내](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP.ko.md) · [개발자 명세](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP-Developer.ko.md) · [tools.json](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/mcp/tools.json) · [업데이트·복구](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/UPDATING.ko.md) · [온라인 도움말](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=ko)

MCP는 AI가 앱의 도구를 찾고 호출하는 표준입니다. 연결은 선택 사항입니다. **v3.9.1의 읽기 전용 등록을 그대로 덮어쓰지 마세요.** 새 버전은 저장·삭제·유료 작업도 지원합니다. 클라이언트에서 기존 설정을 백업하고 새 항목의 권한과 승인을 검토하세요.

## 1. 로컬 연결 준비

1. ZIP을 모두 풀고 같은 Windows 계정으로 앱을 먼저 여세요. `mcp` 폴더를 EXE 옆에 계속 둡니다. 앱을 열어 둔 채 트레이에 숨겨도 됩니다. MCP는 실행 중인 앱에 연결하며 생성 엔진을 따로 실행하지 않습니다.
2. [Node.js](https://nodejs.org/en/download)에서 Windows x64용 24 LTS를 설치합니다. 통합본은 SDK를 포함합니다. PowerShell을 다시 열고 아래 명령으로 버전, Node.js 경로, 스크립트 위치를 확인하세요. 예시 폴더는 실제 압축 해제 위치로 바꿉니다.

```powershell
node.exe --version
(Get-Command node.exe).Source
Resolve-Path -LiteralPath 'C:\Apps\Chaessi Preset\mcp\server.mjs'
```

## 2. 사용할 클라이언트 하나 선택

STDIO는 AI 클라이언트가 Node.js를 직접 실행하고 표준 입출력으로 통신하는 방식입니다. 서버 주소 칸 대신 명령과 인수를 사용합니다. 임시 압축 해제 경로와 Electron 실행 파일은 지정하지 않습니다.

- [ChatGPT Desktop 로컬 Work](https://learn.chatgpt.com/docs/extend/mcp)와 [Codex](https://developers.openai.com/codex/mcp/)에서는 **Settings → MCP servers → Add server → STDIO**에서 새 이름을 지정합니다. 아래 `command`와 `args`를 입력합니다. 인수는 세 항목으로 나누며 공백을 포함한 경로도 한 항목입니다. 같은 호스트에서는 설정을 공유하므로 CLI와 중복 등록하지 마세요.
- [Claude Desktop](https://modelcontextprotocol.io/docs/2026-07-28/develop/connect-local-servers)은 **Settings → Developer → Edit Config**로 `%APPDATA%\Claude\claude_desktop_config.json`을 열고 기존 `mcpServers` 안에 아래의 `preset-local` 항목만 병합합니다. 완전히 종료한 뒤 다시 여세요.
- 명령줄을 쓰면 아래에서 [Codex CLI](https://developers.openai.com/codex/mcp/), [Claude Code](https://code.claude.com/docs/en/mcp), [Antigravity CLI](https://antigravity.google/docs/mcp/) 중 해당 줄만 실행하세요. Claude Code와 Antigravity에서는 `/mcp`로 확인합니다.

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

## 3. 비용 없이 확인하고 연결 해제하기

새 로컬 대화에서 “`status`를 두 번 호출하고 `library_list`로 `kind=preset`, `limit=1`만 조회해 줘. 개인 내용은 출력하지 말고 변경이나 생성은 하지 마.”라고 요청하세요. 목록이 비어 있어도 정상입니다. `connected=true`, 작업자, 앱 4.0.4, MCP 1.1.0을 확인하세요. 한 연결에서는 `instance`가 같고 재연결하면 바뀔 수 있습니다.

- 도구가 보이지 않으면 등록 중복, 권한, 경로와 공백, Node.js 버전을 확인하고 클라이언트를 재시작합니다. 도구 목록만 보이고 `connection_failed`가 나오면 같은 계정에서 앱이 실행 중인지 확인하세요. 앱을 다시 연 뒤 상태만 먼저 확인하세요.
- 계정 조회는 외부 요청입니다. 예상 비용은 보장이 아닙니다. 유료 작업이 끊겼다면 같은 작업자로 `job_status`와 히스토리·잔액을 확인하세요. 자동 재전송하지 마세요. `job_cancel`로 중단해도 이미 전송된 작업은 과금될 수 있습니다.
- 연결 해제는 클라이언트에서 해당 서버만 비활성화하거나 제거하고 재시작합니다. 원격 연결은 앱 권한을 취소하고 중계기·터널과 공개 경로를 끈 뒤 자격 증명을 폐기하고 외부 접근 차단을 확인하세요.

## 작업자 이름과 공유 범위

`--actor`는 필수 시작 인수입니다. `assistant-a`, `director`, `배경팀`처럼 역할마다 다른 이름을 쓰세요. NFC 정규화 후 유니코드 코드 포인트 1~48개이며 대소문자를 구분합니다. 첫 글자는 문자(L) 또는 십진 숫자(Nd), 이후에는 결합 표시(M)·`-`·`_`도 가능합니다. 공백·점·경로 구분자·기본 무시 문자는 허용하지 않습니다. NFKC 기준 대소문자와 무관하게 `user`, `constructor`, `prototype`, `CON`, `PRN`, `AUX`, `NUL`, `COM1`~`COM9`, `LPT1`~`LPT9`는 예약어입니다.

같은 이름이면 앱이 실행되는 동안 초안·실행 취소·작업·요청 ID를 공유하며 마지막 편집이 반영됩니다. 다른 이름은 프롬프트·캐릭터·좌표·모델·설정·참조·이미지·마스크·실행 취소가 분리됩니다. 저장 프리셋·분류·보관함·히스토리와 결과는 공통입니다. 이름은 인증 수단이 아닙니다. 다른 작업자가 저장한 자료와 충돌하면 최신본을 다시 읽고 확인하세요.

생성은 한 번에 한 장씩 A → B → C → A 순으로 진행합니다. 혼자 대기하면 연속 처리합니다. 진행 중인 장이 끝나면 사용자 요청이 우선입니다. AI 연결을 끊어도 다른 사람의 작업이나 이미 접수한 작업은 계속됩니다. 앱 완전 종료 시 임시 편집과 접수 기록은 사라집니다.

## English

[Connect AI](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP.en.md) · [Developer reference](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP-Developer.en.md) · [tools.json](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/mcp/tools.json) · [Update and recovery](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/UPDATING.en.md) · [Online help](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=en)

MCP is a standard for AI clients to discover and call app tools. Connecting is optional. **Keep the v3.9.1 read-only entry separate.** The new server can save, delete and initiate paid work. Back up existing settings and review the new entry’s permissions and approval prompts.

## 1. Prepare a local connection

1. Extract the entire ZIP and open the app first under the same Windows account. Keep `mcp` beside the EXE. The app can stay in the tray. MCP uses the running app’s generation engine.
2. Install Windows x64 Node.js 24 LTS from [Node.js](https://nodejs.org/en/download). The ZIP includes the SDK. Reopen PowerShell and check the version and both paths below. Substitute the folder where you extracted the ZIP.

```powershell
node.exe --version
(Get-Command node.exe).Source
Resolve-Path -LiteralPath 'C:\Apps\Chaessi Preset\mcp\server.mjs'
```

## 2. Choose one client

With STDIO the client launches Node.js and exchanges messages over standard input and output. Supply a command and arguments. Avoid temporary unpack folders and the Electron executable.

- In [ChatGPT Desktop local Work](https://learn.chatgpt.com/docs/extend/mcp) or [Codex](https://developers.openai.com/codex/mcp/), use **Settings → MCP servers → Add server → STDIO** and a new name. Copy the `command` and three separate `args` values below. A path with spaces is one argument. Clients on the same host can share settings, so avoid adding the entry again through the CLI.
- In [Claude Desktop](https://modelcontextprotocol.io/docs/2026-07-28/develop/connect-local-servers), open `%APPDATA%\Claude\claude_desktop_config.json` via **Settings → Developer → Edit Config**. Merge just the `preset-local` entry into the existing `mcpServers`. Quit completely and reopen.
- For command-line setup run only the matching line for [Codex CLI](https://developers.openai.com/codex/mcp/), [Claude Code](https://code.claude.com/docs/en/mcp) or [Antigravity CLI](https://antigravity.google/docs/mcp/). Check `/mcp` in Claude Code or Antigravity.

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

## 3. Test without spending and disconnect

Start a new local conversation. Ask “Call `status` twice and only list `kind=preset` with `limit=1` using `library_list`. Hide private content. Make no changes and generate nothing.” An empty list is fine. Check `connected=true`, your actor, app 4.0.4 and MCP 1.1.0. The same connection returns the same `instance`. Reconnecting may change it.

- Missing tools? Check duplicate entries, permissions, both paths, spaces and Node.js version. Restart the client. If tools appear but `connection_failed` occurs, open the app under the same account and check status first.
- Account lookup goes online. Cost estimates are provisional. After interrupted paid work, check `job_status` under the same actor, History and balance. Never resend automatically. Even after `job_cancel`, work already sent may incur charges.
- Disable or remove only this server in the client and restart it. For remote access revoke the connection, stop the relay, tunnel and public route, revoke credentials and verify that external access is blocked.

## Actor names and shared data

Pass `--actor` at startup. Give each role a distinct name such as `assistant-a`, `director` or `背景班`. Names are case-sensitive and contain 1–48 Unicode code points after NFC normalization. Begin with a letter (L) or decimal digit (Nd). Combining marks (M), `-` and `_` are also allowed after the first character. Spaces, dots, path separators and default-ignorable characters are excluded. Reserved names, checked case-insensitively after NFKC, are `user`, `constructor`, `prototype`, `CON`, `PRN`, `AUX`, `NUL`, `COM1`–`COM9` and `LPT1`–`LPT9`.

The same name shares the draft, undo history, jobs and request IDs for the current app session. The latest edit takes effect. Different names isolate prompts, characters, positions, models, settings, active references, images, masks and Undo. Saved presets, categories, libraries, History and results are shared. Actor names confer no authentication. On conflicting saves, reload and review the latest record.

The queue runs one image at a time, A → B → C → A, or continuously for a single waiting actor. User requests go first after the current image. Disconnecting a client leaves others and accepted jobs running. A full app exit clears temporary edits and job receipts.

## 日本語

[AI 接続ガイド](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP.ja.md) · [開発者向け仕様](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP-Developer.ja.md) · [tools.json](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/mcp/tools.json) · [更新と復旧](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/UPDATING.ja.md) · [オンラインヘルプ](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=ja)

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

## 作業者名と共有範囲

起動時に `--actor` が必要です。`assistant-a`、`director`、`背景班` など役割ごとに別の名前を付けます。NFC 正規化後の Unicode コードポイントで1～48文字、大文字と小文字を区別します。先頭は文字（L）か十進数字（Nd）、2文字目以降は結合記号（M）・`-`・`_` も使用できます。空白・ドット・パス区切り・既定で無視される文字は不可です。NFKC 正規化後に大文字と小文字を区別せず、`user`、`constructor`、`prototype`、`CON`、`PRN`、`AUX`、`NUL`、`COM1`～`COM9`、`LPT1`～`LPT9` は予約されています。

同じ名前ではアプリの起動中、下書き・取り消し履歴・ジョブ・リクエスト ID を共有し、最後の編集が反映されます。別名ならプロンプト・人物・座標・モデル・設定・適用中の参照・画像・マスク・取り消し履歴が独立します。保存済みプリセット・分類・ライブラリ・履歴・結果は共通です。名前は認証には使えません。保存時に競合したら最新版を読み直して確認します。

生成は A → B → C → A の順に1枚ずつ、待機中の作業者が1人なら連続で処理します。現在の1枚が終わるとユーザーの依頼が優先されます。接続を切っても他の作業者や受付済みの処理は継続します。アプリの完全終了で一時編集と受付記録は消えます。
