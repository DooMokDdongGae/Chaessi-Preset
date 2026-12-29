# Chaessi Preset · Development

[README](README.md) · [한국어](#developer-ko) · [English](#developer-en) · [日本語](#developer-ja) · [UI ↔ MCP](docs/MCP-Catalog.md) · [Release checks](docs/Release-checks.md)

<a id="developer-ko"></a>

## 한국어

5.0.1의 앱과 MCP는 같은 ZIP으로 제공합니다. 전체 213개, 기본 읽기 전용 72개이며 권한별로 표시되는 목록을 비교합니다.

Windows x64용은 폴더형 포터블로만 제공합니다. ZIP 전체를 원하는 위치에 한 번만 풀고 `Chaessi-Preset-5.0.1` 폴더의 `Chaessi Preset.exe`를 직접 실행하세요. 실행할 때마다 압축을 다시 풀지 않습니다. 실행 파일만 옮기지 말고 `resources`, `mcp`와 나머지 구성 파일을 함께 두세요.

`generation_submit`, `image_run`, `execute_generate_image`, `execute_image_operation`은 비용 승인 응답을 기다리지 않습니다. 검토 결과와 `prepared_id` 등 필요한 식별자, 유효기간, 일회성 검증 및 권한은 그대로 확인합니다. 무료 한정 또는 예산을 지킬 수 있을지 불확실하면 전송하지 마세요. `execute_composite_inpaint`와 `studio_execute_composite_inpaint`의 로컬 파일 저장은 기존 저장 승인 대상입니다. 이후 별도로 요청한 생성형 편집에 비용 재승인은 없습니다.

Windows x64와 Node.js 24, npm, Git을 사용합니다. 아래 명령은 깨끗한 복제본과 격리된 시험 계정에서 실행합니다. 개인 자료·인증정보·운영 프로필을 분리하고 외부 생성과 비용은 모의 응답으로 시험합니다. 빌드 도구를 내려받을 때만 네트워크가 필요할 수 있습니다.

### 사용자 작업을 추가할 때

1. `src/<기능>/*.action.js`에서 `actions` 배열을 내보냅니다. 각 작업에 고유한 `name`, 설명, 버전, 지원 모델·조건, 입력과 출력 JSON Schema, 처리 함수 `execute(args, ctx)`를 둡니다. 입력은 허용하는 속성, 기본값, 필수 항목, 범위와 `additionalProperties: false`를 명시합니다.
2. 효과는 읽기, 외부 조회, 쓰기, 삭제, 준비, 비용 발생 가능 작업으로 구분합니다. `scope`, `approval`, `undo`와 필요한 실행 조건을 선언합니다. 새 비용 경로를 일반 작업으로 우회하지 않습니다. 연결의 목록과 실행 양쪽에서 권한을 확인합니다. 승인 만료·거부·대상 변경 시 중단하고, 전달 결과가 불명확하면 자동 재시도하지 않습니다.
3. `src/actions/registry.js`가 모듈을 수집합니다. 기존 분야별 도구는 `adapt.js`가 같은 형식으로 변환합니다. UI는 `runAction(name, args)`로 명시적 입력을 넘기고 MCP는 같은 등록부의 함수를 호출합니다. DOM과 창 상태에 실행 규칙을 두지 않습니다. 사용자와 AI는 각자 작업대를 씁니다. 공용 자료는 승인 정책을 따릅니다.
4. `mcp/tools.json`과 문서를 생성하고 변경분을 검토합니다. 같은 작업에 대한 화면과 실제 SDK 시험을 함께 추가합니다. 버전별 승계, 폐기 사유, 기능 비교표와 시험 기록을 관리합니다. 명시적 사용자 승인 없이 기존 기능을 삭제·축소하지 않습니다.

### 격리 검증

```powershell
npm ci --no-audit --no-fund
node node_modules/electron/install.js
npx --no-install playwright install chromium
npm run next:verify
node --test --test-concurrency=1 tests/next-contract*.test.mjs tests/mcp402.test.mjs tests/next-docs*.test.mjs tests/parity-*.test.mjs
```

정의 변경 뒤에만 다음 순서로 산출물을 다시 만듭니다. `tests/next-contract-baseline.json`은 과거 명세, `tests/next-contract-reviewed.json`은 독립적으로 검토한 입력·출력·권한과 화면 바인딩입니다. `tests/next-contract-origin.json`은 이전 호출의 입력과 보존 대상 도구의 독립 지문입니다. 이 세 파일은 자동 생성 대상에서 제외합니다. 화면 파일 해시가 달라지면 실제 동작과 대응 도구, 우회 가능성, 오류·승인 시험을 확인한 뒤 해당 항목만 갱신합니다. 도구 수가 같아도 기능이 다르면 실패입니다.

```powershell
node scripts/mcp-catalog.mjs
node scripts/next-docs.mjs --write
npm run next:verify
```

양쪽 배포 후보에서 검사를 실행하고 `node scripts/check-next-contract.mjs --peer <다른-후보-루트>`로 대조합니다. [배포 점검표](docs/Release-checks.md)의 실제 화면·SDK 시나리오와 사용자 자료 승계, 업데이트·롤백까지 확인합니다. 누락, 미등록, 보호 정책 위반 또는 기능 차이가 있으면 배포하지 않습니다. 새 출력 경로의 시험 빌드와 서명된 배포본을 구분하고 서명 키는 소스 밖에 둡니다.

[AI 연결](docs/MCP.ko.md)은 독립된 클라이언트 설정마다 한 번만 합니다. 다른 AI에는 최신 연결 요청문을 제공합니다. 이미 연결된 Node.js STDIO 경로와 작업자 설정을 보존합니다. 앱만 업데이트한 후 기존 등록으로 목록 전체와 `status` 두 번, 새 작업과 옵션을 확인합니다. 상태 응답의 `tools`, `permissions`, `approval_required`는 이 연결에 한정됩니다. `approval_max_seconds`는 상한이며 실제 요청은 더 빨리 만료될 수 있습니다. 별도 MCP 갱신이나 재등록이 필요하면 배포를 중단합니다. [기술 명세](docs/MCP-Developer.ko.md) · [복구](docs/UPDATING.ko.md)

<a id="developer-en"></a>

## English

Version 5.0.1 ships the app and MCP in one ZIP. Compare the 213 calls in the full catalog with the 72 calls visible in a plain read-only session and test narrower grants separately.

The Windows x64 release comes only as a portable folder. Extract the entire ZIP once, then run `Chaessi Preset.exe` directly in `Chaessi-Preset-5.0.1`. Launching the app does not extract it again. Keep the executable together with `resources`, `mcp` and all other files.

Do not wait for cost approval on `generation_submit`, `image_run`, `execute_generate_image` or `execute_image_operation`. Keep checking reviews, required identifiers such as `prepared_id`, expiry, single use and access. Do not submit if you cannot establish that a free-only or budget limit will be met. Local file writes by `execute_composite_inpaint` and `studio_execute_composite_inpaint` still require save approval. Later generative editing requested by the user needs no additional cost approval.

Use a clean Windows x64 checkout, Node.js 24, npm and Git. Run the PowerShell blocks above with a separate test account, synthetic files and mocked providers. Keep profiles, credentials and signing keys out of source and build artifacts.

- Export an `actions` array in `src/<domain>/*.action.js`. Define the ID, description, version, input and output schemas, defaults, models, support conditions, effect, scope, approval, undo and `execute(args, ctx)` together. Use closed input objects. Declare new options on that schema. The registry discovers modules and adapts older domain handlers.
- UI and MCP share validation and execution. Use `runAction` in the UI. Avoid UI-only behavior or direct storage, IPC or service shortcuts. Check permissions during discovery and execution. Stop on invalid, expired or withdrawn approval. Check the job and history after uncertain delivery.
- Regenerate the catalog and documentation from the definition. Review the relevant entries in all three independent fixtures and add real UI and SDK tests. Keep feature and migration tables, retirement decisions and evidence current. Removing or narrowing a feature requires explicit user approval.
- Run `npm run next:verify` in both candidate trees. Compare with `node scripts/check-next-contract.mjs --peer <other-tree>` and follow the [release checklist](docs/Release-checks.md). Missing actions, policy gaps, differences between release candidates or failed data migration block release.
- Register once per independent configuration through [AI Connection](docs/MCP.en.md). Provide the current request text for other AI clients. Preserve the stable Node.js STDIO command, arguments and operator. For every release, update the app alone, list every page, check `status` twice, call a new option and verify rollback. A separate MCP update or registration blocks release. The status lists this connection’s tools, permissions, required approvals and the maximum confirmation lifetime. Individual requests can expire earlier.

[Developer reference](docs/MCP-Developer.en.md) · [Recovery](docs/UPDATING.en.md)

<a id="developer-ja"></a>

## 日本語

5.0.1 ではアプリと MCP を1つの ZIP にまとめます。全213件と読み取り専用の72件を確認し、権限を絞った場合も別に検証します。

Windows x64 版はフォルダー型ポータブルのみです。ZIP 全体を任意の場所に一度だけ展開し、`Chaessi-Preset-5.0.1` 内の `Chaessi Preset.exe` を直接起動してください。起動のたびに再展開する必要はありません。実行ファイルだけを移動せず、`resources`、`mcp`、ほかの構成ファイルと一緒に保管してください。

`generation_submit`、`image_run`、`execute_generate_image`、`execute_image_operation` では費用承認の返答を待ちません。確認結果、`prepared_id` などの必要な ID、有効期限、単回使用、権限の検証は維持します。無料限定や予算を守れるか不明な場合は送信しません。`execute_composite_inpaint` と `studio_execute_composite_inpaint` によるローカルファイル保存には引き続き保存の承認が必要です。その後に依頼された生成編集で費用の再確認はしません。

Windows x64、Node.js 24、npm、Git を使います。専用のテストアカウントとクリーンな作業フォルダーで、上記の PowerShell コマンドを実行します。合成データと模擬応答を使い、個人資料、認証情報、署名鍵をソースや配布物に含めません。

- `src/<分野>/*.action.js` から `actions` 配列を公開します。ID、説明、バージョン、入出力スキーマ、既定値、対応モデル、条件、操作の影響、対象範囲、承認、取り消し、`execute(args, ctx)` を一度だけ定義します。未定義の入力は拒否します。新しいオプションも同じ定義から自動で反映します。
- UI の `runAction` と MCP は同じ検証と実行処理を使います。画面専用の処理や保存先、IPC、サービスの直接呼び出しで迂回しません。権限は一覧取得時と実行時に確認し、承認の失効、拒否、対象の変更があれば中止します。
- 定義から一覧と文書を生成し、独立した基準の変更箇所を確認します。画面と SDK の両方で試験を追加します。機能表、移行表、廃止理由、証拠を保守し、明示的な承認なしに機能を削除、縮小しません。
- 両候補で `npm run next:verify` を実行し、`node scripts/check-next-contract.mjs --peer <別の候補>` と[配布前の確認](docs/Release-checks.md)で比較します。登録漏れ、権限の不備、配布候補間の機能差、データ移行の不具合があれば配布を中止します。
- 独立した設定ごとに[AI 接続](docs/MCP.ja.md)で一度だけ登録し、別の AI には最新の依頼文を渡します。Node.js STDIO の固定コマンド、引数、作業者を維持します。毎回アプリだけを更新し、全ページの一覧、2 回の `status`、新しい操作、ロールバックを調べます。MCP の個別更新や再登録が必要なら配布しません。状態にはその接続の権限、操作一覧、承認対象と有効期間の上限が含まれます。個別の期限が優先されます。

[開発者向け仕様](docs/MCP-Developer.ja.md) · [復旧](docs/UPDATING.ja.md)
