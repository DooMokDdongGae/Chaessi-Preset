# Chaessi Preset · Release checks

[한국어](MCP-Developer.ko.md) · [English](MCP-Developer.en.md) · [日本語](MCP-Developer.ja.md) · [UI ↔ MCP](MCP-Catalog.md)

## 개발과 배포 전 확인

공통 작업을 한 번 정의하고 UI와 MCP가 같은 검증기·실행 함수를 호출하게 합니다. 입력·출력·모델·권한·승인·비용·실패·되돌리기를 명시합니다. 새 작업과 옵션을 양쪽에서 시험합니다. 동등성·이전 기능·버전별 사용자 자료·문서 일치 중 하나라도 실패하면 배포를 중단합니다. 기준은 독립 검토 없이 갱신하지 않습니다. 사용자 승인 없이 기능을 폐기하거나 축소하지 않습니다.

1. 격리한 합성 자료로 V5 Full High·Medium, Curated High와 비지원 조합의 거부를 확인합니다. 문구·가중치·커서·좌표·시드·설정 유지, 동시 편집 충돌과 일괄 실행 취소를 비교합니다.
2. 동일 입력으로 UI와 실제 SDK를 실행해 픽셀·마스크·저장된 원본·이력 재사용을 비교합니다. 외부 처리에는 모의 응답을 쓰며 승인 거절·만료·중복·재시작·접수 불명을 확인합니다.
3. 최초 연결과 기존 등록에서 세 언어의 복사·취소·연결 해제·권한을 확인합니다. 앱만 업데이트하고 다시 연결해 상태 2회와 허용된 도구 전체를 읽습니다. 잘못된 패키지·중단·복원과 공백 경로를 시험합니다.
4. 의도적으로 누락시킨 기능과 옵션이 차단되는지 확인합니다. 두 배포 대상의 실제 목록과 기능을 대조하고 비밀정보·개인 자료·시험용 기능을 제외합니다. 실측·모의·미확인을 구분합니다.

## Development and release gate

Define each operation once. UI and MCP must use the same validation and handler. Specify inputs, outputs, models, permissions, approval, cost, errors and Undo. Test new actions and options on both paths. Stop on feature, compatibility, data or documentation drift. Require independent review of baselines and explicit approval for removal or reduced scope.

1. Use isolated synthetic data for V5 Full High/Medium, Curated High and rejection of unsupported combinations. Check prompt fidelity, weights, caret, coordinates, seed, settings, concurrent edits and atomic Undo.
2. Compare UI and real SDK pixels, masks, originals and reusable History items. Mock external operations. Test denial, expiry, duplicate requests, restarts and uncertain delivery.
3. Verify localized copy, cancellation, disconnection and permissions for new and existing connections. Update the app alone and reconnect. Check status twice and every authorized tool page. Test corrupt packages, interruptions, rollback and paths with spaces.
4. Inject omitted actions and options and verify failure. Compare actual features and lists across both builds. Exclude credentials, personal data and test features. Distinguish real, simulated and untested results.

## 開発と配布前の確認

共通操作は一度だけ定義し、UI と MCP で検証器と処理関数を共有します。入出力・モデル・権限・承認・費用・エラー・取り消しを明記します。新しい操作とオプションは両方で試験します。機能・互換性・データ・文書に差異があれば配布を停止します。基準の変更は独立に確認し、削除や縮小には明示的な承認が必要です。

1. 隔離したテスト資料で V5 Full High・Medium、Curated High と非対応条件の拒否を確認します。原文・重み・カーソル・座標・シード・設定・編集競合・一括取り消しを確認します。
2. 同じ入力で UI と実 SDK の画素・マスク・原画・履歴の再利用を比較します。外部処理は模擬応答にし、拒否・期限切れ・重複・再起動・受付不明を試します。
3. 初回と既存接続で3言語のコピー・キャンセル・接続解除・権限を確認します。アプリだけ更新して再接続し、状態を2回と許可された全ページを取得します。破損・中断・復元・空白のあるパスも確認します。
4. 操作とオプションを意図的に欠落させて失敗を確認します。両ビルドの機能と一覧を照合し、認証情報・個人資料・試験機能は除外します。実測・模擬・未確認を区別します。

## 1 · 승인된 변경 후 생성 / Generate after review / 確認後に生成

```powershell
node scripts/mcp-catalog.mjs
node scripts/next-docs.mjs --write
```

## 2 · 변경 없는 대조 / Check without rewriting / 書き換えずに照合

```powershell
node scripts/mcp-catalog.mjs --check
node scripts/check-next-contract.mjs
node scripts/next-docs.mjs --check
node --test tests/next-docs.test.mjs tests/next-docs-sdk.test.mjs
```

## 3 · 검토와 실행 / Review and execution / 事前確認と実行

- 기존 94개와 구판 119개(단독 43개, 검토·실행 38쌍)를 각각 원본과 비교합니다. 7개 별칭, 중첩 옵션과 기본값, 실행 승인과 비용, 검토 전용 연결의 실행 거부를 확인합니다. 임시 사본에서 옵션과 쌍을 제거하고 직접 호출을 추가해 각각 차단된 뒤 원상 복구 시 통과해야 합니다.
- Check the 94 frozen entries and 119 restored calls (43 single calls and 38 pairs) independently. Verify seven aliases, nested options, defaults, consent, charges and execution denied to reviewers. In a disposable copy remove an option, remove a pair and add a bypass separately. Require failure and successful recovery after each change.
- 既存の94件と復元した119件（単独43件と確認・実行38組）を別々に照合します。別名7件、入れ子の項目、既定値、承認、費用、確認専用接続での実行拒否を検証します。試験用コピーで項目の削除、組の削除、直接呼び出しの追加を個別に行い、毎回失敗し、元に戻すと成功することを確認します。

```powershell
npm run next:verify
node --test --test-concurrency=1 tests/next-contract*.test.mjs tests/next-docs*.test.mjs tests/parity-*.test.mjs
```

## 4 · 5.0.1 ZIP

- 새 폴더에 `Chaessi-Preset-v5.0.1-Folder-Windows-x64.zip`을 모두 풀고 `Chaessi Preset.exe`와 서명 파일, `mcp/server.mjs`가 함께 있는지 확인합니다. 두 배포 후보의 ZIP SHA-256과 앱·MCP 버전 5.0.1을 대조합니다. 합성 프로필에서 같은 연결로 상태를 두 번 확인하고 전체 213개, 기본 읽기 전용 72개를 이름과 스키마까지 검사합니다.
- Extract all of `Chaessi-Preset-v5.0.1-Folder-Windows-x64.zip` to a fresh folder. Check for `Chaessi Preset.exe`, the signature files and `mcp/server.mjs`. Compare the ZIP SHA-256 and both 5.0.1 versions across distribution candidates. In a synthetic profile check status twice per connection, then compare names and schemas for all 213 calls and the 72 visible with plain read-only access.
- `Chaessi-Preset-v5.0.1-Folder-Windows-x64.zip` 全体を新しいフォルダーに展開し、`Chaessi Preset.exe`、署名ファイル、`mcp/server.mjs` を確認します。両配布候補で ZIP の SHA-256 とアプリ・MCP のバージョン 5.0.1 を照合します。合成プロファイルで接続ごとに状態を2回取得し、全213件と読み取り専用72件の名前とスキーマを比較します。

- 합성 프로필과 모의 응답으로 0 Anlas, 유료, 30장 연속 요청, I2I·인페인트·후처리의 비용 승인 대기 0건을 확인합니다. 예상액·잔액, 사용자 한도, 잔액 부족, 중복 차단, 설정·삭제 승인과 접수 불명 시 재전송 방지를 확인합니다.
- Use a synthetic profile and mock responses for zero-cost and paid images, a 30-image run, I2I, inpainting and post-processing. Expect no cost prompts or waits. Test estimates, balance, limits, insufficient funds, duplicate protection, settings and deletion approvals, and no retry after uncertain delivery.
- 合成プロファイルと模擬応答で、無料・有料、30枚連続、I2I、部分修正、後処理で費用承認待ちがないことを確認します。見積もり・残高・上限、残高不足、重複防止、設定変更・削除の承認、受付不明時の再送防止も検証します。
