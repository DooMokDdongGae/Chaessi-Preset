# Chaessi Preset MCP · 5.0.0

## 한국어

[AI 연결](../docs/MCP.ko.md) · [기술 명세](../docs/MCP-Developer.ko.md) · [업데이트와 복구](../docs/UPDATING.ko.md)

**AI 연결**에서 사용할 대상 하나를 선택하세요. 앱만으로도 편집할 수 있습니다. 기존 연결이 있다면 등록 경로와 허용 범위를 먼저 확인하세요.

1. 기존 등록을 우선 사용합니다. 처음 연결할 때 Microsoft Store에서 설치한 ChatGPT 데스크톱 감지가 개선됐습니다. 새 등록이 필요하면 권한을 확인하세요. 조회만 필요하면 **읽기만 허용**을 선택하고 **동의하고 연결**을 누릅니다. ChatGPT와 Codex가 같은 설정을 쓰면 한 번만 등록합니다. 같은 이름이 다른 앱을 가리키면 덮어쓰지 마세요.
2. 설정 완료 후 재시작 안내가 뜨면 ChatGPT 데스크톱을 완전히 종료한 뒤 다시 엽니다. **첫 요청문 복사**를 누르고 로컬 Work 세션에 붙여넣어 직접 보내세요. 복사에 실패하면 아래 문장을 선택하세요.

> 채씨 프리셋에 연결해서 현재 상태를 확인해 줘.

3. 등록만 되어 있으면 **등록됨 · 응답 대기**로 표시됩니다. 유효한 응답이 오면 별도 확인 없이 바로 **연결됨**으로 바뀝니다. 웹 세션에서는 로컬 등록을 확인할 수 없습니다.

- **뮤즈**에서는 기존 중계기를 먼저 확인합니다. 응답이 늦어도 기존 설정을 지우지 마세요. **뮤즈에 부탁하기**로 요청을 전달합니다. 필요한 연결을 뮤즈에서 준비하고 앱 쪽 수정이 필요하면 Codex에 전달할 요청을 작성하도록 합니다. 등록만 되어 있으면 응답을 기다리고, 유효한 응답이 오면 별도 확인 없이 바로 **연결됨**으로 바뀝니다.

## English

[Connect AI](../docs/MCP.en.md) · [Developer guide](../docs/MCP-Developer.en.md) · [Update and recovery](../docs/UPDATING.en.md)

Choose one target in **Connect AI**. You can edit without AI. Check the path and permissions of any existing connection first.

1. Use an existing registration first. The fix improves detection of Microsoft Store installations of ChatGPT desktop during initial setup. For a new registration, review access, choose **Allow reading only** for lookup and select **Agree and connect**. Register once if ChatGPT and Codex share settings. Keep any same-name entry for a different app intact.
2. If prompted, fully quit and reopen ChatGPT desktop after setup. Select **Copy first request**, paste it in local Work and send it yourself. If copying fails, select this sentence.

> Connect to Chaessi Preset and check its current status.

3. Registration alone shows **Registered · Awaiting response**. A valid response changes this to **Connected** immediately, with no confirmation click. A web session cannot verify a local registration.

- **Muse** checks for an existing relay first. Keep existing settings if there is no immediate reply. Use **Ask Muse** to have it prepare its own connection and describe any changes needed in the app for Codex. After registration, Muse waits for a response and shows **Connected** automatically when a valid response arrives.

## 日本語

[AI 接続](../docs/MCP.ja.md) · [技術仕様](../docs/MCP-Developer.ja.md) · [更新と復旧](../docs/UPDATING.ja.md)

**AI 接続** で対象を1つ選びます。AI なしでも編集できます。既存の接続がある場合は、まず登録先と権限を確認します。

1. 既存の登録を優先します。初回接続時に Microsoft Store 版の ChatGPT デスクトップを検出しやすくなりました。新規登録時は権限を確認し、照会だけなら **読み取りのみ許可** を選んで **同意して接続** を押します。ChatGPT と Codex が設定を共有していれば登録は1回です。同名の別アプリを上書きしないでください。
2. 設定後に再起動の案内が出たら ChatGPT デスクトップを完全に終了して開き直します。最初の依頼文をコピーし、ローカル Work に貼り付けて自分で送信します。コピーできない場合は次の文を選択します。

> Chaessi Preset に接続して、現在の状態を確認して。

3. 登録だけでは **登録済み · 応答待ち** と表示されます。有効な応答を受け取るとすぐに **接続済み** に変わり、確認ボタンを押す必要はありません。ウェブではローカル登録を確認できません。

- **ミューズ** では既存の中継を先に確認します。応答が遅くても既存設定は残します。**ミューズに依頼** で依頼文を渡し、自分の環境で接続を準備してもらいます。アプリ側の変更が必要なら Codex に渡す依頼文を作成してもらいます。 登録だけでは応答待ちとなり、有効な応答を受け取ると手動確認なしですぐに **接続済み** に変わります。

[JSON Schema](tools.json)
