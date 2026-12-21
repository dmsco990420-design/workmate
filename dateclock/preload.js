const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("dc", {
  onCfg: (cb) => { ipcRenderer.on("cfg", (_e, c) => cb(c)); ipcRenderer.invoke("get-cfg").then(cb); },
  onShow: (cb) => ipcRenderer.on("cal-show", () => cb()),
  size: (w) => ipcRenderer.send("size", w),
  calSize: (h) => ipcRenderer.send("cal-size", h),
  toggleCalendar: () => ipcRenderer.send("toggle-cal"),
  closeCalendar: () => ipcRenderer.send("close-cal"),
  menu: () => ipcRenderer.send("menu"),
  openClockSettings: () => ipcRenderer.send("open-clock-settings"),
  closeGuide: () => ipcRenderer.send("close-guide"),
});
