// Exercise the real desktop window in an isolated profile. Login changes are simulated.
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { _electron } from "playwright";
import { messages } from "../src/ui/translations.js";

const project = fileURLToPath(new URL("../", import.meta.url));
const dir = await mkdtemp(path.join(tmpdir(), "desktop404-ui-"));
const env = {
  TEMP: dir, TMP: dir, USERPROFILE: dir, PATH: process.env.PATH, SystemRoot: process.env.SystemRoot,
  APPDATA: path.join(dir, "AppData", "Roaming"), LOCALAPPDATA: path.join(dir, "AppData", "Local"),
  CHAESSI_PRIVATE_TEST_PROFILE: path.join(dir, "시험 프로필"),
  CHAESSI_TRANSFER_REGISTRY: path.join(dir, "receiver"),
};
for (const folder of [env.APPDATA, env.LOCALAPPDATA]) await mkdir(folder, {recursive: true});

let app, page;
const visible = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().some(w => w.isVisible()));
async function waitFor(check) {
  for (let i = 0; i < 100; i++) {
    if (await check()) return;
    await delay(100);
  }
  assert.fail("Desktop state timed out");
}
async function start(background = true) {
  app = await _electron.launch({ cwd: project, env, args: background ? [".", "--background"] : ["."] });
  page = await app.firstWindow();
  page.setDefaultTimeout(6000);
  await page.waitForFunction(() => document.getElementById("presetName")?.value, null, {timeout: 20000});
  assert.equal(await visible(), !background);
  await app.evaluate(({ Menu }) => {
    // Capture the real tray menu to exercise both click handlers without touching the OS tray.
    const build = Menu.buildFromTemplate;
    Menu.buildFromTemplate = function(template) {
      const menu = build.call(this, template);
      if (template.length === 3 && template[1].type === "separator") globalThis.testTrayMenu = menu;
      return menu;
    };
  });
}
const trayLabel = index => app.evaluate((_, i) => globalThis.testTrayMenu?.items[i].label, index);
const clickTray = index => app.evaluate((_, i) => { setTimeout(() => globalThis.testTrayMenu.items[i].click(), 50); }, index);
const open = async () => {
  await page.locator("#healthStatus").click();
  await page.waitForFunction(() => !document.querySelector("#closeToTray").disabled);
};
const close = () => page.locator("#aboutCloseButton").click();
const clickX = () => app.evaluate(({ BrowserWindow }) => {
  const win = BrowserWindow.getAllWindows()[0];
  setTimeout(() => win.close(), 50);
});
async function expectExit(action) {
  const process = app.process();
  await action();
  await waitFor(() => process.exitCode !== null);
  assert.equal(process.exitCode, 0);
  app = null;
}
try {
  await start();
  for (const [locale, show, quit] of [["ko", "열기", "완전 종료"], ["ja", "開く", "完全に終了"], ["en", "Open", "Quit"]]) {
    await page.locator("#uiLanguage").selectOption(locale);
    await open();
    await waitFor(async () => await trayLabel(2) === quit);
    assert.equal(await trayLabel(0), show);
    assert.equal(await page.locator("#desktopHeading").textContent(), messages["Startup and background"][locale]);
    assert.equal(await page.locator("#aboutChannel").textContent(), messages["PUBLIC build"][locale]);
    assert.equal(await page.locator("#desktopSettings").evaluate(node => node.scrollWidth <= node.clientWidth), true);
    await close();
  }
  console.log("PASS hidden startup, 3 languages, PUBLIC channel and tray labels");
  await open();
  const login = page.locator("#launchAtLogin");
  const tray = page.locator("#closeToTray");
  assert.equal(await login.isChecked(), false);
  assert.equal(await tray.isChecked(), false);
  await login.check();
  await page.locator("#desktopStatus").filter({ hasText: "simulated" }).waitFor();
  assert.equal(await tray.isChecked(), false);
  await login.uncheck();
  await tray.check();
  await page.locator("#desktopStatus").filter({ hasText: "Setting saved." }).waitFor();
  assert.equal(await login.isChecked(), false);
  await close();
  console.log("PASS independent defaults, simulated login enable/disable, persisted tray option");
  await clickTray(0);
  await waitFor(visible);
  await clickX();
  await waitFor(async () => !(await visible()));
  await page.evaluate(() => window.addEventListener("beforeunload", event => {
    event.preventDefault();
    event.returnValue = "";
  }, { once: true }));
  await clickTray(2);
  await waitFor(visible);
  await clickX();
  await waitFor(async () => !(await visible()));
  await expectExit(() => clickTray(2));
  console.log("PASS tray open, vetoed Quit reveals window, X hides again, full Quit exits");
  await start();
  await open();
  assert.equal(await page.locator("#closeToTray").isChecked(), true);
  await page.locator("#closeToTray").uncheck();
  await page.waitForFunction(() => !document.querySelector("#closeToTray").disabled);
  await close();
  await expectExit(clickX);
  console.log("PASS previous choice on restart, X exits with tray residency off");
  await start(false);
  await open();
  const option = page.locator("#closeToTray");
  assert.equal(await option.isChecked(), false);
  await option.check();
  await waitFor(async () => Boolean(await trayLabel(0)));
  await close();
  await clickX();
  await waitFor(async () => !(await visible()));
  await clickTray(0);
  await waitFor(visible);
  await open();
  await option.uncheck();
  await page.waitForFunction(() => !document.querySelector("#closeToTray").disabled);
  await close();
  await page.evaluate(() => window.addEventListener("beforeunload", event => {
    event.preventDefault();
    event.returnValue = "";
    document.title = "Exit cancelled";
  }, { once: true }));
  await clickX();
  await page.waitForFunction(() => document.title === "Exit cancelled");
  assert.equal(await visible(), true);
  await expectExit(clickX);
  console.log("PASS manual startup, live tray toggle, cancellable normal close and full exit");
} finally {
  await app?.close().catch(() => {});
  if (path.dirname(dir) === path.resolve(tmpdir()) && path.basename(dir).startsWith("desktop404-ui-")) {
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
