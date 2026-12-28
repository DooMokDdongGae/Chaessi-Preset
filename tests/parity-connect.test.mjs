import test from 'node:test';
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {tmpdir} from 'node:os';
import {mkdir,mkdtemp,readFile,writeFile,rm,rename} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {catalog} from '../src/automation/engine.js';
import {allowed,parseGrants,connectionAccess} from '../mcp/connection.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const policy={readOnly:false,tools:null};
const names=arr=>arr.map(t=>t.name);
const uri='chaessi://session/capabilities';
const actor='River-27';
const scoped=(...flags)=>({...policy,grants:parseGrants(flags)});
const permits=(flags)=>names(allowed(catalog,scoped(...flags)));
const review='studio_review_composite_inpaint';
const execute='studio_execute_composite_inpaint';
const pair=['--read=images','--review=images','--execute=images'];
const collision=['inspect_tags','plan_references','list_workspace_images','review_composite_inpaint','execute_composite_inpaint','manual','job_status'];

test('read, review, execute, session, dependencies and character restrictions',async()=>{
  const inputs=JSON.parse(await readFile(path.join(root,'src/studio/inputs.json')));
  const original=Object.keys(inputs).map(n=>collision.includes(n)?'studio_'+n:n);
  assert.equal(original.length,119);
  const full=names(allowed(catalog,policy));
  assert.deepEqual(full,names(catalog));
  assert.equal(full.length,94+119);
  assert.ok(!full.includes('receive_text'));
  for(const n of [...collision,...original])assert.ok(full.includes(n),n);
  for(const invalid of [['--review=images'],['--read=images','--execute=images'],['--read=bad'],
    ['--read=images','--character=x'],['--read=images','--read=images'],['--read=presets','--review=presets','--character=x']]){
    assert.throws(()=>parseGrants(invalid),{type:'invalid_policy'});
  }
  const limited=names(allowed(catalog,{...policy,readOnly:true}));
  assert.ok(!limited.some(n=>/^(studio_)?(review|execute)_/.test(n)));
  assert.ok(!limited.includes('edit_draft'));
  assert.ok(!permits(pair.slice(0,1)).includes(review));
  assert.ok(permits(pair.slice(0,2)).includes(review));
  assert.ok(!permits(pair.slice(0,2)).includes(execute));
  assert.ok(permits(pair).includes(execute));
  const readReview=names(allowed(catalog,{...scoped(...pair),readOnly:true}));
  assert.ok(readReview.includes(review) && !readReview.includes(execute));
  const single=permits(['--read=presets','--character=only-card']);
  assert.deepEqual(single.sort(),['get_preset','get_status','status']);
  const partial=['--read=history,images,settings,wildcards','--review=history','--execute=history'];
  assert.ok(permits(partial).includes('review_generate_image'));
  assert.ok(!permits(partial).includes('execute_generate_image'));
  assert.ok(!permits(['--read=history','--review=history']).includes('review_generate_image'));
  const paid=permits([partial[0],'--review=history,wildcards','--execute=history,wildcards']);
  assert.ok(paid.includes('execute_generate_image') && paid.includes('execute_image_operation'));
  for(const tool of catalog){
    const action=tool._meta['chaessi.dev/action'];
    if(!action.legacy)continue;
    for(const required of action.requires) {
      assert.ok(!connectionAccess(catalog,{...policy,tools:full.filter(n=>n!==required)}).visibleTools.includes(tool.name),tool.name+' requires '+required);
    }
    if(action.phase==='execute'){
      const reviewName=tool.name.replace('execute_','review_');
      assert.ok(!connectionAccess(catalog,{...policy,tools:full.filter(n=>n!==reviewName)}).visibleTools.includes(tool.name));
    }
  }
});

async function fixture(t,queue=false){
  const profile=await mkdtemp(path.join(tmpdir(),'parity-connect-'));
  const env={SystemRoot:process.env.SystemRoot,TEMP:profile,TMP:profile,USERPROFILE:profile,HOME:profile,
    APPDATA:profile,LOCALAPPDATA:profile,CHAESSI_PRIVATE_TEST_PROFILE:profile,CHAESSI_USER_DATA_DIR:profile};
  const child=fork(path.join(root,'server.mjs'),[],{cwd:root,windowsHide:true,silent:true,
    execArgv:queue?['--import',new URL('queue402-provider.mjs',import.meta.url).href]:[],
    env:{...env,PORT:'0',CHAESSI_ELECTRON_SERVER:'1',...(queue?{NAI_ACCESS_TOKEN:'synthetic-queue-fixture'}:{})}});
  child.stderr.pipe(process.stderr);
  const exited=once(child,'exit'),clients=[],decisions=[],calls=[];
  let approve=async()=>true;
  child.on('message',async m=>{
    if(m.channel==='synthetic-provider')calls.push(m.tag);
    if(m.channel!=='ai-approval')return;
    decisions.push(m.name);
    const approved=await approve();
    child.send({channel:'ai-approval-result',id:m.id,digest:m.digest,approved});
  });
  t.after(async()=>{
    await Promise.all(clients.map(c=>c.close()));
    if(child.connected && queue)child.kill();
    else if(child.connected)child.disconnect();
    await exited;
    await rm(profile,{force:true,recursive:true,maxRetries:4});
  });
  await once(child,'message',{signal:AbortSignal.timeout(30000)});
  const {secret}=JSON.parse(await readFile(path.join(profile,'automation-public-endpoint.json')));
  const dir=path.join(profile,'media-'+createHash('sha256').update(actor).digest('hex'));
  await mkdir(dir,{recursive:true});
  for(const [file,background] of [['base','blue'],['foreground','orange'],['mask','white']]){
    await sharp({create:{width:64,height:64,channels:4,background}}).png().toFile(path.join(dir,file+'.png'));
  }
  async function manage(access,blocked=[]){
    const file=path.join(profile,'ai-connections.json');
    await writeFile(file+'.tmp',JSON.stringify({format:1,blocked,targets:access?{other:{managed:true,actor,access}}:{}}));
    await rename(file+'.tmp',file);
  }
  async function connect(flags=[],user=actor,extra={}){
    const c=new Client({name:'parity-test',version:'1.0.0'});
    clients.push(c);
    await c.connect(new StdioClientTransport({cwd:profile,command:process.execPath,
      args:[path.join(root,'mcp/server.mjs'),'--actor',user,...flags],env:{...env,...extra}}));
    const raw=(name,args={})=>c.callTool({name,arguments:args});
    const call=async(name,args)=>{
      const reply=await raw(name,args);
      assert.ok(!reply.isError,name+' '+reply.content[0].text.slice(0,300));
      return reply.structuredContent;
    };
    const denied=async(name,args)=>{
      const reply=await raw(name,args);
      assert.ok(reply.isError,name);
      const error=JSON.parse(reply.content[0].text);
      assert.ok(error.error && !reply.content[0].text.includes(secret));
      return error.type;
    };
    const list=async()=>{
      const tools=[],seen=new Set();
      let cursor;
      do{
        assert.ok(!seen.has(cursor));seen.add(cursor);
        const page=await c.listTools({cursor});
        tools.push(...page.tools);
        cursor=page.nextCursor;
      }while(cursor);
      return names(tools);
    };
    const capabilities=async()=>{
      const item=(await c.readResource({uri})).contents[0];
      assert.equal(item.uri,uri);
      assert.equal(item.mimeType,'application/json');
      assert.ok(!item.text.includes(secret) && !item.text.includes(path.basename(profile)));
      assert.doesNotMatch(item.text,/secret|access_token|Authorization/);
      const info=JSON.parse(item.text);
      assert.deepEqual(info.tools,await list());
      assert.equal(info.actor,user);
      assert.equal(info.transport,'stdio');
      assert.equal(info.approval_lifetime_sec,300);
      assert.match(info.profile_sha256,/^[0-9a-f]{64}$/);
      return info;
    };
    return {c,raw,call,denied,list,capabilities};
  }
  return {connect,manage,decisions,decide:fn=>{approve=fn;},calls,release:()=>child.send('release')};
}

const input={asset:'base.png',overlay:'foreground.png',mask:'mask.png'};
const token=({request_id,review_sha256})=>({request_id,review_sha256});
test('SDK capabilities, managed registration change and denied aliases', {timeout:150000},async t=>{
  const {connect,manage,decisions}=await fixture(t);
  const reader=await connect(['--read-only']);
  const status=await reader.call('status');
  const cap=await reader.capabilities();
  assert.equal((await reader.c.listResources()).resources[0].uri,uri);
  await assert.rejects(reader.c.readResource({uri:uri+'/other'}));
  assert.deepEqual(cap.tools,status.tools);
  assert.deepEqual(cap.grants.execute,[]);
  assert.deepEqual(cap.grants.review,[]);
  assert.equal(cap.generation_enabled,false);
  assert.equal(cap.external_access,false);
  assert.equal(cap.mcp_instance,status.mcp_instance);
  const get=(await reader.call('get_status')).result;
  assert.deepEqual(get.tools,cap.tools);
  for(const key of Object.keys(get))assert.deepEqual(cap[key],get[key],key);
  assert.equal(await reader.denied(review,input),'permission_denied');
  assert.equal(await reader.denied('review_composite_inpaint',input),'permission_denied');
  const preview=await connect(pair.slice(0,2));
  const rights=await preview.capabilities();
  assert.deepEqual(rights.grants.review,['images']);
  assert.ok(!rights.tools.includes('workspace_read') && !rights.tools.includes(execute));
  const plan=await preview.call(review,input);
  assert.equal(plan.executable,false);
  assert.ok(!plan.request_id && !plan.review_sha256);
  await preview.denied('workspace_read');
  const filter=await connect([],actor,{CHAESSI_MCP_TOOLS:'status,studio_manual'});
  assert.deepEqual((await filter.capabilities()).tools,['status']);
  assert.equal(await filter.denied('studio_manual',{language:'ko'}),'permission_denied');
  const specific=await connect(['--read=presets','--character=only-card']);
  assert.equal(await specific.denied('get_preset',{kind:'character',id:'other-card'}),'permission_denied');
  assert.equal(await specific.denied('get_preset',{kind:'full',id:'only-card'}),'permission_denied');
  const full=await connect();
  const original=await full.capabilities();
  await manage({...policy,readOnly:true});
  assert.deepEqual((await full.capabilities()).tools,cap.tools);
  assert.equal(await full.denied(review,input),'permission_denied');
  await manage(scoped(...pair.slice(0,2)));
  assert.equal((await full.call(review,input)).executable,false);
  await manage(null);
  const restored=await full.capabilities();
  assert.deepEqual(original,restored);
  assert.equal(decisions.length,0);
});

test('SDK all seven collisions, immutable review binding, nested preview and one-time consent',{timeout:150000},async t=>{
  const {connect,decisions,decide,manage}=await fixture(t);
  const a=await connect(),b=await connect(),other=await connect([],'River-28');
  const cap=await a.capabilities();
  assert.deepEqual(cap.tools,names(catalog));
  const status=(await a.call('get_status')).result;
  for(const key of Object.keys(status))assert.deepEqual(cap[key],status[key],key);
  assert.notEqual(cap.mcp_instance,(await b.capabilities()).mcp_instance);
  assert.ok((await a.call('studio_inspect_tags',{text:'  sky, sky'})).result);
  assert.ok((await a.call('studio_manual',{language:'ko'})).result.chapters.length);
  assert.ok((await a.call('studio_list_workspace_images')).result.items.length>=3);
  const display=await a.raw('view_workspace',{asset:'base.png'});
  assert.ok(!display.isError,display.content[0].text.slice(0,160));
  const png=display.structuredContent.result.preview_png;
  assert.match(png,/^iVBORw0KGgo/);
  assert.deepEqual(display.content.filter(x=>x.type==='image').map(x=>x.data),[png]);
  assert.ok(!display.content[0].text.includes(png));
  const missing=await a.denied('studio_job_status',{job_id:'missing-1234'});
  assert.ok(['not_found','job_not_found'].includes(missing),missing);
  const request=await a.call(review,input);
  assert.ok(request.executable && request.local_approval_required);
  const key=token(request);
  await b.denied(execute,key);
  await other.denied(execute,key);
  await a.denied(execute,{...key,request_id:randomUUID()});
  await a.denied(execute,{...key,review_sha256:'0'.repeat(64)});
  assert.equal(decisions.length,0);
  const committed=await a.call(execute,key);
  assert.equal(committed.committed,true);
  assert.equal(committed.review_sha256,key.review_sha256);
  assert.equal(decisions.length,1);
  await a.denied(execute,key);
  assert.equal(decisions.length,1);
  const pending=await a.call(review,input);
  decide(async()=>{await manage({...policy,readOnly:true});return true;});
  assert.equal(await a.denied(execute,token(pending)),'permission_denied');
  assert.equal(decisions.length,2);
  await manage(null);
  decide(async()=>true);
  const staged=await a.call('review_save_reference',{name:'Fixture',scope:'single',
    cards:[{asset:'base.png',type:'character',strength:0.6,fidelity:0.8,enabled:true}]});
  const {id,version}=(await a.call('execute_save_reference',token(staged))).result;
  const planned=await a.call('studio_plan_references',{id,version,model:'nai-diffusion-5-full',mode:'text-to-image',effort:'high'});
  assert.equal(planned.result.active,1);
  assert.equal(planned.result.generation_enabled,false);
});

test('SDK shared queue rechecks each submitting actor after approval and during a managed disconnect',{timeout:120000},async t=>{
  const {connect,manage,decisions,decide,calls,release}=await fixture(t,true);
  const other='River-28';
  const a=await connect(),b=await connect([],other,{CHAESSI_MCP_TOOLS:'workspace_edit,generation_submit,job_status'});
  const edit=(c,base)=>c.call('workspace_edit',{base,params:{width:64,height:64}});
  const submit=(c,request_id)=>c.call('generation_submit',{request_id});
  const finish=async(c,{id})=>{
    for(let i=0;i<100;i++){
      const job=await c.call('job_status',{id});
      if(!['queued','running'].includes(job.status))return job;
      await delay(100);
    }
    assert.fail('Mock job did not finish');
  };
  await manage(policy);
  await edit(a,'QUEUE_A');
  await edit(b,'QUEUE_B');
  const running=await submit(a,'same');
  for(let i=0;i<300 && !calls.length;i++)await delay(50);
  assert.deepEqual(calls,['QUEUE_A']);
  const permitted=await submit(b,'same');
  assert.notEqual(running.id,permitted.id);
  await edit(a,'QUEUE_C');
  const revoked=await submit(a,'revoked');
  await manage({...policy,readOnly:true});
  release();
  assert.equal((await finish(a,running)).status,'completed');
  assert.equal((await finish(b,permitted)).status,'completed');
  const refused=await finish(a,revoked);
  assert.equal(refused.status,'failed');
  assert.equal(refused.error.type,'permission_denied');
  assert.deepEqual(calls,['QUEUE_A','QUEUE_B']);
  assert.equal(await b.denied('job_status',{id:running.id}),'job_not_found');
  await manage(policy);
  decide(async()=>{await manage(null,[actor]);return true;});
  assert.equal(await a.denied('generation_submit',{request_id:'disconnect'}),'permission_denied');
  assert.deepEqual(await a.list(),[]);
  assert.equal(decisions.length,4);
  assert.deepEqual(calls,['QUEUE_A','QUEUE_B']);
  assert.deepEqual((await b.list()).sort(),['generation_submit','job_status','workspace_edit']);
});
