// The online guide keeps its own captions and examples. Apply the same operating
// instructions to both guides without replacing unrelated sections.
export function extendGuide(row, add, text) {
  add('language',
    'AI에게 현재 표시 언어를 조회하고 원하는 언어만 적용해 달라고 할 수 있습니다. 변경은 앱에서 승인해야 합니다. 적용 후 다시 조회해 언어를 확인하세요. 프롬프트는 번역되지 않습니다.',
    'Ask the AI to read the current display language and apply only your chosen language. Approve the change in the app, then check the language again. Prompts stay in the original language.',
    'AI に現在の表示言語を照会し、希望の言語だけを適用するよう頼めます。変更はアプリで承認し、反映後に再照会します。プロンプトは翻訳されません。');
  row('editing')[3] = text(
    '언어를 바꿔도 입력은 남습니다. 앱을 끝내기 전에 저장하세요. 프리셋을 불러오기 전에 바뀔 항목을 확인하세요.',
    'Switching languages keeps your edits. Save before quitting. Check which fields will change before applying a preset.',
    '言語を切り替えても入力は残ります。終了前に保存し、プリセットを適用するときは変更される項目を確認します。');
  add('editing',
    'AI에 태그 검사와 변경 전후 비교를 먼저 부탁하세요. 가중치와 줄바꿈을 확인한 뒤 한 번에 최대 128개 편집을 묶어 적용할 수 있습니다. 중간 오류나 초안 버전 충돌이 나면 변동 없이 멈춥니다. 다시 읽고 비교하세요.',
    'Ask the AI to inspect tags and compare edits. Check weights and line breaks. Up to 128 edits can form one batch. An error or a draft revision conflict leaves the batch unapplied. Read the draft again and compare.',
    'AI にタグの確認と変更前後の比較を依頼します。重みと改行を確認し、最大128件をまとめて編集できます。途中のエラーや下書きの版の競合時は一括変更を適用しません。再取得して比較します。');
  add('wildcards',
    '치환 미리보기는 순차 위치를 넘기지 않습니다. 원문 그대로(raw)는 와일드카드와 랜덤 선택을 풀지 않고 문구를 보냅니다. 모델의 자동 품질·제외 태그는 별도이므로 최종 요청을 확인하세요.',
    'Previewing substitutions leaves the sequential cursor in place. Raw mode sends text without expanding wildcards or random choices. Model quality tags and automatic UC are separate. Inspect the final request.',
    '置換プレビューでは順番が進みません。原文のまま（raw）ではワイルドカードやランダム選択を展開しません。モデルの自動品質タグ・除外タグは別なので、送信内容を確認します。');
  add('presets',
    '예를 들어 현재 시드가 42라면 일반 불러오기 후에도 42입니다. 문구와 캐릭터 카드만 바뀌며 모델·크기·생성 설정은 유지합니다. 저장 당시 설정도 필요하면 설정을 포함한 복원을 직접 선택하세요.',
    'If your current seed is 42, an ordinary load keeps 42. Only prompts and character cards change. The model, size and generation settings stay in place. Explicitly include saved settings to restore them too.',
    '現在のシードが42なら通常の読み込み後も42です。文章とキャラクターカードだけが変わり、モデル・サイズ・生成設定は維持されます。保存時の設定も戻す場合だけ設定を含めて復元します。');
  add('presets',
    '문구만 저장한 항목에는 복원할 생성 설정이 없습니다. 설정까지 재현하려면 전체를 저장하세요. 이름이나 일부 문구만 고칠 때는 대상과 버전을 대조하고 이전 기록을 확인한 뒤 저장하세요.',
    'Prompt-only saves have no generation settings to restore. Save a complete snapshot to reproduce settings. Before renaming or patching text, compare the item, revision and previous saves.',
    '文章のみの保存には復元できる生成設定がありません。設定も再現するなら全体を保存します。名前や一部の文章だけを直すときも対象、版、以前の保存履歴を確認します。');
  add('reference-library',
    '참조 계획에서 개별 카드와 구성을 원하는 순서로 고릅니다. 합쳐서 최대 16장입니다. 적용·보류·꺼짐 수와 참조 요금을 비교하세요. 계정 조회나 생성 없이 계산하며 Opus 조건은 실제 계정에서 확인하세요.',
    'Plan references by selecting cards and sets in order, up to 16 images total. Compare active, held and disabled counts and the reference fee. Planning runs locally without an account check or generation. Verify Opus eligibility separately.',
    '参照計画では個別カードとセットを順番に選びます。合計16枚までです。適用・保留・オフの枚数と参照料金を比較します。アカウント照会や生成をせずに計算します。Opus 条件は別途確認してください。');
  add('history',
    '저장된 항목에 따라 결과·원본·요청용 이미지·선택/생성/수동/최종 적용 마스크·참조·다른 결과를 역할과 번호로 구분하세요. 일부 자료가 없는 예전 기록도 있습니다. 흰 바탕의 최대 512px 미리보기는 메타데이터가 없으므로 재사용할 때는 원본을 선택합니다.',
    'Choose a role and index for available assets. These can include the result, source, request image, selection, generation, manual and final masks, references and variants. Older entries may lack some assets. White previews up to 512 px omit metadata. Use originals for reuse.',
    '結果・原本・要求用画像・選択／生成／手動／最終適用マスク・参照・別候補を役割と番号で選びます。古い履歴には一部の素材がない場合があります。白背景で最大512pxのプレビューはメタデータなしです。再利用には原本を選びます。');
  add('history',
    'AI에 여러 분류를 조회하게 한 뒤 전체 내보내기 전에 건수와 목록이 같은지 확인하세요. 변경됐다면 처음부터 다시 조회합니다. 작업자 전용 공간에서는 승인된 이미지와 짝 ZIP의 항목을 파일 번호로 고릅니다. 개인 폴더 경로를 보내지 마세요.',
    'Ask the AI to list the categories together. Verify the count and list before exporting all results. Refresh if anything changed. In the actor workspace, select approved images or entries in paired ZIPs by file ID. Keep private folder paths out of chat.',
    'AI に複数の分類をまとめて照会してもらい、一括出力前に件数と一覧を照合します。変更時は最初から再取得します。作業者専用領域の許可した画像やペア ZIP の項目はファイル ID で選び、個人フォルダーのパスは送らないでください。');
  add('tool-canvas',
    'AI로 칠할 때는 #RRGGBBAA의 끝 두 자리로 불투명도를 지정합니다. 예를 들어 #FF000080은 반투명 빨강입니다. 붓은 1~512px입니다. 마스크는 선택 영역과 생성용 여백이 포함된 영역을 따로 확인하세요.',
    'For AI painting, the last two digits of #RRGGBBAA specify opacity. For example, #FF000080 is translucent red. Brushes span 1–512 px. Inspect the selection mask separately from the padded generation mask.',
    'AI で塗るときは #RRGGBBAA の末尾2桁で不透明度を指定します。#FF000080 は半透明の赤です。ブラシは1～512pxです。選択マスクと余白を含む生成用マスクを別々に確認します。');
}

const approval = {
  id:'ai-approval', image:'tool-cost',
  imageNote:{
    ko:'이미지 도구의 예상 비용입니다. 실제 사용량은 다를 수 있습니다.',
    en:'Image tools show an estimate. Actual usage may vary.',
    ja:'画像ツールの見積もりです。実際の消費量は異なる場合があります。'
  },
  ko:['AI 요청 검토와 승인','AI 연결은 모든 작업을 허용하지 않습니다. 읽기 전용 연결에서는 조회 가능한 항목만 살펴보세요.',[
    '먼저 「목록과 변경안만 보여 줘」라고 부탁하세요. 작업자별 임시 초안과 공유 저장본을 구분합니다. 읽은 자료도 AI로 전달될 수 있습니다.',
    '5.0.1에는 검토와 실행을 나눈 작업이 38개 있습니다. 예를 들어 review_save_draft로 저장할 이름과 분류를 먼저 확인하고, 원하는 경우에만 같은 연결에서 execute_save_draft로 저장을 요청하세요. 실행 권한이 없으면 검토만 가능합니다.',
    '공유 자료의 저장·수정·삭제 및 설정 변경은 계속 앱에서 승인합니다. 작업자와 대상, 변경 내용을 확인하세요. 외부 AI의 권한 절차도 유지됩니다.',
    'AI에 직접 요청한 이미지 생성·편집은 첫 장부터 별도 비용 승인 없이 필요한 Anlas를 사용합니다. 예상액과 잔액을 확인하세요. 무료 한정·비용 상한·수량은 요청에 명시하세요. AI는 이 조건을 지키고 요청 밖의 작업을 해서는 안 됩니다.',
    '응답이 끊기면 새 요청을 보내지 마세요. 같은 작업자로 작업 상태(job_status)와 히스토리, 필요시 잔액을 확인하세요. 취소해도 이미 보낸 작업은 과금될 수 있습니다.'
  ],'계정 조회는 외부 통신입니다. 로컬 계획의 추정치와 실제 사용량은 다를 수 있습니다. 토큰을 채팅에 붙여 넣지 마세요.'],
  en:['Review and approve AI requests','Connecting an AI grants limited access. With a read-only connection, inspect only the available records.',[
    'Ask for a list and proposed changes first. Distinguish the actor’s temporary draft from shared saved records. Even a read may send content to the AI.',
    'Version 5.0.1 separates review from execution for 38 operations. For example, check the proposed name and category with review_save_draft. Only if you want to save, request execute_save_draft on the same connection. Review permission alone cannot apply changes.',
    'Shared saves, edits, deletions and settings changes still need approval in the app. Check the actor, target and changes. Your AI service keeps its own permission checks.',
    'By requesting image generation or editing you authorize the Anlas needed, with no extra cost prompt even for the first image. Check estimates and balance. Specify free-only work, budgets or counts. The AI must respect these limits and do only what you request.',
    'If the reply is lost, pause. As the same actor check job_status, History and, if needed, the balance before any new request. Cancellation may still leave a charge for work already submitted.'
  ],'Account checks go online. Local estimates can differ from final charges. Keep tokens out of chat.'],
  ja:['AI の依頼を確認して承認する','AI 接続で許可される範囲は限られます。読み取り専用では閲覧できる項目だけを確認してください。',[
    'まず「一覧と変更案だけを見せて」と頼みます。作業者ごとの一時下書きと共有の保存項目を区別します。閲覧でも内容が AI に渡る場合があります。',
    '5.0.1 では38種類の操作で確認と実行が分かれています。例えば review_save_draft で名前と分類を確かめ、保存したい場合だけ同じ接続で execute_save_draft を依頼します。確認権限だけでは変更できません。',
    '共有データの保存・変更・削除や設定変更には引き続きアプリでの承認が必要です。作業者、対象、内容を確認します。外部 AI の権限確認も変わりません。',
    'AI に直接依頼した画像生成・編集には、1枚目から費用の再確認なしで必要な Anlas が使われます。見積もりと残高を確認し、無料限定・上限額・枚数を明示してください。AI は条件を守り、依頼の範囲内でのみ作業します。',
    '応答が途切れたら再送せず、同じ作業者で進行状況（job_status）と履歴、必要なら残高を確認します。取り消しても送信済みの処理に料金が発生する場合があります。'
  ],'アカウント照会には外部通信を使います。ローカルの見積もりと実際の費用は異なる場合があります。トークンはチャットに貼らないでください。']
};

const composite = {
  id:'local-composite', image:'composition-layout',
  imageNote:{
    ko:'비교용 구도 확장 화면입니다. 두 그림을 겹쳐 저장할 때는 독립 합성을 사용하세요.',
    en:'Expand composition shown for comparison. Use local compositing to layer and save two pictures.',
    ja:'比較用の構図拡張画面です。2枚を重ねて保存するときは独立した合成を使います。'
  },
  ko:['두 이미지를 로컬에서 합성하기','노을 하늘에 떠 있는 성을 올려 봅니다. 배경 위에 전경을 겹치는 작업은 PC 안에서 끝나며 Anlas가 들지 않습니다.',[
    '합성에서 하늘을 배경으로, 투명 PNG 성을 전경으로 엽니다. 투명하지 않은 사진은 먼저 마스크로 남길 부분을 고르세요.',
    '성만 옮기고 비율을 유지해 크기를 맞춘 뒤 회전하거나 좌우를 반전합니다. 위치가 어긋나면 변환을 초기화합니다.',
    '마스크에서 흰 부분은 보이고 검은 부분은 가려집니다. 전경 자체의 투명도도 적용됩니다. 가장자리를 확대해 칠하거나 지우고 경계를 부드럽게 합니다. 되돌리기와 다시 실행으로 비교하세요.',
    '결과를 확인하고 새 PNG로 저장합니다. 히스토리에서 배경·전경과 마스크를 확인하세요. 원본은 바뀌지 않습니다.',
    '전체 분위기를 바꾸려면 결과를 I2I에, 구름과 성 경계만 손보려면 Inpaint나 영역 집중 부분 수정에 넘깁니다. 이미지 생성·배경 제거는 별도 요청이며 비용을 먼저 확인하세요.'
  ],'하늘 밖에 새 배경을 그릴 때는 구도 확장을 사용합니다. 합성 결과에 원본의 생성 정보가 그대로 남는다고 가정하지 마세요.'],
  en:['Composite two images locally','Float a castle above a sunset. Layering the foreground over the background happens on this PC and costs no Anlas.',[
    'Open the sky as the background and a transparent castle PNG as the foreground. For an opaque photograph, mask the area to keep.',
    'Move only the castle, scale it proportionally, rotate or flip it horizontally. Reset the transform if it drifts out of place.',
    'White reveals the foreground and black hides it. The foreground’s own transparency still applies. Zoom in to paint or erase the mask, soften the edge and compare with Undo and Redo.',
    'Review and save a new PNG. Check the background, foreground and available masks in History. Originals stay intact.',
    'Use I2I for a new atmosphere or Inpaint or Focused Inpaint for just the edge between the clouds and castle. Generation and background removal are separate requests. Review their costs first.'
  ],'To draw beyond the sky, use Expand composition. Keep source generation details separately.'],
  ja:['2枚の画像をローカルで合成する','夕空に城を浮かべてみます。背景に前景を重ねる作業は PC 内で完結し、Anlas を消費しません。',[
    '合成で空を背景、透過 PNG の城を前景として開きます。不透明な写真ならマスクで残す範囲を選びます。',
    '城だけを移動し、縦横比を保って拡縮し、回転や左右反転を試します。位置がずれたら変形をリセットします。',
    'マスクの白は前景を表示し、黒は隠します。前景の透明度も反映されます。拡大して塗る、消す、境界をぼかす操作を試し、元に戻す・やり直すで比較します。',
    '結果を確認し新しい PNG として保存します。履歴で背景・前景・マスクを確認できます。原本は変わりません。',
    '全体の雰囲気を変えるなら I2I、雲と城の境界だけなら Inpaint や範囲集中の部分修正へ進みます。生成や背景除去は別の処理です。先に費用を確認してください。'
  ],'空の外側を描き足すときは構図拡張を使います。原本の生成情報は別に保管してください。']
};

export const nextChapters = [approval, composite];
