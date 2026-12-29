# Chaessi Preset MCP · 개발자 명세

[한국어](MCP-Developer.ko.md) · [English](MCP-Developer.en.md) · [日本語](MCP-Developer.ja.md)

[AI 연결](MCP.ko.md) · [기술 명세](MCP-Developer.ko.md) · [업데이트와 복구](UPDATING.ko.md)

[UI ↔ MCP](MCP-Catalog.md) · [JSON Schema](../mcp/tools.json)

## 연결과 권한

**Chaessi Preset 5.0.1 · MCP 5.0.1**

Windows x64용은 폴더형 포터블로만 제공합니다. ZIP 전체를 원하는 위치에 한 번만 풀고 `Chaessi-Preset-5.0.1` 폴더의 `Chaessi Preset.exe`를 직접 실행하세요. 실행할 때마다 압축을 다시 풀지 않습니다. 실행 파일만 옮기지 말고 `resources`, `mcp`와 나머지 구성 파일을 함께 두세요. 기존 작업자와 권한, 고정된 `mcp/server.mjs` 경로를 유지하고 원래 Windows 계정에서 실행하세요. 임시 경로를 등록하지 마세요.

전체 명세에는 213개 호출이 있습니다. 연결마다 허용된 목록은 다릅니다. 같은 연결에서 `status`를 두 번 호출해 `app_version`과 `mcp_version`을 확인하고, `tools/list`의 모든 페이지를 읽습니다. 기본 `--read-only` 연결에는 72개만 표시됩니다. 권한을 더 제한하면 그보다 적을 수 있습니다.

지원되는 연결에서 최초 등록만 **AI 연결**이 관리합니다. 기술 점검용 실행 형식은 Node.js 24와 고정 루트의 `mcp/server.mjs --actor assistant-a --read-only`입니다. 이 읽기 전용 예제는 `read`만 허용합니다. `online` 계정 조회도 제외됩니다. `CHAESSI_MCP_TOOLS`는 쉼표로 구분한 이름으로 범위를 더 좁힙니다. 앱과 어댑터 양쪽에서 호출 권한을 검사합니다.

`--actor`는 시작 인수입니다. 같은 ID는 편집 공간과 요청 ID를 공유합니다. 직접 연결 시 이름은 NFC 1~48 코드 포인트입니다. 첫 글자는 유니코드 문자 또는 십진 숫자, 이후에는 결합 표시·하이픈·밑줄도 허용합니다. 대소문자를 구분하며 예약어, 경로 구분자, 기본 무시 문자를 거부합니다. [검증 규칙](../mcp/actor.mjs)을 참고하세요.

공식 SDK가 STDIO에서 초기화와 기능 교환을 처리합니다. UTF-8 JSON-RPC는 한 줄에 한 메시지입니다. 표준 출력은 통신 전용입니다. `tools/list`의 `nextCursor`를 끝까지 따라가고 목록 변경 알림을 받으면 다시 조회하세요. 도구 정의의 `inputSchema`·`outputSchema`, `_meta["chaessi.dev/action"]` 정책과 현재 허용 목록을 사용합니다. `annotations`는 권한을 부여하지 않습니다. 호환성 오류가 나면 호출을 중단하고 앱·서버 조합을 복원한 뒤 재연결합니다.

## 앱 설정

`desktop_get`에 빈 객체를 보내 트레이 상주(`closeToTray`), 로그인 시 실행(`launchAtLogin`), 사용 가능 여부(`loginAvailable`), 모의 적용 여부(`simulated`), 표시 언어(`language`)를 확인합니다. `desktop_edit`는 `key`와 `value` 한 쌍만 받습니다. 트레이·로그인 실행에는 불리언, 언어에는 `ko`, `en`, `ja`를 사용합니다. 매번 앱에서 승인을 받은 뒤 결과를 다시 읽습니다. 모든 작업자에게 적용되며 실행 취소 기록이 없습니다. 로그인 실행이 지원되지 않거나 오류가 있으면 중단합니다. 모의 응답은 Windows 설정 변경을 의미하지 않습니다.

## 읽기 예제

[SDK 예제](mcp-read-check.mjs)는 동일 연결에서 상태를 두 번 읽고, 허용된 경우에만 프리셋 목록을 한 건 조회합니다. 격리 시험에서만 히스토리 목록의 해시와 스냅샷도 대조합니다. 저장된 원문은 출력하지 않습니다. 소스 루트에서 `node --test tests/next-docs-sdk.test.mjs`로 격리한 앱과 두 가지 읽기 권한을 검증합니다. 아래 각 줄은 `tools/call`의 독립적인 params입니다.

```jsonl
{"name":"status","arguments":{}}
{"name":"library_list","arguments":{"kind":"preset","limit":1}}
{"name":"list_presets","arguments":{"kind":"full","limit":1}}
{"name":"inspect_tags","arguments":{"text":"  rain, 1.1::light::, rain"}}
{"name":"manual","arguments":{"language":"ko"}}
```

성공 응답은 첫 text JSON과 `structuredContent`, 필요한 경우 뒤따르는 image 블록으로 구성됩니다. `isError`이면 text JSON의 `type`과 `message`를 확인하세요. `status`의 `app_version`·`mcp_version`은 제품 버전, `app_instance`는 실행 중인 앱, `mcp_instance`와 기존 `instance`는 연결 프로세스, `contract_version`은 전체 기능 규격의 식별자입니다. 한 연결의 두 조회에서 값이 안정적인지 확인합니다. 종료 시 `client.close()`를 호출하세요.

## 편집과 비용

- `workspace_get`의 `revision`을 `expected_revision`으로 사용합니다. `workspace_batch`는 1~128개 명령을 순서대로 적용하며 실패하면 전체를 취소합니다. 성공한 묶음은 한 번에 되돌립니다. 충돌 시 최신본을 다시 읽습니다. `preset_apply`는 기본으로 문구와 카드만 적용하고 `include_settings`가 참이면 설정도 복원합니다. `library_create`의 `prompt_only`로 문구만 저장합니다.
- `generation_preview`로 첫 장의 조건과 전체 상한을 확인합니다. `raw`는 무작위 묶음·와일드카드 해석과 자동 품질·UC 추가를 끕니다. 가중치와 공백을 보존하고 모델별 토큰 규칙을 따릅니다. `generation_submit`에 같은 조건과 일회용 `preview_id`, 고유 `request_id`, `count`, `max_anlas`를 보냅니다. 다음 장부터 자동 시드와 무작위·순차 선택은 달라질 수 있습니다.
- `image_plan`과 `plan_references`는 로컬 예상치입니다. `image_prepare`는 계정을 조회할 수 있습니다. `image_run`은 `prepared_id`와 새 `request_id`가 필요합니다. 저장·변경·삭제 작업은 실제 승인 범위와 만료를 지킵니다. 거절·만료·조건 변경 시 중단합니다.
- AI에 직접 요청한 이미지 생성·편집은 필요한 Anlas 사용에 동의한 것으로 처리합니다. 첫 장부터 0 Anlas 작업과 유료 작업 모두 비용을 다시 묻지 않습니다. 예상 비용과 실제 사용량, 잔액은 계속 확인할 수 있습니다. 유료 작업에는 실제 Anlas가 들므로 무료 작업만 원하면 명시하세요. AI는 무료 조건, 비용 상한과 수량을 지키고 요청 밖의 작업은 하지 않아야 합니다.
- `generation_submit`, `image_run`, `execute_generate_image`, `execute_image_operation`은 비용 승인 응답을 기다리지 않습니다. 검토 결과와 `prepared_id` 등 필요한 식별자, 유효기간, 일회성 검증 및 권한은 그대로 확인합니다. 무료 한정 또는 예산을 지킬 수 있을지 불확실하면 전송하지 마세요. `execute_composite_inpaint`와 `studio_execute_composite_inpaint`의 로컬 파일 저장은 기존 저장 승인 대상입니다. 이후 별도로 요청한 생성형 편집에 비용 재승인은 없습니다.
- 연결만으로 이미지 작업을 요청한 것은 아닙니다. 공유 자료의 저장·변경·삭제와 설정 변경은 앱에서 계속 승인합니다. 외부 AI의 권한 정책은 그대로입니다.
- `job_status`에 작업 ID 또는 `request_id`를 주고 종료 상태까지 간격을 늘려 확인합니다. `generation_ids`로 부분 결과도 확인하세요. 같은 작업자와 ID로 다른 본문을 보내면 충돌입니다. 재시작 뒤에도 기록을 확인합니다. 접수 불명 시 자동 재전송 금지. `job_cancel`은 이미 전송된 비용을 취소하지 못합니다.

## 원본과 파생본

`history_images`는 원본을 순서대로 제공합니다. 아래 역할은 기록마다 다릅니다. `library_get`으로 실제 보유 수를 확인하고 `asset`과 0부터 시작하는 `index`를 선택하세요. `history_chunk`는 각 base64 조각을 디코딩한 바이트 수만큼 offset을 이동합니다. 전체 bytes와 SHA-256을 확인하세요. `preview=true`의 흰 배경·최대 512px PNG는 메타데이터를 뺀 미리보기입니다. 전체 저장은 필터 없는 `library_list`의 `total`·`list_hash`를 `history_export`의 `expected_count`·`expected_list_hash`로 넘깁니다. 다음 페이지부터 `expected_snapshot`을 대조하세요.

`review_composite_inpaint`는 같은 크기의 배경·전경·마스크를 확인하며 `execute_composite_inpaint`는 `review_id`를 받습니다. 별도 편집은 `composite_edit`에서 전경을 변환하고 `composite_read`로 확인합니다. 저장할 때는 최신 합성 `revision`을 `composite_save`의 `expected_revision`으로 전달하세요. 검토 결과는 5분 안에 한 번만 사용하고, `review_id` 대신 같은 검토의 `request_id`와 `review_sha256` 쌍을 전달할 수도 있습니다. `composite_save`의 `history_id`를 `image_source`에 재사용하거나 `restore_id`로 다시 편집합니다. 원본을 보존하고 로컬 합성과 유료 부분 수정을 구분하세요.

`image` · `source` · `requestSource` · `mask` · `generationMask` · `manualMask` · `applyMask` · `reference` · `variant`

## 이전 호출을 옮길 때

| 목적 | 호출 순서와 주의점 |
|---|---|
| 문구 점검 | `inspect_tags`는 UTF-16 기준 끝 제외 범위입니다. `wildcard_preview`에 `text`를 주면 순번을 소모하지 않고 선택 내역을 확인합니다. |
| 검색·복원 | `library_list`의 `categories`로 합집합을 검색합니다. `library_update`는 읽은 `updated_at`을 요구합니다. `patch` 또는 `revision_id`로 부분 변경이나 버전 복원을 선택하세요. |
| 생성 마스크 | `prepare_inpaint_mask` 또는 `image_read`에서 `from`을 `generationMask`로 지정해 패딩과 8픽셀 정렬 후 결과를 확인합니다. |
| 작업 폴더 | `list_workspace_images`로 파일 ID와 짝 ZIP 항목을 확인합니다. `workspace_read`로 바이트를 읽고 `workspace_export`로 새 파일을 만듭니다. 임의 경로를 전달하지 마세요. |
| 도움말 | `manual`은 언어만 주면 목차와 이미지 ID, `chapter`를 추가하면 본문을 반환합니다. |

공유 저장·삭제는 실제 동의를 확인합니다. 개인 작업자의 임시 편집과 중단은 개별 정책을 따릅니다. 재시작 후 `unknown` 또는 `delivery_unknown`이면 전송 성공 여부가 불명확합니다. 기록과 잔액을 대조할 때까지 새 ID로 다시 요청하지 마세요.

[MCP tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) · [STDIO](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) · [SDK](https://github.com/modelcontextprotocol/typescript-sdk) · [QA](Release-checks.md)

## 저장된 전체 프리셋을 먼저 검토하고 실행하기

아래 예시는 형식 확인용입니다. `--read-only`만 지정하면 검토도 제외됩니다. 검토만 허용하려면 `--read=presets --review=presets`를 사용합니다. 실행까지 허용된 연결에는 `--execute=presets`도 지정합니다. 앱의 허용 범위와 `tools/list`에 표시된 호출을 확인하세요. `requires`에 있는 의존 작업도 허용돼야 합니다.

1. `list_presets`로 전체 프리셋을 찾고 `get_preset`으로 최신 값을 읽습니다. 두 호출 모두 `"kind":"full"`을 지정하세요. 기본값은 `character`입니다. 예시의 ID와 `selection.value`를 교체하세요. 이 예시는 베이스 긍정 문구 앞에 삽입합니다. 특정 캐릭터는 `character_id`, 부정 문구는 `field`에 `negative`를 씁니다. 선택 위치는 UTF-16 단위입니다. 선택을 생략하면 새 줄에 추가합니다.

```json
{"name":"review_edit_prompt_text","arguments":{"id":"fixture_preset","field":"positive","mode":"insert","value":"rain, ","selection":{"value":"blue sky","start":0,"end":0,"direction":"none"}}}
```

2. 검토 결과를 사용자와 확인하세요. 검토는 저장하거나 외부 요청을 보내지 않습니다. `executable`이 거짓이면 여기서 멈춥니다. 참이면 아래 두 가상 값을 동일한 검토 응답의 `request_id`와 `review_sha256`으로 모두 교체합니다. 같은 작업자와 연결에서 `expires` 이전 5분 이내에 한 번만 실행하고 앱의 승인 요청을 확인합니다.

```json
{"name":"execute_edit_prompt_text","arguments":{"request_id":"00000000-0000-4000-8000-000000000000","review_sha256":"0000000000000000000000000000000000000000000000000000000000000000"}}
```

3. `committed`와 `result_sha256`을 확인하고 다시 읽습니다. 거절, 만료, 재접속, 내용 변경 시 자동 재시도하지 마세요. 상태를 확인하고 필요한 경우 다시 검토합니다.

기존 이름과 겹치는 7개는 다음 이름으로 구판 형식에 접근합니다. 동일 작업의 검토와 실행은 같은 계열을 사용하세요.

`studio_inspect_tags`, `studio_plan_references`, `studio_list_workspace_images`, `studio_review_composite_inpaint`, `studio_execute_composite_inpaint`, `studio_manual`, `studio_job_status`
