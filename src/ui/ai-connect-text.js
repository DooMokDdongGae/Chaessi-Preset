import {APP_VERSION} from '../state/build-version.js';

const rows = {
  title:['AI 연결','Connect AI','AI 接続'],
  chatgpt:['ChatGPT 데스크톱','ChatGPT desktop','ChatGPT デスクトップ'],
  muse:['뮤즈','Muse','ミューズ'],
  other:['다른 AI','Another AI','その他の AI'],
  choose:['연결할 AI를 선택하세요.','Choose an AI to connect.','接続する AI を選択してください。'],
  close:['닫기','Close','閉じる'],
  notice:['AI가 프리셋·히스토리·프롬프트·이미지를 읽을 수 있습니다. 저장 자료 변경·삭제에는 별도 승인이 필요합니다. 직접 요청한 이미지 생성·편집은 비용 재확인 없이 Anlas를 사용할 수 있습니다. 무료 한정이나 예산이 있으면 알려 주세요.', 'The AI can read presets, history, prompts and images. Changes to saved data and deletions need separate approval. Image work you request can spend Anlas without another prompt. Specify any budget or free-only limit.', 'AI はプリセット、履歴、プロンプト、画像を読み取れます。保存済みデータの変更・削除には別途承認が必要です。依頼した画像生成・編集には費用の再確認なしで Anlas が使われる場合があります。無料限定や予算は明示してください。'],
  readOnly:['읽기만 허용','Allow reading only','読み取りのみ許可'],
  connect:['동의하고 연결','Agree and connect','同意して接続'],
  share:['이 PC의 ChatGPT와 Codex가 설정을 함께 사용할 수 있습니다.','ChatGPT and Codex on this PC may share the setting.','この PC の ChatGPT と Codex は設定を共有する場合があります。'],
  museGuide:['뮤즈 연결에는 전용 중계기가 필요합니다. 없으면 뮤즈에 먼저 만들어 연결해 달라고 요청하세요. 이미 있다면 그대로 사용하세요.',
    'Muse needs a relay to connect. If you don’t have one, ask Muse to create one first and then connect. If you have one, reuse it.',
    'ミューズとの接続には専用の中継プログラムが必要です。なければ、まずミューズに作成と接続を依頼してください。すでにあれば、そのまま使えます。'],
  otherGuide:['사용하는 AI에 이 MCP를 살펴보고 지원하는 방식으로 연결해 달라고 요청하세요. 직접 연결할 수 없는 경우에만 중계기를 준비하면 됩니다.',
    'Ask your AI to review this MCP server and choose a connection method it supports. A relay is only needed if your AI can’t connect directly.',
    'お使いの AI にこの MCP サーバーを確認して、対応する方法で接続するよう依頼してください。中継プログラムが必要なのは、直接接続できない場合だけです。'],
  askMuseCopy:['‘뮤즈에 부탁하기’로 요청을 복사해 뮤즈 대화창에 붙여넣으세요.',
    'Select “Ask Muse” to copy the request, then paste it into your chat with Muse.',
    '「ミューズに依頼」で依頼文をコピーし、ミューズのチャットに貼り付けてください。'],
  ask:['‘연결 요청 복사’를 누른 뒤 사용하는 AI의 대화창에 붙여넣으세요.',
    'Select “Copy connection request” and paste it into your chat with the AI.',
    '「接続依頼をコピー」を押して、お使いの AI のチャットに貼り付けてください。'],
  waiting:['확인 중…','Checking…','確認中…'],
  pending:['AI 응답 대기 중','Waiting for the AI to reply','AI の返答を待っています'],
  museWait:['뮤즈에서 확인 필요','Check in Muse','ミューズ側で確認が必要です'],
  answer:['같은 연결에서 상태 2회와 도구 목록을 받았습니다. 선택한 AI에서 응답을 보셨나요?','Two status checks and the tool list came from one session. Did you see the reply in the selected AI?','同じ接続から状態を 2 回とツール一覧を受信しました。選択した AI の返答を確認しましたか？'],
  confirm:['AI 응답을 확인했어요','I saw the reply','返答を確認しました'],
  verified:['연결됨','Connected','接続済み'],
  registered:['등록됨 · 응답 대기','Registered · Awaiting response','登録済み · 応答待ち'],
  repair:['복구 필요','Repair required','復旧が必要です'],
  check:['다시 확인','Check again','再確認'],
  remove:['연결 해제','Disconnect','接続を解除'],
  sure:['이 앱에서 만든 연결을 해제할까요? 공유 설정은 유지됩니다.','Disconnect the link created here? Pre-existing shared settings will stay intact.','ここで作成した接続を解除しますか？ 既存の共有設定は保持されます。'],
  cancel:['취소','Cancel','キャンセル'],
  removed:['연결을 해제했습니다.','Disconnected.','接続を解除しました。'],
  shared:['이 앱에서만 연결 표시를 해제했습니다. 기존 공유 연결은 AI에서 관리해 주세요.','Removed from this screen. Manage the existing shared connection in your AI.','この画面から解除しました。既存の共有接続は AI 側で管理してください。'],
  existing:['기존 등록과 권한을 그대로 사용합니다.','Using the existing registration and permissions.','既存の登録と権限をそのまま使用します。'],
  done:['ChatGPT 로컬 Work 연결 안내','ChatGPT local Work instructions','ChatGPT ローカル Work の接続手順'],
  work:['ChatGPT 데스크톱 앱에서 로컬 Work 세션을 열고 다음과 같이 요청해 보세요.','Open a local Work session in ChatGPT desktop and ask the following.','ChatGPT デスクトップアプリでローカル Work セッションを開き、次のように依頼してください。'],
  restart:['ChatGPT 데스크톱 앱을 완전히 종료한 뒤 다시 열어 주세요.','Quit ChatGPT desktop completely and reopen it.','ChatGPT デスクトップアプリを完全に終了し、再度開いてください。'],
  cached:['새 도구가 안 보이면 다시 연결하세요. 그래도 안 되면 AI 앱을 다시 시작하세요.','If tools are missing, reconnect. If that fails, restart the AI app.','新しいツールが表示されない場合は再接続し、必要なら AI アプリを再起動してください。'],
  verify:['같은 연결에서 도구 목록 한 번과 상태 두 번만 요청하세요. 응답을 받은 뒤 다시 확인하세요.','In the same session, request only the tool list once and status twice. Check again after the reply.','同じ接続でツール一覧を 1 回、状態を 2 回だけ確認するよう依頼し、返答後に再確認してください。'],
  details:['자세히','Details','詳細'],
  first:['채씨 프리셋에 연결해서 현재 상태를 확인해 줘. 지금은 도구 목록 1회와 status 2회만 확인하고 생성·변경은 하지 마세요. 앞으로 제가 직접 요청한 이미지 생성·편집에 필요한 Anlas는 별도 비용 승인 없이 사용해 주세요. 무료 조건·비용 상한·수량을 지키고 요청 밖의 작업은 하지 마세요.','Connect to Chaessi Preset and check its current status. For now, list the tools once and call status twice. Do not generate or change anything. For image generation or editing I explicitly request later, use the necessary Anlas without asking again about cost. Respect any free-only, spending and quantity limits. Do only what I request.','Chaessi Preset に接続して、現在の状態を確認して。 今はツール一覧を1回取得し、status を2回呼び出すだけにして、生成や変更はしないでください。今後、私が明示的に依頼した画像生成・編集に必要な Anlas は、費用の再確認なしで使用してください。無料限定・予算上限・枚数の指定を守り、依頼の範囲を超えないでください。'],
  copy:['첫 요청문 복사','Copy first request','最初の依頼文をコピー'],
  request:['연결 요청 복사','Copy connection request','接続依頼をコピー'],
  askMuse:['뮤즈에 부탁하기','Ask Muse','ミューズに依頼'],
  copied:['복사했어요. 로컬 Work 세션에 붙여넣어 주세요.','Copied. Paste into a local Work session.','コピーしました。ローカル Work セッションに貼り付けてください。'],
  sent:['복사했어요. 선택한 AI에 붙여넣어 주세요.','Copied. Paste into your chosen AI.','コピーしました。選択した AI に貼り付けてください。'],
  manual:['자동 복사에 실패했습니다. 선택한 문장을 직접 복사하세요.','Copy failed. Copy the selected text manually.','コピーできませんでした。選択された文を手動でコピーしてください。'],
  failed:['설정을 확인하지 못했습니다. 앱을 다시 열고 재시도하세요.','Could not check settings. Reopen the app and try again.','設定を確認できません。アプリを開き直して再試行してください。'],
  conflict:['같은 이름이나 다른 설정이 있어 변경하지 않았습니다. AI에서 기존 연결을 확인하세요.','A conflicting connection was found. Check the existing link in your AI.','競合する設定があります。AI で既存の接続を確認してください。'],
  disabled:['기존 연결이 꺼져 있습니다. AI에서 다시 켜 주세요.','The existing link is disabled. Enable it in your AI.','既存の接続が無効です。AI 側で有効にしてください。'],
  review:['이 실행 환경에서는 ChatGPT 설정에 접근할 수 없습니다. Windows용 ZIP을 모두 풀고 그 안의 앱을 실행해 주세요.','ChatGPT settings are unavailable in this environment. Extract the entire Windows ZIP and open the app inside it.','この環境では ChatGPT の設定にアクセスできません。Windows 版 ZIP をすべて展開し、中のアプリを起動してください。'],
  desktop:['이 PC에서 ChatGPT 데스크톱을 실행한 뒤 다시 확인하세요. 웹이나 원격 세션은 지원하지 않습니다.','Open ChatGPT desktop on this PC and retry. Web and remote sessions are unsupported.','この PC で ChatGPT デスクトップを起動してください。ウェブとリモートは非対応です。'],
  cli:['공식 연결 도구를 찾지 못했습니다. Codex CLI 설치 후 다시 확인하세요.','Install the official Codex CLI and check again.','公式 Codex CLI をインストールし、再確認してください。'],
  runtime:['연결용 실행 환경을 찾지 못했습니다. Node.js 22 이상을 설치하고 앱을 다시 여세요.','Install Node.js 22 or newer and reopen this app.','Node.js 22 以降をインストールし、アプリを開き直してください。'],
  entry:['연결 파일을 찾을 수 없습니다. Windows용 ZIP을 모두 풀고 앱과 mcp 폴더를 같은 위치에 두세요.','Connection files are missing. Extract the entire Windows ZIP and keep the mcp folder beside the app.','接続ファイルが見つかりません。Windows 版 ZIP をすべて展開し、アプリと mcp フォルダーを同じ場所に置いてください。'],
  restore:['다른 변경이 있어 복원이 중단됐습니다. 기존 설정과 백업을 확인하세요.','Restoration stopped due to another change. Check the settings and backup.','別の変更があり復旧を停止しました。設定とバックアップを確認してください。'],
  intro:['Chaessi Preset MCP를 살펴보고 제 환경에 맞게 연결해 주세요.',
    'Please review the Chaessi Preset MCP server and connect it for my setup.',
    'Chaessi Preset の MCP サーバーを確認し、私の環境に合った方法で接続してください。'],
  museText:['뮤즈와 이 앱을 연결할 전용 중계기가 없으면 먼저 만들어서 연결해 주세요. 이미 중계기가 있다면 그대로 사용해 주세요.',
    'If there’s no relay between Muse and the app, please create one first and connect through it. Reuse the existing relay if there is one.',
    'ミューズとこのアプリをつなぐ専用の中継プログラムがなければ、まず作成してから接続してください。すでにある場合は、そのまま使ってください。'],
  otherText:['지원하는 연결 방식을 확인하고, 가능하면 공식 MCP 기능으로 직접 연결해 주세요. 직접 연결이 어려울 때만 중계기가 필요한지 살펴보고 제 환경에 맞게 준비해 주세요.',
    'Check which connection methods you support. Connect directly via MCP if possible. Only set up a relay if you need one to connect.',
    '対応する接続方法を確認し、可能なら標準の MCP 機能で直接接続してください。直接接続できない場合に限り、中継プログラムが必要かを判断し、必要なら用意してください。'],
  consent:['기존 설정과 권한은 유지해 주세요. 설치, 가입, 외부 접속 허용이나 공개, 추가 권한 또는 연결 서비스 비용이 필요하면 먼저 이유를 설명하고 제 동의를 받아 주세요.',
    'Keep my existing settings and permissions. Explain why and get my approval before installing anything, signing up, enabling external or public access, adding permissions or incurring connection service costs.',
    '既存の設定と権限は維持してください。インストール、利用登録、外部からの接続許可や一般公開、権限の追加、接続サービスの費用の発生については、事前に理由を説明し、私の同意を得てください。'],
  checkOnly:['연결 확인은 같은 세션에서 도구 목록을 한 번 조회하고 status를 두 번 호출하는 것으로 마쳐 주세요. 이미지를 생성하거나 저장된 자료를 변경하지 마세요. 결과와 제가 직접 해야 할 일만 간단히 알려 주세요. 앞으로 제가 직접 요청한 이미지 생성·편집에 필요한 Anlas는 별도 비용 승인 없이 사용해 주세요. 무료 조건·비용 상한·수량을 지키고 요청 밖의 작업은 하지 마세요.',
    'To verify the connection, list the tools once and call status twice in the same session. Do not generate images or change saved data. Briefly tell me the result and any steps I need to take. For image generation or editing I explicitly request later, use the necessary Anlas without asking again about cost. Respect any free-only, spending and quantity limits. Do only what I request.',
    '接続確認は同じセッションでツール一覧を 1 回取得し、status を 2 回呼び出すだけにしてください。画像の生成や保存済みデータの変更はしないでください。結果と私に必要な作業だけを簡潔に教えてください。 今後、私が明示的に依頼した画像生成・編集に必要な Anlas は、費用の再確認なしで使用してください。無料限定・予算上限・枚数の指定を守り、依頼の範囲を超えないでください。'],
  fresh:['기존 등록이 없을 때만 사용','Use only if no registration exists','未登録の場合のみ使用'],
  public:['공개 문서','Public documentation','公開資料'],
};
export function labels(locale) {
  const index = ['ko','en','ja'].indexOf(locale);
  return Object.fromEntries(Object.entries(rows).map(([k,v])=>[k,v[index]||v[1]]));
}
export function requestText(locale,target,state,version=APP_VERSION) {
  const t = labels(locale);
  if (target==='chatgpt') return t.first;
  const tag = [version,APP_VERSION].find(v=>typeof v==='string' && /^\d+\.\d+\.\d+$/.test(v));
  const ref = tag?'v'+tag:'HEAD';
  const base = 'https://github.com/DooMokDdongGae/Chaessi-Preset/blob/';
  const id = !state.shared && /^ai-[a-f0-9-]{36}$/.test(state.publicId)?'\n'+t.fresh+' · --actor '+state.publicId+(state.readOnly?' --read-only':''):'';
  const request = [t.intro,target==='muse'?t.museText:t.otherText,t.consent,t.checkOnly].join('\n');
  // The public guide can be revised without changing the installed tool contract.
  return request+id+'\n\nChaessi Preset'+(tag?' '+tag:'')+' · '+t.public+'\n'+
    [base+'main/docs/MCP.'+locale+'.md',base+ref+'/docs/MCP-Developer.'+locale+'.md',base+ref+'/mcp/tools.json'].join('\n');
}
