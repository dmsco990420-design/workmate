// 동물의 숲 — 스킨 화면 (비눗방울 아이콘 · 아이콘 꾸미기 · 꾸미기 · 움직이는 장면은 scene.js)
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

  // ── 화면 크기에 맞추기 (꽉 채우고, 넘치는 부분은 위쪽부터 잘라 책상·아이콘이 항상 보이게) ──
  let scale = 1, offX = 0, offY = 0;
  function fit() {
    const W = innerWidth, H = innerHeight;
    const cover = W / H >= 1.2;              // 세로로 긴 화면(폰 미리보기)은 잘리지 않게 전체 보이기
    const SR = S.surround;
    if (cover && SR && !window.__noSurround) {   // 이어 그린 방까지 넣어서 채우기: 그림이 조금 작아지고, 맨 위(시계)는 안 잘려요
      const EW = S.stage.w + SR.left + SR.right, EH = S.stage.h + SR.top;
      scale = Math.min(Math.max(W / EW, H / EH), H / S.stage.h);
      offX = (W - EW * scale) / 2 + SR.left * scale;
      offY = H - S.stage.h * scale;
    } else {
      scale = cover ? Math.max(W / S.stage.w, H / S.stage.h) : Math.min(W / S.stage.w, H / S.stage.h);
      offX = (W - S.stage.w * scale) / 2;
      offY = cover ? H - S.stage.h * scale : (H - S.stage.h * scale) / 2;
    }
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
        Object.assign(s.style, { left: x - z / 2 + "px", top: y - z / 2 + "px", width: z + "px", animationDelay: (-rnd() * 3.2).toFixed(2) + "s" });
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
    if (!S.sky || !S.sky.moonSrc) return;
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
      if (o.more) { img.src = store.moreFace ? faceUrl(store.moreFace) : iconSrc(D.more || "add"); b.dataset.name = "꾸미기"; b.id = "btnMore"; }
      else if (o.a.face) { img.src = faceUrl(o.a.face); b.dataset.name = o.a.name || "비어 있음"; }
      else if (o.a.img) { img.src = o.a.img; img.className = "app"; b.dataset.name = o.a.name; }
      else { img.src = iconSrc(o.a.icon || "add"); b.dataset.name = o.a.name || "비어 있음"; }
      b.append(shell, img);
      b.addEventListener("mouseenter", () => showTip(b));
      b.addEventListener("mouseleave", hideTip);
      b.addEventListener("click", () => { popAnim(b); if (o.more) setEdit(true); else launch(o.i); });
      if (o.more && FACES) b.addEventListener("contextmenu", (e) => { e.preventDefault(); hideTip(); openMoreMenu(e); });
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
  // ── 아이콘 꾸미기: 칸마다 원하는 동물 (skin.facePicker) ──
  //  a.face / store.moreFace = "icons/" 아래 그림 이름 (예: "faces/f01.png", "acnh/chat.png")
  const FP = S.facePicker || null;
  const FACES = FP ? { now: [...S.apps.map((a) => iconRef(a.icon)), iconRef(S.dock.more || "bag.png")], extra: FP.files.map((f) => FP.dir + f) } : null;
  function iconRef(n) { const set = iconSet(); return (set.dir && (set.files || []).includes(n) ? set.dir : "") + n; }
  function faceUrl(ref) { return BASE + "icons/" + ref; }
  let picker = null;
  // 누르면 열리는 곳을 사람 말로
  const LINK_WORDS = { "%USERPROFILE%": "내 문서 폴더", "notepad.exe": "메모장", "calc.exe": "계산기", "%USERPROFILE%\\Pictures": "사진 폴더",
    "ms-settings:": "윈도우 설정", "shell:RecycleBinFolder": "휴지통" };
  function linkText(a) {
    const t = a.target;
    if (!t) return "아직 없어요 — 사이트 · 프로그램 · 폴더를 골라 주세요";
    if (Array.isArray(t)) return a.name === "인터넷" ? "크롬 · 엣지 · 웨일 중 컴퓨터에 있는 것" : `${a.name} (컴퓨터에 있는 것을 찾아서)`;
    return LINK_WORDS[t] || String(t).replace(/^https?:\/\//i, "");
  }
  function slotFaces() {
    return [...store.apps.map((a, i) => ({ name: a.name || "비어 있음",
      src: a.face ? faceUrl(a.face) : a.img ? a.img : iconUrl(a.icon || "add"),
      link: linkText(a), fixed: a.special === "desktop" ? "바탕화면에 있는 폴더 · 파일이 다 보여요 (이 칸은 연결을 바꿀 수 없어요)" : null })),
      { name: "꾸미기", src: store.moreFace ? faceUrl(store.moreFace) : iconUrl(S.dock.more || "bag.png"), fixed: "꾸미기 서랍이 열려요 (이 칸은 연결을 바꿀 수 없어요)", noRename: true }];
  }
  const LINK = {
    site: (k, url, name) => { const a = store.apps[k]; if (!a) return; a.target = url; a.name = name; a.img = null; save(); renderDock(); toast(`‘${name}’ 사이트로 연결했어요`); },
    program: (k) => pickFor(k, "file"),
    folder: (k) => pickFor(k, "folder"),
    rename: (k, name) => { if (!store.apps[k]) return; store.apps[k].name = name; save(); renderDock(); },
    reset: (k) => { const f = store.apps[k] && store.apps[k].face; store.apps[k] = { ...S.apps[k] }; if (f) store.apps[k].face = f; save(); renderDock(); toast("처음 연결로 돌려놨어요"); },
  };
  function setFace(k, src) {
    const ref = src ? src.slice((BASE + "icons/").length) : null;
    if (k >= store.apps.length) store.moreFace = ref; else if (store.apps[k]) store.apps[k].face = ref;
    save(); renderDock();
  }
  function openFaces(k) {
    if (!FACES || !window.AcnhFaces) return;
    if (!picker) picker = window.AcnhFaces.create({ host: document.body, now: FACES.now.map(faceUrl), extra: FACES.extra.map(faceUrl),
      slots: slotFaces, set: setFace, link: LINK, keyboard, keep: (e) => !!e.target.closest("#menu, #drawer, #toast") });
    closeMenu(); hideTip(); picker.open(k);
  }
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
      if (o.more) { im.src = store.moreFace ? faceUrl(store.moreFace) : iconUrl(S.dock.more || "bag.png"); name = "꾸미기"; el.id = "deskMore"; }
      else if (o.app) { const a = o.app; if (a.face) im.src = faceUrl(a.face); else if (a.img) { im.src = a.img; im.className = "sys"; } else im.src = iconUrl(a.icon || "add"); name = a.name || "비어 있음"; }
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
    if (FACES) a.img = null;                    // 동물 아이콘 스킨: 프로그램을 바꿔도 동물 그림은 그대로 (그림은 아이콘 설정에서)
    else if (r.cute) { a.icon = r.cute + ".png"; a.img = null; } else a.img = r.icon || null;   // 만들어 둔 아이콘과 맞으면 그 아이콘으로
    save(); renderDock(); if (picker && picker.isOpen()) picker.refresh(); toast(`‘${r.name}’ 연결했어요`);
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
      if (FACES) add("아이콘 설정… (그림)", () => openFaces(i));
      add("바탕화면 열기", () => toggleDeskPanel(i, true));
      add("바탕화면 폴더 열기 (탐색기)", () => api && api.desktopFolder && api.desktopFolder());
      add("이름 바꾸기", () => rename(i, e.clientX, e.clientY));
      menu.classList.add("on");
      const r0 = menu.getBoundingClientRect();
      menu.style.left = Math.max(8, Math.min(e.clientX, innerWidth - r0.width - 8)) + "px";
      menu.style.top = Math.max(8, e.clientY - r0.height - 8) + "px";
      return;
    }
    if (FACES) add("아이콘 설정… (연결 · 이름 · 그림)", () => openFaces(i));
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
  function openMoreMenu(e) {   // 꾸미기 방울: 동물만 바꿀 수 있어요
    menu.innerHTML = "";
    const add = (label, fn) => { const d = document.createElement("div"); d.textContent = label; d.addEventListener("click", () => { closeMenu(); fn(); }); menu.appendChild(d); };
    add("꾸미기 열기", () => setEdit(true));
    add("아이콘 설정…", () => openFaces(0));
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
    const hint = document.querySelector("#drawer .dhead .hint"); if (hint) hint.textContent = S.facePicker ? "배경 · 아이콘 모양을 고르고, 아이콘 설정에서 연결(사이트 · 프로그램 · 폴더) · 이름 · 동물 그림을 바꿔요" : "배경과 아이콘 모양을 골라요";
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
    if ($("snowfront")) $("snowfront").style.display = v.snow ? "" : "none";
    renderAccum(); renderGlows(); lastSky = ""; tick();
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
      if (FACES) {
        const fg = document.createElement("div"); fg.className = "optgroup";
        const fb = document.createElement("b"); fb.textContent = "아이콘"; fg.appendChild(fb);
        const bt = document.createElement("button"); bt.type = "button"; bt.className = "opt"; bt.textContent = "아이콘 설정";
        bt.addEventListener("click", () => openFaces(0)); fg.appendChild(bt);
        t.appendChild(fg);
      }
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
  // 움직이는 장면 (바다 · 사무실): 시간은 미리보기 시간(?hour=)도 따라가요
  const hourNow = () => { const d = new Date(); return fakeHour != null ? fakeHour : d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; };
  if (S.scene && window.SCENE) {
    try { window.SCENE.start({ S, stage, BASE, hour: hourNow, toStage, api, toast, isEdit: () => edit }); } catch (e) { console.error(e); }
  }
  // 모니터 여러 대에 띄웠을 때: 다른 창에서 설정을 바꾸면 이 창도 다시 불러와서 맞춰요
  let syncTimer = null;
  addEventListener("storage", (e) => { if (e.key === KEY) { clearTimeout(syncTimer); syncTimer = setTimeout(() => location.reload(), 400); } });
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
