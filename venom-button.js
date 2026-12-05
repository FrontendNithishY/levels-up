(function () {
  "use strict";

  var GLOVE =
    "M9 14V3.6a2.5 2.5 0 0 1 5 0V12.2a2.2 2.2 0 0 1 4.4 0.4a2.2 2.2 0 0 1 4.4 0.8a2.2 2.2 0 0 1 4.2 1.6V22c0 4-2.6 7-6 7H14.6c-3 0-5.4-1.8-6.6-4.4L4.1 18.6a2.3 2.3 0 0 1 3.6-2.8L9 17.4Z";
  var GLOVE_LINES = "M18.4 12.6V17.2M22.8 13.4V17.6M14 12.2V16.6";
  var CUFF =
    "M12.6 28.6h12.2a1.6 1.6 0 0 1 1.6 1.6v3.4a1.6 1.6 0 0 1-1.6 1.6H12.6a1.6 1.6 0 0 1-1.6-1.6v-3.4a1.6 1.6 0 0 1 1.6-1.6Z";
  var CUFF_LINES = "M15.4 29.2v5.4M18.7 29.2v5.4M22 29.2v5.4";
  var HOT_X = 11.5;
  var HOT_Y = 1;
  var GRIPS = [
    [11.5, 3.6],
    [16.2, 13.2],
    [20.6, 14],
    [24.9, 15.8],
    [5.6, 18],
    [11.5, 10],
    [18.5, 22],
    [18.7, 31.6]
  ];
  var BANDS = [
    [0, 5.6],
    [0, 4.6],
    [0, 4.6],
    [0, 4.4],
    [Math.PI / 4, 4.8],
    [0, 5.6],
    [0.08, 11],
    [0, 15]
  ];

  var ARROW = "M1.5 1.5V23.2L6.6 18.4L10.1 26.4L13.6 24.9L10.2 17.1H17.3Z";
  var ARROW_HOT_X = 1.5;
  var ARROW_HOT_Y = 1.5;
  var ARROW_GRIPS = [
    [2.6, 4.2],
    [2.4, 10],
    [6.5, 7.5],
    [11.5, 12.5],
    [2.4, 17.5],
    [14.5, 16],
    [11.5, 24.2],
    [6.8, 17.5]
  ];
  var ARROW_BANDS = [
    [0, 4],
    [0, 4],
    [-Math.PI / 4, 4],
    [-Math.PI / 4, 4],
    [0, 4],
    [Math.PI / 2, 4],
    [-0.42, 4],
    [0.8, 4]
  ];
  var NATIVE_GRIPS = [
    [0, 0],
    [5, 7],
    [-4, 6],
    [8, 13],
    [-2, 12],
    [3, 3],
    [6, 18],
    [0, 16]
  ];
  var NATIVE_BANDS = [
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0]
  ];

  var MS = 7;
  var NP = 12;
  var MSPK = 8;
  var MDROP = 6;

  var VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";

  var FRAG = [
    "precision highp float;",
    "uniform vec2 uRes;",
    "uniform float uDpr;",
    "uniform vec4 uPill;",
    "uniform vec4 uPts[" + MS * NP + "];",
    "uniform vec4 uBox[" + MS + "];",
    "uniform float uCount;",
    "uniform vec4 uSpk[" + MSPK + "];",
    "uniform vec4 uSpkR[" + MSPK + "];",
    "uniform vec4 uDrop[" + MDROP + "];",
    "uniform vec4 uMound;",
    "uniform vec2 uMoundR;",
    "uniform float uLean;",
    "uniform vec3 uBase;",
    "uniform vec3 uShine;",
    "uniform float uRim;",
    "uniform float uGlint;",
    "uniform float uShadow;",
    "vec2 smin(vec2 a, vec2 b, float k){",
    "  float h = clamp(0.5 + 0.5 * (b.x - a.x) / k, 0.0, 1.0);",
    "  return vec2(mix(b.x, a.x, h) - k * h * (1.0 - h), mix(b.y, a.y, h));",
    "}",
    "float cone(vec2 p, vec2 a, vec2 b, float ra, float rb, out float r){",
    "  vec2 pb = b - a;",
    "  p -= a;",
    "  float h = dot(pb, pb);",
    "  float t = clamp(dot(p, pb) / (h + 1e-4), 0.0, 1.0);",
    "  r = mix(ra, rb, t);",
    "  float bb = ra - rb;",
    "  if (h <= bb * bb + 1e-3) {",
    "    return ra > rb ? length(p) - ra : length(p - pb) - rb;",
    "  }",
    "  vec2 q = vec2(dot(p, vec2(pb.y, -pb.x)), dot(p, pb)) / h;",
    "  q.x = abs(q.x);",
    "  vec2 c = vec2(sqrt(h - bb * bb), bb);",
    "  float k = c.x * q.y - c.y * q.x;",
    "  float m = dot(c, q);",
    "  float n = dot(q, q);",
    "  if (k < 0.0) return sqrt(h * n) - ra;",
    "  if (k > c.x) return sqrt(h * (n + 1.0 - 2.0 * q.y)) - rb;",
    "  return m - ra;",
    "}",
    "vec2 field(vec2 p){",
    "  float rr = uPill.w * 0.5;",
    "  vec2 c = vec2(uPill.x + uPill.z * 0.5, uPill.y + rr);",
    "  float a = max(0.0, uPill.z * 0.5 - rr);",
    "  vec2 q = p - c;",
    "  vec2 body = vec2(length(q - vec2(clamp(q.x, -a, a), 0.0)) - rr, rr);",
    "  float r;",
    "  if (uMoundR.x > 0.01) {",
    "    float dm = cone(p, uMound.xy, uMound.zw, uMoundR.x, uMoundR.y, r);",
    "    body = smin(body, vec2(dm, rr), 14.0);",
    "  }",
    "  vec2 st = vec2(1e5, 2.0);",
    "  for (int s = 0; s < " + MS + "; s++) {",
    "    if (float(s) >= uCount) break;",
    "    vec4 bx = uBox[s];",
    "    vec2 ob = max(max(bx.xy - p, p - bx.zw), 0.0);",
    "    if (dot(ob, ob) > 400.0) continue;",
    "    vec2 one = vec2(1e5, 2.0);",
    "    for (int i = 0; i < " + (NP - 1) + "; i++) {",
    "      vec4 A = uPts[s * " + NP + " + i];",
    "      vec4 B = uPts[s * " + NP + " + i + 1];",
    "      if (length(p - (A.xy + B.xy) * 0.5) - 0.5 * length(B.xy - A.xy) - max(A.z, B.z) > one.x) continue;",
    "      float d = cone(p, A.xy, B.xy, A.z, B.z, r);",
    "      if (d < one.x) one = vec2(d, r + 0.3);",
    "    }",
    "    st = smin(st, one, 3.5);",
    "  }",
    "  for (int k = 0; k < " + MSPK + "; k++) {",
    "    if (uSpkR[k].y < 0.5) continue;",
    "    float d = cone(p, uSpk[k].xy, uSpk[k].zw, uSpkR[k].x, 0.35, r);",
    "    st = smin(st, vec2(d, r + 1.0), 3.0);",
    "  }",
    "  for (int k = 0; k < " + MDROP + "; k++) {",
    "    if (uDrop[k].w < 0.5) continue;",
    "    st = smin(st, vec2(length(p - uDrop[k].xy) - uDrop[k].z, uDrop[k].z), 5.0);",
    "  }",
    "  vec2 res = smin(body, st, 11.0);",
    "  res.y = max(res.y, body.y * clamp(-body.x / 6.0, 0.0, 1.0));",
    "  return res;",
    "}",
    "float dist(vec2 p){ return field(p).x; }",
    "float env(vec3 R){",
    "  R.x += uLean * 0.18;",
    "  float up = -R.y;",
    "  float e = 0.015;",
    "  e += smoothstep(0.3, 0.5, up) * smoothstep(0.75, 0.55, up) * smoothstep(0.8, 0.5, abs(R.x)) * 2.6;",
    "  e += smoothstep(0.8, 0.95, up) * 0.6;",
    "  e += smoothstep(-0.5, -0.7, R.x) * smoothstep(0.5, 0.25, abs(R.y)) * 1.1;",
    "  e += smoothstep(0.6, 0.85, R.x) * smoothstep(0.6, 0.2, abs(R.y)) * 0.5;",
    "  e += smoothstep(0.25, 0.7, R.y) * 1.25;",
    "  return e;",
    "}",
    "void main(){",
    "  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;",
    "  vec2 f = field(p);",
    "  float d = f.x;",
    "  float aa = clamp(0.5 - d * uDpr, 0.0, 1.0);",
    "  float sh = 0.0;",
    "  if (aa < 1.0 && uShadow > 0.0 && d < 30.0) {",
    "    float ds = dist(p - vec2(2.0, 9.0));",
    "    sh = (1.0 - smoothstep(-4.0, 16.0, ds)) * uShadow;",
    "  }",
    "  vec3 col = vec3(0.0);",
    "  if (aa > 0.0) {",
    "    float B = max(f.y, 0.8);",
    "    float s = clamp(-d, 0.0, B);",
    "    float z = sqrt(max(1e-3, s * (2.0 * B - s)));",
    "    float slope = min((B - s) / z, 6.0);",
    "    float e = 0.5;",
    "    vec2 g = vec2(dist(p + vec2(e, 0.0)) - d, dist(p + vec2(0.0, e)) - d);",
    "    g = length(g) > 1e-6 ? normalize(g) : vec2(0.0);",
    "    vec3 n = normalize(vec3(g * slope, 1.0));",
    "    vec3 R = reflect(vec3(0.0, 0.0, -1.0), n);",
    "    float fres = 0.05 + 0.95 * pow(1.0 - max(n.z, 0.0), 3.0);",
    "    col = uBase + min(env(R) * fres * uRim, 1.0) * uShine;",
    "    col += pow(max(dot(R, normalize(vec3(-0.35, -0.75, 0.56))), 0.0), 70.0) * 1.2 * uGlint;",
    "    col += pow(max(dot(R, normalize(vec3(0.55, -0.35, 0.76))), 0.0), 140.0) * 0.55 * uGlint;",
    "  }",
    "  float alpha = aa + (1.0 - aa) * sh;",
    "  gl_FragColor = vec4(col * aa, alpha);",
    "}"
  ].join("\n");

  var ADV = {
    hover: 50,
    sense: 290,
    release: 215,
    shine: "#EDF0F7",
    rim: 100,
    glint: 100,
    shadow: 20,
    gloveScale: 155,
    pressScale: 96,
    strandWidth: 100,
    pulse: 24,
    stretchThin: 50,
    gravity: 260,
    damping: 92,
    snapDamping: 86,
    sway: 14,
    dart: 28,
    lungeMs: 300,
    coil: 13,
    coilAngle: 468,
    mound: 100,
    recoil: 90,
    spikes: 100,
    drops: 0,
    skinInMs: 2000,
    skinOutMs: 700,
    lingerMs: 1700,
    fingerLift: 52,
    ghostDelayMs: 2500,
    hairs: true,
    webs: true
  };

  var CONFIG = {
    gooColor: "#020203",
    strands: 7,
    reach: 140,
    cursor: "native",
    autoplay: false
  };

  var GOO_FALLBACK = [0.008, 0.008, 0.01];
  var SHINE_FALLBACK = [0.93, 0.94, 0.97];

  function parseRgb(raw) {
    var s = String(raw || "").trim();
    var hex = /^#([0-9a-f]{3,8})$/i.exec(s);
    if (hex) {
      var h = hex[1];
      if (h.length === 3 || h.length === 4) {
        h = h
          .slice(0, 3)
          .split("")
          .map(function (c) {
            return c + c;
          })
          .join("");
      }
      if (h.length < 6) return null;
      return [
        parseInt(h.slice(0, 2), 16) / 255,
        parseInt(h.slice(2, 4), 16) / 255,
        parseInt(h.slice(4, 6), 16) / 255
      ];
    }
    var fn = /^rgba?\(([^)]*)\)$/i.exec(s);
    if (fn) {
      var p = fn[1]
        .split(/[\s,/]+/)
        .filter(Boolean)
        .map(parseFloat);
      if (p.length >= 3 && p.slice(0, 3).every(Number.isFinite)) {
        return [p[0] / 255, p[1] / 255, p[2] / 255];
      }
    }
    return null;
  }

  function toRgb(input, fallback) {
    return parseRgb(input) || fallback;
  }

  function mixRgb(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  function cssRgb(c, a) {
    if (a === undefined) a = 1;
    return "rgba(" + Math.round(c[0] * 255) + "," + Math.round(c[1] * 255) + "," + Math.round(c[2] * 255) + "," + a + ")";
  }

  function num(v, fallback, lo, hi) {
    var n = typeof v === "number" && Number.isFinite(v) ? v : fallback;
    return Math.max(lo, Math.min(hi, n));
  }

  function initVenomButton() {
    var stage = document.querySelector(".hero");
    var btn = stage ? stage.querySelector(".venom-pill") : null;
    var glc = stage ? stage.querySelector(".venom-gl") : null;
    var hc = stage ? stage.querySelector(".venom-hand") : null;
    if (!stage || !btn || !glc || !hc) return;

    var hx = hc.getContext("2d");
    if (!hx) return;

    var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var gl = glc.getContext("webgl", {
      premultipliedAlpha: true,
      antialias: false,
      alpha: true,
      preserveDrawingBuffer: true
    });

    var shaders = [];
    var prog = null;
    var quad = null;

    function disposeGL() {
      if (!gl) return;
      if (quad) gl.deleteBuffer(quad);
      if (prog) gl.deleteProgram(prog);
      for (var i = 0; i < shaders.length; i += 1) gl.deleteShader(shaders[i]);
      quad = null;
      prog = null;
      shaders.length = 0;
    }

    if (gl) {
      var compile = function (type, src) {
        var s = gl.createShader(type);
        if (!s) return null;
        shaders.push(s);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      };
      var vs = compile(gl.VERTEX_SHADER, VERT);
      var fs = compile(gl.FRAGMENT_SHADER, FRAG);
      var p = gl.createProgram();
      if (p) {
        if (vs && fs) {
          gl.attachShader(p, vs);
          gl.attachShader(p, fs);
          gl.linkProgram(p);
        }
        if (vs && fs && gl.getProgramParameter(p, gl.LINK_STATUS)) prog = p;
        else gl.deleteProgram(p);
      }
    }

    if (!gl || !prog) {
      disposeGL();
      btn.classList.add("is-fallback");
      return;
    }

    btn.classList.remove("is-fallback");

    glc.addEventListener("webglcontextlost", function (e) {
      e.preventDefault();
      btn.classList.add("is-fallback");
      glc.style.display = "none";
      hc.style.display = "none";
    });

    gl.useProgram(prog);
    function uni(name) {
      var loc = gl.getUniformLocation(prog, name);
      if (!loc) throw new Error("VenomButton: uniform " + name + " not found");
      return loc;
    }

    var U = {
      uRes: uni("uRes"),
      uDpr: uni("uDpr"),
      uPill: uni("uPill"),
      uPts: uni("uPts"),
      uBox: uni("uBox"),
      uCount: uni("uCount"),
      uSpk: uni("uSpk"),
      uSpkR: uni("uSpkR"),
      uDrop: uni("uDrop"),
      uMound: uni("uMound"),
      uMoundR: uni("uMoundR"),
      uLean: uni("uLean"),
      uBase: uni("uBase"),
      uShine: uni("uShine"),
      uRim: uni("uRim"),
      uGlint: uni("uGlint"),
      uShadow: uni("uShadow")
    };

    quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    var aLoc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(aLoc);
    gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);

    var quadData = new Float32Array(8);
    var pts = new Float32Array(MS * NP * 4);
    var box = new Float32Array(MS * 4);
    var spk = new Float32Array(MSPK * 4);
    var spkR = new Float32Array(MSPK * 4);
    var drp = new Float32Array(MDROP * 4);

    var w = 0;
    var h = 0;
    var dpr = 1;
    var glScale = 1;
    var slow = 16;
    var slowN = 0;
    var lastGlKey = "";
    var ovDirty = true;

    var gloveP = new Path2D(GLOVE);
    var gloveL = new Path2D(GLOVE_LINES);
    var cuffP = new Path2D(CUFF);
    var cuffL = new Path2D(CUFF_LINES);
    var handClip = new Path2D();
    handClip.addPath(gloveP);
    handClip.addPath(cuffP);
    var arrowP = new Path2D(ARROW);

    var SHAPES = {
      glove: {
        shadow: [gloveP, cuffP],
        fill: [cuffP, gloveP],
        stroke: [
          [cuffP, 1.9],
          [cuffL, 1.1],
          [gloveP, 1.9],
          [gloveL, 1.1]
        ],
        clip: handClip,
        grips: GRIPS,
        bands: BANDS,
        hot: [HOT_X, HOT_Y],
        mid: [16, 18],
        creep: [17, 20]
      },
      arrow: {
        shadow: [arrowP],
        fill: [arrowP],
        stroke: [[arrowP, 1.5]],
        clip: arrowP,
        grips: ARROW_GRIPS,
        bands: ARROW_BANDS,
        hot: [ARROW_HOT_X, ARROW_HOT_Y],
        mid: [7.5, 14],
        creep: [7, 14]
      }
    };

    var pressed = false;
    var press = 1;
    var pressV = 0;
    var pill = { x: 0, y: 0, w: 0, h: 0, r: 0, ls: 0, P: 1, cx: 0, cy: 0 };

    function measure() {
      var sr = stage.getBoundingClientRect();
      var br = btn.getBoundingClientRect();
      var bw = btn.offsetWidth;
      var bh = btn.offsetHeight;
      var cx = br.left - sr.left + br.width / 2;
      var cy = br.top - sr.top + br.height / 2;
      pill.cx = cx;
      pill.cy = cy;
      pill.w = bw * press;
      pill.h = bh * press;
      pill.x = cx - pill.w / 2;
      pill.y = cy - pill.h / 2;
      pill.r = pill.h / 2;
      pill.ls = Math.max(0, pill.w - pill.h);
      pill.P = 2 * pill.ls + 2 * Math.PI * pill.r || 1;
    }

    function at(s) {
      var x = pill.x;
      var y = pill.y;
      var W = pill.w;
      var H = pill.h;
      var r = pill.r;
      var ls = pill.ls;
      var P = pill.P;
      s = ((s % P) + P) % P;
      if (s < ls) return { x: x + r + s, y: y, nx: 0, ny: -1 };
      s -= ls;
      if (s < Math.PI * r) {
        var a = -Math.PI / 2 + s / r;
        return { x: x + W - r + Math.cos(a) * r, y: y + r + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) };
      }
      s -= Math.PI * r;
      if (s < ls) return { x: x + W - r - s, y: y + H, nx: 0, ny: 1 };
      s -= ls;
      var a2 = Math.PI / 2 + s / r;
      return { x: x + r + Math.cos(a2) * r, y: y + r + Math.sin(a2) * r, nx: Math.cos(a2), ny: Math.sin(a2) };
    }

    function nearest(qx, qy) {
      var x = pill.x;
      var W = pill.w;
      var r = pill.r;
      var ls = pill.ls;
      var cy = pill.y + r;
      var cx = Math.max(x + r, Math.min(x + W - r, qx));
      var dist = Math.hypot(qx - cx, qy - cy) - r;
      var s;
      if (qx > x + W - r) s = ls + (Math.atan2(qy - cy, qx - cx) + Math.PI / 2) * r;
      else if (qx < x + r) {
        var a = Math.atan2(qy - cy, qx - cx);
        if (a < -Math.PI / 2) a += Math.PI * 2;
        s = 2 * ls + Math.PI * r + (a - Math.PI / 2) * r;
      } else {
        s = qy < cy ? qx - (x + r) : ls + Math.PI * r + (x + W - r - qx);
      }
      return { s: s, dist: dist };
    }

    function loopDiff(a, b) {
      var P = pill.P;
      var d = (b - a) % P;
      if (d > P / 2) d -= P;
      if (d < -P / 2) d += P;
      return d;
    }

    function fit() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = stage.offsetWidth;
      h = stage.offsetHeight;
      hc.width = Math.max(1, Math.round(w * dpr));
      hc.height = Math.max(1, Math.round(h * dpr));
      glc.width = Math.max(1, Math.round(w * dpr * glScale));
      glc.height = Math.max(1, Math.round(h * dpr * glScale));
      gl.viewport(0, 0, glc.width, glc.height);
      lastGlKey = "";
      measure();
    }

    var touchOnly = !!(window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches);
    var ptr = { x: -999, y: -999, inside: false, last: 0, touch: false, down: false, upAt: 0 };
    var touched = false;

    function place(e) {
      if (e.target && e.target.closest && e.target.closest(".hero__globe")) {
        ptr.inside = false;
        return;
      }
      var sr = stage.getBoundingClientRect();
      var x = e.clientX - sr.left;
      var y = e.clientY - sr.top;
      ptr.x = x;
      ptr.y = y;
      ptr.inside = ptr.x >= 0 && ptr.y >= 0 && ptr.x <= w && ptr.y <= h;
      if (ptr.inside) {
        touched = true;
        ptr.last = performance.now();
      }
    }

    function onMove(e) {
      if (e.pointerType === "touch") {
        if (!ptr.down || !e.isPrimary) return;
        ptr.touch = true;
      } else {
        ptr.touch = false;
      }
      place(e);
    }

    function onDown(e) {
      if (e.target && e.target.closest && e.target.closest(".venom-pill") === btn && !reduced) pressed = true;
      if (e.pointerType !== "touch" || !e.isPrimary) return;
      ptr.touch = true;
      ptr.down = true;
      place(e);
    }

    function onUp(e) {
      pressed = false;
      if (e.pointerType !== "touch" || !e.isPrimary || !ptr.down) return;
      ptr.down = false;
      ptr.upAt = performance.now();
      if (e.type === "pointercancel") {
        ptr.inside = false;
        ptr.last = ptr.upAt;
      }
    }

    function onLeave() {
      if (!ptr.touch) ptr.inside = false;
    }

    function onKeyDown(e) {
      if ((e.key === " " || e.key === "Enter") && !reduced) pressed = true;
    }

    function onKeyUp() {
      pressed = false;
    }

    stage.addEventListener("pointermove", onMove, { passive: true });
    stage.addEventListener("pointerdown", onDown, { passive: true });
    stage.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    btn.addEventListener("keydown", onKeyDown);
    btn.addEventListener("keyup", onKeyUp);
    btn.addEventListener("blur", onKeyUp);

    var GHOST = [
      [0.5, 0.8, 1.1],
      [0.36, 0.74, 1.0],
      [0.6, 0.82, 0.9],
      [0.8, 0.64, 0.55],
      [0.98, 0.97, 1.4],
      [0.86, 0.28, 1.1],
      [0.7, 0.18, 1.0],
      [0.5, 0.12, 1.0],
      [0.3, 0.2, 0.55],
      [0.03, 0.04, 1.4],
      [0.16, 0.58, 1.1],
      [0.32, 0.86, 1.0]
    ];
    var ghostTotal = GHOST.reduce(function (a, p) {
      return a + p[2];
    }, 0);

    function ghostAt(t) {
      var u = t % ghostTotal;
      var i = 0;
      while (u > GHOST[i][2]) {
        u -= GHOST[i][2];
        i += 1;
      }
      var f = u / GHOST[i][2];
      var p = function (k) {
        return GHOST[(k + GHOST.length) % GHOST.length];
      };
      var p0 = p(i - 1);
      var p1 = p(i);
      var p2 = p(i + 1);
      var p3 = p(i + 2);
      var e = f * f * (3 - 2 * f);
      var cr = function (a, b, c, d) {
        return 0.5 * (2 * b + (-a + c) * e + (2 * a - 5 * b + 4 * c - d) * e * e + (-a + 3 * b - 3 * c + d) * e * e * e);
      };
      var gw = Math.min(w - 32, 680);
      var gh = Math.min(h - 32, 380);
      var gx = pill.cx - gw / 2 + cr(p0[0], p1[0], p2[0], p3[0]) * gw;
      var gy = pill.cy - gh / 2 + cr(p0[1], p1[1], p2[1], p3[1]) * gh;
      return {
        x: Math.max(24, Math.min(w - 24, gx)),
        y: Math.max(24, Math.min(h - 24, gy))
      };
    }

    var mode = "idle";
    var violentSnap = false;
    var grow = 0;
    var seekF = 0;
    var list = [];
    var webs = [];
    var spikes = [];
    var drops = [];
    var near = { s: 0, dist: 999 };
    var hand = { x: -999, y: -999 };
    var anchor = { x: 0, y: 0 };
    var stretch = 0;
    var mound = 0;
    var moundV = 0;
    var moundS = 0;
    var moundDir = { x: 0, y: 1 };
    var lean = 0;
    var sc = 1.55;
    var drawn = true;
    var shape = SHAPES.glove;
    var grips = GRIPS;
    var bands = BANDS;
    var coat = new Float32Array(GRIPS.length);

    function gripAt(g) {
      return drawn
        ? { x: hand.x + (g[0] - shape.hot[0]) * sc, y: hand.y + (g[1] - shape.hot[1]) * sc }
        : { x: hand.x + g[0], y: hand.y + g[1] };
    }

    function spawn() {
      list = [];
      var main = Math.max(2, Math.min(MS, Math.round(num(CONFIG.strands, 7, 2, MS))));
      var total = main * 2 - 1;
      var root = at(near.s);
      for (var k = 0; k < total; k += 1) {
        var hair = k % 2 === 1;
        var mi = Math.floor(k / 2);
        var g = hair
          ? [
              (grips[mi % grips.length][0] + grips[(mi + 1) % grips.length][0]) / 2,
              (grips[mi % grips.length][1] + grips[(mi + 1) % grips.length][1]) / 2
            ]
          : grips[mi % grips.length];
        list.push({
          x: new Float32Array(NP).fill(root.x),
          y: new Float32Array(NP).fill(root.y),
          px: new Float32Array(NP).fill(root.x),
          py: new Float32Array(NP).fill(root.y),
          spread: (k / (total - 1)) * 2 - 1 + (Math.random() - 0.5) * 0.15,
          s: near.s,
          slack: 1.02 + Math.random() * (hair ? 0.2 : 0.12),
          width: hair ? 0.5 : 0.8 + Math.random() * 0.45,
          grip: g,
          band: hair ? [0, 0] : bands[mi % bands.length],
          gi: hair ? -1 : mi % grips.length,
          reachK: hair ? 0.35 : 0.55 + Math.random() * 0.4,
          ex: root.x,
          ey: root.y,
          follow: 9 + Math.random() * 8,
          seg: 0,
          phase: Math.random() * 10,
          hair: hair
        });
      }
      webs = [];
      for (var k2 = 0; k2 < list.length - 1; k2 += 1) {
        var count = 1 + Math.floor(Math.random() * 2);
        for (var c = 0; c < count; c += 1) {
          var i = 3 + Math.floor(Math.random() * (NP - 5));
          var j = Math.max(2, Math.min(NP - 2, i + Math.round((Math.random() - 0.5) * 3)));
          webs.push([k2, k2 + 1, i, j, (Math.random() - 0.5) * 5]);
        }
      }
      grow = 0;
      mode = "seek";
    }

    function snap(violent) {
      if (mode === "idle" || mode === "snap") return;
      mode = "snap";
      violentSnap = violent;
      if (!violent) return;
      moundV -= num(ADV.recoil, 90, 0, 400);
      var spikeK = num(ADV.spikes, 100, 0, 300) / 100;
      var dropP = num(ADV.drops, 0, 0, 100) / 100;
      var seen = new Set();
      for (var idx = 0; idx < list.length; idx += 1) {
        var st = list[idx];
        if (st.hair) continue;
        var key = Math.round(st.s / 8);
        if (seen.has(key) || spikes.length >= MSPK) continue;
        seen.add(key);
        if (spikeK > 0) {
          spikes.push({
            s: st.s,
            tilt: (Math.random() - 0.5) * 0.8,
            len: (10 + Math.random() * 16) * spikeK,
            age: 0,
            life: 1.1 + Math.random() * 0.6
          });
        }
        if (Math.random() < dropP && drops.length < MDROP) {
          var i = 4 + Math.floor(Math.random() * 4);
          var root = at(st.s);
          drops.push({
            x: st.x[i],
            y: st.y[i],
            vx: (root.x - st.x[i]) * 2,
            vy: (root.y - st.y[i]) * 2 - 40,
            r: 2 + Math.random() * 2.2,
            age: 0
          });
        }
      }
    }

    var actionsWrap = btn.parentElement;
    var raf = 0;
    var prev = -1;
    var t0 = -1;
    var visible = true;

    function draw(now) {
      var dt = prev < 0 ? 0 : Math.min(0.033, (now - prev) / 1000);
      var frameMs = prev < 0 ? 16 : now - prev;
      prev = now;
      if (t0 < 0) t0 = now;
      if (!w || !h) return;

      measure();

      if (actionsWrap) {
        var op = parseFloat(window.getComputedStyle(actionsWrap).opacity);
        if (Number.isFinite(op) && op < 0.999) {
          glc.style.opacity = String(op);
          hc.style.opacity = String(op);
        } else {
          if (glc.style.opacity) glc.style.opacity = "";
          if (hc.style.opacity) hc.style.opacity = "";
        }
      }

      drawn = CONFIG.cursor !== "native" && !reduced;
      shape = CONFIG.cursor === "arrow" ? SHAPES.arrow : SHAPES.glove;
      grips = drawn ? shape.grips : NATIVE_GRIPS;
      bands = drawn ? shape.bands : NATIVE_BANDS;
      sc = num(ADV.gloveScale, 155, 50, 400) / 100;
      var hk = num(ADV.hover, 50, 0, 100) / 50;
      var goo = toRgb(CONFIG.gooColor, GOO_FALLBACK);
      var shine = toRgb(ADV.shine, SHINE_FALLBACK);
      var thinK = num(ADV.stretchThin, 50, 0, 90) / 100;
      var widthK = num(ADV.strandWidth, 100, 20, 300) / 100;

      var pressTo = pressed ? num(ADV.pressScale, 96, 50, 100) / 100 : 1;
      for (var i = 0; i < 4; i += 1) {
        var q = dt / 4;
        pressV += (420 * (pressTo - press) - 18 * pressV) * q;
        press += pressV * q;
      }
      if (Math.abs(press - 1) < 1e-4 && Math.abs(pressV) < 1e-3) {
        press = 1;
        pressV = 0;
      }
      var transform = press === 1 ? "" : "scale(" + press + ")";
      if (btn.style.transform !== transform) btn.style.transform = transform;
      pill.w = btn.offsetWidth * press;
      pill.h = btn.offsetHeight * press;
      pill.x = pill.cx - pill.w / 2;
      pill.y = pill.cy - pill.h / 2;
      pill.r = pill.h / 2;
      pill.ls = Math.max(0, pill.w - pill.h);
      pill.P = 2 * pill.ls + 2 * Math.PI * pill.r || 1;

      var time = (now - t0) / 1000;

      if (ptr.touch && !ptr.down && ptr.inside && now - ptr.upAt > num(ADV.lingerMs, 1700, 0, 10000)) {
        ptr.inside = false;
        ptr.last = now;
      }
      var ghost =
        !!CONFIG.autoplay &&
        !reduced &&
        !ptr.down &&
        (!touched || (!ptr.inside && now - ptr.last > num(ADV.ghostDelayMs, 2500, 0, 30000)));
      var present = ptr.inside;
      if (ghost) {
        hand = ghostAt(time);
        present = true;
      } else {
        hand = { x: ptr.x, y: ptr.touch ? ptr.y - num(ADV.fingerLift, 52, 0, 200) : ptr.y };
      }

      var stageCursor = drawn && !ghost && present ? "none" : "";
      if (stage.style.cursor !== stageCursor) stage.style.cursor = stageCursor;
      var btnCursor = drawn ? "none" : "pointer";
      if (btn.style.cursor !== btnCursor) btn.style.cursor = btnCursor;

      anchor = drawn
        ? { x: hand.x + (shape.mid[0] - shape.hot[0]) * sc, y: hand.y + (shape.mid[1] - shape.hot[1]) * sc }
        : { x: hand.x, y: hand.y };
      near = nearest(anchor.x, anchor.y);
      var D = Math.max(0, near.dist);
      var dk = ptr.touch || (touchOnly && ghost) ? Math.max(0.55, Math.min(1, w / 560)) : 1;
      var sn = num(ADV.sense, 290, 0, 2000) * dk * hk;
      var rc = num(CONFIG.reach, 140, 0, 2000) * hk;
      var rl = num(ADV.release, 215, 0, 2000) * hk;
      var cx = pill.x + pill.w / 2;
      lean += ((present ? Math.max(-1, Math.min(1, (hand.x - cx) / (pill.w * 1.5))) * Math.min(1, hk) : 0) - lean) * Math.min(1, dt * 4);

      if (!reduced) {
        if (mode === "idle" && present && D < sn) spawn();
        else if (mode === "snap" && !violentSnap && present && D < sn) mode = "seek";
        else if (mode === "seek" && (!present || D > sn + 25)) snap(false);
        else if (mode === "seek" && D < rc) {
          mode = "grow";
          grow = 0;
        } else if ((mode === "grow" || mode === "hold") && (!present || D > rl)) snap(true);
      }

      var holding = mode === "hold" || mode === "grow";
      var seeking = mode === "seek";
      var fT = seeking ? Math.max(0, Math.min(1, (sn - D) / Math.max(1, sn - rc))) : holding ? 1 : 0;
      seekF += (fT - seekF) * Math.min(1, dt * 5);
      stretch = holding ? Math.min(1, D / Math.max(1, rl)) : 0;
      if (mode === "grow") {
        grow = Math.min(1, grow + dt / (num(ADV.lungeMs, 300, 50, 3000) / 1000));
        if (grow >= 1) mode = "hold";
      }

      var gravity = num(ADV.gravity, 260, 0, 2000);
      var swayAmp = num(ADV.sway, 14, 0, 100);
      var dartK = num(ADV.dart, 28, 0, 100) / 100;
      var coilPx = num(ADV.coil, 13, 0, 60);
      var coilRad = (num(ADV.coilAngle, 468, 0, 1440) * Math.PI) / 180;
      var spreadPx = Math.max(14, Math.min(pill.w * 0.3, D * 0.4 + 14)) * (seeking ? 0.65 : 1);
      var alive = 0;

      for (var si0 = 0; si0 < list.length; si0 += 1) {
        var st = list[si0];
        var target = near.s + st.spread * spreadPx;
        st.s += loopDiff(st.s, target) * Math.min(1, dt * (mode === "snap" ? 1.5 : 6));
        var root = at(st.s);
        var rx = root.x - root.nx * 3;
        var ry = root.y - root.ny * 3;
        var pinTip = false;
        var gp = gripAt(st.grip);
        if (seeking) {
          var vx = gp.x - rx;
          var vy = gp.y - ry;
          var vl = Math.hypot(vx, vy) || 1;
          var ease = seekF * seekF * (3 - 2 * seekF);
          var dart = Math.pow(Math.max(0, Math.sin(time * 1.9 + st.phase * 3.1)), 10) * dartK;
          var len = Math.max(3, vl * st.reachK * 0.85 * ease * (1 + dart));
          var sway = Math.sin(time * 2.7 + st.phase) * (3 + 9 * ease) + Math.sin(time * 5.3 + st.phase * 2) * 2 * ease;
          var tx = rx + (vx / vl) * len - (vy / vl) * sway;
          var ty = ry + (vy / vl) * len + (vx / vl) * sway;
          var k1 = 1 - Math.exp(-dt * 6);
          st.ex += (tx - st.ex) * k1;
          st.ey += (ty - st.ey) * k1;
          pinTip = true;
          st.seg = (Math.hypot(st.ex - rx, st.ey - ry) * (st.slack + 0.06)) / (NP - 1);
        } else if (holding) {
          var gx = gp.x;
          var gy = gp.y;
          if (mode === "grow") {
            var coil = Math.pow(1 - grow, 1.6) * (st.hair ? coilPx * 0.54 : coilPx);
            var a = st.phase + grow * coilRad;
            gx += Math.cos(a) * coil;
            gy += Math.sin(a) * coil * 0.8;
          }
          var k2 = 1 - Math.exp(-dt * (mode === "grow" ? 20 + st.follow : st.follow * 1.4));
          st.ex += (gx - st.ex) * k2;
          st.ey += (gy - st.ey) * k2;
          pinTip = true;
          st.seg = (Math.hypot(st.ex - rx, st.ey - ry) * st.slack) / (NP - 1);
        } else {
          st.seg *= Math.exp(-dt * 5.5);
          if (st.seg * (NP - 1) > 1.5) alive += 1;
        }

        var damp = mode === "snap" ? num(ADV.snapDamping, 86, 0, 99) / 100 : num(ADV.damping, 92, 0, 99) / 100;
        for (var j = 1; j < NP; j += 1) {
          var vx2 = (st.x[j] - st.px[j]) * damp;
          var vy2 = (st.y[j] - st.py[j]) * damp;
          st.px[j] = st.x[j];
          st.py[j] = st.y[j];
          var mid = Math.sin((j / (NP - 1)) * Math.PI);
          var wx = Math.sin(time * 1.6 + st.phase + j * 0.55) * swayAmp * mid;
          var wy = Math.cos(time * 1.3 + st.phase * 1.3 + j * 0.45) * swayAmp * mid;
          st.x[j] += vx2 + wx * dt * dt;
          st.y[j] += vy2 + (gravity + wy) * dt * dt;
        }
        st.x[0] = st.px[0] = rx;
        st.y[0] = st.py[0] = ry;
        if (pinTip) {
          st.x[NP - 1] = st.ex;
          st.y[NP - 1] = st.ey;
        }
        var segLen = Math.max(0.01, st.seg);
        for (var it = 0; it < 14; it += 1) {
          for (var j2 = 0; j2 < NP - 1; j2 += 1) {
            var dx = st.x[j2 + 1] - st.x[j2];
            var dy = st.y[j2 + 1] - st.y[j2];
            var d = Math.hypot(dx, dy) || 0.0001;
            var diff = (d - segLen) / d;
            var aW = j2 === 0 ? 0 : 0.5;
            var bW = pinTip && j2 + 1 === NP - 1 ? 0 : j2 === 0 ? 1 : 0.5;
            var m = aW + bW || 1;
            st.x[j2] += dx * diff * (aW / m);
            st.y[j2] += dy * diff * (aW / m);
            st.x[j2 + 1] -= dx * diff * (bW / m);
            st.y[j2 + 1] -= dy * diff * (bW / m);
          }
        }
        for (var pass = 0; pass < 2; pass += 1) {
          for (var j3 = 1; j3 < NP - 1; j3 += 1) {
            if (pinTip && j3 === NP - 1) continue;
            st.x[j3] += ((st.x[j3 - 1] + st.x[j3 + 1]) / 2 - st.x[j3]) * 0.22;
            st.y[j3] += ((st.y[j3 - 1] + st.y[j3 + 1]) / 2 - st.y[j3]) * 0.22;
          }
        }
        if (!Number.isFinite(st.x[NP - 1])) {
          st.x.fill(rx);
          st.y.fill(ry);
          st.px.fill(rx);
          st.py.fill(ry);
        }
      }

      if (mode === "snap" && alive === 0) {
        mode = "idle";
        list = [];
        webs = [];
      }

      var moundK = num(ADV.mound, 100, 0, 300) / 100;
      var moundTarget = (holding ? 5 + 16 * stretch : seeking ? 3 + 9 * seekF : 0) * moundK;
      moundV += ((moundTarget - mound) * 150 - moundV * 9) * dt;
      mound += moundV * dt;
      if (holding || seeking) {
        moundS += loopDiff(moundS, near.s) * Math.min(1, dt * 6);
        var ePos = at(moundS);
        var tx2 = anchor.x - ePos.x;
        var ty2 = anchor.y - ePos.y;
        var tl = Math.hypot(tx2, ty2) || 1;
        moundDir = { x: ePos.nx * 0.55 + (tx2 / tl) * 0.45, y: ePos.ny * 0.55 + (ty2 / tl) * 0.45 };
      }

      for (var sk = spikes.length - 1; sk >= 0; sk -= 1) {
        spikes[sk].age += dt;
        if (spikes[sk].age > spikes[sk].life) spikes.splice(sk, 1);
      }
      for (var dk2 = drops.length - 1; dk2 >= 0; dk2 -= 1) {
        var dObj = drops[dk2];
        dObj.age += dt;
        dObj.vy += 520 * dt;
        dObj.vx *= Math.exp(-dt * 2);
        dObj.vy *= Math.exp(-dt * 1);
        dObj.x += dObj.vx * dt;
        dObj.y += dObj.vy * dt;
        dObj.r *= Math.exp(-dt * 1.5);
        if (dObj.age > 0.9 || nearest(dObj.x, dObj.y).dist < -dObj.r) drops.splice(dk2, 1);
      }

      var thin = 1 - thinK * stretch;
      var pulseK = num(ADV.pulse, 24, 0, 100) / 100;
      var mains = list
        .filter(function (s) {
          return !s.hair;
        })
        .slice(0, MS);
      var minX = pill.x;
      var minY = pill.y;
      var maxX = pill.x + pill.w;
      var maxY = pill.y + pill.h;
      var grow2 = seeking ? 0.55 + 0.45 * seekF : 1;

      mains.forEach(function (st, si) {
        var bx0 = Infinity;
        var by0 = Infinity;
        var bx1 = -Infinity;
        var by1 = -Infinity;
        for (var i = 0; i < NP; i += 1) {
          var f = i / (NP - 1);
          var r = st.width * (3.0 - 1.9 * f) * thin * grow2 * widthK;
          if (holding) r *= 1 + pulseK * Math.sin(f * 9 - time * 6 + st.phase) * Math.sin(f * Math.PI);
          if (mode === "snap") r *= 1.15;
          var o = (si * NP + i) * 4;
          var rr = Math.max(0.55, r);
          pts[o] = st.x[i];
          pts[o + 1] = st.y[i];
          pts[o + 2] = rr;
          pts[o + 3] = 1;
          bx0 = Math.min(bx0, st.x[i] - rr);
          bx1 = Math.max(bx1, st.x[i] + rr);
          by0 = Math.min(by0, st.y[i] - rr);
          by1 = Math.max(by1, st.y[i] + rr);
        }
        box[si * 4] = bx0;
        box[si * 4 + 1] = by0;
        box[si * 4 + 2] = bx1;
        box[si * 4 + 3] = by1;
        minX = Math.min(minX, bx0);
        maxX = Math.max(maxX, bx1);
        minY = Math.min(minY, by0);
        maxY = Math.max(maxY, by1);
      });

      spk.fill(0);
      spkR.fill(0);
      spikes.forEach(function (sp, k) {
        var p = sp.age / sp.life;
        var up = p < 0.15 ? 1 - Math.pow(1 - p / 0.15, 3) : p > 0.45 ? Math.max(0, 1 - (p - 0.45) / 0.55) : 1;
        var len = sp.len * (p > 0.45 ? up * up * (3 - 2 * up) : up);
        var b = at(sp.s);
        var sway = Math.sin(sp.age * 14) * Math.exp(-sp.age * 3) * 0.35;
        var ang = Math.atan2(b.ny, b.nx) + sp.tilt + sway;
        var tx = b.x + Math.cos(ang) * len;
        var ty = b.y + Math.sin(ang) * len;
        spk[k * 4] = b.x - b.nx * 2;
        spk[k * 4 + 1] = b.y - b.ny * 2;
        spk[k * 4 + 2] = tx;
        spk[k * 4 + 3] = ty;
        spkR[k * 4] = 2.6 * Math.min(1, up + 0.2);
        spkR[k * 4 + 1] = len > 0.6 ? 1 : 0;
        minX = Math.min(minX, tx);
        maxX = Math.max(maxX, tx);
        minY = Math.min(minY, ty);
        maxY = Math.max(maxY, ty);
      });

      drp.fill(0);
      drops.forEach(function (d, k) {
        drp[k * 4] = d.x;
        drp[k * 4 + 1] = d.y;
        drp[k * 4 + 2] = d.r;
        drp[k * 4 + 3] = 1;
        minX = Math.min(minX, d.x);
        maxX = Math.max(maxX, d.x);
        minY = Math.min(minY, d.y);
        maxY = Math.max(maxY, d.y);
      });

      var me = at(moundS);
      var mlen = Math.max(0, mound);
      var mr = Math.max(0, mound) > 0.3 ? (9 + spreadPx * 0.32) * Math.min(1, mound / 6) : 0;
      var mtx = me.x + moundDir.x * mlen;
      var mty = me.y + moundDir.y * mlen;

      var rim = num(ADV.rim, 100, 0, 300) / 100;
      var glint = num(ADV.glint, 100, 0, 300) / 100;
      var shadowK = num(ADV.shadow, 20, 0, 100) / 100;
      var still = mode === "idle" && spikes.length === 0 && drops.length === 0 && mr === 0;

      if (!still && frameMs < 250) {
        slow += (frameMs - slow) * 0.08;
        if (++slowN > 45 && slow > 38 && dpr * glScale * 0.75 >= 0.8) {
          glScale *= 0.75;
          slow = 16;
          slowN = 0;
          fit();
        }
      }

      var glKey = still
        ? [w, h, glScale, pill.x.toFixed(2), pill.y.toFixed(2), pill.w.toFixed(2), pill.h.toFixed(2), lean.toFixed(3), goo, shine, rim, glint, shadowK].join("|")
        : "";

      if (!still || glKey !== lastGlKey) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(U.uRes, glc.width, glc.height);
        gl.uniform1f(U.uDpr, dpr * glScale);
        gl.uniform4f(U.uPill, pill.x, pill.y, pill.w, pill.h);
        gl.uniform4fv(U.uPts, pts);
        gl.uniform4fv(U.uBox, box);
        gl.uniform1f(U.uCount, mains.length);
        gl.uniform4fv(U.uSpk, spk);
        gl.uniform4fv(U.uSpkR, spkR);
        gl.uniform4fv(U.uDrop, drp);
        gl.uniform4f(U.uMound, me.x - me.nx * 6, me.y - me.ny * 6, mtx, mty);
        gl.uniform2f(U.uMoundR, mr, mr * 0.45);
        gl.uniform1f(U.uLean, lean);
        gl.uniform3f(U.uBase, goo[0], goo[1], goo[2]);
        gl.uniform3f(U.uShine, shine[0], shine[1], shine[2]);
        gl.uniform1f(U.uRim, rim);
        gl.uniform1f(U.uGlint, glint);
        gl.uniform1f(U.uShadow, shadowK);

        var pad = 34;
        var x0 = Math.max(0, minX - pad);
        var x1 = Math.min(w, maxX + pad);
        var y0 = Math.max(0, minY - pad);
        var y1 = Math.min(h, maxY + pad + 10);
        var X = function (v) {
          return (v / w) * 2 - 1;
        };
        var Y = function (v) {
          return 1 - (v / h) * 2;
        };
        quadData.set([X(x0), Y(y0), X(x1), Y(y0), X(x0), Y(y1), X(x1), Y(y1)]);
        gl.bufferData(gl.ARRAY_BUFFER, quadData, gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      lastGlKey = glKey;

      var skinIn = 1000 / num(ADV.skinInMs, 2000, 100, 20000);
      var skinOut = 1000 / num(ADV.skinOutMs, 700, 50, 20000);
      for (var g = 0; g < coat.length; g += 1) {
        var caught =
          holding &&
          list.some(function (st) {
            return st.gi === g && Math.hypot(st.ex - gripAt(st.grip).x, st.ey - gripAt(st.grip).y) < 6;
          });
        coat[g] = caught ? Math.min(1, coat[g] + dt * skinIn) : Math.max(0, coat[g] - dt * skinOut);
      }

      var ovDraw = list.length > 0 || (drawn && present);
      if (ovDraw || ovDirty) {
        hx.setTransform(dpr, 0, 0, dpr, 0, 0);
        hx.clearRect(0, 0, w, h);
      }
      ovDirty = ovDraw;
      hx.lineCap = "round";
      hx.lineJoin = "round";

      if (list.length && (holding || mode === "snap")) {
        if (ADV.hairs !== false) {
          hx.strokeStyle = cssRgb(mixRgb(goo, shine, 0.01), 0.9);
          for (var hi = 0; hi < list.length; hi += 1) {
            var hst = list[hi];
            if (!hst.hair) continue;
            hx.lineWidth = 0.7 * thin * widthK;
            hx.beginPath();
            hx.moveTo(hst.x[0], hst.y[0]);
            for (var pi = 1; pi < NP - 1; pi += 1) {
              hx.quadraticCurveTo(hst.x[pi], hst.y[pi], (hst.x[pi] + hst.x[pi + 1]) / 2, (hst.y[pi] + hst.y[pi + 1]) / 2);
            }
            hx.lineTo(hst.x[NP - 1], hst.y[NP - 1]);
            hx.stroke();
          }
        }
        if (mode === "hold" && ADV.webs !== false) {
          hx.strokeStyle = cssRgb(mixRgb(goo, shine, 0.03), 0.6);
          hx.lineWidth = 0.5;
          for (var wi = 0; wi < webs.length; wi += 1) {
            var wb = webs[wi];
            var As = list[wb[0]];
            var Bs = list[wb[1]];
            if (!As || !Bs) continue;
            hx.beginPath();
            hx.moveTo(As.x[wb[2]], As.y[wb[2]]);
            hx.lineTo((As.x[wb[2]] + Bs.x[wb[3]]) / 2 + wb[4], (As.y[wb[2]] + Bs.y[wb[3]]) / 2 - Math.abs(wb[4]) * 0.4);
            hx.lineTo(Bs.x[wb[3]], Bs.y[wb[3]]);
            hx.stroke();
          }
        }
      }

      if (drawn && present) {
        hx.save();
        hx.translate(hand.x - shape.hot[0] * sc, hand.y - shape.hot[1] * sc);
        hx.scale(sc, sc);
        hx.save();
        hx.translate(2.5, 4.5);
        hx.fillStyle = "rgba(0,0,0,0.15)";
        for (var si2 = 0; si2 < shape.shadow.length; si2 += 1) hx.fill(shape.shadow[si2]);
        hx.restore();
        hx.fillStyle = "#ffffff";
        for (var fi = 0; fi < shape.fill.length; fi += 1) hx.fill(shape.fill[fi]);

        var hasCoat = false;
        for (var ci = 0; ci < coat.length; ci += 1) {
          if (coat[ci] > 0.01) {
            hasCoat = true;
            break;
          }
        }
        if (hasCoat) {
          var skinHi = cssRgb(mixRgb(goo, shine, 0.33));
          var skinMid = cssRgb(mixRgb(goo, shine, 0.06));
          var skinLo = cssRgb(goo);
          hx.save();
          hx.clip(shape.clip);
          for (var g2 = 0; g2 < coat.length; g2 += 1) {
            var c = coat[g2];
            if (c < 0.01) continue;
            var e2 = c * c * (3 - 2 * c);
            var gx0 = shape.grips[g2][0];
            var gy0 = shape.grips[g2][1];
            var cx0 = gx0 + (shape.creep[0] - gx0) * e2 * 0.35;
            var cy0 = gy0 + (shape.creep[1] - gy0) * e2 * 0.35;
            var R = 2.4 + e2 * 7.5;
            hx.beginPath();
            for (var kp = 0; kp <= 28; kp += 1) {
              var ang2 = (kp / 28) * Math.PI * 2;
              var rr2 = R * (1 + 0.17 * Math.sin(4 * ang2 + g2 * 1.7 + time * 2.2) + 0.08 * Math.sin(7 * ang2 - time * 3.1 + g2));
              var px2 = cx0 + Math.cos(ang2) * rr2;
              var py2 = cy0 + Math.sin(ang2) * rr2;
              if (kp === 0) hx.moveTo(px2, py2);
              else hx.lineTo(px2, py2);
            }
            hx.closePath();
            var grad = hx.createRadialGradient(cx0 - R * 0.35, cy0 - R * 0.4, 0, cx0, cy0, R * 1.15);
            grad.addColorStop(0, skinHi);
            grad.addColorStop(0.28, skinMid);
            grad.addColorStop(1, skinLo);
            hx.fillStyle = grad;
            hx.fill();
          }
          hx.restore();
        }
        hx.strokeStyle = "#0b0b0b";
        hx.lineJoin = "round";
        for (var sti = 0; sti < shape.stroke.length; sti += 1) {
          hx.lineWidth = shape.stroke[sti][1];
          hx.stroke(shape.stroke[sti][0]);
        }
        hx.restore();
      }

      if (holding && list.length) {
        hx.lineCap = "round";
        hx.lineJoin = "round";
        hx.strokeStyle = cssRgb(mixRgb(goo, shine, 0.005));
        for (var li = 0; li < list.length; li += 1) {
          var st2 = list[li];
          var gp2 = gripAt(st2.grip);
          var gap = Math.hypot(st2.ex - gp2.x, st2.ey - gp2.y);
          var on = Math.max(0, Math.min(1, 1 - gap / 14));
          if (on <= 0) continue;
          var from = NP - 4;
          hx.globalAlpha = on;
          for (var i2 = from; i2 < NP - 1; i2 += 1) {
            var f2 = i2 / (NP - 1);
            hx.lineWidth = Math.max(0.6, st2.width * (3.0 - 1.9 * f2) * thin * 2 * widthK) * (st2.hair ? 0.45 : 1);
            var x0 = i2 === from ? st2.x[i2] : (st2.x[i2 - 1] + st2.x[i2]) / 2;
            var y0 = i2 === from ? st2.y[i2] : (st2.y[i2 - 1] + st2.y[i2]) / 2;
            var last = i2 === NP - 2;
            hx.beginPath();
            hx.moveTo(x0, y0);
            hx.quadraticCurveTo(
              st2.x[i2],
              st2.y[i2],
              last ? st2.x[NP - 1] : (st2.x[i2] + st2.x[i2 + 1]) / 2,
              last ? st2.y[NP - 1] : (st2.y[i2] + st2.y[i2 + 1]) / 2
            );
            hx.stroke();
          }
          hx.globalAlpha = 1;
        }
      }
    }

    function frame(now) {
      if (!visible) {
        raf = 0;
        return;
      }
      raf = window.requestAnimationFrame(frame);
      draw(now);
    }

    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(fit);
      ro.observe(stage);
      ro.observe(btn);
    } else {
      window.addEventListener("resize", fit);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(fit);
    }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible && !raf) {
          prev = -1;
          raf = window.requestAnimationFrame(frame);
        }
      });
      io.observe(stage);
    }

    fit();
    raf = window.requestAnimationFrame(frame);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initVenomButton);
  } else {
    initVenomButton();
  }
})();
