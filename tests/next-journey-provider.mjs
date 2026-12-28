// Preload only in the isolated app and STDIO processes. No HTTP fallback.
import assert from 'node:assert/strict';
import {Socket} from 'node:net';
import {createHash} from 'node:crypto';
import {crc32} from 'node:zlib';
import {encode} from '@msgpack/msgpack';
import sharp from 'sharp';

const profile = process.env.CHAESSI_PRIVATE_TEST_PROFILE;
assert.ok(profile && profile === process.env.USERPROFILE && profile === process.env.TEMP);
const connect = Socket.prototype.connect;
Socket.prototype.connect = function(...args) {
  const address = Array.isArray(args[0]) ? args[0][0] : args[0];
  assert.equal(address?.host ?? args[1], '127.0.0.1', 'Non-loopback TCP disabled');
  return connect.apply(this,args);
};
const local = globalThis.fetch;
const hash = data => createHash('sha256').update(data).digest('hex');
const origin = 'https://image.novelai.net';
const app = process.env.CHAESSI_ELECTRON_SERVER === '1';
if (app) {
  assert.equal(profile,process.env.CHAESSI_USER_DATA_DIR);
  assert.equal(process.env.NAI_ACCESS_TOKEN,'synthetic-local-only');
  assert.ok(process.send);
}

// Stored ZIP records for the three Director output slots.
function archive(images) {
  const entries = [], index = [];
  let offset = 0;
  for (const [i,bytes] of images.entries()) {
    const name = Buffer.from('image_'+i+'.png');
    const header = Buffer.alloc(30), central = Buffer.alloc(46);
    header.writeUInt32LE(0x04034b50);
    header.writeUInt16LE(20,4);
    header.writeUInt32LE(crc32(bytes),14);
    header.writeUInt32LE(bytes.length,18);
    header.writeUInt32LE(bytes.length,22);
    header.writeUInt16LE(name.length,26);
    central.writeUInt32LE(0x02014b50);
    central.writeUInt16LE(20,4);
    header.copy(central,6,4,30);
    central.writeUInt32LE(offset,42);
    entries.push(header,name,bytes);
    index.push(central,name);
    offset += header.length + name.length + bytes.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(images.length,8);
  end.writeUInt16LE(images.length,10);
  end.writeUInt32LE(Buffer.concat(index).length,12);
  end.writeUInt32LE(offset,16);
  return Buffer.concat([...entries,...index,end]);
}

async function removeBackground(body,payload) {
  const {width,height} = payload;
  const source = Buffer.from(await body.get('image').arrayBuffer());
  const data = await sharp(source).ensureAlpha().raw().toBuffer();
  assert.equal(data.length,width*height*4);
  // Off-centre silhouette with a translucent right edge and hidden RGB.
  for (let y=0;y<height;y++) for(let x=0;x<width;x++) {
    const u=x/width, v=y/height;
    data[(y*width+x)*4+3] = v<.1 || v>=.875 || u<.25 || u>=.8 ? 0 : u<.65 ? 255 : 128;
  }
  const cut = await sharp(data,{raw:{width,height,channels:4}}).png().toBuffer();
  return new Response(archive([cut,source,cut]),{headers:{'content-type':'application/zip'}});
}

globalThis.fetch = async (url,options={}) => {
  const target = String(url);
  if (/^http:\/\/127\.0\.0\.1:\d+\//.test(target)) return local(url,{...options,redirect:'error'});
  if (!app) throw Error('Adapter network disabled');
  if (target===origin+'/user/data') {
    process.send({channel:'journey',kind:'account'});
    return Response.json({subscription:{active:true,tier:3,trainingStepsLeft:{
      fixedTrainingStepsLeft:10000,purchasedTrainingSteps:0},usage:{percent:80,isNegative:false}}});
  }
  if (![origin+'/ai/generate-image-stream',origin+'/ai/augment-image'].includes(target)) {
    process.send({channel:'journey',kind:'blocked'});
    throw Error('Unexpected external request blocked');
  }
  const body=options.body;
  const payload=JSON.parse(await body.get('request').text());
  const parts={};
  for(const [key,file] of body) if(key!=='request') parts[key]=hash(Buffer.from(await file.arrayBuffer()));
  process.send({channel:'journey',kind:'send',payload,parts});
  // The parent disconnects this app while delivery is still uncertain.
  if (payload.input==='journey-interrupt') return new Promise(()=>{});
  if (target.endsWith('/augment-image')) {
    assert.equal(payload.req_type,'bg-removal');
    return removeBackground(body,payload);
  }
  assert.match(payload.model,/^nai-diffusion-5-/);
  const {width,height,image_format}=payload.parameters;
  const background=parts.mask ? '#241933' : payload.input.includes('castle') ? '#344870' : '#ec9030';
  const raw=sharp({create:{width,height,channels:3,background}});
  const image=await (image_format==='png'?raw.png():raw.webp({lossless:true})).toBuffer();
  const frame=Buffer.from(encode({event_type:'final',image})), size=Buffer.alloc(4);
  size.writeUInt32BE(frame.length);
  return new Response(Buffer.concat([size,frame]),{headers:{'content-type':'application/msgpack'}});
};
