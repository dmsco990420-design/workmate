// 짱구 바탕화면 (예전 이름: 바탕화면메이트 · 헬로키티 바탕화면) — 바탕화면 위에 깔리는 스킨 창 (아이콘 실행 · 꾸미기 · 트레이 · 자동 실행)
const { app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage, shell, dialog, clipboard } = require("electron");
const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");

app.setPath("userData", path.join(app.getPath("appData"), "비키니시티 바탕화면"));   // 이름이 바뀌어도 저장해 둔 메모·설정은 그대로 쓰도록 폴더 이름은 유지
// ── 한 번에 하나만 켜기 · 새 버전을 실행하면 예전 버전을 끄고 바꾸기 ──
const BUILD = "2026-12-15-bikini-1";             // 새로 내보낼 때마다 바꿔요
const runPath = () => path.join(app.getPath("userData"), "running.json");
const sleepSync = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
function stopOtherCopies(pid) {
  if (process.platform !== "win32") return;
  const names = [...new Set([path.basename(process.execPath, ".exe"), "비키니시티 바탕화면", "짱구 바탕화면", "헬로키티 바탕화면", "바탕화면메이트"])].map((n) => `'${n.replace(/'/g, "''")}'`).join(",");
  const keep = [process.pid, process.ppid].join(",");
  const ps = `$k=@(${keep}); ` + (pid ? `Stop-Process -Id ${Number(pid)} -Force -ErrorAction SilentlyContinue; ` : "") +
    `Get-Process -Name @(${names}) -ErrorAction SilentlyContinue | Where-Object { $k -notcontains $_.Id } | Stop-Process -Force -ErrorAction SilentlyContinue`;
  try {
    require("child_process").execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(ps, "utf16le").toString("base64")],
      { windowsHide: true, timeout: 8000, stdio: "ignore" });
  } catch {}
}
let gotLock = app.requestSingleInstanceLock({ build: BUILD });
if (!gotLock) {
  let other = null;
  try { other = JSON.parse(fs.readFileSync(runPath(), "utf8")); } catch {}
  if (other && other.build === BUILD) {
    app.quit();                                   // 같은 버전이 켜져 있으면 그쪽을 보여 주고 끝
  } else {
    // 다른(새) 버전이 켜지려는 중: 예전 버전이 스스로 꺼지길 잠깐 기다리고, 안 꺼지면 끄기
    for (let i = 0; i < 8 && !gotLock; i++) { sleepSync(250); gotLock = app.requestSingleInstanceLock({ build: BUILD }); }
    if (!gotLock) {
      stopOtherCopies(other && other.pid);
      for (let i = 0; i < 24 && !gotLock; i++) { sleepSync(250); gotLock = app.requestSingleInstanceLock({ build: BUILD }); }
    }
    if (!gotLock) app.quit();
  }
}
if (gotLock) { try { fs.mkdirSync(app.getPath("userData"), { recursive: true }); fs.writeFileSync(runPath(), JSON.stringify({ pid: process.pid, build: BUILD })); } catch {} }

let win, tray;
let cfg = { autoStart: true, hidden: false };
const cfgPath = () => path.join(app.getPath("userData"), "window.json");
function loadCfg() { try { Object.assign(cfg, JSON.parse(fs.readFileSync(cfgPath(), "utf8"))); } catch {} }
function saveCfg() { try { fs.writeFileSync(cfgPath(), JSON.stringify(cfg)); } catch {} }
const alive = () => win && !win.isDestroyed();

// portable exe는 임시 폴더에서 돌아가므로 원래 exe 경로로 자동 실행 등록
const exePath = () => process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
function applyAutoStart() {
  if (!app.isPackaged || process.platform !== "win32") return;
  app.setLoginItemSettings({ openAtLogin: !!cfg.autoStart, path: exePath(), args: [] });
}

// ── 바탕화면 층에 붙이기 (윈도우 전용) ─────────────────────────
//  · 다른 창을 누르면 그 창이 항상 스킨 위로 올라오고
//  · 스킨을 눌러도 다른 창 위로 튀어나오지 않고
//  · Win+D(바탕화면 보기)를 눌러도 사라지지 않게
const desk = { koffi: false, owner: false, bottom: false, error: "" };
global.deskStatus = desk;
let W32 = null;
function loadWin32() {
  if (process.platform !== "win32" || W32) return W32;
  try {
    const koffi = require("koffi");
    const u = koffi.load("user32.dll");
    W32 = {
      FindWindowW: u.func("intptr __stdcall FindWindowW(str16 cls, str16 name)"),
      SetWindowPos: u.func("bool __stdcall SetWindowPos(intptr hWnd, intptr after, int x, int y, int cx, int cy, uint flags)"),
      SetWindowLongPtrW: u.func("intptr __stdcall SetWindowLongPtrW(intptr hWnd, int index, intptr value)"),
    };
    desk.koffi = true;
  } catch (e) { desk.error = String(e && e.message || e); W32 = null; }
  return W32;
}
function hwndOf(w) {
  const b = w.getNativeWindowHandle();
  return b.length >= 8 ? Number(b.readBigUInt64LE(0)) : b.readUInt32LE(0);
}
// 창 방식 (점검용으로 바꿔 볼 수 있게): noactivate = 눌러도 앞으로 안 나옴 / focus = 일반 창 / focus_owner = 일반 창 + 바탕화면 소속
const MODE = process.env.DESK_MODE || "focus_owner";   // noactivate 는 실제 마우스 왼쪽 클릭이 안 먹어서 쓰지 않음
const nf = (v) => { if (MODE === "noactivate" && alive()) win.setFocusable(v); };
function pinToDesktop() {
  if (!alive() || !loadWin32()) return;
  try {
    const h = hwndOf(win);
    const progman = W32.FindWindowW("Progman", null);
    if (progman && MODE !== "focus") { W32.SetWindowLongPtrW(h, -8 /* GWLP_HWNDPARENT */, progman); desk.owner = true; }
    desk.mode = MODE;
    pushBottom();
  } catch (e) { desk.error = String(e && e.message || e); }
}
function pushBottom() {
  if (!alive() || !W32) return;
  try {
    // HWND_BOTTOM(1), SWP_NOSIZE|SWP_NOMOVE|SWP_NOACTIVATE = 0x13
    desk.bottom = !!W32.SetWindowPos(hwndOf(win), 1, 0, 0, 0, 0, 0x13);
  } catch (e) { desk.error = String(e && e.message || e); }
}

// ── 창 ───────────────────────────────────────────────
function fitToScreen() {
  if (!alive()) return;
  const wa = screen.getPrimaryDisplay().workArea;
  win.setBounds({ x: wa.x, y: wa.y, width: wa.width, height: wa.height });
}
function create() {
  loadCfg();
  const wa = screen.getPrimaryDisplay().workArea;
  win = new BrowserWindow({
    x: wa.x, y: wa.y, width: wa.width, height: wa.height, show: false,
    frame: false, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false,
    focusable: MODE === "noactivate" ? false : true, skipTaskbar: true, hasShadow: false, alwaysOnTop: false, backgroundColor: "#2b2520",
    title: "비키니시티 바탕화면", icon: path.join(__dirname, "build", "icon.png"),
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, backgroundThrottling: false },
  });
  win.on("close", (e) => { if (!app.isQuitting) { e.preventDefault(); setHidden(true); } });
  win.loadFile(path.join(__dirname, "src", "index.html"));
  win.once("ready-to-show", () => {
    if (!cfg.hidden) win.showInactive();
    pinToDesktop();
  });
  win.on("focus", () => pushBottom());   // 눌러도 다른 창 위로 올라오지 않게 (입력 중에도 맨 아래 유지)
  win.on("show", pushBottom);
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e) => e.preventDefault());

  screen.on("display-metrics-changed", fitToScreen);
  screen.on("display-added", fitToScreen);
  screen.on("display-removed", fitToScreen);
}

function setHidden(h) {
  cfg.hidden = !!h; saveCfg();
  if (!alive()) return;
  if (h) win.hide(); else { win.showInactive(); pushBottom(); }
  buildTray();
}

// 메모·이름 입력할 때만 키보드 받기
let typing = false;
ipcMain.handle("copy", (_e, text) => { clipboard.writeText(String(text || "")); return true; });
ipcMain.handle("keyboard", (_e, on) => {
  if (!alive()) return;
  typing = !!on;
  if (on) { nf(true); win.focus(); }
  else { nf(false); if (MODE === "noactivate") win.blur(); pushBottom(); }
});

// ── 아이콘 실행 ───────────────────────────────────────
const expand = (s) => String(s || "").replace(/%([^%]+)%/g, (m, k) => process.env[k] ?? process.env[k.toUpperCase()] ?? m);
// target이 [ ] 목록이면 앞에서부터 컴퓨터에 있는 것을 열어요 (예: 크롬 설치 위치 여러 곳 → 없으면 기본 브라우저)
async function openOne(raw) {
  const t = expand(raw).trim();
  if (!t) return { error: "비어 있음" };
  if (/^https?:\/\//i.test(t)) { await shell.openExternal(t); return { ok: true }; }
  if (/^[a-z][a-z0-9+.-]*:(?![\\/])/i.test(t)) {             // ms-settings:, shell:RecycleBinFolder 같은 주소
    spawn("explorer.exe", [t], { detached: true, stdio: "ignore" }).unref(); return { ok: true };
  }
  if (/^find:/i.test(t)) {                                    // 시작 메뉴 · 바탕화면 바로가기에서 이름으로 찾기
    const re = new RegExp(t.slice(5), "i"), hit = findShortcut(re);
    if (!hit) return { error: "찾을 수 없음", missing: true };
    const err = await shell.openPath(hit); return err ? { error: err } : { ok: true };
  }
  let p = t;
  if (!/[\\/]/.test(p)) {                                     // notepad.exe처럼 이름만 있으면 시스템 폴더에서 찾기
    const sys = path.join(process.env.SystemRoot || "C:\\Windows", "System32", p);
    if (fs.existsSync(sys)) p = sys;
  }
  if (p.includes("%") || !fs.existsSync(p)) return { error: "찾을 수 없음", missing: true };
  const err = await shell.openPath(p);
  return err ? { error: err } : { ok: true };
}
// 시작 메뉴·바탕화면의 바로가기(.lnk)에서 이름이 맞는 것 찾기 (2단계 폴더까지)
function findShortcut(re) {
  const roots = [path.join(process.env.ProgramData || "C:\\ProgramData", "Microsoft", "Windows", "Start Menu", "Programs"),
    path.join(process.env.APPDATA || "", "Microsoft", "Windows", "Start Menu", "Programs"), ...desktopDirs()];
  const walk = (dir, depth) => {
    let list = []; try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch { return null; }
    for (const d of list) if (d.isFile() && /\.lnk$/i.test(d.name) && re.test(d.name) && !/uninstall|제거/i.test(d.name)) return path.join(dir, d.name);
    if (depth > 0) for (const d of list) if (d.isDirectory()) { const r = walk(path.join(dir, d.name), depth - 1); if (r) return r; }
    return null;
  };
  for (const r of roots) { const hit = walk(r, 2); if (hit) return hit; }
  return null;
}

// ── 바탕화면에 있는 파일·폴더·바로가기를 스킨 위에 보여 주기 ──
function desktopDirs() {
  const out = [];
  try { out.push(app.getPath("desktop")); } catch {}
  const pub = path.join(process.env.PUBLIC || "C:\\Users\\Public", "Desktop");
  if (fs.existsSync(pub)) out.push(pub);
  return [...new Set(out)];
}
// 만들어 둔 귀여운 아이콘과 이름·종류가 맞으면 자동으로 그 아이콘을 써요
const CUTE = [
  [/recycle|휴지통/i, "trash"], [/kakao|카카오/i, "chat"], [/discord|slack|telegram|\bline\b|라인|teams|zoom|whatsapp|messenger|메신저/i, "chat2"],
  [/chrome|msedge|\bedge\b|whale|웨일|firefox|opera|brave|크롬|엣지|iexplore|인터넷/i, "globe"],
  [/calc|계산기/i, "calc"], [/camera|카메라/i, "camera"], [/mail|outlook|메일|gmail|thunderbird/i, "mail"],
  [/\bmaps?\b|지도/i, "map"], [/clock|alarm|알람|시계|timer|타이머/i, "clock"], [/phone|전화|휴대폰/i, "phone"],
  [/setting|설정|control panel|제어판/i, "gear"], [/photo|사진|포토|gallery|갤러리|그림/i, "photo"],
  [/notepad|메모장|word|hwp|한글|한컴|notion|노션|onenote|sticky|메모/i, "note"],
  [/download|다운로드|setup|install|설치/i, "download"], [/store|스토어|steam|game|게임|shop|쇼핑/i, "bag"],
];
function cuteFor(name, target, isDir) {
  const ext = path.extname(target || name).toLowerCase(), key = `${name} ${path.basename(target || "")}`;
  if (isDir) return /download|다운로드/i.test(name) ? "download" : /photo|picture|사진|그림/i.test(name) ? "photo" : "folder";
  for (const [re, ic] of CUTE) if (re.test(key)) return ic;
  if ([".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".heic", ".tif", ".tiff"].includes(ext)) return "photo";
  if ([".txt", ".md", ".doc", ".docx", ".hwp", ".hwpx", ".rtf", ".pdf", ".ppt", ".pptx", ".xls", ".xlsx"].includes(ext)) return "note";
  if ([".zip", ".7z", ".rar", ".alz", ".egg", ".msi"].includes(ext)) return "download";
  if (ext === ".url") return "globe2";
  return null;
}
async function iconData(p) {
  try { const img = await app.getFileIcon(p, { size: "large" }); if (!img.isEmpty()) return img.toDataURL(); } catch {}
  return null;
}
async function listDesktop() {
  const items = [], seen = new Set();
  for (const dir of desktopDirs()) {
    let list = []; try { list = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
    for (const d of list) {
      const n = d.name;
      if (/^desktop\.ini$|^thumbs\.db$|^~\$|^\./i.test(n)) continue;
      const full = path.join(dir, n), isDir = d.isDirectory();
      const ext = path.extname(n).toLowerCase();
      const name = (ext === ".lnk" || ext === ".url") ? path.basename(n, ext) : n;
      if (seen.has(name.toLowerCase())) continue; seen.add(name.toLowerCase());
      let target = "";
      if (ext === ".lnk") { try { target = shell.readShortcutLink(full).target || ""; } catch {} }
      let tIsDir = isDir; if (target) { try { tIsDir = fs.statSync(target).isDirectory(); } catch {} }
      const cute = cuteFor(name, target || full, tIsDir);
      items.push({ path: full, name, isDir: tIsDir, cute, icon: cute ? null : await iconData(full) });
    }
  }
  items.sort((a, b) => (b.isDir - a.isDir) || a.name.localeCompare(b.name, "ko"));
  return items;
}
ipcMain.handle("desktop:list", () => listDesktop());
ipcMain.handle("desktop:open", async (_e, p) => { const err = await shell.openPath(String(p || "")); return err ? { error: err } : { ok: true }; });
ipcMain.handle("desktop:folder", async () => { const d = desktopDirs()[0]; if (d) await shell.openPath(d); return true; });
ipcMain.handle("desktop:reveal", (_e, p) => { shell.showItemInFolder(String(p || "")); return true; });
// 탐색기에서 스킨 위로 끌어 놓은 것 → 바탕화면에 바로가기 만들기
ipcMain.handle("desktop:add", (_e, paths) => {
  let n = 0; const dest = desktopDirs()[0]; if (!dest) return 0;
  for (const p of paths || []) {
    try {
      if (!p || !fs.existsSync(p) || path.dirname(p) === dest) continue;
      const ext = path.extname(p).toLowerCase(), base = path.basename(p, ext === ".lnk" ? ext : "");
      if (ext === ".lnk" || ext === ".url") fs.copyFileSync(p, path.join(dest, path.basename(p)));
      else shell.writeShortcutLink(path.join(dest, base + ".lnk"), "create", { target: p });
      n++;
    } catch {}
  }
  return n;
});
let deskWatchers = [], deskTimer = null;
function watchDesktop() {
  for (const w of deskWatchers) try { w.close(); } catch {}
  deskWatchers = [];
  for (const dir of desktopDirs()) {
    try {
      deskWatchers.push(fs.watch(dir, () => {
        clearTimeout(deskTimer);
        deskTimer = setTimeout(() => { if (alive()) win.webContents.send("desktop-changed"); }, 600);
      }));
    } catch {}
  }
}

ipcMain.handle("launch", async (_e, target) => {
  let last = { error: "없음" };
  for (const t of Array.isArray(target) ? target : [target]) {
    try { const r = await openOne(t); if (r.ok) return r; last = r; }
    catch (e) { last = { error: String(e && e.message || e) }; }
  }
  return last;
});

async function describe(p) {
  if (!p) return null;
  const ext = path.extname(p).toLowerCase();
  let name = path.basename(p, ext) || p;
  let iconPath = p;
  if (ext === ".lnk") {
    try { const l = shell.readShortcutLink(p); if (l.icon) iconPath = l.icon; else if (l.target) iconPath = l.target; } catch {}
  }
  let icon = null;
  try { const img = await app.getFileIcon(iconPath, { size: "large" }); if (!img.isEmpty()) icon = img.toDataURL(); } catch {}
  let isDir = false; try { isDir = fs.statSync(p).isDirectory(); } catch {}
  let tgt = p; if (ext === ".lnk") { try { tgt = shell.readShortcutLink(p).target || p; } catch {} }
  return { target: p, name: name.slice(0, 12), icon, cute: cuteFor(name, tgt, isDir) };
}
ipcMain.handle("describe", (_e, p) => describe(p));
ipcMain.handle("pick", async (_e, kind) => {
  if (!alive()) return null;
  typing = true; nf(true);
  try {
    const r = await dialog.showOpenDialog(win, kind === "folder"
      ? { title: "비눗방울에 연결할 폴더", properties: ["openDirectory"] }
      : { title: "비눗방울에 연결할 프로그램", properties: ["openFile"],
          filters: [{ name: "프로그램·바로가기", extensions: ["exe", "lnk", "url", "bat", "cmd"] }, { name: "모든 파일", extensions: ["*"] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    return await describe(r.filePaths[0]);
  } finally { typing = false; if (alive()) { nf(false); pushBottom(); } }
});

// 꾸미기에 넣을 내 사진 고르기
ipcMain.handle("pickImage", async () => {
  if (!alive()) return null;
  typing = true; nf(true);
  try {
    const r = await dialog.showOpenDialog(win, { title: "꾸미기에 넣을 사진", properties: ["openFile"],
      filters: [{ name: "사진", extensions: ["png", "jpg", "jpeg", "webp", "gif", "bmp"] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    const p = r.filePaths[0], ext = path.extname(p).slice(1).toLowerCase();
    const mime = { jpg: "jpeg", jpeg: "jpeg", png: "png", webp: "webp", gif: "gif", bmp: "bmp" }[ext] || "png";
    const buf = fs.readFileSync(p);
    if (buf.length > 40 * 1024 * 1024) return null;
    return { name: path.basename(p), data: `data:image/${mime};base64,${buf.toString("base64")}` };
  } catch { return null; }
  finally { typing = false; if (alive()) { nf(false); pushBottom(); } }
});

// ── 트레이 ───────────────────────────────────────────
let memoOff = null;   // 메모지가 없는 스킨이면 null (메뉴에서 빠져요)   // 화면에서 알려 줘요 (작업 표시줄 메뉴 글자를 맞추려고)
ipcMain.on("memo:state", (_e, off) => { const v = off === null ? null : !!off; if (memoOff !== v) { memoOff = v; if (tray) buildTray(); } });
function buildTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, "build", "icon.png")).resize({ width: 16, height: 16 });
  if (!tray) { tray = new Tray(icon); tray.setToolTip("비키니시티 바탕화면"); tray.on("double-click", () => setHidden(!cfg.hidden)); }
  const send = (ch) => { if (alive()) { if (cfg.hidden) setHidden(false); win.webContents.send(ch); } };
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: "꾸미기 · 설정", click: () => send("edit") },
    { label: "아이콘 모양 바꾸기 (아래 줄 ↔ 바탕화면)", click: () => send("iconmode") },
    ...(memoOff === null ? [] : [{ label: memoOff ? "메모지 다시 켜기" : "메모지 숨기기", click: () => send("memo") }]),
    { label: cfg.hidden ? "스킨 보이기" : "스킨 잠깐 숨기기", click: () => setHidden(!cfg.hidden) },
    { type: "separator" },
    { label: "컴퓨터 켤 때 자동 실행", type: "checkbox", checked: !!cfg.autoStart, click: (m) => { cfg.autoStart = m.checked; saveCfg(); applyAutoStart(); } },
    { label: "처음 상태로 되돌리기", click: () => send("reset") },
    { label: "저작권 안내", click: () => send("about") },
    { type: "separator" },
    { label: "완전히 끄기", click: () => { app.isQuitting = true; app.quit(); } },
  ]));
}

app.on("second-instance", (_e, _argv, _cwd, data) => {
  if (data && data.build && data.build !== BUILD) { app.isQuitting = true; app.quit(); return; }   // 다른 버전이 켜지면 자리를 비켜 줘요
  setHidden(false);
});
app.whenReady().then(() => {
  create(); buildTray(); applyAutoStart(); watchDesktop();
});
app.on("window-all-closed", () => app.quit());
