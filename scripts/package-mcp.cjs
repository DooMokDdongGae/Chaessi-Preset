// Stage the public Node STDIO server next to the Portable executable.
// Resolve from the root lock, but keep only the adapter's production graph.
const fs = require('node:fs');
const path = require('node:path');
const {copyDependencies, collectDependencies} = require('./package-dependencies.cjs');

function stageMcp(output) {
  const root = path.resolve(__dirname, '..');
  const source = path.join(root, 'mcp');
  const target = path.resolve(output);
  if (fs.existsSync(target)) throw new Error('Choose a new, empty output path for the MCP directory.');
  const manifest = JSON.parse(fs.readFileSync(path.join(source, 'package.json'), 'utf8'));
  const lock = require('../package-lock.json');
  for (const [name, version] of Object.entries(manifest.dependencies)) {
    if (lock.packages['node_modules/' + name]?.version !== version) throw new Error('MCP dependency lock mismatch: ' + name);
  }
  fs.mkdirSync(path.dirname(target), {recursive:true});
  fs.mkdirSync(target);
  for (const file of [...fs.readdirSync(source).filter(name => /^[\w-]+\.mjs$/.test(name)),'tools.json','package.json']) {
    fs.copyFileSync(path.join(source,file),path.join(target,file),fs.constants.COPYFILE_EXCL);
  }
  const copied = copyDependencies(root, target, manifest);
  const installed = collectDependencies(target, {lock});
  if (installed.size !== copied.size) throw new Error('Unexpected MCP dependency graph.');
  return {name:manifest.name, version:manifest.version, packages:installed.size};
}

module.exports = {stageMcp};
if (require.main === module) {
  if (process.argv.length !== 3) throw new Error('Usage: node scripts/package-mcp.cjs <new-output-mcp-directory>');
  console.log(JSON.stringify(stageMcp(process.argv[2])));
}
