import test from 'node:test';
import assert from 'node:assert/strict';
import { sortPresets } from '../src/ui/preset-sorting.js';
import { t, translateText, formatUIError } from '../src/ui/i18n.js';
import { messages } from '../src/ui/translations.js';
import { manualChapters } from '../src/ui/manual-content.js';

test('Natural name sorting preserves original records, handles case/numbers and deterministic ties', () => {
  const items = [{ id: 'z', name: 'Preset 10' }, { id: 'b', name: 'preset 2' }, { id: 'a', name: 'Preset 2' }, { id: 'x', name: 'Apple' }];
  const before = structuredClone(items);
  assert.deepEqual(sortPresets(items, 'name-asc', 'en').map(item => item.id), ['x', 'a', 'b', 'z']);
  assert.deepEqual(sortPresets(items, 'name-desc', 'en').map(item => item.id), ['z', 'a', 'b', 'x']);
  assert.deepEqual(items, before);
});
test('Creation and modification sorting use separate dates and support legacy missing dates', () => {
  const items = [{ id: 'old', name: 'A', created_at: '2020-01-01', updated_at: '2026-01-01' }, { id: 'new', name: 'B', created_at: '2026-01-01', updated_at: '2021-01-01' }, { id: 'legacy', name: 'C' }];
  assert.deepEqual(sortPresets(items, 'created-desc').map(x => x.id), ['new', 'old', 'legacy']);
  assert.deepEqual(sortPresets(items, 'updated-desc').map(x => x.id), ['old', 'new', 'legacy']);
  assert.deepEqual(sortPresets(items, 'created-asc').map(x => x.id), ['legacy', 'old', 'new']);
  assert.deepEqual(sortPresets(items, 'updated-asc').map(x => x.id), ['legacy', 'new', 'old']);
});
test('Korean and Japanese name ordering follows written text with numbers kept natural', () => {
  assert.deepEqual(sortPresets([{ id: 1, name: '나무' }, { id: 2, name: '가방' }], 'name-asc', 'ko').map(x => x.name), ['가방', '나무']);
  assert.deepEqual(sortPresets([{ id: 1, name: 'かぜ' }, { id: 2, name: 'あさ' }], 'name-asc', 'ja').map(x => x.name), ['あさ', 'かぜ']);
});
test('Every UI message has three translations with identical parameter names', () => {
  const parameters = value => [...value.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort();
  for (const [key, value] of Object.entries(messages)) {
    for (const locale of ['ko', 'en', 'ja']) { assert.ok(value[locale], `${locale}: ${key}`); assert.deepEqual(parameters(value[locale]), parameters(key), `${locale}: ${key}`); }
  }
  assert.equal(t('Save', {}, 'ja'), '保存');
  assert.equal(translateText('Saved 3 candidates. Every candidate has an equal chance.', 'ko'), '후보 3개를 저장했습니다. 모든 후보의 선택 확률이 같습니다.');
  assert.equal(translateText('Sample only: Save, __tops__, ||A|B||', 'ja'), '試しに選択: Save, __tops__, ||A|B||');
  assert.equal(translateText('Sample only: $&', 'ko'), '시험 선택: $&');
  assert.equal(translateText(formatUIError('HTTP 502: upstream diagnostic'), 'ja'), 'エラーの詳細: HTTP 502: upstream diagnostic');
});
test('Integrated guide keeps the same chapters and step counts in all three languages', () => {
  assert.equal(manualChapters.length, 52);
  assert.equal(new Set(manualChapters.map(c => c.id)).size, manualChapters.length);
  assert.ok(manualChapters.some(c=>c.id==='tool-pixel-snap'));
  assert.ok(manualChapters.some(c => c.id === 'wildcards'));
  for (const chapter of manualChapters) for (const locale of ['ko', 'en', 'ja']) {
    const [title, introduction, steps, note] = chapter[locale];
    assert.ok(title && introduction && note);
    assert.ok(steps.length >= 3, chapter.id);
    assert.equal(steps.length, chapter.ko[2].length, chapter.id + ' ' + locale);
    assert.ok(steps.every(Boolean));
  }
});

test('All connection, approval and compositing chapters match in both readers with complete localized instructions', async () => {
  const { manualChapters: online } = await import('../web/help/content.mjs');
  const {labels}=await import('../src/ui/ai-connect-text.js');
  const ids = ['startup','ai-examples','ai-connect','ai-local','ai-team','ai-remote','ai-approval','local-composite'];
  assert.deepEqual(manualChapters.slice(44).map(c => c.id), ids);
  assert.deepEqual(online.map(c => c.id), manualChapters.map(c => c.id));
  assert.deepEqual(online.slice(44), manualChapters.slice(44));
  const [setup, examples, connection, local, team, remote, approval, composite] = manualChapters.slice(44);
  assert.match(local.request.ko,/^채씨 프리셋에 연결해서 현재 상태를 확인해 줘\. .*status 2회만.*직접 요청한.*Anlas.*별도 비용 승인 없이.*무료 조건·비용 상한·수량/);
  for (const locale of ['ko','en','ja']) {
    for (const c of online) {
      assert.equal(c[locale][2].length,c.ko[2].length,c.id+' '+locale);
      assert.ok(c[locale][2].every(Boolean));
    }
    for (const c of online.slice(44)) {
      const text = JSON.stringify([c[locale],c.table?.[locale],c.request?.[locale],c.imageNote[locale]]);
      assert.doesNotMatch(text,/\uFFFD/);
      if (locale !== 'ko') assert.doesNotMatch(text,/[가-힣]/);
      if (locale !== 'ja') assert.doesNotMatch(text,/[ぁ-ヺ]/);
    }
    const language=manualChapters.find(c=>c.id==='language');
    const approvalWord={ko:'승인',en:'approve',ja:'承認'}[locale];
    for(const chapter of [setup,language]){
      const instruction=chapter[locale][2].at(-1);
      assert.ok(instruction.toLowerCase().includes(approvalWord));
      assert.equal(instruction,online.find(c=>c.id===chapter.id)[locale][2].at(-1));
    }
    assert.match(setup[locale][2].at(-1),/Windows/);
    const guide=JSON.stringify([setup[locale],connection[locale],local[locale]]);
    assert.doesNotMatch(guide,/\b(?:Start|Update|Restore)\.cmd|검수판|시험판|개발본|review builds?|test builds?|development build|テスト版|検証版|開発版/i);
    assert.ok(approval[locale][2].some(step=>step.includes('38') && step.includes('review_') && step.includes('execute_')));
    assert.ok(setup.links[locale][0][1].endsWith('/releases'));
    for (const file of ['5.0.1','Chaessi Preset.exe','mcp','SHA-256','SHA256SUMS.txt']) assert.ok(setup[locale][2].some(step=>step.includes(file)));
    assert.ok(manualChapters.some(c=>JSON.stringify(c[locale]).includes('mcp/server.mjs')));
    assert.equal(local.request[locale],labels(locale).first);
    for (const key of ['readOnly','connect','confirm','check','copy','askMuse','request']) assert.ok(local[locale][2].some(step=>step.includes(labels(locale)[key])),locale+' '+key);
    assert.match(local.request[locale],/채씨 프리셋|Chaessi Preset/);
    assert.doesNotMatch(JSON.stringify(local[locale]),/Node\.js|STDIO|JSON|server\.mjs|--actor/);
    for (const term of ['ChatGPT','Codex',locale==='ko'?'뮤즈':'Muse']) assert.ok(local[locale][2].some(step=>step.includes(term)));
    assert.ok(approval[locale][2].some(step=>step.includes('job_status')));
    for (const term of ['Anlas','I2I','Inpaint','PNG']) assert.ok(JSON.stringify(composite[locale]).includes(term));
    assert.equal(examples[locale][2].length,10);
    assert.deepEqual(connection.table[locale].slice(1).map(row => [...row[2]][0]),['✅','✅','🟢','🟢','🟢','🟡','🟡','🟡']);
    assert.ok(team[locale][2].some(step=>step.includes('job_status') && step.includes('job_cancel')));
    for (const file of ['MCP.'+locale+'.md','MCP-Developer.'+locale+'.md','tools.json']) assert.ok(remote.request[locale].includes('/'+file));
  }
});
