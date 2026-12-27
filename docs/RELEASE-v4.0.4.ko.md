# Chaessi Preset v4.0.4 PUBLIC · MCP v1.1.0 PUBLIC

[한국어](RELEASE-v4.0.4.ko.md) · [English](RELEASE-v4.0.4.en.md) · [日本語](RELEASE-v4.0.4.ja.md)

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

## 주요 변경 사항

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
