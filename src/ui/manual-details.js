// Used by the offline reader and copied into the versioned Pages artifact.
export function searchableHelp(chapter, locale) {
  return JSON.stringify([chapter[locale], chapter.imageNote?.[locale],
    chapter.illustrations?.map(i => i.caption[locale]), chapter.table?.[locale],
    chapter.config, chapter.request?.[locale], chapter.links?.[locale]]).toLocaleLowerCase(locale);
}

export function appendHelpDetails(article, chapter, locale, online = false) {
  const words = (ko,en,ja) => ({ko,en,ja})[locale];
  const element = (tag, text, parent = article) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  };
  article.style.overflowWrap = 'anywhere';
  if (chapter.table) {
    const table = element('table');
    table.style.cssText = 'width:100%;border-collapse:collapse;text-align:left;font-size:.94em';
    element('caption',chapter[locale][0],table).style.fontWeight = 'bold';
    const head = element('thead',null,table);
    const body = element('tbody',null,table);
    chapter.table[locale].forEach((cells,i) => {
      const row = element('tr',null,i ? body : head);
      cells.forEach((value,j) => {
        const cell = element(i && j ? 'td' : 'th',value,row);
        cell.style.cssText = 'padding:.55em .35em;border-bottom:1px solid #526374;vertical-align:top';
        if (!i) { cell.scope='col'; cell.style.background='#253139'; }
        else if (!j) cell.scope='row';
      });
    });
  }
  const sample = chapter.config || chapter.request?.[locale];
  if (sample) {
    element(online?'h3':'h4',chapter.config ? 'Claude Desktop · JSON' :
      words('AI에 보낼 요청 예문','Setup request for your AI','AI に渡す依頼文'));
    const pre = element('pre',sample);
    pre.tabIndex=0;
    pre.style.cssText='white-space:pre-wrap;user-select:text;overflow-wrap:anywhere;font-size:.9em;padding:1em;background:#202c39;border-radius:8px';
    const select = element('button',words('예문 전체 선택','Select entire example','例文をすべて選択'));
    select.type='button';
    select.onclick=()=>{
      pre.focus({preventScroll:true});
      const range = document.createRange();
      range.selectNodeContents(pre);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    };
    element('span',' · Ctrl+C');
  }
  if (chapter.links) {
    element(online?'h3':'h4',words('참고 자료','Resources','参考資料'));
    const links = element('ul');
    for (const [name,url] of chapter.links[locale]) {
      const item = element('li',null,links);
      if (online) element('a',name,item).href = url;
      else {
        element('strong',name,item);
        const address = element('div',url,item);
        address.style.cssText='user-select:all;font-size:.88em;color:#a3e3df';
      }
    }
  }
}
