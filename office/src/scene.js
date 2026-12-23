// ─────────────────────────────────────────────────────────────
//  동물의 숲 사무소 — 움직이는 장면을 스킨에 붙여요
//  벽시계 · 불빛은 office.js, 캐릭터 살랑살랑은 warp.js
// ─────────────────────────────────────────────────────────────
(function () {
  "use strict";
  function start(ctx) {
    const { S, BASE, hour } = ctx;
    const C = S.scene || {};
    const cv = document.createElement("canvas"); cv.id = "scenecv";
    document.getElementById("bg").after(cv);
    const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = BASE + src; });
    Promise.all([load("office/office.webp"), load("office/weights.png")]).then(([img, weights]) => {
      const room = window.OfficeScene.create(cv, { img });
      let warp = null;
      try { warp = window.OfficeWarp.create(img, weights); } catch (e) { console.error(e); }   // 안 되면 캐릭터만 가만히
      window.__office = { room, warp };
      const gap = 1000 / (C.fps || 30);
      let lastDraw = 0;
      const frame = (now) => {
        requestAnimationFrame(frame);
        if (document.hidden || now - lastDraw < gap - 2) return;
        lastDraw = now;
        const d = new Date();
        room.setTime(hour(), d.getSeconds() + d.getMilliseconds() / 1000);
        room.draw(warp ? warp.draw(now / 1000) : null);
      };
      requestAnimationFrame(frame);
    }).catch((e) => { console.error(e); cv.remove(); });
  }
  window.SCENE = { start };
})();
