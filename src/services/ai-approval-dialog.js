
const labels = {
  ko:['AI 작업 승인','거절','한 번 허용','요청한 작업자','저장 자료 변경','삭제','외부 전송 및 생성','횟수 또는 대상 수','예상 비용 상한','만료','반복 시 무작위 문구·순차 선택·자동 시드가 달라질 수 있습니다.','서비스의 실제 차감액과 다를 수 있습니다.'],
  ja:['AI 操作の確認','拒否','今回のみ許可','依頼元','保存データの変更','削除','外部送信と生成','回数または件数','見積額の上限','有効期限','繰り返すとランダムな文、順番選択、自動シードが変わる場合があります。','実際の請求額とは異なる場合があります。'],
  en:['Review AI action','Deny','Allow once','Requested by','Change saved data','Delete','Send externally and generate','Count','Estimated cost ceiling','Expires','Random text, sequential choices and automatic seeds can vary with each repetition.','The service may charge a different amount.'],
};
let tail = Promise.resolve();
const display = value => JSON.stringify(value).replace(/[\u202a-\u202e\u2066-\u2069]/g,'').slice(0,1200);

export function showApproval(child,m,host) {
  const run = async () => {
    let approved = false;
    try {
      if (!child?.connected || !(m.expires_at > Date.now())) return;
      const {app,dialog} = host ?? await import('electron');
      const l = labels[app.getLocale().split('-')[0]] ?? labels.en;
      const paid = m.effect==='paid';
      const lines = [
        l[3]+'  '+display(m.actor),l[7]+'  '+m.count,
        ...(paid ? [l[8]+'  '+m.max_anlas+' Anlas',l[11],m.count>1 ? l[10] : ''] : []),
        l[9]+'  '+new Date(m.expires_at).toLocaleString(),
        'ID  '+display(m.request_id).slice(0,90),'SHA-256  '+m.digest,
        ...Object.entries(m.details).filter(([,v])=>v!=null).map(([key,v])=>key+'  '+display(v)),
      ];
      const controller = new AbortController();
      const timer = setTimeout(()=>controller.abort(),Math.max(0,m.expires_at-Date.now()));
      try {
        const {response} = await dialog.showMessageBox({
          title:l[0],message:l[paid?6:m.effect==='delete'?5:4]+' · '+m.name,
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
