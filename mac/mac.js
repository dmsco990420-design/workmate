// 맥북용 — 바탕화면 스킨을 맥에서 쓰게 해 주는 부분 (윈도우판 main.js에 빌드할 때 끼워 넣어요)
//  · 창을 '바탕화면 아이콘 바로 위 · 모든 창 아래' 층에 고정 (눌러도 다른 창 위로 안 올라와요)
//  · 모든 데스크탑(Spaces)에 보이고, Mission Control · 바탕화면 보기에도 그대로
//  · 윈도우용 아이콘 연결(chrome.exe, notepad.exe, ms-settings: …)을 맥 앱으로 바꿔서 열기
const { app, shell } = require("electron");
const path = require("path"), fs = require("fs"), os = require("os");
const { spawn } = require("child_process");

const H = os.homedir();
const exists = (p) => { try { return fs.existsSync(p); } catch { return false; } };

// ── 창 층 (objc 런타임을 koffi로 직접 불러요) ──
let O = null;
function objc() {
  if (O) return O;
  const koffi = require("koffi");
  const lib = koffi.load("/usr/lib/libobjc.A.dylib");
  const cg = koffi.load("/System/Library/Frameworks/CoreGraphics.framework/CoreGraphics");
  O = {
    sel: lib.func("sel_registerName", "intptr", ["str"]),
    getP: lib.func("objc_msgSend", "intptr", ["intptr", "intptr"]),
    getL: lib.func("objc_msgSend", "int64", ["intptr", "intptr"]),
    setL: lib.func("objc_msgSend", "void", ["intptr", "intptr", "int64"]),
    setB: lib.func("objc_msgSend", "void", ["intptr", "intptr", "bool"]),
    levelFor: cg.func("CGWindowLevelForKey", "int32", ["int32"]),
  };
  return O;
}
// 바탕화면 아이콘 층(kCGDesktopIconWindowLevelKey = 18) + 1 → 바탕화면 아이콘은 가리고, 다른 창들은 늘 위로
function deskLevel() {
  try { return objc().levelFor(18) + 1; } catch { return -2147483603 + 1; }
}
// 모든 데스크탑에 · 제자리 고정(Mission Control에서도) · ⌘` 창 넘기기에서 빠짐 · 전체 화면 안 됨
const BEHAVIOR = 1 /* canJoinAllSpaces */ | 16 /* stationary */ | 64 /* ignoresCycle */ | 512 /* fullScreenNone */;
function pin(win, desk) {
  try {
    const o = objc();
    const buf = win.getNativeWindowHandle();                     // NSView*
    const view = Number(buf.readBigUInt64LE(0));
    const nswin = o.getP(view, o.sel("window"));
    if (!nswin) throw new Error("NSWindow 없음");
    const lv = deskLevel();
    o.setL(nswin, o.sel("setLevel:"), lv);
    o.setL(nswin, o.sel("setCollectionBehavior:"), BEHAVIOR);
    o.setB(nswin, o.sel("setCanHide:"), false);                // 다른 앱에서 '기타 가리기'를 눌러도 안 사라지게
    if (desk) { desk.koffi = true; desk.bottom = true; desk.mode = "mac"; desk.level = Number(o.getL(nswin, o.sel("level"))); desk.want = lv; desk.behavior = Number(o.getL(nswin, o.sel("collectionBehavior"))); }
  } catch (e) {
    if (desk) desk.error = String(e && e.message || e);
    try { win.setVisibleOnAllWorkspaces(true); } catch {}
  }
}

// ── 아이콘 연결: 윈도우 주소 → 맥 앱·폴더 ──
const APPDIRS = ["/Applications", "/System/Applications", "/System/Applications/Utilities", "/Applications/Utilities", path.join(H, "Applications")];
const appIn = (...names) => names.flatMap((n) => APPDIRS.map((d) => path.join(d, n + ".app")));
function findApp(re) {
  for (const d of APPDIRS) {
    let list = []; try { list = fs.readdirSync(d); } catch { continue; }
    for (const n of list) if (/\.app$/i.test(n) && re.test(n.slice(0, -4))) return path.join(d, n);
  }
  return null;
}
const winPath = (s) => s.replace(/\\/g, "/");
function candidates(raw) {
  const s = String(raw || "").trim(), lo = s.toLowerCase();
  if (!s) return [];
  if (/^https?:\/\//i.test(s)) return [s];
  if (lo === "%userprofile%" || lo === "%homepath%") return [H];
  let m = s.match(/^%userprofile%[\\/](.+)$/i);
  if (m) {
    const sub = winPath(m[1]);
    const alias = { pictures: "Pictures", downloads: "Downloads", documents: "Documents", desktop: "Desktop", music: "Music", videos: "Movies" };
    return [path.join(H, alias[sub.toLowerCase()] || sub)];
  }
  if (lo === "shell:downloads") return [path.join(H, "Downloads")];
  if (lo === "shell:recyclebinfolder") return ["trash:"];
  if (lo === "shell:mypictures") return [path.join(H, "Pictures")];
  if (lo.startsWith("ms-settings")) return [...appIn("System Settings", "System Preferences"), "x-apple.systempreferences:"];
  if (/(^|[\\/])notepad\.exe$/i.test(s)) return appIn("Notes", "TextEdit");
  if (/(^|[\\/])calc\.exe$/i.test(s)) return appIn("Calculator");
  if (/chrome\.exe$/i.test(s)) return appIn("Google Chrome");
  if (/msedge\.exe$/i.test(s)) return appIn("Microsoft Edge");
  if (/whale\.exe$/i.test(s)) return [...appIn("Whale", "Naver Whale")];
  if (/kakaotalk\.exe$/i.test(s)) return appIn("KakaoTalk", "카카오톡");
  if (/^find:/i.test(s)) {
    const re = new RegExp(s.slice(5), "i"); const hit = findApp(re);
    const out = hit ? [hit] : [];
    if (re.test("chrome")) out.push(...appIn("Safari"));   // 인터넷: 브라우저가 없으면 사파리
    return out;
  }
  if (/\.(exe|lnk|bat|cmd|msc|cpl)$/i.test(s)) {               // 다른 윈도우 프로그램 → 같은 이름의 맥 앱이 있으면
    const base = path.basename(winPath(s)).replace(/\.[^.]+$/, "");
    const hit = findApp(new RegExp("^" + base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$", "i"));
    return hit ? [hit] : [];
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(s) && !s.startsWith("/")) return [s];   // 다른 주소(mailto: 등)
  return [s.replace(/^~(?=\/|$)/, H)];
}
async function open(raw) {
  for (const c of candidates(raw)) {
    if (c === "trash:") { spawn("open", [path.join(H, ".Trash")], { detached: true, stdio: "ignore" }).unref(); return { ok: true }; }
    if (/^[a-z][a-z0-9+.-]*:/i.test(c) && !c.startsWith("/")) { try { await shell.openExternal(c); return { ok: true }; } catch { continue; } }
    if (!exists(c)) continue;
    const err = await shell.openPath(c);
    if (!err) return { ok: true };
  }
  return { error: "찾을 수 없음", missing: true };
}
function resolve(raw) {      // 점검용: 이 맥에서 실제로 열릴 것
  for (const c of candidates(raw)) if (c === "trash:" || (/^[a-z][a-z0-9+.-]*:/i.test(c) && !c.startsWith("/")) || exists(c)) return c;
  return null;
}

// ── 바탕화면 항목: .app 묶음은 폴더가 아니라 앱으로, 바로가기(심볼릭 링크)는 원래 것으로 ──
function entry(full, ext, target, isDir) {
  let t = target, d = isDir;
  try { if (fs.lstatSync(full).isSymbolicLink()) { t = fs.realpathSync(full); d = fs.statSync(t).isDirectory(); } } catch {}
  if (ext === ".app" || /\.app$/i.test(t || "")) d = false;
  return { target: t, isDir: d };
}

function ready() {
  try { if (app.dock) app.dock.hide(); } catch {}
  app.on("before-quit", () => { app.isQuitting = true; });    // 맥을 끄거나 로그아웃할 때 막지 않게
}

module.exports = { pin, open, resolve, entry, ready, candidates };
