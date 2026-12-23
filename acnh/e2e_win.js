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
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));   // 창이 닫혀도 기다릴 수 있게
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
  // 동물의 숲(사무소): 안내원 · 너굴 · 아이콘 꾸미기 · 화이트보드 메모
  if (await win.evaluate(() => !!window.__office)) {
    await win.evaluate(() => window.__setHour(13)); await win.waitForTimeout(800);
    const R = await win.evaluate(() => { const r = document.getElementById("stage").getBoundingClientRect(); return { x: r.left, y: r.top, k: r.width / 1920 }; });
    const at = (x, y) => [R.x + x * R.k, R.y + y * R.k];
    put("화면 맞춤: " + JSON.stringify(await win.evaluate(() => { const s = document.getElementById("stage").getBoundingClientRect(), c = document.getElementById("surroundcv");
      return { stage: [Math.round(s.left), Math.round(s.top), Math.round(s.width), Math.round(s.height)], win: [innerWidth, innerHeight], 시계까지보임: s.top >= -1, 넓힌방: !!(c && c.width) }; })));
    put("장면 부품: " + JSON.stringify(await win.evaluate(() => ({ warp: !!window.__office.warp, guide: !!window.__office.guide,
      memo: !!document.querySelector('.fixedw[data-widget="memo"] input'), faces: !!(window.SKIN.facePicker && window.AcnhFaces) }))));
    await win.evaluate(() => window.__office.guide && window.__office.guide.close()); await win.waitForTimeout(500);
    await win.mouse.click(...at(1322, 660)); await win.waitForTimeout(1600);
    put("안내원 말풍선: " + await win.evaluate(() => { const g = document.getElementById("guide"); return g && !g.hidden ? g.innerText.replace(/\s+/g, " ").slice(0, 80) : "안 뜸"; }));
    await win.screenshot({ path: path.join(outDir, "3_guide.png") });
    await win.evaluate(() => window.__office.guide.close()); await win.waitForTimeout(400);
    await win.mouse.click(...at(512, 700)); await win.waitForTimeout(1500);
    put("너굴 한마디: " + await win.evaluate(() => { const b = document.getElementById("buddy"); return b && !b.hidden ? b.innerText.replace(/\s+/g, " ") : "안 뜸"; }));
    await win.screenshot({ path: path.join(outDir, "4_tom.png") });
    // 아이콘 꾸미기: 3번째 방울 오른쪽 클릭 → 동물 바꾸기 → 새 친구 첫 번째
    const bb = await win.evaluate(() => { const b = document.querySelectorAll("#dock .bubble")[2].getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
    await win.mouse.click(bb[0], bb[1], { button: "right" }); await win.waitForTimeout(500);
    await win.locator("#menu div", { hasText: "아이콘 설정" }).first().click(); await win.waitForTimeout(800);
    await win.locator("#faces .g-new .fc").first().click(); await win.waitForTimeout(500);
    // 사이트 연결: 주소 칸에 적고 → 사이트로 연결
    await win.locator("#faces .f-url").click(); await win.waitForTimeout(400);
    await win.keyboard.type("naver.com"); await win.locator("#faces .f-site").click(); await win.waitForTimeout(500);
    await win.screenshot({ path: path.join(outDir, "5_faces.png") });
    put("아이콘 설정: " + await win.evaluate(() => { const a = JSON.parse(localStorage.getItem("deskmate.v1")).apps[2];
      return JSON.stringify({ open: !document.getElementById("faces").hidden, face: a.face, target: a.target, name: a.name,
        img: document.querySelectorAll("#dock .bubble img")[2].src.split("/").slice(-2).join("/"), now: document.querySelector("#faces .f-now").textContent }); }));
    // 바탕화면 칸은 연결을 못 바꾸고, 누르면 바탕화면 폴더 · 파일 창이 떠요
    await win.locator("#faces .fs").nth(9).click(); await win.waitForTimeout(300);
    put("바탕화면 칸: " + await win.evaluate(() => document.querySelector("#faces .f-now").textContent + " / 주소 칸 숨김 " + (document.querySelector("#faces .f-url").offsetParent === null)));
    await win.keyboard.press("Escape"); await win.waitForTimeout(400);
    const db = await win.evaluate(() => { const b = document.querySelectorAll("#dock .bubble")[9].getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
    await win.mouse.click(db[0], db[1]); await win.waitForTimeout(1500);
    put("바탕화면 아이콘 누르기: " + await win.evaluate(() => { const p = document.getElementById("deskpanel"); return p ? "창 뜸 · 항목 " + p.querySelectorAll(".dicon, .ditem, img").length : "안 뜸"; }));
    await win.screenshot({ path: path.join(outDir, "5b_desktop.png") });
    await win.keyboard.press("Escape"); await win.waitForTimeout(400);
    // 메모: 첫 칸에 글자 적기
    await win.locator('.fixedw[data-widget="memo"] input').first().click(); await win.waitForTimeout(600);
    await win.keyboard.type("우유 사기"); await win.waitForTimeout(300);
    put("메모: " + await win.evaluate(() => document.querySelector('.fixedw[data-widget="memo"] input').value));
    await win.mouse.click(...at(960, 150)); await win.waitForTimeout(600);
    await win.screenshot({ path: path.join(outDir, "6_after.png") });
  }
  // 듀얼 모니터 흉내: 점검 컴퓨터는 모니터가 1대라서, 오른쪽에 1920×1080 모니터가 하나 더 있는 것처럼 해 보고 창이 모니터마다 제자리에 뜨는지 봐요
  const fake = await app.evaluate(({ screen }) => {
    const p = screen.getPrimaryDisplay(), b = p.bounds;
    const d2 = { id: 990001, label: "가짜 모니터", bounds: { x: b.x + b.width, y: b.y, width: 1920, height: 1080 },
      workArea: { x: b.x + b.width, y: b.y, width: 1920, height: 1040 }, size: { width: 1920, height: 1080 }, workAreaSize: { width: 1920, height: 1040 },
      scaleFactor: 1, rotation: 0, internal: false, touchSupport: "unknown", monochrome: false, accelerometerSupport: "unknown", colorDepth: 24, colorSpace: "", depthPerComponent: 8, displayFrequency: 60 };
    const real = screen.getAllDisplays.bind(screen);
    screen.getAllDisplays = () => [...real(), d2];
    return { primary: p.workArea, second: d2.workArea };
  });
  put("듀얼 모니터 흉내: " + JSON.stringify(fake));
  const boundsAll = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().filter((w) => !w.isDestroyed()).map((w) => w.getBounds()));
  await app.evaluate(() => global.__desk.setMonitor("all")); await sleep(6000);
  put("모든 모니터: 창 " + await app.evaluate(() => global.__desk.count()) + " " + JSON.stringify(await boundsAll()));
  const pages = app.windows();
  for (const [i, pgw] of pages.entries()) {
    const info = await pgw.evaluate(() => ({ office: !!window.__office, bubbles: document.querySelectorAll("#dock .bubble").length,
      memo: (document.querySelector('.fixedw[data-widget="memo"] input') || {}).value || "", w: innerWidth, h: innerHeight })).catch((e) => String(e));
    put(`  창 ${i + 1}: ` + JSON.stringify(info));
    await pgw.screenshot({ path: path.join(outDir, `7_dual_${i + 1}.png`) }).catch(() => {});
  }
  await app.evaluate(() => global.__desk.setMonitor(990001)); await sleep(3000);
  put("다른 모니터에만: 창 " + await app.evaluate(() => global.__desk.count()) + " " + JSON.stringify(await boundsAll()));
  await app.evaluate(() => global.__desk.setMonitor("main")); await sleep(3000);
  put("다시 주 모니터에만: 창 " + await app.evaluate(() => global.__desk.count()) + " " + JSON.stringify(await boundsAll()));
  // 모니터 고르기: 모든 모니터 → 주 모니터
  await app.evaluate(() => global.__desk.setMonitor("all")); await sleep(1500);
  put("모든 모니터: 창 " + await app.evaluate(() => global.__desk.count()) + " / 설정 " + JSON.stringify(await app.evaluate(() => global.__desk.cfg())));
  await app.evaluate(() => global.__desk.setMonitor("main")); await sleep(1500);
  put("주 모니터: 창 " + await app.evaluate(() => global.__desk.count()));
  put("ok 끝");
  await app.evaluate(({ app }) => { app.isQuitting = true; app.quit(); }).catch(() => {});
})().catch((e) => fs.appendFileSync(path.join(outDir, "log.txt"), "\nFATAL " + e.stack));
