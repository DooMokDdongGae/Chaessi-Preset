// No window, installed app, registration, UI scripting or credentials.
import {app,session} from 'electron';
import {dispatchRender,closeRenderer} from '../electron/render.mjs';
import assert from 'node:assert/strict';
const dir=process.env.CHAESSI_PRIVATE_TEST_PROFILE;
assert.ok(dir && dir===process.env.USERPROFILE && process.send);
app.setPath('userData',dir);
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('host-resolver-rules','MAP * ~NOTFOUND, EXCLUDE 127.0.0.1');
app.whenReady().then(()=>{
const origin=process.env.JOURNEY_ORIGIN;
assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/);
for(const s of [session.defaultSession,session.fromPartition('automation-canvas')]) {
  s.webRequest.onBeforeRequest(({url},done)=>done({cancel:!url.startsWith(origin+'/') && !/^(data|blob):/.test(url)}));
}
process.on('message',message=>{
  if(message.channel==='app-render') void dispatchRender(process,origin,message);
  if(message.channel==='stop') { closeRenderer(); app.quit(); }
});
process.once('disconnect',()=>app.exit());
process.send({channel:'canvas-ready'});
}).catch(err=>{console.error(err);app.exit(1);});
