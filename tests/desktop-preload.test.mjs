import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const code = await readFile(new URL('../electron/preload.cjs', import.meta.url), 'utf8');

function load(url, topFrame = true) {
  const exposed = {};
  const calls = [];
  const window = {};
  window.top = topFrame ? window : {};
  const userActivation = { isActive: false };
  vm.runInNewContext(code, {
    window, location: new URL(url), navigator: { userActivation },
    require(name) {
      assert.equal(name, 'electron');
      return {
        contextBridge: { exposeInMainWorld(key, value) { exposed[key] = value; } },
        ipcRenderer: {
          send(...args) { calls.push(['send', ...args]); },
          async invoke(...args) { calls.push(['invoke', ...args]); return 'ok'; },
        },
      };
    },
  });
  return { exposed, calls, userActivation };
}

test('local top-level workbench retains settings, language, history export and discard', async () => {
  const { exposed, calls, userActivation } = load('http://127.0.0.1:50120/');
  assert.deepEqual(calls, []);
  assert.throws(() => exposed.desktopPreferences.change('closeToTray', true), /User action required/);
  assert.equal(await exposed.desktopPreferences.read(), 'ok');
  exposed.desktopPreferences.language('ko');
  userActivation.isActive = true;
  assert.equal(await exposed.desktopPreferences.change('closeToTray', true), 'ok');
  assert.equal(await exposed.historyExport.save(['sample']), 'ok');
  exposed.closeAfterDiscard();
  assert.deepEqual(calls, [
    ['invoke', 'desktop:read'],
    ['send', 'desktop:language', 'ko'],
    ['invoke', 'desktop:change', 'closeToTray', true],
    ['invoke', 'history:export', ['sample']],
    ['send', 'app:discard-and-quit'],
  ]);
});

test('subframes and other locations receive no desktop bridge', () => {
  for (const [url, top] of [
    ['http://127.0.0.1:50120/', false], ['https://example.invalid/', true],
    ['http://127.0.0.1:50120/other', true], ['file:///index.html', true],
  ]) {
    const { exposed, calls } = load(url, top);
    assert.deepEqual(exposed, {});
    assert.deepEqual(calls, []);
  }
});
