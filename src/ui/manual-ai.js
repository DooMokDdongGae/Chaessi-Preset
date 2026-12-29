// The two guides share the same product instructions, links and examples.
import {labels} from './ai-connect-text.js';
const repo = 'https://github.com/DooMokDdongGae/Chaessi-Preset';
const ref = repo + '/blob/main/';
const langs = ['ko','en','ja'];
const localized = (ko,en,ja) => ({ko,en,ja});
const chapter = (id,image,imageNote,ko,en,ja) => ({id,image,imageNote,ko,en,ja});
const setup = chapter('startup','startup-v404',
  localized('트레이와 로그인 실행은 각각 선택합니다.','Tray and sign-in settings are independent.','トレイとログイン時の起動を個別に選びます。'),
  ['설치·업데이트와 트레이','Windows x64에서 앱만 쓰려면 AI 연결이나 Node.js 설치가 필요 없습니다. 실제 생성에는 NovelAI 계정과 권한이 필요합니다.',[
    '업데이트 전에는 편집을 저장하고 대기 작업이 끝났는지 확인합니다. 트레이(시계 옆 아이콘 영역)에서도 앱을 완전히 종료하고 현재 데이터 폴더(기본 %APPDATA%\\Chaessi Preset) 전체를 안전한 곳에 복사하세요.',
    '5.0.1부터는 폴더형만 제공합니다. ZIP의 SHA-256을 SHA256SUMS.txt와 대조하고 고정 위치에 한 번만 모두 푸세요. 구성 파일과 mcp 폴더를 함께 두고 Chaessi Preset.exe를 바로 실행하세요. 실행할 때마다 다시 풀지 않습니다.',
    '기존과 같은 Windows 계정에서 프리셋·히스토리·설정을 확인합니다. 자료가 보이지 않으면 저장이나 초기화를 멈추고 앱 종료 후 계정과 데이터 위치를 확인하세요. 이전 버전과 동시에 열지 마세요.',
    '상단 「앱 정보」 → 「실행 설정」에서 「창을 닫아도 트레이에 상주」와 「Windows 로그인 시 백그라운드에서 시작」을 각각 켜거나 끕니다. 기본은 둘 다 꺼짐입니다. 이동·이름 변경 전에는 자동 실행을 끄고 새 위치에서 다시 설정하세요.',
    '앱을 다시 실행하거나 트레이 메뉴에서 「열기」를 누르면 기존 창이 나타납니다. 종료할 때는 트레이에서 「완전 종료」를 선택하세요.',
    '업데이트할 때는 이전 설치 폴더와 AI 연결 설정을 백업하세요. 새 ZIP을 따로 풀고 기존 고정 경로에 새 묶음 전체를 두세요. 파일을 섞지 말고, 문제가 생기면 앱을 완전히 종료하고 이전 묶음 전체를 원래 위치로 복원하세요.'
  ],'앱과 MCP 모두 5.0.1입니다. 기존 연결 경로와 읽기 권한을 유지하세요. 연결을 점검할 때는 새 대화에서 도구 목록과 상태만 확인하세요.'],
  ['Install, update and use the tray','On Windows x64 you can use the app without an AI connection or Node.js. Generation requires NovelAI access.',[
    'Before updating, save edits, wait for queued work and quit the app completely, including the system tray near the clock. Back up the entire current data folder (default %APPDATA%\\Chaessi Preset) to a safe location.',
    'From 5.0.1, only the portable folder is available. Check the ZIP’s SHA-256 against SHA256SUMS.txt. Extract it once to a fixed location. Keep all files and the mcp folder together. Run Chaessi Preset.exe directly without extracting again.',
    'Use the same Windows account to check presets, History and settings. If anything is missing, avoid saving or resetting. Quit and check the account and data location. Never run both versions together.',
    'In App info → Startup and background, independently toggle Keep running in the tray when the window closes and Start in the background at Windows sign-in. Both start off. Turn startup off before moving or renaming the EXE, then set it again in the new location.',
    'Launch again or choose Open from the tray menu to show the existing window. Choose Quit there to exit completely.',
    'Before updating, back up the installation folder and AI connection settings. Extract the new ZIP separately and replace the whole set at the same path. Keep versions separate. To roll back, quit completely and put the entire previous set back in its original location.'
  ],'Both the app and MCP are at 5.0.1. Keep the existing registration path and read permissions. Check only the tool list and status in a new conversation.'],
  ['導入・更新とトレイ','Windows x64 でアプリだけを使うなら AI 接続や Node.js は不要です。生成には NovelAI の利用権限が必要です。',[
    '更新前に作業を保存し、待機中の処理が終わってから時計付近のトレイも含めて完全に終了します。今のデータフォルダー（既定は %APPDATA%\\Chaessi Preset）全体を安全な場所にコピーします。',
    '5.0.1 からはフォルダー版のみです。ZIP の SHA-256 を SHA256SUMS.txt と照合し、固定の場所に一度だけすべて展開します。構成ファイルと mcp フォルダーを一緒に保ち、毎回展開し直さずに Chaessi Preset.exe を直接起動します。',
    '同じ Windows アカウントでプリセット・履歴・設定を確認します。見つからなければ保存や初期化をせずに終了し、アカウントと保存場所を確認してください。旧版との同時起動は避けます。',
    '上部の「アプリ情報」→「起動とバックグラウンド」で「ウィンドウを閉じてもトレイに常駐する」と「Windows サインイン時にバックグラウンドで起動する」を個別に切り替えます。初期値は両方オフです。移動や改名前に自動起動を解除し、新しい場所で設定し直します。',
    '再起動操作かトレイの「開く」で既存の画面を表示します。終了時はトレイから「完全に終了」を選びます。',
    '更新前に旧フォルダーと AI 接続設定をバックアップします。新しい ZIP を別の場所に展開し、同じ固定パスで一式を入れ替えます。版を混在させず、問題があれば完全に終了して以前の一式を元の場所に戻します。'
  ],'アプリと MCP はともに 5.0.1 です。登録先と読み取り権限は維持します。新しい会話でツール一覧と状態だけを確認します。']);

const examples = chapter('ai-examples',null,
  localized('같은 원본에서 나뉜 기존 공개 작업 예입니다. AI 실행 결과가 아닙니다.','Earlier public examples branching from one source, shown to explain possible edits.','同じ原画から分岐した従来の公開例です。AI 連携の実行結果ではありません。'),
  ['AI와 이미지 만들기 · MCP','MCP(Model Context Protocol)는 AI가 앱의 도구를 찾아 사용하는 연결 규격입니다. 메뉴를 몰라도 원하는 결과와 유지할 조건을 말해 보세요. 아래는 연결 후 한 가지씩 요청할 예입니다.',[
    '저장해 둔 그림체와 캐릭터 중에서 어울리는 조합을 찾아 의상만 바꿔서 세 가지 분위기로 만들어 줘.',
    '어제 생성한 이미지 중 내가 고른 장면을 불러와서 모델과 시드는 유지하고 배경만 바꿔 줘.',
    '이 이미지에서 수정할 부분만 인페인트하고 나머지 구도와 분위기는 최대한 유지해 줘.',
    '현재 프롬프트의 중복이나 충돌을 확인하고 지정한 스타일을 유지하면서 정리해 줘.',
    '저장한 참조 이미지 중에서 이번 장면에 어울리는 캐릭터와 화풍 참조를 찾아 적용해 줘.',
    '여러 장을 생성한 뒤 결과를 비교해서 구도와 조명이 가장 자연스러운 장면을 골라 줘.',
    'Anlas가 추가로 소모되지 않는 조건에서 가능한 작업만 진행해 줘. 비용이 불확실하면 멈춰 줘.',
    '지난 작업의 생성 설정과 프롬프트를 확인하고 선택한 결과를 원본 화질로 저장해 줘.',
    '이 그림을 개선하는 데 채씨 프리셋의 어떤 기능을 활용할 수 있는지 살펴보고 추천해 줘.',
    '기존 이미지의 구도를 유지하면서 캔버스를 확장하고 필요한 영역만 수정할 수 있는 방법을 찾아줘.'
  ],'먼저 계획과 비용만 요청해 보세요. AI는 자기 편집 공간을 봅니다. 공유 히스토리의 항목을 지정해 주세요. 실행 범위와 이미지 비교 능력은 플랫폼에 따라 다르고 결과가 보장되지는 않습니다.'],
  ['Make images with AI · MCP','MCP (Model Context Protocol) lets AI discover and combine app tools. Describe the result and what must stay the same, even if you don’t know the menus. Try one request at a time after connecting.',[
    'Pair a saved art style with a character. Create three moods by changing only the outfit.',
    'Open the scene I chose from yesterday’s History. Keep the model and seed and change only the background.',
    'Use Inpaint only on the area I marked. Preserve the framing and mood as closely as possible.',
    'Find duplicate or conflicting prompts and tidy them up while keeping my chosen style.',
    'Find suitable character and style references in the saved library and apply them to this scene.',
    'Generate several images and compare them. Pick the one with the most natural composition and lighting.',
    'Only do work that costs no additional Anlas. Stop if the cost is uncertain.',
    'Check the settings and prompt from my last job and save my chosen result at original quality.',
    'Look through the available Chaessi Preset tools and recommend ways to improve this picture.',
    'Find a way to expand the canvas and retouch just the necessary areas while keeping the composition.'
  ],'Start by asking for a plan and cost only. AI sees its own draft, so identify a shared History item. Available actions and visual comparison depend on the platform. Check the result yourself.'],
  ['AI と画像を作る · MCP','MCP（Model Context Protocol）は AI がアプリのツールを探して組み合わせるための接続規格です。メニューが分からなくても目的と残す条件を伝えられます。接続後、次の例を一つずつ試してください。',[
    '保存した画風と人物から合う組み合わせを探し、衣装だけを変えて3つの雰囲気を作って。',
    '昨日の履歴から選んだ場面を開き、モデルとシードを維持して背景だけを変えて。',
    '指定した部分だけを Inpaint で直し、構図と雰囲気はできるだけ残して。',
    '今のプロンプトの重複や矛盾を調べ、指定したスタイルを維持して整理して。',
    '保存した参照画像からこの場面に合う人物と画風を探して適用して。',
    '何枚か生成して比較し、構図と光が一番自然なものを選んで。',
    'Anlas を追加消費しない作業だけ進めて。料金が不明なら止めて。',
    '前の作業の設定とプロンプトを確認し、選んだ結果を元の画質で保存して。',
    'この絵を改善するために使える Chaessi Preset の機能を調べて提案して。',
    '構図を保ってキャンバスを広げ、必要な場所だけを直す方法を探して。'
  ],'最初は計画と費用だけを尋ねましょう。AI は自分の下書きを見るので、共有履歴の項目を指定します。実行範囲や画像比較能力はサービス次第です。仕上がりはご自身でも確認してください。']);
examples.imageFile = 'workflow.webp';

const routes = chapter('ai-connect','mcp-routes',
  localized('윗줄은 직접 연결, 아랫줄은 별도 중계기를 쓰는 예입니다.','Local connection above, remote example with a separate relay below.','上段は直接接続、下段は別の中継を使う例です。'),
  ['AI별 MCP 연결 호환성','내 PC에서 서버 프로그램을 실행할 수 있는지 먼저 확인하세요. 같은 AI도 앱과 웹에서 연결 방법이 다릅니다.',[
    '로컬 클라이언트가 표준 입출력(STDIO)으로 프로그램을 실행할 수 있으면 AI → Chaessi Preset MCP → Chaessi Preset 순서로 연결합니다. 외부 서버 없이 「AI 연결과 첫 요청」을 따르세요.',
    '클라우드에서는 AI → 외부 접속 경로 → 중계기 → Chaessi Preset MCP → 앱 순서입니다. 접속 경로는 내 PC까지 길을 열고 중계기는 서비스 요청을 로컬 STDIO로 전달합니다. 공식 터널이 두 역할을 함께 할 수도 있습니다.',
    'Gemini 맞춤 앱을 지원하는 계정은 웹에서 원격 MCP 주소를 등록한 뒤 모바일에서도 사용합니다. ChatGPT 웹은 로컬 설정 파일을 읽지 않습니다. 웹·닷의 원격 도구 지원 여부와 관리자 정책을 확인하세요.'
  ],"✅ 이전 버전에서 연결을 확인한 방식입니다. 사용 중인 기기에서도 도구 목록과 상태를 확인하세요. 생성·편집·결제까지 보장하지 않습니다. 🟢 공식 규격상 로컬 연결이 가능하지만 직접 확인하지 않았습니다. 🟡 원격 구성이 필요합니다. 뮤즈는 별도 중계기를 사용합니다. 지원 범위는 운영체제·계정·요금제·지역·버전·플랫폼 정책에 따라 다릅니다."],
  ['MCP compatibility by AI client','First check whether the client can start a program on this PC. The desktop and web versions of the same AI can differ.',[
    'If the local client can use standard input and output (STDIO), follow “Connect AI and send your first request”. The client talks to Chaessi Preset MCP, which talks to Chaessi Preset. No external server is needed.',
    'Cloud AI → network route → relay → Chaessi Preset MCP → app. The route reaches your PC. The relay forwards the service’s requests over local STDIO. An official tunnel can combine both roles.',
    'Eligible Gemini accounts can add the remote MCP URL as a custom app on the web, then use it on mobile. ChatGPT web does not read local configuration files. Check remote tool availability and administrator policies for web and dot.'
  ],"✅ A connection worked in an earlier version. Check the tool list and status on your own device. This check does not cover generation, editing or billing. 🟢 The published protocol supports a local connection, which we have not verified. 🟡 Remote setup is required. Muse uses a separate relay. Support depends on OS, account, plan, region, version and platform policy."],
  ['AI 別の MCP 接続対応表','まず、この PC でプログラムを起動できるか確認します。同じ AI でもアプリとウェブでは異なります。',[
    '標準入出力（STDIO）でローカルプログラムを起動できれば AI → Chaessi Preset MCP → Chaessi Preset と接続します。外部サーバーは不要です。「AI 接続と最初の依頼」に進みます。',
    'クラウド AI → 外部接続経路 → 中継 → Chaessi Preset MCP → アプリの順です。経路は PC までの通信を確保し、中継はサービスの要求をローカル STDIO に渡します。公式トンネルが両方を担う場合もあります。',
    '対応する Gemini アカウントではウェブでカスタムアプリのリモート MCP URL を登録し、モバイルでも使えます。ChatGPT ウェブはローカル設定を読みません。ウェブ・dot の対応状況と管理者の方針を確認してください。'
  ],"✅ 以前の版で接続を確認した方法です。お使いの環境でもツール一覧と状態を確認してください。生成・編集・課金までは保証しません。🟢 公式仕様ではローカル接続に対応していますが、実機では未確認です。🟡 リモート構成が必要です。ミューズは別の中継を使います。OS・アカウント・プラン・地域・版・サービスの方針によって異なります。"]);
routes.table = {
  "ko": [
    [
      "AI",
      "사용 환경",
      "MCP 연결"
    ],
    [
      "ChatGPT",
      "Desktop 로컬 Work",
      "✅ 이전 버전 연결 확인"
    ],
    [
      "Codex",
      "Desktop·CLI",
      "✅ 이전 버전 연결 확인"
    ],
    [
      "Claude",
      "Desktop",
      "🟢 규격상 직접 연결 가능"
    ],
    [
      "Claude",
      "Claude Code",
      "🟢 규격상 직접 연결 가능"
    ],
    [
      "Gemini",
      "Antigravity CLI",
      "🟢 규격상 직접 연결 가능"
    ],
    [
      "Gemini",
      "웹·모바일",
      "🟡 원격 MCP 주소 필요"
    ],
    [
      "ChatGPT",
      "웹·닷",
      "🟡 원격 연결 필요"
    ],
    [
      "Muse",
      "클라우드",
      "🟡 전용 중계기 생성 또는 재사용"
    ]
  ],
  "en": [
    [
      "AI",
      "Environment",
      "MCP connection"
    ],
    [
      "ChatGPT",
      "Desktop, local Work",
      "✅ Connected in a prior version"
    ],
    [
      "Codex",
      "Desktop and CLI",
      "✅ Connected in a prior version"
    ],
    [
      "Claude",
      "Desktop",
      "🟢 Direct by specification"
    ],
    [
      "Claude",
      "Claude Code",
      "🟢 Direct by specification"
    ],
    [
      "Gemini",
      "Antigravity CLI",
      "🟢 Direct by specification"
    ],
    [
      "Gemini",
      "Web and mobile",
      "🟡 Remote MCP URL required"
    ],
    [
      "ChatGPT",
      "Web and dot",
      "🟡 Remote connection required"
    ],
    [
      "Muse",
      "Cloud",
      "🟡 Create or reuse a dedicated relay"
    ]
  ],
  "ja": [
    [
      "AI",
      "利用環境",
      "MCP 接続"
    ],
    [
      "ChatGPT",
      "Desktop のローカル Work",
      "✅ 以前の版で接続確認"
    ],
    [
      "Codex",
      "Desktop・CLI",
      "✅ 以前の版で接続確認"
    ],
    [
      "Claude",
      "Desktop",
      "🟢 仕様上は直接接続可能"
    ],
    [
      "Claude",
      "Claude Code",
      "🟢 仕様上は直接接続可能"
    ],
    [
      "Gemini",
      "Antigravity CLI",
      "🟢 仕様上は直接接続可能"
    ],
    [
      "Gemini",
      "ウェブ・モバイル",
      "🟡 リモート MCP URL が必要"
    ],
    [
      "ChatGPT",
      "ウェブ・dot",
      "🟡 リモート接続が必要"
    ],
    [
      "Muse",
      "クラウド",
      "🟡 専用の中継を作成または再利用"
    ]
  ]
};

const local = chapter('ai-local','mcp-routes',routes.imageNote,
  ['AI 연결과 첫 요청','앱에서 「AI 연결」을 열면 기존 연결을 먼저 확인합니다. ChatGPT와 뮤즈에서 정상 응답이 확인되면 「연결됨」이 표시됩니다. 새로 등록하거나 요청문을 다시 복사하지 않아도 됩니다.',[
    '「ChatGPT 데스크톱」을 고릅니다. 대상과 기본 「읽기만 허용」을 확인한 뒤 「동의하고 연결」을 누릅니다. Codex와 설정을 공유하면 한 번만 등록하세요. 충돌이 뜨면 덮어쓰지 말고 기존 항목을 확인하세요.',
    '처음 등록한 뒤 안내가 나오면 상대 앱을 완전히 종료하고 다시 엽니다. 「첫 요청문 복사」를 눌러 ChatGPT의 로컬 Work 세션에 붙여 넣습니다. 복사가 안 되면 아래 문장을 직접 선택하세요.',
    '「등록됨 · 응답 대기」는 등록만 확인된 상태입니다. 같은 세션에서 상태 두 번과 도구 목록만 요청하고 「다시 확인」을 누르세요. 「복구 필요」가 뜨면 표시된 경로와 설정부터 확인합니다.',
    '뮤즈를 처음 쓴다면 「뮤즈」를 선택하고 권한을 확인한 뒤 「동의하고 연결」을 누르세요. 「뮤즈에 부탁하기」로 복사한 요청문을 뮤즈에 붙여 넣으세요. 뮤즈에게 이 MCP를 살펴보고 중계기가 없으면 먼저 만들어 연결하고, 있으면 재사용해 달라고 하세요.',
    '「다른 AI」에서는 「연결 요청 복사」를 눌러 사용 중인 AI에 붙여 넣으세요. “Chaessi Preset MCP를 살펴보고 제 환경에 맞게 연결해 주세요.” 지원하는 방식으로 직접 연결하고, 필요할 때만 중계기를 쓰도록 요청하세요.',
    '기존 설정은 보존하고 설치·외부 공개·추가 권한·연결 서비스 비용은 먼저 동의를 받도록 하세요. 연결 확인은 같은 세션에서 도구 목록 한 번과 status 두 번만 요청하세요. 「다른 AI」에서 응답을 직접 본 뒤 「AI 응답을 확인했어요」를 누릅니다.',
    '다음에는 저장한 연결을 다시 확인하세요. 그만 쓰려면 대상을 확인한 뒤 「연결 해제」를 선택합니다. 여기서 만든 연결만 해제하고 기존 공유 설정은 유지합니다.'
  ],'동의하고 연결하면 선택한 대상의 설정이 바뀔 수 있습니다. 기존 연결을 먼저 확인하세요. 상태 확인을 위해 이미지를 생성하거나 채팅에 계정 키를 보낼 필요는 없습니다.'],
  ['Connect AI and send your first request','Open Connect AI to check existing connections. ChatGPT and Muse show Connected when a response is verified. No new registration or copied request is needed in that case.',[
    'Select ChatGPT desktop. Confirm the target and the default Allow reading only option before selecting Agree and connect. Register only once if Codex shares its settings. Resolve conflicts without overwriting existing entries.',
    'After first registration, fully quit and reopen the client if prompted. Choose Copy first request and paste into a local Work session in ChatGPT. If copying fails, select the sentence below.',
    'Registered · Awaiting response means only the registration has been found. Ask for two status checks and the tool list in one session, then choose Check again. For Repair required, follow the instructions to check the path and settings.',
    'New to Muse? Select Muse, check permissions and choose Agree and connect. Choose Ask Muse and paste the copied request into Muse. Ask it to inspect this MCP, reuse an existing relay or, if none exists, create one before connecting.',
    'For Another AI, choose Copy connection request and paste it into the AI you use. “Please review Chaessi Preset MCP and connect it using a method that works in my environment.” Ask it to connect directly if supported and use a relay only if needed.',
    'Keep current settings. Require consent before installation, public access, extra permissions or connection charges. In one session request only the tool list once and status twice. For Another AI, select I saw the reply only after seeing its response.',
    'Recheck the saved connection next time. To stop using it, confirm the target and choose Disconnect. Only the connection made here is removed. Existing shared settings stay intact.'
  ],'Agreeing to connect can change settings for the selected client. Check for an existing connection first. Checking status requires neither image generation nor a key in chat.'],
  ['AI 接続と最初の依頼','「AI 接続」を開くと既存の接続を確認します。ChatGPT とミューズで応答を確認できると「接続済み」と表示されます。その場合、再登録や依頼文のコピーは不要です。',[
    '「ChatGPT デスクトップ」を選びます。対象と初期値の「読み取りのみ許可」を確認し「同意して接続」を選びます。Codex と設定を共有する場合は一度だけ登録します。競合時は上書きせず既存の項目を調べます。',
    '初回登録後に案内があれば接続先を完全に終了し、開き直します。「最初の依頼文をコピー」で ChatGPT のローカル Work セッションに貼り付けます。コピーできない場合は下の文を選択します。',
    '「登録済み · 応答待ち」は登録だけが確認できた状態です。同じセッションで状態確認を2回とツール一覧を依頼し、「再確認」を押します。「復旧が必要です」と表示されたらパスと設定を確認します。',
    'ミューズ（Muse）を初めて使う場合は「ミューズ」を選び、権限を確認して「同意して接続」を押します。「ミューズに依頼」でコピーした文をミューズに貼り付けます。MCP を調べ、中継がなければ先に作って接続し、あれば再利用するよう頼みます。',
    '「その他の AI」では「接続依頼をコピー」を押し、使っている AI に貼り付けます。「Chaessi Preset MCP を調べて、私の環境に合う方法で接続してください。」対応していれば直接接続し、必要な場合だけ中継を使うよう依頼します。',
    '既存の設定を保ち、インストール・外部公開・権限追加・接続サービスの費用には事前の同意を求めます。接続確認は同じセッションでツール一覧を1回、status を2回だけ依頼します。「その他の AI」では応答を見てから「返答を確認しました」を押します。',
    '次回は保存した接続を再確認します。使い終えたら対象を確認して接続を解除します。ここで作成した接続のみを解除し、既存の共有設定は維持します。'
  ],'接続に同意すると、選択した接続先の設定が変わることがあります。先に既存の接続を確認してください。状態確認のために画像を生成したりキーをチャットに送ったりする必要はありません。']);
local.request = Object.fromEntries(langs.map(l => [l,labels(l).first]));
const team = chapter('ai-team','mcp-queue',
  localized('A가 작업 중일 때 직접 요청한 예입니다.','You submit a request while A is working.','A の処理中にユーザーが依頼した例です。'),
  ['작업자와 공통 대기열','기본 작업자 이름은 연결할 때 준비됩니다. 고급 설정의 --actor는 AI 편집 공간의 이름이며 인증 수단이 아닙니다. 다른 이름이면 프롬프트·캐릭터·좌표·모델·설정·참조·이미지·마스크·되돌리기가 분리됩니다. 프리셋·분류·보관함·히스토리와 결과는 공유합니다.',[
    'assistant-a와 assistant-b처럼 다른 이름을 씁니다. 대소문자를 구분하며 유니코드 NFC 정규화 후 1~48자(코드 포인트)입니다. 첫 글자는 문자나 십진 숫자, 이후에는 결합 표시와 - 및 _도 됩니다. 공백·점·경로 구분자·보이지 않는 기본 무시 문자는 쓸 수 없습니다.',
    '예약어는 NFKC 정규화 후 대소문자와 무관하게 제외합니다. user, constructor, prototype, CON, PRN, AUX, NUL, COM1~9, LPT1~9를 피하세요. 같은 이름은 앱을 완전히 닫기 전까지 초안·되돌리기·작업과 요청 ID를 공유합니다. 편집 전 초안 버전을 확인하세요.',
    'A에게 빛과 카메라를 정해 배경을 만들게 하고 공유 히스토리의 결과 번호를 직접 B에게 알려 주세요. B에게 의상·표정·자세를 구성하게 한 뒤 A에게 광원·그림자·원근과 장면 연결을 검토시킵니다. 최종 선택과 수정은 직접 합니다. AI끼리 자동으로 메시지를 보내지 않습니다.',
    '한 장씩 A → B → C → A 순으로 처리합니다. 한 명만 있으면 계속 진행합니다. 직접 생성을 누르면 진행 중인 한 장이 끝난 직후 사용자 요청을 먼저 처리한 뒤 순환을 재개합니다.',
    'AI 연결이 끊겨도 앱과 접수한 작업은 남습니다. 같은 이름으로 다시 연결해 job_status로 진행을 확인하고 필요하면 job_cancel을 요청하세요. 새 작업마다 고유한 request_id를 쓰세요. 같은 작업자와 같은 요청·ID는 기존 접수 결과를 돌려줍니다.'
  ],'완전 종료 후 임시 초안은 사라질 수 있지만 접수 기록은 남습니다. 결과가 불분명하면 같은 작업자의 요청 ID와 히스토리를 대조하세요. 인수가 바뀌면 같은 ID를 쓸 수 없습니다. 자동 재전송하지 마세요. 공유 자료가 충돌하면 다시 읽고 비교하세요.'],
  ['Actors and the shared queue','Setup supplies an actor name. In advanced settings, --actor names an editing space. It does not authenticate anyone. Different names separate prompts, characters, positions, model, settings, references, images, masks and Undo. Saved presets, categories, libraries, History and results are shared.',[
    'Use distinct names such as assistant-a and assistant-b. Names are case-sensitive and contain 1–48 Unicode code points after NFC normalization. Start with a letter or decimal digit. Combining marks, - and _ are also allowed after that. Avoid spaces, dots, path separators and default-ignorable characters.',
    'Reserved names are compared after NFKC normalization without regard to case. Avoid user, constructor, prototype, CON, PRN, AUX, NUL, COM1–9 and LPT1–9. Until the app quits, the same name shares a draft, Undo, jobs and request IDs. Check the current revision before editing.',
    'Ask A to plan lighting and camera and generate a background. Give B the shared History ID to add clothing, expression and pose. Ask A to check light direction, shadows, perspective and continuity. Choose and edit the final result yourself. AIs do not message each other automatically.',
    'Jobs run one image at a time, A → B → C → A. A lone actor can continue. If you press Generate, your request goes next after the current image finishes. Rotation then resumes.',
    'Disconnecting one AI leaves the app and accepted jobs running. Reconnect with the same name, check job_status and request job_cancel if needed. Use a unique request_id per intent. Repeating the same request, ID and actor returns the existing receipt.'
  ],'Temporary drafts may be lost on exit. Receipts persist across restarts. If in doubt, check the same actor’s request ID against History. Changed arguments conflict with an existing ID. Never resend automatically. Reload and compare conflicting shared records.'],
  ['作業者と共通の生成待ち行列','接続時に作業者名が用意されます。詳細設定の --actor は編集場所の名前で、認証には使えません。名前ごとに文章・人物・位置・モデル・設定・参照・画像・マスク・元に戻す履歴が独立します。保存プリセット・分類・ライブラリ・履歴・結果は共有します。',[
    'assistant-a と assistant-b のように別名を使います。大文字と小文字を区別し、Unicode NFC 正規化後に1～48コードポイントです。先頭は文字か十進数字、以降は結合記号、-、_ も使えます。空白、点、パス区切り、既定で無視される文字は使えません。',
    '予約語は NFKC 正規化後に大文字小文字を区別せず判定します。user、constructor、prototype、CON、PRN、AUX、NUL、COM1～9、LPT1～9 は避けます。同名ならアプリ終了まで下書き・取り消し履歴・ジョブ・要求 ID を共有し、編集前に版を確認します。',
    'A に光とカメラを決めて背景を生成してもらい、共有履歴の ID を自分で B に伝えます。B に衣装・表情・姿勢を整えてもらい、A に光源・影・遠近感・場面の連続性を確認してもらいます。最後は自分で選び、修正します。AI 間の自動連絡はありません。',
    'A → B → C → A の順に1枚ずつ処理し、1人だけなら続行します。自分で生成を押すと処理中の1枚が終わった直後に優先され、その後に交代を再開します。',
    'AI の接続を切ってもアプリと受付済みの処理は続きます。同名で再接続し job_status で確認し、必要なら job_cancel を依頼します。新規依頼ごとに固有の request_id を使います。同じ依頼・作業者・ID を使うと既存の受付結果が返ります。'
  ],'終了すると一時下書きは失われる場合がありますが、受付記録は残ります。不明なときは同じ作業者の要求 ID と履歴を照合します。引数を変えて同じ ID は使えません。自動再送せず、共有記録の競合時も再取得して比較します。']);

const remote = chapter('ai-remote','mcp-routes',routes.imageNote,
[
  "클라우드·중계기와 연결 해제",
  "서비스별로 필요한 구성이 다릅니다. 중계기와 터널은 배포본에 포함되지 않습니다. 아래 조건은 제공사 문서 기준이며 가입 전에 다시 확인하세요.",
  [
    "ChatGPT 웹의 전체 MCP 기능은 Business 및 Enterprise/Edu와 관리자 정책을 확인하세요. Plugins → Add custom MCP server에서 지원되는 HTTPS 주소나 Tunnel을 사용합니다. dot이 별도 로컬 Work를 시작하는 기능과 클라우드에서 직접 호출하는 것은 다릅니다.",
    "OpenAI Secure MCP Tunnel은 지원 제품과 연결한 조직·워크스페이스 권한, 인증, 외부로 나가는 HTTPS 443이 필요합니다. tunnel-client가 이 Windows 환경에서 Node.js STDIO를 직접 실행할 수 있으면 별도 변환기가 필요 없습니다. 공개 플러그인 배포용이 아닙니다. 기본 한도는 요청·응답 각각 전체 10 MiB, 대기 포함 120초입니다.",
    "Gemini 웹·모바일은 현재 미국 내 만 18세 이상 개인 Google 계정, 영어, History 켜짐 조건입니다. 웹의 Connected Apps에서 표준 MCP URL로 추가한 후 모바일에서도 사용합니다.",
    "Tailscale Serve는 사설망 내부용입니다. 설치만으로 외부 AI가 접속할 수 없습니다. Funnel은 인터넷에 공개합니다. 전 요금제 베타이며 MagicDNS·HTTPS 인증서·정책 허가가 필요합니다. TLS 포트는 443·8443·10000이며 대역폭 제한이 있습니다. 자체 인증을 둔 MCP 게이트웨이가 필요합니다. 다른 터널도 STDIO 지원과 접근 제어를 확인하세요.",
    "뮤즈에는 전용 중계기가 필요합니다. 「뮤즈에 부탁하기」로 뮤즈에 이 MCP를 살펴보고 중계기가 없으면 먼저 만들고, 있다면 재사용해 달라고 요청하세요. 다른 AI는 지원하는 방식을 확인해 직접 연결을 우선하고 필요할 때만 중계기를 씁니다. 운영체제, 앱과 Node.js 위치, 인증, 통신 규격과 주소, 이미지·문구 크기, 시간·전송량 제한과 비용을 확인하세요.",
    "연결을 끊으려면 AI 설정에서 이 서버만 비활성화하거나 제거하고 재시작하세요. 원격 앱 권한을 취소하고 중계기·터널과 공개 경로를 끈 뒤 키를 폐기하고 외부 접근이 차단됐는지 확인합니다."
  ],
  "보호할 정보 — 인증되지 않은 접근을 차단하고 필요한 도구만 허용하세요. PC나 앱을 그대로 공개하지 마세요. 주소와 인증정보를 보호하고 NovelAI 토큰은 앱에만 보관하세요. 로컬 연결도 AI에 전송된 프롬프트와 이미지가 외부에서 처리될 수 있습니다. 운영체제 임의 명령 권한은 필요 없습니다. 앱은 외부 서버를 운영하거나 안전성을 보증하지 않습니다."
],
[
  "Cloud connections, relays and disconnecting",
  "Requirements vary by service. The ZIP contains no relay or tunnel. Check these provider requirements again before signing up.",
  [
    "For full MCP on ChatGPT web check Business or Enterprise/Edu eligibility and admin policies. Under Plugins → Add custom MCP server use a supported HTTPS endpoint or Tunnel. dot can also delegate separate local Work tasks. Direct cloud calls still need a remote route.",
    "OpenAI Secure MCP Tunnel requires a supported product, linked organization/workspace permissions, authentication and outbound HTTPS on 443. If tunnel-client can launch Node.js over STDIO in this Windows environment, it can handle both roles. It supports private connections only. Default limits include 10 MiB per complete request or response and 120 seconds including queue time.",
    "Gemini web and mobile currently require a personal Google Account in the US, age 18+, English and History on. Add a standard MCP URL in Connected Apps on the web, then use it on mobile too.",
    "Tailscale Serve stays within a private network. Installing it alone gives cloud AI no access. Funnel exposes a public internet route. This beta is available on all plans and needs MagicDNS, HTTPS certificates and policy permission. It limits bandwidth and uses TLS on ports 443, 8443 or 10000. Put an authenticated MCP gateway behind it. Check access controls and STDIO bridging for other tunnels too.",
    "Muse needs a dedicated relay. Choose Ask Muse and ask it to inspect this MCP and create a relay before connecting if one is missing, or reuse the one you have. Other AI clients should check their supported methods and connect directly when possible, using a relay only when necessary. Check the OS, app and Node.js locations, authentication, protocol, endpoint, image and text limits, timeouts, bandwidth and fees.",
    "To disconnect, disable or remove just this server and restart your AI client. Revoke remote app permissions, stop the relay, tunnel and public route, revoke credentials and confirm that outside access is blocked."
  ],
  "Protect your data. Block unauthenticated access. Expose only essential tools. Keep the PC and app off the public internet. Protect addresses and credentials and keep NovelAI tokens in the app. Even locally connected AI may process images and prompts in the cloud. Arbitrary OS command access is unnecessary. The app does not operate or guarantee the safety of external servers."
],
[
  "クラウド・中継と接続解除",
  "サービスごとに構成は異なります。中継やトンネルは同梱されません。以下は公式資料に基づく条件です。登録前に再確認してください。",
  [
    "ChatGPT ウェブ のフル MCP 対応は Business、Enterprise/Edu と管理者の方針を確認します。Plugins → Add custom MCP server で対応する HTTPS URL または Tunnel を指定します。dot が別のローカル Work を起動する機能とクラウドからの直接呼び出しは異なります。",
    "OpenAI Secure MCP Tunnel は対応製品、関連付けた組織・ワークスペースの権限、認証、外向き HTTPS 443 が必要です。Windows 環境で tunnel-client が Node.js を STDIO で直接起動できれば別の変換処理は不要です。非公開接続専用です。既定の上限は要求・応答各全体 10 MiB、待機込み120秒です。",
    "Gemini ウェブ・モバイル は現在、米国内の18歳以上、個人の Google アカウント、英語、履歴オンが条件です。ウェブの Connected Apps で標準 MCP URL を追加してからモバイルでも利用できます。",
    "Tailscale Serve はプライベートネットワーク内専用です。インストールだけでは外部 AI から届きません。Funnel はインターネットに公開します。全プラン対象のベータ版で、MagicDNS・HTTPS 証明書・ポリシーの許可が必要です。TLS ポートは 443・8443・10000、帯域制限があります。認証付きの MCP ゲートウェイが必要です。他のトンネルでも STDIO 対応とアクセス制御を確認してください。",
    "ミューズには専用の中継が必要です。「ミューズに依頼」で、MCP を調べて中継がなければ先に作成し、あれば再利用して接続するよう頼みます。他の AI には対応方式を調べ、可能なら直接接続し、必要な場合だけ中継を使うよう依頼します。OS、アプリと Node.js の場所、認証、通信規格・URL、画像・文章の容量、時間・転送量の制限と料金を確認します。",
    "切断するには AI 側でこのサーバーだけを無効化または削除し、再起動します。リモートアプリの権限を解除し、中継・トンネル・公開経路を止め、認証情報を失効させ外部から接続できないことを確認します。"
  ],
  "情報の保護 — 未認証のアクセスを遮断し、必要なツールだけを許可します。PC やアプリを直接公開せず、接続先と認証情報を管理し、NovelAI トークンはアプリ内だけに保存します。ローカル接続でも画像やプロンプトがクラウドで処理される場合があります。OS の任意コマンド実行権限は不要です。アプリは外部サーバーを運営せず、安全性も保証しません。"
]);
remote.request = localized(
"Chaessi Preset MCP를 살펴보고 제 환경에 맞게 연결해 주세요. 아래 안내와 도구 명세를 읽고 사용 가능한 연결 방식을 확인해 주세요. 뮤즈라면 기존 중계기를 재사용하고, 없으면 먼저 만들어 연결해 주세요. 다른 AI라면 가능할 때 직접 연결하고 필요할 때만 중계기를 사용해 주세요. 기존 설정과 자료를 보존하고 인증정보는 공개하지 마세요. 설치·가입·외부 공개·추가 권한·연결 서비스 비용이 필요하면 먼저 설명하고 제 동의를 기다려 주세요. 연결 확인은 같은 세션에서 도구 목록(tools/list) 한 번과 status 두 번만 수행해 주세요. 프리셋 조회, 이미지 생성, 자료 변경은 하지 마세요. 연결 결과와 제가 할 일만 알려 주세요. 앞으로 제가 직접 요청한 이미지 생성·편집에 필요한 Anlas는 별도 비용 승인 없이 사용해 주세요. 무료 조건·비용 상한·수량을 지키고 요청 밖의 작업은 하지 마세요.",
"Please review Chaessi Preset MCP and connect it using a method that works in my environment. Read the guide and tool specifications below and check which connections you support. If you are Muse, reuse my existing relay or create one first if I have none. For any other AI, connect directly when supported and use a relay only if necessary. Preserve my settings and data. Keep credentials private. Explain any installation, signup, public access, extra permissions or connection costs and wait for my consent before proceeding. To verify the connection, request only the tool list (tools/list) once and status twice in the same session. Do not read presets, generate images or change my data. Tell me whether it worked and what I need to do next. For image generation or editing I explicitly request later, use the necessary Anlas without asking again about cost. Respect any free-only, spending and quantity limits. Do only what I request.",
"Chaessi Preset MCP を調べて、私の環境に合う方法で接続してください。下記のガイドとツール仕様を読み、対応する接続方法を確認してください。ミューズなら既存の中継を再利用し、なければ先に作って接続してください。他の AI なら可能な限り直接接続し、必要な場合だけ中継を使ってください。既存の設定とデータを保ち、認証情報を公開しないでください。インストール、登録、外部公開、権限追加、接続サービスの費用が必要な場合は先に説明し、私の同意を待ってください。接続確認は同じセッションでツール一覧（tools/list）を1回、status を2回だけ実行してください。プリセットの照会、画像生成、データ変更はしないでください。接続結果と私が行うことだけを教えてください。 今後、私が明示的に依頼した画像生成・編集に必要な Anlas は、費用の再確認なしで使用してください。無料限定・予算上限・枚数の指定を守り、依頼の範囲を超えないでください。");

for (const [i,l] of langs.entries()) {
  setup[l][2].push([
    '등록한 mcp/server.mjs 경로와 작업자는 그대로 두세요. AI를 다시 연결한 뒤 도구 목록 한 번과 상태 두 번을 확인합니다. 새 도구가 보이지 않으면 상대 앱을 완전히 종료하고 다시 엽니다.',
    'Keep the registered mcp/server.mjs path and actor. Reconnect the AI, list the tools and check status twice. If tools are missing, fully quit and reopen the client.',
    '登録済みの mcp/server.mjs の場所と作業者を維持します。AI を再接続し、ツール一覧と2回の状態確認を行います。新しいツールが見つからない場合は接続先を完全終了して再起動します。'
  ][i]);
  setup[l][2].push([
    '트레이 상주와 Windows 로그인 시 시작은 별개입니다. AI에 현재 설정을 조회하게 한 뒤 원하는 변경만 앱에서 승인하세요. 다시 조회해 적용 결과를 확인하세요.',
    'The tray and startup at Windows sign-in are separate settings. Ask the AI to read them first, approve only the change you want in the app and check the settings again.',
    'トレイ常駐と Windows ログイン時の起動は別の設定です。AI に現在の設定を照会してもらい、希望する変更だけをアプリで承認し、もう一度照会して反映を確認します。'
  ][i]);
  const docs = [
    [['AI 연결 안내','Connect AI','AI 接続ガイド'][i],ref+'docs/MCP.'+l+'.md'],
    [['개발자 명세','Developer reference','開発者向け仕様'][i],ref+'docs/MCP-Developer.'+l+'.md'],
    ['tools.json',ref+'mcp/tools.json']
  ];
  (setup.links ??= {})[l] = [
    [['공개 버전 목록','Public releases','公開版一覧'][i],repo+'/releases'],
    [['업데이트·복구','Update and recovery','更新と復旧'][i],ref+'docs/UPDATING.'+l+'.md']
  ];
  (local.links ??= {})[l] = [docs[0]];
  (remote.links ??= {})[l] = [...docs,
    ['Tailscale Serve','https://tailscale.com/docs/features/tailscale-serve'],
    ['Tailscale Funnel','https://tailscale.com/docs/features/tailscale-funnel'],
    ['OpenAI Secure MCP Tunnel','https://developers.openai.com/api/docs/guides/secure-mcp-tunnels'],
    ['Gemini','https://support.google.com/gemini/answer/17209137?hl=en'],
    ['ChatGPT','https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt']
  ];
  remote.request[l] += '\n\n'+docs.map(([,url])=>url).join('\n');
}

export const aiChapters = [setup,examples,routes,local,team,remote];
