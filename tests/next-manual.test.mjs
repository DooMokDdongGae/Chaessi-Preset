import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {Server} from '@modelcontextprotocol/sdk/server/index.js';
import {InMemoryTransport} from '@modelcontextprotocol/sdk/inMemory.js';
import {CallToolRequestSchema,ListToolsRequestSchema} from '@modelcontextprotocol/sdk/types.js';
import {manualChapters} from '../src/ui/manual-content.js';
import {manualChapters as online} from '../web/help/content.mjs';
import {APP_VERSION} from '../src/state/build-version.js';
import {readManual,actions} from '../src/automation/next-manual.js';
import {createEngine} from '../src/automation/engine.js';

const existing = ('start first-png account editing presets characters wildcards models settings position images png-import i2i history language image-tools '+
  'tool-upscale tool-enhance tool-max-enhance tool-bg-removal tool-lineart tool-sketch tool-colorize tool-emotion tool-declutter tool-canvas tool-outpaint tool-focused-inpaint tool-cost questions '+
  'composition composition-characters composition-results composition-restore tool-pixel-snap camera-absolute camera-framing camera-wording camera-review camera-reuse '+
  'v5-reference v5-reference-types v5-reference-cost reference-library startup ai-examples ai-connect ai-local ai-team ai-remote').split(' ');
const ids=[...existing,'ai-approval','local-composite'];
const access={tools:['manual'],effects:['read']};
const context={version:APP_VERSION,api:()=>assert.fail('No request allowed'),approve:()=>assert.fail('No approval needed')};

test('All three languages retain the supported chapters, picture IDs and localized details',async()=>{
  const run=createEngine(context);
  for(const source of [manualChapters,online])assert.deepEqual(source.map(c=>c.id),ids);
  for(const language of ['ko','en','ja']){
    const toc=await run('guide-a','manual',{language},access);
    assert.equal(toc.version,APP_VERSION);
    assert.equal(toc.language,language);
    assert.deepEqual(toc.languages,['ko','en','ja']);
    assert.deepEqual(toc.chapters.map(c=>c.id),ids);
    assert.ok(toc.chapters.every(c=>!Object.hasOwn(c,'body')));
    for(const [i,c] of manualChapters.entries()){
      const args={language,chapter:c.id};
      const data=await run('guide-b','manual',args,access);
      assert.deepEqual(data,await run.ui('manual',args));
      assert.deepEqual(data,readManual(args));
      const [chapter]=data.chapters;
      assert.equal(data.chapters.length,1);
      assert.deepEqual(chapter.body,c[language]);
      assert.deepEqual(chapter.image_ids,toc.chapters[i].image_ids);
      assert.equal(chapter.title,c[language][0]);
      assert.equal(chapter.image,c.imageFile||c.image);
      assert.equal(chapter.images.length,1+(c.illustrations||[]).length);
      assert.deepEqual(chapter.images.map(x=>x.id),chapter.image_ids);
      for(const {id,caption} of chapter.images){
        assert.match(id,/^[a-z0-9-]+(?:\.(?:jpg|webp|png))?$/i);
        const file=id.includes('.')?'examples/'+id:language+'/'+id+'.png';
        assert.ok(existsSync(new URL('../assets/manuals/'+file,import.meta.url)),file);
        assert.ok(caption?.trim());
      }
      for(const key of ['table','links','request'])assert.deepEqual(chapter[key],c[key]?.[language]);
      if(c.id==='wildcards')assert.match(chapter.example,/__tops__/);
      for(const [,url] of chapter.links||[])assert.equal(new URL(url).protocol,'https:');
      if(['editing','presets','history','tool-canvas','wildcards','reference-library'].includes(c.id))
        assert.equal(online[i][language][2].at(-1),c[language][2].at(-1));
    }
  }
});

test('Invalid inputs, unavailable chapters, mismatched versions and denied permissions do not return content',async()=>{
  const run=createEngine(context);
  for(const args of [{},{language:'fr'},{language:'ko',chapter:''},{language:'ja',chapter:3},{language:'en',path:'/'}]){
    assert.throws(()=>readManual(args),{type:'invalid_arguments'});
    await assert.rejects(run('guide-a','manual',args,access),{type:'invalid_arguments'});
  }
  for(const chapter of ['constructor','../settings','unknown']){
    await assert.rejects(run('guide-a','manual',{language:'ko',chapter},access),{type:'not_found'});
  }
  await assert.rejects(run('guide-a','manual',{language:'en'},{effects:['write']}),{type:'permission_denied'});
  assert.throws(()=>readManual({language:'ko'},{version:'different'}),{type:'manual_version_mismatch'});
  const args={language:'ko',chapter:'ai-connect'};
  const result=readManual(args);
  result.chapters[0].table[0][0]='modified';
  result.chapters[0].body[2].pop();
  assert.notDeepEqual(result,readManual(args));
});

test('SDK in-memory list and call use the read-only catalog and the same manual result as the UI',async()=>{
  const run=createEngine(context);
  const client=new Client({name:'manual-test',version:'1.0.0'});
  const server=new Server({name:'guide',version:APP_VERSION},{capabilities:{tools:{}}});
  server.setRequestHandler(ListToolsRequestSchema,()=>({tools:run.list(access)}));
  server.setRequestHandler(CallToolRequestSchema,async({params})=>{
    const structuredContent=await run('guide-sdk',params.name,params.arguments,access);
    return {structuredContent,content:[{type:'text',text:JSON.stringify(structuredContent)}]};
  });
  const [left,right]=InMemoryTransport.createLinkedPair();
  try{
    await Promise.all([server.connect(right),client.connect(left)]);
    const {tools}=await client.listTools();
    assert.deepEqual(tools.map(t=>t.name),['manual']);
    assert.deepEqual(tools[0].inputSchema,actions[0].inputSchema);
    assert.deepEqual(tools[0].outputSchema,actions[0].outputSchema);
    for(const language of ['ko','en','ja'])for(const args of [{language},{language,chapter:'ai-local'}]){
      const output=await client.callTool({name:'manual',arguments:args});
      assert.deepEqual(output.structuredContent,readManual(args));
    }
  }finally{await Promise.all([client.close(),server.close()]);}
});

test('The three release guides point to the complete portable package and localized offline PDFs',async()=>{
  const {readFile}=await import('node:fs/promises');
  for(const language of ['ko','en','ja']){
    const update=new URL('../docs/UPDATING.'+language+'.md',import.meta.url);
    const content=await readFile(update,'utf8');
    for(const name of ['Chaessi-Preset-v5.0.1-Folder-Windows-x64.zip','SHA256SUMS.txt','Chaessi Preset.exe','mcp/server.mjs','resources/app/mcp/server.mjs',
      'chaessi-publisher-keys.sig','chaessi-publisher-keys.json','.chaessi-release.json','.chaessi-release.sig','SHA-256','status']){
      assert.ok(content.includes(name),name);
    }
    assert.doesNotMatch(content,/\b(?:Start|Update|Restore)\.cmd|시험판|テスト版|review build|test ZIP/i);
    for(const kind of ['app','wildcard']){
      const file='../manuals/'+kind+'-'+language+'.pdf';
      assert.ok(content.includes(']('+file+')'));
      const data=await readFile(new URL(file,update));
      assert.equal(data.subarray(0,5).toString(),'%PDF-');
      assert.ok(data.subarray(-12).includes('%%EOF'));
    }
  }
});
