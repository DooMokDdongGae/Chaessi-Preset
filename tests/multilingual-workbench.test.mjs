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
test('Reader help matches the online chapter and teaches one send action with skipped slots', async () => {
  const { manualChapters: online } = await import('../web/help/content.mjs');
  const chapter = manualChapters.find(c => c.id === 'reader-transfer');
  assert.deepEqual(chapter, online.find(c => c.id === chapter.id));
  const labels = {
    ko: ['프리셋으로 보내기', '초안에 적용', '리더 전송 되돌리기'],
    en: ['Send to Preset', 'Apply to draft', 'Undo Reader transfer'],
    ja: ['プリセットに送る', '下書きに適用', 'リーダー転送を元に戻す'],
  };
  for (const [locale, [send, apply, undo]] of Object.entries(labels)) {
    const steps = chapter[locale][2];
    assert.equal(steps.filter(step => step.includes(send)).length, 1, locale);
    const preview = steps.find(step => step.includes(apply) && step.includes('Off'));
    assert.ok(preview && ['3', '4', '5'].every(number => preview.includes(number)), locale);
    assert.ok(steps.some(step => step.includes(undo)), locale);
  }
});
test('Integrated guide keeps the same chapters and step counts in all three languages', () => {
  assert.equal(manualChapters.length, 51);
  assert.equal(new Set(manualChapters.map(c => c.id)).size, manualChapters.length);
  assert.ok(manualChapters.some(c=>c.id==='tool-pixel-snap'));
  assert.equal(manualChapters.find(c => c.id === 'reader-transfer').en[2].length, 9);
  assert.ok(manualChapters.some(c => c.id === 'wildcards'));
  for (const chapter of manualChapters) for (const locale of ['ko', 'en', 'ja']) {
    const [title, introduction, steps, note] = chapter[locale];
    assert.ok(title && introduction && note);
    assert.ok(steps.length >= 3, chapter.id);
    assert.equal(steps.length, chapter.ko[2].length, chapter.id + ' ' + locale);
    assert.ok(steps.every(Boolean));
  }
});

test('All six new chapters match in both readers with complete localized instructions', async () => {
  const { manualChapters: online } = await import('../web/help/content.mjs');
  const ids = ['startup','ai-examples','ai-connect','ai-local','ai-team','ai-remote'];
  assert.deepEqual(manualChapters.slice(45).map(c => c.id), ids);
  assert.deepEqual(online.map(c => c.id), manualChapters.map(c => c.id));
  assert.deepEqual(online.slice(45), manualChapters.slice(45));
  const [setup, examples, connection, local, team, remote] = manualChapters.slice(45);
  const config = JSON.parse(local.config).mcpServers['chaessi-preset'];
  assert.ok(config.command.endsWith('node.exe'));
  assert.ok(config.args[0].endsWith('mcp\\server.mjs'));
  assert.deepEqual(config.args.slice(1), ['--actor','assistant-a']);
  for (const locale of ['ko','en','ja']) {
    for (const c of online) {
      assert.equal(c[locale][2].length,c.ko[2].length,c.id+' '+locale);
      assert.ok(c[locale][2].every(Boolean));
    }
    for (const c of online.slice(45)) {
      const text = JSON.stringify([c[locale],c.table?.[locale],c.request?.[locale],c.imageNote[locale]]);
      assert.doesNotMatch(text,/\uFFFD/);
      if (locale !== 'ko') assert.doesNotMatch(text,/[가-힣]/);
      if (locale !== 'ja') assert.doesNotMatch(text,/[ぁ-ヺ]/);
    }
    assert.ok(setup.links[locale][0][1].endsWith('Chaessi-Preset-v4.0.4-Windows-x64.zip'));
    assert.equal(examples[locale][2].length,10);
    assert.deepEqual(connection.table[locale].slice(1).map(row => [...row[2]][0]),['✅','✅','🟢','🟢','🟢','🟡','🟡','🟡']);
    assert.ok(team[locale][2].some(step=>step.includes('job_status') && step.includes('job_cancel')));
    for (const file of ['MCP.'+locale+'.md','MCP-Developer.'+locale+'.md','tools.json']) assert.ok(remote.request[locale].includes('/'+file));
  }
});
