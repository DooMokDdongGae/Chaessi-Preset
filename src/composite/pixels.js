import sharp from 'sharp';
import { setImmediate as yieldTurn } from 'node:timers/promises';
import { createHash } from 'node:crypto';
import { inspectToolPng, shaOptions } from '../image-tools/image-assets.js';
import { compositeInpaintResult } from '../services/inpaint-composite-utils.js';
import { pngPixelsToMask, assertMaskHasPaintedPixels } from '../services/generation-image-utils.js';
import { requireValue } from '../automation/image-input.js';

export const hash = bytes => createHash('sha256').update(bytes).digest('hex');
export async function png(bytes) {
  const {width,height} = await inspectToolPng(bytes);
  return {bytes,width,height,sha256:hash(bytes)};
}

const rgba = image => sharp(image.bytes,shaOptions).ensureAlpha().raw().toBuffer();
const encode = (data,{width,height},channels) =>
  sharp(data,{raw:{width,height,channels}}).png({compressionLevel:3}).toBuffer();

export function checkSize(image,frame) {
  requireValue(image.width === frame.width && image.height === frame.height,
    'This PNG must match the background canvas.');
}

// Feed only decoded and re-encoded pixels into the original RGB operation.
// This also handles indexed PNG and prevents transfer of provider metadata.
export async function legacyResult({asset,overlay,originalMask}) {
  checkSize(overlay,asset);
  checkSize(originalMask,asset);
  const clean = async input => encode(await rgba(input),input,4);
  const sourceBytes = await clean(asset);
  const generatedBytes = await clean(overlay);
  const compositeMaskBytes = await clean(originalMask);
  assertMaskHasPaintedPixels(compositeMaskBytes);
  return compositeInpaintResult({sourceBytes,generatedBytes,compositeMaskBytes});
}

export function centered(asset,overlay) {
  return {x:asset.width/2,y:asset.height/2,scale:Math.min(1,asset.width/overlay.width,asset.height/overlay.height),angle:0,flip:false};
}

export async function maskValues(image,channel) {
  const pixels = await rgba(image);
  if (channel === 'alpha') return sharp(image.bytes,shaOptions).ensureAlpha().extractChannel('alpha').raw().toBuffer();
  return pngPixelsToMask({...image,pixels,colorType:6,bytesPerPixel:4});
}

// Rasterize a round-ended segment in canvas pixels, including single clicks.
function paint(data,{width,height},strokes) {
  let budget = 100_000_000;
  for (const {size,tool,points} of strokes) {
    const radius = size/2;
    let a = points[0];
    for (const b of points) {
      const dx=b.x-a.x, dy=b.y-a.y, d2=dx*dx+dy*dy;
      const x0=Math.max(0,Math.floor(Math.min(a.x,b.x)-radius));
      const x1=Math.min(width-1,Math.ceil(Math.max(a.x,b.x)+radius));
      const y0=Math.max(0,Math.floor(Math.min(a.y,b.y)-radius));
      const y1=Math.min(height-1,Math.ceil(Math.max(a.y,b.y)+radius));
      budget -= Math.max(0,x1-x0+1)*Math.max(0,y1-y0+1);
      requireValue(budget>=0,'Break this brush path into smaller strokes.');
      for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++) {
        const u=x-a.x, v=y-a.y;
        const t=d2 ? Math.min(1,Math.max(0,(u*dx+v*dy)/d2)) : 0;
        if ((u-t*dx)**2+(v-t*dy)**2 <= radius**2) data[y*width+x]=tool==='brush'?255:0;
      }
      a=b;
    }
  }
}

export async function editMask(frame,{strokes=[],fill,mask,channel}) {
  if (mask) checkSize(mask,frame.asset);
  let values;
  if (mask) values=await maskValues(mask,channel);
  else if (fill !== undefined || !frame.mask) values=Buffer.alloc(frame.asset.width*frame.asset.height,fill ?? 255);
  else if (!strokes.length) return frame.mask;
  else values=await maskValues(frame.mask);
  paint(values,frame.asset,strokes);
  return png(await encode(values,frame.asset,1));
}

// Inverse affine sampling, bilinear interpolation in premultiplied RGBA.
// Unselected and fully transparent samples never touch hidden background RGB.
async function blend(out,fg,mask,{asset:{width,height},overlay,transform}) {
  const {x:cx,y:cy,angle,scale,flip}=transform;
  const cos=Math.cos(angle*Math.PI/180)/scale, sin=Math.sin(angle*Math.PI/180)/scale;
  const w=overlay.width,h=overlay.height;
  for(let y=0;y<height;y++) {
    if (y && y%128===0) await yieldTurn();
    for(let x=0;x<width;x++) {
      const index=y*width+x;
      if(!mask[index]) continue;
      const dx=x+.5-cx,dy=y+.5-cy;
      const u=(flip?-1:1)*(dx*cos+dy*sin)+w/2-.5;
      const v=dy*cos-dx*sin+h/2-.5;
      if(u<-.5||u>=w-.5||v<-.5||v>=h-.5) continue;
      const left=Math.floor(u),top=Math.floor(v),tx=u-left,ty=v-top;
      const x0=Math.max(0,left),x1=Math.min(w-1,left+1);
      const row0=Math.max(0,top)*w,row1=Math.min(h-1,top+1)*w;
      const a=(row0+x0)*4,b=(row0+x1)*4,c=(row1+x0)*4,d=(row1+x1)*4;
      const wa=fg[a+3]*(1-tx)*(1-ty),wb=fg[b+3]*tx*(1-ty);
      const wc=fg[c+3]*(1-tx)*ty,wd=fg[d+3]*tx*ty;
      const alpha=wa+wb+wc+wd;
      const effective=Math.round(alpha*mask[index]/255);
      if(!effective) continue;
      const i=index*4,base=out[i+3]*(1-effective/255),total=base+effective;
      for(let k=0;k<3;k++) {
        const color=(fg[a+k]*wa+fg[b+k]*wb+fg[c+k]*wc+fg[d+k]*wd)/alpha;
        out[i+k]=Math.round((color*effective+out[i+k]*base)/total);
      }
      out[i+3]=Math.round(total);
    }
  }
}

export async function renderFrame(frame) {
  const {asset,overlay,mask,feather}=frame;
  let applied=mask;
  if(feather) applied=await png(await sharp(mask.bytes,shaOptions).blur(feather).png().toBuffer());
  const values=await sharp(applied.bytes,shaOptions).greyscale().raw().toBuffer();
  let selected=0;
  for(const value of values) if(value) selected++;
  let bytes;
  if(frame.legacy) bytes=await legacyResult(frame);
  else {
    const out=await rgba(asset);
    await blend(out,await rgba(overlay),values,frame);
    bytes=await encode(out,asset,4);
  }
  return {...frame,applied,coverage:selected/values.length,result:await png(bytes)};
}
