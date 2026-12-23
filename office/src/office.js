// ─────────────────────────────────────────────────────────────
//  사무실 바탕화면: 벽시계가 진짜 시간대로 흐르고, 전등 불빛으로 낮 · 밤이 바뀌어요 (캐릭터 움직임은 warp.js)
//  좌표는 1920×1080 기준
// ─────────────────────────────────────────────────────────────
(function () {
  "use strict";
  const IW = 1920, IH = 1080;
  // 벽시계 가운데 · 바늘 (그림 속 원래 바늘과 같은 모양 · 길이)
  const CLOCK = { x: 926.7, y: 119.8,
    hour:   { len: 46, tail: 11, w0: 7.2, w1: 4.6, color: "#2a201b" },
    minute: { len: 58, tail: 20, w0: 5.0, w1: 3.2, color: "#2a201b" },
    second: { len: 66, tail: 18, w: 1.7, color: "#a8443a" },
  };
  // 시간대별 불빛: [시각, 가운데 색, 가장자리 색, 불빛 번짐 색 + 세기]
  //  가운데 = 천장 전등 바로 아래 (그림 위 가운데), 가장자리 = 방 구석
  const DAY = [[255, 255, 255], [255, 255, 255], [255, 255, 255, 0]];
  const LAMP = [[255, 228, 186], [80, 74, 100], [255, 190, 120, 0.16]];
  const KEYS = [
    [0.0, ...LAMP],
    [4.9, ...LAMP],
    [5.6,  [196, 202, 236], [106, 112, 150], [180, 200, 255, 0]],    // 새벽: 불 끄고 푸르스름
    [6.6,  [255, 246, 232], [222, 216, 214], [255, 240, 220, 0]],    // 아침
    [7.6, ...DAY],
    [16.2, ...DAY],
    [17.3, [255, 236, 206], [236, 206, 176], [255, 200, 140, 0.05]], // 늦은 오후
    [18.2, [255, 206, 162], [172, 132, 124], [255, 170, 110, 0.08]], // 노을
    [18.9, ...LAMP],                                                   // 전등 켜짐
    [24.0, ...LAMP],
  ];
  const lerp = (a, b, t) => a + (b - a) * t;
  function look(h) {
    h = ((h % 24) + 24) % 24;
    let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++;
    const A = KEYS[i], B = KEYS[i + 1];
    let t = (h - A[0]) / (B[0] - A[0]); t = t * t * (3 - 2 * t);
    const mix = (a, b) => a.map((v, k) => lerp(v, b[k], t));
    return { center: mix(A[1], B[1]), edge: mix(A[2], B[2]), glow: mix(A[3], B[3]), night: Math.max(0, Math.min(1, 1 - (mix(A[2], B[2])[0] - 80) / 175)) };
  }
  const rgb = (c, a) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a == null ? 1 : a})`;

  function hand(cx, a, o, len, tail, w0, w1) {
    const ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
    const bx = CLOCK.x - ux * tail, by = CLOCK.y - uy * tail, tx = CLOCK.x + ux * len, ty = CLOCK.y + uy * len;
    cx.beginPath();
    cx.moveTo(bx + nx * w0 / 2, by + ny * w0 / 2);
    cx.lineTo(tx + nx * w1 / 2, ty + ny * w1 / 2);
    cx.arc(tx, ty, w1 / 2, a + Math.PI / 2, a - Math.PI / 2, true);
    cx.lineTo(bx - nx * w0 / 2, by - ny * w0 / 2);
    cx.arc(bx, by, w0 / 2, a - Math.PI / 2, a + Math.PI / 2, true);
    cx.closePath();
    cx.fillStyle = o; cx.fill();
  }

  // opt: { img (바늘 없는 그림) }
  function create(canvas, opt) {
    canvas.width = IW; canvas.height = IH;
    const cx = canvas.getContext("2d");
    let hour = 12, sec = 0;
    function drawClock() {
      const h = hour % 12, m = (hour * 60) % 60;
      const ah = (h / 12) * Math.PI * 2 - Math.PI / 2;
      const am = (m / 60) * Math.PI * 2 - Math.PI / 2;
      // 초침: 1초마다 톡 하고 넘어가요
      const s = Math.floor(sec), f = sec - s, step = f < 0.14 ? 1 - Math.pow(1 - f / 0.14, 3) * 1 + Math.sin(f / 0.14 * Math.PI) * 0.12 : 1;
      const as = ((s - 1 + Math.min(1.12, step)) / 60) * Math.PI * 2 - Math.PI / 2;
      cx.save();
      cx.shadowColor = "rgba(45, 28, 18, 0.32)"; cx.shadowBlur = 3; cx.shadowOffsetX = 1.6; cx.shadowOffsetY = 2.6;
      const H = CLOCK.hour, M = CLOCK.minute, S = CLOCK.second;
      hand(cx, ah, H.color, H.len, H.tail, H.w0, H.w1);
      hand(cx, am, M.color, M.len, M.tail, M.w0, M.w1);
      hand(cx, as, S.color, S.len, S.tail, S.w, S.w * 0.8);
      cx.beginPath(); cx.arc(CLOCK.x - Math.cos(as) * (S.tail - 3), CLOCK.y - Math.sin(as) * (S.tail - 3), 2.6, 0, Math.PI * 2); cx.fillStyle = S.color; cx.fill();
      cx.restore();
      // 가운데 구리 단추
      const g = cx.createRadialGradient(CLOCK.x - 1.2, CLOCK.y - 1.4, 0.3, CLOCK.x, CLOCK.y, 4.6);
      g.addColorStop(0, "#f3c48c"); g.addColorStop(0.55, "#c48650"); g.addColorStop(1, "#7a4b2a");
      cx.beginPath(); cx.arc(CLOCK.x, CLOCK.y, 4.4, 0, Math.PI * 2); cx.fillStyle = g; cx.fill();
    }
    function draw(src) {
      cx.globalCompositeOperation = "source-over";
      cx.drawImage(src || opt.img, 0, 0, IW, IH);
      drawClock();
      // 전등 불빛: 천장(그림 위 가운데)에서 내려오는 빛 — 가운데는 밝고 구석은 어둡게
      const L = look(hour);
      const lx = 960, ly = -60, R = 1350;
      const g = cx.createRadialGradient(lx, ly, 60, lx, ly, R);
      g.addColorStop(0, rgb(L.center)); g.addColorStop(0.5, rgb(L.center.map((v, k) => lerp(v, L.edge[k], 0.42))));
      g.addColorStop(1, rgb(L.edge));
      cx.globalCompositeOperation = "multiply"; cx.fillStyle = g; cx.fillRect(0, 0, IW, IH);
      if (L.glow[3] > 0.001) {
        const gg = cx.createRadialGradient(lx, ly + 80, 30, lx, ly + 80, 900);
        gg.addColorStop(0, rgb(L.glow, L.glow[3])); gg.addColorStop(1, rgb(L.glow, 0));
        cx.globalCompositeOperation = "screen"; cx.fillStyle = gg; cx.fillRect(0, 0, IW, IH);
      }
      cx.globalCompositeOperation = "source-over";
    }
    return { draw, setTime(h, s) { hour = ((h % 24) + 24) % 24; sec = s; }, look };
  }
  window.OfficeScene = { create, look, CLOCK, IW, IH };
})();
