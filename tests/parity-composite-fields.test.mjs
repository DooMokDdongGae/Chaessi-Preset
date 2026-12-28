import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {fixture,imageOf,hash} from './next-journey-fixture.mjs';
import {snapPixels,scaleNearest} from '../src/image-tools/pixel-snap-core.js';
import {editCanvas} from '../src/image-tools/image-assets.js';

function observe(fields,args,prefix='') {
  if(Array.isArray(args)) {
    for(const item of args) observe(fields,item,prefix+'[]');
  } else if(args&&typeof args==='object') {
    for(const [key,value] of Object.entries(args)) {
      const name=prefix?prefix+'.'+key:key;
      fields.add(name);
      observe(fields,value,name);
    }
  }
}

test('Studio SDK fields: all artboard actions, canvas operations and Pixel Snap choices',{timeout:180000},async t=>{
  const f=await fixture(t);
  const call=await f.connect('paint-fields');
  const evidence=new Map();
  async function verified(name,args,check) {
    const result=await call(name,args);
    await check(result);
    if(!evidence.has(name)) evidence.set(name,new Set());
    observe(evidence.get(name),args);
  }

  const width=128,height=128,raw={width,height,channels:4};
  const data=Buffer.alloc(width*height*4);
  for(let i=0;i<data.length;i++) data[i]=(Math.floor(i/79)+i*47)%256;
  const png=await sharp(data,{raw}).png().toBuffer();
  const {name:asset}=await call('workspace_export',{data:png.toString('base64')});
  let revision=0;
  const change=(action,check)=>verified('edit_artboard',{revision,action},({result})=>{
    assert.equal(result.revision,revision+1);
    check(result);
    revision=result.revision;
  });
  const start=f.decisions.length;
  await change({type:'open',asset},r=>assert.equal(r.source_sha256,hash(png)));
  const stroke={type:'stroke',layer:'mask',space:'source',tool:'brush',diameter:2,points:[{x:15,y:24},{x:39,y:32}]};
  await change(stroke,r=>assert.ok(r.selected>20));
  await change({...stroke,tool:'eraser'},r=>assert.equal(r.selected,0));
  await change({type:'undo'},r=>assert.ok(r.selected>20&&r.can_redo));
  await change({type:'redo'},r=>assert.equal(r.selected,0));
  await change(stroke,r=>assert.ok(r.selected>20));
  await change({type:'clear_mask'},r=>assert.equal(r.selected,0));
  const size={width,height};
  for(const [edge,delta] of [['left',-8],['top',-8],['right',8],['bottom',8]]) {
    size[edge==='left'||edge==='right'?'width':'height']+=8;
    await change({type:'frame',edge,delta},r=>assert.deepEqual(r.recipe.frame,size));
  }
  const transform={x:72,y:72,scale:.75,angle:Math.PI/2};
  await change({type:'transform',transform},r=>assert.deepEqual(r.recipe.transform,transform));
  const bindings=['frame','source'];
  await change({type:'bindings',bindings},r=>assert.deepEqual(r.recipe.bindings,bindings));
  const canvas={...stroke,space:'frame',layer:'canvas',points:[{x:72,y:72}],diameter:1,rgba:[2,3,5,19]};
  const checkColor=async color=>{
    const bytes=imageOf(await call('preview_artboard',{revision,kind:'canvas'}));
    const decoded=await sharp(bytes).ensureAlpha().raw().toBuffer();
    const index=(64*128+64)*4;
    assert.deepEqual([...decoded.subarray(index,index+4)],color);
  };
  await change(canvas,r=>assert.notEqual(r.canvas_sha256,hash(data)));
  await checkColor(canvas.rgba);
  await change({...canvas,tool:'eraser'},r=>assert.equal(r.selected,0));
  await checkColor([0,0,0,0]);
  await change({type:'reset'},r=>assert.equal(r.canvas_sha256,hash(data)));
  for (const rgba of [[1,2,3],[1,2,3,4,5],[-1,2,3,4],[1,256,3,4],[1,2,3.5,4],[1,2,3,'4']]) {
    await call.deny('edit_artboard',{revision,action:{...canvas,rgba}},/invalid_arguments/);
  }
  const boundary=[0,255,0,255];
  await change({...canvas,space:'source',points:[{x:64,y:64}],rgba:boundary},r=>assert.ok(r.open));
  await checkColor(boundary);
  await call.deny('edit_artboard',{revision,action:{type:'transform',transform:{...transform,scale:0}}});
  await change({type:'cancel'},r=>assert.ok(!r.open&&!r.can_undo&&!r.can_redo));
  assert.equal(f.decisions.length,start);

  const crop={x:7,y:18,width:70,height:80},resize={width:60,height:48};
  const options={gridX:3.5,gridY:6,offsetX:1.5,offsetY:2,edges:'crop',scale:2,
    palette:'limit',colors:8,alpha:'binary',threshold:77};
  const edits=[{kind:'canvas',crop},{kind:'canvas',resize},{kind:'canvas',crop,resize},
    {kind:'pixel-snap',...options},{kind:'pixel-snap',...options,edges:'keep',palette:'auto',alpha:'preserve'},
    {kind:'pixel-snap',...options,palette:'preserve',scale:1}];
  for(const edit of edits) {
    let expected;
    if(edit.kind==='canvas') expected=await editCanvas(png,edit);
    else {
      const scaled=scaleNearest(snapPixels({data,width,height},edit),edit.scale);
      expected=await sharp(scaled.data,{raw:{width:scaled.width,height:scaled.height,channels:4}}).png().toBuffer();
    }
    const digest=hash(expected);
    for(const name of ['edit_workspace_image','save_history_edit']) {
      const count=f.decisions.length;
      await verified('review_'+name,{asset,edit},async({review,request_id,review_sha256})=>{
        assert.equal(f.decisions.length,count);
        assert.deepEqual(review.operation,edit);
        assert.equal(review.input.sha256,hash(png));
        assert.equal(review.edited_pixels.sha256,digest);
        const {result}=await call('execute_'+name,{request_id,review_sha256});
        assert.equal(f.decisions.length,count+1);
        if(name==='save_history_edit') {
          assert.equal(hash(await call.asset(result.id,'source')),hash(png));
          assert.equal(hash(await call.asset(result.id,'variant')),digest);
        } else {
          assert.equal((await call('view_workspace',{asset:result.asset})).result.sha256,digest);
        }
      });
    }
  }
  for(const name of ['review_edit_workspace_image','review_save_history_edit']){
    await call.deny(name,{asset,edit:{kind:'canvas'}});
    await call.deny(name,{asset,edit:{kind:'pixel-snap',...options,offsetX:options.gridX}});
  }
  assert.equal(f.events.length,0);
  const rows=[...evidence].map(([name,set])=>({name,fields:[...set].sort(),
    evidence:'tests/parity-composite-fields.test.mjs · SDK STDIO success + assertions · parity/COMPOSITE/fields.log'}));
  t.diagnostic('COMPOSITE_FIELDS '+JSON.stringify(rows));
});
