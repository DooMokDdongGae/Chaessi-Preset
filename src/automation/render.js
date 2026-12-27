import {randomUUID} from 'node:crypto';
import {storeError} from '../services/file-store-utils.js';
const pending = new Map();
process.on('message', reply => {
  if (reply?.channel !== 'app-render-result') return;
  pending.get(reply.id)?.(reply);
});

// Only the packaged Electron parent owns the sandboxed canvas worker.
export function render(module, payload) {
  if (module !== 'image' || !process.connected) throw storeError(503, 'renderer_unavailable', 'Start the Electron app for canvas operations.');
  return new Promise((resolve, reject) => {
    const id = randomUUID();
    const finish = reply => {
      clearTimeout(timer);
      pending.delete(id);
      if (reply?.ok) resolve(reply.result);
      else reject(storeError(400, 'render_failed', 'Image rendering failed. Check format and dimensions.'));
    };
    const timer = setTimeout(finish, 180000);
    pending.set(id, finish);
    process.send({channel:'app-render',id,module,payload}, error => { if (error) finish(); });
  });
}
