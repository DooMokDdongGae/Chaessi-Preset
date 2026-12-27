# Chaessi Preset MCP v1.1.0 · 연결과 활용

[한국어](MCP.ko.md) · [English](MCP.en.md) · [日本語](MCP.ja.md)

[다운로드 · Windows x64 ZIP](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v4.0.4/Chaessi-Preset-v4.0.4-Windows-x64.zip) · [Release / SHA-256](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v4.0.4) · [README](../README.ko.md) · [개발자 명세](MCP-Developer.ko.md)

MCP는 AI가 앱의 도구를 찾고 호출하는 표준입니다. 연결은 선택 사항입니다. **v3.9.1의 읽기 전용 등록을 그대로 덮어쓰지 마세요.** 새 버전은 저장·삭제·유료 작업도 지원합니다. 클라이언트에서 기존 설정을 백업하고 새 항목의 권한과 승인을 검토하세요.

## 1. 로컬 연결 준비

1. ZIP을 모두 풀고 같은 Windows 계정으로 앱을 먼저 여세요. `mcp` 폴더를 EXE 옆에 계속 둡니다. 앱을 열어 둔 채 트레이에 숨겨도 됩니다. MCP는 실행 중인 앱에 연결하며 생성 엔진을 따로 실행하지 않습니다.
2. [Node.js](https://nodejs.org/en/download)에서 Windows x64용 24 LTS를 설치합니다. 통합본은 SDK를 포함합니다. PowerShell을 다시 열고 아래 명령으로 버전, Node.js 경로, 스크립트 위치를 확인하세요. 예시 폴더는 실제 압축 해제 위치로 바꿉니다.

```powershell
node.exe --version
(Get-Command node.exe).Source
Resolve-Path -LiteralPath 'C:\Apps\Chaessi Preset\mcp\server.mjs'
```

## 2. 사용할 클라이언트 하나 선택

STDIO는 AI 클라이언트가 Node.js를 직접 실행하고 표준 입출력으로 통신하는 방식입니다. 서버 주소 칸 대신 명령과 인수를 사용합니다. 임시 압축 해제 경로와 Electron 실행 파일은 지정하지 않습니다.

- [ChatGPT Desktop 로컬 Work](https://learn.chatgpt.com/docs/extend/mcp)와 [Codex](https://developers.openai.com/codex/mcp/)에서는 **Settings → MCP servers → Add server → STDIO**에서 새 이름을 지정합니다. 아래 `command`와 `args`를 입력합니다. 인수는 세 항목으로 나누며 공백을 포함한 경로도 한 항목입니다. 같은 호스트에서는 설정을 공유하므로 CLI와 중복 등록하지 마세요.
- [Claude Desktop](https://modelcontextprotocol.io/docs/2026-07-28/develop/connect-local-servers)은 **Settings → Developer → Edit Config**로 `%APPDATA%\Claude\claude_desktop_config.json`을 열고 기존 `mcpServers` 안에 아래의 `preset-local` 항목만 병합합니다. 완전히 종료한 뒤 다시 여세요.
- 명령줄을 쓰면 아래에서 [Codex CLI](https://developers.openai.com/codex/mcp/), [Claude Code](https://code.claude.com/docs/en/mcp), [Antigravity CLI](https://antigravity.google/docs/mcp/) 중 해당 줄만 실행하세요. Claude Code와 Antigravity에서는 `/mcp`로 확인합니다.

```json
{
  "mcpServers": {
    "preset-local": {
      "command": "C:\\Program Files\\nodejs\\node.exe",
      "args": [
        "C:\\Apps\\Chaessi Preset\\mcp\\server.mjs",
        "--actor",
        "assistant-a"
      ]
    }
  }
}
```

```powershell
codex mcp add preset-local -- 'C:\Program Files\nodejs\node.exe' 'C:\Apps\Chaessi Preset\mcp\server.mjs' --actor assistant-a
claude mcp add --transport stdio preset-local -- 'C:\Program Files\nodejs\node.exe' 'C:\Apps\Chaessi Preset\mcp\server.mjs' --actor assistant-b
agy mcp add preset-local -- 'C:\Program Files\nodejs\node.exe' 'C:\Apps\Chaessi Preset\mcp\server.mjs' --actor assistant-c
```

## 3. 비용 없이 확인하고 연결 해제하기

새 로컬 대화에서 “`status`를 두 번 호출하고 `library_list`로 `kind=preset`, `limit=1`만 조회해 줘. 개인 내용은 출력하지 말고 변경이나 생성은 하지 마.”라고 요청하세요. 목록이 비어 있어도 정상입니다. `connected=true`, 작업자, 앱 4.0.4, MCP 1.1.0을 확인하세요. 한 연결에서는 `instance`가 같고 재연결하면 바뀔 수 있습니다.

- 도구가 보이지 않으면 등록 중복, 권한, 경로와 공백, Node.js 버전을 확인하고 클라이언트를 재시작합니다. 도구 목록만 보이고 `connection_failed`가 나오면 같은 계정에서 앱이 실행 중인지 확인하세요. 앱을 다시 연 뒤 상태만 먼저 확인하세요.
- 계정 조회는 외부 요청입니다. 예상 비용은 보장이 아닙니다. 유료 작업이 끊겼다면 같은 작업자로 `job_status`와 히스토리·잔액을 확인하세요. 자동 재전송하지 마세요. `job_cancel`로 중단해도 이미 전송된 작업은 과금될 수 있습니다.
- 연결 해제는 클라이언트에서 해당 서버만 비활성화하거나 제거하고 재시작합니다. 원격 연결은 앱 권한을 취소하고 중계기·터널과 공개 경로를 끈 뒤 자격 증명을 폐기하고 외부 접근 차단을 확인하세요.

## AI 연결 호환성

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

## 작업자 이름과 공유 범위

`--actor`는 필수 시작 인수입니다. `assistant-a`, `director`, `배경팀`처럼 역할마다 다른 이름을 쓰세요. NFC 정규화 후 유니코드 코드 포인트 1~48개이며 대소문자를 구분합니다. 첫 글자는 문자(L) 또는 십진 숫자(Nd), 이후에는 결합 표시(M)·`-`·`_`도 가능합니다. 공백·점·경로 구분자·기본 무시 문자는 허용하지 않습니다. NFKC 기준 대소문자와 무관하게 `user`, `constructor`, `prototype`, `CON`, `PRN`, `AUX`, `NUL`, `COM1`~`COM9`, `LPT1`~`LPT9`는 예약어입니다.

같은 이름이면 앱이 실행되는 동안 초안·실행 취소·작업·요청 ID를 공유하며 마지막 편집이 반영됩니다. 다른 이름은 프롬프트·캐릭터·좌표·모델·설정·참조·이미지·마스크·실행 취소가 분리됩니다. 저장 프리셋·분류·보관함·히스토리와 결과는 공통입니다. 이름은 인증 수단이 아닙니다. 다른 작업자가 저장한 자료와 충돌하면 최신본을 다시 읽고 확인하세요.

생성은 한 번에 한 장씩 A → B → C → A 순으로 진행합니다. 혼자 대기하면 연속 처리합니다. 진행 중인 장이 끝나면 사용자 요청이 우선입니다. AI 연결을 끊어도 다른 사람의 작업이나 이미 접수한 작업은 계속됩니다. 앱 완전 종료 시 임시 편집과 접수 기록은 사라집니다.

## 원하는 결과부터 설명하기

AI가 사용 가능한 도구를 찾아 조합할 수 있습니다. 플랫폼 정책과 권한, 이미지 처리 능력에 따라 가능한 범위와 결과가 달라집니다. 비용이 드는 작업은 실행 전 조건을 검토하세요.

1. 저장한 그림체와 캐릭터를 조합해 의상만 바꾼 세 가지 분위기를 제안해 줘.
2. 어제 만든 장면을 찾아 모델과 시드는 두고 배경만 바꿔 줘.
3. 표시한 부분만 인페인트하고 나머지 구도와 분위기는 최대한 유지해 줘.
4. 스타일은 유지하면서 중복되거나 충돌하는 프롬프트를 정리해 줘.
5. 보관함에서 이 장면에 맞는 인물과 화풍 참조를 찾아 적용해 줘.
6. 여러 장을 만든 뒤 구도와 조명이 가장 자연스러운 결과를 골라 줘.
7. 추가 Anlas 없이 가능한 작업만 해 줘. 불확실하면 멈춰 줘.
8. 히스토리에서 설정과 문구를 확인하고 선택한 결과를 원본으로 저장해 줘.
9. 이 그림을 개선하는 데 쓸 수 있는 도구를 찾아 추천해 줘.
10. 기존 구도를 살려 캔버스를 넓히고 필요한 부분만 수정할 방법을 알려 줘.

**장면을 이어 만들 때** A가 배경·조명·카메라를 정하고 배경을 생성해 히스토리에 남깁니다. 사용자가 그 결과를 B에게 지정하면 B가 의상·표정·자세를 구성합니다. A에게 광원·그림자·원근과 앞뒤 장면의 일관성을 확인시킨 뒤 사용자가 골라 수정합니다. 각 단계는 직접 요청하며 AI 간 자동 메시지나 인계 기능은 없습니다.

## 원격 연결을 선택할 때

- 로컬 AI 클라이언트 → STDIO → Chaessi Preset MCP → 실행 중인 앱
- 클라우드 AI → 인증된 외부 접속 경로 → 중계기 → STDIO → Chaessi Preset MCP → 실행 중인 앱

경로는 PC에 도달하게 하고 중계기는 외부 규격을 로컬 STDIO로 연결합니다. 두 기능을 합친 서비스도 있습니다. 아래는 공식 문서 기준이며 가입·설정은 선택입니다.

- [ChatGPT 웹](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)의 전체 MCP 기능은 Business 및 Enterprise/Edu와 관리자 정책을 확인하세요. Plugins → Add custom MCP server에서 지원되는 HTTPS 주소나 Tunnel을 사용합니다. [dot](https://help.openai.com/en/articles/20001530-getting-started-with-your-dot)이 별도 로컬 Work를 시작하는 기능과 클라우드에서 직접 호출하는 것은 다릅니다.
- [OpenAI Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels)은 지원 제품과 연결한 조직·워크스페이스 권한, 인증, 외부로 나가는 HTTPS 443이 필요합니다. `tunnel-client`가 이 Windows 환경에서 Node.js STDIO를 직접 실행할 수 있으면 별도 변환기가 필요 없습니다. 공개 플러그인 배포용이 아닙니다. 기본 한도는 요청·응답 각각 전체 10 MiB, 대기 포함 120초입니다.
- [Gemini 웹·모바일](https://support.google.com/gemini/answer/17209137?hl=en)은 현재 미국 내 만 18세 이상 개인 Google 계정, 영어, History 켜짐 조건입니다. 웹의 Connected Apps에서 표준 MCP URL로 추가한 후 모바일에서도 사용합니다.
- [Tailscale Serve](https://tailscale.com/docs/features/tailscale-serve)는 사설망 내부용입니다. 설치만으로 외부 AI가 접속할 수 없습니다. [Funnel](https://tailscale.com/docs/features/tailscale-funnel)은 인터넷에 공개합니다. 전 요금제 베타이며 MagicDNS·HTTPS 인증서·정책 허가가 필요합니다. TLS 포트는 443·8443·10000이며 대역폭 제한이 있습니다. 자체 인증을 둔 MCP 게이트웨이가 필요합니다. 다른 터널도 STDIO 지원과 접근 제어를 확인하세요.
- Muse에는 별도 전용 중계기가 필요합니다. OS, 앱과 Node.js 위치, AI 규격·주소, 인증, 터널, 이미지·텍스트 크기와 시간 제한을 확인하세요. 무료 범위·통신량·AI와 중계 비용은 서비스마다 다릅니다.

**보호할 정보** — 인증되지 않은 접근을 차단하고 필요한 도구만 허용하세요. PC나 앱을 그대로 공개하지 마세요. 주소와 인증정보를 보호하고 NovelAI 토큰은 앱에만 보관하세요. 로컬 연결도 AI에 전송된 프롬프트와 이미지가 외부에서 처리될 수 있습니다. 운영체제 임의 명령 권한은 필요 없습니다. 앱은 외부 서버를 운영하거나 안전성을 보증하지 않습니다.

## AI에게 복사해 보낼 연결 요청

> 내 PC에 설치된 Chaessi Preset의 공식 MCP를 지금 쓰는 AI에서 연결하고 싶어. 아래 공식 안내와 명세를 읽고 내 PC 환경과 AI 서비스의 지원 방식을 확인해 줘. 가능하면 로컬로 직접 연결하고, 필요하면 내 환경에 맞는 안전한 원격 경로와 중계기를 구성해 줘. 기존 기능과 데이터를 보존하고 공식 도구 목록과 호출 규격을 그대로 사용해 줘. 인증정보와 개인 자료를 노출하지 말고 가입·비용이 필요하면 먼저 알려줘. 설치 후 상태와 프리셋 목록만 확인해 줘. 유료 이미지 생성이나 기존 데이터 변경은 하지 마.

[AI 연결 안내](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP.ko.md) · [개발자 명세](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/MCP-Developer.ko.md) · [tools.json](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/mcp/tools.json) · [업데이트·복구](https://github.com/DooMokDdongGae/Chaessi-Preset/blob/v4.0.4/docs/UPDATING.ko.md) · [온라인 도움말](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=ko)
