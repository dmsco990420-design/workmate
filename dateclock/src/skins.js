// 날짜칸 스킨 — main.js(메뉴)와 화면(widget · calendar · balloon · guide) 모두 이 파일을 써요
// bg: 바탕 · ink: 글자 · sub: 작은 글자 · accent: 오늘 표시 · line: 테두리 · icon: 왼쪽 그림(없으면 글자만)
const SKINS = [
  { id: "kitty",  name: "헬로키티", bg: "#fffafc", ink: "#6b3a4a", sub: "#b9949f", accent: "#fcdbe6", accentInk: "#6b3a4a", line: "#fbe8ee", icon: "icons/kitty.png" },
  { id: "mjk",    name: "먼작귀",   bg: "#fffdf8", ink: "#5a463c", sub: "#ab9a8d", accent: "#fffadc", accentInk: "#5a463c", line: "#f3eadc", icon: "icons/mjk.png" },
];
// 꾸미기에서 고르는 바탕색
const COLORS = [
  ["블랙", "#1c1c1c"], ["화이트", "#ffffff"], ["남색", "#1f2b47"], ["회색", "#5b5f66"],
  ["분홍", "#ffd9e6"], ["복숭아", "#ffe2cc"], ["노랑", "#fff2b8"], ["민트", "#d4f2e4"],
  ["하늘", "#d6ecfa"], ["라벤더", "#e6dcf7"], ["베이지", "#f3eadb"], ["진분홍", "#e86f93"],
];
function hexRgb(h) { const m = /^#?([0-9a-f]{6})$/i.exec(h || ""); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
const rgbHex = (r) => "#" + r.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => rgbHex(a.map((v, i) => v + (b[i] - v) * t));
// "내 스킨": 바탕색 하나로 글자 · 테두리 색을 알아서 맞춰요
function customSkin(bg, icon) {
  const c = hexRgb(bg) || [31, 43, 71];
  const lum = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  const dark = lum < 150;
  const ink = dark ? [255, 255, 255] : c.map((v) => v * 0.32);        // 밝은 바탕이면 같은 색 계열의 진한 글자
  return { id: "custom", name: "내 스킨", bg: rgbHex(c), ink: rgbHex(ink), sub: mix(c, ink, 0.6), accent: rgbHex(ink), accentInk: rgbHex(c),
           line: dark ? rgbHex(c) : mix(c, ink, 0.14), icon: icon || "" };
}
// 다크 모드: 스킨마다 어두운 바탕 + 눌렀을 때 색은 그대로 파스텔
const DARK = {
  kitty: { bg: "#2b2327", ink: "#fbe9ef", sub: "#b9a0a9", accent: "#fcdbe6", accentInk: "#6b3a4a", line: "#3d3237" },
  mjk:   { bg: "#29261f", ink: "#f8f0e2", sub: "#b3a792", accent: "#fffadc", accentInk: "#5a463c", line: "#3b362d" },
};
function darkOf(sk) {
  if (DARK[sk.id]) return Object.assign({}, sk, DARK[sk.id], { dark: true });
  const c = hexRgb(sk.bg) || [255, 255, 255];
  if (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] < 150) return Object.assign({}, sk, { dark: true });   // 이미 어두운 색
  const bg = mix([30, 30, 32], c, 0.12);                             // 고른 색이 살짝 비치는 어두운 바탕
  const pastel = mix(c, [255, 255, 255], 0.15);
  return Object.assign({}, sk, { bg, ink: "#f4f4f2", sub: "#a9a9a4", accent: pastel, accentInk: mix(c, [0, 0, 0], 0.7), line: mix([30, 30, 32], [255, 255, 255], 0.1), dark: true });
}
function resolveSkin(cfg) {
  cfg = cfg || {};
  let sk;
  if (cfg.skin === "custom") { const cu = cfg.custom || {}; sk = customSkin(cu.bg || "#ffffff", cu.imgUrl); }
  else sk = SKINS.find((k) => k.id === cfg.skin) || SKINS[0];
  if (!cfg.dark) { const c = hexRgb(sk.bg) || [255, 255, 255]; sk = Object.assign({}, sk, { dark: 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2] < 150 }); return sk; }
  return darkOf(sk);
}
if (typeof module !== "undefined" && module.exports) module.exports = { SKINS, COLORS, resolveSkin, hexRgb };
else { window.SKINS = SKINS; window.COLORS = COLORS; window.resolveSkin = resolveSkin; }
