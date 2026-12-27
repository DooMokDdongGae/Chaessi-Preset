# Chaessi Preset v4.0.4 PUBLIC · Chaessi Preset MCP v1.1.0 PUBLIC

## 한국어

### 프롬프트를 만드는 AI에서, 이미지 제작 도구를 사용하는 AI로.

<img width="100%" alt="배경과 캐릭터를 나누어 그리고 한 작품으로 완성하는 세 AI" src="https://raw.githubusercontent.com/DooMokDdongGae/Chaessi-Preset/v4.0.4/.github/assets/chaessi-preset-hero.webp">

**이 이미지도 Chaessi Preset으로 제작했습니다.**

왼쪽의 AI는 배경을, 오른쪽의 AI는 캐릭터를 그리고 있습니다.
가운데의 AI는 두 요소를 하나의 작품으로 완성해 보여줍니다.

이 대표 이미지 역시 사람과 AI의 협업으로 만들어졌습니다.
AI가 장면을 기획하고 프롬프트를 구성한 뒤, MCP를 통해 Chaessi Preset을 직접 사용하여 이미지를 생성했습니다.
이후 사용자가 프롬프트를 다듬고 인페인팅을 거쳐 완성했습니다.

채씨 프리셋에 AI를 연결하면 저장된 프리셋 검색부터
이미지 생성, 참조 이미지 구성, 부분 수정, 결과 비교와
검수까지 자연어로 요청할 수 있습니다.

모든 기능의 위치와 사용법을 외울 필요는 없습니다.
만들고 싶은 장면을 설명하고, AI와 함께 완성해 보세요.

## English

### From an AI that writes prompts to an AI that uses image creation tools.

**This image was also created with Chaessi Preset.**

The AI on the left creates the background, while the AI on the right designs the character. The AI in the center brings both elements together into a finished illustration.

The hero image itself was created through human–AI collaboration.
AI planned the scene, composed the prompts, and directly operated Chaessi Preset through MCP to generate the image.
The user then refined the prompts and completed the illustration through inpainting.

Connect AI to Chaessi Preset and use natural language
to search saved presets, generate images, configure
reference images, make targeted edits, compare results,
and review your work.

You don't need to memorize every feature or menu.
Describe the scene you envision and bring it to life
together with AI.

## 日本語

### プロンプトを作るAIから、画像制作ツールを使いこなすAIへ。

**この画像もChaessi Presetで制作しました。**

左のAIは背景を、右のAIはキャラクターを描いています。
中央のAIは、その二つの要素を一つの作品に仕上げて披露しています。

このメインビジュアルも、人とAIの共同作業によって生まれました。
AIが構図を考え、プロンプトを作成し、MCPを通じてChaessi Presetを直接操作して画像を生成しました。
その後、ユーザーがプロンプトを調整し、インペイントを施して完成させました。

Chaessi PresetにAIを接続すると、保存したプリセットの検索から画像生成、参照画像の設定、部分修正、仕上がりの比較やチェックまで、自然な言葉で依頼できます。

すべての機能の場所や使い方を覚える必要はありません。
思い描いたシーンを伝えて、AIと一緒に完成させましょう。

---

## 한국어 · 주요 변경 사항

[다운로드 · Windows x64 ZIP](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v4.0.4/Chaessi-Preset-v4.0.4-Windows-x64.zip) · [Release / SHA-256](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v4.0.4)

**Windows x64**에서 통합 ZIP 전체를 고정 폴더에 풀고 `Chaessi-Preset-v4.0.4-x64.exe`를 실행하세요. 일반 작업에는 AI·MCP·Node.js가 필요 없습니다. 온라인 생성에는 본인의 NovelAI 계정과 권한이 필요합니다. 기존 사용자는 먼저 편집을 저장하고 트레이까지 종료한 뒤 실제 데이터 폴더 전체를 백업하세요.

- **모델 선택** — V5 Full은 High·Medium, V5 Curated는 High로 텍스트 생성과 이미지 기반 생성(I2I)을 지원합니다. Curated 결과를 부분 수정하려면 원본으로 지정하고 직접 Full로 바꾼 뒤 Inpaint 마스크를 칠하세요. 자동 전환은 없습니다. V4.5 자료는 읽고 편집·저장할 수 있지만 새 생성에는 V5가 필요합니다.
- **캐릭터 편집** — 불러오면 저장한 이름과 긍정·부정 프롬프트가 함께 바뀝니다. 추가하면 이름을 유지하고 각 칸의 마지막 유효한 커서 위치에 삽입합니다. 선택 범위가 있거나 위치가 없으면 다음 줄에 붙입니다. 연속 추가와 실행 취소 중에도 좌표·활성 상태와 모델·해상도·시드는 그대로입니다.
- **이미지와 기록** — PNG 메타데이터에서 적용할 항목을 선택합니다. 외부 이미지·JSON 입력이 성공하면 입력 창이 닫힙니다. 히스토리에서 한 장, 선택한 여러 장 또는 전체를 원본과 메타데이터 그대로 저장합니다. 이름이 겹치면 번호가 붙습니다.
- **실행 설정** — 앱 정보 → 실행 설정에서 창을 닫아도 트레이에 상주할지, Windows 로그인 시 백그라운드에서 시작할지 따로 선택합니다. 기본은 둘 다 꺼짐입니다. 다시 실행하면 기존 창을 엽니다. 트레이에서 **완전 종료**할 수 있습니다.
- **Chaessi Preset MCP v1.1.0** — 78개 도구로 검색부터 편집·생성·결과 확인까지 지원합니다. 작업자마다 편집 공간이 분리되며 저장 자료와 생성 대기열을 공유합니다. 진행 중인 한 장이 끝나면 사용자 요청을 먼저 처리하고 AI끼리 한 장씩 돌아갑니다. 앱과 MCP 버전은 따로 관리합니다.

### AI 연결 호환성

| AI | 사용 환경 | MCP 연결 |
| --- | --- | --- |
| ChatGPT | Desktop 로컬 Work | ✅ 실증 완료 |
| Codex | Desktop·CLI | ✅ 실증 완료 |
| Claude | Desktop | 🟢 규격상 직접 연결 가능 |
| Claude | Claude Code | 🟢 규격상 직접 연결 가능 |
| Gemini | Antigravity CLI | 🟢 규격상 직접 연결 가능 |
| Gemini | 웹·모바일 | 🟡 원격 MCP 주소 필요 |
| ChatGPT | 웹·닷 | 🟡 원격 연결 필요 |
| Muse | 클라우드 | 🟡 전용 중계기 사용 |

✅ 기존 비공개 개발 환경의 연결 실증입니다. 이번 PUBLIC 배포본의 클라이언트별 시험이나 모든 이미지 생성·편집·결제 검증을 뜻하지 않습니다. 🟢 공식 규격상 로컬 직접 연결이 가능하며 실연결은 확인하지 않았습니다. 🟡 클라우드에서 직접 호출하려면 원격 구성이 필요합니다. Muse 전용 중계기는 별도입니다. OS·계정·요금제·지역·버전·플랫폼 정책에 따라 달라집니다.

**PUBLIC 시험 범위** — 격리 환경에서 공식 SDK로 78개 도구 목록, 상태·프리셋 목록 조회와 재연결을 확인했습니다. v3.9.1의 읽기 전용 등록은 보존하고 새 서버의 권한을 따로 검토하세요.

**중계기가 필요한가요?** 로컬 MCP를 실행하는 데스크톱 AI는 Node.js로 직접 연결할 수 있습니다. 클라우드 AI에는 별도 원격 경로나 중계기가 필요할 수 있습니다. 아래 공식 연결 안내와 명세를 AI에게 전달하고 내 PC에 맞게 설정해 달라고 요청하세요. 중계기·터널은 포함되지 않으며 자동 등록하지 않습니다.

연결 전 클라이언트의 권한을 확인하세요. AI가 프리셋과 히스토리, 이미지와 프롬프트를 읽거나 외부로 전달하고 저장 자료를 변경·삭제할 수 있습니다. 이미지 생성·편집은 Anlas를 쓸 수 있습니다. 처음에는 “상태와 프리셋 목록만 확인하고 변경·생성하지 마”라고 요청하세요.

[README](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/README.ko.md) · [AI 연결 안내](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP.ko.md) · [개발자 명세](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP-Developer.ko.md) · [tools.json](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/mcp/tools.json) · [업데이트·복구](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/UPDATING.ko.md) · [온라인 도움말](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=ko)

---

## English · What’s new

[Download · Windows x64 ZIP](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v4.0.4/Chaessi-Preset-v4.0.4-Windows-x64.zip) · [Release / SHA-256](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v4.0.4)

Extract the full **Windows x64** ZIP to a permanent folder and run `Chaessi-Preset-v4.0.4-x64.exe`. Ordinary use requires no AI client, MCP or Node.js. Online generation requires your own NovelAI account and access. If updating, save your edits, quit from the tray and back up the entire data folder first.

- **Models** — V5 Full offers High and Medium, and V5 Curated offers High for Text to Image and Image to Image (I2I). To inpaint a Curated result, set it as the source, select Full yourself and paint the Inpaint mask. The model never switches automatically. You can read, edit and save V4.5 records. Choose V5 for new images.
- **Character editing** — Load restores the saved name and both positive and negative prompts. Append keeps the name and inserts text at each field’s last valid caret, starting a new line if there is a selection or no valid caret. Repeated appends and Undo preserve positions, enabled states, model, size and seed.
- **Images and History** — Choose which PNG metadata fields to apply. The input dialog closes after a successful external image or JSON import. Save one, selected or all History images with original bytes and metadata. A number resolves filename collisions.
- **Startup** — Under App info → Startup and background, choose whether to keep running in the tray on close and whether to start in the background at Windows sign-in. Both default to off. Launch again to reopen the existing window. Choose **Quit** in the tray to exit fully.
- **Chaessi Preset MCP v1.1.0** — Use 78 tools for search, editing, generation and review. Each actor gets a separate editor. Saved assets and the queue are shared. Once the current image finishes, user requests go first, then AI actors take turns one image at a time. App and MCP versions are independent.

### AI compatibility

| AI | Environment | MCP connection |
| --- | --- | --- |
| ChatGPT | Desktop, local Work | ✅ Connection tested |
| Codex | Desktop and CLI | ✅ Connection tested |
| Claude | Desktop | 🟢 Direct by specification |
| Claude | Claude Code | 🟢 Direct by specification |
| Gemini | Antigravity CLI | 🟢 Direct by specification |
| Gemini | Web and mobile | 🟡 Remote MCP URL required |
| ChatGPT | Web and dot | 🟡 Remote connection required |
| Muse | Cloud | 🟡 Dedicated relay |

✅ Connection tested in an earlier private development environment. This does not certify each client against the PUBLIC build or cover all generation, editing or paid operations. 🟢 Local connection supported by the published protocol, untested here. 🟡 Direct calls from the cloud require remote setup. The Muse relay is separate. Availability varies by OS, account, plan, region, version and platform policy.

**PUBLIC checks** — In isolation, the official SDK verified discovery of 78 tools, status, preset listing and reconnection. Keep the v3.9.1 read-only entry separate and review the new server’s permissions.

**Do I need a relay?** Desktop clients that run local MCP can connect directly through Node.js. Cloud AI may require a remote route or a relay. Give your AI the official guide and specification below and ask it to tailor the setup to your PC. No relay or tunnel is bundled. Registration is manual.

Check client permissions first. AI may read and transmit presets, History, images and prompts or change and delete saved records. Generation and editing may spend Anlas. Start with “Check only the status and preset list. Don’t change anything or generate images.”

[README](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/README.en.md) · [Connect AI](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP.en.md) · [Developer reference](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP-Developer.en.md) · [tools.json](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/mcp/tools.json) · [Update and recovery](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/UPDATING.en.md) · [Online help](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=en)

---

## 日本語 · 主な変更点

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
