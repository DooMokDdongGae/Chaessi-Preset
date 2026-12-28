import {labels,requestText} from './ai-connect-text.js';

export function installAIConnect(getLanguage,invoke=window.aiConnect) {
  const open=document.querySelector('#openAIConnect');
  const dialog=document.querySelector('#aiConnectDialog');
  if (!open || !dialog) return;
  let target, state={}, busy=false, removing=false;
  const element=(parent,tag,text,cls)=>{
    const el=document.createElement(tag);
    if (text) el.textContent=text;
    if (cls) el.className=cls;
    parent.append(el);
    return el;
  };
  const button=(parent,text,fn,cls)=>{
    const el=element(parent,'button',text,cls);
    el.type='button';
    el.disabled=busy;
    el.onclick=fn;
    return el;
  };
  async function run(action,option) {
    if (busy) return;
    busy=true;
    removing=false;
    render();
    try {
      const result=await invoke(action,target,option);
      if (action==='read') {
        target=result.selected ?? result.known?.find(id=>id==='chatgpt' || id==='muse');
        state=result.error?result:{status:'ready'};
      } else state=result;
    } catch { state={error:'failed'}; }
    finally { busy=false; render(); }
  }
  function prompt(t,chat) {
    const text=requestText(getLanguage(),target,state);
    const field=element(dialog,'textarea');
    field.value=text;
    field.readOnly=true;
    field.rows=chat?2:5;
    const label=chat?t.copy:target==='muse'?t.askMuse:t.request;
    field.setAttribute('aria-label',label);
    button(dialog,label,async()=>{
      try {
        await navigator.clipboard.writeText(text);
        message.textContent=chat?t.copied:t.sent;
      } catch {
        field.focus();
        field.select();
        message.textContent=t.manual;
      }
    },'primary').id='copyAIRequest';
    const message=element(dialog,'p',null,'copy-result');
    message.role='status';
  }
  function render() {
    const t=labels(getLanguage());
    open.textContent=t.title;
    dialog.replaceChildren();
    const header=element(dialog,'header');
    element(header,'h2',t.title).id='aiConnectTitle';
    button(header,t.close,()=>dialog.close());
    element(dialog,'p',t.choose);
    const nav=element(dialog,'div',null,'ai-options');
    for (const id of ['chatgpt','muse','other']) {
      const item=button(nav,t[id],()=>{ target=id; run('check'); });
      item.setAttribute('aria-pressed',String(id===target));
      item.dataset.target=id;
    }
    element(dialog,'p',t.notice,'ai-note');
    if (busy) { element(dialog,'p',t.waiting).role='status'; return; }
    if (!target) {
      if (state.error) element(dialog,'p',t.failed,'ai-error');
      return;
    }
    const chat=target==='chatgpt';
    const existing=target!=='other' && (state.status==='verified' || state.status==='registered');
    if (chat && !existing) element(dialog,'p',t.share);
    if (state.error) {
      if (target!=='other' && ['entry','runtime','conflict','disabled','restore'].includes(state.error)) {
        element(dialog,'strong',t.repair,'ai-status');
      }
      element(dialog,'p',t[state.error]||t.failed,'ai-error').role='alert';
      button(dialog,t.check,()=>run('check'));
      return;
    }
    if (!state.active) {
      if (state.status!=='ready') element(dialog,'p',t[state.status]);
      else if (!chat) element(dialog,'p',target==='muse'?t.museGuide:t.otherGuide);
      const label=element(dialog,'label');
      const box=element(label,'input');
      box.type='checkbox';
      box.checked=true;
      label.append(t.readOnly);
      button(dialog,t.connect,()=>run('connect',box.checked),'primary');
      button(dialog,t.cancel,()=>dialog.close());
      return;
    }
    if (state.shared) element(dialog,'p',t.existing);
    const status=state.status==='pending' && target==='muse'?'museWait':state.status;
    element(dialog,'strong',t[status],'ai-status').role='status';
    if (!existing) {
      if (target==='other' && status==='answer') button(dialog,t.confirm,()=>run('confirm',state.details.mcpInstance),'primary');
      if (chat) {
        if (state.setup) element(dialog,'strong',t.restart,'ai-restart');
        element(dialog,'h3',t.done);
        element(dialog,'p',t.work);
      } else {
        if (state.status==='pending') element(dialog,'p',target==='muse'?t.museGuide:t.otherGuide);
        element(dialog,'p',target==='muse'?t.askMuseCopy:t.ask);
      }
      prompt(t,chat);
      if (status!=='verified') element(dialog,'p',t.verify);
    }
    const row=element(dialog,'div',null,'ai-options');
    if (removing) {
      element(row,'p',t.sure);
      button(row,t.remove,()=>run('disconnect',true));
      button(row,t.cancel,()=>{ removing=false; render(); });
    } else {
      button(row,t.check,()=>run('check'));
      button(row,t.remove,()=>{ removing=true; render(); });
    }
    const details=element(dialog,'details');
    element(details,'summary',t.details);
    if (!existing) element(details,'p',t.cached);
    if (state.details) for (const [key,value] of Object.entries(state.details)) element(details,'div',key+' · '+value);
  }
  open.onclick=async()=>{
    target=undefined;
    state={};
    dialog.showModal();
    await run('read');
    if (target && dialog.open && !state.error) await run('check');
  };
  dialog.addEventListener('cancel',event=>{ if (busy) event.preventDefault(); });
  document.addEventListener('chaessi:language-change',render);
  render();
}
