# Chaessi Preset 5.0.1 · 업데이트와 복구

[한국어](UPDATING.ko.md) · [English](UPDATING.en.md) · [日本語](UPDATING.ja.md)

[Chaessi-Preset-v5.0.1-Folder-Windows-x64.zip](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v5.0.1/Chaessi-Preset-v5.0.1-Folder-Windows-x64.zip) · [SHA256SUMS.txt](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v5.0.1/SHA256SUMS.txt)

[README](../README.ko.md) · [MCP](MCP.ko.md) · [기술 명세](MCP-Developer.ko.md)

**Codex** — 브러시 색상(RGBA)의 입력 형식을 설명하는 방식을 바꿔 `edit_artboard`가 도구 목록에서 빠지던 문제를 수정했습니다. 색상을 지정할 때는 기존과 같이 0~255 범위의 정수 4개를 사용합니다. 검토·실행 절차는 그대로입니다. 업데이트 후 Codex에서 새 세션을 열고 도구 목록을 새로고침하세요.

[앱 설명서 PDF](../manuals/app-ko.pdf) · [와일드카드 설명서 PDF](../manuals/wildcard-ko.pdf) · [카메라](CAMERA.ko.md)

## 처음 실행하기

1. Windows x64용 배포 페이지에서 ZIP을 내려받고 게시된 SHA-256 값과 비교합니다. 일치하지 않으면 실행하지 마세요.
2. Windows x64용은 폴더형 포터블로만 제공합니다. ZIP 전체를 원하는 위치에 한 번만 풀고 `Chaessi-Preset-5.0.1` 폴더의 `Chaessi Preset.exe`를 직접 실행하세요. 실행할 때마다 압축을 다시 풀지 않습니다. 실행 파일만 옮기지 말고 `resources`, `mcp`와 나머지 구성 파일을 함께 두세요.
3. 일반 편집에는 AI 연결이나 별도 Node.js 설치가 필요 없습니다. 새 작업은 V5 Full High로 시작합니다. V5 Full Medium과 Curated High도 선택할 수 있습니다.

다음을 포함한 압축 파일의 모든 구성 요소를 유지하세요.

- `Chaessi Preset.exe`
- `Chaessi Preset.exe.chaessi-release.json`
- `Chaessi Preset.exe.chaessi-release.sig`
- `chaessi-publisher-keys.json` · `chaessi-publisher-keys.sig`
- `mcp/server.mjs`
- `resources/app/mcp/server.mjs`

## 기존 앱 바꾸기

1. 편집을 저장하고 대기열과 실행 중인 작업이 끝났는지 확인합니다. 로그인 자동 실행을 사용했다면 앱 정보의 실행 설정에서 먼저 끕니다. 트레이에서도 완전히 종료하고 연결한 AI 앱도 닫습니다.
2. 기존 앱 폴더 전체, 사용자 데이터 폴더(기본 `%APPDATA%\Chaessi Preset`), 연결 설정을 각각 안전한 곳에 백업합니다. 공개 폴더에 올리지 마세요.
3. 새 ZIP을 별도 빈 폴더에 풉니다. 이전 묶음은 백업으로 보존하고 새 묶음 전체를 **기존 고정 경로**에 둡니다. 버전별 파일을 섞지 마세요. 기존 Node.js 명령, `mcp/server.mjs` 절대경로, 작업자와 읽기 전용 설정을 유지합니다. 기존 경로가 다르면 임의로 덮어쓰거나 중복 등록하지 마세요.
4. 같은 Windows 계정에서 새 EXE를 엽니다. 앱 정보의 버전, 프리셋·캐릭터·참조·배경, 와일드카드 순번과 히스토리를 확인하세요. 자동 실행과 바로가기를 사용했다면 새 실행 파일을 가리키는지 확인합니다.
5. AI를 사용한다면 다시 연결해 새 대화에서 도구 목록 한 번과 `status` 두 번만 요청하세요. 이 배포본의 앱과 MCP는 모두 5.0.1입니다. 권한에 따라 전체 213개 중 일부만 표시됩니다. 연결 확인에 이미지 생성은 필요 없습니다.

AI에 직접 요청한 이미지 생성·편집은 필요한 Anlas 사용에 동의한 것으로 처리합니다. 첫 장부터 0 Anlas 작업과 유료 작업 모두 비용을 다시 묻지 않습니다. 예상 비용과 실제 사용량, 잔액은 계속 확인할 수 있습니다. 유료 작업에는 실제 Anlas가 들므로 무료 작업만 원하면 명시하세요. AI는 무료 조건, 비용 상한과 수량을 지키고 요청 밖의 작업은 하지 않아야 합니다.

## 복구

자료가 없거나 버전이 맞지 않으면 저장·초기화를 멈추세요. 현재 데이터 사본을 보존하고 앱과 연결을 완전히 종료합니다. 검증한 이전 앱과 MCP 전체를 원래 경로에 함께 복원한 뒤 같은 계정에서 자료와 권한을 다시 확인합니다. 데이터 복구가 필요할 때만 해당 버전의 백업을 사용하세요. 유료 작업이 접수됐는지 불확실하면 다시 보내지 말고 같은 작업자로 작업 상태와 히스토리부터 확인하세요.
