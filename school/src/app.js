// 학교메이트 — 화면 동작 (대학생 · 고등학생)
const $ = (s) => document.querySelector(s);
const bridge = window.api || {};
const KEY = "schoolmate.v1";

/* ═════════ 테마 · 색 ═════════ */
const THEMES = {
  mono:     { name: "모노 블랙",   bg: "#ffffff", g1: "#f1f1f1", g2: "#f8f8f8", acc: "#1f1f1f", ink: "#1f1f1f", sub: "#9a9a9a", line: "#ededed", line2: "#cfcfcf" },
  sage:     { name: "세이지",     bg: "#f7f7f2", g1: "#e4ebdf", g2: "#f3f1e6", acc: "#55654f", ink: "#333a30", sub: "#8c9486", line: "#e8ebe2", line2: "#c3cbbb" },
  terra:    { name: "테라코타",   bg: "#faf6f2", g1: "#f1e1d6", g2: "#f7efe7", acc: "#a8644a", ink: "#3f3029", sub: "#a08f84", line: "#efe5dd", line2: "#d9c6b8" },
  lavender: { name: "더스티 라벤더", bg: "#f8f7fa", g1: "#e6e2ef", g2: "#f3f0f4", acc: "#6c6284", ink: "#37334a", sub: "#958fa6", line: "#ebe8f0", line2: "#cbc5d8" },
  butter:   { name: "버터·브라운", bg: "#fbf9f3", g1: "#f5ecd2", g2: "#faf5e8", acc: "#7a5c3e", ink: "#3e3426", sub: "#a39780", line: "#efe9da", line2: "#d8ccb0" },
};
const DARK = { bg: "#1f2124", g1: "#2c3035", g2: "#26282c", ink: "#ece8e1", sub: "#8d8a85", line: "#32353a", line2: "#4a4d52" };
const CHART = [
  "#fff6d6","#ffe9d6","#ffe1dc","#fde4ec","#ede7f8","#e3eefa","#dff3ec","#e8efdf",
  "#f8e7a6","#fcd2b0","#f9c1b8","#f6c4d3","#d8ccf0","#c5dcf4","#bfe6d7","#d2e0c2",
  "#f3d77e","#f6b98d","#f2a597","#eea6bd","#c1b1e6","#a9c9ea","#9fd6c2","#b9cfa3",
  "#d9b95a","#d9956a","#d6837a","#cf8399","#9c8bc7","#7fa6cf","#74b59d","#93ad7c",
  "#a8893f","#a8704f","#a8625c","#a35f73","#75679c","#5a7fa6","#4f8a73","#6c8459",
  "#ffffff","#f8f8f8","#ededed","#d9d9d9","#bdbdbd","#8a8a8a","#4a4a4a","#1f1f1f",
];
const TARGETS = [["acc", "포인트"], ["card", "카드"], ["bg", "배경"], ["ink", "글자"]];

/* ═════════ 글꼴 ═════════ */
const FONTS = [
  ["corncorn", "콘콘체 (기본)", '"Corncorn"'],
  ["malgun",   "맑은 고딕",     '"Malgun Gothic", "맑은 고딕", "Apple SD Gothic Neo"'],
  ["dotum",    "돋움",          '"Dotum", "돋움", "DotumChe"'],
  ["gulim",    "굴림",          '"Gulim", "굴림", "GulimChe"'],
  ["batang",   "바탕",          '"Batang", "바탕", "AppleMyungjo"'],
  ["gungsuh",  "궁서",          '"Gungsuh", "궁서"'],
  ["nanum",    "나눔고딕",       '"NanumGothic", "나눔고딕"'],
  ["system",   "시스템 기본",    'system-ui'],
];
/* ═════════ 상태 ═════════ */
const DEFAULT = {
  mode: null,                       // "uni" | "high"
  // 대학생
  classes: [],                      // {id, name, room, days:[1..5], start, end}
  hw: [], exams: [], gpa: [], gpaGoal: "",
  // 고등학생
  period: { p1: "08:40", len: 50, brk: 10, lunchAfter: 4, lunchLen: 60, count: 7 },
  table: {},                        // table[요일][교시] = 과목
  csat: "", mocks: [], plans: {}, school: null, // school: {office, code, name}
  yaja: { on: false, days: [1, 2, 3, 4, 5], start: "18:30", end: "21:30" },   // 야간 자율 학습
  // 공통
  study: {}, studyRun: null, alertMin: 5, alerted: {}, motion: "calm",
  tab: "", pinned: true, theme: "mono", custom: {}, dark: false, font: "corncorn", character: "",
};
let state;
try { state = Object.assign(structuredClone(DEFAULT), JSON.parse(localStorage.getItem(KEY) || "{}")); }
catch { state = structuredClone(DEFAULT); }
state.period = Object.assign(structuredClone(DEFAULT.period), state.period);
state.yaja = Object.assign(structuredClone(DEFAULT.yaja), state.yaja);
["custom", "alerted", "study", "plans", "table"].forEach((k) => (state[k] = state[k] || {}));
["classes", "hw", "exams", "gpa", "mocks"].forEach((k) => (state[k] = state[k] || []));
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };

const won = (n) => "₩" + Math.floor(Math.max(0, n)).toLocaleString("ko-KR");
const comma = (n) => Math.floor(n).toLocaleString("ko-KR");
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const toMin = (t) => { const [h, m] = String(t || "0:0").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
const hhmm = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(Math.floor(min % 60)).padStart(2, "0")}`;
const nowMin = (d) => d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
const DOW = "일월화수목금토";
const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const dayDiff = (dateStr, now = new Date()) => {
  const a = new Date(ymd(now) + "T00:00"), b = new Date(dateStr + "T00:00");
  return Math.round((b - a) / 86400000);
};
const dLabel = (n) => (n === 0 ? "D-day" : n > 0 ? `D-${n}` : `D+${-n}`);
function normTime(v) {
  const d = String(v).replace(/[^0-9]/g, "");
  if (!d) return null;
  let h, m;
  if (d.length <= 2) { h = +d; m = 0; } else { h = +d.slice(0, d.length - 2); m = +d.slice(-2); }
  if (h > 23 || m > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
// 다음 수능 (11월 셋째 목요일) — 설정에서 바꿀 수 있어요
function defaultCsat(now = new Date()) {
  const third = (y) => { const d = new Date(y, 10, 1); const off = (4 - d.getDay() + 7) % 7; return new Date(y, 10, 1 + off + 14); };
  let t = third(now.getFullYear());
  if (t < new Date(ymd(now) + "T00:00")) t = third(now.getFullYear() + 1);
  return ymd(t);
}
if (!state.csat) state.csat = defaultCsat();

/* ═════════ 교시 (고등학생) ═════════ */
function periods(p = state.period) {
  const out = []; let t = toMin(p.p1);
  for (let i = 1; i <= Math.max(1, +p.count || 7); i++) {
    out.push({ n: i, start: t, end: t + (+p.len || 50) });
    t += (+p.len || 50);
    if (i === +p.lunchAfter) { out.lunch = { start: t, end: t + (+p.lunchLen || 60) }; t += (+p.lunchLen || 60); }
    else t += (+p.brk || 0);
  }
  return out;
}
// 그날 마지막 수업이 있는 교시까지 (시간표가 비어 있으면 전체 교시)
function dayPeriods(day) {
  const ps = periods(), row = state.table[day] || {};
  const filled = ps.filter((p) => (row[p.n] || "").trim());
  const last = filled.length ? Math.max(...filled.map((p) => p.n)) : ps.length;
  const list = ps.slice(0, last); list.lunch = ps.lunch;
  return list;
}

/* ═════════ 지금 상태 계산 ═════════ */
function uniNow(now) {
  const day = now.getDay(), cur = nowMin(now);
  const today = state.classes.filter((c) => c.days.includes(day)).map((c) => ({ ...c, s: toMin(c.start), e: toMin(c.end) })).sort((a, b) => a.s - b.s);
  if (!state.classes.length) return { label: "아직 시간표가 비어 있어요", big: `<button id="goTT">시간표 넣기</button>`, p: 0, name: "", sub: "", left: "", right: "", walk: false };
  if (!today.length) {
    const next = nextExamLike(now);
    return { label: "오늘은 수업 없는 날", big: next ? `${dLabel(next.d)}<small>${escapeHtml(next.name)}</small>` : "푹 쉬어요", p: 0, name: "", sub: "", left: "", right: "", walk: false };
  }
  const inClass = today.find((c) => cur >= c.s && cur < c.e);
  if (inClass) {
    return { label: `${inClass.name} 끝까지`, big: hm(inClass.e - cur), p: (cur - inClass.s) / (inClass.e - inClass.s) * 100,
      name: inClass.name, sub: inClass.room || "", left: inClass.start, right: inClass.end + " 수업 끝", walk: true, cls: inClass };
  }
  const next = today.find((c) => c.s > cur);
  if (next) {
    const prev = [...today].reverse().find((c) => c.e <= cur);
    const from = prev ? prev.e : Math.min(next.s, cur);
    const gap = prev ? "공강 · " : "";
    return { label: `${gap}${prev ? "다음 수업까지" : "첫 수업까지"}`, big: hm(next.s - cur), p: next.s > from ? (cur - from) / (next.s - from) * 100 : 0,
      name: next.name, sub: next.room || "", left: prev ? prev.end : "지금", right: next.start + " 시작", walk: true, next };
  }
  return { label: "오늘 수업 끝", big: "수고했어요!", p: 100, name: "", sub: `수업 ${today.length}개 완료`, left: today[0].start, right: today[today.length - 1].end, walk: false };
}
function highNow(now) {
  const day = now.getDay(), cur = nowMin(now);
  const csatD = dayDiff(state.csat, now);
  if (day === 0 || day === 6) return { label: "주말", big: csatD >= 0 ? `${dLabel(csatD)}<small>수능까지</small>` : "푹 쉬어요", p: 0, name: "", sub: "", left: "", right: "", walk: false };
  const ps = dayPeriods(day), row = state.table[day] || {};
  const first = ps[0].start, classEnd = ps[ps.length - 1].end;
  const y = state.yaja, yaja = y.on && y.days.includes(day) && toMin(y.end) > toMin(y.start);
  const yS = toMin(y.start), yE = toMin(y.end);
  const end = yaja ? Math.max(yE, classEnd) : classEnd;
  const subj = (p) => (row[p.n] || "").trim();
  const base = { left: hhmm(first) + " 1교시", right: yaja ? `${y.end} 야자 끝` : hhmm(end) + " 하교" };
  const goal = yaja ? "야자 끝까지" : "하교까지";
  if (cur < first) return { ...base, label: "1교시까지", big: hm(first - cur), p: 0, name: subj(ps[0]) || "1교시", sub: yaja ? `오늘 야자 ${y.start}~${y.end}` : "등교 준비", walk: false };
  if (cur >= end) return { ...base, label: "하교!", big: "오늘도 수고했어", p: 100, name: "", sub: csatD >= 0 ? `수능 ${dLabel(csatD)}` : "", walk: false };
  const p = (cur - first) / (end - first) * 100;
  if (yaja && cur >= classEnd) {
    if (cur < yS) return { ...base, label: "야자 시작까지", big: hm(yS - cur), p, name: "저녁시간", sub: `야자 ${y.start}~${y.end}`, walk: true };
    return { ...base, label: goal, big: hm(end - cur), p, name: "야자 중", sub: `${y.start}~${y.end}`, walk: true };
  }
  const now_p = ps.find((x) => cur >= x.start && cur < x.end);
  let name, sub, label = goal, big = hm(end - cur);
  if (now_p) { label = `${now_p.n}교시 끝까지`; big = hm(now_p.end - cur); name = `지금 ${now_p.n}교시`; sub = subj(now_p) || ""; const nx = ps.find((x) => x.n === now_p.n + 1); if (nx) sub += (sub ? " · " : "") + (subj(nx) && subj(nx) === subj(now_p) ? "다음도 같은 과목" : `다음 ${subj(nx) || nx.n + "교시"}`); }
  else if (ps.lunch && cur >= ps.lunch.start && cur < ps.lunch.end) { name = "점심시간"; const nx = ps.find((x) => x.start >= ps.lunch.end); sub = nx ? `다음 ${subj(nx) || nx.n + "교시"}` : "";
    if (nx) { label = `${nx.n}교시까지`; big = hm(nx.start - cur); } }
  else { const nx = ps.find((x) => x.start > cur); name = "쉬는 시간"; sub = nx ? `다음 ${nx.n}교시 ${subj(nx)}` : "";
    if (nx) { label = `${nx.n}교시까지`; big = hm(nx.start - cur); } }
  return { ...base, label, big, p, name, sub, walk: true };
}
function nextExamLike(now) {
  const list = (state.mode === "high" ? state.mocks : state.exams).filter((x) => !x.done).map((x) => ({ name: x.name, d: dayDiff(x.date, now) })).filter((x) => x.d >= 0);
  return list.sort((a, b) => a.d - b.d)[0];
}

/* ═════════ 순공시간 ═════════ */
function studySec(now = new Date()) {
  let s = state.study[ymd(now)] || 0;
  if (state.studyRun) s += Math.max(0, (now - Math.max(state.studyRun, new Date(ymd(now) + "T00:00").getTime())) / 1000);
  return s;
}
function stopStudy() {
  if (!state.studyRun) return;
  // 자정을 넘겼으면 날짜별로 나눠서 저장
  let t = state.studyRun; const end = Date.now();
  while (t < end) {
    const d = new Date(t), next = new Date(ymd(d) + "T00:00"); next.setDate(next.getDate() + 1);
    const to = Math.min(end, next.getTime());
    state.study[ymd(d)] = (state.study[ymd(d)] || 0) + (to - t) / 1000; t = to;
  }
  state.studyRun = null;
}
const hmsText = (sec) => { const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60); return `${h}<small>시간</small>${String(m).padStart(2, "0")}<small>분</small>`; };

/* ═════════ 메인 카드 (1초마다) ═════════ */
function hm(min) {
  min = Math.max(0, min);
  const h = Math.floor(min / 60), m = Math.floor(min % 60);
  return `${h}<small>시간</small>${String(m).padStart(2, "0")}<small>분</small>`;
}
function tick() {
  if (!state.mode) return;
  const now = new Date(), r = state.mode === "uni" ? uniNow(now) : highNow(now);
  $("#phase").textContent = r.label;
  $("#remain").innerHTML = r.big;
  $("#nowName").textContent = r.name; $("#nowSub").textContent = r.sub;
  $("#tLeft").textContent = r.left; $("#tRight").textContent = r.right;
  const p = Math.max(0, Math.min(100, r.p));
  $("#trackFill").style.width = p + "%";
  $("#walker").dataset.p = p;
  $("#walker").style.left = `clamp(26px, ${p}%, calc(100% - 26px))`;
  $("#walker").classList.toggle("step", state.motion !== "off" && (!!r.walk || !!state.studyRun));

  // 아래 줄: 순공시간 + 가까운 시험(수능) D-day
  const rb = $("#runBtn");
  {
    const st = studySec(now);
    $("#earnCap").textContent = "오늘 순공시간" + (state.studyRun ? " · 공부 중" : "");
    $("#earned").innerHTML = hmsText(st);
    rb.textContent = state.studyRun ? "공부 멈춤" : "공부 시작"; rb.classList.toggle("run", !!state.studyRun);
    const ex = state.mode === "high" ? (dayDiff(state.csat, now) >= 0 ? { name: "수능", d: dayDiff(state.csat, now) } : null) : nextExamLike(now);
    $("#earnSide").textContent = ex ? `${ex.name} ${dLabel(ex.d)}` : "";
  }
  checkAlerts(now);
  placeBubble();
}
// 카드의 "시간표 넣기"를 누르면 시간표 탭으로
$("#remain").addEventListener("click", (e) => { if (e.target.id === "goTT") { if (document.body.classList.contains("folded")) $("#btnFold").click(); setTab("tt"); $("#cName")?.focus(); } });
$("#runBtn").onclick = () => {
  const now = new Date(), key = ymd(now);
  if (state.studyRun) { stopStudy(); const s = studySec(now); say(`오늘 순공 ${Math.floor(s / 3600)}시간 ${Math.floor(s % 3600 / 60)}분!`, 5); }
  else { state.studyRun = Date.now(); say("집중 시작! 화이팅", 4); }
  save(); tick();
};
setInterval(tick, 1000);

/* ═════════ 수업 시작 알림 ═════════ */
function checkAlerts(now) {
  const lead = Number(state.alertMin) || 0; if (!lead) return;
  const key = ymd(now), cur = nowMin(now), day = now.getDay();
  let list = [];
  if (state.mode === "uni") list = state.classes.filter((c) => c.days.includes(day)).map((c) => ({ min: toMin(c.start), title: c.name + (c.room ? ` · ${c.room}` : "") }));
  else if (day > 0 && day < 6) { const row = state.table[day] || {}; list = dayPeriods(day).filter((p) => (row[p.n] || "").trim()).map((p) => ({ min: p.start, title: `${p.n}교시 ${row[p.n]}` }));
    if (state.yaja.on && state.yaja.days.includes(day)) list.push({ min: toMin(state.yaja.start), title: "야자 시작" }); }
  list.forEach((ev) => {
    const id = `${key} ${ev.min} ${ev.title}`;
    if (state.alerted[id] || !(cur >= ev.min - lead && cur < ev.min)) return;
    state.alerted[id] = 1; save();
    const left = Math.ceil(ev.min - cur);
    say(`${left}분 뒤 ${ev.title}`, 60);
    try { new Notification("학교메이트", { body: `${left}분 뒤 ${ev.title}` }); } catch {}
  });
  const old = ymd(new Date(now.getTime() - 7 * 86400000));
  for (const k of Object.keys(state.alerted)) if (k.slice(0, 10) < old) delete state.alerted[k];
}

/* ═════════ 탭 ═════════ */
const TABSETS = {
  uni: [["tt", "시간표"], ["hw", "과제"], ["exam", "시험"], ["gpa", "학점"]],
  high: [["tt", "시간표"], ["plan", "오늘 계획"], ["exam", "모의고사"], ["meal", "급식"]],
};
const ALL_PANELS = ["hw", "tt", "exam", "gpa", "plan", "meal"];
function buildTabs() {
  const nav = $("#tabs"); nav.innerHTML = "";
  (TABSETS[state.mode] || []).forEach(([id, name]) => {
    const b = document.createElement("button"); b.dataset.tab = id; b.textContent = name; b.onclick = () => setTab(id); nav.appendChild(b);
  });
}
function setTab(tab) {
  const set = (TABSETS[state.mode] || []).map((x) => x[0]);
  if (!set.includes(tab)) tab = set[0];
  state.tab = tab; save();
  document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  ALL_PANELS.forEach((t) => ($("#p-" + t).hidden = t !== tab));
  ({ hw: renderHw, tt: renderTT, exam: renderExams, gpa: renderGpa, plan: renderPlans, meal: renderMeal })[tab]?.();
}

/* ═════════ D-day 목록 (과제 · 시험 · 모의고사) ═════════ */
/* 목록 고치기: 항목을 누르면 위 입력칸에 불러와서 '저장'으로 고쳐요 */
const EDIT = {};   // key -> { arr, i }
function setEditing(key, form, arr, i) {
  EDIT[key] = i >= 0 ? { arr, i } : null;
  const btn = form.querySelector("button:not(.cx)");
  btn.textContent = i >= 0 ? "저장" : "추가";
  let cx = form.querySelector(".cx");
  if (i >= 0 && !cx) {
    cx = document.createElement("button"); cx.type = "button"; cx.className = "cx"; cx.textContent = "취소";
    cx.onclick = () => { setEditing(key, form, arr, -1); form.reset(); form.dispatchEvent(new Event("editend")); };
    form.appendChild(cx);
  } else if (i < 0 && cx) cx.remove();
  form.classList.toggle("editing", i >= 0);
}
function editingIdx(key, arr) { const e = EDIT[key]; return e && e.arr === arr ? e.i : -1; }
function dlist(ul, arr, rerender, extra, edit) {
  ul.innerHTML = "";
  const items = arr.map((x, i) => ({ x, i, d: dayDiff(x.date) })).sort((a, b) => (a.x.done - b.x.done) || (a.d - b.d));
  if (!items.length) { ul.innerHTML = `<li class="empty cap">아직 없어요. 위에 이름과 날짜를 넣어 추가해요</li>`; return; }
  items.forEach(({ x, i, d }) => {
    const li = document.createElement("li"); li.className = x.done ? "done" : "";
    li.innerHTML = `<button class="bx"></button><span class="nm"></span><span class="ex cap"></span><span class="pill ${d <= 3 && d >= 0 && !x.done ? "hot" : ""}">${x.done ? "완료" : dLabel(d)}</span><button class="del">삭제</button>`;
    li.querySelector(".nm").textContent = x.name;
    li.querySelector(".ex").textContent = extra ? extra(x) : "";
    li.querySelector(".bx").onclick = () => { x.done = !x.done; save(); rerender(); tick(); };
    li.querySelector(".del").onclick = () => { if (editingIdx(edit?.key, arr) === i) edit.cancel(); arr.splice(i, 1); save(); rerender(); tick(); };
    if (edit) {
      if (editingIdx(edit.key, arr) === i) li.classList.add("sel");
      li.querySelector(".nm").onclick = li.querySelector(".ex").onclick = () => edit.start(i);
      li.querySelector(".nm").title = "눌러서 고치기";
    }
    ul.appendChild(li);
  });
}
// key: 고치기 구분용, getArr: 지금 쓰는 목록 (시험은 대학생/고등학생에 따라 달라요)
function addForm(key, form, nameEl, dateEl, getArr, rerender, goalEl) {
  const cancel = () => { setEditing(key, form, getArr(), -1); nameEl.value = ""; if (goalEl) goalEl.value = ""; rerender(); };
  form.addEventListener("editend", () => rerender());
  form.onsubmit = (e) => {
    e.preventDefault();
    const arr = getArr(), name = nameEl.value.trim(), date = dateEl.value;
    if (!name || !date) { say("이름과 날짜를 넣어주세요", 3); return; }
    const goal = goalEl ? goalEl.value.trim() : "";
    const ei = editingIdx(key, arr);
    if (ei >= 0) {
      const it = arr[ei]; it.name = name; it.date = date; if (goalEl) { if (goal) it.goal = goal; else delete it.goal; }
      setEditing(key, form, arr, -1); say(`${name} 고쳤어요`, 3);
    } else { const item = { name, date, done: false }; if (goal) item.goal = goal; arr.push(item); }
    save(); nameEl.value = ""; if (goalEl) goalEl.value = ""; rerender(); tick();
  };
  return {
    key, cancel,
    start(i) {
      const arr = getArr();
      if (editingIdx(key, arr) === i) return cancel();
      const it = arr[i]; nameEl.value = it.name; dateEl.value = it.date; if (goalEl) goalEl.value = it.goal || "";
      setEditing(key, form, arr, i); rerender(); nameEl.focus();
    },
  };
}
const hwEdit = addForm("hw", $("#hwForm"), $("#hwName"), $("#hwDate"), () => state.hw, () => renderHw());
const renderHw = () => dlist($("#hwList"), state.hw, renderHw, (x) => x.date.slice(5).replace("-", "/"), hwEdit);
const exArr = () => (state.mode === "high" ? state.mocks : state.exams);
const exEdit = addForm("exam", $("#exForm"), $("#exName"), $("#exDate"), exArr, () => renderExams(), $("#exGoal"));
function renderExams() {
  const arr = exArr();
  if (EDIT.exam && EDIT.exam.arr !== arr) setEditing("exam", $("#exForm"), arr, -1);   // 학생 종류를 바꾸면 고치기 취소
  $("#exName").placeholder = state.mode === "high" ? "모의고사 이름" : "시험 이름";
  $("#exGoal").placeholder = state.mode === "high" ? "목표 등급" : "목표";
  dlist($("#exList"), arr, renderExams, (x) => (x.goal ? `목표 ${x.goal} · ` : "") + x.date.slice(5).replace("-", "/"), exEdit);
}

/* ═════════ 시간표 ═════════ */
let ttDays = [1], ttEditIdx = -1;
function renderTT() { state.mode === "high" ? renderHighTT() : renderUniTT(); }
function renderUniTT() {
  const days = state.classes.some((c) => c.days.includes(6)) ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5];
  const all = state.classes.flatMap((c) => [toMin(c.start), toMin(c.end)]);
  const lo = Math.min(9 * 60, ...all), hi = Math.max(21 * 60, ...all);   // 기본 09:00~21:00
  const H = 264, k = H / (hi - lo);
  let html = `<div class="ttU" style="grid-template-columns:22px repeat(${days.length},1fr)"><div></div>${days.map((d) => `<div class="cap tth">${DOW[d]}</div>`).join("")}`;
  html += `<div class="ttHours" style="height:${H}px">`;
  for (let h = Math.ceil(lo / 60); h * 60 <= hi; h += 2) html += `<span style="top:${(h * 60 - lo) * k}px">${h}</span>`;
  html += `</div>`;
  const today = new Date().getDay();
  days.forEach((d) => {
    html += `<div class="ttCol${d === today ? " today" : ""}" style="height:${H}px">`;
    state.classes.forEach((c, i) => {
      if (!c.days.includes(d)) return;
      const t = (toMin(c.start) - lo) * k, h = Math.max(14, (toMin(c.end) - toMin(c.start)) * k);
      html += `<div class="blk" data-i="${i}" style="top:${t}px;height:${h}px" title="${escapeHtml(c.name)} ${c.start}~${c.end} ${escapeHtml(c.room || "")}">${escapeHtml(c.name)}</div>`;
    });
    html += `</div>`;
  });
  $("#ttGrid").innerHTML = html + `</div>`;
  $("#ttGrid").querySelectorAll(".blk").forEach((b) => {
    if (+b.dataset.i === ttEditIdx) b.classList.add("sel");
    b.onclick = () => { ttEditIdx = +b.dataset.i === ttEditIdx ? -1 : +b.dataset.i; renderUniTT(); if (ttEditIdx >= 0) $("#cName").focus(); };
  });
  const ed = ttEditIdx >= 0 ? state.classes[ttEditIdx] : null;
  if (ed) ttDays = ed.days.slice();
  $("#ttEdit").innerHTML = `
    <form id="clsForm" class="clsForm">
      <div class="row"><input id="cName" placeholder="과목" autocomplete="off"><input id="cRoom" placeholder="강의실" autocomplete="off" class="short"></div>
      <div class="row"><span class="days" id="cDays"></span></div>
      <div class="row"><input id="cStart" placeholder="시작 0900" inputmode="numeric" maxlength="5"><input id="cEnd" placeholder="끝 1015" inputmode="numeric" maxlength="5"><button>${ed ? "저장" : "추가"}</button></div>
      ${ed ? `<div class="row editBtns"><button type="button" id="cDel" class="ghost">삭제</button><button type="button" id="cCancel" class="ghost">취소</button></div>`
           : `<div class="cap">수업 칸을 누르면 고치거나 지울 수 있어요</div>`}
    </form>`;
  if (ed) { $("#cName").value = ed.name; $("#cRoom").value = ed.room || ""; $("#cStart").value = ed.start; $("#cEnd").value = ed.end; }
  const box = $("#cDays");
  [1, 2, 3, 4, 5, 6].forEach((d) => {
    const b = document.createElement("button"); b.type = "button"; b.textContent = DOW[d]; b.className = ttDays.includes(d) ? "on" : "";
    b.onclick = () => { ttDays = ttDays.includes(d) ? ttDays.filter((x) => x !== d) : [...ttDays, d]; b.classList.toggle("on"); };
    box.appendChild(b);
  });
  $("#clsForm").onsubmit = (e) => {
    e.preventDefault();
    const name = $("#cName").value.trim(), s = normTime($("#cStart").value), en = normTime($("#cEnd").value);
    if (!name || !s || !en || !ttDays.length || toMin(en) <= toMin(s)) { say("과목, 요일, 시작·끝 시간을 확인해 주세요", 4); return; }
    const item = { name, room: $("#cRoom").value.trim(), days: ttDays.slice().sort(), start: s, end: en };
    if (ed) { Object.assign(ed, item); ttEditIdx = -1; ttDays = [1]; say(`${name} 고쳤어요`, 3); }
    else { state.classes.push({ id: Date.now().toString(36), ...item }); say(`${name} 추가했어요`, 3); }
    save(); renderUniTT(); tick();
  };
  if (ed) {
    $("#cCancel").onclick = () => { ttEditIdx = -1; ttDays = [1]; renderUniTT(); };
    $("#cDel").onclick = (e) => {
      if (!confirmDel(e.target, `${ed.name} 지울까요?`)) return;
      state.classes.splice(ttEditIdx, 1); ttEditIdx = -1; ttDays = [1]; save(); renderUniTT(); tick(); say(`${ed.name} 지웠어요`, 3);
    };
  }
}
// 두 번 눌러야 지워지게 (실수 방지)
function confirmDel(el, msg) {
  if (el.dataset.arm) return true;
  el.dataset.arm = 1; el.classList.add("arm"); say(msg + " 한 번 더 누르면 지워져요", 3);
  setTimeout(() => { delete el.dataset.arm; el.classList.remove("arm"); }, 2500);
  return false;
}
function renderHighTT() {
  const ps = periods(), today = new Date().getDay();
  let html = `<table class="ttH"><tr><th></th>${[1, 2, 3, 4, 5].map((d) => `<th class="${d === today ? "today" : ""}">${DOW[d]}</th>`).join("")}</tr>`;
  ps.forEach((p) => {
    html += `<tr><th><span>${p.n}</span><small>${hhmm(p.start)}</small></th>`;
    [1, 2, 3, 4, 5].forEach((d) => { html += `<td class="${d === today ? "today" : ""}"><input data-d="${d}" data-n="${p.n}" value="${escapeHtml((state.table[d] || {})[p.n] || "")}" maxlength="6"></td>`; });
    html += `</tr>`;
    if (p.n === +state.period.lunchAfter) html += `<tr class="lunch"><th></th><td colspan="5" class="cap">점심 ${hhmm(ps.lunch.start)}~${hhmm(ps.lunch.end)}</td></tr>`;
  });
  if (state.yaja.on) html += `<tr class="lunch"><th></th><td colspan="5" class="cap">야자 ${state.yaja.start}~${state.yaja.end} · ${state.yaja.days.map((d) => DOW[d]).join("")}</td></tr>`;
  $("#ttGrid").innerHTML = html + `</table>`;
  $("#ttEdit").innerHTML = `<div class="cap">칸을 눌러 과목을 적어요 · 교시 시간과 야자는 설정에서 바꿔요</div>`;
  $("#ttGrid").querySelectorAll("input").forEach((inp) => (inp.oninput = () => {
    const d = inp.dataset.d, n = inp.dataset.n; state.table[d] = state.table[d] || {};
    if (inp.value.trim()) state.table[d][n] = inp.value.trim(); else delete state.table[d][n];
    save(); tick();
  }));
}

/* ═════════ 학점 (4.5 만점) ═════════ */
const GRADES = [["A+", 4.5], ["A0", 4.0], ["B+", 3.5], ["B0", 3.0], ["C+", 2.5], ["C0", 2.0], ["D+", 1.5], ["D0", 1.0], ["F", 0], ["P", null]];
$("#gpaGrade").innerHTML = GRADES.map(([g]) => `<option>${g}</option>`).join("");
function renderGpa() {
  let pts = 0, cr = 0, all = 0;
  const ul = $("#gpaList"); ul.innerHTML = "";
  state.gpa.forEach((g, i) => {
    const v = (GRADES.find((x) => x[0] === g.grade) || [, null])[1];
    all += +g.credit; if (v !== null) { pts += v * g.credit; cr += +g.credit; }
    const li = document.createElement("li");
    li.innerHTML = `<span class="nm"></span><span class="cap">${g.credit}학점</span><span class="pill">${g.grade}</span><button class="del">삭제</button>`;
    li.querySelector(".nm").textContent = g.name;
    li.querySelector(".del").onclick = () => { if (editingIdx("gpa", state.gpa) === i) gpaCancel(); state.gpa.splice(i, 1); save(); renderGpa(); };
    if (editingIdx("gpa", state.gpa) === i) li.classList.add("sel");
    li.querySelector(".nm").title = "눌러서 고치기";
    li.querySelector(".nm").onclick = () => {
      if (editingIdx("gpa", state.gpa) === i) return gpaCancel();
      $("#gpaName").value = g.name; $("#gpaCredit").value = String(g.credit); $("#gpaGrade").value = g.grade;
      setEditing("gpa", $("#gpaForm"), state.gpa, i); renderGpa(); $("#gpaName").focus();
    };
    ul.appendChild(li);
  });
  if (!state.gpa.length) ul.innerHTML = `<li class="empty cap">과목, 학점, 성적을 넣으면 평균 학점을 계산해요</li>`;
  const avg = cr ? pts / cr : null;
  $("#gpaAvg").innerHTML = avg === null ? "-" : `${avg.toFixed(2)}<small> / 4.5 · ${all}학점</small>`;
  const goal = parseFloat(state.gpaGoal);
  $("#gpaGoal").value = state.gpaGoal || "";
  $("#gpaGoalMsg").textContent = !goal || avg === null ? "" : avg >= goal ? "목표 달성!" : `${(goal - avg).toFixed(2)} 남음`;
}
$("#gpaGoal").oninput = (e) => { state.gpaGoal = e.target.value.replace(/[^0-9.]/g, ""); save(); renderGpa(); };
function gpaCancel() { setEditing("gpa", $("#gpaForm"), state.gpa, -1); $("#gpaName").value = ""; renderGpa(); }
$("#gpaForm").addEventListener("editend", () => renderGpa());
$("#gpaForm").onsubmit = (e) => {
  e.preventDefault();
  const name = $("#gpaName").value.trim(); if (!name) { say("과목 이름을 넣어주세요", 3); return; }
  const item = { name, credit: +$("#gpaCredit").value, grade: $("#gpaGrade").value };
  const ei = editingIdx("gpa", state.gpa);
  if (ei >= 0) { Object.assign(state.gpa[ei], item); setEditing("gpa", $("#gpaForm"), state.gpa, -1); say(`${name} 고쳤어요`, 3); }
  else state.gpa.push(item);
  save(); $("#gpaName").value = ""; renderGpa();
};

/* ═════════ 오늘 계획 (고등학생) ═════════ */
function todayPlans() { const k = ymd(new Date()); return (state.plans[k] = state.plans[k] || []); }
function renderPlans() {
  const list = todayPlans(), ul = $("#planList"); ul.innerHTML = "";
  list.forEach((t, i) => {
    const li = document.createElement("li"); li.className = t.done ? "done" : "";
    li.innerHTML = `<button class="bx"></button><span></span><button class="del">삭제</button>`;
    li.querySelector("span").textContent = t.text;
    li.querySelector(".bx").onclick = () => { t.done = !t.done; save(); renderPlans(); if (list.every((x) => x.done)) say("오늘 계획 끝! 최고야", 6); };
    li.querySelector(".del").onclick = () => { list.splice(i, 1); save(); renderPlans(); };
    ul.appendChild(li);
  });
  const done = list.filter((t) => t.done).length;
  $("#planCount").textContent = list.length ? (done === list.length ? "오늘 계획 끝!" : `${done} / ${list.length}`) : "";
  // 일주일 지난 계획은 정리
  const old = ymd(new Date(Date.now() - 14 * 86400000));
  for (const k of Object.keys(state.plans)) if (k < old) delete state.plans[k];
}
$("#planForm").onsubmit = (e) => {
  e.preventDefault(); const v = $("#planInput").value.trim(); if (!v) return;
  todayPlans().push({ text: v, done: false }); save(); $("#planInput").value = ""; renderPlans();
};

/* ═════════ 급식 (나이스 공공데이터) ═════════ */
const NEIS = "https://open.neis.go.kr/hub/";
let mealDay = new Date();
async function neis(path, params) {
  const q = new URLSearchParams(Object.assign({ Type: "json", pIndex: 1, pSize: 20 }, params));
  const r = await fetch(NEIS + path + "?" + q); const j = await r.json();
  const key = Object.keys(j).find((k) => Array.isArray(j[k]));
  return key ? (j[key][1]?.row || []) : [];
}
function renderMeal() {
  $("#mealDate").textContent = `${mealDay.getMonth() + 1}월 ${mealDay.getDate()}일 (${DOW[mealDay.getDay()]})`;
  const body = $("#mealBody");
  if (!state.school) {
    $("#mealSchool").textContent = "";
    body.innerHTML = `<form id="schForm" class="addrow"><input id="schName" placeholder="우리 학교 이름 (예: 서울고)" autocomplete="off"><button>검색</button></form><ul class="dlist" id="schList"></ul>`;
    $("#schForm").onsubmit = async (e) => {
      e.preventDefault(); const n = $("#schName").value.trim(); if (!n) return;
      $("#schList").innerHTML = `<li class="empty cap">찾는 중…</li>`;
      try {
        const kind = state.mode === "high" ? "고등학교" : "";
        const rows = (await neis("schoolInfo", { SCHUL_NM: n, pSize: 100 }))
          .sort((a, b) => (b.SCHUL_KND_SC_NM === kind) - (a.SCHUL_KND_SC_NM === kind));   // 고등학생이면 고등학교 먼저
        $("#schList").innerHTML = rows.length ? "" : `<li class="empty cap">못 찾았어요. 이름을 다시 확인해 주세요</li>`;
        rows.slice(0, 8).forEach((s) => {
          const li = document.createElement("li"); li.className = "pickable";
          li.innerHTML = `<span class="nm"></span><span class="cap"></span>`;
          li.querySelector(".nm").textContent = s.SCHUL_NM; li.querySelector(".cap").textContent = s.ORG_RDNMA ? s.ORG_RDNMA.split(" ").slice(0, 2).join(" ") : s.LCTN_SC_NM;
          li.onclick = () => { state.school = { office: s.ATPT_OFCDC_SC_CODE, code: s.SD_SCHUL_CODE, name: s.SCHUL_NM }; save(); renderMeal(); };
          $("#schList").appendChild(li);
        });
      } catch { $("#schList").innerHTML = `<li class="empty cap">인터넷 연결을 확인해 주세요</li>`; }
    };
    return;
  }
  $("#mealSchool").innerHTML = `${escapeHtml(state.school.name)} <button id="schReset" class="cap">변경</button>`;
  $("#schReset").onclick = () => { state.school = null; save(); renderMeal(); };
  body.innerHTML = `<div class="empty cap">불러오는 중…</div>`;
  const want = ymd(mealDay);
  neis("mealServiceDietInfo", { ATPT_OFCDC_SC_CODE: state.school.office, SD_SCHUL_CODE: state.school.code, MLSV_YMD: want.replace(/-/g, "") })
    .then((rows) => {
      if (ymd(mealDay) !== want) return;
      if (!rows.length) { body.innerHTML = `<div class="empty cap">이날은 급식 정보가 없어요</div>`; return; }
      body.innerHTML = rows.map((r) => {
        const dishes = String(r.DDISH_NM || "").split(/<br\s*\/?>/i).map((d) => d.replace(/\([\d.\s]+\)/g, "").replace(/[\d.]+$/, "").trim()).filter(Boolean);
        return `<div class="meal"><div class="sh">${escapeHtml(r.MMEAL_SC_NM || "급식")}</div>${dishes.map((d) => `<div>${escapeHtml(d)}</div>`).join("")}<div class="cap">${escapeHtml(r.CAL_INFO || "")}</div></div>`;
      }).join("");
    })
    .catch(() => { body.innerHTML = `<div class="empty cap">인터넷 연결을 확인해 주세요</div>`; });
}
$("#mealPrev").onclick = () => { mealDay.setDate(mealDay.getDate() - 1); renderMeal(); };
$("#mealNext").onclick = () => { mealDay.setDate(mealDay.getDate() + 1); renderMeal(); };

/* ═════════ 학생 고르기 · 설정 ═════════ */
function setMode(m) {
  state.mode = m; state.tab = ""; save();
  document.body.dataset.mode = m;
  buildTabs(); setTab(""); tick();
}
document.querySelectorAll(".pickBtn").forEach((b) => (b.onclick = () => { $("#pick").hidden = true; setMode(b.dataset.mode); setTimeout(() => $("#btnHelp").click(), 300); }));

let draftMode, draftAlert, draftYaja, draftMotion;
function pills(box, opts, cur, onPick) {
  box.innerHTML = "";
  opts.forEach(([v, label]) => {
    const b = document.createElement("button");
    b.textContent = label; b.className = v === cur ? "on" : "";
    b.onclick = () => { onPick(v); pills(box, opts, v, onPick); };
    box.appendChild(b);
  });
}
function readPeriod() {
  return { p1: normTime($("#sP1").value) || "08:40", len: +$("#sLen").value || 50, brk: +$("#sBrk").value || 0,
    lunchAfter: +$("#sLunchAfter").value || 4, lunchLen: +$("#sLunchLen").value || 60, count: Math.min(9, Math.max(4, +$("#sCount").value || 7)) };
}
function periodPreview() {
  const ps = periods(readPeriod());
  // 교시마다 한 줄씩, 점심은 그 자리에 끼워서
  const rows = [];
  ps.forEach((p) => {
    rows.push(`<span class="pn">${p.n}교시</span><span>${hhmm(p.start)} ~ ${hhmm(p.end)}</span>`);
    if (ps.lunch && p.n === +readPeriod().lunchAfter) rows.push(`<span class="pn lunch">점심</span><span class="lunch">${hhmm(ps.lunch.start)} ~ ${hhmm(ps.lunch.end)}</span>`);
  });
  $("#periodPreview").innerHTML = `<div class="pgrid">${rows.join("")}</div>`;
}
function renderYaja() {
  pills($("#sYaja"), [[true, "해요"], [false, "안 해요"]], draftYaja.on, (v) => { draftYaja.on = v; renderYaja(); });
  $("#yajaMore").hidden = !draftYaja.on;
  const box = $("#sYDays"); box.innerHTML = "";
  [1, 2, 3, 4, 5].forEach((d) => {
    const b = document.createElement("button"); b.textContent = DOW[d]; b.className = draftYaja.days.includes(d) ? "on" : "";
    b.onclick = () => { draftYaja.days = draftYaja.days.includes(d) ? draftYaja.days.filter((x) => x !== d) : [...draftYaja.days, d].sort(); b.classList.toggle("on"); };
    box.appendChild(b);
  });
}
function showModeSettings() { $("#setHigh").hidden = draftMode !== "high"; }
function openSettings() {
  draftMode = state.mode; draftAlert = Number(state.alertMin);
  pills($("#sMode"), [["uni", "대학생"], ["high", "고등학생"]], draftMode, (v) => { draftMode = v; showModeSettings(); });
  pills($("#sAlert"), [[0, "끔"], [5, "5분 전"], [10, "10분 전"]], draftAlert, (v) => (draftAlert = v));
  draftMotion = state.motion || "calm";
  pills($("#sMotion"), [["calm", "천천히"], ["off", "멈춤"]], draftMotion, (v) => (draftMotion = v));
  const p = state.period;
  $("#sP1").value = p.p1; $("#sLen").value = p.len; $("#sBrk").value = p.brk; $("#sLunchAfter").value = p.lunchAfter; $("#sLunchLen").value = p.lunchLen; $("#sCount").value = p.count;
  $("#sCsat").value = state.csat;
  draftYaja = structuredClone(state.yaja);
  $("#sYS").value = draftYaja.start; $("#sYE").value = draftYaja.end;
  renderYaja();
  periodPreview(); showModeSettings();
  renderChars(); $("#charMsg").textContent = ""; closeSheets("settings"); $("#btnHelp").classList.remove("on");
  $("#settings").hidden = false;
}
["#sP1", "#sLen", "#sBrk", "#sLunchAfter", "#sLunchLen", "#sCount"].forEach((id) => ($(id).oninput = periodPreview));
function commaInput(el) {
  el.addEventListener("input", () => {
    const before = el.value, pos = el.selectionStart ?? before.length;
    const digitsLeft = before.slice(0, pos).replace(/[^0-9]/g, "").length;
    const n = before.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, "");
    el.value = n ? Number(n).toLocaleString("ko-KR") : "";
    let i = 0, seen = 0;
    while (i < el.value.length && seen < digitsLeft) { if (/\d/.test(el.value[i])) seen++; i++; }
    try { el.setSelectionRange(i, i); } catch {}
  });
}
$("#btnSettings").onclick = () => ($("#settings").hidden ? openSettings() : ($("#settings").hidden = true));
$("#sCancel").onclick = () => ($("#settings").hidden = true);
$("#sSave").onclick = () => {
  state.period = readPeriod(); state.alertMin = draftAlert; state.motion = draftMotion || "calm"; walkerFrame = 0; drawWalker();
  draftYaja.start = normTime($("#sYS").value) || draftYaja.start; draftYaja.end = normTime($("#sYE").value) || draftYaja.end; state.yaja = draftYaja;
  if ($("#sCsat").value) state.csat = $("#sCsat").value;
  const changed = draftMode !== state.mode;
  save(); $("#settings").hidden = true;
  if (changed) setMode(draftMode); else { setTab(state.tab); tick(); }
  if (state.alertMin && "Notification" in window && Notification.permission === "default") Notification.requestPermission();
};

/* ═════════ 색 적용 ═════════ */
function colors() {
  let t = Object.assign({}, THEMES[state.theme] || THEMES.mono);
  if (state.dark) t = Object.assign(t, DARK, { acc: state.theme === "mono" ? "#e8e8e8" : `color-mix(in srgb, ${t.acc} 55%, #ffffff)` });
  const c = state.custom;
  if (c.acc) t.acc = c.acc;
  if (c.bg) t.bg = c.bg;
  if (c.ink) t.ink = c.ink;
  if (c.card) { t.g1 = c.card; t.g2 = `color-mix(in srgb, ${c.card} 55%, ${t.bg})`; }
  // 포인트 색 버튼 위 글씨: 글자색을 직접 바꾸면 그 색을 따라가요 (포인트 색과 너무 비슷하면 배경색으로)
  t.onacc = c.ink && contrast(c.ink, t.acc) >= 2.2 ? c.ink : t.bg;
  return t;
}
function lum(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex).trim()); if (!m) return null;
  return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
}
function contrast(a, b) { const x = lum(a), y = lum(b); if (x == null || y == null) return 21; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
function applyTheme() {
  const t = colors(), r = document.documentElement.style;
  ["bg", "g1", "g2", "acc", "ink", "sub", "line", "line2", "onacc"].forEach((k) => r.setProperty("--" + k, t[k]));
  r.colorScheme = state.dark ? "dark" : "light";
  $("#btnDark").classList.toggle("on", !!state.dark);
  $("#darkSwitch").classList.toggle("on", !!state.dark);
  drawWalker(); if (!$("#settings").hidden) renderChars();
}

/* ═════════ 걷는 캐릭터 (기본 5종 + 내가 넣은 그림 + 사용자가 올린 그림) ═════════ */
const EYES = (ink) => `<circle cx="25" cy="36" r="1.3" fill="${ink}" stroke="none"/><circle cx="35" cy="36" r="1.3" fill="${ink}" stroke="none"/><path d="M28.5 40.5 q1.5 1.2 3 0"/>`;
const BODY = (fill) => `<path d="M14 40 C14 26 21 19 30 19 C39 19 46 26 46 40 C46 48 39 52 30 52 C21 52 14 48 14 40 Z" fill="${fill}"/>`;
const LINE = (inner, ink) => `<svg viewBox="0 0 60 60" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
// 캐릭터 그림이 하나도 없을 때만 보이는 작은 점 (목록에는 안 나와요)
const FALLBACK = (ink, fill) => `<svg viewBox="0 0 60 60"><circle cx="30" cy="44" r="7" fill="${ink}"/></svg>`;
let packChars = [];   // characters.js 에 적은 그림 (이미지가 실제로 있는 것만)
let userChars = [];   // 사용자가 올린 그림 (IndexedDB)
function loadPackChars() {
  const list = Array.isArray(window.MY_CHARACTERS) ? window.MY_CHARACTERS : [];
  return Promise.all(list.map((c, n) => new Promise((res) => {
    const frames = (c.frames || []).slice(0, 2).map((f) => "characters/" + f);
    if (!frames.length) return res(null);
    const img = new Image();
    img.onload = () => res({ id: "pack:" + n, name: c.name || "캐릭터 " + (n + 1), frames });
    img.onerror = () => res(null);
    img.src = frames[0];
  }))).then((r) => (packChars = r.filter(Boolean)));
}
function allChars() {
  return [
    ...packChars,
    ...userChars.map((u) => ({ id: "user:" + u.id, name: u.name, frames: u.urls, user: true })),
  ];
}
function currentChar() { const all = allChars(); return all.find((c) => c.id === state.character) || all[0] || { id: "none", name: "", fallback: true }; }
let walkerFrame = 0;
function charHTML(c, frame = 0) {
  if (c.fallback) { const t = colors(); return FALLBACK(t.ink, t.bg); }
  const src = c.frames[frame % c.frames.length];
  return `<img src="${src}" alt="">`;
}
// 걷는 캐릭터: 컷을 모두 미리 겹쳐 두고 보이는 것만 바꿔요 (그림을 다시 불러오지 않아서 깜빡이지 않음)
let walkerKey = "";
function drawWalker() {
  const c = currentChar(), w = $("#walker"), key = c.id + "|" + (c.frames || []).join("|");
  if (c.fallback || !c.frames) { w.innerHTML = charHTML(c, 0); walkerKey = ""; return; }
  if (walkerKey !== key) {
    w.innerHTML = c.frames.map((src, i) => `<img class="wf${i === 0 ? " on" : ""}" src="${src}" alt="">`).join("");
    walkerKey = key; walkerFrame = 0;
  }
  w.querySelectorAll(".wf").forEach((im, i) => im.classList.toggle("on", i === walkerFrame % c.frames.length));
}
// 움직임: calm = 천천히(1.2초마다 컷 바꿈) · off = 멈춤
setInterval(() => {
  const c = currentChar();
  if (state.motion === "off" || !c.frames || c.frames.length < 2) return;
  walkerFrame = (walkerFrame + 1) % c.frames.length; drawWalker();
}, 1200);

// 사용자가 올린 그림 저장소 (글꼴과 같은 방식)
const CDB = new Promise((res, rej) => {
  if (!window.indexedDB) return rej(new Error("no idb"));
  const r = indexedDB.open("schoolmate-chars", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("chars", { keyPath: "id" });
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
const cAll = async () => { const db = await CDB; return new Promise((res) => { const q = db.transaction("chars").objectStore("chars").getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => res([]); }); };
const cPut = async (v) => { const db = await CDB; return new Promise((res, rej) => { const t = db.transaction("chars", "readwrite"); t.objectStore("chars").put(v); t.oncomplete = res; t.onerror = () => rej(t.error); }); };
const cDel = async (id) => { const db = await CDB; return new Promise((res) => { const t = db.transaction("chars", "readwrite"); t.objectStore("chars").delete(id); t.oncomplete = res; }); };
async function loadUserChars() {
  try {
    userChars = (await cAll()).map((u) => Object.assign(u, { urls: u.frames.map((f) => URL.createObjectURL(new Blob([f.data], { type: f.type }))) }));
  } catch { userChars = []; }
}
function renderChars() {
  const g = $("#charGrid"); if (!g) return; g.innerHTML = "";
  allChars().forEach((c) => {
    const b = document.createElement("button");
    b.className = c.id === currentChar().id ? "on" : "";
    b.innerHTML = `<span class="pic">${charHTML(c)}</span><span class="nm"></span>${c.user ? '<span class="x" title="삭제">✕</span>' : ""}`;
    b.querySelector(".nm").textContent = c.name;
    b.onclick = async (e) => {
      if (e.target.classList.contains("x")) {
        await cDel(c.id.slice(5)); userChars = userChars.filter((u) => "user:" + u.id !== c.id);
        if (state.character === c.id) state.character = "";
      } else state.character = c.id;
      save(); walkerFrame = 0; drawWalker(); renderChars();
    };
    g.appendChild(b);
  });
  updateCharHint();
}
async function readFrames(files) {
  if (files.some((f) => f.size > 5 * 1024 * 1024)) throw new Error("big");
  const frames = await Promise.all(files.map(async (f) => ({ data: await f.arrayBuffer(), type: f.type || "image/png" })));
  const urls = frames.map((f) => URL.createObjectURL(new Blob([f.data], { type: f.type })));
  await Promise.all(urls.map((u) => new Promise((res, rej) => { const i = new Image(); i.onload = res; i.onerror = rej; i.src = u; })));
  return { frames, urls };
}
// 선택된 내 캐릭터에 그림이 1장이면 '움직임 컷 추가' 버튼 보이기
function updateCharHint() {
  const c = currentChar(), one = !!c.user && c.frames.length === 1;
  $("#charAdd2").hidden = !one;
  $("#charHint").textContent = one ? `'${c.name}'에 2번째 그림을 넣으면 번갈아 움직여요` : "내 그림도 쓸 수 있어요 (PNG 추천)";
}
$("#charFile2").onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = "";
  const c = currentChar(); if (!f || !c.user) return;
  try {
    const { frames, urls } = await readFrames([f]);
    const u = userChars.find((x) => "user:" + x.id === c.id);
    u.frames.push(frames[0]); u.urls.push(urls[0]);
    await cPut({ id: u.id, name: u.name, frames: u.frames });
    walkerFrame = 0; drawWalker(); renderChars();
    $("#charMsg").textContent = "두 장이 번갈아 움직여요";
  } catch (err) { $("#charMsg").textContent = err.message === "big" ? "그림 한 장은 5MB 이하로 올려주세요" : "이 파일은 그림으로 읽을 수 없어요"; }
};
$("#charFile").onchange = async (e) => {
  const files = [...e.target.files].slice(0, 2); e.target.value = "";
  if (!files.length) return;
  if (files.some((f) => f.size > 5 * 1024 * 1024)) { $("#charMsg").textContent = "그림 한 장은 5MB 이하로 올려주세요"; return; }
  files.sort((a, b) => a.name.localeCompare(b.name, "ko", { numeric: true }));   // 1번 → 2번 순서
  try {
    const frames = await Promise.all(files.map(async (f) => ({ data: await f.arrayBuffer(), type: f.type || "image/png" })));
    const urls = frames.map((f) => URL.createObjectURL(new Blob([f.data], { type: f.type })));
    await new Promise((res, rej) => { const i = new Image(); i.onload = res; i.onerror = rej; i.src = urls[0]; });   // 그림인지 확인
    const id = Date.now().toString(36);
    const name = files[0].name.replace(/\.[^.]+$/, "").replace(/[_-]?\d+$/, "") || "내 캐릭터";
    await cPut({ id, name, frames });
    userChars.push({ id, name, frames, urls });
    state.character = "user:" + id; save(); walkerFrame = 0; drawWalker(); renderChars();
    $("#charMsg").textContent = files.length > 1 ? "두 장이 번갈아 움직여요" : "올렸어요! '움직임 컷 추가'로 2번째 그림을 넣을 수 있어요";
  } catch { $("#charMsg").textContent = "이 파일은 그림으로 읽을 수 없어요"; }
};

/* ═════════ 말풍선 ═════════ */
let bubbleUntil = 0;
function say(text, sec = 8) { $("#bubble").textContent = text; $("#bubble").hidden = false; bubbleUntil = Date.now() + sec * 1000; placeBubble(); }
function placeBubble() {
  if (Date.now() > bubbleUntil) { $("#bubble").hidden = true; return; }
  const p = parseFloat($("#walker").dataset.p) || 0, b = $("#bubble");
  if (p > 55) { b.style.left = ""; b.style.right = `calc(${100 - p}% + 30px)`; }
  else { b.style.right = ""; b.style.left = `calc(${p}% + 30px)`; }
}
/* ═════════ 글꼴 (기본 + 내 TTF) ═════════ */
// 올린 폰트는 IndexedDB에 보관 (용량 제한이 넉넉함)
const DB = new Promise((res, rej) => {
  const r = indexedDB.open("schoolmate-fonts", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("fonts", { keyPath: "id" });
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
const dbAll = async () => { const db = await DB; return new Promise((res) => { const q = db.transaction("fonts").objectStore("fonts").getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => res([]); }); };
const dbPut = async (v) => { const db = await DB; return new Promise((res, rej) => { const t = db.transaction("fonts", "readwrite"); t.objectStore("fonts").put(v); t.oncomplete = res; t.onerror = () => rej(t.error); }); };
const dbDel = async (id) => { const db = await DB; return new Promise((res) => { const t = db.transaction("fonts", "readwrite"); t.objectStore("fonts").delete(id); t.oncomplete = res; }); };
let userFonts = [];
async function loadUserFonts() {
  try { userFonts = await dbAll(); } catch { userFonts = []; }
  for (const f of userFonts) {
    try { const ff = new FontFace("UF_" + f.id, f.data); await ff.load(); document.fonts.add(ff); } catch { f.broken = true; }
  }
}
function fontStack(id) {
  if (id && id.startsWith("user:")) return `"UF_${id.slice(5)}"`;
  return (FONTS.find((f) => f[0] === id) || FONTS[0])[2];
}
function applyFont() { document.documentElement.style.setProperty("--font", fontStack(state.font)); }
function renderFonts() {
  const sel = $("#fontSel"); sel.innerHTML = "";
  const g1 = document.createElement("optgroup"); g1.label = "기본 글꼴";
  FONTS.forEach(([id, name]) => g1.appendChild(new Option(name, id)));
  sel.appendChild(g1);
  if (userFonts.length) {
    const g2 = document.createElement("optgroup"); g2.label = "내가 올린 글꼴";
    userFonts.forEach((f) => g2.appendChild(new Option(f.name + (f.broken ? " (읽을 수 없음)" : ""), "user:" + f.id)));
    sel.appendChild(g2);
  }
  sel.value = state.font;
  const isUser = state.font.startsWith("user:");
  $("#fontMsg").innerHTML = isUser ? `<button id="fontDel" class="cap">이 글꼴 삭제</button>` : "";
  if (isUser) $("#fontDel").onclick = async () => {
    await dbDel(state.font.slice(5)); userFonts = userFonts.filter((f) => "user:" + f.id !== state.font);
    state.font = "corncorn"; save(); applyFont(); renderFonts();
  };
}
$("#fontSel").onchange = (e) => { state.font = e.target.value; save(); applyFont(); renderFonts(); };
$("#fontFile").onchange = async (e) => {
  const file = e.target.files[0]; e.target.value = "";
  if (!file) return;
  if (file.size > 30 * 1024 * 1024) { $("#fontMsg").textContent = "30MB 이하 글꼴만 올릴 수 있어요"; return; }
  try {
    const data = await file.arrayBuffer();
    const id = Date.now().toString(36);
    const ff = new FontFace("UF_" + id, data); await ff.load(); document.fonts.add(ff);   // 깨진 파일이면 여기서 실패
    const name = file.name.replace(/\.(ttf|otf|woff2?)$/i, "");
    await dbPut({ id, name, data });
    userFonts.push({ id, name, data });
    state.font = "user:" + id; save(); applyFont(); renderFonts();
  } catch { $("#fontMsg").textContent = "이 파일은 글꼴로 읽을 수 없어요 (TTF·OTF 파일인지 확인해 주세요)"; }
};

/* ═════════ 색상 ═════════ */
let cTarget = "acc";
function currentOf(k) { const t = colors(); return k === "card" ? (state.custom.card || t.g1) : t[k]; }
function renderColors() {
  const P = $("#cPresets"); P.innerHTML = "";
  Object.entries(THEMES).forEach(([k, t]) => {
    const b = document.createElement("button");
    b.className = state.theme === k ? "on" : "";
    b.innerHTML = `<div class="sw"><i style="background:${t.bg}"></i><i style="background:${t.g1}"></i><i style="background:${t.acc}"></i></div>${t.name}`;
    b.onclick = () => { state.theme = k; state.custom = {}; save(); applyTheme(); renderColors(); };
    P.appendChild(b);
  });
  const T = $("#cTargets"); T.innerHTML = "";
  TARGETS.forEach(([k, name]) => {
    const b = document.createElement("button");
    b.className = k === cTarget ? "on" : "";
    b.innerHTML = `<i style="background:${currentOf(k)}"></i>${name}`;
    b.onclick = () => { cTarget = k; renderColors(); };
    T.appendChild(b);
  });
  const G = $("#cChart"); G.innerHTML = "";
  const cur = String(currentOf(cTarget)).toLowerCase();
  CHART.forEach((hex) => {
    const b = document.createElement("button");
    b.style.background = hex; b.title = hex; b.className = cur === hex ? "on" : "";
    b.onclick = () => setColor(hex);
    G.appendChild(b);
  });
  if (/^#[0-9a-f]{6}$/i.test(cur)) $("#cPick").value = cur;
  $("#cHex").textContent = /^#/.test(cur) ? cur.toUpperCase() : "";
  renderFonts();
}
function setColor(hex) { state.custom[cTarget] = hex; save(); applyTheme(); renderColors(); }
$("#cPick").oninput = (e) => setColor(e.target.value);
$("#btnColors").onclick = () => {
  $("#settings").hidden = true; $("#help").hidden = true; $("#btnHelp").classList.remove("on");
  if ($("#colors").hidden) { renderColors(); $("#colors").hidden = false; } else $("#colors").hidden = true;
};
$("#cDone").onclick = () => ($("#colors").hidden = true);
$("#cReset").onclick = () => { state.custom = {}; save(); applyTheme(); renderColors(); };
function toggleDark() { state.dark = !state.dark; save(); applyTheme(); if (!$("#colors").hidden) renderColors(); }
$("#btnDark").onclick = toggleDark;
$("#darkSwitch").onclick = toggleDark;

/* ═════════ 홈 (메인 화면으로) ═════════ */
$("#btnHome").onclick = () => {
  closeSheets(); $("#btnHelp").classList.remove("on");
  if (document.body.classList.contains("folded")) $("#btnFold").click();
  mealDay = new Date(); setTab((TABSETS[state.mode] || [[""]])[0][0]); tick();
};

/* ═════════ 사용법 ═════════ */
function closeSheets(except) { ["settings", "colors", "help"].forEach((id) => { if (id !== except) $("#" + id).hidden = true; }); }
$("#btnHelp").onclick = () => { const h = $("#help"); closeSheets("help"); h.hidden = !h.hidden; $("#btnHelp").classList.toggle("on", !h.hidden); };
$("#hDone").onclick = () => { $("#help").hidden = true; $("#btnHelp").classList.remove("on"); };

/* ═════════ 창 버튼 ═════════ */
$("#btnClose").onclick = () => (bridge.close ? bridge.close() : (applyMode("tab"), updateTab()));
$("#btnPin").onclick = () => { state.pinned = !state.pinned; save(); $("#btnPin").classList.toggle("on", state.pinned); bridge.setPinned?.(state.pinned); };
$("#btnFold").onclick = () => {
  const folded = document.body.classList.toggle("folded");
  $("#btnFold").textContent = folded ? "펼치기" : "접기";
  bridge.setFolded?.(folded);
};

/* ═════════ 화면 끝 넣기 · 자동 실행 ═════════ */
$("#edgeTab").onclick = () => (bridge.open ? bridge.open() : applyMode(document.body.dataset.last || "full"));
function applyMode(m) {
  if (m !== "tab") document.body.dataset.last = m;
  document.body.classList.toggle("tab", m === "tab");
  document.body.classList.toggle("folded", m === "fold");
  $("#btnFold").textContent = m === "fold" ? "펼치기" : "접기";
}
bridge.onMode?.(applyMode);
bridge.getMode?.().then(applyMode);
function renderAuto(on) { if (bridge.setAutoStart) pills($("#sAuto"), [[1, "켜기"], [0, "끄기"]], on ? 1 : 0, (v) => bridge.setAutoStart(!!v)); }
if (bridge.getAutoStart) { bridge.getAutoStart().then(renderAuto); bridge.onAutoStart?.(renderAuto); } else $("#autoRow").hidden = true;
// 탭에는 "퇴근까지" + "371분"처럼 남은 분으로
// 화면 끝 탭은 폭이 좁아서 짧게 줄여요 ("회계원리 끝까지" → "수업 끝", "5교시 끝까지" → "5교시 끝")
function shortTabLabel(ph) {
  if (/야자 시작까지/.test(ph)) return "야자까지";
  if (/(교시|야자) 끝까지$/.test(ph)) return ph.replace(/ 끝까지$/, " 끝");
  if (/끝까지$/.test(ph)) return "수업 끝";
  if (/첫 수업까지/.test(ph)) return "첫 수업";
  if (/다음 수업까지/.test(ph)) return "다음 수업";
  if (/비어 있어요/.test(ph)) return "시간표";
  if (/수업 없는 날/.test(ph)) return "수업 없음";
  if (/오늘 수업 끝|하교!/.test(ph)) return "오늘 끝";
  return ph.length > 6 ? ph.slice(0, 6) : ph;
}
function updateTab() {
  const ph = $("#phase").textContent.split("·").pop().trim();
  const t = $("#remain").textContent;
  const h = (t.match(/(\d+)\s*시간/) || [])[1], m = (t.match(/(\d+)\s*분/) || [])[1];
  const lab = shortTabLabel(ph);
  const time = h || m ? `${(+h || 0) * 60 + (+m || 0)}분`
    : lab === "시간표" ? "넣기" : lab === "오늘 끝" ? "수고!" : (t.match(/D[-+]?\d+|D-DAY/i) || ["쉬어요"])[0];
  $("#etTime").innerHTML = `<b>${lab}</b><span>${time}</span>`;
}
setInterval(() => { if (document.body.classList.contains("tab")) updateTab(); }, 1000);
bridge.onMode?.((m) => m === "tab" && updateTab());

/* ═════════ 시작 ═════════ */
$("#btnPin").classList.toggle("on", state.pinned); bridge.setPinned?.(state.pinned);
applyFont(); applyTheme();
if (state.mode) { document.body.dataset.mode = state.mode; buildTabs(); setTab(state.tab); tick(); }
else $("#pick").hidden = false;
loadUserFonts().then(() => { applyFont(); renderFonts(); });
Promise.all([loadPackChars(), loadUserChars()]).then(() => { drawWalker(); if (!$("#settings").hidden) renderChars(); });
