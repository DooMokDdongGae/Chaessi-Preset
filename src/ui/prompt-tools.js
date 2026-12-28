import { runAction } from '../actions/ui.js';
import { getModelProfile } from '../state/model-profiles.js';
import { t } from './i18n.js';

// HTML textareas normalize CRLF to LF. Keep the original bytes when a field has not changed.
export function readLiteral(input, previous) {
  return typeof previous === 'string' && previous.replace(/\r\n?/g, '\n') === input.value ? previous : input.value;
}

export function bindPromptTools({ current, commit, withButton }) {
  const byId = id => document.getElementById(id);
  const dialog = byId('promptToolsDialog');
  const select = byId('promptToolTarget');
  const input = byId('promptToolText');
  const result = byId('promptToolResult');
  const add = byId('promptToolAdd');
  const entries = [];
  let source, selected, count, revision, changes = 0;
  function show() {
    selected = entries[select.selectedIndex];
    input.value = selected.value;
    result.replaceChildren();
    add.disabled = count >= getModelProfile(source.params.model).maxCharacters;
  }
  function pair(name, index, prompt, undesired) {
    for (const [field, value] of [['positive', prompt], ['undesired', undesired]]) {
      const label = name + ' · ' + t(field === 'positive' ? 'Positive' : 'Undesired');
      const option = new Option(label, String(entries.length));
      option.dataset.noI18n = '';
      select.add(option);
      entries.push({ field, index, value, original: value });
    }
  }
  byId('promptToolsButton').onclick = () => withButton(byId('promptToolsButton'), 'Loading', async () => {
    changes++;
    source = current();
    revision = (await runAction('workspace_get')).revision;
    const parts = source.prompt_parts;
    select.replaceChildren();
    entries.length = 0;
    pair(t('Base prompt'), undefined, parts.base, parts.undesired);
    parts.characters.forEach((card, i) => pair((i + 1) + ' · ' + card.name, i, card.prompt, card.undesired));
    count = parts.characters.length;
    show();
    dialog.showModal();
  });
  byId('closePromptTools').onclick = () => dialog.close();
  input.oninput = () => {
    changes++;
    selected.value = readLiteral(input, selected.original);
    result.replaceChildren();
  };
  select.onchange = show;
  add.onclick = () => {
    changes++;
    pair('Character ' + (count + 1), count++, '', '');
    select.selectedIndex = entries.length - 2;
    show();
    input.focus();
  };
  function line(text) {
    const row = document.createElement('div');
    row.textContent = text;
    result.append(row);
  }
  for (const id of ['inspectTags', 'previewWildcards']) {
    const button = byId(id);
    button.onclick = () => withButton(button, 'Loading', async () => {
      const entry = selected;
      const text = entry.value;
      const analysis = id === 'inspectTags' ? await runAction('inspect_tags', { text })
        : await runAction('wildcard_preview', { text });
      if (entry !== selected || text !== selected.value) return;
      result.replaceChildren();
      if (analysis.tags) {
        const duplicates = new Set(analysis.duplicates.flatMap(group => group.indices));
        const camera = new Map(analysis.camera_tags.map(tag => [tag.start, tag.axis]));
        for (const tag of analysis.tags) {
          line([tag.start + '–' + tag.end, JSON.stringify(tag.raw),
            duplicates.has(tag.index) && t('Duplicate tag'), camera.get(tag.start)].filter(Boolean).join(' · '));
        }
      } else {
        line(analysis.resolved);
        for (const choice of analysis.sequential_choices)
          line('__' + choice.key + '__ · #' + (choice.index + 1) + ' · ' + choice.value);
      }
    }, error => { result.textContent = error.message; });
  }
  const apply = byId('applyPromptBatch');
  apply.onclick = () => withButton(apply, 'Saving', async () => {
    const { base, undesired, characters } = source.prompt_parts;
    const commands = [{ op: 'workspace_edit', args: { base, undesired, characters, params: { model: source.params.model } } }];
    for (let i = characters.length; i < count; i++) commands.push({ op: 'character_edit', args: {} });
    for (const { field, index, original, value } of entries) {
      if (value !== original) commands.push({ op: 'prompt_edit', args: { field, index, text: value } });
    }
    if (commands.length > 1) {
      const before = JSON.stringify(source);
      const pending = changes;
      const response = await runAction('workspace_batch', { expected_revision: revision, commands });
      if (!dialog.open || pending !== changes || before !== JSON.stringify(current())) throw new Error('Draft changed. Reopen the editor.');
      commit(response.preset.prompt_parts);
    }
    dialog.close();
  }, error => { result.textContent = error.message; });
}
