// Jugador v2: cuerpo esculpido proceduralmente (musculatura por desplazamiento), gorro con orejeras y número,
// bañador con franja y número. Misma interfaz que GFX.makePlayer para poder sustituirlo directamente.
var PLAYER2 = (function () {
  var T = THREE, PI = Math.PI, TAU = PI * 2;
  function enc(t) { if (T.sRGBEncoding) t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
  function sm(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function wrapA(a) { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; }
  // perfil por puntos clave con interpolación suave
  function prof(pts) {
    return function (y) {
      if (y <= pts[0][0]) return pts[0].slice(1);
      for (var i = 1; i < pts.length; i++) if (y <= pts[i][0]) {
        var p = pts[i - 1], q = pts[i], t = (y - p[0]) / (q[0] - p[0]); t = t * t * (3 - 2 * t);
        var o = []; for (var k = 1; k < p.length; k++) o.push(p[k] + (q[k] - p[k]) * t); return o;
      }
      return pts[pts.length - 1].slice(1);
    };
  }
  // suma de "músculos" gaussianos en coordenadas (ángulo, altura)
  function bumps(list, a, y) {
    var d = 0;
    for (var i = 0; i < list.length; i++) { var b = list[i], da = wrapA(a - b[0]) / b[2], dy = (y - b[1]) / b[3]; var e = da * da + dy * dy; if (e < 9) d += b[4] * Math.exp(-e); }
    return d;
  }
  function mirror(list) { var o = []; list.forEach(function (b) { o.push(b); if (b[0] !== 0 && Math.abs(b[0]) !== PI) o.push([-b[0], b[1], b[2], b[3], b[4]]); }); return o; }
  // malla en rejilla (u alrededor, v a lo largo) con costura duplicada y normales soldadas
  function sculpt(nu, nv, fn) {
    var pos = [], col = [], uv = [], idx = [], W = nu + 1;
    for (var j = 0; j <= nv; j++) for (var i = 0; i <= nu; i++) {
      var r = fn(i / nu, j / nv); pos.push(r[0], r[1], r[2]); var s = r[3] == null ? 1 : r[3]; col.push(s, s, s); uv.push(i / nu, 1 - j / nv);
    }
    for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) { var a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); }
    var g = new T.BufferGeometry(); g.setIndex(idx);
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    var n = g.attributes.normal;
    for (j = 0; j <= nv; j++) { var p0 = j * W, p1 = j * W + nu; var x = n.getX(p0) + n.getX(p1), y = n.getY(p0) + n.getY(p1), z = n.getZ(p0) + n.getZ(p1), l = Math.hypot(x, y, z) || 1; n.setXYZ(p0, x / l, y / l, z / l); n.setXYZ(p1, x / l, y / l, z / l); }
    return g;
  }
  function shade(d) { return Math.max(0.82, Math.min(1.05, 0.95 + d * 2.2)); }

  // ---------- torso ----------
  var torsoP = prof([[-0.06, 0.17, 0.124], [0.02, 0.176, 0.126], [0.1, 0.166, 0.121], [0.2, 0.182, 0.129], [0.31, 0.218, 0.143], [0.41, 0.235, 0.148], [0.47, 0.226, 0.137], [0.52, 0.198, 0.124], [0.565, 0.143, 0.097], [0.6, 0.076, 0.069]]);   // complexión de nadador: fibrado, sin volumen de culturista
  var torsoB = mirror([
    [0.52, 0.405, 0.36, 0.06, 0.034], [0.5, 0.338, 0.42, 0.012, -0.012],                  // pectorales y su borde inferior
    [0.17, 0.275, 0.11, 0.028, 0.013], [0.17, 0.2, 0.11, 0.028, 0.014], [0.17, 0.125, 0.11, 0.028, 0.013], [0.16, 0.05, 0.11, 0.03, 0.01], // abdominales
    [0, 0.17, 0.045, 0.16, -0.009],                                                       // línea alba
    [0.82, 0.07, 0.22, 0.07, 0.012], [0.52, 0.0, 0.2, 0.03, 0.008],                       // oblicuos + cresta ilíaca
    [0.92, 0.25, 0.07, 0.012, 0.006], [0.95, 0.29, 0.07, 0.012, 0.006], [0.98, 0.33, 0.07, 0.012, 0.005], // serrato
    [2.05, 0.31, 0.45, 0.1, 0.03], [2.75, 0.49, 0.45, 0.06, 0.022], [2.6, 0.12, 0.2, 0.1, 0.01], // dorsales, trapecio, lumbares
    [PI, 0.25, 0.06, 0.32, -0.014], [1.35, 0.47, 0.35, 0.05, 0.03]                        // columna, hombro
  ]).map(function (b) { return [b[0], b[1], b[2], b[3], b[4] * (b[4] < 0 ? 0.9 : 0.7)]; });
  function torsoFn(u, v) {
    var y = 0.6 - v * 0.66, a = (u - 0.5) * TAU, r = torsoP(y), d = bumps(torsoB, a, y);
    return [Math.sin(a) * (r[0] + d), y, Math.cos(a) * (r[1] + d), shade(d)];
  }
  // ---------- bañador ----------
  var slipP = prof([[-0.215, 0.0, 0.0], [-0.2, 0.1, 0.075], [-0.175, 0.16, 0.115], [-0.12, 0.195, 0.14], [-0.05, 0.2, 0.143], [0.0, 0.188, 0.136]]);
  var slipB = mirror([[2.55, -0.09, 0.5, 0.06, 0.03], [0, -0.12, 0.22, 0.045, 0.016], [PI, -0.13, 0.05, 0.05, -0.01]]);
  function slipFn(u, v) {
    var y = 0.0 - v * 0.215, a = (u - 0.5) * TAU, r = slipP(y), d = bumps(slipB, a, y) + 0.006;
    return [Math.sin(a) * (r[0] + d), y, Math.cos(a) * (r[1] + d), 1];
  }
  // ---------- cabeza ----------
  var HR = [0.112, 0.138, 0.124];   // semiejes x, y, z
  var headB = mirror([
    [0, 0.05, 0.55, 0.016, 0.015], [0.36, 0.022, 0.13, 0.02, -0.015],                     // arco ciliar, cuencas
    [0, -0.008, 0.045, 0.038, 0.03], [0, -0.04, 0.07, 0.016, 0.026], [0.11, -0.05, 0.055, 0.012, 0.009], [0, -0.062, 0.04, 0.01, -0.004], // nariz
    [0.6, -0.005, 0.22, 0.028, 0.014], [0.78, -0.065, 0.25, 0.03, -0.006],                // pómulos, mejillas
    [0, -0.077, 0.2, 0.011, 0.006], [0, -0.092, 0.17, 0.009, 0.005], [0, -0.084, 0.21, 0.003, -0.003], // labios
    [0, -0.12, 0.24, 0.02, 0.012], [1.15, -0.09, 0.3, 0.035, 0.012], [1.25, 0.06, 0.3, 0.05, -0.006]  // mentón, mandíbula, sienes
  ]);
  function headPt(a, th, off) {
    var cy = Math.cos(th) * HR[1], k = sm(-0.02, -0.15, cy), ca = Math.cos(a);
    var s = Math.sin(th), fr = Math.max(0, ca), low = cy < 0.03 ? 1 : 0;
    // cara frontal más vertical: la mitad inferior delantera no se cierra como un huevo
    var sx2 = low ? Math.pow(s, 1 - 0.35 * fr * sm(0.03, -0.06, cy)) : s, sz2 = low ? Math.pow(s, 1 - 0.6 * fr * fr * sm(0.03, -0.07, cy)) : s;
    var rx = HR[0] * (1 - 0.2 * k), rz = HR[2] * (ca > 0 ? 1 - 0.02 * k : 1 - 0.42 * k);
    var d = bumps(headB, a, cy) * (ca > -0.2 ? 1 : 0) + (off || 0);
    return [Math.sin(a) * (rx * sx2 + d * s), cy + (off || 0) * Math.cos(th) * 0.6, Math.cos(a) * (rz * sz2 + d * s) + 0.004, shade(d - (off || 0))];
  }
  function headFn(u, v) { return headPt((u - 0.5) * TAU, v * PI, 0); }
  function thOfY(y) { return Math.acos(Math.max(-1, Math.min(1, y / HR[1]))); }
  // gorro: casquete que cubre frente alta, laterales y nuca
  function capFn(u, v) {
    var a = (u - 0.5) * TAU, f = (1 - Math.cos(a)) / 2, thMax = 1.02 + f * 0.95;
    var p = headPt(a, v * thMax, 0.011); p[3] = 1; return p;
  }
  // ---------- extremidades ----------
  // tubo a lo largo de un eje con perfil y músculos: axis 'y-' (piernas) o 'z+' (brazos)
  function limb(len, profile, list, axis, nu, nv) {
    return sculpt(nu || 18, nv || 22, function (u, v) {
      var a = (u - 0.5) * TAU, t = v, r = profile(t)[0], d = bumps(list, a, t);
      var rr = r + d;
      if (axis === 'y') return [Math.sin(a) * rr, -t * len, Math.cos(a) * rr * 0.94, shade(d)];
      return [Math.sin(a) * rr, Math.cos(a) * rr * 0.92, t * len, shade(d)];
    });
  }
  var thighP = prof([[0, 0.096], [0.25, 0.09], [0.75, 0.068], [0.92, 0.058], [1, 0.056]]), shinP = prof([[0, 0.055], [0.22, 0.06], [0.45, 0.054], [0.85, 0.037], [1, 0.035]]);
  function thighB(sx) { var inn = -sx * 0.7; return [[0, 0.45, 0.45, 0.25, 0.008], [inn, 0.8, 0.3, 0.12, 0.007], [PI, 0.5, 0.5, 0.3, 0.006], [0, 0.97, 0.3, 0.05, 0.005]]; }
  function shinB(sx) { var inn = -sx * 0.7; return [[PI + inn * 0.4, 0.25, 0.4, 0.14, 0.012], [PI - inn * 0.4, 0.22, 0.35, 0.12, 0.009]]; }
  function legBumps(sx) {   // sx: lado; el interior del muslo mira hacia -sx
    var inn = -sx * 0.7;
    return [[0, 0.22, 0.45, 0.12, 0.016], [inn, 0.44, 0.3, 0.06, 0.012], [-inn, 0.3, 0.4, 0.12, 0.008], [PI, 0.25, 0.5, 0.15, 0.01],
      [0, 0.535, 0.25, 0.025, 0.008], [PI + inn * 0.4, 0.66, 0.4, 0.07, 0.02], [PI - inn * 0.4, 0.64, 0.35, 0.06, 0.016], [0.25 * -sx, 0.72, 0.18, 0.1, 0.005]];
  }
  var upperP = prof([[0, 0.068], [0.15, 0.066], [0.5, 0.057], [0.85, 0.047], [1, 0.044]]);
  var upperB = [[0, 0.55, 0.5, 0.17, 0.012], [PI, 0.42, 0.55, 0.2, 0.011], [1.4, 0.2, 0.4, 0.12, 0.008], [-1.4, 0.2, 0.4, 0.12, 0.008]];
  var foreP = prof([[0, 0.047], [0.22, 0.053], [0.55, 0.044], [0.9, 0.031], [1, 0.03]]);
  var foreB = [[0.9, 0.22, 0.45, 0.12, 0.01], [-0.6, 0.25, 0.5, 0.15, 0.008]];

  var GC = {};
  function geo(k, f) { if (GC[k]) return GC[k]; var g = f(); if (!g.attributes.color) { var n = g.attributes.position.count, c = new Float32Array(n * 3).fill(1); g.setAttribute('color', new T.BufferAttribute(c, 3)); } return (GC[k] = g); }
  function partsGeo(list) {   // fusiona [geom, matrix] en una sola geometría
    var pos = [], nor = [], col = [], uv = [];
    list.forEach(function (it) {
      var g = it[0].index ? it[0].toNonIndexed() : it[0].clone(); g.applyMatrix4(it[1]);
      pos.push.apply(pos, g.attributes.position.array); nor.push.apply(nor, g.attributes.normal.array);
      var c = g.attributes.color, n = g.attributes.position.count; for (var i = 0; i < n; i++) { var s = c ? c.getX(i) : (it[2] || 1); col.push(s, s, s); }
      var u = g.attributes.uv; for (i = 0; i < n; i++) uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
    });
    var o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); o.setAttribute('color', new T.Float32BufferAttribute(col, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return o;
  }
  var _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _s = new T.Vector3();
  function M(x, y, z, sx, sy, sz, rx, ry, rz) { _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e); return new T.Matrix4().compose(_v.set(x, y, z), _q, _s.set(sx || 1, sy || 1, sz || 1)); }

  function handGeo(sx) {
    return geo('hand' + sx, function () {
      var L = [[new T.SphereGeometry(0.042, 14, 10), M(0, 0, 0.035, 1.05, 0.5, 1.15), 1]];
      for (var f = 0; f < 4; f++) { var fx = (f - 1.5) * 0.019; L.push([new T.CapsuleGeometry(0.0085, 0.05 - Math.abs(f - 1.3) * 0.006, 3, 8), M(fx, -0.004, 0.098, 1, 1, 1, PI / 2 + 0.25, 0, 0), 0.97]); }
      L.push([new T.CapsuleGeometry(0.0105, 0.038, 3, 8), M(sx * 0.04, -0.004, 0.045, 1, 1, 1, PI / 2, sx * 0.55, 0), 0.97]);
      return partsGeo(L);
    });
  }
  function footGeo() {
    return geo('foot', function () {
      return partsGeo([[new T.SphereGeometry(0.05, 14, 10), M(0, -0.025, 0.06, 0.95, 0.6, 2.2), 1], [new T.SphereGeometry(0.044, 10, 8), M(0, -0.02, -0.005, 1, 1, 1), 0.95]]);
    });
  }

  // ---------- texturas ----------
  function cv(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return enc(new T.CanvasTexture(c)); }
  function css(c) { return '#' + ('000000' + c.toString(16)).slice(-6); }
  var faceTex = null;
  function getFaceTex() {
    if (faceTex) return faceTex;
    faceTex = cv(512, 512, function (x, w, h) {
      x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
      function P(a, y) { return [(a / TAU + 0.5) * w, thOfY(y) / PI * h]; }
      // cejas
      [-1, 1].forEach(function (s) {
        x.strokeStyle = 'rgba(55,36,24,.8)'; x.lineCap = 'round'; x.lineWidth = 6;
        var p1 = P(s * 0.15, 0.047), p2 = P(s * 0.36, 0.055), p3 = P(s * 0.55, 0.045);
        x.beginPath(); x.moveTo(p1[0], p1[1]); x.quadraticCurveTo(p2[0], p2[1] - 6, p3[0], p3[1]); x.stroke();
        // sombra de párpado
        var e = P(s * 0.36, 0.022); var gr = x.createRadialGradient(e[0], e[1], 2, e[0], e[1], 26); gr.addColorStop(0, 'rgba(120,70,50,.35)'); gr.addColorStop(1, 'rgba(120,70,50,0)'); x.fillStyle = gr; x.fillRect(e[0] - 30, e[1] - 30, 60, 60);
      });
      // pelo corto en la nuca (asoma bajo el gorro)
      for (var hi = 0; hi < 9000; hi++) { var ha = (Math.random() < 0.5 ? -1 : 1) * (1.75 + Math.random() * 1.4), hy = -0.075 + Math.random() * 0.1; var hp = P(ha, hy); x.fillStyle = 'rgba(' + (40 + Math.random() * 25 | 0) + ',' + (30 + Math.random() * 15 | 0) + ',22,' + (0.45 + Math.random() * 0.4) + ')'; x.fillRect(hp[0], hp[1], 1.5, 3); }
      // labios
      var m = P(0, -0.084); x.fillStyle = 'rgba(160,85,75,.35)'; x.beginPath(); x.ellipse(m[0], m[1], 24, 8, 0, 0, TAU); x.fill();
      x.strokeStyle = 'rgba(90,35,30,.7)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(m[0] - 24, m[1]); x.quadraticCurveTo(m[0], m[1] + 3, m[0] + 24, m[1]); x.stroke();
      // barba incipiente en mandíbula
      for (var i = 0; i < 2600; i++) { var a = (Math.random() - 0.5) * 2.6, y = -0.06 - Math.random() * 0.075; if (Math.abs(a) < 0.25 && y > -0.1) continue; var p = P(a, y); x.fillStyle = 'rgba(70,45,30,' + (0.06 + Math.random() * 0.08) + ')'; x.fillRect(p[0], p[1], 2, 2); }
    });
    return faceTex;
  }
  function capTex(col, alt, num, gk) {
    return cv(512, 256, function (x, w, h) {
      x.fillStyle = css(col); x.fillRect(0, 0, w, h);
      // costuras y franja central
      x.fillStyle = 'rgba(0,0,0,.18)'; [0.25, 0.5, 0.75].forEach(function (s) { x.fillRect(w * s - 1.5, 0, 3, h * 0.7); });
      x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(0, 0, w, h * 0.25);
      x.font = 'bold italic 30px Arial, sans-serif'; x.textAlign = 'center'; x.fillStyle = gk || col > 0xdddddd ? css(alt) : '#ffffff'; x.fillText('H2O', w / 2, h * 0.84);
      x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, h - 10, w, 10);
      // número en la nuca (u=0 / u=1)
      x.font = 'bold 112px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      [0, w].forEach(function (cx) { x.lineWidth = 10; x.strokeStyle = css(alt); x.strokeText(String(num), cx, h * 0.55); x.fillStyle = '#fff'; x.fillText(String(num), cx, h * 0.55); });
    });
  }
  function slipTex(col, num, stripe) {
    return cv(512, 256, function (x, w, h) {
      x.fillStyle = css(col); x.fillRect(0, 0, w, h);
      // panel lateral (lado izquierdo del jugador: u≈0.75)
      [[0.25, -1], [0.75, 1]].forEach(function (q) {   // paneles laterales con ribete blanco
        var c0 = w * q[0]; x.fillStyle = css(stripe); x.beginPath(); x.moveTo(c0 - w * 0.06, 0); x.lineTo(c0 + w * 0.06, 0); x.lineTo(c0 + w * 0.03, h * 0.55); x.lineTo(c0 - w * 0.03, h * 0.55); x.fill();
        x.strokeStyle = '#f4f4f4'; x.lineWidth = 3; var ex = c0 - q[1] * w * 0.06; x.beginPath(); x.moveTo(ex, 0); x.lineTo(c0 - q[1] * w * 0.03, h * 0.55); x.stroke();
      });
      x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(0, 0, w, 6);
    });
  }
  var grillTex = null;
  function getGrill() {
    return grillTex || (grillTex = cv(128, 128, function (x, w, h) { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.55)'; for (var a = 0; a < 6; a++) for (var b = 0; b < 6; b++) { var px = 18 + a * 18.5, py = 18 + b * 18.5; if (Math.hypot(px - 64, py - 64) < 46) { x.beginPath(); x.arc(px, py, 4.5, 0, TAU); x.fill(); } } }));
  }

  var matCache = {};
  function lin(c) { var o = new T.Color(c), l = o.clone(); if (l.convertSRGBToLinear) l.convertSRGBToLinear(); return o.lerp(l, 0.55); }   // tono de piel algo más cálido sin oscurecer las pieles morenas
  function skinMat(skin) {
    var k = 's' + skin; if (matCache[k]) return matCache[k];
    return (matCache[k] = new T.MeshPhysicalMaterial({ color: lin(skin), vertexColors: true, roughness: 0.5, metalness: 0.0, clearcoat: 0.3, clearcoatRoughness: 0.3 }));   // piel mojada
  }
  function faceMat(skin) {
    var k = 'f' + skin; if (matCache[k]) return matCache[k];
    return (matCache[k] = new T.MeshPhysicalMaterial({ color: lin(skin), map: getFaceTex(), vertexColors: true, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.3 }));
  }

  // ---------- montaje ----------
  function makePlayer(opts) {
    var skin = opts.skin, num = opts.num == null ? 7 : opts.num;
    var g = new T.Group(), body = new T.Group(); g.add(body);
    var mSkin = skinMat(skin);
    var torso = new T.Mesh(geo('torso', function () { return sculpt(40, 32, torsoFn); }), mSkin); body.add(torso);
    var neck = new T.Mesh(geo('neck', function () { return limb(0.16, prof([[0, 0.068], [0.5, 0.06], [1, 0.058]]), [[0.9, 0.45, 0.25, 0.3, 0.008], [-0.9, 0.45, 0.25, 0.3, 0.008]], 'y', 16, 6); }), mSkin);
    neck.rotation.x = PI; neck.position.set(0, 0.54, 0.005); body.add(neck);
    var slip = new T.Mesh(geo('slip', function () { return sculpt(36, 12, slipFn); }), new T.MeshPhysicalMaterial({ map: slipTex(opts.suit, num, opts.suitAlt != null ? opts.suitAlt : 0xffffff), roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.25 }));
    body.add(slip);
    // cabeza
    var head = new T.Group(); head.position.set(0, 0.745, 0.012); body.add(head);
    head.add(new T.Mesh(geo('head', function () { return sculpt(36, 28, headFn); }), faceMat(skin)));
    var eyeW = new T.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.25 }), eyeI = new T.MeshStandardMaterial({ color: 0x5a4628, roughness: 0.15 });
    [-1, 1].forEach(function (s) {
      var p = headPt(s * 0.35, thOfY(0.022), -0.002);
      var e = new T.Mesh(geo('eye', function () { return new T.SphereGeometry(0.0155, 12, 10); }), eyeW); e.position.set(p[0], p[1], p[2]); e.scale.set(1.15, 0.62, 0.7); head.add(e);
      var ir = new T.Mesh(geo('iris', function () { return new T.SphereGeometry(0.0082, 10, 8); }), eyeI); ir.position.set(p[0] * 0.98, p[1] - 0.001, p[2] + 0.0095); ir.scale.set(1, 1, 0.45); head.add(ir);
    });
    // gorro
    var cap = opts.cap, alt = opts.capAlt;
    var mCap = new T.MeshPhysicalMaterial({ map: capTex(cap, alt, num, opts.gk), roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.2, side: T.DoubleSide });
    head.add(new T.Mesh(geo('cap', function () { return sculpt(36, 12, capFn); }), mCap));
    var mGuard = new T.MeshStandardMaterial({ color: lin(cap), map: getGrill(), roughness: 0.4 }), mTie = new T.MeshStandardMaterial({ color: lin(cap).multiplyScalar(0.75), roughness: 0.6 });
    [-1, 1].forEach(function (s) {
      var gd = new T.Mesh(geo('guard', function () { var gg = new T.SphereGeometry(0.052, 20, 10, 0, TAU, 0, PI / 2); return gg; }), mGuard);
      gd.position.set(s * 0.104, -0.012, -0.004); gd.rotation.z = -s * PI / 2; gd.scale.set(1, 0.55, 1.12); head.add(gd);
      var rim = new T.Mesh(geo('guardRim', function () { return new T.TorusGeometry(0.052, 0.006, 6, 24); }), mGuard); rim.position.copy(gd.position); rim.rotation.y = PI / 2; rim.scale.set(1.12, 1, 1); head.add(rim);
    });
    // cinta de barbilla y lazo
    var strap = new T.Mesh(geo('strap', function () { return new T.TorusGeometry(0.1, 0.0045, 5, 30, PI); }), mTie);
    strap.rotation.set(-0.55, 0, PI); strap.position.set(0, -0.05, 0.0); head.add(strap);
    var knot = new T.Mesh(geo('knot', function () { return new T.SphereGeometry(0.009, 8, 6); }), mTie); knot.position.set(0, -0.137, 0.05); head.add(knot);
    [-1, 1].forEach(function (s) { var tl = new T.Mesh(geo('tail', function () { return new T.CylinderGeometry(0.003, 0.003, 0.06, 5); }), mTie); tl.position.set(s * 0.008, -0.165, 0.05); tl.rotation.z = s * 0.25; head.add(tl); });

    // brazos (eje +z desde el hombro, igual que el modelo anterior)
    function arm(sx) {
      var sh = new T.Group(); sh.position.set(sx * 0.247, 0.455, -0.005);
      sh.add(new T.Mesh(geo('upper', function () { return limb(0.32, upperP, upperB, 'z', 14, 12); }), mSkin));
      var del = new T.Mesh(geo('delt', function () { return sculpt(14, 10, function (u, v) { var a = u * TAU, th = v * PI; return [Math.sin(th) * Math.sin(a) * 0.085, Math.cos(th) * 0.085, Math.sin(th) * Math.cos(a) * 0.085, 1]; }); }), mSkin);
      del.position.set(-sx * 0.004, 0.008, 0.028); del.scale.set(0.84, 0.84, 1.1); sh.add(del);
      var el = new T.Group(); el.position.set(0, 0, 0.315); sh.add(el);
      el.add(new T.Mesh(geo('fore', function () { return limb(0.27, foreP, foreB, 'z', 14, 12); }), mSkin));
      var jb = new T.Mesh(geo('elbowJ', function () { return new T.SphereGeometry(0.047, 12, 10); }), mSkin); el.add(jb);
      var wj = new T.Mesh(geo('wristJ', function () { return new T.SphereGeometry(0.031, 10, 8); }), mSkin); wj.position.z = 0.262; wj.scale.set(1.15, 0.8, 1); el.add(wj);
      var hand = new T.Mesh(handGeo(sx), mSkin); hand.position.set(0, 0, 0.262); el.add(hand);
      var tip = new T.Object3D(); tip.position.set(0, 0.04, 0.33); el.add(tip);
      body.add(sh); return { sh: sh, el: el, tip: tip };
    }
    var aR = arm(-1), aL = arm(1);
    function leg(sx) {
      var lg = new T.Group(); lg.position.set(sx * 0.098, -0.13, 0);
      lg.add(new T.Mesh(geo('thigh' + sx, function () { return limb(0.47, thighP, thighB(sx), 'y', 14, 14); }), mSkin));
      var kn = new T.Group(); kn.position.set(0, -0.46, 0); lg.add(kn);   // rodilla: permite la patada de batidora (círculos con la parte baja de la pierna)
      kn.add(new T.Mesh(geo('kneeJ', function () { return new T.SphereGeometry(0.058, 12, 10); }), mSkin));
      kn.add(new T.Mesh(geo('shin' + sx, function () { return limb(0.47, shinP, shinB(sx), 'y', 14, 14); }), mSkin));
      var ft = new T.Mesh(footGeo(), mSkin); ft.position.set(0, -0.475, 0.012); kn.add(ft);
      body.add(lg); lg.knee = kn; return lg;
    }
    var legL = leg(-1), legR = leg(1);
    var rim = new T.Mesh(geo('rim', function () { return new T.TorusGeometry(0.34, 0.035, 5, 16); }), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false })); rim.rotation.x = PI / 2; rim.position.y = 0.01; rim.scale.set(1, 0.75, 1); g.add(rim);
    return { g: g, body: body, head: head, armL: aR.sh, armR: aL.sh, elbL: aR.el, elbR: aL.el, handL: aR.tip, handR: aL.tip, legL: legL, legR: legR, kneeL: legL.knee, kneeR: legR.knee, rim: rim };
  }

  // balón amarillo/azul de gajos curvos (diseño genérico)
  function ballTexture() {
    return cv(512, 256, function (x, w, h) {
      var cols = ['#f3cf1e', '#eec81a', '#f3cf1e', '#eec81a', '#f3cf1e', '#eec81a'];   // amarillo de competición con surcos negros
      for (var py = 0; py < h; py++) for (var px = 0; px < w; px += 2) {
        var lon = px / w * TAU, lat = (py / h - 0.5) * PI;
        var k = Math.floor(((lat / PI + 0.5) * 6 + Math.sin(lon * 2) * 0.9 + 6)) % 6;
        x.fillStyle = cols[k]; x.fillRect(px, py, 2, 1);
      }
      for (var gi = 0; gi < 5000; gi++) { x.fillStyle = 'rgba(120,90,0,' + Math.random() * 0.12 + ')'; x.fillRect(Math.random() * w, Math.random() * h, 1, 1); }
      x.strokeStyle = 'rgba(15,15,15,.9)'; x.lineWidth = 3;
      for (var mr = 0; mr < 4; mr++) { var mx = (mr + 0.25) * w / 4; x.beginPath(); x.moveTo(mx, h * 0.18); x.quadraticCurveTo(mx + w * 0.05, h * 0.5, mx, h * 0.82); x.stroke(); }
      for (var b = 1; b < 6; b++) { x.beginPath(); for (px = 0; px <= w; px += 4) { var lon2 = px / w * TAU; var yy = ((b - Math.sin(lon2 * 2) * 0.9) / 6) * h; if (px === 0) x.moveTo(px, yy); else x.lineTo(px, yy); } x.stroke(); }
    });
  }
  return { makePlayer: makePlayer, ballTexture: ballTexture };
})();
