// 윈도우판 바탕화면 앱 폴더를 맥 빌드용으로 고쳐요 (CI에서 복사본에만 실행 — 윈도우 원본은 그대로)
//   node mac/patch.js <앱 폴더> <이름(짱구 · 먼작귀 · 헬로키티)> <appId>
const fs = require("fs"), path = require("path");
const [dir, product, appId, ascii] = process.argv.slice(2);   // ascii: 맥 앱 실행 파일 이름 (한글 이름이면 맥에서 켜지자마자 꺼져요)
if (!dir) throw new Error("앱 폴더를 알려 주세요");
const P = (f) => path.join(dir, f);

function rep(file, pairs, strict = true) {
  let s = fs.readFileSync(P(file), "utf8");
  for (const [a, b] of pairs) {
    if (!s.includes(a)) { if (strict) throw new Error(`${file}: 못 찾음 → ${a.slice(0, 80)}`); continue; }
    s = s.split(a).join(b);
  }
  fs.writeFileSync(P(file), s);
}

// ── main.js ── (처음부터 맥을 알고 있는 main.js — 동물의 숲 바닷가 · 사무소 — 는 그대로 둬요)
const nativeMac = fs.readFileSync(P("main.js"), "utf8").includes('require("./mac.js")');
if (!nativeMac) rep("main.js", [
  ['const { spawn } = require("child_process");',
   'const { spawn } = require("child_process");\nconst MAC = process.platform === "darwin" ? require("./mac.js") : null;   // 맥북용'],
  ["function pinToDesktop() {\n  if (!alive() || !loadWin32()) return;",
   "function pinToDesktop() {\n  if (MAC) { if (alive()) MAC.pin(win, desk); return; }\n  if (!alive() || !loadWin32()) return;"],
  ["function pushBottom() {\n  if (!alive() || !W32) return;",
   "function pushBottom() {\n  if (MAC) { if (alive()) MAC.pin(win, desk); return; }\n  if (!alive() || !W32) return;"],
  ['if (!app.isPackaged || process.platform !== "win32") return;',
   'if (MAC) { if (app.isPackaged) try { app.setLoginItemSettings({ openAtLogin: !!cfg.autoStart }); } catch {} return; }\n  if (!app.isPackaged || process.platform !== "win32") return;'],
  ["hasShadow: false,", "hasShadow: false, roundedCorners: false, acceptFirstMouse: true,"],   // 맥: 다른 앱을 쓰다가 스킨을 눌러도 한 번에 눌리게
  ["async function openOne(raw) {", "async function openOne(raw) {\n  if (MAC) return MAC.open(raw);"],
  ['const name = (ext === ".lnk" || ext === ".url") ? path.basename(n, ext) : n;',
   'const name = (ext === ".lnk" || ext === ".url" || (MAC && ext === ".app")) ? path.basename(n, ext) : n;'],
  ["let tIsDir = isDir; if (target) { try { tIsDir = fs.statSync(target).isDirectory(); } catch {} }",
   "let tIsDir = isDir; if (target) { try { tIsDir = fs.statSync(target).isDirectory(); } catch {} }\n      if (MAC) ({ target, isDir: tIsDir } = MAC.entry(full, ext, target, tIsDir));"],
  ['      if (ext === ".lnk" || ext === ".url") fs.copyFileSync(p, path.join(dest, path.basename(p)));',
   '      if (MAC) { const to = path.join(dest, path.basename(p)); if (fs.existsSync(to)) continue; fs.symlinkSync(p, to); }\n      else if (ext === ".lnk" || ext === ".url") fs.copyFileSync(p, path.join(dest, path.basename(p)));'],
  ["let isDir = false; try { isDir = fs.statSync(p).isDirectory(); } catch {}",
   "let isDir = false; try { isDir = fs.statSync(p).isDirectory(); } catch {}\n  if (MAC && /\\.app$/i.test(p)) isDir = false;"],
  ['{ title: "비눗방울에 연결할 프로그램", properties: ["openFile"],',
   '{ title: "비눗방울에 연결할 프로그램", properties: ["openFile"], defaultPath: MAC ? "/Applications" : undefined,'],
  ['extensions: ["exe", "lnk", "url", "bat", "cmd"]', 'extensions: MAC ? ["app"] : ["exe", "lnk", "url", "bat", "cmd"]'],
  ["if (on) { nf(true); win.focus(); }", "if (on) { nf(true); if (MAC) app.focus({ steal: true }); win.focus(); }"],   // 맥: 메모 적을 때 키보드가 이 앱으로 오게
  // 맥: 파일 고르는 창은 스킨(맨 아래 층)에 붙이지 않고 따로 띄워요 (안 그러면 다른 창 뒤에 숨어요)
  ["dialog.showOpenDialog(win, ", "(MAC ? (app.focus({ steal: true }), dialog.showOpenDialog) : (o) => dialog.showOpenDialog(win, o))("],
  ["app.whenReady().then(() => {", "app.whenReady().then(() => {\n  if (MAC) { MAC.ready(); global.macResolve = MAC.resolve; }"],
]);
rep("main.js", [["작업 표시줄", "메뉴 막대"]], false);

// ── 화면 글자 (맥에 맞게) ──
rep("src/app.js", [
  ["작업 표시줄 아이콘", "메뉴 막대 아이콘"],
  ["(탐색기)", "(Finder)"],
  ["Ctrl+A → Ctrl+C", "⌘A → ⌘C"],
  ["윈도우 앱", "맥 앱"],
  ["윈도우 바탕화면", "맥 바탕화면"],
], false);

// ── 맥 빌드 설정 ──
fs.copyFileSync(path.join(__dirname, "mac.js"), P("mac.js"));
fs.copyFileSync(path.join(__dirname, "..", "build", "adhoc-sign.js"), P("build/adhoc-sign.js"));
const j = JSON.parse(fs.readFileSync(P("package.json"), "utf8"));
const b = j.build;
if (product) { j.productName = product; b.productName = product; }
if (appId) b.appId = appId;
b.files = [...new Set([...(b.files || []), "mac.js"])];
b.afterPack = "build/adhoc-sign.js";
b.mac = {
  target: "dir", icon: "build/icon.png", category: "public.app-category.lifestyle",
  identity: null, hardenedRuntime: false, gatekeeperAssess: false,
  artifactName: (ascii || "${productName}") + "-${version}-mac.${ext}",
  x64ArchFiles: "**/node_modules/koffi/**",
  extendInfo: {
    LSUIElement: true,
    CFBundleDisplayName: b.productName, LSHasLocalizedDisplayName: true,
    NSDesktopFolderUsageDescription: "바탕화면에 있는 파일 · 폴더를 스킨 위에 보여 주려고 바탕화면 폴더를 읽어요.",
    NSDownloadsFolderUsageDescription: "다운로드 방울을 누르면 다운로드 폴더를 열어요.",
    NSDocumentsFolderUsageDescription: "연결한 폴더를 열 때 필요해요.",
  },
};
b.dmg = { title: b.productName };
b.npmRebuild = false;   // koffi는 맥(인텔 · 애플 실리콘)용이 이미 들어 있어요
delete b.artifactName;
j.scripts["build:mac"] = "electron-builder --mac dir --universal --publish never" + (ascii ? ` -c.productName=${ascii}` : "");   // dmg는 앱 폴더 이름을 한글로 바꾼 뒤 따로 묶어요
fs.writeFileSync(P("package.json"), JSON.stringify(j, null, 2));
console.log("맥용으로 고침:", b.productName, j.version, b.appId);
