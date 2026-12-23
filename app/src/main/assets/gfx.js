// Gráficos 3D: entorno (piscina, agua con shader, pabellón, marcadores), jugadores low-poly detallados y partículas.
var GFX = (function () {
  'use strict';
  var T = THREE, HL = 15, HW = 10;
  function enc(t) { if (T.sRGBEncoding) t.encoding = T.sRGBEncoding; return t; }
  function cvTex(w, h, draw, rx, ry) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); var t = enc(new T.CanvasTexture(c)); t.anisotropy = 4; if (rx) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry || rx); } return t; }
  var matCache = {};
  function mat(c, o) { var k = c + (o ? JSON.stringify(o) : ''); if (!matCache[k]) { var p = { color: c, roughness: 0.62, metalness: 0.0, flatShading: false }; if (o) for (var q in o) p[q] = o[q]; matCache[k] = new T.MeshStandardMaterial(p); } return matCache[k]; }
  function basic(c, o) { var p = { color: c }; if (o) for (var q in o) p[q] = o[q]; return new T.MeshBasicMaterial(p); }
  function box(parent, w, h, d, x, y, z, m) { var b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); parent.add(b); return b; }

  // ---------- utilidades de geometría: fusiona piezas con un mismo material en una sola malla ----------
  var _m4 = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3();
  function part(geo, x, y, z, sx, sy, sz, rx, ry, rz) { _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx || 1, sy || 1, sz || 1); return { g: geo, m: new T.Matrix4().compose(_p, _q, _s) }; }
  function merged(parts, material) {
    var pos = [], nor = [], n = 0, i;
    parts.forEach(function (pt) { var g = pt.g.index ? pt.g.toNonIndexed() : pt.g.clone(); g.applyMatrix4(pt.m); pos.push(g.attributes.position.array); nor.push(g.attributes.normal.array); n += g.attributes.position.array.length; g.dispose(); });
    var P = new Float32Array(n), N = new Float32Array(n), o = 0; for (i = 0; i < pos.length; i++) { P.set(pos[i], o); N.set(nor[i], o); o += pos[i].length; }
    var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(N, 3));
    return new T.Mesh(geo, material);
  }
  var G = {}; function geo(k, f) { if (!G[k]) G[k] = f(); return G[k]; }
  var cyl = function (rt, rb, h, s) { return geo('c' + [rt, rb, h, s], function () { return new T.CylinderGeometry(rt, rb, h, Math.max(s || 8, 16), 1); }); };
  var sph = function (r, ws, hs) { return geo('s' + [r, ws, hs], function () { return new T.SphereGeometry(r, Math.max(ws || 8, 18), Math.max(hs || 6, 12)); }); };
  var ico = function (r, d) { return geo('i' + [r, d], function () { return new T.IcosahedronGeometry(r, Math.max(d || 1, 2)); }); };
  var bx = function (w, h, d) { return geo('b' + [w, h, d], function () { return new T.BoxGeometry(w, h, d); }); };

  // ---------- jugador low-poly detallado ----------
  // Devuelve la jerarquía que usa game.js: g > body > {armL, armR (hombro) > elbow, legL, legR, head}
  // superficies suaves (sin facetas) para el cuerpo
  function smat(c, o) { var q = { flatShading: false, roughness: 0.55 }; if (o) for (var k in o) q[k] = o[k]; return mat(c, q); }
  var lathe = function (key, pts, seg) { return geo('l' + key, function () { return new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), seg || 24); }); };
  var cylS = function (rt, rb, h, s) { return geo('cs' + [rt, rb, h, s], function () { return new T.CylinderGeometry(rt, rb, h, s || 14, 1, true); }); };
  var sphS = function (r) { return geo('ss' + r, function () { return new T.SphereGeometry(r, 18, 14); }); };
  function makePlayer(opts) {
    var skin = opts.skin, suit = opts.suit, cap = opts.cap, capAlt = opts.capAlt, isGk = opts.gk;
    var g = new T.Group(), body = new T.Group(); g.add(body);
    var mSkin = smat(skin), mSuit = smat(suit, { roughness: 0.4 }), mCap = smat(cap, { roughness: 0.45 }), mCapAlt = smat(capAlt, { roughness: 0.45 }), mDark = smat(0x1b1b1f, { roughness: 0.9 }), mWhite = smat(0xffffff, { roughness: 0.4 });
    // torso torneado: cintura estrecha, dorsales en V, hombros redondeados
    body.add(merged([
      part(lathe('torso', [[0.0, -0.06], [0.205, -0.05], [0.215, 0.05], [0.235, 0.16], [0.275, 0.29], [0.3, 0.39], [0.29, 0.47], [0.23, 0.53], [0.14, 0.575], [0.08, 0.6], [0.0, 0.605]]), 0, 0, 0, 1, 1, 0.7),
      part(sphS(0.125), -0.305, 0.445, 0, 1, 0.92, 0.9),                // deltoides
      part(sphS(0.125), 0.305, 0.445, 0, 1, 0.92, 0.9),
      part(sphS(0.13), -0.1, 0.37, 0.1, 1.15, 0.7, 0.62),               // pectorales
      part(sphS(0.13), 0.1, 0.37, 0.1, 1.15, 0.7, 0.62),
      part(sphS(0.12), -0.14, 0.42, -0.08, 1.2, 0.6, 0.55),             // trapecio / espalda
      part(sphS(0.12), 0.14, 0.42, -0.08, 1.2, 0.6, 0.55),
      part(cylS(0.07, 0.085, 0.14, 14), 0, 0.6, 0.01)                   // cuello
    ], mSkin));
    // bañador (slip) torneado
    body.add(merged([part(lathe('slip', [[0.0, 0.03], [0.207, 0.03], [0.222, -0.04], [0.245, -0.14], [0.235, -0.22], [0.17, -0.27], [0.0, -0.28]]), 0, 0, 0, 1, 1, 0.74)], mSuit));
    // cabeza: óvalo con mandíbula, nariz y orejas
    var head = new T.Group(); head.position.set(0, 0.72, 0.02); body.add(head);
    head.add(merged([
      part(sphS(0.15), 0, 0, 0, 0.95, 1.1, 1.02),
      part(sphS(0.1), 0, -0.07, 0.045, 1.05, 0.9, 1.0),                 // mandíbula
      part(geo('nose', function () { return new T.ConeGeometry(0.028, 0.07, 10); }), 0, -0.005, 0.158, 1, 1, 0.8, -1.35, 0, 0),
      part(sphS(0.032), -0.148, -0.01, 0, 0.5, 1.4, 1), part(sphS(0.032), 0.148, -0.01, 0, 0.5, 1.4, 1)
    ], mSkin));
    head.add(merged([part(sphS(0.026), -0.052, 0.025, 0.13, 1.1, 0.8, 0.45), part(sphS(0.026), 0.052, 0.025, 0.13, 1.1, 0.8, 0.45)], mWhite));
    head.add(merged([part(sphS(0.013), -0.052, 0.025, 0.142), part(sphS(0.013), 0.052, 0.025, 0.142),
      part(geo('brow', function () { return new T.CapsuleGeometry(0.008, 0.05, 2, 6); }), -0.055, 0.062, 0.137, 1, 1, 1, 0, 0, Math.PI / 2 + 0.15),
      part(geo('brow', function () { return new T.CapsuleGeometry(0.008, 0.05, 2, 6); }), 0.055, 0.062, 0.137, 1, 1, 1, 0, 0, Math.PI / 2 - 0.15),
      part(geo('mouth', function () { return new T.CapsuleGeometry(0.007, 0.04, 2, 6); }), 0, -0.075, 0.138, 1, 1, 1, 0, 0, Math.PI / 2)], mDark));
    // gorro de waterpolo: casquete, orejeras redondas, franja y cinta de barbilla
    head.add(merged([part(geo('cap2', function () { return new T.SphereGeometry(0.163, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.6); }), 0, 0.012, -0.008, 0.98, 1.08, 1.06)], mCap));
    head.add(merged([
      part(geo('ear2', function () { return new T.CylinderGeometry(0.056, 0.056, 0.03, 20); }), -0.152, -0.02, -0.005, 1, 1, 1, 0, 0, Math.PI / 2),
      part(geo('ear2', function () { return new T.CylinderGeometry(0.056, 0.056, 0.03, 20); }), 0.152, -0.02, -0.005, 1, 1, 1, 0, 0, Math.PI / 2),
      part(geo('band2', function () { return new T.TorusGeometry(0.162, 0.01, 6, 28); }), 0, 0.012, -0.008, 0.98, 1.06, 1, Math.PI / 2 - 0.25, 0, 0)
    ], mCapAlt));
    head.add(merged([part(geo('strap', function () { return new T.TorusGeometry(0.15, 0.006, 4, 24, Math.PI); }), 0, -0.03, 0.005, 1, 1.05, 0.9, 0, Math.PI / 2, Math.PI)], mCapAlt));
    // brazos: bíceps y antebrazo afinados, mano con pulgar
    function arm(sx) {
      var sh = new T.Group(); sh.position.set(sx * 0.33, 0.45, 0);
      sh.add(merged([
        part(sphS(0.07), 0, 0, 0.02),
        part(cylS(0.068, 0.05, 0.3, 14), 0, 0, 0.16, 1, 1, 1, Math.PI / 2, 0, 0),
        part(sphS(0.06), 0, 0.012, 0.13, 1, 1, 1.5)                     // bíceps
      ], mSkin));
      var el = new T.Group(); el.position.set(0, 0, 0.31); sh.add(el);
      el.add(merged([
        part(sphS(0.052), 0, 0, 0),
        part(cylS(0.052, 0.036, 0.27, 14), 0, 0, 0.135, 1, 1, 1, Math.PI / 2, 0, 0),
        part(sphS(0.05), 0, 0, 0.3, 0.75, 0.55, 1.25),                   // mano
        part(geo('thumb', function () { return new T.CapsuleGeometry(0.014, 0.04, 3, 8); }), sx * 0.035, 0.005, 0.29, 1, 1, 1, Math.PI / 2, 0, sx * 0.5)
      ], mSkin));
      var tip = new T.Object3D(); tip.position.set(0, 0.04, 0.33); el.add(tip);   // palma de la mano (para colocar el balón)
      body.add(sh); return { sh: sh, el: el, tip: tip };
    }
    var aR = arm(-1), aL = arm(1);                                      // armL (x-) es el brazo derecho del jugador
    function leg(sx) {
      var lg = new T.Group(); lg.position.set(sx * 0.11, -0.2, 0);
      lg.add(merged([
        part(cylS(0.085, 0.058, 0.46, 14), 0, -0.22, 0), part(sphS(0.058), 0, -0.45, 0.005),
        part(cylS(0.056, 0.04, 0.42, 14), 0, -0.65, 0.01), part(sphS(0.06), 0, -0.56, -0.02, 0.85, 1.6, 0.9),   // gemelo
        part(sphS(0.05), 0, -0.88, 0.07, 0.8, 0.5, 2.0)                  // pie
      ], mSkin));
      body.add(lg); return lg;
    }
    var legL = leg(-1), legR = leg(1);
    // contacto con el agua: anillo de espuma + sombra bajo la superficie
    var rim = new T.Mesh(geo('rim', function () { return new T.TorusGeometry(0.34, 0.035, 5, 16); }), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.01; rim.scale.set(1, 0.75, 1); g.add(rim);
    var blob = new T.Mesh(geo('blob', function () { return new T.CircleGeometry(0.55, 14); }), new T.MeshBasicMaterial({ color: 0x021a30, transparent: true, opacity: 0.28, depthWrite: false })); blob.rotation.x = -Math.PI / 2; blob.position.y = -0.55; g.add(blob);
    return { g: g, body: body, head: head, armL: aR.sh, armR: aL.sh, elbL: aR.el, elbR: aL.el, handL: aR.tip, handR: aL.tip, legL: legL, legR: legR, rim: rim };
  }

  // ---------- entorno ----------
  function buildEnv(scene0) {
    var scene = scene0, env = { time: 0 };
    var GR = env.groups = {}; ['hall', 'pool', 'sky', 'out', 'beach', 'night', 'clouds'].forEach(function (k) { GR[k] = new T.Group(); scene0.add(GR[k]); });
    var hemi = new T.HemisphereLight(0xd6ecff, 0x1f3a58, 1.05); scene0.add(hemi);
    var sun = new T.DirectionalLight(0xfff1dc, 1.9); sun.position.set(9, 30, 14); scene0.add(sun);
    var fill = new T.DirectionalLight(0x6fb0ff, 0.55); fill.position.set(-14, 12, -12); scene0.add(fill); env.sun = sun; env.hemi = hemi; env.fill = fill; scene0.add(sun.target);

    scene = GR.hall;
    // pabellón realista: zócalo de hormigón, paneles, ventanales que dejan entrar luz de día, cubierta metálica con cerchas y focos
    var HWL = 2048, HHL = 512;
    function hallDraw(x, w, h, emis) {
      // franjas (de abajo a arriba en la pared de 16 m): 0-3 m zócalo, 3-5.5 m panel, 5.5-12.5 m ventanal, 12.5-16 m remate
      function Y(m) { return h - m / 16 * h; }
      if (emis) { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); }
      else {
        var g0 = x.createLinearGradient(0, Y(3), 0, Y(0)); g0.addColorStop(0, '#9aa3ad'); g0.addColorStop(1, '#7d868f'); x.fillStyle = g0; x.fillRect(0, Y(3), w, Y(0) - Y(3));
        for (var i = 0; i < 400; i++) { x.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.05) + ')'; x.fillRect(Math.random() * w, Y(3) + Math.random() * (Y(0) - Y(3)), 3 + Math.random() * 8, 2); }
        x.fillStyle = '#1d4f86'; x.fillRect(0, Y(5.5), w, Y(3) - Y(5.5)); x.fillStyle = 'rgba(255,255,255,.07)'; for (var j = 0; j < 32; j++) x.fillRect(j * 64, Y(5.5), 2, Y(3) - Y(5.5));
        x.fillStyle = '#e8edf2'; x.fillRect(0, Y(5.6), w, 6);
        x.fillStyle = '#5e6670'; x.fillRect(0, Y(16), w, Y(12.5) - Y(16));
      }
      // ventanales: cristal cielo + montantes
      for (var k = 0; k < 10; k++) {
        var gx = k * w / 10 + 10, gw = w / 10 - 20;
        if (emis) { var ge = x.createLinearGradient(0, Y(12.5), 0, Y(5.5)); ge.addColorStop(0, '#d8ecff'); ge.addColorStop(1, '#8fb7da'); x.fillStyle = ge; x.fillRect(gx, Y(12.5), gw, Y(5.5) - Y(12.5)); }
        else { x.fillStyle = '#9cc4e6'; x.fillRect(gx, Y(12.5), gw, Y(5.5) - Y(12.5)); }
        x.fillStyle = emis ? '#000' : '#39414b';
        for (var mm = 0; mm <= 4; mm++) x.fillRect(gx + mm * gw / 4 - 3, Y(12.5), 6, Y(5.5) - Y(12.5));
        x.fillRect(gx, Y(9) - 3, gw, 6); x.fillRect(gx - 10, Y(12.5), 10, Y(5.5) - Y(12.5)); x.fillRect(gx + gw, Y(12.5), 10, Y(5.5) - Y(12.5));
      }
    }
    var wallTex = cvTex(HWL, HHL, function (x, w, h) { hallDraw(x, w, h, false); });
    var wallEm = cvTex(HWL, HHL, function (x, w, h) { hallDraw(x, w, h, true); });
    var hallMat = new T.MeshStandardMaterial({ map: wallTex, emissiveMap: wallEm, emissive: 0xffffff, emissiveIntensity: 1.25, roughness: 0.85, side: T.BackSide });
    var ceilM = new T.MeshStandardMaterial({ color: 0x3a434e, roughness: 0.9, side: T.BackSide });
    var hallFloor = new T.MeshStandardMaterial({ color: 0x6b7580, roughness: 0.6, side: T.BackSide });
    var hall = new T.Mesh(new T.BoxGeometry(70, 16, 56), [hallMat, hallMat, ceilM, hallFloor, hallMat, hallMat]); hall.position.set(0, 7, 0); scene.add(hall);
    var roof = env.roof = new T.Group(); GR.hall.add(roof);
    var steel = new T.MeshStandardMaterial({ color: 0x8d98a6, roughness: 0.45, metalness: 0.7 }), trussP = [];
    for (var tr = -3; tr <= 3; tr++) {   // cerchas transversales (cordones + diagonales)
      var tz0 = tr * 8;
      trussP.push(part(bx(0.25, 0.25, 0.25), 0, 0, 0, 0.01, 0.01, 0.01));
      trussP.push(part(bx(68, 0.18, 0.22), 0, 14.6, tz0)); trussP.push(part(bx(68, 0.18, 0.22), 0, 13.3, tz0));
      for (var dx = -33; dx < 33; dx += 2) trussP.push(part(bx(0.08, 1.75, 0.08), dx + 1, 13.95, tz0, 1, 1, 1, 0, 0, (Math.floor(dx / 2) % 2 ? 1 : -1) * 0.75));
    }
    for (var lg = -4; lg <= 4; lg++) trussP.push(part(bx(0.16, 0.16, 54), lg * 8, 14.75, 0));
    roof.add(merged(trussP, steel));
    // focos: paneles muy brillantes + halo
    var lampM = new T.MeshBasicMaterial({ color: 0xffffff }); lampM.color.setRGB(3.2, 3.1, 2.8);
    var glowHall = cvTex(64, 64, function (x, w, h) { var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,250,235,.9)'); g.addColorStop(0.3, 'rgba(255,245,220,.25)'); g.addColorStop(1, 'rgba(255,240,210,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    var lampP = [];
    for (var li = -3; li <= 3; li++) for (var lz = -2; lz <= 2; lz++) {
      lampP.push(part(bx(1.3, 0.12, 0.8), li * 8, 13.15, lz * 7));
      var hg = new T.Sprite(new T.SpriteMaterial({ map: glowHall, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.55 })); hg.scale.set(5, 5, 1); hg.position.set(li * 8, 13.0, lz * 7); roof.add(hg);
    }
    roof.add(merged(lampP, lampM));
    scene = GR.pool;
    // cubierta de la piscina: andén con baldosas, borde blanco y paredes interiores turquesa
    var tile = cvTex(512, 512, function (x, w, h) { x.fillStyle = '#8e9499'; x.fillRect(0, 0, w, h); for (var a = 0; a < 8; a++) for (var b = 0; b < 8; b++) { var l = 196 + Math.floor(Math.random() * 14); x.fillStyle = 'rgb(' + l + ',' + (l - 4) + ',' + (l - 12) + ')'; x.fillRect(a * 64 + 2, b * 64 + 2, 60, 60); for (var s = 0; s < 30; s++) { x.fillStyle = 'rgba(120,110,95,' + Math.random() * 0.12 + ')'; x.fillRect(a * 64 + 2 + Math.random() * 58, b * 64 + 2 + Math.random() * 58, 2, 2); } } }, 1, 1);
    function deckMat(rx, rz) { var t = tile.clone(); t.needsUpdate = true; t.repeat.set(rx, rz); t.wrapS = t.wrapT = T.RepeatWrapping; return new T.MeshStandardMaterial({ map: t, roughness: 0.32, metalness: 0.0 }); }
    box(scene, HL * 2 + 10, 0.3, 4.5, 0, 0.15, HW + 2.75, deckMat(10, 1)); box(scene, HL * 2 + 10, 0.3, 4.5, 0, 0.15, -HW - 2.75, deckMat(10, 1));
    box(scene, 4.5, 0.3, HW * 2, HL + 2.75, 0.15, 0, deckMat(1, 5)); box(scene, 4.5, 0.3, HW * 2, -HL - 2.75, 0.15, 0, deckMat(1, 5));
    var rimM = mat(0xffffff, { roughness: 0.4 }), rimB = mat(0x2a8bf0, { roughness: 0.4 });
    box(scene, HL * 2 + 1.6, 0.14, 0.45, 0, 0.36, HW + 0.5, rimM); box(scene, HL * 2 + 1.6, 0.14, 0.45, 0, 0.36, -HW - 0.5, rimM);
    box(scene, 0.45, 0.14, HW * 2, HL + 0.5, 0.36, 0, rimM); box(scene, 0.45, 0.14, HW * 2, -HL - 0.5, 0.36, 0, rimM);
    box(scene, HL * 2 + 1.6, 0.05, 0.12, 0, 0.44, HW + 0.5, rimB); box(scene, HL * 2 + 1.6, 0.05, 0.12, 0, 0.44, -HW - 0.5, rimB);
    var wtile = cvTex(128, 128, function (x, w, h) { x.fillStyle = '#58c6e8'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 3; x.strokeRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.moveTo(64, 0); x.lineTo(64, 128); x.moveTo(0, 64); x.lineTo(128, 64); x.stroke(); });
    function wall(len, rot, x, z) { var t = wtile.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(len, 2); var m = new T.Mesh(new T.PlaneGeometry(len, 2), new T.MeshBasicMaterial({ map: t })); m.rotation.y = rot; m.position.set(x, -1, z); scene.add(m); }
    wall(HL * 2, 0, 0, -HW); wall(HL * 2, Math.PI, 0, HW); wall(HW * 2, Math.PI / 2, -HL, 0); wall(HW * 2, -Math.PI / 2, HL, 0);

    scene = scene0;
    // suelo de la piscina (baldosas + cáusticas) y agua (olas, caras facetadas, fresnel, espuma, líneas de campo, estelas)
    var NP = 28;
    var uni = { uTime: { value: 0 }, uPl: { value: [] }, uNight: { value: 0 }, uMode: { value: 0 }, uKind: { value: 0 }, uShallow: { value: new T.Vector3(0.015, 0.33, 0.62) }, uDeep: { value: new T.Vector3(0, 0.10, 0.36) },
      uTop: { value: new T.Color(0x2f86e0) }, uHor: { value: new T.Color(0xbfe3ff) }, uSunD: { value: new T.Vector3(-0.45, 0.42, -0.78).normalize() }, uShOff: { value: new T.Vector2(-0.35, -0.5) } };
    env.uni = uni;
    for (var q = 0; q < NP; q++) uni.uPl.value.push(new T.Vector4(0, 0, 0, 0));
    var common = 'varying vec3 vW; uniform float uTime; uniform float uNight; uniform float uMode; uniform float uKind; uniform vec3 uShallow; uniform vec3 uDeep; uniform vec4 uPl[28]; uniform vec2 uShOff; float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}' +
      'float caus(vec2 p){vec2 q=p;float c=0.;for(int i=0;i<3;i++){q+=vec2(sin(q.y*1.6+uTime*0.7),cos(q.x*1.4+uTime*0.6))*0.45;c+=abs(sin(q.x*1.9))*abs(sin(q.y*1.7));} return pow(clamp(1.-c/2.2,0.,1.),4.);}' +
      'float pshadow(vec2 p){ float s=0.; for(int i=0;i<28;i++){ vec4 pl=uPl[i]; if(pl.w>0.5){ vec2 d=p-pl.xy-uShOff; s+=exp(-dot(d,d)*2.6); } } return clamp(s,0.,1.); }';
    // fondo: gresite azul de 25 cm, calles negras, cáusticas animadas y sombras de los jugadores
    var floorMat = new T.ShaderMaterial({ uniforms: uni, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: common + 'void main(){ vec2 p=vW.xz; vec2 tp=p*4.; vec2 g=abs(fract(tp)-0.5); float grout=smoothstep(0.43,0.5,max(g.x,g.y));' +
        ' vec3 col=vec3(0.03,0.33,0.52)*(0.86+0.22*hs(floor(tp))); col=mix(col,vec3(0.45,0.62,0.72),grout*0.4);' +
        ' float lz=abs(mod(p.y+1.25,2.5)-1.25); float lane=(1.-smoothstep(0.13,0.17,lz))*step(abs(p.x),12.5); float tee=(1.-smoothstep(0.13,0.17,abs(abs(p.x)-12.5)))*step(lz,0.55);' +
        ' col=mix(col,vec3(0.02,0.05,0.14),max(lane,tee)*0.9*(1.-uMode));' +
        ' col=mix(col,vec3(0.66,0.58,0.40)*(0.72+0.28*nz(p*2.5)),uMode*(1.-0.5*grout));' +
        ' col*=1.-0.45*pshadow(p); col+=vec3(0.45,0.75,0.85)*(caus(p*0.75)*0.55+caus(p*1.4+3.1)*0.25)*(1.-0.6*uNight);' +
        ' col*=1.-0.42*uNight; float e=min(15.-abs(p.x),10.-abs(p.y)); col*=0.6+0.4*smoothstep(0.,3.,e); gl_FragColor=vec4(col,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' });
    var floorM = new T.Mesh(new T.PlaneGeometry(HL * 2, HW * 2), floorMat); floorM.rotation.x = -Math.PI / 2; floorM.position.y = -2; scene.add(floorM);
    // agua: olas suaves por normales analíticas, reflejo del techo/cielo con Fresnel, transparencia hacia el fondo, ondas alrededor de cada jugador
    var waterMat = new T.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: 'varying vec3 vW; uniform float uTime; void main(){ vec3 p=position; p.y += sin(p.x*0.7+uTime*1.2)*0.03+sin(p.z*0.9+uTime*0.9)*0.025+sin((p.x+p.z)*1.7+uTime*1.8)*0.01; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: common + 'uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSunD; float ln(float v,float w){return 1.-smoothstep(w,w+0.04,abs(v));}' +
        'vec2 wv(vec2 p,vec2 d,float k,float a,float s){ return d*k*a*cos(dot(d,p)*k+uTime*s); }' +
        'vec2 wgrad(vec2 p){ vec2 g=wv(p,vec2(0.8,0.6),1.1,0.03,1.3)+wv(p,vec2(-0.5,0.866),2.3,0.014,1.9)+wv(p,vec2(0.3,-0.954),4.1,0.007,2.6)+wv(p,vec2(-0.958,-0.287),7.3,0.0035,3.4)+wv(p,vec2(0.832,-0.555),12.7,0.0018,4.4);' +
        ' vec2 q=p*3.+uTime*vec2(0.4,0.3); float n0=nz(q); g+=vec2(nz(q+vec2(0.06,0.))-n0,nz(q+vec2(0.,0.06))-n0)/0.06*0.012; return g; }' +
        'vec3 envR(vec3 R,vec3 P){ if(uKind<0.5){ vec3 col=vec3(0.06,0.07,0.085); if(R.y>0.01){ float t=(13.15-P.y)/R.y; float tz=(sign(R.z)*28.-P.z)/(abs(R.z)<1e-3?1e-3:R.z); float tx=(sign(R.x)*35.-P.x)/(abs(R.x)<1e-3?1e-3:R.x); float tw=min(tz,tx);' +
        '  if(tw<t){ vec3 W=P+R*tw; float y=W.y; float u=(tz<tx?W.x:W.z); float mull=smoothstep(0.05,0.2,abs(fract(u/1.75)-0.5)*2.); col= (y>5.5&&y<12.5)? mix(vec3(0.25,0.3,0.36),vec3(0.95,1.1,1.25),mull*step(0.15,abs(y-9.)) ) : (y<5.5? (y<3.?vec3(0.32,0.34,0.36):vec3(0.06,0.18,0.36)) : vec3(0.2,0.22,0.25)); }' +
        '  else { vec3 H=P+R*t; vec2 c=vec2(mod(H.x+4.,8.)-4.,mod(H.z+3.5,7.)-3.5); float inside=step(abs(H.x),25.)*step(abs(H.z),15.); float lamp=smoothstep(0.75,0.55,abs(c.x))*smoothstep(0.5,0.3,abs(c.y))*inside; col=mix(vec3(0.09,0.1,0.12),vec3(7.,6.8,6.),lamp)+vec3(1.,.97,.9)*exp(-dot(c,c)*1.2)*0.35*inside; float beam=step(abs(mod(H.z+4.,8.)-4.),0.15); col=mix(col,vec3(0.35,0.38,0.42),beam*(1.-lamp)); } } return col; }' +
        ' float h=max(R.y,0.); vec3 col=mix(uHor*0.62,uTop*0.85,pow(h,0.45)); float s=max(dot(R,uSunD),0.); col+=vec3(1.,.95,.85)*(pow(s,900.)*40.+pow(s,50.)*0.22)*(1.-uNight); col+=vec3(1.)*smoothstep(0.55,0.8,nz(R.xz/(R.y+0.25)*2.+uTime*0.02))*0.12*(1.-uNight)*step(0.5,uKind)*step(uKind,2.5); return col; }' +
        'void main(){ float cd=length(cameraPosition-vW); vec2 g=wgrad(vW.xz)*mix(1.,0.3,smoothstep(8.,30.,cd)); float foam=0., sh=0.;' +
        ' for(int i=0;i<28;i++){ vec4 pl=uPl[i]; if(pl.w>0.5){ vec2 dv=vW.xz-pl.xy; float d=length(dv)+1e-3; float am=(0.35+pl.z*0.3)*exp(-d*1.3); g+=dv/d*am*0.05*cos(d*11.-uTime*7.)*3.; float ring=smoothstep(0.12,0.,abs(d-(0.5+pl.z*0.1)))*0.16; foam+=(ring+exp(-d*d*4.)*0.25)*(0.35+nz(vW.xz*6.+uTime*1.3)*0.9)*(0.5+pl.z*0.3); vec2 sd=dv-uShOff; sh+=exp(-dot(sd,sd)*2.2); } }' +
        ' vec3 n=normalize(vec3(-g.x,1.,-g.y)); vec3 V=normalize(cameraPosition-vW); float ndv=max(dot(n,V),0.); float F=0.02+0.98*pow(1.-ndv,5.); F=clamp(F,0.,1.);' +
        ' vec3 refl=envR(reflect(-V,n),vW); float e=min(15.-abs(vW.x),10.-abs(vW.z));' +
        ' vec3 body=mix(uShallow,uDeep,smoothstep(0.,7.,e))*0.62*(1.-0.35*clamp(sh,0.,1.)); body+=vec3(0.05,0.18,0.22)*caus(vW.xz*0.5+0.3)*0.25;' +
        ' vec3 col=mix(body,refl,F);' +
        ' for(int k=0;k<4;k++){ float kx=float(k); vec3 tp=vec3(mod(kx,2.)<0.5?-25.:25.,19.,kx<1.5?-17.:17.); vec3 Hk=normalize(V+normalize(tp-vW)); col+=vec3(1.,.94,.78)*pow(max(dot(n,Hk),0.),220.)*1.4*uNight; }' +
        ' col*=1.-0.4*uNight;' +
        ' float m=ln(vW.x,0.04); float r2=ln(abs(vW.x)-13.,0.04); float y5=ln(abs(vW.x)-10.,0.04); float gl=ln(abs(vW.x)-14.95,0.04);' +
        ' col=mix(col,vec3(0.95),m*0.6); col=mix(col,vec3(0.95,0.2,0.2),r2*0.7); col=mix(col,vec3(1.,0.85,0.2),y5*0.7); col=mix(col,vec3(0.95),gl*0.6);' +
        ' foam+=smoothstep(0.35,0.,e+nz(vW.xz*3.+uTime*0.6)*0.3)*0.6; col=mix(col,vec3(0.92,0.97,1.),clamp(foam,0.,0.8));' +
        ' gl_FragColor=vec4(col,clamp(0.72+F*0.5+foam*0.4+m*0.3,0.,1.));\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' });
    var wg = new T.PlaneGeometry(HL * 2, HW * 2, 60, 40); wg.rotateX(-Math.PI / 2);
    var water = new T.Mesh(wg, waterMat); water.renderOrder = 2; scene.add(water); env.water = water;

    // porterías con redes
    var netTex = cvTex(128, 64, function (x, w, h) { x.clearRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.92)'; x.lineWidth = 1.5; for (var i = 0; i <= w; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (var j = 0; j <= h; j += 8) { x.beginPath(); x.moveTo(0, j); x.lineTo(w, j); x.stroke(); } });
    var netM = new T.MeshBasicMaterial({ map: netTex, transparent: true, side: T.DoubleSide, depthWrite: false });
    [-1, 1].forEach(function (sd) {
      var gx = sd * (HL - 0.05), g = new T.Group(); g.position.set(gx, 0, 0); scene.add(g);
      var white = mat(0xffffff, { roughness: 0.35 }), red = mat(0xe62020, { roughness: 0.35 });
      [-1.5, 1.5].forEach(function (z) { for (var k = 0; k < 4; k++) { var c = new T.Mesh(cyl(0.065, 0.065, 0.24, 8), k % 2 ? white : red); c.position.set(0, 0.12 + k * 0.24 - 0.06, z); g.add(c); } });
      for (var s2 = 0; s2 < 9; s2++) { var cb = new T.Mesh(cyl(0.065, 0.065, 0.36, 8), s2 % 2 ? white : red); cb.rotation.x = Math.PI / 2; cb.position.set(0, 0.9, -1.5 + 0.18 + s2 * 0.3 - 0.02); g.add(cb); }
      var back = new T.Mesh(new T.PlaneGeometry(3, 0.95), netM); back.rotation.y = Math.PI / 2; back.position.set(sd * 0.7, 0.4, 0); g.add(back);
      [-1.5, 1.5].forEach(function (z) { var side = new T.Mesh(new T.PlaneGeometry(0.7, 0.95), netM); side.position.set(sd * 0.35, 0.4, z); g.add(side); });
      var top = new T.Mesh(new T.PlaneGeometry(0.7, 3), netM); top.rotation.x = Math.PI / 2; top.rotation.z = Math.PI / 2; top.position.set(sd * 0.35, 0.88, 0); g.add(top);
      var gp = new T.Mesh(new T.BoxGeometry(0.5, 0.12, 3.4), mat(0xffd23f, { roughness: 0.5 })); gp.position.set(sd * 0.28, -0.05, 0); g.add(gp);
    });

    scene = GR.pool;
    // banderines y boyas de las líneas de 2 m (rojo), 5 m (amarillo) y centro
    [[13, 0xe62020], [-13, 0xe62020], [10, 0xffd23f], [-10, 0xffd23f], [0, 0xffffff]].forEach(function (f) { [-1, 1].forEach(function (sd) {
      var pole = new T.Mesh(cyl(0.035, 0.035, 0.9, 6), mat(0xdddddd)); pole.position.set(f[0], 0.75, sd * (HW + 0.7)); scene.add(pole);
      var fl = new T.Mesh(new T.BufferGeometry(), mat(f[1], { side: T.DoubleSide })); var fp = new Float32Array([0, 0, 0, 0.5 * (f[0] >= 0 ? 1 : -1), -0.15, 0, 0, -0.32, 0]); fl.geometry.setAttribute('position', new T.BufferAttribute(fp, 3)); fl.geometry.computeVertexNormals(); fl.position.set(f[0], 1.15, sd * (HW + 0.7)); scene.add(fl);
    }); });

    scene = scene0;
    // vallas LED con patrocinadores ficticios + marcadores colgados
    var ads = ['AQUA+', 'SPLASH', 'NEPTUNO', 'BLUE WAVE', 'TURBO', 'DELFÍN', 'OCEANA', 'TRITÓN'], adCols = ['#1d6fe0', '#ff8a1f', '#17a864', '#d9387a', '#7c3aed', '#0ea5c9', '#e0b000', '#e24b3a'];
    var adTex = cvTex(2048, 128, function (x, w, h) { for (var i = 0; i < 8; i++) { x.fillStyle = adCols[i]; x.fillRect(i * 256, 0, 256, h); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(i * 256, 0, 256, 40); x.fillStyle = '#fff'; x.font = 'bold 54px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ads[i], i * 256 + 128, 70); } });
    // logotipo del juego en las vallas (dos paneles de cada valla)
    if (typeof Image !== 'undefined' && typeof window !== 'undefined' && window.LOGO) {
      var logoImg = new Image();
      logoImg.onload = function () {
        var x = adTex.image.getContext('2d'); if (!x || !x.drawImage) return;
        [0, 4].forEach(function (i) {
          var X = i * 256; x.fillStyle = '#0b1424'; x.fillRect(X, 0, 256, 128); x.fillStyle = 'rgba(56,189,248,.22)'; x.fillRect(X, 0, 256, 6); x.fillRect(X, 122, 256, 6);
          x.drawImage(logoImg, X + 10, 7, 47, 114);
          x.save(); x.translate(X + 66, 0); x.scale(0.42, 1); x.textAlign = 'left'; x.textBaseline = 'middle';
          x.font = '900 58px sans-serif'; x.fillStyle = '#ffffff'; x.fillText('H', 0, 34); var wH = x.measureText('H').width; x.fillStyle = '#38bdf8'; x.fillText('2', wH, 34); var w2 = x.measureText('2').width; x.fillStyle = '#ffffff'; x.fillText('O', wH + w2, 34);
          x.fillStyle = '#facc15'; x.fillText('POLO', 0, 84); x.font = '800 22px sans-serif'; x.fillStyle = '#e2e8f0'; x.fillText('M A N A G E R', 4, 116); x.restore();
        });
        adTex.needsUpdate = true;
      };
      logoImg.src = window.LOGO;
    }
    [-1, 1].forEach(function (sd) { var b = new T.Mesh(new T.BoxGeometry(HL * 2 + 10, 1.0, 0.12), [basic(0x111111), basic(0x111111), basic(0x111111), basic(0x111111), new T.MeshBasicMaterial({ map: adTex }), new T.MeshBasicMaterial({ map: adTex })]); b.position.set(0, 0.8, sd * (HW + 5.0)); scene.add(b); });

    // ---------- marcadores físicos: negro con dígitos rojos de segmentos ----------
    var SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
    function poly(x, pts) { x.beginPath(); x.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); x.closePath(); x.fill(); }
    function digit(x, cx, cy, w, h, ch) {
      var L = cx - w / 2, Tt = cy - h / 2, t = w * 0.17, on = ch === null || ch === undefined || ch === '' ? '' : (SEG[ch] || ''), r = t * 0.55;
      function hz(px, py, len) { poly(x, [px + r, py, px + len - r, py, px + len, py + t / 2, px + len - r, py + t, px + r, py + t, px, py + t / 2]); }
      function vt(px, py, len) { poly(x, [px, py + r, px + t / 2, py, px + t, py + r, px + t, py + len - r, px + t / 2, py + len, px, py + len - r]); }
      var segs = { a: [hz, L + t * 0.4, Tt, w - t * 0.8], g: [hz, L + t * 0.4, Tt + h / 2 - t / 2, w - t * 0.8], d: [hz, L + t * 0.4, Tt + h - t, w - t * 0.8],
        f: [vt, L, Tt + t * 0.5, h / 2 - t * 0.6], b: [vt, L + w - t, Tt + t * 0.5, h / 2 - t * 0.6], e: [vt, L, Tt + h / 2 + t * 0.1, h / 2 - t * 0.6], c: [vt, L + w - t, Tt + h / 2 + t * 0.1, h / 2 - t * 0.6] };
      for (var k in segs) { var lit = on.indexOf(k) >= 0, sg = segs[k]; x.shadowBlur = lit ? t * 1.6 : 0; x.shadowColor = '#ff2a1a'; x.fillStyle = lit ? '#ff3b2a' : 'rgba(90,10,10,0.38)'; sg[0](sg[1], sg[2], sg[3]); }
      x.shadowBlur = 0;
    }
    function colon(x, cx, cy, h, on) { x.shadowBlur = on ? 10 : 0; x.shadowColor = '#ff2a1a'; x.fillStyle = on ? '#ff3b2a' : 'rgba(90,10,10,0.38)'; var d = h * 0.09; x.fillRect(cx - d / 2, cy - h * 0.2 - d / 2, d, d); x.fillRect(cx - d / 2, cy + h * 0.2 - d / 2, d, d); x.shadowBlur = 0; }
    function twoDigits(x, cx, cy, w, h, v, pad) { var s = String(Math.max(0, Math.min(99, v))); if (s.length < 2) s = (pad ? '0' : '') + s; var gap = w * 0.28; if (s.length === 1) { digit(x, cx, cy, w, h, s[0]); } else { digit(x, cx - (w + gap) / 2, cy, w, h, s[0]); digit(x, cx + (w + gap) / 2, cy, w, h, s[1]); } }
    function panel(x, w, h) { x.fillStyle = '#050506'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2b2d33'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6); var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.07)'); g.addColorStop(0.4, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(6, 6, w - 12, h - 12); }
    function twoSided(w, h, cx, cy, cz, tex, rotY) {
      var g = new T.Group(); g.position.set(cx, cy, cz); scene.add(g);
      var cab = new T.Mesh(new T.BoxGeometry(w + 0.2, h + 0.2, 0.28), mat(0x0b0b0e, { roughness: 0.6 })); g.add(cab);
      [1, -1].forEach(function (sd) { var pl = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); pl.position.z = sd * 0.15; pl.rotation.y = sd > 0 ? 0 : Math.PI; g.add(pl); });
      [-1, 1].forEach(function (sx) { var leg = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, cy - h / 2, 6), mat(0x33363d)); leg.position.set(sx * (w / 2 - 0.3), -(cy) / 2 + h / 4 - 0.05, 0); g.add(leg); });
      return g;
    }
    // marcador principal: centro del andén lejano, detrás del árbitro y delante del público
    var bc = document.createElement('canvas'); bc.width = 1024; bc.height = 256; var btex = enc(new T.CanvasTexture(bc)); btex.anisotropy = 4; env.boardPos = new T.Vector3(0, 1.95, -(HW + 3.4));
    twoSided(9.6, 2.4, 0, 1.95, -(HW + 3.4), btex);
    env.lastScore = '';
    env.setScore = function (st) {
      var key = [st.a, st.b, st.sa, st.sb, st.q, st.clock, st.pk ? st.pk.join('-') : ''].join('|'); if (key === env.lastScore) return; env.lastScore = key;
      var x = bc.getContext('2d'), w = 1024, h = 256; panel(x, w, h);
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 30px sans-serif';
      x.fillStyle = st.ca; x.fillRect(40, 20, 18, 34); x.fillStyle = '#fff'; x.fillText(st.a.slice(0, 20).toUpperCase(), 250, 38);
      x.fillStyle = st.cb; x.fillRect(w - 58, 20, 18, 34); x.fillStyle = '#fff'; x.fillText(st.b.slice(0, 20).toUpperCase(), w - 250, 38);
      twoDigits(x, 190, 150, 92, 148, st.sa, false); twoDigits(x, w - 190, 150, 92, 148, st.sb, false);
      if (st.pk) { x.fillStyle = '#ffb454'; x.font = 'bold 30px sans-serif'; x.fillText('TANDA DE PENALTIS', w / 2, 52); twoDigits(x, w / 2 - 80, 140, 70, 112, st.pk[0], false); colon(x, w / 2, 140, 112, true); twoDigits(x, w / 2 + 80, 140, 70, 112, st.pk[1], false); }
      else { var mm = Math.floor(st.clockS / 60), ss = Math.floor(st.clockS % 60); digit(x, 405, 140, 62, 112, Math.floor(mm / 10)); digit(x, 480, 140, 62, 112, mm % 10); colon(x, 512, 140, 112, true); digit(x, 544, 140, 62, 112, Math.floor(ss / 10)); digit(x, 619, 140, 62, 112, ss % 10); }
      x.fillStyle = '#ffb454'; x.font = 'bold 26px sans-serif'; x.fillText('CUARTO', w / 2 - 30, 224); digit(x, w / 2 + 52, 222, 26, 42, st.q);
      btex.needsUpdate = true;
    };
    // marcadores de posesión a los lados de cada banquillo (reloj de 30 s)
    env.shot = [];
    [[-5.9, 0], [-13.6, 0], [5.9, 1], [13.6, 1]].forEach(function (d) {
      var c = document.createElement('canvas'); c.width = 256; c.height = 192; var t = enc(new T.CanvasTexture(c)); t.anisotropy = 4;
      twoSided(1.35, 1.0, d[0], 1.45, -(HW + 3.4), t); env.shot.push({ c: c, t: t, team: d[1], key: '' });
    });
    env.setShotClock = function (secs, color, live) {
      var key = secs + '|' + color + '|' + live; if (key === env.lastShot) return; env.lastShot = key;
      env.shot.forEach(function (b) {
        var x = b.c.getContext('2d'); panel(x, 256, 192); x.fillStyle = live ? color : '#3a3a40'; x.fillRect(14, 14, 228, 20); x.fillStyle = '#fff'; x.font = 'bold 22px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('POSESIÓN', 128, 52);
        if (live) twoDigits(x, 128, 124, 70, 96, secs, true); else { digit(x, 98, 124, 70, 96, null); digit(x, 158, 124, 70, 96, null); }
        b.t.needsUpdate = true;
      });
    };
    // =====================  ESCENARIOS  =====================
    // cielo
    var skyU = { uTop: { value: new T.Color(0x2f86e0) }, uHor: { value: new T.Color(0xbfe3ff) }, uNight: uni.uNight, uSun: { value: new T.Vector3(-0.45, 0.42, -0.78).normalize() } };
    var sky = new T.Mesh(new T.SphereGeometry(420, 28, 18), new T.ShaderMaterial({ uniforms: skyU, side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec3 vD; uniform vec3 uTop; uniform vec3 uHor; uniform float uNight; uniform vec3 uSun; float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
        'void main(){ float h=clamp(vD.y,0.,1.); vec3 col=mix(uHor,uTop,pow(h,0.5)); float s=max(dot(vD,uSun),0.);' +
        ' col+=(1.-uNight)*(vec3(1.,.93,.75)*smoothstep(0.9993,0.9997,s)*2.2+vec3(1.,.85,.55)*pow(s,10.)*0.28);' +
        ' vec2 q=floor(vec2(atan(vD.x,vD.z)*70.,vD.y*140.)); col+=vec3(step(0.9972,hs(q))*uNight*smoothstep(0.04,0.3,vD.y));' +
        ' col+=uNight*vec3(.92,.95,1.)*smoothstep(0.9990,0.9994,s);' +
        ' gl_FragColor=vec4(col,1.); }' }));
    sky.renderOrder = -10; sky.frustumCulled = false; GR.sky.add(sky);
    function rnd(a) { return (Math.sin(a * 91.7 + 3.1) * 43758.5453) % 1; }
    function rr(a) { var v = rnd(a); return v < 0 ? v + 1 : v; }
    var grassMats = [];
    function texSlab(parent, tex, w, d, x, z, y, scale) { var t = tex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(w / scale, d / scale); var m = new T.Mesh(new T.BoxGeometry(w, 0.4, d), new T.MeshStandardMaterial({ map: t, roughness: 1, metalness: 0 })); m.position.set(x, y, z); parent.add(m); if (parent === GR.out) grassMats.push(m.material); return m; }
    // nubes
    var cloudM = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, fog: false }), clouds = [];
    for (var ci = 0; ci < 9; ci++) { var cg = new T.Group(); for (var cj = 0; cj < 4; cj++) { var cb = new T.Mesh(ico(1, 1), cloudM); cb.scale.set(5 + rr(ci * 7 + cj) * 5, 1.8 + rr(ci + cj * 3) * 1.4, 3.5 + rr(cj + ci * 5) * 2); cb.position.set(cj * 5.5 - 8, rr(ci * 2 + cj) * 1.2, rr(cj * 4 + ci) * 3); cg.add(cb); }
      cg.userData = { x0: -260 + ci * 62, y: 70 + rr(ci * 11) * 45, z: -190 - rr(ci * 5) * 150 + (ci % 3 === 0 ? 330 : 0), sp: 0.5 + rr(ci * 13) * 0.6 }; cg.position.set(cg.userData.x0, cg.userData.y, cg.userData.z); GR.clouds.add(cg); clouds.push(cg); }
    // ----- exterior (día y noche): césped, árboles, colinas y edificios
    var grassTex = cvTex(256, 256, function (x, w, h) { x.fillStyle = '#4f8f3a'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(0, 0, w / 2, h); for (var i = 0; i < 6000; i++) { var gg = 100 + Math.random() * 70; x.fillStyle = 'rgba(' + Math.floor(40 + Math.random() * 40) + ',' + Math.floor(gg) + ',' + Math.floor(30 + Math.random() * 30) + ',.5)'; x.fillRect(Math.random() * w, Math.random() * h, 1, 2 + Math.random() * 2); } });
    var sandTex = cvTex(128, 128, function (x, w, h) { x.fillStyle = '#e6cf98'; x.fillRect(0, 0, w, h); for (var i = 0; i < 520; i++) { var l = 190 + (i * 11) % 50; x.fillStyle = 'rgba(' + l + ',' + (l - 25) + ',' + (l - 70) + ',.45)'; x.fillRect((i * 41) % w, (i * 67) % h, 2, 2); } });
    var GX = 240;
    texSlab(GR.out, grassTex, GX, 120, 0, HW + 5 + 60, 0.1, 8); texSlab(GR.out, grassTex, GX, 120, 0, -(HW + 5) - 60, 0.1, 8);
    texSlab(GR.out, grassTex, 120, HW * 2 + 10, HL + 5 + 60, 0, 0.1, 8); texSlab(GR.out, grassTex, 120, HW * 2 + 10, -(HL + 5) - 60, 0, 0.1, 8);
    // gradas exteriores: pasillo de hormigón detrás de la última fila
    var tTr = [], tLf = [], tLf2 = [];
    for (var ti = 0; ti < 46; ti++) { var a = rr(ti * 3 + 1) * Math.PI * 2, rad = 50 + rr(ti * 5 + 2) * 70, tx = Math.cos(a) * rad * 1.5, tz = Math.sin(a) * rad; if (Math.abs(tx) < 28 && Math.abs(tz) < 26) { tz += tz < 0 ? -34 : 34; } var th = 3 + rr(ti) * 3;
      tTr.push(part(cyl(0.22, 0.34, th + 1.5, 8), tx, (th + 1.5) / 2, tz)); var LL = ti % 3 ? tLf : tLf2, cs = 1.6 + rr(ti * 9) * 1.2;
      for (var cb2 = 0; cb2 < 5; cb2++) { var ca = cb2 * 1.3 + ti, cr = cb2 ? cs * 0.55 : 0; LL.push(part(ico(1, 2), tx + Math.cos(ca) * cr, th + 1.6 + (cb2 ? 0.2 + rr(ti + cb2) * 0.8 : 1.0), tz + Math.sin(ca) * cr, cs * (cb2 ? 0.8 : 1.05), cs * (cb2 ? 0.7 : 0.95), cs * (cb2 ? 0.8 : 1.05))); } }
    GR.out.add(merged(tTr, mat(0x5b4030, { roughness: 0.95 }))); GR.out.add(merged(tLf, mat(0x3d7a33, { roughness: 0.9 }))); GR.out.add(merged(tLf2, mat(0x2e6430, { roughness: 0.9 })));
    for (var hi = 0; hi < 9; hi++) { var ha = -Math.PI * 0.95 + hi * 0.4 + 0.3, hr = 230 + rr(hi) * 40, hh = 30 + rr(hi * 3) * 40; var hr2 = 55 + rr(hi * 7) * 30, hl = new T.Mesh(sph(1, 32, 16), mat(hi % 2 ? 0x5d8a5e : 0x6b9468, { roughness: 1 })); hl.scale.set(hr2, hh * 0.8, hr2 * 0.8); hl.position.set(Math.cos(ha) * hr * 1.0, -2, Math.sin(ha) * hr - 20); GR.out.add(hl); }
    var winTex = cvTex(64, 128, function (x, w, h) { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; for (var a = 0; a < 6; a++) for (var b = 0; b < 12; b++) if ((a * 5 + b * 3) % 4) x.fillRect(5 + a * 10, 6 + b * 10, 6, 6); });
    var dayWin = cvTex(64, 128, function (x, w, h) { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = '#8fb4d6'; for (var a = 0; a < 6; a++) for (var b = 0; b < 12; b++) x.fillRect(5 + a * 10, 6 + b * 10, 6, 6); });
    var bMat = new T.MeshLambertMaterial({ color: 0xcfd6e2, emissive: 0x000000, emissiveMap: winTex, map: dayWin });
    var bCol = [0xd7dde8, 0xb9c3d4, 0xe3d6c0, 0xc4ccd9];
    for (var bi = 0; bi < 16; bi++) { var bw = 9 + rr(bi) * 8, bh = 14 + rr(bi * 3) * 26, ang = Math.PI * (0.05 + bi * 0.11), bxz = [Math.cos(ang) * 95 * (bi % 2 ? 1.5 : 1.2), -Math.abs(Math.sin(ang)) * 100 - 55]; if (bi >= 11) bxz = [(bi % 2 ? 1 : -1) * (110 + (bi - 11) * 14), 40 + (bi - 11) * 25];
      var bm = new T.Mesh(new T.BoxGeometry(bw, bh, bw), bMat); bm.material = bMat.clone(); bm.material.color.setHex(bCol[bi % 4]); bm.position.set(bxz[0], bh / 2, bxz[1]); GR.out.add(bm); (env.bMats = env.bMats || []).push(bm.material); }
    // ----- noche: torres de focos
    var lampM = new T.MeshBasicMaterial({ color: 0xfff6d8, fog: false }), glowT = cvTex(64, 64, function (x, w, h) { var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,248,220,1)'); g.addColorStop(0.25, 'rgba(255,240,190,.55)'); g.addColorStop(1, 'rgba(255,230,160,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    [[-25, -17], [25, -17], [-25, 17], [25, 17]].forEach(function (tp) {
      var tw = new T.Group(); tw.position.set(tp[0], 0, tp[1]); GR.night.add(tw);
      var pole = new T.Mesh(cyl(0.22, 0.38, 19, 8), mat(0x9aa3b2)); pole.position.y = 9.5; tw.add(pole);
      var head = new T.Group(); head.position.set(0, 19.2, 0); tw.add(head); head.lookAt(new T.Vector3(-tp[0], 19.2, -tp[1]).multiplyScalar(0.2));
      box(head, 4.2, 2.6, 0.3, 0, 0, 0, mat(0x2a2f3a));
      for (var lx = 0; lx < 4; lx++) for (var ly = 0; ly < 3; ly++) { var lp = new T.Mesh(bx(0.8, 0.6, 0.12), lampM); lp.position.set(-1.5 + lx, -0.8 + ly * 0.8, 0.2); head.add(lp); }
      var gl = new T.Sprite(new T.SpriteMaterial({ map: glowT, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); gl.scale.set(14, 14, 1); gl.position.set(0, 19.2, 0); tw.add(gl);
    });
    // ----- playa: arena, mar, corcheras, palmeras y sombrillas
    // el campo está en el mar: pantalanes de madera a ambos lados (banquillos, mesa, árbitros) y la orilla unos metros por detrás
    var SBE = HL + 1.8, SHORE = HW + 14;
    texSlab(GR.beach, sandTex, 320, 170, 0, -SHORE - 85, 0.0, 10).material.color.setHex(0xd8c39a);
    var plankTex = cvTex(128, 128, function (x, w, h) { x.fillStyle = '#b88a58'; x.fillRect(0, 0, w, h); for (var i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#a97b4b' : '#c29463'; x.fillRect(0, i * 16, w, 15); x.fillStyle = 'rgba(70,45,20,.55)'; x.fillRect(0, i * 16 + 15, w, 1); for (var k = 0; k < 3; k++) { x.fillStyle = 'rgba(90,60,30,.25)'; x.fillRect(((i * 37 + k * 53) % w), i * 16 + 3 + k * 4, 18, 1); } } });
    [-1, 1].forEach(function (sd) {
      var pw = sd < 0 ? 4.8 : 4.6, pc = sd * (HW + 1.0 + pw / 2), pt = plankTex.clone(); pt.needsUpdate = true; pt.wrapS = pt.wrapT = T.RepeatWrapping; pt.repeat.set(2, 24);
      var deck = new T.Mesh(new T.BoxGeometry(50, 0.26, pw), new T.MeshStandardMaterial({ map: pt, roughness: 0.9 })); deck.position.set(0, 0.17, pc); GR.beach.add(deck);
      var piles = []; for (var px2 = -24; px2 <= 24.01; px2 += 4) [-1, 1].forEach(function (e) { piles.push(part(cyl(0.13, 0.13, 1.4, 6), px2, -0.5, pc + e * (pw / 2 - 0.2))); });
      GR.beach.add(merged(piles, mat(0x6b4a2b)));
      var rail = []; for (var rx2 = -24; rx2 <= 24.01; rx2 += 2) rail.push(part(cyl(0.04, 0.04, 0.9, 5), rx2, 0.75, sd * (HW + 1.0 + pw - 0.15)));
      rail.push(part(bx(48, 0.06, 0.06), 0, 1.2, sd * (HW + 1.0 + pw - 0.15))); GR.beach.add(merged(rail, mat(0xf4f1ea)));
    });
    var sh = new T.Shape(); sh.moveTo(-500, -500); sh.lineTo(500, -500); sh.lineTo(500, 500); sh.lineTo(-500, 500); sh.closePath();
    var hole = new T.Path(); hole.moveTo(-(HL - 0.1), -(HW - 0.1)); hole.lineTo(-(HL - 0.1), HW - 0.1); hole.lineTo(HL - 0.1, HW - 0.1); hole.lineTo(HL - 0.1, -(HW - 0.1)); hole.closePath(); sh.holes.push(hole);
    var sg = new T.ShapeGeometry(sh); sg.rotateX(-Math.PI / 2);
    var seaMat = new T.ShaderMaterial({ uniforms: { uTime: uni.uTime, uHor: skyU.uHor }, side: T.DoubleSide,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'varying vec3 vW; uniform float uTime; uniform vec3 uHor; float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}' +
        'void main(){ vec2 p=vW.xz; float d=length(p); vec3 col=mix(vec3(0.06,0.66,0.74),vec3(0.0,0.32,0.60),smoothstep(8.,90.,d)); float w=nz(p*0.30+vec2(uTime*0.07,uTime*0.05)); col+=vec3(0.12,0.22,0.22)*w*0.5;' +
        ' float st=smoothstep(0.80,0.92,nz(p*vec2(0.22,1.3)+vec2(uTime*0.25,0.))); col+=vec3(0.8)*st*0.18; float sp=step(0.995,nz(p*9.+uTime*vec2(1.1,0.7))); col+=vec3(sp)*0.4;' +
        ' float sd=vW.z+(' + (HW + 14).toFixed(1) + '); col=mix(col,vec3(0.30,0.80,0.78),smoothstep(9.,0.,sd)*0.55); float foam=smoothstep(1.8,0.,sd+sin(uTime*0.9+vW.x*0.35)*0.6)*step(-0.3,sd)+smoothstep(0.5,0.,abs(sd-3.2-sin(uTime*0.6+vW.x*0.2)*1.2))*0.5; col=mix(col,vec3(0.95,0.99,1.),clamp(foam,0.,1.)*0.8);' +
        ' col=mix(col,uHor,smoothstep(120.,330.,d)); gl_FragColor=vec4(col,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' });
    var seaM = new T.Mesh(sg, seaMat); seaM.position.y = -0.06; GR.beach.add(seaM);
    // corcheras alrededor del campo (boyas alternas rojas/blancas/azules, 2,5 m por tramo) con vaivén
    var RX = HL + 1.0, RZ = HW + 0.6, rg = new T.CylinderGeometry(0.09, 0.09, 0.34, 8); rg.rotateZ(Math.PI / 2);
    var ropeList = [], ropeCols = [0xe62020, 0xffffff, 0x1f6fe0, 0xffffff];
    for (var rx = -RX; rx <= RX; rx += 0.34) { ropeList.push([rx, -RZ, 0]); ropeList.push([rx, RZ, 0]); }
    for (var rz = -RZ + 0.17; rz <= RZ - 0.17; rz += 0.34) { ropeList.push([-RX, rz, 1]); ropeList.push([RX, rz, 1]); }
    var ropes = new T.InstancedMesh(rg, new T.MeshLambertMaterial({ color: 0xffffff }), ropeList.length), rd = new T.Object3D();
    ropeList.forEach(function (r, i) { var along = r[2] ? r[1] + RZ : r[0] + RX; ropes.setColorAt(i, new T.Color(ropeCols[Math.floor(along / 2.5) % 4])); });
    ropes.frustumCulled = false; GR.beach.add(ropes);
    [[0, 0xffffff], [10, 0xffd23f], [-10, 0xffd23f], [13, 0xe62020], [-13, 0xe62020]].forEach(function (f) { [-1, 1].forEach(function (sd) { var bu = new T.Mesh(sph(0.26, 10, 8), mat(f[1], { roughness: 0.4 })); bu.position.set(f[0], 0.12, sd * RZ); GR.beach.add(bu); }); });
    [[-RX, -RZ], [RX, -RZ], [-RX, RZ], [RX, RZ]].forEach(function (c) { var bu = new T.Mesh(sph(0.34, 10, 8), mat(0xff7a1a, { roughness: 0.4 })); bu.position.set(c[0], 0.16, c[1]); GR.beach.add(bu); });
    var pT = [], pF = [], pU = [], pU2 = [], pP = [];
    for (var pi = 0; pi < 22; pi++) {
      var px = -78 + pi * 7.4 + rr(pi) * 4, pz = -(SHORE + 24) - rr(pi * 3) * 16, lean = (rr(pi * 5) - 0.5) * 0.9, hs = 0.9 + rr(pi * 7) * 0.5;
      for (var sg2 = 0; sg2 < 5; sg2++) pT.push(part(cyl(0.17 * hs, 0.24 * hs, 1.3 * hs, 6), px + lean * sg2 * 0.5 * hs, (0.65 + sg2 * 1.25) * hs, pz, 1, 1, 1, 0, 0, -lean * 0.12));
      var tx0 = px + lean * 2.6 * hs, ty0 = 6.4 * hs; for (var fi = 0; fi < 8; fi++) { var fa = fi * Math.PI / 4 + pi; pF.push(part(bx(3.0 * hs, 0.06, 0.5), tx0 + Math.cos(fa) * 1.4 * hs, ty0 - 0.3, pz - Math.sin(fa) * 1.4 * hs, 1, 1, 1, 0, fa, -0.42)); }
      pF.push(part(ico(0.35, 0), tx0, ty0 - 0.1, pz));
    }
    GR.beach.add(merged(pT, mat(0x8a6038))); GR.beach.add(merged(pF, mat(0x2f9a3e, { side: T.DoubleSide })));
    // toallas en la arena con el público sentado (posiciones que usa el renderizado del público)
    var spots = env.beachSpots = [], towels = [], tCols = [0xe03a3a, 0xf2c230, 0x1f8fe0, 0x23b27a, 0xff7ab8, 0xffffff, 0xff8a1f, 0x7c5cff];
    for (var row = 0; row < 7; row++) for (var col2 = 0; col2 < 26; col2++) {
      var k = row * 26 + col2; if (rr(k * 3.3) < 0.18) continue;
      var tx = -31 + col2 * 2.45 + (rr(k) - 0.5) * 1.0, tz = -(SHORE + 2.2) - row * 2.3 - rr(k * 7) * 0.8, ang = (rr(k * 11) - 0.5) * 0.5;
      towels.push([tx, tz, ang, tCols[Math.floor(rr(k * 13) * tCols.length)]]);
      var two = rr(k * 17) < 0.55; spots.push({ x: tx - (two ? 0.28 : 0), y: 0.2, z: tz + 0.25 }); if (two) spots.push({ x: tx + 0.3, y: 0.2, z: tz + 0.25 });
    }
    var towelM = new T.InstancedMesh(new T.BoxGeometry(1.0, 0.03, 1.8), new T.MeshLambertMaterial({ color: 0xffffff }), towels.length), td = new T.Object3D();
    towels.forEach(function (t, i) { td.position.set(t[0], 0.215, t[1]); td.rotation.set(0, t[2], 0); td.updateMatrix(); towelM.setMatrixAt(i, td.matrix); towelM.setColorAt(i, new T.Color(t[3])); });
    GR.beach.add(towelM);
    for (var ui = 0; ui < 16; ui++) { var ux = -32 + ui * 4.3 + rr(ui) * 1.5, uz = -(SHORE + 3.5) - rr(ui * 3) * 13; pP.push(part(cyl(0.05, 0.05, 2.4, 5), ux, 1.4, uz)); (ui % 2 ? pU : pU2).push(part(cyl(0, 1.5, 0.55, 8), ux, 2.7, uz)); }
    GR.beach.add(merged(pP, mat(0xeeeeee))); GR.beach.add(merged(pU, mat(0xe03a3a, { side: T.DoubleSide }))); GR.beach.add(merged(pU2, mat(0xf2c230, { side: T.DoubleSide })));
    // chiringuito
    var hut = new T.Group(); hut.position.set(36, 0.2, -(SHORE + 10)); GR.beach.add(hut); box(hut, 6, 2.6, 4, 0, 1.3, 0, mat(0xc9a06a)); var roofH = new T.Mesh(cyl(0, 4.8, 1.8, 4), mat(0xe8d08a)); roofH.position.y = 3.5; roofH.rotation.y = Math.PI / 4; hut.add(roofH);
    var isl = new T.Mesh(cyl(0, 38, 20, 6), mat(0x5e8f66)); isl.position.set(-170, 8, 250); GR.beach.add(isl); var isl2 = new T.Mesh(cyl(0, 24, 12, 6), mat(0x6a9a70)); isl2.position.set(-135, 4, 235); GR.beach.add(isl2);
    for (var bh2 = 0; bh2 < 5; bh2++) { var hh2 = 26 + bh2 * 5, hm = new T.Mesh(cyl(0, 60, hh2, 5), mat(bh2 % 2 ? 0x6f9a74 : 0x5f8f6a)); hm.position.set(-170 + bh2 * 85, hh2 / 2 - 2, -250 - (bh2 % 2) * 30); GR.beach.add(hm); }
    // ----- selector de escenario
    env.scenes = ['indoor', 'outdoor', 'beach', 'night'];
    env.names = { indoor: 'Pabellón cubierto', outdoor: 'Piscina exterior', beach: 'Campo de playa', night: 'Piscina nocturna' };
    env.kind = 'indoor';
    env.sceneUpdate = function (tt) {
      if (env.kind === 'outdoor' || env.kind === 'beach') clouds.forEach(function (c) { var u = c.userData; c.position.x = ((u.x0 + tt * u.sp + 300) % 600) - 300; });
      if (env.kind === 'beach') { for (var i = 0; i < ropeList.length; i++) { var r = ropeList[i]; rd.position.set(r[0], 0.1 + Math.sin(tt * 1.6 + i * 0.55) * 0.035, r[1]); rd.rotation.set(0, r[2] ? Math.PI / 2 : 0, Math.sin(tt * 1.3 + i * 0.4) * 0.12); rd.updateMatrix(); ropes.setMatrixAt(i, rd.matrix); } ropes.instanceMatrix.needsUpdate = true; }
    };
    env.setScene = function (kind) {
      if (env.scenes.indexOf(kind) < 0) kind = 'indoor'; env.kind = kind;
      var ind = kind === 'indoor', out = kind === 'outdoor', bea = kind === 'beach', ngt = kind === 'night';
      GR.hall.visible = ind; GR.pool.visible = !bea; GR.sky.visible = !ind; GR.out.visible = out || ngt; GR.beach.visible = bea; GR.night.visible = ngt; GR.clouds.visible = out || bea;
      uni.uNight.value = ngt ? 1 : 0; uni.uMode.value = bea ? 1 : 0; uni.uKind.value = ind ? 0 : out ? 1 : bea ? 2 : 3;
      var sw = uni.uShallow.value, dw = uni.uDeep.value;
      if (bea) { sw.set(0.04, 0.62, 0.72); dw.set(0.0, 0.34, 0.56); } else if (out) { sw.set(0.02, 0.42, 0.72); dw.set(0.0, 0.16, 0.45); } else { sw.set(0.015, 0.33, 0.62); dw.set(0.0, 0.10, 0.36); }
      var hor = ngt ? 0x1a2c52 : bea ? 0xcfeaf5 : 0xbfe3ff, top = ngt ? 0x040816 : bea ? 0x2a93ea : 0x2f86e0;
      skyU.uHor.value.setHex(hor); skyU.uTop.value.setHex(top); skyU.uSun.value.set(ngt ? 0.5 : -0.45, ngt ? 0.5 : 0.42, -0.78).normalize(); uni.uHor.value.copy(skyU.uHor.value); uni.uTop.value.copy(skyU.uTop.value); uni.uSunD.value.copy(skyU.uSun.value);
      if (ind) { hemi.color.setHex(0xd6ecff); hemi.groundColor.setHex(0x1f3a58); hemi.intensity = 1.05; sun.color.setHex(0xfff1dc); sun.intensity = 1.9; sun.position.set(9, 30, 14); fill.intensity = 0.55; scene0.fog = null; scene0.background = new T.Color(0x0f1a28); }
      else if (ngt) { hemi.color.setHex(0x5878b8); hemi.groundColor.setHex(0x101a30); hemi.intensity = 0.5; sun.color.setHex(0xfff0d8); sun.intensity = 1.05; sun.position.set(0, 34, 6); fill.intensity = 0.22; scene0.fog = new T.Fog(hor, 110, 330); scene0.background = new T.Color(hor); }
      else { hemi.color.setHex(0xd2ebff); hemi.groundColor.setHex(bea ? 0xd8c48c : 0x4a7a46); hemi.intensity = 1.2; sun.color.setHex(bea ? 0xfff0cc : 0xfff3d8); sun.intensity = 2.35; sun.position.set(9, 30, 14); fill.intensity = 0.5; scene0.fog = new T.Fog(hor, 130, 380); scene0.background = new T.Color(hor); }
      (env.bMats || []).forEach(function (m) { m.emissive.setHex(ngt ? 0xffcf70 : 0x000000); }); grassMats.forEach(function (m) { m.color.setHex(ngt ? 0x6c7c96 : 0xffffff); });
      env.sceneUpdate(env.time);
      return { kind: kind, name: env.names[kind], stand: ind ? [0x34508a, 0x2c4478] : out ? [0x98a3b4, 0x838fa2] : bea ? [0xc08c54, 0xa97a46] : [0x44506c, 0x38425c] };
    };
    env.setScene('indoor');

    env.setPlayers = function (list) { for (var i = 0; i < NP; i++) { var v = uni.uPl.value[i], p = list[i]; if (p) v.set(p.x, p.z, p.s, 1); else v.set(0, 0, 0, 0); } };
    env.update = function (tt) { uni.uTime.value = tt; env.time = tt; if (env.sceneUpdate) env.sceneUpdate(tt); };
    return env;
  }

  // ---------- partículas: salpicaduras, espuma y confeti ----------
  function buildFx(scene) {
    var N = 700, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), siz = new Float32Array(N), alp = new Float32Array(N), vel = new Float32Array(N * 3), life = new Float32Array(N), max = new Float32Array(N), grav = new Float32Array(N), kind = new Uint8Array(N), next = 0;
    var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('aCol', new T.BufferAttribute(col, 3)); geo.setAttribute('aSize', new T.BufferAttribute(siz, 1)); geo.setAttribute('aAlpha', new T.BufferAttribute(alp, 1));
    var m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uScale: { value: 400 } },
      vertexShader: 'attribute vec3 aCol; attribute float aSize; attribute float aAlpha; varying vec3 vC; varying float vA; uniform float uScale; void main(){ vC=aCol; vA=aAlpha; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=aSize*uScale/-mv.z; gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying vec3 vC; varying float vA; void main(){ vec2 q=gl_PointCoord-0.5; float d=length(q); float n=fract(sin(dot(floor(gl_PointCoord*7.),vec2(12.9898,78.233)))*43758.5453); float a=smoothstep(0.5,0.2,d)*vA*(0.45+0.55*n); if(a<0.02) discard; gl_FragColor=vec4(vC,a*0.75); }' });
    var pts = new T.Points(geo, m); pts.frustumCulled = false; pts.renderOrder = 4; scene.add(pts);
    var fx = { points: pts, material: m };
    function spawn(x, y, z, vx, vy, vz, size, life0, g, r, gg, b, k) { var i = next; next = (next + 1) % N; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz; siz[i] = size; life[i] = life0; max[i] = life0; grav[i] = g; col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = b; kind[i] = k; alp[i] = 1; }
    fx.splash = function (x, z, n, power) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, s = (0.4 + Math.random()) * power; spawn(x + (Math.random() - 0.5) * 0.2, 0.05, z + (Math.random() - 0.5) * 0.2, Math.cos(a) * s * 0.6, 1.2 + Math.random() * 2.2 * power, Math.sin(a) * s * 0.6, 0.06 + Math.random() * 0.07, 0.5 + Math.random() * 0.4, -9.8, 0.9, 0.96, 1, 0); spawn(x, 0.05, z, Math.cos(a) * s * 0.4, 0.8 + Math.random() * power, Math.sin(a) * s * 0.4, 0.04 + Math.random() * 0.04, 0.45, -9.8, 0.9, 0.96, 1, 0); } spawn(x, 0.04, z, 0, 0, 0, 0.35 * power, 0.55, 0, 0.85, 0.93, 0.97, 1); };
    fx.foam = function (x, z, size) { spawn(x, 0.04, z, (Math.random() - 0.5) * 0.15, 0, (Math.random() - 0.5) * 0.15, (size || 0.3) * 0.75, 0.8, 0, 0.85, 0.93, 0.97, 1); };
    fx.confetti = function (x, y, z, n, colors) { for (var i = 0; i < n; i++) { var c = colors[i % colors.length], a = Math.random() * 6.283, s = Math.random() * 4; spawn(x + (Math.random() - 0.5) * 6, y + Math.random() * 2, z + (Math.random() - 0.5) * 6, Math.cos(a) * s, 2 + Math.random() * 4, Math.sin(a) * s, 0.3, 2.2 + Math.random(), -3.2, ((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, 2); } };
    fx.update = function (dt) {
      for (var i = 0; i < N; i++) {
        if (life[i] <= 0) { alp[i] = 0; continue; }
        life[i] -= dt; var k = kind[i];
        if (k === 1) { siz[i] += dt * 0.5; alp[i] = Math.max(0, life[i] / max[i]) * 0.4; pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt; continue; }
        vel[i * 3 + 1] += grav[i] * dt; pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        if (k === 0 && pos[i * 3 + 1] < 0.02) { if (Math.random() < 0.3) spawn(pos[i * 3], 0.04, pos[i * 3 + 2], 0, 0, 0, 0.3, 0.5, 0, 0.95, 0.99, 1, 1); life[i] = 0; alp[i] = 0; continue; }
        if (k === 2 && pos[i * 3 + 1] < 0.02) { life[i] = 0; alp[i] = 0; continue; }
        alp[i] = Math.min(1, life[i] / max[i] * 2.2);
      }
      geo.attributes.position.needsUpdate = true; geo.attributes.aAlpha.needsUpdate = true; geo.attributes.aSize.needsUpdate = true; geo.attributes.aCol.needsUpdate = true;
    };
    return fx;
  }
  return { makePlayer: makePlayer, buildEnv: buildEnv, buildFx: buildFx, cvTex: cvTex, mat: mat, enc: enc };
})();
