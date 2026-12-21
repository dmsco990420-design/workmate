// 날짜메이트 (시험판) — 작업 표시줄 바로 위, 화면 오른쪽 아래 구석에 붙는 스킨 날짜칸
// 누르면 달력 · 오른쪽 클릭이나 트레이 아이콘으로 스킨 · 12/24시간 · 위치 · 자동 실행 · 끄기
const { app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage, shell, dialog } = require("electron");
const { pathToFileURL } = require("url");
const path = require("path");
const fs = require("fs");
const { SKINS, hexRgb } = require("./src/skins.js");
const os = require("os");
// 윈도우 10은 빌드 번호가 22000 아래예요 (윈도우 11은 22000 이상)
const WIN10 = process.platform === "win32" && Number((os.release().split(".")[2]) || 0) < 22000;

app.setPath("userData", path.join(app.getPath("appData"), "날짜메이트"));
// 문제가 생기면 원인을 남겨 둬요: %APPDATA%\날짜메이트\log.txt
const LOG = () => path.join(app.getPath("userData"), "log.txt");
function log(...a) {
  try { fs.mkdirSync(app.getPath("userData"), { recursive: true });
    const line = new Date().toISOString() + " " + a.map((x) => (x && x.stack) || (typeof x === "string" ? x : JSON.stringify(x))).join(" ") + "\n";
    if (fs.existsSync(LOG()) && fs.statSync(LOG()).size > 200000) fs.writeFileSync(LOG(), "");
    fs.appendFileSync(LOG(), line); } catch {}
}
process.on("uncaughtException", (e) => { log("uncaught", e); });
process.on("unhandledRejection", (e) => { log("unhandled", e); });
const BUILD = "dev";                       // 빌드할 때 커밋 번호로 바뀌어요
// ── 한 번에 하나만 · 새 버전을 켜면 예전 버전을 끄고 바꿔요 ──
const sleepSync = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
function stopOtherCopies() {
  if (process.platform !== "win32") return;
  const names = [...new Set([path.basename(process.execPath, ".exe"), "날짜메이트", "윈도우캘린더"])].map((n) => `'${n.replace(/'/g, "''")}'`).join(",");
  const keep = [process.pid, process.ppid].join(",");
  const ps = `$k=@(${keep}); Get-Process -Name @(${names}) -ErrorAction SilentlyContinue | Where-Object { $k -notcontains $_.Id } | Stop-Process -Force -ErrorAction SilentlyContinue`;
  try { require("child_process").execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(ps, "utf16le").toString("base64")], { windowsHide: true, timeout: 8000, stdio: "ignore" }); } catch {}
}
log("start", { build: BUILD, exe: process.execPath, portable: process.env.PORTABLE_EXECUTABLE_FILE || "" });
let gotLock = app.requestSingleInstanceLock({ build: BUILD });
log("lock", gotLock);
if (!gotLock) {
  // 켜져 있는 쪽이 다른 버전이면 스스로 꺼져요. 같은 버전이면 그쪽 날짜칸을 보여 주고 이쪽은 끝나요.
  for (let i = 0; i < 8 && !gotLock; i++) { sleepSync(250); gotLock = app.requestSingleInstanceLock({ build: BUILD }); }
  if (!gotLock && BUILD !== "dev") {
    let other = null; try { other = JSON.parse(fs.readFileSync(path.join(app.getPath("userData"), "running.json"), "utf8")); } catch {}
    if (!other || other.build !== BUILD) {           // 예전 시험판(0.1)처럼 스스로 안 꺼지는 버전은 꺼 줘요
      stopOtherCopies();
      for (let i = 0; i < 24 && !gotLock; i++) { sleepSync(250); gotLock = app.requestSingleInstanceLock({ build: BUILD }); }
    }
  }
  log("lock after wait", gotLock);
  if (!gotLock) { app.quit(); }
}
if (gotLock) { try { fs.mkdirSync(app.getPath("userData"), { recursive: true }); fs.writeFileSync(path.join(app.getPath("userData"), "running.json"), JSON.stringify({ pid: process.pid, build: BUILD })); } catch {} }

const CFG = () => path.join(app.getPath("userData"), "settings.json");
const cfg = { skin: "kitty", custom: { bg: "#ffffff", img: "" }, dark: false, h24: false, seconds: false, corner: "right", guideSeen: false, hidden: false, nudge: 0 };
try { Object.assign(cfg, JSON.parse(fs.readFileSync(CFG(), "utf8"))); } catch {}
{ // 예전 스킨 이름 옮기기
  const old = { black: "#1c1c1c", white: "#ffffff", navy: "#1f2b47" };
  if (!cfg.custom || typeof cfg.custom !== "object") cfg.custom = { bg: "#ffffff", img: "" };
  if (!cfg.whiteBase) { cfg.custom.bg = "#ffffff"; cfg.whiteBase = true; }      // 내 스킨 기본 바탕은 흰색 (예전에 저장된 색도 한 번 흰색으로)
  if (old[cfg.skin]) cfg.skin = "custom";
  else if (cfg.skin !== "custom" && !SKINS.some((k) => k.id === cfg.skin)) cfg.skin = "kitty";
}
const save = () => { try { fs.mkdirSync(app.getPath("userData"), { recursive: true }); fs.writeFileSync(CFG(), JSON.stringify(cfg)); } catch {} };

const GAP = 6;               // 작업 표시줄과 날짜칸 사이 (창 둘레 그림자 여백 8px은 따로)
const H = 76;                // 날짜칸 창 높이 (카드 60 + 위아래 여백)
const CAL = { w: 340, h: 640 }, GUIDE = { w: 380, h: 268 };
let win = null, cal = null, guide = null, tray = null, balloon = null, curW = 236;

const area = () => screen.getPrimaryDisplay().workArea;      // 작업 표시줄을 뺀 화면

// ── 작업 표시줄 시계 위에 덮기 (실험) ──
// 윈도우 10: 시계 칸(TrayClockWClass)의 진짜 자리를 읽어서 그 위에 똑같이 덮어요.
// 윈도우 11: 시계 칸을 따로 읽을 수 없어서 작업 표시줄 오른쪽 끝에 놓고, 메뉴로 조금씩 옮겨요.
let W32 = null;
function w32() {
  if (W32 !== null) return W32;
  W32 = false;
  if (process.platform !== "win32") return W32;
  try {
    const koffi = require("koffi"); const u = koffi.load("user32.dll");
    const RECT = koffi.struct("DC_RECT", { left: "int32", top: "int32", right: "int32", bottom: "int32" });
    W32 = {
      FindWindowW: u.func("intptr __stdcall FindWindowW(str16 cls, str16 name)"),
      FindWindowExW: u.func("intptr __stdcall FindWindowExW(intptr parent, intptr after, str16 cls, str16 name)"),
      GetWindowRect: u.func("bool __stdcall GetWindowRect(intptr hWnd, _Out_ DC_RECT *r)"),
      IsWindowVisible: u.func("bool __stdcall IsWindowVisible(intptr hWnd)"),
    };
  } catch (e) { W32 = false; }
  return W32;
}
function clockRect() {                                       // 화면 좌표 (DIP) · 못 읽으면 null
  const w = w32(); if (!w) return null;
  try {
    const tray = w.FindWindowW("Shell_TrayWnd", null); if (!tray) return null;
    const notify = w.FindWindowExW(tray, 0, "TrayNotifyWnd", null); if (!notify) return null;
    const clk = w.FindWindowExW(notify, 0, "TrayClockWClass", null); if (!clk || !w.IsWindowVisible(clk)) return null;
    const r = {}; if (!w.GetWindowRect(clk, r) || r.right <= r.left) return null;
    return screen.screenToDipRect(null, { x: r.left, y: r.top, width: r.right - r.left, height: r.bottom - r.top });
  } catch (e) { return null; }
}
function taskbarRect() {                                     // 아래쪽 작업 표시줄 자리 (없으면 null)
  const d = screen.getPrimaryDisplay(); const b = d.bounds, a = d.workArea;
  const bottom = a.y + a.height;
  return bottom < b.y + b.height ? { x: b.x, y: bottom, width: b.width, height: b.y + b.height - bottom } : null;
}
// ── D-day · 할 일 · 알림 · 집중 타이머 ───────────────────────────
const DATA = () => path.join(app.getPath("userData"), "data.json");
const data = { ddays: [], todos: [], alarms: [], preset: 0 };
try { Object.assign(data, JSON.parse(fs.readFileSync(DATA(), "utf8"))); } catch {}
const saveData = () => { try { fs.writeFileSync(DATA(), JSON.stringify(data)); } catch {} };
const PRESETS = [[25, 5], [50, 10], [15, 3]];
const timer = { mode: "idle", endAt: 0, left: 0, paused: false, total: 0 };
const timerState = () => ({ mode: timer.mode, paused: timer.paused, total: timer.total, preset: PRESETS[data.preset] || PRESETS[0],
  left: timer.mode === "idle" ? 0 : timer.paused ? timer.left : Math.max(0, timer.endAt - Date.now()) });
const sendTimer = () => { const t = timerState(); send(win, "timer", t); send(cal, "timer", t); };
function startPhase(mode) {
  const [f, r] = PRESETS[data.preset] || PRESETS[0];
  timer.mode = mode; timer.total = (mode === "focus" ? f : r) * 60000; timer.endAt = Date.now() + timer.total; timer.paused = false; timer.left = 0;
}
function timerCmd(cmd) {
  if (cmd === "start") {
    if (timer.mode === "idle") startPhase("focus");
    else if (timer.paused) { timer.endAt = Date.now() + timer.left; timer.paused = false; }
  } else if (cmd === "pause") { if (timer.mode !== "idle" && !timer.paused) { timer.left = Math.max(0, timer.endAt - Date.now()); timer.paused = true; } }
  else if (cmd === "reset") { timer.mode = "idle"; timer.paused = false; }
  else if (cmd === "preset") { if (timer.mode === "idle") { data.preset = (data.preset + 1) % PRESETS.length; saveData(); } }
  sendTimer();
}
const BAL = { w: 270, h: 70 };
function notify(text) {
  send(win, "flash");
  if (!balloon || balloon.isDestroyed()) {
    balloon = new BrowserWindow({ ...common, ...aboveWidget(BAL), focusable: false, alwaysOnTop: true });
    balloon.setAlwaysOnTop(true, "screen-saver");
    balloon.on("closed", () => { balloon = null; });
    balloon.loadFile(path.join(__dirname, "src/balloon.html"));
    balloon.webContents.once("did-finish-load", () => { send(balloon, "cfg", { ...cfg, bar: !!onBar() }); send(balloon, "balloon", text); balloon.showInactive(); });
  } else { balloon.setBounds(aboveWidget(BAL)); send(balloon, "balloon", text); balloon.showInactive(); }
  clearTimeout(notify.t); notify.t = setTimeout(() => { if (balloon && !balloon.isDestroyed()) balloon.close(); }, 15000);
}
const p2 = (n) => String(n).padStart(2, "0");
let lastAlarmKey = "";
function secondTick() {
  if (timer.mode !== "idle" && !timer.paused && Date.now() >= timer.endAt) {
    if (timer.mode === "focus") { startPhase("rest"); notify(`집중 끝! ${PRESETS[data.preset][1]}분 쉬어요`); }
    else { timer.mode = "idle"; notify("쉬는 시간 끝! 다시 시작해 볼까요?"); }
  }
  if (timer.mode !== "idle") sendTimer();
  const now = new Date(); const hm = `${p2(now.getHours())}:${p2(now.getMinutes())}`; const k = now.toDateString() + hm;
  if (k !== lastAlarmKey) {
    lastAlarmKey = k; let changed = false;
    for (const a of data.alarms) if (a.on && a.time === hm) {
      notify(a.text || `${hm} 알림`);
      if (a.repeat === "once") { a.on = false; changed = true; }
    }
    if (changed) { saveData(); send(cal, "data", data); }
  }
}

const onBar = () => cfg.corner === "tray" && (clockRect() || taskbarRect());
function widgetBounds(w = curW) {
  if (cfg.corner === "tray") {
    const cr = clockRect();
    if (cr) { const width = Math.max(w, cr.width); return { x: Math.round(cr.x + cr.width - width + cfg.nudge), y: Math.round(cr.y), width: Math.round(width), height: Math.round(cr.height) }; }
    const tb = taskbarRect();
    if (tb) return { x: Math.round(tb.x + tb.width - w - 14 + cfg.nudge), y: Math.round(tb.y), width: Math.round(w), height: Math.round(tb.height) };
  }
  const a = area();
  const x = cfg.corner === "left" ? a.x + GAP : a.x + a.width - w - GAP;
  return { x: Math.round(x), y: Math.round(a.y + a.height - H - GAP), width: Math.round(w), height: H };
}
function aboveWidget(size) {                                 // 날짜칸 바로 위 (오른쪽이나 왼쪽 끝 맞춤)
  const b = widgetBounds(); const a = area();
  const x = cfg.corner === "left" ? b.x : b.x + b.width - size.w;
  const top = onBar() ? b.y - size.h + 2 : b.y - size.h + 4;
  return { x: Math.round(Math.max(a.x, Math.min(x, a.x + a.width - size.w))), y: Math.round(Math.max(a.y, top)), width: size.w, height: size.h };
}
const same = (a, b) => a && b && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
function place() {
  if (win) { const nb = widgetBounds(); if (!same(win.getBounds(), nb)) win.setBounds(nb); }   // 자리가 같으면 건드리지 않아요 (깜빡임 방지)
  if (cal && cal.isVisible()) cal.setBounds(aboveWidget(CAL));
  if (guide) guide.setBounds(aboveWidget(GUIDE));
  if (balloon && !balloon.isDestroyed()) balloon.setBounds(aboveWidget(BAL));
}
const common = {
  frame: false, transparent: true, resizable: false, movable: false, minimizable: false, maximizable: false,
  skipTaskbar: true, show: false, hasShadow: false, backgroundColor: "#00000000",
  webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false },
};
const send = (w, ...a) => { if (w && !w.isDestroyed()) w.webContents.send(...a); };
function cfgOut() {
  let imgUrl = "";
  try { if (cfg.custom.img && fs.existsSync(cfg.custom.img)) imgUrl = pathToFileURL(cfg.custom.img).href + "?v=" + fs.statSync(cfg.custom.img).mtimeMs; } catch {}
  return { ...cfg, custom: { ...cfg.custom, imgUrl }, bar: !!onBar(), win10: WIN10 };
}
const broadcast = () => { save(); const c = cfgOut(); [win, cal, guide, balloon].forEach((w) => send(w, "cfg", c)); refreshMenus(); place(); };

function watch(w, name) {
  w.webContents.on("console-message", (_e, level, msg, line, src) => { if (level >= 2) log(name, "console", msg, src + ":" + line); });
  w.webContents.on("render-process-gone", (_e, d) => log(name, "renderer gone", d));
  w.webContents.on("did-fail-load", (_e, code, desc) => log(name, "load failed", code, desc));
}
function createWidget() {
  win = new BrowserWindow({ ...common, ...widgetBounds(), focusable: false, alwaysOnTop: true });
  win.setAlwaysOnTop(true, "screen-saver");
  watch(win, "widget");
  win.loadFile(path.join(__dirname, "src/widget.html"));
  win.once("ready-to-show", () => { log("widget ready", win.getBounds(), { hidden: cfg.hidden, corner: cfg.corner }); if (!cfg.hidden) win.showInactive(); });
  let n = 0;
  setInterval(() => {                                        // 다른 창 · 작업 표시줄에 밀려도 다시 위로
    if (!win || !win.isVisible()) return;
    if (cfg.corner === "tray") { win.moveTop(); if (++n % 20 === 0) win.setAlwaysOnTop(true, "screen-saver"); }
    else if (++n % 8 === 0) win.setAlwaysOnTop(true, "screen-saver");
  }, 500);
}
let holdCal = false;                                          // 그림 고르는 창이 떠 있는 동안은 달력을 닫지 않아요
function createCalendar() {
  cal = new BrowserWindow({ ...common, ...aboveWidget(CAL), alwaysOnTop: true });
  cal.setAlwaysOnTop(true, "screen-saver");
  watch(cal, "calendar");
  cal.loadFile(path.join(__dirname, "src/calendar.html"));
  cal.on("blur", () => { if (holdCal) return; if (cal && !cal.isDestroyed()) cal.hide(); });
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
  if (win && !win.isDestroyed()) { if (h) win.hide(); else win.showInactive(); }
  if (h && cal && !cal.isDestroyed()) cal.hide();
  refreshMenus();
}
const exePath = () => process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
const autoStart = () => { try { return app.getLoginItemSettings({ path: exePath() }).openAtLogin; } catch { return false; } };

function menuTemplate() {
  return [
    { label: "스킨", submenu: [
      ...SKINS.map((s) => ({ label: s.name, type: "radio", checked: cfg.skin === s.id, click: () => { cfg.skin = s.id; broadcast(); } })),
      { label: "내 스킨 (색 · 그림은 날짜칸을 눌러 꾸미기에서)", type: "radio", checked: cfg.skin === "custom", click: () => { cfg.skin = "custom"; broadcast(); } },
      { type: "separator" },
      { label: "다크 모드", type: "checkbox", checked: !!cfg.dark, click: (m) => { cfg.dark = m.checked; broadcast(); } },
    ] },
    { label: "시간 표시", submenu: [
      { label: "12시간 (오전 · 오후)", type: "radio", checked: !cfg.h24, click: () => { cfg.h24 = false; broadcast(); } },
      { label: "24시간", type: "radio", checked: cfg.h24, click: () => { cfg.h24 = true; broadcast(); } },
      { type: "separator" },
      { label: "초 보이기", type: "checkbox", checked: cfg.seconds, click: (m) => { cfg.seconds = m.checked; broadcast(); } },
    ] },
    { label: "위치", submenu: [
      { label: "오른쪽 아래", type: "radio", checked: cfg.corner !== "left", click: () => { cfg.corner = "right"; broadcast(); } },
      { label: "왼쪽 아래", type: "radio", checked: cfg.corner === "left", click: () => { cfg.corner = "left"; broadcast(); } },
      { type: "separator" },
      { label: "작업 표시줄 시계 위에 덮기 (실험)", type: "radio", checked: cfg.corner === "tray", click: () => { cfg.corner = "tray"; broadcast(); } },
      { label: "  ← 조금 왼쪽으로", enabled: cfg.corner === "tray", click: () => { cfg.nudge -= 6; broadcast(); } },
      { label: "  → 조금 오른쪽으로", enabled: cfg.corner === "tray", click: () => { cfg.nudge += 6; broadcast(); } },
      { label: "  처음 자리로", enabled: cfg.corner === "tray" && cfg.nudge !== 0, click: () => { cfg.nudge = 0; broadcast(); } },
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

ipcMain.handle("get-cfg", () => cfgOut());
ipcMain.on("size", (_e, w) => { w = Math.max(60, Math.min(420, Number(w) || 236)); if (Math.abs(w - curW) > 1) { curW = w; place(); } });
ipcMain.on("cal-size", (_e, h) => { h = Math.max(200, Math.min(area().height - 70, 900, Number(h) || 640)); if (h !== CAL.h) { CAL.h = h; if (cal && !cal.isDestroyed()) cal.setBounds(aboveWidget(CAL)); } });
ipcMain.on("toggle-cal", toggleCalendar);
ipcMain.on("set-skin", (_e, id) => { if (id === "custom" || SKINS.some((k) => k.id === id)) { cfg.skin = id; broadcast(); } });
ipcMain.on("set-color", (_e, hex) => { if (hexRgb(hex)) { cfg.custom.bg = String(hex).toLowerCase(); cfg.skin = "custom"; broadcast(); } });
ipcMain.on("set-dark", (_e, v) => { cfg.dark = !!v; broadcast(); });
ipcMain.on("hold-cal", (_e, v) => { holdCal = !!v; });
ipcMain.on("clear-image", () => { cfg.custom.img = ""; broadcast(); });
ipcMain.handle("pick-image", async () => {
  holdCal = true;
  try {
    const r = await dialog.showOpenDialog(cal && !cal.isDestroyed() ? cal : undefined, {
      title: "날짜칸에 넣을 그림 고르기", properties: ["openFile"],
      filters: [{ name: "그림", extensions: ["png", "jpg", "jpeg", "gif", "webp", "bmp"] }] });
    if (r.canceled || !r.filePaths[0]) return "";
    let img = nativeImage.createFromPath(r.filePaths[0]);
    if (img.isEmpty()) return "이 그림은 열 수 없어요 (png · jpg 를 써 주세요)";
    const sz = img.getSize(); const k = 256 / Math.max(sz.width, sz.height);
    if (k < 1) img = img.resize({ width: Math.round(sz.width * k), height: Math.round(sz.height * k), quality: "best" });
    img = clearWhiteBg(img);
    const dir = path.join(app.getPath("userData"), "images"); fs.mkdirSync(dir, { recursive: true });
    const out = path.join(dir, "my-icon.png"); fs.writeFileSync(out, img.toPNG());
    cfg.custom.img = out; cfg.skin = "custom"; broadcast(); return "";
  } catch (e) { return "그림을 넣지 못했어요"; }
  finally { holdCal = false; if (cal && !cal.isDestroyed()) cal.focus(); }
});
// 네 모서리가 흰색이면, 가장자리와 이어진 흰 바탕만 투명하게 지워요 (캐릭터 안쪽 흰색은 그대로)
function clearWhiteBg(img) {
  const { width: w, height: h } = img.getSize(); const b = Buffer.from(img.toBitmap());   // BGRA
  const white = (i) => b[i + 3] > 200 && b[i] >= 232 && b[i + 1] >= 232 && b[i + 2] >= 232;
  const corners = [0, w - 1, (h - 1) * w, h * w - 1].filter((p) => white(p * 4)).length;
  if (corners < 3) return img;
  const seen = new Uint8Array(w * h); const q = [];
  const push = (p) => { if (!seen[p] && white(p * 4)) { seen[p] = 1; q.push(p); } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (q.length) { const p = q.pop(); const x = p % w, y = (p / w) | 0;
    if (x > 0) push(p - 1); if (x < w - 1) push(p + 1); if (y > 0) push(p - w); if (y < h - 1) push(p + w); }
  for (let p = 0; p < w * h; p++) if (seen[p]) b[p * 4 + 3] = 0;
  for (let p = 0; p < w * h; p++) {                                 // 가장자리 한 줄은 반쯤 투명하게 (계단 줄이기)
    if (seen[p]) continue; const x = p % w, y = (p / w) | 0;
    if ((x > 0 && seen[p - 1]) || (x < w - 1 && seen[p + 1]) || (y > 0 && seen[p - w]) || (y < h - 1 && seen[p + w])) {
      const light = (b[p * 4] + b[p * 4 + 1] + b[p * 4 + 2]) / 3; if (light > 180) b[p * 4 + 3] = Math.min(b[p * 4 + 3], 255 - (light - 180) * 3);
    }
  }
  return nativeImage.createFromBitmap(b, { width: w, height: h });
}
ipcMain.handle("get-data", () => data);
ipcMain.on("set-data", (_e, part) => {
  for (const k of ["ddays", "todos", "alarms"]) if (Array.isArray(part && part[k])) data[k] = part[k].slice(0, 50);
  saveData(); send(cal, "data", data);
});
ipcMain.handle("get-timer", () => timerState());
ipcMain.on("timer", (_e, cmd) => timerCmd(String(cmd)));
ipcMain.on("close-balloon", () => { if (balloon && !balloon.isDestroyed()) balloon.close(); });
ipcMain.on("test-alarm", (_e, text) => notify(String(text || "알림 미리보기").slice(0, 60)));
ipcMain.on("close-cal", () => { if (cal) cal.hide(); });
ipcMain.on("menu", () => { if (win && !win.isDestroyed()) Menu.buildFromTemplate(menuTemplate()).popup({ window: win }); });
ipcMain.on("open-clock-settings", () => shell.openExternal(WIN10 ? "ms-settings:taskbar" : "ms-settings:dateandtime"));
ipcMain.on("close-guide", () => { cfg.guideSeen = true; save(); if (guide) guide.close(); });

app.on("second-instance", (_e, _argv, _cwd, data) => {
  if (data && data.build && data.build !== BUILD) { app.quit(); return; }      // 새 버전이 켜지면 이쪽은 비켜 줘요
  setTimeout(() => { if (win && !win.isDestroyed()) { setHidden(false); toggleCalendar(); } }, 0);   // 이미 켜져 있으면 달력을 열어서 알려 줘요
});
app.whenReady().then(() => {
  if (!gotLock) return;
  log("ready", { cfg, displays: screen.getAllDisplays().map((d) => d.workArea) });
  try { createWidget(); } catch (e) { log("createWidget", e); }
  const img = nativeImage.createFromPath(path.join(__dirname, "build/icon.png")).resize({ width: 16, height: 16 });
  tray = new Tray(img); tray.setToolTip("윈도우캘린더"); refreshMenus();
  tray.on("double-click", () => setHidden(!cfg.hidden));
  ["display-metrics-changed", "display-added", "display-removed"].forEach((ev) => screen.on(ev, () => setTimeout(place, 300)));
  setInterval(place, 3000);
  setInterval(secondTick, 1000);                                   // 작업 표시줄 크기 · 시계 자리가 바뀌어도 따라가요
  if (!cfg.guideSeen && process.platform === "win32") setTimeout(showGuide, 1200);
});
app.on("window-all-closed", (e) => e.preventDefault());
