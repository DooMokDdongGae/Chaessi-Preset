import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { _electron } from 'playwright';
import sharp from 'sharp';

test('hidden Electron reference dialog estimates the selected order in three languages without loading', {timeout:90000}, async t => {
  const dir = await mkdtemp(path.join(tmpdir(),'reference-ui-'));
  const profile = path.join(dir,'isolated');
  const env = {
    SystemRoot:process.env.SystemRoot, PATH:process.env.PATH, USERPROFILE:dir, HOME:dir, TEMP:dir, TMP:dir,
    APPDATA:path.join(dir,'roaming'), LOCALAPPDATA:path.join(dir,'local'), NODE:process.execPath,
    CHAESSI_ELECTRON_TEST_DATA:profile, CHAESSI_PRIVATE_TEST_PROFILE:profile,
    CHAESSI_TEST_PROVIDER_MODULE:new URL('./image402-provider.mjs',import.meta.url).href,
  };
  for (const folder of [env.APPDATA,env.LOCALAPPDATA,profile]) await mkdir(folder);
  const app = await _electron.launch({args:['tests/editor-next-fixture.cjs','--background'],env,
    cwd:fileURLToPath(new URL('../',import.meta.url))});
  t.after(async () => {
    await app.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows().forEach(w => w.destroy())).catch(() => {});
    await app.close().catch(() => {});
  });
  app.process().stderr.on('data',data => { if (/Error|failed/i.test(String(data))) t.diagnostic(String(data).slice(0,400)); });
  const page = await app.firstWindow({timeout:15000});
  await app.evaluate(({BrowserWindow}) => BrowserWindow.getAllWindows().forEach(w => w.webContents.setBackgroundThrottling(false)));
  page.setDefaultTimeout(12000);
  page.on('pageerror',error=>t.diagnostic(error.message));
  page.on('response',response=>{ if (response.status()>=400) t.diagnostic(response.status()+' '+new URL(response.url()).pathname); });
  await page.waitForURL(/^http:\/\/127\.0\.0\.1:/);
  assert.equal(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().some(w=>w.isVisible())),false);
  await page.waitForSelector('#openReferenceLibrary',{state:'attached'});
  const image = sharp({create:{width:319,height:187,channels:4,background:'teal'}});
  const png = await image.png().toBuffer();
  const webp = await image.webp().toBuffer();
  const full = await page.evaluate(async raw => {
    const { referencePixels } = await import('/src/ui/reference-images.js');
    const { v5ReferenceCrop } = await import('/src/state/v5-reference-buckets.js');
    const file = new File([Uint8Array.fromBase64(raw)],'example.webp',{type:'image/webp'});
    const item = await referencePixels(file,{maxBytes:16000000,crop:v5ReferenceCrop});
    return {original:item.originalPng,crop:item.base64};
  },webp.toString('base64'));
  const meta = await sharp(Buffer.from(full.original,'base64')).metadata();
  assert.deepEqual([meta.width,meta.height],[319,187]);
  assert.notEqual(full.original,full.crop);
  await page.locator('#preciseReferenceInput').setInputFiles([
    {name:'one.png',mimeType:'image/png',buffer:png},{name:'two.webp',mimeType:'image/webp',buffer:webp},
  ]);
  await page.waitForSelector('#preciseReferenceList article:nth-child(2)',{state:'attached'});
  const before = await page.locator('#preciseReferenceList').evaluate(list => [...list.children].map(item => item.dataset.cardId));
  await page.locator('#openReferenceLibrary').evaluate(button => button.click());
  const dialog = page.locator('#referenceLibraryDialog');
  await dialog.waitFor({state:'visible'});
  await dialog.locator('[name=entryName]').fill('reference pair');
  await dialog.locator('[data-action=save]').click();
  await dialog.locator('[data-list] input:checked').waitFor();
  await dialog.locator('[name=source]').selectOption(before[0]);
  await dialog.locator('[name=entryName]').fill('one');
  await dialog.locator('[data-action=saveAs]').click();
  await dialog.locator('[data-list] input:not(:checked)').check();
  const plan = dialog.locator('.reference-plan');
  await plan.locator('summary').click();
  await plan.locator('[name=opus]').selectOption('true');
  for (const [locale,label] of [['ko','예상 합계'],['en','Estimated total'],['ja','予想合計']]) {
    await page.evaluate(async value => (await import('/src/ui/i18n.js')).setLanguage(value),locale);
    await plan.locator('button').click();
    await plan.locator('strong').waitFor();
    assert.ok((await plan.locator('strong').textContent()).includes(label+' 15 Anlas'));
    assert.match(await plan.locator('li').first().textContent(),/^one #1/);
    assert.match(await plan.locator('li').last().textContent(),/^reference pair #2/);
  }
  await plan.locator('[name=model]').selectOption('medium');
  assert.equal(await plan.locator('strong').count(),0);
  assert.equal(await plan.locator('[name=steps]').inputValue(),'14');
  await plan.locator('button').click();
  await plan.locator('strong').waitFor();
  assert.match(await plan.locator('strong').textContent(),/ 0 Anlas/);
  await plan.locator('[name=model]').selectOption('curated');
  await plan.locator('[name=mode]').selectOption('image-to-image');
  assert.deepEqual(await plan.evaluate(p => [p.querySelector('[name=model]').value, p.querySelector('[name=mode]').value,
    p.querySelector('option[value=inpaint]').disabled, p.querySelector('[name=strength]').disabled]),
    ['curated','image-to-image',true,false]);
  await plan.locator('button').click();
  await plan.locator('strong').waitFor();
  assert.match(await plan.locator('strong').textContent(),/ 15 Anlas/);
  assert.equal(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth),true);
  await dialog.locator('[data-action=close]').click();
  assert.deepEqual(await page.locator('#preciseReferenceList').evaluate(list => [...list.children].map(item => item.dataset.cardId)),before);
});
