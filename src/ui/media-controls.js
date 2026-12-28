import {runAction} from '../actions/ui.js';
import {getLanguage,t} from './i18n.js';

const labels = {
  alpha:['불투명도 (0–255)','Opacity (0–255)','不透明度 (0–255)'],
  mask:['생성 마스크 확인','Preview generation mask','生成マスクを確認'],
  offline:['계정 조회 없이 예상 비용 보기','Estimate offline','オフラインで見積もる'],
  offlineDone:['계정 조회 없이 계산했습니다. 실행하려면 작업을 검토하세요.','Offline estimate. Review the operation before running.','アカウント照会なしの見積もりです。実行前に操作を確認してください。'],
  folder:['내 작업 폴더','My workspace files','自分の作業フォルダー'],
  refresh:['목록 새로 고침','Refresh files','一覧を更新'],
  open:['선택 이미지 열기','Open selected image','選択画像を開く'],
  save:['작업 폴더에 저장','Save to workspace','作業フォルダーに保存'],
  saved:['작업 폴더에 저장했습니다.','Saved to workspace.','作業フォルダーに保存しました。'],
  saveCanvas:['캔버스 PNG 저장','Save canvas PNG','キャンバス PNG を保存'],
  import:['이미지 또는 짝 ZIP 추가','Add image or pair ZIP','画像またはペア ZIP を追加'],
  pair:['현재 이력의 짝 ZIP 저장','Save current history pair ZIP','現在の履歴のペア ZIP を保存'],
  download:['원본 파일 다운로드','Download original file','元ファイルをダウンロード'],
  preview:['흰 배경 미리보기 · 메타데이터 제거 · 최대 512px','White preview · No metadata · Up to 512px','白背景プレビュー · メタデータなし · 最大 512px'],
  choose:['파일을 선택하세요.','Choose a file.','ファイルを選択してください。'],
  empty:['저장된 파일이 없습니다.','No files saved.','保存したファイルはありません。'],
  noPair:['인페인트 이력을 먼저 여세요.','Open an Inpaint history item first.','先にインペイントの履歴を開いてください。'],
  failed:['파일 형식과 크기를 확인하세요.','Check the file format and size.','ファイルの形式とサイズを確認してください。'],
};
export const mediaLabel = key => labels[key][{ko:0,en:1,ja:2}[getLanguage()]];
function translate() {
  for(const el of document.querySelectorAll('[data-media-label]')) {
    el.dataset.noI18n='';
    el.textContent=mediaLabel(el.dataset.mediaLabel);
  }
}

function viewPng(data,key) {
  const panel=document.createElement('dialog');
  panel.className='image-tools-dialog';
  panel.id='mediaPreview';
  panel.innerHTML='<header class="dialog-header"><h3></h3><button type="button"></button></header><img><div class="actions"><a download></a><button type="button" data-media-label="save"></button></div><p role="status"></p>';
  const img=panel.querySelector('img'), link=panel.querySelector('a');
  panel.querySelector('h3').textContent=img.alt=mediaLabel(key);
  img.style.cssText='display:block;max-width:100%;max-height:65vh;margin:12px auto;object-fit:contain';
  img.src=link.href='data:image/png;base64,'+data;
  link.download=key==='mask'?'generation-mask.png':'preview.png';
  link.textContent=t('Save PNG');
  const close=panel.querySelector('header button');
  close.textContent=t('Close');
  close.onclick=()=>panel.close();
  const save=panel.querySelector('[data-media-label]');
  save.onclick=async()=>{
    save.disabled=true;
    try {
      const item=await runAction('workspace_export',{data});
      panel.querySelector('p').textContent=mediaLabel('saved')+' '+item.name;
    } catch(error) { save.disabled=false;panel.querySelector('p').textContent=error.message; }
  };
  panel.onclose=()=>panel.remove();
  document.body.append(panel);
  translate();
  panel.showModal();
}

export async function previewMask(data,padding) {
  const result=await runAction('prepare_inpaint_mask',{data,padding});
  viewPng(result.images[0].data,'mask');
}

export function bindMediaControls({dialog,load,status,canvas,historyId,markSaved}) {
  const box=document.createElement('details');
  box.id='mediaWorkspace';
  box.innerHTML=`<summary data-media-label="folder"></summary>
    <label><span data-media-label="import"></span><input type="file" accept="image/png,image/jpeg,image/webp,.zip"></label>
    <button type="button" id="mediaRefresh" data-media-label="refresh"></button>
    <label><span data-media-label="folder"></span><select id="mediaFiles" data-no-i18n></select></label>
    <div class="actions"><button type="button" id="mediaOpen" data-media-label="open"></button>
    <button type="button" id="mediaDownload" data-media-label="download"></button>
    <button type="button" id="mediaSave" data-media-label="saveCanvas"></button>
    <button type="button" id="mediaPair" data-media-label="pair"></button></div>`;
  const preview=document.createElement('button');
  preview.type='button';preview.id='mediaCleanPreview';preview.dataset.mediaLabel='preview';
  dialog.querySelector('#toolUpload').after(preview,box);
  translate();
  document.addEventListener('chaessi:language-change',translate);
  const select=box.querySelector('select');
  let version=0;
  async function refresh(selected) {
    const rev=++version, options=[];
    let offset=0;
    do {
      const {items,total}=await runAction('list_workspace_images',{offset,limit:100});
      if(rev!==version)return;
      for(const item of items) {
        for(const entry of item.entries ?? [undefined]) {
          const option=new Option(entry?entry+' · '+item.name:item.name,item.file_id);
          if(entry)option.dataset.entry=entry;
          options.push(option);
        }
      }
      offset+=items.length;
      if(!items.length||offset>=total)break;
    } while(true);
    select.replaceChildren(...(options.length?options:[new Option(mediaLabel('empty'),'')]));
    if(selected)select.value=selected;
  }
  function action(fn) {
    return async event=>{
      try { await fn(event); } catch(e) { status(e.message,true); }
    };
  }
  async function save(args,onSaved) {
    const item=await runAction('workspace_export',args);
    onSaved?.();
    await refresh(item.file_id);
    status(mediaLabel('saved')+' '+item.name);
  }
  function fileId() {
    if(!select.value)throw new Error(mediaLabel('choose'));
    return select.value;
  }
  box.ontoggle=action(()=>box.open&&refresh());
  box.onchange=e=>e.stopPropagation();
  box.querySelector('#mediaRefresh').onclick=action(()=>refresh());
  box.querySelector('#mediaSave').onclick=action(()=>{
    const data=canvas();
    return save({data},()=>{if(canvas()===data)markSaved();});
  });
  box.querySelector('#mediaPair').onclick=action(()=>{
    const id=historyId();
    if(!id)throw new Error(mediaLabel('noPair'));
    return save({pair_ids:[id]});
  });
  box.querySelector('input').onchange=action(async e=>{
    const file=e.target.files[0];
    e.target.value='';
    if(!file)return;
    if(file.size>64*1024*1024)throw new Error(mediaLabel('failed'));
    const data=new Uint8Array(await file.arrayBuffer()).toBase64();
    await save(/\.zip$/i.test(file.name)?{pair_zip:data}:{data});
  });
  box.querySelector('#mediaOpen').onclick=action(async()=>{
    const {images:[image]}=await runAction('image_read',{file_id:fileId(),entry:select.selectedOptions[0].dataset.entry});
    const file=new File([Uint8Array.fromBase64(image.data)],'workspace.'+image.mimeType.slice(6),{type:image.mimeType});
    await load({file});
  });
  box.querySelector('#mediaDownload').onclick=action(async()=>{
    const file=await runAction('workspace_read',{file_id:fileId()});
    const link=document.createElement('a');
    const url=URL.createObjectURL(new Blob([Uint8Array.fromBase64(file.data)],{type:file.mimeType}));
    link.href=url;link.download=file.fileName;link.click();
    setTimeout(()=>URL.revokeObjectURL(url),5000);
  });
  preview.onclick=action(async()=>{
    const result=await runAction('image_read',{data:canvas(),preview:true});
    viewPng(result.images[0].data,'preview');
  });
}
