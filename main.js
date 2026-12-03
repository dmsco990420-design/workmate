// 업무메이트 — Electron 창 (화면 끝 고정 · 넣었다 꺼내기 · 트레이 · 자동 실행)
const { app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage } = require("electron");
const path = require("path");
const fs = require("fs");

// 이름을 바꿔도 예전(업무 친구) 설정·메모가 그대로 남도록 저장 폴더 고정
app.setPath("userData", path.join(app.getPath("appData"), "업무 친구"));

const FULL = { width: 340, height: 600 };
const FOLD = { width: 340, height: 304 };
const TAB = { width: 50, height: 132 };
const GAP = 0; // 화면 끝과의 간격

let win, tray;
let mode = "full";            // full | fold | tab
let lastOpen = "full";        // 꺼낼 때 돌아갈 모양
let cfg = { side: "right", y: null, autoStart: true, mode: "full" };

const cfgPath = () => path.join(app.getPath("userData"), "window.json");
function loadCfg() { try { Object.assign(cfg, JSON.parse(fs.readFileSync(cfgPath(), "utf8"))); } catch {} }
function saveCfg() { try { fs.writeFileSync(cfgPath(), JSON.stringify(cfg)); } catch {} }

// 실제 exe 경로 (portable은 임시 폴더에서 돌아가므로 원래 파일 경로를 써야 함)
const exePath = () => process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
function applyAutoStart() {
  if (!app.isPackaged) return;
  if (process.platform === "darwin") app.setLoginItemSettings({ openAtLogin: !!cfg.autoStart });   // 맥: 로그인 항목
  else app.setLoginItemSettings({ openAtLogin: !!cfg.autoStart, path: exePath(), args: [] });
}

const alive = () => win && !win.isDestroyed();
function area() {
  const b = alive() ? win.getBounds() : null;
  const d = b ? screen.getDisplayMatching(b) : screen.getPrimaryDisplay();
  return d.workArea;
}
function sizeOf(m) { return m === "tab" ? TAB : m === "fold" ? FOLD : FULL; }

// 화면 왼쪽/오른쪽 끝에 붙이기
function place(m) {
  if (!alive()) return;
  const wa = area(), s = sizeOf(m);
  const x = cfg.side === "left" ? wa.x + GAP : wa.x + wa.width - s.width - GAP;
  let y = cfg.y == null ? wa.y + 24 : cfg.y;
  y = Math.min(Math.max(y, wa.y), wa.y + wa.height - s.height);
  win.setBounds({ x, y, width: s.width, height: s.height });
}

function setMode(m) {
  if (!alive()) return;
  if (m !== "tab") lastOpen = m;
  mode = m; cfg.mode = m; saveCfg();
  place(m);
  win.webContents.send("mode", m);
  if (!win.isVisible()) win.show();
}

function create() {
  loadCfg();
  win = new BrowserWindow({
    width: FULL.width, height: FULL.height, show: false,
    frame: false, transparent: true, resizable: false, maximizable: false, fullscreenable: false,
    alwaysOnTop: true, skipTaskbar: true, hasShadow: false, title: "업무메이트",
    icon: path.join(__dirname, "build", "icon.png"),
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false },
  });
  win.setAlwaysOnTop(true, "floating");
  // Alt+F4 등으로 닫혀도 꺼지지 않고 화면 끝에 넣기 (완전히 끄기는 트레이 메뉴)
  win.on("close", (e) => { if (!app.isQuitting) { e.preventDefault(); setMode("tab"); } });
  win.loadFile(path.join(__dirname, "src", "index.html"));
  win.once("ready-to-show", () => {
    lastOpen = cfg.mode === "fold" ? "fold" : "full";
    setMode(cfg.mode || "full");
    win.show();
  });

  // 끌어서 옮기면 가까운 쪽 끝으로 다시 붙임
  let t;
  win.on("moved", () => {
    clearTimeout(t);
    t = setTimeout(() => {
      const b = win.getBounds(), wa = area();
      cfg.side = b.x + b.width / 2 < wa.x + wa.width / 2 ? "left" : "right";
      cfg.y = b.y; saveCfg(); place(mode);
    }, 120);
  });
  screen.on("display-metrics-changed", () => alive() && place(mode));

  // 트레이 아이콘: 클릭하면 꺼내기/넣기
  const img = nativeImage.createFromPath(path.join(__dirname, "build", "icon.png")).resize({ width: process.platform === "darwin" ? 18 : 16, height: process.platform === "darwin" ? 18 : 16 });
  if (tray) return applyAutoStart();
  tray = new Tray(img);
  tray.setToolTip("업무메이트");
  const menu = () => Menu.buildFromTemplate([
    { label: "꺼내기", click: () => setMode(lastOpen) },
    { label: "화면 끝에 넣기", click: () => setMode("tab") },
    { type: "separator" },
    { label: "컴퓨터 켜면 자동 실행", type: "checkbox", checked: !!cfg.autoStart,
      click: (i) => { cfg.autoStart = i.checked; saveCfg(); applyAutoStart(); if (alive()) win.webContents.send("autostart", cfg.autoStart); } },
    { type: "separator" },
    { label: "완전히 끄기", click: () => { app.isQuitting = true; app.quit(); } },
  ]);
  tray.on("click", () => setMode(mode === "tab" ? lastOpen : "tab"));
  tray.on("right-click", () => tray.popUpContextMenu(menu()));

  applyAutoStart();
}

ipcMain.on("close", () => setMode("tab"));                 // ✕ = 화면 끝에 넣기
ipcMain.on("open", () => setMode(lastOpen));
ipcMain.on("pin", (_e, on) => alive() && win.setAlwaysOnTop(!!on, "floating"));
ipcMain.on("fold", (_e, folded) => setMode(folded ? "fold" : "full"));
ipcMain.on("quit", () => { app.isQuitting = true; app.quit(); });
ipcMain.handle("getAutoStart", () => !!cfg.autoStart);
ipcMain.on("setAutoStart", (_e, on) => { cfg.autoStart = !!on; saveCfg(); applyAutoStart(); });
ipcMain.handle("getMode", () => mode);

// 두 번 실행해도 하나만 뜨고, 이미 떠 있는 창을 꺼냄
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => (alive() ? setMode(lastOpen) : create()));
  app.whenReady().then(create);
  // 맥: Dock 아이콘을 누르면 다시 꺼내기
  app.on("activate", () => (alive() ? setMode(lastOpen) : create()));
}
app.on("before-quit", () => { app.isQuitting = true; });
app.on("window-all-closed", () => app.quit());
