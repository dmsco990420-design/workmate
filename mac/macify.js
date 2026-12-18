// 윈도우용 바탕화면 스킨 앱을 맥(macOS)용으로 바꿔요 — 빌드할 때 복사본에만 써요 (원본 윈도우 코드는 그대로)
//  node mac/macify.js <앱 폴더> [--userdata "폴더 이름"] [--appid com.x.y]
//  · 바탕화면 층: 다른 창보다 항상 아래, 진짜 바탕화면 아이콘보다는 위 (누를 수 있어요)
//  · 아래 줄 아이콘: 윈도우 프로그램 → 맥 앱 (메모 · 계산기 · Finder · 시스템 설정 · 휴지통 …)
//  · 메뉴 막대 아이콘 · 맥 켤 때 자동 실행 · ⌘C/⌘V · Dock 아이콘 없음
const fs = require("fs"), path = require("path");
const dir = path.resolve(process.argv[2]);
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
let fails = 0;
function patch(file, pairs) {
  const p = path.join(dir, file); let s = fs.readFileSync(p, "utf8");
  for (const [a, b, optional] of pairs) {
    if (!s.includes(a)) { if (!optional) { console.error(`✗ ${file}: 찾지 못함 → ${a.slice(0, 90)}`); fails++; } continue; }
    s = s.split(a).join(b);
  }
  fs.writeFileSync(p, s);
}

// ── main.js ──
const MAC_BLOCK = String.raw`
// ── 맥 (macOS) ─────────────────────────────────────────
const IS_MAC = process.platform === "darwin";
// 다른 앱 창보다 항상 아래, 진짜 바탕화면 아이콘보다는 위 (그래서 스킨을 누를 수 있어요)
// '그림만 보기'를 켜면 진짜 바탕화면 층으로 내려가요 (진짜 바탕화면 아이콘이 위에 보이고, 스킨은 누를 수 없어요)
function macPin() {
  if (!IS_MAC || !alive()) return;
  try { win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false }); } catch {}
  if (!cfg.macWallpaper) { try { win.setAlwaysOnTop(true, "normal", -1); } catch (e) { desk.error = String(e && e.message || e); } }
}
const HOME = require("os").homedir();
const SYSAPP = (n) => [path.join("/System/Applications", n + ".app"), path.join("/Applications", n + ".app")];
// 윈도우용 연결 대상 → 맥에서 여는 것 (앞에서부터 있는 것을 열어요)
function macTargets(list) {
  const out = [];
  for (const raw of list) {
    const t = String(raw || "").trim(), low = t.toLowerCase();
    if (!t) continue;
    if (/^https?:\/\//i.test(t) || t.startsWith("/") || t.startsWith("~")) { out.push(t); continue; }
    if (/^find:/i.test(t)) { out.push(t); continue; }
    if (/^%userprofile%$/i.test(t)) { out.push(HOME); continue; }
    if (/^%userprofile%[\\/]/i.test(t)) { out.push(path.join(HOME, ...t.replace(/^%userprofile%[\\/]/i, "").split(/[\\/]+/))); continue; }
    if (low === "shell:downloads") { out.push(path.join(HOME, "Downloads")); continue; }
    if (low === "shell:recyclebinfolder") { out.push(path.join(HOME, ".Trash")); continue; }
    if (low.startsWith("ms-settings:")) { out.push(...SYSAPP("System Settings"), ...SYSAPP("System Preferences")); continue; }
    if (/notepad\.exe$/.test(low)) { out.push(...SYSAPP("Notes"), ...SYSAPP("TextEdit")); continue; }
    if (/calc\.exe$/.test(low)) { out.push(...SYSAPP("Calculator")); continue; }
    if (/chrome\.exe$/.test(low)) { out.push("/Applications/Google Chrome.app"); continue; }
    if (/msedge\.exe$/.test(low)) { out.push("/Applications/Microsoft Edge.app"); continue; }
    if (/whale\.exe$/.test(low)) { out.push("/Applications/Whale.app", "/Applications/Naver Whale.app"); continue; }
    if (/kakaotalk\.exe$/.test(low)) { out.push("/Applications/KakaoTalk.app"); continue; }
    if (/firefox\.exe$/.test(low)) { out.push("/Applications/Firefox.app"); continue; }
    // 그 밖의 윈도우 전용 경로(.exe 등)는 맥에 없어서 건너뛰어요
  }
  if (list.some((t) => /chrome|msedge|whale/i.test(String(t)))) out.push("/Applications/Safari.app");   // 브라우저가 없으면 사파리
  return [...new Set(out)];
}
function findApp(re) {   // 응용 프로그램 폴더에서 이름이 맞는 앱 찾기
  const roots = ["/Applications", "/System/Applications", path.join(HOME, "Applications")];
  const walk = (d, depth) => {
    let list = []; try { list = fs.readdirSync(d, { withFileTypes: true }); } catch { return null; }
    for (const e of list) if (/\.app$/i.test(e.name) && re.test(e.name)) return path.join(d, e.name);
    if (depth > 0) for (const e of list) if (e.isDirectory() && !/\.app$/i.test(e.name)) { const r = walk(path.join(d, e.name), depth - 1); if (r) return r; }
    return null;
  };
  for (const r of roots) { const h = walk(r, 1); if (h) return h; }
  return null;
}
async function openMac(raw) {
  let t = String(raw || "").trim();
  if (!t) return { error: "비어 있음" };
  if (/^https?:\/\//i.test(t)) { await shell.openExternal(t); return { ok: true }; }
  if (/^find:/i.test(t)) { const hit = findApp(new RegExp(t.slice(5), "i")); if (!hit) return { error: "찾을 수 없음", missing: true }; t = hit; }
  if (t.startsWith("~")) t = path.join(HOME, t.slice(1));
  if (/\/\.Trash$/.test(t)) { spawn("open", [t], { detached: true, stdio: "ignore" }).unref(); return { ok: true }; }   // 휴지통은 맥이 확인을 막을 수 있어서 바로 열기
  if (/^[a-z][a-z0-9+.-]*:(?![\\/])/i.test(t)) { spawn("open", [t], { detached: true, stdio: "ignore" }).unref(); return { ok: true }; }
  if (!fs.existsSync(t)) return { error: "찾을 수 없음", missing: true };
  const err = await shell.openPath(t);
  if (err) { try { spawn("open", [t], { detached: true, stdio: "ignore" }).unref(); return { ok: true }; } catch { return { error: err }; } }
  return { ok: true };
}
`;
patch("main.js", [
  // 창 만들기 앞에 맥 코드
  ["// ── 창 ───────────────────────────────────────────────", MAC_BLOCK + "\n// ── 창 ───────────────────────────────────────────────"],
  // 창 옵션: 맥은 둥근 모서리 없이, 첫 클릭도 바로 받기, '그림만 보기'면 진짜 바탕화면 층
  ["focusable: MODE === \"noactivate\" ? false : true, skipTaskbar: true,",
   "...(IS_MAC ? { roundedCorners: false, acceptFirstMouse: true, enableLargerThanScreen: true, ...(cfg.macWallpaper ? { type: \"desktop\" } : {}) } : {}),\n    focusable: MODE === \"noactivate\" ? false : true, skipTaskbar: true,"],
  ["    pinToDesktop();\n  });", "    pinToDesktop(); macPin();\n  });"],
  ["  win.on(\"show\", pushBottom);", "  win.on(\"show\", () => { pushBottom(); macPin(); });"],
  // 자동 실행: 맥도
  ["  if (!app.isPackaged || process.platform !== \"win32\") return;",
   "  if (!app.isPackaged) return;\n  if (process.platform === \"darwin\") { try { app.setLoginItemSettings({ openAtLogin: !!cfg.autoStart }); } catch {} return; }\n  if (process.platform !== \"win32\") return;"],
  // 아이콘 실행: 맥이면 맥 앱으로
  ["async function openOne(raw) {\n", "async function openOne(raw) {\n  if (IS_MAC) return openMac(raw);\n"],
  ["  for (const t of Array.isArray(target) ? target : [target]) {", "  for (const t of IS_MAC ? macTargets(Array.isArray(target) ? target : [target]) : Array.isArray(target) ? target : [target]) {"],
  // 바탕화면에 끌어 놓기: 맥은 바로가기 대신 링크(별칭처럼 동작)
  ["      if (!p || !fs.existsSync(p) || path.dirname(p) === dest) continue;\n",
   "      if (!p || !fs.existsSync(p) || path.dirname(p) === dest) continue;\n      if (IS_MAC) { const to = path.join(dest, path.basename(p)); if (!fs.existsSync(to)) { fs.symlinkSync(p, to); n++; } continue; }\n"],
  // 프로그램 고르기: 맥은 .app
  ["filters: [{ name: \"프로그램·바로가기\", extensions: [\"exe\", \"lnk\", \"url\", \"bat\", \"cmd\"] }, { name: \"모든 파일\", extensions: [\"*\"] }] });",
   "filters: IS_MAC ? [{ name: \"앱\", extensions: [\"app\"] }, { name: \"모든 파일\", extensions: [\"*\"] }] : [{ name: \"프로그램·바로가기\", extensions: [\"exe\", \"lnk\", \"url\", \"bat\", \"cmd\"] }, { name: \"모든 파일\", extensions: [\"*\"] }] });"],
  // 메뉴 막대 아이콘 크기
  [".resize({ width: 16, height: 16 });", ".resize(process.platform === \"darwin\" ? { width: 18, height: 18 } : { width: 16, height: 16 });"],
  // 메뉴: 맥 전용 '그림만 보기'
  ["    { label: \"처음 상태로 되돌리기\", click: () => send(\"reset\") },",
   "    ...(IS_MAC ? [{ label: \"그림만 보기 (진짜 바탕화면 아이콘이 위로 · 스킨은 누르기 안 됨)\", type: \"checkbox\", checked: !!cfg.macWallpaper,\n      click: (m) => { cfg.macWallpaper = m.checked; saveCfg(); app.relaunch(); app.isQuitting = true; app.exit(0); } }] : []),\n    { label: \"처음 상태로 되돌리기\", click: () => send(\"reset\") },"],
  ["    { label: \"컴퓨터 켤 때 자동 실행\",", "    { label: IS_MAC ? \"맥 켤 때 자동 실행\" : \"컴퓨터 켤 때 자동 실행\","],
  // ⌘C · ⌘V 가 되도록 (Dock 아이콘 없는 앱이라 메뉴는 안 보여요)
  ["app.whenReady().then(() => {\n", "app.whenReady().then(() => {\n  if (IS_MAC) Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: \"appMenu\" }, { role: \"editMenu\" }]));\n"],
]);
const ud = arg("--userdata");
if (ud) {
  const p = path.join(dir, "main.js"); let s = fs.readFileSync(p, "utf8");
  const re = /app\.setPath\("userData", path\.join\(app\.getPath\("appData"\), "[^"]*"\)\);/;
  if (!re.test(s)) { console.error("✗ main.js: userData 줄을 찾지 못함"); fails++; }
  s = s.replace(re, `app.setPath("userData", path.join(app.getPath("appData"), ${JSON.stringify(ud)}));`);
  fs.writeFileSync(p, s);
}

// ── 화면 글자: 윈도우 말 → 맥 말 ──
patch("src/app.js", [
  ["꾸미기나 작업 표시줄 아이콘에서", "꾸미기나 메뉴 막대 아이콘에서", true],
  ["바탕화면 폴더 열기 (탐색기)", "바탕화면 폴더 열기 (Finder)", true],
  ["(Ctrl+A → Ctrl+C)", "(⌘A → ⌘C)", true],
]);

// ── package.json: 맥 빌드 설정 ──
{
  const p = path.join(dir, "package.json"), j = JSON.parse(fs.readFileSync(p, "utf8")), b = j.build;
  if (j.dependencies) delete j.dependencies.koffi;           // 윈도우 전용 (맥에서는 안 써요)
  if (Array.isArray(b.asarUnpack)) { b.asarUnpack = b.asarUnpack.filter((x) => !/koffi/.test(x)); if (!b.asarUnpack.length) delete b.asarUnpack; }
  if (arg("--appid")) b.appId = arg("--appid");
  b.mac = {
    target: [{ target: "dir", arch: ["universal"] }], icon: "build/icon.png", category: "public.app-category.lifestyle",
    identity: null, hardenedRuntime: false, gatekeeperAssess: false, darkModeSupport: false,
    extendInfo: {
      LSUIElement: true,   // Dock 아이콘 없이 메뉴 막대에만
      NSDesktopFolderUsageDescription: "바탕화면의 파일과 폴더를 스킨 위에 보여 주려고 해요.",
    },
  };
  j.scripts.build = "electron-builder --mac --universal --publish never";
  fs.writeFileSync(p, JSON.stringify(j, null, 2) + "\n");
}
if (fails) { console.error(`맥용으로 바꾸지 못한 곳 ${fails}군데`); process.exit(1); }
console.log("맥용으로 바꿨어요:", dir);
