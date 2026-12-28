import {APP_VERSION} from '../state/build-version.js';

const rows = {
  title:['AI 연결','Connect AI','AI 接続'],
  chatgpt:['ChatGPT 데스크톱','ChatGPT desktop','ChatGPT デスクトップ'],
  muse:['뮤즈','Muse','ミューズ'],
  other:['다른 AI','Another AI','その他の AI'],
  choose:['연결할 AI를 선택하세요.','Choose an AI to connect.','接続する AI を選択してください。'],
  close:['닫기','Close','閉じる'],
  notice:['AI는 프리셋과 히스토리, 프롬프트, 이미지를 읽을 수 있어요. 저장 자료 변경과 삭제, Anlas가 드는 생성은 별도 승인이 필요합니다.','The AI can read presets, history, prompts and images. Changing stored data, deleting it and generation using Anlas need separate approval.','AI はプリセット、履歴、プロンプト、画像を読み取れます。保存済みデータの変更、削除、Anlas を使う生成には別途承認が必要です。'],
  readOnly:['읽기만 허용','Allow reading only','読み取りのみ許可'],
  connect:['동의하고 연결','Agree and connect','同意して接続'],
  share:['이 PC의 ChatGPT와 Codex가 설정을 함께 사용할 수 있습니다.','ChatGPT and Codex on this PC may share the setting.','この PC の ChatGPT と Codex は設定を共有する場合があります。'],
  ask:['사용 중인 AI에 이 안내를 보내 주세요.','Send these instructions to your AI.','お使いの AI にこの案内を送ってください。'],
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
  first:['채씨 프리셋에 연결해서 현재 상태를 확인해 줘.','Connect to Chaessi Preset and check its current status.','Chaessi Preset に接続して、現在の状態を確認して。'],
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
  museText:['뮤즈야, 채씨 프리셋에 연결해 줘. 기존에 만든 중계기와 연결이 있으면 그대로 사용하고, 없으면 네 환경에 맞게 준비해 줘. 외부 접속을 새로 열거나 비용·추가 권한이 필요하면 먼저 알려 줘. 상태와 도구 목록만 확인하고 그림 생성과 기존 자료 변경은 하지 마. 프리셋 쪽에서 고칠 게 있으면 내가 코덱스에 그대로 전달할 요청문을 써 줘. 결과는 연결됐는지, 내가 할 일이 있는지만 짧게 알려 줘.',
    'Muse, connect to Chaessi Preset. Reuse your existing relay and connection, or prepare one in your environment. Ask me before enabling external access, spending money or granting more permissions. Only check status and tools. Do not generate images or change data. If Preset needs changes, write a request I can send to Codex. Briefly report whether it works and what I need to do.',
    'ミューズ、Chaessi Preset に接続して。既存の中継と接続を再利用し、なければそちらで準備して。新しい外部接続、費用、権限が必要なら先に聞いて。状態とツール一覧だけを確認し、画像生成やデータ変更はしないで。アプリの修正が必要なら Codex に渡せる依頼文を書いて。接続結果と私がすることだけ短く教えて。'],
  otherText:['내 PC의 채씨 프리셋을 너와 연결하고 싶어. 네가 지원하는 연결 방식과 내 실행 환경을 확인해 줘. 가능하면 공식 로컬 연결을 이용해서 직접 설정하고, 추가 연결 프로그램이 필요하면 공식 규격에 맞춰 필요한 부분만 보완해 줘. 기존 설정은 보존하고, 외부 접속이나 별도 가입·비용·추가 권한이 필요하면 먼저 설명하고 내 동의를 받아 줘. 연결 후 상태와 도구 목록만 확인해 줘. 그림 생성과 기존 데이터 변경은 하지 마. 직접 설정할 수 없는 단계가 있다면 내가 해야 할 일만 쉬운 말로 알려 줘.',
    'Connect to Chaessi Preset on my PC. Check your supported methods and my environment. Prefer official local setup and follow the official specification for any necessary adapter. Keep existing settings. Ask before external access, signup, costs or added permissions. Check only status and tools. Do not generate images or change data. Explain any steps I must take in plain language.',
    'この PC の Chaessi Preset と接続したい。環境と対応方式を確認し、公式ローカル接続を優先して必要な部分だけ公式仕様に従って設定して。既存設定を維持し、外部接続、登録、費用、追加権限は事前に同意を得て。状態とツール一覧だけを確認し、画像生成やデータ変更はしないで。手動の手順だけ簡単に教えて。'],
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
  const base = 'https://github.com/DooMokDdongGae/Chaessi-Preset/blob/'+ref+'/';
  const id = !state.shared && /^ai-[a-f0-9-]{36}$/.test(state.publicId)?'\n'+t.fresh+' · --actor '+state.publicId+(state.readOnly?' --read-only':''):'';
  return (target==='muse'?t.museText:t.otherText)+'\n'+t.verify+id+'\n\nChaessi Preset'+(tag?' '+tag:'')+' · '+t.public+(tag?' '+ref:'')+'\n'+
    ['docs/MCP.'+locale+'.md','docs/MCP-Developer.'+locale+'.md','mcp/tools.json'].map(p=>base+p).join('\n');
}
