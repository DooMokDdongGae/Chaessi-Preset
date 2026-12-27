// The two guides share the same product instructions, links and examples.
const repo = 'https://github.com/DooMokDdongGae/Chaessi-Preset';
const ref = repo + '/blob/v4.0.4/';
const langs = ['ko','en','ja'];
const localized = (ko,en,ja) => ({ko,en,ja});
const chapter = (id,image,imageNote,ko,en,ja) => ({id,image,imageNote,ko,en,ja});
const setup = chapter('startup','startup-v404',
  localized('4.0.4 실행 설정의 기본값입니다.','Default settings in 4.0.4.','4.0.4 の起動設定の初期値です。'),
  ['설치·업데이트와 트레이','Windows x64에서 앱만 쓰려면 AI 연결이나 Node.js 설치가 필요 없습니다. 실제 생성에는 NovelAI 계정과 권한이 필요합니다.',[
    '업데이트 전에는 편집을 저장하고 대기 작업이 끝났는지 확인합니다. 트레이(시계 옆 아이콘 영역)에서도 앱을 완전히 종료하고 현재 데이터 폴더(기본 %APPDATA%\\Chaessi Preset) 전체를 안전한 곳에 복사하세요.',
    'Chaessi-Preset-v4.0.4-Windows-x64.zip을 고정된 새 폴더에 전부 풉니다. 서명 파일 4개와 mcp 폴더를 그대로 두고 Chaessi-Preset-v4.0.4-x64.exe를 실행합니다.',
    '기존과 같은 Windows 계정에서 프리셋·히스토리·설정을 확인합니다. 자료가 보이지 않으면 저장이나 초기화를 멈추고 앱 종료 후 계정과 데이터 위치를 확인하세요. 이전 버전과 동시에 열지 마세요.',
    '상단 「앱 정보」 → 「실행 설정」에서 「창을 닫아도 트레이에 상주」와 「Windows 로그인 시 백그라운드에서 시작」을 각각 켜거나 끕니다. 기본은 둘 다 꺼짐입니다. 이동·이름 변경 전에는 자동 실행을 끄고 새 위치에서 다시 설정하세요.',
    '앱을 다시 실행하거나 트레이 메뉴에서 「열기」를 누르면 기존 창이 나타납니다. 종료할 때는 트레이에서 「완전 종료」를 선택하세요.'
  ],'3.9.1의 읽기 전용 MCP와 권한이 다릅니다. 이전 연결을 그대로 덮어쓰지 말고 새 도구와 승인 범위를 검토하세요.'],
  ['Install, update and use the tray','On Windows x64 you can use the app without an AI connection or Node.js. Generation requires NovelAI access.',[
    'Before updating, save edits, wait for queued work and quit the app completely, including the system tray near the clock. Back up the entire current data folder (default %APPDATA%\\Chaessi Preset) to a safe location.',
    'Extract all of Chaessi-Preset-v4.0.4-Windows-x64.zip to a new permanent folder. Keep the four signature files and the mcp folder together with Chaessi-Preset-v4.0.4-x64.exe. Run that EXE.',
    'Use the same Windows account to check presets, History and settings. If anything is missing, avoid saving or resetting. Quit and check the account and data location. Never run both versions together.',
    'In App info → Startup and background, independently toggle Keep running in the tray when the window closes and Start in the background at Windows sign-in. Both start off. Turn startup off before moving or renaming the EXE, then set it again in the new location.',
    'Launch again or choose Open from the tray menu to show the existing window. Choose Quit there to exit completely.'
  ],'The read-only 3.9.1 MCP had fewer permissions. Review tools and approvals before replacing an old connection.'],
  ['導入・更新とトレイ','Windows x64 でアプリだけを使うなら AI 接続や Node.js は不要です。生成には NovelAI の利用権限が必要です。',[
    '更新前に作業を保存し、待機中の処理が終わってから時計付近のトレイも含めて完全に終了します。今のデータフォルダー（既定は %APPDATA%\\Chaessi Preset）全体を安全な場所にコピーします。',
    'Chaessi-Preset-v4.0.4-Windows-x64.zip を新しい固定フォルダーにすべて展開します。署名4ファイルと mcp フォルダーをそのままにして Chaessi-Preset-v4.0.4-x64.exe を起動します。',
    '同じ Windows アカウントでプリセット・履歴・設定を確認します。見つからなければ保存や初期化をせずに終了し、アカウントと保存場所を確認してください。旧版との同時起動は避けます。',
    '上部の「アプリ情報」→「起動とバックグラウンド」で「ウィンドウを閉じてもトレイに常駐する」と「Windows サインイン時にバックグラウンドで起動する」を個別に切り替えます。初期値は両方オフです。移動や改名前に自動起動を解除し、新しい場所で設定し直します。',
    '再起動操作かトレイの「開く」で既存の画面を表示します。終了時はトレイから「完全に終了」を選びます。'
  ],'3.9.1 の読み取り専用 MCP とは権限が異なります。接続設定を置き換える前にツールと承認範囲を確認してください。']);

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
    '로컬 클라이언트가 표준 입출력(STDIO)으로 프로그램을 실행할 수 있으면 AI → Chaessi Preset MCP → Chaessi Preset 순서로 연결합니다. 외부 서버 없이 「로컬 MCP 설정」을 따르세요.',
    '클라우드에서는 AI → 외부 접속 경로 → 중계기 → Chaessi Preset MCP → 앱 순서입니다. 접속 경로는 내 PC까지 길을 열고 중계기는 서비스 요청을 로컬 STDIO로 전달합니다. 공식 터널이 두 역할을 함께 할 수도 있습니다.',
    'Gemini 맞춤 앱을 지원하는 계정은 웹에서 원격 MCP 주소를 등록한 뒤 모바일에서도 사용합니다. ChatGPT 웹은 로컬 설정 파일을 읽지 않습니다. 웹·닷의 원격 도구 지원 여부와 관리자 정책을 확인하세요.'
  ],"✅ 기존 비공개 개발 환경의 연결 실증입니다. 이번 PUBLIC 배포본의 클라이언트별 시험이나 모든 이미지 생성·편집·결제 검증을 뜻하지 않습니다. 🟢 공식 규격상 로컬 직접 연결이 가능하며 실연결은 확인하지 않았습니다. 🟡 클라우드에서 직접 호출하려면 원격 구성이 필요합니다. Muse 전용 중계기는 별도입니다. OS·계정·요금제·지역·버전·플랫폼 정책에 따라 달라집니다."],
  ['MCP compatibility by AI client','First check whether the client can start a program on this PC. The desktop and web versions of the same AI can differ.',[
    'If the local client can use standard input and output (STDIO), follow “Set up local MCP”. The client talks to Chaessi Preset MCP, which talks to Chaessi Preset. No external server is needed.',
    'Cloud AI → network route → relay → Chaessi Preset MCP → app. The route reaches your PC. The relay forwards the service’s requests over local STDIO. An official tunnel can combine both roles.',
    'Eligible Gemini accounts can add the remote MCP URL as a custom app on the web, then use it on mobile. ChatGPT web does not read local configuration files. Check remote tool availability and administrator policies for web and dot.'
  ],"✅ Connection tested in an earlier private development environment. This does not certify each client against the PUBLIC build or cover all generation, editing or paid operations. 🟢 Local connection supported by the published protocol, untested here. 🟡 Direct calls from the cloud require remote setup. The Muse relay is separate. Availability varies by OS, account, plan, region, version and platform policy."],
  ['AI 別の MCP 接続対応表','まず、この PC でプログラムを起動できるか確認します。同じ AI でもアプリとウェブでは異なります。',[
    '標準入出力（STDIO）でローカルプログラムを起動できれば AI → Chaessi Preset MCP → Chaessi Preset と接続します。外部サーバーは不要です。「ローカル MCP の設定」に進みます。',
    'クラウド AI → 外部接続経路 → 中継 → Chaessi Preset MCP → アプリの順です。経路は PC までの通信を確保し、中継はサービスの要求をローカル STDIO に渡します。公式トンネルが両方を担う場合もあります。',
    '対応する Gemini アカウントではウェブでカスタムアプリのリモート MCP URL を登録し、モバイルでも使えます。ChatGPT ウェブはローカル設定を読みません。ウェブ・dot の対応状況と管理者の方針を確認してください。'
  ],"✅ 従来の非公開開発環境で接続を確認しました。今回の PUBLIC 版での各クライアントの実機試験や、すべての生成・編集・有料処理の検証を意味しません。🟢 公式仕様上はローカルで直接接続できますが、実機では未確認です。🟡 クラウドからの直接呼び出しにはリモート構成が必要です。Muse 専用中継は別途用意してください。OS・アカウント・プラン・地域・バージョン・プラットフォームの方針によって異なります。"]);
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
      "✅ 실증 완료"
    ],
    [
      "Codex",
      "Desktop·CLI",
      "✅ 실증 완료"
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
      "🟡 전용 중계기 사용"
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
      "✅ Connection tested"
    ],
    [
      "Codex",
      "Desktop and CLI",
      "✅ Connection tested"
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
      "🟡 Dedicated relay"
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
      "✅ 接続実証済み"
    ],
    [
      "Codex",
      "Desktop・CLI",
      "✅ 接続実証済み"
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
      "🟡 専用中継を使用"
    ]
  ]
};

const local = chapter('ai-local','mcp-local',
  localized('EXE와 mcp 폴더는 나란히 둡니다.','Keep the mcp folder next to the EXE.','EXE と mcp フォルダーを並べて置きます。'),
  ['로컬 MCP 설정','앱 4.0.4와 MCP 1.1.0은 버전이 다릅니다. 통합 ZIP에는 MCP 도구 78개가 포함됩니다. 먼저 같은 Windows 계정에서 앱을 켜 두세요.',[
    'Node.js 공식 다운로드에서 24 LTS Windows x64 설치 프로그램을 실행합니다. 새 PowerShell에서 node --version과 (Get-Command node.exe).Source를 각각 실행해 버전과 경로를 확인합니다.',
    'AI의 MCP 설정에서 새 로컬 STDIO 서버를 추가합니다. command에 확인한 node.exe 경로를 넣고 args에는 압축을 푼 mcp 폴더의 server.mjs 전체 경로, --actor, assistant-a를 각각 넣습니다. 공백이 있어도 경로는 한 항목입니다.',
    '아래는 Claude Desktop 형식입니다. 두 경로를 직접 바꾸고 기존 mcpServers에 새 항목만 합치세요. Codex 등은 각 클라이언트 설정 형식을 사용합니다. 재시작 후 도구 사용 권한을 확인하세요.',
    'AI에게 “status를 두 번 조회하고 library_list에 {"kind":"preset","limit":1}을 전달해 목록 한 건만 확인해 줘. 수정과 생성은 하지 마.”라고 요청합니다. 버전·작업자·같은 연결의 instance를 확인합니다. 빈 목록도 정상일 수 있습니다.'
  ],'앱을 먼저 실행해야 합니다. 임시 압축 해제 경로나 EXE를 command로 쓰지 마세요. 업데이트로 위치가 바뀌면 경로를 수정하고 다시 연결하세요.'],
  ['Set up local MCP','App 4.0.4 and MCP 1.1.0 are versioned separately. The ZIP includes 78 MCP tools. Start the app under the same Windows account first.',[
    'Run the Windows x64 installer for Node.js 24 LTS from the official download page. In a new PowerShell window, run node --version and (Get-Command node.exe).Source separately to find the version and path.',
    'Add a local STDIO server in your AI client’s MCP settings. Use that node.exe path for command. Enter three separate args, the absolute path to the extracted mcp folder’s server.mjs, --actor and assistant-a. A path with spaces is one argument.',
    'The example uses Claude Desktop format. Replace both paths and merge only the new entry into mcpServers. Codex and other clients have their own settings formats. Restart the client and review tool permissions.',
    'Ask “Call status twice and use library_list with {"kind":"preset","limit":1} to check one result. Don’t change anything or generate images.” Check versions, actor and the same instance within one connection. An empty list can be normal.'
  ],'Keep the app running. Never use a temporary extraction path or the app EXE as command. Update the paths and reconnect if the folder moves.'],
  ['ローカル MCP の設定','アプリ 4.0.4 と MCP 1.1.0 のバージョンは別管理です。統合 ZIP には78個の MCP ツールがあります。同じ Windows アカウントで先にアプリを起動します。',[
    '公式配布ページから Node.js 24 LTS の Windows x64 インストーラーを実行します。新しい PowerShell で node --version と (Get-Command node.exe).Source を別々に実行し、バージョンとパスを確認します。',
    'AI の MCP 設定にローカル STDIO サーバーを追加します。command は確認した node.exe のパス、args は展開した mcp 内の server.mjs の絶対パス、--actor、assistant-a の3項目です。空白を含むパスも1項目です。',
    '下は Claude Desktop 形式です。両方のパスを変更し、既存の mcpServers に新しい項目だけを追加します。Codex などでは各クライアントの設定形式を使います。再起動後にツール権限を確認します。',
    '「status を2回呼び、library_list に {"kind":"preset","limit":1} を渡して1件だけ確認して。変更や生成はしないで」と頼みます。バージョン・作業者・同じ接続内の instance を確認します。空の一覧でも正常な場合があります。'
  ],'アプリを起動しておきます。一時展開先やアプリの EXE を command に指定しないでください。移動したらパスを更新し、再接続します。']);
local.config = JSON.stringify({mcpServers:{'chaessi-preset':{
  command:'C:\\Program Files\\nodejs\\node.exe',
  args:['C:\\Apps\\Chaessi Preset\\mcp\\server.mjs','--actor','assistant-a']
}}},null,2);


const team = chapter('ai-team','mcp-queue',
  localized('A가 작업 중일 때 직접 요청한 예입니다.','You submit a request while A is working.','A の処理中にユーザーが依頼した例です。'),
  ['작업자와 공통 대기열','--actor는 AI 편집 공간의 이름이며 인증 수단이 아닙니다. 다른 이름이면 프롬프트·캐릭터·좌표·모델·설정·참조·이미지·마스크·되돌리기가 분리됩니다. 프리셋·분류·보관함·히스토리와 결과는 공유합니다.',[
    'assistant-a와 assistant-b처럼 다른 이름을 씁니다. 대소문자를 구분하며 유니코드 NFC 정규화 후 1~48자(코드 포인트)입니다. 첫 글자는 문자나 십진 숫자, 이후에는 결합 표시와 - 및 _도 됩니다. 공백·점·경로 구분자·보이지 않는 기본 무시 문자는 쓸 수 없습니다.',
    '예약어는 NFKC 정규화 후 대소문자와 무관하게 제외합니다. user, constructor, prototype, CON, PRN, AUX, NUL, COM1~9, LPT1~9를 피하세요. 같은 이름은 앱을 완전히 닫기 전까지 초안·되돌리기·작업과 요청 ID를 공유합니다. 마지막 편집이 반영됩니다.',
    'A에게 빛과 카메라를 정해 배경을 만들게 하고 공유 히스토리의 결과 번호를 직접 B에게 알려 주세요. B에게 의상·표정·자세를 구성하게 한 뒤 A에게 광원·그림자·원근과 장면 연결을 검토시킵니다. 최종 선택과 수정은 직접 합니다. AI끼리 자동으로 메시지를 보내지 않습니다.',
    '한 장씩 A → B → C → A 순으로 처리합니다. 한 명만 있으면 계속 진행합니다. 직접 생성을 누르면 진행 중인 한 장이 끝난 직후 사용자 요청을 먼저 처리한 뒤 순환을 재개합니다.',
    'AI 연결이 끊겨도 앱과 접수한 작업은 남습니다. 같은 이름으로 다시 연결해 job_status로 진행을 확인하고 필요하면 job_cancel을 요청하세요. 새 작업마다 고유한 request_id를 쓰세요. 같은 앱 실행 중 같은 작업자와 같은 ID는 기존 접수 결과를 돌려줍니다.'
  ],'앱을 완전히 종료하면 임시 상태와 작업 ID가 사라집니다. 결과가 불분명하면 히스토리와 잔액부터 확인하고 자동 재전송하지 마세요. 공유 자료 저장이 충돌하면 다시 읽고 변경을 비교하세요.'],
  ['Actors and the shared queue','--actor names an editing space. It does not authenticate anyone. Different names separate prompts, characters, positions, model, settings, references, images, masks and Undo. Saved presets, categories, libraries, History and results are shared.',[
    'Use distinct names such as assistant-a and assistant-b. Names are case-sensitive and contain 1–48 Unicode code points after NFC normalization. Start with a letter or decimal digit. Combining marks, - and _ are also allowed after that. Avoid spaces, dots, path separators and default-ignorable characters.',
    'Reserved names are compared after NFKC normalization without regard to case. Avoid user, constructor, prototype, CON, PRN, AUX, NUL, COM1–9 and LPT1–9. Until the app quits, the same name shares a draft, Undo, jobs and request IDs. The last edit takes effect.',
    'Ask A to plan lighting and camera and generate a background. Give B the shared History ID to add clothing, expression and pose. Ask A to check light direction, shadows, perspective and continuity. Choose and edit the final result yourself. AIs do not message each other automatically.',
    'Jobs run one image at a time, A → B → C → A. A lone actor can continue. If you press Generate, your request goes next after the current image finishes. Rotation then resumes.',
    'Disconnecting one AI leaves the app and accepted jobs running. Reconnect with the same name, check job_status and request job_cancel if needed. Use a unique request_id per intent. Repeating the same ID and actor during one app run returns the existing receipt.'
  ],'Quitting clears temporary state and job IDs. For an uncertain result, check History and balance before taking action. Never resend automatically. On a shared save conflict, reload and compare changes.'],
  ['作業者と共通の生成待ち行列','--actor は編集場所の名前で、認証には使えません。名前ごとに文章・人物・位置・モデル・設定・参照・画像・マスク・元に戻す履歴が独立します。保存プリセット・分類・ライブラリ・履歴・結果は共有します。',[
    'assistant-a と assistant-b のように別名を使います。大文字と小文字を区別し、Unicode NFC 正規化後に1～48コードポイントです。先頭は文字か十進数字、以降は結合記号、-、_ も使えます。空白、点、パス区切り、既定で無視される文字は使えません。',
    '予約語は NFKC 正規化後に大文字小文字を区別せず判定します。user、constructor、prototype、CON、PRN、AUX、NUL、COM1～9、LPT1～9 は避けます。同名ならアプリ終了まで下書き・取り消し履歴・ジョブ・要求 ID を共有し、最後の編集を反映します。',
    'A に光とカメラを決めて背景を生成してもらい、共有履歴の ID を自分で B に伝えます。B に衣装・表情・姿勢を整えてもらい、A に光源・影・遠近感・場面の連続性を確認してもらいます。最後は自分で選び、修正します。AI 間の自動連絡はありません。',
    'A → B → C → A の順に1枚ずつ処理し、1人だけなら続行します。自分で生成を押すと処理中の1枚が終わった直後に優先され、その後に交代を再開します。',
    'AI の接続を切ってもアプリと受付済みの処理は続きます。同名で再接続し job_status で確認し、必要なら job_cancel を依頼します。新規依頼ごとに固有の request_id を使います。同じ起動中に同じ作業者と ID を使うと既存の受付結果が返ります。'
  ],'完全終了すると一時状態とジョブ ID は消えます。結果が不明なときは履歴と残高を確認し、自動再送しないでください。共有保存が競合したら再読込して変更を比較します。']);

const remote = chapter('ai-remote','mcp-routes',routes.imageNote,
[
  "클라우드·중계기와 연결 해제",
  "서비스별로 필요한 구성이 다릅니다. 중계기와 터널은 배포본에 포함되지 않습니다. 아래 조건은 제공사 문서 기준이며 가입 전에 다시 확인하세요.",
  [
    "ChatGPT 웹의 전체 MCP 기능은 Business 및 Enterprise/Edu와 관리자 정책을 확인하세요. Plugins → Add custom MCP server에서 지원되는 HTTPS 주소나 Tunnel을 사용합니다. dot이 별도 로컬 Work를 시작하는 기능과 클라우드에서 직접 호출하는 것은 다릅니다.",
    "OpenAI Secure MCP Tunnel은 지원 제품과 연결한 조직·워크스페이스 권한, 인증, 외부로 나가는 HTTPS 443이 필요합니다. tunnel-client가 이 Windows 환경에서 Node.js STDIO를 직접 실행할 수 있으면 별도 변환기가 필요 없습니다. 공개 플러그인 배포용이 아닙니다. 기본 한도는 요청·응답 각각 전체 10 MiB, 대기 포함 120초입니다.",
    "Gemini 웹·모바일은 현재 미국 내 만 18세 이상 개인 Google 계정, 영어, History 켜짐 조건입니다. 웹의 Connected Apps에서 표준 MCP URL로 추가한 후 모바일에서도 사용합니다.",
    "Tailscale Serve는 사설망 내부용입니다. 설치만으로 외부 AI가 접속할 수 없습니다. Funnel은 인터넷에 공개합니다. 전 요금제 베타이며 MagicDNS·HTTPS 인증서·정책 허가가 필요합니다. TLS 포트는 443·8443·10000이며 대역폭 제한이 있습니다. 자체 인증을 둔 MCP 게이트웨이가 필요합니다. 다른 터널도 STDIO 지원과 접근 제어를 확인하세요.",
    "Muse에는 별도 전용 중계기가 필요합니다. OS, 앱과 Node.js 위치, AI 규격·주소, 인증, 터널, 이미지·텍스트 크기와 시간 제한을 확인하세요. 무료 범위·통신량·AI와 중계 비용은 서비스마다 다릅니다.",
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
    "Muse requires a separate purpose-built relay. Check OS, app and Node.js paths, protocol, endpoint, authentication, network, image/text limits and timeouts. Free allowances, bandwidth, AI and relay fees vary by provider.",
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
    "Muse では専用中継を別途用意します。OS、アプリと Node.js の場所、通信規格・URL・認証・経路・画像とテキストの容量・時間制限を確認します。無料枠・転送量・AI や中継の料金はサービスによって異なります。",
    "切断するには AI 側でこのサーバーだけを無効化または削除し、再起動します。リモートアプリの権限を解除し、中継・トンネル・公開経路を止め、認証情報を失効させ外部から接続できないことを確認します。"
  ],
  "情報の保護 — 未認証のアクセスを遮断し、必要なツールだけを許可します。PC やアプリを直接公開せず、接続先と認証情報を管理し、NovelAI トークンはアプリ内だけに保存します。ローカル接続でも画像やプロンプトがクラウドで処理される場合があります。OS の任意コマンド実行権限は不要です。アプリは外部サーバーを運営せず、安全性も保証しません。"
]);
remote.request = localized(
"내 PC에 설치된 Chaessi Preset의 공식 MCP를 지금 쓰는 AI에서 연결하고 싶어. 아래 공식 안내와 명세를 읽고 내 PC 환경과 AI 서비스의 지원 방식을 확인해 줘. 가능하면 로컬로 직접 연결하고, 필요하면 내 환경에 맞는 안전한 원격 경로와 중계기를 구성해 줘. 기존 기능과 데이터를 보존하고 공식 도구 목록과 호출 규격을 그대로 사용해 줘. 인증정보와 개인 자료를 노출하지 말고 가입·비용이 필요하면 먼저 알려줘. 설치 후 상태와 프리셋 목록만 확인해 줘. 유료 이미지 생성이나 기존 데이터 변경은 하지 마.",
"Connect the official Chaessi Preset MCP on my PC to the AI I use. Read the linked guide and tool specification and check my computer and the service’s supported connections. Prefer local access. If remote access is necessary, configure a secure route and relay suited to my setup. Preserve existing features and data and use the official tool list and call formats unchanged. Protect credentials and private material. Tell me before any signup or expense. Verify only status and the preset list after setup. Do not generate paid images or modify existing data.",
"PC にある Chaessi Preset の公式 MCP を今使っている AI に接続したい。以下の公式ガイドとツール仕様を読み、PC 環境と AI サービスの対応方式を調べて。ローカル直接接続を優先し、必要なら環境に合った安全なリモート経路と中継を構成して。既存の機能とデータを保ち、公式のツール一覧と呼び出し規格をそのまま使って。認証情報や個人資料を公開せず、登録や費用が必要なら先に教えて。設定後は状態とプリセット一覧だけ確認して。有料画像生成や既存データの変更はしないで。");

for (const [i,l] of langs.entries()) {
  const docs = [
    [['AI 연결 안내','Connect AI','AI 接続ガイド'][i],ref+'docs/MCP.'+l+'.md'],
    [['개발자 명세','Developer reference','開発者向け仕様'][i],ref+'docs/MCP-Developer.'+l+'.md'],
    ['tools.json',ref+'mcp/tools.json']
  ];
  (setup.links ??= {})[l] = [
    ['Windows x64 ZIP',repo+'/releases/download/v4.0.4/Chaessi-Preset-v4.0.4-Windows-x64.zip'],
    [['업데이트·복구','Update and recovery','更新と復旧'][i],ref+'docs/UPDATING.'+l+'.md']
  ];
  (local.links ??= {})[l] = [['Node.js','https://nodejs.org/en/download'],docs[0]];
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
