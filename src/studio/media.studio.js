import sharp from 'sharp';
import {parseNovelAiPngMetadata} from '../importers/nai-metadata.js';
import {parseWebpMetadataAsync} from '../importers/webp-metadata.js';
import {parseRawJsonImport} from '../importers/raw-json-import.js';
import {applyImportToPreset} from '../importers/import-to-preset.js';
import {detectPixelGrid} from '../image-tools/pixel-snap-core.js';
import {assertNoSecretMaterial} from '../services/file-store-utils.js';
import {backgrounds} from './media-background.js';
import {digest,input,jsonAsset,pixels,workspace} from './media-files.js';

const files=['list_workspace_images','workspace_read'];
const parameters=['model','effort','width','height','seed','steps','scale','cfg_rescale','sampler','noise_schedule','qualityToggle'];
const text=v=>typeof v==='string'?v:'';

async function inspectMetadata({asset,include_prompts=false},ctx){
  const json=asset.endsWith('.json');
  let original,record;
  if(json){
    const bytes=await jsonAsset(ctx,asset);
    original=digest(bytes);
    record=parseRawJsonImport(bytes.toString('utf8'));
  }else{
    const {bytes,info}=await input(ctx,asset,false);
    original=info;
    if(info.mime==='image/jpeg')return {original,metadata_supported:false,found:false};
    record=info.mime==='image/png'?parseNovelAiPngMetadata(bytes,{localOnly:true})
      :await parseWebpMetadataAsync(bytes,{localOnly:true});
  }
  const flags=record.detected??{};
  const result={original,found:json||!!flags.has_json_candidate,metadata_supported:true,source:record.source_type,
    stealth:!!flags.has_stealth_metadata,edited:!!flags.has_image_operation};
  if(!result.found)return result;
  // Only inspect supported fields. Model-less prompt JSON does not apply a model.
  const {preset}=applyImportToPreset(null,record,{
    applyBasePrompt:true,applyUndesired:true,applyCharacters:true,applyParams:record.parsed.params?.model!==undefined,
  });
  const parts=preset.prompt_parts;
  result.parameters={};
  for(const key of parameters){
    const value=record.parsed.params?.[key];
    if(['number','string','boolean'].includes(typeof value))result.parameters[key]=value;
  }
  result.characters=parts.characters.length;
  if(include_prompts)result.prompts={
    base:text(parts.base),undesired:text(parts.undesired),
    characters:parts.characters.map((c,i)=>({
      prompt:text(c.prompt),undesired:text(record.parsed.characters[i]?.uc??c.undesired),enabled:c.enabled!==false,
    })),
  };
  assertNoSecretMaterial(result,'metadata');
  return result;
}

async function grid({asset},ctx){
  const {bytes,info:{width,height}}=await input(ctx,asset);
  const data=await sharp(bytes,{limitInputPixels:pixels}).toColourspace('srgb').ensureAlpha().raw().toBuffer();
  return {grid:detectPixelGrid({data,width,height})};
}

export const operations=[
  ...backgrounds,
  {name:'list_workspace_images',description:'Page this operator’s images and exported pair ZIPs by asset name and size.',
    effect:'read',requires:['list_workspace_images'],run:workspace},
  {name:'inspect_image_metadata',description:'Inspect local PNG, WebP, JPEG or JSON by workspace name. Omit prompt text unless explicitly requested.',
    effect:'read',requires:[...files,'image_metadata','import_parse'],run:inspectMetadata},
  {name:'detect_pixel_grid',description:'Estimate the pixel grid of a workspace PNG locally.',
    effect:'read',requires:[...files,'pixel_detect'],run:grid},
];
