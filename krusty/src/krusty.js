// ─────────────────────────────────────────────────────────────
//  집게리아 바탕화면 — 계산대 장면
//  낮 · 노을 · 밤 배경 / TO-DO LIST 메모판 / 계산기 화면 (직장인: 번 돈 · 퇴근까지, 학생: 공부한 시간 · 수업 남은 시간)
//  시간 따라 바뀌는 간판 / 줄 선 손님 말풍선 / 책 = 퇴근 일지 · 공부 일지 / 계산기 누르면 설정
//  좌표는 모두 1920×1080 기준. 체험 페이지와 프로그램이 이 파일 하나를 같이 써요.
// ─────────────────────────────────────────────────────────────
(function () {
  "use strict";
  const SPRITES = [["orange", 879, 507, 111, 270, 55.5, 261], ["yellow", 834, 591, 126, 204, 63, 201], ["blue", 669, 561, 204, 252, 102, 231], ["counter", 657, 780, 315, 48, 0, 0], ["purple", 57, 570, 129, 138, 64.5, 138], ["granny", 1230, 507, 105, 118.5, 52.5, 118.5], ["lhand", 663, 873, 300, 237, 150, 237], ["rhand", 1077, 837, 258, 273, 129, 273]];   // 이름, x, y, w, h, 기준점 x, y
  const P = {
    memo: { titleX: 1136, titleY: 134, titleH: 50, rows: 4, row0: 190, rowH: 31, cols: [[926, 1145], [1162, 1355]] },
    lcdTop: [1040, 714, 1132, 739], lcdBot: [1015, 782, 1155, 807],
    register: [978, 744, 192, 210],                 // 계산기 몸통 (누르면 설정)
    sign: { cx: 720, cy: 192, w: 186, h: 118 },
    book: { cx: 596, cy: 895, rx: 104, ry: 92 },
    heads: [{ x: 770, y: 578 }, { x: 893, y: 604 }, { x: 935, y: 512 },   // 줄 선 손님 머리 (파랑 · 노랑 · 주황)
            { x: 140, y: 586, seat: "purple" }, { x: 1280, y: 518, seat: "granny" }],   // 앉은 손님 (보라 물고기 · 할머니)
    // 움직이는 조각 (sprites.json) — ox · oy = 움직임 기준점 (조각 안 좌표)
    spr: SPRITES,
  };
  const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
  const pad = (n) => String(n).padStart(2, "0");
  const won = (n) => Math.max(0, Math.floor(n)).toLocaleString("ko-KR");
  const hms = (sec) => { sec = Math.max(0, Math.floor(sec)); return Math.floor(sec / 3600) + ":" + pad(Math.floor(sec / 60) % 60) + ":" + pad(sec % 60); };
  const dkey = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const ease = (t) => t * t * (3 - 2 * t);
  const clamp01 = (t) => Math.max(0, Math.min(1, t));

  function mount(host, o) {
    const BASE = o.base || "";
    const now = o.now || (() => new Date());
    const keyboard = o.keyboard || (() => Promise.resolve());
    const store = o.store || {
      get(k, d) { try { const v = localStorage.getItem("krusty." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
      set(k, v) { try { localStorage.setItem("krusty." + k, JSON.stringify(v)); } catch (e) {} },
    };
    const W = window.Wage;
    const el = (tag, cls, parent, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
    const put = (e, x, y, w, h) => Object.assign(e.style, { left: x + "px", top: y + "px", width: w != null ? w + "px" : "", height: h != null ? h + "px" : "" });

    // ── 설정 ──
    const DEF = {
      mode: "work",
      work: { start: "09:00", end: "18:00", lunchStart: "12:00", lunchEnd: "13:00", salary: 3000000, payday: 25, workdays: [1, 2, 3, 4, 5] },
      school: { start: "08:40", end: "16:30", lunchStart: "12:20", lunchEnd: "13:20", workdays: [1, 2, 3, 4, 5] },
    };
    let cfg = Object.assign(JSON.parse(JSON.stringify(DEF)), store.get("cfg", {}));
    cfg.work = Object.assign({}, DEF.work, cfg.work); cfg.school = Object.assign({}, DEF.school, cfg.school);
    const saveCfg = () => store.set("cfg", cfg);
    const sched = () => (cfg.mode === "school" ? cfg.school : cfg.work);

    // ── 배경: 낮 위에 노을 · 밤을 시간 따라 겹쳐요 ──
    const bgDay = o.bgDay || el("img", "k-bg", host);
    if (!o.bgDay) { bgDay.src = BASE + "img/day.webp"; bgDay.alt = ""; bgDay.draggable = false; }
    const bgDusk = el("img", "k-bg"), bgNight = el("img", "k-bg");
    bgDusk.src = BASE + "img/dusk.webp"; bgNight.src = BASE + "img/night.webp";
    for (const b of [bgDusk, bgNight]) { b.alt = ""; b.draggable = false; b.style.opacity = 0; }
    bgDay.after(bgDusk); bgDusk.after(bgNight);
    const sprBox = el("div", "k-sprites"); bgNight.after(sprBox);
    const duImgs = [], niImgs = [];
    for (const [nm, x, y, w, h, ox, oy] of P.spr) {
      const outer = el("div", "k-spr k-" + nm, sprBox); put(outer, x, y, w, h);
      const inner = el("div", "k-in", outer);
      outer.style.transformOrigin = inner.style.transformOrigin = ox + "px " + oy + "px";
      for (const lt of ["day", "dusk", "night"]) {
        const im = el("img", "", inner); im.src = BASE + "img/s_" + nm + "_" + lt + ".webp"; im.alt = ""; im.draggable = false;
        if (lt === "dusk") { im.style.opacity = 0; duImgs.push(im); } if (lt === "night") { im.style.opacity = 0; niImgs.push(im); }
      }
    }
    function light(h) {          // → [노을, 밤] 0~1
      if (h < 5) return [0, 1];
      if (h < 6) { const t = ease(h - 5); return [Math.sin(Math.PI * t) * 0.7, 1 - t]; }
      if (h < 7) { const t = ease(h - 6); return [0.7 * (1 - t) * 0.0, 0]; }
      if (h < 17) return [0, 0];
      if (h < 18.5) return [ease((h - 17) / 1.5), 0];
      if (h < 19.5) { const t = ease(h - 18.5); return [1 - t, t]; }
      return [0, 1];
    }

    // ── 겹쳐 그리는 층 ──
    const L = el("div", "k-layer", host);
    const lit = el("div", "k-lit", L);         // 방 불빛 따라 어두워지는 것 (메모 · 간판)

    // 간판
    const sign = el("img", "k-sign", lit); sign.alt = ""; sign.draggable = false;
    let signName = "";
    function setSign(n) {
      if (n === signName) return; signName = n;
      sign.classList.add("swap");
      setTimeout(() => { sign.src = BASE + "img/sign_" + n + ".png"; sign.onload = () => { const k = Math.min(P.sign.w / (sign.naturalWidth / 2), P.sign.h / (sign.naturalHeight / 2), 1); const w = sign.naturalWidth / 2 * k, h = sign.naturalHeight / 2 * k; put(sign, P.sign.cx - w / 2, P.sign.cy - h / 2, w, h); sign.classList.remove("swap"); }; }, signName ? 180 : 0);
    }

    // 메모판
    const title = el("img", "k-title", lit); title.src = BASE + "img/todo_title.png"; title.alt = "TO-DO LIST"; title.draggable = false;
    title.onload = () => { const h = P.memo.titleH, w = title.naturalWidth * h / title.naturalHeight; put(title, P.memo.titleX - w / 2, P.memo.titleY - h / 2, w, h); };
    let memo = store.get("memo", null);
    const NM = P.memo.rows * 2;
    if (Array.isArray(memo) && memo.length === 10) memo = memo.slice(0, 4).concat(memo.slice(5, 9));   // 예전 5줄 메모 옮기기
    if (!Array.isArray(memo) || memo.length !== NM) memo = Array.from({ length: NM }, () => ({ t: "", d: false }));
    const saveMemo = () => store.set("memo", memo);
    const rows = [];
    for (let i = 0; i < NM; i++) {
      const col = Math.floor(i / P.memo.rows), r = i % P.memo.rows, [x0, x1] = P.memo.cols[col], y = P.memo.row0 + r * P.memo.rowH;
      const row = el("div", "k-row" + (memo[i].d ? " done" : ""), lit); put(row, x0, y - 12, x1 - x0, 24);
      const tx = el("span", "k-txt", row); tx.contentEditable = "true"; tx.spellcheck = false; tx.textContent = memo[i].t;
      if (i === 0 && !memo[i].t) tx.dataset.ph = "눌러서 적어요";
      el("span", "k-dots", row);
      const ck = el("span", "k-ck", row); ck.title = "다 하면 눌러요";
      ck.addEventListener("click", (e) => { e.stopPropagation(); memo[i].d = !memo[i].d; row.classList.toggle("done", memo[i].d); saveMemo(); });
      tx.addEventListener("pointerdown", async (e) => { if (document.activeElement === tx) return; e.preventDefault(); await keyboard(true); tx.focus(); placeEnd(tx); });
      tx.addEventListener("input", () => {
        let v = tx.textContent.replace(/\n/g, ""); if (v.length > 13) { v = v.slice(0, 13); tx.textContent = v; placeEnd(tx); }
        memo[i].t = v; delete tx.dataset.ph; saveMemo();
      });
      tx.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); const nx = rows[i + 1]; if (nx && !memo[i + 1].t) { nx.focus(); placeEnd(nx); } else tx.blur(); }
        if (e.key === "Escape") tx.blur();
      });
      tx.addEventListener("blur", () => { saveMemo(); setTimeout(() => { if (!document.activeElement || !document.activeElement.closest || !document.activeElement.closest(".k-row, .k-panel")) keyboard(false); }, 50); });
      rows.push(tx);
    }
    function placeEnd(e) { const r = document.createRange(); r.selectNodeContents(e); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }

    // 계산기 화면 (전자시계 숫자) — 밤에도 그대로 밝게
    function lcd(box, tip) {
      const [x0, y0, x1, y1] = box, pd = 6, w = x1 - x0 + pd * 2, h = y1 - y0 + pd * 2;
      const c = el("canvas", "k-lcd", L); put(c, x0 - pd, y0 - pd, w, h); c.title = tip;
      return { c, box, pd, w, h, txt: null };
    }
    const top = lcd(P.lcdTop, ""), bot = lcd(P.lcdBot, "");
    const SEG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg", "-": "g" };
    function drawLcd(D, txt) {
      if (D.txt === txt && D.c.width) return; D.txt = txt;
      const dpr = Math.max(2, Math.ceil((window.devicePixelRatio || 1) * (o.scale ? o.scale() : 1) * 2));
      const { c, w, h, pd, box } = D; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      const x = c.getContext("2d"); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
      const bh = box[3] - box[1], ht = bh * 0.76, wd = ht * 0.5, t = ht * 0.15, gp = t * 0.22, sk = ht * 0.12;
      const adv = (ch) => (ch === ":" ? t * 2.2 : ch === "," ? t * 1.8 : wd + ht * 0.22);
      const total = [...txt].reduce((s, ch) => s + adv(ch), 0) - ht * 0.22;
      const oy = pd + (bh - ht) / 2; let ox = w - pd - 7 - total;
      const poly = (pts) => { x.beginPath(); pts.forEach(([px, py], k) => { const X = px + (oy + ht - py) / ht * sk; k ? x.lineTo(X, py) : x.moveTo(X, py); }); x.closePath(); x.fill(); };
      const hs = (a, b, cy) => poly([[a, cy], [a + t / 2, cy - t / 2], [b - t / 2, cy - t / 2], [b, cy], [b - t / 2, cy + t / 2], [a + t / 2, cy + t / 2]]);
      const vs = (cx, a, b) => poly([[cx, a], [cx + t / 2, a + t / 2], [cx + t / 2, b - t / 2], [cx, b], [cx - t / 2, b - t / 2], [cx - t / 2, a + t / 2]]);
      const ON = "rgb(130,244,150)", OFF = "rgba(130,244,150,0.085)";
      // 꺼진 칸은 화면 왼쪽 끝까지 이어서 (진짜 계산기처럼)
      let gx = ox; const slots = [];
      for (const ch of txt) { slots.push([gx, ch]); gx += adv(ch); }
      let fx = ox - (wd + ht * 0.22); while (fx > pd + 2) { slots.unshift([fx, " "]); fx -= wd + ht * 0.22; }
      for (const pass of [0, 1]) {
        x.shadowColor = "rgba(120,255,150,0.75)"; x.shadowBlur = pass ? 5 : 0;
        for (const [sx, ch] of slots) {
          if (ch === ":") { if (pass) { x.fillStyle = ON; for (const yy of [oy + ht * 0.3, oy + ht * 0.7]) poly([[sx + t * 0.5, yy - t * 0.55], [sx + t * 1.55, yy - t * 0.55], [sx + t * 1.55, yy + t * 0.55], [sx + t * 0.5, yy + t * 0.55]]); } continue; }
          if (ch === ",") { if (pass) { x.fillStyle = ON; poly([[sx + t * 0.4, oy + ht - t], [sx + t * 1.3, oy + ht - t], [sx + t, oy + ht + t * 0.7], [sx + t * 0.3, oy + ht + t * 0.7]]); } continue; }
          const on = SEG[ch] || "", Lx = sx + t / 2, R = sx + wd - t / 2, T = oy + t / 2, Mi = oy + ht / 2, B = oy + ht - t / 2;
          const segs = { a: ["h", Lx + gp, R - gp, T], g: ["h", Lx + gp, R - gp, Mi], d: ["h", Lx + gp, R - gp, B], f: ["v", Lx, T + gp, Mi - gp], b: ["v", R, T + gp, Mi - gp], e: ["v", Lx, Mi + gp, B - gp], c: ["v", R, Mi + gp, B - gp] };
          for (const k in segs) {
            const isOn = on.includes(k); if (pass !== (isOn ? 1 : 0)) continue;
            x.fillStyle = isOn ? ON : OFF; const s = segs[k];
            if (s[0] === "h") hs(s[1], s[2], s[3]); else vs(s[1], s[2], s[3]);
          }
        }
      }
    }

    // 계산기 누르기 (설정) · 위 화면 누르기 (직장인: 설정, 학생: 공부 시작 · 멈춤)
    const regHot = el("div", "k-hot", L); put(regHot, ...P.register); regHot.title = "계산대 설정";
    regHot.addEventListener("click", (e) => { e.stopPropagation(); openSettings(); });
    top.c.classList.add("k-press");
    top.c.addEventListener("click", (e) => {
      e.stopPropagation();
      if (cfg.mode === "school") { toggleStudy(); }
      else { openSettings(); }
      tick(true);
    });
    bot.c.addEventListener("click", (e) => { e.stopPropagation(); openSettings(); });

    // 공부 시간 (학생) — 날마다 따로 쌓여요
    let study = store.get("study", { day: "", sec: 0, run: null });
    function studySec(d) {
      if (study.day !== dkey(d)) { if (study.day) logStudy(study.day, study.sec + (study.run ? 0 : 0)); study = { day: dkey(d), sec: 0, run: study.run ? d.getTime() : null }; store.set("study", study); }
      return study.sec + (study.run ? (d.getTime() - study.run) / 1000 : 0);
    }
    function logStudy(day, sec) { const lg = store.get("studylog", {}); lg[day] = Math.round(sec); store.set("studylog", lg); }
    function toggleStudy() {
      const d = now(); studySec(d);
      if (study.run) { study.sec += (d.getTime() - study.run) / 1000; study.run = null; say("공부 멈춤 · 오늘 " + hms(study.sec)); }
      else { study.run = d.getTime(); say("공부 시작! 위 화면을 다시 누르면 멈춰요"); }
      store.set("study", study); logStudy(study.day, study.sec);
    }

    // 이번 달 번 돈: 지난 근무일은 하루치 전부 + 오늘은 지금까지

    // ── 손님 말풍선 (줄 서서 기다리는 손님만) ──
    const LINES = {
      work: {
        any: ["크래비 패티 하나 주세요!", "줄이 너무 길어요…", "주문 언제 받아요?", "오늘도 출근하셨네요!", "커피도 팔아요?", "더블 크래비 패티로요!", "켈프 쉐이크 하나요~", "오늘 바빠 보이네요!"],
        morning: ["좋은 아침이에요!", "아침부터 크래비 패티!", "출근길에 들렀어요"],
        lunchSoon: ["점심 뭐 먹지?", "곧 점심시간이다!"], lunch: ["점심시간이다~", "점심은 크래비 패티죠!"],
        afternoon: ["졸려요…", "오후도 힘내요!"], endSoon: ["퇴근까지 얼마 안 남았어요!", "곧 퇴근이다!"],
        after: ["퇴근하셨어요?", "오늘도 수고했어요!", "야식으로 하나요!"], off: ["오늘은 쉬는 날이에요!", "주말엔 쉬어야죠~"],
      },
      school: {
        any: ["크래비 패티 하나 주세요!", "줄이 너무 길어요…", "숙제 다 했어?", "다음 시간 뭐야?", "시험 언제지…", "켈프 쉐이크 하나요~", "매점 가자!"],
        morning: ["1교시 뭐였지?", "아침부터 크래비 패티!"], lunchSoon: ["점심 메뉴 뭐야?", "곧 점심시간!"], lunch: ["점심시간이다~", "급식보다 크래비 패티!"],
        afternoon: ["졸려요…", "조금만 더 버티자!"], endSoon: ["수업 끝까지 조금만 더!", "곧 끝난다!"],
        after: ["수업 끝! 놀러 가자", "오늘도 수고했어!", "학원 가기 전에 하나요!"], off: ["오늘은 쉬는 날!", "주말엔 쉬어야지~"],
      },
    };
    // 앉아서 먹는 손님 (보라 물고기 · 할머니)
    const SEAT = {
      work: {
        purple: ["음~ 역시 크래비 패티야!", "두 개 시키길 잘했다!", "하나 더 먹을까…", "케첩 좀 더 주세요!", "여기 자리 명당이네~"],
        granny: ["젊은이, 오늘도 수고 많아요~", "버거가 참 따끈하네", "손주 몫도 하나 포장해 갈까", "천천히 해요, 급할 거 없어요", "여기 콜라도 맛있네~"],
        morning: ["아침은 꼭 먹어야지!"], lunch: ["점심은 역시 여기지!"], afternoon: ["배부르니까 졸리다…"],
        endSoon: ["조금만 있으면 퇴근이네요~"], after: ["퇴근하고 먹는 버거가 최고!"], off: ["쉬는 날엔 여기서 느긋하게~"],
      },
      school: {
        purple: ["음~ 역시 크래비 패티야!", "두 개 시키길 잘했다!", "하나 더 먹을까…", "케첩 좀 더 주세요!", "여기 자리 명당이네~"],
        granny: ["공부하느라 힘들지?", "밥은 먹고 공부해야지!", "버거가 참 따끈하네", "손주 몫도 하나 포장해 갈까", "천천히 해요, 급할 거 없어요"],
        morning: ["아침은 꼭 먹어야지!"], lunch: ["점심은 역시 여기지!"], afternoon: ["배부르니까 졸리다…"],
        endSoon: ["곧 수업 끝나겠네~"], after: ["수업 끝나고 먹는 버거 최고!"], off: ["쉬는 날엔 여기서 느긋하게~"],
      },
    };
    function pickLine(d, who) {
      const s = sched(), st = W.status(s, d), mode = cfg.mode === "school" ? "school" : "work";
      const seat = P.heads[who] && P.heads[who].seat, B = seat ? SEAT[mode] : LINES[mode];
      const cur = d.getHours() * 60 + d.getMinutes(), ls = W.toMin(s.lunchStart);
      const pools = seat ? [B[seat], B[seat]] : [B.any];
      if (st.phase === "off") pools.push(B.off, B.off);
      else if (st.phase === "done") pools.push(B.after, B.after);
      else if (st.phase === "lunch") pools.push(B.lunch, B.lunch);
      else if (st.phase === "work") {
        if (st.toEnd <= 60) pools.push(B.endSoon, B.endSoon);
        else if (ls - cur > 0 && ls - cur <= 40) { if (B.lunchSoon) pools.push(B.lunchSoon, B.lunchSoon); }
        else if (cur < ls) pools.push(B.morning);
        else pools.push(B.afternoon);
      } else pools.push(B.morning);
      if (cfg.mode !== "school") { const pd = W.daysToPayday(cfg.work.payday, d); if (pd === 0) pools.push(["오늘 월급날이에요!", "월급 들어왔어요?"]); else if (pd <= 3) pools.push(["월급날 " + pd + "일 남았어요!"]); }
      const pool = pools[Math.floor(Math.random() * pools.length)];
      return pool[Math.floor(Math.random() * pool.length)];
    }
    let bub = null, bubT = null;
    function showBubble(text, who) {
      if (talkEl && who === 0) return;
      if (bub) { bub.remove(); bub = null; }
      const hd = P.heads[who];
      const b = el("div", "k-bub", L);
      const box = el("div", "k-bbox", b); box.textContent = text;
      const d1 = el("i", "k-drop big", b), d2 = el("i", "k-drop small", b);
      L.appendChild(b);
      const bw = box.offsetWidth, bh = box.offsetHeight;
      let left = Math.max(20, Math.min(1900 - bw, hd.x - bw / 2));
      put(box, left, hd.y - 56 - bh, null, null);
      put(d1, hd.x - 12, hd.y - 41 - 12, 24, 24); put(d2, hd.x - 7, hd.y - 19 - 7, 14, 14);
      b.style.transformOrigin = hd.x + "px " + hd.y + "px";
      requestAnimationFrame(() => b.classList.add("on"));
      bub = b; clearTimeout(bubT);
      bubT = setTimeout(() => { b.classList.remove("on"); b.classList.add("off"); setTimeout(() => b.remove(), 300); if (bub === b) bub = null; }, 5200 + text.length * 90);
    }
    let nextBub = Date.now() + 5000;
    function bubbleTick() {
      if (Date.now() < nextBub || panelOpen() || talkOpen()) return;
      nextBub = Date.now() + 22000 + Math.random() * 40000;
      const who = Math.floor(Math.random() * P.heads.length); showBubble(pickLine(now(), who), who);
    }
    // 손님 누르기: 맨 앞 파란 물고기는 물어볼 것 고르기, 다른 손님은 바로 한마디
    P.heads.forEach((hd, k) => {
      const h = el("div", "k-hot round", L);
      if (k === 0) { put(h, hd.x - 60, hd.y - 10, 120, 130); h.title = "말 걸어 보기"; }
      else { put(h, hd.x - 55, hd.y - 10, 110, 120); h.title = ""; }
      h.addEventListener("click", (e) => {
        e.stopPropagation();
        if (k === 0) return askMenu();
        showBubble(pickLine(now(), k), k); nextBub = Date.now() + 25000 + Math.random() * 30000;
      });
    });

    // ── 패널 (설정 · 일지) ──
    let panel = null;
    const panelOpen = () => !!panel;
    function closePanel() { if (!panel) return; const p = panel; panel = null; p.classList.remove("on"); setTimeout(() => p.remove(), 220); keyboard(false); }
    function makePanel(x, y, w, cls) {
      closePanel();
      const p = el("div", "k-panel " + (cls || ""), L); put(p, x, y, w, null);
      p.addEventListener("pointerdown", (e) => e.stopPropagation());
      requestAnimationFrame(() => p.classList.add("on"));
      panel = p; return p;
    }
    const kbIn = (inp) => inp.addEventListener("pointerdown", async (e) => { if (document.activeElement === inp) return; e.preventDefault(); await keyboard(true); inp.focus(); if (inp.select && inp.type !== "time") try { inp.select(); } catch (er) {} });

    function openSettings() {
      const p = makePanel(1170, 290, 640, "k-set");
      const draw = () => {
        const m = cfg.mode, s = sched();
        p.innerHTML = "";
        el("div", "k-ph", p, "계산대 설정");
        const mode = el("div", "k-seg", p);
        for (const [v, t] of [["work", "직장인"], ["school", "학생"]]) {
          const b = el("button", m === v ? "on" : "", mode, t); b.type = "button";
          b.onclick = () => { cfg.mode = v; saveCfg(); draw(); tick(true); };
        }
        const grid = el("div", "k-grid", p);
        const field = (label, inp) => { const l = el("label", "", grid); el("b", "", l, label); l.appendChild(inp); return inp; };
        const tm = (key) => { const i = document.createElement("input"); i.type = "time"; i.value = s[key]; kbIn(i); i.onchange = () => { s[key] = i.value || s[key]; saveCfg(); tick(true); }; return i; };
        if (m === "work") {
          field("출근", tm("start")); field("퇴근", tm("end"));
          const l = el("label", "wide", grid); el("b", "", l, "점심"); const a = tm("lunchStart"), b = tm("lunchEnd"); l.append(a, el("span", "k-sep", null, "~"), b);
          const sal = document.createElement("input"); sal.type = "text"; sal.inputMode = "numeric"; sal.value = won(s.salary); kbIn(sal);
          sal.oninput = () => { const v = Number(sal.value.replace(/[^0-9]/g, "")) || 0; s.salary = v; saveCfg(); tick(true); };
          sal.onblur = () => { sal.value = won(s.salary); };
          field("월급 (원)", sal);
          const pd = document.createElement("input"); pd.type = "number"; pd.min = 1; pd.max = 31; pd.value = s.payday; kbIn(pd);
          pd.onchange = () => { s.payday = Math.max(1, Math.min(31, Number(pd.value) || 25)); saveCfg(); };
          field("월급날 (매달)", pd);
        } else {
          field("수업 시작", tm("start")); field("수업 끝", tm("end"));
          const l = el("label", "wide", grid); el("b", "", l, "점심"); const a = tm("lunchStart"), b = tm("lunchEnd"); l.append(a, el("span", "k-sep", null, "~"), b);
        }
        const dl = el("label", "wide", grid); el("b", "", dl, m === "work" ? "일하는 날" : "수업 있는 날");
        const days = el("span", "k-days", dl);
        DAYS.forEach((t, k) => { const b = el("button", s.workdays.includes(k) ? "on" : "", days, t); b.type = "button"; b.onclick = () => { const i = s.workdays.indexOf(k); if (i < 0) s.workdays.push(k); else s.workdays.splice(i, 1); s.workdays.sort(); saveCfg(); b.classList.toggle("on", i < 0); tick(true); }; });
        el("div", "k-hint", p, m === "work" ? "위 화면 = 오늘 번 돈 · 아래 화면 = 퇴근까지 남은 시간" : "위 화면 = 오늘 공부한 시간 (위 화면을 누르면 공부 시작 · 멈춤) · 아래 화면 = 오늘 수업 남은 시간");
        const btns = el("div", "k-btns", p); const ok = el("button", "primary", btns, "닫기"); ok.type = "button"; ok.onclick = closePanel;
      };
      draw();
    }

    // 책 = 퇴근 일지 (직장인) · 공부 일지 (학생)
    const bookHot = el("div", "k-hot round", L); put(bookHot, P.book.cx - P.book.rx, P.book.cy - P.book.ry, P.book.rx * 2, P.book.ry * 2);
    bookHot.title = "일지 열기";
    bookHot.addEventListener("click", (e) => { e.stopPropagation(); openDiary(0); });
    function openDiary(back) {
      back = back || 0;
      const d = now(), day = new Date(d.getFullYear(), d.getMonth(), d.getDate() - back), key = dkey(day), school = cfg.mode === "school";
      const p = makePanel(110, 300, 600, "k-diary");
      const head = el("div", "k-ph", p, school ? "공부 일지" : "퇴근 일지");
      const nav = el("div", "k-nav", p);
      const prev = el("button", "", nav, "‹"); prev.type = "button"; prev.onclick = () => openDiary(Math.min(back + 1, 365));
      el("span", "k-date", nav, `${day.getMonth() + 1}월 ${day.getDate()}일 (${DAYS[day.getDay()]})${back === 0 ? " · 오늘" : ""}`);
      const next = el("button", "", nav, "›"); next.type = "button"; next.disabled = back === 0; next.onclick = () => openDiary(Math.max(0, back - 1));
      const info = el("div", "k-info", p);
      if (school) {
        const sec = back === 0 ? studySec(d) : (store.get("studylog", {})[key] || 0);
        info.textContent = "공부한 시간 " + hms(sec);
      } else {
        const s = cfg.work;
        if (back === 0) { const st = W.status(s, d); info.textContent = st.phase === "off" ? "오늘은 쉬는 날" : "오늘 번 돈 " + won(st.earned) + "원 · 퇴근 " + s.end; }
        else { const lg = store.get("earnlog", {}); info.textContent = lg[key] != null ? "번 돈 " + won(lg[key]) + "원" : ""; }
      }
      const logs = store.get("diary", {});
      const ta = el("textarea", "k-ta", p); ta.value = logs[key] || ""; ta.maxLength = 400; ta.spellcheck = false;
      ta.placeholder = school ? "오늘 공부한 것 · 느낀 점을 적어 보세요" : "오늘 하루는 어땠나요? 한 줄이라도 적어 보세요";
      kbIn(ta);
      ta.addEventListener("input", () => { const lg = store.get("diary", {}); if (ta.value.trim()) lg[key] = ta.value; else delete lg[key]; store.set("diary", lg); });
      ta.addEventListener("blur", () => setTimeout(() => { if (!document.activeElement || !document.activeElement.closest || !document.activeElement.closest(".k-panel, .k-row")) keyboard(false); }, 50));
      const btns = el("div", "k-btns", p); const ok = el("button", "primary", btns, "닫기"); ok.type = "button"; ok.onclick = closePanel;
    }
    host.addEventListener("pointerdown", (e) => { if (panel && !e.target.closest(".k-panel")) closePanel(); if (talkEl && !e.target.closest(".k-tbox")) closeTalk(); });
    addEventListener("keydown", (e) => { if (e.key === "Escape") { if (panel) closePanel(); if (talkEl) closeTalk(); } });


    // ── 파란 물고기에게 물어보기 (오늘 날짜 · 날씨) ──
    const HOLI = {   // 공휴일 (우주항공청 월력요항 기준) — 해가 바뀌면 여기에 더해요
      "2026-12-25": "성탄절",
      "2027-01-01": "신정", "2027-02-06": "설날", "2027-02-07": "설날", "2027-02-08": "설날", "2027-02-09": "대체공휴일",
      "2027-03-01": "삼일절", "2027-05-01": "노동절", "2027-05-03": "대체공휴일", "2027-05-05": "어린이날", "2027-05-13": "부처님오신날",
      "2027-06-06": "현충일", "2027-07-17": "제헌절", "2027-07-19": "대체공휴일", "2027-08-15": "광복절", "2027-08-16": "대체공휴일",
      "2027-09-14": "추석", "2027-09-15": "추석", "2027-09-16": "추석", "2027-10-03": "개천절", "2027-10-04": "대체공휴일",
      "2027-10-09": "한글날", "2027-10-11": "대체공휴일", "2027-12-25": "성탄절", "2027-12-27": "대체공휴일",
    };
    const WMO = { 0: "맑음", 1: "대체로 맑음", 2: "구름 조금", 3: "흐림", 45: "안개", 48: "안개", 51: "약한 이슬비", 53: "이슬비", 55: "이슬비",
      56: "어는 비", 57: "어는 비", 61: "약한 비", 63: "비", 65: "강한 비", 66: "어는 비", 67: "어는 비", 71: "약한 눈", 73: "눈", 75: "많은 눈",
      77: "싸락눈", 80: "소나기", 81: "소나기", 82: "강한 소나기", 85: "눈", 86: "많은 눈", 95: "천둥번개", 96: "천둥번개", 99: "천둥번개" };
    const ie = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? "이에요" : "예요"; };
    const eun = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? "은" : "는"; };
    let talkEl = null, talkId = 0;
    const talkOpen = () => !!talkEl;
    function closeTalk() { if (!talkEl) return; const t = talkEl; talkEl = null; talkId++; t.classList.remove("on"); t.classList.add("off"); setTimeout(() => t.remove(), 280); keyboard(false); }
    function talk(text, buttons, form) {
      if (bub) { bub.remove(); bub = null; }
      closePanel(); talkId++;
      const hd = P.heads[0], fresh = !talkEl;
      const t = talkEl || el("div", "k-bub k-talk", L);
      t.innerHTML = "";
      const box = el("div", "k-bbox k-tbox", t);
      box.addEventListener("pointerdown", (e) => e.stopPropagation()); box.addEventListener("click", (e) => e.stopPropagation());
      el("div", "k-ttxt", box).textContent = text;
      if (form) form(el("div", "k-tform", box));
      if (buttons && buttons.length) {
        const bs = el("div", "k-tbtns", box);
        for (const [label, fn, cls] of buttons) { const b = el("button", cls || "", bs, label); b.type = "button"; b.onclick = (e) => { e.stopPropagation(); fn(); }; }
      }
      const d1 = el("i", "k-drop big", t), d2 = el("i", "k-drop small", t);
      const bw = box.offsetWidth, bh = box.offsetHeight;
      put(box, Math.max(20, Math.min(1900 - bw, hd.x - bw / 2)), hd.y - 56 - bh, null, null);
      put(d1, hd.x - 12, hd.y - 41 - 12, 24, 24); put(d2, hd.x - 7, hd.y - 19 - 7, 14, 14);
      t.style.transformOrigin = hd.x + "px " + hd.y + "px";
      if (fresh) { talkEl = t; requestAnimationFrame(() => t.classList.add("on")); }
    }
    const again = ["다른 거 물어보기", () => askMenu()], bye = ["고마워요", () => closeTalk()];
    function askMenu() {
      const school = cfg.mode === "school";
      talk("뭐가 궁금하세요?", [["오늘 날짜", askDate], ["오늘 날씨", askWeather], [school ? "수업 끝까지" : "퇴근까지", askEnd], ["오늘 할 일", askTodo],
        ["메뉴 추천", askMenuPick], ["타이머", timerMenu], ["응원 한마디", askCheer], ["더 보기 ›", askMenu2, "primary"], ["괜찮아요", () => closeTalk(), "k-quiet"]]);
    }
    function askMenu2() {
      const school = cfg.mode === "school";
      talk("이런 것도 물어볼 수 있어요!", [["내일 날씨", askTomorrow], ["다음 쉬는 날", askOff], ["오늘은 무슨 날", askSpecial], [school ? "이번 주 공부" : "이번 달 번 돈", askMonth],
        ["오늘의 운세", askFortune], ["넌센스 퀴즈", askQuiz], ["골라 줘", askPick], ["스트레칭", askStretch], ["너는 누구야?", askWho],
        ["‹ 처음으로", askMenu, "primary"], ["괜찮아요", () => closeTalk(), "k-quiet"]]);
    }
    const again2 = ["다른 거 물어보기", () => askMenu2()];
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const seedOf = (str) => { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
    // 다음 쉬는 날 (쉬는 요일 + 공휴일)
    function isOff(day) { return !sched().workdays.includes(day.getDay()) || !!HOLI[dkey(day)]; }
    function askOff() {
      const d = now(), today = new Date(d.getFullYear(), d.getMonth(), d.getDate()), school = cfg.mode === "school";
      if (isOff(today)) {
        let n = 0; const t = new Date(today); while (n < 30 && isOff(t)) { t.setDate(t.getDate() + 1); n++; }
        return talk(`오늘은 쉬는 날이에요! ${n > 1 ? `${n}일 동안 쉬고 ` : ""}${t.getMonth() + 1}월 ${t.getDate()}일 ${DAYS[t.getDay()]}요일에 다시 ${school ? "학교 가요" : "출근해요"}.`, [again2, bye]);
      }
      const t = new Date(today); let n = 0; while (n < 60 && !isOff(t)) { t.setDate(t.getDate() + 1); n++; }
      const why = HOLI[dkey(t)] ? ` (${HOLI[dkey(t)]})` : "";
      const hol = HOLI[dkey(t)], ra = hol ? `${hol}${ie(hol) === "이에요" ? "이라" : "라"} ` : "";
      talk(n === 1 ? `내일은 ${ra}쉬는 날이에요! 오늘만 버티면 돼요!` : `다음 쉬는 날은 ${t.getMonth() + 1}월 ${t.getDate()}일 ${DAYS[t.getDay()]}요일${why}, ${n}일 남았어요. ${school ? "학교" : "출근"} ${n}일만 더 힘내요!`, [again2, bye]);
    }
    // 오늘은 무슨 날
    const SPECIAL = { "01-01": "새해 첫날", "02-14": "밸런타인데이", "03-01": "삼일절", "03-14": "화이트데이", "04-01": "만우절", "04-05": "식목일",
      "05-05": "어린이날", "05-08": "어버이날", "05-15": "스승의 날", "06-06": "현충일", "07-17": "제헌절", "08-15": "광복절", "10-03": "개천절",
      "10-09": "한글날", "10-31": "핼러윈", "11-11": "빼빼로데이", "12-24": "크리스마스 이브", "12-25": "크리스마스", "12-31": "한 해의 마지막 날" };
    function specialOf(day) { return HOLI[dkey(day)] && HOLI[dkey(day)] !== "대체공휴일" ? HOLI[dkey(day)] : SPECIAL[pad(day.getMonth() + 1) + "-" + pad(day.getDate())]; }
    function askSpecial() {
      const d = now(), today = new Date(d.getFullYear(), d.getMonth(), d.getDate()), sp = specialOf(today);
      let t = sp ? `오늘은 ${sp}${ie(sp)}!` : "오늘은 특별한 날은 아니지만, 그래서 더 소중한 평범한 날이에요.";
      const n = new Date(today); let k = 0; do { n.setDate(n.getDate() + 1); k++; } while (k < 370 && !specialOf(n));
      if (k < 370) t += ` 다음은 ${n.getMonth() + 1}월 ${n.getDate()}일 ${specialOf(n)}, ${k === 1 ? "바로 내일이에요!" : k + "일 남았어요."}`;
      talk(t, [again2, bye]);
    }
    // 이번 달 번 돈 (직장인) · 이번 주 공부 시간 (학생)
    function askMonth() {
      const d = now();
      if (cfg.mode === "school") {
        const lg = store.get("studylog", {}), wd = d.getDay(), mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((wd + 6) % 7));
        let sec = 0; for (let k = 0; k < 7; k++) { const x = new Date(mon); x.setDate(mon.getDate() + k); if (x > d) break; sec += dkey(x) === dkey(d) ? studySec(d) : (lg[dkey(x)] || 0); }
        return talk(sec < 60 ? "이번 주는 아직 공부 기록이 없어요. 위 화면을 눌러서 공부를 시작해 보세요!" : `이번 주에 ${hm(sec / 60)} 공부했어요! 오늘은 ${hm(studySec(d) / 60)}${ie(hm(studySec(d) / 60))}.`, [again2, bye]);
      }
      const sc = cfg.work, st = W.status(sc, d), perDay = st.hourly * st.dailyHours; let sum = 0, done = 0;
      for (let k = 1; k < d.getDate(); k++) if (sc.workdays.includes(new Date(d.getFullYear(), d.getMonth(), k).getDay())) { sum += perDay; done++; }
      const total = W.monthWorkdays(d, sc.workdays);
      talk(`이번 달 지금까지 ${won(sum + st.earned)}원 벌었어요! 시급은 ${won(st.hourly)}원, 하루 일하면 ${won(perDay)}원이에요. 이번 달 일하는 날 ${total}일 중 ${done + (st.phase === "off" ? 0 : 1)}일째예요.`, [again2, bye]);
    }
    // 오늘의 운세 (하루 동안은 같은 운세)
    const FORTUNE = ["오늘은 뭘 해도 술술 풀리는 날이에요!", "작은 행운이 찾아올 거예요. 주변을 잘 살펴봐요!", "조금 느긋하게 가도 괜찮은 날이에요.",
      "오랜만에 반가운 연락이 올지도 몰라요.", "맛있는 걸 먹으면 운이 더 좋아지는 날이에요!", "오늘 시작한 일은 끝까지 잘될 거예요.",
      "실수해도 금방 만회할 수 있는 날이에요.", "웃으면 복이 와요! 많이 웃어요~", "생각지도 못한 칭찬을 들을지도 몰라요!", "미뤄 둔 일을 끝내기 딱 좋은 날이에요."];
    const LUCK_C = ["빨강", "주황", "노랑", "초록", "하늘색", "파랑", "보라", "분홍", "하양"];
    const LUCK_I = ["크래비 패티", "켈프 쉐이크", "연필", "동전", "손수건", "우산", "텀블러", "머리끈", "초콜릿"];
    function askFortune() {
      const h = seedOf("fortune" + dkey(now()));
      const item = LUCK_I[(h >>> 12) % LUCK_I.length];
      talk(`${FORTUNE[h % FORTUNE.length]} 행운의 색은 ${LUCK_C[(h >>> 4) % LUCK_C.length]}, 행운의 숫자는 ${1 + ((h >>> 8) % 9)}, 행운의 물건은 ${item}${ie(item)}!`, [again2, bye]);
    }
    // 넌센스 퀴즈
    const QUIZ = [["세상에서 가장 뜨거운 바다는?", "열바다! (열받아)"], ["왕이 넘어지면?", "킹콩! (King + 쿵)"], ["소가 웃는 소리는?", "우하하!"],
      ["아몬드가 죽으면?", "다이아몬드!"], ["바나나가 웃으면?", "바나나킥!"], ["물고기 중에 가장 학벌이 좋은 물고기는?", "고등어! (고등학교 나온 어?)"],
      ["세상에서 제일 쉬운 숫자는?", "190,000! (쉽구만)"], ["도둑이 가장 싫어하는 아이스크림은?", "누가바! (누가 봐?)"], ["깨가 죽으면?", "주근깨!"],
      ["자동차를 톡 치면?", "카톡!"], ["오리가 얼면?", "언덕! (언 duck)"], ["왕이 궁에 들어가기 싫을 때 하는 말은?", "궁시렁궁시렁!"],
      ["개가 사람을 가르치면?", "개인지도!"], ["세상에서 가장 착한 사자는?", "자원봉사자!"], ["가장 지루한 중학교는?", "로딩중!"]];
    let lastQ = -1;
    function askQuiz() {
      let i; do { i = Math.floor(Math.random() * QUIZ.length); } while (i === lastQ && QUIZ.length > 1); lastQ = i;
      talk("넌센스 퀴즈! " + QUIZ[i][0], [["정답 보기", () => talk(`정답은… ${QUIZ[i][1]}`, [["다른 문제", askQuiz, "primary"], again2, bye]), "primary"], ["다른 문제", askQuiz], again2]);
    }
    // 골라 줘 (할까 말까 · 동전 · 주사위)
    function askPick() {
      talk("고민되는 거 있어요? 제가 골라 드릴게요!", [["할까 말까", () => talk(pick(["해요! 지금이 딱이에요.", "음… 오늘은 참아요.", "고민할 시간에 해 버려요!", "조금만 더 생각해 봐요.", "당연히 해야죠!", "내일 해도 늦지 않아요~"]), [["한 번 더", askPick], again2, bye])],
        ["동전 던지기", () => talk(`동전을 던졌더니… ${Math.random() < 0.5 ? "앞면" : "뒷면"}이 나왔어요!`, [["한 번 더", askPick], again2, bye])],
        ["주사위", () => talk(`주사위를 굴렸더니… ${1 + Math.floor(Math.random() * 6)}이 나왔어요!`.replace(/([2459])이 나왔/, "$1가 나왔"), [["한 번 더", askPick], again2, bye])], again2]);
    }
    // 스트레칭
    const STRETCH = ["목을 천천히 오른쪽, 왼쪽으로 10초씩 기울여 봐요.", "어깨를 귀까지 올렸다가 툭 떨어뜨리기, 5번!", "깍지 끼고 팔을 위로 쭉~ 10초 버텨요.",
      "손목을 천천히 돌려 줘요. 안쪽 5번, 바깥쪽 5번!", "앉은 채로 허리를 왼쪽, 오른쪽으로 살짝 돌려 봐요.", "눈을 감고 20초 쉬어요. 먼 곳을 보면 더 좋아요.",
      "일어나서 기지개 한 번 크게 켜요!", "어깨를 뒤로 크게 5번 돌려 봐요."];
    let lastS = "";
    function askStretch() { const p = STRETCH.filter((x) => x !== lastS), t = pick(p); lastS = t; talk(t, [["하나 더", askStretch], again2, bye]); }
    // 너는 누구야?
    function askWho() {
      talk(pick(["저요? 이 가게 단골이에요! 크래비 패티 먹으러 매일 와요.", "맨날 줄 맨 앞에 서 있는 손님이에요. 궁금한 거 있으면 언제든 저를 눌러 주세요!",
        "주문 기다리는 동안 심심해서요. 저랑 얘기해요!"]), [again2, bye]);
    }
    const hm = (min) => { min = Math.max(0, Math.round(min)); const h = Math.floor(min / 60), m = min % 60; return (h ? h + "시간 " : "") + (h && !m ? "" : m + "분"); };
    const mmss = (sec) => { sec = Math.max(0, Math.ceil(sec)); return Math.floor(sec / 60) + ":" + pad(sec % 60); };
    // 퇴근까지 (직장인) · 수업 끝까지 (학생)
    function askEnd() {
      const d = now(), sc = sched(), st = W.status(sc, d);
      let t;
      if (cfg.mode === "school") {
        const sec = studySec(d), studied = sec >= 60 ? ` 오늘 공부한 시간은 ${hm(sec / 60)}이에요.` : "";
        if (st.phase === "off") t = "오늘은 수업 없는 날이에요! 푹 쉬어요." + studied;
        else if (st.phase === "before") t = `수업 시작까지 ${hm(st.toStart)} 남았어요.`;
        else if (st.phase === "done") t = "오늘 수업 끝! 수고 많았어요." + studied;
        else if (st.phase === "lunch") t = `점심시간이에요! 수업 끝까지 ${hm(st.toEnd)} 남았어요.` + studied;
        else t = `수업 끝까지 ${hm(st.toEnd)} 남았어요! 조금만 더 힘내요.` + studied;
      } else {
        const money = ` 오늘 ${won(st.earned)}원 벌었어요.`, pd = W.daysToPayday(cfg.work.payday, d);
        const pay = pd === 0 ? " 오늘은 월급날이에요!" : ` 월급날까지 ${pd}일!`;
        if (st.phase === "off") t = "오늘은 쉬는 날이에요! 푹 쉬어요." + pay;
        else if (st.phase === "before") t = `출근까지 ${hm(st.toStart)} 남았어요.` + pay;
        else if (st.phase === "done") t = "퇴근 시간이 지났어요. 오늘도 수고 많았어요!" + money + pay;
        else if (st.phase === "lunch") t = `점심시간이에요! 퇴근까지 ${hm(st.toEnd)} 남았어요.` + money;
        else t = `퇴근까지 ${hm(st.toEnd)} 남았어요!` + money + pay;
      }
      talk(t, [again, bye]);
    }
    // 오늘 할 일 (메모판)
    function askTodo() {
      const list = memo.filter((m) => m.t && m.t.trim()), left = list.filter((m) => !m.d);
      let t;
      if (!list.length) t = "메모판에 아직 할 일이 없어요. 메모판 줄을 눌러서 적어 보세요!";
      else if (!left.length) t = `할 일 ${list.length}개를 다 끝냈어요! 정말 대단해요!`;
      else t = `할 일 ${list.length}개 중에 ${list.length - left.length}개 했어요. 남은 건 ${left.slice(0, 3).map((m) => "'" + m.t.trim() + "'").join(", ")}${left.length > 3 ? ` 외 ${left.length - 3}개` : ""}예요.`;
      talk(t, [again, bye]);
    }
    // 메뉴 추천 (시간 따라 아침 · 점심 · 저녁 · 야식)
    const FOOD = {
      아침: ["토스트", "김밥", "샌드위치", "누룽지", "시리얼", "죽", "베이글", "계란밥"],
      점심: ["김치찌개", "된장찌개", "제육볶음", "돈가스", "비빔밥", "냉면", "짜장면", "짬뽕", "칼국수", "국밥", "쌀국수", "카레", "덮밥", "순두부찌개"],
      저녁: ["삼겹살", "닭갈비", "부대찌개", "마라탕", "초밥", "파스타", "감자탕", "샤부샤부", "보쌈", "갈비찜"],
      야식: ["치킨", "라면", "떡볶이", "족발", "피자", "만두", "순대"],
    };
    let lastFood = "";
    function askMenuPick() {
      const h = now().getHours() + now().getMinutes() / 60;
      const meal = h < 10.5 ? "아침" : h < 15 ? "점심" : h < 21 ? "저녁" : "야식";
      const pool = FOOD[meal].filter((f) => f !== lastFood); const f = pool[Math.floor(Math.random() * pool.length)]; lastFood = f;
      const tail = Math.random() < 0.25 ? " 아니면… 역시 크래비 패티죠!" : "";
      talk(`오늘 ${meal}은 ${f} 어때요?${tail}`, [["다른 메뉴", askMenuPick], again, bye]);
    }
    // 응원 한마디
    const CHEER = {
      work: ["오늘도 잘하고 있어요!", "커피 한 잔 하고 천천히 해요~", "조금만 더 힘내요, 퇴근이 기다리고 있어요!", "물 한 잔 마시고 기지개 한 번 켜요!",
        "실수해도 괜찮아요, 내일 또 하면 돼요.", "오늘 하루도 정말 수고 많아요!", "잠깐 창밖 보면서 쉬었다 해요~", "당신 덕분에 오늘도 가게가 잘 돌아가요!"],
      school: ["오늘 공부한 만큼 내일이 쉬워져요!", "잠깐 쉬었다 해도 괜찮아요~", "할 수 있어요, 화이팅!", "물 한 잔 마시고 기지개 한 번 켜요!",
        "어려운 건 천천히 하면 돼요.", "오늘도 정말 수고 많아요!", "조금씩 하다 보면 꼭 늘어요!", "모르는 건 물어보면 돼요, 부끄러운 거 아니에요!"],
    };
    let lastCheer = "";
    function askCheer() {
      const pool = CHEER[cfg.mode === "school" ? "school" : "work"].filter((c) => c !== lastCheer); const c = pool[Math.floor(Math.random() * pool.length)]; lastCheer = c;
      talk(c, [["한마디 더", askCheer], again, bye]);
    }
    // 타이머 (다 되면 파란 물고기가 알려 줘요)
    let timer = store.get("timer", null);
    function startTimer(min, label) {
      timer = { end: Date.now() + min * 60000, min, label: label || min + "분" }; store.set("timer", timer);
      talk(`${timer.label} 타이머 시작할게요! 다 되면 알려 드릴게요.`, [["멈추기", stopTimer], bye]);
    }
    function stopTimer() { timer = null; store.set("timer", null); talk("타이머를 멈췄어요.", [again, bye]); }
    function timerMenu() {
      if (timer && timer.end > Date.now()) return talk(`${timer.label} 타이머 진행 중이에요. ${mmss((timer.end - Date.now()) / 1000)} 남았어요.`, [["멈추기", stopTimer], again, bye]);
      let inp;
      const custom = () => { const v = Math.round(Number(inp.value)); if (v > 0) { keyboard(false); startTimer(Math.min(600, v)); } };
      talk("몇 분 뒤에 알려 드릴까요?", [["5분", () => startTimer(5)], ["10분", () => startTimer(10)], ["25분 집중", () => startTimer(25, "25분 집중")], ["시작", custom, "primary"], again], (f) => {
        const row = el("label", "k-trow", f); inp = el("input", "", row); inp.type = "number"; inp.min = 1; inp.max = 600; inp.value = 15; el("span", "", row, "분");
        kbIn(inp); inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); custom(); } });
      });
    }
    let actx = null;
    function chime() {
      try {
        actx = actx || new (window.AudioContext || window.webkitAudioContext)();
        [[880, 0], [1318.5, 0.18], [1760, 0.36]].forEach(([f, t0]) => {
          const g = actx.createGain(), os = actx.createOscillator(); os.type = "sine"; os.frequency.value = f;
          const t = actx.currentTime + t0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
          os.connect(g).connect(actx.destination); os.start(t); os.stop(t + 1);
        });
      } catch (e) {}
    }
    function timerTick() {
      if (!timer || Date.now() < timer.end) return;
      const tm = timer; timer = null; store.set("timer", null);
      if (Date.now() - tm.end > 10 * 60000) return;        // 꺼져 있던 동안 끝난 건 조용히 넘어가요
      chime(); talk(`띵동! ${tm.label} 다 됐어요!`, [["한 번 더", () => startTimer(tm.min || 5, tm.label)], bye]);
    }
    function askDate() {
      const d = now(), today = new Date(d.getFullYear(), d.getMonth(), d.getDate()), key = dkey(d), hol = HOLI[key];
      let s = `오늘은 ${d.getMonth() + 1}월 ${d.getDate()}일 ${DAYS[d.getDay()]}요일이에요.`;
      if (hol) s += ` 오늘은 ${hol}이에요!`;
      const nk = Object.keys(HOLI).filter((k) => k > key).sort()[0];
      if (nk) {
        const [y, m, dd] = nk.split("-").map(Number), diff = Math.round((new Date(y, m - 1, dd) - today) / 86400000);
        s += diff === 1 ? ` 내일은 ${HOLI[nk]}이에요!` : ` 다음 공휴일 ${HOLI[nk]}(${m}월 ${dd}일 ${DAYS[new Date(y, m - 1, dd).getDay()]})까지 ${diff}일 남았어요.`;
      }
      const left = Math.round((new Date(d.getFullYear() + 1, 0, 1) - today) / 86400000) - 1;
      s += left > 0 ? ` 올해는 ${left}일 남았어요.` : " 오늘이 올해 마지막 날이에요!";
      talk(s, [again, bye]);
    }
    let city = store.get("city", null);      // 처음 날씨를 물을 때 지역을 골라요
    const CITIES = [["서울", 37.5665, 126.978], ["인천", 37.4563, 126.7052], ["수원", 37.2636, 127.0286], ["춘천", 37.8813, 127.7298],
      ["강릉", 37.7519, 128.8761], ["대전", 36.3504, 127.3845], ["청주", 36.6424, 127.489], ["세종", 36.48, 127.289],
      ["전주", 35.8242, 127.148], ["광주", 35.1595, 126.8526], ["대구", 35.8714, 128.6014], ["울산", 35.5384, 129.3114],
      ["부산", 35.1796, 129.0756], ["창원", 35.2279, 128.6811], ["제주", 33.4996, 126.5312]];
    function setCity(c) { city = c; store.set("city", city); store.set("wx", null); askWeather(); }
    function cityPick() {
      talk(city ? `지금은 ${city.name} 날씨를 알려 드려요. 어느 지역으로 바꿀까요?` : "어느 지역 날씨를 알려 드릴까요?",
        CITIES.map(([n, la, lo]) => [n, () => setCity({ name: n, lat: la, lon: lo }), city && city.name === n ? "on" : ""]).concat([["직접 적기", cityForm, "primary"]]));
    }
    async function getWx() {
      const c = store.get("wx", null);
      if (c && c.tm && c.city === city.name && Date.now() - c.at < 30 * 60000) return c;
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,weather_code` +
        "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=2";
      const r = await fetch(url); if (!r.ok) throw new Error("날씨 " + r.status);
      const j = await r.json();
      const w = { at: Date.now(), city: city.name, t: j.current.temperature_2m, code: j.current.weather_code,
        hi: j.daily.temperature_2m_max[0], lo: j.daily.temperature_2m_min[0], rain: j.daily.precipitation_probability_max[0],
        tm: { code: j.daily.weather_code[1], hi: j.daily.temperature_2m_max[1], lo: j.daily.temperature_2m_min[1], rain: j.daily.precipitation_probability_max[1] } };
      store.set("wx", w); return w;
    }
    let wantTomorrow = false;
    function askTomorrow() { wantTomorrow = true; askWeather(); }
    async function askWeather() {
      if (!city) return cityPick();
      const tmr = wantTomorrow; wantTomorrow = false;
      talk("날씨 알아볼게요…", []); const id = talkId;
      let w = null, sample = false;
      try { w = await getWx(); } catch (e) { if (o.sampleWeather) { w = Object.assign({ city: city.name }, o.sampleWeather); sample = true; } }
      if (id !== talkId || !talkEl) return;
      if (!w) return talk("날씨를 못 불러왔어요… 인터넷 연결을 확인해 주세요.", [["지역 바꾸기", cityPick], again, bye]);
      let s;
      if (tmr && w.tm) {
        const m = w.tm;
        s = `내일 ${w.city}${eun(w.city)} ${WMO[m.code] || "알 수 없는 날씨"}, 최고 ${Math.round(m.hi)}℃ · 최저 ${Math.round(m.lo)}℃, 비 올 확률 ${m.rain == null ? 0 : m.rain}%예요.`;
        const diff = Math.round(m.hi - w.hi);
        if (diff >= 3) s += ` 오늘보다 ${diff}℃ 따뜻해요.`; else if (diff <= -3) s += ` 오늘보다 ${-diff}℃ 추워요.`;
        if ((m.rain || 0) >= 50) s += " 내일은 우산 꼭 챙기세요!"; else if (m.lo <= -5) s += " 따뜻하게 입고 나가요!";
      } else {
        s = `지금 ${w.city}${eun(w.city)} ${WMO[w.code] || "알 수 없는 날씨"}, ${Math.round(w.t)}℃예요. 오늘 최고 ${Math.round(w.hi)}℃ · 최저 ${Math.round(w.lo)}℃, 비 올 확률 ${w.rain == null ? 0 : w.rain}%.`;
        if ((w.rain || 0) >= 50) s += " 우산 꼭 챙기세요!";
        else if (w.lo <= -5) s += " 많이 추워요, 따뜻하게 입어요!";
        else if (w.hi >= 30) s += " 많이 더워요, 물 자주 마셔요!";
      }
      if (sample) s += " (미리보기라서 예시 날씨예요)";
      talk(s, [[tmr ? "오늘 날씨" : "내일 날씨", tmr ? askWeather : askTomorrow], ["지역 바꾸기", cityPick], again, bye]);
    }
    function cityForm() {
      let inp;
      const find = async () => {
        const q = inp.value.trim(); if (!q) return;
        keyboard(false); talk(`'${q}' 찾아볼게요…`, []); const id = talkId;
        try {
          const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=ko&format=json`);
          const j = await r.json(), h = j.results && j.results[0];
          if (id !== talkId || !talkEl) return;
          if (!h) return talk(`'${q}'${eun(q) === "은" ? "을" : "를"} 못 찾았어요. 다른 이름으로 적어 주세요.`, [["다시 적기", cityForm], ["목록에서 고르기", cityPick]]);
          setCity({ name: h.name, lat: h.latitude, lon: h.longitude });
        } catch (e) { if (id === talkId && talkEl) talk("지금은 지역을 찾을 수 없어요. 인터넷 연결을 확인해 주세요.", [again, bye]); }
      };
      talk("지역 이름을 적어 주세요. (예: 포항, 여수, 김해)", [["찾기", find, "primary"], ["목록에서 고르기", cityPick]], (f) => {
        inp = el("input", "", f); inp.type = "text"; inp.maxLength = 20; inp.value = ""; inp.placeholder = "예: 포항"; inp.spellcheck = false;
        kbIn(inp); inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); find(); } });
      });
    }

    // ── 매 초 ──
    let lastLog = 0;
    function tick(force) {
      const d = now(), h = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
      const [du, ni] = light(h);
      bgDusk.style.opacity = du.toFixed(3); bgNight.style.opacity = ni.toFixed(3);
      for (const im of duImgs) im.style.opacity = du.toFixed(3); for (const im of niImgs) im.style.opacity = ni.toFixed(3);
      lit.style.filter = `brightness(${(1 - 0.42 * ni - 0.1 * du).toFixed(3)})`;
      const s = sched(), st = W.status(s, d), school = cfg.mode === "school";
      // 간판
      let sg;
      if (st.phase === "off" || st.phase === "before" || st.phase === "done") sg = "closed";
      else if (st.phase === "lunch") sg = "lunch";
      else if (st.toEnd <= 10) sg = school ? "schoolout" : "gohome";
      else sg = school ? "class" : "clockin";
      setSign(sg);
      // 계산기 화면
      if (school) {
        drawLcd(top, hms(studySec(d)));
        drawLcd(bot, hms(st.phase === "off" ? 0 : st.toEnd * 60));
        top.c.title = "오늘 공부한 시간 · 누르면 " + (study.run ? "멈춤" : "공부 시작"); bot.c.title = "오늘 수업 남은 시간";
      } else {
        drawLcd(top, won(st.earned)); drawLcd(bot, hms(st.phase === "off" ? 0 : st.toEnd * 60));
        top.c.title = "오늘 번 돈"; bot.c.title = "퇴근까지 남은 시간";
        if (Date.now() - lastLog > 60000) { lastLog = Date.now(); const lg = store.get("earnlog", {}); lg[dkey(d)] = Math.round(st.earned); store.set("earnlog", lg); }
      }
      bubbleTick(); timerTick();
    }
    let toastT = null;
    const tst = el("div", "k-toast", L);
    function say(t) { tst.textContent = t; tst.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => tst.classList.remove("on"), 2400); }
    tick(true); setInterval(tick, 1000);
    return { tick, openSettings, openDiary, showBubble, askMenu, cfg: () => cfg, light };
  }
  window.Krusty = { mount, P };
})();
