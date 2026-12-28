// Local Electron + real STDIO, no provider traffic or desktop settings.
import assert from 'node:assert/strict';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { _electron } from 'playwright';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const dir = await mkdtemp(path.join(tmpdir(), 'editor-next-'));
const profile = path.join(dir, 'isolated');
const env = {
  SystemRoot: process.env.SystemRoot, PATH: process.env.PATH, NODE: process.execPath,
  TEMP: dir, TMP: dir, USERPROFILE: dir,
  APPDATA: path.join(dir, 'Roaming'), LOCALAPPDATA: path.join(dir, 'Local'),
  CHAESSI_PRIVATE_TEST_PROFILE: profile, CHAESSI_ELECTRON_TEST_DATA: profile,
  CHAESSI_TEST_PROVIDER_MODULE: new URL('./image402-provider.mjs', import.meta.url).href,
};
for (const folder of [env.APPDATA, env.LOCALAPPDATA, profile]) await mkdir(folder, {recursive:true});
const app = await _electron.launch({ args:['tests/editor-next-fixture.cjs','--background'], cwd:root, env });
const client = new Client({name:'editor-next-test',version:'1.0.0'});
const page = await app.firstWindow({timeout:20000}).catch(async error => {
  await app.close().catch(()=>{});
  throw error;
});
page.setDefaultTimeout(9000);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('response', r => {
  if (r.url().endsWith('/api/actions') && !r.ok()) errors.push('UI action status ' + r.status());
});
const field = id => page.locator('#'+id);
const click = id => field(id).click();
const call = async (name,args={}) => {
  const reply = await client.callTool({ name, arguments:args });
  assert.ok(!reply.isError, name + ' failed: ' + (reply.isError ? reply.content[0].text : ''));
  return reply.structuredContent;
};
try {
  await page.waitForFunction(() => document.getElementById('presetName')?.value, null, {timeout:20000});
  assert.equal(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().some(w=>w.isVisible())),false);
  await client.connect(new StdioClientTransport({ command:process.execPath,
    args:[path.join(root,'mcp','server.mjs'),'--actor','editor-next'], env,cwd:root }));
  const {tools} = await client.listTools();
  for (const name of ['inspect_tags','workspace_batch','wildcard_preview','preset_apply'])
    assert.ok(tools.some(tool=>tool.name===name),name);
  const initial = await call('workspace_get');
  const raw = ' 1.7::sky::, 🌷, 🌷, ||rain|mist|| ';
  const updated = await call('workspace_batch',{ expected_revision:initial.revision, commands:[
    {op:'workspace_edit',args:{base:raw,params:{seed:7}}},
    {op:'character_edit',args:{character:{prompt:' A '}}},
  ]});
  assert.equal((await call('generation_preview',{raw:true})).payload.input,raw);
  assert.deepEqual((await call('inspect_tags',{text:raw})).duplicates[0].indices,[1,2]);
  assert.equal((await call('wildcard_preview',{text:'rain'})).resolved,'rain');
  assert.deepEqual((await call('workspace_undo',{expected_revision:updated.revision})).preset,initial.preset);
  console.log('STDIO list, draft, batch, raw preview, inspection, wildcard preview, undo passed');
  for (const [lang, text] of [['ko','프롬프트 도구'],['ja','プロンプトツール'],['en','Prompt tools']]) {
    await field('uiLanguage').selectOption(lang);
    await page.waitForFunction(label=>document.querySelector('#promptToolsButton').textContent===label,text);
  }
  await field('basePrompt').fill(raw);
  await field('paramSeed').fill('111');
  await click('promptToolsButton');
  await click('inspectTags');
  await page.waitForFunction(()=>document.querySelector('#promptToolResult').textContent.includes('Duplicate tag'));
  await field('promptToolText').fill('still');
  await click('previewWildcards');
  await page.waitForFunction(()=>document.querySelector('#promptToolResult').textContent==='still');
  await click('promptToolAdd');
  await field('promptToolText').fill(' A ');
  await click('applyPromptBatch');
  await field('promptToolsDialog').waitFor({state:'hidden'});
  assert.equal(await field('basePrompt').inputValue(),'still');
  assert.equal(await page.locator('#characterCards [data-character-field="prompt"]').first().inputValue(),' A ');
  await click('previousWorkbenchButton');
  assert.equal(await field('basePrompt').inputValue(),raw);
  await click('previousWorkbenchButton');
  assert.equal(await field('basePrompt').inputValue(),'still');
  console.log('Electron three languages, tag inspection, wildcard preview, shared batch and previous work passed');
  const kind = 'preset';
  for (const only of [false,true]) {
    const name = only ? 'cards' : 'complete';
    await click('saveAsPresetButton');
    await field('presetSaveNameInput').fill(name);
    await field('savePromptOnly').setChecked(only);
    await click('confirmSavePresetButton');
    await field('presetSaveDialog').waitFor({state:'hidden'});
    const id = (await call('library_list',{kind,query:name})).items[0].id;
    const {preset} = await call('library_get',{kind,id});
    assert.equal(preset.prompt_parts.base,'still');
    assert.equal(preset.prompt_parts.characters[0].prompt,' A ');
    assert.equal(Object.hasOwn(preset,'params'),!only);
    assert.equal((await call('preset_apply',{kind,id})).preset.params.seed,null);
    await field('paramSeed').fill('222');
    await field('basePrompt').fill('replace');
    await click('openPresetLoadButton');
    await page.locator('[data-load-preset="'+id+'"]').click();
    await field('presetLoadDialog').waitFor({state:'hidden'});
    assert.equal(await field('paramSeed').inputValue(),'222');
    assert.equal(await field('basePrompt').inputValue(),'still');
    if (!only) {
      await click('openPresetLoadButton');
      await field('restorePresetSettings').check();
      await page.locator('[data-load-preset="'+id+'"]').click();
      await field('presetLoadDialog').waitFor({state:'hidden'});
      assert.equal(await field('paramSeed').inputValue(),'111');
    }
  }
  assert.deepEqual(errors,[]);
  console.log('Electron full and prompt-only save, MCP read and apply, UI load and settings restore passed');
} catch (error) {
  console.error(errors,await page.locator('#toast').textContent({timeout:500}).catch(()=>''));
  throw error;
} finally {
  await client.close();
  await app.close();
}
