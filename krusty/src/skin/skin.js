// ─────────────────────────────────────────────────────────────
//  집게리아 바탕화면 — 계산대 장면 (낮 · 노을 · 밤)
//  메뉴판 = TO-DO LIST 메모, 계산기 = 번 돈 · 퇴근까지 (학생: 공부한 시간 · 수업 남은 시간)
//  간판 · 손님 말풍선 · 책(퇴근 일지 / 공부 일지) · 파란 물고기에게 물어보기 → krusty.js (장면은 scene.js)
//  좌표는 모두 1920×1080 기준이에요.
// ─────────────────────────────────────────────────────────────
window.SKIN = {
  name: "집게리아 바탕화면",
  stage: { w: 1920, h: 1080 },

  background: "krusty/img/day.webp",
  backdrop: [],
  view: null, sunlight: null, desk: null, sky: null,
  scene: { type: "krusty" },
  // 저작권 안내 (처음 켰을 때 한 번, 꾸미기 · 설정의 '정보'와 작업 표시줄 아이콘 메뉴의 '저작권 안내'에 보여요)
  about: [
    "스폰지밥 네모바지 (SpongeBob SquarePants)",
    "원작자: 스티븐 힐런버그 (Stephen Hillenburg)",
    "스폰지밥과 관련된 이름 · 캐릭터 · 그림의 저작권은 Viacom International Inc.(Nickelodeon)에 있어요.",
    "SpongeBob SquarePants created by Stephen Hillenburg. © Viacom International Inc. All rights reserved.",
    "이 프로그램은 공식 제품이 아닌 팬 제작물이에요.",
  ],
  versionOnly: true,
  versions: [
    { id: "normal", name: "기본", background: "krusty/img/day.webp", thumb: "krusty/ver_normal.jpg" },
  ],
  nightLights: [],
  glows: [],

  // 시간대 색은 장면이 직접 그려요 — 덮는 색 없음
  time: {
    sky: [[0, "#000000", "#000000", "#000000", 0], [24, "#000000", "#000000", "#000000", 0]],
    tint: [[0, "#ffffff", 0], [24, "#ffffff", 0]],
    viewDim: 0,
  },

  windows: [],
  windowDesigns: [],
  clock: null,          // 시계 · 메모는 장면(krusty.js)이 그려요
  clockDesigns: [],
  memo: null,
  memoDesigns: [],

  // 비눗방울 아이콘 줄 (가운데 x, 가운데 y, 크기, 간격, 뒤에 반투명 받침)
  dock: { cx: 960, cy: 1032, size: 70, gap: 8, bar: true, barPad: 0.18, icon: 62, more: "bag.png" },
  // 아이콘 그림 묶음 (비키니시티)
  iconSets: [
    { id: "bikini", name: "비키니시티", dir: "bikini/", tints: ["255,255,255"], shadow: "40,90,150", bar: "235,248,255",
      files: ["folder.png", "globe.png", "chat.png", "note.png", "calc.png", "photo.png", "download.png", "gear.png", "trash.png", "kitty.png", "bag.png"] },
  ],
  // 바탕화면 아이콘 자리 (왼쪽 위부터 3칸씩)
  deskGrid: { x: 34, y: 40, cw: 100, ch: 108, cols: 3, rows: 9 },
  appsVersion: 1,
  apps: [
    { name: "내 폴더", icon: "folder.png", target: "%USERPROFILE%" },
    { name: "인터넷", icon: "globe.png", target: [
        "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe",
        "%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe",
        "%LOCALAPPDATA%\\Google\\Chrome\\Application\\chrome.exe",
        "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe",
        "%ProgramFiles%\\Naver\\Naver Whale\\Application\\whale.exe",
        "find:chrome|whale|웨일|edge|firefox",
        "https://www.google.com" ] },
    { name: "카카오톡", icon: "chat.png", target: [
        "%ProgramFiles(x86)%\\Kakao\\KakaoTalk\\KakaoTalk.exe",
        "%ProgramFiles%\\Kakao\\KakaoTalk\\KakaoTalk.exe",
        "%LOCALAPPDATA%\\Kakao\\KakaoTalk\\KakaoTalk.exe",
        "find:카카오톡|kakaotalk" ] },
    { name: "메모장", icon: "note.png", target: "notepad.exe" },
    { name: "계산기", icon: "calc.png", target: "calc.exe" },
    { name: "사진", icon: "photo.png", target: "%USERPROFILE%\\Pictures" },
    { name: "다운로드", icon: "download.png", target: ["shell:Downloads", "%USERPROFILE%\\Downloads"] },
    { name: "설정", icon: "gear.png", target: "ms-settings:" },
    { name: "휴지통", icon: "trash.png", target: "shell:RecycleBinFolder" },
    // 바탕화면 보관함: 누르면 바탕화면의 모든 파일·폴더가 보이고, 파일·폴더를 끌어 놓으면 바탕화면에 생겨요
    { name: "바탕화면", icon: "kitty.png", special: "desktop" },
  ],

  items: {},
  drop: { floor: 900, wall: 330, stand: 735, x0: 500, x1: 1400, upX: 1600, upY: 760 },
  layoutVersion: 1,
  layout: [],
};
