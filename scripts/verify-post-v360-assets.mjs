// Enforce reviewed provenance, current-help integrity and known retired hashes.
// A hash list cannot recognize every new derivative: visual review is still required.
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {createHash} from 'node:crypto';import {pathToFileURL} from 'node:url';
const root=path.resolve(process.argv[2]||'.'),manifest=JSON.parse(await fs.readFile(path.join(root,'assets/manuals/v382-provenance.json'),'utf8')),retired=JSON.parse(await fs.readFile(new URL('../tests/fixtures/retired-image-hashes.json',import.meta.url),'utf8')),banned=new Set(retired.banned_sha256),hash=b=>createHash('sha256').update(b).digest('hex');
const {manualChapters}=await import(pathToFileURL(path.join(root,'src/ui/manual-content.js'))),records=new Map(manifest.assets.map(r=>[r.file,r]));let images=0,texts=0,embedded=0;const failures=[];
for(const asset of manifest.assets){assert.ok(['reused-public-asset','actual-v382-electron'].includes(asset.kind) ||
  (asset.kind==='v3.8.2-app-screenshot' && /^assets\/manuals\/(ko|en|ja)\/wildcard\.png$/.test(asset.file)),asset.file);assert.equal(hash(await fs.readFile(path.join(root,asset.file))),asset.sha256,asset.file+' differs from reviewed capture');}
const supplement=JSON.parse(await fs.readFile(path.join(root,'assets/manuals/v404-provenance.json'),'utf8'));
for(const asset of supplement.assets){
  const match=/^assets\/manuals\/(ko|en|ja)\/(resolution-v385|startup-v404|mcp-local|mcp-routes|mcp-queue)\.png$/.exec(asset.file);
  assert(match && !records.has(asset.file),asset.file);
  assert.equal(asset.kind,match[2]==='resolution-v385'?'application-dialog-screenshot':match[2]==='startup-v404'?'public-renderer-synthetic-settings':'original-diagram');
  assert.equal(hash(await fs.readFile(path.join(root,asset.file))),asset.sha256,asset.file);
  records.set(asset.file,asset);
}
assert.equal(supplement.assets.length,15);
for(const c of manualChapters.filter(c=>['composition','composition-characters','composition-results','composition-restore','tool-pixel-snap','settings','image-tools','images','png-import','startup','ai-connect','ai-local','ai-team','ai-remote'].includes(c.id)))for(const locale of ['ko','en','ja'])for(const file of [`assets/manuals/${locale}/${c.image}.png`,...(c.illustrations||[]).map(i=>i.screenshot?`assets/manuals/${locale}/${i.screenshot}.png`:`assets/manuals/examples/${i.file}`)])assert.ok(records.has(file),'Updated help image lacks fresh provenance: '+file);
const ignored=new Set(['node_modules','.git','secure-store','logs','GPUCache','Code Cache','DawnGraphiteCache','DawnWebGPUCache','blob_storage','Cache']);
async function walk(dir){for(const entry of await fs.readdir(dir,{withFileTypes:true}).catch(()=>[])){if(entry.isSymbolicLink()||ignored.has(entry.name))continue;const file=path.join(dir,entry.name);if(entry.isDirectory()){await walk(file);continue;}const rel=path.relative(root,file).replaceAll('\\','/');if(/\.(png|jpe?g|webp|gif|bmp|tiff?|ico|svg)$/i.test(file)){images++;if(banned.has(hash(await fs.readFile(file))))failures.push(rel);}else if(/\.(m?js|cjs|json|html|css|md|py)$/i.test(file)){const stat=await fs.stat(file);if(stat.size>40*1024*1024)continue;texts++;const text=await fs.readFile(file,'utf8');for(const match of text.matchAll(/(?:data:image\/[^;,]+;base64,|"(?:source_png|image|mask|manual_mask_png)"\s*:\s*")([A-Za-z0-9+/=]{100,})/g)){embedded++;if(banned.has(hash(Buffer.from(match[1],'base64'))))failures.push(rel+' (embedded)');}}}}
// Never walk top-level personal History. Test fixtures/staging are explicit scope.
for(const dir of ['src','electron','mcp','assets','manuals','docs','tests','scripts','ui-review','private-distribution','dist','build','out','release','.cache'])await walk(path.join(root,dir));
for(const file of ['index.html','styles.css','server.mjs','package.json']){const text=await fs.readFile(path.join(root,file),'utf8');texts++;for(const match of text.matchAll(/data:image\/[^;,]+;base64,([A-Za-z0-9+/=]{100,})/g)){embedded++;if(banned.has(hash(Buffer.from(match[1],'base64'))))failures.push(file+' (embedded)');}}
assert.deepEqual(failures,[],'Retired external images must not re-enter source, test artifacts or package');console.log(JSON.stringify({root,provenance_assets:records.size,known_retired_hashes:banned.size,images_scanned:images,texts_scanned:texts,embedded_candidates:embedded,retired_matches:failures.length,scope:'Excludes personal data; known hashes plus reviewed provenance, not universal visual detection'}));
