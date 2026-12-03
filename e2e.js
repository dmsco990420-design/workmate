// CI 점검: 실제 윈도우 앱을 띄워 오류·클릭 확인
const { _electron } = require("playwright-core");
const fs = require("fs"), path = require("path");
(async () => {
  let bin;
  if (process.platform === "darwin") {
    const dir = fs.readdirSync("dist").find((d) => d.startsWith("mac"));
    const appDir = fs.readdirSync(path.join("dist", dir)).find((f) => f.endsWith(".app"));
    bin = path.join("dist", dir, appDir, "Contents", "MacOS", appDir.replace(/\.app$/, ""));
  } else bin = path.join("dist/win-unpacked", fs.readdirSync("dist/win-unpacked").find(f => f.endsWith(".exe")));
  const app = await _electron.launch({ executablePath: bin });
  const log = [], mainErr = [];
  app.process().stderr?.on("data", (d) => { const t = String(d); if (/Error|Exception/.test(t)) mainErr.push(t.trim().slice(0, 200)); });
  const win = await app.firstWindow();
  win.on("console", m => log.push(`[${m.type()}] ${m.text()}`));
  win.on("pageerror", e => log.push(`[pageerror] ${e.message}`));
  await win.waitForTimeout(2500);
  fs.mkdirSync("out/test", { recursive: true });
  await win.screenshot({ path: "out/test/1_start.png" });
  const steps = ["#hDone", "#btnClose", "#edgeTab", "#btnSettings", "#btnHome", "#btnColors", "#btnHome", "#btnHelp", "#btnHome", "#btnDark", "#btnFold", "#btnFold"];
  for (const [i, sel] of steps.entries()) {
    try { if (await win.isVisible(sel)) await win.click(sel, { timeout: 3000 }); log.push(`click ${sel} ok`); }
    catch (e) { log.push(`click ${sel} FAIL ${e.message.split("\n")[0]}`); }
    await win.waitForTimeout(400);
    await win.screenshot({ path: `out/test/${i + 2}_${sel.slice(1)}.png` });
  }
  log.push("settings open after click: " + await win.evaluate(() => { document.querySelector("#btnSettings").click(); return !document.querySelector("#settings").hidden; }));
  log.push("earned text: " + await win.evaluate(() => document.querySelector("#earned")?.textContent));
  log.push("autostart pills: " + await win.evaluate(() => document.querySelector("#sAuto").textContent));
  log.push("api: " + await win.evaluate(() => typeof window.api));
  // Alt+F4처럼 창 닫기를 해도 꺼지지 않고 탭으로 들어가는지
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  await win.waitForTimeout(500);
  log.push("after close -> body: " + await win.evaluate(() => document.body.className));
  log.push("main errors: " + mainErr.join(" | "));
  fs.writeFileSync("out/test/log.txt", log.join("\n"));
  await app.evaluate(({ app }) => { app.isQuitting = true; app.quit(); }).catch(() => {});
})().catch(e => { fs.mkdirSync("out/test", { recursive: true }); fs.writeFileSync("out/test/log.txt", "FATAL " + e.stack); });
