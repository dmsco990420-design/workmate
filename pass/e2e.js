// CI 점검: 실제 윈도우 앱을 띄워 취준생·공시생 모드가 오류 없이 동작하는지 확인
const { _electron } = require("playwright-core");
const fs = require("fs"), path = require("path");
(async () => {
  fs.mkdirSync("out/test", { recursive: true });
  let bin;
  if (process.platform === "darwin") {
    const dir = fs.readdirSync("dist").find((d) => d.startsWith("mac"));
    const appDir = fs.readdirSync(path.join("dist", dir)).find((f) => f.endsWith(".app"));
    bin = path.join("dist", dir, appDir, "Contents", "MacOS", appDir.replace(/\.app$/, ""));
  } else bin = path.join("dist/win-unpacked", fs.readdirSync("dist/win-unpacked").find((f) => f.endsWith(".exe")));
  if (process.platform === "darwin") {   // 실행 안 될 때 이유 남기기
    const cp = require("child_process"), out = [];
    const run = (label, cmd, args, env) => { const r = cp.spawnSync(cmd, args, { timeout: 8000, killSignal: "SIGKILL", encoding: "utf8", env: Object.assign({}, process.env, env || {}) });
      out.push(`## ${label}\nstatus=${r.status} signal=${r.signal}\n${(r.stdout || "").slice(-1500)}\n${(r.stderr || "").slice(-3000)}\n${r.error || ""}`); };
    run("verify", "codesign", ["--verify", "--deep", "--strict", "--verbose=2", bin.split("/Contents/")[0]]);
    run("packaged", bin, ["--enable-logging"], { ELECTRON_ENABLE_LOGGING: "1" });
    run("dev electron", "node_modules/.bin/electron", [".", "--enable-logging"], { ELECTRON_ENABLE_LOGGING: "1" });
    fs.writeFileSync("out/test/spawn.txt", out.join("\n\n"));
  }
  const app = await _electron.launch({ executablePath: bin });
  const log = [];
  const win = await app.firstWindow();
  win.on("pageerror", (e) => log.push(`[pageerror] ${e.message}`));
  win.on("console", (m) => m.type() === "error" && log.push(`[console] ${m.text()}`));
  await win.waitForTimeout(2500);
  await win.screenshot({ path: "out/test/1_pick.png" });
  const step = async (name, fn) => { try { await fn(); log.push(`ok ${name}`); } catch (e) { log.push(`FAIL ${name} ${e.message.split("\n")[0]}`); } await win.waitForTimeout(400); };
  await step("취준생 고르기", () => win.click('.pickBtn[data-mode="job"]'));
  await step("사용법 닫기", () => win.click("#hDone"));
  await step("지원 추가", async () => { await win.fill("#apCo", "한빛전자"); await win.fill("#apRole", "마케팅"); await win.fill("#apDate", "2030-01-10"); await win.click("#appForm button"); await win.click(".dlist.apps .stg"); });
  await step("공부 시작", () => win.click("#runBtn"));
  await win.screenshot({ path: "out/test/2_job.png" });
  await step("공시생으로", async () => { await win.click("#btnSettings"); await win.click('#sMode button:has-text("공시생")'); await win.click("#sSave"); });
  await step("시험 일정", async () => { await win.fill("#dlName", "필기시험"); await win.fill("#dlDate", "2030-04-03"); await win.click("#dlForm button"); });
  await step("과목", async () => { await win.click('#tabs button[data-tab="subj"]'); await win.fill("#subjName", "국어"); await win.click("#subjForm button"); await win.click("#subjList .sn"); });
  await win.screenshot({ path: "out/test/3_exam.png" });
  await step("화면 끝 넣기", () => win.click("#btnClose"));
  await win.waitForTimeout(500);
  log.push("body: " + await win.evaluate(() => document.body.className + " / " + document.body.dataset.mode));
  fs.writeFileSync("out/test/log.txt", log.join("\n"));
  await app.evaluate(({ app }) => { app.isQuitting = true; app.quit(); }).catch(() => {});
})().catch((e) => fs.writeFileSync("out/test/log.txt", "FATAL " + e.stack));
