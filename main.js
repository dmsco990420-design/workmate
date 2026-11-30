// 업무 친구 — Electron 창
const { app, BrowserWindow, ipcMain, screen } = require("electron");
const path = require("path");

const FULL = { width: 340, height: 600 };
const FOLD = { width: 340, height: 304 };
let win;

function create() {
  const { workArea } = screen.getPrimaryDisplay();
  win = new BrowserWindow({
    width: FULL.width, height: FULL.height,
    x: workArea.x + workArea.width - FULL.width - 24, y: workArea.y + 24,   // 오른쪽 위
    minWidth: 240, minHeight: 180,
    frame: false, transparent: true, resizable: true, alwaysOnTop: true,
    skipTaskbar: false, hasShadow: false, title: "업무 친구",
    icon: path.join(__dirname, "build", "icon.png"),
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false },
  });
  win.setAlwaysOnTop(true, "floating");
  win.loadFile(path.join(__dirname, "src", "index.html"));
}

ipcMain.on("close", () => win && win.close());
ipcMain.on("pin", (_e, on) => win && win.setAlwaysOnTop(!!on, "floating"));
ipcMain.on("fold", (_e, folded) => {
  if (!win) return;
  const s = folded ? FOLD : FULL;
  const [x, y] = win.getPosition(), [w] = win.getSize();
  win.setBounds({ x: x + w - s.width, y, width: s.width, height: s.height }); // 오른쪽 끝 기준으로 접기
});

app.whenReady().then(create);
app.on("window-all-closed", () => app.quit());
