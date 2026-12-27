import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { createLoginControl, desktopSettings, desktopLabels, trustedDesktopSender, startupExecutable } from "../electron/desktop-settings.mjs";

const portable = String.raw`C:\Apps\그림 도구\Chaessi Preset.exe`;
const runtime = {
  platform: "win32", packaged: true, execPath: String.raw`C:\Temp\temporary\Chaessi Preset.exe`,
  env: { PORTABLE_EXECUTABLE_FILE: portable, PORTABLE_EXECUTABLE_DIR: path.win32.dirname(portable) },
};

test("Portable registers the outer executable, never its temporary process", () => {
  assert.equal(startupExecutable(runtime), portable);
  assert.equal(startupExecutable({ ...runtime, env: { PORTABLE_EXECUTABLE_DIR: "C:\\Apps" } }), null);
  assert.equal(startupExecutable({ ...runtime, env: { ...runtime.env, PORTABLE_EXECUTABLE_FILE: "tool.exe" } }), null);
  assert.equal(startupExecutable({ ...runtime, env: { ...runtime.env, PORTABLE_EXECUTABLE_DIR: "C:\\Elsewhere" } }), null);
  assert.equal(startupExecutable({ ...runtime, packaged: false }), null);
  assert.equal(startupExecutable({ ...runtime, platform: "linux" }), null);
  assert.equal(startupExecutable({ ...runtime, env: {} }), runtime.execPath);
});

test("Only a requested startup change touches the named user entry", t => {
  const folder = mkdtempSync(path.join(tmpdir(), "desktop404-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const other = { name: "Chaessi Preset", scope: "user", path: portable, args: ["--background"], enabled: true };
  let launchItems = [other];
  const calls = [];
  const app = {
    getLoginItemSettings: () => ({ launchItems }),
    setLoginItemSettings(options) {
      calls.push(options);
      launchItems = launchItems.filter(entry => entry.name !== options.name);
      if (options.openAtLogin) launchItems.push({ ...options, scope: "user" });
    },
  };
  const login = createLoginControl(app, runtime);
  const prefs = desktopSettings(folder, login);
  assert.equal(prefs.closeToTray, false);
  assert.equal(prefs.read().launchAtLogin, false);
  assert.throws(() => prefs.change("launchAtLogin", "true"));
  assert.throws(() => prefs.change("path", true));
  assert.equal(prefs.change("closeToTray", true).closeToTray, true);
  assert.equal(desktopSettings(folder, login).closeToTray, true);
  assert.equal(calls.length, 0);
  assert.equal(prefs.change("launchAtLogin", true).launchAtLogin, true);
  assert.deepEqual(calls[0], { name: "Chaessi Preset PUBLIC", openAtLogin: true, enabled: true, path: portable, args: ["--background"] });
  assert.equal(prefs.change("closeToTray", false).launchAtLogin, true);
  assert.equal(prefs.change("launchAtLogin", false).launchAtLogin, false);
  assert.equal(calls.length, 2);
  assert.deepEqual(launchItems, [other]);
  writeFileSync(path.join(folder, "desktop-public.json"), "{");
  assert.equal(desktopSettings(folder, login).closeToTray, false);
  const failed = desktopSettings(folder, { read: () => false, set: () => {} });
  assert.equal(failed.change("launchAtLogin", true).error, "login");
  const denied = desktopSettings(folder, { read() { throw Error(); }, set() { throw Error(); } });
  assert.equal(denied.read().loginAvailable, false);
  assert.equal(denied.change("launchAtLogin", true).error, "login");
});

test("Isolated login uses memory only and localized tray labels have an English fallback", () => {
  const app = new Proxy({}, { get() { assert.fail("OS startup API accessed"); } });
  const mock = createLoginControl(app, { ...runtime, isolated: true });
  assert.equal(mock.simulated, true);
  assert.equal(mock.read(), false);
  mock.set(true);
  assert.equal(mock.read(), true);
  assert.deepEqual(["ko-KR", "en", "ja", "fr"].map(locale => desktopLabels(locale).quit), ["완전 종료", "Quit", "完全に終了", "Quit"]);
});

test("Desktop IPC requires the running app's main document and exact origin", () => {
  const origin = "http://127.0.0.1:9999";
  const mainFrame = { url: origin + "/" };
  const webContents = { isDestroyed: () => false, mainFrame };
  const event = { sender: webContents, senderFrame: mainFrame };
  assert.equal(trustedDesktopSender(webContents, event, origin), true);
  assert.equal(trustedDesktopSender(webContents, { ...event, sender: {} }, origin), false);
  assert.equal(trustedDesktopSender(webContents, { ...event, senderFrame: { ...mainFrame } }, origin), false);
  assert.equal(trustedDesktopSender(webContents, event, "http://127.0.0.1:9998"), false);
  mainFrame.url += "other";
  assert.equal(trustedDesktopSender(webContents, event, origin), false);
});
