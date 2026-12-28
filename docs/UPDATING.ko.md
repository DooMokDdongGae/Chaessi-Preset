# Chaessi Preset 5.0.0 · 업데이트와 복구

[한국어](UPDATING.ko.md) · [English](UPDATING.en.md) · [日本語](UPDATING.ja.md)

**AI 연결 수정본 · 5.0.0** — [Chaessi-Preset-v5.0.0-AI-Fix-Windows-x64.zip](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v5.0.0/Chaessi-Preset-v5.0.0-AI-Fix-Windows-x64.zip) · [SHA256SUMS-AI-Fix.txt](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v5.0.0/SHA256SUMS-AI-Fix.txt)

복구용 원본 — [Chaessi-Preset-v5.0.0-Windows-x64.zip](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v5.0.0/Chaessi-Preset-v5.0.0-Windows-x64.zip) · [README](../README.ko.md) · [MCP](MCP.ko.md) · [기술 명세](MCP-Developer.ko.md)

[앱 설명서 PDF](../manuals/app-ko.pdf) · [와일드카드 설명서 PDF](../manuals/wildcard-ko.pdf) · [카메라](CAMERA.ko.md)

## 처음 실행하기

1. Windows x64용 배포 페이지에서 ZIP을 내려받고 게시된 SHA-256 값과 비교합니다. 일치하지 않으면 실행하지 마세요.
2. ZIP을 고정 폴더에 전부 풉니다. 아래 파일과 함께 `mcp` 폴더 전체, 라이선스와 안내 파일도 그대로 두세요. EXE만 옮기거나 이름을 바꾸지 마세요.
3. `Chaessi-Preset-v5.0.0-x64.exe`를 두 번 클릭합니다. 일반 편집에는 AI 연결이나 별도 Node.js 설치가 필요 없습니다. 새 작업은 V5 Full High로 시작합니다. V5 Full Medium과 Curated High도 선택할 수 있습니다.

- `Chaessi-Preset-v5.0.0-x64.exe`
- `Chaessi-Preset-v5.0.0-x64.exe.chaessi-release.json`
- `Chaessi-Preset-v5.0.0-x64.exe.chaessi-release.sig`
- `chaessi-publisher-keys.json` · `chaessi-publisher-keys.sig`
- `mcp/server.mjs`

## 기존 앱 바꾸기

1. 편집을 저장하고 대기열과 실행 중인 작업이 끝났는지 확인합니다. 로그인 자동 실행을 사용했다면 앱 정보의 실행 설정에서 먼저 끕니다. 트레이에서도 완전히 종료하고 연결한 AI 앱도 닫습니다.
2. 기존 앱 폴더 전체, 사용자 데이터 폴더(기본 `%APPDATA%\Chaessi Preset`), 연결 설정을 각각 안전한 곳에 백업합니다. 공개 폴더에 올리지 마세요.
3. 새 ZIP을 별도 빈 폴더에 풉니다. 이전 묶음은 백업으로 보존하고 새 묶음 전체를 **기존 고정 경로**에 둡니다. 버전별 파일을 섞지 마세요. 기존 Node.js 명령, `mcp/server.mjs` 절대경로, 작업자와 읽기 전용 설정을 유지합니다. 기존 경로가 다르면 임의로 덮어쓰거나 중복 등록하지 마세요.
4. 같은 Windows 계정에서 새 EXE를 엽니다. 앱 정보의 버전, 프리셋·캐릭터·참조·배경, 와일드카드 순번과 히스토리를 확인하세요. 자동 실행과 바로가기를 사용했다면 새 실행 파일을 가리키는지 확인합니다.
5. AI를 사용한다면 다시 연결해 새 대화에서 도구 목록 한 번과 `status` 두 번만 요청하세요. 이 배포본의 앱과 MCP는 모두 5.0.0입니다. 권한에 따라 전체 213개 중 일부만 표시됩니다. 연결 확인에 이미지 생성은 필요 없습니다.

## 복구

자료가 없거나 버전이 맞지 않으면 저장·초기화를 멈추세요. 현재 데이터 사본을 보존하고 앱과 연결을 완전히 종료합니다. 검증한 이전 앱과 MCP 전체를 원래 경로에 함께 복원한 뒤 같은 계정에서 자료와 권한을 다시 확인합니다. 데이터 복구가 필요할 때만 해당 버전의 백업을 사용하세요. 유료 작업이 접수됐는지 불확실하면 다시 보내지 말고 같은 작업자로 작업 상태와 히스토리부터 확인하세요.
