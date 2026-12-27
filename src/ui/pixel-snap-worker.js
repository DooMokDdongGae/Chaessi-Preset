import {inspectPixelPng,snapPixels,scaleNearest,detectPixelGrid} from '../image-tools/pixel-snap-core.js';
// A worker is created per job and terminated on cancellation or replacement.
export async function runPixelJob(bytes,settings,detect,progress=()=>{}) {
  let bitmap;
  try{
    const input=inspectPixelPng(bytes);
    bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}),{colorSpaceConversion:'default'});
    const canvas=new OffscreenCanvas(bitmap.width,bitmap.height),ctx=canvas.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'});ctx.drawImage(bitmap,0,0);bitmap.close();bitmap=null;
    const image=ctx.getImageData(0,0,canvas.width,canvas.height);
    if(detect)return {detection:detectPixelGrid(image)};
    const result=snapPixels(image,settings,progress),output=scaleNearest(result,result.settings.scale);
    canvas.width=output.width;canvas.height=output.height;ctx.putImageData(new ImageData(output.data,output.width,output.height),0,0);
    const png=await (await canvas.convertToBlob({type:'image/png'})).arrayBuffer();
    return {png,input,geometry:result.geometry,settings:result.settings,paletteSize:result.paletteSize};
  }finally{bitmap?.close();}
}

if(typeof WorkerGlobalScope!=='undefined' && self instanceof WorkerGlobalScope){
  self.onmessage=async({data:{id,bytes,settings,detect}})=>{
    try{
      const result=await runPixelJob(bytes,settings,detect,percent=>self.postMessage({id,percent}));
      self.postMessage({id,...result},result.png?[result.png]:[]);
    }catch(error){self.postMessage({id,error:error.message});}
  };
}
