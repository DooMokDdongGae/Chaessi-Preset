import sharp from 'sharp';
import {hash} from '../composite/pixels.js';
import {interpolateStrokePoints} from '../ui/inpaint-mask-utils.js';
import {createInpaintGenerationMask} from '../services/inpaint-composite-utils.js';
import {initialComposition,frameToSource,renderCompositionPixels,resizeCompositionFrame,validateComposition}
  from '../image-tools/composition-geometry.js';
import {compositionApplyMask} from '../image-tools/composition-assets.js';
import {detectPixelGrid} from '../image-tools/pixel-snap-core.js';
import {check,encode,inputs,pixelOutput,reviewed} from './composite-media.js';

// Store only live connection state. A cloned generation workspace is never
// needed to render or recheck an export, and cannot overwrite the board.
const boards=new WeakMap();
function current({session},revision) {
  const board=boards.get(session);
  check((board?.revision??0)===revision,'snapshot_changed');
  return board??{revision:0,undo:[],redo:[]};
}

function describe({revision,frame,undo,redo}) {
  const state={revision,open:!!frame,can_undo:undo.length>0,can_redo:redo.length>0};
  if(!frame) return state;
  const {asset,source_sha256,recipe,mask,data}=frame;
  return {...state,asset,source_sha256,recipe:structuredClone(recipe),
    selected:mask.reduce((n,v)=>n+(v!==0),0),mask_sha256:hash(mask),canvas_sha256:hash(data)};
}

// A touched pixel square receives the requested value exactly, even for
// partially transparent strokes. Do not blend a second time at overlaps.
function draw(frame,action) {
  const {width,height,recipe}=frame;
  const painting=action.layer==='canvas';
  const target=painting?'data':'mask';
  const layer=frame[target].slice();
  const erase=action.tool==='eraser';
  const color=erase?[0,0,0,0]:action.rgba??[255,255,255,255];
  const radius=action.diameter/2;
  let previous,budget=32_000_000;
  for(const input of action.points) {
    const p=action.space==='frame'?frameToSource(input,recipe):input;
    check(p.x>=0&&p.y>=0&&p.x<width&&p.y<height,'invalid_input');
    const samples=interpolateStrokePoints(previous??p,p,radius/4);
    budget-=samples.length*(action.diameter+2)**2;
    check(budget>0,'size_limit');
    for(const center of samples) {
      const left=Math.max(0,Math.floor(center.x-radius)),right=Math.min(width,Math.ceil(center.x+radius));
      const bottom=Math.min(height,Math.ceil(center.y+radius));
      for(let y=Math.max(0,Math.floor(center.y-radius));y<bottom;y++) {
        const dy=Math.max(y-center.y,center.y-y-1,0);
        for(let x=left;x<right;x++) {
          const dx=Math.max(x-center.x,center.x-x-1,0);
          if(Math.hypot(dx,dy)>=radius) continue;
          const index=y*width+x;
          if(painting) layer.set(color,index*4);
          else layer[index]=erase?0:255;
        }
      }
    }
    previous=p;
  }
  return {...frame,[target]:layer};
}

function change(board,action) {
  const frame=board.frame;
  const recipe=frame.recipe;
  switch(action.type) {
    case 'stroke': return draw(frame,action);
    case 'reset': return board.original;
    case 'clear_mask': return {...frame,mask:new Uint8Array(frame.mask.length)};
    case 'frame': return {...frame,recipe:resizeCompositionFrame(recipe,action.edge,action.delta).recipe};
    case 'bindings':
    case 'transform': {
      const proposed={...recipe,[action.type]:action[action.type]};
      return {...frame,recipe:validateComposition(proposed,recipe.source)};
    }
    default: check(false,'invalid_input');
  }
}

async function edit({action,revision},ctx) {
  const board=current(ctx,revision);
  const {type}=action;
  let next;
  if(type==='cancel') {
    next={undo:[],redo:[]};
  } else if(type==='open') {
    check(!board.frame,'write_conflict');
    const [image]=await inputs(ctx,action.asset);
    const {width,height}=image;
    const frame={asset:action.asset,source_sha256:image.info.sha256,width,height,
      recipe:initialComposition(width,height),mask:new Uint8Array(width*height),
      data:new Uint8ClampedArray(image.data)};
    next={frame,original:frame,undo:[],redo:[]};
  } else {
    check(board.frame,'not_found');
    if(type==='undo'||type==='redo') {
      const opposite=type==='undo'?'redo':'undo';
      check(board[type].length,'not_found');
      next={...board,frame:board[type].at(-1),[type]:board[type].slice(0,-1),
        [opposite]:[...board[opposite],board.frame]};
    } else {
      const frame=change(board,action);
      const depth=Math.min(64,Math.floor(64*1024**2/(frame.width*frame.height*5)));
      next={...board,frame,redo:[],undo:[...board.undo,board.frame].slice(-depth)};
    }
  }
  current(ctx,revision);
  next.revision=revision+1;
  boards.set(ctx.session,next);
  return describe(next);
}

async function render({kind,padding=16,seam=0,pixel},frame) {
  const {width,height,data,mask,recipe}=frame;
  switch(kind) {
    case 'canvas': return encode(frame);
    case 'pixel': return pixelOutput(frame,pixel);
    case 'selection': return encode({data:mask,width,height},1);
    case 'generation': return createInpaintGenerationMask(await encode({data:mask,width,height},1),padding);
    case 'manual': {
      const rgba=Buffer.alloc(mask.length*4,255);
      for(let i=0;i<mask.length;i++) rgba[4*i+3]=mask[i];
      return encode({data:rgba,width,height});
    }
    case 'composition':
    case 'logical':
    case 'apply': {
      const result=renderCompositionPixels(data,mask,recipe);
      const size=recipe.frame;
      if(kind==='composition') return encode({...size,data:result.image});
      check(seam<=padding,'invalid_input');
      const alpha=kind==='apply'?compositionApplyMask(result.mask,size.width,size.height,seam):result.mask;
      return encode({...size,data:alpha},1);
    }
    default: check(false,'invalid_input');
  }
}

async function prepare(args,ctx) {
  const board=current(ctx,args.revision);
  check(board.frame,'snapshot_changed');
  const bytes=await render(args,board.frame);
  return {bytes,summary:{...describe(board),kind:args.kind,sha256:hash(bytes)},frame:board.frame};
}

async function preview(args,ctx) {
  const {bytes,summary,frame}=await prepare(args,ctx);
  const {kind,...state}=summary;
  const image=sharp(bytes);
  const {width,height}=await image.metadata();
  const thumbnail=await image.resize(256,256,{fit:'inside',withoutEnlargement:true}).png().toBuffer();
  return {...state,width,height,preview_png:thumbnail.toString('base64'),
    ...(kind==='pixel'?{grid:detectPixelGrid(frame)}:{})};
}

export const boardOperations=[
  {name:'edit_artboard',effect:'write',scope:'actor',undo:true,
    description:'Open, paint, place or undo a session artboard at its current revision. Angles are radians.',
    requires:['workspace_read','image_canvas','image_mask','composition_edit'],run:edit},
  {name:'preview_artboard',effect:'read',scope:'actor',
    description:'Render the selected artboard layer, full PNG hash and bounded display copy.',
    requires:['image_read','pixel_detect'],run:preview},
  reviewed('export_artboard','Write the reviewed full-resolution artboard render to a separate workspace PNG.',
    ['image_read','workspace_export'],prepare),
];
