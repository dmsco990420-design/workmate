// ─────────────────────────────────────────────────────────────
//  먼작귀 바탕화면 — 동굴에서 보는 밤하늘 (일반 · 겨울)
//  좌표는 모두 1920×1080 기준이에요.
// ─────────────────────────────────────────────────────────────
window.SKIN = {
  name: "먼작귀",
  stage: { w: 1920, h: 1080 },

  // 배경: 낮 그림(background) 위에 밤 그림(nightBackground)이 시간 따라 서서히 겹쳐져요
  //  동굴 밖 하늘 자리는 비어 있고, 그 뒤로 시간대별 하늘 · 반짝이는 별 · 달이 보여요
  background: "mjk_normal_day.webp",
  nightBackground: "mjk_normal_night.webp",
  backdrop: [],
  view: null, sunlight: null, desk: null,
  sky: {
    x: 0, y: 0, w: 1920, h: 720,
    hideSun: true,              // 해는 없이
    moonSrc: "mjk/moon.png", moonSize: 200, moonGlow: false,
    moon: { x0: 1142, x1: 1142, yLow: 255, yHigh: 255 },   // 달은 원래 그림 자리 그대로 (밤에만)
    randomStars: 0,             // 별은 원래 그림 자리 그대로 반짝반짝
    starSrc: "mjk/star.svg",
    clouds: [],
    picStars: [[679,242,8.9],[770,212,9.5],[987,244,9.5],[870,308,9.5],[537,324,7.2],[1318,333,9.2],[616,367,9.3],[750,379,9.5],[1394,274,7.9],[1013,415,9.3],[392,424,8.7],[1385,392,8.3],[1311,458,8.4],[665,509,8.6],[908,372,6.8],[845,528,8.6],[964,212,7.3],[617,189,7.1],[756,296,6.6],[997,348,6.4],[537,307,6.6],[734,262,6.3],[544,437,6.5],[474,370,7.4],[736,213,6.9],[1249,363,6.8],[976,185,6.2],[801,427,6.4],[932,319,6.6],[823,213,6.3],[571,315,6.0],[494,288,6.0],[512,267,6.0],[1287,422,6.0],[934,447,6.2],[741,170,6.3],[750,328,6.3],[700,326,5.9],[593,314,5.8],[704,284,6.5],[998,382,5.3],[894,551,6.1],[991,151,5.7],[1266,497,5.7],[874,394,6.5],[444,381,6.0],[1444,450,5.3],[550,231,5.9],[735,314,5.0],[731,352,5.4],[1571,463,5.9],[1007,475,5.2],[1261,401,5.0],[819,173,5.8],[1335,282,5.4],[1279,357,4.9],[1314,265,5.1],[1308,270,4.6],[1013,161,5.1],[700,309,5.1],[460,352,4.5],[1294,226,5.0],[552,324,4.5],[1334,237,4.9],[480,404,4.7],[1010,490,4.7],[1348,256,4.4],[557,283,5.1],[877,356,4.6],[650,244,3.8],[924,316,4.3],[624,212,4.9],[1462,312,4.2],[630,209,4.7],[1460,324,4.4],[355,464,3.7],[558,238,3.9],[716,566,3.5],[1554,404,3.9],[1510,360,3.6],[948,286,3.8],[736,175,3.5],[1483,323,3.5],[996,156,3.5],[922,290,3.5],[563,235,3.5],[1474,330,3.5],[1513,405,3.5],[1464,358,3.5],[590,217,3.5],[789,220,4.1],[877,276,4.3],[778,166,3.5],[714,325,3.5],[704,274,3.5],[1375,471,3.5],[742,216,3.5],[667,290,3.5],[1395,482,3.5],[1290,307,3.5],[1063,408,3.5],[582,303,3.5],[517,400,3.5],[432,515,3.5]],
  },
  // 저작권 안내 (꾸미기 · 설정의 '정보'와 작업 표시줄 아이콘 메뉴의 '저작권 안내'에 보여요)
  about: [
    "먼작귀 — 먼가 작고 귀여운 녀석 (ちいかわ · Chiikawa)",
    "원작자: 나가노 (ナガノ · Nagano)",
    "먼작귀와 관련된 이름 · 캐릭터 · 그림의 저작권은 나가노 / chiikawa committee에 있어요.",
    "Chiikawa created by Nagano. ©nagano / chiikawa committee. All rights reserved.",
    "이 프로그램은 공식 제품이 아닌 팬 제작물이에요.",
  ],
  // 배경 버전: 꾸미기에서 일반 · 겨울 중에 골라요
  versionOnly: true,
  versions: [
    { id: "normal", name: "일반", background: "mjk_normal_day.webp", nightBackground: "mjk_normal_night.webp", thumb: "mjk/ver_normal.jpg" },
    { id: "winter", name: "겨울", background: "mjk_winter_day.webp", nightBackground: "mjk_winter_night.webp", thumb: "mjk/ver_winter.jpg" },
  ],
  nightLights: [],
  glows: [],

  // 시간대별 하늘 (위 · 아래 · (안 씀) · 밤 정도) / 그림 전체에 덮는 색 · 진하기
  //  밤 하늘 색은 원래 그림의 하늘 색 그대로예요
  time: {
    sky: [
      [0,    "#203253", "#546587", "#3a4a80", 1],
      [4.8,  "#203253", "#546587", "#4a5a90", 1],
      [6.2,  "#4a5fa8", "#e6b9b6", "#fde2e2", 0.5],
      [7.6,  "#62b0e8", "#c6e6f8", "#ffffff", 0],
      [12,   "#5aaceb", "#c2e4f8", "#ffffff", 0],
      [16.2, "#62aee4", "#cfe6f2", "#fff8f4", 0],
      [17.7, "#6d8fd4", "#f3c3aa", "#ffe2d6", 0.15],
      [19.0, "#2f3a86", "#8a6aa6", "#d8a8c0", 0.6],
      [20.2, "#1f3054", "#4f6086", "#4a5a90", 0.97],
      [24,   "#203253", "#546587", "#3a4a80", 1],
    ],
    tint: [
      [0, "#ffffff", 0], [5.6, "#ffffff", 0], [6.4, "#f2b8a8", 0.1], [7.6, "#ffffff", 0],
      [16.4, "#ffffff", 0], [17.8, "#f7b48a", 0.12], [19.1, "#9a6aa8", 0.12], [20.2, "#ffffff", 0], [24, "#ffffff", 0],
    ],
    viewDim: 0,
  },

  windows: [],
  windowDesigns: [],

  // 시계 없음
  clock: null,
  clockDesigns: [],

  // 메모지 없음
  memo: null,
  memoDesigns: [],

  // 아이콘 줄 (가운데 x, 가운데 y, 크기, 간격, 뒤에 반투명 받침)
  //  아이콘 그림은 새로 받으면 icons 폴더에 넣고 아래 iconSets를 바꿔요 (지금은 기본 모양)
  dock: { cx: 960, cy: 1032, size: 70, gap: 8, bar: true, barPad: 0.18, icon: 58, more: "bag.svg" },

  iconSets: [
    { id: "basic", name: "기본", dir: "basic/", tints: ["236,242,252"], shadow: "30,45,80", bar: "235,242,255",
      files: ["folder.svg", "globe.svg", "chat.svg", "note.svg", "calc.svg", "photo.svg", "download.svg", "gear.svg", "trash.svg", "desk.svg", "bag.svg"] },
  ],
  // 바탕화면 아이콘 자리 (왼쪽 위부터 3칸씩)
  deskGrid: { x: 34, y: 40, cw: 100, ch: 108, cols: 3, rows: 9 },
  appsVersion: 1,
  apps: [
    { name: "내 폴더", icon: "folder.svg", target: "%USERPROFILE%" },
    { name: "인터넷", icon: "globe.svg", target: [
        "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe",
        "%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe",
        "%LOCALAPPDATA%\\Google\\Chrome\\Application\\chrome.exe",
        "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe",
        "%ProgramFiles%\\Naver\\Naver Whale\\Application\\whale.exe",
        "find:chrome|whale|웨일|edge|firefox",
        "https://www.google.com" ] },
    { name: "카카오톡", icon: "chat.svg", target: [
        "%ProgramFiles(x86)%\\Kakao\\KakaoTalk\\KakaoTalk.exe",
        "%ProgramFiles%\\Kakao\\KakaoTalk\\KakaoTalk.exe",
        "%LOCALAPPDATA%\\Kakao\\KakaoTalk\\KakaoTalk.exe",
        "find:카카오톡|kakaotalk" ] },
    { name: "메모장", icon: "note.svg", target: "notepad.exe" },
    { name: "계산기", icon: "calc.svg", target: "calc.exe" },
    { name: "사진", icon: "photo.svg", target: "%USERPROFILE%\\Pictures" },
    { name: "다운로드", icon: "download.svg", target: ["shell:Downloads", "%USERPROFILE%\\Downloads"] },
    { name: "설정", icon: "gear.svg", target: "ms-settings:" },
    { name: "휴지통", icon: "trash.svg", target: "shell:RecycleBinFolder" },
    // 바탕화면 보관함: 누르면 바탕화면의 모든 파일·폴더가 보이고, 파일·폴더를 끌어 놓으면 바탕화면에 생겨요
    { name: "바탕화면", icon: "desk.svg", special: "desktop" },
  ],

  // 꾸미기 소품 없음
  items: {},

  drop: { floor: 900, wall: 330, stand: 735, x0: 500, x1: 1400, upX: 1600, upY: 760 },

  layoutVersion: 1,
  layout: [],
};
