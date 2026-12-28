import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {mkdtemp,mkdir,rm,readFile} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {setTimeout as delay} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import electron from 'electron';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const preload=new URL('./next-journey-provider.mjs',import.meta.url).href;
const execArgv=['--import',preload];
export const hash=data=>createHash('sha256').update(data).digest('hex');
export const bytes=image=>Buffer.from(image.data,'base64');
export const imageOf=reply=>{
  assert.equal(reply.images.length,1);
  assert.equal(reply.images[0].mimeType,'image/png');
  return bytes(reply.images[0]);
};

async function ready(child,channel) {
  const signal=AbortSignal.timeout(20000);
  const [message]=await Promise.race([
    once(child,'message',{signal}),
    once(child,'exit',{signal}).then(([code])=>{throw Error(channel+' exited '+code);}),
  ]);
  assert.equal(message.channel,channel);
  return message;
}

async function closeChild(child) {
  if (!child || child.exitCode!==null || child.signalCode) return;
  const closed=once(child,'exit');
  const timer=setTimeout(()=>child.kill(),5000);
  if(child.connected) child.disconnect();
  try { await closed; } finally { clearTimeout(timer); }
}

export async function fixture(t) {
  const sandbox=await mkdtemp(path.join(tmpdir(),'next-journey-'));
  const profile=path.join(sandbox,'profile');
  await mkdir(profile);
  const env={SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,
    TEMP:profile,TMP:profile,APPDATA:profile,LOCALAPPDATA:profile,HOME:profile,USERPROFILE:profile,
    CHAESSI_PRIVATE_TEST_PROFILE:profile};
  const clients=[],events=[],decisions=[];
  let app,renderer,port,canvas,approve=true;
  const stdio={cwd:root,windowsHide:true,silent:true};
  function capture(child) {
    child.stdout.resume();
    child.stderr.pipe(process.stderr,{end:false});
    return child;
  }
  async function render(message) {
    if (!canvas) {
      renderer=capture(fork(path.join(root,'tests','next-journey-renderer.mjs'),[],{
        ...stdio,execPath:electron,execArgv:[],env:{...env,JOURNEY_ORIGIN:'http://127.0.0.1:'+port},
      }));
      renderer.on('message',reply=>{
        if(reply.channel==='app-render-result' && app.connected) app.send(reply);
      });
      canvas=ready(renderer,'canvas-ready');
    }
    await canvas;
    renderer.send(message);
  }
  async function boot() {
    app=capture(fork(path.join(root,'server.mjs'),[],{...stdio,execArgv,
      env:{...env,PORT:'0',CHAESSI_USER_DATA_DIR:profile,CHAESSI_ELECTRON_SERVER:'1',
        NAI_ACCESS_TOKEN:'synthetic-local-only'}}));
    app.on('message',m=>{
      if(m.channel==='journey') events.push(m);
      if(m.channel==='ai-approval') {
        decisions.push(approve);
        app.send({channel:'ai-approval-result',id:m.id,digest:m.digest,approved:approve});
      }
      if(m.channel==='app-render') render(m).catch(error=>{
        t.diagnostic(error.message);
        if(app.connected) app.send({channel:'app-render-result',id:m.id,ok:false});
      });
    });
    ({port}=await ready(app,'server-ready'));
    assert.ok(Number.isInteger(port)&&port>0);
  }
  async function shutdown() {
    await Promise.all(clients.splice(0).map(c=>c.close()));
    await closeChild(renderer);
    canvas=renderer=null;
    await closeChild(app);
  }
  t.after(async()=>{
    await shutdown();
    await rm(sandbox,{recursive:true,force:true,maxRetries:5,retryDelay:200});
    assert.equal(events.filter(e=>e.kind==='blocked').length,0);
  });
  async function connect(actor,restricted=false) {
    const client=new Client({name:'journey-qa',version:'1.0.0'});
    clients.push(client);
    const args=[...execArgv,path.join(root,'mcp','server.mjs'),'--actor',actor];
    if(restricted) args.push('--read-only');
    await client.connect(new StdioClientTransport({command:process.execPath,args,env,cwd:profile}));
    const tools=new Map(),seen=new Set();
    let cursor;
    do {
      assert.ok(!seen.has(cursor),'tools/list cursor loop');
      seen.add(cursor);
      const page=await client.listTools(cursor?{cursor}:undefined);
      for(const tool of page.tools) {
        assert.ok(!tools.has(tool.name),'duplicate tool '+tool.name);
        tools.set(tool.name,tool);
      }
      cursor=page.nextCursor;
    } while(cursor);
    const raw=(name,args)=>client.callTool({name,arguments:args});
    async function call(name,args={}) {
      const r=await raw(name,args);
      if(r.isError) throw Error(name+' '+r.content[0].text.slice(0,350));
      return {...r.structuredContent,images:r.content.filter(x=>x.type==='image')};
    }
    call.deny=async(name,args,reason)=>{
      const r=await raw(name,args);
      assert.equal(r.isError,true,'expected denial of '+name);
      if(reason) assert.match(r.content[0].text,reason);
    };
    call.tools=tools;
    call.asset=async(id,asset='image')=>imageOf(await call('history_images',{ids:[id],asset}));
    return call;
  }
  await boot();
  return {connect,events,decisions,setApproval:value=>{approve=value;},
    sends:()=>events.filter(e=>e.kind==='send'),
    restart:async()=>{await shutdown();await boot();},
    catalog:JSON.parse(await readFile(path.join(root,'mcp/tools.json'),'utf8'))};
}

export async function complete(call,job) {
  for(let i=0;i<200;i++) {
    const state=await call('job_status',{id:job.id});
    if(['queued','running'].includes(state.status)) {await delay(50);continue;}
    assert.equal(state.status,'completed',JSON.stringify(state.error));
    assert.equal(state.generation_ids.length,1);
    return state.generation_ids[0];
  }
  assert.fail('mock job timed out');
}
