// Change only the app version observed by this isolated server process.
import fs from 'node:fs';
import {syncBuiltinESMExports} from 'node:module';
import assert from 'node:assert/strict';
assert.ok(process.env.CHAESSI_PRIVATE_TEST_PROFILE && process.send);
const pkg = new URL('../package.json',import.meta.url).href;
const read = fs.readFileSync;
fs.readFileSync = function(file,...args) {
  const data = read.call(this,file,...args);
  return file?.href === pkg ? JSON.stringify({...JSON.parse(data),version:'4.0.99'}) : data;
};
syncBuiltinESMExports();
