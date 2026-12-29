import {setTimeout as delay} from 'node:timers/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {fixture,complete,hash,imageOf,bytes} from './next-journey-fixture.mjs';

const castle='sunset, 1.2::floating castle::, no humans';
const figure='solo, Chaessi, full body, orange coat';
const full='nai-diffusion-5-full';
const settings=(base,width,seed)=>({base,undesired:'text, watermark',characters:[],
  params:{model:full,effort:'high',width,height:512,seed}});
const pixels=png=>sharp(png).ensureAlpha().raw().toBuffer();
const same=(a,b,label)=>assert.equal(hash(a),hash(b),label);
const stroke={tool:'brush',size:24,points:[{x:320,y:350},{x:394,y:350}]};
const selection={x:304,y:330,width:112,height:48};

async function generate(f,a,request_id,options) {
  const n=f.sends().length;
  const p=await a('generation_preview',options);
  const args={request_id};
  if(options) {
    assert.ok(p.preview_id);
    assert.ok(Number.isInteger(p.max_anlas));
    Object.assign(args,{preview_id:p.preview_id,max_anlas:p.max_anlas,...options});
  }
  assert.equal(f.sends().length,n);
  const job=await a('generation_submit',args);
  const id=await complete(a,job);
  const requests=f.sends();
  assert.equal(requests.length,n+1);
  assert.deepEqual(requests[n].payload,p.payload,'preview and actual multipart request');
  const {payload,parts}=requests[n];
  if(options) {
    // Stable key order for an independent check of all transported parts.
    const signed=JSON.stringify([payload,parts],(_,v)=>v && v.constructor===Object
      ? Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])) : v);
    assert.equal(hash(signed),p.request_hash);
    if(parts.mask) assert.equal(hash(Buffer.from(p.generation_mask_png,'base64')),parts.mask);
  }
  return {id,job,args,parts,payload};
}

async function operation(f,a,tool,history_id,settings={}) {
  const n=f.sends().length;
  const {plan,prepared_id}=await a('image_prepare',{tool,history_id,prompt_source:'current',settings});
  assert.equal(plan.tool,tool);
  assert.equal(plan.automatic_retry,false);
  assert.equal(f.sends().length,n);
  const args={request_id:tool,prepared_id};
  const job=await a('image_run',args);
  const id=await complete(a,job);
  const sent=f.sends()[n];
  assert.equal(f.sends().length,n+1);
  const params=sent.payload.parameters??sent.payload;
  for(const key of ['width','height']) assert.equal(params[key],plan.request_size[key]);
  if(tool==='bg-removal') assert.equal(sent.payload.req_type,tool);
  else {
    assert.equal(sent.payload.input,plan.prompt_preview);
    assert.equal(sent.payload.model,plan.model);
    assert.ok(sent.parts.mask);
  }
  return {id,job,args,sent};
}

async function start(f,t) {
  const [a,b]=await Promise.all(['qa-castle','qa-figure'].map(actor=>f.connect(actor)));
  assert.deepEqual([...a.tools.keys()].sort(),[...b.tools.keys()].sort());
  assert.deepEqual([...a.tools.keys()].sort(),f.catalog.map(x=>x.name).sort());
  t.diagnostic('tools/list '+a.tools.size+' tools per actor');
  await Promise.all([a('workspace_edit',settings(castle,640,173)),b('workspace_edit',settings(figure,512,274))]);
  assert.equal((await a('workspace_get')).preset.prompt_parts.base,castle);
  assert.equal((await b('workspace_get')).preset.prompt_parts.base,figure);
  return {a,b};
}

async function subjects(f,a,b,options) {
  const bg=await generate(f,a,'sky',options);
  const original=await a.asset(bg.id);
  await a('image_source',{history_id:bg.id});
  const {item}=await a('background_save',{name:'노을 진 공중성',lock:false});
  const backdrop=imageOf(await b('background_read',{id:item.id}));
  same(await pixels(backdrop),await pixels(original),'stored background pixels');
  assert.equal((await b('image_status')).source,null);
  assert.equal((await b('job_status')).jobs.length,0);
  const person=await generate(f,b,'portrait',options);
  const cut=await operation(f,b,'bg-removal',person.id);
  const character=await a.asset(person.id),overlay=await a.asset(cut.id);
  const {width,height}=await sharp(overlay).metadata();
  assert.notEqual(width,640);
  const rgba=await pixels(overlay);
  const alpha=x=>rgba[(Math.floor(height/2)*width+Math.floor(width*x))*4+3];
  assert.deepEqual([alpha(.1),alpha(.5),alpha(.7)],[0,255,128]);
  assert.equal((await a('job_status')).jobs.length,1);
  return {bg,original,background_id:item.id,backdrop,person,character,cut,overlay,width};
}

async function compareFocus(a,beforeId,afterId) {
  const {images}=await a('history_images',{ids:[beforeId,afterId]});
  assert.equal(images.length,2);
  const [before,after]=images.map(bytes);
  const [input,output]=await Promise.all([pixels(before),pixels(after)]);
  assert.equal(input.length,640*512*4);
  assert.equal(output.length,input.length);
  let changed=0,leaked=0;
  for(let y=0;y<512;y++) for(let x=0;x<640;x++) {
    const i=(y*640+x)*4;
    if(input.readUInt32LE(i)===output.readUInt32LE(i)) continue;
    if(x>=selection.x && x<selection.x+selection.width && y>=selection.y && y<selection.y+selection.height) changed++;
    else leaked++;
  }
  assert.equal(leaked,0,'pixels changed outside the feet and shadow');
  assert.equal(changed,selection.width*selection.height);
  return {before,after};
}

test('SDK baseline | two actors, mock background, cutout, partial edit and restart',{timeout:120000},async t=>{
  const f=await fixture(t);
  const {a,b}=await start(f,t);
  const {bg,original,cut,overlay}=await subjects(f,a,b);
  const focus=await operation(f,a,'focused-inpaint',bg.id,{selection});
  const {before,after}=await compareFocus(a,bg.id,focus.id);
  same(before,original);
  for(const id of [bg.id,focus.id]) assert.equal((await a('history_export',{ids:[id]})).saved,1);
  await f.restart();
  const next=await f.connect('qa-castle');
  for(const [id,data] of [[bg.id,original],[cut.id,overlay],[focus.id,after]]) same(await next.asset(id),data);
  assert.equal(f.sends().length,4);
});

test('NEXT | restricted listing, edit integrity, rejection and stale preview',{timeout:90000},async t=>{
  const f=await fixture(t);
  const {a,b}=await start(f,t);
  const reader=await f.connect('qa-read',true);
  // Read-only has no review grant. Determine review names independently
  // of the adapter's permission filter, including the Studio alias of composite review.
  const review=/^(?:studio_)?review_/;
  const reviews=[...a.tools.keys()].filter(name=>review.test(name));
  assert.equal(reviews.length,39);
  for(const name of ['review_add_category','review_composite_inpaint','studio_review_composite_inpaint'])
    assert.ok(reviews.includes(name));
  const readTools=f.catalog.filter(tool=>tool._meta['chaessi.dev/effect']==='read' && !review.test(tool.name));
  const counts=[f.events.length,f.decisions.length];
  for(const name of reviews) {
    assert.ok(!reader.tools.has(name),name+' leaked through tools/list');
    // Check permission before argument validation. Include a valid input too.
    await reader.deny(name,name==='review_add_category'?{name:'Forbidden'}:{},/permission_denied/);
  }
  assert.deepEqual([f.events.length,f.decisions.length],counts);
  t.diagnostic('Read-only: '+reader.tools.size+' tools; '+reviews.length+' reviews hidden and denied');
  assert.deepEqual([...reader.tools.keys()].sort(),readTools.map(x=>x.name).sort());
  await reader('status');
  await reader.deny('workspace_edit',{base:'forbidden'});
  assert.ok(!a.tools.has('prompt_transfer'));
  await a.deny('status',{actor:'user'});
  const before=await a('workspace_get');
  assert.ok(before.revision);
  const text='  1.25::노을 🌙::\n\t'+'별, '.repeat(1200);
  const commands=[
    {op:'workspace_edit',args:{base:text}},
    {op:'character_edit',args:{character:{prompt:figure,undesired:'mist',position_mode:'custom',centers:[{x:.6,y:.5}]}}},
    {op:'prompt_edit',args:{mode:'append',field:'positive',text:'END'}},
  ];
  const changed=await a('workspace_batch',{expected_revision:before.revision,commands});
  assert.equal(changed.preset.prompt_parts.base,text+'END');
  assert.equal(changed.preset.prompt_parts.characters[0].prompt,figure);
  assert.equal(changed.preset.prompt_parts.characters[0].undesired,'mist');
  assert.deepEqual(changed.preset.prompt_parts.characters[0].centers,[{x:.6,y:.5}]);
  assert.notEqual(changed.revision,before.revision);
  await a.deny('workspace_edit',{expected_revision:before.revision,base:'stale'},/revision_conflict/);
  await a.deny('workspace_batch',{expected_revision:changed.revision,commands:[
    {op:'workspace_edit',args:{base:'should roll back'}},{op:'character_remove',args:{index:47}}]});
  const intact=await a('workspace_get');
  assert.equal(intact.revision,changed.revision);
  assert.deepEqual(intact.preset,changed.preset);
  const undone=await a('workspace_undo',{expected_revision:changed.revision});
  assert.deepEqual(undone.preset,before.preset);
  assert.equal((await b('workspace_get')).preset.prompt_parts.base,figure);
  // Exceed the free step ceiling even with a verified mock Opus account.
  await a('workspace_edit',{params:{steps:31}});
  const p=await a('generation_preview',{raw:true});
  assert.ok(p.cost.anlas>0);
  const submit={request_id:'denied',preview_id:p.preview_id,raw:true};
  assert.ok(p.max_anlas>0);
  await a.deny('generation_submit',{...submit,max_anlas:0},/cost_limit/);
  await b.deny('generation_submit',submit,/preview_expired/);
  f.setApproval(false);
  const decisions=f.decisions.length;
  await a.deny('library_create',{kind:'preset',name:'denied'},/approval_denied/);
  assert.deepEqual(f.decisions.slice(decisions),[false]);
  assert.equal((await a('library_list',{kind:'preset'})).total,0);
  f.setApproval(true);
  const stale=await a('generation_preview');
  await a('workspace_edit',{base:'changed after preview'});
  await a.deny('generation_submit',{preview_id:stale.preview_id,request_id:'changed'},/preview_changed/);
  assert.equal((await a('job_status')).jobs.length,0);
  assert.equal(f.sends().length,0);
  f.setApproval(false);
  await generate(f,a,'direct-no-dialog',{raw:true});
  assert.deepEqual(f.decisions.slice(decisions),[false]);
});

test('NEXT | raw, random choice, generation mask, multipart and saved roles',{timeout:90000},async t=>{
  const f=await fixture(t), a=await f.connect('qa-mask');
  const base='1.2::castle::, {amber|gold}, __sky__';
  const {wildcard}=await a('library_create',{kind:'wildcard',data:{key:'sky',entries:['sunset','sunrise']}});
  assert.equal(wildcard.selection_mode,'sequential');
  await a('workspace_edit',settings(base,640,null));
  const original=await generate(f,a,'literal',{raw:true});
  assert.equal(original.payload.input,base);
  const resolved=await generate(f,a,'resolved',{raw:false});
  assert.match(resolved.payload.input,/sunset/);
  assert.doesNotMatch(resolved.payload.input,/__sky__/);
  await a('image_source',{history_id:original.id,mode:'inpaint'});
  await a('image_settings',{generationPadding:12});
  await a('image_mask',{strokes:[stroke]});
  const binary=imageOf(await a('image_read',{from:'binary'}));
  const mask=imageOf(await a('prepare_inpaint_mask'));
  assert.notEqual(hash(mask),hash(binary));
  same(mask,imageOf(await a('image_read',{from:'generationMask'})));
  const result=await generate(f,a,'mask',{raw:false});
  assert.equal(hash(mask),result.parts.mask);
  same(mask,await a.asset(result.id,'generationMask'));
  same(binary,await a.asset(result.id,'mask'));
  const source=await a.asset(result.id,'requestSource');
  assert.equal(hash(source),result.parts.image);
  const partial=await a('history_chunk',{id:result.id,asset:'requestSource',offset:7,length:48});
  same(bytes(partial),source.subarray(7,55));
  const count=f.sends().length;
  await f.restart();
  const next=await f.connect('qa-mask');
  same(source,await next.asset(result.id,'requestSource'));
  same(mask,await next.asset(result.id,'generationMask'));
  same(binary,await next.asset(result.id,'mask'));
  assert.equal(f.sends().length,count);
});

test('NEXT | same-size RGB composite, alpha × mask and single-use review',{timeout:60000},async t=>{
  const f=await fixture(t);
  const a=await f.connect('qa-layers');
  const png=async row=>{
    const data=Buffer.from(Array.from({length:64*64},(_,i)=>row(i%4)).flat());
    return {data:(await sharp(data,{raw:{width:64,height:64,channels:4}}).png().toBuffer()).toString('base64')};
  };
  const layers={asset:await png(()=>[10,20,30,255]),overlay:await png(i=>[210,120,70,[0,128,255,255][i]]),
    mask:await png(i=>[255,255,255,i===1?128:i===3?0:255])};
  const reviewed=await a('review_composite_inpaint',layers);
  const preview=imageOf(reviewed);
  const rgba=await pixels(preview);
  assert.deepEqual([...rgba.subarray(0,16)],[10,20,30,255,60,45,40,255,210,120,70,255,10,20,30,255]);
  assert.equal((await sharp(preview).metadata()).channels,3);
  const args={review_id:reviewed.review_id};
  const saved=await a('execute_composite_inpaint',args);
  await a.deny('execute_composite_inpaint',args);
  const direct=await a('composite_inpaint',layers);
  for(const result of [saved,direct]) {
    assert.equal(result.actual_anlas,0);
    same(preview,await a.asset(result.history_id,'variant'));
  }
  assert.equal(f.events.length,0,'local composite must not even query account');
});

async function place(f,a,b,s) {
  const events=f.events.length;
  const transform={x:360,y:256,angle:8,scale:256/s.width,flip:true};
  const layer={asset:{background_id:s.background_id},overlay:{history_id:s.cut.id}};
  const edge=await a('composite_edit',{...layer,transform:{...transform,x:640}});
  const clipped=await pixels(imageOf(edge));
  const original=await pixels(s.backdrop);
  const pixel=(buffer,x,y)=>[...buffer.subarray((640*y+x)*4,(640*y+x)*4+4)];
  assert.notDeepEqual(pixel(clipped,639,256),pixel(original,639,256));
  assert.deepEqual(pixel(clipped,0,256),pixel(original,0,256));
  assert.equal((await b('composite_read',{role:'status'})).active,false);
  const pose=await a('composite_edit',{transform,expected_revision:edge.revision});
  assert.deepEqual(pose.transform,transform);
  const rgba=await pixels(imageOf(pose));
  assert.deepEqual(pixel(rgba,360,256),[236,144,48,255]);
  assert.deepEqual(pixel(rgba,308,249),[144,108,80,255]);
  // This sample would be transparent without the clockwise rotation.
  assert.deepEqual(pixel(rgba,280,330),[144,108,80,255]);
  assert.deepEqual(pixel(rgba,455,270),pixel(original,455,270));
  await a.deny('composite_edit',{action:'reset',expected_revision:edge.revision},/composite_conflict/);
  const adjust=await a('composite_edit',{feather:2,strokes:[
    {tool:'eraser',size:24,points:[{x:420,y:264}]}]});
  const changed=await pixels(imageOf(adjust));
  assert.deepEqual(pixel(changed,420,264),pixel(original,420,264));
  const boundary=pixel(changed,408,264)[0];
  assert.ok(boundary>52 && boundary<236,'soft brush boundary');
  const undo=await a('composite_edit',{action:'undo'});
  same(imageOf(undo),imageOf(pose));
  const redo=await a('composite_edit',{action:'redo'});
  same(imageOf(redo),imageOf(adjust));
  const saved=await a('composite_save',{expected_revision:redo.revision});
  assert.equal(saved.actual_anlas,0);
  assert.equal(saved.external,false);
  const id=saved.history_id;
  const preview=imageOf(await a('composite_read'));
  same(preview,imageOf(redo));
  same(preview,await a.asset(id,'variant'));
  same(s.backdrop,await a.asset(id,'source'));
  same(s.overlay,await a.asset(id,'requestSource'));
  const mask=await a.asset(id,'mask'), applied=await a.asset(id,'applyMask');
  assert.notEqual(hash(mask),hash(applied));
  const meta=await sharp(preview).metadata();
  assert.equal(meta.width,640);
  assert.equal(meta.height,512);
  assert.ok(!meta.exif&&!meta.xmp&&!meta.comments?.length);
  assert.equal(f.events.length,events,'local composite touched provider');
  return {id,preview,mask,applied};
}

test('NEXT §11 | floating castle → cutout → transformed composite → feet and shadow → exports → restart',
  {timeout:150000},async t=>{
  const f=await fixture(t);
  const {a,b}=await start(f,t);
  const status=await a('status'),other=await b('status');
  for(const key of ['app_instance','mcp_instance','contract_version']) assert.ok(status[key],key);
  assert.equal(status.app_instance,other.app_instance);
  assert.equal(status.mcp_instance,status.instance);
  assert.notEqual(status.mcp_instance,other.mcp_instance);
  assert.notEqual(status.app_instance,status.mcp_instance);
  const s=await subjects(f,a,b,{raw:true});
  assert.equal(s.bg.payload.input,castle);
  assert.equal(s.person.payload.input,figure);
  t.diagnostic('background saved, character generated separately and background removed');
  const composite=await place(f,a,b,s);
  await a('image_source',{history_id:composite.id});
  await a('workspace_edit',{base:'feet, cast shadow, sunset'});
  const focus=await operation(f,a,'focused-inpaint',composite.id,{selection});
  const {before,after}=await compareFocus(a,composite.id,focus.id);
  same(await pixels(before),await pixels(composite.preview));
  same(before,await a.asset(focus.id,'source'));
  for(const [role,key] of [['generationMask','mask'],['requestSource','image']]) {
    assert.equal(hash(await a.asset(focus.id,role)),focus.sent.parts[key]);
  }
  const exports=[];
  for(const [id,content] of [[composite.id,before],[focus.id,after]]) {
    const saved=await a('workspace_export',{history_id:id});
    assert.equal(saved.sha256,hash(content));
    same(bytes(await a('workspace_read',{file_id:saved.file_id})),content);
    exports.push(saved);
  }
  assert.notEqual(exports[0].file_id,exports[1].file_id);
  assert.equal((await a('list_workspace_images')).total,2);
  await b.deny('workspace_read',{file_id:exports[0].file_id});
  const history=await a('library_list',{kind:'history'});
  assert.equal(history.total,5);
  t.diagnostic('5 history records, 2 independent exports, zero changes outside selection');
  await f.restart();
  const next=await f.connect('qa-castle'), now=await next('status');
  assert.notEqual(now.app_instance,status.app_instance);
  assert.notEqual(now.mcp_instance,status.mcp_instance);
  assert.equal(now.contract_version,status.contract_version);
  const restored=await next('composite_edit',{restore_id:composite.id});
  same(imageOf(restored),composite.preview);
  same(imageOf(await next('background_read',{id:s.background_id})),s.backdrop);
  for(const [id,data,role] of [[s.bg.id,s.original],[s.person.id,s.character],[s.cut.id,s.overlay],
    [composite.id,before],[composite.id,composite.mask,'mask'],[composite.id,composite.applied,'applyMask'],
    [focus.id,after]]) same(await next.asset(id,role),data,role??'image');
  for(const saved of exports) assert.equal(hash(bytes(await next('workspace_read',{file_id:saved.file_id}))),saved.sha256);
  const approvals=f.decisions.length;
  for(const [name,result] of [['generation_submit',s.bg],['image_run',focus]]) {
    const {request_id}=result.args;
    const receipt=await next('job_status',{request_id});
    assert.equal(receipt.status,'completed');
    assert.deepEqual(receipt.generation_ids,[result.id]);
    assert.equal((await next(name,result.args)).id,result.job.id);
    await next.deny(name,{...result.args,max_anlas:999999},/request_conflict/);
  }
  assert.equal(f.decisions.length,approvals);
  assert.equal(f.sends().length,4);
  assert.equal((await next('library_list',{kind:'history'})).total,history.total);
});

test('NEXT | interrupted mock delivery remains unknown after restart, no resend',{timeout:60000},async t=>{
  const f=await fixture(t);
  const a=await f.connect('qa-interrupt');
  await a('workspace_edit',settings('journey-interrupt',512,421));
  const {preview_id}=await a('generation_preview',{raw:true});
  const args={request_id:'in-flight',preview_id,raw:true};
  const receipt=await a('generation_submit',args);
  for(let i=0;i<150&&!f.sends().length;i++) await delay(50);
  assert.equal(f.sends().length,1);
  assert.equal((await a('job_status',{id:receipt.id})).status,'running');
  await f.restart();
  const next=await f.connect('qa-interrupt');
  const previous=await next('job_status',{request_id:args.request_id});
  assert.equal(previous.id,receipt.id);
  assert.equal(previous.status,'unknown');
  assert.equal(previous.delivery_unknown,true);
  assert.equal((await next('generation_submit',args)).id,receipt.id);
  assert.equal((await next('library_list',{kind:'history'})).total,0);
  assert.equal(f.sends().length,1);
  assert.deepEqual(f.decisions,[]);
});
