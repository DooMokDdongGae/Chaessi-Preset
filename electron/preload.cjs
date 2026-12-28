const { contextBridge, ipcRenderer } = require("electron");

if (window.top === window && location.protocol === "http:" && location.hostname === "127.0.0.1" && location.pathname === "/") {
  contextBridge.exposeInMainWorld("closeAfterDiscard", () => ipcRenderer.send("app:discard-and-quit"));
  contextBridge.exposeInMainWorld("desktopPreferences", {
    read: () => ipcRenderer.invoke("desktop:read"),
    language: language => ipcRenderer.send("desktop:language", language),
    subscribe(language, receive) {
      ipcRenderer.on("desktop:updated", (_event, state) => receive(state));
      ipcRenderer.send("desktop:ready", language);
    },
    change(key, value) {
      if (!navigator.userActivation.isActive) throw Error("User action required");
      return ipcRenderer.invoke("desktop:change", key, value);
    },
  });
  contextBridge.exposeInMainWorld("aiConnect", (action, target, option) => {
    if (action !== "read" && !navigator.userActivation.isActive) throw Error("User action required");
    return ipcRenderer.invoke("desktop:ai-connect", action, target, option);
  });
  contextBridge.exposeInMainWorld("historyExport", {
    save: ids => ipcRenderer.invoke("history:export", ids),
  });
}
