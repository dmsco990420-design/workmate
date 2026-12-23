// 동물의 숲 — 바탕화면 위에 깔리는 스킨 창 (아이콘 실행 · 꾸미기 · 트레이 · 자동 실행 · 모니터 고르기)
//  윈도우 · 맥 둘 다 이 파일 하나로 돌아가요 (맥 부분은 mac.js — 맥 빌드할 때 같이 넣어요)
const { app, BrowserWindow, ipcMain, screen, Tray, Menu, nativeImage, shell, dialog, clipboard } = require("electron");
const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");
const MAC = process.platform === "darwin" ? require("./mac.js") : null;   // 맥북용

const NAME = "동물의 숲";
const DATA = "동물의 숲 사무소";   // 설정 · 메모가 담긴 폴더 (1.0 때 이름 그대로 — 새 버전에서도 이어서 써요)
app.setPath("userData", path.join(app.getPath("appData"), DATA));
// ── 한 번에 하나만 켜기 · 새 버전을 실행하면 예전 버전을 끄고 바꾸기 ──
const BUILD = "2026-12-23-office-4";             // 새로 내보낼 때마다 바꿔요 (빌드할 때 자동으로 바뀌어요)
const runPath = () => path.join(app.getPath("userData"), "running.json");
const sleepSync = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
function stopOtherCopies(pid) {
  if (process.platform !== "win32") return;
  const names = [...new Set([path.basename(process.execPath, ".exe"), NAME, DATA])].map((n) => `'${n.replace(/'/g, "''")}'`).join(",");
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
    for (let i = 0; i < 8 && !gotLock; i++) { sleepSync(250); gotLock = app.requestSingleInstanceLock({ build: BUILD }); }
    if (!gotLock) {
      stopOtherCopies(other && other.pid);
      for (let i = 0; i < 24 && !gotLock; i++) { sleepSync(250); gotLock = app.requestSingleInstanceLock({ build: BUILD }); }
    }
    if (!gotLock) app.quit();
  }
}
if (gotLock) { try { fs.mkdirSync(app.getPath("userData"), { recursive: true }); fs.writeFileSync(runPath(), JSON.stringify({ pid: process.pid, build: BUILD })); } catch {} }

// 창은 모니터마다 하나씩 (wins: 모니터 id → 창)
const wins = new Map();
let tray;
// monitor: "main" = 주 모니터, "all" = 모든 모니터, 숫자 = 그 모니터
let cfg = { autoStart: true, hidden: false, monitor: "main" };
const cfgPath = () => path.join(app.getPath("userData"), "window.json");
function loadCfg() { try { Object.assign(cfg, JSON.parse(fs.readFileSync(cfgPath(), "utf8"))); } catch {} }
function saveCfg() { try { fs.writeFileSync(cfgPath(), JSON.stringify(cfg)); } catch {} }
const ok = (w) => w && !w.isDestroyed();
const allWins = () => [...wins.values()].filter(ok);
const mainWin = () => { const p = wins.get(screen.getPrimaryDisplay().id); return ok(p) ? p : allWins()[0] || null; };
const winOf = (e) => { const w = e && e.sender && BrowserWindow.fromWebContents(e.sender); return ok(w) ? w : mainWin(); };

// portable exe는 임시 폴더에서 돌아가므로 원래 exe 경로로 자동 실행 등록
const exePath = () => process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
function applyAutoStart() {
  if (MAC) { if (app.isPackaged) try { app.setLoginItemSettings({ openAtLogin: !!cfg.autoStart }); } catch {} return; }
  if (!app.isPackaged || process.platform !== "win32") return;
  app.setLoginItemSettings({ openAtLogin: !!cfg.autoStart, path: exePath(), args: [] });
}

// ── 바탕화면 층에 붙이기 ─────────────────────────
//  윈도우: 다른 창을 누르면 그 창이 항상 스킨 위로, 스킨을 눌러도 다른 창 위로 안 튀어나오고, Win+D에도 그대로
//  맥: 바탕화면 아이콘 바로 위 · 모든 창 아래 층에 고정 (mac.js)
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
const MODE = process.env.DESK_MODE || "focus_owner";
function pinToDesktop(w) {
  if (!ok(w)) return;
  if (MAC) { MAC.pin(w, desk); return; }
  if (!loadWin32()) return;
  try {
    const progman = W32.FindWindowW("Progman", null);
    if (progman && MODE !== "focus") { W32.SetWindowLongPtrW(hwndOf(w), -8 /* GWLP_HWNDPARENT */, progman); desk.owner = true; }
    desk.mode = MODE;
    pushBottom(w);
  } catch (e) { desk.error = String(e && e.message || e); }
}
function pushBottom(w) {
  if (!ok(w)) return;
  if (MAC) { MAC.pin(w, desk); return; }
  if (!W32) return;
  try { desk.bottom = !!W32.SetWindowPos(hwndOf(w), 1, 0, 0, 0, 0, 0x13); }   // HWND_BOTTOM, NOSIZE|NOMOVE|NOACTIVATE
  catch (e) { desk.error = String(e && e.message || e); }
}

// ── 모니터 ───────────────────────────────────────────
function wantedDisplays() {
  const all = screen.getAllDisplays(), prim = screen.getPrimaryDisplay();
  if (cfg.monitor === "all") return all;
  if (cfg.monitor !== "main") { const d = all.find((x) => x.id === Number(cfg.monitor)); if (d) return [d]; }
  return [prim];
}
function monitorName(d, i) {
  const prim = screen.getPrimaryDisplay();
  const base = d.id === prim.id ? "주 모니터" : `모니터 ${i + 1}`;
  return `${base} (${d.size.width}×${d.size.height})`;
}
function makeWin(d) {
  const wa = d.workArea;
  const w = new BrowserWindow({
    x: wa.x, y: wa.y, width: wa.width, height: wa.height, show: false,
    frame: false, resizable: false, movable: false, minimizable: false, maximizable: false, fullscreenable: false,
    focusable: true, skipTaskbar: true, hasShadow: false, roundedCorners: false, acceptFirstMouse: true, alwaysOnTop: false,
    backgroundColor: "#2b2520", title: NAME, icon: path.join(__dirname, "build", "icon.png"),
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, backgroundThrottling: false },
  });
  w.on("close", (e) => { if (!app.isQuitting) { e.preventDefault(); setHidden(true); } });
  // 화면 프로세스가 사라지면(작업 관리자에서 일부만 끈 경우 등) 빈 창이 남지 않게 프로그램을 통째로 꺼요
  w.webContents.on("render-process-gone", () => { if (app.isQuitting) return; app.isQuitting = true; app.quit(); });
  w.loadFile(path.join(__dirname, "src", "index.html"));
  w.once("ready-to-show", () => {
    if (!cfg.hidden) w.showInactive();
    pinToDesktop(w);
    w.setBounds({ x: wa.x, y: wa.y, width: wa.width, height: wa.height });
  });
  w.on("focus", () => pushBottom(w));      // 눌러도 다른 창 위로 올라오지 않게
  w.on("show", () => pushBottom(w));
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: "deny" }; });
  w.webContents.on("will-navigate", (e) => e.preventDefault());
  return w;
}
// 고른 모니터마다 창을 하나씩: 없으면 만들고, 고르지 않은 모니터의 창은 닫고, 크기가 바뀌면 맞추기
function syncWindows() {
  const want = wantedDisplays(), ids = new Set(want.map((d) => d.id));
  for (const d of want) {                    // 먼저 새 창을 만들고
    const w = wins.get(d.id);
    if (!ok(w)) wins.set(d.id, makeWin(d));
    else { const wa = d.workArea; w.setBounds({ x: wa.x, y: wa.y, width: wa.width, height: wa.height }); }
  }
  for (const [id, w] of [...wins]) {         // 고르지 않은 모니터의 창은 닫아요
    if (!ids.has(id) || !ok(w)) { wins.delete(id); if (ok(w)) { w.removeAllListeners("close"); w.destroy(); } }
  }
  if (tray) buildTray();
}
function setMonitor(v) { cfg.monitor = v; saveCfg(); syncWindows(); }

function setHidden(h) {
  cfg.hidden = !!h; saveCfg();
  for (const w of allWins()) { if (h) w.hide(); else { w.showInactive(); pushBottom(w); } }
  buildTray();
}

// 이름 입력할 때만 키보드 받기
ipcMain.handle("copy", (_e, text) => { clipboard.writeText(String(text || "")); return true; });
ipcMain.handle("keyboard", (e, on) => {
  const w = winOf(e); if (!ok(w)) return;
  if (on) { if (MAC) app.focus({ steal: true }); w.focus(); }   // 맥: 글자 적을 때 키보드가 이 앱으로 오게
  else pushBottom(w);
});

// ── 아이콘 실행 ───────────────────────────────────────
const expand = (s) => String(s || "").replace(/%([^%]+)%/g, (m, k) => process.env[k] ?? process.env[k.toUpperCase()] ?? m);
async function openOne(raw) {
  if (MAC) return MAC.open(raw);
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
  if (!MAC && fs.existsSync(pub)) out.push(pub);
  return [...new Set(out)];
}
const CUTE = [
  [/recycle|휴지통/i, "trash"], [/kakao|카카오/i, "chat"], [/discord|slack|telegram|\bline\b|라인|teams|zoom|whatsapp|messenger|메신저/i, "chat2"],
  [/chrome|msedge|\bedge\b|whale|웨일|firefox|opera|brave|크롬|엣지|iexplore|인터넷|safari|사파리/i, "globe"],
  [/calc|계산기/i, "calc"], [/camera|카메라/i, "camera"], [/mail|outlook|메일|gmail|thunderbird/i, "mail"],
  [/\bmaps?\b|지도/i, "map"], [/clock|alarm|알람|시계|timer|타이머/i, "clock"], [/phone|전화|휴대폰/i, "phone"],
  [/setting|설정|control panel|제어판|preferences/i, "gear"], [/photo|사진|포토|gallery|갤러리|그림/i, "photo"],
  [/notepad|메모장|word|hwp|한글|한컴|notion|노션|onenote|sticky|메모|notes|textedit/i, "note"],
  [/download|다운로드|setup|install|설치/i, "download"], [/store|스토어|steam|game|게임|shop|쇼핑/i, "bag"],
];
function cuteFor(name, target, isDir) {
  const ext = path.extname(target || name).toLowerCase(), key = `${name} ${path.basename(target || "")}`;
  if (isDir) return /download|다운로드/i.test(name) ? "download" : /photo|picture|사진|그림/i.test(name) ? "photo" : "folder";
  for (const [re, ic] of CUTE) if (re.test(key)) return ic;
  if ([".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".heic", ".tif", ".tiff"].includes(ext)) return "photo";
  if ([".txt", ".md", ".doc", ".docx", ".hwp", ".hwpx", ".rtf", ".pdf", ".ppt", ".pptx", ".xls", ".xlsx"].includes(ext)) return "note";
  if ([".zip", ".7z", ".rar", ".alz", ".egg", ".msi", ".dmg", ".pkg"].includes(ext)) return "download";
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
      const name = (ext === ".lnk" || ext === ".url" || (MAC && ext === ".app")) ? path.basename(n, ext) : n;
      if (seen.has(name.toLowerCase())) continue; seen.add(name.toLowerCase());
      let target = "";
      if (ext === ".lnk") { try { target = shell.readShortcutLink(full).target || ""; } catch {} }
      let tIsDir = isDir; if (target) { try { tIsDir = fs.statSync(target).isDirectory(); } catch {} }
      if (MAC) ({ target, isDir: tIsDir } = MAC.entry(full, ext, target, tIsDir));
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
ipcMain.handle("desktop:add", (_e, paths) => {
  let n = 0; const dest = desktopDirs()[0]; if (!dest) return 0;
  for (const p of paths || []) {
    try {
      if (!p || !fs.existsSync(p) || path.dirname(p) === dest) continue;
      const ext = path.extname(p).toLowerCase(), base = path.basename(p, ext === ".lnk" ? ext : "");
      if (MAC) { const to = path.join(dest, path.basename(p)); if (fs.existsSync(to)) continue; fs.symlinkSync(p, to); }
      else if (ext === ".lnk" || ext === ".url") fs.copyFileSync(p, path.join(dest, path.basename(p)));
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
        deskTimer = setTimeout(() => { for (const w of allWins()) w.webContents.send("desktop-changed"); }, 600);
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
  if (MAC && /\.app$/i.test(p)) isDir = false;
  let tgt = p; if (ext === ".lnk") { try { tgt = shell.readShortcutLink(p).target || p; } catch {} }
  return { target: p, name: name.slice(0, 12), icon, cute: cuteFor(name, tgt, isDir) };
}
ipcMain.handle("describe", (_e, p) => describe(p));
// 파일 고르는 창: 맥에서는 스킨(맨 아래 층)에 붙이지 않고 따로 띄워요 (안 그러면 다른 창 뒤에 숨어요)
const openDialog = (w, o) => MAC ? (app.focus({ steal: true }), dialog.showOpenDialog(o)) : dialog.showOpenDialog(w, o);
ipcMain.handle("pick", async (e, kind) => {
  const w = winOf(e); if (!ok(w)) return null;
  try {
    const r = await openDialog(w, kind === "folder"
      ? { title: "비눗방울에 연결할 폴더", properties: ["openDirectory"] }
      : { title: "비눗방울에 연결할 프로그램", properties: ["openFile"], defaultPath: MAC ? "/Applications" : undefined,
          filters: [{ name: "프로그램·바로가기", extensions: MAC ? ["app"] : ["exe", "lnk", "url", "bat", "cmd"] }, { name: "모든 파일", extensions: ["*"] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    return await describe(r.filePaths[0]);
  } finally { if (ok(w)) pushBottom(w); }
});
ipcMain.handle("pickImage", async (e) => {
  const w = winOf(e); if (!ok(w)) return null;
  try {
    const r = await openDialog(w, { title: "꾸미기에 넣을 사진", properties: ["openFile"],
      filters: [{ name: "사진", extensions: ["png", "jpg", "jpeg", "webp", "gif", "bmp"] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    const p = r.filePaths[0], ext = path.extname(p).slice(1).toLowerCase();
    const mime = { jpg: "jpeg", jpeg: "jpeg", png: "png", webp: "webp", gif: "gif", bmp: "bmp" }[ext] || "png";
    const buf = fs.readFileSync(p);
    if (buf.length > 40 * 1024 * 1024) return null;
    return { name: path.basename(p), data: `data:image/${mime};base64,${buf.toString("base64")}` };
  } catch { return null; }
  finally { if (ok(w)) pushBottom(w); }
});
ipcMain.on("memo:state", () => {});

// ── 트레이 (윈도우: 작업 표시줄 오른쪽 · 맥: 메뉴 막대) ───────────────────
function buildTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, "build", "icon.png")).resize({ width: MAC ? 18 : 16, height: MAC ? 18 : 16 });
  if (!tray) { tray = new Tray(icon); tray.setToolTip(NAME); tray.on("double-click", () => setHidden(!cfg.hidden)); }
  const toMain = (ch) => { const w = mainWin(); if (cfg.hidden) setHidden(false); if (ok(w)) w.webContents.send(ch); };
  const toAll = (ch) => { if (cfg.hidden) setHidden(false); for (const w of allWins()) w.webContents.send(ch); };
  const displays = screen.getAllDisplays(), prim = screen.getPrimaryDisplay();
  const monitorMenu = [
    { label: "주 모니터에만", type: "radio", checked: cfg.monitor === "main" || (cfg.monitor !== "all" && !displays.some((d) => d.id === Number(cfg.monitor))), click: () => setMonitor("main") },
    ...displays.filter((d) => d.id !== prim.id).map((d) => ({ label: monitorName(d, displays.indexOf(d)) + "에만", type: "radio", checked: Number(cfg.monitor) === d.id, click: () => setMonitor(d.id) })),
    { label: "모든 모니터에", type: "radio", checked: cfg.monitor === "all", click: () => setMonitor("all") },
  ];
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: "꾸미기 · 설정", click: () => toMain("edit") },
    { label: "아이콘 모양 바꾸기 (아래 줄 ↔ 바탕화면)", click: () => toAll("iconmode") },
    { label: cfg.hidden ? "스킨 보이기" : "스킨 잠깐 숨기기", click: () => setHidden(!cfg.hidden) },
    { label: `띄울 모니터 (지금 ${displays.length}대)`, submenu: monitorMenu },
    { type: "separator" },
    { label: MAC ? "맥 켤 때 자동 실행" : "컴퓨터 켤 때 자동 실행", type: "checkbox", checked: !!cfg.autoStart, click: (m) => { cfg.autoStart = m.checked; saveCfg(); applyAutoStart(); } },
    { label: "처음 상태로 되돌리기", click: () => toAll("reset") },
    { label: "저작권 안내", click: () => toMain("about") },
    { type: "separator" },
    { label: "완전히 끄기", click: () => { app.isQuitting = true; app.quit(); } },
  ]));
}

app.on("second-instance", (_e, _argv, _cwd, data) => {
  if (data && data.build && data.build !== BUILD) { app.isQuitting = true; app.quit(); return; }   // 다른 버전이 켜지면 자리를 비켜 줘요
  setHidden(false);
});
app.whenReady().then(() => {
  if (MAC) { MAC.ready(); global.macResolve = MAC.resolve; }
  loadCfg();
  syncWindows(); buildTray(); applyAutoStart(); watchDesktop();
  let t = null;
  const later = () => { clearTimeout(t); t = setTimeout(syncWindows, 400); };   // 모니터를 꽂거나 빼거나 해상도를 바꾸면
  screen.on("display-metrics-changed", later);
  screen.on("display-added", later);
  screen.on("display-removed", later);
  global.__desk = { setMonitor, syncWindows, count: () => allWins().length, cfg: () => ({ ...cfg }), displays: () => screen.getAllDisplays().length };   // 점검용
});
app.on("window-all-closed", () => { if (app.isQuitting) app.quit(); });   // 모니터를 바꾸는 중에 창이 잠깐 없어도 꺼지지 않게
