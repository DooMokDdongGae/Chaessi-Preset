import { readFileSync, renameSync, writeFileSync, unlinkSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

const loginName = "Chaessi Preset PUBLIC";
const loginArgs = ["--background"];

// A Portable app runs a temporary copy. Only the outer EXE survives a restart.
export function startupExecutable({ platform, packaged, execPath, env }) {
  if (platform !== "win32" || !packaged) return null;
  const portable = env.PORTABLE_EXECUTABLE_FILE;
  const file = portable || (env.PORTABLE_EXECUTABLE_DIR ? null : execPath);
  if (!file || !path.win32.isAbsolute(file) || !/\.exe$/i.test(file) || /["\r\n]/.test(file)) return null;
  if (portable && env.PORTABLE_EXECUTABLE_DIR &&
      path.win32.relative(env.PORTABLE_EXECUTABLE_DIR, path.win32.dirname(portable))) return null;
  return file;
}

export function createLoginControl(app, { isolated, ...runtime }) {
  // Isolated reviews never read or write real Windows startup items.
  if (isolated) {
    let enabled = false;
    return { simulated: true, read: () => enabled, set: value => { enabled = value; } };
  }
  const executable = startupExecutable(runtime);
  if (!executable) return null;
  const target = { path: executable, args: loginArgs };
  return {
    read() {
      const { launchItems } = app.getLoginItemSettings(target);
      return launchItems.some(item => item.name === loginName && item.scope === "user" &&
        item.enabled && item.args.length === 1 && item.args[0] === loginArgs[0] &&
        !path.win32.relative(executable, item.path));
    },
    set(enabled) {
      app.setLoginItemSettings({ ...target, name: loginName, openAtLogin: enabled, enabled });
    },
  };
}

export function validPreference(key,value) {
  if (key === "language") return ["ko", "en", "ja"].includes(value);
  return ["closeToTray", "launchAtLogin"].includes(key) && typeof value === "boolean";
}

export function desktopSettings(profile, login) {
  const file = path.join(profile, "desktop-public.json");
  let closeToTray = false;
  let language;
  try {
    const saved = JSON.parse(readFileSync(file, "utf8"));
    closeToTray = saved.closeToTray === true;
    if (validPreference("language", saved.language)) language = saved.language;
  }
  catch { /* Missing or invalid preferences use normal window close. */ }

  function initializeLanguage(initial) {
    if (!validPreference("language",initial)) throw Error("Invalid language");
    language ??= initial;
    return language;
  }
  function read() {
    const state = { language: language ?? "en", closeToTray, launchAtLogin: false, loginAvailable: Boolean(login), simulated: Boolean(login?.simulated) };
    try { state.launchAtLogin = login?.read() ?? false; }
    catch { state.loginAvailable = false; state.error = "login"; }
    return state;
  }
  function change(key, value) {
    if (!validPreference(key,value)) throw Error("Invalid preference");
    if (key === "launchAtLogin") {
      if (!login) return read();
      try { login.set(value); }
      catch { return { ...read(), error: "login" }; }
      const state = read();
      if (state.launchAtLogin !== value) state.error = "login";
      return state;
    }
    const temp = file + "." + randomUUID() + ".tmp";
    try {
      const next = { closeToTray, language, [key]: value };
      writeFileSync(temp, JSON.stringify(next), { mode: 0o600, flag: "wx" });
      renameSync(temp, file);
      ({ closeToTray, language } = next);
      return read();
    } catch {
      try { unlinkSync(temp); } catch {}
      return { ...read(), error: "save" };
    }
  }
  return { read, change, initializeLanguage, get closeToTray() { return closeToTray; } };
}

const labels = {
  en: { open: "Open", quit: "Quit", failed: "Could not start the local server. Quit the app and try again." },
  ko: { open: "열기", quit: "완전 종료", failed: "로컬 서버를 시작하지 못했습니다. 앱을 완전히 종료한 후 다시 실행하세요." },
  ja: { open: "開く", quit: "完全に終了", failed: "ローカルサーバーを起動できませんでした。アプリを完全に終了してから再起動してください。" },
};
export function desktopLabels(locale) {
  const lang = String(locale).split("-")[0];
  const language = Object.hasOwn(labels, lang) ? lang : "en";
  return { language, ...labels[language] };
}

export function trustedDesktopSender(contents, event, origin) {
  return !contents.isDestroyed() && event.sender === contents && event.senderFrame === contents.mainFrame &&
    event.senderFrame?.url === origin + "/";
}
