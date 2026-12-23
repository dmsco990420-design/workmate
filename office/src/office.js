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
  // ── 벽 달력: 오늘 날짜로 새로 그려요 (빨간 날 = 일요일 · 공휴일, 파란 날 = 토요일, 오늘 = 빨간 동그라미)
  const CAL = { x0: 1037, y0: 362, x1: 1247, y1: 500 };            // 종이 안쪽
  // 공휴일 (우주항공청 월력요항 기준) — 해가 바뀌면 여기에 더해요
  const HOLI = {
    "2026-12-25": "성탄절",
    "2027-01-01": "신정", "2027-02-06": "설날", "2027-02-07": "설날", "2027-02-08": "설날", "2027-02-09": "대체공휴일",
    "2027-03-01": "삼일절", "2027-05-01": "노동절", "2027-05-03": "대체공휴일", "2027-05-05": "어린이날", "2027-05-13": "부처님오신날",
    "2027-06-06": "현충일", "2027-07-17": "제헌절", "2027-07-19": "대체공휴일", "2027-08-15": "광복절", "2027-08-16": "대체공휴일",
    "2027-09-14": "추석", "2027-09-15": "추석", "2027-09-16": "추석", "2027-10-03": "개천절", "2027-10-04": "대체공휴일",
    "2027-10-09": "한글날", "2027-10-11": "대체공휴일", "2027-12-25": "성탄절", "2027-12-27": "대체공휴일",
  };
  const FONT = '"Malgun Gothic", "맑은 고딕", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
  const ymd = (y, m, d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  function drawCalendar(cx, now) {
    const Y = now.getFullYear(), M = now.getMonth(), T = now.getDate();
    const first = new Date(Y, M, 1).getDay(), days = new Date(Y, M + 1, 0).getDate();
    const rows = Math.ceil((first + days) / 7);
    const x0 = CAL.x0 + 7, x1 = CAL.x1 - 7, w = x1 - x0, cw = w / 7;
    const headH = 25, wdH = 13, y0 = CAL.y0 + 5, gy = y0 + headH + wdH, gh = CAL.y1 - 6 - gy, ch = gh / rows;
    const INK = "#3f342c", RED = "#c9473d", BLUE = "#3c63ad", LINE = "rgba(105, 80, 60, 0.42)";
    cx.save();
    cx.textAlign = "center"; cx.textBaseline = "middle";
    // 머리: 2026년 12월
    cx.fillStyle = INK; cx.font = `bold 15px ${FONT}`;
    cx.fillText(`${Y}년 ${M + 1}월`, (x0 + x1) / 2, y0 + headH / 2 + 1);
    // 요일
    cx.font = `bold 9px ${FONT}`;
    "일월화수목금토".split("").forEach((d, i) => { cx.fillStyle = i === 0 ? RED : i === 6 ? BLUE : "#6b5a4c"; cx.fillText(d, x0 + cw * (i + 0.5), y0 + headH + wdH / 2); });
    // 칸 선
    cx.strokeStyle = LINE; cx.lineWidth = 1;
    cx.beginPath();
    for (let r = 0; r <= rows; r++) { const y = Math.round(gy + ch * r) + 0.5; cx.moveTo(x0, y); cx.lineTo(x1, y); }
    for (let c = 0; c <= 7; c++) { const x = Math.round(x0 + cw * c) + 0.5; cx.moveTo(x, gy); cx.lineTo(x, gy + gh); }
    cx.stroke();
    // 날짜
    const fs = Math.min(12, ch * 0.62);
    for (let d = 1; d <= days; d++) {
      const k = first + d - 1, c = k % 7, r = Math.floor(k / 7);
      const mx = x0 + cw * (c + 0.5), my = gy + ch * (r + 0.5);
      const hol = HOLI[ymd(Y, M, d)];
      if (d === T) {   // 오늘
        cx.fillStyle = "rgba(255, 226, 120, 0.55)"; cx.fillRect(x0 + cw * c + 1, gy + ch * r + 1, cw - 1.5, ch - 1.5);
        cx.strokeStyle = RED; cx.lineWidth = 1.6; cx.beginPath(); cx.ellipse(mx, my + 0.5, fs * 0.95, Math.min(ch * 0.44, fs * 0.82), 0, 0, Math.PI * 2); cx.stroke();
      }
      cx.fillStyle = hol || c === 0 ? RED : c === 6 ? BLUE : INK;
      cx.font = `bold ${fs.toFixed(1)}px ${FONT}`;
      cx.fillText(String(d), mx, my + 1);
    }
    cx.restore();
  }
  // 바탕 그림 + 오늘 달력 + 달력 앞을 가리는 것(왼쪽 아래 상자 · 오른쪽 캐릭터 머리)을 한 장으로
  let comp = null;
  function compose(base, front, now) {
    if (!comp) { comp = document.createElement("canvas"); comp.width = IW; comp.height = IH; }
    const cx = comp.getContext("2d");
    cx.globalCompositeOperation = "source-over";
    cx.drawImage(base, 0, 0, IW, IH);
    drawCalendar(cx, now || new Date());
    if (front) cx.drawImage(front.img, front.x, front.y);
    return comp;
  }
  // 그 자리의 불빛 (화이트보드 메모 글씨를 그림과 같은 밝기로 맞추려고)
  function lightAt(h, x, y) {
    const L = look(h), d = Math.hypot(x - 960, y + 60), t = Math.min(1, Math.max(0, (d - 60) / (1350 - 60)));
    const mid = L.center.map((v, k) => lerp(v, L.edge[k], 0.42));
    const c = t < 0.5 ? L.center.map((v, k) => lerp(v, mid[k], t / 0.5)) : mid.map((v, k) => lerp(v, L.edge[k], (t - 0.5) / 0.5));
    return c.map((v) => v / 255);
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
  window.OfficeScene = { create, look, compose, lightAt, drawCalendar, HOLI, CLOCK, CAL, IW, IH };
})();
