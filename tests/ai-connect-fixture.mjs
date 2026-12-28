import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {contractVersion} from '../src/automation/engine.js';

const json = async file=>JSON.parse(await readFile(file,'utf8'));
export async function testConnection(profile,{readOnly=false,tools=null}={}) {
  const {instance} = await json(path.join(profile,'automation-public-endpoint.json'));
  const {version:mcpVersion} = await json(new URL('../mcp/package.json',import.meta.url));
  const {version:appVersion} = await json(new URL('../package.json',import.meta.url));
  return {instance:randomUUID(),appInstance:instance,client:'integration',appVersion,mcpVersion,
    contract:contractVersion,digest:contractVersion,readOnly,tools};
}
