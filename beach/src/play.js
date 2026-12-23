// ─────────────────────────────────────────────────────────────
//  바닷가 놀거리: 물고기 그림자(마우스를 피해 도망) · 유리병 편지
//  그림 좌표는 1920×1080 기준
// ─────────────────────────────────────────────────────────────
(function () {
  "use strict";
  const IW = 1920, IH = 1080;

  // 유리병 속 한마디
  const LETTERS = [
    "오늘도 충분히 잘하고 있어요.",
    "천천히 가도 괜찮아요. 파도도 쉬어 가며 와요.",
    "작은 기쁨 하나를 꼭 챙기는 하루가 되길.",
    "물 한 잔 마시고, 어깨 한 번 쭉 펴 볼까요?",
    "좋아하는 노래 한 곡 틀어 봐요.",
    "오늘 걱정은 파도에 실어 보내요.",
    "누군가 당신 덕분에 웃고 있을 거예요.",
    "잘 쉬는 것도 실력이에요.",
    "생각보다 멀리 와 있어요. 뒤를 한번 돌아봐요.",
    "오늘의 운은 바닷바람처럼 시원해요.",
    "반가운 연락이 올지도 몰라요.",
    "지금 하는 일 끝나면 맛있는 거 먹어요.",
    "하늘 한 번 올려다보기, 그게 오늘의 할 일이에요.",
    "모래성처럼 무너져도 또 쌓으면 돼요.",
    "당신의 속도가 맞는 속도예요.",
    "작은 친절이 큰 파도가 되어 돌아와요.",
    "오늘은 나에게 다정한 말 한마디를.",
    "좋은 일은 조개처럼 조용히 밀려와요.",
    "숨 한 번 깊게. 들이쉬고, 내쉬고.",
    "어제보다 조금 나아졌다면 그걸로 충분해요.",
    "기다리던 일이 곧 닿을 거예요.",
    "웃는 얼굴이 제일 잘 어울려요.",
    "오늘 하루도 무사히, 수고했어요.",
    "마음이 흔들려도 괜찮아요. 바다도 늘 일렁여요.",
    "가끔은 계획 없이 걸어 봐요.",
    "좋아하는 사람에게 안부 한 줄 어때요?",
    "할 수 있는 만큼만 해도 돼요.",
    "행운은 생각보다 가까이에 있어요.",
    "오늘 찾은 작은 반짝임을 기억해요.",
    "당신이 있어서 이 바닷가가 더 따뜻해요.",
  ];

  const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // o: { sea, edge, el, toImg(ev) → [x, y] | null, onLetter(text), fish: 마리 수,
  //      firstBottle: 첫 유리병까지 초, bottleEvery: [가장 짧게, 가장 길게] 초, skip(ev) → true면 무시 }
  function create(o) {
    const sea = o.sea, E = o.edge, BW = window.BeachSea;
    const edgeAt = y => E[clamp(Math.round(y), 0, IH - 1)];
    let t = 0;
    const rnd = Math.random;

    // ── 물고기 그림자: 얕은 물 띠 (물가에서 50~300px) 안에서 헤엄쳐요
    const S0 = 55, S1 = 300;
    const fish = [];
    for (let i = 0; i < (o.fish || 4); i++) {
      const y = 140 + (i + rnd() * 0.8) * (800 / (o.fish || 4));
      fish.push({ x: edgeAt(y) - (S0 + 30 + rnd() * (S1 - S0 - 60)), y, a: rnd() * Math.PI * 2, len: 34 + rnd() * 14,
                  v: 0, tv: 18, timer: rnd() * 2, turn: 0, turnT: 0, flee: 0 });
    }
    sea.fish = fish;
    function scare(x, y, r) {
      fish.forEach(f => {
        const dx = f.x - x, dy = f.y - y, d = Math.hypot(dx, dy);
        if (d < r) { f.fleeA = Math.atan2(dy, dx) + (rnd() - 0.5) * 0.6; f.flee = 0.75 + rnd() * 0.3; }
      });
    }
    function moveFish(dt) {
      fish.forEach(f => {
        f.timer -= dt;
        if (f.timer < 0) { f.tv = rnd() < 0.3 ? 0 : 14 + rnd() * 24; f.timer = 2 + rnd() * 4; f.turnT = (rnd() - 0.5) * 1.4; }
        f.turn += (f.turnT - f.turn) * Math.min(1, dt * 1.5);
        f.a += f.turn * dt * (0.25 + f.v / 40);
        const s = edgeAt(f.y) - f.x;
        let want = null;
        if (s < S0) want = Math.PI; else if (s > S1) want = 0;
        if (f.y < 50) want = Math.PI / 2; else if (f.y > IH - 40) want = -Math.PI / 2;
        if (want !== null) f.a -= angDiff(f.a, want) * Math.min(1, dt * 2.2);
        let tv = f.tv;
        if (f.flee > 0) { f.flee -= dt; f.a -= angDiff(f.a, f.fleeA) * Math.min(1, dt * 12); tv = 170; }
        f.v += (tv - f.v) * Math.min(1, dt * (f.flee > 0 ? 7 : 1.4));
        f.x += Math.cos(f.a) * f.v * dt; f.y += Math.sin(f.a) * f.v * dt;
        f.y = clamp(f.y, 20, IH - 20);
        const s2 = edgeAt(f.y) - f.x;
        if (s2 < 40) f.x = edgeAt(f.y) - 40;
        if (s2 > S1 + 60) f.x = edgeAt(f.y) - (S1 + 60);
      });
    }

    // ── 유리병 편지
    const every = o.bottleEvery || [240, 480];
    const B = { state: "wait", timer: o.firstBottle != null ? o.firstBottle : 90, x: 0, y: 0, rot: 0, alpha: 0, s: 1 };
    let used = [];
    function letter() {
      if (!used.length) {   // 그날의 첫 편지는 날짜로 정해져요
        const d = new Date(), n = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate();
        used.push(n % LETTERS.length); return LETTERS[n % LETTERS.length];
      }
      let i, tries = 0;
      do { i = Math.floor(rnd() * LETTERS.length); } while (used.includes(i) && tries++ < 50);
      used.push(i); if (used.length > 20) used.shift();
      return LETTERS[i];
    }
    function moveBottle(dt) {
      if (B.state === "wait") {
        sea.bottle = null;
        B.timer -= dt;
        if (B.timer <= 0) {
          B.y = 170 + rnd() * 600; B.x = edgeAt(B.y) - 560; B.base = (rnd() - 0.5) * 1.2; B.age = 0;
          B.state = "float"; B.alpha = 0;
        }
        return;
      }
      B.age += dt;
      if (B.state === "float") {
        B.x += 34 * dt;
        B.y += Math.sin(B.age * 0.5) * 4 * dt;
        B.rot = B.base + 0.2 * Math.sin(B.age * 1.3);
        B.s = 1 + 0.03 * Math.sin(B.age * 2.1);
        B.alpha = Math.min(1, B.age / 2);
        if (B.x >= edgeAt(B.y) + 10) { B.state = "land"; B.landRot = B.rot; B.s = 1; }
      } else if (B.state === "land") {
        const wet = BW.waveOff(B.y, t) > 6 ? 1 : 0.15;
        B.rot = B.landRot + 0.06 * Math.sin(B.age * 1.7) * wet;
      } else if (B.state === "open") {
        B.alpha -= dt / 0.6; B.s = 1 + (1 - B.alpha) * 0.15;
        if (B.alpha <= 0) { B.state = "wait"; B.timer = every[0] + rnd() * (every[1] - every[0]); }
      }
      sea.bottle = { x: B.x, y: B.y, rot: B.rot, alpha: Math.max(0, B.alpha), s: B.s };
    }
    function bottleHit(x, y) {
      return (B.state === "land" || B.state === "float") && Math.hypot(x - B.x, y - B.y) < 46;
    }

    // ── 마우스: 물고기는 마우스를 피하고, 유리병은 누르면 열려요
    let mouse = null;
    const el = o.el;
    el.addEventListener("pointerdown", ev => {
      if (o.skip && o.skip(ev)) return;
      const p = o.toImg(ev); if (!p) return;
      if (bottleHit(p[0], p[1])) { B.state = "open"; o.onLetter && o.onLetter(letter()); }
      else scare(p[0], p[1], 170);
    });
    el.addEventListener("pointermove", ev => { mouse = o.toImg(ev); });
    el.addEventListener("pointerleave", () => { mouse = null; });

    function update(dt, now) {
      t = now; dt = Math.min(dt, 0.1);
      if (mouse) scare(mouse[0], mouse[1], 115);
      moveFish(dt);
      moveBottle(dt);
      el.style.cursor = mouse && bottleHit(mouse[0], mouse[1]) ? "pointer" : "";
    }
    return { update, LETTERS, B, fish, edgeAt };
  }
  window.BeachPlay = { create, LETTERS };
})();
