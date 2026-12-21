// 날짜메이트 (시험판) — 작업 표시줄 바로 위, 화면 오른쪽 아래 구석에 붙는 스킨 날짜칸
// 누르면 달력 · 오른쪽 클릭이나 트레이 아이콘으로 스킨 · 12/24시간 · 위치 · 자동 실행 · 끄기
const { app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage, shell } = require("electron");
const path = require("path");
const fs = require("fs");
const SKINS = require("./src/skins.js");

app.setPath("userData", path.join(app.getPath("appData"), "날짜메이트"));
const BUILD = "dev";                       // 빌드할 때 커밋 번호로 바뀌어요
if (!app.requestSingleInstanceLock()) app.quit();

const CFG = () => path.join(app.getPath("userData"), "settings.json");
const cfg = { skin: "black", h24: false, seconds: false, corner: "right", guideSeen: false, hidden: false };
try { Object.assign(cfg, JSON.parse(fs.readFileSync(CFG(), "utf8"))); } catch {}
const save = () => { try { fs.mkdirSync(app.getPath("userData"), { recursive: true }); fs.writeFileSync(CFG(), JSON.stringify(cfg)); } catch {} };

const GAP = 6;               // 작업 표시줄과 날짜칸 사이 (창 둘레 그림자 여백 8px은 따로)
const H = 76;                // 날짜칸 창 높이 (카드 60 + 위아래 여백)
const CAL = { w: 320, h: 352 }, GUIDE = { w: 380, h: 236 };
let win = null, cal = null, guide = null, tray = null, curW = 236;

const area = () => screen.getPrimaryDisplay().workArea;      // 작업 표시줄을 뺀 화면
function widgetBounds(w = curW) {
  const a = area();
  const x = cfg.corner === "left" ? a.x + GAP : a.x + a.width - w - GAP;
  return { x: Math.round(x), y: Math.round(a.y + a.height - H - GAP), width: Math.round(w), height: H };
}
function aboveWidget(size) {                                 // 날짜칸 바로 위 (오른쪽이나 왼쪽 끝 맞춤)
  const b = widgetBounds(); const a = area();
  const x = cfg.corner === "left" ? b.x : b.x + b.width - size.w;
  return { x: Math.round(Math.max(a.x, x)), y: Math.round(Math.max(a.y, b.y - size.h + 4)), width: size.w, height: size.h };
}
function place() {
  if (win) win.setBounds(widgetBounds());
  if (cal && cal.isVisible()) cal.setBounds(aboveWidget(CAL));
  if (guide) guide.setBounds(aboveWidget(GUIDE));
}
const common = {
  frame: false, transparent: true, resizable: false, movable: false, minimizable: false, maximizable: false,
  skipTaskbar: true, show: false, hasShadow: false, backgroundColor: "#00000000",
  webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false },
};
const send = (w, ...a) => { if (w && !w.isDestroyed()) w.webContents.send(...a); };
const broadcast = () => { save(); [win, cal, guide].forEach((w) => send(w, "cfg", { ...cfg })); refreshMenus(); place(); };

function createWidget() {
  win = new BrowserWindow({ ...common, ...widgetBounds(), focusable: false, alwaysOnTop: true });
  win.setAlwaysOnTop(true, "screen-saver");
  win.loadFile(path.join(__dirname, "src/widget.html"));
  win.once("ready-to-show", () => { if (!cfg.hidden) win.showInactive(); });
  setInterval(() => { if (win && win.isVisible()) win.setAlwaysOnTop(true, "screen-saver"); }, 4000);   // 다른 창에 밀려도 다시 위로
}
function createCalendar() {
  cal = new BrowserWindow({ ...common, ...aboveWidget(CAL), alwaysOnTop: true });
  cal.setAlwaysOnTop(true, "screen-saver");
  cal.loadFile(path.join(__dirname, "src/calendar.html"));
  cal.on("blur", () => { if (cal && !cal.isDestroyed()) cal.hide(); });
}
function toggleCalendar() {
  if (!cal || cal.isDestroyed()) createCalendar();
  if (cal.isVisible()) { cal.hide(); return; }
  cal.setBounds(aboveWidget(CAL)); send(cal, "cal-show"); cal.show(); cal.focus();
}
function showGuide() {
  if (guide && !guide.isDestroyed()) { guide.show(); return; }
  guide = new BrowserWindow({ ...common, ...aboveWidget(GUIDE), alwaysOnTop: true });
  guide.setAlwaysOnTop(true, "screen-saver");
  guide.loadFile(path.join(__dirname, "src/guide.html"));
  guide.once("ready-to-show", () => guide.show());
  guide.on("closed", () => { guide = null; });
}
function setHidden(h) {
  cfg.hidden = h; save();
  if (h) { win.hide(); if (cal) cal.hide(); } else win.showInactive();
  refreshMenus();
}
const exePath = () => process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
const autoStart = () => { try { return app.getLoginItemSettings({ path: exePath() }).openAtLogin; } catch { return false; } };

function menuTemplate() {
  return [
    { label: "스킨", submenu: SKINS.map((s) => ({ label: s.name, type: "radio", checked: cfg.skin === s.id, click: () => { cfg.skin = s.id; broadcast(); } })) },
    { label: "시간 표시", submenu: [
      { label: "12시간 (오전 · 오후)", type: "radio", checked: !cfg.h24, click: () => { cfg.h24 = false; broadcast(); } },
      { label: "24시간", type: "radio", checked: cfg.h24, click: () => { cfg.h24 = true; broadcast(); } },
      { type: "separator" },
      { label: "초 보이기", type: "checkbox", checked: cfg.seconds, click: (m) => { cfg.seconds = m.checked; broadcast(); } },
    ] },
    { label: "위치", submenu: [
      { label: "오른쪽 아래", type: "radio", checked: cfg.corner !== "left", click: () => { cfg.corner = "right"; broadcast(); } },
      { label: "왼쪽 아래", type: "radio", checked: cfg.corner === "left", click: () => { cfg.corner = "left"; broadcast(); } },
    ] },
    { type: "separator" },
    { label: cfg.hidden ? "날짜칸 보이기" : "날짜칸 잠깐 숨기기", click: () => setHidden(!cfg.hidden) },
    { label: "원래 윈도우 시계 숨기는 방법", click: showGuide },
    { label: "컴퓨터 켤 때 자동 실행", type: "checkbox", checked: autoStart(), click: (m) => { app.setLoginItemSettings({ openAtLogin: m.checked, path: exePath() }); refreshMenus(); } },
    { type: "separator" },
    { label: "끄기", click: () => app.quit() },
  ];
}
function refreshMenus() { if (tray) tray.setContextMenu(Menu.buildFromTemplate(menuTemplate())); }

ipcMain.handle("get-cfg", () => ({ ...cfg }));
ipcMain.on("size", (_e, w) => { w = Math.max(150, Math.min(420, Number(w) || 236)); if (Math.abs(w - curW) > 1) { curW = w; place(); } });
ipcMain.on("cal-size", (_e, h) => { h = Math.max(200, Math.min(480, Number(h) || 352)); if (h !== CAL.h) { CAL.h = h; if (cal && !cal.isDestroyed()) cal.setBounds(aboveWidget(CAL)); } });
ipcMain.on("toggle-cal", toggleCalendar);
ipcMain.on("close-cal", () => { if (cal) cal.hide(); });
ipcMain.on("menu", () => Menu.buildFromTemplate(menuTemplate()).popup({ window: win }));
ipcMain.on("open-clock-settings", () => shell.openExternal("ms-settings:dateandtime"));
ipcMain.on("close-guide", () => { cfg.guideSeen = true; save(); if (guide) guide.close(); });

app.on("second-instance", () => setHidden(false));
app.whenReady().then(() => {
  createWidget();
  const img = nativeImage.createFromPath(path.join(__dirname, "build/icon.png")).resize({ width: 16, height: 16 });
  tray = new Tray(img); tray.setToolTip("날짜메이트"); refreshMenus();
  tray.on("double-click", () => setHidden(!cfg.hidden));
  ["display-metrics-changed", "display-added", "display-removed"].forEach((ev) => screen.on(ev, () => setTimeout(place, 300)));
  setInterval(place, 10000);                                  // 작업 표시줄 크기 · 위치가 바뀌어도 따라가요
  if (!cfg.guideSeen && process.platform === "win32") setTimeout(showGuide, 1200);
});
app.on("window-all-closed", (e) => e.preventDefault());
