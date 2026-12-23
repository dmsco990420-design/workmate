// ─────────────────────────────────────────────────────────────
//  아이콘 설정: 비눗방울 칸마다 ① 누르면 열리는 곳(사이트 · 프로그램 · 폴더) ② 이름 ③ 동물 그림을 바꿔요
//  o: { host, slots() → [{ name, src, link, fixed }], now: [기본 그림…], extra: [새 친구 그림…],
//       set(k, src | null),                      그림 (null = 원래 그림)
//       link: { site(k, url, name), program(k), folder(k), rename(k, name), reset(k) },
//       keyboard(on), keep(e) }
//  slots[k].fixed 가 있으면 그 칸은 연결을 바꿀 수 없어요 (바탕화면 · 꾸미기)
// ─────────────────────────────────────────────────────────────
(function () {
  "use strict";
  function create(o) {
    const panel = document.createElement("div"); panel.id = "faces"; panel.hidden = true;
    panel.innerHTML =
      '<div class="f-head"><b>아이콘 설정</b><button type="button" class="f-close">닫기</button></div>' +
      '<div class="f-sec">① 바꿀 칸</div><div class="f-slots"></div>' +
      '<div class="f-sec">② 누르면 열리는 곳</div>' +
      '<div class="f-link"><div class="f-now"></div>' +
      '<div class="f-row f-edit"><input type="text" class="f-url" maxlength="300" spellcheck="false" placeholder="사이트 주소 (예: naver.com)"><button type="button" class="f-site">사이트로 연결</button>' +
      '<button type="button" class="f-prog">프로그램 고르기…</button><button type="button" class="f-dir">폴더 고르기…</button></div>' +
      '<div class="f-row"><input type="text" class="f-name" maxlength="12" spellcheck="false" placeholder="이름"><button type="button" class="f-rename">이름 바꾸기</button>' +
      '<button type="button" class="f-undo f-edit">처음 연결로</button></div></div>' +
      '<div class="f-sec">③ 아이콘 그림 <button type="button" class="f-reset">원래 그림</button></div>' +
      '<div class="f-scroll"><div class="f-grid g-now"></div><div class="f-sub">새 친구들</div><div class="f-grid g-new"></div></div>';
    ["pointerdown", "click", "contextmenu", "keydown"].forEach((ev) => panel.addEventListener(ev, (e) => e.stopPropagation()));
    o.host.appendChild(panel);
    const q = (s) => panel.querySelector(s);
    const $slots = q(".f-slots"), $url = q(".f-url"), $name = q(".f-name");
    let k = 0;
    const face = (src) => { const im = new Image(); im.src = src; im.alt = ""; im.draggable = false; return im; };
    function fill(sel, list) {
      const g = q(sel);
      for (const src of list) {
        const bt = document.createElement("button"); bt.type = "button"; bt.className = "fc"; bt.dataset.src = src;
        const im = face(src); im.loading = "lazy"; bt.appendChild(im);
        bt.addEventListener("click", () => { o.set(k, src); refresh(); });
        g.appendChild(bt);
      }
    }
    fill(".g-now", o.now); fill(".g-new", o.extra);
    function refresh() {
      const S = o.slots(); k = Math.max(0, Math.min(S.length - 1, k));
      $slots.innerHTML = "";
      S.forEach((s, i) => {
        const bt = document.createElement("button"); bt.type = "button"; bt.className = "fs" + (i === k ? " on" : "");
        const c = document.createElement("span"); c.className = "fc"; c.appendChild(face(s.src));
        const n = document.createElement("span"); n.className = "fn"; n.textContent = s.name;
        bt.append(c, n); bt.addEventListener("click", () => { k = i; $url.value = ""; refresh(); });
        $slots.appendChild(bt);
      });
      const cur = S[k] || {};
      q(".f-now").textContent = cur.fixed ? cur.fixed : "지금: " + (cur.link || "연결 안 됨");
      panel.querySelectorAll(".f-edit").forEach((e) => (e.hidden = !!cur.fixed || !o.link));
      q(".f-rename").hidden = $name.hidden = !o.link || !!cur.noRename;
      if (document.activeElement !== $name) $name.value = cur.name || "";
      panel.querySelectorAll(".f-scroll .fc").forEach((f) => f.classList.toggle("on", f.dataset.src === cur.src));
    }
    // 글자 칸: 바탕화면 앱은 글자 칠 수 있게 창을 깨운 뒤 커서
    for (const inp of [$url, $name]) {
      inp.addEventListener("pointerdown", async (e) => {
        if (!o.keyboard || document.activeElement === inp) return;
        e.preventDefault(); await o.keyboard(true); inp.focus();
      });
    }
    function site() {
      let v = $url.value.trim(); if (!v) { $url.focus(); return; }
      if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) v = "https://" + v;
      let host = v; try { host = new URL(v).hostname.replace(/^www\./, ""); } catch (e) {}
      o.link.site(k, v, host.slice(0, 12)); $url.value = ""; refresh();
    }
    $url.addEventListener("keydown", (e) => { if (e.key === "Enter") site(); });
    $name.addEventListener("keydown", (e) => { if (e.key === "Enter") q(".f-rename").click(); });
    q(".f-site").addEventListener("click", site);
    q(".f-prog").addEventListener("click", async () => { await o.link.program(k); refresh(); });
    q(".f-dir").addEventListener("click", async () => { await o.link.folder(k); refresh(); });
    q(".f-rename").addEventListener("click", () => { const v = $name.value.trim(); if (v) { o.link.rename(k, v); $name.blur(); refresh(); } });
    q(".f-undo").addEventListener("click", () => { o.link.reset(k); refresh(); });
    q(".f-close").addEventListener("click", () => close());
    q(".f-reset").addEventListener("click", () => { o.set(k, null); refresh(); });
    function open(i) {
      k = i || 0; $url.value = "";
      refresh();
      panel.hidden = false; panel.classList.remove("f-in"); void panel.offsetWidth; panel.classList.add("f-in");
    }
    function close() { if (panel.hidden) return; panel.hidden = true; if (o.keyboard) o.keyboard(false); }
    // 바깥을 누르면 닫혀요
    document.addEventListener("pointerdown", (e) => { if (!panel.hidden && !panel.contains(e.target) && !(o.keep && o.keep(e))) close(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { close(); e.stopImmediatePropagation(); } }, true);
    return { open, close, refresh, isOpen: () => !panel.hidden };
  }
  window.AcnhFaces = { create };
})();
