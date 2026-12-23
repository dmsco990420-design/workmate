// ─────────────────────────────────────────────────────────────
//  동물의 숲 — 벽시계가 지금 시각대로 흐르고, 전등 불빛으로 낮 · 밤이 바뀌어요
//  벽 달력은 오늘 날짜로, 화이트보드는 메모판, 두 캐릭터는 숨 쉬듯 살랑살랑 (office.js · warp.js · scene.js)
//  오른쪽 안내원을 누르면 말풍선 (오늘 안내 · 타이머 · 퇴근까지 · 날씨), 왼쪽 너굴은 한마디 (guide.js)
//  좌표는 모두 1920×1080 기준이에요.
// ─────────────────────────────────────────────────────────────
window.SKIN = {
  name: "동물의 숲",
  stage: { w: 1920, h: 1080 },

  background: "office/still.webp",
  // 그림 바깥으로 이어 그린 방 (위 110 · 양옆 180) — 화면을 덜 꽉 차게, 시계도 안 잘리게
  surround: { src: "office/surround.webp", left: 180, right: 180, top: 110 },
  backdrop: [],
  view: null, sunlight: null, desk: null, sky: null,
  scene: { type: "office", fps: 30 },
  about: [
    "동물의 숲 (Animal Crossing)",
    "동물의 숲과 관련된 이름 · 캐릭터 · 그림의 저작권은 Nintendo에 있어요.",
    "Animal Crossing characters and artwork © Nintendo. All rights reserved.",
    "이 프로그램은 공식 제품이 아닌 팬 제작물이에요.",
  ],
  versionOnly: true,
  versions: [
    { id: "normal", name: "기본", background: "office/still.webp", thumb: "office/ver_normal.jpg" },
  ],
  nightLights: [],
  glows: [],

  // 시간대 색은 장면(scene)이 직접 그려요 — 덮는 색 없음
  time: {
    sky: [[0, "#000000", "#000000", "#000000", 0], [24, "#000000", "#000000", "#000000", 0]],
    tint: [[0, "#ffffff", 0], [24, "#ffffff", 0]],
    viewDim: 0,
  },

  windows: [],
  windowDesigns: [],

  // 시계 없음 (사무소는 그림 속 벽시계가 움직여요)
  clock: null,
  clockDesigns: [],

  // 화이트보드 메모 (그림 속 보드 위에 바로 — 옮기지 않아요). scale: 글씨 크기 배율
  memo: { fixed: true, area: { x: 588, y: 302, w: 272, h: 200 }, scale: 1.32, title: "오늘 할 일", lines: 4, rowH: 30.3, titleH: 30.3, ruled: true },
  memoDesigns: [],

  // 비눗방울 아이콘 줄 (가운데 x, 가운데 y, 크기, 간격, 뒤에 반투명 받침, 방울 색)
  //  icon: 방울 안 그림 크기(%), more: 꾸미기 방울 그림
  dock: { cx: 960, cy: 1032, size: 70, gap: 8, bar: true, barPad: 0.18, icon: 68, more: "bag.png" },

  // 기본 비눗방울 (윈도우 앱에서 오른쪽 클릭 → 다른 프로그램으로 바꿀 수 있어요)
  //  target을 [ ] 안에 여러 개 적으면 앞에서부터 컴퓨터에 있는 걸 찾아서 열어요.
  // 아이콘 그림 묶음 — 꾸미기 · 설정에서 골라요 (dir 폴더에 같은 이름 그림이 있으면 그걸 써요)
  iconSets: [
    { id: "acnh", name: "동물의 숲", dir: "acnh/", tints: ["226,244,250"], shadow: "30,70,110", bar: "235,248,255",
      files: ["folder.png", "globe.png", "chat.png", "note.png", "calc.png", "photo.png", "download.png", "gear.png", "trash.png", "desk.png", "bag.png"] },
  ],
  // 아이콘 꾸미기: 칸마다 원하는 동물로 (icons/faces/ 그림) — 오른쪽 클릭 → 동물 바꾸기, 꾸미기 서랍 → 동물 바꾸기
  facePicker: { dir: "faces/", files: ["f01.png", "f02.png", "f03.png", "f04.png", "f05.png", "f06.png", "f07.png", "f08.png", "f09.png", "f10.png", "f11.png", "f12.png", "f13.png", "f14.png", "f15.png", "f16.png", "f17.png", "f18.png", "f19.png", "f20.png", "f21.png", "f22.png", "f23.png", "f24.png", "f25.png", "f26.png", "f27.png", "f28.png", "f29.png", "f30.png", "f31.png", "f32.png", "f33.png", "f34.png", "f35.png", "f36.png", "f37.png", "f38.png", "f39.png", "f40.png", "f41.png", "f42.png", "f43.png", "f44.png", "f45.png", "f46.png", "f47.png", "f48.png", "f49.png", "f50.png", "f51.png", "f52.png", "f53.png", "f54.png", "f55.png", "f56.png", "f57.png", "f58.png", "f59.png", "f60.png", "f61.png", "f62.png", "f63.png", "f64.png", "f65.png", "f66.png", "f67.png", "f68.png"] },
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
    { name: "바탕화면", icon: "desk.png", special: "desktop" },
  ],

  // 꾸미기 소품 없음
  items: {},

  // 서랍에서 그냥 눌렀을 때 놓이는 높이 (바닥 물건 / 벽 물건 / 서 있는 물건)와 가로 범위, 올린 사진 자리
  drop: { floor: 900, wall: 330, stand: 735, x0: 500, x1: 1400, upX: 1600, upY: 760 },

  // 처음 배치 (직접 맞춘 구도) — 꾸미기에서 옮긴 뒤 "배치 복사"로 다시 바꿀 수 있어요
  layoutVersion: 1,
  layout: [],
};
