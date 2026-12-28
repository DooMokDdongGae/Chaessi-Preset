import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {manualChapters} from '../src/ui/manual-content.js';

test('V5 reference chapters have complete localized support, options, cost and independent-library guidance', () => {
  const ids=['v5-reference','v5-reference-types','v5-reference-cost','reference-library'];
  for(const id of ids) {
    const c=manualChapters.find(c=>c.id===id);
    assert.ok(c,id);
    for(const locale of ['ko','en','ja']) {
      assert.equal(c[locale].length,4);
      assert.ok(c[locale].every(Boolean));
      assert.equal(c[locale][2].length,id==='reference-library'?7:6);
    }
  }
  const support=manualChapters.find(c=>c.id==='v5-reference');
  for(const locale of ['ko','en','ja']) {
    const text=JSON.stringify(support[locale]);
    for(const required of ['V5 Full','High','Medium','I2I','Inpaint','V5 Curated High','16']) assert.ok(text.includes(required),`${locale}: ${required}`);
  }
  const models=manualChapters.find(c=>c.id==='models');
  for (const locale of ['ko','en','ja']) {
    assert.ok(manualChapters.find(c=>c.id==='v5-reference-types')[locale][2].some(step=>step.includes('Fidelity')&&/0.+1/.test(step)));
    assert.ok(models[locale][2].some(step=>step.includes('V5 Full High')));
    assert.ok(manualChapters.find(c=>c.id==='reference-library')[locale][2].some(step=>step.includes('16')&&step.includes('Opus')));
  }
});

test('Reused V5 help illustrations match the reviewed unchanged source inventory', async () => {
  const inventory=JSON.parse(await readFile(new URL('../assets/manuals/v5-reference-provenance.json',import.meta.url),'utf8'));
  const expected=new Map(inventory.assets.map(a=>[a.file,a.sha256]));
  for(const c of manualChapters.filter(c=>['v5-reference','v5-reference-types','v5-reference-cost','reference-library'].includes(c.id))) {
    const files=[...(c.imageFile?[`assets/manuals/examples/${c.imageFile}`]:[]),...c.illustrations.map(i=>`assets/manuals/examples/${i.file}`)];
    assert.equal(c.image,null,'Only reviewed example images should illustrate V5 guidance');
    for(const file of files) {
      assert.ok(expected.has(file),file);
      const hash=createHash('sha256').update(await readFile(new URL('../'+file,import.meta.url))).digest('hex');
      assert.equal(hash,expected.get(file),file);
    }
  }
  const reader=await readFile(new URL('../src/ui/manual-reader.js',import.meta.url),'utf8');
  assert.ok(reader.includes("['#preciseReferencePanel > .section-row', 'v5-reference']"));
  // Library dialog is created later during app initialization; use the stable host.
  assert.ok(reader.includes("['#referenceLibraryTools', 'reference-library']"));
});
