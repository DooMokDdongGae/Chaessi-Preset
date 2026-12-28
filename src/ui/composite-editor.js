import { runAction } from '../actions/ui.js';
import { getLanguage } from './i18n.js';
import { label } from './composite-labels.js';

const tr=key=>label(getLanguage(),key);
const button=(key,extra='')=>`<button type="button" data-cp="${key}" ${extra}>${tr(key)}</button>`;
const number=(key,value,min,max,step=1)=>`<label>${['x','y'].includes(key)?key.toUpperCase():tr(key)}
  <input data-cp="${key}" type="number" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
const selector=key=>`<label class="cp-row">${tr(key)}<select data-cp="${key}"></select>
  <input type="file" accept="image/png" data-cp="${key}File" hidden></label>`;

function layout() {
  return `<header><h2>${tr('title')}</h2><small>${tr('note')}</small>${button('close')}</header>
    <section class="cp-layout"><aside>
      <fieldset><legend>PNG</legend>
        ${selector('asset')}${selector('overlay')}${selector('mask')}
        <label class="cp-row">${tr('channel')}<select data-cp="channel">
          <option value="rgb">${tr('rgb')}</option><option value="alpha">${tr('alpha')}</option>
        </select></label>
        ${button('open','class="cp-primary"')}${button('legacy')}
      </fieldset>
      <fieldset data-cp="edits" disabled><legend>${tr('transform')}</legend>
        <div class="cp-grid">${number('x',0,-33554432,33554432,'any')}${number('y',0,-33554432,33554432,'any')}
          ${number('scale',100,.000001,12800,'any')}${number('angle',0,-360,360,'any')}</div>
        ${button('flip','aria-pressed="false"')}<div class="cp-grid">${button('reset')}${button('restore')}</div>
      </fieldset>
      <fieldset data-cp="paint" disabled><legend>${tr('mask')}</legend>
        <div class="cp-grid">${number('size',32,1,512)}${number('feather',0,0,64)}</div>
        ${button('apply')}<div class="cp-grid">${button('optional')}${button('hide')}</div>
      </fieldset>
      <fieldset><legend>${tr('history')}</legend>
        <select data-cp="saved" aria-label="${tr('history')}"></select>${button('resume')}
      </fieldset>
    </aside>
    <div class="cp-view">
      <div class="cp-line" data-cp="toolbar">
        ${button('move')}${button('brush')}${button('eraser')}<span class="cp-gap"></span>${button('undo')}${button('redo')}
      </div>
      <div class="cp-stage"><p data-cp="empty">${tr('empty')}</p><canvas hidden aria-label="${tr('preview')}"></canvas></div>
      <div class="cp-line" data-cp="compare">
        ${button('preview')}<button data-cp="assetView">${tr('asset')}</button>${button('applied')}
        <span class="cp-gap"></span><small>${tr('hint')}</small>
      </div>
      <div role="status" data-cp="status" class="cp-status"></div>
      <div class="cp-line" data-cp="commands">
        ${button('save','class="cp-primary"')}${button('download')}
        <button data-cp="i2i">I2I</button><button data-cp="inpaint">Inpaint</button>
        <button data-cp="focus">Focused Inpaint</button>
      </div>
      <div class="cp-line" data-cp="review" hidden>${button('confirm')}<button data-cp="downloadReview">${tr('download')}</button>${button('back')}</div>
    </div></section>`;
}

export function installComposite({generation,tools,modes,history,showWorkbench}) {
  const trigger=document.getElementById('openComposite');
  const translate=()=>{trigger.textContent=tr('title');};
  translate();
  document.addEventListener('chaessi:language-change',translate);
  const dialog=document.createElement('dialog');
  dialog.id='compositeEditor';
  dialog.dataset.noI18n='';
  document.body.append(dialog);
  const el=key=>dialog.querySelector('[data-cp="'+key+'"]');
  const value=key=>el(key).value;
  let frame,review,busy=false,tool='move',view='result',canvas,gesture;
  const info=(message,error=false)=>{
    el('status').textContent=message;
    el('status').classList.toggle('error',error);
  };
  const revision=()=>({expected_revision:frame?.revision??0});
  const current=()=>review??frame;
  function update() {
    const active=!!frame?.active&&!review;
    el('edits').disabled=el('paint').disabled=!active;
    el('toolbar').hidden=el('commands').hidden=el('compare').hidden=!active;
    el('review').hidden=!review;
    el('resume').disabled=!value('saved');
    el('undo').disabled=!frame?.can_undo;
    el('redo').disabled=!frame?.can_redo;
    for(const key of ['move','brush','eraser']) el(key).setAttribute('aria-pressed',String(tool===key));
    if(active) {
      const t=frame.transform;
      for(const key of ['x','y','angle']) el(key).value=t[key];
      el('scale').value=Number((100*t.scale).toFixed(8));
      el('flip').setAttribute('aria-pressed',String(t.flip));
      el('feather').value=frame.feather;
    }
  }

  async function task(fn) {
    if(busy) return;
    busy=true;
    dialog.setAttribute('aria-busy','true');
    dialog.querySelector('section').inert=true;
    info('…');
    try {await fn();}
    catch(error) {
      if(error.type==='composite_conflict') await refresh().catch(()=>{});
      info(tr('error')+' · '+error.message,true);
    } finally {
      busy=false;
      dialog.removeAttribute('aria-busy');
      dialog.querySelector('section').inert=false;
      update();
    }
  }

  async function display(role='result') {
    view=role;
    const item=current();
    el('empty').hidden=!!item?.images;
    canvas.hidden=!item?.images;
    if(canvas.hidden) {info('');return;}
    const data=role==='result'?item:await runAction('composite_read',{role,...revision()});
    const image=new Image();
    image.src='data:image/png;base64,'+data.images[0].data;
    await image.decode();
    canvas.width=image.naturalWidth;
    canvas.height=image.naturalHeight;
    canvas.getContext('2d').drawImage(image,0,0);
    info([role==='result'?tr('preview'):tr(role),item.width+' × '+item.height,
      tr('mask')+' '+Math.round(item.coverage*100)+'%',item.sha256.slice(0,12)].join(' · '));
  }

  async function refresh() {
    review=null;
    frame=await runAction('composite_read',{role:'status'});
    if(frame.active) frame=await runAction('composite_read',revision());
    await display();
  }

  async function edit(args) {
    frame=await runAction('composite_edit',{...args,...revision()});
    review=null;
    await display();
  }

  function populate(items,backgrounds) {
    const saved=el('saved');
    saved.replaceChildren();
    for(const item of items) if(item.image_tool==='composite') saved.add(new Option(item.id,item.id));
    for(const key of ['asset','overlay','mask']) {
      const select=el(key),previous=select.value;
      select.replaceChildren();
      if(key==='mask') select.add(new Option(tr('optional'),'none'));
      select.add(new Option(tr('choose'),'file'));
      select.add(new Option(tr('current'),'current'));
      if(key!=='mask') select.add(new Option(tr('result'),'result'));
      const group=(label,options)=>{
        if(!options.length) return;
        const section=document.createElement('optgroup');
        section.label=tr(label);
        section.append(...options);
        select.append(section);
      };
      group('library',backgrounds.flatMap(item=>key==='mask'?
        (item.masks??[]).map(m=>new Option(item.name+' · '+m.name,'bg/'+item.id+'/'+m.id)):
        [new Option(item.name,'bg/'+item.id)]));
      group('history',items.map(item=>new Option(item.id+' · '+item.width+'×'+item.height,'history/'+item.id)));
      if(previous&&Array.from(select.options).some(o=>o.value===previous)) select.value=previous;
      select.onchange=()=>{el(key+'File').hidden=select.value!=='file';};
      select.onchange();
    }
  }

  async function source(key) {
    const [kind,id,mask_id]=value(key).split('/');
    if(kind==='none') return;
    if(kind==='history') return {history_id:id};
    if(kind==='bg') return {background_id:id,mask_id};
    if(kind==='result') return {from:'result'};
    if(kind==='current') {
      if(!generation.getSourceInfo()) throw Error(tr('missing'));
      return {data:key==='mask'?generation.getMaskPngBase64():generation.getSourcePngBase64()};
    }
    const file=el(key+'File').files[0];
    if(!file) throw Error(tr('file'));
    return {data:new Uint8Array(await file.arrayBuffer()).toBase64()};
  }

  async function save() {
    const result=review
      ?await runAction('execute_composite_inpaint',{review_id:review.review_id})
      :await runAction('composite_save',revision());

    info(tr('saved')+' · '+result.history_id);
    const items=await history();
    const list=el('saved');
    list.replaceChildren(...items.filter(i=>i.image_tool==='composite').map(i=>new Option(i.id,i.id)));
    list.value=result.history_id;
    return result;
  }

  async function handoff(mode) {
    const focus=mode==='focused-inpaint';
    if(!modes().includes(focus?'inpaint':mode)) throw Error(tr('unsupported'));
    if(!focus&&generation.isSourceLocked()) throw Error(tr('locked'));
    const blob=new Blob([Uint8Array.fromBase64(frame.images[0].data)],{type:'image/png'});
    if(focus) {
      dialog.close();
      await tools.open({file:new File([blob],'composite.png',{type:'image/png'})});
      const kind=document.getElementById('toolKind');
      kind.value=mode;
      document.getElementById('toolPromptSource').value='current';
      kind.dispatchEvent(new Event('change',{bubbles:true}));
      return;
    }
    const url=URL.createObjectURL(blob);
    try {
      if(!await generation.loadSourceFromUrl(url,'composite.png')) throw Error(tr('missing'));
      generation.setMode(mode);
      dialog.close();
      showWorkbench();
    } finally {URL.revokeObjectURL(url);}
  }

  function download() {
    const link=document.createElement('a');
    link.href='data:image/png;base64,'+current().images[0].data;
    link.download='composite-'+current().sha256.slice(0,12)+'.png';
    link.click();
  }

  function bind() {
    const on=(key,fn)=>{el(key).onclick=()=>task(fn);};
    el('close').onclick=()=>{if(!busy) dialog.close();};
    for(const key of ['move','brush','eraser']) el(key).onclick=()=>{tool=key;update();};
    for(const key of ['reset','restore','undo','redo']) on(key,()=>edit({action:key}));
    for(const key of ['x','y','scale','angle','feather']) el(key).onchange=()=>{
      if(!el(key).value||!el(key).reportValidity()) {update();return;}
      const n=Number(value(key));
      void task(()=>edit(key==='feather'?{feather:n}:{transform:{[key]:key==='scale'?n/100:n}}));
    };
    on('flip',()=>edit({transform:{flip:!frame.transform.flip}}));
    on('optional',()=>edit({fill:255}));
    on('hide',()=>edit({fill:0}));
    on('apply',async()=>{
      const mask=await source('mask');
      await edit(mask?{mask,channel:value('channel')}:{fill:255});
    });
    on('open',async()=>{
      const mask=await source('mask');
      await edit({asset:await source('asset'),overlay:await source('overlay'),...(mask?{mask,channel:value('channel')}:{})});
    });
    on('legacy',async()=>{
      const mask=await source('mask');
      if(!mask) throw Error(tr('file'));
      review=await runAction('review_composite_inpaint',{asset:await source('asset'),overlay:await source('overlay'),mask});
      await display();
    });
    on('confirm',async()=>{
      const result=await save();
      await refresh();
      info(tr('saved')+' · '+result.history_id);
    });
    on('back',refresh);
    on('preview',()=>display());
    on('assetView',()=>display('asset'));
    on('applied',()=>display('applied'));
    on('resume',()=>edit({restore_id:value('saved')}));
    on('save',save);
    el('download').onclick=el('downloadReview').onclick=download;
    on('i2i',()=>handoff('image-to-image'));
    on('inpaint',()=>handoff('inpaint'));
    on('focus',()=>handoff('focused-inpaint'));
    bindCanvas();
  }

  function bindCanvas() {
    const point=e=>{
      const r=canvas.getBoundingClientRect();
      return {x:Math.round((e.clientX-r.left)*canvas.width/r.width-.5),
        y:Math.round((e.clientY-r.top)*canvas.height/r.height-.5)};
    };
    canvas.onpointerdown=e=>{
      if(busy||review||gesture||e.button!==0||!el('size').reportValidity()) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      gesture={id:e.pointerId,points:[point(e)],size:Number(value('size')),tool};
    };
    canvas.onpointermove=e=>{
      if(gesture?.id!==e.pointerId) return;
      const {points,size,tool}=gesture,start=points.at(-1),end=point(e);
      if(end.x===start.x&&end.y===start.y) return;
      if(tool==='move') {
        el('x').value=frame.transform.x+end.x-points[0].x;
        el('y').value=frame.transform.y+end.y-points[0].y;
        return;
      }
      points.push(end);
      const ctx=canvas.getContext('2d');
      ctx.strokeStyle=tool==='brush'?'#30bdff80':'#fb847780';
      ctx.lineWidth=size;
      ctx.lineCap='round';
      ctx.beginPath();
      ctx.moveTo(start.x+.5,start.y+.5);
      ctx.lineTo(end.x+.5,end.y+.5);
      ctx.stroke();
    };
    canvas.onpointerup=e=>{
      if(gesture?.id!==e.pointerId) return;
      const {points,size,tool}=gesture,end=point(e);
      gesture=null;
      const x=frame.transform.x+end.x-points[0].x,y=frame.transform.y+end.y-points[0].y;
      const args=tool==='move'?{transform:{x,y}}:{strokes:[{tool,size,points:[...points,end]}]};
      void task(async()=>{
        try {await edit(args);}
        catch(error) {await display(view);throw error;}
      });
    };
    canvas.onlostpointercapture=()=>{if(gesture){gesture=null;void task(()=>display(view));}};
  }

  dialog.oncancel=e=>{if(busy)e.preventDefault();};
  trigger.onclick=()=>{
    if(busy||dialog.open) return;
    dialog.innerHTML=layout();
    canvas=dialog.querySelector('canvas');
    dialog.showModal();
    bind();
    populate([],[]);
    void task(async()=>{
      await refresh();
      const [items,backgrounds]=await Promise.all([history(),runAction('background_list')]);
      populate(items,backgrounds.items??[]);
    });
  };
}
