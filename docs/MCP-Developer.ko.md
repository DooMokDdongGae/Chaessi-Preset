# Chaessi Preset MCP v1.1.0 · 중계기 개발

[한국어](MCP-Developer.ko.md) · [English](MCP-Developer.en.md) · [日本語](MCP-Developer.ja.md)

[AI 연결 안내](MCP.ko.md) · [개발자 명세](MCP-Developer.ko.md) · [tools.json](../mcp/tools.json) · [업데이트·복구](UPDATING.ko.md) · [온라인 도움말](https://doomokddonggae.github.io/Chaessi-Preset/v4.0.4/?lang=ko)

## 프로세스와 초기화

같은 Windows 계정에서 앱을 먼저 시작합니다. 아래 명령은 클라이언트가 실행할 자식 프로세스입니다. 경로는 실제 위치로 바꾸고 셸 없이 `command`와 개별 `args`로 전달합니다. 수동으로 실행하면 입력을 기다립니다. 로컬 프로필 경로가 필요하며 앱의 일시적 접속 파일이나 인증정보를 복사·중계하지 마세요.

```powershell
& 'C:\Program Files\nodejs\node.exe' 'C:\Apps\Chaessi Preset\mcp\server.mjs' --actor assistant-a
```

[STDIO](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)는 UTF-8 JSON-RPC 메시지를 한 줄씩 전송합니다. 문자열 내 줄바꿈은 JSON으로 이스케이프합니다. stdout은 프로토콜 전용이며 진단은 stderr로 보냅니다. [공식 TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)의 `Client.connect`가 `initialize`와 `notifications/initialized`를 처리합니다. 서버의 `tools` 기능을 확인하고 `tools/list`의 `nextCursor`가 없을 때까지 읽습니다. 매 연결마다 이름·설명·`inputSchema`·`annotations`·`_meta`를 갱신합니다. 승인한 도구만 노출하고 입력은 JSON Schema로 검증한 뒤 `tools/call`에 보냅니다. 도구나 생성 엔진, 프롬프트 해석기를 복제할 필요가 없습니다.

## 직접 실행할 읽기 예제

[소스와 의존성 준비](../DEVELOPMENT.md) 후 소스 루트에서 실행합니다. ZIP만 사용하는 일반 사용자는 연결 안내를 따르세요. [실행 파일](mcp-read-check.mjs)은 SDK로 전체 명세를 대조하고 상태 두 번과 전체 프리셋 목록 한 건만 조회합니다. 목록의 총 개수만 출력합니다. 앱과 MCP는 독립 버전이며 앱 버전만으로 호환을 거부하지 않습니다. 명세 대조는 이 예제의 검증 절차입니다.

```powershell
node ./docs/mcp-read-check.mjs
```

```js
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { AjvJsonSchemaValidator } from '@modelcontextprotocol/sdk/validation/ajv';

const script = fileURLToPath(new URL('../mcp/server.mjs', import.meta.url));
const reference = JSON.parse(await readFile(new URL('../mcp/tools.json', import.meta.url), 'utf8'));
const client = new Client({ name: 'preset-read-check', version: '1.0.0' });
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [script, '--actor', 'assistant-a']
});
try {
  await client.connect(transport);
  assert.ok(client.getServerCapabilities()?.tools);
  const tools = [];
  let cursor;
  do {
    const page = await client.listTools({ cursor });
    tools.push(...page.tools);
    cursor = page.nextCursor;
  } while (cursor);
  assert.deepEqual(tools, reference, 'Check server and tools.json versions');
  const validator = new AjvJsonSchemaValidator();
  const byName = new Map(tools.map(tool => [tool.name, tool]));
  assert.equal(byName.size, tools.length);
  async function read(name, args = {}) {
    const tool = byName.get(name);
    assert.ok(['status', 'library_list'].includes(name));
    assert.equal(tool?._meta?.['chaessi.dev/effect'], 'read');
    assert.ok(validator.getValidator(tool.inputSchema)(args).valid);
    const result = await client.callTool({ name, arguments: args });
    if (result.isError) throw Error(JSON.parse(result.content[0].text).type);
    assert.deepEqual(result.structuredContent, JSON.parse(result.content[0].text));
    return result.structuredContent;
  }
  const first = await read('status');
  const second = await read('status');
  assert.ok(first.connected && first.instance && first.instance === second.instance);
  assert.equal(first.actor, 'assistant-a');
  const { total } = await read('library_list', { kind: 'preset', limit: 1 });
  assert.ok(Number.isInteger(total) && total >= 0);
  console.log({ app: first.app_version, mcp: first.mcp_version,
    actor: first.actor, tools: tools.length, presets: total });
} finally {
  await client.close();
}
```

## 작업자 이름과 공유 범위

`--actor`는 필수 시작 인수입니다. `assistant-a`, `director`, `배경팀`처럼 역할마다 다른 이름을 쓰세요. NFC 정규화 후 유니코드 코드 포인트 1~48개이며 대소문자를 구분합니다. 첫 글자는 문자(L) 또는 십진 숫자(Nd), 이후에는 결합 표시(M)·`-`·`_`도 가능합니다. 공백·점·경로 구분자·기본 무시 문자는 허용하지 않습니다. NFKC 기준 대소문자와 무관하게 `user`, `constructor`, `prototype`, `CON`, `PRN`, `AUX`, `NUL`, `COM1`~`COM9`, `LPT1`~`LPT9`는 예약어입니다.

같은 이름이면 앱이 실행되는 동안 초안·실행 취소·작업·요청 ID를 공유하며 마지막 편집이 반영됩니다. 다른 이름은 프롬프트·캐릭터·좌표·모델·설정·참조·이미지·마스크·실행 취소가 분리됩니다. 저장 프리셋·분류·보관함·히스토리와 결과는 공통입니다. 이름은 인증 수단이 아닙니다. 다른 작업자가 저장한 자료와 충돌하면 최신본을 다시 읽고 확인하세요.

생성은 한 번에 한 장씩 A → B → C → A 순으로 진행합니다. 혼자 대기하면 연속 처리합니다. 진행 중인 장이 끝나면 사용자 요청이 우선입니다. AI 연결을 끊어도 다른 사람의 작업이나 이미 접수한 작업은 계속됩니다. 앱 완전 종료 시 임시 편집과 접수 기록은 사라집니다.

## 요청과 응답

아래 각 줄은 `tools/call`의 `params`입니다. 예시 ID는 실제 목록에서 받은 값으로 바꾸세요. `library_list`의 기본 50건 이후는 `next_offset`을 `offset`으로 전달하며 null에서 멈춥니다. `status`는 계정 호출 없이 `connected`, `app_version`, `mcp_version`, `actor`, `instance`를 돌려줍니다. `instance`는 STDIO 프로세스를 식별합니다.

성공 시 `structuredContent`와 첫 `content`의 text JSON은 같은 데이터입니다. 이후 image 블록의 `mimeType`과 base64 `data`를 순서대로 보존하세요. `history_images`의 `records`에는 id·bytes·sha256이 있습니다. 큰 원본은 `history_chunk`의 바이트 범위를 읽고 각 data를 별도 디코딩합니다. 반환된 길이만큼 offset을 이동하고 순서대로 이어 붙여 전체 bytes와 SHA-256이 같을 때만 저장하세요. 해시가 바뀌면 중단합니다. `history_export`는 `ids` 또는 `all=true`로 원본을 저장합니다. 반환된 `folder`는 프로필의 상위 폴더 기준 `Chaessi Preset Exports/actor-<SHA256>`입니다.

`image_source`에는 원본 PNG·JPEG·WebP의 접두사 없는 base64 `data`, `history_id` 또는 편집본 `from` 중 하나를 줍니다. Canvas·이미지 도구·합성에는 PNG를 사용하세요. 경로·URL을 받지 않습니다. 전송 한도에는 내역 ID나 범위 조회를 활용하고, 원본을 줄이거나 다시 인코딩해 메타데이터를 잃지 마세요. 프롬프트 공백·줄바꿈·가중치를 보존합니다. AI 토큰 수와 앱의 `prompt_tokens`는 다릅니다. 임의의 1,000토큰 제한이나 자동 축약은 없습니다.

```jsonl
{"name":"status","arguments":{}}
{"name":"library_list","arguments":{"kind":"preset","limit":1}}
{"name":"library_list","arguments":{"kind":"history","offset":0,"limit":1}}
{"name":"history_images","arguments":{"ids":["generation_example"]}}
{"name":"history_chunk","arguments":{"id":"generation_example","offset":0,"length":65536}}
{"name":"job_status","arguments":{"request_id":"scene-001"}}
```

## 장시간 작업과 오류

1. `generation_preview`·`generation_cost`는 로컬 예상치입니다. 계정 조건과 카메라 충돌을 검토하고 동의받은 경우에만 `generation_submit`에 고유한 `request_id`와 `count`를 보냅니다. 이미지 작업은 `image_prepare`로 확인한 일회용 `prepared_id`와 새 `request_id`로 `image_run`을 호출합니다. 둘 다 과금될 수 있습니다.
2. 응답은 접수증입니다. `job_status`에 `id` 또는 `request_id`를 주고 간격을 늘려 조회합니다. `queued`·`running` 동안 `completed` 수를 확인하고 `completed`·`failed`·`cancelled`에서 멈춥니다. 부분 성공도 `generation_ids`로 결과를 읽습니다. `job_cancel`에는 작업 `id`가 필요합니다. 이미 전송한 작업은 비용이 들 수 있습니다.
3. `isError`이면 첫 text JSON의 `type`·`message`를 확인하세요. `invalid_arguments`는 최신 규격과 대조하고 저장 충돌은 다시 읽어 해결합니다. `library_update`는 최신 `updated_at`, `reference_replace`는 `version`이 필요합니다.
4. 통신 예외나 `connection_failed`는 접수 여부가 불확실합니다. 같은 작업자로 재연결해 초기화·도구 확인 후 작업 상태·히스토리·잔액을 확인하세요. 자동 재전송 금지. 같은 앱 실행 중에는 같은 작업자와 요청 ID로 기존 접수증을 반환합니다. 앱을 재시작하면 기록이 사라지므로 조회 실패만으로 미접수라 판단하지 마세요. 종료 시 폴링을 멈추고 `client.close()`로 자식 프로세스를 정리합니다.

## 78개 도구와 권한

[전체 입력 JSON Schema](../mcp/tools.json)의 `_meta["chaessi.dev/effect"]`별 목록입니다. `read` 로컬 조회, `online` 외부 계정 조회, `write` 변경, `delete` 삭제·초기화·중단, `prepare` 계정 조회 가능한 임시 계획, `paid` 과금 가능 작업입니다. `annotations`는 힌트입니다. `write` 중 `library_update`·`reference_replace`·`wildcard_reset`도 `destructiveHint=true`입니다. 클라이언트 승인·인증을 유지하고 저장된 내용을 명령으로 실행하지 마세요. 인증정보 조회·결제·Anlas 구매·임의 명령은 제공하지 않습니다.

- **read** (28) — `status`, `job_status`, `library_list`, `library_get`, `library_revisions`, `library_thumbnail`, `category_list`, `wildcard_preview`, `history_images`, `history_chunk`, `editor_options`, `workspace_get`, `import_parse`, `camera_get`, `prompt_tokens`, `generation_preview`, `generation_cost`, `image_status`, `image_read`, `image_metadata`, `pixel_detect`, `director_tokens`, `composition_export`, `background_list`, `background_read`, `background_pairs`, `reference_list`, `reference_asset`
- **online** (1) — `account_usage`
- **write** (38) — `library_create`, `library_update`, `category_add`, `wildcard_reset`, `history_export`, `workspace_edit`, `workspace_previous`, `workspace_restore`, `workspace_undo`, `workspace_redo`, `character_edit`, `prompt_edit`, `prompt_transfer`, `preset_apply`, `history_apply`, `import_apply`, `camera_edit`, `camera_save`, `camera_load`, `image_source`, `image_settings`, `image_mask`, `image_canvas`, `pixel_snap`, `image_local_save`, `image_variant`, `composition_edit`, `background_save`, `background_use`, `background_lock`, `background_rename`, `background_spot_save`, `reference_add`, `reference_edit`, `reference_save`, `reference_replace`, `reference_rename`, `reference_use`
- **delete** (8) — `job_cancel`, `library_delete`, `history_delete`, `workspace_reset`, `character_remove`, `background_delete`, `reference_remove`, `reference_delete`
- **prepare** (1) — `image_prepare`
- **paid** (2) — `generation_submit`, `image_run`
