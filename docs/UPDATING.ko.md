# Chaessi Preset v4.0.4 · 업데이트·복구

[한국어](UPDATING.ko.md) · [English](UPDATING.en.md) · [日本語](UPDATING.ja.md)

[다운로드 · Windows x64 ZIP](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/download/v4.0.4/Chaessi-Preset-v4.0.4-Windows-x64.zip) · [Release / SHA-256](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v4.0.4) · [Reader 1.1.1](https://github.com/DooMokDdongGae/Chaessi-Metadata-Reader/releases/tag/v1.1.1) · [v3.9.1](https://github.com/DooMokDdongGae/Chaessi-Preset/releases/tag/v3.9.1)

## v3.9.1에서 옮기기

1. 편집을 저장하고 접수 작업을 마친 뒤 AI 연결을 끄고 모든 버전을 트레이에서 **완전 종료**하세요. Windows 기본 데이터 폴더 `%APPDATA%\Chaessi Preset` 전체와 별도 지정한 실제 저장 위치를 안전하게 백업하세요. 기존 EXE와 동봉 파일, 클라이언트 설정도 따로 보관하세요.
2. 공식 Release에서 통합 ZIP과 `SHA256SUMS.txt`를 받습니다. 다운로드 폴더에서 첫 명령의 SHA-256을 같은 이름의 항목과 대조합니다. 일치하면 새 폴더에 전부 풀고 그 폴더에서 둘째 명령으로 EXE도 대조하세요. 하나라도 다르면 실행하지 말고 공식 파일을 다시 받으세요.

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath './Chaessi-Preset-v4.0.4-Windows-x64.zip'
```

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath './Chaessi-Preset-v4.0.4-x64.exe'
```

3. 기존 데이터를 유지한 채 같은 Windows 계정으로 새 EXE를 실행하세요. 여러 버전이 한 데이터 폴더를 동시에 열지 않게 하세요. 전체·캐릭터 프리셋, 이름·분류·하위 분류·썸네일, 히스토리 원본, 설정, 와일드카드, 참조·구성·배경을 확인합니다. 저장된 인증정보는 OS 보호를 받습니다. 다른 계정에서 열리지 않으면 앱에서 직접 인증을 다시 설정하세요.
4. Reader 1.1.1에서 실행 중인 새 Preset을 선택하세요. 아래 네 파일은 EXE와 함께 둡니다. Reader가 거부하면 버전을 섞지 않았는지 확인하고 전체 ZIP을 다시 푸세요. Reader 검증용 서명과 Windows Authenticode는 별개입니다. 검증을 끄지 마세요.

```text
Chaessi-Preset-v4.0.4-x64.exe.chaessi-release.json
Chaessi-Preset-v4.0.4-x64.exe.chaessi-release.sig
chaessi-publisher-keys.json
chaessi-publisher-keys.sig
```

5. 앱 정보 → 실행 설정에서 트레이와 로그인 시작 여부를 확인합니다. 로그인 시작을 사용 중이면 EXE를 이동하거나 이름을 바꾸기 전에 끄고 새 위치에서 다시 켜세요. AI가 필요하다면 v3.9.1 읽기 전용 등록을 보존하고 새 권한을 검토한 뒤 연결하세요. 이후 업데이트는 `mcp` 폴더 전체를 같은 고정 위치에 두거나 스크립트 경로를 새 위치로 고칩니다. 재연결 후 상태를 두 번 확인합니다. 앱·MCP는 독립 버전이며 자동 업데이트하지 않습니다.

## 문제가 생기면

자료가 비어 보이면 저장을 중단하고 계정과 실제 폴더를 확인합니다. 복구하려면 완전히 종료하고 현재 데이터도 따로 보존한 뒤 이전 버전의 백업 전체를 원래 위치에 복원하고 그 버전의 EXE와 동봉 파일을 사용하세요. 서로 다른 버전의 폴더를 합치지 마세요. 이전 클라이언트 설정은 기존 서버에만 복원합니다. 백업 시점 이후 변경은 해당 사본에 없습니다.

## V4.5 · V5 · Camera

- **모델 선택** — V5 Full은 High·Medium, V5 Curated는 High로 텍스트 생성과 이미지 기반 생성(I2I)을 지원합니다. Curated 결과를 부분 수정하려면 원본으로 지정하고 직접 Full로 바꾼 뒤 Inpaint 마스크를 칠하세요. 자동 전환은 없습니다. V4.5 자료는 읽고 편집·저장할 수 있지만 새 생성에는 V5가 필요합니다.

기존 프리셋, 캐릭터·의상, 분류, Wildcard, 설정, 이미지와 History는 유지됩니다. 기존 데이터를 일괄 변환하지 않습니다. 구형 카메라 정보는 History에서 읽을 수 있지만 이전 세션·보정값의 편집·재실행·변환은 지원하지 않습니다. 이전 카메라 작업을 실행하려면 v3.8.1과 해당 버전의 데이터 백업을 사용하세요. V4.5 자료는 읽기·편집·저장할 수 있으며 새 생성에는 V5를 선택해야 합니다.

이미지나 History에서 새 카메라를 시작하면 정면 0°의 T2I로 시작합니다. 저장된 v3.8.2 카메라 작업을 직접 재개하면 저장한 각도·문구를 복원합니다. 앱 재시작 후 자동으로 재개하지 않으며 입력 이미지와 마스크는 카메라 작업에 저장하지 않습니다. I2I/Inpaint로 작업할 때는 따로 준비하세요.

다른 이름으로 저장은 별도 프리셋을 만듭니다. 자동 업데이트나 종료 후 미저장 편집의 자동 복구는 제공하지 않습니다. 토큰·개인 History·원본 프롬프트·전체 데이터 폴더를 공유하지 마세요.

[AI 연결 안내](MCP.ko.md) · [개발자 명세](MCP-Developer.ko.md) · [tools.json](../mcp/tools.json) · [업데이트·복구](UPDATING.ko.md) · [온라인 도움말](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=ko) · [Camera](CAMERA.ko.md) · [README](../README.ko.md)
