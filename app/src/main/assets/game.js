(function () {
'use strict';
var HL = WP.HL, HW = WP.HW;
function $(id) { return document.getElementById(id); }
function bright(c) { var r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, l = 0.299 * r + 0.587 * g + 0.114 * b; if (l < 150) { var k = Math.min(0.75, (150 - l) / 150 + 0.35); r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; } return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b); }
function hex(c) { return '#' + ('000000' + c.toString(16)).slice(-6); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

// ---------- estado ----------
var S = { match: null, cfg: null, result: null, paused: false, speed: 1, panel: false, over: false, userTeam: 0, sel: null, view: 'free', audio: null };

// ---------- three ----------
var canvas = $('c');
var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
var scene = new THREE.Scene();
scene.background = new THREE.Color(0x0f1a28);
var camera = new THREE.PerspectiveCamera(50, 1, 0.3, 700);
function resize() { var w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
window.addEventListener('resize', resize); resize();
if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;
renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
function srgbTex(t) { t.encoding = THREE.sRGBEncoding; return t; }

function mat(c, o) { var m = new THREE.MeshLambertMaterial({ color: c }); if (o) for (var k in o) m[k] = o[k]; return m; }
function box(w, h, d, x, y, z, c, parent) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); (parent || scene).add(m); return m; }

var env = GFX.buildEnv(scene);
// ---------- realismo: sombras suaves del sol/focos y mapa de entorno para reflejos (piel mojada, porterías, andén) ----------
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
(function () { var s = env.sun; s.castShadow = true; var c = s.shadow.camera; c.left = -24; c.right = 24; c.top = 18; c.bottom = -18; c.near = 5; c.far = 80; c.updateProjectionMatrix(); s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.03; s.shadow.radius = 3; })();
scene.traverse(function (o) { if (!o.isMesh || !o.material || o.material.isShaderMaterial) return; o.receiveShadow = true; var wp = new THREE.Vector3(); o.getWorldPosition(wp); if (Math.abs(wp.x) < 17 && Math.abs(wp.z) < 12 && wp.y < 3) o.castShadow = true; });
var pmrem = new THREE.PMREMGenerator(renderer), envCache = {};
function envTexFor(kind) {
  if (envCache[kind]) return envCache[kind];
  var c = document.createElement('canvas'); c.width = 512; c.height = 256; var x = c.getContext('2d'), w = 512, h = 256;
  if (kind === 'indoor') {
    x.fillStyle = '#2b323b'; x.fillRect(0, 0, w, h * 0.42);
    x.fillStyle = '#fffaf0'; for (var i = 0; i < 16; i++) for (var j = 0; j < 4; j++) x.fillRect(i * 32 + 10, 12 + j * 22, 12, 5);
    var gw = x.createLinearGradient(0, h * 0.3, 0, h * 0.47); gw.addColorStop(0, '#dcefff'); gw.addColorStop(1, '#9cc6ea'); x.fillStyle = gw; x.fillRect(0, h * 0.3, w, h * 0.17);
    x.fillStyle = '#39414b'; for (var m = 0; m < 40; m++) x.fillRect(m * 12.8, h * 0.3, 2, h * 0.17);
    x.fillStyle = '#1d4f86'; x.fillRect(0, h * 0.47, w, h * 0.06); x.fillStyle = '#8a929b'; x.fillRect(0, h * 0.53, w, h * 0.05);
    var gp = x.createLinearGradient(0, h * 0.58, 0, h); gp.addColorStop(0, '#2f8fbf'); gp.addColorStop(1, '#0b3d63'); x.fillStyle = gp; x.fillRect(0, h * 0.58, w, h * 0.42);
  } else {
    var ngt = kind === 'night', bea = kind === 'beach', top = ngt ? '#050a1a' : bea ? '#2a93ea' : '#2f86e0', hor = ngt ? '#1a2c52' : bea ? '#cfeaf5' : '#bfe3ff';
    var gs = x.createLinearGradient(0, 0, 0, h / 2); gs.addColorStop(0, top); gs.addColorStop(1, hor); x.fillStyle = gs; x.fillRect(0, 0, w, h / 2);
    if (!ngt) { var sx = w * 0.62, sy = h * 0.2, gsun = x.createRadialGradient(sx, sy, 0, sx, sy, 40); gsun.addColorStop(0, 'rgba(255,255,240,1)'); gsun.addColorStop(0.15, 'rgba(255,245,210,.8)'); gsun.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = gsun; x.fillRect(sx - 40, sy - 40, 80, 80); }
    else { x.fillStyle = '#fff6d8'; [[0.12, 0.3], [0.38, 0.3], [0.62, 0.3], [0.88, 0.3]].forEach(function (q) { x.beginPath(); x.arc(q[0] * w, q[1] * h, 6, 0, 7); x.fill(); }); }
    var gg = x.createLinearGradient(0, h / 2, 0, h); gg.addColorStop(0, ngt ? '#1c2a3a' : bea ? '#d9c79c' : '#6f8f64'); gg.addColorStop(0.15, ngt ? '#0e3550' : '#2f8fbf'); gg.addColorStop(1, ngt ? '#06182a' : '#0b3d63'); x.fillStyle = gg; x.fillRect(0, h / 2, w, h / 2);
  }
  var t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.encoding = THREE.sRGBEncoding;
  envCache[kind] = pmrem.fromEquirectangular(t).texture; t.dispose(); return envCache[kind];
}
// gradas sencillas
var standBoxes = [];
for (var sd = -1; sd <= 1; sd += 2) for (var gi = 0; gi < 5; gi++) { var sb = box(HL * 2 + 10, 0.6 + gi * 0.6, 1.1, 0, (0.6 + gi * 0.6) / 2 + 0.3, sd * (HW + 6.2 + gi * 1.1), gi % 2 ? 0x34508a : 0x2c4478); sb.userData.alt = gi % 2; standBoxes.push(sb); }
function applyScene(kind) { var info = env.setScene(kind); scene.environment = envTexFor(info.kind); env.hemi.intensity *= 0.7; if (info.kind === 'indoor') { env.sun.position.set(6, 30, 10); env.sun.intensity = 1.5; scene.fog = new THREE.Fog(0x7d8fa3, 40, 150); } if (typeof SFX !== 'undefined') SFX.setScene(kind); curSeats = kind === 'beach' ? beachSeats() : seats; standBoxes.forEach(function (b) { b.visible = kind !== 'beach'; if (b.material && b.material.color && b.material.color.setHex) b.material.color.setHex(info.stand[b.userData.alt]); }); if (renderer.setClearColor) renderer.setClearColor(scene.background); updateCrowd(0); return info; }
var curSeats = null, _bSeats = null;
// en la playa el público está sentado en toallas en la arena
function beachSeats() { if (!_bSeats) _bSeats = seats.map(function (s, i) { var sp = (env.beachSpots || [])[i]; return sp ? { x: sp.x, y: sp.y, z: sp.z, ph: s.ph, sz: 0.78 } : { x: 0, y: -60, z: 0, ph: 0, sz: 1 }; }); return _bSeats; }
// público en las gradas
var seats = [];
[-1, 1].forEach(function (sd) { for (var gi = 0; gi < 5; gi++) { var top = 0.9 + 0.6 * gi, z = sd * (HW + 6.2 + gi * 1.1); for (var x = -19; x <= 19.01; x += 0.85) if (Math.random() < 0.88) seats.push({ x: x + (Math.random() - 0.5) * 0.25, y: top, z: z + (Math.random() - 0.5) * 0.2, ph: Math.random() * 6.28, sz: 0.9 + Math.random() * 0.25 }); } });
var crowdB = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.19, 0.2, 4, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), seats.length);
var crowdH = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), seats.length);
crowdB.frustumCulled = false; crowdH.frustumCulled = false; scene.add(crowdB); scene.add(crowdH);
var dummy = new THREE.Object3D(), crowdEx = 0, crowdFrame = 0;
function recolorCrowd(c0, c1) {
  var neutral = [0x3a3f4b, 0x59606e, 0xb0b6c2, 0x7a4f35, 0xd9d3c4, 0x2d5f8a, 0xa84a4a], skins = [0xe8b894, 0xd39a72, 0x9a6a48, 0xf0c8a8];
  for (var i = 0; i < seats.length; i++) {
    var r = Math.random(), col = r < 0.42 ? c0 : r < 0.64 ? c1 : neutral[Math.floor(Math.random() * neutral.length)];
    crowdB.setColorAt(i, new THREE.Color(col)); crowdH.setColorAt(i, new THREE.Color(skins[Math.floor(Math.random() * skins.length)]));
  }
  if (crowdB.instanceColor) crowdB.instanceColor.needsUpdate = true; if (crowdH.instanceColor) crowdH.instanceColor.needsUpdate = true;
}
function updateCrowd(tt) {
  for (var i = 0; i < seats.length; i++) {
    var s = (curSeats || seats)[i], j = crowdEx > 0 ? Math.abs(Math.sin(tt * 9 + s.ph)) * 0.32 * Math.min(1, crowdEx) : 0, idle = Math.sin(tt * 1.4 + s.ph) * 0.015;
    dummy.position.set(s.x, s.y + 0.28 * s.sz + j + idle, s.z); dummy.scale.set(1, s.sz, 1); dummy.updateMatrix(); crowdB.setMatrixAt(i, dummy.matrix);
    dummy.position.set(s.x, s.y + 0.55 * s.sz + 0.17 + j + idle, s.z); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); crowdH.setMatrixAt(i, dummy.matrix);
  }
  crowdB.instanceMatrix.needsUpdate = true; crowdH.instanceMatrix.needsUpdate = true;
}
recolorCrowd(0xffffff, 0x1e3a8a); updateCrowd(0);
var fx = GFX.buildFx(scene), _hp = new THREE.Vector3();
// ---------- ajustes: calidad gráfica, velocidad inicial (guardados en el móvil) ----------
var SET = (function () { var d = { q: 'alta', speed: 1 }; try { var o = JSON.parse(localStorage.getItem('wm3d_set') || '{}'); for (var k in o) d[k] = o[k]; } catch (e) {} return d; })();
function saveSet() { try { localStorage.setItem('wm3d_set', JSON.stringify(SET)); } catch (e) {} }
var fxMul = 1;
(function () { var sp = fx.splash, fo = fx.foam; fx.splash = function (x, z, n, p) { sp(x, z, Math.max(1, Math.round(n * fxMul)), p); }; fx.foam = function (x, z, sz) { if (Math.random() < fxMul) fo(x, z, sz); }; })();
function applyQuality() {
  var q = SET.q, dpr = window.devicePixelRatio || 1;
  var shs = q === 'alta' ? 2048 : 1024, sl = env.sun; sl.castShadow = q !== 'baja'; if (sl.shadow.mapSize.x !== shs) { sl.shadow.mapSize.set(shs, shs); if (sl.shadow.map) { sl.shadow.map.dispose(); sl.shadow.map = null; } }
  renderer.setPixelRatio(q === 'alta' ? Math.min(dpr, 2) : q === 'media' ? Math.min(dpr, 1.35) : 1); resize();
  var n = q === 'baja' ? Math.floor(seats.length * 0.45) : q === 'media' ? Math.floor(seats.length * 0.75) : seats.length; crowdB.count = n; crowdH.count = n;
  fxMul = q === 'baja' ? 0.4 : q === 'media' ? 0.7 : 1;
}
// balón
var ballTex = GFX.cvTex(256, 128, function (x, w, h) { x.fillStyle = '#f4d21a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#a07a00'; x.lineWidth = 5; for (var i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.bezierCurveTo(i * 32 + 14, h * 0.33, i * 32 - 14, h * 0.66, i * 32, h); x.stroke(); } x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke(); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(0, 0, w, 20); });
var ballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 28, 20), new THREE.MeshPhysicalMaterial({ map: PLAYER2.ballTexture(), roughness: 0.42, metalness: 0.0, clearcoat: 0.6, clearcoatRoughness: 0.25 })); ballMesh.castShadow = true;
// estela del balón en los tiros fuertes
var trail = [], trailHist = []; for (var ti0 = 0; ti0 < 7; ti0++) { var tm0 = new THREE.Mesh(new THREE.SphereGeometry(0.15 - ti0 * 0.012, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0, depthWrite: false })); scene.add(tm0); trail.push(tm0); }
var _bAx = new THREE.Vector3(), _bPrev = { x: 0, y: 0, z: 0 };
scene.add(ballMesh);
var ballShadow = new THREE.Mesh(new THREE.CircleGeometry(0.15, 10), new THREE.MeshBasicMaterial({ color: 0x063a66, transparent: true, opacity: 0.5 }));
ballShadow.rotation.x = -Math.PI / 2; scene.add(ballShadow);
var ballPos = { x: 0, y: 0.2, z: 0 };
var ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 20), new THREE.MeshBasicMaterial({ color: 0xffe14a, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; ring.visible = false; scene.add(ring);

// árbitros
var refs = [];
[-1, 1].forEach(function (sd) {
  var g = new THREE.Group();
  var t = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.3), mat(0xf5f5f5)); t.position.y = 1.15; g.add(t);
  var l = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.8, 0.26), mat(0x20242c)); l.position.y = 0.45; g.add(l);
  var h = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat(0xe3b08f)); h.position.y = 1.7; g.add(h);
  g.position.set(0, 0.3, sd * (HW + 1.4)); scene.add(g); refs.push(g);
});
function updateRefs(m, tt) { refs.forEach(function (g, i) { var tx = clamp(m.ball.x * 0.85, -HL + 2, HL - 2); g.position.x += (tx - g.position.x) * 0.03; g.position.y = 0.3 + Math.abs(Math.sin(tt * 3 + i)) * 0.03; g.rotation.y = Math.atan2(m.ball.x - g.position.x, m.ball.z - g.position.z); }); }

// banquillos
var benchLabels = [], coaches = [];
[-1, 1].forEach(function (sd, ti) {
  var bx = sd * 9.7, bz = -(HW + 3.6);
  box(5.8, 0.3, 0.7, bx, 0.45, bz, 0x4a4f5c); box(5.8, 0.9, 0.15, bx, 0.95, bz - 0.4, 0x2f3340);
  var c = document.createElement('canvas'); c.width = 256; c.height = 48; var t = new THREE.CanvasTexture(c);
  var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); sp.scale.set(4, 0.75, 1); sp.position.set(bx, 2.3, bz - 0.2); sp.renderOrder = 6; scene.add(sp);
  benchLabels.push({ c: c, t: t });
  var g = new THREE.Group(), shirt = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 0.3), mat(0xffffff)); shirt.position.y = 1.2; g.add(shirt);
  var lg = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.85, 0.26), mat(0x20242c)); lg.position.y = 0.45; g.add(lg);
  var hd = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat(0xe3b08f)); hd.position.y = 1.75; g.add(hd);
  g.position.set(bx + sd * -3.6, 0.3, -(HW + 2.4)); scene.add(g); coaches.push({ g: g, shirt: shirt });
});
function setBenchLabels(m) {
  benchLabels.forEach(function (b, i) { var x = b.c.getContext('2d'); x.clearRect(0, 0, 256, 48); x.fillStyle = 'rgba(8,24,44,.8)'; x.fillRect(0, 0, 256, 48); x.fillStyle = '#fff'; x.font = 'bold 22px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BANQUILLO · ' + m.t[i].name.slice(0, 18), 128, 25); b.t.needsUpdate = true; });
  coaches.forEach(function (c, i) { if (c.shirt.material && c.shirt.material.color && c.shirt.material.color.setHex) c.shirt.material.color.setHex(m.t[i].clubColor); });
}

// ---------- jugadores ----------
var views = {}, WATER_SINK = -0.2;   // el jugador flota hundido hasta el pecho   // id -> {g, armL, armR, ph}
function drawNum(cv, n, bg, exc) {
  var x = cv.getContext('2d'); x.clearRect(0, 0, 64, 64);
  x.fillStyle = 'rgba(0,0,0,0.55)'; x.beginPath(); x.arc(32, 28, 24, 0, 6.3); x.fill(); x.lineWidth = 4; x.strokeStyle = bg; x.stroke();
  x.fillStyle = '#fff'; x.font = 'bold 30px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 32, 31);
  for (var i = 0; i < exc; i++) { x.fillStyle = exc >= 3 ? '#ff3b3b' : exc === 2 ? '#ff9a2e' : '#ffd23f'; x.beginPath(); x.arc(32 + (i - (exc - 1) / 2) * 13, 58, 5, 0, 6.3); x.fill(); x.strokeStyle = '#000'; x.lineWidth = 1.5; x.stroke(); }
}
var wakeTex = (function () { var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'); var gr = x.createRadialGradient(64, 64, 18, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.45, 'rgba(255,255,255,.55)'); gr.addColorStop(0.62, 'rgba(255,255,255,.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); for (var i = 0; i < 260; i++) { var a = Math.random() * 6.283, r = 30 + Math.random() * 26; x.fillStyle = 'rgba(255,255,255,' + Math.random() * 0.35 + ')'; x.fillRect(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 2, 2); } return new THREE.CanvasTexture(c); })();
var wakeGeo = new THREE.PlaneGeometry(1.5, 1.5), wakeMat = new THREE.MeshBasicMaterial({ map: wakeTex, color: 0xffffff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
function buildPlayer(p, team) {
  var skins = [0xe0ab84, 0xcf9467, 0xa06a45, 0x6e4128], skin = skins[p.id % 4], cap = p.role === 'POR' ? 0xe02020 : team.color;
  var capAlt = p.role === 'POR' ? 0x8a1010 : (team.idx === 0 ? 0xdc2626 : 0x1d4ed8); if (WP.cdist(cap, capAlt) < 160) capAlt = 0xffffff;
  var r = (window.PLAYER3 || PLAYER2).makePlayer({ skin: skin, suit: team.idx === 0 ? 0x1b2f7a : 0xf0f0f5, suitAlt: team.idx === 0 ? 0xffffff : 0x1d4ed8, cap: cap, capAlt: capAlt, gk: p.role === 'POR', num: p.num });
  r.body.position.y = WATER_SINK;
  r.g.traverse(function (o) { if (o.isMesh && o !== r.rim) { o.castShadow = true; o.receiveShadow = true; } });
  var g = r.g;
  var ncv = document.createElement('canvas'); ncv.width = ncv.height = 64; drawNum(ncv, p.num, hex(team.color), 0); var ntex = srgbTex(new THREE.CanvasTexture(ncv));
  var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ntex, depthTest: false, transparent: true }));
  sp.scale.set(0.36, 0.36, 1); sp.position.y = 1.05; sp.renderOrder = 5; g.add(sp);
  var wake = new THREE.Mesh(wakeGeo, wakeMat); wake.rotation.x = -Math.PI / 2; wake.visible = false; scene.add(wake);
  scene.add(g);
  return { numCv: ncv, numTex: ntex, numBg: hex(team.color), excShown: 0, g: g, body: r.body, head: r.head, armL: r.armL, armR: r.armR, elbL: r.elbL, elbR: r.elbR, handL: r.handL, handR: r.handR, legL: r.legL, legR: r.legR, kneeL: r.kneeL, kneeR: r.kneeR, sync: r.sync, rim: r.rim, stroke: Math.random() * 6, lastSeg: 0, foamT: 0, ph: Math.random() * 6, wake: wake };
}
function buildAll() {
  for (var id in views) { scene.remove(views[id].g); scene.remove(views[id].wake); } views = {};
  S.match.t.forEach(function (t) { t.players.forEach(function (p) { views[p.id] = buildPlayer(p, t); }); });
}

// ---------- cámara ----------
var cam = { yaw: 0, pitch: 0.58, dist: 25, tx: 0, ty: 0, tz: 0, goalYaw: 0, goalPitch: 0.62, goalDist: 30 };
function setView(v) {
  S.view = v; var b = document.querySelectorAll('#views .btn'); for (var i = 0; i < b.length; i++) b[i].classList.toggle('on', b[i].dataset.v === v);
  if (v === 'top') { cam.goalPitch = 1.5; cam.goalYaw = 0; cam.goalDist = 36; }
  if (v === 'side') { cam.goalPitch = 0.36; cam.goalYaw = 0; cam.goalDist = 27; }
  if (v === 'free') { cam.goalPitch = 0.58; cam.goalYaw = 0; cam.goalDist = 25; }
  if (v === 'ball') { cam.goalPitch = 0.5; cam.goalDist = 14; }
  if (v === 'player') { cam.goalPitch = 0.45; cam.goalDist = 9; }
  if (v === 'pk') { cam.goalPitch = 0.33; cam.goalDist = 15; }
}
function followTarget() {
  var m = S.match; if (!m) return { x: 0, z: 0 };
  if (S.view === 'ball') return { x: m.ball.x, z: m.ball.z };
  if (S.view === 'pk' && (m.pk || m.pen)) { var pc = m.pen || (m.pk && m.pk.cur); return { x: pc ? pc.d * (WP.HL - 4) : 0, z: 0 }; }
  if (S.view === 'player') {
    var p = S.sel || m.ball.owner || m.t[S.userTeam].field[1], vw = views[p.id]; return vw ? { x: vw.g.position.x, z: vw.g.position.z } : { x: p.x, z: p.z };
  }
  return { x: 0, z: 0 };
}
function updateCam(dt) {
  if (window.__dbgCam && S.match && !S.intro) {   // cámara de depuración (solo pruebas)
    var dc = window.__dbgCam, m0 = S.match, all = m0.t[0].field.concat(m0.t[1].field), pk = null;
    if (dc.pick === 'holder') pk = m0.ball.owner; else all.forEach(function (q) { var s0 = Math.hypot(q.vx, q.vz); if (q.out || q.role === 'POR') return; if (!pk || (dc.pick === 'swimmer' ? s0 > Math.hypot(pk.vx, pk.vz) : s0 < Math.hypot(pk.vx, pk.vz))) pk = q; });
    if (pk && dc.keep && dc.cur && !dc.cur.out) pk = dc.cur; dc.cur = pk;
    if (pk && views[pk.id]) { var gv = views[pk.id].g.position, an = (pk.head || 0) + (dc.yaw || 0.6); camera.position.set(gv.x + Math.sin(an) * dc.dist, dc.h, gv.z + Math.cos(an) * dc.dist); camera.lookAt(gv.x, dc.ly || 0.1, gv.z); return; }
  }
  if (S.intro && S.match) {   // cámara que gira despacio alrededor de la piña
    var it = S.intro, ang = it.t * 0.32 + (it.team === 0 ? 0.6 : 2.4), R = 4.6;
    camera.position.set(it.cx + Math.cos(ang) * R, 2.1, Math.sin(ang) * R); camera.lookAt(it.cx, 0.45, 0); return;
  }
  if (S.replay && S.match) {   // cámara de TV detrás de la portería, algo ladeada, siguiendo el balón
    var r = S.replay, b = S.match.ball, sx = r.gx > 0 ? 1 : -1, k2 = Math.min(1, dt * 3);
    if (!r.cam) r.cam = { x: r.gx + sx * 3.2, y: 3.4, z: (b.z >= 0 ? -1 : 1) * 6.5, lx: b.x, lz: b.z };
    r.cam.lx += (b.x - r.cam.lx) * k2; r.cam.lz += (b.z - r.cam.lz) * k2;
    camera.position.set(r.cam.x, r.cam.y, r.cam.z); camera.lookAt(r.cam.lx, 0.6, r.cam.lz); return;
  }
  if (S.view === 'pk' && S.match) { var pcm = S.match.pen || (S.match.pk && S.match.pk.cur); if (pcm) cam.goalYaw = pcm.d > 0 ? -1.3 : 1.3; }
  var f = followTarget(), k = Math.min(1, dt * 6);
  cam.tx += (f.x - cam.tx) * k; cam.tz += (f.z - cam.tz) * k;
  cam.yaw += (cam.goalYaw - cam.yaw) * k; cam.pitch += (cam.goalPitch - cam.pitch) * k; cam.dist += (cam.goalDist - cam.dist) * k;
  var cp = Math.cos(cam.pitch);
  camera.position.set(cam.tx + Math.sin(cam.yaw) * cp * cam.dist, Math.sin(cam.pitch) * cam.dist, cam.tz + Math.cos(cam.yaw) * cp * cam.dist);
  camera.lookAt(cam.tx, 0, cam.tz);
}
var ptrs = {}, pinch0 = 0, down = null, bvec = new THREE.Vector3();
canvas.addEventListener('pointerdown', function (e) {
  canvas.setPointerCapture(e.pointerId); ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
  down = { x: e.clientX, y: e.clientY, t: Date.now(), moved: false, n: Object.keys(ptrs).length };
  var ids = Object.keys(ptrs); if (ids.length === 2) { var a = ptrs[ids[0]], b = ptrs[ids[1]]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); }
});
canvas.addEventListener('pointermove', function (e) {
  var p = ptrs[e.pointerId]; if (!p) return;
  var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  var ids = Object.keys(ptrs);
  if (ids.length === 1) {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.moved = true;
    if (down && down.moved) {
      cam.goalYaw -= dx * 0.006; cam.goalPitch = clamp(cam.goalPitch + dy * 0.005, 0.12, 1.5);
      if (S.view === 'top' || S.view === 'side') { S.view = 'free'; var bb = document.querySelectorAll('#views .btn'); for (var i = 0; i < bb.length; i++) bb[i].classList.toggle('on', bb[i].dataset.v === 'free'); }
    }
  } else if (ids.length === 2) {
    var a = ptrs[ids[0]], b = ptrs[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinch0 > 0) cam.goalDist = clamp(cam.goalDist * pinch0 / d, 5, 60); pinch0 = d; if (down) down.moved = true;
  }
});
function endPtr(e) {
  var wasTap = down && !down.moved && down.n === 1 && Date.now() - down.t < 350;
  delete ptrs[e.pointerId]; pinch0 = 0;
  if (wasTap && Object.keys(ptrs).length === 0) pickPlayer(e.clientX, e.clientY);
  if (Object.keys(ptrs).length === 0) down = null;
}
canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);
canvas.addEventListener('wheel', function (e) { cam.goalDist = clamp(cam.goalDist + e.deltaY * 0.02, 5, 60); e.preventDefault(); }, { passive: false });
function wrapA(a) { a = a % 6.2832; if (a > 3.1416) a -= 6.2832; if (a < -3.1416) a += 6.2832; return a; }
function rnd(a, b) { return a + Math.random() * (b - a); }
function dist2(a, b) { var dx = a.x - b.x, dz = a.z - b.z; return Math.sqrt(dx * dx + dz * dz); }
function pickPlayer(px, py) {
  var m = S.match; if (!m) return; var best = 46, bp = null, v = new THREE.Vector3();
  m.t.forEach(function (t) { t.players.forEach(function (p) { var vw = views[p.id]; if (!vw || !vw.g.visible) return; v.set(vw.g.position.x, vw.g.position.y + 0.5, vw.g.position.z).project(camera); var sx = (v.x * 0.5 + 0.5) * window.innerWidth, sy = (-v.y * 0.5 + 0.5) * window.innerHeight; var d = Math.hypot(sx - px, sy - py); if (v.z < 1 && d < best) { best = d; bp = p; } }); });
  S.sel = bp; if (bp) { if (bp.onField) setView('player'); toast(bp.name + ' · ' + bp.role + ' · ' + (bp.hand === 'D' ? 'diestro' : 'zurdo') + (bp.onField ? '' : ' · banquillo') + ' · Lanz ' + bp.a.sho + ' Pase ' + bp.a.pas + ' Def ' + bp.a.def + ' Forma ' + Math.round((1 - bp.fat) * 100) + '%'); }
}

// ---------- sonido ----------
function beep(f, d, type) {
  try {
    if (!S.audio) S.audio = new (window.AudioContext || window.webkitAudioContext)();
    var a = S.audio, o = a.createOscillator(), g = a.createGain(); o.type = type || 'square'; o.frequency.value = f;
    g.gain.value = 0.06; o.connect(g); g.connect(a.destination); o.start(); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + d); o.stop(a.currentTime + d);
  } catch (e) {}
}

// ---------- HUD ----------
var tickerEl = $('ticker'), toastT = 0;
function toast(t) { addTicker(t, '#9fd0ff'); }
function addTicker(t, col) {
  var d = document.createElement('div'); d.textContent = t; if (col) d.style.color = col; tickerEl.appendChild(d);
  while (tickerEl.children.length > 4) tickerEl.removeChild(tickerEl.firstChild);
}
function onEvent(e) {
  var tm = e.team >= 0 ? S.match.t[e.team] : null, col = tm ? hex(bright(tm.color)) : '#fff';
  var mn = Math.floor(e.time / 60);
  if (e.type === 'tiro') return;
  if (!(e.pk && e.type === 'gol')) addTicker((e.period ? 'C' + e.period + ' ' : '') + e.text, col);
  sfxEvent(e);
  if (e.type === 'gol' && !e.pk && S.match && !S.match.pkMode) queueReplay(e);
  if (e.type === 'gol') { crowdEx = 2.6; S.celeb = { team: e.team, until: performance.now() / 1000 + 2.8 }; var gd = e.team === 0 ? 1 : -1; fx.splash(gd * (WP.HL - 0.3), 0, 22, 1.5); fx.confetti(0, 8, 0, 90, [tm.color, 0xffffff, 0xffd23f]); showGoal(tm); }
  if (e.type === 'penaltis') setView('pk'); if ((e.type === 'parada' || e.type === 'tiro' || e.type === 'fuera' || e.type === 'bloqueo') && S.match) fx.splash(S.match.ball.x, S.match.ball.z, e.type === 'tiro' ? 4 : 10, 0.8);
  if (e.type === 'descanso') setTimeout(function () { if (S.match && S.match.breakActive) setPanel(true); }, 0);
  if (e.type === 'final') endMatch();
}
// ---------- sonido: cada suceso del partido tiene su efecto (sfx.js) ----------
function sfxEvent(e) {
  if (typeof SFX === 'undefined') return; var mine = e.team === S.userTeam;
  switch (e.type) {
    case 'pitido': SFX.whistle(true); break;
    case 'falta': SFX.whistle(false); break;
    case 'exclusion': case 'expulsion': case 'penalti': SFX.whistle(true); if (!mine && e.team >= 0) setTimeout(function () { SFX.boo(); }, 400); break;
    case 'periodo': case 'final': case 'descanso': SFX.horn(true); break;
    case 'sirena': SFX.shot(); break;
    case 'tiro': SFX.shot(); break;
    case 'gol': SFX.net(); setTimeout(function () { SFX.roar(mine || e.team === 0); if (!(mine || e.team === 0)) SFX.boo(); }, 120); break;
    case 'parada': SFX.save(); SFX.ooh(); break;
    case 'fuera': if (Math.random() < 0.3) SFX.post(); SFX.ooh(); break;
    case 'bloqueo': SFX.splash(0.8); break;
    case 'pk': if (/GOL|gol/.test(e.text)) { SFX.net(); SFX.roar(false); } else if (/[Pp]arada|fuera|Fuera/.test(e.text)) SFX.ooh(); break;
    case 'aviso': SFX.tick(); break;
  }
}
// ---------- repeticiones: se guarda el último tramo de juego y, tras cada gol, se vuelve a ver a cámara lenta ----------
var repBuf = [], REP_SEC = 3.6;
function recordFrame(m) {
  if (m.pen && m.pen.ph === 'choose') { repBuf = []; return; }   // el penalti se repite desde que se coloca el lanzador
  if (S.replay || m.pauseT > 0 || m.pkMode || m.phase === 'start') return;
  var ps = []; for (var t = 0; t < 2; t++) m.t[t].field.forEach(function (p) { ps.push([p, p.x, p.z, p.head, p.vx, p.vz, p.mv || 0]); });
  var fl = m.ball.fl; repBuf.push({ t: m.time, ps: ps, b: [m.ball.x, m.ball.y, m.ball.z], own: m.ball.owner, fl: fl ? { kind: fl.kind, t: fl.t, dur: fl.dur, from: fl.from, tx: fl.tx, tz: fl.tz, res: fl.res } : null });
  while (repBuf.length > 2 && repBuf[repBuf.length - 1].t - repBuf[0].t > REP_SEC) repBuf.shift();
}
function queueReplay(e) {
  var fr = repBuf; repBuf = []; if (fr.length < 6 || S.noReplay) return;
  var last = fr[fr.length - 1], d = e.team === 0 ? 1 : -1, gx = d * WP.HL, n = 18, bz = last.fl ? last.fl.tz : last.b[2];
  for (var i = 1; i <= n; i++) { var k = i / n; fr.push({ t: last.t + k * 0.6, ps: last.ps, b: [last.b[0] + (gx + d * 0.55 - last.b[0]) * Math.min(1, k * 2), Math.max(0.15, last.b[1] * (1 - k)), last.b[2] + (bz - last.b[2]) * Math.min(1, k * 2)], own: null, fl: null }); }
  S.replayQ = { frames: fr, gx: gx, at: performance.now() + 1300, scorer: e.scorer };
}
function liveSnap(m) { var ps = []; for (var t = 0; t < 2; t++) m.t[t].field.forEach(function (p) { ps.push([p, p.x, p.z, p.head, p.vx, p.vz, p.mv || 0]); }); return { ps: ps, b: [m.ball.x, m.ball.y, m.ball.z], own: m.ball.owner, fl: m.ball.fl }; }
function applySnap(m, f) { f.ps.forEach(function (r) { var p = r[0]; p.x = r[1]; p.z = r[2]; p.head = r[3]; p.vx = r[4]; p.vz = r[5]; p.mv = r[6]; }); m.ball.x = f.b[0]; m.ball.y = f.b[1]; m.ball.z = f.b[2]; m.ball.owner = f.own; m.ball.fl = f.fl; }
var repEl = document.createElement('div'); repEl.id = 'replay'; repEl.innerHTML = '<div class="rp-tag"><i></i>REPETICIÓN</div><button class="btn" id="rpSkip">Saltar ▶▶</button>'; repEl.style.display = 'none'; (document.getElementById('hud') || document.body).appendChild(repEl);
(function () {
  var sk = document.getElementById('rpSkip'); if (sk) sk.onclick = function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); endReplay(S.match); };
  try { S.noReplay = localStorage.getItem('wm3d_norep') === '1'; } catch (e) {}
  var ctrlRow = document.querySelector('#ctrl .row:last-child');
  if (ctrlRow && typeof SFX !== 'undefined') { var bs = document.createElement('button'); bs.className = 'btn'; bs.id = 'bSnd'; bs.textContent = SFX.isMuted() ? '🔇' : '🔊'; bs.onclick = function () { SFX.unlock(); SFX.setMuted(!SFX.isMuted()); bs.textContent = SFX.isMuted() ? '🔇' : '🔊'; }; ctrlRow.insertBefore(bs, ctrlRow.firstChild); }
  var pc = document.querySelector('#pause .card');
  if (pc) { var pr = document.createElement('p'), br = document.createElement('button'); br.className = 'btn'; br.id = 'pRep'; function lab() { br.textContent = 'Repeticiones de gol: ' + (S.noReplay ? 'No' : 'Sí'); } lab();
    br.onclick = function () { S.noReplay = !S.noReplay; try { localStorage.setItem('wm3d_norep', S.noReplay ? '1' : '0'); } catch (e) {} lab(); }; pr.appendChild(br); pc.insertBefore(pr, pc.lastElementChild); }
  try { S.noIntro = localStorage.getItem('wm3d_nointro') === '1'; } catch (e) {}
  if (pc) { var pr2 = document.createElement('p'), bi = document.createElement('button'); bi.className = 'btn'; function lab2() { bi.textContent = 'Presentación de equipos: ' + (S.noIntro ? 'No' : 'Sí'); } lab2();
    bi.onclick = function () { S.noIntro = !S.noIntro; try { localStorage.setItem('wm3d_nointro', S.noIntro ? '1' : '0'); } catch (e) {} lab2(); }; pr2.appendChild(bi); pc.insertBefore(pr2, pc.lastElementChild); }
  if (document.addEventListener && typeof SFX !== 'undefined') document.addEventListener('visibilitychange', function () { if (document.hidden) SFX.pause(); else SFX.resume(); });
})();
function startReplay(m) {
  var q = S.replayQ; S.replayQ = null; if (!q || !m) return;
  S.replay = { frames: q.frames, gx: q.gx, rt: q.frames[0].t, live: liveSnap(m), i: 0 }; repEl.style.display = 'block'; acc = 0;
}
function endReplay(m) {
  if (!S.replay) return; if (m) applySnap(m, S.replay.live); S.replay = null; repEl.style.display = 'none'; acc = 0;
  if (S.celeb) S.celeb.until = performance.now() / 1000 + 2.4;
}
function stepReplay(m, dt) {
  var r = S.replay; r.rt += dt * 0.5; var fr = r.frames; while (r.i < fr.length - 2 && fr[r.i + 1].t <= r.rt) r.i++;
  if (r.rt > fr[fr.length - 1].t + 0.35) { endReplay(m); return; }
  var a = fr[r.i], b = fr[Math.min(fr.length - 1, r.i + 1)], k = b.t > a.t ? clamp((r.rt - a.t) / (b.t - a.t), 0, 1) : 0;
  a.ps.forEach(function (ra, j) { var rb = b.ps[j] && b.ps[j][0] === ra[0] ? b.ps[j] : ra, p = ra[0]; p.x = ra[1] + (rb[1] - ra[1]) * k; p.z = ra[2] + (rb[2] - ra[2]) * k; p.head = ra[3] + wrapA(rb[3] - ra[3]) * k; p.vx = ra[4]; p.vz = ra[5]; p.mv = ra[6]; });
  m.ball.x = a.b[0] + (b.b[0] - a.b[0]) * k; m.ball.y = a.b[1] + (b.b[1] - a.b[1]) * k; m.ball.z = a.b[2] + (b.b[2] - a.b[2]) * k; m.ball.owner = a.own; m.ball.fl = a.fl;
}
function showGoal(tm) {
  var g = $('goal'); g.innerHTML = '¡GOL!<div style="font-size:22px">' + tm.name + '</div>'; g.style.color = hex(tm.color === 0x111827 ? 0xffffff : tm.color); g.style.display = 'block';
  clearTimeout(showGoal.t); showGoal.t = setTimeout(function () { g.style.display = 'none'; }, 1500);
}
function fmt(s) { s = Math.max(0, Math.floor(s)); return ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + (s % 60)).slice(-2); }
// ---- penalti en juego: ventana para elegir lanzador (solo el equipo del usuario) y cámara al penalti
var penEl = document.createElement('div'); penEl.id = 'penalty'; penEl.className = 'ov'; penEl.style.zIndex = 12; penEl.style.background = 'rgba(5,15,28,.55)'; document.body.appendChild(penEl);
function penCheck(m) {
  var c = m.pen;
  if (c && !S.penOn) { S.penOn = true; S.penView = S.view; setView('pk'); }
  if (!c && S.penOn) { S.penOn = false; S.penShownFor = null; penEl.style.display = 'none'; if (S.penView && S.penView !== 'pk') setView(S.penView); S.penView = null; }
  if (c && c.ph === 'choose' && !c.auto) {
    if (S.penShownFor !== c) {
      S.penShownFor = c; var best = m.penBest(), rows = c.options.slice().sort(function (a, b) { return b.a.sho - a.a.sho; }).map(function (p) {
        var fresh = Math.round((1 - p.fat) * 100), sho = Math.round(p.a.sho * (1 - 0.15 * p.fat));
        return '<button class="btn pn' + (p === best ? ' rec' : '') + '" data-id="' + p.id + '"><span class="num" style="background:' + hex(m.t[c.team].color) + '">' + (p.num || '') + '</span><span class="pnm">' + p.name + (p.role ? ' <small>' + p.role + '</small>' : '') + (p === best ? ' ★' : '') + '</span><span class="pst">Tiro <b>' + sho + '</b></span><span class="pst">Frescura <b>' + fresh + '%</b></span></button>';
      }).join('');
      penEl.innerHTML = '<div class="card" style="min-width:min(520px,92vw)"><h2 style="margin:0 0 4px">¡Penalti a favor!</h2><div style="opacity:.8;font-size:13px;margin-bottom:8px">Falta de ' + c.def.name + ' (' + m.t[c.def.team].name + ', excluido). Elige quién lo lanza · portero rival: ' + c.gk.name + ' (' + Math.round(c.gk.a.gk) + ')</div><div class="pnl">' + rows + '</div></div>';
      var bs = penEl.querySelectorAll('.pn'); for (var i = 0; i < bs.length; i++) bs[i].onclick = (function (b) { return function () { var mm = S.match; if (mm && mm.pen) { mm.penTake(b.getAttribute('data-id')); penEl.style.display = 'none'; } }; })(bs[i]);
    }
    penEl.style.display = 'flex';
  } else if (S.penShownFor !== c || !c || c.ph !== 'choose') penEl.style.display = 'none';
}
function updateHud() {
  var m = S.match; if (!m) return; penCheck(m);
  var rem = Math.max(0, m.qLen - (m.time - (m.period - 1) * m.PERIOD) * m.K);
  // marcador y reloj físicos (centro del campo) y relojes de posesión junto a los banquillos
  env.setScore({ a: m.t[0].name, b: m.t[1].name, sa: m.score[0], sb: m.score[1], ca: hex(m.t[0].color), cb: hex(m.t[1].color), q: Math.min(4, m.period), clockS: Math.ceil(rem), clock: fmt(rem), pk: m.pkMode && m.pk ? m.pk.score : null });
  var live = !m.pkMode && !m.finished && !m.breakActive, secs = m.phase === 'start' ? 30 : Math.max(0, Math.ceil(30 - m.possT * m.K));
  env.setShotClock(Math.min(30, secs), m.poss >= 0 ? hex(m.t[m.poss].color) : '#888888', live);
  // marcador de reserva en pantalla: solo aparece si el marcador físico no se ve desde la cámara
  $('sA').textContent = m.t[0].name; $('sB').textContent = m.t[1].name; $('sS').textContent = m.score[0] + ' – ' + m.score[1];
  $('sC').textContent = m.pkMode && m.pk ? 'Penaltis ' + m.pk.score[0] + '–' + m.pk.score[1] : 'C' + Math.min(4, m.period) + ' · ' + fmt(rem);
  if (m.pkMode && m.pk) {
    var mk = function (a) { return a.map(function (x) { return x ? '✔' : '✖'; }).join(' '); };
    $('sE').textContent = m.t[0].name.slice(0, 12) + ': ' + mk(m.pk.marks[0]) + '   |   ' + m.t[1].name.slice(0, 12) + ': ' + mk(m.pk.marks[1]);
    return;
  }
  var ex = [0, 1].map(function (t) { return m.t[t].field.filter(function (p) { return p.out; }).length; });
  $('sE').textContent = m.phaseLabel() + '   ' + (ex[0] ? m.t[0].name.split(' ')[1] + ' con ' + (7 - ex[0]) + ' ' : '') + (ex[1] ? m.t[1].name.split(' ')[1] + ' con ' + (7 - ex[1]) : '');
  $('tT').textContent = 'Tiempo muerto (' + m.t[S.userTeam].timeouts + ')'; $('tT').disabled = m.t[S.userTeam].timeouts <= 0;
}

// ---------- paneles ----------
function setPanel(open) {
  S.panel = open; $('tactics').style.display = open ? 'flex' : 'none';
  if (open) renderTactics();
}
var selOut = null;
function lumOf(c) { return 0.299 * ((c >> 16) & 255) + 0.587 * ((c >> 8) & 255) + 0.114 * (c & 255); }
function crestHtml(tm, s) {
  try { if (window.M && M.crest && tm.club && tm.club.shape) { var u = M.crest(tm.club, s * 2); if (u) return '<img class="cr" width="' + s + '" height="' + s + '" src="' + u + '">'; } } catch (e) {}
  return '<span class="tp-dot" style="width:' + s + 'px;height:' + s + 'px;background:' + hex(tm.color) + '"></span>';
}
function pipsHtml(n) { var h = ''; for (var i = 0; i < 3; i++) h += '<i class="pip' + (i < n ? ' on e' + Math.min(3, n) : '') + '"></i>'; return h; }
var TDEFS = [['individual', 'Individual', 'Un defensor por atacante. Equilibrada; sufre contra el juego de boya.'], ['zona', 'Zona', 'Bloque cerca de la portería. Pocas exclusiones, frena a la boya y facilita salir a la contra; deja tirar de fuera.'],
  ['presion', 'Presión alta', 'Marcaje pegado para robar. Más robos y contraataques, pero más exclusiones y más cansancio.'], ['conservadora', 'Conservadora', 'Repliegue y orden. Muy pocas exclusiones y frena contraataques, pero concede tiros y casi no sales a la contra.']];
var TATTS = [['posicional', 'Posicional', 'Juego paciente en formación. Sin puntos fuertes ni débiles.'], ['contraataque', 'Contraataque', 'Salir rápido al recuperar. Más contraataques; cansa más y se pierden más balones.'],
  ['boya', 'Juego de boya', 'Todo por dentro. Provoca exclusiones y penaltis; se atasca contra la zona.'], ['circulacion', 'Circulación', 'Mover el balón sin prisa. Menos pérdidas y cansancio, mejores tiros; desarma la presión.'],
  ['exterior', 'Tiro exterior', 'Lanzar desde el perímetro. Castiga la zona y el repliegue; sufre ante el marcaje individual.']];
var TPPS = [['42', '4-2', 'Dos boyas en los 2 m y cuatro tiradores en los 5 m. Fuerte por dentro.'], ['33', '3-3', 'Tres en los 2 m y tres en los 5 m. Más espacio para el tiro cruzado desde fuera.']];
function ppStat(tm) { var l = tm.ppLog && tm.ppLog[tm.pp]; return l && l.n ? '<div class="tdesc">Hoy en ' + tName(TPPS, tm.pp) + ': ' + l.g + ' goles en ' + l.n + ' superioridades</div>' : ''; }
function tName(list, v) { var o = list.filter(function (x) { return x[0] === v; })[0]; return o ? o[1] : v; }
function renderTactics() {
  var m = S.match, tm = m.t[S.userTeam], opp = m.t[1 - S.userTeam];
  var chip = m.breakActive ? ['ok', 'Descanso entre cuartos', 'cambios inmediatos'] : m.timeoutOn ? ['ok', 'Tiempo muerto', 'cambios inmediatos'] : m.window === 'gol' ? ['ok', 'Parada tras el gol', 'cambios inmediatos'] :
    ['warn', 'Juego en marcha', 'los cambios se hacen tras un gol, en el descanso o en un tiempo muerto · con un excluido ⛔ el cambio es inmediato (el suplente espera en la pared)'];
  var rem = Math.max(0, m.qLen - (m.time - (m.period - 1) * m.PERIOD) * m.K);
  $('tpHead').innerHTML = crestHtml(tm, 28) + '<h2>' + (m.breakActive ? 'Descanso' : m.timeoutOn ? 'Tiempo muerto' : 'Tácticas') + ' · ' + tm.name + '</h2><small>Cuarto ' + Math.min(4, m.period) + ' · ' + fmt(rem) + ' · vs ' + opp.name + '</small><div class="tp-score">' + m.score[0] + ' – ' + m.score[1] + '</div>';
  $('tpChip').className = 'tp-chip ' + chip[0]; $('tpChip').innerHTML = '<i class="dotc"></i><b>' + chip[1] + '</b><span>' + chip[2] + '</span>';
  $('tClose').textContent = m.breakActive ? 'Empezar cuarto ' + m.period + ' ▶' : m.timeoutOn ? 'Reanudar partido ▶' : 'Continuar partido ▶';
  var queuedOut = {}, queuedIn = {}; tm.queue.forEach(function (e) { queuedOut[e.out.id] = e; queuedIn[e.inn.id] = e; });
  // lectura del rival: qué opciones funcionan contra su táctica actual (✓ eficaz, ! arriesgada)
  var TI = WP.TACINFO || { attVsDef: {}, defVsAtt: {} }, vsAtt = TI.attVsDef[opp.def] || { good: [], bad: [] }, vsDef = TI.defVsAtt[opp.att] || { good: [], bad: [] };
  function cards(list, cur, kind) {
    var sel = list.filter(function (o) { return o[0] === cur; })[0], info = kind === 'att' ? vsAtt : kind === 'pp' ? { good: [], bad: [] } : vsDef, rivalTxt = kind === 'att' ? 'su defensa ' + tName(TDEFS, opp.def).toLowerCase() : 'su ataque ' + tName(TATTS, opp.att).toLowerCase();
    var fit = !sel ? '' : info.good.indexOf(sel[0]) >= 0 ? '<span class="fit g">✓ Eficaz contra ' + rivalTxt + '</span>' : info.bad.indexOf(sel[0]) >= 0 ? '<span class="fit b">! Arriesgada contra ' + rivalTxt + '</span>' : '';
    return '<div class="tcards">' + list.map(function (o) { var mk = info.good.indexOf(o[0]) >= 0 ? ' good' : info.bad.indexOf(o[0]) >= 0 ? ' bad' : ''; return '<button class="tcard ' + (cur === o[0] ? 'on' : '') + mk + '" data-k="' + kind + '" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div><div class="tdesc">' + (sel ? sel[2] : '') + fit + '</div>';
  }
  function prow(p, kind) {
    var energy = Math.round((1 - p.fat) * 100), col = energy < 40 ? 'r' : energy < 65 ? 'y' : 'g', tags = '', dark = lumOf(tm.color) > 150;
    if (p.out) tags += '<span class="tg tg-out">⛔ ' + Math.ceil(p.excl * m.K) + ' s</span>';
    if (p.fouledOut) tags += '<span class="tg tg-dead">ELIMINADO</span>';
    if (p.waitFor) tags += '<span class="tg tg-wait">⏳ espera junto a ' + p.waitFor.name.split(' ')[0] + '</span>';
    if (p.sub) tags += '<span class="tg tg-in">→ entra ' + p.sub.name.split(' ')[0] + '</span>';
    if (queuedOut[p.id]) tags += '<span class="tg tg-q">cambio pedido → ' + queuedOut[p.id].inn.name.split(' ')[0] + '</span>';
    if (queuedIn[p.id]) tags += '<span class="tg tg-q">entrará por ' + queuedIn[p.id].out.name.split(' ')[0] + '</span>';
    return '<div class="prow ' + (selOut === p ? 'sel' : '') + (p.out ? ' out' : '') + (p.fouledOut ? ' dead' : '') + '" data-' + kind + '="' + p.id + '"><span class="num" style="background:' + hex(tm.color) + ';color:' + (dark ? '#111' : '#fff') + '">' + p.num + '</span>' +
      '<span class="nm"><span class="l1"><b>' + p.name + '</b><small>' + p.role + ' ' + p.hand + '</small></span>' + (tags ? '<span class="tgs">' + tags + '</span>' : '') + '</span>' +
      '<span class="exc" title="Expulsiones"><span class="pips">' + pipsHtml(p.exc || 0) + '</span><i>' + (p.exc || 0) + '</i></span>' +
      '<span class="en" title="Energía"><span class="ebar"><i class="' + col + '" style="width:' + energy + '%"></i></span><small>' + energy + '</small></span></div>';
  }
  $('tBody').innerHTML =
    '<div class="tp-col"><h3>Tácticas</h3><div class="scout">Rival: defiende <b>' + tName(TDEFS, opp.def) + '</b> · ataca <b>' + tName(TATTS, opp.att) + '</b></div><div class="tgroup"><b>Defensa</b>' + cards(TDEFS, tm.def, 'def') + '</div><div class="tgroup"><b>Ataque</b>' + cards(TATTS, tm.att, 'att') + '</div><div class="tgroup tpp"><b>Superioridad 6×5</b>' + TPPS.map(function (o) { return '<button class="tcard ' + (tm.pp === o[0] ? 'on' : '') + '" data-k="pp" data-v="' + o[0] + '" title="' + o[2] + '">' + o[1] + '</button>'; }).join('') + '</div>' + ppStat(tm) + '</div>' +
    '<div class="tp-col"><h3>En el agua <small>expulsiones ●●● · energía</small></h3>' + tm.field.map(function (p) { return prow(p, 'out'); }).join('') + '</div>' +
    '<div class="tp-col"><h3>Banquillo <small>toca uno del agua y luego un suplente</small></h3>' + tm.bench.map(function (p) { return prow(p, 'in'); }).join('') + '</div>';
  var q = tm.queue.length ? '<span class="tg tg-q">⏳ ' + tm.queue.length + ' pendiente(s)</span><button class="btn" id="cancelQ">Anular</button>' : '';
  $('tpLeft').innerHTML = '<button class="btn" id="autoSub">Cambiar al más cansado</button><button class="btn" id="tpTO"' + (tm.timeouts <= 0 ? ' disabled' : '') + '>Tiempo muerto (' + tm.timeouts + ')</button>' + q +
    '<span class="tp-legend">3 expulsiones = eliminado</span>';
  function bind(sel, f) { var l = $('tBody').querySelectorAll(sel); for (var i = 0; i < l.length; i++) l[i].onclick = f; }
  bind('[data-k]', function () { m.setTactic(S.userTeam, this.dataset.k, this.dataset.v); renderTactics(); });
  bind('[data-out]', function () { var id = +this.dataset.out; selOut = selOut && selOut.id === id ? null : tm.players.filter(function (p) { return p.id === id; })[0]; renderTactics(); });
  bind('[data-in]', function () {
    var id = +this.dataset.in, pin = tm.players.filter(function (p) { return p.id === id; })[0];
    if (selOut) { if (!m.substitute(S.userTeam, selOut, pin)) toast('Cambio no válido (¿cola llena, jugador eliminado o posición distinta?)'); selOut = null; } else toast('Primero toca al jugador del agua que quieres cambiar');
    renderTactics();
  });
  $('autoSub').onclick = function () { var r = m.autoSub(S.userTeam); if (!r) toast('No hay cambio posible ahora'); selOut = null; renderTactics(); };
  if ($('cancelQ')) $('cancelQ').onclick = function () { m.cancelQueue(S.userTeam); renderTactics(); };
  $('tpTO').onclick = function () { if (m.timeout(S.userTeam)) renderTactics(); else toast('Tiempo muerto: solo con la posesión del balón, con el juego en marcha y si te quedan.'); };
}
var M_POS = { POR: 'Portero', BOY: 'Boya', CEN: 'Central', LAT: 'Lateral', EXT: 'Extremo', DEF: 'Defensa' };

// ---------- ciclo del partido ----------
function play(cfg) {
  S.cfg = cfg; var m = new WP.Match(cfg.user, cfg.rival, { minutes: cfg.minutes, boost: cfg.boost, manualBreaks: true, noTie: !!cfg.noTie, userPens: true });
  S.match = m; m.onEvent = onEvent; S.result = null;
  var kinds = env.scenes, sceneKind = cfg.scene || kinds[Math.floor(Math.random() * kinds.length)]; if (sceneKind === S.lastScene && !cfg.scene && Math.random() < 0.75) sceneKind = kinds[(kinds.indexOf(sceneKind) + 1 + Math.floor(Math.random() * 3)) % 4]; S.lastScene = sceneKind; var sInfo = applyScene(sceneKind);
  recolorCrowd(m.t[0].clubColor, m.t[1].clubColor); setBenchLabels(m);
  S.userTeam = 0; S.paused = false; S.over = false; S.sel = null; selOut = null; S.panel = false; buildAll(); tickerEl.innerHTML = '';
  $('screen').style.display = 'none'; $('summary').style.display = 'none'; $('pause').style.display = 'none'; $('tactics').style.display = 'none'; $('hud').style.display = 'block';
  setSpeed(SET.speed || 1); setView('free'); setPause(false); S.fpsProbe = { t: 0, n: 0 }; addTicker((cfg.title ? cfg.title + ': ' : '') + m.t[0].name + ' vs ' + m.t[1].name, '#fff'); addTicker('📍 ' + sInfo.name, '#9fd3ff');
  startIntro(m);
}
// ---------- presentación: cada equipo hace su piña en el agua, grita y salpica; cartel con titulares ----------
var introEl = document.createElement('div'); introEl.id = 'intro'; introEl.style.display = 'none'; (document.getElementById('hud') || document.body).appendChild(introEl);
var INTRO_T = 5.4;
// brazo de lanzamiento: en el penalti se arma por encima de la cabeza y golpea hacia delante; en los tiros, golpe final
// piernas: batidora (muslos adelante y abiertos, la parte baja de cada pierna dibuja círculos alternos) y patada de crol al nadar
function legTo(o, x, z, k) { o.rotation.x += (x - o.rotation.x) * k; o.rotation.z += (z - o.rotation.z) * k; }
function eggbeater(v, eb, k) {
  // batidora: caderas flexionadas ~80º y abiertas ~45º, rodillas a ~90º; la parte baja de cada pierna gira en círculos opuestos y desfasados
  k = k == null ? 1 : k; var s = Math.sin(eb), c = Math.cos(eb), s2 = Math.sin(eb + Math.PI), c2 = Math.cos(eb + Math.PI);
  legTo(v.legL, -1.3 + s * 0.12, -0.72 + c * 0.1, k); legTo(v.legR, -1.3 + s2 * 0.12, 0.72 - c2 * 0.1, k);
  if (v.kneeL) { legTo(v.kneeL, 1.45 + s * 0.38, c * 0.55, k); legTo(v.kneeR, 1.45 + s2 * 0.38, -c2 * 0.55, k); }
}
function flutter(v, st, dt) {
  // patada de crol de waterpolo: 6 batidos por ciclo de brazos, piernas algo más hundidas que en natación
  var k = Math.min(1, dt * 14), f = Math.sin(st * 3);
  legTo(v.legL, -0.28 + f * 0.24, -0.05, k); legTo(v.legR, -0.28 - f * 0.24, 0.05, k);
  if (v.kneeL) { legTo(v.kneeL, 0.2 + Math.max(0, -f) * 0.55, 0, k); legTo(v.kneeR, 0.2 + Math.max(0, f) * 0.55, 0, k); }
}
// copia la pose del esqueleto guía a los huesos del modelo realista
function syncViews() { for (var k in views) { var v = views[k]; if (v.sync && v.g.visible !== false) v.sync(); } }
function throwPose(m, p, v) {
  var c = m.pen, right = p.hand !== 'Z', arm = right ? v.armL : v.armR, elb = right ? v.elbL : v.elbR, other = right ? v.armR : v.armL, k;
  var fu = m.ball.owner === p && p.fakeAt != null ? (m.time - p.fakeAt + 0.42) / 0.42 : -1;
  if (fu > 0 && fu < 1.5) {
    // amago: arma el brazo, inicia el golpe y frena en seco (el balón no sale)
    var tw0 = right ? 1 : -1, ax;
    if (fu < 0.55) { k = fu / 0.55; ax = -1.9 - k * 1.05; } else if (fu < 1) { k = (fu - 0.55) / 0.45; ax = -2.95 + Math.sin(k * Math.PI) * 0.85; } else { k = (fu - 1) / 0.5; ax = -2.95 + k * 0.95; }
    var rise = fu < 1 ? Math.min(1, fu / 0.4) : 1 - (fu - 1) / 0.5;
    arm.rotation.x = ax; arm.rotation.y = 0; elb.rotation.y = 0; elb.rotation.x = 0.95 - (fu > 0.55 && fu < 1 ? Math.sin((fu - 0.55) / 0.45 * Math.PI) * 0.5 : 0); other.rotation.x = -0.5;
    v.body.rotation.y = tw0 * 0.5 * rise * (fu < 0.55 ? 1 : fu < 1 ? 1 - Math.sin((fu - 0.55) / 0.45 * Math.PI) * 0.8 : 1); v.g.position.y += 0.28 * rise;
  } else if (c && c.shooter === p && (c.ph === 'windup' || c.ph === 'setup' && (p.mv || 0) < 0.3)) {
    k = c.ph === 'windup' ? Math.min(1, c.t / 0.75) : 0;
    arm.rotation.x = -1.0 - k * 1.85; elb.rotation.x = 0.25 + k * 0.85; other.rotation.x = -0.9 - k * 0.3;
    v.body.rotation.x = -0.12 * k; v.g.position.y += 0.22 * k;           // se eleva con la patada de bicicleta
  } else if (c && c.shooter === p && c.ph === 'shot') {
    k = Math.min(1, c.t / 0.16); arm.rotation.x = -2.85 + k * 1.65; elb.rotation.x = 1.1 * (1 - k); v.body.rotation.x = 0.25 * k; v.g.position.y += 0.22 * (1 - k * 0.5);
  } else if (m.ball.fl && m.ball.fl.kind === 'shot' && m.ball.fl.from === p && m.ball.fl.t < 0.4) {
    k = Math.min(1, m.ball.fl.t / 0.22); var tw = right ? 1 : -1;
    arm.rotation.x = -2.7 + k * 1.6; arm.rotation.y = 0; elb.rotation.y = 0; elb.rotation.x = 0.9 * (1 - k); other.rotation.x = -0.6; v.body.rotation.x = 0.28 * k; v.body.rotation.y = tw * (0.55 - k * 0.9); v.g.position.y += 0.3 * (1 - k * 0.6);
  } else if (m.ball.fl && m.ball.fl.kind === 'pass' && m.ball.fl.from === p && m.ball.fl.t < 0.28) {
    k = Math.min(1, m.ball.fl.t / 0.2); arm.rotation.x = -2.3 + k * 1.15; arm.rotation.y = 0; elb.rotation.y = 0; elb.rotation.x = 0.7 * (1 - k); v.body.rotation.y = (right ? 1 : -1) * 0.3 * (1 - k); v.g.position.y += 0.12 * (1 - k);
  } else if (m.ball.fl && m.ball.fl.kind === 'pass' && m.ball.fl.to === p && m.ball.fl.ok !== false && m.ball.fl.dur - m.ball.fl.t < 0.45) {
    k = 1 - (m.ball.fl.dur - m.ball.fl.t) / 0.45; arm.rotation.x = -0.6 - k * 1.7; arm.rotation.y = 0; elb.rotation.y = 0; elb.rotation.x = 0.35 - k * 0.25; v.g.position.y += 0.15 * k;   // sale del agua a recibir
  }
}
function startIntro(m) {
  if (S.noIntro) { maybeTut(); return; }
  S.intro = { order: [1, 0], k: 0, t: 0, live: liveSnap(m), beat: -1 }; setupIntroTeam(m);
}
function setupIntroTeam(m) {
  var it = S.intro, ti = it.order[it.k], tm = m.t[ti], d = m.dir(ti), cx = -d * 6.5, ps = tm.field.slice();
  var mid = ps.filter(function (p) { return tm.slotOf && tm.slotOf[p.id] === 'BOY'; })[0] || ps.filter(function (p) { return p.role === 'CEN'; })[0] || ps.filter(function (p) { return p.role !== 'POR'; })[0];
  var ring = ps.filter(function (p) { return p !== mid; });
  it.team = ti; it.t = 0; it.beat = -1; it.cx = cx; it.cz = 0; it.splashed = false; it.mid = mid; it.spots = {};
  ring.forEach(function (p, i) { var a = i / ring.length * Math.PI * 2 + 0.3, x = cx + Math.cos(a) * 1.18, z = Math.sin(a) * 1.18; it.spots[p.id] = { p: p, x0: p.x, z0: p.z, x: x, z: z, head: Math.atan2(cx - x, 0 - z) }; });
  it.spots[mid.id] = { p: mid, x0: mid.x, z0: mid.z, x: cx, z: 0, head: d > 0 ? Math.PI / 2 : -Math.PI / 2, center: true };
  var rows = ps.slice().sort(function (a, b) { return a.num - b.num; }).map(function (p) { return '<div class="ir"><span class="inum" style="background:' + hex(tm.color) + ';color:' + (lumOf(tm.color) > 150 ? '#111' : '#fff') + '">' + p.num + '</span><b>' + p.name + '</b><small>' + p.role + '</small></div>'; }).join('');
  introEl.innerHTML = '<div class="ic" style="--tc:' + hex(bright(tm.color)) + '"><div class="ih">' + crestHtml(tm, 44) + '<div><small>' + (ti === 0 ? 'Local' : 'Visitante') + '</small><h2>' + tm.name + '</h2></div></div><div class="il">' + rows + '</div></div><button class="btn" id="introSkip">Saltar ▶▶</button>';
  var hd = document.getElementById('hud'); if (hd && hd.classList) hd.classList.add('intro-on');
  introEl.style.display = 'block'; introEl.firstChild.classList.remove('in'); void introEl.offsetWidth; introEl.firstChild.classList.add('in');
  var sk = document.getElementById('introSkip'); if (sk) sk.onclick = function (ev) { if (ev && ev.stopPropagation) ev.stopPropagation(); endIntro(S.match); };
}
function stepIntro(m, dt) {
  var it = S.intro; it.t += dt; var t = it.t, e = 1;   // aparecen ya colocados en la piña, sin desplazarse
  Object.keys(it.spots).forEach(function (id) { var sp = it.spots[id], p = sp.p; p.x = sp.x0 + (sp.x - sp.x0) * e; p.z = sp.z0 + (sp.z - sp.z0) * e; p.vx = p.vz = 0; p.mv = 0; p.head = sp.head; });
  m.ball.owner = null; m.ball.fl = null; m.ball.x = 0; m.ball.z = 0; m.ball.y = 0.17;
  var beats = [1.5, 2.15, 2.8, 3.55], b = -1; beats.forEach(function (bt, i) { if (t >= bt) b = i; });
  if (b > it.beat) { it.beat = b; if (typeof SFX !== 'undefined' && SFX.shout) SFX.shout(b === 3 ? 1 : 0.55); }
  if (!it.splashed && t >= 3.95) { it.splashed = true; Object.keys(it.spots).forEach(function (id) { var p = it.spots[id].p; fx.splash(p.x, p.z, 16, 1.2); }); fx.splash(it.cx, 0, 30, 1.6); if (typeof SFX !== 'undefined') { SFX.splash(1); setTimeout(function () { SFX.splash(0.9); }, 90); SFX.roar(it.team === 0); } crowdEx = Math.max(crowdEx, 1.2); }
  if (t >= INTRO_T) { if (it.k + 1 < it.order.length) { applySnap(m, it.live); it.k++; setupIntroTeam(m); } else endIntro(m); }
}
// postura en la piña: brazos al centro, botes con cada grito y golpe al agua al final
function introPose(p, v, tt) {
  var it = S.intro; if (!it || it.team !== p.team || !it.spots[p.id]) return false; var t = it.t, sp = it.spots[p.id];
  var pulse = 0; [1.5, 2.15, 2.8, 3.55].forEach(function (bt) { var x = t - bt; if (x >= 0 && x < 0.35) pulse = Math.max(pulse, Math.sin(x / 0.35 * Math.PI)); });
  var up = t > 3.55 && t < 3.95, slap = t >= 3.95 && t < 4.3;
  var a = sp.center ? -2.7 : -1.35 - pulse * 0.5, e = sp.center ? 0.15 : 0.35;
  if (up) { a = -2.9; e = 0.05; } if (slap) { a = -0.2; e = 0.1; }
  v.armL.rotation.x = a; v.armR.rotation.x = a; v.elbL.rotation.x = e; v.elbR.rotation.x = e; v.armL.rotation.y = 0; v.armR.rotation.y = 0; v.body.rotation.y = 0; v.elbL.rotation.y = 0; v.elbR.rotation.y = 0;
  v.body.rotation.x = sp.center ? 0 : 0.32 + pulse * 0.08; v.body.rotation.z = 0;
  v.g.position.y += pulse * 0.16 + (up ? 0.28 : 0);
  return true;
}
// ---------- tutorial: la primera vez que se juega un partido ----------
var TUT = [
  ['Eres el entrenador', 'No controlas a los jugadores: decides tácticas, cambios y tiempos muertos. Arrastra con un dedo para girar la cámara y con dos para acercarte. Arriba a la izquierda tienes otras vistas.'],
  ['Velocidad', 'Con 0,5x, 1x, 2x y 4x controlas el ritmo del partido. Los penaltis se juegan siempre a 1x para que los disfrutes.'],
  ['Tácticas', 'En «Tácticas» eliges cómo defiende y ataca tu equipo. Arriba ves lo que hace el rival: las opciones con ✓ funcionan bien contra él y las de ! son arriesgadas.'],
  ['Cambios', 'Solo puedes cambiar tras un gol, entre cuartos, en un tiempo muerto o cuando uno de los tuyos está excluido. Vigila la energía y las exclusiones: con 3, el jugador queda eliminado.'],
  ['Tiempo muerto', 'Tienes 2 por partido y solo con la pelota en tu poder. Paran el reloj, dan un respiro a los jugadores y permiten cambios.']
];
var tutEl = document.createElement('div'); tutEl.id = 'tut'; tutEl.className = 'ov'; tutEl.style.zIndex = 14; document.body.appendChild(tutEl);
function showTut(i) {
  if (i >= TUT.length) { tutEl.style.display = 'none'; try { localStorage.setItem('wm3d_tut_match', '1'); } catch (e) {} setPause(false); return; }
  setPause(true);
  tutEl.innerHTML = '<div class="card tutc"><small>Cómo se juega · ' + (i + 1) + '/' + TUT.length + '</small><h2>' + TUT[i][0] + '</h2><p>' + TUT[i][1] + '</p><div class="row"><button class="btn" id="tutSkip">Saltar</button><button class="btn big" id="tutNext">' + (i + 1 < TUT.length ? 'Siguiente ▶' : '¡A jugar!') + '</button></div></div>';
  tutEl.style.display = 'flex';
  document.getElementById('tutNext').onclick = function () { showTut(i + 1); };
  document.getElementById('tutSkip').onclick = function () { showTut(TUT.length); };
}
function maybeTut() { var seen = false; try { seen = localStorage.getItem('wm3d_tut_match') === '1'; } catch (e) {} if (!seen) showTut(0); }
function endIntro(m) {
  if (!S.intro) return; if (m) applySnap(m, S.intro.live); S.intro = null; introEl.style.display = 'none'; acc = 0; maybeTut(); var hd = document.getElementById('hud'); if (hd && hd.classList) hd.classList.remove('intro-on');
}
function endMatch() {
  if (S.replay) endReplay(S.match); S.replayQ = null;
  S.over = true; var m = S.match, cfg = S.cfg, pens = null;
  if (m.pk) pens = m.pk.score.slice(); else if (m.score[0] === m.score[1] && cfg.noTie) pens = m.shootout();
  var res = { u: m.score[0], r: m.score[1], pens: pens, goalsBy: {}, fat: {} };
  m.t[0].players.forEach(function (p) { if (p.rec) { if (p.goals) res.goalsBy[p.rec.id] = p.goals; if (p.played) res.fat[p.rec.id] = p.fat; } });
  S.result = res;
  res.ratings = {}; m.t[0].players.forEach(function (p) { var r = m.rating(p); if (p.rec && r !== null) res.ratings[p.rec.id] = r; });
  var won = m.score[0] > m.score[1] || (pens && pens[0] > pens[1]), lost = m.score[0] < m.score[1] || (pens && pens[0] < pens[1]);
  $('sumBody').className = 'card sum2'; $('sumBody').innerHTML = summaryHtml(m, pens, won, lost, cfg);
  var tabs = $('sumBody').querySelectorAll('.stab'); for (var ti = 0; ti < tabs.length; ti++) tabs[ti].onclick = (function (b) { return function () { var k = b.getAttribute('data-t'); for (var q = 0; q < tabs.length; q++) tabs[q].classList.toggle('on', tabs[q] === b); var ps = $('sumBody').querySelectorAll('.spane'); for (var r = 0; r < ps.length; r++) ps[r].style.display = ps[r].getAttribute('data-t') === k ? 'block' : 'none'; }; })(tabs[ti]);
  var tt2 = $('sumBody').querySelectorAll('.pteam'); for (var tj = 0; tj < tt2.length; tj++) tt2[tj].onclick = (function (b) { return function () { var k = b.getAttribute('data-k'); for (var q = 0; q < tt2.length; q++) tt2[q].classList.toggle('on', tt2[q] === b); var ps = $('sumBody').querySelectorAll('.ptab'); for (var r = 0; r < ps.length; r++) ps[r].style.display = ps[r].getAttribute('data-k') === k ? 'table' : 'none'; }; })(tt2[tj]);
  $('summary').style.display = 'flex'; $('sumOk').onclick = finish;
}
// ---------- resumen del partido: estadísticas, evolución del marcador, notas de los jugadores y análisis táctico ----------
var TACN = { individual: 'individual', zona: 'zona', presion: 'presión alta', conservadora: 'conservadora', posicional: 'posicional', contraataque: 'contraataque', boya: 'juego de boya', circulacion: 'circulación', exterior: 'tiro exterior' };
function summaryHtml(m, pens, won, lost, cfg) {
  function vis(c) { var r = (c >> 16) & 255, g = (c >> 8) & 255, bb = c & 255, l = 0.299 * r + 0.587 * g + 0.114 * bb, k = l < 90 ? 0.45 : l > 225 ? -0.1 : 0; if (k > 0) { r += (255 - r) * k; g += (255 - g) * k; bb += (255 - bb) * k; } else if (k < 0) { r *= 0.85; g *= 0.85; bb *= 0.85; } return 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(bb) + ')'; }
  var A = m.t[0], B = m.t[1], a = A.stats, b = B.stats, cA = vis(A.color), cB = vis(B.color), tot = 4 * m.qLen;
  function pct(x, y) { return y ? Math.round(x / y * 100) : 0; }
  function bar(label, x, y, fx, fy) {
    var sx = +x || 0, sy = +y || 0, w = sx + sy > 0 ? sx / (sx + sy) * 100 : 50;
    return '<div class="sbar"><span class="v">' + (fx !== undefined ? fx : x) + '</span><div class="mid"><small>' + label + '</small><div class="sbt"><i style="width:' + w + '%;background:' + cA + '"></i><i style="width:' + (100 - w) + '%;background:' + cB + '"></i></div></div><span class="v">' + (fy !== undefined ? fy : y) + '</span></div>';
  }
  var pa = Math.round(a.possT / Math.max(1, a.possT + b.possT) * 100);
  var stats = bar('Goles', a.goals, b.goals) + bar('Tiros · acierto', a.shots, b.shots, a.shots + ' · ' + pct(a.goals, a.shots) + '%', b.shots + ' · ' + pct(b.goals, b.shots) + '%') + bar('Posesión', pa, 100 - pa, pa + '%', (100 - pa) + '%') +
    bar('Exclusiones provocadas · goles en superioridad', a.exclDrawn, b.exclDrawn, a.exclDrawn + ' · ' + a.supGoals, b.exclDrawn + ' · ' + b.supGoals) + bar('Contraataques · goles', a.counters, b.counters, a.counters + ' · ' + a.cGoals, b.counters + ' · ' + b.cGoals) +
    bar('Penaltis · marcados', a.pens, b.pens, a.pens + ' · ' + a.penGoals, b.pens + ' · ' + b.penGoals) + bar('Paradas', a.saves, b.saves) + bar('Balones robados', a.turnovers, b.turnovers);
  // evolución del marcador
  var goals = m.log.filter(function (e) { return e.type === 'gol' && !e.pk; }), W = 420, H = 118, mx = Math.max(2, m.score[0], m.score[1]);
  function X(t) { return 26 + Math.min(1, t / tot) * (W - 34); } function Y(g) { return H - 18 - g / mx * (H - 30); }
  var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="schart">';
  for (var q = 0; q <= 4; q++) svg += '<line x1="' + X(q * m.qLen) + '" x2="' + X(q * m.qLen) + '" y1="8" y2="' + (H - 18) + '" class="gl"/>' + (q < 4 ? '<text x="' + (X((q + 0.5) * m.qLen)) + '" y="' + (H - 4) + '" class="gt">C' + (q + 1) + '</text>' : '');
  for (var gy = 0; gy <= mx; gy += Math.max(1, Math.ceil(mx / 4))) svg += '<text x="16" y="' + (Y(gy) + 4) + '" class="gt" text-anchor="end">' + gy + '</text><line x1="22" x2="' + (W - 8) + '" y1="' + Y(gy) + '" y2="' + Y(gy) + '" class="gl2"/>';
  [0, 1].forEach(function (t) {
    var c = t ? cB : cA, n = 0, d = 'M' + X(0) + ' ' + Y(0), dots = '';
    goals.forEach(function (e) { if (e.team !== t) return; d += ' L' + X(e.time) + ' ' + Y(n); n++; d += ' L' + X(e.time) + ' ' + Y(n); dots += '<circle cx="' + X(e.time) + '" cy="' + Y(n) + '" r="3.2" fill="' + c + '"><title>' + (e.scorer ? e.scorer.name : '') + '</title></circle>'; });
    d += ' L' + X(tot) + ' ' + Y(n); svg += '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="2.4" stroke-linejoin="round"/>' + dots;
  });
  svg += '</svg>';
  function scorers(t) { var c = {}; goals.forEach(function (e) { if (e.team === t && e.scorer) c[e.scorer.name] = (c[e.scorer.name] || 0) + 1; }); return Object.keys(c).sort(function (x, y) { return c[y] - c[x]; }).map(function (k) { return k + (c[k] > 1 ? ' ' + c[k] : ''); }).join(', ') || '—'; }
  // notas
  var all = [], mvp = null; [0, 1].forEach(function (t) { m.t[t].players.forEach(function (p) { var r = m.rating(p); if (r !== null) { all.push([p, r]); if (!mvp || r > mvp[1]) mvp = [p, r]; } }); });
  function ncol(r) { return r >= 8 ? '#4ade80' : r >= 7 ? '#a3e635' : r >= 6 ? '#e2e8f0' : r >= 5 ? '#fbbf24' : '#f87171'; }
  function ptable(t) {
    var tm = m.t[t], rows = tm.players.filter(function (p) { return m.rating(p) !== null; }).sort(function (x, y) { return x.num - y.num; }).map(function (p) {
      var r = m.rating(p), gk = p.role === 'POR';
      return '<tr' + (mvp && mvp[0] === p ? ' class="mvp"' : '') + '><td><span class="pn" style="background:' + hex(tm.color) + ';color:' + (lumOf(tm.color) > 150 ? '#111' : '#fff') + '">' + p.num + '</span></td><td class="nm">' + p.name + ' <small>' + p.role + '</small></td><td>' + Math.round((p.mins || 0) * m.K / 60) + "'</td>" +
        '<td>' + (gk ? '—' : (p.goals || 0)) + '</td><td>' + (gk ? '—' : (p.assists || 0)) + '</td><td>' + (gk ? (p.saves || 0) + ' par.' : (p.shots || 0)) + '</td><td>' + (p.drawn || 0) + '</td><td>' + (p.exc || 0) + '</td><td>' + (p.steals || 0) + '</td><td><b class="nota" style="color:' + ncol(r) + '">' + r.toFixed(1) + '</b></td></tr>';
    }).join('');
    return '<table class="ptab" data-k="' + t + '" style="display:' + (t === 0 ? 'table' : 'none') + '"><tr><th></th><th>Jugador</th><th>Min</th><th>G</th><th>A</th><th>Tiros</th><th title="Exclusiones provocadas">Exc+</th><th title="Exclusiones cometidas">Exc−</th><th>Rob</th><th>Nota</th></tr>' + rows + '</table>';
  }
  // análisis táctico
  var TI = WP.TACINFO || { attVsDef: {}, defVsAtt: {} };
  function tacLines(t, attack) {
    var src = attack ? m.t[t].tacLog : m.t[1 - t].tacLog, out = [];
    Object.keys(src).forEach(function (k) {
      var v = src[k]; if (v.p < 3) return; var kk = k.split('|'), myT = attack ? kk[0] : kk[1], rv = attack ? kk[1] : kk[0], pr = Math.round(v.g / v.p * 100);
      var info = attack ? TI.attVsDef[rv] : TI.defVsAtt[rv], fit = info && info.good.indexOf(myT) >= 0 ? 'good' : info && info.bad.indexOf(myT) >= 0 ? 'bad' : '';
      var res = attack ? (pr >= 22 ? ['g', 'muy eficaz'] : pr >= 15 ? ['n', 'normal'] : ['b', 'poco eficaz']) : (pr <= 12 ? ['g', 'muy sólida'] : pr <= 19 ? ['n', 'normal'] : ['b', 'te hicieron daño']);
      var alt = fit !== 'good' && info && info.good.length ? ' <span class="alt">Mejor contra eso: ' + info.good.map(function (x) { return TACN[x]; }).join(' o ') + '</span>' : '';
      out.push('<div class="tline"><span class="tg ' + res[0] + '">' + res[1] + '</span><div><b>' + (attack ? 'Ataque ' : 'Defensa ') + TACN[myT] + '</b> contra ' + (attack ? 'su defensa ' : 'su ataque ') + TACN[rv] + ': ' + (attack ? v.g + ' goles en ' + v.p + ' ataques' : 'encajaste ' + v.g + ' en ' + v.p + ' ataques') + ' (' + pr + '%)' + alt + '</div></div>');
    });
    return out.join('') || '<div class="tline"><div>Pocos datos.</div></div>';
  }
  function ppLines(tm) {
    var out = ''; ['42', '33'].forEach(function (k) { var l = tm.ppLog && tm.ppLog[k]; if (!l || !l.n) return; var pr = Math.round(l.g / l.n * 100), res = pr >= 45 ? ['g', 'muy eficaz'] : pr >= 30 ? ['n', 'normal'] : ['b', 'poco eficaz'];
      out += '<div class="tline"><span class="tg ' + res[0] + '">' + res[1] + '</span><div><b>Superioridad ' + (k === '42' ? '4-2' : '3-3') + '</b>: ' + l.g + ' goles en ' + l.n + ' exclusiones a favor (' + pr + '%)' + (pr < 30 && l.n >= 3 ? ' <span class="alt">Prueba la ' + (k === '42' ? '3-3' : '4-2') + ' en la próxima</span>' : '') + '</div></div>'; });
    return out;
  }
  var head = '<div class="shead"><div class="st">' + crestHtml(A, 34) + '<b>' + A.name + '</b></div><div class="ssc"><span class="res ' + (won ? 'w' : lost ? 'l' : 'd') + '">' + (won ? 'Victoria' : lost ? 'Derrota' : 'Empate') + '</span><div class="big">' + m.score[0] + ' – ' + m.score[1] + '</div>' + (pens ? '<small>penaltis ' + pens[0] + '–' + pens[1] + '</small>' : '') + '</div><div class="st r"><b>' + B.name + '</b>' + crestHtml(B, 34) + '</div></div>' +
    (mvp ? '<div class="mvpl">★ Mejor jugador: <b>' + mvp[0].name + '</b> (' + m.t[mvp[0].team].name + ') · ' + mvp[1].toFixed(1) + '</div>' : '');
  return head + '<div class="stabs"><button class="stab on" data-t="res">Resumen</button><button class="stab" data-t="jug">Jugadores</button><button class="stab" data-t="tac">Táctica</button><button class="btn big sok" id="sumOk">' + (cfg.okText || 'Continuar') + ' ▶</button></div>' +
    '<div class="spane" data-t="res"><div class="sgrid"><div>' + stats + '</div><div><div class="sub">Evolución del marcador</div>' + svg + '<div class="scor"><span style="color:' + cA + '">' + scorers(0) + '</span><span style="color:' + cB + '">' + scorers(1) + '</span></div></div></div></div>' +
    '<div class="spane" data-t="jug" style="display:none"><div class="ptsel"><button class="pteam on" data-k="0">' + A.name + '</button><button class="pteam" data-k="1">' + B.name + '</button></div><div class="ptwrap">' + ptable(0) + ptable(1) + '</div></div>' +
    '<div class="spane" data-t="tac" style="display:none"><div class="sgrid"><div><div class="sub">Tu ataque</div>' + tacLines(0, true) + ppLines(A) + '</div><div><div class="sub">Tu defensa</div>' + tacLines(0, false) + '</div></div></div>' +
    '';
}
function leave() { if (S.intro) { S.intro = null; introEl.style.display = 'none'; var hd0 = document.getElementById('hud'); if (hd0 && hd0.classList) hd0.classList.remove('intro-on'); } S.replay = null; S.replayQ = null; repBuf = []; repEl.style.display = 'none'; $('summary').style.display = 'none'; $('pause').style.display = 'none'; $('tactics').style.display = 'none'; $('hud').style.display = 'none'; S.match = null; S.panel = false; }
function finish() { var cb = S.cfg && S.cfg.onFinish, res = S.result; leave(); S.cfg = null; if (cb) cb(res); }
function abort() { var cb = S.cfg && S.cfg.onAbort; leave(); S.cfg = null; if (cb) cb(); }
function setSpeed(v) { S.speed = v; var b = document.querySelectorAll('.spd'); for (var i = 0; i < b.length; i++) b[i].classList.toggle('on', +b[i].dataset.s === v); }
function setPause(p) { S.paused = p; $('bPause').textContent = p ? '▶' : '⏸'; }

Array.prototype.forEach.call(document.querySelectorAll('.spd'), function (b) { b.onclick = function () { setSpeed(+b.dataset.s); }; });
Array.prototype.forEach.call(document.querySelectorAll('#views .btn'), function (b) { b.onclick = function () { setView(b.dataset.v); }; });
$('bPause').onclick = function () { setPause(!S.paused); };
$('bTac').onclick = function () { setPanel(true); };
$('tClose').onclick = function () { var m = S.match; if (m && m.breakActive) m.resumeBreak(); if (m && m.timeoutOn) m.endTimeout(); setPanel(false); };
$('tT').onclick = function () { if (S.match.timeout(S.userTeam)) { setPause(false); setPanel(true); } else toast('Tiempo muerto: solo con la posesión del balón, con el juego en marcha y si te quedan.'); };
$('bMenu').onclick = function () { $('pause').style.display = 'flex'; };
$('pResume').onclick = function () { $('pause').style.display = 'none'; };
$('pQuit').onclick = abort;
window.__back = function () {
  if (S.match) {
    if ($('tactics').style.display === 'flex') setPanel(false);
    else if ($('summary').style.display === 'flex') { /* esperar a Continuar */ }
    else $('pause').style.display = $('pause').style.display === 'flex' ? 'none' : 'flex';
  } else if (window.UI && UI.back) UI.back();
};
window.Game = { play: play, abort: abort, active: function () { return !!S.match; }, match: function () { return S.match; },
  settings: function () { return { q: SET.q, speed: SET.speed || 1, snd: typeof SFX !== 'undefined' ? !SFX.isMuted() : true, rep: !S.noReplay, intro: !S.noIntro }; },
  setSetting: function (k, v) {
    if (k === 'q') { SET.q = v; SET.autoQ = true; saveSet(); applyQuality(); }
    else if (k === 'speed') { SET.speed = +v; saveSet(); }
    else if (k === 'snd' && typeof SFX !== 'undefined') { SFX.unlock(); SFX.setMuted(!v); var bs = document.getElementById('bSnd'); if (bs) bs.textContent = v ? '🔊' : '🔇'; }
    else if (k === 'rep') { S.noReplay = !v; try { localStorage.setItem('wm3d_norep', v ? '0' : '1'); } catch (e) {} }
    else if (k === 'intro') { S.noIntro = !v; try { localStorage.setItem('wm3d_nointro', v ? '0' : '1'); } catch (e) {} }
  },
  resetTutorials: function () { try { localStorage.removeItem('wm3d_tut_match'); localStorage.removeItem('wm3d_tut_car'); } catch (e) {} } };

// ---------- bucle ----------
var last = performance.now(), acc = 0, t0 = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  var dt = Math.min(0.1, (now - last) / 1000); last = now;
  var m = S.match;
  var running = m && !S.paused && !S.panel && !S.over && $('pause').style.display !== 'flex';
  if (m && S.replayQ && !S.replay && performance.now() >= S.replayQ.at && running) startReplay(m);
  if (m && S.replay) { if (running) stepReplay(m, dt); running = false; }
  if (m && S.intro) { if (running) stepIntro(m, dt); running = false; }
  if (m && S.fpsProbe && !S.intro && !S.replay && running) { var fp = S.fpsProbe; fp.t += dt; fp.n++; if (fp.t > 6) { var fps = fp.n / fp.t; S.fpsProbe = null; if (fps < 27 && SET.q !== 'baja' && !SET.autoQ) { SET.q = SET.q === 'alta' ? 'media' : 'baja'; SET.autoQ = true; saveSet(); applyQuality(); addTicker('Calidad gráfica ajustada a ' + SET.q + ' para que vaya más fluido (Ajustes)', '#ffd23f'); } } }
  if (running) {
    acc += dt * ((m.pen || m.pkMode) ? 1 : S.speed); var n = 0;   // los penaltis siempre a velocidad x1
    while (acc > 0.001 && n++ < 12) { var h = Math.min(0.05, acc); m.step(h); acc -= h; }
    if (acc > 0.5) acc = 0;
    recordFrame(m);
  }
  // agua
  var tt = now / 1000, plist = [];
  env.update(tt); fx.material.uniforms.uScale.value = renderer.domElement.height * 1.07; fx.update(dt);
  crowdFrame++; if (crowdEx > 0) crowdEx -= dt; if (crowdEx > 0 || crowdFrame % 4 === 0) updateCrowd(tt);
  if (typeof SFX !== 'undefined') { var swimSum = 0; if (m && !S.replay) m.t.forEach(function (t) { t.field.forEach(function (p) { swimSum += Math.hypot(p.vx, p.vz); }); }); SFX.update(crowdEx + (m && m.ball.owner && Math.abs(m.ball.x) > WP.HL - 7 ? 0.35 : 0), swimSum / 30, !!m && !S.over); }
  if (m) {
    m.t.forEach(function (t) {
      t.players.forEach(function (p) {
        var v = views[p.id]; if (!v) return;
        var ex3 = p.exc || 0; if (v.excShown !== ex3) { drawNum(v.numCv, p.num, v.numBg, ex3); v.numTex.needsUpdate = true; v.excShown = ex3; }
        if (!p.onField) {
          if (p.wall) {
            v.body.position.y = WATER_SINK; v.g.visible = true; v.wake.visible = true; v.legL.visible = true; v.legR.visible = true; v.g.position.set(p.x, Math.sin(tt * 1.7 + v.ph) * 0.03, p.z); v.g.rotation.y = 0;
            v.body.rotation.x = 0; v.body.rotation.z = 0; v.wake.position.set(p.x, 0.05, p.z); v.wake.scale.set(0.85, 0.85, 0.85);
            v.armL.rotation.x = -0.55 + Math.sin(tt * 2.6 + v.ph) * 0.28; v.armR.rotation.x = -0.55 - Math.sin(tt * 2.6 + v.ph) * 0.28; v.elbL.rotation.x = 0.45; v.elbR.rotation.x = 0.45; eggbeater(v, tt * 8.2 + v.ph, 1);
            return;
          }
          var bi = t.bench.indexOf(p); v.g.visible = bi >= 0; v.wake.visible = false; v.legL.visible = false; v.legR.visible = false;
          if (bi >= 0) { v.body.position.y = 0; var bx = (t.idx === 0 ? -9.7 : 9.7) + (bi - (t.bench.length - 1) / 2) * 0.95; v.g.position.set(bx, 0.34 + Math.sin(tt * 1.3 + v.ph) * 0.01, -(HW + 3.2)); v.g.rotation.y = 0; v.body.rotation.x = 0; v.body.rotation.y = 0; v.body.rotation.z = 0; v.armL.rotation.x = -0.25; v.armR.rotation.x = -0.25; v.elbL.rotation.x = 0.7; v.elbR.rotation.x = 0.7; v.armL.rotation.y = 0; v.armR.rotation.y = 0; v.head.rotation.x = 0; }
          return;
        }
        v.g.visible = true; v.wake.visible = true; v.legL.visible = true; v.legR.visible = true;
        var sp = Math.hypot(p.vx, p.vz);
        var own = m.ball.owner, hold = own === p, mvv = p.mv || 0;
        // mezcla suave entre flotar (batidora) y nadar (crol con la cabeza fuera)
        var swT = (p.out && p.atWall) ? 0 : clamp((sp - 0.45) / 0.8, 0, 1); v.sw = v.sw == null ? swT : v.sw + (swT - v.sw) * Math.min(1, dt * 5);
        var sw = v.sw, swimming = sw > 0.5;
        if (swimming) v.stroke = ((v.stroke || 0) + dt * (5.2 + sp * 1.7)) % 6.2832;   // ~1-1,4 brazadas/s: brazada corta y rápida de waterpolo
        var eb = tt * (hold || p.role === 'POR' ? 10.5 : 8.2) + v.ph;   // ciclo de batidora
        // altura en el agua: en reposo el agua llega a las axilas; con balón o portero se eleva (patada fuerte); nadando, el pecho roza la superficie
        var sinkT = (hold && mvv < 0.5 ? -0.12 : p.role === 'POR' ? -0.2 : -0.31) * (1 - sw) + -0.1 * sw;
        v.sink = v.sink == null ? sinkT : v.sink + (sinkT - v.sink) * Math.min(1, dt * 4); v.body.position.y = v.sink;
        var bob = Math.sin(eb * 2) * 0.012 * (1 - sw) + Math.sin(tt * 1.3 + v.ph) * 0.015;
        var leap = (p.role === 'POR' && m.ball.fl && m.ball.fl.kind === 'shot' && m.ball.fl.from && m.ball.fl.from.team !== p.team) ? Math.sin(Math.min(1, m.ball.fl.t / m.ball.fl.dur) * Math.PI) * 0.32 : 0;
        var cel = !S.replay && S.celeb && tt < S.celeb.until && m.pauseT > 0 && S.celeb.team === p.team && p.role !== 'POR' && !p.out && Math.hypot(p.vx, p.vz) < 0.5;
        v.g.position.set(p.x, bob + leap + (cel ? Math.abs(Math.sin(tt * 8 + v.ph)) * 0.2 : 0), p.z); v.g.rotation.y = p.head;
        // tronco: casi vertical y algo adelantado al flotar; nadando, tumbado ~20º sobre la horizontal (cadera más baja que en natación)
        var leanT = (p.out && p.atWall) ? 0 : 0.12 * (1 - sw) + 1.22 * sw;
        v.body.rotation.x += (leanT - v.body.rotation.x) * Math.min(1, dt * 6);
        var roll = swimming ? Math.sin(v.stroke) * 0.32 : 0;   // rolido moderado de hombros (menor que en natación)
        v.body.rotation.z += (0 - v.body.rotation.z) * Math.min(1, dt * 8);
        // brazos
        var cL = (v.stroke || 0), cR = cL + Math.PI;
        function crawlA(c) { return wrapA(c - Math.PI / 2); }   // -PI/2 entrada delante de la cabeza, 0 bajo el cuerpo, PI/2 junto a la cadera, PI recobro por encima
        function crawlE(c) { var f = ((c % 6.2832) + 6.2832) % 6.2832, K = [[0, 0.25], [0.8, 0.95], [1.6, 0.8], [3.1, 0.3], [4.1, 1.55], [5.3, 1.1], [6.2832, 0.25]]; for (var i = 1; i < K.length; i++) if (f <= K[i][0]) { var t0 = (f - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); t0 = t0 * t0 * (3 - 2 * t0); return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * t0; } return 0.25; }
        var scl = Math.sin(tt * 9 + v.ph);   // remada en ocho (~1,4 Hz): codos quietos, antebrazos barren hacia dentro y hacia fuera
        var aL = 0.95, aR = 0.95, yL = -0.32, yR = 0.32, bL = -1.05, bR = -1.05, eyL = -scl * 0.5, eyR = -scl * 0.5;
        if (p.role === 'POR') { aL = aR = 0.25; yL = -1.05; yR = 1.05; bL = bR = -0.35; eyL = eyR = -scl * 0.35; }   // portero: brazos abiertos a ras de agua
        if (swimming) {
          aL = crawlA(cL); aR = crawlA(cR); bL = crawlE(cL); bR = crawlE(cR); eyL = eyR = 0;
          var rec = function (c) { var f = ((c % 6.2832) + 6.2832) % 6.2832; return f > 3.1 && f < 5.6 ? Math.sin((f - 3.1) / 2.5 * Math.PI) : 0; };
          yL = -0.3 * rec(cL); yR = 0.3 * rec(cR);   // recobro algo abierto, con el codo alto
        }
        var att = own || (m.ball.fl && m.ball.fl.kind === 'shot' ? m.ball.fl.from : null);
        if (att && att.team !== p.team && p.role !== 'POR' && dist2(p, att) < 1.9 && !swimming) {
          // defensa con UN solo brazo arriba (dos sería falta grave): el espejo del brazo con el que el atacante lleva el balón
          if (att.hand === 'Z') { aL = -2.2; bL = 0.1; yL = -0.1; eyL = 0; }
          else { aR = -2.2; bR = 0.1; yR = 0.1; eyR = 0; }
        }
        if (hold) {
          // balón en la palma por encima del hombro, brazo armado; el otro brazo rema para equilibrar
          var hp = -2.0 + Math.sin(tt * 2 + v.ph) * 0.05;
          if (p.hand === 'Z') { aR = hp * (1 - mvv) + aR * mvv; bR = 0.85 * (1 - mvv) + bR * mvv; yR = 0.3 * (1 - mvv); eyR = 0; }
          else { aL = hp * (1 - mvv) + aL * mvv; bL = 0.85 * (1 - mvv) + bL * mvv; yL = -0.3 * (1 - mvv); eyL = 0; }
        }
        var ka = swimming ? 1 : Math.min(1, dt * 10), ky = Math.min(1, dt * 10);
        v.armL.rotation.x += (aL - v.armL.rotation.x) * ka; v.armR.rotation.x += (aR - v.armR.rotation.x) * ka; v.armL.rotation.y += (yL - v.armL.rotation.y) * ky; v.armR.rotation.y += (yR - v.armR.rotation.y) * ky;
        v.elbL.rotation.x += (bL - v.elbL.rotation.x) * ka; v.elbR.rotation.x += (bR - v.elbR.rotation.x) * ka; v.elbL.rotation.y += (eyL - v.elbL.rotation.y) * ky; v.elbR.rotation.y += (eyR - v.elbR.rotation.y) * ky;
        v.body.rotation.y += (roll - v.body.rotation.y) * (swimming ? 1 : Math.min(1, dt * 8));
        if (p.role === 'POR' && m.ball.fl && m.ball.fl.kind === 'shot' && m.ball.fl.from && m.ball.fl.from.team !== p.team) {
          var fl2 = m.ball.fl;
          if (fl2.from && fl2.from.team !== p.team && fl2.tz !== undefined) {   // estirada hacia el lado del tiro
            var ph2 = Math.min(1, fl2.t / Math.max(0.2, fl2.dur) * 1.25), ddx = (fl2.tx || p.x) - p.x, ddz = fl2.tz - p.z, lat = ddx * Math.cos(p.head) - ddz * Math.sin(p.head), sd2 = lat >= 0 ? 1 : -1, mag = Math.min(1, Math.abs(lat) / 0.9 + 0.25);
            v.body.rotation.z = -sd2 * 1.0 * ph2 * mag; v.g.position.x += Math.cos(p.head) * sd2 * 0.45 * ph2 * mag; v.g.position.z -= Math.sin(p.head) * sd2 * 0.45 * ph2 * mag;
            if (sd2 > 0) { v.armR.rotation.x = -2.9; v.armL.rotation.x = -1.6; } else { v.armL.rotation.x = -2.9; v.armR.rotation.x = -1.6; } v.armL.rotation.y *= 0.5; v.armR.rotation.y *= 0.5; v.elbL.rotation.x = 0.1; v.elbR.rotation.x = 0.1;
          }
        } else if (p.role === 'POR' && own && own.team !== p.team && own.fakeAt != null && own.fakeOk) {
          // el portero pica con el amago: salta con los brazos arriba hacia el lado del brazo del tirador
          var fu = (m.time - own.fakeAt + 0.12) / 0.55;
          if (fu > 0 && fu < 1) { var fj = Math.sin(fu * Math.PI), fs = own.hand === 'Z' ? -1 : 1; v.g.position.y += 0.3 * fj; v.armL.rotation.x = -2.5 * fj + v.armL.rotation.x * (1 - fj); v.armR.rotation.x = -2.5 * fj + v.armR.rotation.x * (1 - fj); v.armL.rotation.y *= 1 - fj; v.armR.rotation.y *= 1 - fj; v.elbL.rotation.x = 0.2; v.elbR.rotation.x = 0.2; v.body.rotation.z = fs * 0.25 * fj; }
        }
        throwPose(m, p, v);
        if (S.intro) introPose(p, v, tt);
        if (cel) { v.armL.rotation.x = -2.5 + Math.sin(tt * 9 + v.ph) * 0.25; v.armR.rotation.x = -2.5 - Math.sin(tt * 9 + v.ph) * 0.25; v.elbL.rotation.x = 0.2; v.elbR.rotation.x = 0.2; }
        var hy = 0; if (!swimming) { var bdx = m.ball.x - p.x, bdz = m.ball.z - p.z; hy = clamp(wrapA(Math.atan2(bdx, bdz) - p.head), -0.9, 0.9); } v.head.rotation.y += (hy - v.head.rotation.y) * 0.15;
        if (swimming) {
          var seg = Math.floor(v.stroke / 3.1416); if (seg !== v.lastSeg) { v.lastSeg = seg; fx.splash(p.x + Math.sin(p.head) * 0.75 + ((seg % 2) ? 0.25 : -0.25) * Math.cos(p.head), p.z + Math.cos(p.head) * 0.75, 2, 0.45); }
          v.foamT -= dt; if (sp > 1.4 && v.foamT < 0) { v.foamT = 0.08; fx.foam(p.x - Math.sin(p.head) * 0.5, p.z - Math.cos(p.head) * 0.5); }
        }
        if (plist.length < 28) plist.push({ x: p.x, z: p.z, s: sp });
        if (swimming) flutter(v, v.stroke, dt); else eggbeater(v, eb, Math.min(1, dt * 8));
        v.head.rotation.x = -v.body.rotation.x * 0.88; if (swimming) v.head.rotation.y = -v.body.rotation.y * 0.8;   // cabeza fuera mirando al frente
        v.wake.visible = !(p.out && p.atWall); v.wake.position.set(p.x, 0.05, p.z); var ws = 0.85 + sp * 0.3 + Math.sin(tt * 3 + v.ph) * 0.06; v.wake.scale.set(ws, ws, ws);
      });
    });
    syncViews();
    var bfl = m.ball.fl, bkey = bfl ? bfl.kind + '|' + bfl.tx + '|' + bfl.tz : '';
    if (bkey !== S.flKey) { if (!bfl && S.flKey && ballPos.y < 0.5 && !m.ball.owner) fx.splash(ballPos.x, ballPos.z, 7, 0.55); S.flKey = bkey; S.flS = bfl ? { x: ballPos.x, y: ballPos.y, z: ballPos.z, sx: m.ball.x, sy: m.ball.y, sz: m.ball.z } : null; }
    if (bfl && S.flS) {
      // vuelo: sale de la mano del lanzador; los pases hacen una parábola (más alta cuanto más largo) y llegan a la mano del receptor
      var bu = clamp(bfl.t / Math.max(0.05, bfl.dur), 0, 1), bw = 1 - bu, s0 = S.flS;
      var bxw = m.ball.x + (s0.x - s0.sx) * bw * bw, bzw = m.ball.z + (s0.z - s0.sz) * bw * bw, byw;
      if (bfl.kind === 'pass') { var pdd = Math.hypot(bfl.tx - s0.sx, bfl.tz - s0.sz), pk = Math.min(1.6, 0.25 + pdd * 0.08), pey = bfl.ok === false ? 0.08 : 0.95; byw = s0.y * bw + pey * bu + 4 * pk * bu * bw; }
      else byw = m.ball.y + (s0.y - s0.sy) * bw;
      ballPos.x = bxw; ballPos.y = Math.max(0.06, byw); ballPos.z = bzw;
    } else {
    var kb = m.ball.owner && !m.ball.fl ? Math.min(1, dt * 16) : 1, bob2 = m.ball.owner && (m.ball.owner.mv || 0) > 0.5 ? Math.sin(tt * 7) * 0.025 : 0;
    ballPos.x += (m.ball.x - ballPos.x) * kb; ballPos.y += (Math.max(0.05, m.ball.y) + bob2 - ballPos.y) * kb; ballPos.z += (m.ball.z - ballPos.z) * kb;
    var bo = m.ball.owner, hv = bo && !m.ball.fl && (bo.mv || 0) < 0.5 && views[bo.id] && !S.intro ? views[bo.id] : null;
    // conducción: el balón va delante de la cabeza, empujado por la ola de proa (nunca dentro del jugador)
    var dv = bo && !m.ball.fl && (bo.mv || 0) >= 0.5 && views[bo.id] && !S.intro ? views[bo.id] : null;
    if (dv) { var dl = dv.body.rotation.x, fwd = 0.18 + 0.82 * Math.sin(Math.max(0, dl)) + 0.32, hdx = Math.sin(bo.head), hdz = Math.cos(bo.head), kd = Math.min(1, dt * 14);
      ballPos.x += (dv.g.position.x + hdx * fwd - ballPos.x) * kd; ballPos.z += (dv.g.position.z + hdz * fwd - ballPos.z) * kd; ballPos.y += (0.09 + Math.sin(tt * 7) * 0.02 - ballPos.y) * kd; }
    if (hv && hv.handL) { var hnd = bo.hand === 'Z' ? hv.handR : hv.handL; hv.g.updateMatrixWorld(true); hnd.getWorldPosition(_hp); var kh = Math.min(1, dt * 18); ballPos.x += (_hp.x - ballPos.x) * kh; ballPos.y += (_hp.y + 0.1 - ballPos.y) * kh; ballPos.z += (_hp.z - ballPos.z) * kh; }
    if (S.prevOwner && !bo) { S.relFrom = { x: ballPos.x, y: ballPos.y, z: ballPos.z }; S.relT = 0; }
    S.prevOwner = bo;
    if (S.relFrom) { S.relT += dt; var kr = Math.min(1, S.relT / 0.14); if (kr >= 1 || bo) S.relFrom = null; else { ballPos.x = S.relFrom.x + (ballPos.x - S.relFrom.x) * kr; ballPos.y = S.relFrom.y + (ballPos.y - S.relFrom.y) * kr; ballPos.z = S.relFrom.z + (ballPos.z - S.relFrom.z) * kr; } }
    }
    // balón suelto: flota medio hundido y se mece con las olas
    if (!m.ball.owner && !bfl && !S.relFrom) { ballPos.y = 0.05 + Math.sin(tt * 2.1) * 0.018; if (plist.length < 28) plist.push({ x: ballPos.x, z: ballPos.z, s: 0.2 }); }
    ballMesh.position.set(ballPos.x, ballPos.y, ballPos.z); ballShadow.position.set(ballPos.x, 0.07, ballPos.z); var bs = Math.max(0.4, 1 - ballPos.y * 0.3); ballShadow.scale.set(bs, bs, bs);
    // giro del balón según su desplazamiento; en la mano gira despacio
    var bdx = ballPos.x - _bPrev.x, bdz = ballPos.z - _bPrev.z, bdy = ballPos.y - _bPrev.y, bdd = Math.hypot(bdx, bdz);
    if (bdd > 1e-4 && bdd < 3) { _bAx.set(bdz, 0, -bdx).normalize(); ballMesh.rotateOnWorldAxis(_bAx, bdd / 0.16 * (m.ball.owner ? 0.15 : 1)); } else if (!m.ball.owner) ballMesh.rotation.y += dt * 0.3;
    var bspd = Math.hypot(bdx, bdz, bdy) / Math.max(dt, 1e-3); _bPrev.x = ballPos.x; _bPrev.y = ballPos.y; _bPrev.z = ballPos.z;
    trailHist.unshift([ballPos.x, ballPos.y, ballPos.z]); if (trailHist.length > 14) trailHist.pop();
    var fast = bfl && bfl.kind === "shot" && bspd > 7 && !S.paused;
    trail.forEach(function (tm, i) { var h = trailHist[(i + 1) * 2 - 1]; if (fast && h) { tm.visible = true; tm.position.set(h[0], h[1], h[2]); tm.material.opacity = 0.28 * (1 - i / 7); } else tm.visible = false; });
    ballShadow.material.opacity = Math.max(0.08, 0.45 - ballPos.y * 0.18);
    updateRefs(m, tt); env.setPlayers(plist);
    var sel = S.sel, sv2 = sel ? views[sel.id] : null; ring.visible = !!(sv2 && sv2.g.visible); if (sv2) ring.position.set(sv2.g.position.x, sel.onField ? 0.08 : 0.38, sv2.g.position.z);
    updateHud();
  }
  updateCam(dt);
  if (env.roof) env.roof.visible = camera.position.y < 13.8;   // en vista cenital el techo del pabellón no tapa el campo
  if (m && S.match) { var bp = env.boardPos; bvec.set(bp.x, bp.y, bp.z).project(camera); var dx = camera.position.x - bp.x, dy = camera.position.y - bp.y, dz = camera.position.z - bp.z, vis = bvec.z < 1 && Math.abs(bvec.x) < 0.9 && Math.abs(bvec.y) < 0.85 && (dx * dx + dy * dy + dz * dz) < 1500; if (vis !== S.boardVis) { S.boardVis = vis; $('score').style.display = vis ? 'none' : 'flex'; } }
  syncViews();
  renderer.render(scene, camera);
}
applyQuality(); setView('free'); requestAnimationFrame(frame);
})();
