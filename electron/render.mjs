import {WebContentsView} from 'electron';
import {fileURLToPath} from 'node:url';
let view, ready;
const pending = new Map();

export function closeRenderer() {
  const contents = view?.webContents;
  view = ready = null;
  for (const finish of pending.values()) finish();
  if (contents && !contents.isDestroyed()) contents.close();
}

function open(origin) {
  const url = origin + '/src/automation/renderer.html';
  view = new WebContentsView({webPreferences:{
    preload:fileURLToPath(new URL('./render-preload.cjs',import.meta.url)),
    sandbox:true, nodeIntegration:false, contextIsolation:true,
    backgroundThrottling:false, partition:'automation-canvas',
  }});
  const contents = view.webContents;
  contents.setWindowOpenHandler(() => ({action:'deny'}));
  contents.on('will-navigate', event => event.preventDefault());
  contents.on('will-redirect', event => event.preventDefault());
  contents.on('render-process-gone', closeRenderer);
  contents.ipc.on('canvas:result', (event, reply) => {
    if (event.senderFrame === contents.mainFrame && event.senderFrame.url === url) pending.get(reply.id)?.(reply);
  });
  return contents.loadURL(url);
}

export async function dispatchRender(child, origin, message) {
  const {id, payload} = message;
  const finish = reply => {
    clearTimeout(timer);
    pending.delete(id);
    if (child.connected) child.send({channel:'app-render-result', id, ok:reply?.ok === true, result:reply?.result}, () => {});
  };
  const timer = setTimeout(finish,180000);
  pending.set(id, finish);
  try {
    if (message.module !== 'image') return finish();
    await (ready ??= open(origin));
    view.webContents.send('canvas:render', {id,payload});
  } catch { closeRenderer(); }
}
