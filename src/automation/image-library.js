import {randomUUID} from 'node:crypto';
import {MAX_REFERENCES,newImageCard} from '../ui/reference-session.js';
import {readReference,saveReference} from '../ui/reference-library-client.js';
import {detectImageMimeFromBytes} from '../ui/image-intake.js';
import {getModelProfile} from '../state/model-profiles.js';
import {imageInput,imageOutput,sourcePixels,maskPixels,findCard,requireValue} from './image-input.js';

const ref = '/api/reference-library';
const bg = '/api/backgrounds';
const png = (id,mask) => '/data/backgrounds/'+id+(mask ? '/masks/'+mask : '/background')+'.png';

async function serialiseFile(file) {
  return file && {name:file.name,mimeType:file.type,data:Buffer.from(await file.arrayBuffer()).toString('base64')};
}

function asFile(item) {
  return item && new File([Buffer.from(item.data,'base64')],item.name,{type:item.mimeType});
}

async function prepareCard(card,ctx) {
  const pixels = card.kind === 'precise' ? await ctx.render('image',{
    op:'reference',data:card.original.data,fileName:card.fileName,
  }) : null;
  return {...card,pixels,id:randomUUID()};
}

function patchCard(card,args) {
  if (args.type !== undefined) {
    requireValue(card.kind === 'precise','Saved Vibe types cannot be changed.');
    card.type = args.type;
    card.preferSameOutfit = args.type === 'character&style';
  }
  for (const field of ['enabled','strength','fidelity','preferSameOutfit']) {
    if (args[field] !== undefined) card[field] = args[field];
  }
  return card;
}

function ensureCapacity(count) {
  requireValue(count <= MAX_REFERENCES,'Too many reference cards.');
}

export async function referenceAction(name,a,ctx) {
  const {ws,api,actor,checkpoint} = ctx;
  // Reuse the UI's multipart transaction and exact snapshot representation.
  const request = async (route,method='GET',body) => {
    if (body instanceof Blob) body = Buffer.from(await body.arrayBuffer());
    return api(method,ref+route,body,actor);
  };
  const itemRoute = '/entries/'+a.id;
  switch (name) {
    case 'reference_add': {
      ensureCapacity(ws.cards.length+1);
      const file = await imageInput(a,ctx);
      const card = await prepareCard(newImageCard({file:{...file,name:file.fileName},fileName:file.fileName},'precise'),ctx);
      card.fileName = card.original.name = card.pixels.fileName;
      checkpoint();
      ws.cards.push(patchCard(card,a));
      return {id:card.id,index:ws.cards.length-1};
    }
    case 'reference_edit': {
      const previous = findCard(ws,a.id);
      const index = a.index ?? ws.cards.indexOf(previous);
      requireValue(index < ws.cards.length,'Invalid reference index.');
      const card = patchCard({...previous},a);
      checkpoint();
      ws.cards.splice(ws.cards.indexOf(previous),1);
      ws.cards.splice(index,0,card);
      return {id:card.id,index};
    }
    case 'reference_remove': {
      requireValue(Boolean(a.id) !== Boolean(a.all),'Choose a single id or all=true.');
      if (a.id) findCard(ws,a.id);
      checkpoint();
      ws.cards = a.all ? [] : ws.cards.filter(c=>c.id !== a.id);
      return {remaining:ws.cards.length};
    }
    case 'reference_list': {
      if (a.id) return request(itemRoute);
      const {items} = await request('');
      return {items:a.scope ? items.filter(i=>i.scope === a.scope) : items};
    }
    case 'reference_asset': {
      const {item} = await request(itemRoute);
      requireValue(a.version === item.version,'Reload this entry before choosing an asset.');
      const bytes = Buffer.from(await request(itemRoute+'/assets/'+a.slot+'?version='+a.version));
      if (detectImageMimeFromBytes(bytes)) return imageOutput(bytes);
      return {mimeType:'application/octet-stream',data:bytes.toString('base64')};
    }
    case 'reference_save':
    case 'reference_replace': {
      const cards = a.card_id ? [findCard(ws,a.card_id)] : ws.cards;
      requireValue(cards.length,'Register an image before saving.');
      const snapshot = {normalizeStrength:ws.normalizeStrength,cards:cards.map(card=>({
        ...card,original:asFile(card.original),thumbnail:asFile(card.thumbnail),
      }))};
      return {item:await saveReference({item:a.id ? a : undefined,name:a.name,scope:a.card_id?'single':'set',snapshot},request)};
    }
    case 'reference_rename': return request(itemRoute+'/rename','POST',{version:a.version,name:a.name});
    case 'reference_delete': return request('/delete','POST',{items:a.items});
    case 'reference_use': {
      const {item} = await request(itemRoute);
      requireValue(item.version === a.version,'Reload this entry before applying.');
      const append = item.scope === 'single';
      ensureCapacity((append ? ws.cards.length : 0) + item.snapshot.cards.length);
      const incoming = await readReference(a,request);
      const cards = [];
      for (const c of incoming.cards) cards.push(await prepareCard({
        ...c,original:await serialiseFile(c.original),thumbnail:await serialiseFile(c.thumbnail),
      },ctx));
      checkpoint();
      ws.cards = append ? ws.cards.concat(cards) : cards;
      if (!append) ws.normalizeStrength = incoming.normalizeStrength !== false;
      return {ids:cards.map(c=>c.id),count:ws.cards.length};
    }
  }
  throw new Error('Unknown reference operation.');
}

export async function backgroundAction(name,a,ctx) {
  const {ws,api,actor,checkpoint} = ctx;
  const route = bg+'/'+a.id;
  const get = path => api('GET',path,undefined,actor);
  const post = (path,body) => api('POST',path,body,actor);
  const read = async (id,mask) => {
    const bytes = await get(png(id,mask));
    requireValue(Buffer.isBuffer(bytes),'No such background or mask.');
    return bytes;
  };
  if (name === 'background_use' || a.lock) {
    requireValue(getModelProfile(ws.preset.params.model).modes.includes('inpaint'),'Switch to a model supporting Inpaint first.');
  }
  switch (name) {
    case 'background_list': return get(a.id ? route : bg);
    case 'background_read': return imageOutput(await read(a.id,a.mask_id));
    case 'background_rename': return post(route+'/rename',{name:a.name});
    case 'background_save':
    case 'background_lock': {
      if (name === 'background_lock' && !a.lock) {
        checkpoint();
        ws.sourceLocked = false;
        return {locked:false};
      }
      const source = requireValue(ws.source,'Choose a background source image first.');
      const result = ws.backgroundId ? await get(bg+'/'+ws.backgroundId)
        : await post(bg,{name:a.name || source.fileName.replace(/\.[^.]+$/,'') || 'Background',image_base64:source.base64});
      checkpoint();
      ws.backgroundId = result.item.id;
      if (a.lock !== undefined) ws.sourceLocked = a.lock;
      if (ws.sourceLocked) ws.mode = 'inpaint';
      return {...result,locked:ws.sourceLocked};
    }
    case 'background_use': {
      const {item} = await get(route);
      const source = await sourcePixels({data:(await read(a.id)).toString('base64'),fileName:item.name+'.png'},ctx);
      const mask = a.mask_id ? await maskPixels(source,ctx,{data:(await read(a.id,a.mask_id)).toString('base64')}) : null;
      checkpoint();
      Object.assign(ws,{source,mask,sourceLocked:a.lock ?? ws.sourceLocked,mode:'inpaint',backgroundId:a.id,maskId:a.mask_id ?? null});
      return {item,locked:ws.sourceLocked,coverage:mask?.coverage ?? 0};
    }
    case 'background_spot_save': {
      requireValue(ws.backgroundId && ws.mask?.coverage,'Select a saved background and paint a spot first.');
      const {item} = await post(bg+'/'+ws.backgroundId+'/masks',{name:a.name,mask_base64:ws.mask.png});
      checkpoint();
      ws.maskId = item.masks.at(-1).id;
      return {item,mask_id:ws.maskId};
    }
    case 'background_delete': {
      const result = await api('DELETE',route+(a.mask_id ? '/masks/'+a.mask_id : ''),undefined,actor);
      if (ws.backgroundId === a.id) {
        if (!a.mask_id) Object.assign(ws,{sourceLocked:false,backgroundId:null,maskId:null});
        else if (ws.maskId === a.mask_id) ws.maskId = null;
      }
      return result;
    }
    case 'background_pairs': {
      const bytes = await post('/api/background-pairs/export',{ids:a.ids});
      return {mimeType:'application/zip',data:bytes.toString('base64'),bytes:bytes.length};
    }
  }
  throw new Error('Unknown background operation.');
}
