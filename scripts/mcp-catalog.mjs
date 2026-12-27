import {writeFile} from 'node:fs/promises';
import {catalog} from '../src/automation/engine.js';
// The adapter ships a frozen contract, independent of the app build number.
await writeFile(new URL('../mcp/tools.json',import.meta.url),JSON.stringify(catalog,null,2)+'\n');
console.log('Exported',catalog.length,'MCP operations.');
