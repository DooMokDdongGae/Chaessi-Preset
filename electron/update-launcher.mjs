// Fixed Node.js STDIO entry. Keep this file at mcp/server.mjs.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const root=path.resolve(import.meta.dirname,'..');
const pointer=path.join(root,'current.json');
function read(name) {
  const target=path.join(root,name);
  if(!fs.lstatSync(target).isFile() || path.relative(target,fs.realpathSync.native(target))) throw Error('Unsafe installation path');
  return fs.readFileSync(target);
}
const sha=data=>createHash('sha256').update(data).digest('hex');
const marker='chaessi-next-review/1';
const state=JSON.parse(read('current.json'));
if(state.format!==marker || read('.review-only').toString()!==marker || !/^[a-f0-9]{64}$/.test(state.active)) throw Error('Invalid installation');
const slot='releases/'+state.active.slice(0,16)+'/';
const raw=read(slot+'manifest.json');
if(sha(raw)!==state.active) throw Error('Invalid app manifest');
const manifest=JSON.parse(raw);
if(manifest.format!==marker) throw Error('Unsupported package');
const base='resources/app/mcp/';
const parts=['server.mjs','package.json','tools.json','node_modules/@modelcontextprotocol/sdk/package.json'];
for(const name of fs.readdirSync(path.join(root,slot,base))) if(name.endsWith('.mjs')) parts.push(name);
for(const name of new Set(parts)){
  if(sha(read(slot+base+name))!==manifest.files[base+name]) throw Error('Damaged AI tools. Restore the previous package.');
}
const profile=path.join(root,'review-profile');
if(fs.existsSync(profile)&&path.relative(profile,fs.realpathSync.native(profile))) throw Error('Invalid review profile');
process.env.CHAESSI_INSTALL_ROOT=root;
process.env.CHAESSI_MCP_ENTRY=path.join(root,'mcp/server.mjs');
process.env.CHAESSI_PRIVATE_TEST_PROFILE=profile;
process.env.CHAESSI_NEXT_REVIEW='1';
for(const key of ['NAI_ACCESS_TOKEN','NOVELAI_TOKEN','OPENAI_API_KEY','GEMINI_API_KEY'])delete process.env[key];
function changed() {
  try { return JSON.parse(read('current.json')).active!==state.active; }
  catch { return true; }
}
// Never replay a call or forward it into another app generation. The client
// must establish a fresh session and request the new list on reconnect.
fs.watchFile(pointer,{interval:300,persistent:false},()=>{if(changed())process.exit(0)});
if(changed()) throw Error('Update in progress. Reconnect.');
await import(pathToFileURL(path.join(root,slot,base,'server.mjs')).href);
