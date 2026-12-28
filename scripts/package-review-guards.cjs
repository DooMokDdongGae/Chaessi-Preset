// Review builds cannot silently fall back to a real app or provider.
const fs=require('node:fs');
const path=require('node:path');
const adapterGuard="if(process.env.CHAESSI_NEXT_REVIEW!=='1'||!process.env.CHAESSI_PRIVATE_TEST_PROFILE)throw Error('Use the review folder mcp/server.mjs entry.');\n";
const serverGuard="import './electron/update-network.mjs';\n";
function guardAdapter(dir) {
  const file=path.join(dir,'server.mjs');
  const source=fs.readFileSync(file,'utf8');
  if(!source.startsWith(adapterGuard)) fs.writeFileSync(file,adapterGuard+source);
}
function guardReviewBuild(dir) {
  const pkg=JSON.parse(fs.readFileSync(path.join(dir,'package.json')));
  if(!pkg.version.startsWith('0.0.0-next.'))return;
  const file=path.join(dir,'server.mjs');
  const source=fs.readFileSync(file,'utf8');
  if(!fs.existsSync(path.join(dir,'electron/update-network.mjs')))throw Error('Missing review network hook');
  if(!source.startsWith(serverGuard)) fs.writeFileSync(file,guardedServer(source));
  guardAdapter(path.join(dir,'mcp'));
}
function guardedServer(source){
  const save='if (req.method === "POST" && url.pathname === "/api/settings/token") {';
  if(!source.includes(save))throw Error('Missing review isolation hook');
  return serverGuard+source.replace(save,save+
    '\n      throw httpError(403, "review_only", "Credential storage is disabled in this review build.");');
}
module.exports={guardedServer,guardReviewBuild,guardAdapter,serverGuard,adapterGuard};
