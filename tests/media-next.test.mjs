import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readdir,link} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import {createEngine} from '../src/automation/engine.js';
import {createImageToolService} from '../src/image-tools/service.js';
import {appendPngText} from '../src/services/generation-png.js';
import {buildPairEntries,createStoredZip,PAIR_FILES,PAIR_README} from '../src/services/background-pair-export.js';
import {createInpaintGenerationMask} from '../src/services/inpaint-composite-utils.js';
import {normalizePngToRgb} from '../src/services/generation-image-utils.js';

const png = (width=64,height=64,background='blue') => sharp({create:{width,height,background,channels:4}}).png().toBuffer();
const encode = buffer=>buffer.toString('base64');
const image = result=>Buffer.from(result.images[0].data,'base64');
const allow = async()=>({approved:true});
const root = async()=>mkdtemp(path.join(tmpdir(),'media-next-'));

test('image_read preview strips text, composites white, never enlarges and leaves original intact',async()=>{
  const engine=createEngine({});
  const pixels=Buffer.from([255,10,0,0, 255,0,0,128, 10,40,80,255]);
  const bytes=await sharp(pixels,{raw:{width:3,height:1,channels:4}}).png().toBuffer();
  const data=encode(appendPngText(bytes,'Comment',JSON.stringify({prompt:'hidden-marker',steps:20})));
  const preview=image(await engine('a','image_read',{data,preview:true}));
  assert.equal(preview.includes('hidden-marker'),false);
  const decoded=await sharp(preview).raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([...decoded.data],[255,255,255,255,127,127,10,40,80]);
  assert.equal(decoded.info.width,3);
  const large=image(await engine('a','image_read',{data:encode(await png(384,1024)),preview:true}));
  const {width,height}=await sharp(large).metadata();
  assert.deepEqual([width,height],[192,512]);
  assert.equal((await engine('a','image_read',{data})).images[0].data,data);
  const flags=await engine('a','image_metadata',{data,include_prompts:false});
  assert.ok(!JSON.stringify(flags).includes('hidden-marker')&&!flags.import_result.parsed);
});

test('edge selection becomes the same padded block mask as the generation codec',async()=>{
  const engine=createEngine({});
  const pixels=Buffer.alloc(25*17*3);
  pixels.fill(255,7*3,8*3);
  const selection=await sharp(pixels,{raw:{width:25,height:17,channels:3}}).png().toBuffer();
  for(const padding of [0,4,16,32]){
    const mask=image(await engine('a','prepare_inpaint_mask',{data:encode(selection),padding}));
    assert.deepEqual(mask,createInpaintGenerationMask(normalizePngToRgb(selection),padding));
    const d=await sharp(mask).raw().toBuffer();
    assert.equal(d[7*3],255);
    assert.equal(d[8*3],padding?255:0);
    if(padding===4)assert.equal(d[16*3],0);
  }
  for(const padding of [-1,3,36])await assert.rejects(engine('a','prepare_inpaint_mask',{data:encode(selection),padding}));
  await assert.rejects(engine('a','prepare_inpaint_mask',{data:encode(await png(8,8,'black'))}));
});

test('approved operator files survive restart, reject other actors, hardlinks, stale IDs and path inputs',async()=>{
  const rootDir=await root();
  const data=encode(await png());
  const denied=createEngine({rootDir,approve:async()=>({approved:false})});
  await assert.rejects(denied('a','workspace_export',{data}));
  assert.deepEqual(await readdir(rootDir),[]);
  const engine=createEngine({rootDir,approve:allow});
  const {file_id,name}=await engine('a','workspace_export',{data});
  const again=createEngine({rootDir,approve:allow});
  assert.equal((await again('a','image_read',{file_id})).images[0].data,data);
  assert.equal((await again('b','list_workspace_images',{})).total,0);
  assert.equal((await again.ui('list_workspace_images')).total,0);
  await assert.rejects(again('b','workspace_read',{file_id}));
  await assert.rejects(again('a','workspace_read',{file_id:'../unapproved'}));
  await assert.rejects(again('a','workspace_export',{data,from:'binary'}));
  const [folder]=await readdir(rootDir);
  const file=path.join(rootDir,folder,name);
  await writeFile(file,await png(32,32));
  await assert.rejects(again('a','workspace_read',{file_id}));
  const outside=path.join(rootDir,'outside.png');
  await writeFile(outside,await png());
  await link(outside,path.join(rootDir,folder,'linked.png'));
  await writeFile(path.join(rootDir,folder,'damaged.zip'),Buffer.alloc(9));
  assert.equal((await again('a','list_workspace_images',{})).total,1);
});

test('pair exports retain original bytes and allow only verified PNG entries',async()=>{
  const rootDir=await root();
  const source=await png(),result=await png(64,64,'green');
  const entries=[...buildPairEntries({source,image:result,sidecar:{generation:{mode:'inpaint'}}},'example/'),{name:PAIR_FILES.readme,bytes:Buffer.from(PAIR_README)}];
  const zip=createStoredZip(entries);
  const engine=createEngine({rootDir,approve:allow,api:async(method,route,body)=>{
    assert.equal(route,'/api/background-pairs/export');assert.deepEqual(body.ids,['example']);return zip;
  }});
  const {file_id,entries:names}=await engine('a','workspace_export',{pair_ids:['example']});
  assert.deepEqual(names,['example/01_background.png','example/02_result.png']);
  assert.deepEqual(image(await engine('a','image_read',{file_id,entry:names[1]})),result);
  assert.equal((await engine('a','workspace_read',{file_id})).data,encode(zip));
  assert.equal((await engine('a','workspace_read',{file_id,offset:7,length:16})).data,encode(zip.subarray(7,23)));
  assert.equal((await engine('a','workspace_export',{pair_zip:encode(zip)})).bytes,zip.length);
  assert.equal((await engine('a','list_workspace_images',{offset:1,limit:1})).items.length,1);
  await assert.rejects(engine('a','image_read',{file_id,entry:'example/info.json'}));
  await assert.rejects(engine('a','image_read',{file_id}));
  const damaged=Buffer.from(zip);damaged[75]^=1;
  for(const invalid of [damaged,zip.subarray(0,-1),createStoredZip([...entries,{name:'../01_background.png',bytes:source}])])
    await assert.rejects(engine('a','workspace_export',{pair_zip:encode(invalid)}));
  assert.equal((await engine('a','list_workspace_images',{})).total,2);
});

test('offline image plan reads no token, calls no provider and reserves nothing',async()=>{
  let calls=0;
  const forbidden=()=>{calls++;throw Error('forbidden');};
  const service=createImageToolService({rootDir:await root(),getToken:forbidden,fetchImpl:forbidden});
  const engine=createEngine({api:async(method,route,body,actor)=>{
    assert.equal(route,'/api/image-tools/prepare');
    return service.prepare(body,actor);
  }});
  const args={tool:'lineart',data:encode(await png())};
  const result=await engine('a','image_plan',args);
  assert.ok(result.local_only&&!result.prepared_id);
  assert.equal(result.plan.cost.kind,'conditional');
  assert.equal(calls,0);
  assert.throws(()=>service.reserve(result.prepared_id,'a'));
});

test('history role and zero-based index go through the shared image resolver',async()=>{
  const bytes=await png();
  const engine=createEngine({generationStore:{async readGenerationAsset(id,role,index){
    assert.deepEqual([id,role,index],['record','variant',2]);return bytes;
  }}});
  assert.deepEqual(image(await engine('a','image_read',{history_id:'record',asset:'variant',index:2})),bytes);
  await assert.rejects(engine('a','image_read',{data:encode(bytes),index:1}));
});
