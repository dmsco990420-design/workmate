// 날짜칸 스킨 목록 — main.js(메뉴)와 화면(widget · calendar) 둘 다 이 파일을 써요
// bg: 바탕 · ink: 글자 · sub: 작은 글자 · accent: 오늘 표시 · line: 테두리 · icon: 왼쪽 그림(없으면 글자만)
const SKINS = [
  { id: "black",  name: "블랙",       bg: "#1c1c1c", ink: "#ffffff", sub: "#b9b9b4", accent: "#ffffff", accentInk: "#1c1c1c", line: "#1c1c1c", icon: "" },
  { id: "white",  name: "화이트",     bg: "#ffffff", ink: "#1c1c1c", sub: "#87857f", accent: "#1c1c1c", accentInk: "#ffffff", line: "#e2e1dc", icon: "" },
  { id: "navy",   name: "남색",       bg: "#1f2b47", ink: "#ffffff", sub: "#aeb8cf", accent: "#ffffff", accentInk: "#1f2b47", line: "#1f2b47", icon: "" },
  { id: "shin",   name: "짱구",       bg: "#fff6d8", ink: "#3c3228", sub: "#8f7f62", accent: "#e2463c", accentInk: "#ffffff", line: "#efe0b0", icon: "icons/shin.png" },
  { id: "mjk",    name: "먼작귀",     bg: "#fff8f0", ink: "#5a463c", sub: "#a38f80", accent: "#f2a7b6", accentInk: "#ffffff", line: "#f1e2d4", icon: "icons/mjk.png" },
  { id: "bikini", name: "비키니시티", bg: "#dff1fa", ink: "#1e3c5a", sub: "#5f86a6", accent: "#3a8fd0", accentInk: "#ffffff", line: "#c4e2f2", icon: "icons/bikini.png" },
  { id: "kitty",  name: "헬로키티",   bg: "#ffecf2", ink: "#784050", sub: "#b98a98", accent: "#f07a9a", accentInk: "#ffffff", line: "#f6d3de", icon: "icons/kitty.png" },
];
if (typeof module !== "undefined" && module.exports) module.exports = SKINS; else window.SKINS = SKINS;
