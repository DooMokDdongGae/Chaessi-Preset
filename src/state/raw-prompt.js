import { isV5Model, getPresetEffort, getModelProfile } from './model-profiles.js';

export function assertRawPrompt(preset) {
  if (!isV5Model(preset?.params?.model) || getPresetEffort(preset) !== 'high')
    throw new Error('Raw prompts require a V5 High model.');
  if (preset.prompt_parts?.characters?.length > getModelProfile(preset.params.model).maxCharacters)
    throw new Error('Character count exceeds model capacity.');
  if (preset.params.transparentBackground || preset.params.dataset === 'furry')
    throw new Error('Raw prompts cannot add transparent background or furry dataset tags.');
}
