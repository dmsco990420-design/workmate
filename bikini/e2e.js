// CI 점검: 실제 윈도우 앱을 띄워 스킨이 오류 없이 뜨고 꾸미기가 되는지 확인
const { _electron } = require("playwright-core");
const fs = require("fs"), path = require("path");
(async () => {
  fs.mkdirSync("out/test", { recursive: true });
  const bin = path.join("dist/win-unpacked", fs.readdirSync("dist/win-unpacked").find((f) => f.endsWith(".exe")));
  const app = await _electron.launch({ executablePath: bin });
  const log = [];
  const win = await app.firstWindow();
  win.on("pageerror", (e) => log.push(`[pageerror] ${e.message}`));
  win.on("console", (m) => m.type() === "error" && log.push(`[console] ${m.text()}`));
  await win.waitForTimeout(3000);
  log.push("바탕화면 층: " + JSON.stringify(await app.evaluate(() => global.deskStatus)));
  log.push("창 크기: " + JSON.stringify(await win.evaluate(() => [innerWidth, innerHeight])));
  await win.screenshot({ path: "out/test/1_home.png" });
  const step = async (name, fn) => { try { await fn(); log.push(`ok ${name}`); } catch (e) { log.push(`FAIL ${name} ${e.message.split("\n")[0]}`); } await win.waitForTimeout(500); };
  await step("시계 표시", async () => { if (!(await win.locator("#clock svg").count())) throw new Error("시계 없음"); });
  await step("아이콘 11개", async () => { const n = await win.locator(".bubble").count(); if (n !== 11) throw new Error("개수 " + n); });
  await step("바탕화면 보관함 열기", async () => { await win.click('.bubble[data-i="9"]', { force: true }); await win.waitForTimeout(1200); const n = await win.locator("#deskpanel .dpi, #deskpanel .empty").count(); if (!n) throw new Error("안 열림"); log.push("바탕화면 항목 " + await win.locator("#deskpanel .dpi").count() + "개"); await win.screenshot({ path: "out/test/1b_deskpanel.png" }); await win.keyboard.press("Escape"); });
  await step("꾸미기 열기", () => win.click("#btnMore", { force: true }));
  await step("겨울 고르기", async () => { await win.click('.vcard[data-v="winter"]'); await win.waitForTimeout(400); const src = await win.evaluate(() => document.getElementById("bg").src); if (!src.includes("winter")) throw new Error(src); });
  await win.screenshot({ path: "out/test/2_edit.png" });
  await step("완료", () => win.click("#btnDone"));
  await step("밤 하늘", () => win.evaluate(() => window.__setHour(21)));
  await win.waitForTimeout(2500);
  await win.screenshot({ path: "out/test/3_night.png" });
  fs.writeFileSync("out/test/log.txt", log.join("\n"));
  await app.evaluate(({ app }) => { app.isQuitting = true; app.quit(); }).catch(() => {});
})().catch((e) => fs.writeFileSync("out/test/log.txt", "FATAL " + e.stack));
