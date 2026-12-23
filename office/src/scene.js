// ─────────────────────────────────────────────────────────────
//  동물의 숲 — 움직이는 장면을 스킨에 붙여요
//  벽시계 · 불빛 · 벽 달력은 office.js, 캐릭터 살랑살랑은 warp.js (뒤 배경은 가만히)
//  오른쪽 안내원(여울)을 누르면 말풍선 · 왼쪽 너굴을 누르면 한마디 (guide.js)
// ─────────────────────────────────────────────────────────────
(function () {
  "use strict";
  function start(ctx) {
    const { S, BASE, hour, stage, toStage, api, isEdit } = ctx;
    const C = S.scene || {};
    const cv = document.createElement("canvas"); cv.id = "scenecv";
    document.getElementById("bg").after(cv);
    const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = BASE + src; });
    // 그림 바깥으로 이어 그린 방: 무대 뒤에 깔고, 방 불빛(전등 · 노을)을 똑같이 입혀요
    const SR = S.surround;
    let surround = null;
    if (SR) {
      const sc = document.createElement("canvas"); sc.id = "surroundcv";
      Object.assign(sc.style, { left: -SR.left + "px", top: -SR.top + "px", width: 1920 + SR.left + SR.right + "px", height: 1080 + SR.top + "px", zIndex: 0, pointerEvents: "none" });
      stage.prepend(sc);
      load(SR.src).then((im) => { sc.width = im.naturalWidth; sc.height = im.naturalHeight; surround = { cv: sc, cx: sc.getContext("2d"), im, key: "" }; }).catch(() => sc.remove());
    }
    const rgb = (c, a) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a == null ? 1 : a})`;
    function lightSurround(h) {
      if (!surround) return;
      const key = h.toFixed(2); if (key === surround.key) return; surround.key = key;
      const { cx, im } = surround, W = im.naturalWidth, H = im.naturalHeight, L = window.OfficeScene.look(h);
      const lx = 960 + SR.left, ly = -60 + SR.top;
      cx.globalCompositeOperation = "source-over"; cx.drawImage(im, 0, 0);
      const g = cx.createRadialGradient(lx, ly, 60, lx, ly, 1350);
      g.addColorStop(0, rgb(L.center)); g.addColorStop(0.5, rgb(L.center.map((v, k) => v + (L.edge[k] - v) * 0.42))); g.addColorStop(1, rgb(L.edge));
      cx.globalCompositeOperation = "multiply"; cx.fillStyle = g; cx.fillRect(0, 0, W, H);
      if (L.glow[3] > 0.001) {
        const gg = cx.createRadialGradient(lx, ly + 80, 30, lx, ly + 80, 900);
        gg.addColorStop(0, rgb(L.glow, L.glow[3])); gg.addColorStop(1, rgb(L.glow, 0));
        cx.globalCompositeOperation = "screen"; cx.fillStyle = gg; cx.fillRect(0, 0, W, H);
      }
      cx.globalCompositeOperation = "source-over";
    }
    Promise.all([load("office/office.webp"), load("office/weights.png"), load("office/cal_front.png"), load("office/plate.webp")])
      .then(([base, weights, front, plate]) => {
        const FRONT = { img: front, x: 1030, y: 463 };
        let day = new Date().toDateString();
        let img = window.OfficeScene.compose(base, FRONT, new Date());
        const room = window.OfficeScene.create(cv, { img });
        let warp = null;
        try { warp = window.OfficeWarp.create(img, weights, plate); } catch (e) { console.error(e); }   // 안 되면 캐릭터만 가만히

        // 안내원 말풍선 + 너굴 한마디
        const keyboard = (on) => (api && api.keyboard ? api.keyboard(on) : Promise.resolve());
        let guide = null;
        if (window.AcnhGuide) {
          const visible = () => { const a = toStage(0, 0), b = toStage(innerWidth, innerHeight); return { x0: a.x, x1: b.x }; };
          guide = window.AcnhGuide.create({ host: stage, holidays: window.OfficeScene.HOLI, Wage: window.Wage, chatty: true, keyboard, visible,
            onTalk: (sec) => { if (warp) warp.talk(1, sec); },
            buddyTalk: (sec) => { if (warp) warp.talk(0, sec); } });
          const onGuide = (x, y) => Math.hypot((x - 1322) / 175, (y - 660) / 190) < 1 || Math.hypot(x - 1300, y - 505) < 62;
          const onTom = (x, y) => y < 858 && (Math.hypot((x - 512) / 152, (y - 700) / 170) < 1 || Math.hypot(x - 425, y - 562) < 48 || Math.hypot(x - 608, y - 562) < 48);
          stage.addEventListener("pointerdown", (e) => {
            if (e.button !== 0 || (isEdit && isEdit())) return;
            if (e.target.closest("#dock .bubble, #guide, #g-badge, #buddy, .fixedw, .item, .dicon, #deskpanel, #menu, #drawer, button, input, a")) return;
            const p = toStage(e.clientX, e.clientY);
            if (onGuide(p.x, p.y)) { if (guide.isOpen()) guide.close(); else guide.open(); }
            else if (onTom(p.x, p.y)) guide.poke();
            else if (guide.isOpen()) guide.close();
          });
        }
        window.__office = { room, warp, guide };

        // 화이트보드 메모 · 말풍선도 방 불빛 따라 밤엔 살짝 어둡게
        const dimAt = (h, x, y) => { const L = window.OfficeScene.lightAt(h, x, y); return 0.3 * L[0] + 0.59 * L[1] + 0.11 * L[2]; };
        let lastDim = "";
        function dim(h) {
          const memo = document.querySelector('.fixedw[data-widget="memo"]');
          const k = dimAt(h, 725, 400).toFixed(3);
          if (k === lastDim) return; lastDim = k;
          if (memo) memo.style.filter = "brightness(" + k + ")";
        }

        const gap = 1000 / (C.fps || 30);
        let lastDraw = 0, lastDay = 0;
        const frame = (now) => {
          requestAnimationFrame(frame);
          if (document.hidden || now - lastDraw < gap - 2) return;
          lastDraw = now;
          const d = new Date();
          if (now - lastDay > 30000) {   // 날짜가 바뀌면 달력을 다시 그려요
            lastDay = now;
            const ds = d.toDateString();
            if (ds !== day) { day = ds; img = window.OfficeScene.compose(base, FRONT, d); if (warp) warp.setImage(img); }   // 같은 그림판을 다시 그려서 room도 그대로 따라와요
          }
          const h = hour();
          room.setTime(h, d.getSeconds() + d.getMilliseconds() / 1000);
          room.draw(warp ? warp.draw(now / 1000) : null);
          dim(h); lightSurround(h);
        };
        requestAnimationFrame(frame);
      }).catch((e) => { console.error(e); cv.remove(); });
  }
  window.SCENE = { start };
})();
