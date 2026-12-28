import { getLanguage, setLanguage, t } from "./i18n.js";

export function installDesktopSettings() {
  const bridge = window.desktopPreferences;
  if (!bridge) return;
  const section = document.getElementById("desktopSettings");
  const status = document.getElementById("desktopStatus");
  const tray = document.getElementById("closeToTray");
  const login = document.getElementById("launchAtLogin");
  section.hidden = false;

  function message(state, key) {
    if (state.error === "login") return "Could not verify startup. Check Startup apps in Windows Settings.";
    if (state.error) return "Could not save the tray setting. The previous setting is still in effect.";
    if (!state.loginAvailable) return "Startup is available in the Windows release.";
    if (key === "launchAtLogin" && state.simulated) return "Startup was simulated. Windows settings were left unchanged.";
    return key ? "Setting saved." : "";
  }

  let busy = false;
  async function update(input) {
    if (busy) return;
    busy = true;
    tray.disabled = login.disabled = true;
    try {
      const state = input ? await bridge.change(input.id, input.checked) : await bridge.read();
      tray.checked = state.closeToTray;
      login.checked = state.launchAtLogin;
      tray.disabled = false;
      login.disabled = !state.loginAvailable;
      status.classList.toggle("error", Boolean(state.error));
      status.textContent = t(message(state, input?.id));
    } catch {
      if (input) input.checked = !input.checked;
      status.classList.add("error");
      status.textContent = t("Could not load desktop settings. Reopen App info and try again.");
    } finally {
      busy = false;
    }
  }

  for (const input of [tray, login]) {
    input.addEventListener("change", event => {
      if (event.isTrusted) void update(input);
    });
  }
  document.getElementById("healthStatus").addEventListener("click", () => update());
  let syncing = false;
  document.addEventListener("chaessi:language-change", () => {
    if (!syncing) bridge.language(getLanguage());
  });
  bridge.subscribe(getLanguage(), state => {
    if (state.language !== getLanguage()) {
      syncing = true;
      try { setLanguage(state.language); } finally { syncing = false; }
    }
    if (typeof state.closeToTray === "boolean") {
      tray.checked = state.closeToTray;
      login.checked = state.launchAtLogin;
      login.disabled = !state.loginAvailable;
      status.classList.toggle("error", Boolean(state.error));
      status.textContent = t(message(state));
    }
  });
}
