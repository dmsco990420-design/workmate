const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  close: () => ipcRenderer.send("close"),
  setPinned: (on) => ipcRenderer.send("pin", on),
  setFolded: (folded) => ipcRenderer.send("fold", folded),
});
