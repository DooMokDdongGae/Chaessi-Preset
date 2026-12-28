import {readFile,writeFile} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import {catalog,contractVersion} from '../src/automation/engine.js';

const mode=process.argv[2]??'--write';
if(!['--write','--check'].includes(mode)||process.argv.length>3)throw Error('Expected --write or --check');
const file=new URL('../mcp/tools.json',import.meta.url);
const content=JSON.stringify(catalog,null,2)+'\n';
if(mode==='--write')await writeFile(file,content);
const actual=(await readFile(file,'utf8')).replaceAll('\r\n','\n');
if(actual!==content||!isDeepStrictEqual(JSON.parse(actual),catalog))
  throw Error('Stale or manually edited mcp/tools.json. Run node scripts/mcp-catalog.mjs.');
console.log(mode,catalog.length,'operations, contract',contractVersion);
