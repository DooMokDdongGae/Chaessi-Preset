import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyCatalog, renderCatalog, checkGenerated, checkPage, checkReviewGuide, checkReleaseGuide } from '../scripts/next-docs.mjs';

const entry = name => ({
  name, description:'Read fixture', annotations:{readOnlyHint:true},
  inputSchema:{type:'object',properties:{},additionalProperties:false},
  outputSchema:{type:'object',properties:{result:{type:'boolean'}}},
  _meta:{'chaessi.dev/effect':'read','chaessi.dev/action':{id:name,version:'1',scope:'actor',approval:'none',models:['*'],conditions:'fixture',source:'fixture',external:false,cost:'none',errors:['invalid_arguments'],undo:false}}
});
const versions = {app:'test',mcp:'test'};
const render = tools => renderCatalog(tools, versions);
const fixture = [entry('status'),entry('library_list')];
const page = '```jsonl\n{"name":"status","arguments":{}}\n{"name":"library_list","arguments":{}}\n```';

test('documentation includes new operations, defaults and nested constraints from the registry', () => {
  const before = render(fixture);
  const updated = [...structuredClone(fixture),entry('fixture_only')];
  updated[2].inputSchema.properties.style = {type:'object', properties:{amount:{type:'number',minimum:0}}};
  updated[2].inputSchema.properties.axis = {type:'string',default:'horizontal'};
  updated[2].inputSchema.required = ['style'];
  verifyCatalog(updated,structuredClone(updated));
  const after = render(updated);
  assert.match(after,/fixture_only/);
  assert.match(after,/axis="horizontal"/);
  assert.match(after,/style\*/);
  assert.throws(() => checkGenerated(before,after), /Stale/);
  checkGenerated(after,render(updated));
  updated[2].inputSchema.properties.style.properties.amount.minimum = 1;
  assert.throws(() => checkGenerated(after,render(updated)),/Stale/);
});

test('same tool count cannot hide drift in output, description, policy or options', () => {
  for (const mutate of [
    t => {t.description='Changed'},
    t => {t.outputSchema.properties.result.type='string'},
    t => {t._meta['chaessi.dev/effect']='online'},
    t => {t.inputSchema.properties.extra={type:'boolean'}}
  ]) {
    const changed = structuredClone(fixture);
    mutate(changed[0]);
    assert.throws(() => verifyCatalog(fixture,changed),/differs/);
    assert.throws(() => checkGenerated(render(fixture),render(changed)),/Stale/);
  }
});

test('missing policies, missing schema and duplicate name block generation', () => {
  for(const key of ['_meta','outputSchema','inputSchema','annotations']) {
    const bad=entry('fixture');
    delete bad[key];
    assert.throws(()=>verifyCatalog([bad],[bad]),/Missing/);
  }
  const noPolicy = entry('fixture');
  delete noPolicy._meta['chaessi.dev/action'].approval;
  assert.throws(()=>verifyCatalog([noPolicy],[noPolicy]),/Incomplete/);
  const dup=[entry('same'),entry('same')];
  assert.throws(()=>verifyCatalog(dup,dup),/duplicate/);
});

test('guide call examples fail on unknown names, unsupported arguments or external effects', () => {
  checkPage(page,fixture,'fixture');
  assert.throws(()=>checkPage(page.replace('status','unregistered'),fixture,'fixture'), /Invalid call/);
  assert.throws(()=>checkPage(page.replace('{}','{"extra":1}'),fixture,'fixture'), /Invalid call/);
  assert.throws(()=>checkPage(page+'\n`missing_option`',fixture,'fixture'),/identifier/);
  const changed=structuredClone(fixture);
  changed[0]._meta['chaessi.dev/effect']='online';
  assert.throws(()=>checkPage(page,changed,'fixture'),/Unsafe/);
});

test('confirmation examples are validated separately and never executed by the read tutorial', async () => {
  const {readFile} = await import('node:fs/promises');
  const {catalog} = await import('../src/automation/engine.js');
  const source = (await readFile(new URL('../docs/MCP-Developer.en.md',import.meta.url),'utf8')).replaceAll('\r\n','\n');
  const [preview,commit] = checkReviewGuide(source,catalog,'en');
  assert.equal(checkPage(source,catalog,'en').some(c=>[preview.name,commit.name].includes(c.name)),false);
  assert.throws(()=>checkReviewGuide(source.replace('"direction":"none"','"direction":"bad"'),catalog,'en'),/Invalid review/);
  assert.throws(()=>checkReviewGuide(source.replace('0'.repeat(64),'a'.repeat(64)),catalog,'en'),/placeholder/);
  assert.throws(()=>checkPage(source.replace('```json\n','```jsonl\n'),catalog,'en'),/Unsafe/);
});

test('public developer pages reject stale release details and never echo matched content', () => {
  const page='docs/MCP-Developer.en.md';
  const header='**Chaessi Preset test · MCP test**';
  checkReleaseGuide(header+' on a private network with private connections',page,versions);
  assert.throws(()=>checkReleaseGuide(header,page,{...versions,mcp:'changed'}),/Stale developer/);
  for (const sample of ['Start.cmd',['','home','fixture','profile'].join('/'),'api_key='+'x'.repeat(20),'0.0.0-next.example']) {
    assert.throws(()=>checkReleaseGuide(header+' '+sample,page,versions),
      error=>error.message==='Non-portable release guide: '+page);
  }
  assert.match(render(fixture),/Tools · ツール 2 · SHA-256/);
});
