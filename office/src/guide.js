// ─────────────────────────────────────────────────────────────
//  안내원 말풍선: 누르면 '무엇을 도와드릴까요?' + 오늘 안내 · 타이머 · 퇴근 카운터 · 날씨
//  가끔 먼저 말도 걸어요 (첫 인사 · 점심 · 퇴근 10분 전 · 퇴근 · 늦은 밤)
//  좌표는 1920×1080 기준 (host 안에 그려요)
// ─────────────────────────────────────────────────────────────
(function () {
  "use strict";
  const KEY = "acnh.office.guide";
  const WMO = { 0: "맑음", 1: "대체로 맑음", 2: "구름 조금", 3: "흐림", 45: "안개", 48: "안개", 51: "약한 이슬비", 53: "이슬비", 55: "이슬비",
    56: "어는 비", 57: "어는 비", 61: "약한 비", 63: "비", 65: "강한 비", 66: "어는 비", 67: "어는 비", 71: "약한 눈", 73: "눈", 75: "많은 눈",
    77: "싸락눈", 80: "소나기", 81: "소나기", 82: "강한 소나기", 85: "눈", 86: "많은 눈", 95: "천둥번개", 96: "천둥번개", 99: "천둥번개" };
  const WEEK = "일월화수목금토";
  const pad = (n) => String(n).padStart(2, "0");
  const comma = (n) => Math.round(n).toLocaleString("ko-KR");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hm = (min) => { min = Math.max(0, Math.round(min)); const h = Math.floor(min / 60), m = min % 60; return h ? `${h}시간 ${m}분` : `${m}분`; };
  const mmss = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // o: { host, holidays, Wage, keyboard(on), onTalk(sec), sampleWeather, chatty, buddyTalk(sec), visible() }
  //  visible(): 화면에 실제로 보이는 그림 범위 {x0, x1} — 화면 비율 때문에 양옆이 잘리면 말풍선을 안쪽으로 당겨요
  //  buddyTalk가 있으면 왼쪽 너굴도 가끔 한마디씩 거들어요 (누르면 한마디)
  function create(o) {
    let st = { wage: { start: "09:00", end: "18:00", lunchStart: "12:00", lunchEnd: "13:00", salary: 0, payday: 25, workdays: [1, 2, 3, 4, 5] },
      city: { name: "서울", lat: 37.5665, lon: 126.978 }, shown: {}, timer: null, wx: null };
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) st = Object.assign(st, s, { wage: Object.assign(st.wage, s.wage || {}) }); } catch (e) {}
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

    // ── 말풍선 ──
    const root = document.createElement("div"); root.id = "guide"; root.hidden = true;
    root.innerHTML = '<div class="g-box"><span class="g-name">안내원</span><div class="g-text"></div><div class="g-form"></div><div class="g-btns"></div></div>';
    const badge = document.createElement("button"); badge.id = "g-badge"; badge.type = "button"; badge.hidden = true;
    o.host.append(root, badge);
    const $t = root.querySelector(".g-text"), $f = root.querySelector(".g-form"), $b = root.querySelector(".g-btns");
    let typing = null, autoClose = null, typeTimer = null, sayId = 0;

    // ── 너굴 한마디 (작은 말풍선, 잠깐 떴다가 사라져요) ──
    const bud = document.createElement("div"); bud.id = "buddy"; bud.hidden = true;
    bud.innerHTML = '<div class="b-box"><span class="b-name">너굴</span><div class="b-text"></div></div>';
    if (o.buddyTalk) o.host.append(bud);
    const $bt = bud.querySelector(".b-text");
    let budTimer = null, budType = null, budWait = null, lastLine = "";
    ["pointerdown", "click"].forEach((ev) => bud.addEventListener(ev, (e) => e.stopPropagation()));
    bud.addEventListener("click", () => hideBuddy());
    function buddySay(text, delay = 0) {
      if (!o.buddyTalk) return;
      clearTimeout(budWait);
      budWait = setTimeout(() => {
        clearTimeout(budTimer); clearInterval(budType);
        bud.hidden = false; bud.classList.remove("b-out"); void bud.offsetWidth; bud.classList.add("b-in");
        const chars = [...text]; let i = 0; $bt.textContent = "";
        o.buddyTalk(Math.min(2.5, chars.length * 0.03 + 0.4));
        budType = setInterval(() => { i++; $bt.textContent = chars.slice(0, i).join(""); if (i >= chars.length) clearInterval(budType); }, 26);
        budTimer = setTimeout(hideBuddy, 2600 + chars.length * 90);
      }, delay);
    }
    function hideBuddy() {
      clearTimeout(budTimer); clearInterval(budType);
      if (bud.hidden) return;
      bud.classList.remove("b-in"); bud.classList.add("b-out");
      setTimeout(() => { if (bud.classList.contains("b-out")) bud.hidden = true; }, 200);
    }
    const pick = (L) => { let t; do { t = L[Math.floor(Math.random() * L.length)]; } while (L.length > 1 && t === lastLine); lastLine = t; return t; };
    const BUD = {
      any: ["네, 네!", "음음, 좋아요!", "오늘도 열심히네요!", "흠흠… 그렇군요!", "잠깐 쉬었다 해요!", "커피 한 잔 어때요?",
        "좋은 하루 되세요!", "화이팅이에요!", "천천히 해도 괜찮아요!", "오, 그거 좋네요!"],
      nod: ["네, 네!", "음음!", "그렇군요!", "좋네요!"],
      hello: ["오늘도 잘 부탁해요!", "좋은 하루 되세요!"],
      start: ["화이팅이에요!", "집중, 집중!"], done: ["수고했어요!", "잘했어요!"],
      lunch: ["밥 먹으러 가요!"], pre: ["조금만 더 힘내요!"], bye: ["오늘도 수고 많았어요!"], night: ["푹 쉬어요!"],
    };
    function timeLine() {
      const h = new Date().getHours() + new Date().getMinutes() / 60;
      if (h >= 5 && h < 10) return "좋은 아침이에요!";
      if (h >= 11.5 && h < 13.5) return "점심은 먹었어요?";
      if (h >= 18 && h < 23) return "오늘도 수고했어요!";
      if (h >= 23 || h < 5) return "늦었는데 아직 안 자요?";
      return null;
    }
    function poke() { const t = Math.random() < 0.35 && timeLine(); buddySay(t || pick(BUD.any)); }
    // 안내원 말이 다 나온 뒤에 거들기 (chance: 거들 확률)
    function chimeIn(kind, text, chance = 1) { if (Math.random() < chance) buddySay(pick(BUD[kind]), [...text].length * 22 + 900); }
    // 가끔 혼자 한마디 (40~70분에 한 번쯤)
    if (o.buddyTalk) (function later() { setTimeout(() => { if (root.hidden && bud.hidden && !document.hidden) buddySay(pick(BUD.any)); later(); }, (40 + Math.random() * 30) * 60000); })();
    ["pointerdown", "click", "keydown"].forEach((ev) => root.addEventListener(ev, (e) => e.stopPropagation()));
    root.addEventListener("pointerdown", () => { clearTimeout(autoClose); });
    $t.addEventListener("click", () => { if (typing) typing(); });   // 누르면 글자가 한 번에

    function say(text, opt = {}) {
      clearTimeout(autoClose); clearInterval(typeTimer);
      const my = ++sayId;                              // 먼저 하던 말은 멈추고 새 말만
      root.hidden = false; root.classList.remove("g-out"); void root.offsetWidth; root.classList.add("g-in");
      place();
      $f.innerHTML = ""; $b.innerHTML = "";
      // 글자가 한 자씩 (동물의 숲 말풍선처럼)
      const chars = [...text]; let i = 0;
      const finish = () => { clearInterval(typeTimer); if (my !== sayId) return; $t.textContent = text; typing = null; showRest(); };
      $t.textContent = "";
      typing = finish;
      if (o.onTalk) o.onTalk(Math.min(4, chars.length * 0.024 + 0.3));
      typeTimer = setInterval(() => { if (my !== sayId) return clearInterval(typeTimer); i++; $t.textContent = chars.slice(0, i).join(""); if (i >= chars.length) finish(); }, 22);
      function showRest() {
        if (opt.form) opt.form($f);
        for (const [label, fn, cls] of opt.buttons || [["닫기", close]]) {
          const b = document.createElement("button"); b.type = "button"; b.textContent = label; if (cls) b.className = cls;
          b.addEventListener("click", (e) => { e.stopPropagation(); fn(); });
          $b.appendChild(b);
        }
        if (opt.auto) autoClose = setTimeout(close, opt.auto * 1000);
      }
    }
    function place() {
      if (!o.visible) return;
      const v = o.visible(), w = root.offsetWidth || 400;
      root.style.left = Math.round(Math.max(v.x0 + 12, Math.min(1505, v.x1 - w - 16))) + "px";
    }
    function close() {
      clearTimeout(autoClose); clearInterval(typeTimer); sayId++; typing = null;
      if (root.hidden) return;
      root.classList.remove("g-in"); root.classList.add("g-out");
      setTimeout(() => { if (root.classList.contains("g-out")) root.hidden = true; }, 220);
      if (o.keyboard) o.keyboard(false);
    }
    const back = ["처음으로", () => menu()];
    const done = ["닫기", () => close(), "g-sub"];

    function menu() {
      say("무엇을 도와드릴까요?", { buttons: [["오늘 안내", today], ["타이머", timerMenu], ["퇴근까지", work], ["날씨", weather], done] });
    }

    // ── 오늘 안내 ──
    function nextHoliday(now) {
      const t = ymd(now);
      const keys = Object.keys(o.holidays || {}).filter((k) => k > t).sort();
      if (!keys.length) return null;
      const k = keys[0], [y, m, d] = k.split("-").map(Number), day = new Date(y, m - 1, d);
      const diff = Math.round((day - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
      return { name: o.holidays[k], m, d, diff, wd: WEEK[day.getDay()] };
    }
    function today() {
      const now = new Date(), hol = o.holidays && o.holidays[ymd(now)];
      let s = `오늘은 ${now.getMonth() + 1}월 ${now.getDate()}일 ${WEEK[now.getDay()]}요일이에요.`;
      if (hol) s += ` 오늘은 ${hol}이에요!`;
      const n = nextHoliday(now);
      s += n ? ` 다음 공휴일 ${n.name}(${n.m}월 ${n.d}일 ${n.wd})까지 ${n.diff}일 남았어요.` : "";
      const left = Math.round((new Date(now.getFullYear() + 1, 0, 1) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000) - 1;
      s += ` 올해는 ${left}일 남았어요.`;
      say(s, { buttons: [back, done] }); chimeIn("nod", s, 0.4);
    }

    // ── 타이머 · 알람 ──
    function startTimer(min, label) {
      st.timer = { end: Date.now() + min * 60000, total: min, label: label || `${min}분` }; save();
      const t = `${label || min + "분"} 시작할게요! 끝나면 알려 드릴게요.`;
      say(t, { buttons: [["멈추기", stopTimer, "g-sub"], done], auto: 6 }); chimeIn("start", t, 0.7);
      tick();
    }
    function stopTimer() { st.timer = null; save(); tick(); say("타이머를 멈췄어요.", { buttons: [back, done], auto: 6 }); }
    function timerMenu() {
      if (st.timer) {
        const left = (st.timer.end - Date.now()) / 1000;
        return say(`${st.timer.label} 진행 중이에요. ${mmss(left)} 남았어요.`, { buttons: [["멈추기", stopTimer, "g-sub"], back, done] });
      }
      say("몇 분 뒤에 알려 드릴까요?", {
        form: (f) => {
          f.innerHTML = '<label class="g-row">직접 <input type="number" min="1" max="600" value="15" id="g-min"> 분</label>';
          bindKeys(f);
        },
        buttons: [["5분", () => startTimer(5)], ["10분", () => startTimer(10)], ["25분 집중", () => startTimer(25, "25분 집중")],
          ["직접 시작", () => { const v = Number(root.querySelector("#g-min").value); if (v > 0) startTimer(Math.min(600, v)); }], back],
      });
    }
    let ctx = null;
    function chime() {
      try {
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        [[880, 0], [1318.5, 0.18], [1760, 0.36]].forEach(([f, t0]) => {
          const g = ctx.createGain(), os = ctx.createOscillator(); os.type = "sine"; os.frequency.value = f;
          const t = ctx.currentTime + t0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
          os.connect(g).connect(ctx.destination); os.start(t); os.stop(t + 1);
        });
      } catch (e) {}
    }

    // ── 퇴근 카운터 (업무메이트와 같은 계산) ──
    function work() {
      const W = st.wage, now = new Date(), Wg = o.Wage;
      const s = Wg.status(W, now, W.salary ? null : 0);
      const pay = Wg.daysToPayday(Number(W.payday) || 25, now);
      const money = W.salary ? ` 오늘 ${comma(s.earned)}원 벌었어요.` : "";
      const payTxt = W.salary ? (pay === 0 ? " 오늘은 월급날이에요!" : ` 월급날까지 ${pay}일!`) : "";
      let t;
      if (s.phase === "off") t = "오늘은 쉬는 날이에요! 푹 쉬어요." + payTxt;
      else if (s.phase === "before") t = `출근까지 ${hm(s.toStart)} 남았어요.` + payTxt;
      else if (s.phase === "done") t = "퇴근 시간이 지났어요. 오늘도 수고 많았어요!" + money + payTxt;
      else if (s.phase === "lunch") t = `점심시간이에요! 퇴근까지 ${hm(s.toEnd)} 남았어요.` + money;
      else t = `퇴근까지 ${hm(s.toEnd)} 남았어요!` + money + payTxt;
      if (!W.salary) t += " (월급을 넣으면 오늘 번 돈도 알려 드려요)";
      say(t, { buttons: [["시간 · 월급 바꾸기", workSettings], back, done] });
    }
    function workSettings() {
      const W = st.wage;
      say("출근 · 퇴근 시간과 월급을 알려 주세요.", {
        form: (f) => {
          f.innerHTML =
            `<label class="g-row"><b>출근</b><input type="time" id="g-ws" value="${esc(W.start)}"></label>` +
            `<label class="g-row"><b>퇴근</b><input type="time" id="g-we" value="${esc(W.end)}"></label>` +
            `<label class="g-row"><b>점심</b><input type="time" id="g-ls" value="${esc(W.lunchStart)}"> ~ <input type="time" id="g-le" value="${esc(W.lunchEnd)}"></label>` +
            `<label class="g-row"><b>월급</b><input type="number" id="g-sal" min="0" step="10000" value="${Number(W.salary) || ""}" placeholder="예: 2500000"> 원</label>` +
            `<label class="g-row"><b>월급날</b>매달 <input type="number" id="g-pd" min="1" max="31" value="${Number(W.payday) || 25}"> 일</label>`;
          bindKeys(f);
        },
        buttons: [["저장", () => {
          const v = (id) => root.querySelector(id).value;
          Object.assign(st.wage, { start: v("#g-ws") || "09:00", end: v("#g-we") || "18:00", lunchStart: v("#g-ls") || "12:00", lunchEnd: v("#g-le") || "13:00",
            salary: Math.max(0, Number(v("#g-sal")) || 0), payday: Math.min(31, Math.max(1, Number(v("#g-pd")) || 25)) });
          save(); if (o.keyboard) o.keyboard(false); work();
        }], back],
      });
    }

    // ── 날씨 (인터넷: Open-Meteo) ──
    async function getWeather(force) {
      if (!force && st.wx && st.wx.city === st.city.name && Date.now() - st.wx.at < 30 * 60000) return st.wx;
      const c = st.city;
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,weather_code` +
        "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1";
      const r = await fetch(url); if (!r.ok) throw new Error("날씨 " + r.status);
      const j = await r.json();
      st.wx = { at: Date.now(), city: c.name, t: j.current.temperature_2m, code: j.current.weather_code,
        hi: j.daily.temperature_2m_max[0], lo: j.daily.temperature_2m_min[0], rain: j.daily.precipitation_probability_max[0] };
      save(); return st.wx;
    }
    const wxLine = (w) => `지금 ${w.city}은 ${WMO[w.code] || "알 수 없음"}, ${Math.round(w.t)}℃예요. 오늘 최고 ${Math.round(w.hi)}℃ · 최저 ${Math.round(w.lo)}℃, 비 올 확률 ${w.rain ?? 0}%.`;
    async function weather() {
      say("날씨를 알아볼게요…", { buttons: [] });
      const asked = sayId;
      let w = null, sample = false;
      try { w = await getWeather(); } catch (e) { if (o.sampleWeather) { w = Object.assign({ city: st.city.name }, o.sampleWeather); sample = true; } }
      if (asked !== sayId) return;                     // 그새 다른 걸 눌렀으면 그대로
      if (!w) return say("날씨를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.", { buttons: [["지역 바꾸기", cityForm], back, done] });
      let t = wxLine(w);
      if ((w.rain ?? 0) >= 50) t += " 우산 챙기세요!";
      else if (w.lo <= -5) t += " 많이 추워요, 따뜻하게 입어요!";
      if (sample) t += " (미리보기라서 예시 날씨예요)";
      say(t, { buttons: [["지역 바꾸기", cityForm], back, done] }); chimeIn("nod", t, 0.3);
    }
    function cityForm() {
      say("어느 지역 날씨를 알려 드릴까요?", {
        form: (f) => { f.innerHTML = `<label class="g-row">지역 <input type="text" id="g-city" maxlength="20" value="${esc(st.city.name)}" placeholder="예: 부산"></label>`; bindKeys(f); },
        buttons: [["찾기", async () => {
          const q = root.querySelector("#g-city").value.trim(); if (!q) return;
          if (o.keyboard) o.keyboard(false);
          say(`'${q}'을(를) 찾아볼게요…`, { buttons: [] });
          try {
            const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=ko&format=json`);
            const j = await r.json(); const h = j.results && j.results[0];
            if (!h) return say(`'${q}'을(를) 찾지 못했어요. 다른 이름으로 적어 주세요.`, { buttons: [["다시", cityForm], back] });
            st.city = { name: h.name, lat: h.latitude, lon: h.longitude }; st.wx = null; save(); weather();
          } catch (e) { say("지금은 찾을 수 없어요. 인터넷 연결을 확인해 주세요.", { buttons: [back, done] }); }
        }], back],
      });
    }

    // 글자 칸: 누르면 키보드가 이 창으로, 엔터 = 첫 단추
    function bindKeys(f) {
      f.querySelectorAll("input").forEach((inp) => {
        inp.addEventListener("pointerdown", async (e) => {   // 바탕화면 앱: 글자 칠 수 있게 창을 깨운 뒤 칸에 커서
          if (!o.keyboard || document.activeElement === inp) return;
          e.preventDefault(); await o.keyboard(true); inp.focus();
        });
        inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { const b = $b.querySelector("button"); if (b) b.click(); } });
      });
    }

    // ── 1초마다: 타이머 · 먼저 말 걸기 ──
    function tick() {
      const T = st.timer;
      if (T) {
        const left = (T.end - Date.now()) / 1000;
        if (left <= 0) {
          st.timer = null; save(); badge.hidden = true; chime();
          const t = `띵동! ${T.label}이(가) 끝났어요. 잠깐 쉬어 갈까요?`;
          say(t, { buttons: [["5분 쉬기", () => startTimer(5, "5분 쉬기")], done] }); chimeIn("done", t);
        } else { badge.hidden = false; badge.textContent = `${T.label} ${mmss(left)}`; }
      } else badge.hidden = true;
      if (o.chatty) chat();
    }
    badge.addEventListener("click", (e) => { e.stopPropagation(); timerMenu(); });
    function once(key, fn) { const d = ymd(new Date()); if (st.shown[key] === d) return false; st.shown[key] = d; save(); fn(); return true; }
    const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
    const toMin = (s) => { const [h, m] = String(s).split(":").map(Number); return (h || 0) * 60 + (m || 0); };
    function chat() {
      if (!root.hidden) return;                       // 이미 말하는 중이면 다음에
      const d = new Date(), h = d.getHours(), m = nowMin(), W = st.wage;
      const workday = (W.workdays || []).includes(d.getDay()) && !(o.holidays && o.holidays[ymd(d)]);
      const hello = h < 5 ? "늦은 밤이에요" : h < 11 ? "좋은 아침이에요" : h < 17 ? "좋은 오후예요" : "좋은 저녁이에요";
      const tell = (kind, t, opt) => () => { say(t, opt); chimeIn(kind, t); };
      if (once("hello", tell("hello", `${hello}! 오늘은 ${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEK[d.getDay()]}요일이에요. 필요한 게 있으면 저를 눌러 주세요.`,
        { buttons: [["오늘 안내", today], ["날씨", weather], done], auto: 14 }))) return;
      if (workday && m >= toMin(W.lunchStart) && m < toMin(W.lunchStart) + 5 && once("lunch", tell("lunch", "점심시간이에요! 맛있는 거 드세요.", { auto: 12 }))) return;
      if (workday && m >= toMin(W.end) - 10 && m < toMin(W.end) - 5 && once("pre", tell("pre", "퇴근 10분 전이에요! 조금만 힘내요.", { auto: 12 }))) return;
      if (workday && m >= toMin(W.end) && m < toMin(W.end) + 5 && once("bye", tell("bye", "퇴근 시간이에요! 오늘도 수고 많았어요.", { auto: 14 }))) return;
      if (m >= 23 * 60 + 30 && m < 23 * 60 + 40 && once("night", tell("night", "늦었어요. 오늘은 푹 쉬어요.", { auto: 12 }))) return;
    }
    // 모니터가 여러 대면 창마다 안내원이 있어요 — 한 창에서 바꾼 타이머 · 설정 · 인사 기록을 다른 창도 같이 써요
    addEventListener("storage", (e) => {
      if (e.key !== KEY || !e.newValue) return;
      try { const n = JSON.parse(e.newValue); st = Object.assign(st, n, { wage: Object.assign(st.wage, n.wage || {}) }); } catch (er) {}
      tick();
    });
    setInterval(tick, 1000);
    setTimeout(tick, 1500);
    return { open: menu, close, say, poke, buddySay, get state() { return st; }, isOpen: () => !root.hidden };
  }
  window.AcnhGuide = { create };
})();
