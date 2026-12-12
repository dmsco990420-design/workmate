// 진짜 마우스·키보드 입력으로 점검 (창 방식 3가지 비교)
const { _electron } = require("playwright-core");
const fs = require("fs"), path = require("path"), cp = require("child_process");
const OUT = "out/test";
fs.mkdirSync(OUT, { recursive: true });
const log = [];
const L = (s) => { log.push(s); console.log(s); };
const ps = (...a) => { try { return cp.execFileSync("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "os.ps1", ...a.map(String)], { encoding: "utf8", timeout: 30000 }).trim(); } catch (e) { return "ERR " + e.message.split("\n")[0]; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const bin = path.join("dist/win-unpacked", fs.readdirSync("dist/win-unpacked").find((f) => f.endsWith(".exe")));
  for (const mode of ["noactivate", "focus_owner", "focus"]) {
    L(`\n===== 창 방식: ${mode} =====`);
    const app = await _electron.launch({ executablePath: bin, env: { ...process.env, DESK_MODE: mode } });
    const win = await app.firstWindow();
    win.on("pageerror", (e) => L(`[pageerror] ${e.message}`));
    await win.waitForTimeout(3500);
    const info = await app.evaluate(({ BrowserWindow, screen }) => ({ b: BrowserWindow.getAllWindows()[0].getBounds(), sf: screen.getPrimaryDisplay().scaleFactor, st: global.deskStatus }));
    L("창: " + JSON.stringify(info));
    const at = async (sel, fy = 0.5) => { const r = await win.locator(sel).first().boundingBox(); return [Math.round((info.b.x + r.x + r.width / 2) * info.sf), Math.round((info.b.y + r.y + r.height * fy) * info.sf)]; };
    const state = () => win.evaluate(() => ({ edit: document.body.classList.contains("edit"), menu: document.getElementById("menu").classList.contains("on"), pop: document.getElementById("pop").classList.contains("on"), active: document.activeElement && (document.activeElement.id || document.activeElement.tagName), popVal: document.getElementById("popInput").value, hasFocus: document.hasFocus() }));
    ps("shot", 0, 0, "", path.resolve(OUT, `${mode}_0_start.png`));
    // 1) 꾸미기 방울 왼쪽 클릭
    let [x, y] = await at("#btnMore");
    ps("click", x, y); await sleep(900);
    L("꾸미기 클릭 → " + JSON.stringify(await state()) + " | 앞 창: " + ps("fg"));
    ps("shot", 0, 0, "", path.resolve(OUT, `${mode}_1_more.png`));
    if ((await state()).edit) { [x, y] = await at("#btnDone"); ps("click", x, y); await sleep(700); L("완료 클릭 → edit=" + (await state()).edit); }
    else await win.evaluate(() => {});
    // 2) 첫 방울 오른쪽 클릭 → 메뉴
    [x, y] = await at(".bubble");
    ps("rclick", x, y); await sleep(700);
    L("오른쪽 클릭 → " + JSON.stringify(await state()));
    // 3) 이름 바꾸기
    if ((await state()).menu) {
      [x, y] = await at("#menu div:nth-child(3)");
      ps("click", x, y); await sleep(900);
      L("이름 바꾸기 클릭 → " + JSON.stringify(await state()) + " | 앞 창: " + ps("fg"));
      ps("keys", 0, 0, "abc"); await sleep(600);
      L("abc 입력 → " + JSON.stringify(await state()));
      ps("shot", 0, 0, "", path.resolve(OUT, `${mode}_2_rename.png`));
      ps("keys", 0, 0, "{ESC}"); await sleep(500);
    }
    // 4) 프로그램 연결하기
    [x, y] = await at(".bubble");
    ps("rclick", x, y); await sleep(700);
    if ((await state()).menu) {
      [x, y] = await at("#menu div:nth-child(1)");
      ps("click", x, y); await sleep(2200);
      L("프로그램 연결하기 클릭 → 대화창: " + ps("find", 0, 0, "비눗방울에 연결할 프로그램") + " | 앞 창: " + ps("fg"));
      ps("shot", 0, 0, "", path.resolve(OUT, `${mode}_3_pick.png`));
      ps("keys", 0, 0, "{ESC}"); await sleep(900);
      L("ESC 뒤 앞 창: " + ps("fg"));
    } else L("메뉴가 안 열려서 프로그램 연결하기 못 해봄");
    // 5) 메모장 방울 왼쪽 클릭 → 메모장 열리나
    cp.execSync("taskkill /IM notepad.exe /F 2>nul || ver>nul");
    [x, y] = await at(".bubble >> nth=3");
    ps("click", x, y); await sleep(2500);
    const np = cp.execSync('tasklist /FI "IMAGENAME eq notepad.exe"', { encoding: "utf8" }).includes("notepad.exe");
    L("메모장 방울 클릭 → 메모장 실행: " + np);
    ps("shot", 0, 0, "", path.resolve(OUT, `${mode}_4_notepad.png`));
    cp.execSync("taskkill /IM notepad.exe /F 2>nul || ver>nul");
    await app.evaluate(({ app }) => { app.isQuitting = true; app.quit(); }).catch(() => {});
    await sleep(2000);
  }
  fs.writeFileSync(path.join(OUT, "os_log.txt"), log.join("\n"));
})().catch((e) => { log.push("FATAL " + e.stack); fs.writeFileSync(path.join(OUT, "os_log.txt"), log.join("\n")); });
