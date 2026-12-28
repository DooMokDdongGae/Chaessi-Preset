import { app, BrowserWindow, Tray, dialog, Menu, shell } from "electron";
import path from "node:path";
import { mkdirSync } from "node:fs";
import { attachConnections } from "./ai-connect.mjs";
import { desktopActions } from "./desktop-actions.mjs";
import { attachHistoryExport } from "./history-export.mjs";
import { createLoginControl, desktopSettings, desktopLabels, trustedDesktopSender } from "./desktop-settings.mjs";
import { fileURLToPath } from "node:url";
import {
  getServerBaseUrl,
  startServerProcess,
  stopServerProcess,
  waitForServerHealth,
} from "./server-process.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
const appIconPath = path.join(projectRoot, "assets", "branding", "chaessi-preset.ico");
const supportUrl = "https://buymeacoffee.com/magiconcert";

import { reviewBootstrap, reviewDialog } from './update-review.mjs';
const review = reviewBootstrap(app, projectRoot);
const profileOverride = process.env.CHAESSI_PRIVATE_TEST_PROFILE;
const isolated = Boolean(profileOverride);
if (isolated && !review.isolated) {
  const profile = profileOverride;
  const profilePath = path.resolve(profile).toLowerCase();
  const publicPath = path.resolve(app.getPath("appData"), "Chaessi Preset").toLowerCase();
  if (!path.isAbsolute(profile) || profilePath === publicPath || profilePath.startsWith(publicPath + path.sep) ||
      publicPath.startsWith(profilePath + path.sep) || profilePath === path.parse(profilePath).root) {
    throw new Error("A separate absolute review profile is required.");
  }
  mkdirSync(profile, { recursive: true });
  app.setPath("userData", path.resolve(profile));
}
const profile = app.getPath("userData");
const primary = !review.action && app.requestSingleInstanceLock();
if (review.action) app.whenReady().then(() => reviewDialog({ app, dialog }, review));
else if (!primary) app.quit();
else review.acquire?.();
if (primary && isolated) {
  const session = path.join(profile, "primary-window");
  mkdirSync(session, { recursive: true });
  app.setPath("sessionData", session);
}

function createWindow({ serverStatus = "starting" } = {}) {
  const window = new BrowserWindow({
    show: false,
    width: 1280,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    title: app.getName(),
    icon: appIconPath,
    backgroundColor: "#10111d",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow = window;
  window.on("close", event => {
    if (quitting || !settings.closeToTray || !tray) return;
    event.preventDefault();
    window.hide();
  });
  window.once("closed", () => {
    mainWindow = null;
    if (!quitting) app.quit(); // Also close any open manual windows.
  });
  window.webContents.on("will-prevent-unload", () => {
    // Respect the existing dirty-editor veto. Its confirmation must be visible.
    if (quitting) { quitting = false; reveal(); }
  });
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url === supportUrl) {
      shell.openExternal(supportUrl).catch(() => {
        console.error("[Chaessi Preset] Could not open the support page in the browser.");
      });
      return { action: "deny" };
    }
    let target;
    try { target = new URL(url); } catch { return { action: "deny" }; }
    if (target.origin !== getServerBaseUrl() || !/^\/manuals\/(app|wildcard)-(ko|en|ja)\.pdf$/.test(target.pathname)) return { action: "deny" };
    return { action: "allow", overrideBrowserWindowOptions: {
      width: 1000, height: 820, title: "Chaessi Preset Manual", autoHideMenuBar: true,
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
    } };
  });

  if (serverStatus === "ready") {
    const contents = window.webContents;
    const origin = getServerBaseUrl();
    const trusted = event => trustedDesktopSender(contents, event, origin);
    contents.ipc.on("app:discard-and-quit", event => {
      if (trusted(event)) app.quit();
    });
    contents.on("did-start-navigation", (_event, _url, inPlace, main) => {
      if (main && !inPlace) desktopReady = false;
    });
    contents.ipc.on("desktop:ready", (event, language) => {
      if (!trusted(event) || !["ko", "en", "ja"].includes(language)) return;
      const current = settings.initializeLanguage(language);
      labels = desktopLabels(current);
      syncTray();
      desktopReady = true;
      if (current !== language) contents.send("desktop:updated", { language: current });
    });
    contents.ipc.on("desktop:language", (event, language) => {
      if (!trusted(event) || !["ko", "en", "ja"].includes(language)) return;
      desktop.change("language", language);
    });
    contents.ipc.handle("desktop:read", event => {
      if (!trusted(event)) throw Error("Invalid sender");
      return settings.read();
    });
    contents.ipc.handle("desktop:change", (event, key, value) => {
      if (!trusted(event)) throw Error("Invalid sender");
      return desktop.change(key, value);
    });
    attachConnections(contents, trusted, { profile, isolated, packaged: app.isPackaged });
    attachHistoryExport(window, getServerBaseUrl(), profile, dialog);
    window.loadURL(origin).catch(() => {
      if (!window.isDestroyed()) window.loadURL(createFailureHtml());
    });
    return;
  }

  window.loadURL(createFailureHtml());
}

function createFailureHtml() {
  const html = `<!doctype html>
<html lang="${labels.language}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Chaessi Preset</title>
    <style>
      :root {
        color-scheme: dark;
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        background: #10111d;
        color: #f7f4ff;
      }
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        background:
          radial-gradient(circle at 28% 18%, rgba(208, 78, 255, 0.18), transparent 34%),
          radial-gradient(circle at 72% 76%, rgba(62, 210, 255, 0.14), transparent 30%),
          #10111d;
      }
      main {
        width: min(560px, calc(100vw - 48px));
        border: 1px solid rgba(211, 176, 255, 0.24);
        background: rgba(18, 19, 33, 0.78);
        padding: 32px;
        box-shadow: 0 24px 80px rgba(0, 0, 0, 0.34);
      }
      h1 {
        margin: 0 0 8px;
        font-size: 30px;
        font-weight: 750;
        letter-spacing: 0;
      }
      p {
        margin: 0;
        color: #cfc8e8;
        line-height: 1.55;
      }
      .pill {
        display: inline-flex;
        margin-bottom: 18px;
        padding: 6px 10px;
        border: 1px solid rgba(91, 220, 255, 0.36);
        color: #92ecff;
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.08em;
      }
    </style>
  </head>
  <body>
    <main>
      <div class="pill">PUBLIC</div>
      <h1>Chaessi Preset</h1>
      <p>${escapeHtml(labels.failed)}</p>
    </main>
  </body>
</html>`;
  return `data:text/html;charset=UTF-8,${encodeURIComponent(html)}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}


let mainWindow, tray, settings, labels, quitting = false;
let desktop, desktopReady = false;
function readyForDesktop() {
  return desktopReady && !quitting && mainWindow && !mainWindow.isDestroyed() &&
    !mainWindow.webContents.isDestroyed() && mainWindow.webContents.mainFrame.url === getServerBaseUrl() + "/";
}
const background = process.argv.includes("--background");
let requested = !background;
function syncTray() {
  if (!settings.closeToTray && !background) {
    if (tray && !mainWindow?.isVisible()) reveal();
    tray?.destroy();
    tray = null;
    return;
  }
  if (!tray) {
    tray = new Tray(appIconPath);
    tray.setToolTip("Chaessi Preset PUBLIC");
    tray.on("double-click", reveal);
  }
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: labels.open, click: reveal },
    { type: "separator" },
    { label: labels.quit, click: () => app.quit() },
  ]));
}
function reveal() {
  requested = true;
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

if (primary) {
  app.on("second-instance", (_event, args) => {
    if (!args.includes("--background")) reveal();
  });
  app.on("activate", reveal);
  app.on("before-quit", () => { quitting = true; });
  app.on("will-quit", () => {
    tray?.destroy();
    stopServerProcess();
  });
  app.on("window-all-closed", () => app.quit());
  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);
    settings = desktopSettings(profile, createLoginControl(app, {
      isolated, platform: process.platform, packaged: app.isPackaged,
      execPath: process.execPath, env: process.env,
    }));
    desktop = desktopActions({
      settings, dialog, ready: readyForDesktop,
      changed(state, key) {
        if (key === "language") labels = desktopLabels(state.language);
        if (key !== "launchAtLogin") syncTray();
        if (readyForDesktop()) mainWindow.webContents.send("desktop:updated", state);
      },
    });
    labels = desktopLabels(app.getLocale());
    syncTray();
    let serverStatus = "starting";
    try {
      await startServerProcess({ isolated, desktop, onLost: () => app.quit() });
      await waitForServerHealth();
      serverStatus = "ready";
    } catch {
      serverStatus = "failed";
      console.error("[Chaessi Preset] Local server startup failed.");
    }
    if (quitting) return;
    createWindow({ serverStatus });
    if (requested) reveal();
  });
}
