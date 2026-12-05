(function () {
  "use strict";

  var MASK_DEG = 0.25;
  var MASK_W = 1440;
  var MASK_H = 720;
  var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  var LAND_MASK =
    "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";

  var RAMP_DEG = 4;
  var COL_RATIO = 0.5;
  var GLYPH_EM = 0.8;
  var ADVANCE_EM = 0.6;
  var ATLAS_GRID = 4;
  var ATLAS_CELL = 64;
  var MAX_RAMP = ATLAS_GRID * ATLAS_GRID - 1;
  var ACCENT_CELL = ATLAS_GRID * ATLAS_GRID - 1;
  var ACCENT_CHAR = "@";
  var DOT_R = 0.075;
  var MIN_DOT_PX = 0.9;
  var OCEAN_ALPHA = 0.32;
  var COAST_ALPHA = 0.55;
  var ACCENT_SHARE = 0.015;
  var ACCENT_MIN_LAND = 0.35;
  var TWINKLE_HZ = 0.12;
  var TWINKLE_ON = 0.45;
  var LIMB_FADE = 0.5;
  var LIMB_SHRINK = 0.6;
  var FOV = 40;
  var TICKS_AT_50 = 5;
  var FOLLOW_RATE = 7.5;
  var ROLL_DEG = -10;

  var DEFAULT_RAMP = "-=+*o8$";
  var DEFAULT_FAMILY = '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  var CONFIG = {
    baseColor: "#0a0a0a",
    accentColor: "#b23b2a",
    dollarColor: "#00F7FF",
    density: 48,
    dotSize: 68,
    speed: -100,
    direction: "cw",
    step: 1,
    distance: 350,
    reach: 72,
    lift: 80,
    tilt: 33,
    offsetY: 0,
    springStiffness: 800,
    springDamping: 60,
    springMass: 1,
    family: DEFAULT_FAMILY,
    weight: "500",
    fstyle: "normal",
    ramp: Array.from(DEFAULT_RAMP).slice(0, MAX_RAMP)
  };

  var COAST_CACHE = null;

  function decodeMask() {
    var idx = {};
    for (var i = 0; i < 64; i += 1) idx[B64[i]] = i;
    var bits = new Uint8Array(MASK_W * MASK_H);
    var k = 0;
    var cur = 0;
    var pos = 0;
    while (pos < LAND_MASK.length) {
      var v = 0;
      var sh = 0;
      var c = 0;
      do {
        c = idx[LAND_MASK[pos++]];
        v |= (c & 31) << sh;
        sh += 5;
      } while (c & 32);
      if (cur) bits.fill(1, k, k + v);
      k += v;
      cur ^= 1;
    }
    return bits;
  }

  function coastDistance() {
    if (COAST_CACHE) return COAST_CACHE;
    var mask = decodeMask();
    var W = MASK_W;
    var H = MASK_H;
    var d = new Float32Array(W * H);
    for (var i = 0; i < d.length; i += 1) d[i] = mask[i] ? RAMP_DEG : 0;
    var hx = new Float32Array(H);
    var dg = new Float32Array(H);
    for (var y = 0; y < H; y += 1) {
      var lat = 90 - (y + 0.5) * MASK_DEG;
      hx[y] = MASK_DEG * Math.max(0.05, Math.cos((lat * Math.PI) / 180));
      dg[y] = Math.hypot(hx[y], MASK_DEG);
    }
    var v = MASK_DEG;
    for (var y1 = 0; y1 < H; y1 += 1) {
      for (var x1 = 0; x1 < W; x1 += 1) {
        var idx1 = y1 * W + x1;
        var m1 = d[idx1];
        if (m1 === 0) continue;
        if (x1 > 0) m1 = Math.min(m1, d[idx1 - 1] + hx[y1]);
        if (y1 > 0) {
          m1 = Math.min(m1, d[idx1 - W] + v);
          if (x1 > 0) m1 = Math.min(m1, d[idx1 - W - 1] + dg[y1]);
          if (x1 < W - 1) m1 = Math.min(m1, d[idx1 - W + 1] + dg[y1]);
        }
        d[idx1] = m1;
      }
    }
    for (var y2 = H - 1; y2 >= 0; y2 -= 1) {
      for (var x2 = W - 1; x2 >= 0; x2 -= 1) {
        var idx2 = y2 * W + x2;
        var m2 = d[idx2];
        if (m2 === 0) continue;
        if (x2 < W - 1) m2 = Math.min(m2, d[idx2 + 1] + hx[y2]);
        if (y2 < H - 1) {
          m2 = Math.min(m2, d[idx2 + W] + v);
          if (x2 < W - 1) m2 = Math.min(m2, d[idx2 + W + 1] + dg[y2]);
          if (x2 > 0) m2 = Math.min(m2, d[idx2 + W - 1] + dg[y2]);
        }
        d[idx2] = m2;
      }
    }
    COAST_CACHE = d;
    return d;
  }

  function hash2(i, j) {
    var n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    n = n ^ (n >>> 16);
    return (n >>> 0) / 4294967296;
  }

  function buildGlobe(rows) {
    var dist = coastDistance();
    var latStep = 180 / rows;
    var colStep = latStep * COL_RATIO;
    var out = [];
    for (var r = 0; r < rows; r += 1) {
      var lat = -90 + (r + 0.5) * latStep;
      var la = (lat * Math.PI) / 180;
      var cl = Math.cos(la);
      var sl = Math.sin(la);
      var count = Math.max(1, Math.round((360 * cl) / colStep));
      var phase = r % 2 ? 0.5 : 0;
      var j = Math.min(MASK_H - 1, Math.max(0, Math.floor((90 - lat) / MASK_DEG)));
      for (var k = 0; k < count; k += 1) {
        var lon = -180 + ((k + phase) * 360) / count;
        var lo = (lon * Math.PI) / 180;
        var i = Math.min(MASK_W - 1, Math.max(0, Math.floor((lon + 180) / MASK_DEG)));
        var dd = dist[j * MASK_W + i];
        var land = dd > 0 ? Math.min(1, dd / RAMP_DEG) : -1;
        out.push(cl * Math.sin(lo), sl, cl * Math.cos(lo), land, hash2(r, k));
      }
    }
    return new Float32Array(out);
  }

  function parseColor(input, fallback) {
    if (!input) return fallback;
    var s = String(input).trim();
    if (s[0] === "#") {
      var h = s.slice(1);
      if (h.length === 3 || h.length === 4) {
        h = h
          .split("")
          .map(function (c) {
            return c + c;
          })
          .join("");
      }
      if (h.length < 6) return fallback;
      var n = parseInt(h.slice(0, 6), 16);
      if (!Number.isFinite(n)) return fallback;
      return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
    }
    return fallback;
  }

  var VS = [
    "#version 300 es",
    "precision highp float;",
    "in vec2 aCorner;",
    "in vec3 aPos;",
    "in float aLand;",
    "in float aSeed;",
    "uniform mat3 uRot;",
    "uniform float uCamD;",
    "uniform float uTanY;",
    "uniform float uAspect;",
    "uniform float uOffY;",
    "uniform vec2 uRes;",
    "uniform vec2 uMouse;",
    "uniform float uReach;",
    "uniform float uHole;",
    "uniform float uCellPx;",
    "uniform float uRampN;",
    "uniform float uTime;",
    "out vec2 vUv;",
    "flat out float vCell;",
    "flat out float vKind;",
    "flat out float vAlpha;",
    "flat out float vDotR;",
    "flat out float vBox;",
    "flat out float vGrad;",
    "void main() {",
    "    vec3 p = uRot * aPos;",
    "    float depth = uCamD - p.z;",
    "    float facing = (uCamD * p.z - 1.0) / max(depth, 1e-4);",
    "    vUv = vec2(aCorner.x + 0.5, 0.5 - aCorner.y);",
    "    if (facing <= 0.0) {",
    "        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);",
    "        vCell = 0.0; vKind = 0.0; vAlpha = 0.0; vDotR = 0.0; vBox = 1.0; vGrad = 0.0;",
    "        return;",
    "    }",
    "    vGrad = clamp(dot(p.xy, normalize(vec2(66.0, 80.0))) * 0.5 + 0.5, 0.0, 1.0);",
    "    vec2 ndc = vec2(p.x / (depth * uTanY * uAspect), p.y / (depth * uTanY) + uOffY);",
    "    vec2 s = (ndc * 0.5 + 0.5) * uRes;",
    "    vec2 v = s - uMouse;",
    "    float d = length(v);",
    "    if (uHole > 0.0 && d < uReach) {",
    "        float k = 1.0 - d / uReach;",
    "        vec2 dir = d > 1e-3 ? v / d : vec2(0.0, 1.0);",
    "        s = uMouse + dir * (d + uHole * k * k);",
    "    }",
    "    float cell = uCellPx / depth * mix(" + LIMB_SHRINK.toFixed(3) + ", 1.0, facing);",
    "    float fade = smoothstep(0.0, " + LIMB_FADE.toFixed(3) + ", facing);",
    "    float box = cell;",
    "    vDotR = 0.0;",
    "    if (aLand < 0.0) {",
    "        vKind = 0.0;",
    "        vCell = 0.0;",
    "        vAlpha = " + OCEAN_ALPHA.toFixed(3) + " * fade;",
    "        vDotR = cell * " + DOT_R.toFixed(3) + ";",
    "        box = 2.0 * max(vDotR, " + MIN_DOT_PX.toFixed(2) + ") + 3.0;",
    "    } else {",
    "        vKind = 1.0;",
    "        vCell = min(floor(aLand * uRampN), uRampN - 1.0);",
    "        vAlpha = mix(" + COAST_ALPHA.toFixed(3) + ", 1.0, aLand) * fade;",
    "        if (aSeed < " + ACCENT_SHARE.toFixed(4) + " && aLand > " + ACCENT_MIN_LAND.toFixed(3) + ") {",
    "            float ph = fract(aSeed * 977.0 + uTime * " + TWINKLE_HZ.toFixed(3) + ");",
    "            if (ph < " + TWINKLE_ON.toFixed(3) + ") {",
    "                vKind = 2.0;",
    "                vCell = " + ACCENT_CELL.toFixed(1) + ";",
    "                vAlpha = fade;",
    "            }",
    "        }",
    "    }",
    "    vBox = box;",
    "    s += aCorner * box;",
    "    gl_Position = vec4(s / uRes * 2.0 - 1.0, 0.0, 1.0);",
    "}"
  ].join("\n");

  var FS = [
    "#version 300 es",
    "precision highp float;",
    "uniform sampler2D uAtlas;",
    "uniform vec3 uBase;",
    "in vec2 vUv;",
    "flat in float vCell;",
    "flat in float vKind;",
    "flat in float vAlpha;",
    "flat in float vDotR;",
    "flat in float vBox;",
    "flat in float vGrad;",
    "out vec4 outColor;",
    "void main() {",
    "    float a;",
    "    vec3 col = uBase;",
    "    if (vKind < 0.5) {",
    "        float d = length(vUv - 0.5) * vBox;",
    "        float r = max(vDotR, " + MIN_DOT_PX.toFixed(2) + ");",
    "        float area = min(1.0, (vDotR * vDotR) / (r * r));",
    "        a = clamp(r + 0.5 - d, 0.0, 1.0) * area;",
    "    } else {",
    "        const float G = " + ATLAS_GRID.toFixed(1) + ";",
    "        vec2 cell = vec2(mod(vCell, G), floor(vCell / G));",
    "        a = texture(uAtlas, (cell + vUv) / G).a;",
    "        const vec3 C0 = vec3(18.0 / 255.0, 160.0 / 255.0, 119.0 / 255.0);",
    "        const vec3 C1 = vec3(46.0 / 255.0, 207.0 / 255.0, 164.0 / 255.0);",
    "        const vec3 C2 = vec3(99.0 / 255.0, 242.0 / 255.0, 194.0 / 255.0);",
    "        col = vGrad < 0.55 ? mix(C0, C1, vGrad / 0.55) : mix(C1, C2, (vGrad - 0.55) / 0.45);",
    "    }",
    "    a *= vAlpha;",
    "    if (a < 0.002) discard;",
    "    outColor = vec4(col * a, a);",
    "}"
  ].join("\n");

  function initAsciiGlobe() {
    var root = document.querySelector(".hero__globe");
    var canvas = root ? root.querySelector(".hero__globe-canvas") : null;
    if (!root || !canvas) return;

    var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var gl = canvas.getContext("webgl2", {
      antialias: false,
      alpha: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: true
    });
    if (!gl) return;

    function compile(type, src) {
      var s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.error("AsciiGlobe shader:", gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    }

    var vs = compile(gl.VERTEX_SHADER, VS);
    var fs = compile(gl.FRAGMENT_SHADER, FS);
    var prog = gl.createProgram();
    if (!vs || !fs || !prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error("AsciiGlobe link:", gl.getProgramInfoLog(prog));
      return;
    }
    gl.useProgram(prog);

    function U(name) {
      return gl.getUniformLocation(prog, name);
    }
    var u = {
      rot: U("uRot"),
      camD: U("uCamD"),
      tanY: U("uTanY"),
      aspect: U("uAspect"),
      offY: U("uOffY"),
      res: U("uRes"),
      mouse: U("uMouse"),
      reach: U("uReach"),
      hole: U("uHole"),
      cellPx: U("uCellPx"),
      rampN: U("uRampN"),
      time: U("uTime"),
      atlas: U("uAtlas"),
      base: U("uBase")
    };

    var vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    var cornerBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
    var aCorner = gl.getAttribLocation(prog, "aCorner");
    gl.enableVertexAttribArray(aCorner);
    gl.vertexAttribPointer(aCorner, 2, gl.FLOAT, false, 0, 0);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    var stride = 5 * 4;
    function inst(name, size, offset) {
      var loc = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(loc, 1);
    }
    inst("aPos", 3, 0);
    inst("aLand", 1, 12);
    inst("aSeed", 1, 16);

    var tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(u.atlas, 0);

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    var atlas = document.createElement("canvas");
    atlas.width = atlas.height = ATLAS_GRID * ATLAS_CELL;
    var actx = atlas.getContext("2d");
    var atlasReady = false;

    function drawAtlas() {
      var px = Math.round(ATLAS_CELL * GLYPH_EM);
      var spec = CONFIG.fstyle + " " + CONFIG.weight + " " + px + "px " + CONFIG.family;
      actx.clearRect(0, 0, atlas.width, atlas.height);
      actx.fillStyle = "#fff";
      actx.textAlign = "center";
      actx.textBaseline = "middle";
      function put(ch, cell) {
        var cx = (cell % ATLAS_GRID) * ATLAS_CELL + ATLAS_CELL / 2;
        var cy = Math.floor(cell / ATLAS_GRID) * ATLAS_CELL + ATLAS_CELL / 2;
        actx.font = spec;
        var w = actx.measureText(ch).width;
        var lim = ATLAS_CELL * 0.86;
        if (w > lim) actx.font = CONFIG.fstyle + " " + CONFIG.weight + " " + Math.floor((px * lim) / w) + "px " + CONFIG.family;
        actx.fillText(ch, cx, cy);
      }
      CONFIG.ramp.forEach(function (c, idx) {
        put(c, idx);
      });
      put(ACCENT_CHAR, ACCENT_CELL);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
      gl.generateMipmap(gl.TEXTURE_2D);
    }

    var data = buildGlobe(CONFIG.density);
    var count = data.length / 5;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);

    var cssW = 1;
    var cssH = 1;
    var dpr = 1;
    function resize() {
      cssW = Math.max(1, root.clientWidth || root.offsetWidth || 600);
      cssH = Math.max(1, root.clientHeight || root.offsetHeight || 550);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(cssW * dpr));
      canvas.height = Math.max(1, Math.round(cssH * dpr));
    }

    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(function () {
        resize();
        if (reduceMotion) renderFrame(0);
      });
      ro.observe(root);
    } else {
      window.addEventListener("resize", function () {
        resize();
        if (reduceMotion) renderFrame(0);
      });
    }
    resize();

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        atlasReady = false;
        if (reduceMotion) renderFrame(0);
      });
    }

    var tx = 0;
    var ty = 0;
    var inside = false;
    function onMove(e) {
      if (e.pointerType === "touch") return;
      var r = root.getBoundingClientRect();
      var sx = r.width > 0 ? root.offsetWidth / r.width : 1;
      var sy = r.height > 0 ? root.offsetHeight / r.height : 1;
      tx = (e.clientX - r.left) * sx;
      ty = (e.clientY - r.top) * sy;
      inside = true;
    }
    function onLeave() {
      inside = false;
    }
    if (!reduceMotion) {
      root.addEventListener("pointermove", onMove, { passive: true });
      root.addEventListener("pointerenter", onMove, { passive: true });
      root.addEventListener("pointerleave", onLeave);
    }

    var baseRgb = parseColor(CONFIG.baseColor, [0.04, 0.04, 0.04]);
    var accentRgb = parseColor(CONFIG.accentColor, [0.4, 0.4, 0.4]);
    var dollarRgb = parseColor(CONFIG.dollarColor, [0, 0.969, 1]);

    var mx = -1e4;
    var my = -1e4;
    var presence = 0;
    var spin = 0;
    var spinVel = 0;
    var target = 0;
    var tickClock = 0;
    var time = 0;
    var prev = 0;
    var raf = 0;
    var visible = true;
    var rot = new Float32Array(9);

    var signedSpeed = CONFIG.direction === "ccw" ? -CONFIG.speed : CONFIG.speed;

    function renderFrame(now) {
      var dt = prev === 0 ? 0 : Math.min(0.05, Math.max(0, (now - prev) / 1000));
      prev = now;

      if (!atlasReady) {
        atlasReady = true;
        drawAtlas();
      }

      if (!reduceMotion) {
        time += dt;
        var rate = (Math.abs(signedSpeed) / 50) * TICKS_AT_50;
        if (rate > 0) {
          tickClock += dt * rate;
          if (tickClock >= 1) {
            tickClock = Math.min(tickClock - 1, 0.5);
            target += Math.sign(signedSpeed) * CONFIG.step;
          }
        }
        // Under-damped quartz-tick spring integrator
        var steps = 6;
        var subDt = dt / steps;
        for (var s = 0; s < steps; s += 1) {
          var force = CONFIG.springStiffness * (target - spin) - CONFIG.springDamping * spinVel;
          spinVel += (force / CONFIG.springMass) * subDt;
          spin += spinVel * subDt;
        }

        var follow = 1 - Math.exp(-dt * FOLLOW_RATE);
        if (inside) {
          if (presence < 0.001) {
            mx = tx;
            my = ty;
          } else {
            mx += (tx - mx) * follow;
            my += (ty - my) * follow;
          }
        }
        presence += ((inside ? 1 : 0) - presence) * follow;
      }

      var a = (spin * Math.PI) / 180;
      var b = (CONFIG.tilt * Math.PI) / 180;
      var c = (ROLL_DEG * Math.PI) / 180;
      var ca = Math.cos(a);
      var sa = Math.sin(a);
      var cb = Math.cos(b);
      var sb = Math.sin(b);
      var cc = Math.cos(c);
      var sc = Math.sin(c);
      var y00 = ca;
      var y02 = sa;
      var y20 = -sa;
      var y22 = ca;
      var m00 = y00;
      var m01 = 0;
      var m02 = y02;
      var m10 = -sb * y20;
      var m11 = cb;
      var m12 = -sb * y22;
      var m20 = cb * y20;
      var m21 = sb;
      var m22 = cb * y22;
      var r00 = cc * m00 - sc * m10;
      var r01 = cc * m01 - sc * m11;
      var r02 = cc * m02 - sc * m12;
      var r10 = sc * m00 + cc * m10;
      var r11 = sc * m01 + cc * m11;
      var r12 = sc * m02 + cc * m12;
      rot[0] = r00;
      rot[1] = r10;
      rot[2] = m20;
      rot[3] = r01;
      rot[4] = r11;
      rot[5] = m21;
      rot[6] = r02;
      rot[7] = r12;
      rot[8] = m22;

      var W = canvas.width;
      var H = canvas.height;
      var camD = CONFIG.distance / 100;
      var tanY = Math.tan(((FOV / 2) * Math.PI) / 180);
      var focal = H / 2 / tanY;
      var globePx = focal * Math.tan(Math.asin(Math.min(0.999, 1 / camD)));
      var reachPx = (globePx * CONFIG.reach) / 100;
      var colRad = ((180 / CONFIG.density) * COL_RATIO * Math.PI) / 180;
      var cellWorld = colRad / (GLYPH_EM * ADVANCE_EM);

      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.uniformMatrix3fv(u.rot, false, rot);
      gl.uniform1f(u.camD, camD);
      gl.uniform1f(u.tanY, tanY);
      gl.uniform1f(u.aspect, W / H);
      gl.uniform1f(u.offY, -CONFIG.offsetY / 50);
      gl.uniform2f(u.res, W, H);
      gl.uniform2f(u.mouse, mx * dpr, H - my * dpr);
      gl.uniform1f(u.reach, Math.max(1, reachPx));
      gl.uniform1f(u.hole, ((reachPx / 2) * CONFIG.lift * presence) / 100);
      gl.uniform1f(u.cellPx, (cellWorld * CONFIG.dotSize * focal) / 100);
      gl.uniform1f(u.rampN, CONFIG.ramp.length);
      gl.uniform1f(u.time, time);
      gl.uniform3f(u.base, baseRgb[0], baseRgb[1], baseRgb[2]);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    }

    function frame(now) {
      if (!visible) {
        raf = 0;
        return;
      }
      raf = window.requestAnimationFrame(frame);
      renderFrame(now);
    }

    if (reduceMotion) {
      renderFrame(0);
      return;
    }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible && !raf) {
          prev = 0;
          raf = window.requestAnimationFrame(frame);
        }
      });
      io.observe(root);
    }

    raf = window.requestAnimationFrame(frame);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAsciiGlobe);
  } else {
    initAsciiGlobe();
  }
})();
