import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {randomBytes,randomUUID} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {dispatchConnection} from '../mcp/connection.mjs';
import {APP_VERSION} from '../src/state/build-version.js';
import {NOVELAI_V5_CURATED_MODEL as curated,NOVELAI_V5_FULL_MODEL as full} from '../src/state/model-profiles.js';
import {createDefaultPreset} from '../src/state/preset-schema.js';
import {createEngine} from '../src/automation/engine.js';

function paths(args,out,prefix=''){
  if(Array.isArray(args))for(const value of args)paths(value,out,prefix+'[]');
  else if(args && typeof args==='object') for(const [key,value] of Object.entries(args)){
    const path=prefix?prefix+'.'+key:key;
    out.add(path);
    paths(value,out,path);
  }
}
export async function exerciseStudio(f,actor,png,text){
  const {rootDir:profile,records,history,store}=f;
  const appInstance=randomUUID(),secret=randomBytes(32).toString('hex'),approvals=[];
  const execute=createEngine({rootDir:profile,appInstance,version:APP_VERSION,api:f.api,generationStore:f.generationStore,
    approve:async event=>{approvals.push(event.name);return {approved:true};}});
  const wire=['studio_manual','read_draft','edit_draft','draft_history','load_draft','review_save_draft',
    'execute_save_draft','load_history_draft','import_draft','open_full_editor','get_status','workspace_edit'];
  const server=createServer(async(req,res)=>{
    try{
      assert.equal(req.url,'/api/automation');
      assert.equal(req.headers.authorization,'Bearer '+secret);
      let body='';for await(const chunk of req)body+=chunk;
      const input=JSON.parse(body);
      assert.equal(input.actor,actor);
      assert.ok([...wire,'@list','@probe','@capabilities'].includes(input.name));
      const result=await dispatchConnection({...input,execute,profile,appInstance,appVersion:APP_VERSION});
      res.end(JSON.stringify({ok:true,result}));
    }catch(error){
      res.writeHead(400);res.end(JSON.stringify({ok:false,error:{type:error.type??'fixture',message:error.message}}));
    }
  });
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const client=new Client({name:'help-parity',version:'1.0.0'});
  try{
    await writeFile(join(profile,'automation-public-endpoint.json'),JSON.stringify({instance:appInstance,secret,port:server.address().port}));
    const entry=fileURLToPath(new URL('../mcp/server.mjs',import.meta.url));
    const env={CHAESSI_PRIVATE_TEST_PROFILE:profile,TEMP:profile,TMP:profile,APPDATA:profile,LOCALAPPDATA:profile,USERPROFILE:profile,HOME:profile};
    await client.connect(new StdioClientTransport({command:process.execPath,args:[entry,'--actor',actor],env}));
    const {tools}=await client.listTools();
    for(const n of wire)assert.ok(tools.some(t=>t.name===n),n);
    const seen=new Map();
    let count=0,rejected=0;
    async function run(name,args={},negative=false){
      const response=await client.callTool({name,arguments:args});
      if(negative){assert.equal(response.isError,true,name);rejected++;return;}
      assert.ok(!response.isError,name+' '+response.content[0]?.text?.slice(0,350));
      const key=name==='studio_manual'?'manual':name;
      if(!seen.has(key))seen.set(key,new Set());
      paths(args,seen.get(key));count++;
      return response.structuredContent;
    }
    const call=async(...args)=>(await run(...args)).result;
    const status=await call('get_status');
    assert.deepEqual(status.tools,tools.map(t=>t.name));
    assert.equal(status.app_version,APP_VERSION);
    async function compareCapabilities(connection,result){
      const resource=await connection.readResource({uri:'chaessi://session/capabilities'});
      const capability=JSON.parse(resource.contents[0].text);
      for(const field of ['app_version','transport','profile_sha256','grants','generation_enabled','external_access','approval_lifetime_sec','tools'])
        assert.deepEqual(result[field],capability[field],field);
    }
    await compareCapabilities(client,status);
    const limited=new Client({name:'help-readonly',version:'1.0.0'});
    try{
      await limited.connect(new StdioClientTransport({command:process.execPath,
        args:[entry,'--actor',actor,'--read-only','--read=presets','--character=card'],env}));
      const allowed=await limited.listTools();
      const reply=await limited.callTool({name:'get_status',arguments:{}});
      assert.ok(!reply.isError);
      const result=reply.structuredContent.result;
      await compareCapabilities(limited,result);
      assert.deepEqual(result.tools,allowed.tools.map(t=>t.name));
      assert.equal(result.generation_enabled,false);assert.equal(result.grants.character,'card');
      assert.equal(result.tools.includes('edit_draft'),false);
      assert.equal((await limited.callTool({name:'read_draft',arguments:{}})).isError,true);
    }finally{await limited.close();}
    for(const language of ['ko','en','ja']){
      const toc=await call('studio_manual',{language});
      const chapter=toc.chapters[0].id;
      assert.ok(toc.chapters[0].image_ids.length);
      const doc=await call('studio_manual',{language,chapter});
      assert.equal(doc.chapters.length,1);assert.equal(doc.chapters[0].id,chapter);assert.ok(doc.chapters[0].body.length);
    }
    let revision=(await call('read_draft')).revision;
    assert.equal(revision,0);
    await run('workspace_edit',{base:'native'});
    await run('edit_draft',{revision,edits:[text('stale')]},true);
    const fresh=await call('read_draft');
    assert.equal(fresh.preset.prompt_parts.base,'native');assert.equal(fresh.revision,1);
    revision=fresh.revision;
    const change=async(name,data)=>{
      const result=await call(name,{revision,...data});
      assert.equal(result.revision,revision+1);revision=result.revision;
      return result.preset;
    };
    const batch=(...edits)=>change('edit_draft',{edits});
    const configure=patch=>batch({type:'settings',patch});
    const base='🌻, red';
    const card={name:'one',enabled:true,prompt:'p',undesired:'n',position_mode:'custom',centers:[{x:.2,y:.5},{x:.6,y:1}]};
    const first=await batch(text(base),text('!',{mode:'append',selection:{value:base,start:2,end:7,direction:'backward'}}),
      {type:'insert',index:0,card},{type:'insert',index:1,card:{name:'two'}},text('negative',{field:'negative',index:1}));
    assert.equal(first.prompt_parts.base,'🌻!, red');
    const [one,two]=first.prompt_parts.characters;
    for(const [k,v] of Object.entries(card))assert.deepEqual(one[k],v);
    assert.equal(two.undesired,'negative');
    const patch={name:'edited',enabled:false,prompt:'snow',undesired:'ice',position_mode:'auto',centers:[{x:.7,y:.1}]};
    const second=await batch({type:'move',index:0,to:1},{type:'slot',index:1,patch},
      text('*',{mode:'append',selection:{value:first.prompt_parts.base,start:2,end:3,direction:'forward'}}));
    assert.equal(second.prompt_parts.base,'🌻!*, red');
    assert.equal(second.prompt_parts.characters[1].id,one.id);
    for(const [k,v] of Object.entries(patch))assert.deepEqual(second.prompt_parts.characters[1][k],v);
    const positions=[{x:0,y:1},{x:.2,y:.3}];
    for(const mode of ['custom','auto']){
      const next=await batch({type:'position',mode,positions});
      next.prompt_parts.characters.forEach((c,i)=>{
        assert.equal(c.position_mode,mode);assert.deepEqual(c.centers,[positions[i]]);
      });
    }
    const final=await batch({type:'remove',index:0},text('tag',{index:0,mode:'append'}),
      text('A',{mode:'append',selection:{value:second.prompt_parts.base,start:0,end:0,direction:'none'}}));
    assert.equal(final.prompt_parts.base,'A🌻!*, red');
    assert.equal(final.prompt_parts.characters.length,1);assert.equal(final.prompt_parts.characters[0].prompt,'snow\ntag');
    const before=await change('draft_history',{direction:'undo'});assert.equal(before.prompt_parts.characters.length,2);
    assert.deepEqual((await change('draft_history',{direction:'redo'})).prompt_parts,final.prompt_parts);
    await run('edit_draft',{revision,edits:[text('bad'),{type:'remove',index:3}]},true);
    await run('edit_draft',{revision,edits:Array(129).fill(text('too many'))},true);
    assert.deepEqual((await call('read_draft')).preset.prompt_parts,final.prompt_parts);
    assert.equal((await batch(...Array(128).fill(text('128')))).prompt_parts.base,'128');
    const params={raw:false,model:full,width:832,height:1216,steps:18,scale:5,cfg_rescale:.3,
      sampler:'k_euler',seed:123,extra_noise_seed:8,noise_schedule:'karras',ucPreset:2,
      effort:'high',qualityPreset:'standard',transparentBackground:false,dataset:'anime',n_samples:1};
    const configured=await configure(params);
    for(const [k,v] of Object.entries(params))assert.equal(configured.params[k],v,k);
    for(const [i,sampler] of ['k_euler_ancestral','k_euler','k_dpmpp_2s_ancestral','k_dpmpp_2m_sde','k_dpmpp_2m','k_dpmpp_sde'].entries()){
      const patch={sampler,seed:null,extra_noise_seed:null,ucPreset:i%5,qualityPreset:['none','light','standard'][i%3],
        dataset:i%2?'anime':'furry',transparentBackground:i%2===0,raw:i%2===0};
      const p=await configure(patch);
      for(const [k,v] of Object.entries(patch))assert.equal(p.params[k],v,k);
    }
    const load=(kind,id,opts={})=>change('load_draft',{kind,id,...opts});
    records.set('/api/character-presets/c',{name:'stored',prompt:'hat',undesired:'scarf'});
    records.set('/api/base-prompts/b',{prompt:'day'});
    records.set('/api/undesired-prompts/n',{undesired:'rain'});
    records.set('/api/params-presets/s',{params:{seed:987,raw:true}});
    assert.equal((await load('character','c',{index:0,mode:'append'})).prompt_parts.characters[0].prompt,'snow\ntag\nhat');
    assert.equal((await load('character','c',{index:0,mode:'replace'})).prompt_parts.characters[0].undesired,'scarf');
    assert.equal((await load('base','b',{mode:'append'})).prompt_parts.base,'128\nday');
    assert.equal((await load('negative','n')).prompt_parts.undesired,'rain');
    assert.equal((await load('settings','s')).params.seed,987);
    const {item,bytes}=await png(f.ctx);
    const exportImage=data=>f.ctx.call('workspace_export',{data:data.toString('base64')});
    const jpeg=await exportImage(await sharp(bytes).jpeg().toBuffer());
    const webp=await exportImage(await sharp(bytes).webp().withXmp(JSON.stringify({model:full,input:'from webp',parameters:{seed:29}})).toBuffer());
    for(const image of [jpeg,webp]){
      const review=await run('review_save_draft',{revision,name:'preview',thumbnail:image.name});
      assert.equal(review.review.thumbnail_sha256,image.sha256);
      assert.equal(f.writes.length,0);assert.equal(approvals.length,0);
    }
    const save=async options=>{
      const input={revision,...options};
      const review=await run('review_save_draft',input);
      assert.equal(review.review.name,input.name);assert.equal(review.executable,true);
      assert.equal(approvals.length,f.writes.length);
      const {request_id,review_sha256}=review;
      const saved=await run('execute_save_draft',{request_id,review_sha256});
      assert.equal(saved.committed,true);
      assert.equal((await store.getPreset(saved.result.id)).metadata.name,input.name);
      return saved.result.id;
    };
    const id=await save({name:'card',category:'winter',thumbnail:item.name});
    assert.equal((await load('full',id)).metadata.id,id);
    assert.equal(await save({name:'new',replace_id:id}),id);
    assert.equal(approvals.length,2);assert.equal(f.writes.length,2);
    const apply={applyBasePrompt:true,applyParams:false,applyUndesired:false,applyCharacters:false};
    const metadata=JSON.stringify({model:full,input:'from json',parameters:{seed:10}});
    const imported=await change('import_draft',{apply,metadata});
    assert.equal(imported.prompt_parts.base,'from json');assert.equal(imported.params.seed,987);
    const wp=await change('import_draft',{apply,asset:webp.name});
    assert.equal(wp.prompt_parts.base,'from webp');
    await run('import_draft',{revision,apply,asset:jpeg.name},true);
    const picture=await change('import_draft',{apply:{...apply,applyParams:true,applyCharacters:true,applyUndesired:true},asset:item.name});
    assert.equal(picture.prompt_parts.base,'from png');assert.equal(picture.params.seed,12);
    await run('import_draft',{revision,apply,asset:item.name,metadata},true);
    const snapshot=createDefaultPreset({params:{model:full,seed:100,steps:21}});
    snapshot.prompt_parts.base='rendered';
    history.set('h',{generation:{model:full,seed:77,steps:19,raw:true},internal_preset:snapshot});
    for(const part of ['seed','settings','work']){
      const p=await change('load_history_draft',{id:'h',part});
      assert.equal(p.params.seed,77);assert.equal(p.prompt_parts.base,part==='work'?'rendered':'from png');
      if(part==='settings')assert.equal(p.params.steps,19);
    }
    assert.equal((await configure({effort:'medium',raw:false})).params.effort,'medium');
    await run('edit_draft',{revision,edits:[text('denied',{field:'negative'})]},true);
    assert.equal((await configure({model:curated,raw:true})).params.model,curated);
    await run('open_full_editor',{revision,confirm:false},true);
    const resumed=await change('open_full_editor',{confirm:true});
    assert.equal(resumed.params.model,full);assert.equal(resumed.params.effort,'medium');
    assert.equal(resumed.params.raw,false);assert.equal(resumed.raw,false);
    const report=[...seen].filter(([name])=>name!=='workspace_edit').map(([name,fields])=>({
      name,fields:[...fields].sort(),evidence:'tests/parity-help-sdk.mjs · tests/parity-help.test.mjs · parity/help/sdk.log'
    }));
    assert.equal(report.length,11);
    if(process.env.CHAESSI_PARITY_HELP_REPORT==='1')await writeFile(join(tmpdir(),'fields.json'),JSON.stringify(report,null,2));
    console.log({tools:tools.length,count,rejected,approvals:approvals.length,paths:report.reduce((s,row)=>s+row.fields.length,0)});
  }finally{await client.close();server.close();}
}
