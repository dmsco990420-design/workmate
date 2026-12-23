// ─────────────────────────────────────────────────────────────
//  동물의 숲 바닷가 — 위에서 내려다본 바닷가
//  바다는 새로 그려서 움직여요 (물결 · 하얀 물결 줄 · 거품 · 밀려왔다 빠지는 파도 · 반짝임 · 물고기 그림자 · 노을 빛길 · 유리병 편지)
//  좌표는 모두 1920×1080 기준이에요.
// ─────────────────────────────────────────────────────────────
window.SKIN = {
  name: "동물의 숲 바닷가",
  stage: { w: 1920, h: 1080 },

  // 배경: 장면이 켜지기 전 · 그래픽 카드가 안 될 때 보이는 원래 그림
  background: "beach/still.webp",
  backdrop: [],
  view: null, sunlight: null, desk: null, sky: null,
  // 움직이는 장면 (sea.js · play.js · scene.js)
  scene: {
    type: "beach",
    fish: 4,                    // 물고기 그림자 수
    firstBottle: [60, 180],     // 켜고 나서 첫 유리병이 오기까지 (초, 가장 짧게 · 가장 길게)
    bottleEvery: [240, 480],    // 그다음 유리병 간격 (초)
    fps: 30,
  },
  about: [
    "동물의 숲 (Animal Crossing)",
    "동물의 숲과 관련된 이름 · 캐릭터 · 그림의 저작권은 Nintendo에 있어요.",
    "Animal Crossing characters and artwork © Nintendo. All rights reserved.",
    "이 프로그램은 공식 제품이 아닌 팬 제작물이에요.",
  ],
  versionOnly: true,
  versions: [
    { id: "normal", name: "기본", background: "beach/still.webp", thumb: "beach/ver_normal.jpg" },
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

  // 메모지 없음
  memo: null,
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
