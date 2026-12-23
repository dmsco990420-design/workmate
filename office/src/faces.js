// ─────────────────────────────────────────────────────────────
//  아이콘 꾸미기: 비눗방울 칸마다 원하는 동물로 바꿔요
//  위 줄에서 바꿀 칸을 고르고 → 아래에서 동물을 누르면 바로 바뀌어요
//  o: { host, slots() → [{ name, src }], now: [기본 그림 주소…], extra: [새 친구 그림 주소…],
//       set(k, src | null), keep(e) }   src = null 이면 원래대로
// ─────────────────────────────────────────────────────────────
(function () {
  "use strict";
  function create(o) {
    const panel = document.createElement("div"); panel.id = "faces"; panel.hidden = true;
    panel.innerHTML =
      '<div class="f-head"><b>아이콘 꾸미기</b><button type="button" class="f-reset">원래대로</button><button type="button" class="f-close">닫기</button></div>' +
      '<div class="f-sec">① 바꿀 칸</div><div class="f-slots"></div>' +
      '<div class="f-sec">② 원하는 동물을 눌러요</div>' +
      '<div class="f-scroll"><div class="f-grid g-now"></div><div class="f-sub">새 친구들</div><div class="f-grid g-new"></div></div>';
    ["pointerdown", "click", "contextmenu"].forEach((ev) => panel.addEventListener(ev, (e) => e.stopPropagation()));
    o.host.appendChild(panel);
    const $slots = panel.querySelector(".f-slots");
    let k = 0;
    const face = (src) => { const im = new Image(); im.src = src; im.alt = ""; im.draggable = false; return im; };
    function fill(sel, list) {
      const g = panel.querySelector(sel);
      for (const src of list) {
        const bt = document.createElement("button"); bt.type = "button"; bt.className = "fc"; bt.dataset.src = src;
        const im = face(src); im.loading = "lazy"; bt.appendChild(im);
        bt.addEventListener("click", () => { o.set(k, src); refresh(); });
        g.appendChild(bt);
      }
    }
    fill(".g-now", o.now); fill(".g-new", o.extra);
    function refresh() {
      const S = o.slots();
      $slots.innerHTML = "";
      S.forEach((s, i) => {
        const bt = document.createElement("button"); bt.type = "button"; bt.className = "fs" + (i === k ? " on" : "");
        const c = document.createElement("span"); c.className = "fc"; c.appendChild(face(s.src));
        const n = document.createElement("span"); n.className = "fn"; n.textContent = s.name;
        bt.append(c, n); bt.addEventListener("click", () => { k = i; refresh(); });
        $slots.appendChild(bt);
      });
      const cur = S[k] && S[k].src;
      panel.querySelectorAll(".f-scroll .fc").forEach((f) => f.classList.toggle("on", f.dataset.src === cur));
    }
    panel.querySelector(".f-close").addEventListener("click", () => close());
    panel.querySelector(".f-reset").addEventListener("click", () => { o.set(k, null); refresh(); });
    function open(i) {
      k = Math.max(0, Math.min(o.slots().length - 1, i || 0));
      refresh();
      panel.hidden = false; panel.classList.remove("f-in"); void panel.offsetWidth; panel.classList.add("f-in");
    }
    function close() { panel.hidden = true; }
    // 바깥을 누르면 닫혀요
    document.addEventListener("pointerdown", (e) => { if (!panel.hidden && !panel.contains(e.target) && !(o.keep && o.keep(e))) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { close(); e.stopImmediatePropagation(); } }, true);
    return { open, close, refresh, isOpen: () => !panel.hidden };
  }
  window.AcnhFaces = { create };
})();
