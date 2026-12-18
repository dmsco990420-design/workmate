// 먼작귀 바탕화면 — 스킨 화면 (시계 · 비눗방울 아이콘 · 꾸미기 · 시간대별 하늘)
(() => {
  "use strict";
  const S = window.SKIN;
  const api = window.desk || null;          // 윈도우 앱에서만 있음 (미리보기에서는 없음)
  const $ = (id) => document.getElementById(id);
  const stage = $("stage");
  const BASE = "skin/";
  const KEY = "deskmate.v1";

  // ── 저장 ─────────────────────────────────────────
  let store = {};
  try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { store = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); return true; } catch { return false; } };
  let saveTimer;
  const saveSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(save, 400); };
  const uid = () => "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const defaultItems = () => S.layout.map((l) => ({ id: uid(), type: l.type, x: l.x, y: l.y, s: l.s || 1, f: !!l.f, ...(l.z != null ? { z: l.z } : {}) }));
  if (!Array.isArray(store.items) || store.layoutVersion !== S.layoutVersion) {   // 배경이 바뀌면 기본 배치로
    store.items = defaultItems(); store.layoutVersion = S.layoutVersion; store.widgets = null;
  }
  if (!Array.isArray(store.apps) || store.appsVersion !== S.appsVersion) {   // 기본 아이콘 목록이 바뀌면 새 목록으로
    store.apps = S.apps.map((a) => ({ ...a })); store.appsVersion = S.appsVersion;
  }
  if (!store.memo) store.memo = { lines: [], done: [] };
  // 배경 버전 (일반 · 겨울)
  const VERS = S.versions || [];
  const ver = () => VERS.find((v) => v.id === store.version) || VERS[0] || null;
  const arrange = () => edit && !S.versionOnly;   // 꾸미기에서 물건 옮기기가 되는지
  if (!Array.isArray(store.custom)) store.custom = [];      // 직접 올린 사진 (꾸미기 소품)

  // ── 겨울: 햇살 닿는 눈밭 · 고드름 끝이 가끔 반짝 ──
  function buildGlints() {
    const G = S.glints;
    const lay = document.createElement("div"); lay.id = "glintlayer"; $("stage").appendChild(lay);
    for (let i = 0; i < (G.n || 5); i++) {
      const g = document.createElement("i"); g.className = "glint"; lay.appendChild(g);
      const go = () => {
        const ice = Math.random() < (G.iceShare ?? 0.3), list = ice ? G.icicles : G.pts;
        const [x, y] = list[Math.floor(Math.random() * list.length)], z = (ice ? 18 : 11) + Math.random() * (ice ? 10 : 9);
        Object.assign(g.style, { left: x - z / 2 + "px", top: y - z / 2 + "px", width: z + "px", height: z + "px" });
        const an = g.animate([{ opacity: 0, transform: "scale(.2) rotate(0deg)" }, { opacity: 1, transform: "scale(1) rotate(20deg)", offset: 0.45 }, { opacity: 0, transform: "scale(.3) rotate(40deg)" }],
          { duration: 650 + Math.random() * 500, easing: "ease-in-out", delay: 200 + Math.random() * (G.gap || 2600), fill: "both" });
        an.onfinish = go;
      };
      go();
    }
  }

  // ── 밤 놀거리 공통: 모닥불 · 별똥별 · 반딧불 ──
  let nightNow = 0;
  const inPoly = (x, y, P) => {
    let c = false;
    for (let a = 0, z = P.length - 1; a < P.length; z = a++) {
      if ((P[a][1] > y) !== (P[z][1] > y) && x < ((P[z][0] - P[a][0]) * (y - P[a][1])) / (P[z][1] - P[a][1]) + P[a][0]) c = !c;
    }
    return c;
  };
  // 모닥불: 누르면 불이 붙고, 한 번 더 누르면 장작을 더해 커져요 (최대 3단계). 시간이 지나면 한 단계씩 사그라들어요
  const fire = { lv: 0, next: 0 };
  function buildCampfire() {
    const F = S.campfire, W = F.w, H = W / 2;
    const base = document.createElement("div"); base.id = "firebase";
    Object.assign(base.style, { left: F.x - W / 2 + "px", top: F.y - H * 0.8 + "px", width: W + "px", height: H + "px" });
    const stone = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#fst)" stroke="#262629" stroke-width="2.4" vector-effect="non-scaling-stroke"/>`;
    const ring = [];
    for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2 + 0.2; ring.push([100 + Math.cos(t) * 82, 62 + Math.sin(t) * 22, 15 + (i % 3) * 2.5, 9.5 + (i % 2) * 2, Math.sin(t)]); }
    const back = ring.filter((r) => r[4] < 0).map((r) => stone(...r.slice(0, 4))).join(""), front = ring.filter((r) => r[4] >= 0).map((r) => stone(...r.slice(0, 4))).join("");
    const log = (x, y, w, rot, c1) => `<g transform="rotate(${rot} ${x + w / 2} ${y + 9})"><rect x="${x}" y="${y}" width="${w}" height="18" rx="9" fill="${c1}" stroke="#2b211b" stroke-width="2.4" vector-effect="non-scaling-stroke"/>` +
      `<path d="M${x + 14},${y + 6} h${w * 0.35} M${x + w * 0.45},${y + 12} h${w * 0.3}" stroke="#5b3a20" stroke-width="1.6" opacity=".6"/>` +
      `<ellipse cx="${x + w - 3}" cy="${y + 9}" rx="5.5" ry="8.5" fill="#e2bd86" stroke="#2b211b" stroke-width="2" vector-effect="non-scaling-stroke"/><ellipse cx="${x + w - 3}" cy="${y + 9}" rx="2.4" ry="4" fill="none" stroke="#a87a48" stroke-width="1.2"/></g>`;
    base.innerHTML = `<svg viewBox="0 0 200 100"><defs><radialGradient id="fst" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#b9b9bf"/><stop offset=".6" stop-color="#8b8b93"/><stop offset="1" stop-color="#5c5c66"/></radialGradient></defs>` +
      back + `<ellipse cx="100" cy="64" rx="58" ry="14" fill="#2a2320"/>` + log(52, 46, 104, -14, "#8a5a33") + log(46, 50, 108, 16, "#7a4e2c") + log(70, 54, 70, 2, "#946338") + front + `</svg>`;
    // 불꽃 · 불씨 (불빛이라 시간대 색은 안 덮여요)
    const fl = document.createElement("div"); fl.id = "fireflame";
    const FW = W * 0.62, FH = FW * 1.4;
    Object.assign(fl.style, { left: F.x - FW / 2 + "px", top: F.y - H * 0.22 - FH + "px", width: FW + "px", height: FH + "px" });   // 장작 한가운데에서 피어올라요
    const flame = (sc, c, cls) => `<g class="${cls}"><path transform="translate(50 140) scale(${sc}) translate(-50 -140)" d="M50,6 C58,30 84,50 83,90 C82,118 68,136 50,138 C32,136 18,118 17,90 C16,68 30,56 36,38 C40,54 45,58 48,61 C46,42 44,24 50,6 Z" fill="${c}"/></g>`;
    fl.innerHTML = `<svg viewBox="0 0 100 140" style="overflow:visible"><ellipse cx="50" cy="132" rx="34" ry="8" fill="#ff9b3c" opacity=".55" class="ember"/>` +
      flame(1, "#ff7f2a", "f1") + flame(0.74, "#ffae3a", "f2") + flame(0.46, "#fff1a6", "f3") + `</svg>`;
    const glow = document.createElement("div"); glow.id = "fireglow"; const gin = document.createElement("i"); glow.appendChild(gin);
    const sparks = document.createElement("div"); sparks.id = "firesparks";
    const hit = document.createElement("div"); hit.id = "firehit"; hit.title = "눌러서 불 피우기 · 한 번 더 누르면 장작 더하기";
    Object.assign(hit.style, { left: F.x - W * 0.45 + "px", top: F.y - H * 0.6 - FH * 0.7 + "px", width: W * 0.9 + "px", height: H * 0.75 + FH * 0.7 + "px" });
    $("stage").append(base, fl, sparks, glow, hit);
    // 불꽃이 일렁여요
    fl.querySelectorAll(".f1, .f2, .f3").forEach((g, i) => {
      g.animate([{ transform: "scale(1,1) skewX(0deg)" }, { transform: `scale(${0.94 + i * 0.02},${1.1 - i * 0.03}) skewX(${3 + i}deg)` }, { transform: "scale(1.03,.9) skewX(-3deg)" }, { transform: "scale(1,1) skewX(0deg)" }],
        { duration: 520 + i * 140, iterations: Infinity, easing: "ease-in-out" });
    });
    fl.querySelector(".ember").animate([{ opacity: 0.35 }, { opacity: 0.7 }, { opacity: 0.45 }], { duration: 900, iterations: Infinity, direction: "alternate" });
    gin.animate([{ opacity: 1 }, { opacity: 0.82 }, { opacity: 0.95 }, { opacity: 0.78 }, { opacity: 1 }], { duration: 1300, iterations: Infinity, easing: "ease-in-out" });
    hit.addEventListener("pointerdown", (e) => { e.stopPropagation(); });
    hit.addEventListener("click", (e) => {
      e.stopPropagation();
      setFire(Math.min(3, fire.lv + 1));
      toast(fire.lv === 1 ? "모닥불을 피웠어요" : fire.lv === 2 ? "장작을 더 넣었어요" : "불이 활활 타요");
    });
    setInterval(() => {   // 시간이 지나면 한 단계씩 사그라들기
      if (fire.lv > 0 && Date.now() > fire.next) setFire(fire.lv - 1, true);
    }, 5000);
    setInterval(() => { if (fire.lv > 0 && !document.hidden && Math.random() < 0.25 + fire.lv * 0.22) spark(); }, 140);
    setFire(0, true);
  }
  function setFire(lv, quiet) {
    const F = S.campfire, was = fire.lv;
    fire.lv = lv; fire.next = Date.now() + (F.burnMin || 4) * 60000;
    const sc = [0, 0.5, 0.74, 0.96][lv];
    const fl = $("fireflame");
    fl.style.transform = `scale(${sc})`; fl.style.opacity = lv ? 1 : 0;
    $("firehit").title = lv >= 3 ? "불이 활활 타고 있어요" : lv ? "한 번 더 누르면 장작 더하기" : "눌러서 불 피우기";
    fireGlow();
    if (was > 0 && lv === 0) smoke();
  }
  function fireGlow() {
    const F = S.campfire, g = $("fireglow"); if (!g) return;
    const R = (F.glow || 460) * (0.55 + 0.25 * fire.lv);
    Object.assign(g.style, { left: F.x - R + "px", top: F.y - 40 - R + "px", width: R * 2 + "px", height: R * 2 + "px",
      opacity: fire.lv ? ((fire.lv / 3) * (0.22 + 0.78 * nightNow)).toFixed(3) : 0 });
  }
  function spark() {
    const F = S.campfire, lay = $("firesparks"), z = 2.5 + Math.random() * 3;
    const s = document.createElement("i"); lay.appendChild(s);
    const x = F.x + (Math.random() - 0.5) * F.w * 0.3, y = F.y - F.w * 0.24;
    Object.assign(s.style, { left: x + "px", top: y + "px", width: z + "px", height: z + "px" });
    const up = 90 + fire.lv * 50 + Math.random() * 80, dx = (Math.random() - 0.5) * 70;
    s.animate([{ transform: "translate(0,0)", opacity: 1 }, { transform: `translate(${dx * 0.4}px,${-up * 0.5}px)`, opacity: 0.9, offset: 0.4 }, { transform: `translate(${dx}px,${-up}px) scale(.4)`, opacity: 0 }],
      { duration: 1100 + Math.random() * 900, easing: "ease-out" }).onfinish = () => s.remove();
  }
  function smoke() {   // 불이 꺼질 때 연기가 살짝
    const F = S.campfire, lay = $("firesparks");
    for (let i = 0; i < 4; i++) {
      const m = document.createElement("b"); m.className = "smoke"; const z = 40 + Math.random() * 30; lay.appendChild(m);
      Object.assign(m.style, { left: F.x - z / 2 + (Math.random() - 0.5) * 20 + "px", top: F.y - F.w * 0.3 - z / 2 + "px", width: z + "px", height: z + "px" });
      m.animate([{ transform: "translate(0,0) scale(.5)", opacity: 0 }, { opacity: 0.45, offset: 0.2 }, { transform: `translate(${(Math.random() - 0.3) * 40}px,${-140 - Math.random() * 60}px) scale(1.6)`, opacity: 0 }],
        { duration: 3500 + Math.random() * 1500, delay: i * 500, easing: "ease-out", fill: "both" }).onfinish = () => m.remove();
    }
  }
  // 별똥별: 밤하늘을 누르면 그 자리에서 떨어지고, 가끔 저절로도 지나가요
  function buildShooting() {
    const SS = S.shooting;
    const lay = document.createElement("div"); lay.id = "shootlayer"; $("sky").appendChild(lay);
    const shoot = (x, y) => {
      const L = 180 + Math.random() * 140, dir = Math.random() < 0.5 ? -1 : 1, ang = (dir < 0 ? 180 - (24 + Math.random() * 14) : 24 + Math.random() * 14);
      const el = document.createElement("i"); el.className = "shoot";
      Object.assign(el.style, { left: x - L + "px", top: y - 1.5 + "px", width: L + "px" });
      lay.appendChild(el);
      const dist = 260 + Math.random() * 220;
      el.animate([{ transform: `rotate(${ang}deg) translateX(0px) scaleX(.3)`, opacity: 0 }, { transform: `rotate(${ang}deg) translateX(${dist * 0.2}px) scaleX(1)`, opacity: 1, offset: 0.18 },
        { transform: `rotate(${ang}deg) translateX(${dist}px) scaleX(.8)`, opacity: 0 }], { duration: 850 + Math.random() * 300, easing: "ease-in" }).onfinish = () => el.remove();
    };
    $("stage").addEventListener("pointerdown", (e) => {
      if (edit || e.button !== 0 || nightNow < 0.45) return;
      const t = e.target; if (!t || !["bg", "bgnight", "items", "stage"].includes(t.id)) return;   // 아이콘 · 장난감 등을 누른 게 아닐 때만
      const p = toStage(e.clientX, e.clientY);
      if (inPoly(p.x, p.y, SS.poly)) shoot(p.x, p.y);
    });
    const auto = () => setTimeout(() => {
      if (!document.hidden && nightNow > 0.6) {
        for (let k = 0; k < 30; k++) { const x = 420 + Math.random() * 1100, y = 170 + Math.random() * 250; if (inPoly(x, y, SS.poly)) { shoot(x, y); break; } }
      }
      auto();
    }, ((SS.every || [25, 70])[0] + Math.random() * ((SS.every || [25, 70])[1] - (SS.every || [25, 70])[0])) * 1000);
    auto();
    window.__shoot = shoot;   // 점검용
  }
  // 반딧불: 밤에 숲 쪽과 동굴 입구에서 깜빡이며 떠다니고, 마우스가 가까이 오면 흩어져요
  function buildFireflies() {
    const FF = S.fireflies;
    const lay = document.createElement("div"); lay.id = "flylayer"; $("stage").appendChild(lay);
    const flies = [];
    for (let i = 0; i < (FF.n || 16); i++) {
      const A = FF.areas[i % FF.areas.length], x = A[0] + Math.random() * (A[2] - A[0]), y = A[1] + Math.random() * (A[3] - A[1]);
      const w = document.createElement("div"); w.className = "fly"; Object.assign(w.style, { left: x + "px", top: y + "px" });
      const m = document.createElement("div"); const d = document.createElement("i"); const z = 4 + Math.random() * 3;
      Object.assign(d.style, { width: z + "px", height: z + "px", margin: -z / 2 + "px 0 0 " + -z / 2 + "px" });
      m.appendChild(d); w.appendChild(m); lay.appendChild(w);
      const pts = [[0, 0]]; for (let q = 0; q < 5; q++) pts.push([(Math.random() - 0.5) * 150, (Math.random() - 0.5) * 80]);
      m.animate(pts.map(([dx, dy]) => ({ transform: `translate(${dx.toFixed(0)}px,${dy.toFixed(0)}px)` })), { duration: (16 + Math.random() * 14) * 1000, iterations: Infinity, direction: "alternate", easing: "ease-in-out", delay: -Math.random() * 30000 });
      d.animate([{ opacity: 0.08 }, { opacity: 1, offset: 0.3 }, { opacity: 0.3, offset: 0.55 }, { opacity: 0.95, offset: 0.72 }, { opacity: 0.08 }], { duration: (2.6 + Math.random() * 3) * 1000, iterations: Infinity, delay: -Math.random() * 6000 });
      flies.push({ w, d });
    }
    let pend = null, raf = 0;
    $("stage").addEventListener("pointermove", (e) => {
      if (nightNow < 0.45) return;
      pend = e; if (!raf) raf = requestAnimationFrame(() => {
        raf = 0; const p = toStage(pend.clientX, pend.clientY);
        for (const f of flies) {
          const r = f.d.getBoundingClientRect(), q = toStage(r.left + r.width / 2, r.top + r.height / 2), dx = q.x - p.x, dy = q.y - p.y, dd = Math.hypot(dx, dy);
          if (dd > 150 || f.busy) continue;
          f.busy = true; const ux = dd ? dx / dd : 1, uy = dd ? dy / dd : 0;
          f.w.style.transition = "transform 1.3s cubic-bezier(.2,.8,.3,1)"; f.w.style.transform = `translate(${(ux * 120).toFixed(0)}px,${(uy * 80 - 30).toFixed(0)}px)`;
          setTimeout(() => { f.w.style.transition = "transform 6s ease-in-out"; f.w.style.transform = ""; setTimeout(() => (f.busy = false), 1500); }, 2600);
        }
      });
    });
  }
  // ── 굴리기 놀이: 겨울 = 눈덩이 (굴리면 커지고, 벽에 세게 부딪치면 깨져요) · 일반 = 도토리 (벽에 통통 튀어요) ──
  let toys = [], ballWrap = null, toyRaf = 0, trailCv = null, trailCx = null, trailT = 0, toyCur = null;
  const toyKind = () => (ver() && ver().toy) || null;
  const TC = () => (S.toys && toyKind() && S.toys[toyKind()]) || null;
  const ballOn = () => !!(TC() && !store.ballOff);
  function trailSeg(x0, y0, x1, y1, d, f = 1) {
    // 자국은 진하게 한 번만 그리고(겹쳐도 얼룩 없이), 층 전체를 옅고 흐리게 보여 줘요 (CSS)
    if (!trailCx) return;
    const k = ballK((y0 + y1) / 2), w = Math.max(3, d * k * 0.36 * (0.35 + 0.65 * f)), c = trailCx;
    c.save(); c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = "rgb(118, 130, 170)"; c.lineWidth = w;
    c.beginPath(); c.moveTo(x0, y0 - 2); c.lineTo(x1, y1 - 2); c.stroke(); c.restore();
    if (!trailT) trailT = setInterval(() => {      // 2초마다 조금씩 옅어지기 (몇 분 뒤 사라져요)
      const g = trailCx; g.save(); g.globalCompositeOperation = "destination-out"; g.fillStyle = "rgba(0,0,0,.035)"; g.fillRect(0, 0, S.stage.w, S.stage.h); g.restore();
    }, 2000);
  }
  // 그림 속 눈 더미처럼: 테두리 없이 부드러운 명암 · 붓 자국 질감 · 닿는 곳의 짧은 진한 선
  const TOY_SVG = {
    snowball: '<svg viewBox="-50 -50 100 100"><defs>' +
      '<radialGradient id="sbg" cx="34%" cy="27%" r="82%"><stop offset="0" stop-color="#ffffff"/><stop offset=".36" stop-color="#f8f9fc"/><stop offset=".62" stop-color="#e4e8f1"/><stop offset=".84" stop-color="#c6cde0"/><stop offset="1" stop-color="#a9b2cd"/></radialGradient>' +
      '<linearGradient id="sbrim" x1="0" y1="0" x2="1" y2="1"><stop offset=".45" stop-color="#8f9abd" stop-opacity="0"/><stop offset="1" stop-color="#7f8ab0" stop-opacity=".75"/></linearGradient>' +
      '<filter id="sbtex" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".2" numOctaves="3" seed="9"/><feColorMatrix type="matrix" values="0 0 0 0 .55  0 0 0 0 .6  0 0 0 0 .76  0 0 0 1.6 -.82"/></filter>' +
      '<clipPath id="sbc"><circle r="45"/></clipPath></defs>' +
      '<ellipse cx="14" cy="45" rx="52" ry="9" fill="#6f7aa4" opacity=".34" filter="url(#sbsoft)"/>' +
      '<g filter="url(#sbrough)"><circle r="46" fill="url(#sbg)"/>' +
      '<g clip-path="url(#sbc)"><g class="tx"><rect x="-60" y="-60" width="120" height="120" filter="url(#sbtex)" opacity=".55"/>' +
      '<g fill="none" stroke="#c9d1e4" stroke-width="3" stroke-linecap="round" opacity=".7"><path d="M-24,-14 q8,-5 16,-1"/><path d="M6,12 q7,-4 14,0"/><path d="M-16,26 q6,-3 12,0"/><path d="M12,-30 q5,-3 10,0"/><path d="M-38,6 q4,-4 9,-2"/></g></g></g>' +
      '<circle r="45" fill="none" stroke="url(#sbrim)" stroke-width="3"/></g>' +
      '<g stroke="#2c2f3b" stroke-linecap="round" fill="none" opacity=".72"><path d="M-27,40 q7,6 17,6.4" stroke-width="2.4"/><path d="M5,46 q10,-.4 18,-5" stroke-width="2"/></g></svg>',
    // 도토리: 그림 속 물건처럼 진한 테두리 · 반질반질한 열매 · 거친 모자
    acorn: '<svg viewBox="-50 -50 100 100"><defs>' +
      '<radialGradient id="acn" cx="36%" cy="30%" r="80%"><stop offset="0" stop-color="#e2a564"/><stop offset=".5" stop-color="#b9783e"/><stop offset="1" stop-color="#7d4a22"/></radialGradient>' +
      '<radialGradient id="acp" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#a98962"/><stop offset=".6" stop-color="#806343"/><stop offset="1" stop-color="#5a4229"/></radialGradient>' +
      '<clipPath id="acc"><path d="M-31,-8 C-31,-27 -17,-36 0,-36 C17,-36 31,-27 31,-8 C20,-3 -20,-3 -31,-8 Z"/></clipPath></defs>' +
      '<ellipse cx="12" cy="45" rx="38" ry="7" fill="#2e261f" opacity=".3" filter="url(#sbsoft)"/>' +
      '<g class="tx">' +
      '<path d="M-26,-8 C-27,18 -13,38 0,44 C13,38 27,18 26,-8 Z" fill="url(#acn)" stroke="#2b211b" stroke-width="2.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>' +
      '<path d="M-14,4 C-15,16 -9,27 -3,32" fill="none" stroke="#fff3df" stroke-width="4" stroke-linecap="round" opacity=".45"/>' +
      '<path d="M-31,-8 C-31,-27 -17,-36 0,-36 C17,-36 31,-27 31,-8 C20,-3 -20,-3 -31,-8 Z" fill="url(#acp)"/>' +
      '<g clip-path="url(#acc)" stroke="#4a3520" stroke-width="1.6" opacity=".55"><path d="M-40,-40 L20,20 M-28,-40 L32,20 M-16,-40 L44,20 M-52,-40 L8,20 M-4,-40 L56,20"/><path d="M40,-40 L-20,20 M28,-40 L-32,20 M16,-40 L-44,20 M52,-40 L-8,20 M4,-40 L-56,20"/></g>' +
      '<path d="M-31,-8 C-31,-27 -17,-36 0,-36 C17,-36 31,-27 31,-8 C20,-3 -20,-3 -31,-8 Z" fill="none" stroke="#2b211b" stroke-width="2.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>' +
      '<path d="M-1,-35 C0,-41 2,-44 6,-46" fill="none" stroke="#2b211b" stroke-width="4.5" stroke-linecap="round"/><path d="M-1,-35 C0,-41 2,-44 6,-46" fill="none" stroke="#7d5a38" stroke-width="2" stroke-linecap="round"/>' +
      '</g></svg>',
  };
  function buildToys() {
    const lay = document.createElement("div"); lay.id = "snowlayer"; $("stage").appendChild(lay);
    const fdef = document.createElement("div"); fdef.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    fdef.innerHTML = '<svg width="0" height="0"><filter id="sbnight" color-interpolation-filters="sRGB"><feColorMatrix id="sbnightm" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"/></filter>' +
      '<filter id="sbrough" x="-15%" y="-15%" width="130%" height="130%"><feTurbulence type="fractalNoise" baseFrequency=".08" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3.6" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '<filter id="sbsoft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.2"/></filter>' +
      '<radialGradient id="sbchunk" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#eef1f7"/><stop offset=".85" stop-color="#cbd2e3"/><stop offset="1" stop-color="#aeb7cf"/></radialGradient></svg>';
    lay.appendChild(fdef);
    const f = new Image(); f.id = "charfront"; f.alt = ""; f.draggable = false; lay.appendChild(f);
    // 굴러간 자리: 눈 위에 옅은 자국이 남았다가 천천히 사라져요 (눈덩이만)
    trailCv = document.createElement("canvas"); trailCv.id = "balltrail"; trailCv.width = S.stage.w; trailCv.height = S.stage.h; lay.appendChild(trailCv);
    trailCx = trailCv.getContext("2d");
    ballWrap = document.createElement("div"); ballWrap.id = "ballwrap"; lay.appendChild(ballWrap);   // 깨질 때 조각 · 가루
    window.__toys = () => toys.map((t) => ({ ...t.st, gone: t.gone, kind: toyCur }));   // 점검용
    window.__throw = (vx, vy, i = 0) => { const t = toys[i]; if (!t || t.gone) return; t.st.vx = vx; t.st.vy = vy; runToys(); };
    winterFx();
  }
  // 장난감 하나 만들기: 끌어서 굴리고, 놓으면 그 빠르기로 굴러가요
  function makeToy(C, kind, sp, i) {
    const el = document.createElement("div"); el.className = "toy"; el.innerHTML = TOY_SVG[C.look || kind] || TOY_SVG.snowball;
    $("snowlayer").appendChild(el);
    const t = { el, i, spawn: sp, d0: sp[2] || C.d0, st: { x: sp[0], y: sp[1], d: sp[2] || C.d0, vx: 0, vy: 0, a: 0, drag: false }, gone: false };
    let last = null, off = null;
    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || t.gone || !TC()) return;
      e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId);
      const p = toStage(e.clientX, e.clientY); off = { x: t.st.x - p.x, y: t.st.y - p.y };
      t.st.drag = true; t.st.vx = t.st.vy = 0; last = { t: performance.now() };
      el.classList.add("held"); runToys();
    });
    el.addEventListener("pointermove", (e) => {
      if (!t.st.drag) return;
      const p = toStage(e.clientX, e.clientY), now = performance.now();
      const nx = p.x + off.x, ny = p.y + off.y, dt = Math.max(0.008, (now - last.t) / 1000);
      t.st.vx = t.st.vx * 0.5 + ((nx - t.st.x) / dt) * 0.5; t.st.vy = t.st.vy * 0.5 + ((ny - t.st.y) / dt) * 0.5;   // 손 빠르기 (조금 부드럽게)
      moveToy(t, nx - t.st.x, ny - t.st.y, true);
      last = { t: now };
    });
    const up = () => {
      if (!t.st.drag) return;
      t.st.drag = false; el.classList.remove("held");
      if (performance.now() - last.t > 90) { t.st.vx = t.st.vy = 0; }    // 멈췄다가 놓으면 그 자리에
      const sp2 = Math.hypot(t.st.vx, t.st.vy), cap = TC().maxSpeed || 2600;
      if (sp2 > cap) { t.st.vx *= cap / sp2; t.st.vy *= cap / sp2; }
      saveToys(); runToys();
    };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    return t;
  }
  // 배경 버전이 바뀌면 그 버전의 장난감들로
  function setupToy() {
    const kind = toyKind(), C = TC();
    if (!C || kind === toyCur) return;
    toyCur = kind;
    toys.forEach((t) => t.el.remove()); toys = [];
    if (C.front) { const f = $("charfront"); f.src = BASE + C.front.src; box(f, C.front); }
    trailCx.clearRect(0, 0, S.stage.w, S.stage.h);
    if (!store.toys || typeof store.toys !== "object") store.toys = {};
    if (store.ball && !store.toys.snowball) { store.toys.snowball = [store.ball]; delete store.ball; }   // 예전 저장 자리 옮기기
    let saved = store.toys[kind];
    if (saved && !Array.isArray(saved)) saved = [saved];
    if (saved && saved.length !== C.spawns.length) saved = null;   // 개수가 바뀌면 처음 자리로
    C.spawns.forEach((sp, i) => {
      const t = makeToy(C, kind, sp, i), b = saved && saved[i] && isFinite(saved[i].x) ? saved[i] : null;
      if (b) Object.assign(t.st, { x: b.x, y: b.y, d: b.d });
      t.st.a = (i * 67) % 360;
      toys.push(t);
      if (C.track && sp[3]) {   // 처음엔 누가 막 굴려 놓은 것처럼 짧은 자국
        const T = C.track.map(([dx, dy]) => [t.st.x + dx * sp[3], t.st.y + dy]);
        for (let q = 1; q < T.length; q++) {
          const n = Math.ceil(Math.hypot(T[q][0] - T[q - 1][0], T[q][1] - T[q - 1][1]) / 6);
          for (let j = 0; j < n; j++) {
            const f0 = j / n, f1 = (j + 1) / n;
            trailSeg(T[q - 1][0] + (T[q][0] - T[q - 1][0]) * f0, T[q - 1][1] + (T[q][1] - T[q - 1][1]) * f0, T[q - 1][0] + (T[q][0] - T[q - 1][0]) * f1, T[q - 1][1] + (T[q][1] - T[q - 1][1]) * f1,
              t.st.d * (0.75 + 0.25 * q / T.length), (q - 1 + f1) / (T.length - 1));
          }
        }
      }
    });
    toys.forEach(drawToy);
  }
  // 울퉁불퉁한 덩어리 모양 (부드러운 곡선)
  function blobPath(n, r, jit, sy = 1) {
    const P = [];
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2 + Math.random() * 0.3, rr = r * (1 + (Math.random() - 0.5) * 2 * jit); P.push([50 + Math.cos(t) * rr, 50 + Math.sin(t) * rr * sy]); }
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let d = "M" + mid(P[n - 1], P[0]).map((v) => v.toFixed(1)).join(",");
    for (let i = 0; i < n; i++) { const m = mid(P[i], P[(i + 1) % n]); d += ` Q${P[i][0].toFixed(1)},${P[i][1].toFixed(1)} ${m[0].toFixed(1)},${m[1].toFixed(1)}`; }
    return d + " Z";
  }
  function ballK(y) { const S2 = TC() || { yMin: 745, yMax: 985 }; return 0.62 + 0.38 * Math.min(1, Math.max(0, (y - S2.yMin) / (S2.yMax - S2.yMin))); }
  function drawToy(t) {
    const st = t.st, SB = TC(), D = st.d * ballK(st.y), el = t.el;
    Object.assign(el.style, { left: st.x - D / 2 + "px", top: st.y - D + "px", width: D + "px", height: D + "px" });
    const tx = el.querySelector(".tx"); if (tx) tx.setAttribute("transform", `rotate(${st.a.toFixed(1)})`);
    const behind = st.y < SB.behindY && st.x > SB.behindX[0] && st.x < SB.behindX[1];
    el.style.zIndex = behind ? 1 : 3;
  }
  const saveToys = () => { if (!toyCur) return; store.toys = store.toys || {}; store.toys[toyCur] = toys.map((t) => ({ x: Math.round(t.st.x), y: Math.round(t.st.y), d: +t.st.d.toFixed(1) })); save(); };
  // 한 걸음 움직이기: 벽 · 캐릭터에 막히고, 굴러간 만큼 커지고, 세게 부딪치면 깨져요
  function moveToy(t, dx, dy, held) {
    const st = t.st, SB = TC();
    if (!SB) return;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 12));
    for (let s = 0; s < steps; s++) {
      const k = ballK(st.y), R = (st.d * k) / 2;
      let x = st.x + dx / steps, y = st.y + dy / steps;
      const x0 = Math.max(SB.xMin, vis.x0 + 6) + R, x1 = Math.min(SB.xMax, vis.x1 - 6) - R;
      let hit = null;
      if (x < x0) { hit = { nx: 1, ny: 0, v: -st.vx }; x = x0; }
      else if (x > x1) { hit = { nx: -1, ny: 0, v: st.vx }; x = x1; }
      if (y < SB.yMin) {
        y = SB.yMin;
        if (x < SB.backWall[0] || x > SB.backWall[1]) hit = hit || { nx: 0, ny: 1, v: -st.vy };   // 안쪽 동굴 벽
        else st.vy = Math.abs(st.vy) * 0.25;                                                        // 동굴 밖 쪽은 살짝 멈춤
      } else if (y > SB.yMax) { y = SB.yMax; st.vy = -Math.abs(st.vy) * 0.3; }
      // 캐릭터 · 방석: 부딪치면 살짝 튕겨 나와요 (안 깨져요)
      for (const [cx, cy, rx, ry] of [SB.block, ...(S.campfire ? [S.campfire.block] : [])]) {
        const ex = rx + R * 0.9, ey = ry + R * 0.25, q = ((x - cx) / ex) ** 2 + ((y - cy) / ey) ** 2;
        if (q >= 1) continue;
        const ang = Math.atan2((y - cy) / ey, (x - cx) / ex);
        x = cx + Math.cos(ang) * ex * 1.001; y = cy + Math.sin(ang) * ey * 1.001;
        const nx = Math.cos(ang) / ex, ny = Math.sin(ang) / ey, nl = Math.hypot(nx, ny), ux = nx / nl, uy = ny / nl;
        const vn = st.vx * ux + st.vy * uy;
        if (vn < 0) { st.vx -= (1 + (SB.bounce || 0.4)) * vn * ux; st.vy -= (1 + (SB.bounce || 0.4)) * vn * uy; }
      }
      // 다른 장난감과 부딪치면 서로 밀려나요 (큰 것이 더 무거워요)
      for (const o of toys) {
        if (o === t || o.gone) continue;
        const ko = ballK(o.st.y), Ro = (o.st.d * ko) / 2, rr = (R + Ro) * 0.9, Y = 2.2;
        const ddx = x - o.st.x, ddy = (y - o.st.y) * Y, dist = Math.hypot(ddx, ddy);
        if (dist >= rr || dist < 0.01) continue;
        const nx = ddx / dist, ny = ddy / dist, push = rr - dist;
        x += nx * push; y += (ny * push) / Y;
        const ma = held ? 0 : 1 / (st.d * st.d), mb = 1 / (o.st.d * o.st.d);
        const vrel = (st.vx - o.st.vx) * nx + (st.vy - o.st.vy) * Y * ny;
        if (vrel < 0) {
          const j = (-(1 + 0.75) * vrel) / (ma + mb);
          st.vx += j * ma * nx; st.vy += (j * ma * ny) / Y;
          o.st.vx -= j * mb * nx; o.st.vy -= (j * mb * ny) / Y;
          if (o.st.drag) { o.st.vx = o.st.vy = 0; }
          toyRunSoon = true;
        }
      }
      const moved = Math.hypot(x - st.x, y - st.y);
      if (moved > 0.3 && SB.trail) trailSeg(st.x, st.y, x, y, st.d);
      st.a += ((x - st.x) / (Math.PI * st.d * k)) * 360 + ((y - st.y) / (Math.PI * st.d * k)) * 120;
      if (SB.grow) st.d = Math.min(SB.dMax, st.d + (moved / k) * SB.grow);
      st.x = x; st.y = y;
      if (hit) {
        if (SB.breakSpeed && hit.v > SB.breakSpeed) { breakToy(t, hit); return; }
        if (SB.bounceDust && hit.v > 260) toyDust(x - hit.nx * R, y - (hit.ny ? 0 : R * 0.4), hit, R);
        if (hit.nx) st.vx = hit.nx * Math.abs(st.vx) * (SB.bounce || 0.3); else st.vy = hit.ny * Math.abs(st.vy) * (SB.bounce || 0.3);
      }
    }
    drawToy(t);
  }
  let toyRunSoon = false;
  function runToys() {
    if (toyRaf) return;
    let t0 = performance.now();
    const step = (now) => {
      const dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
      const f = Math.exp(-((TC() && TC().friction) || 1.5) * dt);
      let busy = false; toyRunSoon = false;
      for (const t of toys) {
        const st = t.st;
        if (t.gone) continue;
        if (st.drag) { busy = true; continue; }
        st.vx *= f; st.vy *= f;
        if (Math.hypot(st.vx, st.vy) < 8) { st.vx = st.vy = 0; continue; }
        moveToy(t, st.vx * dt, st.vy * dt, false); busy = true;
      }
      if (busy || toyRunSoon) toyRaf = requestAnimationFrame(step);
      else { toyRaf = 0; saveToys(); }
    };
    toyRaf = requestAnimationFrame(step);
  }
  // 도토리가 벽에 통 부딪칠 때 흙먼지 살짝
  function toyDust(x, y, hit, R) {
    for (let i = 0; i < 3; i++) {
      const m = document.createElement("i"); m.className = "tdust"; const z = R * (0.8 + Math.random() * 0.7);
      Object.assign(m.style, { left: x - z / 2 + (Math.random() - 0.5) * R + "px", top: y - z * 0.7 + "px", width: z + "px", height: z * 0.7 + "px" });
      ballWrap.appendChild(m);
      m.animate([{ transform: "scale(.4)", opacity: 0.55 }, { transform: `translate(${(hit.nx || (Math.random() - 0.5)) * R * 0.8}px, ${-R * 0.5}px) scale(1.5)`, opacity: 0 }],
        { duration: 600 + Math.random() * 300, easing: "ease-out", fill: "forwards" }).onfinish = () => m.remove();
    }
  }
  function breakToy(t, hit) {
    const st = t.st, SB = TC(), k = ballK(st.y), D = st.d * k, el = t.el;
    t.gone = true; st.drag = false; el.classList.remove("held");
    const cx = st.x, cy = st.y - D / 2, side = !!hit.nx;
    const rnd = (a, b) => a + Math.random() * (b - a);
    // 1) 부딪치는 순간 살짝 찌그러졌다가
    el.style.transformOrigin = side ? (hit.nx > 0 ? "0% 50%" : "100% 50%") : "50% 0%";
    el.animate([{ transform: "scale(1,1)" }, { transform: side ? "scale(.72,1.12)" : "scale(1.12,.74)" }], { duration: 70, easing: "ease-in", fill: "forwards" })
      .onfinish = () => { el.style.display = "none"; el.getAnimations().forEach((x) => x.cancel()); burst(); };
    function burst() {
      // 2) 벽에 눈이 철퍽 붙었다가 천천히 흘러내리며 사라져요
      if (!side) {
      const sp = document.createElement("div"); sp.className = "splat";
      const sw = D * (side ? 0.62 : 1.15), sh = D * (side ? 1.05 : 0.6);
      const sx = side ? (hit.nx > 0 ? cx - D / 2 - sw * 0.35 : cx + D / 2 - sw * 0.65) : cx - sw / 2, sy = side ? cy - sh / 2 : st.y - D - sh * 0.35;
      const pth = blobPath(11, 40, 0.16);
      sp.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><defs><radialGradient id="spg" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#eef1f7"/><stop offset="1" stop-color="#bcc5db"/></radialGradient></defs>` +
        `<path d="${pth}" fill="url(#spg)" filter="url(#sbrough)"/></svg>`;
      Object.assign(sp.style, { left: sx + "px", top: sy + "px", width: sw + "px", height: sh + "px" });
      ballWrap.appendChild(sp);
      sp.animate([{ transform: "scale(.4)", opacity: 0.6 }, { transform: "scale(1.08)", opacity: 1, offset: 0.06 }, { transform: "scale(1) translateY(0)", opacity: 1, offset: 0.12 },
        { transform: "scale(.96,1.04) translateY(" + D * 0.12 + "px)", opacity: 0.9, offset: 0.6 }, { transform: "scale(.9,1.08) translateY(" + D * 0.28 + "px)", opacity: 0 }],
        { duration: 8000, easing: "ease-in-out", fill: "forwards" }).onfinish = () => sp.remove();
      }
      // 3) 눈가루가 퍽 퍼졌다가 흩어져요
      for (let i = 0; i < 4; i++) {
        const m = document.createElement("i"); m.className = "mist"; const z = D * rnd(0.7, 1.2);
        const ox = (side ? hit.nx * rnd(0.1, 0.5) : rnd(-0.4, 0.4)) * D, oy = (side ? rnd(-0.3, 0.3) : rnd(0.1, 0.4)) * D;
        Object.assign(m.style, { left: cx + ox - z / 2 + "px", top: cy + oy - z / 2 + "px", width: z + "px", height: z + "px" });
        ballWrap.appendChild(m);
        m.animate([{ transform: "scale(.3)", opacity: 0.85 }, { transform: `translate(${ox * 0.6}px, ${-D * 0.1}px) scale(1.7)`, opacity: 0 }],
          { duration: rnd(650, 1000), easing: "cubic-bezier(.2,.7,.4,1)", fill: "forwards" }).onfinish = () => m.remove();
      }
      // 4) 눈덩이 조각: 크고 작은 덩어리가 날아가 떨어지고, 바닥에서 잠시 쌓여 있다가 녹듯이 사라져요
      const parts = [], n = Math.round(7 + st.d / 14), flakes = 26;
      for (let i = 0; i < n + flakes; i++) {
        const chunk = i < n, el = document.createElement("i");
        el.className = chunk ? "chunk" : "flake";
        const big = chunk && i < 2, z = chunk ? Math.max(6, D * (big ? rnd(0.2, 0.27) : rnd(0.07, 0.16))) : rnd(2.5, 5);
        if (chunk) el.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${blobPath(7 + Math.floor(Math.random() * 3), 40, 0.22, 0.8)}" fill="url(#sbchunk)"/></svg>`;
        Object.assign(el.style, { width: z + "px", height: z * (chunk ? rnd(0.62, 0.85) : 1) + "px" });
        let shd = null;
        if (chunk) { shd = document.createElement("b"); shd.className = "cshadow"; ballWrap.appendChild(shd); }
        ballWrap.appendChild(el);
        const spd = chunk ? rnd(160, big ? 360 : 560) : rnd(80, 380), ang = rnd(-1.25, 1.25);
        const bx = side ? hit.nx : rnd(-0.5, 0.5), by = side ? 0 : 1;
        const vx = (bx * Math.cos(ang) - by * Math.sin(ang)) * spd + (side ? 0 : rnd(-320, 320));
        const vy = (bx * Math.sin(ang) + by * Math.cos(ang)) * spd * 0.22 + rnd(-40, 40);
        parts.push({ el, shd, chunk, x: cx + rnd(-0.25, 0.25) * D, y: st.y + rnd(-6, 6), h: D / 2 + rnd(-0.3, 0.3) * D, vx, vy,
          vh: chunk ? rnd(120, big ? 380 : 560) : rnd(60, 260), z, life: 0, rot: rnd(0, 360), vr: rnd(-540, 540), landed: 0, stay: rnd(3.5, 6), sway: rnd(0, 6.28) });
      }
      let t0 = performance.now();
      const step = (now) => {
        const dt = Math.min(0.05, (now - t0) / 1000); t0 = now; let alive = 0;
        for (const p of parts) {
          if (p.done) continue;
          p.life += dt;
          if (p.chunk) {
            if (!p.landed) {
              p.vh -= 2100 * dt; p.h += p.vh * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
              if (p.h <= 0) {
                p.h = 0;
                if (p.vh < -320) { p.vh = -p.vh * 0.22; p.vx *= 0.4; p.vy *= 0.4; p.vr *= 0.35; }   // 통 한 번 튀고
                else { p.landed = p.life; p.vh = 0; }                                                // 멈춰서 쌓여요
              }
            }
            const melt = p.landed ? Math.max(0, p.life - p.landed - p.stay) / 1.6 : 0;   // 잠시 뒤 녹듯이
            const sq = p.landed ? 0.82 - melt * 0.3 : 1;
            const op = Math.max(0, 1 - melt);
            Object.assign(p.el.style, { left: p.x - p.z / 2 + "px", top: p.y - p.h - p.z * 0.78 * sq + "px", opacity: op,
              transform: `rotate(${p.landed ? 0 : p.rot.toFixed(0)}deg) scale(${(1 - melt * 0.25).toFixed(3)}, ${sq.toFixed(3)})`, transformOrigin: "50% 100%" });
            const sz = p.z * (1.1 - Math.min(0.5, p.h / 400));
            Object.assign(p.shd.style, { left: p.x - sz / 2 + 2 + "px", top: p.y - sz * 0.12 + "px", width: sz + "px", height: sz * 0.26 + "px",
              opacity: (op * Math.max(0.15, 0.6 - p.h / 500)).toFixed(2) });
            if (op <= 0) { p.done = true; p.el.remove(); p.shd.remove(); } else alive++;
          } else {
            // 가루눈: 바람에 살랑이며 천천히 내려앉아요
            const f = Math.exp(-3.2 * dt); p.vx *= f; p.vy *= f; p.vh = p.vh * f - 160 * dt;
            p.x += (p.vx + Math.sin(p.life * 4 + p.sway) * 14) * dt; p.y += p.vy * dt; p.h = Math.max(0, p.h + p.vh * dt);
            const op = Math.max(0, Math.min(0.95, 2.2 - p.life) * (p.h > 0 ? 1 : 0.6));
            Object.assign(p.el.style, { left: p.x - p.z / 2 + "px", top: p.y - p.h - p.z / 2 + "px", opacity: op.toFixed(2) });
            if (op <= 0) { p.done = true; p.el.remove(); } else alive++;
          }
        }
        if (alive) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
    // 잠시 뒤 새 눈덩이가 처음 자리 근처 눈밭에서 동그랗게 뭉쳐져요
    setTimeout(() => {
      if (toyCur !== "snowball" || !toys.includes(t)) return;
      let x = t.spawn[0], y = t.spawn[1];
      for (let k2 = 0; k2 < 8 && toys.some((o) => o !== t && !o.gone && Math.hypot(o.st.x - x, (o.st.y - y) * 2.2) < (o.st.d + t.d0) * 0.5); k2++) x += 70 * (k2 % 2 ? -k2 : k2);
      Object.assign(st, { x, y, d: t.d0, vx: 0, vy: 0, a: Math.random() * 360 });
      t.gone = false; saveToys(); el.style.transformOrigin = "50% 100%"; drawToy(t);
      el.style.display = ballOn() ? "" : "none";
      el.animate([{ transform: "scale(.2,.05)", opacity: 0 }, { transform: "scale(.9,.6)", opacity: 1, offset: 0.45 }, { transform: "scale(1.06,.96)", offset: 0.75 }, { transform: "scale(1)", opacity: 1 }],
        { duration: 650, easing: "ease-out" });
    }, SB.respawn || 2600);
  }
  // 버전 · 켜고 끄기에 따라 겨울 효과 보이기
  function winterFx() {
    const v = ver();
    if ($("glintlayer")) $("glintlayer").style.display = v && v.glints ? "" : "none";
    if ($("snowlayer")) {
      setupToy();
      const on = ballOn();
      $("snowlayer").style.display = on ? "" : "none";
      if (on) toys.forEach((t) => { if (!t.gone) t.el.style.display = ""; drawToy(t); });
    }
  }
  function ballOpts(t) {
    if (!S.toys) return;
    const g = document.createElement("div"); g.className = "optgroup";
    const h = document.createElement("b"); h.textContent = "굴리기 (도토리 · 눈덩이)"; g.appendChild(h);
    for (const [id, label] of [["on", "보이기"], ["off", "숨기기"]]) {
      const bt = document.createElement("button"); bt.type = "button"; bt.className = "opt" + ((id === "off") === !!store.ballOff ? " on" : ""); bt.textContent = label;
      bt.addEventListener("click", () => {
        store.ballOff = id === "off"; save(); winterFx();
        g.querySelectorAll(".opt").forEach((o, i) => o.classList.toggle("on", (i === 1) === store.ballOff));
        toast(store.ballOff ? "굴리기 놀이를 숨겼어요" : "굴리기 놀이를 다시 놓았어요");
      });
      g.appendChild(bt);
    }
    t.appendChild(g);
  }
  // ── 낮 햇살: 동굴 입구로 비스듬히 들어오는 부드러운 빛줄기 + 그 빛 안에서만 보이는 먼지 ──
  function buildSunbeam() {
    const B = S.sunbeam, W = S.stage.w, H = S.stage.h;
    const wrap = document.createElement("div"); wrap.id = "sunbeam"; $("stage").appendChild(wrap);
    const poly = (b) => b.pts.map((p) => p.join(",")).join(" ");
    const fade = `<linearGradient id="sbf" gradientUnits="userSpaceOnUse" x1="0" y1="${B.fade[0]}" x2="0" y2="${B.fade[3]}">` +
      `<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="${((B.fade[1] - B.fade[0]) / (B.fade[3] - B.fade[0])).toFixed(3)}" stop-color="#fff"/>` +
      `<stop offset="${((B.fade[2] - B.fade[0]) / (B.fade[3] - B.fade[0])).toFixed(3)}" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></linearGradient>`;
    const blur = `<filter id="sbb" x="-30%" y="-10%" width="160%" height="120%"><feGaussianBlur stdDeviation="${B.blur || 26}"/></filter>`;
    // 빛줄기: 하나씩 따로 아주 천천히 밝아졌다 흐려졌다
    const svg = (inner, extra = "") => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" ${extra}><defs>${fade}${blur}<mask id="sbm"><rect width="${W}" height="${H}" fill="url(#sbf)"/></mask></defs>${inner}</svg>`;
    const beams = B.beams.map((b, i) => `<g class="sbeam" data-i="${i}" opacity="${b.o}"><polygon points="${poly(b)}" fill="${B.color || "#fff1d0"}" filter="url(#sbb)"/></g>`).join("");
    const pool = B.pool ? `<ellipse class="spool" cx="${B.pool[0]}" cy="${B.pool[1]}" rx="${B.pool[2]}" ry="${B.pool[3]}" fill="${B.color || "#fff1d0"}" opacity="${B.pool[4]}" filter="url(#sbb)"/>` : "";
    wrap.innerHTML = svg(`<g mask="url(#sbm)">${beams}</g>${pool}`, 'style="position:absolute;left:0;top:0"');
    let sd = 23; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    wrap.querySelectorAll(".sbeam, .spool").forEach((g, i) => {
      const o = +g.getAttribute("opacity");
      g.animate([{ opacity: o }, { opacity: o * (0.62 + r() * 0.15) }, { opacity: o * 0.95 }, { opacity: o * 0.7 }, { opacity: o }],
        { duration: (14 + r() * 10) * 1000, iterations: Infinity, easing: "ease-in-out", delay: -r() * 20000 });
    });
    // 먼지: 빛이 닿는 곳에서만 보이게 (빛줄기 모양으로 가림)
    const maskSvg = svg(`<g mask="url(#sbm)">${B.beams.map((b) => `<polygon points="${poly(b)}" fill="#fff" filter="url(#sbb)"/>`).join("")}</g>`);
    const dust = document.createElement("div"); dust.className = "sdust";
    const url = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(maskSvg)}")`;
    dust.style.maskImage = dust.style.webkitMaskImage = url;
    wrap.appendChild(dust);
    const inside = (x, y) => B.beams.some((b) => {     // 점이 빛줄기(사각형) 안에 있는지
      let c = false; const P = b.pts;
      for (let a = 0, z = P.length - 1; a < P.length; z = a++) {
        if ((P[a][1] > y) !== (P[z][1] > y) && x < ((P[z][0] - P[a][0]) * (y - P[a][1])) / (P[z][1] - P[a][1]) + P[a][0]) c = !c;
      }
      return c;
    });
    const D = B.dust || {};
    for (let k = 0, tries = 0; k < (D.n || 80) && tries < 5000; tries++) {
      const x = 300 + r() * 1000, y = (D.y0 || 260) + r() * ((D.y1 || 1000) - (D.y0 || 260));
      if (!inside(x, y)) continue;
      k++;
      const big = r() < (D.bokeh || 0.07), z = big ? 7 + r() * 6 : r() < 0.3 ? 3.6 + r() * 1.6 : 2.2 + r() * 1.4;
      const p = document.createElement("i");
      if (big) p.className = "bk";
      Object.assign(p.style, { left: x.toFixed(1) + "px", top: y.toFixed(1) + "px", width: z.toFixed(1) + "px", height: z.toFixed(1) + "px" });
      dust.appendChild(p);
      // 공기 따라 천천히 이리저리 (끝에서 되돌아가서 끊김 없이)
      const R = D.wander || 34, pts = [[0, 0]];
      for (let q = 0; q < 4; q++) pts.push([(r() - 0.5) * 2 * R, (r() - 0.5) * 2 * R + q * 6]);
      p.animate(pts.map(([dx, dy]) => ({ transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)` })),
        { duration: (22 + r() * 22) * 1000, iterations: Infinity, direction: "alternate", easing: "ease-in-out", delay: -r() * 40000 });
      // 반짝임: 대부분은 은은하게, 몇 개만 가끔 반짝
      const glint = r() < 0.16, base = big ? 0.3 : 0.6 + r() * 0.35;
      p.animate(glint ? [{ opacity: base * 0.5 }, { opacity: base * 0.5, offset: 0.46 }, { opacity: 1, offset: 0.5 }, { opacity: base * 0.5, offset: 0.56 }, { opacity: base * 0.5 }]
                      : [{ opacity: base }, { opacity: base * 0.35 }, { opacity: base * 0.9 }, { opacity: base * 0.5 }, { opacity: base }],
        { duration: (glint ? 5 + r() * 5 : 6 + r() * 6) * 1000, iterations: Infinity, easing: "ease-in-out", delay: -r() * 10000 });
    }
  }
  // ── 화면 크기에 맞추기 (꽉 채우고, 넘치는 부분은 위쪽부터 잘라 책상·아이콘이 항상 보이게) ──
  let scale = 1, offX = 0, offY = 0;
  function fit() {
    const W = innerWidth, H = innerHeight;
    const cover = W / H >= 1.2;              // 세로로 긴 화면(폰 미리보기)은 잘리지 않게 전체 보이기
    scale = cover ? Math.max(W / S.stage.w, H / S.stage.h) : Math.min(W / S.stage.w, H / S.stage.h);
    offX = (W - S.stage.w * scale) / 2;
    offY = cover ? H - S.stage.h * scale : (H - S.stage.h * scale) / 2;
    stage.style.transform = `translate(${offX}px, ${offY}px) scale(${scale})`;
    // 화면이 작아도 ×·크기 손잡이·서랍은 손으로 잡을 만한 크기로
    stage.style.setProperty("--inv", (1 / scale).toFixed(4));
    vis = { x0: -offX / scale, y0: -offY / scale, x1: (W - offX) / scale, y1: (H - offY) / scale };
    if (store.widgets) document.querySelectorAll(".widget").forEach((el) => { const it = store.widgets[el.dataset.widget]; if (it) place(el, it); });
    if (typeof renderDeskGrid === "function" && $("deskgrid")) renderDeskGrid();   // 화면에 실제로 보이는 곳 기준으로 다시 놓기
  }
  let vis = { x0: 0, y0: 0, x1: 1920, y1: 1080 };
  const toStage = (cx, cy) => ({ x: (cx - offX) / scale, y: (cy - offY) / scale });
  const box = (el, r) => Object.assign(el.style, { left: r.x + "px", top: r.y + "px", width: r.w + "px", height: r.h + "px" });
  addEventListener("resize", fit);

  // ── 고정 그림 ─────────────────────────────────────
  function buildStatic() {
    if (S.sky) box($("sky"), S.sky); else $("sky").style.display = "none";
    const view = $("view");
    if (S.view) { view.src = BASE + S.view.src; box(view, S.view); } else view.style.display = "none";
    $("bg").src = BASE + ((ver() && ver().background) || S.background);
    // 밤 그림: 낮 그림 위에 시간 따라 서서히 겹쳐요
    const nb = (ver() && ver().nightBackground) || S.nightBackground;
    if (nb) { const im = new Image(); im.id = "bgnight"; im.src = BASE + nb; im.alt = ""; im.draggable = false; $("bg").after(im); }
    if (S.bubbles) startBubbles();
    // 앞쪽에 내리는 눈 (눈 오는 버전만 보이게)
    if (VERS.some((v) => v.snow)) {
      const sf = document.createElement("div"); sf.id = "snowfront"; $("bg").after(sf);
      let sd = 11;
      const r2 = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 70; i++) {
        const f = document.createElement("i"), z = 3 + r2() * 4.5;
        Object.assign(f.style, { left: (r2() * 1920).toFixed(0) + "px", width: z.toFixed(1) + "px", height: z.toFixed(1) + "px",
          animationDuration: (11 + r2() * 9).toFixed(1) + "s, " + (3 + r2() * 3).toFixed(1) + "s",
          animationDelay: (-r2() * 20).toFixed(1) + "s, " + (-r2() * 6).toFixed(1) + "s", opacity: (0.6 + r2() * 0.4).toFixed(2) });
        f.style.setProperty("--fall", "1100px");
        sf.appendChild(f);
      }
      sf.style.display = ver() && ver().snow ? "" : "none";
    }
    // 점점 쌓이는 눈 (겨울): 길 위 · 창틀 위 · 화면 아래 둔덕
    if (VERS.some((v) => v.accum)) {
      const acc = document.createElement("div"); acc.id = "accum"; $("bg").after(acc);
      renderAccum();
    }
    if (S.sunbeam) buildSunbeam();
    if (S.glints) buildGlints();
    if (S.toys) buildToys();
    if (S.campfire) buildCampfire();
    if (S.shooting) buildShooting();
    if (S.fireflies) buildFireflies();
    // 배경 위 고정 그림
    let after = $("bg");
    for (const b of S.backdrop || []) {
      const im = new Image(); im.src = BASE + b.src; im.alt = ""; im.draggable = false; im.className = "backdrop";
      box(im, b); im.style.zIndex = 3; after.after(im); after = im;
      if (b.anim) {   // 살랑살랑(sway) · 통통(hop)
        im.classList.add("anim-" + b.anim);
        im.style.transformOrigin = `${b.ox ?? 50}% ${b.oy ?? 100}%`;
        if (b.amp != null) im.style.setProperty("--amp", b.amp + "deg");
        im.style.animationDuration = (b.dur || 4) + "s";
        im.style.animationDelay = (b.delay || 0) + "s";
      }
    }
    // 바닥 햇빛
    const sl = $("sunlight");
    if (S.sunlight) {
      const xs = S.sunlight.map((p) => p[0]), ys = S.sunlight.map((p) => p[1]);
      const bx = Math.min(...xs), by = Math.min(...ys), bw = Math.max(...xs) - bx, bh = Math.max(...ys) - by;
      box(sl, { x: bx, y: by, w: bw, h: bh });
      sl.style.clipPath = `polygon(${S.sunlight.map((p) => `${p[0] - bx}px ${p[1] - by}px`).join(",")})`;
    } else sl.style.display = "none";
    // 별 · 눈
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    if (S.sky) {
      const st = $("stars");
      for (let i = 0; i < (S.sky.randomStars ?? 46); i++) {
        const s = document.createElement("i");
        s.style.left = (rnd() * S.sky.w).toFixed(0) + "px";
        s.style.top = (rnd() * S.sky.h * 0.62).toFixed(0) + "px";
        const z = rnd() < 0.2 ? 4 : rnd() < 0.5 ? 3 : 2;
        s.style.width = s.style.height = z + "px";
        s.style.animationDelay = (-rnd() * 3.2).toFixed(2) + "s";
        st.appendChild(s);
      }
      if (S.sky.snow) {
        const sn = document.createElement("div"); sn.id = "snow"; $("sky").appendChild(sn);
        for (let i = 0; i < 40; i++) {
          const f = document.createElement("i"), z = 3 + rnd() * 5;
          Object.assign(f.style, { left: (rnd() * S.sky.w).toFixed(0) + "px", width: z.toFixed(1) + "px", height: z.toFixed(1) + "px",
            animationDuration: (8 + rnd() * 8).toFixed(1) + "s, " + (3 + rnd() * 3).toFixed(1) + "s",
            animationDelay: (-rnd() * 16).toFixed(1) + "s, " + (-rnd() * 6).toFixed(1) + "s", opacity: (0.55 + rnd() * 0.45).toFixed(2) });
          f.style.setProperty("--fall", S.sky.h + 30 + "px");
          sn.appendChild(f);
        }
      }
      // 그림으로 그린 해·달·별·구름 (스킨에 있으면 기본 동그라미 대신)
      const pic = (el, src, w, h) => {
        el.classList.add("pic"); el.innerHTML = "";
        const im = new Image(); im.src = BASE + src; im.alt = ""; im.draggable = false; el.appendChild(im);
        Object.assign(el.style, { width: w + "px", height: h + "px", margin: `${-h / 2}px 0 0 ${-w / 2}px` });
      };
      if (S.sky.hideSunMoon) { $("sun").style.display = "none"; $("moon").style.display = "none"; }
      if (S.sky.hideSun) $("sun").style.display = "none";   // 해는 없이 (달만)
      // 하늘에 둥둥 떠 있는 그림
      for (const f of S.floaters || []) {
        const wrap = document.createElement("div"); wrap.className = "floatwrap";
        const im = new Image(); im.src = BASE + f.src; im.className = "floater"; im.alt = ""; im.draggable = false;
        Object.assign(wrap.style, { left: f.x - S.sky.x + "px", top: f.y - S.sky.y + "px", width: f.w + "px", height: f.h + "px",
          animationDuration: ((f.dur || 7) * 1.37).toFixed(2) + "s", animationDelay: -((f.delay || 0) * 1.6) + "s" });
        Object.assign(im.style, { width: "100%", height: "100%", animationDuration: (f.dur || 7) + "s", animationDelay: -(f.delay || 0) + "s" });
        wrap.style.setProperty("--fx0", (f.x0 ?? 0) + "px"); wrap.style.setProperty("--fx1", (f.x1 ?? 0) + "px");
        im.style.setProperty("--fy0", (f.y0 ?? 0) + "px"); im.style.setProperty("--fy1", (f.y1 ?? -12) + "px"); im.style.setProperty("--fr", (f.rot || 0) + "deg");
        wrap.appendChild(im); $("sky").appendChild(wrap);
      }
      // 하늘을 지나가는 물고기 떼 (낮에만 보이고 밤에는 흐려져요)
      if ($("fishes")) $("fishes").remove();
      if (S.fish) {
        const F = S.fish, layer = document.createElement("div"); layer.id = "fishes";
        const BODY = "M0,0 C8,-12 30,-14 44,-2 L58,-12 L55,0 L58,12 L44,2 C30,14 8,12 0,0 Z";
        const L = F.from ?? 2200, R = F.to ?? -500, span = L - R;
        for (const sc of F.schools) {
          let fs = sc.seed || 1;
          const fr = () => ((fs = (fs * 16807) % 2147483647) / 2147483647);
          const right = sc.dir === "right";
          const school = document.createElement("div"); school.className = "school";
          const frac = right ? (sc.x - R) / span : (L - sc.x) / span;
          Object.assign(school.style, { top: sc.y + "px", opacity: sc.opacity ?? 1, animationName: right ? "swimR" : "swimL",
            animationDuration: sc.dur + "s", animationDelay: -(frac * sc.dur).toFixed(2) + "s" });
          school.style.setProperty("--from", (right ? R : L) + "px"); school.style.setProperty("--to", (right ? L : R) + "px");
          const [sw, sh] = sc.spread || [320, 120];
          for (let k = 0; k < sc.n; k++) {
            const f = document.createElement("span"); f.className = "fbob";
            const x = (fr() - 0.5) * sw + k * 6, y = (fr() - 0.5) * sh, z = sc.scale * (0.8 + fr() * 0.35);
            Object.assign(f.style, { left: x.toFixed(0) + "px", top: y.toFixed(0) + "px", transform: `scale(${z.toFixed(2)})`,
              animationDuration: (1.8 + fr() * 1.2).toFixed(2) + "s", animationDelay: -(fr() * 3).toFixed(2) + "s" });
            f.innerHTML = `<svg viewBox="-4 -20 66 40" width="66" height="40" style="overflow:visible;opacity:${F.opacity ?? 0.4}">` +
              `<g${right ? ' transform="scale(-1,1) translate(-60,0)"' : ""}><path d="${BODY}" fill="${F.color || "#1f5f9c"}"/></g></svg>`;
            school.appendChild(f);
          }
          layer.appendChild(school);
        }
        $("sky").appendChild(layer);
      }
      if (S.sky.sunSrc) pic($("sun"), S.sky.sunSrc, S.sky.sunSize || 150, S.sky.sunSize || 150);
      if (S.sky.moonSrc) pic($("moon"), S.sky.moonSrc, S.sky.moonSize || 100, S.sky.moonSize || 100);
      for (const [x, y, z] of S.sky.picStars || []) {
        const s = document.createElement("img"); s.src = BASE + S.sky.starSrc; s.className = "picstar"; s.alt = "";
        Object.assign(s.style, { left: x - z / 2 + "px", top: y - z / 2 + "px", width: z + "px", animationDelay: (-rnd() * 4).toFixed(2) + "s", animationDuration: (2.4 + rnd() * 2.8).toFixed(2) + "s" });
        st.appendChild(s);
      }
      if (S.sky.clouds) {
        $("sky").querySelectorAll(".cloud").forEach((c) => c.remove());
        var cloudLayer = () => { let l = $("cloudlayer"); if (!l) { l = document.createElement("div"); l.id = "cloudlayer"; $("sky").appendChild(l); } return l; };
        for (const c of S.sky.clouds) {
          // 바깥 칸: 옆으로 천천히 흘러가기 / 안쪽 그림: 아주 살짝 위아래로 떠다니기
          const wrap = document.createElement("div"); wrap.className = "piccloud";
          Object.assign(wrap.style, { top: c.y + "px", width: c.w + "px", animationDuration: c.dur + "s", animationDelay: -c.dur * c.at + "s" });
          wrap.style.setProperty("--from", -c.w - 20 + "px"); wrap.style.setProperty("--to", S.sky.w + 20 + "px");
          const im = new Image(); im.src = BASE + c.src; im.alt = ""; im.draggable = false;
          Object.assign(im.style, { animationDuration: (c.bob || 11) + "s", animationDelay: -(c.bob || 11) * c.at + "s" });
          wrap.appendChild(im); cloudLayer().appendChild(wrap);
        }
      }
    }
    // 책상
    if (S.desk) {
      const desk = new Image(); desk.id = "desk"; desk.src = BASE + S.desk.src; desk.alt = ""; desk.draggable = false;
      box(desk, S.desk); desk.style.zIndex = 10 + S.desk.z;
      $("items").appendChild(desk);
    }
  }

  // ── 꾸미기 물건 · 시계 · 메모 ─────────────────────
  const itemsEl = $("items");
  const itemDef = (type) => (S.items[type] || store.custom.find((c) => c.id === type));
  const srcOf = (d) => (d.data ? d.data : BASE + d.src);
  const DESIGNS = { window: S.windowDesigns || [], clock: S.clockDesigns || [], memo: S.memoDesigns || [] };
  const kindOf = (name) => ((S.windows || []).some((w) => w.id === name) ? "window" : name);
  function wdef(name) {
    const base = (S.windows || []).find((w) => w.id === name) || S[name];
    if (!base) return base;
    const kind = kindOf(name), list = DESIGNS[kind];
    if (!list || !list.length) return base;
    const st = store && store.widgets && store.widgets[name];
    const id = (st && st.design) || base.design;
    const ds = list.find((x) => x.id === id) || list.find((x) => x.id === base.design) || list[0];   // 없어진 디자인이면 기본 디자인으로
    if (kind === "window") {
      const w = base.w * ds.iw / ds.cw;
      return { ...base, design: ds.id, src: ds.src || `windows/w${ds.id}_${base.side}.png`, glass: ds.glass || `windows/w${ds.id}_glass.png`, w, h: w * ds.ih / ds.iw };
    }
    return { ...base, ...ds, design: ds.id };
  }
  const defOf = (it) => (it.widget ? wdef(it.widget) : itemDef(it.type));
  const zOf = (it) => { const d = defOf(it); return it.z != null ? it.z : d.z != null ? d.z : d.floor ? 6 : d.back ? 7 : 10 + Math.round(it.y); };
  function place(el, it) {
    const d = defOf(it), w = d.w * it.s, h = d.h * it.s;
    let left = it.x - w / 2, top = it.y - h;
    if (it.widget) {   // 시계·메모는 화면 비율이 달라도 화면 밖으로 잘리지 않게
      left = Math.min(Math.max(left, vis.x0 + 6), vis.x1 - w - 6);
      top = Math.min(Math.max(top, vis.y0 + 6), vis.y1 - h - 6);
    }
    Object.assign(el.style, { left: left + "px", top: top + "px", width: w + "px", height: h + "px", zIndex: zOf(it) });
    const inner = el.querySelector(".inner");
    if (inner) inner.style.transform = `scale(${it.s})`;
  }
  const clampIt = (it) => {
    it.x = Math.round(Math.min(S.stage.w - 10, Math.max(10, it.x)));
    it.y = Math.round(Math.min(S.stage.h - 4, Math.max(60, it.y)));
  };
  // 그림의 투명한 곳은 클릭이 뒤에 있는 소품으로 넘어가게 (큰 트리가 창문을 가리지 않도록)
  const alphaCache = new Map();
  function alphaOf(src) {
    let a = alphaCache.get(src);
    if (a !== undefined) return a;
    alphaCache.set(src, null);
    const im = new Image();
    im.onload = () => {
      try {
        const k = Math.min(1, 220 / Math.max(im.naturalWidth, im.naturalHeight));
        const w = Math.max(1, Math.round(im.naturalWidth * k)), h = Math.max(1, Math.round(im.naturalHeight * k));
        const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
        const cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(im, 0, 0, w, h);
        const px = cx.getImageData(0, 0, w, h).data, al = new Uint8Array(w * h);
        for (let i = 0; i < al.length; i++) al[i] = px[i * 4 + 3];
        alphaCache.set(src, { w, h, al });
      } catch (err) { alphaCache.set(src, false); }
    };
    im.onerror = () => alphaCache.set(src, false);
    im.src = src;
    return null;
  }
  function solidAt(el, cx, cy) {
    const r = el.getBoundingClientRect();
    if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return false;
    if (el.__solid) return true;
    let u = (cx - r.left) / r.width; const v = (cy - r.top) / r.height;
    if (el.classList.contains("flip")) u = 1 - u;
    for (const src of el.__hit || []) {
      const a = alphaOf(src);
      if (!a) return true;   // 아직 못 읽었으면 그냥 잡히게
      const x = Math.min(a.w - 1, Math.floor(u * a.w)), y = Math.min(a.h - 1, Math.floor(v * a.h));
      let m = 0;   // 테두리 근처 몇 칸까지 봐서 얇은 선도 잡기 쉽게
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < a.w && yy < a.h) m = Math.max(m, a.al[yy * a.w + xx]);
      }
      if (m > 40) return true;
    }
    return false;
  }
  function pickAt(cx, cy) {
    const els = [...itemsEl.children].filter((e) => e.classList.contains("item"));
    els.sort((p, q) => (+q.style.zIndex || 0) - (+p.style.zIndex || 0));
    return els.find((e) => solidAt(e, cx, cy)) || null;
  }
  function bindMove(el, it) {
    el.__start = (e) => {
      e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add("drag");
      const p0 = toStage(e.clientX, e.clientY), x0 = it.x, y0 = it.y;
      const move = (ev) => {
        const p = toStage(ev.clientX, ev.clientY);
        it.x = x0 + p.x - p0.x; it.y = y0 + p.y - p0.y; clampIt(it); place(el, it); renderGlows();
      };
      const up = () => {
        el.classList.remove("drag");
        el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up);
        save();
      };
      el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    };
    el.__wheel = (e) => { setScale(el, it, it.s * (e.deltaY < 0 ? 1.06 : 1 / 1.06)); saveSoon(); };
    // 오른쪽 아래 손잡이를 끌어서 크기 조절 (바닥에 닿는 곳은 그대로)
    const rs = document.createElement("button"); rs.type = "button"; rs.className = "rs"; rs.title = "끌어서 크기 조절";
    rs.addEventListener("pointerdown", (e) => {
      if (!arrange() || e.button !== 0) return;
      e.preventDefault(); e.stopPropagation(); rs.setPointerCapture(e.pointerId); el.classList.add("drag", "sizing");
      const d = defOf(it), s0 = it.s, h0 = d.h * s0;
      const C = { x: it.x, y: it.y - h0 / 2 }, p0 = toStage(e.clientX, e.clientY);
      const r0 = Math.max(10, Math.hypot(p0.x - C.x, p0.y - C.y));
      const move = (ev) => { const p = toStage(ev.clientX, ev.clientY); setScale(el, it, s0 * Math.hypot(p.x - C.x, p.y - C.y) / r0); };
      const up = () => { el.classList.remove("drag", "sizing"); rs.removeEventListener("pointermove", move); rs.removeEventListener("pointerup", up); rs.removeEventListener("pointercancel", up); save(); };
      rs.addEventListener("pointermove", move); rs.addEventListener("pointerup", up); rs.addEventListener("pointercancel", up);
    });
    el.appendChild(rs);
  }
  function setScale(el, it, s) {
    const d = defOf(it), big = Math.max(d.w, d.h);
    it.s = +Math.min(1500 / big, Math.max(36 / big, s)).toFixed(3);
    place(el, it); renderGlows();
  }
  let hot = null;
  const setHot = (el) => {
    if (hot === el) return; if (hot) hot.classList.remove("hot"); hot = el;
    if (!el) return;
    el.classList.add("hot");
    // 크기 손잡이가 서랍에 가려지면 왼쪽 위로 옮겨 달기
    const r = el.getBoundingClientRect(), dr = $("drawer").getBoundingClientRect();
    el.classList.toggle("rs-up", r.bottom + 16 > dr.top && r.right - 16 > dr.left && r.right - 16 < dr.right);
  };
  itemsEl.addEventListener("pointerdown", (e) => {
    if (!arrange() || e.button !== 0 || e.target.closest(".x, .rs")) return;
    const el = pickAt(e.clientX, e.clientY);
    if (el && el.__start) { setHot(el); el.__start(e); }
  });
  itemsEl.addEventListener("pointermove", (e) => {
    if (!arrange() || e.buttons || e.target.closest(".x, .rs")) return;
    const el = pickAt(e.clientX, e.clientY);
    // 지금 고른 소품의 네모 안(×버튼 포함)에 있으면, 더 앞에 있는 소품이 아닌 한 그대로 유지 → 투명한 모서리의 ×도 누를 수 있게
    if (hot && el !== hot && hot.isConnected) {
      const r = hot.getBoundingClientRect(), pad = 24;
      const inside = e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad;
      if (inside && (!el || (+el.style.zIndex || 0) < (+hot.style.zIndex || 0))) return;
    }
    setHot(el);
  });
  document.addEventListener("keydown", (e) => {
    if (!arrange() || !hot || !hot.isConnected || e.target.closest("input, textarea")) return;
    const wname = hot.dataset.widget, it = wname ? store.widgets[wname] : store.items.find((o) => o.id === hot.dataset.id);
    if (!it) return;
    const k = e.key, step = e.shiftKey ? 20 : 4;
    if (k === "+" || k === "=") setScale(hot, it, it.s * 1.06);
    else if (k === "-" || k === "_") setScale(hot, it, it.s / 1.06);
    else if (k.startsWith("Arrow")) {
      it.x += k === "ArrowLeft" ? -step : k === "ArrowRight" ? step : 0;
      it.y += k === "ArrowUp" ? -step : k === "ArrowDown" ? step : 0;
      clampIt(it); place(hot, it); renderGlows();
    } else return;
    e.preventDefault(); saveSoon();
  });
  itemsEl.addEventListener("pointerleave", () => { if (!document.querySelector(".item.drag")) setHot(null); });
  itemsEl.addEventListener("wheel", (e) => {
    if (!arrange()) return;
    const el = pickAt(e.clientX, e.clientY);
    if (el && el.__wheel) { e.preventDefault(); el.__wheel(e); }
  }, { passive: false });
  itemsEl.addEventListener("dblclick", (e) => {
    if (!arrange()) return;
    const el = pickAt(e.clientX, e.clientY);
    if (el && el.__design) el.__design(e.clientX, e.clientY);
    else if (el && el.__flip) el.__flip();
  });
  function makeItem(it) {
    const d = itemDef(it.type);
    const el = document.createElement("div");
    el.className = "item" + (it.f ? " flip" : "");
    el.dataset.id = it.id; el.dataset.type = it.type;
    const img = new Image(); img.src = srcOf(d); img.alt = d.name; img.draggable = false;
    const x = document.createElement("button"); x.type = "button"; x.className = "x"; x.textContent = "×"; x.title = "치우기";
    el.append(img, x);
    place(el, it);
    x.addEventListener("pointerdown", (e) => e.stopPropagation());
    x.addEventListener("click", (e) => {
      e.stopPropagation();
      store.items = store.items.filter((o) => o !== it); save(); el.remove(); renderGlows();
    });
    el.__hit = [img.src]; alphaOf(img.src);
    bindMove(el, it);
    el.__flip = () => { it.f = !it.f; el.classList.toggle("flip", it.f); renderGlows(); save(); };
    return el;
  }
  function renderItems() {
    itemsEl.querySelectorAll(".item:not(.widget)").forEach((e) => e.remove());
    store.items = store.items.filter((it) => itemDef(it.type));
    for (const it of store.items) itemsEl.appendChild(makeItem(it));
    renderGlows();
  }
  function addItem(type, x, y) {
    const d0 = itemDef(type) || {};
    const it = { id: uid(), type, x, y, s: d0.s0 || 1, f: false };
    clampIt(it); store.items.push(it); save();
    const el = makeItem(it); el.classList.add("new"); itemsEl.appendChild(el); renderGlows();
    setTimeout(() => el.classList.remove("new"), 500);
  }

  // 시계 · 메모 (꾸미기 모드에서 옮기고 크기 바꾸기 가능, 치우기는 안 됨)
  const defaultWidgets = () => {
    const w = {};
    for (const k of ["clock", "memo"]) if (S[k] && !S[k].fixed) w[k] = { widget: k, x: S[k].x, y: S[k].y, s: S[k].s || 1, design: S[k].design };
    for (const d of S.windows || []) w[d.id] = { widget: d.id, x: d.x, y: d.y, s: d.s || 1, design: d.design };
    return w;
  };
  if (!store.widgets) store.widgets = defaultWidgets();
  // 그림 속에 그려진 시계·메모판 위에 바로 얹기 (옮기지 않음)
  function makeFixed(name, d) {
    const el = document.createElement("div"); el.className = "fixedw"; el.dataset.widget = name;
    const r = name === "clock" ? { x: d.cx - d.r, y: d.cy - d.r, w: d.r * 2, h: d.r * 2 } : d.area;
    box(el, r); el.style.zIndex = 1500;
    const over = document.createElement("div"); over.id = name; over.className = "over";
    if (name === "memo") {
      const k = d.scale || 1;
      Object.assign(over.style, { left: "0px", top: "0px", width: r.w / k + "px", height: r.h / k + "px", transform: `scale(${k})`, transformOrigin: "0 0" });
      if (d.rowH) over.style.setProperty("--row", d.rowH + "px");
      if (d.titleH) over.style.setProperty("--title", d.titleH + "px");
      if (d.ruled) over.classList.add("ruled");
    } else Object.assign(over.style, { left: "0px", top: "0px", width: "100%", height: "100%" });
    if (d.face) {   // 시계 판 그림 (바늘은 그 위에)
      const f = new Image(); f.src = BASE + d.face; f.alt = ""; f.draggable = false; f.className = "face"; el.appendChild(f);
    }
    el.appendChild(over); itemsEl.appendChild(el);
    if (name === "memo") fillMemo(over);
    if (name === "clock" && d.color) over.style.color = d.color;
  }
  const LOCK = {
    clock: "시계는 지우면 시간을 볼 수 없어서 지울 수 없어요. 옮기기·크기 조절과 디자인 변경만 할 수 있어요 (더블클릭 = 디자인 바꾸기)",
    memo: "메모지는 지우면 적어 둔 할 일이 없어져서 지울 수 없어요. 옮기기·크기 조절과 디자인 변경만 할 수 있어요 (더블클릭 = 디자인 바꾸기)",
    window: "창문은 지우면 바깥 하늘을 볼 수 없어서 지울 수 없어요. 옮기기·크기 조절과 디자인 변경만 할 수 있어요 (더블클릭 = 디자인 바꾸기)",
  };
  function makeWidget(name) {
    const d = wdef(name); if (!d) return;
    if (d.fixed) return makeFixed(name, d);
    const isWin = !!(S.windows || []).find((w) => w.id === name);
    const it = store.widgets[name] || (store.widgets[name] = defaultWidgets()[name]);
    it.widget = name;
    const el = document.createElement("div"); el.className = "item widget" + (isWin ? " window" : ""); el.dataset.widget = name;
    const inner = document.createElement("div"); inner.className = "inner";
    Object.assign(inner.style, { width: d.w + "px", height: d.h + "px" });
    const img = new Image(); if (d.src) img.src = BASE + d.src; img.alt = ""; img.draggable = false;
    if (isWin) {
      inner.append(buildWinSky(d), img);
    } else {
      const over = document.createElement("div"); over.id = name; over.className = "over";
      if (name === "clock") box(over, d.analog ? { x: d.cx - d.r, y: d.cy - d.r, w: d.r * 2, h: d.r * 2 } : d.face);
      else {
        const A = d.area, k = d.scale || 1;
        Object.assign(over.style, { left: A.x + "px", top: A.y + "px", width: A.w / k + "px", height: A.h / k + "px", transform: `scale(${k})`, transformOrigin: "0 0" });
        if (d.rowH) over.style.setProperty("--row", d.rowH + "px");
        if (d.titleH) over.style.setProperty("--title", d.titleH + "px");
        if (d.ruled) over.classList.add("ruled");
      }
      if (d.colors) for (const [k, v] of Object.entries(d.colors)) over.style.setProperty("--" + k, v);
      if (name === "memo") {   // 메모지 숨기기 단추 (마우스를 올리면 보여요) — 다시 켜기는 꾸미기 · 작업 표시줄 아이콘에서
        const hb = document.createElement("button"); hb.type = "button"; hb.className = "mhide"; hb.textContent = "숨기기"; hb.title = "메모지 숨기기";
        hb.addEventListener("pointerdown", (e) => e.stopPropagation());
        hb.addEventListener("click", (e) => { e.stopPropagation(); setMemoOff(true); });
        inner.appendChild(hb);
      }
      if (d.layers) {   // 여러 장 겹치기: 아래부터 (예: 테이블 → 시계)
        for (const ly of d.layers) { const li = new Image(); li.src = BASE + ly.src; li.alt = ""; li.draggable = false; li.className = "layer"; box(li, ly); inner.appendChild(li); }
        inner.append(over);
      } else inner.append(img, over);
      if (name === "memo") { fillMemo(over); el.classList.toggle("moff", !!store.memoOff); }
      if (name === "clock" && d.color) over.style.color = d.color;
    }
    for (const dc of d.deco || []) {
      const di = new Image(); di.src = BASE + dc.src; di.alt = ""; di.draggable = false; di.className = "deco";
      box(di, dc); inner.appendChild(di);
    }
    const x = document.createElement("button"); x.type = "button"; x.className = "x"; x.textContent = "×"; x.title = "지우기";
    x.addEventListener("pointerdown", (e) => e.stopPropagation());
    x.addEventListener("click", (e) => { e.stopPropagation(); toast(LOCK[isWin ? "window" : name], 4200); });
    el.append(inner, x);
    el.__hit = isWin ? [img.src, BASE + d.glass] : d.layers ? [] : [img.src];
    if (d.layers) el.__solid = true;
    el.__design = (cx, cy) => openDesigns(name, cx, cy);
    el.__hit.forEach(alphaOf);
    place(el, it); bindMove(el, it);
    itemsEl.appendChild(el);
  }
  // 창문 안쪽 하늘: 유리 칸 모양(_glass.png)대로만 보이게
  function buildWinSky(d) {
    const sky = document.createElement("div"); sky.className = "wsky";
    const m = `url("${BASE + d.glass}")`;
    Object.assign(sky.style, { webkitMaskImage: m, maskImage: m });
    let seed = d.w * 7 + d.h;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const st = document.createElement("div"); st.className = "wstars";
    for (let i = 0; i < Math.round((d.w * d.h) / 5200); i++) {
      const z = rnd() < 0.25 ? 5 : 3.5, s2 = document.createElement("i");
      Object.assign(s2.style, { left: (rnd() * d.w).toFixed(0) + "px", top: (rnd() * d.h * 0.6).toFixed(0) + "px", width: z + "px", height: z + "px", animationDelay: (-rnd() * 3.2).toFixed(2) + "s" });
      st.appendChild(s2);
    }
    const sun = document.createElement("div"); sun.className = "wsun";
    const moon = document.createElement("div"); moon.className = "wmoon";
    const c1 = document.createElement("div"); c1.className = "cloud wc1";
    const c2 = document.createElement("div"); c2.className = "cloud wc2";
    const hills = new Image(); hills.src = BASE + (d.view || "hills.svg"); hills.className = "whills"; hills.alt = "";
    const sn = document.createElement("div"); sn.className = "wsnow";
    for (let i = 0; i < Math.round(d.w / 14); i++) {
      const f = document.createElement("i"), z = 5 + rnd() * 7;
      Object.assign(f.style, { left: (rnd() * d.w).toFixed(0) + "px", width: z.toFixed(1) + "px", height: z.toFixed(1) + "px",
        animationDuration: (7 + rnd() * 7).toFixed(1) + "s, " + (3 + rnd() * 3).toFixed(1) + "s",
        animationDelay: (-rnd() * 14).toFixed(1) + "s, " + (-rnd() * 6).toFixed(1) + "s", opacity: (0.6 + rnd() * 0.4).toFixed(2) });
      f.style.setProperty("--fall", d.h + 30 + "px");
      sn.appendChild(f);
    }
    sky.append(st, sun, moon, c1, c2, hills, sn);
    sky.dataset.sun = d.sun ? 1 : 0; sky.dataset.moon = d.moon ? 1 : 0;
    sky.dataset.w = d.w; sky.dataset.h = d.h;
    return sky;
  }
  const KIND_NAME = { window: "창문", clock: "시계", memo: "메모지" };
  function closeDesigns() { const p = $("designs"); if (p) p.remove(); }
  function openDesigns(name, cx, cy) {
    closeDesigns(); closeMenu();
    const kind = kindOf(name), list = DESIGNS[kind]; if (!list.length) return;
    const base = (S.windows || []).find((w) => w.id === name) || S[name];
    const cur = wdef(name).design;
    const p = document.createElement("div"); p.id = "designs";
    p.innerHTML = `<div class="dh"><b>${KIND_NAME[kind]} 디자인</b><button type="button" class="cls" aria-label="닫기">×</button></div><div class="grid"></div>`;
    const grid = p.querySelector(".grid");
    list.forEach((ds, i) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "opt" + (ds.id === cur ? " on" : "");
      const src = kind === "window" ? (ds.src || `windows/w${ds.id}_${base.side}.png`) : (ds.thumb || ds.src || (ds.layers && ds.layers[ds.layers.length - 1].src));
      b.innerHTML = `<img alt="" src="${BASE + src}"><span>${ds.name || String(i + 1).padStart(2, "0")}</span>`;
      b.addEventListener("click", () => {
        store.widgets[name].design = ds.id; save();
        renderWidgets(); renderGlows();
        grid.querySelectorAll(".opt").forEach((o) => o.classList.toggle("on", o === b));
      });
      grid.appendChild(b);
    });
    p.querySelector(".cls").addEventListener("click", closeDesigns);
    document.body.appendChild(p);
    // 고른 물건을 가리지 않게 옆에 띄우기
    const r = p.getBoundingClientRect(), wEl = itemsEl.querySelector(`[data-widget="${name}"]`);
    const t = wEl ? wEl.getBoundingClientRect() : { left: cx, right: cx, top: cy, bottom: cy, width: 0, height: 0 };
    let left = t.right + 18, top = t.top + t.height / 2 - r.height / 2;
    if (left + r.width > innerWidth - 8) left = t.left - r.width - 18;
    if (left < 8) { left = (innerWidth - r.width) / 2; top = t.top - r.height - 18; if (top < 8) top = t.bottom + 18; }
    p.style.left = Math.max(8, Math.min(left, innerWidth - r.width - 8)) + "px";
    p.style.top = Math.max(8, Math.min(top, innerHeight - r.height - 8)) + "px";
  }
  document.addEventListener("pointerdown", (e) => { const p = $("designs"); if (p && !p.contains(e.target)) closeDesigns(); }, true);
  // Esc: 디자인 창이 열려 있으면 그것만 닫기 (꾸미기는 그대로)
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && $("designs")) { closeDesigns(); e.stopImmediatePropagation(); } }, true);
  function renderWidgets() {
    itemsEl.querySelectorAll(".widget, .fixedw").forEach((e) => e.remove());
    for (const d of S.windows || []) makeWidget(d.id);
    makeWidget("clock"); makeWidget("memo"); lastClock = ""; lastSky = ""; tick();
  }

  // 밤에 켜지는 불빛
  // 달빛: 밤에 어둡게 덮는 색 위로 달 둘레를 은은하게 밝혀요 (달이 칙칙해 보이지 않게)
  function moonGlow(moon) {
    if (!S.sky || !S.sky.moonSrc || S.sky.moonGlow === false) return;   // 달 그림에 빛이 이미 있으면 따로 안 덮어요
    let g = $("moonglow");
    if (!g) { g = document.createElement("div"); g.id = "moonglow"; const gl = $("glows"); if (!gl) return; gl.after(g); }
    const R = (S.sky.moonSize || 100) * 0.62;
    Object.assign(g.style, { left: parseFloat(moon.style.left) - R + "px", top: parseFloat(moon.style.top) - R + "px",
      width: R * 2 + "px", height: R * 2 + "px", opacity: moon.style.opacity || 0 });
  }
  function renderGlows() {
    const g = $("glows"); g.innerHTML = "";
    const add = (gx, gy, R, k = 1) => {
      const i = document.createElement("i");
      Object.assign(i.style, { left: gx - R + "px", top: gy - R + "px", width: R * 2 + "px", height: R * 2 + "px", opacity: k });
      g.appendChild(i);
    };
    for (const [x, y, r, k] of S.glows || []) add(x, y, r, k);
    const NL = (ver() && ver().nightLights) || S.nightLights;
    if (NL && NL.length) {   // 밤에 켜지는 창문 불빛 그림 (어둡게 덮는 색 위에 그대로)
      let nl = $("nightlights");
      if (!nl) { nl = document.createElement("div"); nl.id = "nightlights"; g.before(nl); }
      nl.innerHTML = "";
      for (const L of NL) {
        const im = new Image(); im.src = BASE + L.src; im.alt = ""; im.className = "nightlight"; box(im, L); nl.appendChild(im);
      }
    }
    for (const it of store.items) {
      const d = itemDef(it.type); if (!d || !d.glow) continue;
      const w = d.w * it.s, h = d.h * it.s, left = it.x - w / 2, top = it.y - h;
      for (const [px, py, r] of d.glow) add(left + (it.f ? d.w - px : px) * it.s, top + py * it.s, r * it.s);
    }
  }

  // ── 메모 ─────────────────────────────────────────
  function fillMemo(m) {
    const M = wdef("memo");
    const t = document.createElement("div"); t.className = "mt"; t.textContent = M.title; m.appendChild(t);
    for (let i = 0; i < M.lines; i++) {
      const row = document.createElement("div");
      row.className = "row" + (store.memo.done.includes(i) ? " done" : "");
      const ck = document.createElement("span"); ck.className = "ck";
      const inp = document.createElement("input");
      inp.value = store.memo.lines[i] || ""; inp.maxLength = 16; inp.spellcheck = false;
      if (i === 0) inp.placeholder = "눌러서 적어요";
      ck.addEventListener("click", () => {
        const d = store.memo.done, k = d.indexOf(i);
        if (k < 0) d.push(i); else d.splice(k, 1);
        row.classList.toggle("done", k < 0); save();
      });
      inp.addEventListener("pointerdown", async (e) => {
        if (!api || document.activeElement === inp) return;
        e.preventDefault(); await keyboard(true); inp.focus();
      });
      inp.addEventListener("input", () => { store.memo.lines[i] = inp.value; saveSoon(); });
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") inp.blur(); });
      inp.addEventListener("blur", () => { save(); keyboard(false); });
      row.append(ck, inp); m.appendChild(row);
    }
  }
  // 메모지 숨기기 · 다시 켜기 (적어 둔 할 일은 그대로 남아 있어요)
  function setMemoOff(off) {
    store.memoOff = !!off; save();
    const w = document.querySelector('.widget[data-widget="memo"], .fixedw[data-widget="memo"]'); if (w) w.classList.toggle("moff", store.memoOff);
    document.querySelectorAll("#drawer .opt[data-memo]").forEach((b) => b.classList.toggle("on", (b.dataset.memo === "off") === store.memoOff));
    if (api && api.memoState) api.memoState(store.memoOff);
    toast(store.memoOff ? "메모지를 숨겼어요 · 꾸미기나 작업 표시줄 아이콘에서 다시 켤 수 있어요" : "메모지를 다시 켰어요", 3000);
  }
  const keyboard = (on) => (api && api.keyboard ? api.keyboard(on) : Promise.resolve());

  // ── 비눗방울 아이콘 ───────────────────────────────
  const dock = $("dock"), tip = $("tip");
  function renderDock() {
    dock.innerHTML = "";
    renderDeskGrid();
    if (iconMode() === "desk") { dock.style.display = "none"; return; }
    dock.style.display = "";
    const D = S.dock, list = [...store.apps.map((a, i) => ({ a, i })), { more: true }];
    const total = list.length * D.size + (list.length - 1) * D.gap;
    let x = D.cx - total / 2;
    if (D.bar) {
      const bar = document.createElement("div"); bar.className = "dockbar";
      const pad = Math.round(D.size * (D.barPad || 0.16));
      box(bar, { x: x - pad, y: D.cy - D.size / 2 - pad, w: total + pad * 2, h: D.size + pad * 2 });
      dock.appendChild(bar);
    }
    const set = iconSet();
    const tints = set.tints || D.tints || ["226,214,196"];   // 방울 색 (아이콘 그림 묶음마다 다르게)
    dock.style.setProperty("--sh", set.shadow || "190,110,128");
    dock.style.setProperty("--bar", set.bar || "255,242,245");
    if (D.icon) dock.style.setProperty("--icon", D.icon + "%");
    // 방울 그림 (스킨에 있으면 색 동그라미 대신 그 그림 안에 아이콘)
    dock.classList.toggle("framed", !!D.frame);
    if (D.frame) dock.style.setProperty("--frame", `url("${BASE + D.frame}")`);
    list.forEach((o, k) => {
      const b = document.createElement("div");
      b.className = "bubble";
      Object.assign(b.style, { left: x + "px", top: D.cy - D.size / 2 + "px", width: D.size + "px", height: D.size + "px", animationDelay: -k * 0.62 + "s" });
      b.style.setProperty("--t", tints[k % tints.length]);
      const shell = document.createElement("div"); shell.className = "b";
      const img = new Image(); img.draggable = false; img.alt = "";
      const iconSrc = (n) => iconUrl(n);
      if (o.more) { img.src = iconSrc(D.more || "add"); b.dataset.name = "꾸미기"; b.id = "btnMore"; }
      else if (o.a.img) { img.src = o.a.img; img.className = "app"; b.dataset.name = o.a.name; }
      else { img.src = iconSrc(o.a.icon || "add"); b.dataset.name = o.a.name || "비어 있음"; }
      b.append(shell, img);
      b.addEventListener("mouseenter", () => showTip(b));
      b.addEventListener("mouseleave", hideTip);
      b.addEventListener("click", () => { popAnim(b); if (o.more) setEdit(true); else launch(o.i); });
      if (!o.more) {
        b.dataset.i = o.i;
        b.addEventListener("contextmenu", (e) => { e.preventDefault(); hideTip(); openMenu(e, o.i); });
        b.addEventListener("dragover", (e) => { e.preventDefault(); b.classList.add("drop"); });
        b.addEventListener("dragleave", () => b.classList.remove("drop"));
        b.addEventListener("drop", async (e) => {
          e.preventDefault(); b.classList.remove("drop");
          if (o.a.special === "desktop") return addToDesktop(e);
          const f = e.dataTransfer.files[0];
          if (!f) return;
          if (!api) return toast("윈도우 앱에서는 아이콘을 끌어다 놓으면 바로 연결돼요");
          const r = await api.describe(api.pathOf(f));
          if (r) setApp(o.i, r);
        });
      }
      dock.appendChild(b);
      x += D.size + D.gap;
    });
  }
  // ── 바탕화면 아이콘: 윈도우 바탕화면의 파일·폴더 (+ 아이콘 모양이 '바탕화면'이면 앱 아이콘도) ──
  let deskFiles = [];
  function iconMode() { return store.iconMode === "desk" ? "desk" : "dock"; }
  async function loadDesktop() {
    if (!api || !api.desktopList) return;
    try { deskFiles = (await api.desktopList()) || []; } catch { deskFiles = []; }
    renderDeskGrid(); if ($("deskpanel")) fillDeskPanel();
  }
  function setIconMode(m) {
    store.iconMode = m; save(); renderDock(); renderThumbs();
    toast(m === "desk" ? "아이콘을 바탕화면에 놓았어요 (두 번 누르면 열려요)" : "아이콘을 아래 줄로 옮겼어요");
  }
  // 아이콘 그림 묶음 (키티 · 짱구): 같은 이름의 그림이 그 묶음 폴더에 있으면 그걸 써요
  function iconSet() { const L = S.iconSets || []; return L.find((x) => x.id === store.iconSet) || L[0] || { id: "kitty", dir: "" }; }
  function iconUrl(n) {
    const f = /\./.test(n) ? n : n + ".svg", set = iconSet();
    return BASE + "icons/" + (set.dir && (set.files || []).includes(f) ? set.dir : "") + f;
  }
  function setIconSet(id) {
    store.iconSet = id; save(); renderDock(); renderThumbs(); if ($("deskpanel")) fillDeskPanel();
    toast(`아이콘을 ‘${iconSet().name}’ 그림으로 바꿨어요`);
  }
  function renderDeskGrid() {
    let g = $("deskgrid");
    if (!g) { g = document.createElement("div"); g.id = "deskgrid"; $("dock").before(g); }
    g.innerHTML = "";
    const G = S.deskGrid || { x: 30, y: 30, cw: 100, ch: 108, cols: 3, rows: 8 };
    const list = [];
    if (iconMode() === "desk") { store.apps.forEach((a, i) => list.push({ app: a, i })); list.push({ more: true }); }
    if (iconMode() === "desk") for (const f of deskFiles) list.push({ file: f });
    // 화면 위·왼쪽이 잘려 보이는 모니터(작업 표시줄 등)에서도 보이는 곳 안쪽에서 시작
    const left = Math.max(0, vis.x0) + G.x, top = Math.max(0, vis.y0) + G.y;
    const bottom = Math.min(1080, vis.y1) - (iconMode() === "desk" ? 30 : 150);
    const rows = Math.max(3, Math.min(G.rows, Math.floor((bottom - top) / G.ch)));
    const per = G.cols * rows;
    const cl = $("cloudlayer");
    if (cl) {
      const blocks = Math.ceil(list.length / per), right = list.length ? left + Math.min(list.length, blocks * G.cols) * G.cw - (S.sky ? S.sky.x : 0) : 0;
      const m = list.length ? `linear-gradient(to right, transparent 0, transparent ${right + 10}px, #000 ${right + 90}px)` : "none";
      cl.style.webkitMaskImage = m; cl.style.maskImage = m;
    }
    list.forEach((o, k) => {
      const blk = Math.floor(k / per), kk = k % per;
      const el = document.createElement("div"); el.className = "dicon";
      Object.assign(el.style, { left: left + (blk * G.cols + (kk % G.cols)) * G.cw + "px", top: top + Math.floor(kk / G.cols) * G.ch + "px", width: G.cw + "px" });
      const im = new Image(); im.draggable = false; im.alt = "";
      let name;
      if (o.more) { im.src = iconUrl(S.dock.more || "bag.png"); name = "꾸미기"; el.id = "deskMore"; }
      else if (o.app) { const a = o.app; if (a.img) { im.src = a.img; im.className = "sys"; } else im.src = iconUrl(a.icon || "add"); name = a.name || "비어 있음"; }
      else { const f = o.file; if (f.cute) im.src = iconUrl(f.cute + ".png"); else if (f.icon) { im.src = f.icon; im.className = "sys"; } else im.src = iconUrl(f.isDir ? "folder.png" : "note.png"); name = f.name; }
      const lab = document.createElement("span"); lab.textContent = name; el.title = name;
      el.append(im, lab);
      el.addEventListener("click", () => {
        g.querySelectorAll(".dicon.sel").forEach((x) => x.classList.remove("sel")); el.classList.add("sel");
        if (!store.dblHint) { store.dblHint = true; save(); toast("바탕화면 아이콘은 두 번 누르면 열려요"); }
      });
      el.addEventListener("dblclick", () => { if (o.more) setEdit(true); else if (o.app) launch(o.i); else openFile(o.file); });
      el.addEventListener("contextmenu", (e) => { e.preventDefault(); e.stopPropagation(); if (o.app) openMenu(e, o.i); else if (o.file) fileMenu(e, o.file); });
      g.appendChild(el);
    });
  }
  async function openFile(f) {
    if (!api) return;
    const r = await api.desktopOpen(f.path);
    if (r && r.error) toast(`‘${f.name}’을(를) 열지 못했어요`);
  }
  function fileMenu(e, f) {
    menu.innerHTML = "";
    const add = (label, fn) => { const d = document.createElement("div"); d.textContent = label; d.addEventListener("click", () => { closeMenu(); fn(); }); menu.appendChild(d); };
    add("열기", () => openFile(f));
    add("파일 위치 열기", () => api && api.desktopReveal(f.path));
    menu.classList.add("on");
    const r = menu.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(e.clientX, innerWidth - r.width - 8)) + "px";
    menu.style.top = Math.max(8, Math.min(e.clientY, innerHeight - r.height - 8)) + "px";
  }
  document.addEventListener("pointerdown", (e) => { if (!e.target.closest(".dicon")) document.querySelectorAll(".dicon.sel").forEach((x) => x.classList.remove("sel")); }, true);
  // 탐색기에서 파일·폴더·프로그램을 스킨 위에 끌어 놓으면 바탕화면에 바로가기가 생겨요
  async function addToDesktop(e) {
    const fs_ = [...(e.dataTransfer && e.dataTransfer.files || [])];
    if (!fs_.length) return;
    if (!api || !api.desktopAdd) return toast("윈도우 앱에서는 끌어 놓으면 바탕화면에 생겨요");
    const n = await api.desktopAdd(fs_.map((f) => api.pathOf(f)).filter(Boolean));
    toast(n ? `바탕화면에 ${n}개 놓았어요` : "이미 바탕화면에 있어요");
    setTimeout(loadDesktop, 700);
  }
  document.addEventListener("drop", (e) => { if (e.target.closest && e.target.closest(".bubble")) return; e.preventDefault(); addToDesktop(e); });

  // ── 바탕화면 보관함 (아래 줄 '바탕화면' 방울) ──
  let deskPanelFor = -1;
  function toggleDeskPanel(i, forceOpen) {
    const old = $("deskpanel");
    if (old && !forceOpen) { closeDeskPanel(); return; }
    if (old) old.remove();
    deskPanelFor = i;
    const p = document.createElement("div"); p.id = "deskpanel";
    p.innerHTML = `<div class="dph"><b>바탕화면</b><span class="cnt"></span><button type="button" class="folder">폴더 열기</button><button type="button" class="x" aria-label="닫기">×</button></div><div class="dpg"></div><p class="dpn">파일 · 폴더 · 프로그램을 이 칸이나 ‘바탕화면’ 방울에 끌어 놓으면 바탕화면에 생겨요</p>`;
    p.querySelector(".x").addEventListener("click", closeDeskPanel);
    p.querySelector(".folder").addEventListener("click", () => api && api.desktopFolder && api.desktopFolder());
    p.addEventListener("dragover", (e) => { e.preventDefault(); p.classList.add("drop"); });
    p.addEventListener("dragleave", () => p.classList.remove("drop"));
    p.addEventListener("drop", (e) => { e.preventDefault(); e.stopPropagation(); p.classList.remove("drop"); addToDesktop(e); });
    $("stage").appendChild(p);
    // 방울 바로 위에
    const b = document.querySelector(`.bubble[data-i="${i}"]`) || $("deskMore");
    const bx = b ? parseFloat(b.style.left) + S.dock.size / 2 : 960;
    const W = 600;
    Object.assign(p.style, { left: Math.max(20, Math.min(1900 - W, bx - W / 2)) + "px", width: W + "px", bottom: 1080 - (S.dock.cy - S.dock.size / 2) + 26 + "px" });
    fillDeskPanel(); loadDesktop();
  }
  function closeDeskPanel() { const p = $("deskpanel"); if (p) p.remove(); deskPanelFor = -1; }
  function fillDeskPanel() {
    const p = $("deskpanel"); if (!p) return;
    const g = p.querySelector(".dpg"); g.innerHTML = "";
    p.querySelector(".cnt").textContent = deskFiles.length ? `${deskFiles.length}개` : "";
    if (!api) { g.innerHTML = '<div class="empty">윈도우 앱에서는 바탕화면의 파일 · 폴더가 여기에 모두 보여요</div>'; return; }
    if (!deskFiles.length) { g.innerHTML = '<div class="empty">바탕화면이 비어 있어요</div>'; return; }
    for (const f of deskFiles) {
      const el = document.createElement("div"); el.className = "dpi"; el.title = f.name;
      const im = new Image(); im.draggable = false; im.alt = "";
      if (f.cute) im.src = iconUrl(f.cute + ".png"); else if (f.icon) { im.src = f.icon; im.className = "sys"; } else im.src = iconUrl(f.isDir ? "folder.png" : "note.png");
      const lab = document.createElement("span"); lab.textContent = f.name;
      el.append(im, lab);
      el.addEventListener("click", () => openFile(f));
      el.addEventListener("contextmenu", (e) => { e.preventDefault(); e.stopPropagation(); fileMenu(e, f); });
      g.appendChild(el);
    }
  }
  document.addEventListener("pointerdown", (e) => {
    const p = $("deskpanel"); if (!p) return;
    if (p.contains(e.target) || e.target.closest(".bubble") || e.target.closest("#menu") || e.target.closest(".dicon")) return;
    closeDeskPanel();
  }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDeskPanel(); });
  function showTip(b) {
    const D = S.dock;
    tip.textContent = b.dataset.name;
    tip.style.left = parseFloat(b.style.left) + D.size / 2 + "px";
    tip.style.top = D.cy - D.size / 2 - 12 + "px";
    tip.classList.add("on");
  }
  const hideTip = () => tip.classList.remove("on");
  function popAnim(b) { b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); setTimeout(() => b.classList.remove("pop"), 450); }

  async function launch(i) {
    const a = store.apps[i]; if (!a) return;
    if (a.special === "desktop") return toggleDeskPanel(i);
    if (!a.target) return pickFor(i, "file");
    if (!api) return toast(`‘${a.name}’ 열기 — 윈도우 앱에서는 바로 실행돼요`);
    const r = await api.launch(a.target);
    if (r && r.error) toast(`‘${a.name}’을(를) 찾지 못했어요. 오른쪽 클릭 → 프로그램 연결하기로 골라 주세요`);
  }
  async function pickFor(i, kind) {
    if (!api) return toast("윈도우 앱에서 내 컴퓨터의 프로그램·폴더를 고를 수 있어요");
    const r = await api.pick(kind);
    if (r) setApp(i, r);
  }
  function setApp(i, r) {
    const a = store.apps[i];
    a.target = r.target; a.name = r.name;
    if (r.cute) { a.icon = r.cute + ".png"; a.img = null; } else a.img = r.icon || null;   // 만들어 둔 아이콘과 맞으면 그 아이콘으로
    save(); renderDock(); toast(`‘${r.name}’ 연결했어요`);
  }

  // 오른쪽 클릭 메뉴
  const menu = $("menu");
  itemsEl.addEventListener("contextmenu", (e) => {
    if (!arrange()) return;
    const el = e.target.closest(".x") ? e.target.closest(".item") : pickAt(e.clientX, e.clientY); if (!el) return;
    e.preventDefault();
    const wname = el.dataset.widget, it = wname ? store.widgets[wname] : store.items.find((o) => o.id === el.dataset.id);
    if (!it) return;
    const all = [...store.items, ...Object.values(store.widgets)].map(zOf);
    menu.innerHTML = "";
    const add = (label, fn) => { const d = document.createElement("div"); d.textContent = label; d.addEventListener("click", () => { closeMenu(); fn(); }); menu.appendChild(d); };
    add("맨 앞으로", () => { it.z = Math.max(...all) + 1; place(el, it); save(); });
    add("맨 뒤로", () => { it.z = Math.max(8, Math.min(...all.filter((z) => z > 7)) - 1); place(el, it); save(); });
    add("크게", () => { setScale(el, it, it.s * 1.15); save(); });
    add("작게", () => { setScale(el, it, it.s / 1.15); save(); });
    if (!wname) add("좌우 뒤집기", () => el.__flip());
    else add("디자인 바꾸기", () => openDesigns(wname, e.clientX, e.clientY));
    menu.appendChild(document.createElement("hr"));
    add("지우기", () => (wname ? toast(LOCK[el.classList.contains("window") ? "window" : wname], 4200) : el.querySelector(".x").click()));
    menu.classList.add("on");
    const r = menu.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(e.clientX, innerWidth - r.width - 8)) + "px";
    menu.style.top = Math.max(8, Math.min(e.clientY, innerHeight - r.height - 8)) + "px";
  });
  function openMenu(e, i) {
    menu.innerHTML = "";
    const add = (label, fn) => {
      const d = document.createElement("div"); d.textContent = label;
      d.addEventListener("click", () => { closeMenu(); fn(); }); menu.appendChild(d);
    };
    if (store.apps[i] && store.apps[i].special === "desktop") {
      add("바탕화면 열기", () => toggleDeskPanel(i, true));
      add("바탕화면 폴더 열기 (탐색기)", () => api && api.desktopFolder && api.desktopFolder());
      add("이름 바꾸기", () => rename(i, e.clientX, e.clientY));
      menu.classList.add("on");
      const r0 = menu.getBoundingClientRect();
      menu.style.left = Math.max(8, Math.min(e.clientX, innerWidth - r0.width - 8)) + "px";
      menu.style.top = Math.max(8, e.clientY - r0.height - 8) + "px";
      return;
    }
    add("프로그램 연결하기…", () => pickFor(i, "file"));
    add("폴더 연결하기…", () => pickFor(i, "folder"));
    add("이름 바꾸기", () => rename(i, e.clientX, e.clientY));
    menu.appendChild(document.createElement("hr"));
    add("처음 아이콘으로 되돌리기", () => { store.apps[i] = { ...S.apps[i] }; save(); renderDock(); });
    menu.classList.add("on");
    const r = menu.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(e.clientX, innerWidth - r.width - 8)) + "px";
    menu.style.top = Math.max(8, e.clientY - r.height - 8) + "px";
  }
  const closeMenu = () => menu.classList.remove("on");

  // 이름 바꾸기
  const pop = $("pop"), popInput = $("popInput");
  let popIndex = -1;
  async function rename(i, cx, cy) {
    popIndex = i; popInput.value = store.apps[i].name || "";
    pop.classList.add("on");
    const r = pop.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(cx - r.width / 2, innerWidth - r.width - 8)) + "px";
    pop.style.top = Math.max(8, cy - r.height - 16) + "px";
    await keyboard(true); popInput.focus(); popInput.select();
  }
  function closePop(ok) {
    if (!pop.classList.contains("on")) return;
    const v = popInput.value.trim();
    if (ok && v && store.apps[popIndex]) { store.apps[popIndex].name = v; save(); renderDock(); }
    pop.classList.remove("on"); keyboard(false);
  }
  $("popOk").addEventListener("click", () => closePop(true));
  popInput.addEventListener("keydown", (e) => { if (e.key === "Enter") closePop(true); if (e.key === "Escape") closePop(false); });

  // ── 꾸미기 모드 ───────────────────────────────────
  let edit = false;
  if (S.versionOnly) {
    document.body.classList.add("vonly");
    const hint = document.querySelector("#drawer .dhead .hint"); if (hint) hint.textContent = "배경과 아이콘 모양을 골라요";
  }
  function setEdit(on) {
    edit = !!on;
    document.body.classList.toggle("edit", edit);
    $("drawer").setAttribute("aria-hidden", String(!edit));
    hideTip(); closeMenu(); closeDesigns(); closeDeskPanel();
    if (edit) requestAnimationFrame(updArrows);
    if (!edit) save();
  }
  $("btnDone").addEventListener("click", () => setEdit(false));
  $("btnFold").addEventListener("click", () => {
    const f = $("drawer").classList.toggle("fold");
    $("btnFold").textContent = f ? "서랍 올리기" : "서랍 내리기";
  });
  // 지금 배치를 글자로 복사 (기본 배치로 옮길 때 씀)
  $("btnCopy").addEventListener("click", async () => {
    const r = (n) => Math.round(n), r3 = (n) => Math.round(n * 1000) / 1000;
    const items = store.items.filter((it) => S.items[it.type]).map((it) => {
      const o = { type: it.type, x: r(it.x), y: r(it.y), s: r3(it.s) };
      if (it.f) o.f = true; if (it.z != null) o.z = it.z; return o;
    });
    const widgets = {};
    for (const [k, w] of Object.entries(store.widgets || {})) { widgets[k] = { x: r(w.x), y: r(w.y), s: r3(w.s) }; if (w.z != null) widgets[k].z = w.z; if (w.design) widgets[k].design = w.design; }
    const text = "바탕화면메이트 배치 " + JSON.stringify({ v: S.layoutVersion, items, widgets });
    let ok = false;
    try { if (api && api.copy) ok = await api.copy(text); else { await navigator.clipboard.writeText(text); ok = true; } } catch (err) { ok = false; }
    if (ok) return toast("배치를 복사했어요. 채팅에 붙여 넣어 주세요", 3600);
    const box = document.createElement("div"); box.id = "copybox";
    box.innerHTML = `<p>아래 글자를 모두 복사해서(Ctrl+A → Ctrl+C) 채팅에 붙여 넣어 주세요</p><textarea readonly></textarea><button type="button">닫기</button>`;
    box.querySelector("textarea").value = text;
    box.querySelector("button").addEventListener("click", () => box.remove());
    document.body.appendChild(box); const ta = box.querySelector("textarea"); ta.focus(); ta.select();
  });
  $("btnReset").addEventListener("click", () => { store.items = defaultItems(); store.widgets = defaultWidgets(); save(); renderItems(); renderWidgets(); toast("처음 배치로 돌려놨어요"); });

  $("thumbs").addEventListener("wheel", (e) => {   // 마우스 휠로 서랍 옆으로 넘기기
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); $("thumbs").scrollLeft += e.deltaY; }
  }, { passive: false });
  function renderAccum() {
    const acc = $("accum"); if (!acc) return;
    acc.innerHTML = "";
    const A = ver() && ver().accum;
    acc.style.display = A ? "" : "none";
    if (!A) return;
    const img = (src) => { const im = new Image(); im.src = BASE + src; im.alt = ""; im.draggable = false; return im; };
    if (A.path) { const p = img(A.path.src); p.className = "pathsnow"; box(p, A.path); p.style.setProperty("--pmax", A.path.max || 0.6); acc.appendChild(p); }
    for (const c of [...(A.sills || []), ...(A.drift ? [A.drift] : [])]) {
      const w = document.createElement("div"); w.className = "clip"; box(w, c); w.appendChild(img(c.src)); acc.appendChild(w);
    }
    snowT0 = Date.now(); lastSnow = -1;
  }
  function applyVersion(id) {
    store.version = id; save();
    const v = ver(); if (!v) return;
    $("bg").src = BASE + (v.background || S.background);
    if ($("bgnight") && (v.nightBackground || S.nightBackground)) $("bgnight").src = BASE + (v.nightBackground || S.nightBackground);
    if ($("snowfront")) $("snowfront").style.display = v.snow ? "" : "none";
    renderAccum(); renderGlows(); winterFx(); lastSky = ""; tick();
    document.querySelectorAll(".vcard").forEach((c) => c.classList.toggle("on", c.dataset.v === v.id));
  }
  function renderThumbs() {
    const t = $("thumbs"); t.innerHTML = "";
    if (S.versionOnly) {
      for (const v of VERS) {
        const c = document.createElement("button"); c.type = "button"; c.className = "vcard" + (ver() === v ? " on" : ""); c.dataset.v = v.id;
        const img = new Image(); img.src = BASE + v.thumb; img.alt = ""; img.draggable = false;
        const sp = document.createElement("span"); sp.textContent = v.name;
        c.append(img, sp); c.addEventListener("click", () => applyVersion(v.id));
        t.appendChild(c);
      }
      addOpts(t);
      return;
    }
    function addOpts(t) {
      const og = document.createElement("div"); og.className = "optgroup";
      const ob = document.createElement("b"); ob.textContent = "아이콘 모양"; og.appendChild(ob);
      for (const [id, label] of [["dock", "아래 줄"], ["desk", "바탕화면"]]) {
        const bt = document.createElement("button"); bt.type = "button"; bt.className = "opt" + (iconMode() === id ? " on" : ""); bt.dataset.m = id; bt.textContent = label;
        bt.addEventListener("click", () => setIconMode(id)); og.appendChild(bt);
      }
      t.appendChild(og);
      if (S.memo) {
      const mg = document.createElement("div"); mg.className = "optgroup";
      const mb = document.createElement("b"); mb.textContent = "메모지"; mg.appendChild(mb);
      for (const [id, label] of [["on", "보이기"], ["off", "숨기기"]]) {
        const bt = document.createElement("button"); bt.type = "button"; bt.className = "opt" + ((id === "off") === !!store.memoOff ? " on" : ""); bt.dataset.memo = id; bt.textContent = label;
        bt.addEventListener("click", () => { if ((id === "off") !== !!store.memoOff) setMemoOff(id === "off"); }); mg.appendChild(bt);
      }
      t.appendChild(mg);
      }
      seaOpts(t);
      ballOpts(t);
      if (S.about) {
        const ig = document.createElement("div"); ig.className = "optgroup";
        const ib = document.createElement("b"); ib.textContent = "정보"; ig.appendChild(ib);
        const bt = document.createElement("button"); bt.type = "button"; bt.className = "opt"; bt.textContent = "저작권 안내";
        bt.addEventListener("click", showAbout); ig.appendChild(bt); t.appendChild(ig);
      }
      if ((S.iconSets || []).length > 1) {
        const sg = document.createElement("div"); sg.className = "optgroup";
        const sb = document.createElement("b"); sb.textContent = "아이콘 그림"; sg.appendChild(sb);
        for (const set of S.iconSets) {
          const bt = document.createElement("button"); bt.type = "button"; bt.className = "opt" + (iconSet().id === set.id ? " on" : ""); bt.dataset.set = set.id; bt.textContent = set.name;
          bt.addEventListener("click", () => setIconSet(set.id)); sg.appendChild(bt);
        }
        t.appendChild(sg);
      }
    }
    const up = document.createElement("div"); up.className = "thumb upload"; up.id = "btnUpload";
    up.innerHTML = '<div class="ti"><span class="plus">+</span></div><span>사진 올리기</span>';
    up.addEventListener("pointerdown", (e) => startAdd(e, null, up));
    t.appendChild(up);
    const list = [...store.custom.map((c) => [c.id, c, true]), ...Object.entries(S.items).map(([k, d]) => [k, d, false])];
    for (const [type, d, mine] of list) {
      const c = document.createElement("div"); c.className = "thumb" + (mine ? " mine" : ""); c.dataset.type = type;
      const ti = document.createElement("div"); ti.className = "ti";
      const img = new Image(); img.src = srcOf(d); img.alt = ""; img.draggable = false;
      const sp = document.createElement("span"); sp.textContent = d.name;
      ti.appendChild(img); c.append(ti, sp);
      if (mine) {
        const x = document.createElement("button"); x.type = "button"; x.className = "del"; x.textContent = "×"; x.title = "내 사진 지우기";
        x.addEventListener("pointerdown", (e) => e.stopPropagation());
        x.addEventListener("click", (e) => { e.stopPropagation(); removeCustom(type); });
        c.appendChild(x);
      }
      c.addEventListener("pointerdown", (e) => startAdd(e, type, c));
      t.appendChild(c);
    }
    if (S.drawerOpts) addOpts(t);
    requestAnimationFrame(updArrows);
  }
  // 서랍 옆으로 넘기기: 화살표 · 빈 곳 끌기 · 칸을 옆으로 밀기
  const th = $("thumbs");
  function updArrows() {
    const max = th.scrollWidth - th.clientWidth;
    $("arrL").classList.toggle("off", th.scrollLeft <= 2);
    $("arrR").classList.toggle("off", th.scrollLeft >= max - 2);
    th.classList.toggle("fadeL", th.scrollLeft > 2);
    th.classList.toggle("fadeR", th.scrollLeft < max - 2);
  }
  th.addEventListener("scroll", updArrows);
  $("arrL").addEventListener("click", () => th.scrollBy({ left: -th.clientWidth * 0.8, behavior: "smooth" }));
  $("arrR").addEventListener("click", () => th.scrollBy({ left: th.clientWidth * 0.8, behavior: "smooth" }));
  th.addEventListener("pointerdown", (e) => {          // 칸 사이 빈 곳을 잡고 끌어도 넘어가게
    if (e.target !== th || e.button !== 0) return;
    e.preventDefault(); th.setPointerCapture(e.pointerId);
    const sx = e.clientX, sl = th.scrollLeft;
    const move = (ev) => { th.scrollLeft = sl - (ev.clientX - sx); th.classList.add("dragging"); };
    const up = () => { th.classList.remove("dragging"); th.removeEventListener("pointermove", move); th.removeEventListener("pointerup", up); th.removeEventListener("pointercancel", up); };
    th.addEventListener("pointermove", move); th.addEventListener("pointerup", up); th.addEventListener("pointercancel", up);
  });
  // 내 사진 올리기: 너무 크면 줄여서 저장 (투명 배경 PNG면 스티커처럼 붙어요)
  const fileInput = document.createElement("input");
  fileInput.type = "file"; fileInput.accept = "image/*"; fileInput.style.display = "none";
  document.body.appendChild(fileInput);
  function readFile() {
    return new Promise((res) => {
      fileInput.value = "";
      fileInput.onchange = () => {
        const f = fileInput.files[0]; if (!f) return res(null);
        const r = new FileReader(); r.onload = () => res({ name: f.name, data: r.result }); r.onerror = () => res(null); r.readAsDataURL(f);
      };
      fileInput.click();
    });
  }
  async function uploadPhoto() {
    const got = api && api.pickImage ? await api.pickImage() : await readFile();
    if (!got) return;
    const img = await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = got.data; });
    if (!img) return toast("이 파일은 열 수 없어요. PNG나 JPG로 올려 주세요");
    const MAX = 520, k = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
    cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    let data = cv.toDataURL("image/webp", 0.9);
    if (!data.startsWith("data:image/webp")) data = cv.toDataURL("image/png");
    const disp = Math.min(1, 240 / Math.max(cv.width, cv.height));   // 처음 크기: 긴 쪽 240px
    const name = (got.name || "내 사진").replace(/\.[^.]+$/, "").slice(0, 8) || "내 사진";
    const c = { id: "u" + uid(), name, data, w: Math.round(cv.width * disp), h: Math.round(cv.height * disp) };
    store.custom.unshift(c);
    if (!save()) { store.custom.shift(); return toast("저장 공간이 꽉 찼어요. 안 쓰는 내 사진을 지워 주세요"); }
    renderThumbs();
    const P = S.drop || {};
    addItem(c.id, P.upX || 960, P.upY || 840);
    toast(`‘${name}’ 사진을 꾸미기에 넣었어요`);
  }
  function removeCustom(type) {
    store.custom = store.custom.filter((c) => c.id !== type);
    store.items = store.items.filter((it) => it.type !== type);
    save(); renderItems(); renderThumbs();
  }
  // 칸을 누르면 추가 · 옆으로 밀면 서랍 넘기기 · 위로 끌어 올리면 원하는 자리에 놓기
  function startAdd(e, type, c) {
    if (e.button !== 0) return;
    e.preventDefault(); c.setPointerCapture(e.pointerId);
    const d = type ? itemDef(type) : null, sx = e.clientX, sy = e.clientY, sl = th.scrollLeft;
    let ghost = null, mode = null;
    const move = (ev) => {
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (!mode && Math.hypot(dx, dy) > 7) mode = Math.abs(dx) >= Math.abs(dy) || !d ? "scroll" : "add";
      if (mode === "scroll") { th.scrollLeft = sl - dx; th.classList.add("dragging"); return; }
      if (mode === "add") {
        if (!ghost) {
          ghost = new Image(); ghost.src = srcOf(d); ghost.className = "ghost";
          ghost.style.width = d.w * scale + "px"; ghost.style.height = d.h * scale + "px";
          document.body.appendChild(ghost);
        }
        ghost.style.left = ev.clientX - (d.w * scale) / 2 + "px"; ghost.style.top = ev.clientY - (d.h * scale) / 2 + "px";
      }
    };
    const up = (ev) => {
      c.removeEventListener("pointermove", move); c.removeEventListener("pointerup", up); c.removeEventListener("pointercancel", up);
      th.classList.remove("dragging");
      if (ghost) {
        ghost.remove();
        if (ev.type === "pointerup" && ev.clientY < $("drawer").getBoundingClientRect().top) {
          const p = toStage(ev.clientX, ev.clientY);
          addItem(type, p.x, p.y + d.h / 2);
        }
      } else if (!mode && ev.type === "pointerup") {
        if (!type) return uploadPhoto();
        const P = S.drop || { floor: 852, wall: 430, stand: 836, x0: 750, x1: 1170 };
        const y = d.floor ? P.floor : d.wall ? P.wall : P.stand;
        addItem(type, P.x0 + Math.random() * (P.x1 - P.x0), y);
      }
    };
    c.addEventListener("pointermove", move); c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
  }

  // ── 시간 · 하늘 · 시계 ────────────────────────────
  let fakeHour = null;   // 미리보기용 (주소 뒤에 ?hour=20.5)
  const q = new URLSearchParams(location.search);
  if (q.has("hour")) fakeHour = parseFloat(q.get("hour"));

  const hexRGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => "#" + hexRGB(a).map((v, i) => Math.round(v + (hexRGB(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
  const rgba = (h, a) => `rgba(${hexRGB(h).join(",")},${a.toFixed(3)})`;
  function sample(table, h) {
    for (let i = 0; i < table.length - 1; i++) {
      const A = table[i], B = table[i + 1];
      if (h >= A[0] && h <= B[0]) {
        const t = (h - A[0]) / (B[0] - A[0] || 1);
        return A.slice(1).map((v, k) => (typeof v === "number" ? v + (B[k + 1] - v) * t : mix(v, B[k + 1], t)));
      }
    }
    return table[0].slice(1);
  }
  //        시각   하늘 위     하늘 아래   구름색     밤 정도
  const SKY = (S.time && S.time.sky) || [
    [0,    "#1c2440", "#34416a", "#5d6688", 1],
    [4.6,  "#222c4c", "#3e4c76", "#5d6688", 1],
    [6.0,  "#6f7fa9", "#eab9a0", "#ecccc2", 0.45],
    [7.4,  "#9cc1da", "#e7eef0", "#ffffff", 0],
    [12,   "#8cb9d8", "#dcebf2", "#ffffff", 0],
    [16,   "#a2c1d6", "#efe1c8", "#fffaf2", 0],
    [17.7, "#c99c90", "#f3c99b", "#f8dccb", 0.1],
    [19.0, "#4f5886", "#d39380", "#b8a0b0", 0.55],
    [20.2, "#26304f", "#46517b", "#5d6688", 0.95],
    [24,   "#1c2440", "#34416a", "#5d6688", 1],
  ];
  //         시각   방 색        진하기
  const TINT = (S.time && S.time.tint) || [
    [0, "#4b5687", 0.40], [5, "#4b5687", 0.38], [6.3, "#e9b9a3", 0.16], [7.8, "#ffffff", 0],
    [16, "#ffffff", 0], [17.4, "#f2b685", 0.17], [18.6, "#a77e93", 0.25], [19.8, "#4b5687", 0.37], [24, "#4b5687", 0.40],
  ];
  //         시각   바닥 빛      진하기
  const SUNL = [
    [0, "#aabde6", 0.16], [4.6, "#aabde6", 0.14], [6, "#ffd9b8", 0], [7.5, "#fff1d6", 0.5], [15.5, "#fff1d6", 0.5],
    [17.6, "#ffc98f", 0.55], [18.8, "#ffb07a", 0], [20, "#aabde6", 0], [21.5, "#aabde6", 0.16], [24, "#aabde6", 0.16],
  ];

  // 집에서 올라가는 거품: 계속 올라가다가 꼭대기에서는 천천히 둥둥 떠다니다 사라져요
  function startBubbles() {
    const lay = document.createElement("div"); lay.id = "bubbles"; $("bg").before(lay);   // 하늘 앞 · 집 뒤 (굴뚝에서 솟아 나오게)
    let sd = 5; const rr = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const spawn = (src, at) => {
      const z = src.min + rr() * (src.max - src.min);
      const b = document.createElement("i"); b.className = "bub";
      Object.assign(b.style, { left: (src.x - z / 2 + (rr() - 0.5) * 6).toFixed(1) + "px", top: (src.y - z / 2).toFixed(1) + "px",
        width: z.toFixed(1) + "px", height: z.toFixed(1) + "px" });
      const inner = document.createElement("b");
      inner.style.animationDuration = (1.4 + rr() * 1.2).toFixed(2) + "s"; inner.style.animationDelay = (-rr() * 2).toFixed(2) + "s";
      b.appendChild(inner); lay.appendChild(b);
      const rise = src.y + 60, dur = (src.dur || 12) * (0.85 + rr() * 0.3) * 1000;
      const side = (rr() - 0.5) * 2 * (src.spread || 30), drift = (rr() - 0.5) * 2 * (src.drift || 70);
      const k = (fx, fy, sc, op, off) => ({ transform: `translate(${fx.toFixed(1)}px,${fy.toFixed(1)}px) scale(${sc})`, opacity: op, offset: off });
      const an = b.animate([
        k(0, 0, 0.5, 0, 0), k(side * 0.15, -rise * 0.05, 0.62, 0.95, 0.04), k(side * 0.55, -rise * 0.42, 0.85, 0.95, 0.34),
        k(side, -rise * 0.8, 1, 0.92, 0.66), k(side + drift * 0.6, -rise * 0.93, 1.05, 0.85, 0.86), k(side + drift, -rise, 1.08, 0, 1),
      ], { duration: dur, easing: "linear" });
      if (at) an.currentTime = at * dur;
      an.onfinish = () => b.remove();
    };
    for (const src of S.bubbles) {
      const every = src.every || 400, n = Math.round(((src.dur || 12) * 1000) / every);
      for (let i = 0; i < n; i++) spawn(src, i / n);            // 처음부터 기둥이 차 있게
      setInterval(() => { if (!document.hidden) spawn(src, 0); }, every);
    }
  }

  function paintSky(h) {
    const [top, bottom, cloud, night] = sample(SKY, h);
    if ($("bgnight")) $("bgnight").style.opacity = Math.min(1, Math.max(0, night)).toFixed(3);
    $("sky").style.background = `linear-gradient(${top}, ${bottom})`;
    $("sky").style.setProperty("--cloud", rgba(cloud, 0.9 - 0.5 * night));
    $("stars").style.opacity = Math.max(0, (night - 0.3) / 0.7).toFixed(2);
    if ($("fishes")) $("fishes").style.opacity = Math.max(0, 1 - night / 0.6).toFixed(2);
    if (typeof inkTimer === "function") { seaNight = night; inkTimer(); }
    const vd = (S.time && S.time.viewDim) || 0.5;
    $("view").style.filter = `brightness(${(1 - vd * night).toFixed(3)}) saturate(${(1 - 0.3 * night).toFixed(3)})`;
    const [tc, ta] = sample(TINT, h);
    $("tint").style.backgroundColor = tc; $("tint").style.opacity = ta.toFixed(3);
    const [sc, sa] = sample(SUNL, h);
    $("sunlight").style.background = `linear-gradient(180deg, ${rgba(sc, sa)} 0%, ${rgba(sc, sa * 0.35)} 55%, ${rgba(sc, 0)} 100%)`;
    $("glows").style.opacity = Math.min(1, Math.max(0, (night - 0.2) / 0.55)).toFixed(2);
    if ($("sunbeam")) $("sunbeam").style.opacity = Math.max(0, 1 - night / 0.45).toFixed(3);   // 햇살은 낮에만
    if ($("glintlayer")) $("glintlayer").style.opacity = Math.max(0, 1 - night / 0.4).toFixed(3);   // 눈 반짝임도 낮에만
    nightNow = Math.min(1, Math.max(0, night));
    if ($("flylayer")) $("flylayer").style.opacity = Math.min(1, Math.max(0, (night - 0.45) / 0.35)).toFixed(3);   // 반딧불은 밤에만
    if ($("fireglow")) fireGlow();
    if ($("sbnightm")) { const n = Math.min(1, Math.max(0, night)), N = (TC() && TC().night) || [0.255, 0.225, 0.12]; $("sbnightm").setAttribute("values", `${(1 - N[0] * n).toFixed(3)} 0 0 0 0  0 ${(1 - N[1] * n).toFixed(3)} 0 0 0  0 0 ${(1 - N[2] * n).toFixed(3)} 0 0  0 0 0 1 0`); }   // 그림 속 바닥이 밤에 어두워지는 만큼
    if ($("nightlights")) $("nightlights").style.opacity = (0.92 * Math.min(1, Math.max(0, (night - 0.25) / 0.5))).toFixed(2);
    // 창문 칸마다 같은 하늘
    const tSun = (h >= 5.6 && h <= 19.1) ? Math.min(1, Math.max(0, (h - 5.8) / 13.1)) : null;
    const tMoon = (h >= 18.4 || h <= 6.4) ? ((h - 18.4 + 24) % 24) / 12 : null;
    for (const sk of document.querySelectorAll(".wsky")) {
      const w = +sk.dataset.w, hh = +sk.dataset.h;
      sk.style.background = `linear-gradient(${top}, ${bottom})`;
      sk.style.setProperty("--cloud", rgba(cloud, 0.9 - 0.5 * night));
      sk.querySelector(".wstars").style.opacity = Math.max(0, (night - 0.3) / 0.7).toFixed(2);
      sk.querySelector(".whills").style.filter = `brightness(${(1 - vd * night).toFixed(3)}) saturate(${(1 - 0.3 * night).toFixed(3)})`;
      const sun = sk.querySelector(".wsun"), moon = sk.querySelector(".wmoon");
      if (sk.dataset.sun === "1" && tSun != null) {
        Object.assign(sun.style, { left: w * (0.2 + 0.6 * tSun) + "px", top: hh * (0.62 - 0.45 * Math.sin(Math.PI * tSun)) + "px", opacity: 1,
          background: tSun < 0.12 || tSun > 0.86 ? "#ffd8b0" : "#fff4da" });
      } else sun.style.opacity = 0;
      if (sk.dataset.moon === "1" && tMoon != null) {
        Object.assign(moon.style, { left: w * (0.25 + 0.5 * tMoon) + "px", top: hh * (0.55 - 0.38 * Math.sin(Math.PI * tMoon)) + "px",
          opacity: Math.max(0, (night - 0.25) / 0.6).toFixed(2) });
      } else moon.style.opacity = 0;
    }
    if (!S.sky) return;
    // 그림 구름은 밤에 조금 옅게
    // 그림 구름은 밤에도 비치지 않게 그대로 두고 색만 어둑하게 (뒤의 달·별은 가려져요)
    document.querySelectorAll(".piccloud").forEach((c) => { c.style.filter = `brightness(${(1 - 0.22 * night).toFixed(3)}) saturate(${(1 - 0.15 * night).toFixed(3)})`; });
    // 해 · 달 (스킨에 경로가 있으면 그 창으로 지나가게)
    const sun = $("sun"), moon = $("moon"), W = S.sky.w;
    const SP = S.sky.sun || { x0: W * 0.08, x1: W * 0.92, yLow: 470, yHigh: 110 };
    const MP = S.sky.moon || { x0: W * 0.1, x1: W * 0.9, yLow: 450, yHigh: 120 };
    if (h >= 5.6 && h <= 19.1) {
      const t = Math.min(1, Math.max(0, (h - 5.8) / 13.1));
      sun.style.left = SP.x0 + t * (SP.x1 - SP.x0) + "px";
      sun.style.top = SP.yLow - Math.sin(Math.PI * t) * (SP.yLow - SP.yHigh) + "px";
      if (!S.sky.sunSrc) sun.style.background = t < 0.12 || t > 0.86 ? "#ffd8b0" : "#fff4da";
      sun.style.opacity = 1;
    } else sun.style.opacity = 0;
    if (h >= 18.4 || h <= 6.4) {
      const m = ((h - 18.4 + 24) % 24) / 12;
      moon.style.left = MP.x0 + m * (MP.x1 - MP.x0) + "px";
      moon.style.top = MP.yLow - Math.sin(Math.PI * m) * (MP.yLow - MP.yHigh) + "px";
      moon.style.opacity = Math.max(0, (night - 0.25) / 0.6).toFixed(2);
    } else moon.style.opacity = 0;
    moonGlow(moon);
  }

  // 7-세그먼트 숫자
  const DIG = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcfgd" };
  const DW = 25, DH = 48, T = 6, g = 1.4;
  const hs = (c, x1, x2) => `${x1},${c} ${x1 + T / 2},${c - T / 2} ${x2 - T / 2},${c - T / 2} ${x2},${c} ${x2 - T / 2},${c + T / 2} ${x1 + T / 2},${c + T / 2}`;
  const vs = (c, y1, y2) => `${c},${y1} ${c + T / 2},${y1 + T / 2} ${c + T / 2},${y2 - T / 2} ${c},${y2} ${c - T / 2},${y2 - T / 2} ${c - T / 2},${y1 + T / 2}`;
  const SEG = {
    a: hs(T / 2, T / 2 + g, DW - T / 2 - g), g: hs(DH / 2, T / 2 + g, DW - T / 2 - g), d: hs(DH - T / 2, T / 2 + g, DW - T / 2 - g),
    f: vs(T / 2, T / 2 + g, DH / 2 - g), b: vs(DW - T / 2, T / 2 + g, DH / 2 - g),
    e: vs(T / 2, DH / 2 + g, DH - T / 2 - g), c: vs(DW - T / 2, DH / 2 + g, DH - T / 2 - g),
  };
  const digit = (ch, x, y) => {
    const on = ch === " " ? "" : DIG[ch];
    return `<g transform="translate(${x},${y}) skewX(-7)">` +
      Object.entries(SEG).map(([k, p]) => `<polygon points="${p}" fill="currentColor" opacity="${on.includes(k) ? 1 : 0.09}"/>`).join("") + "</g>";
  };
  const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
  let lastClock = "";
  function paintClock(d, h) {
    if (!S.clock) return;
    if (wdef("clock").analog) return paintAnalog(d, h);
    const hh = Math.floor(h) % 24, mm = Math.floor((h * 60) % 60), sec = d.getSeconds();
    const ap = hh < 12 ? "오전" : "오후", h12 = hh % 12 || 12;
    const hs2 = String(h12).padStart(2, " "), ms = String(mm).padStart(2, "0");
    const date = `${d.getMonth() + 1}.${String(d.getDate()).padStart(2, "0")} ${WEEK[d.getDay()]}요일`;
    const key = ap + hs2 + ms + date + (sec % 2);
    const el = $("clock");
    if (!el || key === lastClock) return;
    lastClock = key;
    const C = S.clock.face || S.clock, y = Math.round((C.h - 48) / 2 + 12);
    el.innerHTML =
      `<svg width="${C.w}" height="${C.h}" viewBox="0 0 ${C.w} ${C.h}">` +
      `<text x="12" y="${y - 12}" font-size="13" font-weight="700" fill="currentColor">${ap}</text>` +
      `<text x="${C.w - 12}" y="${y - 12}" font-size="12.5" fill="currentColor" text-anchor="end" opacity=".85">${date}</text>` +
      digit(hs2[0], 18, y) + digit(hs2[1], 49, y) +
      `<g opacity="${sec % 2 ? 0.25 : 1}"><rect x="80" y="${y + 13}" width="6" height="6" rx="1.5" fill="currentColor"/><rect x="78" y="${y + 30}" width="6" height="6" rx="1.5" fill="currentColor"/></g>` +
      digit(ms[0], 94, y) + digit(ms[1], 125, y) + `</svg>`;
  }

  // 바늘 시계
  function paintAnalog(d, h) {
    const el = $("clock"); if (!el) return;
    const C = wdef("clock"), sec = d.getSeconds();
    const key = C.design + ":" + Math.floor(h * 60) + ":" + sec;
    if (key === lastClock) return;
    lastClock = key;
    const R = C.r, hr = ((h % 12) / 12) * 360, mn = (((h * 60) % 60) / 60) * 360, sc = sec * 6;
    const hand = (deg, len, w, col) => `<line x1="${R}" y1="${R + len * 0.12}" x2="${R}" y2="${R - len}" stroke="${col}" stroke-width="${w}" stroke-linecap="round" transform="rotate(${deg.toFixed(2)} ${R} ${R})"/>`;
    if (C.hands === "arrow") {   // 화살표 바늘 (색 채우고 테두리)
      const lc = C.color || "currentColor", sw = C.handLine || 2.2;
      const arrow = (deg, len, w, head, fill) => {
        const hw = w / 2, hb = len - head * 1.05;
        const pts = [[-hw, 2], [-hw, -hb], [-head / 2, -hb], [0, -len], [head / 2, -hb], [hw, -hb], [hw, 2]]
          .map(([x, y]) => `${(R + x).toFixed(2)},${(R + y).toFixed(2)}`).join(" ");
        return `<polygon points="${pts}" fill="${fill}" stroke="${lc}" stroke-width="${sw}" stroke-linejoin="round" transform="rotate(${deg.toFixed(2)} ${R} ${R})"/>`;
      };
      el.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${R * 2} ${R * 2}">` +
        arrow(hr, C.hour, C.hourW || 5, C.hourHead || 11, C.hourFill || "#FCF3B0") +
        arrow(mn, C.minute, C.minW || 4.6, C.minHead || 11, C.minFill || "#F4A3AE") +
        (C.second ? hand(sc, C.second, 1.4, C.secColor || "currentColor") : "") +
        `<circle cx="${R}" cy="${R}" r="${C.cap || 5.6}" fill="${C.capFill || "#FCF3B0"}" stroke="${lc}" stroke-width="${sw}"/></svg>`;
      return;
    }
    el.innerHTML = `<svg width="100%" height="100%" viewBox="0 0 ${R * 2} ${R * 2}">` +
      hand(hr, C.hour, C.hourW || 4.5, "currentColor") + hand(mn, C.minute, C.minW || 3.6, "currentColor") +
      (C.second ? hand(sc, C.second, 1.4, C.secColor || "currentColor") : "") +
      `<circle cx="${R}" cy="${R}" r="${C.cap || 5}" fill="${C.capFill || "#F8A8C1"}" stroke="currentColor" stroke-width="1.6"/></svg>`;
  }

  let snowT0 = Date.now(), lastSnow = -1, snowOverride = null;
  function snowLevel() {
    if (snowOverride != null) return snowOverride;
    const g = S.snowGrow || { start: 0.15, minutes: 45 };
    const m = (Date.now() - snowT0) / 60000;
    return g.start + (1 - g.start) * (1 - Math.exp(-3 * m / g.minutes));
  }
  window.__setSnow = (v) => { snowOverride = v; lastSnow = -1; tick(); };
  let lastSky = "";
  function tick() {
    const d = new Date();
    const h = fakeHour != null ? fakeHour : d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
    paintClock(d, h);
    const acc = $("accum");
    if (acc && acc.style.display !== "none") {
      const lv = snowLevel();
      if (Math.abs(lv - lastSnow) > 0.002) { acc.style.setProperty("--snow", lv.toFixed(3)); lastSnow = lv; }
    }
    const sk = (((h % 24) + 24) % 24).toFixed(3);
    if (sk !== lastSky) { lastSky = sk; paintSky(+sk); }
  }
  window.__setHour = (h) => { fakeHour = h; tick(); };

  // ── 알림 ──
  let toastTimer;
  function toast(msg, ms = 2600) {
    const t = $("toast"); t.textContent = msg; t.classList.add("on");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("on"), ms);
  }

  // ── 바다 기능: 집중 타이머 · 누르면 방울 퐁 ──
  const SF = S.seaFx || null;
  const sea = (() => {
    if (!SF) return null;
    const d = { timer: { on: true, x: SF.timer.x, y: SF.timer.y, min: 25, state: "idle", endAt: 0, left: 0 }, tap: true };
    const s = store.sea || {};
    store.sea = { timer: { ...d.timer, ...(s.timer || {}) }, tap: s.tap ?? d.tap };
    return store.sea;
  })();
  const seaPt = (e) => ({ x: (e.clientX - offX) / scale, y: (e.clientY - offY) / scale });
  const clampPos = (o, w, h) => { o.x = Math.max(w / 2, Math.min(S.stage.w - w / 2, o.x)); o.y = Math.max(h / 2, Math.min(S.stage.h - h / 2, o.y)); };
  // 화면 비율에 따라 잘려 나가는 부분이 있어도 (아주 넓은 화면 등) 보이는 곳 안에 놓아요 (저장된 자리는 그대로)
  function visibleRect() {
    return { x0: Math.max(0, -offX / scale), y0: Math.max(0, -offY / scale),
      x1: Math.min(S.stage.w, (innerWidth - offX) / scale), y1: Math.min(S.stage.h, (innerHeight - offY) / scale) };
  }
  function placeWg(el, o, w, h) {
    clampPos(o, w, h);
    const v = visibleRect(), m = 6;
    const x = Math.max(v.x0 + w / 2 + m, Math.min(v.x1 - w / 2 - m, o.x)), y = Math.max(v.y0 + h / 2 + m, Math.min(v.y1 - h / 2 - m, o.y));
    Object.assign(el.style, { left: x - w / 2 + "px", top: y - h / 2 + "px", width: w + "px", height: h + "px" });
  }
  // 끌어서 옮기기 (살짝 움직이면 클릭, 많이 움직이면 옮기기)
  function draggable(el, o, w, h, onMoved) {
    el.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || e.target.closest("button, input, .nodrag")) return;
      e.stopPropagation();
      const p0 = seaPt(e); let moved = false;
      const r0 = el.getBoundingClientRect(), x0 = (r0.left + r0.width / 2 - offX) / scale, y0 = (r0.top + r0.height / 2 - offY) / scale;
      el.setPointerCapture(e.pointerId);
      const mv = (ev) => { const p = seaPt(ev); if (!moved && Math.hypot(p.x - p0.x, p.y - p0.y) < 5) return; moved = true; el.classList.add("dragging");
        o.x = x0 + p.x - p0.x; o.y = y0 + p.y - p0.y; placeWg(el, o, w, h); if (onMoved) onMoved(); };
      const up = () => { el.removeEventListener("pointermove", mv); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up);
        el.classList.remove("dragging"); if (moved) { save(); el.__justMoved = true; setTimeout(() => (el.__justMoved = false), 0); } };
      el.addEventListener("pointermove", mv); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    });
  }
  function seaMenu(e, items) {
    menu.innerHTML = "";
    for (const it of items) {
      if (it === "-") { menu.appendChild(document.createElement("hr")); continue; }
      const dv = document.createElement("div"); dv.textContent = it[0]; dv.addEventListener("click", () => { closeMenu(); it[1](); }); menu.appendChild(dv);
    }
    menu.classList.add("on");
    const r = menu.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(e.clientX, innerWidth - r.width - 8)) + "px";
    menu.style.top = Math.max(8, Math.min(e.clientY, innerHeight - r.height - 8)) + "px";
  }

  // 집중 타이머
  //  · 멈춰 있을 때: − · + 버튼이나 마우스 휠로 5분씩 (5분 ~ 120분), 오른쪽 클릭으로 15 · 25 · 50분
  //  · 다 차면: 물이 꽉 찼다가 방울을 올리며 쭉 빠져요
  const TW = 220, TMIN = 5, TMAX = 120;
  let tmEl = null, tmIv = 0, draining = false, drainTimers = [];
  const fmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
  function tmLeft() { const t = sea.timer; return t.state === "run" ? t.endAt - Date.now() : t.state === "pause" ? t.left : t.state === "done" ? 0 : t.min * 60000; }
  function setMin(m) {
    const t = sea.timer; stopDrain();
    t.min = Math.max(TMIN, Math.min(TMAX, m)); t.state = "idle"; t.endAt = 0; t.left = 0; save(); paintTimer();
  }
  function paintTimer() {
    if (!tmEl) return;
    const t = sea.timer, left = tmLeft(), total = t.min * 60000;
    if (t.state === "run" && left <= 0) { t.state = "done"; t.endAt = 0; save(); toast("집중 시간이 끝났어요. 잠깐 쉬어 가요", 5000); startDrain(); }
    if (!draining) {
      const fill = t.state === "idle" || t.state === "done" ? 0 : 1 - left / total;
      tmEl.querySelector(".wfill").style.height = (Math.max(0, Math.min(1, fill)) * 100).toFixed(1) + "%";
    }
    tmEl.querySelector(".tm").textContent = t.state === "done" ? "끝!" : fmt(left);
    tmEl.querySelector(".lab").textContent = t.state === "done" ? "수고했어요" : `집중 ${t.min}분`;
    tmEl.querySelector(".go").textContent = { idle: "시작", run: "잠깐 멈춤", pause: "계속", done: "다시" }[t.state];
    tmEl.classList.toggle("running", t.state === "run");
    tmEl.classList.toggle("idle", t.state === "idle");
    clearInterval(tmIv); if (t.state === "run") tmIv = setInterval(paintTimer, 250);
  }
  function stopDrain() {
    drainTimers.forEach(clearTimeout); drainTimers = []; draining = false;
    if (tmEl) { tmEl.classList.remove("draining"); const w = tmEl.querySelector(".wfill"); w.style.transition = ""; tmEl.querySelectorAll(".dbub").forEach((b) => b.remove()); }
  }
  function startDrain() {
    if (!tmEl) return;
    stopDrain();
    const w = tmEl.querySelector(".wfill"), wat = tmEl.querySelector(".wat");
    draining = true; tmEl.classList.add("draining");
    w.style.transition = "height .5s ease"; w.style.height = "100%";            // 꽉 차고
    drainTimers.push(setTimeout(() => {                                         // 잠깐 뒤 쭉 빠져요
      w.style.transition = "height 4.2s cubic-bezier(.45,0,.6,1)"; w.style.height = "0%";
      for (let k = 0; k < 14; k++) {
        drainTimers.push(setTimeout(() => {
          if (!tmEl) return;
          const b = document.createElement("i"); b.className = "dbub"; const z = 6 + Math.random() * 12;
          Object.assign(b.style, { left: 15 + Math.random() * 70 + "%", bottom: 4 + Math.random() * 30 + "%", width: z + "px", height: z + "px" });
          wat.appendChild(b);
          b.animate([{ transform: "translateY(0)", opacity: 0 }, { opacity: 0.9, offset: 0.2 }, { transform: `translateY(${-(40 + Math.random() * 70)}px)`, opacity: 0 }],
            { duration: 900 + Math.random() * 700, easing: "ease-out", fill: "both" }).finished.then(() => b.remove());
        }, k * 260));
      }
    }, 1200));
    drainTimers.push(setTimeout(() => { stopDrain(); paintTimer(); }, 5600));
  }
  function timerPress() {
    const t = sea.timer;
    if (t.state === "idle") { t.state = "run"; t.endAt = Date.now() + t.min * 60000; }
    else if (t.state === "run") { t.left = t.endAt - Date.now(); t.state = "pause"; }
    else if (t.state === "pause") { t.state = "run"; t.endAt = Date.now() + t.left; }
    else { stopDrain(); t.state = "idle"; }
    save(); paintTimer();
  }
  // 밤에는 타이머 글씨를 밝게 (어두운 하늘에서도 보이게)
  let seaNight = 0;
  function inkTimer() {
    if (!tmEl) return;
    const k = Math.max(0, Math.min(1, (seaNight - 0.18) / 0.14));
    const c = [36 + (240 - 36) * k, 64 + (247 - 64) * k, 107 + (255 - 107) * k].map(Math.round);
    tmEl.style.color = `rgb(${c.join(",")})`;
    tmEl.style.textShadow = k > 0.05 ? `0 1px 3px rgba(0,20,60,${(0.6 * k).toFixed(2)})` : "";
  }
  function renderTimer() {
    stopDrain();
    if (tmEl) { tmEl.remove(); tmEl = null; } clearInterval(tmIv);
    if (!sea || !sea.timer.on) return;
    const el = document.createElement("div"); el.id = "ftimer"; el.className = "seawg sround";
    el.innerHTML = `<div class="wat"><div class="wfill"><svg viewBox="0 0 240 16" preserveAspectRatio="none"><path d="M0,8 C20,0 40,16 60,8 C80,0 100,16 120,8 C140,0 160,16 180,8 C200,0 220,16 240,8 L240,16 L0,16 Z"/></svg></div></div>
      <div class="lab"></div><div class="tmrow"><button type="button" class="pm mn" title="5분 줄이기">−</button><div class="tm"></div><button type="button" class="pm pl" title="5분 늘리기">+</button></div>
      <button type="button" class="go"></button>`;
    el.querySelectorAll("button").forEach((b) => b.addEventListener("pointerdown", (e) => e.stopPropagation()));
    el.querySelector(".go").addEventListener("click", (e) => { e.stopPropagation(); timerPress(); });
    el.querySelector(".mn").addEventListener("click", (e) => { e.stopPropagation(); setMin(sea.timer.min - 5); });
    el.querySelector(".pl").addEventListener("click", (e) => { e.stopPropagation(); setMin(sea.timer.min + 5); });
    el.addEventListener("wheel", (e) => {
      if (sea.timer.state !== "idle") return;
      e.preventDefault(); e.stopPropagation(); setMin(sea.timer.min + (e.deltaY < 0 ? 5 : -5));
    }, { passive: false });
    el.addEventListener("contextmenu", (e) => {
      e.preventDefault(); e.stopPropagation();
      const t = sea.timer;
      seaMenu(e, [...[15, 25, 50].map((m) => [(t.min === m ? "✓ " : "") + m + "분", () => setMin(m)]), "-",
        ["처음부터", () => setMin(t.min)], ["타이머 숨기기", () => { t.on = false; save(); renderTimer(); syncSeaOpts(); toast("꾸미기 · 설정에서 다시 켤 수 있어요", 3600); }]]);
    });
    stage.appendChild(el); tmEl = el;
    placeWg(el, sea.timer, TW, TW); draggable(el, sea.timer, TW, TW);
    paintTimer(); inkTimer();
  }
  addEventListener("resize", () => { if (tmEl) placeWg(tmEl, sea.timer, TW, TW); });

  // 누르면 방울 퐁
  let fx = null;
  stage.addEventListener("pointerdown", (e) => {
    if (!sea || !sea.tap || edit || e.button !== 0) return;
    if (e.target.closest("#dock .bubble, .seawg, #menu, #drawer, .item, .dicon, #deskpanel, #designs, #pop, button, input, a")) return;
    if (!fx) { fx = document.createElement("div"); fx.id = "tapfx"; stage.appendChild(fx); }
    const p = seaPt(e);
    const ring = document.createElement("i"); ring.className = "tapring"; Object.assign(ring.style, { left: p.x + "px", top: p.y + "px" });
    fx.appendChild(ring); ring.addEventListener("animationend", () => ring.remove());
    const n = 7 + Math.floor(Math.random() * 5);
    for (let k = 0; k < n; k++) {
      const b = document.createElement("img"); b.src = BASE + "sea/bubble.png"; b.className = "tapbub"; b.alt = ""; b.draggable = false;
      const z = 24 + Math.random() * 40, dx = (Math.random() - 0.5) * 130, rise = 130 + Math.random() * 200, dur = 1700 + Math.random() * 1300;
      Object.assign(b.style, { left: p.x - z / 2 + "px", top: p.y - z / 2 + "px", width: z + "px" });
      fx.appendChild(b);
      b.animate([{ transform: "translate(0,0) scale(.4)", opacity: 0 }, { transform: `translate(${dx * 0.3}px,${-rise * 0.15}px) scale(1)`, opacity: 1, offset: 0.12 },
        { transform: `translate(${dx}px,${-rise}px) scale(1.05)`, opacity: 0 }], { duration: dur, delay: Math.random() * 160, easing: "cubic-bezier(.3,.6,.4,1)", fill: "both" })
        .finished.then(() => b.remove());
    }
  });

  // 꾸미기 · 설정 서랍의 켜기 · 끄기 버튼
  function syncSeaOpts() {
    document.querySelectorAll("[data-sea]").forEach((b) => {
      const k = b.dataset.sea; b.classList.toggle("on", k === "timer" ? sea.timer.on : sea.tap);
    });
  }
  function seaOpts(t) {
    if (!sea) return;
    const g = document.createElement("div"); g.className = "optgroup";
    const h = document.createElement("b"); h.textContent = "바다 기능"; g.appendChild(h);
    for (const [k, label] of [["timer", "집중 타이머"], ["tap", "누르면 방울"]]) {
      const bt = document.createElement("button"); bt.type = "button"; bt.className = "opt"; bt.dataset.sea = k; bt.textContent = label;
      bt.addEventListener("click", () => {
        if (k === "timer") { sea.timer.on = !sea.timer.on; renderTimer(); }
        else sea.tap = !sea.tap;
        save(); syncSeaOpts();
      });
      g.appendChild(bt);
    }
    t.appendChild(g); syncSeaOpts();
  }

  // ── 저작권 안내 ──
  function showAbout() {
    if (!S.about) return;
    let p = $("about");
    if (p) { p.remove(); return; }
    p = document.createElement("div"); p.id = "about";
    p.innerHTML = `<div class="ab"><b>저작권 안내</b>${S.about.map((t) => `<p>${t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c])}</p>`).join("")}<button type="button">닫기</button></div>`;
    const close = () => { p.remove(); if (!store.aboutSeen) { store.aboutSeen = true; save(); } };
    p.addEventListener("pointerdown", (e) => { e.stopPropagation(); if (e.target === p) close(); });
    p.querySelector("button").addEventListener("click", close);
    document.body.appendChild(p);
  }
  // 처음 켰을 때 한 번 저절로 보여요 (닫으면 다음부터는 안 떠요)
  if (S.about && !store.aboutSeen) setTimeout(showAbout, 1200);
  // ── 시작 ──
  fit(); buildStatic(); renderItems(); renderWidgets(); renderDock(); renderThumbs(); tick();
  if (sea) renderTimer();
  setInterval(tick, 250);          // 초가 바뀌는 순간을 놓치지 않게 자주 확인 (바뀔 때만 다시 그림)
  document.addEventListener("pointerdown", (e) => {
    if (!menu.contains(e.target)) closeMenu();
    if (!pop.contains(e.target)) closePop(false);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeMenu(); if (edit) setEdit(false); } });
  document.addEventListener("contextmenu", (e) => e.preventDefault());
  document.addEventListener("dragover", (e) => e.preventDefault());
  document.addEventListener("drop", (e) => e.preventDefault());
  if (api) {
    api.on("edit", () => setEdit(true));
    api.on("about", () => showAbout());
    api.on("iconmode", () => setIconMode(iconMode() === "desk" ? "dock" : "desk"));
    api.on("memo", () => setMemoOff(!store.memoOff));
    if (api.memoState) api.memoState(S.memo ? !!store.memoOff : null);
    api.on("desktop-changed", () => loadDesktop());
    loadDesktop();
    api.on("reset", () => { store.items = defaultItems(); store.widgets = defaultWidgets(); renderWidgets(); store.apps = S.apps.map((a) => ({ ...a })); save(); renderItems(); renderDock(); toast("처음 상태로 돌려놨어요"); });
  }
  // 미리보기(웹)에서만: 시간 바꿔 보기
  if (!api) {
    const pv = document.createElement("div"); pv.id = "preview";
    pv.innerHTML = `<span>시간 미리보기</span><input type="range" min="0" max="23.9" step="0.1" aria-label="시간"><b></b><button type="button">지금</button>`;
    document.body.appendChild(pv);
    const r = pv.querySelector("input"), lab = pv.querySelector("b");
    const show = (h) => { const hh = Math.floor(h), mm = Math.round((h - hh) * 60) % 60; lab.textContent = `${hh < 12 ? "오전" : "오후"} ${hh % 12 || 12}:${String(mm).padStart(2, "0")}`; };
    const cur = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
    r.value = fakeHour != null ? fakeHour : cur(); show(+r.value);
    r.addEventListener("input", () => { window.__setHour(+r.value); show(+r.value); });
    pv.querySelector("button").addEventListener("click", () => { fakeHour = null; tick(); r.value = cur(); show(cur()); });
  }
  window.__deskmate = { setEdit, get store() { return store; } };
})();
