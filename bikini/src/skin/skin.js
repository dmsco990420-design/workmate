// ─────────────────────────────────────────────────────────────
//  바탕화면 스킨 설정 — "핑크 크리스마스" (빈 방 + 따로 놓는 소품)
//  좌표는 모두 1920×1080 기준, 소품의 x·y는 "가운데 아래"(바닥 닿는 곳) 위치예요.
//  z: 앞뒤 순서(클수록 앞). 꾸미기 모드에서 오른쪽 클릭 → 맨 앞으로·맨 뒤로로도 바꿀 수 있어요.
// ─────────────────────────────────────────────────────────────
window.SKIN = {
  name: "비키니시티",
  stage: { w: 1920, h: 1080 },

  // 배경: 낮 그림(background) 위에 밤 그림(nightBackground)이 시간 따라 서서히 겹쳐져요
  //  하늘 자리는 비어 있고, 그 뒤로 시간대별 물빛 하늘이 보여요
  background: "sea_day.webp",
  nightBackground: "sea_night.webp",
  backdrop: [],
  view: null, sunlight: null, desk: null,
  sky: {
    x: 0, y: 0, w: 1920, h: 640,
    hideSunMoon: true,          // 해 · 달은 없이
    randomStars: 0,             // 별은 원래 그림 자리 그대로
    starSrc: "sea/star.svg",
    clouds: [],                 // 구름 없이
    picStars: [[45, 7, 12.0], [1215, 8, 17.4], [1684, 11, 18.0], [1472, 11, 12.0], [845, 35, 18.0], [616, 38, 16.2], [1550, 40, 16.2], [867, 46, 16.2], [682, 49, 14.4], [1451, 49, 12.0], [763, 52, 18.0], [1167, 53, 9.6], [1634, 75, 15.6], [866, 74, 6.6], [1020, 83, 7.2], [630, 89, 7.2], [512, 92, 7.2], [1129, 103, 9.6], [410, 113, 6.6], [410, 117, 7.8], [1150, 123, 10.2], [137, 128, 16.2], [1089, 131, 17.4], [1491, 133, 18.0], [412, 132, 8.4], [796, 133, 18.0], [1200, 133, 7.2], [298, 139, 7.2], [662, 141, 16.8], [1527, 150, 14.4], [535, 155, 6.6], [601, 155, 11.4], [1473, 168, 12.0], [1895, 169, 7.8], [1898, 169, 6.6], [1891, 171, 6.6], [1889, 173, 12.0], [1752, 177, 18.0], [1057, 192, 9.6], [761, 199, 15.0], [600, 204, 15.6], [1445, 209, 8.4], [73, 215, 14.4], [186, 215, 13.2], [467, 214, 8.4], [771, 224, 11.4], [1195, 228, 12.6], [1902, 234, 8.4], [1468, 241, 11.4], [718, 255, 17.4], [132, 260, 14.4], [1110, 273, 16.8], [238, 273, 8.4], [1616, 280, 14.4], [40, 283, 15.0], [1454, 286, 18.0], [1541, 291, 15.0], [1152, 298, 18.0], [109, 307, 10.2], [614, 309, 16.2], [386, 320, 12.0], [1594, 327, 8.4], [305, 331, 13.2], [778, 331, 12.0], [808, 346, 15.6], [1569, 344, 10.2], [1143, 353, 9.0], [161, 355, 9.0], [1773, 373, 7.2], [542, 374, 6.6], [189, 379, 17.4], [1875, 379, 10.8], [237, 382, 12.0], [1603, 391, 15.6], [1500, 396, 18.0], [31, 413, 8.4], [325, 421, 8.4], [852, 424, 8.4], [150, 434, 12.0], [1792, 440, 12.6], [763, 442, 15.6], [425, 448, 11.4], [1072, 449, 7.2], [1468, 469, 10.2], [1541, 489, 10.2], [1696, 489, 11.4], [1889, 491, 13.8], [392, 533, 9.0], [1691, 540, 9.0]],
  },
  // 하늘에 떠 있는 꽃: 천천히 둥둥 (dx · dy: 움직이는 거리, rot: 살짝 기울기, dur: 한 번 오가는 초)
  floaters: [
    // x0 → x1 · y0 → y1: 오가는 범위(px), rot: 살짝 기울기, dur: 세로로 한 번 오가는 초 (가로는 조금 더 느리게)
    { src: "sea/f1.png", x: 126, y: 0, w: 474, h: 230, x0: -16, x1: 16, y0: 0, y1: -24, rot: 0, dur: 6.5, delay: 0 },
    { src: "sea/f2.png", x: 492, y: 347, w: 166, h: 139, x0: -18, x1: 18, y0: 12, y1: -18, rot: 7, dur: 5.5, delay: 2 },
    { src: "sea/f3.png", x: 1540, y: 0, w: 380, h: 440, x0: 0, x1: 20, y0: 0, y1: -24, rot: 0, dur: 7, delay: 4 },
  ],
  // 집에서 올라가는 거품: x · y = 나오는 곳, every = 몇 ms마다 하나, dur = 꼭대기까지 초, min · max = 크기
  bubbles: [
    { x: 962, y: 462, every: 380, dur: 12, min: 10, max: 26, spread: 34, drift: 80 },
    { x: 1303, y: 557, every: 380, dur: 13, min: 10, max: 26, spread: 34, drift: 80 },
  ],
  versionOnly: true,
  versions: [
    { id: "normal", name: "기본", background: "sea_day.webp", nightBackground: "sea_night.webp", thumb: "sea/ver_normal.jpg" },
  ],
  nightLights: [],
  glows: [],

  // 시간대별 물빛 하늘 (위 · 아래 · (안 씀) · 밤 정도) / 그림 전체에 덮는 색 · 진하기
  time: {
    sky: [
      [0,    "#070c35", "#00195e", "#3a4a80", 1],
      [4.8,  "#0a1440", "#0a2466", "#4a5a90", 1],
      [6.2,  "#4a5fa8", "#c9a6c8", "#fde2e2", 0.5],
      [7.6,  "#5cbcec", "#a3defa", "#ffffff", 0],
      [12,   "#56b8ec", "#a6dffa", "#ffffff", 0],
      [16.2, "#5ab4e6", "#b8e2f4", "#fff8f4", 0],
      [17.7, "#6d8fd4", "#f3bfb2", "#ffe2d6", 0.15],
      [19.0, "#2f3a86", "#8a6aa6", "#d8a8c0", 0.6],
      [20.2, "#0b1442", "#0a2262", "#4a5a90", 0.97],
      [24,   "#070c35", "#00195e", "#3a4a80", 1],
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

  // 비눗방울 아이콘 줄 (가운데 x, 가운데 y, 크기, 간격, 뒤에 반투명 받침, 방울 색)
  //  icon: 방울 안 그림 크기(%), more: 꾸미기 방울 그림
  //  남는 아이콘(icons/shin 폴더): clock·phone·camera·mail·map·chat2·globe2 — 위 apps의 icon 이름만 바꾸면 돼요
  dock: { cx: 960, cy: 1032, size: 70, gap: 8, bar: true, barPad: 0.18, icon: 62, more: "bag.png", frame: "sea/dockbubble.png",
          tints: ["255,214,228", "246,163,193"] },     // 연한 핑크 · 조금 진한 핑크 번갈아

  // 기본 비눗방울 (윈도우 앱에서 오른쪽 클릭 → 다른 프로그램으로 바꿀 수 있어요)
  //  target을 [ ] 안에 여러 개 적으면 앞에서부터 컴퓨터에 있는 걸 찾아서 열어요.
  // 아이콘 그림 묶음 — 꾸미기 · 설정에서 골라요 (dir 폴더에 같은 이름 그림이 있으면 그걸 써요)
  iconSets: [
    { id: "bikini", name: "비키니시티", dir: "bikini/", tints: ["255,255,255"], shadow: "40,90,150", bar: "235,248,255",
      files: ["folder.png", "globe.png", "chat.png", "note.png", "calc.png", "photo.png", "download.png", "gear.png", "trash.png", "kitty.png", "bag.png"] },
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
