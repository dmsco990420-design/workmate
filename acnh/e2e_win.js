// CI 점검 (윈도우): 빌드한 앱을 실제로 띄워서 장면이 그려지는지, 모니터 고르기가 되는지, 밤 화면까지 찍어 봐요
//   node e2e_win.js <앱 폴더> <결과 폴더>
const { _electron } = require("playwright-core");
const fs = require("fs"), path = require("path");
const [dir, outDir] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const log = []; const put = (s) => { log.push(s); fs.writeFileSync(path.join(outDir, "log.txt"), log.join("\n")); };
  const un = path.join(dir, "dist", "win-unpacked");
  const exe = path.join(un, fs.readdirSync(un).find((f) => f.endsWith(".exe") && !/uninstall/i.test(f)));
  put("실행 파일: " + exe);
  const app = await _electron.launch({ executablePath: exe });
  const win = await app.firstWindow();
  win.on("pageerror", (e) => put("[pageerror] " + e.message));
  win.on("console", (m) => m.type() === "error" && put("[console] " + m.text()));
  await win.waitForTimeout(6000);
  put("창 수: " + await app.evaluate(() => global.__desk.count()) + " / 모니터 수: " + await app.evaluate(() => global.__desk.displays()));
  put("바탕화면 층: " + JSON.stringify(await app.evaluate(() => global.deskStatus)));
  put("장면: " + JSON.stringify(await win.evaluate(() => {
    const c = document.getElementById("scenecv");
    return { canvas: !!c, size: c ? [c.width, c.height] : null, beach: !!window.__beach, office: !!window.__office, bubbles: document.querySelectorAll(".bubble").length };
  })));
  await win.keyboard.press("Escape").catch(() => {});
  await win.evaluate(() => document.querySelectorAll(".about, #about, .modal").forEach((e) => e.remove())).catch(() => {});
  await win.screenshot({ path: path.join(outDir, "1_now.png") });
  for (const h of [13, 18.1, 22.5, 5.7]) {
    await win.evaluate((v) => window.__setHour(v), h); await win.waitForTimeout(1500);
    await win.screenshot({ path: path.join(outDir, `2_hour_${h}.png`) });
  }
  // 모니터 고르기: 모든 모니터 → 주 모니터
  await app.evaluate(() => global.__desk.setMonitor("all")); await win.waitForTimeout(1500);
  put("모든 모니터: 창 " + await app.evaluate(() => global.__desk.count()) + " / 설정 " + JSON.stringify(await app.evaluate(() => global.__desk.cfg())));
  await app.evaluate(() => global.__desk.setMonitor("main")); await win.waitForTimeout(1500);
  put("주 모니터: 창 " + await app.evaluate(() => global.__desk.count()));
  put("ok 끝");
  await app.evaluate(({ app }) => { app.isQuitting = true; app.quit(); }).catch(() => {});
})().catch((e) => fs.appendFileSync(path.join(outDir, "log.txt"), "\nFATAL " + e.stack));
