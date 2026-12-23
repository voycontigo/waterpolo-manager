// Jugador v3: cuerpo realista "Universal Base Characters" de Quaternius (CC0) con esqueleto.
// El juego sigue animando un "esqueleto guía" con la misma interfaz que antes (body, head, armL/R, elbL/R, legL/R, kneeL/R)
// y cada fotograma se copian sus giros a los huesos del modelo (retargeting).
var PLAYER3 = (function () {
  var T = THREE, D = window.PLAYER3_DATA, PI = Math.PI, TAU = PI * 2, S = 1.09;   // escala: ~1,98 m
  if (!D) return null;
  function dec(b64) { var bin = atob(b64), n = bin.length, u = new Uint8Array(n); for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
  var GC = {};
  function geom(k) {
    if (GC[k]) return GC[k];
    var m = D[k], g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(dec(m.P)), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(dec(m.N)), 3));
    g.setAttribute('uv', new T.BufferAttribute(new Float32Array(dec(m.UV)), 2));
    g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(dec(m.J)), 4));
    g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(dec(m.W)), 4, true));
    g.setIndex(new T.BufferAttribute(new Uint16Array(dec(m.I)), 1));
    return (GC[k] = g);
  }
  var TL = new T.TextureLoader(), TX = {};
  function tex(k, srgb, flip) {
    if (TX[k]) return TX[k];
    var t = TL.load(D[k]); t.flipY = !!flip; if (srgb && T.sRGBEncoding) t.encoding = T.sRGBEncoding; t.anisotropy = 4; return (TX[k] = t);
  }
  var IBM = (function () { var f = new Float32Array(dec(D.ibm)), o = []; for (var i = 0; i < D.bones.length; i++) o.push(new T.Matrix4().fromArray(f, i * 16)); return o; })();
  var BI = {}; D.bones.forEach(function (b, i) { BI[b.n] = i; });

  var MC = {};
  // tonos: textura clara/oscura del kit con un ligero tinte
  var TONES = { 0xe0ab84: ['texLight', 0xffffff], 0xcf9467: ['texLight', 0xe9cdb6], 0xa06a45: ['texDark', 0xffffff], 0x6e4128: ['texDark', 0xb79a86] };
  function skinMat(skin) {
    if (MC[skin]) return MC[skin];
    var t = TONES[skin] || (skin > 0xb00000 ? ['texLight', 0xffffff] : ['texDark', 0xffffff]);
    return (MC[skin] = new T.MeshPhysicalMaterial({ map: tex(t[0], true), normalMap: tex('texNormal', false), color: t[1], roughness: 0.55, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.3 }));
  }
  var eyeMat = null, browMat = null;
  function cv(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); if (T.sRGBEncoding) t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
  function css(c) { return '#' + ('000000' + c.toString(16)).slice(-6); }
  function lin(c) { var o = new T.Color(c); return o.convertSRGBToLinear ? o.convertSRGBToLinear() : o; }
  function capTex(col, alt, num, gk) {
    return cv(512, 256, function (x, w, h) {
      x.fillStyle = css(col); x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(0,0,0,.16)'; [0.25, 0.5, 0.75].forEach(function (s) { x.fillRect(w * s - 1.5, 0, 3, h * 0.75); });
      var g0 = x.createLinearGradient(0, 0, 0, h); g0.addColorStop(0, 'rgba(255,255,255,.10)'); g0.addColorStop(0.5, 'rgba(255,255,255,0)'); g0.addColorStop(1, 'rgba(0,0,0,.12)'); x.fillStyle = g0; x.fillRect(0, 0, w, h);
      x.font = 'bold italic 34px Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col > 0xdddddd ? css(alt) : '#ffffff'; x.fillText('H2O', w / 2, h * 0.78);
      // número a cada lado, por encima de las orejeras, en un color que contraste con el gorro
      var r = (col >> 16) & 255, gg = (col >> 8) & 255, b = col & 255, lum = (0.299 * r + 0.587 * gg + 0.114 * b) / 255;
      var fill = lum > 0.55 ? '#0f172a' : '#ffffff', edge = lum > 0.55 ? 'rgba(255,255,255,.9)' : 'rgba(0,0,0,.55)';
      x.font = 'bold 92px Arial, sans-serif';
      [0.25, 0.75].forEach(function (cu) { var cx = cu * w, cy = h * 0.5; x.lineJoin = 'round'; x.lineWidth = 8; x.strokeStyle = edge; x.strokeText(String(num), cx, cy); x.fillStyle = fill; x.fillText(String(num), cx, cy); });
    });
  }
  function briefTex(col, stripe) {
    // la malla cubre toda la cadera; la forma del slip se recorta con transparencia (bordes limpios)
    var t = cv(512, 256, function (x, w, h) {
      function Y(yy) { return (1.05 - yy) / 0.29 * h; }
      function bot(u) { var s = Math.abs(Math.sin(u * TAU)), c = Math.cos(u * TAU); return 0.858 + 0.092 * Math.pow(s, 1.4) - 0.022 * Math.max(0, c); }
      function top(u) { return 0.995 + 0.012 * Math.max(0, Math.cos(u * TAU)); }
      x.beginPath(); x.moveTo(0, Y(top(0)));
      for (var i = 0; i <= 64; i++) { var u = i / 64; x.lineTo(u * w, Y(top(u))); }
      for (i = 64; i >= 0; i--) { u = i / 64; x.lineTo(u * w, Y(bot(u))); }
      x.closePath(); x.save(); x.clip();
      x.fillStyle = css(col); x.fillRect(0, 0, w, h);
      [[0.25, -1], [0.75, 1]].forEach(function (q) {
        var c0 = w * q[0]; x.fillStyle = css(stripe); x.beginPath(); x.moveTo(c0 - w * 0.05, 0); x.lineTo(c0 + w * 0.05, 0); x.lineTo(c0 + w * 0.025, h); x.lineTo(c0 - w * 0.025, h); x.fill();
        x.strokeStyle = '#f4f4f4'; x.lineWidth = 3; x.beginPath(); x.moveTo(c0 - q[1] * w * 0.05, 0); x.lineTo(c0 - q[1] * w * 0.025, h); x.stroke();
      });
      x.restore();
      x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 3; x.beginPath(); for (i = 0; i <= 64; i++) { u = i / 64; if (i) x.lineTo(u * w, Y(top(u)) + 2); else x.moveTo(0, Y(top(0)) + 2); } x.stroke();
    });
    t.wrapS = T.RepeatWrapping; return t;
  }
  var grillTex = null;
  function getGrill() { return grillTex || (grillTex = cv(128, 128, function (x, w, h) { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.5)'; for (var a = 0; a < 6; a++) for (var b = 0; b < 6; b++) { var px = 18 + a * 18.5, py = 18 + b * 18.5; if (Math.hypot(px - 64, py - 64) < 46) { x.beginPath(); x.arc(px, py, 4.5, 0, TAU); x.fill(); } } })); }

  // --- esqueleto guía (misma jerarquía y ejes que el modelo anterior) ---
  function proxy() {
    var g = new T.Group(), body = new T.Group(); g.add(body);
    var head = new T.Group(); head.position.set(0, 0.745, 0.012); body.add(head);
    function arm(sx) { var sh = new T.Group(); sh.position.set(sx * 0.247, 0.455, -0.005); var el = new T.Group(); el.position.set(0, 0, 0.3); sh.add(el); body.add(sh); return { sh: sh, el: el }; }
    function leg(sx) { var lg = new T.Group(); lg.position.set(sx * 0.098, -0.13, 0); var kn = new T.Group(); kn.position.set(0, -0.46, 0); lg.add(kn); body.add(lg); return { lg: lg, kn: kn }; }
    return { g: g, body: body, head: head, aR: arm(-1), aL: arm(1), lL: leg(-1), lR: leg(1) };
  }
  var OFF = null;   // giros de compensación por hueso (iguales para todos los jugadores)
  var _q = new T.Quaternion(), _q2 = new T.Quaternion(), _v = new T.Vector3(), _v2 = new T.Vector3();

  function makePlayer(opts) {
    var skin = opts.skin, num = opts.num == null ? 7 : opts.num, cap = opts.cap, alt = opts.capAlt;
    var px = proxy(), g = px.g;
    // modelo con esqueleto
    var cont = new T.Group(); cont.scale.setScalar(S); cont.position.set(0, -0.1 - 0.949 * S, 0.043 * S); g.add(cont);
    var bones = D.bones.map(function (b) { var bo = new T.Bone(); bo.name = b.n; bo.position.fromArray(b.t); bo.quaternion.fromArray(b.r); bo.scale.fromArray(b.s); return bo; });
    D.bones.forEach(function (b, i) { if (b.p >= 0) bones[b.p].add(bones[i]); else cont.add(bones[i]); });
    var skel = new T.Skeleton(bones, IBM.map(function (m) { return m.clone(); }));
    function sk(k, mat) { var m = new T.SkinnedMesh(geom(k), mat); m.frustumCulled = false; cont.add(m); m.bind(skel, new T.Matrix4()); return m; }
    sk('body', skinMat(skin));
    if (!eyeMat) { eyeMat = new T.MeshStandardMaterial({ map: tex('texEye', true), roughness: 0.1 }); browMat = new T.MeshStandardMaterial({ map: tex('texHair', true), color: 0x6b5442, roughness: 0.8 }); }
    sk('eyes', eyeMat); sk('brows', browMat);
    sk('brief', new T.MeshPhysicalMaterial({ map: briefTex(opts.suit, opts.suitAlt != null ? opts.suitAlt : 0xffffff), alphaTest: 0.5, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.25, side: T.DoubleSide }));
    sk('cap', new T.MeshPhysicalMaterial({ map: capTex(cap, alt, num, opts.gk), roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.2, side: T.DoubleSide }));
    // orejeras y cinta, rígidas en el hueso de la cabeza
    var hb = bones[BI.Head], hInv = IBM[BI.Head];
    function onHead(mesh, x, y, z, rx, ry, rz, sx, sy, sz) {
      var M = new T.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), _v2.set(sx || 1, sy || 1, sz || 1));
      mesh.matrix.multiplyMatrices(hInv, M); mesh.matrix.decompose(mesh.position, mesh.quaternion, mesh.scale); hb.add(mesh); return mesh;
    }
    var mGuard = new T.MeshStandardMaterial({ color: lin(cap), map: getGrill(), roughness: 0.35 }), mTie = new T.MeshStandardMaterial({ color: lin(cap).multiplyScalar(0.7), roughness: 0.6 });
    var ex = D.earX + 0.004;
    [-1, 1].forEach(function (s) {
      onHead(new T.Mesh(gGuard(), mGuard), s * ex, 1.668, -0.008, 0, 0, -s * PI / 2, 1, 0.5, 1.15);
      onHead(new T.Mesh(gRim(), mGuard), s * ex, 1.668, -0.008, 0, PI / 2, 0, 1.15, 1, 1);
    });
    onHead(new T.Mesh(gStrap(), mTie), 0, 1.62, 0.0, -0.62, 0, PI, 1, 1, 1);
    onHead(new T.Mesh(gKnot(), mTie), 0, 1.552, 0.045, 0, 0, 0);
    [-1, 1].forEach(function (s) { onHead(new T.Mesh(gTail(), mTie), s * 0.007, 1.522, 0.046, 0, 0, s * 0.3); });
    // puntos de agarre del balón (palma de cada mano)
    function grip(bn) {
      var o = new T.Object3D(), hbI = IBM[BI[bn]], side = bn.slice(-1) === 'l' ? 1 : -1;
      var M = new T.Matrix4().makeTranslation(side * 0.79, 1.31, 0.0); o.matrix.multiplyMatrices(hbI, M); o.matrix.decompose(o.position, o.quaternion, o.scale);
      bones[BI[bn]].add(o); return o;
    }
    var tipR = grip('hand_r'), tipL = grip('hand_l');   // proxy armL = lado -x = mano derecha del modelo
    // aros de selección
    var rim = new T.Mesh(gRing(), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false })); rim.rotation.x = PI / 2; rim.position.y = 0.01; rim.scale.set(1, 0.75, 1); g.add(rim);

    var map = [['pelvis', px.body, null], ['thigh_r', px.lL.lg, [0, -1, 0]], ['calf_r', px.lL.kn, [0, -1, 0]], ['thigh_l', px.lR.lg, [0, -1, 0]], ['calf_l', px.lR.kn, [0, -1, 0]],
      ['Head', px.head, null], ['upperarm_r', px.aR.sh, [0, 0, 1]], ['lowerarm_r', px.aR.el, [0, 0, 1]], ['upperarm_l', px.aL.sh, [0, 0, 1]], ['lowerarm_l', px.aL.el, [0, 0, 1]]];
    g.updateMatrixWorld(true);
    var child = { thigh_r: 'calf_r', calf_r: 'foot_r', thigh_l: 'calf_l', calf_l: 'foot_l', upperarm_r: 'lowerarm_r', lowerarm_r: 'hand_r', upperarm_l: 'lowerarm_l', lowerarm_l: 'hand_l' };
    if (!OFF) {
      OFF = {};
      map.forEach(function (e) {
        var b = bones[BI[e[0]]], qb = b.getWorldQuaternion(new T.Quaternion());
        if (e[2]) { var p0 = b.getWorldPosition(new T.Vector3()), p1 = bones[BI[child[e[0]]]].getWorldPosition(new T.Vector3()); var al = new T.Quaternion().setFromUnitVectors(p1.sub(p0).normalize(), new T.Vector3().fromArray(e[2])); qb.premultiply(al); }
        var qp = e[1].getWorldQuaternion(new T.Quaternion()).invert(); OFF[e[0]] = qp.multiply(qb);
      });
      var pw = bones[BI.pelvis].getWorldPosition(new T.Vector3()); OFF.pelvisPos = px.body.worldToLocal(pw);
    }
    // pies en punta (como al nadar)
    ['foot_l', 'foot_r'].forEach(function (n) { bones[BI[n]].rotateX(0.6); });
    var M2 = map.map(function (e) { return [bones[BI[e[0]]], e[1], OFF[e[0]]]; }), pel = bones[BI.pelvis];
    function sync() {
      g.updateMatrixWorld(true);
      var tp = px.body.localToWorld(_v.copy(OFF.pelvisPos)); pel.position.copy(pel.parent.worldToLocal(tp));
      for (var i = 0; i < M2.length; i++) {
        var b = M2[i][0]; M2[i][1].getWorldQuaternion(_q); _q.multiply(M2[i][2]);
        b.parent.getWorldQuaternion(_q2); b.quaternion.copy(_q2.invert().multiply(_q)); b.updateMatrixWorld(true);
      }
    }
    return { g: g, body: px.body, head: px.head, armL: px.aR.sh, armR: px.aL.sh, elbL: px.aR.el, elbR: px.aL.el, handL: tipR, handR: tipL, legL: px.lL.lg, legR: px.lR.lg, kneeL: px.lL.kn, kneeR: px.lR.kn, rim: rim, sync: sync };
  }
  var GG = {};
  function gGuard() { return GG.g || (GG.g = new T.SphereGeometry(0.05, 18, 9, 0, TAU, 0, PI / 2)); }
  function gRim() { return GG.r || (GG.r = new T.TorusGeometry(0.05, 0.006, 6, 22)); }
  function gStrap() { return GG.s || (GG.s = new T.TorusGeometry(0.085, 0.004, 5, 26, PI)); }
  function gKnot() { return GG.k || (GG.k = new T.SphereGeometry(0.008, 8, 6)); }
  function gTail() { return GG.t || (GG.t = new T.CylinderGeometry(0.0028, 0.0028, 0.055, 5)); }
  function gRing() { return GG.ring || (GG.ring = new T.TorusGeometry(0.34, 0.035, 5, 16)); }
  return { makePlayer: makePlayer };
})();
