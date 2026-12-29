import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve,join,relative,sep} from 'node:path';
import {connectionAccess} from '../mcp/connection.mjs';
import origin from '../tests/next-contract-origin.json' with {type:'json'};
import {fileURLToPath,pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {baseline,compareInputs,verifyBaseline} from './next-contract-baseline.mjs';

export const root=fileURLToPath(new URL('../',import.meta.url));
const digest=value=>createHash('sha256').update(value).digest('hex');
const read=async file=>(await readFile(file,'utf8')).replaceAll('\r\n','\n');
async function readSources(files){
  const entries=[];
  for(let i=0;i<files.length;i+=16){
    entries.push(...await Promise.all(files.slice(i,i+16).map(async file=>[file,await read(file)])));
  }
  return entries;
}
const policy=t=>t._meta['chaessi.dev/action'];
const effect=t=>t._meta['chaessi.dev/effect'];
const symbol=/\brunAction\s*\(\s*['"]([a-z0-9_]+)['"]\s*(?:,\s*\{\s*([A-Za-z_]\w*)\s*[:,}])?/g;
const wiring=/\b(?:addEventListener|dispatchEvent|fetch|runAction|postJson|getJson|deleteJson|postImage|XMLHttpRequest|WebSocket|ipcRenderer|invoke|localStorage|indexedDB|sessionStorage|require|writeFile|sendBeacon)\b|\.on(?:click|change|input|submit|drop|pointerdown)|\/(?:api|services|automation)\/|window\.[a-zA-Z]+\??\./;
const controls=/<(?:button|select|input|textarea|option|form|a|script)\b[^>]*>|\son\w+\s*=/gi;
const htmlKeys=html=>[...html.matchAll(controls)].map(([tag])=>tag.replace(/\s+/g,' ').replace(/(?:aria-label|title|placeholder)="[^"]*"/g,'')).sort();
const bypass=/\b(?:fetch|XMLHttpRequest|WebSocket|ipcRenderer|child_process|sendBeacon)\b|['"]node:(?:net|http|https|child_process)['"]/;
async function walk(folder){
  const result=[];
  for(const e of await readdir(folder,{withFileTypes:true})){
    if(e.isSymbolicLink())throw Error('Linked source detected');
    const p=join(folder,e.name);
    if(e.isDirectory())result.push(...await walk(p));
    else if(e.isFile()&&/\.(?:js|cjs|mjs|html|json|css)$/.test(e.name))result.push(p);
  }
  return result.sort();
}
export async function captureUI(base=root){
  const paths=[join(base,'index.html'),...await walk(join(base,'src'))];
  const ui={},names=new Map(),handlers=new Map();
  for(const [path,s] of await readSources(paths)){
    const id=relative(base,path).split(sep).join('/');
    if(/\.(css|json)$/.test(id))continue;
    if(id.startsWith('src/automation/')){
      for(const [,name] of s.matchAll(/\bcase\s+['"](\w+)['"]\s*:/g))handlers.set(name,id);
    }
    if(id.endsWith('.action.js')||id.startsWith('src/studio/')){
      if(/\b(?:addEventListener|dispatchEvent|localStorage|sessionStorage|indexedDB|EventSource|sendBeacon|ipcMain|ipcRenderer|runAction|postJson|getJson|deleteJson|postImage)\b|\b(?:document|window|navigator)\s*(?:\.|\[)|['"](?:node:)?(?:http2?|https|net|tls|dgram|electron|undici|child_process)['"]/.test(s))
        throw Error('Unreviewed action side effect in '+id);
      if(bypass.test(s))throw Error('Unreviewed action side effect in '+id);
      continue;
    }
    if(id.endsWith('.html')){
      const keys=htmlKeys(s);
      const scripts=[...s.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
      if(keys.length)ui[id]=digest(JSON.stringify([keys,scripts]));
    }else if(/^src\/(?:ui\/|app\.js$|api\/|actions\/ui\.js$)/.test(id)||/\b(?:document|window)\.|\baddEventListener\s*\(/.test(s)){
      // Unknown listeners, option controls, direct IPC/storage/service calls and changes to a
      // previously reviewed handler body all require human review, not just an equal count.
      // Keep the previously audited approval guide pinned even when translated copy loses a wiring keyword.
      if(id==='src/ui/manual-next.js'||wiring.test(s)||/\b(?:document|window)\./.test(s))ui[id]=digest(s);
      for(const [,name,field] of s.matchAll(symbol)){
        const rows=names.get(name)||[];
        rows.push({file:id,field});names.set(name,rows);
      }
    }
  }
  return {ui,names,handlers};
}
export function checkUI(actual,approved,tools){
  const byName=new Map(tools.map(t=>[t.name,t]));
  for(const [name,rows] of actual.names){
    const entry=byName.get(name);
    if(!entry)throw Error('UI action missing in registry: '+name);
    for(const {file,field} of rows){
      if(field&&!Object.hasOwn(entry.inputSchema.properties,field))throw Error('UI option missing: '+name+'.'+field+' in '+file);
    }
  }
  const changed=[...new Set([...Object.keys(approved),...Object.keys(actual.ui)])].filter(k=>approved[k]!==actual.ui[k]);
  if(changed.length)throw Error('Unreviewed UI binding or bypass: '+changed.join(', '));
}
export function checkHandlers(handlers,tools){
  for(const t of tools){
    const owner=policy(t).source;
    if(owner.endsWith('.action.js'))continue;
    const module=handlers.get(t.name);
    const owners={control:'engine',library:'library',editor:'editor',image:'image(?:-library)?'};
    if(!owners[owner]||!new RegExp('^src/automation/'+owners[owner]+'\\.js$').test(module))
      throw Error('Missing registered handler: '+t.name);
  }
}
// Pinned independently from the old SDK and the last reviewed 94-entry release.
// Object key order is irrelevant. Array order (including enum order) is contractual.
const fingerprint=value=>digest(JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?
  Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0)):v));
const exposed=name=>Object.hasOwn(origin.modern,name)?'studio_'+name:name;
const calls=baseline.operations.filter(op=>op.id!==71);
const pairs=calls.filter(op=>op.calls.length===2);
const legacyNames=calls.flatMap(op=>op.calls);
const required=(schema,keys)=>keys.every(k=>schema?.required?.includes(k));
export function verifyOrigins(tools,inputs){
  if(fingerprint(baseline.operations)!==origin.operations||Object.keys(origin.modern).length!==94||
     legacyNames.length!==119||pairs.length!==38||Object.keys(origin.inputs).length!==119||
     legacyNames.filter(n=>exposed(n)!==n).length!==7)throw Error('Invalid independent operation baseline');
  const byName=new Map(tools.map(t=>[t.name,t]));
  if(byName.size!==tools.length)throw Error('Duplicate operation');
  for(const name of ['receive_text','studio_receive_text',baseline.retired.tool]){
    if(byName.has(name)||Object.hasOwn(inputs??{},name))throw Error('Retired operation: '+name);
  }
  for(const [name,hash] of Object.entries(origin.modern)){
    if(!byName.has(name)||fingerprint(byName.get(name))!==hash)throw Error('Frozen action changed: '+name);
  }
  for(const t of tools){
    const p=policy(t);
    if((p.legacy||p.source==='studio/bridge.action.js')&&
       (!Object.hasOwn(origin.inputs,p.legacy)||exposed(p.legacy)!==t.name))throw Error('Unknown studio alias: '+t.name);
  }
  for(const op of calls)for(const [i,legacy] of op.calls.entries()){
    const name=exposed(legacy),tool=byName.get(name);
    const fail=msg=>{throw Error('Studio #'+op.id+' '+name+': '+msg);};
    if(!tool)fail('missing call');
    const a=policy(tool),out=tool.outputSchema;
    const phase=op.calls.length===2?(i?'execute':'review'):effect(tool)==='read'?'read':'session';
    if(a.source!=='studio/bridge.action.js'||a.legacy!==legacy||a.phase!==phase||a.id!==name)fail('wrong handler binding');
    if(fingerprint(tool.inputSchema)!==origin.inputs[legacy]||
       (inputs&&(!Object.hasOwn(inputs,legacy)||fingerprint(inputs[legacy])!==origin.inputs[legacy])))fail('original input changed');
    if(!Array.isArray(a.requires)||a.requires.some(n=>!Object.hasOwn(origin.modern,n)||
       (phase==='review'&&effect(byName.get(n))!=='read')))fail('unsafe dependency');
    const provider={63:'generation_submit',64:'image_run'}[op.id];
    if(a.approval!==(phase==='execute'&&!provider?'required':'none'))fail('approval changed');
    if(phase==='review'){
      if(effect(tool)!=='read'||a.external||!required(out,['review','executable'])||
         !isDeepStrictEqual(out.properties?.local_approval_required,op.id===64?{type:'boolean'}:{const:!provider})||out.if?.properties?.executable?.const!==true||
         !required(out.then,['request_id','review_sha256','expires','local_approval_required'])||
         !['request_id','review_sha256','expires','local_approval_required'].every(k=>out.else?.not?.anyOf?.some(x=>required(x,[k]))))
        fail('unsafe review');
    }else if(phase==='execute'){
      if(provider?(effect(tool)!=='paid'||!a.requires.includes(provider)||!a.external||a.cost!=='possible'):
        !['write','delete'].includes(effect(tool)))fail('execution effect changed');
      if(!required(out,['committed','request_id','review_sha256','result','result_sha256'])||
         out.properties?.committed?.const!==true)fail('missing receipt');
    }else if(!required(out,['result','snapshot_sha256']))fail('missing result');
  }
  return {frozen:94,restored:legacyNames.length,pairs:pairs.length};
}

// Exercise the actual adapter policy, independently of its generated tool listing.
export function checkStudioAccess(tools){
  const scopes=['presets','settings','wildcards','history','images'];
  const visible=(readOnly,grants)=>new Set(connectionAccess(tools,{readOnly,grants,tools:null}).visibleTools);
  const reader=visible(true),reviewer=visible(false,{read:scopes,review:scopes});
  const executor=visible(false,{read:scopes,review:scopes,execute:scopes});
  for(const {calls} of pairs){
    const [preview,commit]=calls.map(exposed);
    if(reader.has(preview)||reader.has(commit)||!reviewer.has(preview)||reviewer.has(commit)||
        !executor.has(preview)||!executor.has(commit))throw Error('Review permission drift: '+preview);
  }
  const unrestricted=visible(false);
  for(const name of legacyNames.map(exposed)){
    if(!unrestricted.has(name))throw Error('Missing studio discovery: '+name);
  }
}
async function checkStudioHandlers(base,tools){
  const dir=join(base,'src/studio');
  const found=new Set(),byName=new Map(tools.map(t=>[t.name,t]));
  for(const file of (await readdir(dir)).filter(f=>f.endsWith('.studio.js'))){
    const {operations}=await import(pathToFileURL(join(dir,file)).href);
    for(const op of operations){
      if(found.has(op.name))throw Error('Duplicate studio operation: '+op.name);
      found.add(op.name);
      for(const phase of op.review?['review','execute']:['run']){
        const key=phase==='run'?op.name:phase+'_'+op.name;
        const tool=byName.get(exposed(key));
        if(typeof op[phase]!=='function'||!tool||policy(tool).legacy!==key)throw Error('Missing studio handler: '+key);
        const preview=phase==='review';
        const deps=preview?(op.reviewRequires??op.requires.filter(n=>effect(byName.get(n))==='read')):op.requires;
        if(effect(tool)!==(preview?'read':op.effect)||!isDeepStrictEqual(policy(tool).requires,[...new Set(deps)]))
          throw Error('Studio declaration changed: '+key);
      }
    }
  }
  for(const op of calls){
    const key=op.calls[0].replace(/^review_/,'');
    if(!found.has(key))throw Error('Missing studio implementation: '+key);
  }
}
export function auditContracts(tools,expected,inputs){
  verifyBaseline(tools);
  const byName=new Map(tools.map(t=>[t.name,t]));
  if(byName.has(baseline.retired.tool)||byName.has(baseline.retired.legacy))throw Error('Retired operation was reintroduced');
  for(const [name,review] of Object.entries(expected)){
    const t=byName.get(name);
    if(!t)throw Error('Missing approved action '+name);
    const p=policy(t);
    if(!isDeepStrictEqual([effect(t),p.approval,p.scope,p.models,p.undo,t.annotations],review.policy))throw Error('Effect or permissions changed for '+name);
    compareInputs(review.input,t.inputSchema,name);
    for(const [key,field] of Object.entries(review.output.properties||{})){
      if(!Object.hasOwn(t.outputSchema.properties??{},key)||!isDeepStrictEqual(t.outputSchema.properties[key],field))
        throw Error('Output option changed: '+name+'.'+key);
    }
    if(review.output.required?.some(k=>!t.outputSchema.required?.includes(k)))throw Error('Weaker output contract: '+name);
  }
  for(const t of tools){
    const a=policy(t);
    if(!a||a.id!==t.name||!t.inputSchema||!t.outputSchema||!t.annotations)throw Error('Missing policy or schema '+t.name);
    const billed=['generation_submit','image_run','execute_generate_image','execute_image_operation'].includes(t.name);
    if((effect(t)==='paid')!==billed||billed&&(!a.external||a.cost!=='possible'||a.approval!=='none'))throw Error('Unsafe billing '+t.name);
  }
  for(const op of baseline.operations){
    if(op.comparison==='G')continue;
    const replacement={20:['inspect_tags'],54:['list_workspace_images'],60:['review_composite_inpaint','execute_composite_inpaint'],67:['manual']};
    const covered=op.via.length?op.via:replacement[op.id];
    if(!covered?.length||covered.some(n=>!byName.has(n)))throw Error('Unmapped historical operation '+op.id);
  }
  return verifyOrigins(tools,inputs);
}
export function equalSurfaces(first,second){
  if(!isDeepStrictEqual(first,second))throw Error('PRIVATE / PUBLIC action mismatch');
}
// Compare executable sources without loading or executing a second tree.
// Strip CRLF differences so checkouts from different OSes remain comparable.
export async function behaviorFiles(base){
  const files=['server.mjs','index.html','styles.css','package.json','package-lock.json'].map(file=>join(base,file));
  files.push(...await walk(join(base,'src')),...await walk(join(base,'electron')));
  // A staged adapter may also contain installed dependencies. Compare the shipped
  // entry points and manifests here. Dependency verification uses the lockfile.
  const adapter=join(base,'mcp');
  for(const entry of await readdir(adapter,{withFileTypes:true})){
    if(entry.isSymbolicLink())throw Error('Linked MCP entry point');
    if(entry.isFile()&&/\.(?:mjs|cjs|js|json)$/.test(entry.name))files.push(join(adapter,entry.name));
  }
  const manifest={};
  for(const [file,s] of await readSources(files))manifest[relative(base,file).split(sep).join('/')]=digest(s);
  return manifest;
}
export async function comparePeer(base,peer,artifact){
  const other=resolve(peer);
  equalSurfaces(artifact,JSON.parse(await read(join(other,'mcp/tools.json'))));
  const [left,right]=await Promise.all([behaviorFiles(base),behaviorFiles(other)]);
  for(const path of new Set([...Object.keys(left),...Object.keys(right)])){
    if(left[path]!==right[path])throw Error('PRIVATE / PUBLIC implementation mismatch: '+path);
  }
}
export async function audit(base,source,review,options={}){
  const impl=await captureUI(base);
  const tools=typeof source==='function'?await source():source;
  checkUI(impl,review.ui,tools);
  checkHandlers(impl.handlers,tools);
  const counts=auditContracts(tools,review.contracts,JSON.parse(await read(join(base,'src/studio/inputs.json'))));
  checkStudioAccess(tools);
  await checkStudioHandlers(base,tools);
  const artifact=JSON.parse(await read(join(base,'mcp/tools.json')));
  equalSurfaces(tools,artifact);
  if(options.peer)await comparePeer(base,options.peer,artifact);
  return {...counts,tools:tools.length,screens:Object.keys(impl.ui).length,bindings:impl.names.size};
}
