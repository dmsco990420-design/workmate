// ─────────────────────────────────────────────────────────────
//  집게리아 바탕화면 — 계산대 장면을 스킨에 붙여요 (그리는 건 krusty.js)
//  미리보기 시간(?hour=, 꾸미기의 시간 바꿔 보기)도 그대로 따라가요
// ─────────────────────────────────────────────────────────────
(function () {
  "use strict";
  function start(ctx) {
    const { BASE, hour, stage, api } = ctx;
    const keyboard = (on) => (api && api.keyboard ? api.keyboard(on) : Promise.resolve());
    const now = () => {
      const d = new Date(), h = hour(), real = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
      if (Math.abs(h - real) < 0.001) return d;
      const x = new Date(d); x.setHours(0, 0, 0, 0); return new Date(x.getTime() + h * 3600000);
    };
    window.__krusty = window.Krusty.mount(stage, { base: BASE + "krusty/", bgDay: document.getElementById("bg"), keyboard, now });
  }
  window.SCENE = { start };
})();
