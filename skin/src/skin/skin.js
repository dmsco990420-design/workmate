// ─────────────────────────────────────────────────────────────
//  바탕화면 스킨 설정 — "핑크 크리스마스" (빈 방 + 따로 놓는 소품)
//  좌표는 모두 1920×1080 기준, 소품의 x·y는 "가운데 아래"(바닥 닿는 곳) 위치예요.
//  z: 앞뒤 순서(클수록 앞). 꾸미기 모드에서 오른쪽 클릭 → 맨 앞으로·맨 뒤로로도 바꿀 수 있어요.
// ─────────────────────────────────────────────────────────────
window.SKIN = {
  name: "짱구네 집",
  stage: { w: 1920, h: 1080 },

  // 배경 (하늘 자리는 비어 있고, 그 뒤로 시간 따라 바뀌는 하늘이 보여요)
  background: "shin_normal.webp",
  backdrop: [],
  view: null, sunlight: null, desk: null,
  // 하늘: 해·달은 그림으로, 구름은 원래 그림의 구름이 천천히 흘러가요
  sky: {
    x: 0, y: 0, w: 1920, h: 700,
    sunSrc: "shin/sun.svg", sunSize: 150, sun: { x0: 150, x1: 1770, yLow: 610, yHigh: 105 },
    moonSrc: "shin/moon.svg", moonSize: 96, moon: { x0: 190, x1: 1730, yLow: 600, yHigh: 115 },
    starSrc: "shin/star.svg",
    picStars: [[150, 110, 26], [330, 260, 18], [470, 70, 22], [760, 150, 20], [1100, 90, 24], [1560, 120, 26], [1760, 300, 18], [1840, 70, 20], [60, 420, 16], [1640, 470, 16]],
    clouds: [
      { src: "shin/cloud1.png", w: 223, y: 135, dur: 900, at: 0.688, bob: 10 },
      { src: "shin/cloud2.png", w: 230, y: 191, dur: 820, at: 0.338, bob: 12 },
      { src: "shin/cloud3.png", w: 88, y: 223, dur: 640, at: 0.608, bob: 14 },
      { src: "shin/cloud4.png", w: 184, y: 118, dur: 760, at: 0.146, bob: 13 },
    ],
  },
  // 배경 버전: 꾸미기에서 일반 · 겨울 중에 골라요 (snow: 눈 내리기, nightLights: 밤에 켜지는 창문 불빛)
  versionOnly: true,
  snowGrow: { start: 0.15, minutes: 45 },   // 겨울 눈: 처음 쌓여 있는 정도 · 거의 다 쌓이기까지 걸리는 분
  versions: [
    { id: "normal", name: "일반", background: "shin_normal.webp", thumb: "shin/ver_normal.jpg", snow: false,
      nightLights: [{ src: "shin_normal_lights.png", x: 431, y: 381, w: 895, h: 340 }] },
    { id: "winter", name: "겨울", background: "shin_winter.webp", thumb: "shin/ver_winter.jpg", snow: true,
      nightLights: [{ src: "shin_winter_lights.png", x: 431, y: 381, w: 895, h: 341 }],
      // 켜 둔 시간이 지날수록 눈이 쌓여요: 길 위(하얗게) · 화면 아래 둔덕
      accum: {
        path: { src: "shin/road_snow.png", x: 0, y: 880, w: 1920, h: 200, max: 0.55 },
        drift: { src: "shin/drift.svg", x: 0, y: 960, w: 1920, h: 120 },
      } },
  ],
  nightLights: [],
  // 밤에 창문 둘레 은은한 빛
  glows: [
    [852, 455, 95, 0.5], [1070, 458, 45, 0.4], [850, 672, 115, 0.5], [1150, 670, 40, 0.4],
    [636, 487, 55, 0.4], [1285, 477, 60, 0.4], [500, 430, 60, 0.3],
  ],

  // 시간대별 색 (하늘 위·아래·구름·밤 정도 / 그림 전체에 덮는 색·진하기)
  time: {
    sky: [
      [0,    "#0d1a45", "#24366e", "#3a4a80", 1],
      [4.6,  "#14245a", "#3a4a86", "#4a5a90", 1],
      [6.0,  "#6f8fd0", "#ffd2bd", "#fde2e2", 0.45],
      [7.4,  "#3fa9f5", "#a6dcfb", "#ffffff", 0],
      [12,   "#38a8f8", "#a8dcfc", "#ffffff", 0],
      [16,   "#4aa9ee", "#c6e2f2", "#fff8f4", 0],
      [17.6, "#7b9bd8", "#ffc6a8", "#ffe2d6", 0.1],
      [18.9, "#4d4f97", "#f19b8f", "#d8a8c0", 0.55],
      [20.2, "#16245a", "#3a4682", "#4a5a90", 0.95],
      [24,   "#0d1a45", "#24366e", "#3a4a80", 1],
    ],
    tint: [
      [0, "#3b4890", 0.5], [5, "#3b4890", 0.48], [6.3, "#f2b8a8", 0.16], [7.8, "#ffffff", 0],
      [16, "#ffffff", 0], [17.4, "#f7b48a", 0.16], [18.7, "#9a6aa8", 0.26], [19.9, "#3b4890", 0.46], [24, "#3b4890", 0.5],
    ],
    viewDim: 0.4,
  },

  windows: [],
  windowDesigns: [],

  // 시계: 학교 건물 시계 자리에 고정 (직접 그린 시계 판 위에 실제 시간 화살표 바늘)
  //  cx·cy: 가운데, r: 판 반지름, hour·minute: 바늘 길이
  clock: { fixed: true, analog: true, face: "shin/clock_face.svg", cx: 924.2, cy: 331.3, r: 30,
           hour: 12, minute: 17.5, hourW: 2.8, minW: 2.0, cap: 2.4, color: "#1d2536", capFill: "#1d2536" },
  clockDesigns: [],

  // 메모 칸: 줄에 맞춰 할 일 4줄 — 지울 수 없고 옮기기·크기·디자인만
  memo: { x: 1700, y: 430, s: 0.92, design: "shin", scale: 1, ruled: true, title: "오늘 할 일", lines: 4 },
  // 메모지 디자인 (area: 글씨 칸, rowH: 줄 간격)
  memoDesigns: [
    { id: "shin", name: "01", src: "memos/mshin.png", w: 310, h: 294.7, area: { x: 18, y: 71.5, w: 278, h: 180.5 }, rowH: 36.1, titleH: 36.1,
      colors: { mt: "#8a6248", mink: "#7a5a46", mck: "#c9a27e", mckon: "#e9bf4f", mph: "#cdb39c", mdone: "#bba38f" }, },
        { id: "board", name: "01", src: "memos/mboard.png", w: 310, h: 268.6, area: { x: 27.6, y: 53.4, w: 254.8, h: 174.8 }, rowH: 34.4, titleH: 37.3 },
    { id: "scallop", name: "05", src: "memos/n_scallop.svg", w: 300, h: 281.2, area: { x: 36.8, y: 57.8, w: 224.5, h: 174.8 }, rowH: 33.8, titleH: 33.8 },
    { id: "spiral", name: "06", src: "memos/n_spiral.svg", w: 300, h: 271.9, area: { x: 23.6, y: 57.8, w: 250.8, h: 174.8 }, rowH: 33.8, titleH: 33.8 },
  ],

  // 비눗방울 아이콘 줄 (가운데 x, 가운데 y, 크기, 간격, 뒤에 반투명 받침, 방울 색)
  //  icon: 방울 안 그림 크기(%), more: 꾸미기 방울 그림
  //  남는 아이콘(icons/shin 폴더): clock·phone·camera·mail·map·chat2·globe2 — 위 apps의 icon 이름만 바꾸면 돼요
  dock: { cx: 960, cy: 1032, size: 70, gap: 8, bar: true, barPad: 0.18, icon: 62, more: "bag.png",
          tints: ["255,214,228", "246,163,193"] },     // 연한 핑크 · 조금 진한 핑크 번갈아

  // 기본 비눗방울 (윈도우 앱에서 오른쪽 클릭 → 다른 프로그램으로 바꿀 수 있어요)
  //  target을 [ ] 안에 여러 개 적으면 앞에서부터 컴퓨터에 있는 걸 찾아서 열어요.
  // 아이콘 그림 묶음 — 꾸미기 · 설정에서 골라요 (dir 폴더에 같은 이름 그림이 있으면 그걸 써요)
  iconSets: [
    { id: "shin", name: "짱구", dir: "shin/", tints: ["255,226,128", "255,241,206"], shadow: "196,150,80", bar: "255,250,236", files: ["folder.png", "globe.png", "chat.png", "note.png", "calc.png", "photo.png", "download.png", "gear.png", "trash.png", "bag.png", "globe2.png", "chat2.png", "clock.png", "phone.png", "camera.png", "mail.png", "map.png", "kitty.png"] },
  ],
  // 바탕화면 아이콘 자리 (왼쪽 위부터 3칸씩)
  deskGrid: { x: 34, y: 40, cw: 100, ch: 108, cols: 3, rows: 9 },
  appsVersion: 4,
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

  // 꾸미기 소품 (w·h: 그림 크기, wall: 벽에 거는 것, floor: 바닥에 까는 것, glow: 밤에 켜지는 불빛)
  // 꾸미기 소품 (새로 그린 그림은 크기를 바꿔도 선 두께가 늘 같아요)
  items: {
    tree: { name: "트리", src: "items/n_tree.svg", w: 346, h: 434, glow: [[173, 37, 115]], s0: 1.0 },
    fireplace: { name: "벽난로", src: "items/n_fireplace.svg", w: 240, h: 462, glow: [[120, 373, 160], [170, 185, 40]], s0: 1.2 },
    stairs: { name: "계단", src: "items/n_stairs.svg", w: 512, h: 348, s0: 1.0 },
    sofa: { name: "소파", src: "items/n_sofa.svg", w: 312, h: 201, s0: 1.0 },
    table: { name: "테이블", src: "items/n_table.svg", w: 254, h: 115, s0: 0.85 },
    rug: { name: "러그", src: "items/n_rug.svg", w: 366, h: 144, floor: true, s0: 1.1 },
    gift_a: { name: "선물 상자", src: "items/n_gift_a.svg", w: 94, h: 107, s0: 1.1 },
    gift_b: { name: "분홍 선물 상자", src: "items/n_gift_b.svg", w: 94, h: 107, s0: 1.1 },
    curtain: { name: "커튼", src: "items/n_curtain.svg", w: 78, h: 196, wall: true, s0: 1.0 },
    star: { name: "별", src: "items/n_star.svg", w: 112, h: 107, wall: true, glow: [[56, 59, 90]], s0: 0.6 },
    stocking: { name: "양말", src: "items/n_stocking.svg", w: 90, h: 164, wall: true, s0: 0.7 },
    stocking2: { name: "양말 2", src: "items/n_stocking2.svg", w: 90, h: 164, wall: true, s0: 0.7 },
    wreath: { name: "리스", src: "items/n_wreath.svg", w: 150, h: 154, wall: true, s0: 0.8 },
    garland: { name: "가랜드", src: "items/n_garland.svg", w: 344, h: 80, wall: true, s0: 1.0 },
    candles: { name: "촛불", src: "items/n_candles.svg", w: 146, h: 144, glow: [[33, 49, 40], [73, 23, 44], [113, 61, 38]], s0: 0.7 },
    lamp: { name: "스탠드", src: "items/n_lamp.svg", w: 98, h: 298, glow: [[49, 41, 120]], s0: 0.9 },
    snowman: { name: "눈사람", src: "items/n_snowman.svg", w: 114, h: 195, s0: 0.8 },
    teddy: { name: "곰인형", src: "items/n_teddy.svg", w: 130, h: 166, s0: 0.8 },
    tape: { name: "마스킹테이프", src: "items/n_tape.svg", w: 120, h: 34, wall: true, s0: 0.8 },
  },

  // 서랍에서 그냥 눌렀을 때 놓이는 높이 (바닥 물건 / 벽 물건 / 서 있는 물건)와 가로 범위, 올린 사진 자리
  drop: { floor: 900, wall: 330, stand: 880, x0: 700, x1: 1300, upX: 1730, upY: 840 },

  // 처음 배치 (직접 맞춘 구도) — 꾸미기에서 옮긴 뒤 "배치 복사"로 다시 바꿀 수 있어요
  layoutVersion: 18,
  layout: [],
};
