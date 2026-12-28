// Usage: node scripts/package-404-distribution.mjs <dist> <new-output> (--qa-unsigned | --publisher-root-base64 <public-anchor>)
// Input: electron-builder Portable EXE and win-unpacked from the same build.
// Signed mode requires the four existing public signature files next to the EXE.
// No signing credentials, user profile, network or npm install are needed here.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {stageMcp} from './package-mcp.cjs';
import {inspectRuntime,checkDistribution,licenseIndex,oldEntry,forwarder,adapterGuide} from './package-release-verify.mjs';
import {hashFile, verifyReleaseBundle} from './signed-release.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const version = JSON.parse(fs.readFileSync(path.join(root,'package.json'))).version;
const portable = 'Chaessi-Preset-v'+version+'-x64.exe';
const companions = [portable + '.chaessi-release.json', portable + '.chaessi-release.sig',
  'chaessi-publisher-keys.json', 'chaessi-publisher-keys.sig'];
const json = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const file = name => {
  assert(fs.lstatSync(name).isFile(), 'Expected a regular file: ' + name);
  return name;
};

export function makeZip(stage, output) {
  // Windows' inbox .NET ZIP writer. Use one sorted file list and fixed timestamps,
  // then read the archive back, comparing each uncompressed file with the stage.
  const program = path.join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe');
  execFileSync(program, ['-NoProfile', '-NonInteractive', '-Command', String.raw`
    $ErrorActionPreference = 'Stop'
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $root = Get-Item -Force -LiteralPath $env:PRESET_STAGE
    $files = [Collections.Generic.List[string]]::new()
    if ($root.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Linked staging directory' }
    Get-ChildItem -LiteralPath $root.FullName -Force -Recurse | ForEach-Object {
      if ($_.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Linked staging entry' }
      if (!$_.PSIsContainer) {
        $rel = $_.FullName.Substring($root.FullName.Length + 1).Replace('\','/')
        $files.Add($rel)
      }
    }
    $files.Sort([StringComparer]::Ordinal)
    $zip = [IO.Compression.ZipFile]::Open($env:PRESET_ARCHIVE, 'Create')
    try {
      foreach ($name in $files) {
        $entry = $zip.CreateEntry($name)
        $entry.LastWriteTime = [DateTimeOffset]::new(2000,1,1,0,0,0,[TimeSpan]::Zero)
        $stream = $entry.Open()
        try {
          $source = [IO.File]::OpenRead((Join-Path $root.FullName $name))
          try { $source.CopyTo($stream) } finally { $source.Dispose() }
        } finally { $stream.Dispose() }
      }
    } finally { $zip.Dispose() }
    $zip = [IO.Compression.ZipFile]::OpenRead($env:PRESET_ARCHIVE)
    $hash = [Security.Cryptography.SHA256]::Create()
    try {
      if ($zip.Entries.Count -ne $files.Count) { throw 'ZIP entry count mismatch' }
      for ($i = 0; $i -lt $files.Count; $i++) {
        $entry = $zip.Entries[$i]
        if ($entry.FullName -cne $files[$i]) { throw 'ZIP path mismatch' }
        $data = $entry.Open()
        try { $actual = [Convert]::ToBase64String($hash.ComputeHash($data)) } finally { $data.Dispose() }
        $source = [IO.File]::OpenRead((Join-Path $root.FullName $files[$i]))
        try {
          if ($actual -cne [Convert]::ToBase64String($hash.ComputeHash($source))) { throw 'ZIP contents mismatch' }
        } finally { $source.Dispose() }
      }
    } finally { $zip.Dispose(); $hash.Dispose() }
  `], {
    env: {...process.env, PRESET_STAGE:stage, PRESET_ARCHIVE:output},
    windowsHide:true, stdio:['ignore','inherit','inherit'],
  });
}

export async function assemble(args) {
  const [input, destination, mode, anchor] = args;
  const qa = mode === '--qa-unsigned';
  assert(input && destination && ((qa && args.length === 3) ||
    (mode === '--publisher-root-base64' && args.length === 4 && /^[a-zA-Z0-9+/]{43}=$/.test(anchor))),
    'Specify <dist> <new-output> and either --qa-unsigned or --publisher-root-base64 <public-anchor>');
  const dist = fs.realpathSync(input);
  const runtime = path.join(dist, 'win-unpacked');
  const app = path.join(runtime, 'resources/app');
  const output = path.resolve(destination);
  const stage = path.join(output, 'stage');
  const launcher = file(path.join(dist, portable));
  assert.match(version,/^\d+\.\d+\.\d+(-[\w.]+)?$/);
  assert.equal(json(path.join(app, 'package.json')).version, version);
  assert(!fs.existsSync(output), 'Output must be a new directory');
  assert(path.relative(runtime, output).startsWith('..' + path.sep) ||
    path.isAbsolute(path.relative(runtime, output)), 'Output inside runtime');
  const bytes = qa ? [] : companions.map(name => fs.readFileSync(file(path.join(dist,name))));
  assert(!version.startsWith('0.0.0-next.'),'Use scripts/package-next.mjs for a review build');
  let release;
  if (!qa) {
    const checked = verifyReleaseBundle(...bytes, Buffer.from(anchor,'base64'), Date.now(), {channel:'public'});
    release = checked.release;
    assert.equal(release.version,version);
    assert.equal(release.layout,'portable');

  }
  if(qa)assert(!companions.some(name=>fs.existsSync(path.join(dist,name))),'Refusing unsigned output from a signed or partially signed directory');
  const inspection=await inspectRuntime(dist,{signed:release});
  fs.mkdirSync(output);
  fs.mkdirSync(stage);
  const copy = (source, name) => fs.copyFileSync(file(source),path.join(stage,name),fs.constants.COPYFILE_EXCL);
  copy(launcher,portable);
  const exe = await hashFile(path.join(stage,portable));
  if (release) assert.equal(exe.sha256,release.launcher.sha256);
  bytes.forEach((data,index) => fs.writeFileSync(path.join(stage,companions[index]),data,{flag:'wx'}));
  for (const name of ['LICENSE','THIRD_PARTY_NOTICES.md']) copy(path.join(app,name),name);
  const mcp = path.join(stage,'mcp');
  const server = stageMcp(mcp);
  assert.equal(server.version,json(path.join(root,'mcp/package.json')).version);
  fs.writeFileSync(path.join(mcp,'README.md'),adapterGuide(inspection.info),{flag:'wx'});
  for (const name of fs.readdirSync(mcp).filter(name=>/\.(mjs|json)$/.test(name))) {
    assert(fs.readFileSync(path.join(mcp,name)).equals(fs.readFileSync(path.join(app,'mcp',name))),
      'Staged MCP differs from the runtime: ' + name);
  }
  fs.writeFileSync(path.join(mcp,'LICENSES.txt'),licenseIndex(mcp),{flag:'wx'});
  fs.mkdirSync(path.dirname(path.join(stage,oldEntry)),{recursive:true});
  fs.writeFileSync(path.join(stage,oldEntry),forwarder,{flag:'wx'});
  const distribution=await checkDistribution(stage,inspection,bytes);
  const filename = qa ? 'UNSIGNED-QA-ONLY.zip' : 'Chaessi-Preset-v'+version+'-Windows-x64.zip';
  const archive = path.join(output,filename);
  makeZip(stage,archive);
  const zip = await hashFile(archive);
  fs.writeFileSync(path.join(output,'SHA256SUMS.txt'),zip.sha256 + '  ' + filename + '\n' +
    exe.sha256 + '  ' + portable + '\n',{flag:'wx'});
  return {filename,zip,exe,server,publisherSignaturesVerified:!qa,companions:bytes.length,
    runtime:inspection.info,distribution};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(await assemble(process.argv.slice(2)),null,2));
}
