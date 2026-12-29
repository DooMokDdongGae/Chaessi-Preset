// Build a single folder ZIP from a verified win-unpacked directory.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {folderName} from './package-folder.mjs';
import {verifyExtraction} from './package-release-verify.mjs';
import {hashFile} from './signed-release.mjs';

export function makeZip(stage, output, folder='') {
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
        $entry = $zip.CreateEntry($env:PRESET_PREFIX + $name)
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
        if ($entry.FullName -cne ($env:PRESET_PREFIX + $files[$i])) { throw 'ZIP path mismatch' }
        $data = $entry.Open()
        try { $actual = [Convert]::ToBase64String($hash.ComputeHash($data)) } finally { $data.Dispose() }
        $source = [IO.File]::OpenRead((Join-Path $root.FullName $files[$i]))
        try {
          if ($actual -cne [Convert]::ToBase64String($hash.ComputeHash($source))) { throw 'ZIP contents mismatch' }
        } finally { $source.Dispose() }
      }
    } finally { $zip.Dispose(); $hash.Dispose() }
  `], {
    env: {...process.env, PRESET_STAGE:stage, PRESET_PREFIX:folder?folder+'/':'', PRESET_ARCHIVE:output},
    windowsHide:true, stdio:['ignore','inherit','inherit'],
  });
}

export async function assemble(args) {
  const [input,destination,mode,anchor]=args;
  const qa=mode==='--qa-unsigned';
  assert(input&&destination&&((qa&&args.length===3)||
    (mode==='--publisher-root-base64'&&args.length===4&&/^[a-zA-Z0-9+/]{43}=$/.test(anchor))),
    'Specify <dist> <new-output> and either --qa-unsigned or --publisher-root-base64 <public-anchor>');
  const dist=fs.realpathSync(input);
  const runtime=path.join(dist,'win-unpacked');
  const output=path.resolve(destination);
  assert(!fs.existsSync(output),'Output must be a new directory');
  const relative=path.relative(runtime,path.join(fs.realpathSync(path.dirname(output)),path.basename(output)));
  assert(relative.startsWith('..'+path.sep)||path.isAbsolute(relative),'Output inside runtime');
  const info=await verifyExtraction(dist,runtime,mode,anchor);
  const filename=qa?'UNSIGNED-QA-ONLY.zip':'Chaessi-Preset-v'+info.app+'-Folder-Windows-x64.zip';
  fs.mkdirSync(output);
  const archive=path.join(output,filename);
  makeZip(runtime,archive,folderName(info.app));
  const zip=await hashFile(archive);
  fs.writeFileSync(path.join(output,'SHA256SUMS.txt'),zip.sha256+'  '+filename+'\n',{flag:'wx'});
  return {filename,zip,...info};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(await assemble(process.argv.slice(2)),null,2));
}
