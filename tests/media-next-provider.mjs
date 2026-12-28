// The isolated image fixture denies live requests. Capture only synthetic mask bytes.
import './image402-provider.mjs';
import {writeFile} from 'node:fs/promises';
import path from 'node:path';
const simulated=globalThis.fetch;
globalThis.fetch=async(url,options)=>{
  if(String(url).endsWith('/ai/generate-image-stream')){
    const mask=options.body.get('mask');
    if(mask)await writeFile(path.join(process.env.CHAESSI_PRIVATE_TEST_PROFILE,'media-test-mask.png'),Buffer.from(await mask.arrayBuffer()));
  }
  return simulated(url,options);
};
