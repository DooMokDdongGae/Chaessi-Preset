// Apply only the common product changes. Online-only captions and examples stay intact.
import { aiChapters } from './manual-ai.js';

export function updateManual(chapters) {
  const topic = id => chapters.find(c => c.id === id);
  for (const [i, lang] of ['ko', 'en', 'ja'].entries()) {
    const row = id => topic(id)[lang];
    const text = (ko,en,ja) => [ko,en,ja][i];
    const add = (id,...values) => row(id)[2].push(text(...values));
    add('start',
      'AI 연결은 선택 사항입니다. 처음 설치하거나 업데이트한다면 「설치·업데이트와 트레이」를 먼저 읽으세요. AI를 쓰려면 목차에서 MCP를 찾으세요.',
      'AI is optional. For a new installation or an update, read “Install, update and use the tray” first. Look for MCP in Contents to connect an AI.',
      'AI との連携は任意です。初回や更新時は「導入・更新とトレイ」を先にお読みください。AI を使う場合は目次で MCP を探してください。');
    const models = row('models');
    models[0] = text('V5 Full·Curated와 Effort', 'V5 Full, Curated and Effort', 'V5 Full・Curated と Effort');
    models[1] = text(
      '한 번에 PNG 한 장을 만듭니다. Effort는 생성 방식을 정합니다. V5 Full은 High와 Medium 중 선택하고, V5 Curated는 High만 사용합니다.',
      'Each generation produces one PNG. Effort controls how it is generated. V5 Full offers High and Medium. V5 Curated uses High only.',
      '1回に PNG を1枚生成します。Effort は生成方法を決めます。V5 Full は High と Medium から選べます。V5 Curated は High のみです。');
    models[2][0] = text(
      '작업대 하단에서 모델을 고릅니다. 둘 다 글로 생성하거나 원본을 참고해 다시 그릴 수 있습니다. 토큰은 모델이 글을 읽는 단위입니다. 카운터 기준은 Full 1471, Curated 703이며 AI 채팅의 토큰과 다릅니다.',
      'Pick a model in the bottom bar. Both support Text to Image and Image to Image. Tokens are units of prompt text. The counter uses 1471 for Full and 703 for Curated, independently of your AI chat.',
      '下部でモデルを選びます。どちらもテキスト生成と画像からの生成に対応します。トークンは文章を数える単位で、表示の目安は Full が1471、Curated が703です。AI チャットの計算とは別です。');
    add('models',
      'Curated에서는 품질 태그, 제외 프롬프트(UC), 캐릭터 위치와 따옴표 대사를 써 보세요. 부분 수정은 히스토리에서 결과를 원본으로 지정하고 직접 V5 Full과 Inpaint를 선택한 뒤 마스크를 칠합니다. 자동으로 전환되지 않습니다.',
      'Try quality tags, Undesired Content (UC), character positions and quoted dialogue in Curated. To retouch the result, use it as a source from History, select V5 Full and Inpaint yourself, then paint the mask. There is no automatic switch.',
      'Curated では品質タグ、除外プロンプト（UC）、人物の位置、かぎ括弧の台詞が使えます。部分修正には履歴から結果を元画像に指定し、自分で V5 Full と Inpaint を選んでマスクを塗ります。自動切替はありません。');
    add('models',
      'V4.5는 기존 자료만 읽을 수 있습니다. 새로 생성하려면 지원되는 V5 모델과 설정을 직접 고르세요. Vibe Transfer는 지원하지 않습니다.',
      'V4.5 is for reading saved material only. Choose a supported V5 model and settings before generating. Vibe Transfer is unavailable.',
      'V4.5 は保存資料の読み込み専用です。生成には対応する V5 モデルと設定を選んでください。Vibe Transfer は非対応です。');
    const ref = row('v5-reference');
    ref[2][0] = text(
      '작업대에서 이미지 참조를 펼칩니다. V5 Precise는 V5 Full High의 텍스트 생성, V5 Curated의 텍스트 생성과 I2I(이미지에서 다시 그리기)에서 사용합니다.',
      'Expand Image references in Workbench. V5 Precise works with Text to Image on V5 Full High and with Text to Image or Image to Image (I2I) on V5 Curated.',
      '作業台の画像参照を開きます。V5 Precise は V5 Full High のテキスト生成、V5 Curated のテキスト生成と I2I（画像からの再描画）で使えます。');
    ref[2][4] = text(
      'Full의 I2I, Medium 또는 Inpaint로 바꾸면 카드는 남고 적용은 보류됩니다. 지원 조합에서 적용 수를 다시 확인하세요. V5 Vibe는 지원하지 않습니다.',
      'Full I2I, Medium and Inpaint keep cards on hold. Check the ready count again in a supported mode. V5 Vibe is unavailable.',
      'Full の I2I、Medium、Inpaint ではカードを保持したまま適用を保留します。対応モードで使用準備数を確認してください。V5 Vibe は非対応です。');
    ref[3] = ref[3].replace('V5 Full',text('지원되는 V5 모델','a supported V5 model','対応する V5 モデル'));
    add('characters',
      '캐릭터 카드의 「불러오기」는 저장된 이름·긍정·제외 프롬프트를 함께 교체합니다. 위치와 켜짐 상태, 모델·크기·시드는 그대로입니다. 이름까지 되돌리려면 「되돌리기」를, 다시 적용하려면 「다시 실행」을 누릅니다.',
      'Load on a character card replaces the name, positive prompt and Undesired Content together. Position, enabled state, model, size and seed stay put. Undo and Redo include the name.',
      'キャラクターカードの「読み込み」は保存名・肯定文・除外プロンプトをまとめて置き換えます。位置、オン・オフ、モデル、サイズ、シードは維持します。「元に戻す」「やり直す」は名前も対象です。');
    add('characters',
      '이름을 유지하려면 베이스나 캐릭터의 원하는 칸에 커서를 놓고 프리셋에서 「프롬프트에 추가」를 누릅니다. 긍정·제외 칸마다 마지막 위치에 삽입합니다. 선택 범위가 있거나 글이 바뀌어 위치가 무효이면 새 줄에 붙입니다. 빈 칸이나 줄 끝에 이미 줄바꿈이 있으면 빈 줄을 더하지 않습니다. 연속 추가한 글은 한 번씩 되돌릴 수 있습니다.',
      'To keep the name, place the caret in a Base or character field and choose Add to Prompt. Each positive and negative field remembers its own caret. A selection, missing caret or changed text sends the insertion to a new line. Empty fields and trailing line breaks need no extra blank line. Undo repeated additions one at a time.',
      '名前を残すにはベースか人物の欄にカーソルを置き、「プロンプトに追加」を押します。肯定・除外欄ごとに最後の位置へ挿入します。範囲選択中、位置がない場合、文章が変わった場合は改行して追加します。空欄や末尾が改行なら余分な空行を入れません。連続追加は1回ずつ戻せます。');
    add('png-import',
      '생성 정보가 든 PNG 카드 한 장을 엽니다. 「NovelAI 메타데이터」에서 프롬프트·제외 프롬프트·캐릭터·설정 / 시드 중 필요한 항목만 체크하고 「선택한 메타데이터 가져오기」를 누릅니다. 체크하지 않은 항목은 유지됩니다. 이미지 용도를 지정하거나 정보를 적용하면 성공 후 선택창이 닫힙니다.',
      'Open one PNG card with generation data. Under NovelAI Metadata, check only the fields you want from Prompt, Undesired Content, Characters and Settings / Seed. Press Import Selected Metadata. Unchecked fields stay unchanged. The chooser closes after a successful image route or metadata import.',
      '生成情報のある PNG カードを1枚開きます。「NovelAI メタデータ」でプロンプト・除外プロンプト・キャラクター・設定 / シードから必要な項目だけを選び、「選択したメタデータを読み込む」を押します。未選択の項目は維持します。画像の用途指定や情報の適用に成功すると選択画面が閉じます。');
    add('png-import',
      '「이미지 / JSON」에서 「고급 / 원본 JSON 가져오기」를 펼치고 NovelAI 원본 설정을 붙여 넣습니다. JSON은 설정을 담은 텍스트입니다. 올바른 형식이면 자동 적용되며 성공 후 창이 닫힙니다. 먼저 현재 작업을 저장하세요. 실패하면 괄호와 따옴표를 확인합니다.',
      'In Image / JSON, expand Advanced / Debug Raw JSON Import and paste the original NovelAI settings. JSON is text that describes settings. Save your draft first because valid input applies automatically and the window closes on success. Check brackets and quotes if it fails.',
      '「画像 / JSON」の「詳細 / 元の JSON を読み込む」を開き、NovelAI の元の設定を貼ります。JSON は設定を記した文章です。有効なら自動適用され、成功すると画面が閉じます。先に作業を保存します。失敗したら括弧と引用符を確認します。');
    add('history',
      '한 장은 「저장」을 누릅니다. 여러 장은 「이미지 선택」에서 고르세요. 전부 저장하려면 검색과 필터를 지운 뒤 「검색 결과 전체 선택」을 누릅니다. 화면 밖 결과도 포함합니다. 「선택 항목 저장」으로 폴더를 한 번 고르면 원본 PNG와 남아 있는 메타데이터를 그대로 저장하며 같은 이름에는 번호를 붙입니다.',
      'Use Save for one image. For several, choose Select images. To save everything, clear search and filters, then choose Select all results, including those beyond the visible page. Press Save selected and choose one folder. Original PNGs keep existing metadata. Duplicate names get numbers.',
      '1枚なら「保存」、複数なら「画像を選択」を使います。全部保存するには検索と絞り込みを解除して「検索結果をすべて選択」を押します。未表示の結果も含みます。「選択項目を保存」でフォルダーを一度選べば元の PNG と残っているメタデータを保ち、同名なら番号を付けます。');
    add('questions',
      'MCP 도구가 안 보이나요? Node.js 경로와 server.mjs 위치, 중복 등록 여부와 클라이언트 권한을 확인한 뒤 재시작합니다. connection_failed라면 같은 계정에서 앱을 먼저 열고 status만 다시 확인하세요.',
      'No MCP tools? Check the Node.js and server.mjs paths, duplicate entries and client permissions, then restart the client. For connection_failed, first open the app under the same account and retry only status.',
      'MCP ツールが見えない場合は Node.js と server.mjs のパス、重複登録、権限を確認し、クライアントを再起動します。connection_failed なら同じアカウントでアプリを開き、status だけ再確認します。');
    add('questions',
      'AI에 무엇을 허용하나요? 프리셋·히스토리 읽기, 이미지·문구 전송, 저장·수정·삭제 권한을 따로 검토하세요. 생성·편집에는 Anlas가 들 수 있습니다. 예상액은 보장되지 않으며 취소해도 이미 보낸 작업은 과금될 수 있습니다. 계정 조회도 외부 통신입니다.',
      'What should I allow? Review preset and History access, image and prompt transfers, writes, edits and deletion separately. Generation and edits may cost Anlas. Estimates can change, and cancellation may not prevent charges for submitted work. Account checks contact an external service.',
      'AI に何を許可しますか？ プリセット・履歴の読み取り、画像・文章の送信、保存・変更・削除の権限を個別に確認します。生成や編集には Anlas を使う場合があります。見積もりは目安で、送信後の取り消しでも課金されることがあります。アカウント照会も外部通信です。');
    add('questions',
      '중계기에서 큰 이미지가 끊기나요? 개발자 명세와 tools.json을 확인하고 tools/list로 현재 입력 규격을 읽어 tools/call로 호출하세요. history_chunk로 원본을 나눠 읽고 순서대로 합칩니다. 축소하거나 메타데이터를 지우지 마세요. 생성 엔진을 다시 만들 필요는 없습니다.',
      'Large image interrupted at the relay? Check the developer reference and tools.json. Discover current schemas with tools/list and invoke tools with tools/call. Read original data in ranges with history_chunk and assemble in order. Keep dimensions and metadata intact. The app already provides the generation engine.',
      '中継で大きな画像が途切れますか？ 開発者向け仕様と tools.json を確認し、tools/list で現行の入力仕様を取得して tools/call で呼びます。history_chunk で元データを分割取得して順に結合し、解像度とメタデータを維持します。生成エンジンの再実装は不要です。');
  }
  chapters.push(...aiChapters);
  return chapters;
}
