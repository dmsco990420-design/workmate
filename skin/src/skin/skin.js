// ─────────────────────────────────────────────────────────────
//  바탕화면 스킨 설정 — "핑크 크리스마스" (빈 방 + 따로 놓는 소품)
//  좌표는 모두 1920×1080 기준, 소품의 x·y는 "가운데 아래"(바닥 닿는 곳) 위치예요.
//  z: 앞뒤 순서(클수록 앞). 꾸미기 모드에서 오른쪽 클릭 → 맨 앞으로·맨 뒤로로도 바꿀 수 있어요.
// ─────────────────────────────────────────────────────────────
window.SKIN = {
  name: "핑크 크리스마스",
  stage: { w: 1920, h: 1080 },

  // 빈 방 (벽 꽃무늬 · 바닥) — 가구·창문·캐릭터는 모두 따로 놓는 소품/칸
  background: "room.webp",
  backdrop: [],
  sky: null, view: null, sunlight: null, desk: null,
  glows: [],

  // 시간대별 색 (하늘 위·아래·구름·밤 정도 / 방 색·진하기)
  time: {
    sky: [
      [0,    "#2c3163", "#5a5389", "#7a76a6", 1],
      [4.6,  "#323870", "#625b92", "#7a76a6", 1],
      [6.0,  "#8f8fc2", "#f6c9c4", "#fbe1e3", 0.45],
      [7.4,  "#bcd9ef", "#f8e1ea", "#ffffff", 0],
      [12,   "#b4d6ef", "#f6e3ec", "#ffffff", 0],
      [16,   "#c9d7ec", "#f9dfd8", "#fff8f8", 0],
      [17.6, "#e6b6c4", "#f9d2b6", "#fde3e3", 0.1],
      [18.9, "#7f74a8", "#e7a7b6", "#d4b3c9", 0.55],
      [20.2, "#363b6f", "#625a8f", "#7a76a6", 0.95],
      [24,   "#2c3163", "#5a5389", "#7a76a6", 1],
    ],
    tint: [
      [0, "#6a5f9c", 0.44], [5, "#6a5f9c", 0.42], [6.3, "#f2c2b8", 0.12], [7.8, "#ffffff", 0],
      [16, "#ffffff", 0], [17.4, "#f7c49a", 0.12], [18.7, "#bf8aab", 0.22], [19.9, "#6a5f9c", 0.41], [24, "#6a5f9c", 0.44],
    ],
    viewDim: 0.4,                     // 밤에 창밖 풍경이 어두워지는 정도
  },

  // 창문 칸: 지울 수 없고 옮기기·크기·디자인만 바꿔요 (꾸미기에서 더블클릭 → 디자인 고르기)
  //  w: 창문 너비(화면 기준), side: 선 두께를 맞춘 그림 (L/R), design: 처음 디자인 번호
  windows: [
    { id: "winL", side: "L", w: 182, x: 950, y: 525, s: 0.700, design: "01", back: true, moon: true },
    { id: "winR", side: "R", w: 209, x: 1217, y: 568, s: 0.739, design: "01", back: true, sun: true },
  ],
  // 창문 디자인 10종 — windows/w번호_L.png · _R.png · _glass.png(하늘이 보일 유리 칸)
  windowDesigns: [
    { id: "01", iw: 255, ih: 383, cw: 243 },
    { id: "02", iw: 254, ih: 383, cw: 242 },
    { id: "03", iw: 255, ih: 383, cw: 243 },
    { id: "04", iw: 254, ih: 383, cw: 242 },
    { id: "05", iw: 255, ih: 383, cw: 243 },
    { id: "06", iw: 255, ih: 382, cw: 243 },
    { id: "07", iw: 254, ih: 382, cw: 242 },
    { id: "08", iw: 263, ih: 392, cw: 251 },
    { id: "09", iw: 270, ih: 382, cw: 258 },
    { id: "10", iw: 255, ih: 382, cw: 243 },
  ],

  // 시계 칸: 그림 위에 실제 시간 바늘 — 지울 수 없고 옮기기·크기·디자인만
  clock: { x: 1136, y: 867, s: 0.660, z: 1089, design: "06", analog: true, color: "#682A20", secColor: "#EE6C93" },
  // 시계 디자인 (cx·cy: 바늘 가운데, r: 눈금까지 거리, hour·minute·second: 바늘 길이)
  clockDesigns: [
    { id: "01", name: "키티 얼굴", src: "clocks/c01.png", w: 263.5, h: 220.5, cx: 131.3, cy: 81.4, r: 37.4, hour: 27.0, minute: 36.7, second: 37.4, hourW: 4.04, minW: 3.65, cap: 3.3, color: "#B04F4E" },
    { id: "02", name: "자명종", src: "clocks/c02.png", w: 263.5, h: 233.7, cx: 131.2, cy: 92.8, r: 35.3, hour: 25.4, minute: 34.6, second: 35.3, hourW: 4.01, minW: 3.63, cap: 3.3, color: "#92403A" },
    { id: "06", name: "스노우볼", src: "clocks/c06.png", w: 263.5, h: 223.3, cx: 132.7, cy: 57.2, r: 42.7, hour: 30.8, minute: 41.9, second: 42.7, hourW: 3.94, minW: 3.57, cap: 3.2, color: "#7F352C" },
    { id: "09", name: "액자 시계", src: "clocks/c09.png", w: 263.5, h: 227.5, cx: 130.5, cy: 80.5, r: 34.6, hour: 24.9, minute: 33.9, second: 34.6, hourW: 3.78, minW: 3.42, cap: 3.1, color: "#7F332A" },
    { id: "10", name: "리본 탁상시계", src: "clocks/c10.png", w: 263.5, h: 191.4, cx: 98.4, cy: 52.8, r: 28.6, hour: 20.6, minute: 28.0, second: 28.6, hourW: 3.31, minW: 3.0, cap: 3.1, color: "#B95352" },
  ],

  // 메모 칸: 줄에 맞춰 할 일 4줄 — 지울 수 없고 옮기기·크기·디자인만
  memo: { x: 651, y: 495, s: 0.712, design: "board", scale: 1, ruled: true, title: "오늘 할 일", lines: 4 },
  // 메모지 디자인 (area: 글씨 칸, rowH: 줄 간격)
  memoDesigns: [
    { id: "board", name: "01", src: "memos/mboard.png", w: 306.9, h: 232.2, area: { x: 21.9, y: 29.3, w: 266.8, h: 177.0 }, rowH: 34.2, titleH: 34.2 },
    { id: "01", src: "memos/m01.png", w: 311.5, h: 267.4, area: { x: 19.6, y: 47.0, w: 272.2, h: 184.5 }, rowH: 35.7, titleH: 35.7 },
    { id: "02", src: "memos/m02.png", w: 311.2, h: 285.0, area: { x: 31.9, y: 61.9, w: 245.4, h: 178.3 }, rowH: 34.5, titleH: 34.5 },
    { id: "05", src: "memos/m05.png", w: 310.4, h: 253.0, area: { x: 23.7, y: 34.1, w: 260.3, h: 177.2 }, rowH: 34.2, titleH: 34.2 },
    { id: "07", src: "memos/m07.png", w: 311.9, h: 280.2, area: { x: 19.7, y: 50.9, w: 270.5, h: 181.7 }, rowH: 35.1, titleH: 35.1 },
    { id: "10", src: "memos/m10.png", w: 311.1, h: 280.6, area: { x: 24.0, y: 64.6, w: 252.8, h: 169.8 }, rowH: 32.8, titleH: 32.8 },
  ],

  // 비눗방울 아이콘 줄 (가운데 x, 가운데 y, 크기, 간격, 뒤에 반투명 받침, 방울 색)
  //  icon: 방울 안 그림 크기(%), more: 꾸미기 방울 그림
  //  남는 아이콘(icons 폴더): clock·phone·camera·mail·map·kitty·chat2·globe2 — 위 apps의 icon 이름만 바꾸면 돼요
  dock: { cx: 960, cy: 1032, size: 70, gap: 8, bar: true, barPad: 0.18, icon: 52, more: "bag.png",
          tints: ["255,214,228", "246,163,193"] },     // 연한 핑크 · 조금 진한 핑크 번갈아

  // 기본 비눗방울 (윈도우 앱에서 오른쪽 클릭 → 다른 프로그램으로 바꿀 수 있어요)
  //  target을 [ ] 안에 여러 개 적으면 앞에서부터 컴퓨터에 있는 걸 찾아서 열어요.
  appsVersion: 3,
  apps: [
    { name: "내 폴더", icon: "folder.png", target: "%USERPROFILE%" },
    { name: "인터넷", icon: "globe.png", target: [
        "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe",
        "%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe",
        "%LOCALAPPDATA%\\Google\\Chrome\\Application\\chrome.exe",
        "https://www.google.com" ] },
    { name: "카카오톡", icon: "chat.png", target: [
        "%ProgramFiles(x86)%\\Kakao\\KakaoTalk\\KakaoTalk.exe",
        "%ProgramFiles%\\Kakao\\KakaoTalk\\KakaoTalk.exe",
        "%LOCALAPPDATA%\\Kakao\\KakaoTalk\\KakaoTalk.exe" ] },
    { name: "메모장", icon: "note.png", target: "notepad.exe" },
    { name: "계산기", icon: "calc.png", target: "calc.exe" },
    { name: "사진", icon: "photo.png", target: "%USERPROFILE%\\Pictures" },
    { name: "다운로드", icon: "download.png", target: "%USERPROFILE%\\Downloads" },
    { name: "설정", icon: "gear.png", target: "ms-settings:" },
    { name: "휴지통", icon: "trash.png", target: "shell:RecycleBinFolder" },
  ],

  // 꾸미기 소품 (w·h: 그림 크기, wall: 벽에 거는 것, floor: 바닥에 까는 것, glow: 밤에 켜지는 불빛)
  items: {
    stairs3:       { name: "계단", src: "items/stairs3.png", w: 768, h: 553, s0: 0.678 },
    tree3:         { name: "리본 트리", src: "items/tree3.png", w: 665, h: 844, glow: [[355, 75, 120]], s0: 0.522 },
    fireplace2:    { name: "벽난로", src: "items/fireplace2.png", w: 318, h: 564, glow: [[152, 468, 160], [246, 238, 45]], s0: 0.843 },
    sofa3:         { name: "키티 소파", src: "items/sofa3.png", w: 534, h: 341, s0: 0.596 },
    rug3:          { name: "물방울 러그", src: "items/rug3.png", w: 646, h: 246, floor: true, s0: 0.574 },
    kitty:         { name: "키티", src: "items/kitty.png", w: 384, h: 479, s0: 0.525 },
    gift1:         { name: "선물 상자", src: "items/gift1.png", w: 260, h: 286, s0: 0.426 },
    gift2:         { name: "큰 선물 상자", src: "items/gift2.png", w: 364, h: 384, s0: 0.304 },
    tree2:         { name: "트리 (별 따로)", src: "items/tree2.png", w: 372, h: 430, s0: 0.528 },
    star:          { name: "별", src: "items/star.png", w: 356, h: 343, wall: true, glow: [[178, 175, 170]], s0: 0.231 },
    frame:         { name: "액자", src: "items/frame.png", w: 348, h: 327, wall: true, s0: 0.301 },
    curtain:       { name: "커튼", src: "items/curtain.png", w: 179, h: 440, wall: true, s0: 0.440 },
    sofa2:         { name: "빈 소파", src: "items/sofa2.png", w: 470, h: 313, s0: 0.528 },
    table2:        { name: "테이블", src: "items/table2.png", w: 372, h: 167, s0: 0.462 },
    rug2:          { name: "분홍 러그", src: "items/rug2.png", w: 489, h: 195, floor: true, s0: 0.660 },
    stocking1:     { name: "양말", src: "items/stocking1.png", w: 253, h: 413, wall: true, s0: 0.231 },
    stocking2:     { name: "양말 2", src: "items/stocking2.png", w: 238, h: 407, wall: true, s0: 0.231 },
    tape:          { name: "마스킹테이프", src: "items/tape.png", w: 343, h: 154, wall: true, s0: 0.297 },
    tree:     { name: "작은 트리", src: "items/tree.svg", w: 230, h: 330, glow: [[115, 32, 60], [115, 190, 110]] },
    gift:     { name: "선물 상자", src: "items/gift.svg", w: 140, h: 140 },
    wreath:   { name: "리스", src: "items/wreath.svg", w: 160, h: 170, wall: true },
    stocking: { name: "작은 양말", src: "items/stocking.svg", w: 110, h: 160, wall: true },
    garland:  { name: "가랜드", src: "items/garland.svg", w: 440, h: 120, wall: true,
                glow: [[80, 66, 26], [150, 86, 26], [220, 93, 26], [290, 86, 26], [360, 66, 26]] },
    sofa:     { name: "하트 소파", src: "items/sofa.svg", w: 330, h: 230 },
    teatable: { name: "티 테이블", src: "items/teatable.svg", w: 190, h: 160 },
    rug:      { name: "점 러그", src: "items/rug.svg", w: 400, h: 124, floor: true },
    lamp:     { name: "스탠드", src: "items/lamp.svg", w: 140, h: 340, glow: [[70, 116, 150]] },
    candles:  { name: "촛불", src: "items/candles.svg", w: 180, h: 170, glow: [[58, 46, 44], [90, 24, 50], [122, 60, 40]] },
    snowman:  { name: "눈사람", src: "items/snowman.svg", w: 170, h: 220 },
    teddy:    { name: "곰인형", src: "items/teddy.svg", w: 160, h: 170 },
    fireplace: { name: "분홍 벽난로", src: "items/fireplace.svg", w: 360, h: 330, glow: [[180, 236, 190]] },
  },

  // 서랍에서 그냥 눌렀을 때 놓이는 높이 (바닥 물건 / 벽 물건 / 서 있는 물건)와 가로 범위, 올린 사진 자리
  drop: { floor: 900, wall: 330, stand: 880, x0: 700, x1: 1300, upX: 1730, upY: 840 },

  // 처음 배치 (직접 맞춘 구도) — 꾸미기에서 옮긴 뒤 "배치 복사"로 다시 바꿀 수 있어요
  layoutVersion: 13,
  layout: [
    { type: "rug3", x: 1141, y: 908, s: 0.574 },
    { type: "frame", x: 401, y: 750, s: 0.301 },
    { type: "tree3", x: 818, y: 853, s: 0.522, z: 1087 },
    { type: "curtain", x: 1079, y: 531, s: 0.440 },
    { type: "fireplace2", x: 1447, y: 815, s: 0.843 },
    { type: "sofa3", x: 1146, y: 811, s: 0.596, z: 1088 },
    { type: "gift1", x: 801, y: 921, s: 0.407, z: 1092 },
    { type: "kitty", x: 625, y: 905, s: 0.525, z: 1090 },
    { type: "gift1", x: 900, y: 904, s: 0.444, z: 1091 },
    { type: "stairs3", x: 567, y: 799, s: 0.678 },
  ],
};
