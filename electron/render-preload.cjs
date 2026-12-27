const {contextBridge, ipcRenderer} = require('electron');
contextBridge.exposeInMainWorld('canvasWorker', {
  attach: handler => ipcRenderer.on('canvas:render', async (_event,{id,payload}) => {
    try { ipcRenderer.send('canvas:result', {id,ok:true,result:await handler(payload)}); }
    catch { ipcRenderer.send('canvas:result', {id,ok:false}); }
  })
});
