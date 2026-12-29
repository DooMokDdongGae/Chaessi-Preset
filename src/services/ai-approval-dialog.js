
const labels = {
  ko:['AI 작업 승인','거절','한 번 허용','요청한 작업자','저장 자료 변경','삭제','횟수 또는 대상 수','만료'],
  ja:['AI 操作の確認','拒否','今回のみ許可','依頼元','保存データの変更','削除','回数または件数','有効期限'],
  en:['Review AI action','Deny','Allow once','Requested by','Change saved data','Delete','Count','Expires'],
};
let tail = Promise.resolve();
const display = value => JSON.stringify(value).replace(/[\u202a-\u202e\u2066-\u2069]/g,'').slice(0,1200);

export function showApproval(child,m,host) {
  const run = async () => {
    let approved = false;
    try {
      if (!['write','delete'].includes(m.effect) || !child?.connected || !(m.expires_at > Date.now())) return;
      const {app,dialog} = host ?? await import('electron');
      const l = labels[app.getLocale().split('-')[0]] ?? labels.en;
      const lines = [
        l[3]+'  '+display(m.actor),l[6]+'  '+m.count,
        l[7]+'  '+new Date(m.expires_at).toLocaleString(),
        'ID  '+display(m.request_id).slice(0,90),'SHA-256  '+m.digest,
        ...Object.entries(m.details).filter(([,v])=>v!=null).map(([key,v])=>key+'  '+display(v)),
      ];
      const controller = new AbortController();
      const timer = setTimeout(()=>controller.abort(),Math.max(0,m.expires_at-Date.now()));
      try {
        const {response} = await dialog.showMessageBox({
          title:l[0],message:l[m.effect==='delete'?5:4]+' · '+m.name,
          type:'warning',detail:lines.filter(Boolean).join('\n'),buttons:[l[1],l[2]],
          defaultId:0,cancelId:0,noLink:true,signal:controller.signal,
        });
        approved = response===1 && Date.now()<m.expires_at;
      } finally {clearTimeout(timer);}
    } finally {
      if (child?.connected) child.send({channel:'ai-approval-result',id:m.id,digest:m.digest,approved},()=>{});
    }
  };
  tail=tail.then(run,run).catch(()=>{});
  return tail;
}
