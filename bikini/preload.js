const { contextBridge, ipcRenderer, webUtils } = require("electron");

contextBridge.exposeInMainWorld("desk", {
  launch: (target) => ipcRenderer.invoke("launch", target),
  pick: (kind) => ipcRenderer.invoke("pick", kind),
  pickImage: () => ipcRenderer.invoke("pickImage"),
  describe: (p) => ipcRenderer.invoke("describe", p),
  pathOf: (file) => { try { return webUtils.getPathForFile(file); } catch { return ""; } },
  keyboard: (on) => ipcRenderer.invoke("keyboard", !!on),
  copy: (text) => ipcRenderer.invoke("copy", text),
  desktopList: () => ipcRenderer.invoke("desktop:list"),
  desktopOpen: (p) => ipcRenderer.invoke("desktop:open", p),
  desktopReveal: (p) => ipcRenderer.invoke("desktop:reveal", p),
  desktopFolder: () => ipcRenderer.invoke("desktop:folder"),
  desktopAdd: (paths) => ipcRenderer.invoke("desktop:add", paths),
  memoState: (off) => ipcRenderer.send("memo:state", off === null ? null : !!off),
  on: (ch, cb) => { if (["edit", "reset", "iconmode", "desktop-changed", "memo", "about"].includes(ch)) ipcRenderer.on(ch, () => cb()); },
});
