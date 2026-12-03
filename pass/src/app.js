// 합격메이트 — 화면 동작 (취준생 · 공시생/고시생)
const $ = (s) => document.querySelector(s);
const bridge = window.api || {};
const KEY = "passmate.v1";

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
const STAGES = ["서류", "인적성", "1차 면접", "2차 면접", "최종"];
const RESULTS = ["진행 중", "합격", "불합격"];
const DEFAULT = {
  mode: null,                       // "job" (취준생) | "exam" (공시생·고시생)
  // 취준생
  apps: [],                         // {name(회사), role, date, stage:0~4, result:0~2}
  deadlines: [], certs: [],         // D-day 목록 {name, date, goal?, done}
  // 공시생·고시생
  scheds: [], subjects: [], subjStudy: {}, curSubj: "", mocks: [], mockGoal: "",   // mocks: {name, date, score}
  // 공통
  goalHours: 8, plans: {}, study: {}, studyRun: null, alertOn: 1, alerted: {}, motion: "calm",
  tab: "", pinned: true, theme: "mono", custom: {}, dark: false, font: "corncorn", character: "",
};
let state;
try { state = Object.assign(structuredClone(DEFAULT), JSON.parse(localStorage.getItem(KEY) || "{}")); }
catch { state = structuredClone(DEFAULT); }
["custom", "alerted", "study", "plans", "subjStudy"].forEach((k) => (state[k] = state[k] || {}));
["apps", "deadlines", "certs", "scheds", "subjects", "mocks"].forEach((k) => (state[k] = state[k] || []));
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const DOW = "일월화수목금토";
const dayDiff = (dateStr, now = new Date()) => {
  const a = new Date(ymd(now) + "T00:00"), b = new Date(dateStr + "T00:00");
  return Math.round((b - a) / 86400000);
};
const dLabel = (n) => (n === 0 ? "D-day" : n > 0 ? `D-${n}` : `D+${-n}`);
const md = (s) => (s ? s.slice(5).replace("-", "/") : "");

/* ═════════ 순공시간 (과목별로도 쌓아요) ═════════ */
function studySec(now = new Date()) {
  let s = state.study[ymd(now)] || 0;
  if (state.studyRun) s += Math.max(0, (now - Math.max(state.studyRun, new Date(ymd(now) + "T00:00").getTime())) / 1000);
  return s;
}
function subjSec(name, now = new Date()) {
  let s = (state.subjStudy[ymd(now)] || {})[name] || 0;
  if (state.studyRun && state.curSubj === name && state.mode === "exam") s += Math.max(0, (now - Math.max(state.studyRun, new Date(ymd(now) + "T00:00").getTime())) / 1000);
  return s;
}
function stopStudy() {
  if (!state.studyRun) return;
  // 자정을 넘겼으면 날짜별로 나눠서 저장
  let t = state.studyRun; const end = Date.now();
  const subj = state.mode === "exam" ? state.curSubj : "";
  while (t < end) {
    const d = new Date(t), next = new Date(ymd(d) + "T00:00"); next.setDate(next.getDate() + 1);
    const to = Math.min(end, next.getTime()), k = ymd(d);
    state.study[k] = (state.study[k] || 0) + (to - t) / 1000;
    if (subj) { const o = (state.subjStudy[k] = state.subjStudy[k] || {}); o[subj] = (o[subj] || 0) + (to - t) / 1000; }
    t = to;
  }
  state.studyRun = null;
}
function weekSec(now = new Date()) {   // 이번 주(월요일부터) 순공
  const d = new Date(ymd(now) + "T00:00"); const back = (d.getDay() + 6) % 7; let s = 0;
  for (let i = 0; i <= back; i++) { const x = new Date(d); x.setDate(d.getDate() - i); s += i === 0 ? studySec(now) : (state.study[ymd(x)] || 0); }
  return s;
}
function hm(sec) { sec = Math.max(0, sec); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60); return `${h}<small>시간</small>${String(m).padStart(2, "0")}<small>분</small>`; }
const hmText = (sec) => { const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60); return h ? `${h}시간 ${m}분` : `${m}분`; };

/* ═════════ 가장 가까운 D-day ═════════ */
function dItems() {
  if (state.mode === "job") return [
    ...state.deadlines.filter((x) => !x.done).map((x) => ({ name: x.name, date: x.date })),
    ...state.certs.filter((x) => !x.done).map((x) => ({ name: x.name, date: x.date })),
    ...state.apps.filter((x) => x.result === 0 && x.date).map((x) => ({ name: `${x.name} ${STAGES[x.stage]}`, date: x.date })),
  ];
  return state.scheds.filter((x) => !x.done).map((x) => ({ name: x.name, date: x.date }));
}
function nearestD(now = new Date()) {
  return dItems().map((x) => ({ ...x, d: dayDiff(x.date, now) })).filter((x) => x.d >= 0).sort((a, b) => a.d - b.d)[0];
}

/* ═════════ 메인 카드 (1초마다) ═════════ */
function tick() {
  if (!state.mode) return;
  const now = new Date(), st = studySec(now), goal = Math.max(0.5, Number(state.goalHours) || 8) * 3600;
  const p = Math.max(0, Math.min(100, (st / goal) * 100));
  $("#phase").textContent = st >= goal ? "오늘 순공 · 목표 달성!" : "오늘 순공";
  $("#remain").innerHTML = hm(st);
  const nd = nearestD(now);
  $("#nowName").textContent = nd ? `${nd.name} ${dLabel(nd.d)}` : (state.mode === "job" ? "마감 일정을 넣어 보세요" : "시험 일정을 넣어 보세요");
  $("#nowSub").textContent = nd ? md(nd.date) + ` (${DOW[new Date(nd.date + "T00:00").getDay()]})` : "";
  $("#tLeft").textContent = "0시간"; $("#tRight").textContent = `목표 ${Number(state.goalHours) || 8}시간`;
  $("#trackFill").style.width = p + "%";
  $("#walker").dataset.p = p;
  $("#walker").style.left = `clamp(26px, ${p}%, calc(100% - 26px))`;
  $("#walker").classList.toggle("step", state.motion !== "off" && !!state.studyRun);

  const rb = $("#runBtn");
  $("#earnCap").textContent = "이번 주 순공" + (state.studyRun ? " · 공부 중" : "");
  $("#earned").innerHTML = hm(weekSec(now));
  rb.textContent = state.studyRun ? "공부 멈춤" : "공부 시작"; rb.classList.toggle("run", !!state.studyRun);
  if (state.mode === "exam") $("#earnSide").textContent = state.curSubj ? `과목 · ${state.curSubj}` : "";
  else { const on = state.apps.filter((a) => a.result === 0).length; $("#earnSide").textContent = state.apps.length ? `진행 중 ${on}곳` : ""; }
  if (state.tab === "subj" && !$("#p-subj").hidden && state.studyRun) renderSubj(true);
  checkAlerts(now);
  placeBubble();
}
$("#runBtn").onclick = () => {
  const now = new Date();
  if (state.studyRun) { stopStudy(); say(`오늘 순공 ${hmText(studySec(now))}!`, 5); }
  else {
    if (state.mode === "exam" && !state.curSubj && state.subjects.length) state.curSubj = state.subjects[0].name;
    state.studyRun = Date.now(); say(state.mode === "exam" && state.curSubj ? `${state.curSubj} 시작! 화이팅` : "집중 시작! 화이팅", 4);
  }
  save(); tick(); if (state.tab === "subj") renderSubj();
};
setInterval(tick, 1000);

/* ═════════ D-day 알림 (오늘 · 내일, 하루 한 번) ═════════ */
function checkAlerts(now) {
  if (!Number(state.alertOn)) return;
  const key = ymd(now);
  dItems().forEach((x) => {
    const d = dayDiff(x.date, now); if (d !== 0 && d !== 1) return;
    const id = `${key} ${x.name} ${x.date}`; if (state.alerted[id]) return;
    state.alerted[id] = 1; save();
    const msg = d === 0 ? `오늘 ${x.name}!` : `내일 ${x.name}`;
    say(msg, 30);
    try { new Notification("합격메이트", { body: msg }); } catch {}
  });
  const old = ymd(new Date(now.getTime() - 14 * 86400000));
  for (const k of Object.keys(state.alerted)) if (k.slice(0, 10) < old) delete state.alerted[k];
}

/* ═════════ 탭 ═════════ */
const TABSETS = {
  job: [["apps", "지원 현황"], ["dl", "마감 일정"], ["cert", "자격증·어학"], ["plan", "오늘 할 일"]],
  exam: [["dl", "시험 일정"], ["subj", "과목별 시간"], ["mock", "모의고사"], ["plan", "오늘 계획"]],
};
const ALL_PANELS = ["apps", "dl", "cert", "subj", "mock", "plan"];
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
  ({ apps: renderApps, dl: renderDl, cert: renderCert, subj: renderSubj, mock: renderMock, plan: renderPlans })[tab]?.();
}

/* ═════════ D-day 목록 (마감 일정 · 시험 일정 · 자격증) ═════════ */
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
const dlArr = () => (state.mode === "exam" ? state.scheds : state.deadlines);
const dlEdit = addForm("dl", $("#dlForm"), $("#dlName"), $("#dlDate"), dlArr, () => renderDl());
function renderDl() {
  const arr = dlArr();
  if (EDIT.dl && EDIT.dl.arr !== arr) setEditing("dl", $("#dlForm"), arr, -1);
  $("#dlName").placeholder = state.mode === "exam" ? "일정 이름 (예: 필기시험)" : "마감 이름 (예: OO전자 서류)";
  dlist($("#dlList"), arr, renderDl, (x) => md(x.date), dlEdit);
}
const ceEdit = addForm("cert", $("#ceForm"), $("#ceName"), $("#ceDate"), () => state.certs, () => renderCert(), $("#ceGoal"));
const renderCert = () => dlist($("#ceList"), state.certs, renderCert, (x) => (x.goal ? `목표 ${x.goal} · ` : "") + md(x.date), ceEdit);

/* ═════════ 지원 현황 (취준생) ═════════ */
let apEdit = -1;
function renderApps() {
  const ul = $("#appList"); ul.innerHTML = "";
  const n = state.apps.length, on = state.apps.filter((a) => a.result === 0).length, ok = state.apps.filter((a) => a.result === 1).length;
  $("#appsSum").textContent = n ? `지원 ${n}곳 · 진행 중 ${on} · 합격 ${ok}` : "";
  if (!n) { ul.innerHTML = `<li class="empty cap">아직 없어요. 위에 회사와 다음 일정 날짜를 넣어 추가해요</li>`; return; }
  const items = state.apps.map((x, i) => ({ x, i, d: x.date ? dayDiff(x.date) : 9999 }))
    .sort((a, b) => (a.x.result - b.x.result) || (a.x.result ? b.d - a.d : a.d - b.d));   // 진행 중 → 합격 → 불합격
  items.forEach(({ x, i, d }) => {
    const li = document.createElement("li");
    li.className = (x.result === 2 ? "done " : "") + (x.result === 1 ? "pass " : "") + (apEdit === i ? "sel" : "");
    li.innerHTML = `<span class="nm"></span><button class="stg"></button><button class="res r${x.result}"></button>`
      + `<span class="pill ${d <= 3 && d >= 0 && x.result === 0 ? "hot" : ""}">${x.result !== 0 || !x.date ? "-" : dLabel(d)}</span><button class="del">삭제</button>`;
    li.querySelector(".nm").innerHTML = `${escapeHtml(x.name)}${x.role ? `<small> ${escapeHtml(x.role)}</small>` : ""}`;
    li.querySelector(".nm").title = "눌러서 고치기";
    li.querySelector(".stg").textContent = STAGES[x.stage]; li.querySelector(".res").textContent = RESULTS[x.result];
    li.querySelector(".stg").onclick = () => { x.stage = (x.stage + 1) % STAGES.length; save(); renderApps(); tick(); };
    li.querySelector(".res").onclick = () => {
      x.result = (x.result + 1) % RESULTS.length; save(); renderApps(); tick();
      if (x.result === 1) say(`${x.name} ${STAGES[x.stage]} 합격 축하해요!`, 8);
    };
    li.querySelector(".del").onclick = () => { if (apEdit === i) apCancel(); state.apps.splice(i, 1); save(); renderApps(); tick(); };
    li.querySelector(".nm").onclick = () => {
      if (apEdit === i) return apCancel();
      apEdit = i; $("#apCo").value = x.name; $("#apRole").value = x.role || ""; $("#apDate").value = x.date || "";
      setEditing("app", $("#appForm"), state.apps, i); renderApps(); $("#apCo").focus();
    };
    ul.appendChild(li);
  });
}
function apCancel() { apEdit = -1; setEditing("app", $("#appForm"), state.apps, -1); $("#appForm").reset(); renderApps(); }
$("#appForm").addEventListener("editend", () => { apEdit = -1; renderApps(); });
$("#appForm").onsubmit = (e) => {
  e.preventDefault();
  const name = $("#apCo").value.trim(); if (!name) { say("회사 이름을 넣어주세요", 3); return; }
  const item = { name, role: $("#apRole").value.trim(), date: $("#apDate").value };
  if (apEdit >= 0) { Object.assign(state.apps[apEdit], item); say(`${name} 고쳤어요`, 3); apEdit = -1; setEditing("app", $("#appForm"), state.apps, -1); }
  else state.apps.push(Object.assign(item, { stage: 0, result: 0 }));
  save(); $("#appForm").reset(); renderApps(); tick();
};

/* ═════════ 과목별 공부 시간 (공시생 · 고시생) ═════════ */
function renderSubj(onlyTimes) {
  const ul = $("#subjList"), now = new Date();
  const secs = state.subjects.map((s) => subjSec(s.name, now)), max = Math.max(1800, ...secs);
  const total = secs.reduce((a, b) => a + b, 0);
  $("#subjSum").textContent = state.subjects.length ? `오늘 과목 합계 ${hmText(total)}` : "";
  if (onlyTimes && ul.children.length === state.subjects.length) {
    [...ul.children].forEach((li, i) => { li.querySelector(".t").textContent = hmText(secs[i]); li.querySelector(".bar i").style.width = (secs[i] / max * 100) + "%"; });
    return;
  }
  ul.innerHTML = "";
  if (!state.subjects.length) { ul.innerHTML = `<li class="empty cap">과목을 추가해 주세요 (예: 국어, 행정법)</li>`; return; }
  state.subjects.forEach((s, i) => {
    const li = document.createElement("li");
    const running = state.studyRun && state.curSubj === s.name;
    li.className = (state.curSubj === s.name ? "cur " : "") + (running ? "run" : "");
    li.innerHTML = `<button class="sn"></button><span class="bar"><i></i></span><span class="t cap"></span><button class="del">삭제</button>`;
    li.querySelector(".sn").textContent = (running ? "● " : "") + s.name;
    li.querySelector(".t").textContent = hmText(secs[i]);
    li.querySelector(".bar i").style.width = (secs[i] / max * 100) + "%";
    li.querySelector(".sn").onclick = () => {
      if (running) { stopStudy(); say(`${s.name} ${hmText(subjSec(s.name))}`, 4); }
      else { if (state.studyRun) stopStudy(); state.curSubj = s.name; state.studyRun = Date.now(); say(`${s.name} 시작!`, 3); }
      save(); renderSubj(); tick();
    };
    li.querySelector(".del").onclick = () => {
      if (running) stopStudy();
      state.subjects.splice(i, 1); if (state.curSubj === s.name) state.curSubj = ""; save(); renderSubj(); tick();
    };
    ul.appendChild(li);
  });
}
$("#subjForm").onsubmit = (e) => {
  e.preventDefault(); const v = $("#subjName").value.trim(); if (!v) return;
  if (state.subjects.some((s) => s.name === v)) { say("이미 있는 과목이에요", 3); return; }
  state.subjects.push({ name: v }); if (!state.curSubj) state.curSubj = v; save(); $("#subjName").value = ""; renderSubj(); tick();
};

/* ═════════ 모의고사 점수 (공시생 · 고시생) ═════════ */
let mkEdit = -1;
function renderMock() {
  const ul = $("#mockList"); ul.innerHTML = "";
  const items = state.mocks.map((x, i) => ({ x, i })).sort((a, b) => (b.x.date || "").localeCompare(a.x.date || ""));
  const last = items[0]?.x, goal = parseFloat(state.mockGoal);
  $("#mockLast").textContent = last ? String(last.score) : "-";
  $("#mockGoal").value = state.mockGoal || "";
  $("#mockGoalMsg").textContent = last && goal ? (last.score >= goal ? "목표 달성!" : `${Math.round((goal - last.score) * 10) / 10}점 남음`) : "";
  if (!items.length) { ul.innerHTML = `<li class="empty cap">이름, 날짜, 점수를 넣어 기록해요</li>`; return; }
  items.forEach(({ x, i }, k) => {
    const prev = items[k + 1]?.x, diff = prev ? Math.round((x.score - prev.score) * 10) / 10 : null;
    const li = document.createElement("li"); li.className = mkEdit === i ? "sel" : "";
    li.innerHTML = `<span class="nm"></span><span class="ex cap"></span><span class="pill">${x.score}점</span><span class="df cap"></span><button class="del">삭제</button>`;
    li.querySelector(".nm").textContent = x.name; li.querySelector(".nm").title = "눌러서 고치기";
    li.querySelector(".ex").textContent = md(x.date);
    li.querySelector(".df").textContent = diff == null ? "" : diff > 0 ? `▲${diff}` : diff < 0 ? `▼${-diff}` : "-";
    li.querySelector(".df").classList.toggle("up", diff > 0);
    li.querySelector(".del").onclick = () => { if (mkEdit === i) mkCancel(); state.mocks.splice(i, 1); save(); renderMock(); };
    li.querySelector(".nm").onclick = () => {
      if (mkEdit === i) return mkCancel();
      mkEdit = i; $("#mkName").value = x.name; $("#mkDate").value = x.date || ""; $("#mkScore").value = x.score;
      setEditing("mock", $("#mockForm"), state.mocks, i); renderMock(); $("#mkName").focus();
    };
    ul.appendChild(li);
  });
}
function mkCancel() { mkEdit = -1; setEditing("mock", $("#mockForm"), state.mocks, -1); $("#mockForm").reset(); renderMock(); }
$("#mockForm").addEventListener("editend", () => { mkEdit = -1; renderMock(); });
$("#mockForm").onsubmit = (e) => {
  e.preventDefault();
  const name = $("#mkName").value.trim(), score = parseFloat($("#mkScore").value);
  if (!name || isNaN(score)) { say("이름과 점수를 넣어주세요", 3); return; }
  const item = { name, date: $("#mkDate").value || ymd(new Date()), score };
  if (mkEdit >= 0) { Object.assign(state.mocks[mkEdit], item); mkEdit = -1; setEditing("mock", $("#mockForm"), state.mocks, -1); say(`${name} 고쳤어요`, 3); }
  else {
    const prev = [...state.mocks].sort((a, b) => (b.date || "").localeCompare(a.date || ""))[0];
    state.mocks.push(item);
    if (prev && score > prev.score) say(`지난번보다 ${Math.round((score - prev.score) * 10) / 10}점 올랐어요!`, 6);
  }
  save(); $("#mockForm").reset(); renderMock();
};
$("#mockGoal").oninput = (e) => { state.mockGoal = e.target.value.replace(/[^0-9.]/g, ""); save(); renderMock(); };

/* ═════════ 오늘 할 일 · 오늘 계획 ═════════ */
function todayPlans() { const k = ymd(new Date()); return (state.plans[k] = state.plans[k] || []); }
function renderPlans() {
  $("#planInput").placeholder = state.mode === "exam" ? "오늘 공부할 것을 적고 Enter" : "오늘 할 일을 적고 Enter";
  const list = todayPlans(), ul = $("#planList"); ul.innerHTML = "";
  list.forEach((t, i) => {
    const li = document.createElement("li"); li.className = t.done ? "done" : "";
    li.innerHTML = `<button class="bx"></button><span></span><button class="del">삭제</button>`;
    li.querySelector("span").textContent = t.text;
    li.querySelector(".bx").onclick = () => { t.done = !t.done; save(); renderPlans(); if (list.every((x) => x.done)) say("오늘 할 일 끝! 최고야", 6); };
    li.querySelector(".del").onclick = () => { list.splice(i, 1); save(); renderPlans(); };
    ul.appendChild(li);
  });
  const done = list.filter((t) => t.done).length;
  $("#planCount").textContent = list.length ? (done === list.length ? "오늘 할 일 끝!" : `${done} / ${list.length}`) : "";
  const old = ymd(new Date(Date.now() - 14 * 86400000));
  for (const k of Object.keys(state.plans)) if (k < old) delete state.plans[k];
}
$("#planForm").onsubmit = (e) => {
  e.preventDefault(); const v = $("#planInput").value.trim(); if (!v) return;
  todayPlans().push({ text: v, done: false }); save(); $("#planInput").value = ""; renderPlans();
};

/* ═════════ 고르기 · 설정 ═════════ */
function setMode(m) {
  if (state.studyRun && state.mode !== m) stopStudy();
  state.mode = m; state.tab = ""; save();
  document.body.dataset.mode = m;
  buildTabs(); setTab(""); tick();
}
document.querySelectorAll(".pickBtn").forEach((b) => (b.onclick = () => { $("#pick").hidden = true; setMode(b.dataset.mode); setTimeout(() => $("#btnHelp").click(), 300); }));

let draftMode, draftAlert, draftMotion;
function pills(box, opts, cur, onPick) {
  box.innerHTML = "";
  opts.forEach(([v, label]) => {
    const b = document.createElement("button");
    b.textContent = label; b.className = v === cur ? "on" : "";
    b.onclick = () => { onPick(v); pills(box, opts, v, onPick); };
    box.appendChild(b);
  });
}
function openSettings() {
  draftMode = state.mode; draftAlert = Number(state.alertOn);
  pills($("#sMode"), [["job", "취준생"], ["exam", "공시생 · 고시생"]], draftMode, (v) => (draftMode = v));
  pills($("#sAlert"), [[1, "켜기"], [0, "끄기"]], draftAlert, (v) => (draftAlert = v));
  draftMotion = state.motion || "calm";
  pills($("#sMotion"), [["calm", "천천히"], ["off", "멈춤"]], draftMotion, (v) => (draftMotion = v));
  $("#sGoal").value = state.goalHours;
  renderChars(); $("#charMsg").textContent = ""; closeSheets("settings"); $("#btnHelp").classList.remove("on");
  $("#settings").hidden = false;
}
$("#btnSettings").onclick = () => ($("#settings").hidden ? openSettings() : ($("#settings").hidden = true));
$("#sCancel").onclick = () => ($("#settings").hidden = true);
$("#sSave").onclick = () => {
  state.alertOn = draftAlert; state.motion = draftMotion || "calm"; walkerFrame = 0; drawWalker();
  const g = parseFloat($("#sGoal").value); if (g > 0 && g <= 24) state.goalHours = g;
  const changed = draftMode !== state.mode;
  save(); $("#settings").hidden = true;
  if (changed) setMode(draftMode); else { setTab(state.tab); tick(); }
  if (state.alertOn && "Notification" in window && Notification.permission === "default") Notification.requestPermission();
};
const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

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
  const r = indexedDB.open("passmate-chars", 1);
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
  const r = indexedDB.open("passmate-fonts", 1);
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
  setTab((TABSETS[state.mode] || [[""]])[0][0]); tick();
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
  if (/순공/.test(ph)) return "오늘 순공";
  return ph.length > 6 ? ph.slice(0, 6) : ph;
}
function updateTab() {
  const ph = $("#phase").textContent.split("·").pop().trim();
  const t = $("#remain").textContent;
  const h = (t.match(/(\d+)\s*시간/) || [])[1], m = (t.match(/(\d+)\s*분/) || [])[1];
  const lab = shortTabLabel(ph);
  const time = h || m ? `${(+h || 0) * 60 + (+m || 0)}분`
    : (t.match(/D[-+]?\d+|D-DAY/i) || ["0분"])[0];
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
