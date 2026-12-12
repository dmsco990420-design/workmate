const { contextBridge, ipcRenderer, webUtils } = require("electron");

contextBridge.exposeInMainWorld("desk", {
  launch: (target) => ipcRenderer.invoke("launch", target),
  pick: (kind) => ipcRenderer.invoke("pick", kind),
  pickImage: () => ipcRenderer.invoke("pickImage"),
  describe: (p) => ipcRenderer.invoke("describe", p),
  pathOf: (file) => { try { return webUtils.getPathForFile(file); } catch { return ""; } },
  keyboard: (on) => ipcRenderer.invoke("keyboard", !!on),
  copy: (text) => ipcRenderer.invoke("copy", text),
  on: (ch, cb) => { if (["edit", "reset"].includes(ch)) ipcRenderer.on(ch, () => cb()); },
});
