(function () {
  "use strict";

  var REF_W = 1080;
  var REF_H = 1350;
  var REF_ASPECT = REF_W / REF_H;
  var FRAME_MS = 1000 / 60;
  var ENTRY_REF = 12.6;
  var VIEW_WIDE = 31.7;
  var VIEW_CLOSE = 22.0;
  var SCENE_GAIN = 0.6;
  var TICKS = [0.05, 0.12, 0.19, 0.26, 0.33, 0.39, 0.46, 0.53, 0.59, 0.66, 0.72, 0.78, 0.84, 0.9, 0.96];
  var REBLOOM_TICKS = [0.72, 0.78, 0.84, 0.9, 0.96];
  var REBLOOM_S = 3.6;
  var AUTO_REBLOOM_HOLD = 2.4;
  var MAXV = 4600;
  var STRIDE = 12;
  var GLYPHS = 20;
  var DEG = Math.PI / 180;

  var SETTINGS = {
    textColor: "#0a0a0a",
    font: {
      fontFamily: '"IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace',
      fontWeight: 500,
      fontStyle: "normal",
      fontSize: 32,
      letterSpacing: "0.02em",
      lineHeight: "0.95em"
    },
    readouts: { show: true, tags: 1, every: 3.5 },
    flowers: 3,
    scale: 92,
    glyphSize: 18,
    colors: {
      petal: "#1f2fa6",
      highlight: "#4353d6",
      rim: "#7224b8",
      stem: "#0a5a41"
    },
    look: { glow: 4, shimmer: 4, dust: 2 },
    placement: { x: 0, y: 0, angle: 0, tilt: 0 },
    entrance: { animate: true, delay: 0.2, duration: 9.0, pushIn: true },
    pointer: { drag: false, light: 0, tap: false },
    motion: { sway: 4, turn: 0, breathe: 3 },
    advanced: {
      fov: 26,
      elevation: 4,
      view: 0,
      glyphAspect: 0.742,
      edgeDepth: 0.45,
      exposure: 1,
      reach: 150,
      maxDpr: 2
    }
  };

  var SCENE_VS = [
    "#version 300 es",
    "layout(location=0) in vec3 aP;",
    "layout(location=1) in vec3 aN;",
    "layout(location=2) in vec3 aT;",
    "layout(location=3) in vec3 aX;",
    "uniform mat4 uVP;",
    "uniform mat4 uM;",
    "uniform vec2 uFbo;",
    "out vec3 vN;",
    "out vec3 vW;",
    "out vec3 vX;",
    "out vec2 vG;",
    "out float vD;",
    "void main() {",
    "    vec4 w = uM * vec4(aP, 1.0);",
    "    vec4 c = uVP * w;",
    "    vec4 c2 = uVP * (uM * vec4(aP + aT * 0.05, 1.0));",
    "    vec2 d = (c2.xy / c2.w - c.xy / c.w) * uFbo;",
    "    float a = atan(d.y, d.x + 1e-9);",
    "    vG = vec2(cos(2.0 * a), sin(2.0 * a));",
    "    vN = mat3(uM) * aN;",
    "    vW = w.xyz;",
    "    vX = aX;",
    "    vD = c.w;",
    "    gl_Position = c;",
    "}"
  ].join("\n");

  var SCENE_FS = [
    "#version 300 es",
    "precision highp float;",
    "in vec3 vN;",
    "in vec3 vW;",
    "in vec3 vX;",
    "in vec2 vG;",
    "in float vD;",
    "uniform vec3 uEye;",
    "uniform vec3 uKey;",
    "uniform vec3 uPetal;",
    "uniform vec3 uHigh;",
    "uniform vec3 uRim;",
    "uniform vec3 uStem;",
    "uniform vec2 uPtr;",
    "uniform vec2 uFboPx;",
    "uniform float uPtrAmt;",
    "uniform float uPtrR;",
    "uniform float uDepth0;",
    "uniform float uGain;",
    "uniform float uExpo;",
    "layout(location=0) out vec4 o0;",
    "layout(location=1) out vec4 o1;",
    "float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }",
    "float vnoise(vec2 p) {",
    "    vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);",
    "    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);",
    "}",
    "void main() {",
    "    vec3 V = normalize(uEye - vW);",
    "    vec3 N = normalize(vN);",
    "    if (dot(N, V) < 0.0) N = -N;",
    "    float part = vX.z;",
    "    float u = vX.x;",
    "    float v = vX.y;",
    "    vec3 alb;",
    "    if (part < 0.5) {",
    "        float vein = 0.5 + 0.5 * sin(v * 22.0 + vnoise(vec2(u * 5.0, v * 2.0)) * 5.0);",
    "        alb = mix(uPetal, uHigh, 0.06 + 0.24 * u) * (0.7 + 0.5 * vein) * (0.45 + 0.6 * vnoise(vec2(u * 11.0, v * 6.0)) + 0.5 * vnoise(vec2(u * 31.0, v * 17.0)));",
    "    } else if (part < 1.5) {",
    "        float sig = (1.0 - smoothstep(0.06, 0.42, u)) * (1.0 - smoothstep(0.15, 0.7, abs(v)));",
    "        float vein = 0.5 + 0.5 * sin(v * 34.0 + vnoise(vec2(u * 6.0, v * 3.0)) * 4.0);",
    "        float mot = vnoise(vec2(u * 9.0, v * 5.0)) * 0.6 + vnoise(vec2(u * 23.0, v * 13.0)) * 0.4;",
    "        alb = uPetal * (0.45 + 1.0 * mot);",
    "        alb = mix(alb, uHigh * (0.4 + 0.8 * vein), sig * 0.9);",
    "    } else if (part < 2.5) {",
    "        alb = mix(uHigh, vec3(0.55, 0.92, 1.0), 0.4);",
    "    } else if (part < 3.5) {",
    "        alb = uStem;",
    "    } else {",
    "        alb = uStem * (0.38 + 0.3 * step(0.0, v)) * (0.7 + 0.6 * vnoise(vec2(u * 14.0, v * 2.0)));",
    "    }",
    "    if (part < 2.5) alb = mix(alb, uRim, smoothstep(0.78, 1.0, abs(v)) * 0.45 * smoothstep(0.15, 0.6, u));",
    "    float wrap = 0.5 + 0.5 * dot(N, uKey);",
    "    float ndl = max(dot(N, uKey), 0.0);",
    "    float fres = pow(1.0 - max(dot(N, V), 0.0), 2.0);",
    "    vec3 H = normalize(uKey + V);",
    "    float spec = pow(max(dot(N, H), 0.0), 18.0);",
    "    vec3 cool = mix(uHigh, vec3(0.62, 0.95, 1.0), 0.45);",
    "    float ao = part < 2.5 ? mix(0.4, 1.0, smoothstep(0.0, 0.45, u)) : 1.0;",
    "    vec3 c = alb * ao * (0.04 + 1.05 * pow(wrap, 3.0) + 0.35 * ndl) + uHigh * spec * 0.7 * ao + cool * fres * 0.3;",
    "    vec2 pd = (gl_FragCoord.xy - uPtr) * uFboPx / uPtrR;",
    "    float pl = uPtrAmt * exp(-dot(pd, pd));",
    "    vec3 iri = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + dot(N, V) * 1.3 + u * 0.6));",
    "    c += pl * (mix(uHigh, iri, 0.55) * 0.85 + c * 0.6);",
    "    c *= uExpo;",
    "    o0 = vec4(min(c * uGain, vec3(1.0)), 1.0);",
    "    o1 = vec4(vG * 0.5 + 0.5, clamp((vD - uDepth0) / 16.0 + 0.5, 0.0, 1.0), part / 5.0);",
    "}"
  ].join("\n");

  var QUAD_VS = [
    "#version 300 es",
    "void main() {",
    "    vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));",
    "    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);",
    "}"
  ].join("\n");

  var CELL_FS = [
    "#version 300 es",
    "precision highp float;",
    "precision highp int;",
    "uniform sampler2D uS0;",
    "uniform sampler2D uS1;",
    "uniform sampler2D uHalo;",
    "uniform ivec2 uGrid;",
    "uniform float uTime;",
    "uniform float uShim;",
    "uniform float uDust;",
    "uniform float uEdgeD;",
    "uniform float uCellAsp;",
    "uniform float uGain;",
    "uniform vec2 uPtrC;",
    "uniform float uPtrAmt;",
    "uniform float uPtrR;",
    "out vec4 o;",
    "const float PI = 3.14159265;",
    "float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }",
    "int lineG(float a, bool dbl) {",
    "    a = mod(a, PI);",
    "    int k = int(floor(a / (PI * 0.25) + 0.5)) % 4;",
    "    if (dbl) return k == 0 ? 9 : k == 1 ? 8 : k == 2 ? 7 : 10;",
    "    return k == 0 ? 5 : k == 1 ? 4 : k == 2 ? 3 : 6;",
    "}",
    "void main() {",
    "    ivec2 c = ivec2(gl_FragCoord.xy);",
    "    ivec2 b = c * 2;",
    "    ivec2 hi = uGrid * 2 - 1;",
    "    float cv[16];",
    "    for (int j = 0; j < 4; j++)",
    "        for (int i = 0; i < 4; i++)",
    "            cv[j * 4 + i] = texelFetch(uS0, clamp(b + ivec2(i - 1, j - 1), ivec2(0), hi), 0).a;",
    "    float gx = 0.0, gy = 0.0;",
    "    for (int k = 0; k < 4; k++) {",
    "        float w = (k == 1 || k == 2) ? 2.0 : 1.0;",
    "        gx += w * (cv[k * 4 + 2] + cv[k * 4 + 3] - cv[k * 4] - cv[k * 4 + 1]);",
    "        gy += w * (cv[8 + k] + cv[12 + k] - cv[k] - cv[4 + k]);",
    "    }",
    "    float inner = (cv[5] + cv[6] + cv[9] + cv[10]) * 0.25;",
    "    vec3 col = vec3(0.0);",
    "    vec2 gr = vec2(0.0);",
    "    float dmin = 1.0, dmax = 0.0, mat = 0.0, ws = 0.0;",
    "    vec4 dd = vec4(0.0);",
    "    for (int k = 0; k < 4; k++) {",
    "        ivec2 p = b + ivec2(k & 1, k >> 1);",
    "        vec4 a = texelFetch(uS0, p, 0);",
    "        vec4 s = texelFetch(uS1, p, 0);",
    "        dd[k] = s.z;",
    "        if (a.a > 0.5) {",
    "            col += a.rgb;",
    "            gr += s.xy * 2.0 - 1.0;",
    "            dmin = min(dmin, s.z);",
    "            dmax = max(dmax, s.z);",
    "            mat = max(mat, s.w);",
    "            ws += 1.0;",
    "        }",
    "    }",
    "    vec2 pc = (vec2(c) + 0.5 - uPtrC) * vec2(uCellAsp, 1.0) / uPtrR;",
    "    float hv = uPtrAmt * exp(-dot(pc, pc));",
    "    vec2 cf = vec2(c);",
    "    float rate = uShim + hv * 14.0;",
    "    float seed = h12(cf * 1.7 + 3.1);",
    "    float tick = floor(uTime * rate + seed * 13.0);",
    "    float hs = h12(cf + tick * vec2(17.31, 9.13));",
    "    float h2 = h12(cf * 1.31 + tick * vec2(5.17, 13.7) + 41.0);",
    "    int g = 0;",
    "    vec3 tint = vec3(0.0);",
    "    if (ws < 0.5 || inner < 0.12) {",
    "        vec3 halo = texelFetch(uHalo, c, 0).rgb;",
    "        float hl = max(halo.r, max(halo.g, halo.b));",
    "        if (uDust > 0.0 && hl > 0.012) {",
    "            float col0 = h12(vec2(cf.x, 7.0));",
    "            vec2 q = vec2(cf.x, cf.y - floor(uTime * (1.2 + col0 * 1.4) + col0 * 9.0));",
    "            float pr = uDust * 0.011 * smoothstep(0.012, 0.18, hl);",
    "            float hq = h12(q * 1.13 + 0.5);",
    "            if (hq < pr) {",
    "                g = hq < pr * 0.12 ? 17 : (hq < pr * 0.25 ? 12 : 1);",
    "                tint = halo / max(hl, 1e-4) * (0.55 + 0.4 * h12(q + 9.0));",
    "            }",
    "        }",
    "        o = vec4(tint, float(g) / 255.0);",
    "        return;",
    "    }",
    "    col /= ws * uGain;",
    "    gr /= ws;",
    "    float ga = 0.5 * atan(gr.y, gr.x + 1e-9);",
    "    float mx = max(col.r, max(col.g, col.b));",
    "    float L = 0.6 * mx + 0.4 * dot(col, vec3(0.3, 0.5, 0.2));",
    "    vec3 hue = col / max(mx, 1e-3);",
    "    float gl = length(vec2(gx, gy)) / 12.0;",
    "    bool sil = inner < 0.9 && gl > 0.22;",
    "    bool dedge = (dmax - dmin) * 16.0 > uEdgeD;",
    "    float br;",
    "    if (sil) {",
    "        g = lineG(atan(gy, gx) + PI * 0.5, inner > 0.55);",
    "        br = L * 0.95 + 0.1;",
    "    } else if (dedge) {",
    "        float ex = (dd[1] + dd[3]) - (dd[0] + dd[2]);",
    "        float ey = (dd[2] + dd[3]) - (dd[0] + dd[1]);",
    "        g = lineG(atan(ey, ex) + PI * 0.5, false);",
    "        br = L * 1.1 + 0.12;",
    "    } else if (mat > 0.55) {",
    "        float r = L * 1.3 + (hs - 0.5) * 0.3;",
    "        if (r < 0.12) g = h2 < 0.4 ? 1 : 0;",
    "        else if (h2 < 0.05) g = h2 < 0.025 ? 12 : 13;",
    "        else g = lineG(ga, r > 0.38);",
    "        br = L;",
    "    } else {",
    "        float r = L * 1.3 + (hs - 0.5) * 0.45 + hv * 0.25;",
    "        if (r < 0.1) g = h2 < 0.35 ? 1 : 0;",
    "        else if (r < 0.22) g = h2 < 0.4 ? 1 : (h2 < 0.7 ? 2 : lineG(ga, false));",
    "        else if (r < 0.36) { int k = int(h2 * 5.0); g = k == 0 ? 11 : k == 1 ? 12 : k == 2 ? 13 : k == 3 ? 14 : lineG(ga, false); }",
    "        else if (r < 0.5) { int k = int(h2 * 4.0); g = k == 0 ? 9 : k == 1 ? lineG(ga, true) : k == 2 ? 11 : 12; }",
    "        else if (r < 0.66) { int k = int(h2 * 4.0); g = k < 2 ? 15 : k == 2 ? 9 : 16; }",
    "        else if (r < 0.8) g = h2 < 0.55 ? 17 : (h2 < 0.85 ? 15 : 19);",
    "        else g = h2 < 0.7 ? 17 : (h2 < 0.85 ? 18 : 19);",
    "        br = L;",
    "    }",
    "    float hj = h12(cf * 0.73 + tick * 0.37 + 5.0);",
    "    br *= 0.55 + 0.85 * h12(cf * 2.11 + tick * 0.53 + 17.0);",
    "    vec3 jit = hj < 0.2 ? vec3(0.82, 1.08, 1.12) : (hj > 0.85 ? vec3(1.12, 0.85, 1.05) : vec3(1.0));",
    "    tint = clamp(hue * jit * clamp(0.45 + 0.65 * br, 0.38, 1.0), 0.0, 1.0);",
    "    o = vec4(tint, float(g) / 255.0);",
    "}"
  ].join("\n");

  var BLUR_FS = [
    "#version 300 es",
    "precision highp float;",
    "uniform sampler2D uSrc;",
    "uniform vec2 uOut;",
    "uniform vec2 uStep;",
    "out vec4 o;",
    "void main() {",
    "    vec2 uv = gl_FragCoord.xy / uOut;",
    "    vec3 s = texture(uSrc, uv).rgb * 0.2042;",
    "    s += (texture(uSrc, uv + uStep).rgb + texture(uSrc, uv - uStep).rgb) * 0.1802;",
    "    s += (texture(uSrc, uv + uStep * 2.0).rgb + texture(uSrc, uv - uStep * 2.0).rgb) * 0.1238;",
    "    s += (texture(uSrc, uv + uStep * 3.0).rgb + texture(uSrc, uv - uStep * 3.0).rgb) * 0.0663;",
    "    s += (texture(uSrc, uv + uStep * 4.0).rgb + texture(uSrc, uv - uStep * 4.0).rgb) * 0.0276;",
    "    o = vec4(s, 1.0);",
    "}"
  ].join("\n");

  var FINAL_FS = [
    "#version 300 es",
    "precision highp float;",
    "precision highp int;",
    "uniform sampler2D uCells;",
    "uniform sampler2D uAtlas;",
    "uniform sampler2D uG1;",
    "uniform sampler2D uG2;",
    "uniform ivec2 uGrid;",
    "uniform ivec2 uCell;",
    "uniform vec2 uRes;",
    "uniform vec2 uGridPx;",
    "uniform float uGlowA;",
    "uniform float uGlowB;",
    "uniform int uSplit;",
    "out vec4 o;",
    "void main() {",
    "    vec2 dp = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);",
    "    ivec2 ct = ivec2(dp) / uCell;",
    "    ivec2 cc = ivec2(ct.x, uGrid.y - 1 - ct.y);",
    "    vec4 B = texelFetch(uCells, cc, 0);",
    "    int gi = int(B.a * 255.0 + 0.5);",
    "    ivec2 lp = ivec2(dp) - ct * uCell;",
    "    vec3 ink = vec3(0.0);",
    "    if (gi > 0) {",
    "        int x0 = gi * uCell.x;",
    "        ink.r = texelFetch(uAtlas, ivec2(x0 + clamp(lp.x - uSplit, 0, uCell.x - 1), lp.y), 0).r;",
    "        ink.g = texelFetch(uAtlas, ivec2(x0 + lp.x, lp.y), 0).r;",
    "        ink.b = texelFetch(uAtlas, ivec2(x0 + clamp(lp.x + uSplit, 0, uCell.x - 1), lp.y), 0).r;",
    "    }",
    "    vec2 tuv = vec2(dp.x, uGridPx.y - dp.y) / uGridPx;",
    "    vec3 glow = texture(uG1, tuv).rgb * uGlowA + texture(uG2, tuv).rgb * uGlowB;",
    "    vec3 strokeCol = clamp(B.rgb * 1.05, 0.0, 1.0);",
    "    float strokeA = clamp(ink.g * 1.15, 0.0, 1.0);",
    "    float gmax = max(glow.r, max(glow.g, glow.b));",
    "    float glowA = clamp(gmax * 0.14, 0.0, 0.22);",
    "    vec3 glowCol = glow / max(gmax, 1e-4) * 0.55;",
    "    vec3 premul = strokeCol * strokeA + glowCol * glowA * (1.0 - strokeA);",
    "    float outA = strokeA + glowA * (1.0 - strokeA);",
    "    o = vec4(premul, outA);",
    "}"
  ].join("\n");

  function clamp(v, a, b) {
    return Math.min(b, Math.max(a, v));
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }
  function sstep(a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function easeOut(t) {
    return 1 - (1 - t) * (1 - t);
  }

  var rgbCache = {};
  var probe = null;
  function rgbOf(c) {
    if (rgbCache[c]) return rgbCache[c];
    var src = String(c || "").trim();
    var out = [1, 1, 1];
    if (!probe) probe = document.createElement("canvas").getContext("2d");
    if (probe) {
      probe.fillStyle = "#ffffff";
      probe.fillStyle = src;
      var s = String(probe.fillStyle);
      if (s[0] === "#") {
        var n = parseInt(s.slice(1, 7), 16);
        out = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
      } else {
        var m = s.match(/[\d.]+/g);
        if (m && m.length >= 3) out = [+m[0] / 255, +m[1] / 255, +m[2] / 255];
      }
    }
    rgbCache[c] = out;
    return out;
  }

  function rgba(c, a) {
    return "rgba(" + Math.round(c[0] * 255) + "," + Math.round(c[1] * 255) + "," + Math.round(c[2] * 255) + "," + a + ")";
  }

  function mulberry(seed) {
    var a = seed | 0 || 1;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function fontLen(v, size, fallback, bareIsEm) {
    if (typeof v === "number" && isFinite(v)) return bareIsEm ? v * size : v;
    if (typeof v !== "string" || !v.trim()) return fallback;
    var n = parseFloat(v);
    if (!isFinite(n)) return fallback;
    if (/r?em\s*$/i.test(v)) return n * size;
    if (/%\s*$/.test(v)) return (n / 100) * size;
    if (/px\s*$/i.test(v)) return n;
    return bareIsEm ? n * size : n;
  }

  function mul4(o, a, b) {
    for (var c = 0; c < 4; c += 1) {
      var b0 = b[c * 4];
      var b1 = b[c * 4 + 1];
      var b2 = b[c * 4 + 2];
      var b3 = b[c * 4 + 3];
      for (var r = 0; r < 4; r += 1) {
        o[c * 4 + r] = a[r] * b0 + a[4 + r] * b1 + a[8 + r] * b2 + a[12 + r] * b3;
      }
    }
  }

  function lookAt(o, ex, ey, ez, tx, ty, tz) {
    var zx = ex - tx;
    var zy = ey - ty;
    var zz = ez - tz;
    var l = Math.hypot(zx, zy, zz) || 1;
    zx /= l;
    zy /= l;
    zz /= l;
    var xx = zz;
    var xy = 0;
    var xz = -zx;
    l = Math.hypot(xx, xy, xz) || 1;
    xx /= l;
    xy /= l;
    xz /= l;
    var yx = zy * xz - zz * xy;
    var yy = zz * xx - zx * xz;
    var yz = zx * xy - zy * xx;
    o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0;
    o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0;
    o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
    o[12] = -(xx * ex + xy * ey + xz * ez);
    o[13] = -(yx * ex + yy * ey + yz * ez);
    o[14] = -(zx * ex + zy * ey + zz * ez);
    o[15] = 1;
  }

  function drawAtlas(cv, cw, ch) {
    cv.width = cw * GLYPHS;
    cv.height = ch;
    var c = cv.getContext("2d");
    if (!c) return;
    c.fillStyle = "#000";
    c.fillRect(0, 0, cv.width, ch);
    c.strokeStyle = "#fff";
    c.fillStyle = "#fff";
    var lw = Math.max(1.2, cw * 0.24);
    c.lineWidth = lw;
    c.shadowColor = "rgba(255,255,255,0.5)";
    c.shadowBlur = Math.max(1, cw * 0.18);
    c.lineCap = "butt";
    c.lineJoin = "miter";

    for (var i = 1; i < GLYPHS; i += 1) {
      var ox = i * cw;
      var X = function (f) { return ox + f * cw; };
      var Y = function (f) { return f * ch; };
      var line = function (x0, y0, x1, y1) {
        c.beginPath();
        c.moveTo(X(x0), Y(y0));
        c.lineTo(X(x1), Y(y1));
        c.stroke();
      };
      var ring = function (x, y, r) {
        c.beginPath();
        c.arc(X(x), Y(y), r, 0, Math.PI * 2);
        c.stroke();
      };
      c.save();
      c.beginPath();
      c.rect(ox, 0, cw, ch);
      c.clip();
      switch (i) {
        case 1:
          c.fillRect(Math.round(X(0.5) - lw / 2), Math.round(Y(0.56) - lw / 2), lw, lw);
          break;
        case 2:
          line(0.3, 0.55, 0.7, 0.55);
          break;
        case 3:
          line(0.5, 0.1, 0.5, 0.9);
          break;
        case 4:
          line(0.15, 0.9, 0.85, 0.1);
          break;
        case 5:
          line(0.04, 0.52, 0.96, 0.52);
          break;
        case 6:
          line(0.15, 0.1, 0.85, 0.9);
          break;
        case 7:
          line(0.33, 0.1, 0.33, 0.9);
          line(0.67, 0.1, 0.67, 0.9);
          break;
        case 8:
          line(0.02, 0.86, 0.5, 0.14);
          line(0.5, 0.86, 0.98, 0.14);
          break;
        case 9:
          line(0.08, 0.4, 0.92, 0.4);
          line(0.08, 0.64, 0.92, 0.64);
          break;
        case 10:
          line(0.02, 0.14, 0.5, 0.86);
          line(0.5, 0.14, 0.98, 0.86);
          break;
        case 11:
          c.beginPath();
          c.moveTo(X(0.1), Y(0.56));
          c.lineTo(X(0.28), Y(0.5));
          c.lineTo(X(0.46), Y(0.84));
          c.lineTo(X(0.72), Y(0.16));
          c.lineTo(X(0.94), Y(0.16));
          c.stroke();
          break;
        case 12:
          line(0.1, 0.32, 0.9, 0.32);
          line(0.34, 0.32, 0.3, 0.84);
          c.beginPath();
          c.moveTo(X(0.66), Y(0.32));
          c.lineTo(X(0.66), Y(0.76));
          c.quadraticCurveTo(X(0.68), Y(0.86), X(0.86), Y(0.82));
          c.stroke();
          break;
        case 13:
          c.beginPath();
          c.moveTo(X(0.5), Y(0.24));
          c.lineTo(X(0.88), Y(0.8));
          c.lineTo(X(0.12), Y(0.8));
          c.closePath();
          c.stroke();
          break;
        case 14:
          line(0.2, 0.32, 0.8, 0.8);
          line(0.8, 0.32, 0.2, 0.8);
          break;
        case 15:
          ring(0.29, 0.6, Math.max(1, cw * 0.19));
          ring(0.71, 0.6, Math.max(1, cw * 0.19));
          break;
        case 16:
          c.strokeRect(X(0.24), Y(0.24), cw * 0.52, ch * 0.58);
          break;
        case 17:
          ring(0.5, 0.55, Math.max(1.2, cw * 0.36));
          c.beginPath();
          c.arc(X(0.5), Y(0.55), Math.max(0.8, cw * 0.17), 0, Math.PI * 2);
          c.fill();
          break;
        case 18:
          c.beginPath();
          c.arc(X(0.5), Y(0.55), Math.max(1, cw * 0.27), 0, Math.PI * 2);
          c.fill();
          break;
        case 19:
          ring(0.5, 0.55, Math.max(1.2, cw * 0.4));
          ring(0.5, 0.55, Math.max(0.8, cw * 0.18));
          break;
      }
      c.restore();
    }
  }

  var STEMS = [
    [0.2, 0, 0, 0.12, 5.2, 0.1, -0.2, 10.0, 0.2],
    [0.25, 0, 0.1, 1.15, 3.0, 0.3, 1.75, 6.05, 0.45],
    [0.05, 0, -0.15, -1.3, 2.4, -0.7, -2.7, 4.6, -1.2]
  ];
  var STEM_R = [0.13, 0.105, 0.09];
  var LEAVES = [
    [0.05, 0, 0.05, -0.8, 3.5, 0.2, -2.6, 6.4, 0.3, 0.36, 0.32, 0.9],
    [0.12, 0, 0.18, -0.3, 2.2, 0.45, -1.3, 4.8, 0.55, 0.42, 0.3, -0.7],
    [0.3, 0, 0.0, 0.95, 1.3, -0.15, 1.65, 2.3, -0.3, 0.3, 0.28, 0.6]
  ];
  var FLOWERS = [
    [-0.35, 1, 0.25, 1.2, 1.1],
    [0.1, 1, 0.35, 0.35, 1.05],
    [-0.45, 1, 0.25, 1.2, 0.74]
  ];
  var A_F1C = 0;
  var A_F2C = 1;
  var A_BASE = 3;
  var A_TAG0 = 6;
  var ANCHORS = 32;

  function timeline(t, flowers, o) {
    var seg = function (a, b) { return clamp((t - a) / (b - a), 0, 1); };
    o.stem[0] = easeOut(seg(0, 3.6));
    o.stem[1] = flowers > 1 ? easeOut(seg(2.4, 5.2)) : 0;
    o.stem[2] = flowers > 2 ? easeOut(seg(2.9, 5.4)) : 0;
    o.leaf[0] = easeOut(seg(1.0, 4.2));
    o.leaf[1] = easeOut(seg(1.6, 4.6));
    o.leaf[2] = easeOut(seg(2.4, 5.0));
    o.bud[0] = sstep(3.2, 5.4, t);
    o.bud[1] = flowers > 1 ? sstep(4.6, 6.6, t) : 0;
    o.bud[2] = flowers > 2 ? sstep(5.2, 7.0, t) : 0;
    o.bloom[0] = 0.18 * sstep(3.6, 6.5, t) + 0.82 * sstep(7.2, 9.8, t);
    o.bloom[1] = 0.18 * sstep(5.0, 7.2, t) + 0.82 * sstep(7.8, 10.4, t);
    o.bloom[2] = 0.72 * (0.18 * sstep(5.6, 7.6, t) + 0.82 * sstep(8.2, 10.6, t));
    o.push = sstep(10.2, 12.6, t);
    o.hud = sstep(10.0, 11.0, t);
    return o;
  }

  function initGlyphIris() {
    var root = document.querySelector(".contact__iris");
    var canvas = root ? root.querySelector(".contact__iris-gl") : null;
    var hud = root ? root.querySelector(".contact__iris-hud") : null;
    if (!root || !canvas || !hud) return;

    var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var gl = null;
    var sceneP = null;
    var cellP = null;
    var blurP = null;
    var finalP = null;
    var vao = null;
    var quadVao = null;
    var vbo = null;
    var ibo = null;
    var idxCount = 0;
    var half = false;
    var sceneFbo = null;
    var sceneTex = [];
    var sceneDepth = null;
    var cells = null;
    var g1a = null;
    var g1b = null;
    var g2a = null;
    var g2b = null;
    var atlasTex = null;
    var atlasCv = document.createElement("canvas");
    var atlasKey = "";
    var hudCtx = hud.getContext("2d");

    var lw = 0;
    var lh = 0;
    var shown = 1;
    var D = 1;
    var Wd = 1;
    var Hd = 1;
    var cw = 7;
    var ch = 10;
    var cols = 1;
    var rows = 1;
    var k = 1;
    var ox = 0;
    var oy = 0;

    var raf = 0;
    var last = 0;
    var due = 0;
    var dead = false;
    var lost = false;
    var onScreen = false;
    var hasEntered = false;
    var q = 1;
    var slowN = 0;
    var fastN = 0;
    var gapEma = FRAME_MS;
    var prevNow = 0;
    var warm = 0;
    var clk = 0;
    var entT = 0;
    var entStarted = false;
    var delayLeft = SETTINGS.entrance.delay;
    var dirty = true;

    var ptr = {
      cx: 0, cy: 0, u: 0.5, v: 0.5, su: 0.5, sv: 0.5,
      has: false, moved: false, amt: 0, inside: 0,
      down: false, dragging: false, sx: 0, sy: 0, px: 0, py: 0, t0: 0, travel: 0
    };
    var yaw = 0;
    var yawV = 0;
    var pitch = 0;
    var pitchV = 0;
    var turnA = 0;
    var rebloom = -1;
    var autoBloomHold = 0;
    var rectW = 1;
    var rectH = 1;
    var rectL = 0;
    var rectT = 0;
    var rectN = 0;

    var verts = new Float32Array(MAXV * STRIDE);
    var nv = 0;
    var patches = [];
    var patchesDone = false;
    var gp = new Float64Array(40 * 12 * 3);
    var anchors = new Float64Array(ANCHORS * 5);
    var anchorOn = new Uint8Array(ANCHORS);
    var tagAnchorN = 0;
    var basis = new Float64Array(9);
    var bendX = 0;
    var bendZ = 0;

    var VP = new Float32Array(16);
    var VPf = new Float32Array(16);
    var M = new Float32Array(16);
    var view = new Float32Array(16);
    var proj = new Float32Array(16);
    var post = new Float32Array(16);
    var tmpM = new Float32Array(16);
    var eye = new Float32Array(3);
    var depth0 = 30;

    var tags = [];
    var nextHop = 0;
    var rng = mulberry(0x1e15);
    var proj2 = new Float64Array(3);
    var bo = new Float64Array(6);

    var ZERO4 = new Float32Array(4);
    var DB1 = [36064];
    var DB2 = [36064, 36065];
    var TL = { stem: [0, 0, 0], leaf: [0, 0, 0], bud: [0, 0, 0], bloom: [0, 0, 0], push: 0, hud: 0 };

    function alive() {
      return !dead && !lost && onScreen && !document.hidden;
    }

    function shader(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
      return s;
    }

    function program(vs, fs) {
      var p = gl.createProgram();
      gl.attachShader(p, shader(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
      var u = {};
      var n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < n; i += 1) {
        var a = gl.getActiveUniform(p, i);
        if (a) u[a.name.replace(/\[0\]$/, "")] = gl.getUniformLocation(p, a.name);
      }
      return { p: p, u: u };
    }

    function tex(w, h, linear, floatTex) {
      var t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      var f = linear ? gl.LINEAR : gl.NEAREST;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (floatTex) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      return t;
    }

    function target(w, h, linear, floatTex) {
      var t = tex(w, h, linear, floatTex);
      var fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return { tex: t, fbo: fbo, w: w, h: h };
    }

    function dropTarget(t) {
      if (!t || !gl) return;
      gl.deleteTexture(t.tex);
      gl.deleteFramebuffer(t.fbo);
    }

    function initGL() {
      gl = canvas.getContext("webgl2", {
        antialias: false,
        alpha: true,
        premultipliedAlpha: true,
        depth: false,
        stencil: false,
        powerPreference: "low-power",
        preserveDrawingBuffer: true
      });
      if (!gl) return false;
      try {
        half = !!gl.getExtension("EXT_color_buffer_float");
        sceneP = program(SCENE_VS, SCENE_FS);
        cellP = program(QUAD_VS, CELL_FS);
        blurP = program(QUAD_VS, BLUR_FS);
        finalP = program(QUAD_VS, FINAL_FS);
        quadVao = gl.createVertexArray();
        vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        vbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, verts.byteLength, gl.DYNAMIC_DRAW);
        var B = STRIDE * 4;
        for (var i = 0; i < 4; i += 1) {
          gl.enableVertexAttribArray(i);
          gl.vertexAttribPointer(i, 3, gl.FLOAT, false, B, i * 12);
        }
        ibo = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
        gl.bindVertexArray(null);
        patchesDone = false;
        idxCount = 0;
        atlasKey = "";
        atlasTex = null;
        sceneFbo = null;
        cells = null;
        return true;
      } catch (err) {
        console.error("GlyphIris init error:", err);
        gl = null;
        return false;
      }
    }

    function buffers() {
      if (!gl || lw < 1 || lh < 1) return;
      var sh = clamp(shown, 1, 2);
      var dpr = Math.min(SETTINGS.advanced.maxDpr, window.devicePixelRatio || 1);
      D = Math.max(0.5, dpr * sh * q);
      var budget = 4.2e6;
      if (lw * lh * D * D > budget) D = Math.sqrt(budget / Math.max(1, lw * lh));
      Wd = Math.max(1, Math.round(lw * D));
      Hd = Math.max(1, Math.round(lh * D));
      canvas.width = Wd;
      canvas.height = Hd;
      hud.width = Wd;
      hud.height = Hd;
      var S = Math.min(lh, lw / REF_ASPECT);
      k = S / REF_H;
      ox = (lw - REF_W * k) / 2;
      oy = (lh - REF_H * k) / 2;
      var gs = clamp(SETTINGS.glyphSize, 3, 40);
      ch = Math.max(4, Math.round(gs * k * D));
      cw = Math.max(3, Math.round(gs * clamp(SETTINGS.advanced.glyphAspect, 0.4, 1.2) * k * D));
      cols = Math.ceil(Wd / cw);
      rows = Math.ceil(Hd / ch);

      if (sceneFbo) gl.deleteFramebuffer(sceneFbo);
      for (var ti = 0; ti < sceneTex.length; ti += 1) gl.deleteTexture(sceneTex[ti]);
      if (sceneDepth) gl.deleteRenderbuffer(sceneDepth);
      var sw = cols * 2;
      var sh2 = rows * 2;
      sceneTex = [tex(sw, sh2, false, false), tex(sw, sh2, false, false)];
      sceneDepth = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, sceneDepth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, sw, sh2);
      sceneFbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTex[0], 0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, sceneTex[1], 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, sceneDepth);

      dropTarget(cells);
      dropTarget(g1a);
      dropTarget(g1b);
      dropTarget(g2a);
      dropTarget(g2b);
      cells = target(cols, rows, false, false);
      g1a = target(cols, rows, true, half);
      g1b = target(cols, rows, true, half);
      var hw = Math.max(1, Math.ceil(cols / 2));
      var hh = Math.max(1, Math.ceil(rows / 2));
      g2a = target(hw, hh, true, half);
      g2b = target(hw, hh, true, half);
      if (half && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        half = false;
        buffers();
        return;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);

      var key = cw + "x" + ch;
      if (key !== atlasKey) {
        atlasKey = key;
        drawAtlas(atlasCv, cw, ch);
        if (!atlasTex) atlasTex = tex(1, 1, false, false);
        gl.bindTexture(gl.TEXTURE_2D, atlasTex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, atlasCv);
      }
      dirty = true;
    }

    function emit(nu, nvv, part) {
      var W = nvv + 1;
      var n0 = nv;
      if (!patchesDone) patches.push(n0, nu, nvv);
      for (var i = 0; i <= nu; i += 1) {
        for (var j = 0; j <= nvv; j += 1) {
          var o = (i * W + j) * 3;
          var yy = gp[o + 1] / 10;
          var b = yy * yy;
          gp[o] += bendX * b;
          gp[o + 2] += bendZ * b;
        }
      }
      for (var i2 = 0; i2 <= nu; i2 += 1) {
        var i0 = Math.max(0, i2 - 1);
        var i1 = Math.min(nu, i2 + 1);
        for (var j2 = 0; j2 <= nvv; j2 += 1) {
          var j0 = Math.max(0, j2 - 1);
          var j1 = Math.min(nvv, j2 + 1);
          var a = (i0 * W + j2) * 3;
          var b2 = (i1 * W + j2) * 3;
          var c = (i2 * W + j0) * 3;
          var d = (i2 * W + j1) * 3;
          var ux = gp[b2] - gp[a];
          var uy = gp[b2 + 1] - gp[a + 1];
          var uz = gp[b2 + 2] - gp[a + 2];
          var vx = gp[d] - gp[c];
          var vy = gp[d + 1] - gp[c + 1];
          var vz = gp[d + 2] - gp[c + 2];
          var nx = uy * vz - uz * vy;
          var ny = uz * vx - ux * vz;
          var nz = ux * vy - uy * vx;
          var l = Math.hypot(nx, ny, nz) || 1;
          nx /= l; ny /= l; nz /= l;
          l = Math.hypot(ux, uy, uz) || 1;
          var p = (i2 * W + j2) * 3;
          var o2 = nv * STRIDE;
          verts[o2] = gp[p];
          verts[o2 + 1] = gp[p + 1];
          verts[o2 + 2] = gp[p + 2];
          verts[o2 + 3] = nx;
          verts[o2 + 4] = ny;
          verts[o2 + 5] = nz;
          verts[o2 + 6] = ux / l;
          verts[o2 + 7] = uy / l;
          verts[o2 + 8] = uz / l;
          verts[o2 + 9] = i2 / nu;
          verts[o2 + 10] = (j2 / nvv) * 2 - 1;
          verts[o2 + 11] = part;
          nv += 1;
        }
      }
    }

    function bez(P, o, u, out) {
      var a = (1 - u) * (1 - u);
      var b = 2 * (1 - u) * u;
      var c = u * u;
      out[0] = a * P[o] + b * P[o + 3] + c * P[o + 6];
      out[1] = a * P[o + 1] + b * P[o + 4] + c * P[o + 7];
      out[2] = a * P[o + 2] + b * P[o + 5] + c * P[o + 8];
      var da = 2 * (1 - u);
      var db = 2 * u;
      var tx = da * (P[o + 3] - P[o]) + db * (P[o + 6] - P[o + 3]);
      var ty = da * (P[o + 4] - P[o + 1]) + db * (P[o + 7] - P[o + 4]);
      var tz = da * (P[o + 5] - P[o + 2]) + db * (P[o + 8] - P[o + 5]);
      var l = Math.hypot(tx, ty, tz) || 1;
      out[3] = tx / l;
      out[4] = ty / l;
      out[5] = tz / l;
    }

    function tube(P, r0, r1, g, nu, nvv, part) {
      var W = nvv + 1;
      var rs = Math.min(1, g * 8);
      for (var i = 0; i <= nu; i += 1) {
        var u = (g * i) / nu;
        bez(P, 0, u, bo);
        var tx = bo[3];
        var ty = bo[4];
        var tz = bo[5];
        var sx = ty;
        var sy = -tx;
        var sz = 0;
        var l = Math.hypot(sx, sy, sz);
        if (l < 1e-5) { sx = 1; sy = 0; l = 1; }
        sx /= l; sy /= l;
        var bx = ty * sz - tz * sy;
        var by = tz * sx - tx * sz;
        var bz = tx * sy - ty * sx;
        var r = lerp(r0, r1, u) * rs;
        for (var j = 0; j <= nvv; j += 1) {
          var a = (j / nvv) * Math.PI * 2;
          var ca = Math.cos(a) * r;
          var sa = Math.sin(a) * r;
          var o = (i * W + j) * 3;
          gp[o] = bo[0] + sx * ca + bx * sa;
          gp[o + 1] = bo[1] + sy * ca + by * sa;
          gp[o + 2] = bo[2] + sz * ca + bz * sa;
        }
      }
      emit(nu, nvv, part);
    }

    function blade(P, o, Wd0, fold, twist, g, nu, nvv, part, sword) {
      var W = nvv + 1;
      var wg = Math.min(1, g * 1.6);
      for (var i = 0; i <= nu; i += 1) {
        var s = i / nu;
        bez(P, o, s * g, bo);
        var tx = bo[3];
        var ty = bo[4];
        var tz = bo[5];
        var sx = ty;
        var sy = -tx;
        var l = Math.hypot(sx, sy) || 1;
        sx /= l; sy /= l;
        var sz = 0;
        var nx0 = sy * tz - sz * ty;
        var ny0 = sz * tx - sx * tz;
        var nz0 = sx * ty - sy * tx;
        var tw = twist * s;
        var c = Math.cos(tw);
        var sn = Math.sin(tw);
        var Sx = c * sx + sn * nx0;
        var Sy = c * sy + sn * ny0;
        var Sz = c * sz + sn * nz0;
        var Nx = c * nx0 - sn * sx;
        var Ny = c * ny0 - sn * sy;
        var Nz = c * nz0 - sn * sz;
        var w = sword
          ? Wd0 * wg * Math.pow(Math.max(0, 1 - s), 0.75) * (0.55 + 0.45 * sstep(0, 0.15, s))
          : Wd0 * wg * (1 - 0.35 * s);
        for (var j = 0; j <= nvv; j += 1) {
          var v = (j / nvv) * 2 - 1;
          var lift = fold * Math.abs(v) * w;
          var q3 = (i * W + j) * 3;
          gp[q3] = bo[0] + Sx * v * w + Nx * lift;
          gp[q3 + 1] = bo[1] + Sy * v * w + Ny * lift;
          gp[q3 + 2] = bo[2] + Sz * v * w + Nz * lift;
        }
      }
      emit(nu, nvv, part);
    }

    function flowerBasis(ax, ay, az, turn) {
      var l = Math.hypot(ax, ay, az) || 1;
      var a0 = ax / l;
      var a1 = ay / l;
      var a2 = az / l;
      var e20 = -a0 * a2;
      var e21 = -a1 * a2;
      var e22 = 1 - a2 * a2;
      l = Math.hypot(e20, e21, e22) || 1;
      e20 /= l; e21 /= l; e22 /= l;
      var e10 = a1 * e22 - a2 * e21;
      var e11 = a2 * e20 - a0 * e22;
      var e12 = a0 * e21 - a1 * e20;
      var c = Math.cos(turn);
      var s = Math.sin(turn);
      var r10 = c * e10 + s * e20;
      var r11 = c * e11 + s * e21;
      var r12 = c * e12 + s * e22;
      var r20 = -s * e10 + c * e20;
      var r21 = -s * e11 + c * e21;
      var r22 = -s * e12 + c * e22;
      basis[0] = r10; basis[1] = r11; basis[2] = r12;
      basis[3] = r20; basis[4] = r21; basis[5] = r22;
      basis[6] = a0; basis[7] = a1; basis[8] = a2;
    }

    function setAnchor(i, x, y, z, a, p) {
      var yy = y / 10;
      anchors[i * 5] = x + bendX * yy * yy;
      anchors[i * 5 + 1] = y;
      anchors[i * 5 + 2] = z + bendZ * yy * yy;
      anchors[i * 5 + 3] = a;
      anchors[i * 5 + 4] = p;
      anchorOn[i] = p > 0.04 ? 1 : 0;
    }

    function petal(cx, cy, cz, phi, L, Wd0, th0, curl, cup, ruf, baseR, baseH, g, seed, part, nu, nvv, anchor, prog) {
      var e10 = basis[0], e11 = basis[1], e12 = basis[2];
      var e20 = basis[3], e21 = basis[4], e22 = basis[5];
      var a0 = basis[6], a1 = basis[7], a2 = basis[8];
      var cp = Math.cos(phi);
      var sp = Math.sin(phi);
      var r0 = cp * e10 + sp * e20;
      var r1 = cp * e11 + sp * e21;
      var r2 = cp * e12 + sp * e22;
      var s0 = -sp * e10 + cp * e20;
      var s1 = -sp * e11 + cp * e21;
      var s2 = -sp * e12 + cp * e22;
      var px = baseR * r0 + baseH * a0;
      var py = baseR * r1 + baseH * a1;
      var pz = baseR * r2 + baseH * a2;
      var W = nvv + 1;
      var step = L / nu;
      var bend = Math.sin(seed * 12.9898) * 0.5 * 0.18;
      var cexp = part === 1 ? 0.95 : 1.3;

      for (var i = 0; i <= nu; i += 1) {
        var u = i / nu;
        if (i > 0) {
          var um = (i - 0.5) / nu;
          var tm = th0 + curl * Math.pow(um, cexp);
          var ct = Math.cos(tm);
          var st = Math.sin(tm);
          px += step * (ct * r0 + st * a0);
          py += step * (ct * r1 + st * a1);
          pz += step * (ct * r2 + st * a2);
        }
        var th = th0 + curl * Math.pow(u, cexp);
        var n0 = -Math.sin(th) * r0 + Math.cos(th) * a0;
        var n1 = -Math.sin(th) * r1 + Math.cos(th) * a1;
        var n2 = -Math.sin(th) * r2 + Math.cos(th) * a2;
        var tipR = u < 0.5 ? 1 : Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.5) / 0.5, 2)));
        var wu = Wd0 * (0.2 + 0.8 * sstep(0, 0.5, u)) * tipR;
        var side = bend * u * u * L;
        for (var j = 0; j <= nvv; j += 1) {
          var v = (j / nvv) * 2 - 1;
          var lat = v * wu + side;
          var lift = cup * wu * v * v + ruf * Wd0 * Math.sin(v * 6.5 + u * 7 + seed) * v * v * (0.3 + u);
          var o = (i * W + j) * 3;
          gp[o] = cx + g * (px + s0 * lat + n0 * lift);
          gp[o + 1] = cy + g * (py + s1 * lat + n1 * lift);
          gp[o + 2] = cz + g * (pz + s2 * lat + n2 * lift);
        }
        if (anchor >= 0 && i === Math.round(nu * 0.8)) {
          var oa = (i * W + (nvv >> 1)) * 3;
          setAnchor(anchor, gp[oa], gp[oa + 1], gp[oa + 2], 0.8, prog);
        }
      }
      emit(nu, nvv, part);
    }

    function flower(fi, cx, cy, cz, bud, bloom, breathe) {
      var F = FLOWERS[fi];
      flowerBasis(F[0], F[1], F[2], F[3]);
      var sz = F[4];
      var b = clamp(bloom + breathe, 0, 1);
      var bs = sstep(0.25, 1, b);
      var bf = sstep(0, 0.8, b);
      var g = bud;
      var T3 = (Math.PI * 2) / 3;
      var tagBase = A_TAG0 + fi * 7;
      for (var kk = 0; kk < 3; kk += 1) {
        var phi1 = Math.PI / 6 + kk * T3;
        petal(
          cx, cy, cz, phi1,
          3.3 * sz * (0.6 + 0.4 * bs), 1.45 * sz * (0.4 + 0.6 * bs),
          lerp(86, 76, bs) * DEG, lerp(6, 62, bs) * DEG,
          lerp(0.9, 0.45, bs), 0.07, 0.12 * sz, 0.12 * sz,
          g, fi * 3.1 + kk, 0, 12, 8, tagBase + kk, bs * g
        );
      }
      for (var kk2 = 0; kk2 < 3; kk2 += 1) {
        var phi2 = Math.PI / 2 + kk2 * T3;
        var side = kk2 === 2 ? 1 : 0;
        petal(
          cx, cy, cz, phi2,
          3.7 * sz * (1 + 0.18 * side) * (0.5 + 0.5 * bf),
          1.75 * sz * (1 - 0.25 * side) * (0.3 + 0.7 * bf),
          lerp(88, 15 + 6 * side, bf) * DEG,
          lerp(-6, -118 + 40 * side, bf) * DEG,
          lerp(0.9, -0.25, bf), 0.09, 0.1 * sz, 0,
          g, fi * 5.3 + kk2 + 7, 1, 14, 8, tagBase + 3 + kk2, bf * g
        );
      }
      for (var kk3 = 0; kk3 < 3; kk3 += 1) {
        var phi3 = Math.PI / 2 + kk3 * T3;
        petal(
          cx, cy, cz, phi3,
          1.05 * sz * (0.5 + 0.5 * bf), 0.34 * sz,
          lerp(85, 32, bf) * DEG, lerp(0, -35, bf) * DEG,
          0.5, 0, 0.05 * sz, 0.15 * sz,
          g, kk3, 2, 6, 3, kk3 === 0 ? tagBase + 6 : -1, bf * g
        );
      }
      setAnchor(A_F1C + fi, cx, cy, cz, sz, g);
    }

    function rebloomEnv() {
      if (rebloom < 0) return 0;
      var t = rebloom / REBLOOM_S;
      if (t < 0.18) return sstep(0, 0.18, t);
      return 1 - sstep(0.18, 1, t);
    }

    function buildIndices() {
      var list = [];
      for (var p = 0; p < patches.length; p += 3) {
        var n0 = patches[p];
        var nu = patches[p + 1];
        var nvv = patches[p + 2];
        var W = nvv + 1;
        for (var i = 0; i < nu; i += 1) {
          for (var j = 0; j < nvv; j += 1) {
            var a = n0 + i * W + j;
            var b = a + W;
            list.push(a, b, a + 1, a + 1, b, b + 1);
          }
        }
      }
      idxCount = list.length;
      if (!gl) return;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(list), gl.STATIC_DRAW);
      gl.bindVertexArray(null);
    }

    function generate(tl) {
      nv = 0;
      var br = reduce ? 0 : Math.sqrt(Math.max(0, SETTINGS.motion.breathe) / 10);
      for (var i = 0; i < 3; i += 1) {
        var P = STEMS[i];
        tube(P, STEM_R[i], STEM_R[i] * 0.7, tl.stem[i], i === 0 ? 24 : 20, 6, 3);
      }
      for (var i2 = 0; i2 < 3; i2 += 1) {
        var Lf = LEAVES[i2];
        blade(Lf, 0, Lf[9], Lf[10], Lf[11], tl.leaf[i2], 16, 4, 4, true);
        bez(Lf, 0, 0.92 * tl.leaf[i2], bo);
        if (i2 < 2) setAnchor(A_TAG0 + 21 + i2, bo[0], bo[1], bo[2], 0.92, tl.leaf[i2]);
      }
      for (var i3 = 0; i3 < 3; i3 += 1) {
        var P2 = STEMS[i3];
        bez(P2, 0, Math.max(1e-3, tl.stem[i3]), bo);
        var re = rebloomEnv();
        var bl = tl.bloom[i3] * (1 - 0.85 * re);
        var bre = br * 0.14 * Math.sin(clk * 1.1 + i3 * 2.1) * tl.bloom[i3];
        flower(i3, bo[0] + bo[3] * 0.05, bo[1] + bo[4] * 0.05, bo[2] + bo[5] * 0.05, tl.bud[i3], bl, bre);
        if (i3 === 0) setAnchor(A_TAG0 + 23, bo[0], bo[1], bo[2], tl.stem[0], tl.stem[0]);
      }
      bez(STEMS[0], 0, 0.06, bo);
      setAnchor(A_BASE, bo[0], bo[1], bo[2], 0, tl.stem[0]);
      tagAnchorN = A_TAG0 + 24;
      if (!patchesDone) {
        patchesDone = true;
        buildIndices();
      }
    }

    function matrices(tl) {
      var A = SETTINGS.advanced;
      var fov = clamp(A.fov, 8, 80) * DEG;
      var push = SETTINGS.entrance.pushIn ? tl.push : 1;
      var e = push;
      var Vh = lerp(VIEW_WIDE, VIEW_CLOSE, e);
      var tx = lerp(0.35, 0.2, e);
      var ty = lerp(5.1, 6.2, e);
      var tz = lerp(0, 0.2, e);
      var dist = Vh / 2 / Math.tan(fov / 2);
      var swayYaw = reduce ? 0 : (SETTINGS.motion.sway / 10) * 1.6 * Math.sin(clk * 0.37);
      var yw = (A.view + swayYaw + (1 - e) * -6) * DEG + yaw + turnA;
      var el = A.elevation * DEG + pitch;
      eye[0] = tx + dist * Math.sin(yw) * Math.cos(el);
      eye[1] = ty + dist * Math.sin(el);
      eye[2] = tz + dist * Math.cos(yw) * Math.cos(el);
      lookAt(view, eye[0], eye[1], eye[2], tx, ty, tz);
      depth0 = dist;

      var aspect = lw / Math.max(1, lh);
      var fit = Math.min(1, aspect / REF_ASPECT);
      var f = (1 / Math.tan(fov / 2)) * fit * (clamp(SETTINGS.scale, 10, 200) / 100);
      var near = Math.max(0.5, dist - 40);
      var far = dist + 60;
      proj.fill(0);
      proj[0] = f / aspect;
      proj[5] = f;
      proj[10] = (far + near) / (near - far);
      proj[11] = -1;
      proj[14] = (2 * far * near) / (near - far);

      var P = SETTINGS.placement;
      var ang = clamp(P.angle, -180, 180) * DEG;
      var ca = Math.cos(ang);
      var sa = Math.sin(ang);
      post.fill(0);
      post[0] = ca;
      post[1] = -sa * aspect;
      post[4] = sa / aspect;
      post[5] = ca;
      post[10] = 1;
      post[12] = (2 * clamp(P.x, -50, 50)) / 100;
      post[13] = (-2 * clamp(P.y, -50, 50)) / 100;
      post[15] = 1;
      mul4(tmpM, proj, view);
      mul4(VP, post, tmpM);

      var tilt = -clamp(P.tilt, -90, 90) * DEG;
      var rx = Math.cos(yw);
      var rz = -Math.sin(yw);
      var c = Math.cos(tilt);
      var sn = Math.sin(tilt);
      var t1 = 1 - c;
      var m00 = c + rx * rx * t1, m01 = -rz * sn, m02 = rx * rz * t1;
      var m10 = rz * sn, m11 = c, m12 = -rx * sn;
      var m20 = rz * rx * t1, m21 = rx * sn, m22 = c + rz * rz * t1;
      M[0] = m00; M[1] = m10; M[2] = m20; M[3] = 0;
      M[4] = m01; M[5] = m11; M[6] = m21; M[7] = 0;
      M[8] = m02; M[9] = m12; M[10] = m22; M[11] = 0;
      M[12] = tx - (m00 * tx + m01 * ty + m02 * tz);
      M[13] = ty - (m10 * tx + m11 * ty + m12 * tz);
      M[14] = tz - (m20 * tx + m21 * ty + m22 * tz);
      M[15] = 1;

      var Gw = cols * cw;
      var Gh = rows * ch;
      var kx = Wd / Gw;
      var ky = Hd / Gh;
      tmpM.fill(0);
      tmpM[0] = kx;
      tmpM[5] = ky;
      tmpM[10] = 1;
      tmpM[15] = 1;
      tmpM[12] = kx - 1;
      tmpM[13] = 1 - ky;
      mul4(VPf, tmpM, VP);
    }

    function project(x, y, z, out) {
      var wx = M[0] * x + M[4] * y + M[8] * z + M[12];
      var wy = M[1] * x + M[5] * y + M[9] * z + M[13];
      var wz = M[2] * x + M[6] * y + M[10] * z + M[14];
      var cx = VP[0] * wx + VP[4] * wy + VP[8] * wz + VP[12];
      var cy = VP[1] * wx + VP[5] * wy + VP[9] * wz + VP[13];
      var cwv = VP[3] * wx + VP[7] * wy + VP[11] * wz + VP[15];
      var w = Math.abs(cwv) < 1e-6 ? 1e-6 : cwv;
      var sx = ((cx / w) * 0.5 + 0.5) * lw;
      var sy = (0.5 - (cy / w) * 0.5) * lh;
      out[0] = (sx - ox) / k;
      out[1] = (sy - oy) / k;
      out[2] = cwv > 0 ? 1 : 0;
    }

    function step(dt) {
      if (!reduce) clk += dt;
      if (hasEntered && !entStarted) {
        delayLeft -= dt;
        if (delayLeft <= 0) entStarted = true;
      }
      var dur = Math.max(1, SETTINGS.entrance.duration);
      if (entStarted && entT < ENTRY_REF) entT = Math.min(ENTRY_REF, entT + (dt * ENTRY_REF) / dur);
      if (rebloom >= 0) {
        rebloom += dt;
        if (rebloom > REBLOOM_S) {
          rebloom = -1;
          autoBloomHold = 0;
        }
      } else if (!reduce && entStarted && entT >= ENTRY_REF) {
        autoBloomHold += dt;
        if (autoBloomHold >= AUTO_REBLOOM_HOLD) {
          autoBloomHold = 0;
          rebloom = 0;
        }
      }
      if (!reduce) turnA += (SETTINGS.motion.turn / 10) * 0.35 * dt;
      var sw = reduce ? 0 : SETTINGS.motion.sway / 10;
      bendX = sw * 0.32 * Math.sin(clk * 0.53) + sw * 0.12 * Math.sin(clk * 1.27 + 1);
      bendZ = sw * 0.22 * Math.sin(clk * 0.41 + 2);
    }

    function blurPass(bu, src, dst, sx, sy) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
      gl.viewport(0, 0, dst.w, dst.h);
      gl.bindTexture(gl.TEXTURE_2D, src.tex);
      gl.uniform2f(bu.uOut, dst.w, dst.h);
      gl.uniform2f(bu.uStep, sx, sy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function drawHud(tl) {
      var c = hudCtx;
      if (!c) return;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, Wd, Hd);
      var R = SETTINGS.readouts;
      if (!R.show || !gl) return;
      var f = SETTINGS.font;
      var size = Math.max(1, fontLen(f.fontSize, 0, 34, false));
      var spacing = fontLen(f.letterSpacing, size, 0, false);
      var lh = fontLen(f.lineHeight, size, size * 0.95, true);
      var tc = rgbOf(SETTINGS.textColor);
      var sc = rgbOf(SETTINGS.colors.stem);
      var tick = [lerp(tc[0], sc[0], 0.55), lerp(tc[1], sc[1], 0.55), lerp(tc[2], sc[2], 0.55)];
      c.setTransform(D * k, 0, 0, D * k, D * ox, D * oy);
      c.font = f.fontStyle + " " + f.fontWeight + " " + size + "px " + f.fontFamily;
      c.textBaseline = "alphabetic";
      c.textAlign = "left";
      if ("letterSpacing" in c) c.letterSpacing = spacing + "px";
      c.shadowColor = "transparent";
      c.shadowBlur = 0;

      var text = function (t, x, y, col, a) {
        if (a <= 0.004) return;
        c.fillStyle = rgba(col, clamp(a, 0, 1));
        c.fillText(t, x, y);
      };

      var a = tl.hud;
      var t = clk;
      var sg = tl.stem[0];
      if (sg > 0 && entT < 9 && SETTINGS.entrance.animate && !reduce) {
        for (var i = 0; i < TICKS.length; i += 1) {
          var v = TICKS[i];
          if (sg < v) break;
          var age = (sg - v) * 3.6 + Math.max(0, entT - 3.6);
          var al = clamp(1 - age / 2.6, 0, 1) * clamp((sg - v) * 30, 0, 1);
          bez(STEMS[0], 0, v, bo);
          var yy = bo[1] / 10;
          project(bo[0] + bendX * yy * yy, bo[1], bo[2] + bendZ * yy * yy, proj2);
          text(v.toFixed(2), proj2[0] + 14, proj2[1] + size * 0.35, tick, al * 0.95);
        }
      }

      if (rebloom >= 0) {
        var rt = rebloom / REBLOOM_S;
        project(anchors[A_F1C * 5], anchors[A_F1C * 5 + 1], anchors[A_F1C * 5 + 2], proj2);
        for (var rbi = 0; rbi < REBLOOM_TICKS.length; rbi += 1) {
          var on = clamp((rt - 0.2 - rbi * 0.1) * 8, 0, 1) * clamp((1 - rt) * 6, 0, 1);
          text(REBLOOM_TICKS[REBLOOM_TICKS.length - 1 - rbi].toFixed(2), proj2[0] + 22, proj2[1] - 95 + rbi * lh, tick, on * 0.9);
        }
      }

      var nTags = clamp(Math.round(R.tags), 0, 3);
      while (tags.length > nTags) tags.shift();
      if (nTags > 0 && (t >= nextHop || tags.length < nTags)) {
        var cand = [];
        for (var ai = A_TAG0; ai < tagAnchorN; ai += 1) {
          if (anchorOn[ai]) cand.push(ai);
        }
        if (cand.length) {
          var pick = cand[Math.floor(rng() * cand.length)];
          if (tags.length >= nTags) tags.shift();
          tags.push({ anchor: pick, id: 2 + Math.floor(rng() * 198), born: t, a: anchors[pick * 5 + 3] });
        }
        nextHop = t + Math.max(0.5, R.every) / Math.max(1, nTags);
      }
      c.lineWidth = 1.6;
      for (var tgi = 0; tgi < tags.length; tgi += 1) {
        var tg = tags[tgi];
        var idx = tg.anchor;
        project(anchors[idx * 5], anchors[idx * 5 + 1], anchors[idx * 5 + 2], proj2);
        if (!proj2[2]) continue;
        var age2 = t - tg.born;
        var life = Math.max(0.5, R.every) * Math.max(1, nTags);
        var al2 = clamp(age2 * 5, 0, 1) * clamp((life - age2) * 3, 0, 1);
        if (al2 <= 0) continue;
        var x = proj2[0];
        var y = proj2[1];
        var box = 46;
        c.strokeStyle = rgba(tc, al2 * 0.85);
        c.beginPath();
        for (var q4 = 0; q4 < 4; q4 += 1) {
          var sx = q4 & 1 ? 1 : -1;
          var sy = q4 & 2 ? 1 : -1;
          var cx = x + sx * box;
          var cy = y + sy * box;
          c.moveTo(cx, cy - sy * 9);
          c.lineTo(cx, cy);
          c.lineTo(cx - sx * 9, cy);
        }
        c.stroke();
        var lx = x + box + 26;
        var ly = y - box - 30;
        c.fillStyle = rgba(tc, al2 * 0.8);
        for (var d = 0; d <= 6; d += 1) {
          var fx = lerp(x + box, lx - 4, d / 6);
          var fy = lerp(y - box, ly + 8, d / 6);
          c.fillRect(fx - 1.2, fy - 1.2, 2.4, 2.4);
        }
        var prog = anchors[idx * 5 + 4];
        var l1 = "#" + tg.id;
        var l2 = tg.a.toFixed(2) + "/" + prog.toFixed(2);
        var nCh = Math.floor(age2 * 38);
        text(l1.slice(0, nCh), lx, ly - lh, tc, al2);
        text(l2.slice(0, Math.max(0, nCh - l1.length)), lx, ly, tc, al2);
      }

      if (a <= 0) return;
      project(anchors[A_F1C * 5], anchors[A_F1C * 5 + 1], anchors[A_F1C * 5 + 2], proj2);
      var hx = proj2[0];
      var hy = proj2[1];
      var X = -0.04 + bendX * 0.1;
      var Y = 0.72;
      if (ptr.inside > 0.01) {
        X = lerp(X, (ptr.su - 0.5) * 2, ptr.inside);
        Y = lerp(Y, 1 - ptr.sv, ptr.inside);
      }
      var fmt = function (v) { return (v < -0.005 ? "-" : "") + Math.abs(v).toFixed(2); };
      text("X " + fmt(X) + " Y " + fmt(Y), hx - 300, hy - 30, tc, a * 0.92);
      var theta = 88.6 + (yaw + turnA) / DEG + (reduce ? 0 : (SETTINGS.motion.sway / 10) * 1.6 * Math.sin(clk * 0.37));
      var thetaS = "θ " + (((theta % 360) + 360) % 360).toFixed(1) + "°";
      var tx0 = hx - 380;
      var ty0 = hy + 52;
      text(thetaS, tx0, ty0, tc, a * 0.92);
      c.fillStyle = rgba(tc, a * 0.75);
      var tw = c.measureText(thetaS).width;
      for (var d2 = 0; d2 < 6; d2 += 1) {
        c.fillRect(tx0 + tw + 10 + d2 * 11, ty0 - 2 + d2 * 3.4, 2.4, 2.4);
      }
      project(anchors[A_BASE * 5], anchors[A_BASE * 5 + 1], anchors[A_BASE * 5 + 2], proj2);
      var lean = 3.0 + (bendX / 10) * 57.3 * 0.2;
      text("∠ " + lean.toFixed(1) + "°", proj2[0] + 20, Math.min(proj2[1], 1302), tc, a * 0.92);
      if (anchorOn[A_F2C] && tl.bloom[1] > 0.5) {
        project(anchors[A_F2C * 5], anchors[A_F2C * 5 + 1], anchors[A_F2C * 5 + 2], proj2);
        var kap = 0.05 + Math.abs(bendX) * 0.08 + rebloomEnv() * 0.4;
        text("κ " + kap.toFixed(2), proj2[0] - 40, proj2[1] + 95, tc, a * 0.9);
      }
    }

    function draw() {
      var tl = timeline(SETTINGS.entrance.animate && !reduce ? entT : ENTRY_REF, clamp(Math.round(SETTINGS.flowers), 1, 3), TL);
      generate(tl);
      matrices(tl);
      if (gl && sceneP && cellP && blurP && finalP && sceneFbo && cells && g1a && g1b && g2a && g2b && atlasTex) {
        var C = SETTINGS.colors;
        var A = SETTINGS.advanced;
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, verts, 0, nv * STRIDE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo);
        gl.drawBuffers(DB2);
        gl.viewport(0, 0, cols * 2, rows * 2);
        gl.clearBufferfv(gl.COLOR, 0, ZERO4);
        gl.clearBufferfv(gl.COLOR, 1, ZERO4);
        gl.clearDepth(1);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.disable(gl.CULL_FACE);
        gl.disable(gl.BLEND);
        gl.useProgram(sceneP.p);
        var u = sceneP.u;
        gl.uniformMatrix4fv(u.uVP, false, VPf);
        gl.uniformMatrix4fv(u.uM, false, M);
        gl.uniform2f(u.uFbo, cols, rows);
        gl.uniform3f(u.uEye, eye[0], eye[1], eye[2]);
        var kx = -0.35;
        var ky = 0.8;
        var kz = 0.55;
        var lk = Math.hypot(kx, ky, kz);
        gl.uniform3f(u.uKey, kx / lk, ky / lk, kz / lk);
        gl.uniform3fv(u.uPetal, rgbOf(C.petal));
        gl.uniform3fv(u.uHigh, rgbOf(C.highlight));
        gl.uniform3fv(u.uRim, rgbOf(C.rim));
        gl.uniform3fv(u.uStem, rgbOf(C.stem));
        var Gw = cols * cw;
        var Gh = rows * ch;
        gl.uniform2f(u.uPtr, ((ptr.su * Wd) / Gw) * cols * 2, (1 - (ptr.sv * Hd) / Gh) * rows * 2);
        gl.uniform2f(u.uFboPx, cw / 2, ch / 2);
        var reach = Math.max(10, A.reach * k * D);
        gl.uniform1f(u.uPtrAmt, ptr.amt * (SETTINGS.pointer.light / 10) * 1.2);
        gl.uniform1f(u.uPtrR, reach);
        gl.uniform1f(u.uDepth0, depth0);
        gl.uniform1f(u.uGain, SCENE_GAIN);
        gl.uniform1f(u.uExpo, Math.max(0, A.exposure));
        gl.drawElements(gl.TRIANGLES, idxCount, gl.UNSIGNED_SHORT, 0);
        gl.disable(gl.DEPTH_TEST);
        gl.bindVertexArray(quadVao);

        gl.bindFramebuffer(gl.FRAMEBUFFER, cells.fbo);
        gl.drawBuffers(DB1);
        gl.viewport(0, 0, cols, rows);
        gl.useProgram(cellP.p);
        var cu = cellP.u;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, sceneTex[0]);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, sceneTex[1]);
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, g1b.tex);
        gl.uniform1i(cu.uS0, 0);
        gl.uniform1i(cu.uS1, 1);
        gl.uniform1i(cu.uHalo, 2);
        gl.uniform2i(cu.uGrid, cols, rows);
        gl.uniform1f(cu.uTime, clk);
        gl.uniform1f(cu.uShim, reduce ? 0 : (SETTINGS.look.shimmer / 10) * 3.2);
        gl.uniform1f(cu.uDust, reduce ? 0 : SETTINGS.look.dust);
        gl.uniform1f(cu.uEdgeD, Math.max(0.01, A.edgeDepth));
        gl.uniform1f(cu.uCellAsp, cw / ch);
        gl.uniform1f(cu.uGain, SCENE_GAIN);
        gl.uniform2f(cu.uPtrC, (ptr.su * Wd) / cw, rows - (ptr.sv * Hd) / ch);
        gl.uniform1f(cu.uPtrAmt, ptr.amt * (SETTINGS.pointer.light / 10));
        gl.uniform1f(cu.uPtrR, reach / ch);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        gl.useProgram(blurP.p);
        var bu = blurP.u;
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(bu.uSrc, 0);
        gl.bindTexture(gl.TEXTURE_2D, cells.tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        blurPass(bu, cells, g1a, 0.9 / cols, 0);
        blurPass(bu, g1a, g1b, 0, 0.9 / rows);
        blurPass(bu, g1b, g2a, 2.2 / cols, 0);
        blurPass(bu, g2a, g2b, 0, 2.2 / rows);
        gl.bindTexture(gl.TEXTURE_2D, cells.tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, Wd, Hd);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(finalP.p);
        var fu = finalP.u;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, cells.tex);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, atlasTex);
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, g1b.tex);
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D, g2b.tex);
        gl.uniform1i(fu.uCells, 0);
        gl.uniform1i(fu.uAtlas, 1);
        gl.uniform1i(fu.uG1, 2);
        gl.uniform1i(fu.uG2, 3);
        gl.uniform2i(fu.uGrid, cols, rows);
        gl.uniform2i(fu.uCell, cw, ch);
        gl.uniform2f(fu.uRes, Wd, Hd);
        gl.uniform2f(fu.uGridPx, Gw, Gh);
        var gl0 = Math.max(0, SETTINGS.look.glow) / 5;
        gl.uniform1f(fu.uGlowA, 0.36 * gl0);
        gl.uniform1f(fu.uGlowB, 0.2 * gl0);
        gl.uniform1i(fu.uSplit, Math.max(1, Math.round(D * 0.7)));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindVertexArray(null);
      }
      drawHud(tl);
      dirty = false;
    }

    function animating() {
      if (reduce) return dirty || ptr.amt !== (ptr.has ? 1 : 0) || ptr.inside !== (ptr.has ? 1 : 0);
      var entering = SETTINGS.entrance.animate && entT < ENTRY_REF;
      var idle = SETTINGS.motion.sway > 0 || SETTINGS.motion.turn !== 0 || SETTINGS.motion.breathe > 0 || SETTINGS.look.shimmer > 0 || SETTINGS.look.dust > 0 || (SETTINGS.readouts.show && SETTINGS.readouts.tags > 0);
      var moving = yaw !== 0 || pitch !== 0 || ptr.dragging || rebloom >= 0 || (ptr.amt !== 0 && ptr.amt !== 1) || (ptr.inside !== 0 && ptr.inside !== 1) || ptr.has;
      return dirty || entering || idle || moving;
    }

    function frame(now) {
      raf = 0;
      if (!alive()) return;
      if (prevNow) {
        var gap = now - prevNow;
        gapEma += (Math.min(gap, 100) - gapEma) * 0.1;
      }
      prevNow = now;
      if (due && now < due - 3) {
        raf = window.requestAnimationFrame(frame);
        return;
      }
      due = due && now - due < 40 ? due + FRAME_MS : now + FRAME_MS;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : FRAME_MS / 1000;
      last = now;
      step(dt);
      var t0 = performance.now();
      draw();
      var cost = performance.now() - t0;
      if (++warm > 30) {
        var slow = cost > 12 || gapEma > 40;
        if (slow) { slowN += 1; fastN = 0; } else { fastN += 1; slowN = Math.max(0, slowN - 1); }
        if (slowN > 45 && q > 0.6) {
          q = Math.max(0.6, q * 0.85);
          slowN = 0;
          buffers();
        } else if (fastN > 300 && q < 1 && gapEma < 24) {
          q = Math.min(1, q / 0.85);
          fastN = 0;
          buffers();
        }
      }
      if (animating()) raf = window.requestAnimationFrame(frame);
      else last = 0;
    }

    function wake() {
      if (raf || !alive() || !gl) return;
      due = 0;
      prevNow = 0;
      raf = window.requestAnimationFrame(frame);
    }

    document.addEventListener("visibilitychange", wake);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        dirty = true;
        wake();
      });
    }

    canvas.addEventListener("webglcontextlost", function (e) {
      e.preventDefault();
      lost = true;
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    });
    canvas.addEventListener("webglcontextrestored", function () {
      lost = false;
      if (initGL()) {
        buffers();
        wake();
      }
    });

    if (!initGL()) {
      canvas.style.display = "none";
      return;
    }

    var ro = new ResizeObserver(function (entries) {
      var r = entries[0].contentRect;
      lw = r.width;
      lh = r.height;
      var b = root.getBoundingClientRect();
      rectW = b.width || 1;
      rectH = b.height || 1;
      rectL = b.left;
      rectT = b.top;
      shown = lw > 0 && b.width > 0 ? b.width / lw : 1;
      buffers();
      dirty = true;
      wake();
    });
    ro.observe(root);

    var io = new IntersectionObserver(function (entries) {
      onScreen = entries[entries.length - 1].isIntersecting;
      if (onScreen) {
        hasEntered = true;
        if (SETTINGS.entrance.animate && !reduce && delayLeft <= 0) entStarted = true;
        wake();
      }
    });
    io.observe(root);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initGlyphIris);
  } else {
    initGlyphIris();
  }
})();
