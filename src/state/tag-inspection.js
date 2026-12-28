import { inspectCameraTags, promptSegments } from '../camera-input/model.js';

// Offsets are half-open UTF-16 ranges, identical to selectionStart/selectionEnd.
export function inspectTags(text) {
  const groups = new Map();
  const tags = promptSegments(text).map(({ start, end, text: raw }, index) => {
    const value = raw.trim();
    const first = start + raw.length - raw.trimStart().length;
    const key = value.toLowerCase().replaceAll('_', ' ').replace(/\s+/gu, ' ');
    if (value) {
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(index);
    }
    return { index, start, end, raw, value, value_start: first, value_end: first + value.length,
      leading: text.slice(start, first), trailing: text.slice(first + value.length, end) };
  });
  const duplicates = [...groups].filter(([, indices]) => indices.length > 1)
    .map(([value, indices]) => ({ value, indices }));
  return { text, tags, duplicates, camera_tags: inspectCameraTags(text), offset_unit: 'utf-16' };
}
