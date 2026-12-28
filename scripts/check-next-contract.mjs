import {readFile} from 'node:fs/promises';
import {checkReleaseVersions} from './sync-version.mjs';
import {audit,root} from './action-audit.mjs';
import {renderCatalog,checkGenerated} from './next-docs.mjs';

const read=async file=>(await readFile(new URL('../'+file,import.meta.url),'utf8')).replaceAll('\r\n','\n');
const [flag,peer,...rest]=process.argv.slice(2);
if(flag!==undefined&&(flag!=='--peer'||!peer||rest.length))throw Error('Expected --peer <second tree>');
const versions=await checkReleaseVersions(root);
const approved=JSON.parse(await read('tests/next-contract-reviewed.json'));
// Scan direct side effects before loading any newly discovered handler.
const load=async()=>(await import('../src/automation/engine.js')).catalog;
const result=await audit(root,load,approved,{peer});
const catalog=await load();
checkGenerated(await read('docs/MCP-Catalog.md'),renderCatalog(catalog,versions));
console.log('Action checks passed',JSON.stringify(result));
