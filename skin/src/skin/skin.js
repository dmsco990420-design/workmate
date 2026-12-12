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
    { id: "winL", side: "L", w: 182, x: 590, y: 347, s: 0.996, design: "01", back: true, moon: true },
    { id: "winR", side: "R", w: 209, x: 799, y: 349, s: 0.876, design: "01", back: true, sun: true },
  ],
  // 창문 디자인 10종 — windows/w번호_L.png · _R.png · _glass.png(하늘이 보일 유리 칸)
  windowDesigns: [
    { id: "01", src: "windows/n_win01.svg", glass: "windows/n_glass.svg", iw: 243, ih: 371, cw: 231 },
    { id: "02", src: "windows/n_win02.svg", glass: "windows/n_glass.svg", iw: 243, ih: 371, cw: 231 },
    { id: "03", src: "windows/n_win03.svg", glass: "windows/n_glass.svg", iw: 243, ih: 371, cw: 231 },
    { id: "04", src: "windows/n_win04.svg", glass: "windows/n_glass.svg", iw: 243, ih: 371, cw: 231 },
    { id: "05", src: "windows/n_win05.svg", glass: "windows/n_glass.svg", iw: 243, ih: 371, cw: 231 },
    { id: "06", src: "windows/n_win06.svg", glass: "windows/n_glass.svg", iw: 243, ih: 371, cw: 231 },
    { id: "07", src: "windows/n_win07.svg", glass: "windows/n_glass.svg", iw: 243, ih: 371, cw: 231 },
    { id: "08", src: "windows/n_win08.svg", glass: "windows/n_glass08.svg", iw: 243, ih: 387, cw: 231 },
    { id: "09", src: "windows/n_win09.svg", glass: "windows/n_glass.svg", iw: 243, ih: 371, cw: 231 },
    { id: "10", src: "windows/n_win10.svg", glass: "windows/n_glass.svg", iw: 243, ih: 371, cw: 231 },
  ],

  // 시계 칸: 그림 위에 실제 시간 바늘 — 지울 수 없고 옮기기·크기·디자인만
  clock: { x: 1174, y: 792, s: 0.66, z: 1089, design: "06", analog: true, color: "#682A20", secColor: "#EE6C93" },
  // 시계 디자인 (cx·cy: 바늘 가운데, r: 눈금까지 거리, hour·minute·second: 바늘 길이)
  // 테이블 위 시계: layers = 아래부터 겹쳐 그릴 그림 (테이블 → 시계)
  clockDesigns: [
    { id: "06", name: "스노우볼", w: 262, h: 227.9,
      layers: [{ src: "items/n_table.svg", x: 4.0, y: 108.9, w: 254, h: 115 }, { src: "clocks/k06.png", x: 65.0, y: 4.0, w: 132.1, h: 149.9 }],
      cx: 131.9, cy: 59.7, r: 43.8, hour: 31.5, minute: 42.9, second: 43.8, hourW: 4.03, minW: 3.65, cap: 3.6, color: "#7F352C" },
    { id: "01", name: "키티 얼굴", w: 262, h: 223.6,
      layers: [{ src: "items/n_table.svg", x: 4.0, y: 104.6, w: 254, h: 115 }, { src: "clocks/k01.png", x: 44.6, y: 4.0, w: 172.7, h: 145.6 }],
      cx: 130.5, cy: 83.6, r: 37.9, hour: 27.3, minute: 37.1, second: 37.9, hourW: 4.09, minW: 3.7, cap: 3.8, color: "#B04F4E" },
    { id: "02", name: "자명종", w: 262, h: 235.6,
      layers: [{ src: "items/n_table.svg", x: 4.0, y: 116.6, w: 254, h: 115 }, { src: "clocks/k02.png", x: 70.0, y: 4.0, w: 121.9, h: 157.6 }],
      cx: 130.8, cy: 94.4, r: 35.5, hour: 25.5, minute: 34.8, second: 35.5, hourW: 4.03, minW: 3.65, cap: 3.7, color: "#92403A" },
    { id: "09", name: "액자 시계", w: 262, h: 228.9,
      layers: [{ src: "items/n_table.svg", x: 4.0, y: 109.9, w: 254, h: 115 }, { src: "clocks/k09.png", x: 70.0, y: 4.0, w: 121.9, h: 150.9 }],
      cx: 130.1, cy: 82.1, r: 34.8, hour: 25.0, minute: 34.1, second: 34.8, hourW: 3.8, minW: 3.44, cap: 3.5, color: "#7F332A" },
    { id: "ribbon", name: "리본 탁상시계", w: 262, h: 205.3,
      layers: [{ src: "items/n_table.svg", x: 4.0, y: 86.3, w: 254, h: 115 }, { src: "clocks/n_ribbon.svg", x: 39.6, y: 4.0, w: 182.9, h: 127.3 }],
      cx: 97.4, cy: 58.9, r: 32.2, hour: 20.0, minute: 29.0, second: 30.6, hourW: 3.6, minW: 3.0, cap: 3.4, color: "#682A20" },
  ],

  // 메모 칸: 줄에 맞춰 할 일 4줄 — 지울 수 없고 옮기기·크기·디자인만
  memo: { x: 1228, y: 333, s: 1.068, design: "board", scale: 1, ruled: true, title: "오늘 할 일", lines: 4 },
  // 메모지 디자인 (area: 글씨 칸, rowH: 줄 간격)
  memoDesigns: [
    { id: "board", name: "01", src: "memos/mboard.png", w: 306.9, h: 232.2, area: { x: 21.9, y: 29.3, w: 266.8, h: 177.0 }, rowH: 34.2, titleH: 34.2 },
    { id: "01", name: "02", src: "memos/m01.png", w: 311.5, h: 267.4, area: { x: 19.6, y: 47.0, w: 272.2, h: 184.5 }, rowH: 35.7, titleH: 35.7 },
    { id: "05", name: "03", src: "memos/m05.png", w: 310.4, h: 253.0, area: { x: 23.7, y: 34.1, w: 260.3, h: 177.2 }, rowH: 34.2, titleH: 34.2 },
    { id: "10", name: "04", src: "memos/m10.png", w: 311.1, h: 280.6, area: { x: 24.0, y: 64.6, w: 252.8, h: 169.8 }, rowH: 32.8, titleH: 32.8 },
    { id: "scallop", name: "05", src: "memos/n_scallop.svg", w: 300, h: 281.2, area: { x: 36.8, y: 57.8, w: 224.5, h: 174.8 }, rowH: 33.8, titleH: 33.8 },
    { id: "spiral", name: "06", src: "memos/n_spiral.svg", w: 300, h: 271.9, area: { x: 23.6, y: 57.8, w: 250.8, h: 174.8 }, rowH: 33.8, titleH: 33.8 },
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
  // 꾸미기 소품 (새로 그린 그림은 크기를 바꿔도 선 두께가 늘 같아요)
  items: {
    tree: { name: "트리", src: "items/n_tree.svg", w: 346, h: 434, glow: [[173, 37, 115]], s0: 1.0 },
    fireplace: { name: "벽난로", src: "items/n_fireplace.svg", w: 240, h: 462, glow: [[120, 373, 160], [170, 185, 40]], s0: 1.2 },
    stairs: { name: "계단", src: "items/n_stairs.svg", w: 512, h: 348, s0: 1.0 },
    sofa: { name: "소파", src: "items/n_sofa.svg", w: 312, h: 201, s0: 1.0 },
    sofa3:     { name: "키티 소파", src: "items/sofa3.png", w: 534, h: 341, s0: 0.682 },
    kitty:     { name: "키티", src: "items/kitty.png", w: 384, h: 479, s0: 0.525 },
    table: { name: "테이블", src: "items/n_table.svg", w: 254, h: 115, s0: 0.85 },
    rug: { name: "러그", src: "items/n_rug.svg", w: 366, h: 144, floor: true, s0: 1.1 },
    gift_a: { name: "선물 상자", src: "items/n_gift_a.svg", w: 94, h: 107, s0: 1.1 },
    gift_b: { name: "분홍 선물 상자", src: "items/n_gift_b.svg", w: 94, h: 107, s0: 1.1 },
    curtain: { name: "커튼", src: "items/n_curtain.svg", w: 78, h: 196, wall: true, s0: 1.0 },
    frame:     { name: "액자", src: "items/frame.png", w: 348, h: 327, wall: true, s0: 0.301 },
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
  layoutVersion: 14,
  layout: [
    { type: "rug", x: 1176, y: 829, s: 1.163 },
    { type: "frame", x: 1747, y: 228, s: 0.301 },
    { type: "tree", x: 270, y: 795, s: 1.182, z: 1087 },
    { type: "curtain", x: 431, y: 314, s: 1.01 },
    { type: "fireplace", x: 1625, y: 786, s: 1.21 },
    { type: "sofa3", x: 1175, y: 725, s: 0.682, z: 1088 },
    { type: "gift_a", x: 534, y: 828, s: 1.126, z: 1092 },
    { type: "kitty", x: 656, y: 790, s: 0.525, z: 1090 },
    { type: "gift_b", x: 434, y: 830, s: 1.228, z: 1093 },
    { type: "curtain", x: 968, y: 318, s: 1.01, f: true },
    { type: "tree", x: 453, y: 792, s: 0.981 },
  ],
};
