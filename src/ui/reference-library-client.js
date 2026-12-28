const base = '/api/reference-library';
const header = { 'X-Chaessi-Reference-Library': '1' };

async function localRequest(route, method = 'GET', data, binary = false) {
  const options = { method, headers: { ...header } };
  if (data !== undefined) {
    const isBlob = data instanceof Blob;
    options.headers['Content-Type'] = isBlob ? 'application/octet-stream' : 'application/json';
    options.body = isBlob ? data : JSON.stringify(data);
  }
  const response = await fetch(base + route, options);
  if (response.ok && binary) return response.arrayBuffer();
  const body = await response.json();
  if (!response.ok || !body.ok) throw new Error(body.error?.message || `HTTP ${response.status}`);
  return body;
}

export const listReferences = async () => (await localRequest('')).items;
export const renameReference = async (item, name) => (await localRequest(`/entries/${item.id}/rename`, 'POST', { version: item.version, name })).item;
export const deleteReferences = async items => localRequest('/delete', 'POST', { items: items.map(({ id, version }) => ({ id, version })) });

export async function saveReference({ item, name, scope, snapshot }, request = localRequest) {
  const { upload } = await request('/uploads', 'POST');
  let slot = 0;
  async function uploadPart(blob) {
    const current = slot++;
    await request(`/uploads/${upload}/${current}`, 'POST', blob);
    return current;
  }
  async function image(file) {
    if (!file) return null;
    if (!(file instanceof Blob)) throw new Error('The original reference file is unavailable.');
    return { name: file.name || 'reference', mimeType: file.type, slot: await uploadPart(file) };
  }
  try {
    const cards = [];
    for (const raw of snapshot.cards) {
      const card = {
        kind: raw.kind, type: raw.type, enabled: raw.enabled, strength: raw.strength,
        fidelity: raw.fidelity, preferSameOutfit: raw.preferSameOutfit,
        fileName: raw.fileName, original: await image(raw.original), thumbnail: await image(raw.thumbnail),
      };
      cards.push(card);
    }
    const result = await request('/entries', 'POST', {
      upload, name, scope, id: item?.id, version: item?.version, snapshot: { cards },
    });
    return result.item;
  } catch (error) {
    await request(`/uploads/${upload}`, 'DELETE').catch(() => {});
    throw error;
  }
}

export async function readReference(item, request = localRequest) {
  const { item: saved } = await request(`/entries/${item.id}`);
  if (saved.version !== item.version) throw new Error('The saved reference changed. Refresh the list before continuing.');
  const readPart = slot => request(`/entries/${item.id}/assets/${slot}?version=${saved.version}`, 'GET', undefined, true);
  async function file(descriptor) {
    if (!descriptor) return null;
    return new File([await readPart(descriptor.slot)], descriptor.name, { type: descriptor.mimeType });
  }
  const cards = [];
  for (const source of saved.snapshot.cards) {
    const card = { ...source, original: await file(source.original), thumbnail: await file(source.thumbnail) };
    cards.push(card);
  }
  return { cards };
}
