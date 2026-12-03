const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  close: () => ipcRenderer.send("close"),
  open: () => ipcRenderer.send("open"),
  quit: () => ipcRenderer.send("quit"),
  setPinned: (on) => ipcRenderer.send("pin", on),
  setFolded: (folded) => ipcRenderer.send("fold", folded),
  getAutoStart: () => ipcRenderer.invoke("getAutoStart"),
  setAutoStart: (on) => ipcRenderer.send("setAutoStart", on),
  getMode: () => ipcRenderer.invoke("getMode"),
  onMode: (cb) => ipcRenderer.on("mode", (_e, m) => cb(m)),
  onAutoStart: (cb) => ipcRenderer.on("autostart", (_e, v) => cb(v)),
});
