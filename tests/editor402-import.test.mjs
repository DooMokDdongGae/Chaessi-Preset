import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRawJsonImport } from '../src/importers/raw-json-import.js';
import { applyImportToPreset } from '../src/importers/import-to-preset.js';
import { NOVELAI_V5_CURATED_MODEL as curated, NOVELAI_V5_FULL_MODEL as full } from '../src/state/model-profiles.js';

test('Explicit V5 Curated JSON survives the shared import and model application', () => {
  const result = parseRawJsonImport({ input: 'fur dataset, green', action: 'generate', model: curated, parameters: {} });
  const applied = applyImportToPreset(null, result, { applyParams: true });
  assert.equal(result.parsed.params.model, curated);
  assert.equal(applied.preset.params.model, curated);
  assert.equal(applied.preset.params.effort, 'high');
  assert.equal(applied.preset.params.dataset, 'furry');
  assert.equal(parseRawJsonImport({ model: full + '-medium' }).parsed.params.effort, 'medium');
  assert.equal(parseRawJsonImport({ model: 'NovelAI Diffusion V5' }).parsed.params.model, full);
});
