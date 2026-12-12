// ─────────────────────────────────────────────────────────────
//  바탕화면 스킨 설정 — "핑크 크리스마스" (빈 방 + 따로 놓는 소품)
//  좌표는 모두 1920×1080 기준, 소품의 x·y는 "가운데 아래"(바닥 닿는 곳) 위치예요.
//  z: 앞뒤 순서(클수록 앞). 꾸미기 모드에서 오른쪽 클릭 → 맨 앞으로·맨 뒤로로도 바꿀 수 있어요.
// ─────────────────────────────────────────────────────────────
window.SKIN = {
  name: "핑크 학교",
  stage: { w: 1920, h: 1080 },

  // 학교 배경 (하늘 자리는 비어 있고, 그 뒤로 시간 따라 바뀌는 하늘이 보여요)
  background: "school.webp",
  // 움직이는 그림: 키티(배경에서 떼어 냄) · 나무·꽃·새싹·풀(새로 그림) (ox·oy: 흔들리는 중심 %, amp: 흔들리는 각도, dur: 한 번 걸리는 초)
  //  anim: "sway" = 살랑살랑, "hop" = 통통 튀기
  backdrop: [
    { src: "school/parts/kitty.png", x: 1190, y: 680, w: 110, h: 116, ox: 47.3, oy: 95.7, anim: "hop", dur: 2.8, delay: 0 },
    { src: "school/plants/tree.svg", x: 1379, y: 521, w: 176, h: 184, ox: 50.0, oy: 96.7, anim: "sway", amp: 1.1, dur: 4.8, delay: -1.3 },
    { src: "school/plants/daisy1.svg", x: 208.5, y: 813, w: 47, h: 59, ox: 50.0, oy: 94.9, anim: "sway", amp: 3.0, dur: 3.4, delay: -0.4 },
    { src: "school/plants/tulip_pink.svg", x: 465.0, y: 758, w: 56, h: 68, ox: 50.0, oy: 95.6, anim: "sway", amp: 2.6, dur: 3.9, delay: -1.1 },
    { src: "school/plants/daisy2.svg", x: 548.0, y: 784, w: 54, h: 68, ox: 50.0, oy: 95.6, anim: "sway", amp: 3.0, dur: 3.6, delay: -2.0 },
    { src: "school/plants/sprout.svg", x: 686, y: 776, w: 58, h: 44, ox: 50.0, oy: 93.2, anim: "sway", amp: 3.4, dur: 3.1, delay: -0.9 },
    { src: "school/plants/tulip_yellow.svg", x: 1500.5, y: 827, w: 45, h: 55, ox: 50.0, oy: 94.5, anim: "sway", amp: 2.8, dur: 3.7, delay: -1.7 },
    { src: "school/plants/daisy3.svg", x: 1585.5, y: 805, w: 49, h: 62, ox: 50.0, oy: 95.2, anim: "sway", amp: 3.0, dur: 3.3, delay: -0.2 },
    { src: "school/plants/tuft0.svg", x: 86.0, y: 785, w: 30, h: 20, ox: 50.0, oy: 90.0, anim: "sway", amp: 5.0, dur: 2.9, delay: -0.5 },
    { src: "school/plants/tuft1.svg", x: 394.0, y: 846, w: 30, h: 20, ox: 50.0, oy: 90.0, anim: "sway", amp: 5.0, dur: 3.1999999999999997, delay: -1.6 },
    { src: "school/plants/tuft2.svg", x: 1711.0, y: 874, w: 30, h: 20, ox: 50.0, oy: 90.0, anim: "sway", amp: 5.0, dur: 3.5, delay: -2.3 },
    { src: "school/plants/tuft3.svg", x: 1803.0, y: 798, w: 30, h: 20, ox: 50.0, oy: 90.0, anim: "sway", amp: 5.0, dur: 3.8, delay: -0.9 },
  ],
  view: null, sunlight: null, desk: null,
  // 하늘: 해·달은 그림으로, 구름은 천천히 흘러가요 (x0→x1: 뜨고 지는 자리, yHigh: 가장 높이 뜰 때)
  sky: {
    x: 0, y: 0, w: 1920, h: 700,
    sunSrc: "school/sun.svg", sunSize: 150, sun: { x0: 150, x1: 1770, yLow: 640, yHigh: 118 },
    moonSrc: "school/moon.svg", moonSize: 96, moon: { x0: 190, x1: 1730, yLow: 620, yHigh: 128 },
    starSrc: "school/star.svg",
    picStars: [[150, 120, 30], [420, 70, 22], [690, 170, 26], [1240, 95, 24], [1520, 175, 30], [1780, 80, 22], [300, 300, 20], [1680, 330, 20]],
    clouds: [
      // dur: 화면을 한 번 가로지르는 데 걸리는 초 (클수록 느려요), bob: 살짝 떠다니는 주기
      { src: "school/cloud1.svg", w: 170, y: 215, dur: 780, at: 0.22, bob: 12 },
      { src: "school/cloud3.svg", w: 210, y: 300, dur: 980, at: 0.71, bob: 14 },
      { src: "school/cloud2.svg", w: 130, y: 120, dur: 640, at: 0.48, bob: 10 },
    ],
  },
  // 밤에 창문에 불이 켜져요 (글로우 = 창 둘레 은은한 빛)
  nightLights: [{ src: "school_lights.png", x: 553, y: 446, w: 851, h: 240 }],
  glows: [
    [764, 486, 95, 0.55], [1131, 486, 95, 0.55], [950, 577, 85, 0.5], [764, 604, 95, 0.55],
    [1131, 605, 95, 0.55], [603, 644, 90, 0.5], [1305, 644, 90, 0.5],
  ],

  // 시간대별 색 (하늘 위·아래·구름·밤 정도 / 그림 전체에 덮는 색·진하기)
  time: {
    sky: [
      [0,    "#262c5e", "#4a4b82", "#7a76a6", 1],
      [4.6,  "#2c3368", "#575689", "#7a76a6", 1],
      [6.0,  "#8f8fc2", "#f8cfc6", "#fbe1e3", 0.45],
      [7.4,  "#c2e0f8", "#e6f3fd", "#ffffff", 0],
      [12,   "#bfdff8", "#e1f1fd", "#ffffff", 0],
      [16,   "#c8e0f5", "#f4e8ee", "#fff8f8", 0],
      [17.6, "#e8b8c8", "#fbd6bc", "#fde3e3", 0.1],
      [18.9, "#7f74a8", "#eaa9b8", "#d4b3c9", 0.55],
      [20.2, "#30366b", "#5a5589", "#7a76a6", 0.95],
      [24,   "#262c5e", "#4a4b82", "#7a76a6", 1],
    ],
    tint: [
      [0, "#5e5896", 0.46], [5, "#5e5896", 0.44], [6.3, "#f2c2b8", 0.14], [7.8, "#ffffff", 0],
      [16, "#ffffff", 0], [17.4, "#f7c49a", 0.14], [18.7, "#bf8aab", 0.24], [19.9, "#5e5896", 0.42], [24, "#5e5896", 0.46],
    ],
    viewDim: 0.4,
  },

  // 학교 배경에는 따로 놓는 창문이 없어요
  windows: [],
  windowDesigns: [],

  // 시계: 학교 건물 시계 자리에 고정 (직접 그린 시계 판 위에 실제 시간 화살표 바늘)
  //  cx·cy: 가운데, r: 판 반지름, hour·minute: 바늘 길이
  clock: { fixed: true, analog: true, hands: "arrow", face: "school/clock_face.svg", cx: 947, cy: 360, r: 62,
           hour: 21, minute: 31, hourW: 5.8, minW: 5.2, hourHead: 12.5, minHead: 12.5, cap: 5.8, handLine: 2.2,
           color: "#4B2216", hourFill: "#FCF3B0", minFill: "#F4A3AE", capFill: "#FCF3B0" },
  clockDesigns: [],

  // 메모 칸: 줄에 맞춰 할 일 4줄 — 지울 수 없고 옮기기·크기·디자인만
  memo: { x: 255, y: 520, s: 0.92, design: "board", scale: 1, ruled: true, title: "오늘 할 일", lines: 4 },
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
  dock: { cx: 960, cy: 1032, size: 70, gap: 8, bar: true, barPad: 0.18, icon: 62, more: "bag.png",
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
  layoutVersion: 15,
  layout: [],
};
