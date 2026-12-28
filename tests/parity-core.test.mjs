import test from 'node:test';
import sharp from 'sharp';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {catalog,createEngine} from '../src/automation/engine.js';
import {makeRegistry} from '../src/actions/registry.js';
import {approvalScope} from '../src/services/ai-approval.js';
import {createStudio} from '../src/studio/runtime.js';
import {createWorkspace} from '../src/automation/editor.js';
import {digest} from '../src/services/ai-receipts.js';

const action=t=>t._meta['chaessi.dev/action'];
const legacy=catalog.filter(t=>action(t).legacy);
const inputs=JSON.parse(await readFile(new URL('../src/studio/inputs.json',import.meta.url)));
const request=({request_id,review_sha256})=>({request_id,review_sha256});
const access=()=>({tools:catalog.map(t=>t.name),instance:randomUUID(),appInstance:'fixture'});
const operator='parity-core';
async function fixture(t){
  const rootDir=await mkdtemp(join(tmpdir(),'studio-core-'));
  t.after(()=>rm(rootDir,{recursive:true,force:true,maxRetries:4}));
  const state={rootDir,version:'test',clock:10000,approvals:0,writes:0,categories:[],access:access(),
    decision:async()=>({approved:true})};
  const engine=createEngine({rootDir,version:state.version,now:()=>state.clock,
    async api(method,path,body,actor){
      assert.equal(path,'/api/character-preset-categories');
      assert.equal(actor,operator);
      if(method==='GET')return {categories:structuredClone(state.categories)};
      assert.equal(method,'POST');
      await approvalScope.getStore().verify();
      state.writes++;
      state.categories.push({name:body.name,subcategories:[]});
      return {ok:true};
    },
    async approve(review){
      state.approvals++;
      assert.equal(review.actor,operator);
      assert.equal(review.name,'execute_add_category');
      assert.equal(review.effect,'write');
      return state.decision(review);
    }});
  const call=(name,args={},policy=state.access,actor=operator)=>engine(actor,name,args,policy);
  return Object.assign(state,{engine,call,review:(name='First',policy)=>call('review_add_category',{name},policy),
    execute:(r,policy,actor)=>call('execute_add_category',request(r),policy,actor)});
}

test('all retained calls have exact schemas, 38 distinct pairs and seven collision names',()=>{
  assert.deepEqual(legacy.map(t=>action(t).legacy).sort(),Object.keys(inputs).sort());
  assert.equal(legacy.length,119);
  assert.equal(legacy.filter(t=>action(t).phase==='review').length,38);
  assert.equal(legacy.filter(t=>action(t).phase==='execute').length,38);
  assert.equal(legacy.filter(t=>t.name!==action(t).legacy).length,7);
  assert(!catalog.some(t=>['receive_text','prompt_transfer'].includes(t.name)));
  for(const t of legacy){
    const {legacy:name,phase,requires}=action(t);
    assert.deepEqual(t.inputSchema,inputs[name],name);
    for(const n of requires)assert(catalog.some(x=>x.name===n&&!action(x).legacy),n);
    if(phase==='review')assert(legacy.some(x=>action(x).legacy===name.replace('review_','execute_')));
  }
});
test('draft-7 tuples, recursive input, and defaults on the selected branch',()=>{
  const actionFor=name=>makeRegistry([{...catalog.find(t=>t.name===name),effect:'read',version:'1',scope:'actor',
    models:['*'],conditions:'test',approval:'none',undo:false,execute(){}}]).resolve(name);
  const paint=actionFor('edit_artboard');
  const args={revision:0,action:{type:'stroke',layer:'canvas',tool:'brush',diameter:1,points:[{x:1,y:1}],rgba:[1,2,3,4]}};
  assert.equal(paint.prepare(args).action.space,'source');
  assert.equal(args.action.space,undefined);
  args.action.rgba[3]=256;
  assert.throws(()=>paint.prepare(args),{type:'invalid_arguments'});
  args.action.rgba.pop();
  assert.throws(()=>paint.prepare(args),{type:'invalid_arguments'});
  const change=actionFor('review_edit_workspace_image');
  const edited=change.prepare({asset:'sample.png',edit:{kind:'pixel-snap',gridX:2}});
  assert.equal(edited.edit.scale,1);
  const image=actionFor('review_image_operation');
  const property=Object.keys(image.tool.inputSchema.properties).find(k=>image.tool.inputSchema.properties[k].additionalProperties?.$ref);
  assert.ok(property);
  const job={revision:0,job_id:'test-job-001',source:{asset:'sample.png'},tool:'canvas',[property]:{nested:[false,{x:null}]}};
  assert.deepEqual(image.prepare(job)[property],job[property]);
  assert.throws(()=>image.prepare({...job,[property]:JSON.parse('{"__proto__":{}}')}),{type:'invalid_key'});
});
test('review-only has no capability and hidden dependencies stay private',async t=>{
  const f=await fixture(t);
  const restricted={...access(),tools:['category_list','review_add_category'],visibleTools:['review_add_category'],
    readOnly:true,grants:{read:['presets'],review:['presets'],execute:[]}};
  assert.deepEqual(f.engine.list(restricted).map(x=>x.name),restricted.visibleTools);
  const r=await f.review('Allowed',restricted);
  assert.deepEqual(Object.keys(r).sort(),['executable','review']);
  assert.equal(r.executable,false);
  await assert.rejects(f.call('category_list',{},restricted),{type:'permission_denied'});
  restricted.grants.review=[];
  await assert.rejects(f.review('Blocked',restricted),{type:'permission_denied'});
  await assert.rejects(f.engine.ui('review_add_category',{name:'x'}),{type:'permission_denied'});
  assert.equal(f.approvals+f.writes,0);
});
test('actor, connection, operation, hash, untrusted authorization and replay are independently rejected',async t=>{
  const f=await fixture(t),r=await f.review();
  assert.equal(r.expires,f.clock+300000);
  assert.equal(r.executable,true);
  assert.equal(r.local_approval_required,true);
  assert.equal(f.approvals+f.writes,0);
  await assert.rejects(f.execute(r,access()),{type:'invalid_request'});
  await assert.rejects(f.execute(r,f.access,'elsewhere'),{type:'invalid_request'});
  await assert.rejects(f.call('execute_add_subcategory',request(r)),{type:'invalid_request'});
  await assert.rejects(f.execute({...r,review_sha256:'0'.repeat(64)}),{type:'invalid_request'});
  await assert.rejects(f.call('execute_add_category',{...request(r),approved:true}),{type:'invalid_arguments'});
  const [one,two]=await Promise.allSettled([f.execute(r),f.execute(r)]);
  if(one.status!=='fulfilled')throw one.reason;
  assert.equal(two.reason.type,'already_consumed');
  assert.equal(one.value.committed,true);
  assert.equal(one.value.result_sha256,digest(one.value.result));
  assert.equal(f.approvals,1);
  assert.equal(f.writes,1);
  await assert.rejects(f.execute(r),{type:'already_consumed'});
});
test('capacity, expiry, changed targets, approval expiry, denial and reuse fail closed',async t=>{
  const f=await fixture(t);
  const first=await f.review();
  for(let i=1;i<32;i++)await f.review('Cat '+i);
  await assert.rejects(f.review(),{type:'too_many_reviews'});
  f.clock+=300000;
  await assert.rejects(f.execute(first),{type:'expired'});
  const target=await f.review();
  f.categories.push({name:'Other',subcategories:[]});
  await assert.rejects(f.execute(target),{type:'review_changed'});
  assert.equal(f.approvals,0);
  for(const [decision,type] of [
    [()=>({approved:false}),'approval_denied'],
    [()=>{f.clock+=300000;return {approved:true};},'expired'],
    [()=>{f.categories.push({name:'Later',subcategories:[]});return {approved:true};},'review_changed'],
    [()=>{f.access.tools=f.access.tools.filter(k=>k!=='category_add');return {approved:true};},'permission_denied']
  ]){
    const r=await f.review();
    f.decision=decision;
    await assert.rejects(f.execute(r),{type});
    f.access.tools=access().tools;
    await assert.rejects(f.execute(r),{type:'already_consumed'});
  }
  assert.equal(f.writes,0);
});
test('scope or workspace changes invalidate a review before a decision',async t=>{
  const f=await fixture(t),first=await f.review();
  const folder=join(f.rootDir,'data','presets');
  await mkdir(folder,{recursive:true});
  await writeFile(join(folder,'changed.json'),'{}');
  await assert.rejects(f.execute(first),{type:'review_changed'});
  const other=await f.review();
  await f.call('workspace_edit',{base:'new version'});
  await assert.rejects(f.execute(other),{type:'review_changed'});
  assert.equal(f.approvals+f.writes,0);
});
test('studio commit uses the actual editor revision, one checkpoint and detached draft',async t=>{
  const f=await fixture(t);
  const initial=await f.call('workspace_get');
  const before=await f.call('read_draft');
  const edits=[{type:'text',field:'positive',mode:'replace',value:'first'},
    {type:'text',field:'negative',mode:'replace',value:'second'}];
  const args={revision:before.result.revision,edits};
  await f.call('edit_draft',args);
  const next=await f.call('workspace_get');
  assert.notEqual(initial.revision,next.revision);
  assert.equal(next.preset.prompt_parts.base,'first');
  assert.equal(next.preset.prompt_parts.undesired,'second');
  await assert.rejects(f.call('edit_draft',args));
  assert.deepEqual((await f.call('workspace_undo')).preset,initial.preset);
  assert.equal((await f.call('workspace_get')).can_undo,false);
  assert.equal(f.writes+f.approvals,0);
});

import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';

test('SDK: same actor in two connections, review grant, denial, replay and one confirmed write',async t=>{
  const root=fileURLToPath(new URL('../',import.meta.url));
  const folder=await mkdtemp(join(tmpdir(),'studio-sdk-'));
  const env={SystemRoot:process.env.SystemRoot,TEMP:folder,TMP:folder,USERPROFILE:folder,HOME:folder,
    APPDATA:join(folder,'AppData','Roaming'),LOCALAPPDATA:join(folder,'AppData','Local'),
    CHAESSI_PRIVATE_TEST_PROFILE:folder,CHAESSI_USER_DATA_DIR:folder};
  for(const dir of [env.APPDATA,env.LOCALAPPDATA])await mkdir(dir,{recursive:true});
  let external=0;
  const forbid='data:text/javascript,'+encodeURIComponent("globalThis.fetch=async()=>{process.send({channel:'unexpected-external'});throw Error('External request blocked')};");
  const child=fork(join(root,'server.mjs'),[],{cwd:root,execArgv:['--import',new URL('./mock-401r.mjs',import.meta.url).href,'--import',forbid],
    env:{...env,CHAESSI_ELECTRON_SERVER:'1',PORT:'0'},silent:true,windowsHide:true});
  const clients=[],decisions=[];
  let approve=false,pause=false;
  const exit=once(child,'exit');
  t.after(async()=>{
    await Promise.all(clients.map(c=>c.close()));
    if(child.connected)child.disconnect();
    await exit;
    await rm(folder,{recursive:true,force:true,maxRetries:4});
  });
  child.on('message',m=>{
    if(m?.channel==='unexpected-external')external++;
    if(m?.channel!=='ai-approval')return;
    decisions.push(m.name);
    if(pause)return;
    child.send({channel:'ai-approval-result',id:m.id,digest:m.digest,approved:approve});
  });
  await once(child,'message',{signal:AbortSignal.timeout(60000)});
  const connect=async extra=>{
    const c=new Client({name:'studio-core',version:'1.0.0'});
    clients.push(c);
    await c.connect(new StdioClientTransport({command:process.execPath,args:[join(root,'mcp/server.mjs'),'--actor',operator,...extra],cwd:folder,env}));
    const names=[];
    let cursor;
    do{
      const page=await c.listTools(cursor?{cursor}:undefined);
      names.push(...page.tools.map(t=>t.name));cursor=page.nextCursor;
    }while(cursor);
    const raw=(name,args)=>c.callTool({name,arguments:args});
    const call=async(name,args={})=>{
      const value=await raw(name,args);
      if(value.isError)assert.fail(name+': '+value.content[0].text.slice(0,210));
      return value.structuredContent;
    };
    return {names,raw,call};
  };
  const a=await connect([]),b=await connect([]),scoped=await connect(['--read=presets','--review=presets']);
  assert.deepEqual(a.names,catalog.map(t=>t.name));
  assert.deepEqual((await a.call('get_status')).result.tools,a.names);
  assert(!scoped.names.includes('category_add'));
  assert(scoped.names.includes('review_add_category'));
  assert(!scoped.names.includes('execute_add_category'));
  const input={name:'Synthetic Core Category'};
  const check=await scoped.call('review_add_category',input);
  assert.equal(check.executable,false);
  const first=request(await a.call('review_add_category',input));
  assert.equal((await b.raw('execute_add_category',first)).isError,true);
  assert.deepEqual(decisions,[]);
  assert.equal((await a.raw('execute_add_category',first)).isError,true);
  assert.deepEqual(decisions,['execute_add_category']);
  approve=true;
  assert.equal((await a.raw('execute_add_category',first)).isError,true);
  const second=request(await a.call('review_add_category',input));
  const value=await a.call('execute_add_category',second);
  assert.equal(value.committed,true);
  assert.equal(value.result.saved,true);
  assert.equal((await a.raw('execute_add_category',second)).isError,true);
  assert.deepEqual(decisions,['execute_add_category','execute_add_category']);
  t.diagnostic('full='+a.names.length+' review-only='+scoped.names.length+' user decisions='+decisions.length);
  // Prepare only synthetic local inputs. Neither the application nor any SDK
  // client has a provider token and all provider fetches throw in this process.
  await a.call('workspace_edit',{base:'synthetic sky',params:{seed:23}});
  const png=await sharp({create:{width:128,height:128,channels:4,background:'#efa934'}}).png().toBuffer();
  const file=await a.call('workspace_export',{data:png.toString('base64')});
  const reviewOnly=await connect(['--read-only','--read=settings,images,wildcards,history','--review=history']);
  const initial=await a.call('workspace_get');
  const before=[...decisions];
  for(const [name,args] of [
    ['generate_image',{revision:0,job_id:'core-mock-001',model:'nai-diffusion-5-full',mode:'text-to-image'}],
    ['image_operation',{revision:0,job_id:'core-mock-002',source:{asset:file.name},tool:'bg-removal',settings:{}}]
  ]){
    assert.ok(reviewOnly.names.includes('review_'+name),name);
    assert.ok(!reviewOnly.names.includes('execute_'+name));
    const preview=await reviewOnly.call('review_'+name,args);
    assert.equal(preview.executable,false);
    assert.equal(preview.request_id,undefined);
    assert.equal(preview.review.generation_available,false);
    assert.equal(preview.review.operation,name);
    assert.equal(preview.review.job_id,args.job_id);
    assert.equal(typeof preview.review.max_anlas,'number');
    assert.ok(preview.review.snapshot_sha256);
    assert.equal((await reviewOnly.raw('execute_'+name,second)).isError,true);
    t.diagnostic(name+' review only, no approval or external request, estimate='+preview.review.max_anlas);
  }
  assert.deepEqual((await a.call('job_status')).jobs,[]);
  assert.deepEqual(await a.call('workspace_get'),initial);
  assert.deepEqual(decisions,before);
  assert.equal(external,0);
  const pending=[];
  for(let i=0;i<32;i++)pending.push(await b.call('review_add_category',{name:'Pending '+i}));
  assert.equal(new Set(pending.map(v=>v.request_id)).size,32);
  assert.equal((await b.raw('review_add_category',{name:'Overflow'})).isError,true);
  assert.deepEqual(decisions,before);
  // A pending approval holds the authenticated connection across callbacks.
  // Revoking it in the isolated managed policy must still prevent a write.
  pause=true;
  const decision=once(child,'message',{signal:AbortSignal.timeout(30000)});
  const attempt=b.raw('execute_add_category',request(pending[0]));
  const [m]=await decision;
  assert.equal(m.channel,'ai-approval');
  const policy=join(folder,'ai-connections.json');
  await writeFile(policy,JSON.stringify({format:1,targets:{},blocked:[operator]}));
  child.send({channel:'ai-approval-result',id:m.id,digest:m.digest,approved:true});
  assert.equal((await attempt).isError,true);
  await writeFile(policy,JSON.stringify({format:1,targets:{},blocked:[]}));
  assert.equal((await b.raw('execute_add_category',request(pending[0]))).isError,true);
  const namesAfter=(await a.call('category_list')).categories.map(c=>c.name);
  assert(!namesAfter.includes('Pending 0'));
  assert(namesAfter.includes(input.name));
  const fresh=await b.call('review_add_category',{name:'Slot returned'});
  assert.equal(fresh.executable,true);
  t.diagnostic('32 pending via SDK; overflow blocked; connection revoked after prompt; no mutation or replay');
});

test('a review cannot change the actor workspace, issue a mutation, re-enter a wrapper or forge approval',async t=>{
  const f=await fixture(t);
  const ws=createWorkspace(),original=structuredClone(ws);
  const byName=new Map(catalog.map(tool=>[tool.name,{tool}]));
  const entry=byName.get('review_add_category');
  const blocked=async()=>assert.fail('side effect was dispatched');
  const invoke=createStudio({list:()=>catalog,resolve:n=>byName.get(n)},{rootDir:f.rootDir,approve:blocked});
  const args={ctx:{rootDir:f.rootDir,actor:operator,ws,api:blocked},access:access(),entry,nested:blocked,
    phase:'review',data:{name:'Probe'},executeName:'execute_add_category',reviewName:entry.tool.name};
  const op={name:'add_category',effect:'write',requires:['category_add','category_list'],review:async(_,ctx)=>{
    ctx.ws.preset.prompt_parts.base='not committed';
    assert.equal(ctx.approve,undefined);
    await assert.rejects(ctx.commitDraft({preset:ctx.ws.preset,expected_revision:'untrusted'}),{type:'permission_denied'});
    await assert.rejects(ctx.call('category_add',{name:'bad'}),{type:'permission_denied'});
    await assert.rejects(ctx.call('execute_add_category',{}),{type:'permission_denied'});
    await assert.rejects(ctx.api('POST','/api/character-preset-categories',{name:'bad'}),{type:'permission_denied'});
    await assert.rejects(ctx.api('GET','/api/novelai/account-usage'),{type:'permission_denied'});
    return {preview_png:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAF/gL+3MxZ5wAAAABJRU5ErkJggg=='};
  }};
  const response=await invoke({...args,op});
  assert.equal(response.images[0].data,response.review.preview_png);
  assert.deepEqual(ws,original);
});
