// Synthetic packaged Windows test. Always uses fresh app, session and Reader profiles.
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,rm} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {appendPngText} from '../src/services/generation-png.js';
import {_electron as electron} from 'playwright';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';

const dir = path.resolve(process.argv[2] || fileURLToPath(new URL('../dist/win-unpacked',import.meta.url)));
const executablePath = path.join(dir,'Chaessi Preset.exe');
const folder = await mkdtemp(path.join(tmpdir(),'packed403-'));
const env = {
  SystemRoot:process.env.SystemRoot, PATH:process.env.PATH, TEMP:folder, TMP:folder,
  USERPROFILE:folder,LOCALAPPDATA:path.join(folder,'AppData','Local'),APPDATA:path.join(folder,'AppData','Roaming'),CHAESSI_PRIVATE_TEST_PROFILE:path.join(folder,'profile'),
  CHAESSI_TRANSFER_REGISTRY:path.join(folder,'reader'),
};
await mkdir(env.APPDATA,{recursive:true});
await mkdir(env.LOCALAPPDATA,{recursive:true});
const launch = () => electron.launch({executablePath,args:['--background'],env,cwd:dir,timeout:30000});
const connect = async actor => {
  const client = new Client({name:'package-check',version:'1.0.0'});
  await client.connect(new StdioClientTransport({
    command:process.execPath,args:[path.join(dir,'resources','app','mcp','server.mjs'),'--actor',actor],
    env,cwd:folder,
  }));
  const call = async (name,args={},image=false) => {
    const result = await client.callTool({name,arguments:args},undefined,{timeout:30000});
    if (result.isError) assert.fail(name+' '+result.content[0].text);
    return image ? result.content[1].data : result.structuredContent;
  };
  return {client,call};
};

const kind = 'character';
const pixel = await sharp({create:{width:64,height:64,channels:4,background:'teal'}}).png().toBuffer();
const thumbnail = {mimeType:'image/png',data:pixel.toString('base64')};
const patches = [
  {name:'은하',prompt:'red',undesired:'gray'},
  {name:'Velvet',prompt:'blue',undesired:'green'},
  {name:'하늘 Sky',prompt:'violet',undesired:'yellow'},
];
const app = await launch();
let a, b;
try {
  const catalog = JSON.parse(await readFile(new URL('../mcp/tools.json',import.meta.url)));
  const page = await app.firstWindow();
  page.setDefaultTimeout(7000);
  await page.waitForFunction(()=>document.querySelector('#presetName')?.value);
  assert.equal(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().some(w=>w.isVisible())),false);
  a = await connect('assistant-a');
  b = await connect('assistant-b');
  for (const [client,actor] of [[a,'assistant-a'],[b,'assistant-b']]) {
    const status = await client.call('status');
    assert.equal(status.actor,actor);
    assert.equal(status.app_version,'4.0.4');
    assert.equal(status.mcp_version,'1.1.0');
    assert.ok(status.instance);
    assert.equal((await client.call('status')).instance,status.instance);
    const {tools} = await client.client.listTools();
    assert.equal(tools.length,78);
    assert.deepEqual(tools.map(t=>t.name).sort(),catalog.map(t=>t.name).sort());
    assert.deepEqual((await client.call('job_status')).jobs,[]);
    assert.deepEqual((await client.call('library_list',{kind:'history'})).items,[]);
  }
  console.log('PASS background, Node STDIO, 2 actors, repeated status, versions, 78 tools, empty history and jobs');
  const drafts = (await b.call('workspace_get')).preset;
  const ids = [];
  for (const {name,prompt,undesired} of patches) {
    const {preset} = await a.call('library_create',{kind,name,thumbnail,data:{prompt,undesired,category:'기타'}});
    ids.push(preset.id);
  }
  const records = async()=>Promise.all(ids.map(async id=>(await b.call('library_get',{kind,id})).preset));
  const originals = await records();
  const thumb = () => b.call('library_thumbnail',{kind,id:ids[0]},true);
  const beforeThumb = await thumb();
  assert.ok(beforeThumb);
  const initial = (await a.call('workspace_edit',{
    name:'isolated', base:'before', undesired:'before UC',params:{width:832,height:1216,steps:21,seed:4444,scale:6.8},
    characters:[{name:'Character 1',id:'first',position_mode:'custom',centers:[{x:0.21,y:0.77}],enabled:false},
                {name:'Character 2',id:'second',prompt:'L, R',undesired:'UC'}],
  })).preset;
  let expected = initial;
  for (const [index,k] of [[0,0],[1,1],[0,2]]) {
    const previous = expected;
    expected = structuredClone(previous);
    Object.assign(expected.prompt_parts.characters[index],patches[k]);
    const change = {kind,id:ids[k],index,...(k===1?{}:{action:'replace'})};
    assert.deepEqual((await a.call('preset_apply',change)).preset,expected);
    assert.deepEqual((await a.call('workspace_undo')).preset,previous);
    assert.deepEqual((await a.call('workspace_redo')).preset,expected);
  }
  const append = {kind,id:ids[0],index:1,action:'append',prompt_offset:4};
  Object.assign(expected.prompt_parts.characters[1],{prompt:'blue, red',undesired:'green\ngray'});
  assert.deepEqual((await a.call('preset_apply',append)).preset,expected);
  const base = (await a.call('preset_apply',{kind,id:ids[0]})).preset;
  assert.deepEqual(base.prompt_parts.characters,expected.prompt_parts.characters);
  assert.equal(base.prompt_parts.base,'red');
  assert.equal(base.metadata.name,initial.metadata.name);
  assert.deepEqual((await b.call('workspace_get')).preset,drafts);
  console.log('PASS MCP Load, undo, redo, slot independence, Add, Base, actor isolation');

  const click = sel=>page.locator(sel).first().evaluate(el=>{if(el.disabled) throw Error(el.id+' disabled');el.click();});
  const set = (sel,value,offset)=>page.locator(sel).first().evaluate((el,[v,o])=>{
    el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));
    if(o!=null){el.focus();el.setSelectionRange(o,o);el.blur();}
  },[value,offset]);
  const field = (i,key)=>'[data-character-index="'+i+'"] [data-character-field="'+key+'"]';
  const snapshot = async()=>page.evaluate(()=>{
    const characters=JSON.parse(document.querySelector('#charactersJson').value);
    const display=Array.from(document.querySelectorAll('#characterCards [data-character-scope="preset"]'),el=>
      Object.fromEntries(['name','prompt','undesired'].map(key=>[key,el.querySelector('[data-character-field="'+key+'"]').value])));
    const settings=Array.from(document.querySelectorAll('select[id^=param],input[id^=param],#presetName,#characterPositionMode,#basePrompt,#undesiredPrompt'),
      el=>[el.id,el.value,el.checked]);
    return {characters,display,settings};
  });
  const open = async(i,k)=>{
    await click('[data-character-preset-save="'+i+'"]');
    await page.waitForSelector('#characterPresetDialog[open] [data-dialog-character-load="'+ids[k]+'"]',{state:'attached'});
  };
  await click('[data-workbench-pane="edit"]');
  await click('#addCharacterButton');
  await click('#addCharacterButton');
  await set('#paramSeed','4444'); await set('#paramScale','6.8'); await set('#paramSteps','21');
  await page.locator('#characterPositionMode').evaluate(el=>{el.value='custom';el.dispatchEvent(new Event('change',{bubbles:true}));});
  await click('[data-character-index="1"] [data-toggle-character]');
  await set(field(0,'x'),'0.24'); await set(field(0,'y'),'0.73');
  assert.deepEqual((await snapshot()).display.map(c=>c.name),['Character 1','Character 2']);
  for (const [i,k] of [[0,0],[1,1],[0,2],[0,1]]) {
    if(k===2) await set(field(i,'name'),'edited name');
    const before=await snapshot();
    const after=structuredClone(before);
    Object.assign(after.characters[i],patches[k]);
    Object.assign(after.display[i],patches[k]);
    await open(i,k);
    if(k===2){
      await click('[data-dialog-character-preset-id="'+ids[k]+'"]');
      await click('#dialogApplyCharacterPresetButton');
    }else await click('[data-dialog-character-load="'+ids[k]+'"]');
    await page.waitForFunction(()=>!document.querySelector('#characterPresetDialog').open);
    assert.deepEqual(await snapshot(),after);
    await click('#previousWorkbenchButton');
    assert.deepEqual(await snapshot(),before);
    await click('#previousWorkbenchButton');
    assert.deepEqual(await snapshot(),after);
  }
  console.log('PASS UI default 1/2, custom, repeated Korean/English/mixed Load, form mirror, settings, undo and redo');

  await set(field(0,'prompt'),'L, R',1);
  await click('[data-character-index="0"] [data-character-tab="undesired"]');
  await set(field(0,'undesired'),'UC',2);
  await open(0,0);
  for(const [k,prompt,undesired] of [[0,'L, red, R','UC, gray'],[2,'L, red, violet, R','UC, gray, yellow']]){
    await click('[data-dialog-character-add="'+ids[k]+'"]');
    await page.waitForFunction(v=>document.querySelector('[data-character-field="prompt"]').value===v,prompt);
    assert.deepEqual((await snapshot()).display[0],{name:'Velvet',prompt,undesired});
  }
  await page.locator('#characterPresetDialog').evaluate(el=>el.close());
  await set(field(0,'prompt'),'tail');
  await open(0,0);
  await click('[data-dialog-character-add="'+ids[0]+'"]');
  await page.waitForFunction(()=>document.querySelector('[data-character-field="prompt"]').value==='tail\nred');
  await page.locator('#characterPresetDialog').evaluate(el=>el.close());
  const beforeNew=await snapshot();
  assert.equal(beforeNew.display[0].name,'Velvet');
  await set('#characterSlotInput','3');
  await set('#characterPresetList',ids[0]);
  await click('#applyCharacterPresetButton');
  await page.waitForSelector(field(2,'name'),{state:'attached'});
  assert.deepEqual((await snapshot()).display[2],patches[0]);
  await click('#previousWorkbenchButton');
  assert.deepEqual(await snapshot(),beforeNew);
  assert.deepEqual(await records(),originals);
  assert.equal(await thumb(),beforeThumb);
  console.log('PASS UI repeated cursor Add, fallback slot, preserved records and thumbnail');

  const groups=['Base','Undesired','Characters','Params'];
  for(const selected of groups){
    const png = appendPngText(pixel,'Comment',JSON.stringify({
      input:'PNG '+selected,model:'nai-diffusion-5-full',parameters:{
        negative_prompt:'UC '+selected,steps:23,width:832,height:1216,seed:3456,scale:7,
        v4_prompt:{caption:{base_caption:'PNG '+selected,char_captions:[{char_caption:'slot '+selected}]}},
        v4_negative_prompt:{caption:{base_caption:'UC '+selected,char_captions:[{char_caption:'slot uc '+selected}]}},
      },
    }));
    const before=await snapshot();
    await click('#navImport');
    if(selected==='Base'){
      await page.evaluate(data=>{
        const dataTransfer=new DataTransfer();
        dataTransfer.items.add(new File([Uint8Array.fromBase64(data)],'dropped.png',{type:'image/png'}));
        document.dispatchEvent(new DragEvent('drop',{dataTransfer,bubbles:true,cancelable:true}));
      },png.toString('base64'));
    }else await page.locator('#imageInput').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:png});
    await page.waitForSelector('#imageIntakeDialog[open]',{state:'attached'});
    for(const group of groups) await page.locator('#imageIntakeApply'+group).evaluate((el,v)=>{el.checked=v;},group===selected);
    if(selected==='Base'){
      const box=page.locator('#imageIntakeApplyBase');
      await box.evaluate(el=>{el.checked=false;});
      await click('#imageIntakeApplyMetadataButton');
      assert.equal(await page.locator('#imageIntakeDialog').evaluate(el=>el.open),true);
      assert.equal(await page.locator('#importWorkspaceDialog').evaluate(el=>el.open),true);
      await box.evaluate(el=>{el.checked=true;});
    }
    const request=page.waitForResponse(r=>r.url().endsWith('/api/import/apply'));
    await click('#imageIntakeApplyMetadataButton');
    const response=await request;
    const previous=response.request().postDataJSON().current_preset;
    assert.deepEqual(previous.prompt_parts.characters,before.characters);
    const result=(await response.json()).preset;
    await page.waitForFunction(()=>!document.querySelector('#imageIntakeDialog').open);
    assert.equal(await page.locator('#importWorkspaceDialog').evaluate(el=>el.open),false);
    assert.equal(result.prompt_parts.base,selected==='Base'?'PNG Base':previous.prompt_parts.base);
    assert.equal(result.prompt_parts.undesired,selected==='Undesired'?'UC Undesired':previous.prompt_parts.undesired);
    if(selected==='Characters'){
      assert.equal(result.prompt_parts.characters[0].prompt,'slot Characters');
      assert.equal(result.prompt_parts.characters[0].undesired,'slot uc Characters');
    }else assert.deepEqual(result.prompt_parts.characters,previous.prompt_parts.characters);
    if(selected==='Params') assert.equal(result.params.seed,3456);
    else assert.deepEqual(result.params,previous.params);
    assert.deepEqual((await snapshot()).characters,result.prompt_parts.characters);
  }
  assert.deepEqual((await a.call('workspace_get')).preset,base);
  console.log('PASS PNG selective Base / UC / Characters / Params, internal state and independent UI');
  await click('#navImport');
  await set('#rawJsonInput','{"input":');
  assert.equal(await page.locator('#importWorkspaceDialog').evaluate(el=>el.open),true);
  await set('#rawJsonInput',JSON.stringify({input:'Imported sample',model:'nai-diffusion-5-full'}));
  await page.waitForFunction(()=>!document.querySelector('#importWorkspaceDialog').open);
  assert.equal(await page.locator('#basePrompt').inputValue(),'Imported sample');
  for(const button of ['#imageIntakeI2IButton','#imageIntakePreciseButton']){
    await click('#navImport');
    await page.locator('#imageInput').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:pixel});
    await page.waitForSelector('#imageIntakeDialog[open]',{state:'attached'});
    await click(button);
    await page.waitForFunction(()=>!document.querySelector('#importWorkspaceDialog').open && !document.querySelector('#imageIntakeDialog').open);
  }
  console.log('PASS image destination and JSON success dismiss the input dialog, invalid input stays open');
} finally {
  await a?.client.close();
  await b?.client.close();
  await app.close();
  await rm(folder,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
