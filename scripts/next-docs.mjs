import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { AjvJsonSchemaValidator } from '@modelcontextprotocol/sdk/validation/ajv';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = async name => (await readFile(resolve(root, name), 'utf8')).replaceAll('\r\n', '\n');
const locales = ['ko', 'en', 'ja'];
const effectKey = 'chaessi.dev/effect';
const actionKey = 'chaessi.dev/action';
const fingerprint = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const quote = value => '`' + String(value).replaceAll('`', '&#96;').replaceAll('|', '&#124;').replaceAll('\n', ' ') + '`';
const fields = schema => Object.keys(schema?.properties ?? {}).map(key => {
  const property = schema.properties[key];
  const d = Object.hasOwn(property, 'default') ? '=' + JSON.stringify(property.default) : '';
  return quote(key + (schema.required?.includes(key) ? '*' : '') + d);
}).join(', ') || '—';

export function verifyCatalog(definitions, artifact) {
  if (!Array.isArray(definitions) || !definitions.length) throw Error('Empty catalog');
  if (!isDeepStrictEqual(definitions, artifact)) throw Error('Registry differs from mcp/tools.json');
  const validator = new AjvJsonSchemaValidator();
  const seen = new Set();
  for (const tool of definitions) {
    const { name, inputSchema, outputSchema, annotations, _meta } = tool;
    if (!name || seen.has(name)) throw Error('Missing or duplicate tool: ' + name);
    seen.add(name);
    if (!tool.description?.trim() || !annotations || !_meta?.[actionKey] ||
        !['read','online','write','delete','prepare','paid'].includes(_meta?.[effectKey])) {
      throw Error('Missing action policy: ' + name);
    }
    const action = _meta[actionKey];
    if (action.id !== name || !action.version || !action.models?.length ||
        !['actor','shared'].includes(action.scope) || !['none','required'].includes(action.approval) ||
        typeof action.undo !== 'boolean' || typeof action.external !== 'boolean' ||
        !action.source || !action.conditions || !action.errors?.length || !action.cost) {
      throw Error('Incomplete action metadata: ' + name);
    }
    for (const schema of [inputSchema, outputSchema]) {
      if (schema?.type !== 'object') throw Error('Missing object schema: ' + name);
      validator.getValidator(schema);
    }
  }
}

export function renderCatalog(tools, versions) {
  const rows = tools.map(tool => {
    const action = tool._meta[actionKey];
    return '| ' + [quote(tool.name), quote(tool._meta[effectKey]), fields(tool.inputSchema),
      fields(tool.outputSchema), [action.scope,action.approval,action.cost].map(quote).join(' · ')].join(' | ') + ' |';
  });
  return [
    '# Chaessi Preset ' + versions.app + ' · MCP ' + versions.mcp,
    '[한국어](MCP-Developer.ko.md) · [English](MCP-Developer.en.md) · [日本語](MCP-Developer.ja.md) · [JSON Schema](../mcp/tools.json)',
    '공통 등록부에서 생성합니다. *는 필수, =는 기본값입니다. 현재 연결의 허용 범위는 tools/list에서 확인하세요.',
    'Generated from the shared registry. * marks required fields and = marks defaults. Check tools/list for access on this connection.',
    '共通の登録情報から生成します。* は必須、= は既定値です。接続ごとの権限は tools/list で確認します。',
    '도구 · Tools · ツール ' + tools.length + ' · SHA-256 · ' + quote(fingerprint(tools)),
    ['| UI / MCP | 효과 · Effect · 効果 | 입력 · Input · 入力 | 출력 · Output · 出力 | 범위 · 승인 · 비용 / Scope · Approval · Cost / 範囲 · 承認 · 費用 |',
      '|---|---|---|---|---|', ...rows].join('\n'),
    '## 상세 · Details · 詳細',
    ...tools.map(tool => '### ' + quote(tool.name) + '\n\n' +
      tool.description.replaceAll('<','&lt;') + '\n\n```json\n' + JSON.stringify(tool,null,2) + '\n```')
  ].join('\n\n') + '\n';
}

export function checkPage(source, tools, file) {
  const byName = new Map(tools.map(t => [t.name, t]));
  const validator = new AjvJsonSchemaValidator();
  const blocks = [...source.matchAll(/^```jsonl\n([\s\S]+?)\n```$/gm)];
  if (!blocks.length) throw Error('No examples in ' + file);
  const identifiers = new Set();
  function collect(value) {
    if (typeof value === 'string') identifiers.add(value);
    if (value && typeof value === 'object') {
      for(const [key,child] of Object.entries(value)) {
        identifiers.add(key);
        collect(child);
      }
    }
  }
  for (const t of tools) {
    identifiers.add(t.name);
    collect(t.inputSchema);
    collect(t.outputSchema);
  }
  // Additional response fields outside the minimum required output schema.
  const wire = new Set(['app_instance','mcp_instance','app_version','mcp_version','contract_version',
    'generation_ids','delivery_unknown','list_hash']);
  for(const [,token] of source.matchAll(/`([a-z]+_[a-z0-9_]+)`/g)) {
    if (!wire.has(token) && !identifiers.has(token)) throw Error('Undocumented identifier in ' + file + ': ' + token);
  }
  const tested = new Set();
  const calls = [];
  for (const [, body] of blocks) {
    for (const line of body.split('\n')) {
      const request = JSON.parse(line);
      const t = byName.get(request.name);
      if (!t || !validator.getValidator(t.inputSchema)(request.arguments).valid) {
        throw Error('Invalid call in ' + file + ': ' + request.name);
      }
      if (t._meta[effectKey] !== 'read' || t._meta[actionKey].phase === 'review') throw Error('Unsafe introductory example: ' + t.name);
      tested.add(t.name);
      calls.push(request);
    }
  }
  if (!tested.has('status') || !tested.has('library_list')) throw Error('Incomplete read check: ' + file);
  return calls;
}

// These two examples illustrate a confirmation flow. Never send them from the read-only tutorial.
export function checkReviewGuide(source, tools, file) {
  const validator = new AjvJsonSchemaValidator();
  const examples = [...source.matchAll(/^```json\n([\s\S]+?)\n```$/gm)].map(([,body]) => JSON.parse(body));
  const [preview, execute] = examples;
  if (examples.length !== 2 || preview.name !== 'review_edit_prompt_text' || execute.name !== 'execute_edit_prompt_text')
    throw Error('Missing review and execute examples in ' + file);
  for (const [i, call] of examples.entries()) {
    const tool = tools.find(t => t.name === call.name);
    if (!tool || tool._meta[actionKey].phase !== ['review','execute'][i] ||
        !validator.getValidator(tool.inputSchema)(call.arguments).valid)
      throw Error('Invalid review example in ' + file + ': ' + call.name);
  }
  if (execute.arguments.request_id !== '00000000-0000-4000-8000-000000000000' ||
      execute.arguments.review_sha256 !== '0'.repeat(64)) throw Error('Use only placeholder review values in ' + file);
  for (const t of tools.filter(t => t._meta[actionKey].legacy && t.name.startsWith('studio_'))) {
    if (!source.includes('`' + t.name + '`')) throw Error('Missing studio alias in ' + file + ': ' + t.name);
  }
  return examples;
}

export function checkGenerated(current, expected) {
  if (current !== expected) throw Error('Stale docs/MCP-Catalog.md. Review changes and run node scripts/next-docs.mjs --write');
}

// The release guides and generated registry are distributed with the source.
// Report the filename only. A match could itself contain private information.
export function checkReleaseGuide(text, file, versions) {
  const local = /(?:[a-z]:[\\/](?:Users|Documents and Settings|AppData)[\\/]|\/(?:home|Users)\/[^/\s]+\/|(?:\b[A-Z]{2,12}-REQ-\d{8}-\d+)|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?:authorization|api[_-]?key|password)\s*[:=]\s*['"]?(?:Bearer\s+)?[\w.-]{12,})/i;
  if (local.test(text) || /(?:\bPRIVATE\b|\b(?:Start|Update|Restore)\.cmd\b|0\.0\.0-next\.|\.review-only\b|�)/.test(text))
    throw Error('Non-portable release guide: ' + file);
  if (file.startsWith('docs/MCP-Developer.') &&
      !text.includes('**Chaessi Preset ' + versions.app + ' · MCP ' + versions.mcp + '**'))
    throw Error('Stale developer guide versions: ' + file);
}

export async function run(mode) {
  if (!['--check', '--write'].includes(mode)) throw Error('Use --check or --write');
  const { catalog } = await import('../src/automation/engine.js');
  const artifact = JSON.parse(await read('mcp/tools.json'));
  verifyCatalog(JSON.parse(JSON.stringify(catalog)), artifact);
  const versions = { app: JSON.parse(await read('package.json')).version,
    mcp: JSON.parse(await read('mcp/package.json')).version };
  const expected = renderCatalog(artifact, versions);
  const target = 'docs/MCP-Catalog.md';
  checkReleaseGuide(expected, target, versions);
  const {labels} = await import('../src/ui/ai-connect-text.js');
  for (const lang of locales) {
    const prompt = labels(lang).first;
    for (const document of ['docs/MCP.' + lang + '.md','mcp/README.md']) {
      if (!(await read(document)).split('\n').includes('> ' + prompt)) throw Error('First request differs: ' + document);
    }
  }
  const pages = ['DEVELOPMENT.md','README.md','mcp/README.md','docs/UPDATING.md','docs/Release-checks.md'];
  for (const lang of locales) {
    pages.push('README.' + lang + '.md', ...['MCP','MCP-Developer','UPDATING'].map(x => 'docs/' + x + '.' + lang + '.md'));
  }
  if (await read('README.md') !== await read('README.ko.md')) throw Error('Default README out of sync');
  let samples, guide;
  for (const page of pages) {
    const source = await read(page);
    if (source.includes('�') || /\bPRIVATE\b|[A-Z]:[\\/]Users[\\/]|\.githubusercontent\.com\/[^/]+\/[^/]+\/main\//.test(source)) throw Error('Non-portable text: ' + page);
    if (page === 'DEVELOPMENT.md' || page === 'docs/Release-checks.md' || page.startsWith('docs/MCP'))
      checkReleaseGuide(source, page, versions);
    if (page.startsWith('docs/MCP-Developer.')) {
      const calls = checkPage(source, artifact, page);
      if (!calls.some(c => c.name === 'list_presets' && c.arguments.kind === 'full' && c.arguments.limit === 1))
        throw Error('Missing bounded full preset example: ' + page);
      const flow = checkReviewGuide(source, artifact, page);
      if (guide && !isDeepStrictEqual(guide, flow)) throw Error('Different review examples: ' + page);
      guide = flow;
      const language = page.split('.')[1];
      if (!calls.some(c => c.name === 'manual' && c.arguments.language === language)) {
        throw Error('Missing localized manual example: ' + page);
      }
      const normalized = calls.map(c => c.name === 'manual' ? {...c, arguments:{...c.arguments,language:'*'}} : c);
      if (samples && !isDeepStrictEqual(samples, normalized)) throw Error('Different introductory calls: ' + page);
      samples = normalized;
      if (!source.includes('](MCP-Catalog.md)')) throw Error('Missing catalog link: ' + page);
    }
    for (const match of source.matchAll(/(?:\]\(|<img [^>]*?src=")([^)"\n]+)/g)) {
      const file = match[1].split('#')[0];
      if (!file || /^https:\/\//.test(file)) continue;
      const path = resolve(root, dirname(page), decodeURIComponent(file));
      if (!path.startsWith(root)) throw Error('Outside repository: ' + page);
      if (path !== resolve(root, target)) await readFile(path);
    }
  }
  if (mode === '--write') await writeFile(resolve(root, target), expected);
  checkGenerated(await read(target), expected);
  console.log(JSON.stringify({ ...versions, pages: pages.length, tools: artifact.length, sha256: fingerprint(artifact) }));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await run(process.argv[2] ?? '--check');
}
