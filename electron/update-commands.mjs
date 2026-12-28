// Plain ASCII batch files pass the installation directory via the environment.
// No folder name, user input or manifest value is interpolated into shell code.
export function commands() {
  const result={};
  for(const [file,option] of [['Start.cmd',''],['Update.cmd','--review-update'],['Restore.cmd','--review-restore']]){
    const code=[
      "$ErrorActionPreference='Stop'",
      "$root=$env:CHAESSI_REVIEW_BASE",
      "function CheckFile($f) {if((Get-Item -LiteralPath $f -Force).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Invalid path'}}",
      "function FileDigest($f){$h=[Security.Cryptography.SHA256]::Create();$s=[IO.File]::OpenRead($f);try{return ([BitConverter]::ToString($h.ComputeHash($s))).Replace('-','')}finally{$s.Dispose();$h.Dispose()}}",
      "CheckFile $root",
      "$file=Join-Path $root 'current.json'",
      "CheckFile $file",
      "$id=(Get-Content -Raw -LiteralPath $file -Encoding UTF8|ConvertFrom-Json).active",
      "if($id -cnotmatch '^[a-f0-9]{64}$'){throw 'Invalid version'}",
      "$dir=Join-Path $root 'releases'",
      "CheckFile $dir",
      "$dir=Join-Path $dir $id.Substring(0,16)",
      "CheckFile $dir",
      "$file=Join-Path $dir 'manifest.json'",
      "CheckFile $file",
      "if((FileDigest $file) -ne $id){throw 'Invalid manifest'}",
      "$item=Get-Content -LiteralPath $file -Raw -Encoding UTF8|ConvertFrom-Json",
      "$name=$item.executable",
      "if($item.format -ne 'chaessi-next-review/1' -or $name -notmatch '^[a-z0-9._ -]+\\.exe$'){throw 'Invalid app'}",
      "$exe=Join-Path $dir $name",
      "CheckFile $exe",
      "if((FileDigest $exe) -ne $item.files.PSObject.Properties[$name].Value){throw 'Invalid app hash'}",
      "$homeDir=Join-Path $root 'review-home'",
      "[void][IO.Directory]::CreateDirectory($homeDir)",
      "CheckFile $homeDir",
      "function NewFolder($parent,$leaf){$p=Join-Path $parent $leaf;[void][IO.Directory]::CreateDirectory($p);CheckFile $p;return $p}",
      "$env:USERPROFILE=NewFolder $homeDir 'USERPROFILE'",
      "$env:HOME=$env:USERPROFILE",
      "$base=NewFolder $env:USERPROFILE 'AppData'",
      "$env:APPDATA=NewFolder $base 'Roaming'",
      "$env:LOCALAPPDATA=NewFolder $base 'Local'",
      "$env:TEMP=NewFolder $env:LOCALAPPDATA 'Temp'",
      "$env:TMP=$env:TEMP",
      "foreach($key in 'NODE_OPTIONS','NODE_PATH','ELECTRON_RUN_AS_NODE','NAI_ACCESS_TOKEN','NOVELAI_TOKEN','GEMINI_API_KEY','OPENAI_API_KEY'){[Environment]::SetEnvironmentVariable($key,$null)}",
      "Start-Process -FilePath $exe -WorkingDirectory $root"+(option?" -ArgumentList '"+option+"'":""),
    ].join(';');
    result[file]=['@echo off','setlocal DisableDelayedExpansion','set "CHAESSI_REVIEW_BASE=%~dp0"',
      '"%SystemRoot%\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" -NoLogo -NoProfile -NonInteractive -Command "' + code + '"',
      'if errorlevel 1 (echo Review package failed. Restore from a verified copy. & pause & exit /b 1)',''].join('\r\n');
  }
  return result;
}