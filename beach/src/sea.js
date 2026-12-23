// ─────────────────────────────────────────────────────────────
//  바다: 그림 속 바다를 새로 그려서 움직여요 — 잔물결 · 하얀 물결 줄 · 거품 그물 · 밀려왔다 빠지는 파도 · 젖은 모래 · 반짝임
//  + 물고기 그림자 · 노을 빛길 · 유리병 · 시간대 색
//  그림 좌표는 1920×1080 기준. WebGL이 안 되면 null을 돌려줘요 (그림만 그대로 보여요)
// ─────────────────────────────────────────────────────────────
(function () {
  "use strict";
  const IW = 1920, IH = 1080;

  // 시간대 색: [시각, 곱하기 rgb, 더하기 rgb, 채도, 비스듬한 빛 색 rgb + 세기, 반짝임 색 rgb + 세기, 밤 정도]
  const NIGHT = [[0.33, 0.40, 0.66], [0.02, 0.03, 0.08], 0.9, [0.6, 0.7, 1.0, 0.08], [0.85, 0.92, 1.00, 0.9], 1.0];
  const DAY = [[1, 1, 1], [0, 0, 0], 1.04, [1, 1, 1, 0], [1, 1, 1, 0.8], 0];
  const KEYS = [
    [0.0, ...NIGHT],
    [4.4, ...NIGHT],
    [5.3,  [0.56, 0.54, 0.78], [0.04, 0.03, 0.09],  0.9,  [0.95, 0.66, 0.86, 0.32], [1.00, 0.82, 0.94, 0.8], 0.6],
    [6.1,  [0.86, 0.78, 0.88], [0.03, 0.02, 0.04],  0.95, [1.00, 0.74, 0.70, 0.34], [1.00, 0.88, 0.84, 0.8], 0.15],
    [7.1,  [1.00, 0.96, 0.90], [0.0, 0.0, 0.0],     1.00, [1.00, 0.88, 0.66, 0.16], [1.00, 0.96, 0.88, 0.8], 0.0],
    [8.2, ...DAY],
    [16.0, ...DAY],
    [17.1, [1.00, 0.95, 0.88], [0.0, 0.0, 0.0],     1.03, [1.00, 0.86, 0.62, 0.22], [1.00, 0.90, 0.66, 0.85], 0.0],
    [18.0, [1.00, 0.86, 0.82], [0.02, 0.0, 0.02],   0.98, [1.00, 0.72, 0.58, 0.32], [1.00, 0.80, 0.50, 1.0], 0.06],
    [18.8, [0.64, 0.54, 0.72], [0.04, 0.02, 0.07],  0.92, [0.90, 0.50, 0.66, 0.32], [1.00, 0.72, 0.78, 0.8], 0.45],
    [19.7, ...NIGHT],
    [24.0, ...NIGHT],
  ];
  const lerp = (a, b, t) => a + (b - a) * t;
  const mixArr = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  function look(h) {
    h = ((h % 24) + 24) % 24;
    let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++;
    const A = KEYS[i], B = KEYS[i + 1];
    let t = (h - A[0]) / (B[0] - A[0]); t = t * t * (3 - 2 * t);
    return { mul: mixArr(A[1], B[1], t), add: mixArr(A[2], B[2], t), sat: lerp(A[3], B[3], t),
             warm: mixArr(A[4], B[4], t), glint: mixArr(A[5], B[5], t), night: lerp(A[6], B[6], t) };
  }
  // 달빛 자리: 밤 동안 바다 위를 위에서 아래로 천천히 지나가요
  function moonAt(h) {
    let n = h >= 18 ? h - 19.2 : h + 4.8;          // 19:12 → 0, 다음 날 5:00 → 9.8
    const k = Math.min(1, Math.max(0, n / 9.8));
    return [330 + 90 * Math.sin(k * Math.PI), 120 + 840 * k];
  }

  const VS = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
  const FS = `
precision highp float;
uniform sampler2D uImg, uMask, uEdge;
uniform vec2 uCanvas;          // 캔버스 픽셀 크기
uniform vec3 uView;            // 그림 좌표 = (화면 좌표 - xy) / z
uniform float uT;              // 초
uniform vec3 uMul, uAdd; uniform float uSat;
uniform vec4 uWarm, uGlint; uniform float uNight;
uniform vec3 uMoon;            // 달빛 자리 x, y, 세기
uniform float uCalm;           // 1 = 보통, 0 = 멈춤
uniform sampler2D uSpr;        // 캐릭터 그림 모음
uniform vec2 uAtlas;
uniform vec3 uI0[4], uI1[4];   // 그림 좌표 → 캐릭터 · 유리병 그림 안 좌표 (움직임)
uniform vec4 uSprR[4];         // 모음 안 자리 x, y, 너비, 높이
uniform float uSprA[4];        // 진하기 (유리병이 사라질 때)
uniform float uNSpr;
uniform vec4 uFish[6];         // 물고기 그림자 x, y, 방향, 길이
uniform float uFishS[6];       // 헤엄치는 빠르기 (꼬리 흔들기)
uniform float uNFish;
uniform float uSun;            // 노을 빛길 세기


const vec2 IMG = vec2(${IW}.0, ${IH}.0);

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 hash2(vec2 p){ return vec2(hash(p), hash(p + 17.31)); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), u.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), u.x), u.y) * 2.0 - 1.0;
}
float edgeAt(float y){
  vec4 e = texture2D(uEdge, vec2((clamp(floor(y), 0.0, IMG.y - 1.0) + 0.5) / IMG.y, 0.5));
  return (e.r * 255.0 * 256.0 + e.g * 255.0) / 16.0;
}
// 파도 한 번: 0 → 1 로 밀려왔다가 천천히 빠져요
float waveShape(float ph){
  float up = 0.34;
  if (ph < up) { float k = ph / up; return 1.0 - (1.0 - k) * (1.0 - k); }
  float k = (ph - up) / (1.0 - up); return 1.0 - k * k * (3.0 - 2.0 * k);
}
// 거품 사이 둥근 물방울 칸: 가장 가까운 칸 가운데까지의 거리
float cells(vec2 q, float t){
  vec2 i = floor(q), f = fract(q);
  float d1 = 9.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 h = hash2(i + g);
    vec2 o = 0.5 + 0.3 * sin(t * (0.3 + 0.25 * h) + 6.283 * h);
    vec2 r = g + o - f;
    d1 = min(d1, dot(r, r));
  }
  return sqrt(d1);
}
// 바다 색: 바닷가에서 먼 정도(px)에 따라 — 원래 그림에서 잰 색
vec3 seaColor(float s){
  vec3 mintNear = vec3(150.0, 197.0, 166.0) / 255.0;
  vec3 mint     = vec3(133.0, 192.0, 147.0) / 255.0;
  vec3 turq     = vec3(50.0, 160.0, 192.0) / 255.0;
  vec3 deep     = vec3(13.0, 93.0, 181.0) / 255.0;
  vec3 deeper   = vec3(9.0, 82.0, 167.0) / 255.0;
  vec3 c = mix(mintNear, mint, smoothstep(30.0, 150.0, s));
  c = mix(c, turq, smoothstep(160.0, 200.0, s));
  c = mix(c, deep, smoothstep(195.0, 245.0, s));
  c = mix(c, deeper, smoothstep(260.0, 520.0, s));
  return c;
}

void main(){
  vec2 fc = vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y);
  vec2 P = (fc - uView.xy) / uView.z;                 // 그림 좌표 (px)
  float t = uT;
  float calm = uCalm;

  float e = edgeAt(P.y);
  float d = P.x - e;                                    // 원래 물가까지 거리 (음수 = 바다 쪽)
  float s = -d;

  // ── 파도: 바닷가를 따라 조금씩 시간차를 두고 밀려왔다 빠져요
  float period = 9.0;
  float ph = t / period - P.y / IMG.y * 0.42 + 0.06 * sin(P.y * 0.004 + t * 0.07);
  float cyc = floor(ph); ph = fract(ph);
  float amp = 0.8 + 0.2 * sin(P.y * 0.0062 + cyc * 1.7) + 0.12 * sin(P.y * 0.019 + cyc * 2.9);
  float f = waveShape(ph);
  float off = mix(-18.0, 30.0, f) * amp * calm;
  float scal = 4.5 * noise(vec2(P.y * 0.033, t * 0.22)) + 2.0 * noise(vec2(P.y * 0.08, t * 0.45 + 3.0));
  float wl = off + scal * (0.4 + 0.6 * calm);          // 지금 물가 (원래 물가 기준)
  float dw = d - wl;                                    // 양수 = 모래, 음수 = 물

  // ── 모래 (원래 물가보다 바다 쪽은 모래를 거울처럼 이어 붙여요)
  vec2 SP = P; if (d < 10.0) SP.x = e + 20.0 - d;
  vec3 c = texture2D(uImg, SP / IMG).rgb;
  vec4 m = texture2D(uMask, P / IMG);

  // 젖은 모래: 파도가 빠져나간 자리가 잠깐 짙어졌다가 말라요
  float peak = 30.0 * amp;
  float wet = 0.0;
  if (ph > 0.34) {
    float k = (ph - 0.34) / 0.66;
    float band = smoothstep(wl - 2.0, wl + 8.0, d) * (1.0 - smoothstep(peak - 4.0, peak + 10.0, d));
    float age = clamp((d - wl) / max(peak - wl, 1.0), 0.0, 1.0);
    wet = band * (1.0 - age * 0.65) * (1.0 - k * 0.6);
  }
  wet = max(wet, (1.0 - smoothstep(-20.0, 16.0, d)) * 0.8);   // 원래 물가 안쪽은 늘 젖어 있어요
  c *= 1.0 - 0.12 * wet * calm;

  vec3 sunG = vec3(0.0);
  float sunMix = 0.0;

  // ── 바다 (새로 그린 물)
  if (dw < 3.0) {
    // 깊은 곳 · 얕은 곳 경계는 구불구불하게
    float sj = s + 26.0 * noise(P * 0.005 + 4.0) + 9.0 * noise(P * 0.018 + 9.0);
    vec3 w = seaColor(sj);
    float deep = smoothstep(195.0, 250.0, sj);

    // 깊은 바다: 은은한 얼룩 + 바닷가 쪽으로 밀려오는 잔물결
    w *= 1.0 + 0.05 * noise(P * 0.0032 + vec2(t * 0.015, -t * 0.01));
    vec2 warp = vec2(noise(P * 0.004 + vec2(t * 0.05, 0.0)), noise(P * 0.004 + vec2(5.2, -t * 0.04)));
    // 바람에 이는 잔물결 결 (가로로 길쭉한 얼룩이 천천히 흘러가요)
    vec2 aq = vec2(P.x * 0.03 + P.y * 0.012 - t * 0.16, P.y * 0.058 - P.x * 0.008) + warp * 1.8;
    float tex = noise(aq) * 0.6 + noise(aq * 2.1 + vec2(-t * 0.21, 5.1)) * 0.3 + noise(aq * 4.3 + vec2(t * 0.1, 9.7)) * 0.15;
    w *= 1.0 + 0.1 * tex * deep;
    float crest = pow(max(0.0, noise(aq * 1.3 + vec2(t * 0.05, 2.2))), 3.0);
    w += vec3(0.05, 0.1, 0.13) * crest * deep * calm;

    // 하얀 물결 줄: 먼 바다에서 생겨 바닷가 쪽으로 오다가 사라져요
    for (int i = 0; i < 2; i++) {
      float fi = float(i);
      float pp = t / period + fi * 0.5 + 0.18 - P.y / IMG.y * 0.42;
      float pc = floor(pp), pf = fract(pp);
      float pos = 380.0 - 175.0 * pf + 22.0 * noise(vec2(P.y * 0.004 + fi * 5.1, pc * 1.3));
      float seg = smoothstep(0.28, 0.62, noise(vec2(P.y * 0.0058 + fi * 7.3 + pc * 3.1, pc * 0.7 + fi)));
      float life = smoothstep(0.0, 0.22, pf) * (1.0 - smoothstep(0.62, 0.95, pf));
      float wd = 4.0 + 6.0 * seg;
      float x = sj - pos;
      float line = exp(-x * x / (2.0 * wd * wd));
      float glow = exp(-x * x / (2.0 * 16.0 * 16.0)) * 0.12;
      w = mix(w, vec3(0.9, 0.94, 0.97), clamp((line + glow) * seg * life * calm, 0.0, 1.0));
    }

    // 얕은 곳: 둥근 물 칸 사이로 하얀 거품 (바닷가로 갈수록 거품이 많아요)
    float adv = off * exp(-s / 110.0) / 52.0;
    vec2 lq = P / 52.0 + 0.3 * vec2(noise(P * 0.012 + t * 0.03), noise(P * 0.012 + 7.0 - t * 0.03));
    lq.x -= adv;
    float F1 = cells(lq, t * calm) + 0.05 * noise(lq * 3.0 + t * 0.1);
    float far = smoothstep(25.0, 165.0, sj);
    float rad = mix(0.42, 0.58, far);
    float blob = 1.0 - smoothstep(rad - 0.07, rad + 0.03, F1);
    float laceAmt = 1.0 - smoothstep(125.0, 205.0, sj);
    vec3 laceCol = mix(vec3(0.96, 0.97, 0.93), vec3(0.62, 0.9, 0.9), smoothstep(80.0, 170.0, sj));
    float laceA = (1.0 - blob) * laceAmt * mix(0.9, 0.45, far);
    // 칸 안: 가운데는 조금 짙고 가장자리는 살짝 밝게
    w *= 1.0 - 0.06 * blob * (1.0 - smoothstep(0.0, rad, F1)) * laceAmt;
    w += vec3(0.05, 0.06, 0.05) * blob * smoothstep(rad - 0.16, rad - 0.02, F1) * laceAmt;
    w = mix(w, laceCol, laceA);

    // 얕은 물 아래 물빛 일렁임
    float cn = 1.0 - abs(noise(P * 0.024 + vec2(t * 0.22, -t * 0.17)) + 0.5 * noise(P * 0.055 - vec2(t * 0.3, t * 0.1)));
    w += vec3(0.65, 0.95, 1.0) * pow(max(cn, 0.0), 6.0) * 0.12 * (1.0 - deep) * calm;
    // 경계의 밝은 청록빛
    w += vec3(0.05, 0.16, 0.15) * exp(-pow((sj - 198.0) / 36.0, 2.0)) * (0.6 + 0.4 * noise(P * 0.02 + t * 0.1));

    // 물고기 그림자
    float fsh = 0.0;
    for (int i = 0; i < 6; i++) {
      if (float(i) >= uNFish) break;
      vec4 fi = uFish[i];
      vec2 q = P - fi.xy;
      float ca = cos(fi.z), sa = sin(fi.z);
      vec2 lq2 = vec2(ca * q.x + sa * q.y, -sa * q.x + ca * q.y);   // x = 앞, y = 옆
      float L = fi.w;
      if (abs(lq2.x) > L || abs(lq2.y) > L) continue;
      float tail = smoothstep(0.1 * L, -0.6 * L, lq2.x);
      lq2.y -= sin(t * (3.0 + 7.0 * uFishS[i]) + float(i) * 2.1 - lq2.x * 0.12) * 0.13 * L * tail * (0.35 + 0.65 * uFishS[i]);
      float body = length(vec2(lq2.x / (0.5 * L), lq2.y / (0.21 * L)));
      float fin = 0.0;
      float u = -(lq2.x + 0.42 * L) / (0.28 * L);
      if (u > 0.0 && u < 1.0) fin = (1.0 - smoothstep(0.0 + 0.8 * u, 0.35 + 0.95 * u, abs(lq2.y) / (0.2 * L))) * (1.0 - smoothstep(0.6, 1.0, u));
      float sh = max(1.0 - smoothstep(0.55, 1.15, body), fin * 0.75);
      fsh = max(fsh, sh);
    }
    w *= 1.0 - 0.36 * fsh;

    // 노을 바다 빛길: 해가 지는 바다 쪽(왼쪽)에서 바닷가까지 금빛 반짝임
    if (uSun > 0.0) {
      float by = 470.0 + 38.0 * sin(P.x * 0.0035 + 1.0) + 14.0 * noise(vec2(P.x * 0.01, t * 0.1));
      float bw = 95.0 - 0.025 * P.x;
      float band = exp(-pow((P.y - by) / bw, 2.0)) * smoothstep(150.0, 300.0, s);
      vec2 gq = P / vec2(13.0, 7.0) + vec2(t * 0.08, 0.0);
      vec2 gid = floor(gq), gfp = fract(gq);
      float gr = hash(gid + 4.2), gl2 = fract(t * (0.5 + 0.9 * gr) + hash(gid + 9.9));
      float gon = smoothstep(0.0, 0.1, gl2) * (1.0 - smoothstep(0.15, 0.4, gl2)) * step(0.3, gr);
      vec2 gdd = (gfp - vec2(0.25 + 0.5 * hash(gid + 1.3), 0.25 + 0.5 * hash(gid + 7.7))) * vec2(13.0, 7.0);
      float gdot = exp(-(gdd.x * gdd.x) / (3.0 + 6.0 * hash(gid + 2.4)) - (gdd.y * gdd.y) / 0.9);
      sunG = vec3(1.0, 0.82, 0.5) * gdot * gon * 0.9 * band * uSun;
      sunMix = band * uSun * (0.42 + 0.14 * noise(P * 0.008 + vec2(t * 0.15, 0.0)));
    }

    // 물가 쪽은 얕아서 모래가 비쳐요
    w = mix(w, c * vec3(0.86, 0.96, 0.95), 0.22 * smoothstep(-38.0, 0.0, dw));

    // 반짝임: 깊은 바다 위
    float gl = 0.0;
    for (int layer = 0; layer < 2; layer++) {
      float sz = layer == 0 ? 34.0 : 15.0;
      vec2 gp = P / sz + vec2(t * 0.02, 0.0);
      vec2 id = floor(gp), fp = fract(gp);
      float r1h = hash(id + float(layer) * 7.7), r2h = hash(id + 19.3 + float(layer));
      vec2 ctr = vec2(0.2 + 0.6 * hash(id + 2.2), 0.2 + 0.6 * hash(id + 5.9));
      float life = fract(t * (0.13 + 0.22 * r1h) + r2h);
      float on = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.12, 0.3, life));
      vec2 dd = (fp - ctr) * sz;
      float star = exp(-dot(dd, dd) / 2.2) + 0.55 * exp(-(dd.x * dd.x) / 0.7 - (dd.y * dd.y) / 18.0) + 0.55 * exp(-(dd.y * dd.y) / 0.7 - (dd.x * dd.x) / 18.0);
      float md0 = length((P - uMoon.xy) * vec2(1.0, 0.55));
      float mg = exp(-md0 * md0 / (2.0 * 230.0 * 230.0)) * uMoon.z;
      float dens = layer == 0 ? step(0.8, r1h) : step(0.62, r1h) * mg * 1.3;
      gl += star * on * dens;
    }
    // 그림 속 같은 짧은 하얀 반짝임 (잔물결 끝)
    vec2 sq = vec2(P.x / 52.0 - t * 0.03, P.y / 30.0);
    vec2 sid = floor(sq), sfp = fract(sq);
    float sh1 = hash(sid + 3.3), sl = fract(t * (0.08 + 0.12 * sh1) + hash(sid + 8.1));
    float son = smoothstep(0.0, 0.15, sl) * (1.0 - smoothstep(0.3, 0.6, sl)) * step(0.7, sh1);
    vec2 sc = vec2(0.2 + 0.6 * hash(sid + 1.7), 0.25 + 0.5 * hash(sid + 4.4));
    vec2 sdd = (sfp - sc) * vec2(52.0, 30.0);
    float ang = (hash(sid + 6.6) - 0.5) * 0.9;
    sdd = vec2(cos(ang) * sdd.x + sin(ang) * sdd.y, -sin(ang) * sdd.x + cos(ang) * sdd.y);
    float slen = 18.0 + 40.0 * hash(sid + 2.9);
    float slick = exp(-(sdd.x * sdd.x) / slen - (sdd.y * sdd.y) / 1.6);
    w = mix(w, vec3(0.92, 0.95, 1.0), slick * son * deep * 0.75 * calm);
    // 물가의 하얀 거품 띠
    float fw = 18.0 + 8.0 * f + 4.0 * noise(vec2(P.y * 0.05, t * 0.3));
    float foam = smoothstep(-fw, -fw * 0.45, dw) * (1.0 - smoothstep(-0.5, 1.5, dw));
    foam *= 0.82 + 0.18 * noise(vec2(P.y * 0.09, P.x * 0.09 + t * 0.4));
    w = mix(w, vec3(0.95, 0.95, 0.91), clamp(foam, 0.0, 1.0));
    float edgeA = 1.0 - smoothstep(0.0, 2.0, dw);
    c = mix(c, w, edgeA);
    m.r = deep * edgeA;     // 아래에서 반짝임 · 달빛에 써요
    m.g = gl * edgeA;
  } else { m.r = 0.0; m.g = 0.0; }

  // 캐릭터 · 유리병 (유리병은 그림자도 살짝)
  bool inWater = dw < 0.0;
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNSpr) break;
    vec4 r = uSprR[i];
    if (i == 3) {
      vec3 Ps = vec3(P + vec2(5.0, 4.0), 1.0);
      vec2 Ls = vec2(dot(uI0[i], Ps), dot(uI1[i], Ps));
      if (Ls.x > 0.0 && Ls.y > 0.0 && Ls.x < r.z && Ls.y < r.w)
        c *= 1.0 - 0.28 * texture2D(uSpr, (r.xy + Ls) / uAtlas).a * uSprA[i] * (inWater ? 0.4 : 1.0);
    }
    vec3 P1 = vec3(P, 1.0);
    vec2 L = vec2(dot(uI0[i], P1), dot(uI1[i], P1));
    if (L.x > 0.0 && L.y > 0.0 && L.x < r.z && L.y < r.w) {
      vec4 sp = texture2D(uSpr, (r.xy + L) / uAtlas);
      vec3 sc = sp.rgb;
      if (i == 3 && inWater) sc = mix(sc, c, 0.3);
      c = mix(c, sc, sp.a * uSprA[i]);
    }
  }

  // 시간대 색
  c = c * uMul + uAdd;
  c = mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, uSat);
  float g = clamp((P.x / IMG.x) * 0.65 + (P.y / IMG.y) * 0.35, 0.0, 1.0);
  c *= mix(vec3(1.0), uWarm.rgb, uWarm.a * (0.45 + 0.75 * g));
  float seaA = step(dw, 3.0);
  c += uWarm.rgb * vec3(0.10, 0.06, 0.05) * uWarm.a * seaA * (1.0 - uNight);
  float md = length((P - uMoon.xy) * vec2(1.0, 0.55));
  float moonGlow = exp(-md * md / (2.0 * 230.0 * 230.0)) * uMoon.z;
  c += vec3(0.16, 0.2, 0.3) * moonGlow * (0.35 + 0.65 * seaA);
  vec2 vq = P / IMG - 0.5;
  c *= 1.0 - uNight * 0.28 * smoothstep(0.25, 0.75, length(vq * vec2(1.0, 1.25)));
  c += uGlint.rgb * m.g * uGlint.a * m.r;
  c = mix(c, vec3(0.96, 0.66, 0.38), sunMix);
  c += sunG;

  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
`;

  // ── 캐릭터 움직임: 숨 쉬듯 살짝 커졌다 작아지고, 좌우로 살랑살랑
  //  o.sway = 흔들리는 각도(도), o.hopEvery = 몇 초마다 뛰는지 [가장 짧게, 가장 길게] (없으면 안 뛰어요), o.hopH = 뛰는 높이(px)
  function rnd(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function pose(o, i, t) {
    const ph = i * 1.7;
    let sy = 1 + 0.013 * Math.sin(t * 2 * Math.PI / 3.3 + ph), sx = 1 - 0.006 * Math.sin(t * 2 * Math.PI / 3.3 + ph);
    let rot = (o.sway || 2) * Math.PI / 180 * Math.sin(t * 2 * Math.PI / (5.1 + i * 0.7) + ph * 2.3);
    let dy = 0, hop = 0;
    // 뛰는 때: 구간마다 한 번, 구간 안 아무 때나
    if (!o.hopEvery) return { dx: 0, dy: 0, rot, sx, sy, hop: 0 };
    const ev = o.hopEvery, len = (ev[0] + ev[1]) / 2;
    const k = Math.floor((t + i * 3.1) / len), local = (t + i * 3.1) - k * len;
    const start = 0.5 + rnd(k * 3 + i * 11) * (len - 2.5);
    const u = local - start, d1 = 0.42, d2 = 0.36, gap = 0.06;
    const H = o.hopH || 12;
    if (u > -0.12 && u < d1 + gap + d2 + 0.16) {
      let h = 0;
      if (u >= 0 && u < d1) { const v = u / d1; h = 4 * v * (1 - v) * H; }
      else if (u >= d1 + gap && u < d1 + gap + d2) { const v = (u - d1 - gap) / d2; h = 4 * v * (1 - v) * H * 0.6; }
      dy = -h; hop = h / H;
      // 뛰기 전 · 내려앉을 때 살짝 납작
      const land = [0, d1, d1 + gap, d1 + gap + d2].map(x => Math.exp(-Math.pow((u - x) / 0.05, 2))).reduce((a, b) => a + b, 0);
      sy *= 1 - 0.07 * Math.min(1, land); sx *= 1 + 0.045 * Math.min(1, land);
      sx *= 1 - 0.02 * hop; sy *= 1 + 0.03 * hop;
      rot *= 1 - 0.6 * Math.min(1, hop * 3);
    }
    return { dx: 0, dy, rot, sx, sy, hop };
  }

  // 노을 빛길 세기 (오후 5시쯤부터 7시 전까지)
  function sunsetAt(h) {
    const up = Math.min(1, Math.max(0, (h - 16.9) / 0.8)), down = Math.min(1, Math.max(0, (19.0 - h) / 0.7));
    const k = Math.min(up, down); return k * k * (3 - 2 * k);
  }
  // 파도가 지금 원래 물가에서 얼마나 올라와 있는지 (px, 그림과 똑같은 계산)
  function waveOff(y, t) {
    let ph = t / 9 - y / IH * 0.42 + 0.06 * Math.sin(y * 0.004 + t * 0.07);
    const cyc = Math.floor(ph); ph -= cyc;
    const amp = 0.8 + 0.2 * Math.sin(y * 0.0062 + cyc * 1.7) + 0.12 * Math.sin(y * 0.019 + cyc * 2.9);
    let f;
    if (ph < 0.34) { const k = ph / 0.34; f = 1 - (1 - k) * (1 - k); } else { const k = (ph - 0.34) / 0.66; f = 1 - k * k * (3 - 2 * k); }
    return (-18 + 48 * f) * amp;
  }
  // 물가 선 (줄마다 x): edge.png 에서 읽어요
  function edgeFrom(img) {
    const cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height;
    const cx = cv.getContext("2d"); cx.drawImage(img, 0, 0);
    const d = cx.getImageData(0, 0, img.width, 1).data, out = new Float32Array(IH);
    for (let y = 0; y < IH; y++) out[y] = (d[y * 4] * 256 + d[y * 4 + 1]) / 16;
    return out;
  }

  function create(canvas, opt) {
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: !!opt.keep, powerPreference: "low-power" });
    if (!gl) return null;
    function sh(type, src) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ["uImg", "uMask", "uEdge", "uCanvas", "uView", "uT", "uMul", "uAdd", "uSat", "uWarm", "uGlint", "uNight", "uMoon", "uCalm",
     "uSpr", "uAtlas", "uI0", "uI1", "uSprR", "uSprA", "uNSpr", "uFish", "uFishS", "uNFish", "uSun"].forEach(n => U[n] = gl.getUniformLocation(pr, n));
    const T = {};
    function tex(unit, img, nearest) {
      const tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tx);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      const f = nearest ? gl.NEAREST : gl.LINEAR;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      T[unit] = tx; return tx;
    }
    tex(0, opt.img); tex(1, opt.mask); tex(2, opt.edge, true);
    gl.uniform1i(U.uImg, 0); gl.uniform1i(U.uMask, 1); gl.uniform1i(U.uEdge, 2);
    // 캐릭터 3 + 유리병 1 (유리병은 늘 4번째 자리)
    const SP = opt.sprites ? opt.sprites.list : [];
    const BT = opt.sprites && opt.sprites.bottle;
    tex(3, opt.sprites ? opt.sprites.img : opt.mask); gl.uniform1i(U.uSpr, 3);
    if (opt.sprites) gl.uniform2f(U.uAtlas, opt.sprites.atlas[0], opt.sprites.atlas[1]);
    const rects = [];
    for (let i = 0; i < 3; i++) { const o = SP[i]; rects.push(...(o ? [o.ax, o.ay, o.w, o.h] : [0, 0, 0, 0])); }
    rects.push(...(BT ? [BT.ax, BT.ay, BT.w, BT.h] : [0, 0, 0, 0]));
    gl.uniform4fv(U.uSprR, new Float32Array(rects));
    gl.uniform1f(U.uNSpr, BT ? 4 : SP.length);

    const api = { fish: [], bottle: null };
    let hour = 12, calm = 1;
    function draw(tSec) {
      const W = canvas.width, H = canvas.height;
      gl.viewport(0, 0, W, H);
      const z = Math.max(W / IW, H / IH);                 // 화면을 꽉 채우게 (cover)
      gl.uniform2f(U.uCanvas, W, H);
      gl.uniform3f(U.uView, (W - IW * z) / 2, (H - IH * z) / 2, z);
      gl.uniform1f(U.uT, tSec);
      const L = look(hour);
      gl.uniform3fv(U.uMul, L.mul); gl.uniform3fv(U.uAdd, L.add); gl.uniform1f(U.uSat, L.sat);
      gl.uniform4fv(U.uWarm, L.warm); gl.uniform4fv(U.uGlint, L.glint); gl.uniform1f(U.uNight, L.night);
      const mp = moonAt(hour);
      gl.uniform3f(U.uMoon, mp[0], mp[1], Math.max(0, (L.night - 0.5) * 2));
      gl.uniform1f(U.uCalm, calm);
      gl.uniform1f(U.uSun, sunsetAt(hour));
      // 캐릭터 · 유리병 움직임
      const I0 = [], I1 = [], A = [];
      const put = (fx, fy, Fx, Fy, rot, sx, sy, a) => {
        const cs = Math.cos(rot), sn = Math.sin(rot);
        I0.push(cs / sx, sn / sx, fx - (cs * Fx + sn * Fy) / sx);
        I1.push(-sn / sy, cs / sy, fy - (-sn * Fx + cs * Fy) / sy);
        A.push(a);
      };
      for (let i = 0; i < 3; i++) {
        const o = SP[i];
        if (!o) { put(0, 0, -9999, -9999, 0, 1, 1, 0); continue; }
        const p = pose(o, i, tSec * calm);
        put(o.fx, o.fy, o.x + o.fx + p.dx, o.y + o.fy + p.dy, p.rot, p.sx, p.sy, 1);
      }
      const b = api.bottle;
      if (BT && b) put(BT.w / 2, BT.h / 2, b.x, b.y, b.rot, b.s || 1, b.s || 1, b.alpha);
      else put(0, 0, -9999, -9999, 0, 1, 1, 0);
      gl.uniform3fv(U.uI0, new Float32Array(I0)); gl.uniform3fv(U.uI1, new Float32Array(I1)); gl.uniform1fv(U.uSprA, new Float32Array(A));
      // 물고기
      const F = new Float32Array(24), FS_ = new Float32Array(6);
      api.fish.slice(0, 6).forEach((f, i) => { F.set([f.x, f.y, f.a, f.len], i * 4); FS_[i] = Math.min(1, f.v / 120); });
      gl.uniform4fv(U.uFish, F); gl.uniform1fv(U.uFishS, FS_); gl.uniform1f(U.uNFish, Math.min(6, api.fish.length));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    return Object.assign(api, { draw, setHour(h) { hour = h; }, setCalm(v) { calm = v; }, look });
  }
  window.BeachSea = { create, look, moonAt, pose, waveOff, edgeFrom, sunsetAt, IW, IH };
})();
