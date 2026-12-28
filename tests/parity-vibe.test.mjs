import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fork } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { link, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import test from 'node:test';
import sharp from 'sharp';
import { createEngine } from '../src/automation/engine.js';
import { saveMedia } from '../src/automation/media-workspace.js';
import { createApprovals } from '../src/services/ai-approval.js';
import { createReferenceLibrary } from '../src/services/reference-library.js';
import { handleReferenceLibraryRoute } from '../src/services/reference-library-route.js';
import { NOVELAI_V5_FULL_MODEL } from '../src/state/model-profiles.js';
import { operations } from '../src/studio/vibe.studio.js';

const op = Object.fromEntries(operations.map(entry => [entry.name, entry]));
const sha = input => createHash('sha256').update(input).digest('hex');
const ref = ({id, version}) => ({id, version});
const pixel = (format = 'png', background = 'blue') =>
  sharp({create:{width:3, height:2, channels:3, background}}).toFormat(format).toBuffer();

async function fixture(t) {
  const rootDir = await mkdtemp(path.join(tmpdir(), 'studio-v5-'));
  const actor = 'fixture';
  const library = createReferenceLibrary({rootDir});
  t.after(async () => {
    library.close();
    await rm(rootDir, {recursive:true, force:true});
  });
  const approvals = [];
  // Exercise the current image handlers and the app's real library routes in process.
  const context = {
    referenceLibrary:library, rootDir,
    async render(tool, args) {
      assert.equal(tool, 'image');
      assert.equal(args.op, 'reference');
      return {fileName:args.fileName, width:3, height:2, originalWidth:3, originalHeight:2, base64:args.data};
    },
    async api(method, route, body) {
      const url = new URL(route, 'http://127.0.0.1');
      assert.ok(url.pathname.startsWith('/api/reference-library'));
      const req = Object.assign(Readable.from(Buffer.isBuffer(body) ? [body] : []), {
        method, headers:{host:url.host, 'x-chaessi-reference-library':'1', 'content-type':'application/octet-stream'},
      });
      let result;
      await handleReferenceLibraryRoute({
        library, req, url, readJsonBody:async () => body,
        sendJson:(_res, _status, data) => { result = data; },
        res:{setHeader(){}, writeHead(){}, end(bytes){ result = bytes; }},
      });
      return result;
    },
  };
  const {approve} = createApprovals({
    api:context.api, decide:async request => { approvals.push(request); return true; },
  });
  const engine = createEngine({...context, approve});
  const call = (name, args = {}) => engine(actor, name, args);
  const ctx = {...context, actor, call, digest:value => sha(JSON.stringify(value))};
  const mutate = async (name, args) => {
    const action = op[name];
    return action.execute(args, ctx, await action.review(args, ctx));
  };
  const bytes = await pixel();
  const {name:asset} = await saveMedia(ctx, bytes);
  const card = {asset, type:'character', strength:1.75, preferSameOutfit:true};
  const save = {name:'별', scope:'single', cards:[card]};
  const db = path.join(rootDir, 'data', 'reference-library', 'library.sqlite');
  const file = name => path.join(rootDir, 'media-' + sha(actor), name);
  return {ctx, library, call, engine, approvals, mutate, save, card, bytes, file, db};
}

test('40–42, 77: pure review, ordered options, paged snapshots and offline estimates', async t => {
  const {ctx, call, approvals, mutate, save, card, db} = await fixture(t);
  const before = await call('image_status');
  const review = await op.save_reference.review(save, ctx);
  assert.deepEqual(await op.save_reference.review(save, ctx), review);
  assert.equal(review.previous, null);
  assert.equal(review.inputs[0].fidelity, 1);
  assert.equal(review.inputs[0].enabled, true);
  assert.equal((await op.list_references.run({}, ctx)).total, 0);
  assert.equal((await readdir(ctx.rootDir)).some(name => name === 'data'), false);
  assert.equal(approvals.length, 0);
  const single = await mutate('save_reference', save);
  const jpg = await saveMedia(ctx, await pixel('jpeg'));
  const webp = await saveMedia(ctx, await pixel('webp'));
  const cards = [card, {asset:jpg.name, type:'style', strength:0, enabled:false},
    {asset:webp.name, type:'character&style', strength:-0.25, fidelity:0.3},
    {asset:card.asset, type:'outfit', strength:0.5}];
  const set = await mutate('save_reference', {cards, name:' 조합 ', scope:'set'});
  assert.equal(set.name, '조합');
  const original = await readFile(db);
  const updated = (await stat(db)).mtimeMs;
  const full = await op.list_references.run({}, ctx);
  const page = await op.list_references.run({offset:1, limit:1}, ctx);
  assert.deepEqual(page, {total:2, offset:1, items:full.items.slice(1), snapshot:sha(JSON.stringify(full.items))});
  const details = await op.get_reference.run({id:set.id}, ctx);
  assert.deepEqual(details.cards.map(c => c.type), cards.map(c => c.type));
  assert.deepEqual(details.cards.map(c => c.preferSameOutfit), [true,false,true,false]);
  assert.deepEqual(details.cards.map(c => c.strength), [1.75,0,-0.25,0.5]);
  assert.equal(details.cards[2].fidelity, 0.3);
  assert.ok(details.cards.every(c => c.kind === 'precise' && c.has_original && !c.has_thumbnail));
  const plan = {model:NOVELAI_V5_FULL_MODEL, mode:'text-to-image', effort:'high', ...ref(set)};
  assert.deepEqual(await op.plan_references.run(plan, ctx), {
    active:3, held:0, precise_available:true, within_reference_limit:true, extra_anlas_estimate:15, generation_enabled:false,
  });
  for (const args of [{effort:'medium'}, {mode:'image-to-image'}, {mode:'inpaint'}]) {
    const result = await op.plan_references.run({...plan, ...args}, ctx);
    assert.equal(result.held, 3);
    assert.equal(result.extra_anlas_estimate, 0);
  }
  await assert.rejects(op.plan_references.run({...plan, model:'unsupported'}, ctx), {type:'unsupported_model'});
  await assert.rejects(op.plan_references.run({...plan, version:2}, ctx), {type:'reference_changed'});
  await op.rename_reference.review({...ref(single), name:'new'}, ctx);
  await op.delete_references.review({items:[ref(single), ref(set)]}, ctx);
  await op.replace_reference.review({...save, ...ref(single)}, ctx);
  assert.equal(approvals.length, 0);
  assert.equal((await stat(db)).mtimeMs, updated);
  assert.deepEqual(await readFile(db), original);
  assert.deepEqual(await call('image_status'), before);
});

test('43, 44, 78: stale revisions, scope, same-id replacement and atomic delete', async t => {
  const {ctx, mutate, save, card, library} = await fixture(t);
  const first = await mutate('save_reference', save);
  const second = await mutate('save_reference', save);
  const original = ref(first);
  const chosen = {items:[original, ref(second)]};
  const deletion = await op.delete_references.review(chosen, ctx);
  assert.equal(deletion.irreversible, true);
  await assert.rejects(op.delete_references.review({items:[original, original]}, ctx));
  await assert.rejects(op.replace_reference.review({...save, ...original, scope:'set'}, ctx));
  const renamed = await mutate('rename_reference', {...ref(second), name:' 변경 '});
  assert.equal(renamed.name, '변경');
  assert.equal(renamed.version, 2);
  await assert.rejects(op.delete_references.execute(chosen, ctx, deletion));
  assert.equal(library.list().length, 2);
  await assert.rejects(op.replace_reference.review({...save, ...ref(second)}, ctx), {type:'reference_changed'});
  const args = {...save, ...ref(renamed), cards:[{...card, fidelity:0, preferSameOutfit:false}]};
  const review = await op.replace_reference.review(args, ctx);
  assert.equal(review.previous.cards[0].fidelity, 1);
  const replaced = await op.replace_reference.execute(args, ctx, review);
  assert.deepEqual(ref(replaced), {id:renamed.id, version:3});
  assert.equal(library.get(replaced.id).snapshot.cards[0].fidelity, 0);
  await assert.rejects(op.replace_reference.execute(args, ctx, review));
  assert.deepEqual(await mutate('delete_references', {items:[original, ref(replaced)]}), {deleted:2});
  assert.deepEqual(library.list(), []);
});

test('45: approved original and thumbnail export by index preserves exact bytes', async t => {
  const {ctx, library, bytes, file, call, mutate} = await fixture(t);
  const upload = library.begin();
  const thumb = await pixel('webp');
  const jpeg = await pixel('jpeg');
  const part = (slot, mimeType, data) => {
    library.addPart(upload, slot, data);
    return {slot, mimeType, name:'card.' + mimeType.slice(6)};
  };
  const base = {kind:'precise', type:'style', enabled:true, strength:1};
  const cards = [
    {...base, original:part(0,'image/jpeg',jpeg)},
    {...base, original:part(1,'image/png',bytes), thumbnail:part(2,'image/webp',thumb)},
  ];
  const item = library.save({upload, scope:'set', name:'pair', snapshot:{cards}});
  const args = {...ref(item), index:1};
  const before = await call('list_workspace_images');
  const review = await op.export_reference.review(args, ctx);
  assert.equal(review.role, 'original');
  assert.equal(review.sha256, sha(bytes));
  assert.deepEqual(await call('list_workspace_images'), before);
  await assert.rejects(op.export_reference.review({...args, role:'thumbnail', index:0}, ctx), {type:'reference_asset_missing'});
  await assert.rejects(op.export_reference.review({...args, index:2}, ctx));
  await assert.rejects(op.export_reference.execute({...args, role:'thumbnail'}, ctx, review));
  for (const [override, expected] of [[{},bytes],[{role:'thumbnail'},thumb],[{index:0},jpeg]]) {
    const exported = await mutate('export_reference', {...args, ...override});
    assert.equal(exported.size, expected.length);
    assert.equal(exported.sha256, sha(expected));
    assert.deepEqual(await readFile(file(exported.asset)), expected);
  }
});

test('42, 77: 64 stored cards, 16 active limit and current workspace safeguards', async t => {
  const {ctx, mutate, call, save, card} = await fixture(t);
  const set = {name:'large', scope:'set', cards:Array(64).fill(card)};
  await assert.rejects(op.save_reference.review({...set, cards:[...set.cards, card]}, ctx));
  await assert.rejects(op.save_reference.review({...save, cards:[card, card]}, ctx));
  const saved = await mutate('save_reference', set);
  assert.equal(saved.count, 64);
  const item = ref(saved);
  const result = await op.plan_references.run({
    ...item, model:NOVELAI_V5_FULL_MODEL, mode:'text-to-image', effort:'high',
  }, ctx);
  assert.equal(result.active, 64);
  assert.equal(result.within_reference_limit, false);
  assert.equal(result.extra_anlas_estimate, 320);
  assert.equal((await op.export_reference.review({...item, index:63}, ctx)).role, 'original');
  const initial = await call('image_status');
  assert.equal((await call('reference_list', {id:saved.id})).item.count, 64);
  await assert.rejects(call('reference_use', item), /Too many reference cards/);
  await assert.rejects(call('plan_references', {items:[item]}), /Too many reference cards/);
  const regular = await mutate('save_reference', {...set, cards:set.cards.slice(0,16)});
  assert.equal((await call('plan_references', {items:[ref(regular)]})).reference_fee, 80);
  assert.deepEqual(await call('image_status'), initial);
});

test('40, 77: read-only DB never bootstraps or writes and rejects links', async t => {
  const {ctx, mutate, save, db, library} = await fixture(t);
  const reader = createReferenceLibrary({rootDir:ctx.rootDir, readOnly:true});
  t.after(() => reader.close());
  assert.deepEqual(reader.list(), []);
  assert.throws(() => reader.begin(), {type:'read_only'});
  const item = await mutate('save_reference', save);
  library.close();
  const old = await readFile(db);
  assert.equal(reader.get(item.id).version, 1);
  assert.ok(reader.asset(item.id, 1, 0).length);
  for (const fn of [() => reader.begin(), () => reader.addPart('x',0,old), () => reader.save({}),
    () => reader.rename(item.id,1,'x'), () => reader.remove([item])]) assert.throws(fn, {type:'read_only'});
  reader.close();
  assert.deepEqual(await readFile(db), old);
  await link(db, db + '-alias');
  await assert.rejects(op.list_references.run({}, ctx), {type:'unsafe_media_path'});
});

test('77, 78: actor isolation, asset validation, recheck and rollback', async t => {
  const {ctx, card, save, mutate, library, file} = await fixture(t);
  for (const asset of ['../x.png', 'con.png', 'LPT0.jpeg', 'other.jpg']) {
    await assert.rejects(op.save_reference.review({...save, cards:[{...card, asset}]}, ctx));
  }
  await assert.rejects(op.save_reference.review(save, {...ctx, actor:'other'}));
  await assert.rejects(op.save_reference.review({...save, name:'  '}, ctx));
  await assert.rejects(op.save_reference.review({...save, cards:[{...card, type:'outfit'}]}, ctx));
  const reviewed = await op.save_reference.review(save, ctx);
  const single = await mutate('save_reference', save);
  const replace = {...save, ...ref(single)};
  const old = await op.replace_reference.review(replace, ctx);
  await writeFile(file(card.asset), await pixel('png', 'red'));
  await assert.rejects(op.save_reference.execute(save, ctx, reviewed), {type:'reference_changed'});
  await assert.rejects(op.replace_reference.execute(replace, ctx, old), {type:'reference_changed'});
  assert.equal(library.list().length, 1);
  assert.equal(library.get(single.id).version, 1);
  await writeFile(file(card.asset), Buffer.from('broken image'));
  await assert.rejects(op.save_reference.review(save, ctx));
});

test('current reference handlers and Studio share settings, versions and images', async t => {
  const {call, bytes, ctx, mutate, save} = await fixture(t);
  const {id:card_id} = await call('reference_add', {data:bytes.toString('base64'), fileName:'new.png', strength:0.25});
  const {item:first} = await call('reference_save', {card_id, name:'current'});
  await call('reference_edit', {id:card_id, fidelity:0.4, type:'style'});
  const {item:second} = await call('reference_replace', {...ref(first), card_id, name:'replaced'});
  assert.equal(second.version, 2);
  const current = await op.get_reference.run({id:first.id}, ctx);
  assert.equal(current.cards[0].type, 'style');
  assert.equal(current.cards[0].fidelity, 0.4);
  const before = await call('image_status');
  const studio = await mutate('replace_reference', {...ref(second), ...save});
  assert.deepEqual(await call('image_status'), before);
  assert.equal((await call('reference_asset', {...ref(studio), slot:0})).sha256, sha(bytes));
  await call('reference_remove', {all:true});
  assert.equal((await call('reference_use', ref(studio))).count, 1);
  assert.equal((await call('image_status')).cards[0].strength, 1.75);
  const {item:renamed} = await call('reference_rename', {...ref(studio), name:'current'});
  assert.equal(renamed.version, 4);
  assert.equal((await call('reference_delete', {items:[ref(renamed)]})).removed, 1);
  assert.equal((await op.list_references.run({}, ctx)).total, 0);
});

test('Studio registry: all 13 calls, one local approval per execution, no replay or cross-session use', async t => {
  const {call, engine, approvals, ctx, save, file, card, bytes} = await fixture(t);
  const before = await call('image_status');
  const token = ({request_id, review_sha256}) => ({request_id, review_sha256});
  async function commit(name, args) {
    const count = approvals.length;
    const review = await call('review_' + name, args);
    assert.equal(review.executable, true);
    assert.equal(review.local_approval_required, true);
    assert.equal(approvals.length, count);
    const execute = 'execute_' + name;
    const request = token(review);
    await assert.rejects(engine(ctx.actor, execute, request, {instance:'other', effects:['write','delete','read']}));
    await assert.rejects(call(execute, {...request, review_sha256:'0'.repeat(64)}));
    const answer = await call(execute, request);
    assert.equal(answer.committed, true);
    assert.deepEqual(token(answer), request);
    assert.match(answer.result_sha256, /^[a-f0-9]{64}$/);
    await assert.rejects(call(execute, request), {type:'already_consumed'});
    assert.equal(approvals.length, count + 1);
    return answer.result;
  }

  for (const bad of [{...save, extra:true}, {...save, scope:'missing'}, {...save, cards:[]},
    {...save, cards:[{...card, fidelity:2}]}, {...save, cards:[{...card, enabled:1}]}]) {
    await assert.rejects(call('review_save_reference', bad), {type:'invalid_arguments'});
  }
  for (const args of [{limit:101}, {offset:-1}, {offset:1000001}]) {
    await assert.rejects(call('list_references', args), {type:'invalid_arguments'});
  }
  const dry = await engine(ctx.actor, 'review_save_reference', save, {effects:['read']});
  assert.equal(dry.executable, false);
  assert.equal(dry.request_id, undefined);
  await assert.rejects(engine(ctx.actor, 'review_save_reference', save, {tools:['review_save_reference','workspace_read']}));
  const first = await commit('save_reference', save);
  assert.equal((await call('list_references')).result.total, 1);
  assert.equal((await call('get_reference', {id:first.id})).result.cards[0].strength, 1.75);
  const plan = {model:NOVELAI_V5_FULL_MODEL, effort:'high', mode:'text-to-image', ...ref(first)};
  assert.equal((await call('studio_plan_references', plan)).result.extra_anlas_estimate, 5);
  assert.equal((await call('plan_references', {items:[ref(first)]})).reference_fee, 5);
  const second = await commit('rename_reference', {...ref(first), name:'named'});
  const third = await commit('replace_reference', {...ref(second), ...save});
  assert.equal(third.version, 3);
  const output = await commit('export_reference', {...ref(third), index:0});
  assert.deepEqual(await readFile(file(output.asset)), bytes);
  assert.deepEqual(await commit('delete_references', {items:[ref(third)]}), {deleted:1});
  const pending = await call('review_save_reference', save);
  await writeFile(file(card.asset), await pixel('png', 'red'));
  await assert.rejects(call('execute_save_reference', token(pending)), {type:'review_changed'});
  assert.equal(approvals.length, 5);
  assert.equal((await call('list_references')).result.total, 0);
  assert.deepEqual(await call('image_status'), before);
});

test('Studio STDIO SDK: image grants, local approval and original asset round trip', {timeout:120000}, async t => {
  const rootDir = await mkdtemp(path.join(tmpdir(), 'studio-ref-sdk-'));
  const env = {SystemRoot:process.env.SystemRoot || '', USERPROFILE:rootDir, HOME:rootDir,
    APPDATA:rootDir, LOCALAPPDATA:rootDir, TMP:rootDir, TEMP:rootDir,
    CHAESSI_PRIVATE_TEST_PROFILE:rootDir, CHAESSI_USER_DATA_DIR:rootDir};
  const actor = 'ref-sdk';
  const bytes = await pixel();
  const {name:asset} = await saveMedia({rootDir, actor}, bytes);
  const server = fork(new URL('../server.mjs', import.meta.url), [], {
    windowsHide:true, stdio:['ignore','ignore','ignore','ipc'],
    execArgv:['--import','data:text/javascript,globalThis.fetch=()=>{throw new Error("External fetch blocked")}'],
    env:{...env, PORT:'0', CHAESSI_ELECTRON_SERVER:'1'},
  });
  const stopped = once(server, 'exit');
  const client = new Client({name:'ref-test', version:'1'});
  t.after(async () => {
    await client.close();
    if (server.connected) server.disconnect();
    await stopped;
    await rm(rootDir, {recursive:true, force:true});
  });
  await Promise.race([once(server, 'message', {signal:AbortSignal.timeout(45000)}),
    stopped.then(() => { throw Error('Isolated app stopped'); })]);
  const approvals = [];
  server.on('message', message => {
    if (message.channel !== 'ai-approval') return;
    const {id, digest, name} = message;
    const approved = ['save_reference','rename_reference','replace_reference','export_reference','delete_references']
      .some(action => name === 'execute_' + action);
    approvals.push(name);
    server.send({channel:'ai-approval-result', id, digest, approved});
  });
  await client.connect(new StdioClientTransport({
    command:process.execPath, env, args:[fileURLToPath(new URL('../mcp/server.mjs', import.meta.url)),
      '--actor', actor, '--read=images', '--review=images', '--execute=images'],
  }));
  async function call(name, args) {
    const value = await client.callTool({name, arguments:args});
    assert.ok(!value.isError, name + ' ' + value.content[0]?.text);
    return value.structuredContent;
  }
  async function commit(name, args) {
    const count = approvals.length;
    const {executable, request_id, review_sha256} = await call('review_' + name, args);
    assert.equal(executable, true);
    assert.equal(approvals.length, count);
    const {committed, result} = await call('execute_' + name, {request_id, review_sha256});
    assert.ok(committed);
    assert.equal(approvals.length, count + 1);
    return result;
  }
  const save = {name:'SDK', scope:'single', cards:[{asset, type:'character&style', strength:0.7}]};
  const first = await commit('save_reference', save);
  assert.equal((await call('list_references', {})).result.total, 1);
  assert.equal((await call('get_reference', {id:first.id})).result.cards[0].preferSameOutfit, true);
  const plan = await call('studio_plan_references', {...ref(first), model:NOVELAI_V5_FULL_MODEL,
    effort:'high', mode:'text-to-image'});
  assert.equal(plan.result.extra_anlas_estimate, 5);
  const renamed = await commit('rename_reference', {...ref(first), name:'SDK-2'});
  const saved = await commit('replace_reference', {...ref(renamed), ...save});
  const output = await commit('export_reference', {...ref(saved), index:0});
  assert.deepEqual(await readFile(path.join(rootDir, 'media-' + sha(actor), output.asset)), bytes);
  assert.equal((await commit('delete_references', {items:[ref(saved)]})).deleted, 1);
  assert.equal((await call('list_references', {})).result.total, 0);
});
