import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';
import { createEngine } from '../src/automation/engine.js';
import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createReferenceLibrary } from '../src/services/reference-library.js';
import { deleteReferences, listReferences, readReference, renameReference, saveReference } from '../src/ui/reference-library-client.js';

const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a52AAAAAASUVORK5CYII=', 'base64');
function precise(slot = 0) {
  return {
    kind: 'precise', type: 'character&style', strength: 2.25, fidelity: 0.55, preferSameOutfit: true, enabled: false,
    original: { slot, mimeType: 'image/png', name: '합성.png' },
  };
}
async function fixture(t) {
  const rootDir = await mkdtemp(path.join(tmpdir(), 'chaessi-ref-test-'));
  const connections = [];
  function connect() {
    const store = createReferenceLibrary({ rootDir });
    connections.push(store);
    return store;
  }
  const library = connect();
  t.after(async () => {
    for (const store of connections) store.close();
    await rm(rootDir, { recursive: true, force: true });
  });
  return { library, rootDir, connect, connections };
}
function saveSingle(library, opts = {}) {
  const upload = library.begin();
  library.addPart(upload, 0, pixel);
  return library.save({ upload, name: 'one', scope: 'single', snapshot: { cards: [precise()] }, ...opts });
}

test('read-only listing and ordered Precise options, sources and thumbnails after restart', async t => {
  const { library, rootDir } = await fixture(t);
  assert.deepEqual(library.list(), []);
  assert.deepEqual(await readdir(rootDir), []);
  const upload = library.begin();
  for (let i=0; i<3; i++) library.addPart(upload, i, pixel);
  const card = { ...precise(1), enabled:true, type:'style', fileName:'example.png',
    thumbnail:{slot:2,mimeType:'image/png',name:'preview.png'} };
  const saved = library.save({ upload, name:'비교', scope:'set', snapshot:{ cards:[card,precise()] } });
  assert.equal(saved.count, 2);
  assert.equal(saved.scope, 'set');
  assert.equal('snapshot' in library.list()[0], false);
  library.close();
  assert.deepEqual(library.get(saved.id).snapshot, {
    cards: [card, { ...precise(), fileName: '합성.png', thumbnail: null }],
  });
  for (let index=0; index<3; index++) assert.deepEqual(Buffer.from(library.asset(saved.id, 1, index)), pixel);
});

test('mixed libraries preserve unknown entries, bytes and versions without exposing or overwriting them', async t => {
  const { library, rootDir, connections } = await fixture(t);
  const supported = saveSingle(library), unknown = saveSingle(library);
  const file = path.join(rootDir, 'data', 'reference-library', 'library.sqlite');
  const db = new DatabaseSync(file);
  connections.push(db);
  const snapshot = JSON.stringify({cards:[{...precise(),kind:'unsupported'}]});
  db.prepare('UPDATE entries SET snapshot=? WHERE id=?').run(snapshot,unknown.id);
  assert.deepEqual(library.list().map(row=>row.id),[supported.id]);
  for (const action of [
    () => library.get(unknown.id), () => library.asset(unknown.id,1,0),
    () => library.remove([supported,unknown]), () => library.rename(unknown.id,1,'new'),
    () => saveSingle(library,{id:unknown.id,version:1})
  ]) assert.throws(action, e => e.statusCode === 404);
  assert.equal(library.rename(supported.id,1,'updated').version,2);
  const row = db.prepare('SELECT snapshot,version,bytes FROM entries JOIN assets ON id=entry WHERE id=?').get(unknown.id);
  assert.equal(row.snapshot, snapshot);
  assert.equal(row.version, 1);
  assert.deepEqual(Buffer.from(row.bytes),pixel);
});

test('planning counts the expanded cards of a set and leaves the input and live workspace intact', async t => {
  const { library } = await fixture(t);
  const single = saveSingle(library), upload = library.begin();
  const cards = Array.from({length:16}, (_,slot) => {
    library.addPart(upload,slot,pixel);
    return {...precise(slot), enabled:true};
  });
  const set = library.save({ upload, name:'limit', scope:'set', snapshot:{ cards } });
  const pick = ({id,version}) => ({id,version});
  const engine = createEngine({ referenceLibrary:library });
  const args = {items:[pick(set)]};
  const before = await engine.ui('image_status');
  const plan = await engine.ui('plan_references',args);
  assert.equal(plan.reference_fee,80);
  assert.deepEqual(args,{items:[pick(set)]});
  await assert.rejects(engine.ui('plan_references',{items:[pick(set),pick(single)]}),/Too many reference/);
  assert.deepEqual(await engine.ui('image_status'),before);
});

test('independent copies, rename and updates are revision-checked across store connections; batch deletion rolls back as a unit', async t => {
  const { library, rootDir, connect } = await fixture(t);
  const hist = path.join(rootDir, 'data', 'generations', 'fixture');
  await mkdir(hist, { recursive: true });
  await writeFile(path.join(hist, 'image.png'), pixel);
  const one = saveSingle(library);
  const two = saveSingle(library, { name: 'copy' });
  const otherConnection = connect();
  const renamed = otherConnection.rename(one.id, one.version, 'renamed');
  assert.equal(renamed.version, 2);
  assert.throws(() => library.remove([two, one]), e => e.statusCode === 409);
  assert.equal(library.list().length, 2);
  assert.throws(() => library.asset(one.id, one.version, 0), e => e.statusCode === 409);
  assert.deepEqual(Buffer.from(library.asset(one.id, renamed.version, 0)), pixel);
  assert.throws(() => saveSingle(library, { id: one.id, version: one.version }), e => e.statusCode === 409);
  assert.equal(otherConnection.get(one.id).name, 'renamed');
  const updated = saveSingle(library, { id: one.id, version: renamed.version, name: 'new settings' });
  assert.equal(updated.version, 3);
  assert.equal(library.remove([updated]), 1);
  assert.deepEqual(Buffer.from(library.asset(two.id, two.version, 0)), pixel);
  assert.deepEqual(await readFile(path.join(hist, 'image.png')), pixel);
  await rm(hist, { recursive: true });
  assert.deepEqual(Buffer.from(library.asset(two.id, two.version, 0)), pixel);
  const third = saveSingle(library);
  assert.equal(library.remove([two, third]), 2);
  assert.deepEqual(library.list(), []);
});

test('partial or invalid save, aborted upload and unsupported card kinds cannot change a prior entry', async t => {
  const { library } = await fixture(t);
  const first = saveSingle(library);
  const upload = library.begin();
  library.addPart(upload, 0, Buffer.from('not an image'));
  const operation = { upload, name: 'replacement', scope: 'single', id: first.id, version: first.version, snapshot: { cards: [precise()] } };
  assert.throws(() => library.save(operation), /PNG, JPEG or WebP/);
  assert.equal(library.get(first.id).version, 1);
  library.abort(upload);
  assert.throws(() => library.save(operation), /expired/);
  const second = library.begin();
  library.addPart(second, 0, pixel);
  for (const card of [{...precise(),kind:'unsupported'},{...precise(),fidelity:-1}]) {
    assert.throws(() => library.save({ upload:second,name:'invalid',scope:'single',snapshot:{cards:[card]} }));
  }
  assert.equal(library.list().length, 1);
  library.abort(second);
});

test('deleting a large saved asset reclaims its database pages on disk', async t => {
  const { rootDir, library } = await fixture(t);
  const upload = library.begin();
  library.addPart(upload, 0, Buffer.concat([pixel,Buffer.alloc(1024 * 1024, 42)]));
  const entry = library.save({ upload, scope:'single', name:'large', snapshot:{ cards:[precise()] } });
  const file = path.join(rootDir, 'data', 'reference-library', 'library.sqlite');
  const before = (await stat(file)).size;
  library.remove([entry]);
  assert.ok(before - (await stat(file)).size >= 1024 * 1024);
});

test('isolated UI and read-only STDIO SDK plan the same saved combinations without editing or network access', async t => {
  const rootDir = await mkdtemp(path.join(tmpdir(), 'chaessi-ref-http-'));
  const server = fork(new URL('../server.mjs', import.meta.url), [], {
    execArgv: ['--import', 'data:text/javascript,globalThis.fetch=()=>{throw new Error("External request in library test")}'],
    stdio: ['ignore', 'ignore', 'ignore', 'ipc'], windowsHide: true,
    env: { SystemRoot: process.env.SystemRoot || '', PORT: '0', CHAESSI_ELECTRON_SERVER: '1',
      CHAESSI_PRIVATE_TEST_PROFILE: rootDir, CHAESSI_USER_DATA_DIR: rootDir },
  });
  const stopped = once(server, 'exit');
  t.after(async () => {
    if (server.connected) server.disconnect();
    await stopped;
    await rm(rootDir, { recursive: true, force: true });
  });
  const [ready] = await Promise.race([
    once(server, 'message', { signal: AbortSignal.timeout(15_000) }),
    stopped.then(() => { throw new Error('Fixture server closed before ready.'); }),
  ]);
  assert.equal(ready.channel, 'server-ready');
  const origin = `http://127.0.0.1:${ready.port}`;
  const realFetch = globalThis.fetch;
  t.mock.method(globalThis, 'fetch', (url, init) => realFetch(origin + url, init));
  assert.equal((await realFetch(origin + '/api/reference-library')).status, 403);
  assert.equal((await realFetch(origin + '/api/reference-library', { headers: {
    'X-Chaessi-Reference-Library': '1', Origin: 'https://example.invalid',
  } })).status, 403);
  const original = new File([pixel], 'pixel.png', { type: 'image/png' });
  const first = await saveReference({ name:'saved', scope:'set',
    snapshot:{ cards:[{ ...precise(),original,type:'outfit',enabled:true }, { ...precise(), original }] } });
  const snapshot = await readReference(first);
  assert.deepEqual(snapshot.cards.map(c => c.type), ['outfit', 'character&style']);
  assert.equal(snapshot.cards[1].fidelity,0.55);
  assert.deepEqual(Buffer.from(await snapshot.cards[1].original.arrayBuffer()), pixel);
  assert.deepEqual([snapshot.cards[1].original.name, snapshot.cards[1].original.type], ['pixel.png', 'image/png']);
  const single = await saveReference({ name:'one', scope:'single', snapshot:{cards:[{
    ...precise(), original, enabled:true, strength:0.25, fidelity:0.7,
  }]} });
  const pick = ({ id,version }) => ({ id,version });
  const args = {items:[pick(single),pick(first)]};
  const ui = async args => {
    const response = await realFetch(origin+'/api/actions',{
      method:'POST',headers:{ origin,'sec-fetch-site':'same-origin','content-type':'application/json','x-chaessi-action':'1' },
      body:JSON.stringify({name:'plan_references',args}),
    });
    const body = await response.json();
    assert.equal(response.status,200,JSON.stringify(body.error));
    return body.result;
  };
  const client = new Client({name:'reference-plan-test',version:'1'});
  try {
    await client.connect(new StdioClientTransport({
      command:process.execPath, args:[fileURLToPath(new URL('../mcp/server.mjs',import.meta.url)), '--actor','ref-qa','--read-only'],
      env:{ CHAESSI_PRIVATE_TEST_PROFILE:rootDir, USERPROFILE:rootDir, APPDATA:rootDir, LOCALAPPDATA:rootDir, TEMP:rootDir, TMP:rootDir },
    }));
    const {tools} = await client.listTools();
    assert.ok(tools.some(tool => tool.name === 'plan_references' && tool.annotations.readOnlyHint));
    assert.ok(!tools.some(tool => tool.name === 'reference_use'));
    const call = async (name,args={}) => {
      const reply = await client.callTool({name,arguments:args});
      assert.ok(!reply.isError,reply.content[0]?.text);
      return reply.structuredContent;
    };
    const before = await call('image_status');
    const editor = await call('workspace_get');
    const plan = await call('plan_references',args);
    assert.deepEqual(plan,await ui(args));
    assert.deepEqual([plan.active,plan.held,plan.disabled,plan.reference_fee,plan.actual_anlas],[2,0,1,10,0]);
    assert.deepEqual(plan.cards.map(c=>[c.id,c.index,c.fidelity]),[[single.id,0,0.7],[first.id,0,0.55],[first.id,1,0.55]]);
    assert.equal(plan.cost.base_anlas,(await call('generation_cost')).anlas);
    assert.equal(plan.cost.anlas,plan.cost.base_anlas+10);
    assert.equal(plan.cost.kind,'conditional');
    assert.ok(!JSON.stringify(plan).includes('pixel.png'));
    for (const options of [
      {mode:'image-to-image',strength:0.35}, {mode:'inpaint'}, {effort:'medium'},
      {model:'nai-diffusion-5-curated',mode:'image-to-image',opus_available:true},
      {width:1536,height:1024,steps:35,opus_available:true},
    ]) {
      const input = {...args,...options};
      const result = await call('plan_references',input);
      assert.deepEqual(result,await ui(input));
      const active = options.model || options.width ? 2 : 0;
      assert.deepEqual([result.active,result.held,result.disabled,result.reference_fee],[active,2-active,1,active*5]);
      if (options.effort) assert.equal(result.conditions.steps,14);
      if (options.model) assert.equal(result.cost.anlas,10);
      if (options.width) assert.ok(result.cost.anlas>10);
    }
    for (const patch of [
      {items:[]},{items:[pick(first),pick(first)]},{items:[{...pick(first),version:2}]},
      {model:'invalid'},{model:'nai-diffusion-5-curated',mode:'inpaint'},{model:'nai-diffusion-5-curated',effort:'medium'},
      {effort:'medium',steps:23},{width:63},{width:4096,height:4096},{strength:1},{extra:1},
    ]) await assert.rejects(call('plan_references',{...args,...patch}));
    assert.deepEqual(await call('image_status'),before);
    assert.deepEqual(await call('workspace_get'),editor);
    assert.equal((await listReferences()).length,2);
  } finally { await client.close(); }
  await deleteReferences([single]);
  const renamed = await renameReference(first, 'changed');
  await assert.rejects(() => readReference(first), /changed/);
  await deleteReferences([renamed]);
  assert.deepEqual(await listReferences(), []);
});
