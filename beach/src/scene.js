// ─────────────────────────────────────────────────────────────
//  동물의 숲 바닷가 — 움직이는 장면을 스킨에 붙여요
//  바다 그리기는 sea.js, 물고기 · 유리병은 play.js
// ─────────────────────────────────────────────────────────────
(function () {
  "use strict";
  // 캐릭터 그림 자리 (sprites.png 안) · 서 있는 자리 · 발 위치 / 유리병 그림 자리
  const SPR = { atlas: [411, 155], bottle: { ax: 337, ay: 0, w: 74, h: 30 }, list: [
    { ax: 0,   ay: 0, w: 115, h: 155, x: 1390, y: 47,  fx: 57.0, fy: 148.0, sway: 2.0 },
    { ax: 119, ay: 0, w: 110, h: 134, x: 1230, y: 300, fx: 54.5, fy: 122.0, sway: 3.0 },
    { ax: 233, ay: 0, w: 96,  h: 148, x: 1441, y: 359, fx: 47.5, fy: 141.0, sway: 3.0 },
  ] };
  const BG_IDS = new Set(["stage", "bg", "items", "scenecv", "viewport"]);
  const rand = (r) => Array.isArray(r) ? r[0] + Math.random() * (r[1] - r[0]) : (r || 0);

  function letterBox() {
    let el = document.getElementById("letter");
    if (el) return el;
    el = document.createElement("div"); el.id = "letter"; el.hidden = true;
    el.innerHTML = '<div class="paper"><small>유리병 속 오늘의 한마디</small><p></p><span>누르면 닫혀요</span></div>';
    el.addEventListener("click", () => { el.hidden = true; });
    document.body.appendChild(el);
    return el;
  }

  function start(ctx) {
    const { S, stage, BASE, hour, toStage } = ctx;
    const C = S.scene || {};
    const cv = document.createElement("canvas"); cv.id = "scenecv";
    document.getElementById("bg").after(cv);
    const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = BASE + src; });
    Promise.all([load("beach/day.webp"), load("beach/mask.png"), load("beach/edge.png"), load("beach/sprites.png")]).then(([img, mask, edge, spr]) => {
      let sea = null;
      try { sea = window.BeachSea.create(cv, { img, mask, edge, sprites: Object.assign({ img: spr }, SPR) }); } catch (e) { console.error(e); }
      if (!sea) { cv.remove(); return; }           // 그래픽이 안 되면 원래 그림 그대로
      const box = letterBox();
      const play = window.BeachPlay.create({
        sea, edge: window.BeachSea.edgeFrom(edge), el: stage, fish: C.fish || 4,
        firstBottle: rand(C.firstBottle || [60, 180]), bottleEvery: C.bottleEvery || [240, 480],
        toImg: (ev) => { const p = toStage(ev.clientX, ev.clientY); return [p.x, p.y]; },
        // 아이콘 · 꾸미기 서랍 · 메뉴를 누를 때는 바다 놀이를 하지 않아요
        skip: (ev) => (ctx.isEdit && ctx.isEdit()) || !BG_IDS.has(ev.target && ev.target.id),
        onLetter: (text) => { box.querySelector("p").textContent = text; box.hidden = false; },
      });
      window.__beach = { sea, play };
      // 그리는 크기: 화면에 보이는 크기에 맞추되 너무 크지 않게 (그래픽 카드 부담 줄이기)
      const fit = () => {
        const r = stage.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
        const w = Math.max(960, Math.min(2560, Math.round(r.width * dpr))), h = Math.round(w * 9 / 16);
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      };
      fit(); addEventListener("resize", fit);
      const gap = 1000 / (C.fps || 30);
      let lastDraw = performance.now();
      const frame = (now) => {
        requestAnimationFrame(frame);
        if (document.hidden || now - lastDraw < gap - 2) return;
        const dt = Math.min(0.1, (now - lastDraw) / 1000);
        lastDraw = now;
        sea.setHour(hour());
        play.update(dt, now / 1000);
        sea.draw(now / 1000);
      };
      requestAnimationFrame(frame);
    }).catch((e) => { console.error(e); cv.remove(); });
  }
  window.SCENE = { start };
})();
