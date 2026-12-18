// CI 점검 (맥): 실제 맥 앱을 띄워 스킨이 뜨는지, 창 층이 바탕화면 쪽인지, 진짜 마우스 클릭이 먹는지, 아이콘이 맥 앱으로 연결되는지
//   node e2e_mac.js <앱 폴더> <결과 폴더>
const { _electron } = require("playwright-core");
const fs = require("fs"), path = require("path");
const { execFileSync, execSync } = require("child_process");
const [dir, outDir] = process.argv.slice(2);
const sh = (cmd) => { try { return execSync(cmd, { encoding: "utf8", timeout: 60000 }); } catch (e) { return "ERR " + (e.message || e).split("\n")[0]; } };
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const log = []; const push = log.push.bind(log);
  log.push = (...a) => { push(...a); try { fs.writeFileSync(path.join(outDir, "log.txt"), log.join("\n")); } catch {} return log.length; };
  const distDir = ["mac-universal", "mac-arm64", "mac"].map((d) => path.join(dir, "dist", d)).find((d) => fs.existsSync(d));
  const appPath = path.join(distDir, fs.readdirSync(distDir).find((f) => f.endsWith(".app")));
  const exe = path.resolve(appPath, "Contents", "MacOS", fs.readdirSync(path.join(appPath, "Contents", "MacOS"))[0]);
  log.push("앱: " + appPath);
  log.push("아키텍처: " + sh(`lipo -archs "${exe}"`).trim());
  log.push("크기: " + sh(`du -sh "${appPath}" "${appPath}/Contents/Resources/app.asar.unpacked/node_modules/koffi" 2>&1 | awk '{print $1}'`).trim().replace(/\n/g, " / "));
  log.push("koffi: " + sh(`find "${appPath}" -name koffi.node -path '*darwin*' | sed 's#.*/koffi/##'`).trim().replace(/\n/g, " , "));
  log.push("서명: " + sh(`codesign -dv "${appPath}" 2>&1 | grep -i 'signature\\|Identifier' | head -3`).trim().replace(/\n/g, " | "));
  // 바탕화면에 시험용 파일 몇 개
  const D = path.join(process.env.HOME, "Desktop"); fs.mkdirSync(D, { recursive: true });
  try { fs.writeFileSync(path.join(D, "할 일.txt"), "hi"); fs.mkdirSync(path.join(D, "사진 모음"), { recursive: true }); fs.symlinkSync("/System/Applications/Calculator.app", path.join(D, "계산기")); } catch {}

  log.push("실행 파일: " + exe + " / 폴더: " + sh(`ls "${path.join(dir, "dist")}"`).trim().replace(/\n/g, " , "));
  // 먼저 그냥 켜 보기 (실패하면 이유를 남겨요)
  await new Promise((res) => {
    const { spawn } = require("child_process"); let out = "";
    let p; try { p = spawn(exe, [], { env: { ...process.env, ELECTRON_ENABLE_LOGGING: "1" } }); } catch (e) { log.push("직접 실행 오류: " + e.message); return res(); }
    p.on("error", (e) => { log.push("직접 실행 error: " + e.code + " " + e.message); });
    p.stdout.on("data", (d) => out += d); p.stderr.on("data", (d) => out += d);
    p.on("exit", (c, sg) => log.push("직접 실행 종료: " + c + " " + sg));
    setTimeout(() => { log.push("직접 실행 pid=" + p.pid + " 출력: " + out.slice(0, 1500)); try { p.kill(); } catch {} setTimeout(res, 1500); }, 7000);
  });
  const app = await _electron.launch({ executablePath: exe });
  app.process().stderr?.on("data", (d) => { const t = String(d).trim(); if (/error|exception|koffi/i.test(t)) log.push("[main] " + t.slice(0, 300)); });
  const win = await app.firstWindow();
  win.on("pageerror", (e) => log.push(`[pageerror] ${e.message}`));
  win.on("console", (m) => m.type() === "error" && log.push(`[console] ${m.text()}`));
  await win.waitForTimeout(3500);
  log.push("바탕화면 층: " + JSON.stringify(await app.evaluate(() => global.deskStatus)));
  const bounds = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getBounds());
  log.push("창 위치: " + JSON.stringify(bounds) + " / 화면: " + JSON.stringify(await app.evaluate(({ screen }) => screen.getPrimaryDisplay().workArea)));
  log.push("아이콘 연결: " + JSON.stringify(await app.evaluate(() => {
    const t = ["%USERPROFILE%", "find:chrome|whale|웨일|edge|firefox", "find:카카오톡|kakaotalk", "notepad.exe", "calc.exe", "%USERPROFILE%\\Pictures", "shell:Downloads", "ms-settings:", "shell:RecycleBinFolder"];
    return Object.fromEntries(t.map((x) => [x, global.macResolve ? global.macResolve(x) : "?"]));
  })));
  await win.screenshot({ path: path.join(outDir, "1_home.png") });
  const step = async (name, fn) => { try { await fn(); log.push(`ok ${name}`); } catch (e) { log.push(`FAIL ${name} ${e.message.split("\n")[0]}`); } await win.waitForTimeout(500); };
  await step("아이콘 11개", async () => { const n = await win.locator(".bubble").count(); if (n !== 11) throw new Error("개수 " + n); });
  await step("바탕화면 보관함", async () => {
    await win.click('.bubble[data-i="9"]', { force: true }); await win.waitForTimeout(1500);
    log.push("보관함 창: " + await win.locator("#deskpanel").count());
    log.push("바탕화면 항목: " + (await win.locator("#deskpanel .dpi").allInnerTexts()).join(" , "));
    await win.screenshot({ path: path.join(outDir, "2_deskpanel.png") }); await win.keyboard.press("Escape");
  });
  await step("계산기 방울 누르기 (launch)", async () => { const r = await win.evaluate(() => window.desk.launch("calc.exe")); log.push("계산기 → " + JSON.stringify(r)); });
  await win.waitForTimeout(2500);

  // 진짜 마우스 클릭: 다른 창(계산기 · Finder)이 떠 있는 상태에서 스킨을 눌러도 그 창들이 위에 남는지
  const swift = path.join(outDir, "..", "click.swift");
  fs.writeFileSync(swift, `import CoreGraphics\nimport Foundation\nlet a = CommandLine.arguments; let p = CGPoint(x: Double(a[1])!, y: Double(a[2])!)\nfor t in [CGEventType.mouseMoved, .leftMouseDown, .leftMouseUp] { CGEvent(mouseEventSource: nil, mouseType: t, mouseCursorPosition: p, mouseButton: .left)?.post(tap: .cghidEventTap); usleep(120000) }\n`);
  log.push("방울: " + (await win.evaluate(() => [...document.querySelectorAll(".bubble")].map((b) => b.dataset.i + ":" + (b.title || b.getAttribute("aria-label") || "")).join(" "))));
  await win.evaluate(() => { window.__md = 0; addEventListener("mousedown", () => window.__md++, true); });
  // 메모지에 진짜 키보드로 적어 보기 (메모지가 있는 스킨만)
  const keys = path.join(outDir, "..", "keys.swift");
  fs.writeFileSync(keys, `import CoreGraphics\nimport Foundation\nfor a in CommandLine.arguments.dropFirst() { let k = CGKeyCode(Int(a)!); CGEvent(keyboardEventSource: nil, virtualKey: k, keyDown: true)?.post(tap: .cghidEventTap); usleep(60000); CGEvent(keyboardEventSource: nil, virtualKey: k, keyDown: false)?.post(tap: .cghidEventTap); usleep(90000) }\n`);
  if (await win.locator(".row input").count()) {
    const ib = await win.locator(".row input").first().boundingBox();
    if (ib) {
      sh(`swift "${swift}" ${bounds.x + ib.x + ib.width / 2} ${bounds.y + ib.y + ib.height / 2}`); await win.waitForTimeout(1500);
      log.push("메모 칸 누른 뒤 앞 앱: " + sh(`osascript -e 'tell application "System Events" to get name of first application process whose frontmost is true' 2>&1`).trim() + " / 글자 칸: " + await win.evaluate(() => document.activeElement && document.activeElement.tagName) + " / 창 포커스: " + await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFocused()));
      sh(`swift "${keys}" 0 11 8`); await win.waitForTimeout(1200);       // a b c
      log.push("메모지에 적힌 글자: " + JSON.stringify(await win.locator(".row input").first().inputValue()) + " / 앞 앱: " + sh(`osascript -e 'tell application "System Events" to get name of first application process whose frontmost is true' 2>&1`).trim());
      sh(`swift "${keys}" 36`); await win.waitForTimeout(800);            // Enter
      await win.screenshot({ path: path.join(outDir, "3b_memo.png") });
    }
  }
  sh(`open "${process.env.HOME}"`); await win.waitForTimeout(2500);
  const bb = await win.locator('.bubble[data-i="9"]').boundingBox();
  if (bb) {
    const x = bounds.x + bb.x + bb.width / 2, y = bounds.y + bb.y + bb.height / 2;
    log.push("진짜 클릭 위치: " + Math.round(x) + "," + Math.round(y) + " / 앞 앱: " + sh(`osascript -e 'tell application "System Events" to get name of first application process whose frontmost is true' 2>&1`).trim());
    for (let k = 1; k <= 2; k++) {
      log.push("클릭" + k + ": " + sh(`swift "${swift}" ${x} ${y} 2>&1 | tail -2`).trim());
      await win.waitForTimeout(1800);
      log.push(`진짜 클릭 ${k}번 뒤: 눌림 ${await win.evaluate(() => window.__md)}번, 보관함 ${await win.locator("#deskpanel").count()}, 앞 앱 ${sh(`osascript -e 'tell application "System Events" to get name of first application process whose frontmost is true' 2>&1`).trim()}`);
      if (await win.locator("#deskpanel").count()) break;
    }
  }
  log.push("화면 캡처: " + sh(`screencapture -x "${path.join(outDir, "3_screen.png")}" 2>&1`).trim());
  log.push("앞에 있는 앱: " + sh(`osascript -e 'tell application "System Events" to get name of first application process whose frontmost is true' 2>&1`).trim());
  log.push("창 순서(위→아래): " + sh(`osascript -l JavaScript -e 'ObjC.import("CoreGraphics"); const l = ObjC.deepUnwrap(ObjC.castRefToObject($.CGWindowListCopyWindowInfo(1, 0))); l.filter(w=>w.kCGWindowLayer<=0).slice(0,12).map(w=>w.kCGWindowOwnerName+"("+w.kCGWindowLayer+")").join(" > ")' 2>&1`).trim());
  await win.keyboard.press("Escape").catch(() => {});
  // 사진 고르기 창이 다른 창 위로 뜨는지
  await win.evaluate(() => { window.desk.pickImage(); });
  await win.waitForTimeout(2500);
  log.push("사진 고르기 창 뜬 뒤 창 순서: " + sh(`osascript -l JavaScript -e 'ObjC.import("CoreGraphics"); const l = ObjC.deepUnwrap(ObjC.castRefToObject($.CGWindowListCopyWindowInfo(1, 0))); l.filter(w=>w.kCGWindowLayer<=0).slice(0,6).map(w=>w.kCGWindowOwnerName+"("+w.kCGWindowLayer+")").join(" > ")' 2>&1`).trim());
  sh(`screencapture -x "${path.join(outDir, "3c_dialog.png")}"`);
  sh(`swift "${path.join(outDir, "..", "keys.swift")}" 53`); await win.waitForTimeout(1000);   // Esc로 닫기

  await step("꾸미기 열기", () => win.click("#btnMore", { force: true }));
  await win.waitForTimeout(800);
  await win.screenshot({ path: path.join(outDir, "4_edit.png") });
  await step("완료", () => win.click("#btnDone", { force: true }));
  await step("밤 하늘", () => win.evaluate(() => window.__setHour && window.__setHour(21)));
  await win.waitForTimeout(2500);
  await win.screenshot({ path: path.join(outDir, "5_night.png") });
  fs.writeFileSync(path.join(outDir, "log.txt"), log.join("\n"));
  await app.evaluate(({ app }) => { app.isQuitting = true; app.quit(); }).catch(() => {});
})().catch((e) => fs.appendFileSync(path.join(outDir, "log.txt"), "\nFATAL " + e.stack));
