// ─────────────────────────────────────────────────────────────
//  사무실 캐릭터 살랑살랑: 캐릭터만 떼어서 아주 조금 늘였다 줄였다, 좌우로 기울여요
//  뒤 배경(복사기 · 벽)은 가만히 — 캐릭터가 비켜난 자리는 미리 채워 둔 빈 배경(plate)이 보여요
//  weights: r = 왼쪽 캐릭터 따라가는 범위, g = 오른쪽, b = 캐릭터 모양(테두리 부드럽게)
//  (책상 위 선 아래는 움직이지 않아요) — WebGL이 안 되면 null
// ─────────────────────────────────────────────────────────────
(function () {
  "use strict";
  const IW = 1920, IH = 1080;
  // 캐릭터마다: 기준점(책상 위 선 가운데), 기우는 각도(도), 흔들리는 주기(초)
  const CHARS = [
    { px: 522,  py: 858, sway: 1.1, period: 5.1, ph: 0.0 },   // 왼쪽
    { px: 1318, py: 858, sway: 1.1, period: 5.8, ph: 1.7 },   // 오른쪽
  ];
  const VS = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";
  const FS = `
precision highp float;
uniform sampler2D uImg, uW, uPlate;
uniform vec3 uA0, uA1, uB0, uB1;
const vec2 IMG = vec2(${IW}.0, ${IH}.0);
void main(){
  vec2 P = vec2(gl_FragCoord.x, IMG.y - gl_FragCoord.y);
  vec4 w = texture2D(uW, P / IMG);
  vec3 P1 = vec3(P, 1.0);
  vec2 a = vec2(dot(uA0, P1), dot(uA1, P1));
  vec2 b = vec2(dot(uB0, P1), dot(uB1, P1));
  vec2 S = P + (a - P) * w.r + (b - P) * w.g;
  float m = P.y < 857.5 ? texture2D(uW, S / IMG).b : 0.0;        // 그 자리에 캐릭터가 있나
  vec3 bg = w.b > 0.0045 ? texture2D(uPlate, P / IMG).rgb : texture2D(uImg, P / IMG).rgb;
  gl_FragColor = vec4(mix(bg, texture2D(uImg, S / IMG).rgb, m), 1.0);
}`;
  function pose(o, t) {
    const ph = o.ph;
    let br = Math.sin(t * 2 * Math.PI / 3.3 + ph);
    let rot = o.sway * Math.PI / 180 * Math.sin(t * 2 * Math.PI / o.period + ph * 2.3);
    // 말하는 중: 고개를 작게 끄덕끄덕
    if (o.talkUntil && t < o.talkUntil) {
      const k = Math.min(1, (o.talkUntil - t) / 0.3);
      br += 0.9 * k * Math.sin(t * 2 * Math.PI * 2.6);
      rot += k * 0.7 * Math.PI / 180 * Math.sin(t * 2 * Math.PI * 1.3);
    }
    return { rot, sx: 1 - 0.006 * br, sy: 1 + 0.012 * br };
  }
  function create(img, weights, plate) {
    const cv = document.createElement("canvas"); cv.width = IW; cv.height = IH;
    const gl = cv.getContext("webgl", { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: "low-power" });
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr); gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {}; ["uImg", "uW", "uPlate", "uA0", "uA1", "uB0", "uB1"].forEach(n => U[n] = gl.getUniformLocation(pr, n));
    const texs = [];
    [img, weights, plate || img].forEach((im, unit) => {
      const tx = gl.createTexture(); texs[unit] = tx; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    });
    gl.uniform1i(U.uImg, 0); gl.uniform1i(U.uW, 1); gl.uniform1i(U.uPlate, 2);
    gl.viewport(0, 0, IW, IH);
    function rows(o, t) {   // 그림 좌표 → 원래 그림에서 가져올 자리
      const p = pose(o, t), cs = Math.cos(p.rot), sn = Math.sin(p.rot), X = o.px, Y = o.py;
      return [[cs / p.sx, sn / p.sx, X - (cs * X + sn * Y) / p.sx], [-sn / p.sy, cs / p.sy, Y - (-sn * X + cs * Y) / p.sy]];
    }
    function draw(t) {
      const A = rows(CHARS[0], t), B = rows(CHARS[1], t);
      gl.uniform3fv(U.uA0, A[0]); gl.uniform3fv(U.uA1, A[1]); gl.uniform3fv(U.uB0, B[0]); gl.uniform3fv(U.uB1, B[1]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return cv;
    }
    // 바탕 그림을 바꿔요 (달력 날짜가 바뀔 때)
    function setImage(im) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texs[0]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); }
    // 말하기 (i번째 캐릭터가 sec초 동안 끄덕끄덕)
    function talk(i, sec) { if (CHARS[i]) CHARS[i].talkUntil = performance.now() / 1000 + sec; }
    return { draw, setImage, talk, canvas: cv };
  }
  window.OfficeWarp = { create, CHARS, pose };
})();
