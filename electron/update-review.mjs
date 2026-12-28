// Review-only desktop and update controls. An unpacked build and a Portable
// opened without the launch scripts must be just as isolated as Start.cmd.
import fs from 'node:fs';
import path from 'node:path';
import {directory,lease,state,applyUpdate,rollback} from './update-store.mjs';

export function reviewBootstrap(app,projectRoot) {
  const env=process.env;
  const version=JSON.parse(fs.readFileSync(path.join(projectRoot,'package.json'),'utf8')).version;
  if(!version.startsWith('0.0.0-next.')) return {};
  const exe=env.PORTABLE_EXECUTABLE_FILE||process.execPath;
  const parent=path.dirname(exe);
  const managed=app.isPackaged && path.basename(path.dirname(parent))==='releases' &&
    /^[a-f0-9]{16}$/.test(path.basename(parent));
  const root=managed?directory(path.resolve(parent,'../..')):app.isPackaged?parent:projectRoot;
  const action=managed && process.argv.find(x=>['--review-update','--review-restore'].includes(x));
  const profile=action?path.join(root,'review-home','controller'):managed?path.join(root,'review-profile'):(!app.isPackaged&&env.CHAESSI_PRIVATE_TEST_PROFILE)||
    path.join(root,'.next-review','profile');
  if(!path.isAbsolute(profile)) throw Error('An isolated test folder is required.');
  const publicLocations=[env.APPDATA,env.USERPROFILE&&path.join(env.USERPROFILE,'AppData','Roaming')];
  try { publicLocations.push(app.getPath('appData')); } catch { /* fresh Windows test home */ }
  const normalized=path.resolve(profile).toLowerCase();
  if(normalized===path.parse(normalized).root || publicLocations.filter(Boolean).some(dir=>{
    const real=path.resolve(dir,'Chaessi Preset').toLowerCase();
    return real===normalized || normalized.startsWith(real+path.sep) || real.startsWith(normalized+path.sep);
  }))throw Error('A separate absolute review profile is required.');
  const ensure=dir=>{
    let parent=dir;
    while(!fs.existsSync(parent)){
      const upper=path.dirname(parent);
      if(upper===parent)throw Error('Invalid review path');
      parent=upper;
    }
    if(path.relative(path.resolve(parent),fs.realpathSync.native(parent)))throw Error('Invalid review path');
    fs.mkdirSync(dir,{recursive:true});
    return directory(dir);
  };
  ensure(profile);
  const home=ensure(path.join(managed?root:profile,'review-home','USERPROFILE'));
  env.HOME=env.USERPROFILE=home;
  env.APPDATA=ensure(path.join(home,'AppData','Roaming'));
  env.LOCALAPPDATA=ensure(path.join(home,'AppData','Local'));
  env.TEMP=env.TMP=ensure(path.join(env.LOCALAPPDATA,'Temp'));
  app.setPath('appData',env.APPDATA);
  app.setPath('userData',profile);
  app.setPath('sessionData',ensure(path.join(profile,action?'controller-session':'primary-window')));
  app.setPath('crashDumps',ensure(path.join(profile,'crash-dumps')));
  app.setAppLogsPath(ensure(path.join(profile,'logs')));
  env.CHAESSI_PRIVATE_TEST_PROFILE=profile;
  env.CHAESSI_NEXT_REVIEW='1';
  env.CHAESSI_INSTALL_ROOT=root;
  env.CHAESSI_MCP_ENTRY=path.join(root,'mcp/server.mjs');
  if(!managed && app.isPackaged) env.CHAESSI_MCP_ENTRY=path.join(projectRoot,'mcp/server.mjs');
  for(const key of ['NAI_ACCESS_TOKEN','NOVELAI_TOKEN','OPENAI_API_KEY','GEMINI_API_KEY']) delete env[key];
  if(managed) env.PORT='0';
  return {action,root,isolated:true,acquire(){
    if(!managed)return;
    const release=lease(root);
    if(state(root).active.slice(0,16)!==path.basename(parent)){
      release();throw Error('Inactive version. Use Start.cmd in the review folder.');
    }
    app.once('quit',release);
    process.once('exit',release);
  }};
}

const copy={
  ko:['기존 검수판 폴더 선택','앱과 AI 도구 업데이트','직전 버전으로 복원','닫기','기존 앱을 완전히 종료하세요. 선택한 검수판의 앱과 AI 도구만 함께 바뀝니다.','완료했습니다. 기존 폴더의 Start.cmd로 열고 AI를 다시 연결하세요.','검수판과 파일 무결성을 확인하세요.','앱을 완전히 종료한 다음 다시 시도하세요.','복원 가능한 이전 버전이 없습니다.','기존 등록 경로가 사라졌습니다. 원래 폴더를 복원하세요.'],
  ja:['既存のテスト版フォルダーを選択','アプリとAIツールを更新','前のバージョンに戻す','閉じる','アプリを完全に終了してください。選択したテスト版のアプリとAIツールを一緒に切り替えます。','完了しました。元のフォルダーのStart.cmdから開き、AIを再接続してください。','テスト版とファイルの整合性を確認してください。','アプリを完全に終了してから再試行してください。','復元できる以前のバージョンがありません。','登録先が見つかりません。元のフォルダーを復元してください。'],
  en:['Select the existing review folder','Update app and AI tools','Restore previous version','Close','Quit the existing app first. This switches the selected review app and AI tools together.','Done. Use Start.cmd in the original folder and reconnect your AI.','Check the review folder and package integrity.','Fully quit the app and try again.','No previous version to restore.','The registered location is missing. Restore the original folder.'],
};
export async function reviewDialog({app,dialog},{action,root}) {
  const t=copy[app.getLocale().split('-')[0]]||copy.en;
  const restore=action==='--review-restore';
  try {
    const chosen=await dialog.showOpenDialog({title:t[0],properties:['openDirectory']});
    if(chosen.canceled||chosen.filePaths.length!==1)return;
    const target=chosen.filePaths[0];
    const answer=await dialog.showMessageBox({type:'question',message:t[4],detail:target,
      buttons:[t[3],t[restore?2:1]],defaultId:0,cancelId:0});
    if(answer.response!==1)return;
    const result=restore?rollback(target):applyUpdate(root,target);
    await dialog.showMessageBox({message:result.active==='legacy'?'4.0.4 · '+t[2]:t[5]});
  } catch(error) {
    const n={CLOSE_APP_FIRST:7,NO_PREVIOUS_VERSION:8,REGISTRATION_PATH_MISSING:9}[error.message]||6;
    await dialog.showMessageBox({type:'error',message:t[n]});
  } finally { app.quit(); }
}
