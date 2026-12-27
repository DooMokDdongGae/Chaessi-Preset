# Development · Chaessi Preset 4.0.4 / MCP 1.1.0

[README](README.md) · [한국어](#developer-ko) · [English](#developer-en) · [日本語](#developer-ja)

<a id="developer-ko"></a>

## 한국어

Windows x64, Node.js 24 LTS, npm, Git을 사용합니다. 태그를 새 폴더로 복제하고 잠금 파일 기준으로 설치합니다. 일반 사용자는 ZIP만 필요합니다. Windows 시험 계정에서 개인 자료·자격 증명·운영 프로필을 분리합니다. 빌드 시 의존성과 Electron 도구 다운로드가 필요할 수 있습니다.

`electron/main.mjs`가 단일 창·트레이와 로컬 서버를 관리합니다. `server.mjs`와 `src/services`는 저장·생성·대기열을, `src/automation`은 작업자별 편집과 공통 기능 연결을 담당합니다. `mcp/server.mjs`는 Node.js STDIO 어댑터입니다. SDK와 앱의 `tools/list`·`mcp/tools.json`·`src/automation/engine.js`의 catalog가 일치해야 합니다. 모델별 토큰·비용·지원 기능은 기존 앱의 계산을 따릅니다.

아래 시험은 합성 자료와 모의 응답용입니다. 외부 계정·결제·실제 이미지 품질 검증은 구분하세요. `electron:dist`와 통합 패키지 시험은 새 출력 경로에서만 실행합니다. 서명 없는 QA ZIP은 공개할 수 없습니다. 공식 배포는 같은 빌드의 Portable과 win-unpacked, 서명 파일 4개, 별도로 신뢰하는 Reader 공개 루트로 검증합니다. 서명 키를 소스에 넣지 마세요.

```powershell
git clone --branch v4.0.4 --single-branch https://github.com/DooMokDdongGae/Chaessi-Preset.git
Set-Location -LiteralPath './Chaessi-Preset'
npm ci
node node_modules/electron/install.js
npm run test:mcp
node --test tests/queue404.test.mjs tests/desktop404.test.mjs
npm run electron:dist
node scripts/package-404-distribution.mjs ./dist ./qa-output --qa-unsigned
```

[AI 연결 안내](docs/MCP.ko.md) · [개발자 명세](docs/MCP-Developer.ko.md) · [tools.json](mcp/tools.json) · [업데이트·복구](docs/UPDATING.ko.md) · [온라인 도움말](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=ko) · [SDK](docs/mcp-read-check.mjs) · [LICENSE](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)

<a id="developer-en"></a>

## English

Use Windows x64, Node.js 24 LTS, npm and Git. Clone the tag into a fresh folder and install from the lockfile. End users only need the ZIP. Use a separate Windows test account isolated from personal records, credentials and live profiles. Builds may download dependencies and Electron tools.

`electron/main.mjs` owns the single window, tray and local server. `server.mjs` and `src/services` handle storage, generation and scheduling. `src/automation` connects isolated editors to shared services. `mcp/server.mjs` is the Node.js STDIO adapter. Keep SDK discovery, `mcp/tools.json` and the catalog in `src/automation/engine.js` in sync. Use the app for model-specific token, cost and capability checks.

The checks below use synthetic data and mocks. Report live accounts, charges and visual quality separately. Use fresh output locations for `electron:dist` and distribution checks. Never publish the unsigned QA ZIP. Official packaging verifies a matching Portable and win-unpacked build with four signature companions and an independently trusted Reader public root. Keep signing keys outside the source tree.

```powershell
git clone --branch v4.0.4 --single-branch https://github.com/DooMokDdongGae/Chaessi-Preset.git
Set-Location -LiteralPath './Chaessi-Preset'
npm ci
node node_modules/electron/install.js
npm run test:mcp
node --test tests/queue404.test.mjs tests/desktop404.test.mjs
npm run electron:dist
node scripts/package-404-distribution.mjs ./dist ./qa-output --qa-unsigned
```

[Connect AI](docs/MCP.en.md) · [Developer reference](docs/MCP-Developer.en.md) · [tools.json](mcp/tools.json) · [Update and recovery](docs/UPDATING.en.md) · [Online help](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=en) · [SDK](docs/mcp-read-check.mjs) · [LICENSE](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)

<a id="developer-ja"></a>

## 日本語

Windows x64、Node.js 24 LTS、npm、Git を用意し、新しいフォルダにタグを複製してロックファイルからインストールします。一般利用には ZIP だけで十分です。個人資料・認証情報・運用プロファイルから分離した Windows テストアカウントを使用します。ビルド時に依存関係と Electron ツールのダウンロードが必要な場合があります。

`electron/main.mjs` が単一ウィンドウ・トレイ・ローカルサーバーを管理します。`server.mjs` と `src/services` は保存・生成・キュー、`src/automation` は独立した編集領域と共通機能の連携を担当します。`mcp/server.mjs` は Node.js STDIO アダプターです。SDK の一覧、`mcp/tools.json`、`src/automation/engine.js` の catalog を一致させます。モデルごとのトークン・費用・対応機能はアプリの計算に従います。

以下の試験には合成データと模擬応答を使います。実アカウント・課金・画質の検証は区別します。`electron:dist` と配布試験は新規出力先を使います。未署名の QA ZIP は公開禁止です。正式配布では同じビルドの Portable と win-unpacked、署名関連4ファイル、独立に信頼した Reader 公開ルートで検証します。署名鍵はソースに入れません。

```powershell
git clone --branch v4.0.4 --single-branch https://github.com/DooMokDdongGae/Chaessi-Preset.git
Set-Location -LiteralPath './Chaessi-Preset'
npm ci
node node_modules/electron/install.js
npm run test:mcp
node --test tests/queue404.test.mjs tests/desktop404.test.mjs
npm run electron:dist
node scripts/package-404-distribution.mjs ./dist ./qa-output --qa-unsigned
```

[AI 接続ガイド](docs/MCP.ja.md) · [開発者向け仕様](docs/MCP-Developer.ja.md) · [tools.json](mcp/tools.json) · [更新と復旧](docs/UPDATING.ja.md) · [オンラインヘルプ](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=ja) · [SDK](docs/mcp-read-check.mjs) · [LICENSE](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)
