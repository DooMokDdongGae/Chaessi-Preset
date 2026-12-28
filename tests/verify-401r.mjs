import { fork } from "node:child_process";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { once } from "node:events";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
import sharp from "sharp";
import { chromium, _electron } from "playwright";
import { NOVELAI_V5_FULL_MODEL as full, NOVELAI_V5_CURATED_MODEL as curated } from "../src/state/model-profiles.js";

const folder = await mkdtemp(join(tmpdir(), "preset-401r-"));
const root = fileURLToPath(new URL("../", import.meta.url));
const server = fork(join(root,"server.mjs"), [], {
  cwd: root, windowsHide: true, silent: true,
  execArgv: ["--import", new URL("./mock-401r.mjs",import.meta.url).href],
  env: {
    SystemRoot: process.env.SystemRoot, TEMP:folder, TMP:folder,
    CHAESSI_PRIVATE_TEST_PROFILE:folder, CHAESSI_USER_DATA_DIR:folder,
    CHAESSI_ELECTRON_SERVER:"1", PORT:"0", NAI_ACCESS_TOKEN:"test-local-only"
  },
});
server.stderr.pipe(process.stderr);
let browser;
const checks = [];
const pass = check => { checks.push(check); console.log("PASS", check); };
const hashPixels = async data => sharp(data).ensureAlpha().raw().toBuffer();
try {
  const [{port}] = await once(server,"message", {signal:AbortSignal.timeout(20000)});
  const base = "http://127.0.0.1:" + port;
  const get = async route => (await fetch(base + route)).json();
  const post = async (route, body) => fetch(base + route, {method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});
  let page;
  if (process.env.CHAESSI_V5_ELECTRON === "1") {
    const fixture = join(folder, "isolated-ui.cjs");
    await writeFile(fixture, [
      "const {app, BrowserWindow} = require('electron');",
      "app.setPath('userData', __dirname);",
      "app.whenReady().then(() => {",
      "  const win = new BrowserWindow({width:1600,height:980,useContentSize:true,show:false,webPreferences:{backgroundThrottling:false}});",
      "  win.loadURL('about:blank');",
      "});",
    ].join("\n"));
    browser = await _electron.launch({ executablePath: createRequire(import.meta.url)("electron"),
      args: ["--user-data-dir=" + folder, fixture], cwd: folder,
      env: {SystemRoot:process.env.SystemRoot, TEMP:folder, TMP:folder, APPDATA:folder, LOCALAPPDATA:folder, USERPROFILE:folder} });
    page = await browser.firstWindow();
  } else {
    browser = await chromium.launch({channel:"chrome", headless:true});
    page = await browser.newPage({viewport:{width:1600,height:980}, serviceWorkers:"block"});
  }
  await page.route("**/*",route => route.request().url().startsWith(base + "/") ? route.continue() : route.abort());
  const errors = [];
  page.on("pageerror", e => {errors.push(e.message);console.log(e.message);});
  page.on("response",async r=>{if(r.status()>=400)console.log("HTTP",r.status(),new URL(r.url()).pathname);});
  page.setDefaultTimeout(10000);
  const click = sel => page.locator(sel).first().evaluate(el=>{if(el.disabled)throw Error(el.id+" is disabled");el.click();});
  const value = sel => page.locator(sel).first().inputValue();
  const set = (sel, text, offset) => page.locator(sel).first().evaluate((el,[text,offset])=>{
    el.value=text;el.dispatchEvent(new Event("input",{bubbles:true}));
    if(offset!=null){el.focus();el.setSelectionRange(offset,offset);el.blur();}
  },[text,offset]);
  const choose = model => page.locator("#paramModel").evaluate((e,v)=>{ e.value=v; e.dispatchEvent(new Event("change",{bubbles:true})); },model);
  const mode = name => click('[data-generation-mode="'+name+'"]');
  await page.goto(base);
  await page.waitForFunction(()=>document.querySelector("#presetName")?.value);
  assert.equal(await value("#paramModel"),full);
  const defaultPreset = (await get("/api/preset/default")).preset;
  assert.deepEqual([defaultPreset.params.model,defaultPreset.params.effort,defaultPreset.params.scale],[full,"high",7]);
  const language = await value("#uiLanguage");
  const options = id => page.locator(id+" option").evaluateAll(items=>items.map(item=>item.value));
  for (const locale of ["ko","en","ja",language]) {
    await page.locator("#uiLanguage").selectOption(locale);
    await page.waitForFunction(locale=>document.documentElement.lang===locale,locale);
    assert.deepEqual(await options("#paramModel"),[full,curated]);
    assert.deepEqual(await options("#historyModelFilter"),["",full,curated]);
    assert.deepEqual([await value("#paramModel"),await value("#paramEffort"),await value("#paramScale")],[full,"high","7"]);
  }
  pass("Full High defaults and model choices in Korean, English and Japanese");
  await set("#basePrompt","studio, clouds");
  await set("#paramSeed","78921");
  await choose(curated);
  assert.equal(await value("#paramModel"),curated);
  assert.ok(await page.locator("#effortField").evaluate(el=>el.hidden));
  assert.ok(await page.locator('[data-generation-mode="inpaint"]').isDisabled());
  pass("Curated selected, no Medium or model fallback");
  let index=0;
  const generate = async (model, action) => {
    const done = page.waitForResponse(r=>r.url().endsWith("/api/novelai/generate"),{timeout:20000});
    await click("#generateButton");
    const reply = await done.catch(async()=>{throw Error(await page.locator("#generateStatus").innerText());});
    const result=await reply.json();
    if(!result.ok)throw Error(JSON.stringify(result).slice(0,400));
    const raw = JSON.parse(await readFile(join(folder,++index+".json")));
    assert.equal(raw.model,model);
    assert.equal(raw.action,action);
    const id = result.generation.id;
    const row=(await get("/api/generations/"+id)).generation;
    assert.equal(row.raw_payload.model,model);
    assert.equal(row.internal_preset.params.model,model.startsWith(full)?full:curated);
    await page.waitForFunction(id=>document.querySelector('[data-use-generation-source="'+id+'"]') && !document.querySelector("#generateButton").disabled,id);
    const image = Buffer.from(await (await fetch(base+"/"+result.generation.image_path)).arrayBuffer());
    assert.equal((await sharp(image).metadata()).format,"png");
    return {id,raw,image};
  };
  const source = async id=>{
    await click('[data-use-generation-source="'+id+'"]');
    await page.waitForFunction(id=>document.querySelector("#generationSourceInfo").textContent.includes(id) && document.querySelector('[data-generation-mode="image-to-image"]').classList.contains("is-active"),id);
  };
  const canvas = async sel=>Buffer.from(await page.locator(sel).evaluate(el=>el.toDataURL().split(",")[1]),"base64");
  for(const sourceFirst of [true,false]){
    if(!sourceFirst){await choose(curated);await mode("text-to-image");}
    const original = await generate(curated,"generate");
    if(sourceFirst)await source(original.id);
    assert.equal(await value("#paramModel"),curated);
    await choose(full);
    if(!sourceFirst)await source(original.id);
    await mode("inpaint");
    assert.ok((await hashPixels(await canvas("#generationSourceCanvas"))).equals(await hashPixels(original.image)));
    const mask = page.locator("#inpaintMaskCanvas");
    await mask.scrollIntoViewIfNeeded();
    await page.waitForTimeout(550);
    const rect=await mask.boundingBox();
    await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);
    await page.mouse.down();
    await page.mouse.move(rect.x+rect.width*0.55,rect.y+rect.height/2,{steps:5});
    await page.mouse.up();
    const selection = await canvas("#inpaintMaskCanvas");
    const result = await generate(full+"-inpainting","infill");
    assert.equal(result.raw.parameters.image,"image");
    assert.equal(result.raw.parameters.mask,"mask");
    assert.equal(result.raw.parameters.request_type,"NativeInfillingRequest");
    assert.equal(result.raw.parameters.add_original_image,false);
    assert.equal(result.raw.parameters.image_format,"png");
    assert.ok((await hashPixels(join(folder,index+"-image.png"))).equals(await hashPixels(original.image)));
    const maskBytes = await sharp(join(folder,index+"-mask.png")).greyscale().raw().toBuffer({resolveWithObject:true});
    const {width,height}=maskBytes.info;
    assert.equal(width,original.raw.parameters.width);
    assert.equal(height,original.raw.parameters.height);
    assert.equal(maskBytes.data[width*height/2+width/2],255);
    assert.equal(maskBytes.data[0],0);
    assert.ok((await canvas("#inpaintMaskCanvas")).equals(selection));
    pass((sourceFirst?"source → Full":"Full → source")+" → inpaint, PNG pixels, mask, request, history");
  }
  await mode("image-to-image");
  await generate(full,"img2img");
  await mode("text-to-image");
  await generate(full,"generate");
  await choose(curated);
  await mode("image-to-image");
  await generate(curated,"img2img");
  await mode("text-to-image");
  pass("Full T2I / I2I and Curated I2I");
  await click('[data-workbench-pane="edit"]');
  const dialog = "#characterPresetDialog";
  const open = async (char=false)=>{
    const ready=page.waitForResponse(r=>r.url().endsWith("/api/character-presets")&&r.request().method()==="GET");
    await click(char?'[data-character-preset-save="0"]':"#basePromptPresetButton");
    await ready;
    await page.waitForFunction(()=>document.querySelector("#characterPresetDialog").open);
  };
  const close = async()=>page.locator(dialog).evaluate(el=>el.close());
  const closed = async()=>page.waitForFunction(()=>!document.querySelector("#characterPresetDialog").open);
  const save = async (isCharacter,name)=>{
    await open(isCharacter);
    await set("#characterPresetNameInput",name);
    const done = page.waitForResponse(r=>r.url().endsWith("/api/character-presets")&&r.request().method()==="POST");
    await click("#dialogSaveAsCharacterPresetButton");
    const saved=(await (await done).json()).preset;
    await closed();
    assert.equal(saved.name,name);
    for(const key of ["enabled","centers","params","model","position_mode"]) assert.ok(!(key in saved));
    return saved;
  };
  const add = async (id,field,expected)=>{
    await click('[data-dialog-character-add="'+id+'"]');
    await page.waitForFunction(([sel,target])=>document.querySelector(sel).value===target,[field,expected],{timeout:2500})
      .catch(async()=>assert.equal(await value(field),expected));
  };
  const load = async id=>{await click('[data-dialog-character-load="'+id+'"]');await closed();};
  const pos="#basePrompt",neg="#undesiredPrompt";
  const card=k=>'#characterCards [data-character-index="0"] [data-character-field="'+k+'"]';
  await set(pos,"red");await set(neg,"gray");
  const a=await save(false,"base-only");
  assert.equal(a.prompt,"red");assert.equal(a.undesired,"gray");
  await click("#addCharacterButton");
  await set(card("prompt"),"blue");await set(card("undesired"),"green");
  const b=await save(true,"slot-only");
  assert.equal(b.prompt,"blue");assert.equal(b.undesired,"green");
  await set("#paramSteps","21");await set("#paramSeed","4444");await set("#paramScale","6.8");
  await set(card("name"),"working");
  await page.locator("#characterPositionMode").evaluate(el=>{el.value="custom";el.dispatchEvent(new Event("change",{bubbles:true}));});
  await set(card("x"),"0.24");await set(card("y"),"0.73");
  const snapshot=async()=>page.evaluate(()=>Array.from(document.querySelectorAll('select[id^=param], input[id^=param], #presetName,#characterPositionMode,#characterCards input')).map(el=>[el.id||el.dataset.characterField,el.value,el.checked]));
  const state=await snapshot();
  await set(pos,"left, right",4);await set(neg,"noise",0);
  await open();await add(a.id,pos,"left, red, right");assert.equal(await value(neg),"gray, noise");
  await add(b.id,pos,"left, red, blue, right");assert.equal(await value(neg),"gray, green, noise");
  await close();await click("#previousWorkbenchButton");
  assert.equal(await value(pos),"left, red, right");assert.equal(await value(neg),"gray, noise");
  assert.deepEqual(await snapshot(),state);
  pass("Base & character save only prompts. Start, middle, repeated Add, undo, settings");
  await set(pos,"left");await set(neg,"");await open();await add(a.id,pos,"left\nred");await close();
  assert.equal(await value(neg),"gray");
  await set(pos,"tail",4);await open();await add(a.id,pos,"tail, red");await close();
  pass("No caret, empty, end and preserved UC");
  const legacyPath=join(folder,"data","character-presets",a.id,"character-preset.json");
  const old=JSON.stringify({...a,enabled:false,centers:[{x:0.1,y:0.9}],params:{model:full,width:256,seed:42},position_mode:"auto"});
  await writeFile(legacyPath,old);
  await open();await load(a.id);
  assert.equal(await value(pos),"red");assert.equal(await value(neg),"gray");
  assert.deepEqual(await snapshot(),state);
  assert.equal(await value(card("prompt")),"blue");
  await set(card("prompt"),"L, R",1);
  await click('[data-character-tab="undesired"]');
  await set(card("undesired"),"UC",2);
  await open(true);await add(a.id,card("prompt"),"L, red, R");await close();
  assert.equal(await value(card("undesired")),"UC, gray");
  assert.deepEqual(await snapshot(),state);
  await open(true);await load(a.id);
  assert.equal(await value(card("prompt")),"red");assert.equal(await value(card("undesired")),"gray");
  assert.equal(await value(pos),"red");assert.equal(await value(neg),"gray");
  assert.equal(await value(card("name")),a.name);
  assert.deepEqual(await snapshot(),state.map(([key,v,checked])=>[key,key==="name" ? a.name : v,checked]));
  assert.equal(await readFile(legacyPath,"utf8"),old);
  pass("Slot Load applies name, Add retains it, settings, coordinates and original file are unchanged");
  const legacy=structuredClone(defaultPreset);legacy.params.model="unsupported";
  const rejected=await post("/api/novelai/prepare",{preset:legacy});
  assert.equal(rejected.status,400);
  legacy.params.model=curated;
  assert.equal((await post("/api/novelai/prepare",{preset:legacy,mode:"inpaint"})).status,400);
  const section=await (await post("/api/base-prompts",{preset:{name:"section",prompt:"P",undesired:"N",params:{seed:8}}})).json();
  assert.equal(section.preset.undesired,"N");assert.equal(section.preset.prompt,"P");assert.ok(!section.preset.params);
  pass("Unsupported model and Curated Inpaint rejected, isolated Base section");

  const ref = await sharp({create:{width:1024,height:1024,channels:3,background:"#304050"}}).png().toBuffer();
  const candidate=structuredClone(defaultPreset);
  candidate.params.model=curated;
  candidate.prompt_parts.base='sign "Welcome"';
  for(const name of ["text-to-image","image-to-image"]){
    const r=await post("/api/novelai/generate",{
      preset:candidate,mode:name,
      ...(name==="image-to-image"?{mode_state:{source_image_base64:ref.toString("base64"),width:1024,height:1024,strength:0.7,noise:0}}:{}),
      precise_references:["character","style","character&style","outfit"].map(type=>({type,strength:1,image_base64:ref.toString("base64")})),
    });
    assert.ok(r.ok,"Reference request "+r.status);
    const payload=JSON.parse(await readFile(join(folder,++index+".json")));
    assert.equal(payload.model,curated);
    assert.equal(payload.input,'sign "Welcome", very aesthetic, masterpiece, no text, teXt: Welcome');
    assert.equal(payload.parameters.director_reference_images_cached.length,4);
    assert.ok((await hashPixels(join(folder,index+"-director_ref_0.png"))).equals(await hashPixels(ref)));
  }
  pass("Curated automatic text, four reference types and actual multipart pixels on T2I / I2I");
  for(const [model,limit] of [[full,1471],[curated,703]]){
    await choose(model);
    await page.waitForFunction(n=>document.querySelector("#basePromptTokenCounter").textContent.includes("/ "+n),limit);
  }
  pass("Existing Qwen counter 1471 Full / 703 Curated");
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({checks, externalGenerationRequests:0, provider:"local mock", requests:index}));
} finally {
  await browser?.close();
  if(server.connected)server.disconnect();
}