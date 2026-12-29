// Match the folder edition's two permanent Node entry points. Both run
// the same SDK and server under resources/app with the original actor args.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {labels} from '../src/ui/ai-connect-text.js';

export const receiver='Chaessi Preset.exe';
export const companions=[receiver+'.chaessi-release.json',receiver+'.chaessi-release.sig',
  'chaessi-publisher-keys.json','chaessi-publisher-keys.sig'];
export const folderName=version=>'Chaessi-Preset-'+version;

function startHere(version){
  const docs='https://github.com/DooMokDdongGae/Chaessi-Preset/blob/main/docs/MCP.';
  return [
    'Chaessi Preset '+version+'  |  Windows x64  |  Folder',
    '=======================================================',
    '',
    '한국어',
    'ZIP 전체를 쓰기 가능한 새 폴더에 한 번만 풀고 Chaessi Preset.exe를 실행하세요.',
    '실행 파일과 mcp 폴더를 포함한 구성 파일을 함께 두세요. 바로가기는 EXE로 만드세요.',
    '기존 사용자 데이터를 그대로 사용합니다. 한 번에 한 버전만 실행하세요.',
    'AI 연결은 앱에서 설정하세요. 기존 등록이 있다면 먼저 연결을 확인하고 이전 경로를 보존하세요.',
    docs+'ko.md',
    '',
    'English',
    'Extract the whole ZIP once into a new writable folder and run Chaessi Preset.exe.',
    'Keep all files and the mcp folder together. For desktop access, create a shortcut to the EXE.',
    'Your existing profile is used. Run only one version at a time.',
    'Use Connect AI in the app. Check existing connections before moving any previous installation.',
    docs+'en.md',
    '',
    '日本語',
    'ZIP 全体を書き込み可能な新しいフォルダーに一度だけ展開し、Chaessi Preset.exe を起動してください。',
    '実行ファイルと mcp フォルダーを含む全ファイルを一緒に保管し、必要に応じてショートカットを作成してください。',
    '既存のユーザーデータを引き継ぎます。複数のバージョンを同時に起動しないでください。',
    '「AI 接続」で設定できます。既存の接続を確認するまで以前のフォルダーを残してください。',
    docs+'ja.md',
    '',
  ].join('\n');
}

function adapterGuide({app,mcp}){
  const prompt=locale=>{
    const t=labels(locale);
    return '> '+[t.intro,t.consent,t.checkOnly].join(' ');
  };
  const docs='https://github.com/DooMokDdongGae/Chaessi-Preset/blob/main/docs/MCP.';
  return [
    '# Chaessi Preset '+app+' · MCP '+mcp,
    '',
    '앱에서 **AI 연결**을 열어 등록하세요. 기존 등록은 그대로 두고 업데이트할 때 앱과 이 폴더를 함께 교체하세요.',
    '',
    prompt('ko'),
    '',
    "**뮤즈에 부탁하기**를 눌러 뮤즈에게 요청하세요. 중계기가 없으면 먼저 만들어 연결하고, 있으면 재사용해 달라고 하세요. **다른 AI**는 **연결 요청 복사**를 눌러 해당 AI에게 보내세요. 가능하면 직접 연결하고 필요할 때만 중계기를 쓰도록 요청하세요.",
    '',
    'Use **Connect AI** in the app. Keep your existing registration and update this folder together with the app.',
    '',
    prompt('en'),
    '',
    "Select **Ask Muse** to have Muse create a relay and connect, or reuse an existing relay. For **Another AI**, select **Copy connection request** and send it to that AI. Ask it to connect directly if supported and use a relay only if needed.",
    '',
    'アプリで **AI 接続** を開きます。登録はそのままにし、更新時はアプリとこのフォルダーを一緒に交換してください。',
    '',
    prompt('ja'),
    '',
    "**ミューズに依頼**で、中継プログラムがなければ作成して接続し、あれば再利用するよう頼みます。**その他の AI** では **接続依頼をコピー** を選び、その AI に送ります。可能なら直接接続し、必要な場合だけ中継を使ってもらいます。",
    '',
    'Node.js · STDIO · mcp/server.mjs --actor <ID>',
    '',
    '[한국어]('+docs+'ko.md) · [English]('+docs+'en.md) · [日本語]('+docs+'ja.md)',
    '',
  ].join('\n');
}

export function folderFiles(runtime){
  const app=path.join(runtime,'resources/app');
  const read=name=>fs.readFileSync(path.join(app,name));
  const version=JSON.parse(read('package.json')).version;
  const mcp=JSON.parse(read('mcp/package.json')).version;
  return new Map([
    ['LICENSE',read('LICENSE')],
    ['THIRD_PARTY_NOTICES.md',read('THIRD_PARTY_NOTICES.md')],
    ['START-HERE.txt',Buffer.from(startHere(version))],
    ['mcp/server.mjs',Buffer.from("import '../resources/app/mcp/server.mjs';\n")],
    ['mcp/package.json',read('mcp/package.json')],
    ['mcp/tools.json',read('mcp/tools.json')],
    ['mcp/README.md',Buffer.from(adapterGuide({app:version,mcp}))],
  ]);
}

export function completeFolder(runtime){
  assert(fs.lstatSync(path.join(runtime,'resources/app/mcp/server.mjs')).isFile());
  const files=folderFiles(runtime);
  fs.mkdirSync(path.join(runtime,'mcp'));
  for(const [name,data] of files)fs.writeFileSync(path.join(runtime,name),data,{flag:'wx'});
}
