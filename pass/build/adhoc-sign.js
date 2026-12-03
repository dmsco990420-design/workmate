// 맥: 개발자 인증서 없이도 애플 실리콘에서 실행되도록 ad-hoc 서명
const { execFileSync } = require("child_process");
const fs = require("fs"), path = require("path");
exports.default = async function (ctx) {
  if (ctx.electronPlatformName !== "darwin") return;
  if (ctx.appOutDir.endsWith("-temp")) return;      // universal 합치기 전 임시 폴더는 건너뛰기
  const app = fs.readdirSync(ctx.appOutDir).find((f) => f.endsWith(".app"));
  if (!app) return;
  const p = path.join(ctx.appOutDir, app);
  execFileSync("codesign", ["--force", "--deep", "--sign", "-", p], { stdio: "inherit" });
  console.log("  • ad-hoc 서명 완료", p);
};
