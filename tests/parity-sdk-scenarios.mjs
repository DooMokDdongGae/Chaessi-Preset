// Synthetic setup uses the same SDK connection as the scenarios. No file or
// store mutations outside the application. Source tests: catalog401,
// media401, studio403. The scenario numbers are Appendix A, not list offsets.
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {complete,imageOf} from './next-journey-fixture.mjs';
import {appendPngText} from '../src/services/generation-png.js';

const model='nai-diffusion-5-full';
const params={model,effort:'high',width:512,height:512,seed:31415};
const page={offset:0,limit:10};

export async function seed(call) {
  const png=await sharp({create:{width:512,height:512,channels:4,background:'#7288ac'}}).png().toBuffer();
  const comment={prompt:'synthetic castle',uc:'noise',steps:23,width:512,height:512,seed:31415};
  const data=appendPngText(png,'Comment',JSON.stringify(comment)).toString('base64');
  const asset=(await call('workspace_export',{data})).name;
  const layer=await sharp({create:{width:512,height:512,channels:4,
    background:{r:231,g:128,b:55,alpha:.5}}}).png().toBuffer();
  const precise=await sharp({create:{width:1024,height:1024,channels:4,background:'#ab7733'}}).png().toBuffer();
  const reference=(await call('workspace_export',{data:precise.toString('base64')})).name;
  const overlay=(await call('workspace_export',{data:layer.toString('base64')})).name;
  await call('workspace_edit',{base:'synthetic castle',params});
  await call('image_source',{data,mode:'inpaint'});
  await call('image_mask',{strokes:[{tool:'brush',points:[{x:230,y:210},{x:280,y:285}],size:40}]});
  const binary=imageOf(await call('image_read',{from:'binary'}));
  const mask=(await call('workspace_export',{data:binary.toString('base64')})).name;
  const {preview_id}=await call('generation_preview',{raw:true});
  const pair=await complete(call,await call('generation_submit',{request_id:'setup-pair',raw:true,preview_id}));
  assert.ok(pair);
  await call('image_source',{clear:true,mode:'text-to-image'});
  return {asset,overlay,mask,pair,reference};
}

export async function exercise({read,write,check},data) {
  const {asset,mask,overlay,pair,reference}=data;
  async function snapshot(n,args) {
    const initial=await read(n,args);
    check(n,!!initial?.snapshot,'missing snapshot');
    if(!initial?.snapshot) return initial;
    const confirmed=await read(n,{...args,expected_snapshot:initial.snapshot});
    check(n,confirmed?.snapshot===initial.snapshot,'snapshot changed without a write');
    return confirmed;
  }
  await read(79);
  await read(67,{language:'ko',chapter:'start'});
  await read(18);
  await read(19,{params,base:'castle',undesired:'mist'});
  await snapshot(20,{text:'1.1::castle::, castle, from front, castle',...page});
  await read(54,page);
  await read(55,{asset,include_prompts:true});
  await read(56,{asset});

  const category='QA Sky', subcategory='Dusk';
  await write(5,{name:category});
  await write(6,{category,name:subcategory});
  const categories=await read(4,{locale:'en'});
  check(4,categories?.items?.some(c=>c.name===category),'category missing after commit');
  const full=await write(9,{kind:'full',name:'QA Castle',data:{base:'castle, sunset',undesired:'noise',
    characters:[{name:'Hero',prompt:'pilot',undesired:'mist'}]}});
  const id=full?.id;
  const card=await write(9,{kind:'character',name:'QA Character',
    data:{category,subcategory,prompt:'pilot, coat',undesired:'fog'}});
  const list=await snapshot(7,{kind:'character',locale:'en',sort:'name-asc',query:'QA',
    filters:[{category,subcategory},{category:'Other'}],...page});
  check(7,list?.items?.some(p=>p.id===card?.id),'category union did not find saved card');
  const record=await read(8,{id,kind:'full'});
  check(8,record?.prompt_parts?.base==='castle, sunset','saved prompt mismatch');
  await write(10,{id,kind:'full',patch:{name:'QA Castle II',base:'castle, dusk'}});
  const revisions=await snapshot(12,{id,...page});
  const rev={id,revision_id:revisions?.items?.[0]?.revision_id};
  await read(13,rev);
  await write(14,rev);
  await write(15,{id,action:{type:'add',slot:{name:'Wing',prompt:'wings'}}});
  await write(16,{id,field:'positive',mode:'replace',value:'1.1::castle::, sunset'});
  await write(17,{id,source_id:card?.id,mode:'replace'});
  const current=await read(8,{id,kind:'full'});
  const slot=current?.prompt_parts?.characters?.[0];
  const character_id=slot?.id;
  const prefix='1.1::sky::, ';
  const selection={value:slot?.prompt,start:0,end:slot?.prompt?.length,direction:'backward'};
  await write(16,{id,character_id,field:'positive',mode:'insert',value:prefix,selection});
  const inserted=await read(8,{id,kind:'full'});
  const value=inserted?.prompt_parts?.characters?.[0]?.prompt;
  check(16,value===prefix+slot?.prompt,'backward selection was not inserted at start');
  const caret={value,start:0,end:0,direction:'none'};
  await write(17,{id,source_id:card?.id,character_id,mode:'insert',active:'prompt',caret});
  const applied=await read(8,{id,kind:'full'});
  check(17,applied?.prompt_parts?.characters?.[0]?.prompt==='pilot, coat'+value,'active prompt caret mismatch');
  await read(80,{id,params});
  const camera={yaw:90,excludeBaseTags:true,weights:{roll:0}};
  await read(30,{preset_id:id,camera,params});
  const work=await write(31,{name:'QA Camera',preset_id:id,camera,params});
  await snapshot(28,page);
  await read(29,{id:work?.id});

  const wc=await write(24,{key:'qa_sky',name:'Sky',entries:['dusk','dawn'],selection_mode:'sequential'});
  const wid=wc?.id;
  await snapshot(21,{query:'qa',...page});
  await snapshot(22,{id:wid,...page});
  await read(23,{text:'__qa_sky__, __qa_sky__'});
  await write(25,{id:wid,name:'Updated sky',entries:['blue','gold'],selection_mode:'sequential'});
  await write(26,{id:wid});
  await write(27,{id:wid});

  const cards=[{asset,type:'character',strength:1.2,fidelity:.8,preferSameOutfit:true,enabled:true}];
  const saved=await write(77,{name:'QA Reference',scope:'single',cards});
  const ref={id:saved?.item?.id??saved?.id,version:1};
  await read(40,page);
  await read(41,{id:ref.id});
  await read(42,{...ref,model,effort:'high',mode:'text-to-image'});
  await write(45,{...ref,index:0,role:'original'});
  await write(43,{...ref,name:'QA Ref II'});
  await write(78,{...ref,version:2,name:'QA Ref III',scope:'single',cards});
  await write(44,{items:[{...ref,version:3}]});

  const bg=await write(48,{asset,name:'QA Sky'});
  const background=bg?.item?.id??bg?.id;
  await read(46,page);
  await read(47,{id:background});
  await write(49,{id:background,name:'QA Sunset'});
  const spot=await write(50,{id:background,name:'QA Spot',asset:mask});
  const mask_id=spot?.masks?.[0]?.id??spot?.item?.masks?.[0]?.id;
  check(50,!!mask_id,'saved mask id missing');
  await write(52,{id:background,mask_id});
  await write(51,{id:background,mask_id});
  await write(53,{id:background});

  const opened=await read(1,{revision:0,action:{type:'open',asset}});
  const drawn=await read(1,{revision:opened?.revision,action:{type:'stroke',layer:'mask',tool:'brush',
    points:[{x:70,y:50},{x:130,y:120}],diameter:24}});
  const preview={revision:drawn?.revision,kind:'manual',padding:12,seam:0};
  await read(2,preview);
  const manual=await write(3,preview);
  const snapped={...preview,kind:'pixel',pixel:{gridX:4,scale:2,palette:'limit',colors:8}};
  const pixel=await read(2,snapped);
  const exported=await write(3,snapped);
  check(3,!!pixel?.sha256 && exported?.sha256===pixel.sha256,'pixel export differs from preview');
  const edit={kind:'canvas',crop:{x:10,y:10,width:256,height:256},resize:{width:128,height:128}};
  await write(57,{asset,edit});
  const local=await write(58,{asset,edit});
  await write(59,{asset,mask,padding:8});
  await write(60,{asset,overlay,mask});
  await read(61,{asset,mask,padding:8,effort:'high',steps:23,inpaint_strength:1,strength:.65,noise:.12});
  await read(62,{asset,effort:'high',steps:23,operation:{kind:'bg-removal'}});
  await read(65,{asset});
  await read(66,{id:pair});

  let revision;
  async function draft(n,args={}) {
    const result=await read(n,n===68?{}:{revision,...args});
    if(result?.revision!==undefined) revision=result.revision;
    check(n,Number.isSafeInteger(result?.revision),'missing draft revision');
    return result;
  }
  await draft(68);
  await draft(69,{edits:[{type:'settings',patch:{...params,raw:true}},
    {type:'text',mode:'replace',field:'positive',value:'1.2::castle::, sky'}]});
  await draft(70,{direction:'undo'});
  await draft(70,{direction:'redo'});
  const savedDraft=await write(73,{revision,name:'QA Studio',category,thumbnail:asset});
  await draft(72,{kind:'full',id:savedDraft?.id??id,mode:'replace'});
  const replaced=await write(73,{revision,name:'QA Studio II',category,replace_id:savedDraft?.id});
  check(73,!!replaced?.id && replaced.id===savedDraft?.id,'replace must retain id');
  await draft(69,{edits:[{type:'insert',index:0,card:{prompt:'blank'}}]});
  const loaded=await draft(72,{kind:'character',id:card?.id,index:0,mode:'replace'});
  check(72,loaded?.preset?.prompt_parts?.characters?.[0]?.prompt==='pilot, coat','wrong destination index');
  await draft(74,{id:pair,part:'seed'});
  await draft(75,{metadata:JSON.stringify({input:'castle, sky',model,parameters:{steps:23,seed:42}}),
    apply:{applyBasePrompt:true,applyUndesired:false,applyCharacters:false,applyParams:false}});
  const imported=await draft(75,{asset,apply:{applyBasePrompt:true,applyUndesired:true,applyCharacters:false,applyParams:false}});
  check(75,imported?.preset?.prompt_parts?.base==='synthetic castle','PNG prompt not imported');
  await draft(76,{confirm:true});
  await draft(69,{edits:[{type:'settings',patch:{...params,raw:true}},
    {type:'text',field:'positive',mode:'replace',value:'castle, dusk'}]});
  const job_id='sdk-qa-generate';
  const gen=await write(63,{revision,job_id,model,mode:'text-to-image',repeat:1});
  check(63,!!gen?.completed?.[0]?.id,'missing completed generation');
  await read(81,{job_id});
  await read(82,{job_id});
  const op=await write(64,{revision,job_id:'sdk-qa-operation',source:{asset},tool:'bg-removal',settings:{}});
  check(64,!!op?.completed?.[0]?.id,'missing completed image operation');

  // These inputs are mutually exclusive between generation modes. Use
  // distinct intents, including a local operation that must never dispatch.
  const paint=await write(63,{revision,model,mode:'inpaint',job_id:'sdk-qa-inpaint',
    source:{asset},confirm_full_edit:true,mask,padding:8,strength:.8,image_strength:.55,noise:.15});
  check(63,paint?.phase==='complete' && !!paint.completed?.[0]?.id,'inpaint not complete');
  await draft(69,{edits:[{type:'settings',patch:{raw:false}}]});
  const cameraWork=await write(63,{revision,model,mode:'text-to-image',job_id:'sdk-qa-camera',
    camera:{enabled:true,yaw:77,elevation:15,pan:22,tilt:11,roll:5,shot:'full body',
      height:'eye-level',weights:{direction:1.25},excludeBaseTags:false},accept_camera_conflicts:true});
  check(63,cameraWork?.phase==='complete','camera not complete');
  const withRef=await write(63,{revision,model,mode:'text-to-image',job_id:'sdk-qa-precise',
    references:[{asset:reference,type:'character',strength:1.25,prefer_same_outfit:true}]});
  check(63,withRef?.phase==='complete','precise reference not complete');
  const canvas=await write(64,{revision,job_id:'sdk-qa-canvas',source:{asset},tool:'canvas',edited:overlay});
  check(64,canvas?.phase==='complete' && canvas?.completed?.[0]?.variants===1,'local canvas not complete');
  const compose=await write(64,{revision,job_id:'sdk-qa-composition',source:{asset},tool:'composition',
    confirm_full_edit:true,mask:manual?.asset,settings:{composition:drawn?.recipe,seam:2,padding:4,
      image_strength:.51,image_noise:.22}});
  check(64,compose?.phase==='complete','composition not complete');

  const hid=local?.id??local?.generation?.id;
  await read(34,{id:pair,include_prompts:true});
  await read(35,{id:pair,role:'source'});
  await write(36,{ids:[pair],role:'result'});
  const first=await read(35,{id:hid,role:'variant',index:0});
  const out=await write(36,{ids:[hid],role:'variant',index:0});
  check(36,!!first?.sha256 && first.sha256===out?.items?.[0]?.sha256,'variant export digest mismatch');
  await write(37,{id:pair});
  const variant=await write(38,{id:hid,index:0});
  const history=await snapshot(33,{order:'oldest-first',...page});
  await write(32,{expected_count:history?.total,expected_snapshot:history?.snapshot,order:'oldest-first'});
  await write(39,{ids:[variant?.id??variant?.generation?.id]});
  await write(11,{id,kind:'full'});
}
