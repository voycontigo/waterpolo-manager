// Capa de gestión: clubes, plantillas, ligas, copas, carrera, mercado, escudos y guardado.
var M = (function () {
  'use strict';
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function ri(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var ovr = WP.ovr;

  var NAMES = {
    es: ['Marc','Pau','Joan','Álex','Dani','Sergi','Iván','Hugo','Biel','Ferran','Jan','Oriol','Roger','Nil','Adrià','Gerard','Albert','Eric','Mario','Pablo','Javier','Raúl','Víctor','Óscar','Aitor','Unai'],
    int: ['Luka','Nikola','Marko','Andrea','Tomás','Dušan','Stefan','Filip','Gergő','Balázs','Matteo','Luca','Giorgos','Kostas','Ivan','Zoran','Viktor','Bence']
  };
  var SURN = {
    es: ['Ribas','Soler','Vidal','Costa','Molina','Pons','Ferrer','Bosch','Serra','Mas','Vega','Roca','Puig','Vila','Camps','Torres','Navarro','Ortega','Gil','Ramos','Prats','Font','Casals','Pujol','Garriga','Lozano'],
    int: ['Petrović','Kovač','Rossi','Horvat','Conti','Nagy','Szabó','Jovanović','Marinković','Papadopoulos','Ricci','Bianchi','Varga','Tóth','Novak','Ilić','Katić','Moretti']
  };
  var POS15 = ['POR','POR','BOY','BOY','CEN','CEN','LAT','LAT','LAT','EXT','EXT','EXT','DEF','DEF','DEF'];
  var POS_NAME = { POR: 'Portero', BOY: 'Boya', CEN: 'Central', LAT: 'Lateral', EXT: 'Extremo', DEF: 'Defensa' };

  // Clubes reales (nombres reales; colores y niveles orientativos). Los jugadores son siempre inventados.
  var REAL = [
    { n: 'CN Atlètic-Barceloneta', s: 'ABA', l: 'esp', lv: 80, c1: 0x1d4fb8, c2: 0xd62828, sh: 'escudo', ic: 'olas', rg: 'es' },
    { n: 'CN Barcelona', s: 'CNB', l: 'esp', lv: 77, c1: 0x1b3f9e, c2: 0xa50044, sh: 'escudo', ic: 'estrella', rg: 'es' },
    { n: 'CN Terrassa', s: 'TER', l: 'esp', lv: 70, c1: 0x1e3a8a, c2: 0xffffff, sh: 'circulo', ic: 'olas', rg: 'es' },
    { n: 'CN Sabadell', s: 'SAB', l: 'esp', lv: 66, c1: 0x0e6fb8, c2: 0xffffff, sh: 'escudo', ic: 'balon', rg: 'es' },
    { n: 'CN Mediterrani', s: 'MED', l: 'esp', lv: 62, c1: 0x0ea5e9, c2: 0x0b2a4a, sh: 'rombo', ic: 'olas', rg: 'es' },
    { n: 'CN Catalunya', s: 'CAT', l: 'esp', lv: 60, c1: 0xe0a800, c2: 0xc1121f, sh: 'escudo', ic: 'rayo', rg: 'es' },
    { n: 'Real Canoe NC', s: 'CAN', l: 'esp', lv: 58, c1: 0x15803d, c2: 0xffffff, sh: 'hexagono', ic: 'corona', rg: 'es' },
    { n: 'CN Mataró', s: 'MAT', l: 'esp', lv: 56, c1: 0xdc2626, c2: 0xffffff, sh: 'circulo', ic: 'estrella', rg: 'es' },
    { n: 'CN Sant Andreu', s: 'SAN', l: 'esp', lv: 54, c1: 0xb91c1c, c2: 0xf5f5f5, sh: 'escudo', ic: 'balon', rg: 'es' },
    { n: 'CN Echeyde', s: 'ECH', l: 'esp', lv: 52, c1: 0x7c3aed, c2: 0xfacc15, sh: 'rombo', ic: 'rayo', rg: 'es' },
    { n: 'CN Metropole', s: 'MTP', l: 'esp', lv: 50, c1: 0x111827, c2: 0xf97316, sh: 'hexagono', ic: 'olas', rg: 'es' },
    { n: 'Waterpolo Navarra', s: 'NAV', l: 'esp', lv: 47, c1: 0xb91c1c, c2: 0x1e3a8a, sh: 'circulo', ic: 'corona', rg: 'es' },
    { n: 'Pro Recco', s: 'REC', l: 'int', lv: 90, c1: 0x0b5ed7, c2: 0xffffff, sh: 'escudo', ic: 'corona', rg: 'int' },
    { n: 'Olympiacos', s: 'OLY', l: 'int', lv: 87, c1: 0xd90429, c2: 0xffffff, sh: 'circulo', ic: 'estrella', rg: 'int' },
    { n: 'Ferencváros', s: 'FTC', l: 'int', lv: 85, c1: 0x16a34a, c2: 0xffffff, sh: 'escudo', ic: 'balon', rg: 'int' },
    { n: 'VK Novi Beograd', s: 'NBG', l: 'int', lv: 83, c1: 0x1d4ed8, c2: 0xfacc15, sh: 'rombo', ic: 'olas', rg: 'int' },
    { n: 'Jug Dubrovnik', s: 'JUG', l: 'int', lv: 81, c1: 0x0369a1, c2: 0xffffff, sh: 'hexagono', ic: 'rayo', rg: 'int' },
    { n: 'Szolnoki Dózsa', s: 'SZO', l: 'int', lv: 79, c1: 0xdc2626, c2: 0x111827, sh: 'escudo', ic: 'estrella', rg: 'int' },
    { n: 'AN Brescia', s: 'BRE', l: 'int', lv: 77, c1: 0x1e40af, c2: 0xffffff, sh: 'circulo', ic: 'olas', rg: 'int' },
    { n: 'CN Marseille', s: 'MAR', l: 'int', lv: 72, c1: 0x38bdf8, c2: 0x0f172a, sh: 'rombo', ic: 'balon', rg: 'int' }
  ];
  var LEAGUES = { esp: 'Liga española', int: 'Liga internacional' };
  var TRAIN = [
    { k: 'fisico', n: 'Físico', d: 'Mejora resistencia y fuerza.' }, { k: 'natacion', n: 'Natación', d: 'Mejora velocidad y resistencia.' },
    { k: 'lanzamiento', n: 'Lanzamiento', d: 'Mejora el tiro.' }, { k: 'pase', n: 'Pase', d: 'Mejora el pase.' },
    { k: 'defensa', n: 'Defensa', d: 'Mejora la defensa.' }, { k: 'porteros', n: 'Porteros', d: 'Solo entrenan los porteros (parada).' },
    { k: 'tactica', n: 'Táctica', d: 'Pequeña mejora de pase, tiro y defensa, y sube la moral.' }, { k: 'recuperacion', n: 'Recuperación', d: 'Recupera forma física y moral; no hay mejora de atributos.' }
  ];

  // ---------------- jugadores y clubes ----------------
  function setValue(p) { var o = ovr(p), f = p.age < 27 ? 1.2 : p.age > 31 ? 0.6 : 1; p.value = Math.max(15000, Math.round(Math.pow(Math.max(0, o - 30), 2) * 140 * f / 1000) * 1000); p.wage = Math.max(4000, Math.round(p.value * 0.11 / 1000) * 1000); }
  function genPlayer(W, pos, lvl, region, age, hand) {
    age = age || ri(18, 34);
    var ag = age < 21 ? -6 : age < 25 ? -2 : age < 31 ? 0 : age < 34 ? -3 : -6;
    function r(b) { return clamp(Math.round(lvl + ag + b + rnd(-9, 9)), 15, 97); }
    var a = { sho: r(pos === 'LAT' || pos === 'EXT' ? 8 : pos === 'BOY' ? 4 : 0), pas: r(pos === 'CEN' ? 10 : 0), def: r(pos === 'DEF' ? 12 : 0), spd: r(pos === 'EXT' ? 10 : 0), str: r(pos === 'BOY' ? 12 : 0), sta: r(0), gk: pos === 'POR' ? r(14) : ri(5, 20) };
    var p = { id: (W.pre || 'p') + (W.nextId++), name: pick(NAMES[region]) + ' ' + pick(SURN[region]), pos: pos, hand: hand || (Math.random() < (pos === 'LAT' || pos === 'EXT' ? 0.5 : 0.85) ? 'D' : 'Z'), age: age, a: a, mor: 70, fit: 100, contract: ri(1, 4), goals: 0, games: 0 };
    p.pot = clamp(Math.round(ovr(p) + (age < 24 ? ri(4, 16) : ri(0, 4))), 30, 97); setValue(p); return p;
  }
  function genSquad(W, lvl, region) {
    var sq = [], hz = { LAT: 0, EXT: 0 };
    POS15.forEach(function (pos) { var hand; if (pos === 'LAT' || pos === 'EXT') { hand = hz[pos] % 2 === 0 ? 'D' : 'Z'; hz[pos]++; } sq.push(genPlayer(W, pos, lvl, region, null, hand)); });
    return sq;
  }
  function makeClub(W, d) {
    return { id: d.id || 'r_' + d.s, name: d.n, short: d.s, league: d.l, level: d.lv, region: d.rg, c1: d.c1, c2: d.c2, shape: d.sh, icon: d.ic, custom: !!d.custom, budget: d.lv * 8000,
      squad: genSquad(W, d.lv, d.rg), lineup: [], tactics: { def: 'individual', att: 'posicional' } };
  }
  function newWorld(customs) {
    var W = { nextId: 1000, clubs: [] };
    REAL.forEach(function (d) { W.clubs.push(makeClub(W, d)); });
    (customs || []).forEach(function (c) { W.clubs.push(JSON.parse(JSON.stringify(c))); });
    return W;
  }
  function club(W, id) { var cs = W.clubs; for (var i = 0; i < cs.length; i++) if (cs[i].id === id) return cs[i]; return null; }
  function teamRating(c) { var L = WP.lineupOf(c), s = 0; L.forEach(function (r) { s += ovr(r); }); return s / L.length; }

  // ---------------- clubes personalizados ----------------
  function store(k, v) { try { if (v === undefined) { var s = localStorage.getItem(k); return s ? JSON.parse(s) : null; } localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; }
  function customs() { return store('wm3d_customs') || []; }
  function saveCustoms(l) { store('wm3d_customs', l); }
  function newCustom(o) {
    var W = { nextId: Date.now() % 1000000, pre: 'q' }, lv = o.level || 45, cid = 'cx_' + Date.now().toString(36) + ri(0, 999);
    return { id: cid, name: o.name || 'Mi Club', short: (o.short || (o.name || 'MIC').replace(/[^A-Za-zÀ-ú]/g, '').slice(0, 3)).toUpperCase(), league: 'custom', level: lv, region: 'es', c1: o.c1 != null ? o.c1 : 0x1d6fe0, c2: o.c2 != null ? o.c2 : 0xffffff,
      shape: o.shape || 'escudo', icon: o.icon || 'olas', custom: true, budget: lv * 8000, squad: genSquad(W, lv, 'es'), lineup: [], tactics: { def: 'individual', att: 'posicional' } };
  }

  // ---------------- escudos ----------------
  var crestCache = {}, crestImgCache = null;
  // escudos con imagen propia (cargados por el usuario desde el móvil); tienen prioridad sobre el escudo dibujado
  function crestImgs() { if (crestImgCache) return crestImgCache; try { crestImgCache = JSON.parse(localStorage.getItem('wm3d_crestimg') || '{}') || {}; } catch (e) { crestImgCache = {}; } return crestImgCache; }
  function setCrestImg(id, url) { var m = crestImgs(); if (url) m[id] = url; else delete m[id]; try { localStorage.setItem('wm3d_crestimg', JSON.stringify(m)); } catch (e) { return false; } return true; }
  function hexs(c) { return '#' + ('000000' + (c >>> 0).toString(16)).slice(-6); }
  function crest(c, size) {
    if (c && c.id && crestImgs()[c.id]) return crestImgs()[c.id];
    size = size || 64; var key = [c.shape, c.icon, c.c1, c.c2, c.short, size].join('|'); if (crestCache[key]) return crestCache[key];
    if (typeof document === 'undefined') return ''; var cv = document.createElement('canvas'); if (!cv.getContext) return ''; cv.width = cv.height = size; var x = cv.getContext('2d'), s = size;
    x.beginPath();
    if (c.shape === 'circulo') x.arc(s / 2, s / 2, s * 0.46, 0, 6.2832);
    else if (c.shape === 'rombo') { x.moveTo(s / 2, s * 0.04); x.lineTo(s * 0.95, s / 2); x.lineTo(s / 2, s * 0.96); x.lineTo(s * 0.05, s / 2); x.closePath(); }
    else if (c.shape === 'hexagono') { for (var i = 0; i < 6; i++) { var an = Math.PI / 3 * i - Math.PI / 6, px = s / 2 + Math.cos(an) * s * 0.46, py = s / 2 + Math.sin(an) * s * 0.46; if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.closePath(); }
    else { x.moveTo(s * 0.1, s * 0.08); x.lineTo(s * 0.9, s * 0.08); x.lineTo(s * 0.9, s * 0.5); x.quadraticCurveTo(s * 0.9, s * 0.82, s / 2, s * 0.96); x.quadraticCurveTo(s * 0.1, s * 0.82, s * 0.1, s * 0.5); x.closePath(); }
    x.fillStyle = hexs(c.c1); x.fill(); x.lineWidth = Math.max(2, s * 0.06); x.strokeStyle = hexs(c.c2); x.stroke();
    x.strokeStyle = hexs(c.c2); x.fillStyle = hexs(c.c2); x.lineWidth = Math.max(1.5, s * 0.045); x.lineCap = 'round';
    var cx = s / 2, cy = s * 0.44, ic = c.icon;
    if (ic === 'olas') { for (var w = 0; w < 3; w++) { x.beginPath(); for (var k = 0; k <= 12; k++) { var xx = s * 0.26 + k / 12 * s * 0.48, yy = s * (0.32 + w * 0.11) + Math.sin(k / 12 * 6.28 * 1.5) * s * 0.035; if (k) x.lineTo(xx, yy); else x.moveTo(xx, yy); } x.stroke(); } }
    else if (ic === 'estrella') { x.beginPath(); for (var j = 0; j < 10; j++) { var r2 = j % 2 ? s * 0.09 : s * 0.2, a2 = -Math.PI / 2 + j * Math.PI / 5; x.lineTo(cx + Math.cos(a2) * r2, cy + Math.sin(a2) * r2); } x.closePath(); x.fill(); }
    else if (ic === 'balon') { x.beginPath(); x.arc(cx, cy, s * 0.19, 0, 6.2832); x.stroke(); x.beginPath(); x.moveTo(cx - s * 0.19, cy); x.lineTo(cx + s * 0.19, cy); x.moveTo(cx, cy - s * 0.19); x.lineTo(cx, cy + s * 0.19); x.stroke(); }
    else if (ic === 'rayo') { x.beginPath(); x.moveTo(cx + s * 0.06, cy - s * 0.22); x.lineTo(cx - s * 0.12, cy + s * 0.03); x.lineTo(cx, cy + s * 0.03); x.lineTo(cx - s * 0.06, cy + s * 0.22); x.lineTo(cx + s * 0.13, cy - s * 0.05); x.lineTo(cx + s * 0.01, cy - s * 0.05); x.closePath(); x.fill(); }
    else if (ic === 'corona') { x.beginPath(); x.moveTo(cx - s * 0.2, cy + s * 0.12); x.lineTo(cx - s * 0.2, cy - s * 0.1); x.lineTo(cx - s * 0.1, cy); x.lineTo(cx, cy - s * 0.14); x.lineTo(cx + s * 0.1, cy); x.lineTo(cx + s * 0.2, cy - s * 0.1); x.lineTo(cx + s * 0.2, cy + s * 0.12); x.closePath(); x.fill(); }
    x.font = 'bold ' + Math.round(s * (ic === 'letras' ? 0.3 : 0.17)) + 'px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText((c.short || '').slice(0, 3), cx, ic === 'letras' ? s * 0.5 : s * 0.72);
    var url = cv.toDataURL ? cv.toDataURL() : ''; crestCache[key] = url; return url;
  }

  // ---------------- calendario, clasificación, resultados ----------------
  function makeRounds(ids, dbl) {
    var arr = ids.slice(); if (arr.length % 2) arr.push(null); var m = arr.length, rounds = [];
    for (var r = 0; r < m - 1; r++) {
      var pairs = []; for (var i = 0; i < m / 2; i++) { var a = arr[i], b = arr[m - 1 - i]; if (a !== null && b !== null) pairs.push(r % 2 === 0 ? { h: a, a: b, hg: null, ag: null } : { h: b, a: a, hg: null, ag: null }); }
      rounds.push(pairs); arr.splice(1, 0, arr.pop());
    }
    if (dbl) rounds = rounds.concat(rounds.map(function (rd) { return rd.map(function (p) { return { h: p.a, a: p.h, hg: null, ag: null }; }); }));
    return rounds;
  }
  function standings(S) {
    var t = {}; S.leagueIds.forEach(function (id) { t[id] = { id: id, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, pts: 0 }; });
    S.rounds.forEach(function (rd) { rd.forEach(function (m) {
      if (m.hg == null) return; var A = t[m.h], B = t[m.a]; A.pj++; B.pj++; A.gf += m.hg; A.gc += m.ag; B.gf += m.ag; B.gc += m.hg;
      if (m.hg > m.ag) { A.g++; A.pts += 3; B.p++; } else if (m.hg < m.ag) { B.g++; B.pts += 3; A.p++; } else { A.e++; B.e++; A.pts++; B.pts++; }
    }); });
    return Object.keys(t).map(function (k) { return t[k]; }).sort(function (x, y) { return y.pts - x.pts || (y.gf - y.gc) - (x.gf - x.gc) || y.gf - x.gf; });
  }
  function poisson(l) { var L = Math.exp(-l), k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; }
  function creditGoals(c, n) {
    var L = WP.lineupOf(c); L.forEach(function (r) { r.games = (r.games || 0) + 1; r.fit = Math.max(50, (r.fit == null ? 100 : r.fit) - 8); });
    var F = L.filter(function (r) { return r.pos !== 'POR'; }), w = F.map(function (r) { return r.a.sho * r.a.sho; }), sum = w.reduce(function (a, b) { return a + b; }, 0);
    for (var i = 0; i < n; i++) { var x = Math.random() * sum, k = 0; for (; k < F.length - 1; k++) { x -= w[k]; if (x <= 0) break; } F[k].goals = (F[k].goals || 0) + 1; }
  }
  function simQuick(h, a) {
    var rh = teamRating(h), ra = teamRating(a);
    var hg = poisson(clamp(8.5 * Math.exp((rh - ra) / 40) + 0.6, 2, 20)), ag = poisson(clamp(8.5 * Math.exp((ra - rh) / 40), 2, 20));
    creditGoals(h, hg); creditGoals(a, ag); return { hg: hg, ag: ag };
  }
  function quickPens(h, a) { var d = (teamRating(h) - teamRating(a)) / 400, r = [0, 0], i; function s(p) { return Math.random() < p ? 1 : 0; } for (i = 0; i < 5; i++) { r[0] += s(0.72 + d); r[1] += s(0.72 - d); } i = 0; while (r[0] === r[1] && i++ < 20) { r[0] += s(0.72 + d); r[1] += s(0.72 - d); } if (r[0] === r[1]) r[Math.random() < 0.5 ? 0 : 1]++; return r; }

  // ---------------- copa ----------------
  function cupName(N) { return N === 2 ? 'Final' : N === 4 ? 'Semifinales' : N === 8 ? 'Cuartos de final' : N === 16 ? 'Octavos de final' : 'Ronda previa'; }
  function cupDraw(cup, teams, W) {
    var n = teams.length, N = 1; while (N < n) N *= 2;
    var sorted = teams.slice().sort(function (a, b) { return club(W, b).level - club(W, a).level; }), byes = N - n, byeT = sorted.slice(0, byes), rest = shuffle(sorted.slice(byes)), ties = [];
    for (var i = 0; i < rest.length; i += 2) ties.push({ a: rest[i], b: rest[i + 1], hg: null, ag: null, pens: null, w: null });
    cup.rounds.push({ name: cupName(N), N: N, byes: byeT, ties: ties, done: false });
  }
  function cupInit(ids, W) { var c = { ids: ids.slice(), rounds: [], winner: null }; cupDraw(c, ids, W); return c; }
  function cupRoundCount(n) { var k = 0, N = 1; while (N < n) { N *= 2; k++; } return k; }
  function cupFinish(cup, W) { var r = cup.rounds[cup.rounds.length - 1]; r.done = true; var next = r.byes.concat(r.ties.map(function (t) { return t.w; })); if (next.length === 1) cup.winner = next[0]; else cupDraw(cup, next, W); }

  // ---------------- partida / temporadas ----------------
  function leagueIds(W, key, userId) {
    var base = W.clubs.filter(function (c) { return !c.custom && c.league === key; }).map(function (c) { return c.id; }), u = club(W, userId);
    if (u && u.custom) { var weakest = base.map(function (id) { return club(W, id); }).sort(function (a, b) { return a.level - b.level; })[0]; base = base.filter(function (id) { return id !== weakest.id; }); base.push(u.id); }
    return base;
  }
  function makeSeason(G, n, year) {
    var ids = G.mode === 'cup' ? [] : leagueIds(G.world, G.leagueKey, G.user), S = { n: n, year: year, leagueIds: ids, rounds: G.mode === 'cup' ? [] : makeRounds(ids, G.opts.double), cup: null, cal: [], pos: 0, done: false };
    if (G.mode === 'cup') S.cup = cupInit(G.cupIds, G.world); else if (G.mode === 'career') S.cup = cupInit(ids, G.world);
    var R = S.rounds.length, c = S.cup ? cupRoundCount(S.cup.ids.length) : 0, ins = {};
    if (G.mode === 'career') for (var k = 1; k <= c; k++) ins[Math.max(0, Math.floor(R * k / (c + 1)) - 1)] = (ins[Math.max(0, Math.floor(R * k / (c + 1)) - 1)] || 0) + 1;
    for (var i = 0; i < R; i++) { S.cal.push({ t: 'L', i: i }); for (var q = 0; q < (ins[i] || 0); q++) S.cal.push({ t: 'C' }); }
    if (G.mode === 'cup') for (var j = 0; j < c; j++) S.cal.push({ t: 'C' });
    G.world.clubs.forEach(function (cl) { cl.squad.forEach(function (p) { p.goals = 0; p.games = 0; }); });
    return S;
  }
  function newGame(mode, o) {
    var W = newWorld(o.customs || []), u = club(W, o.userId);
    var G = { v: 1, mode: mode, world: W, user: o.userId, leagueKey: o.league || (u && u.league !== 'custom' ? u.league : 'esp'), opts: { minutes: o.minutes || 5, boost: o.boost || 0, double: !!o.double }, coach: { name: o.coach || 'Entrenador', rep: Math.max(20, Math.min(70, Math.round((u ? u.level : 50) * 0.7))) },
      history: [], train: 'lanzamiento', market: null, mtab: 'free', last: null, summary: null, cupIds: null };
    if (mode === 'cup') { var all = shuffle(W.clubs.filter(function (c) { return c.id !== o.userId && !c.custom; }).map(function (c) { return c.id; })); G.cupIds = [o.userId].concat(all.slice(0, (o.cupSize || 8) - 1)); }
    G.season = makeSeason(G, 1, 2026);
    if (mode === 'career') G.market = genMarket(G);
    return G;
  }
  function userClub(G) { return club(G.world, G.user); }
  function nextEvent(G) {
    var S = G.season; if (S.pos >= S.cal.length) return null; var ev = S.cal[S.pos];
    if (ev.t === 'L') { var rd = S.rounds[ev.i], um = rd.filter(function (m) { return m.h === G.user || m.a === G.user; })[0]; return { t: 'L', i: ev.i, round: rd, userMatch: um || null, label: 'Jornada ' + (ev.i + 1) }; }
    var cup = S.cup, r = cup.rounds[cup.rounds.length - 1], ut = r.ties.filter(function (t) { return t.a === G.user || t.b === G.user; })[0];
    return { t: 'C', round: r, userTie: ut || null, label: r.name };
  }
  function applyUser(G, res, rivalId) {
    if (!res) return; var u = userClub(G), L = {}; u.squad.forEach(function (r) { L[r.id] = r; });
    var win = res.u > res.r || (res.u === res.r && res.pens && res.pens[0] > res.pens[1]), lose = res.u < res.r || (res.u === res.r && res.pens && res.pens[0] < res.pens[1]);
    for (var id in (res.goalsBy || {})) if (L[id]) L[id].goals = (L[id].goals || 0) + res.goalsBy[id];
    for (var id2 in (res.fat || {})) if (L[id2]) { L[id2].fit = clamp(Math.round(100 - res.fat[id2] * 75), 35, 100); L[id2].games = (L[id2].games || 0) + 1; }
    u.squad.forEach(function (r) { r.mor = clamp(Math.round((r.mor == null ? 70 : r.mor) + (win ? 4 : lose ? -4 : 0)), 20, 100); });
    afterUserMatch(G, res, rivalId, win, lose);
  }
  // ---------------- carrera viva: forma, lesiones, directiva, patrocinio, cantera y noticias ----------------
  function news(G, n) { G.news = G.news || []; G.newsId = (G.newsId || 0) + 1; n.id = 'n' + G.newsId; n.wk = G.season ? G.season.pos + 1 : 0; n.sn = G.season ? G.season.n : 1; n.read = false; G.news.unshift(n); if (G.news.length > 40) G.news.length = 40; return n; }
  function afterUserMatch(G, res, rivalId, win, lose) {
    var u = userClub(G), L = {}; u.squad.forEach(function (r) { L[r.id] = r; });
    // forma = media de las notas de los últimos 5 partidos
    for (var id in (res.ratings || {})) if (L[id]) { var p = L[id]; p.formL = (p.formL || []).concat(res.ratings[id]).slice(-5); p.form = Math.round(p.formL.reduce(function (a, b) { return a + b; }, 0) / p.formL.length * 10) / 10; }
    // promesas de minutos
    u.squad.forEach(function (p) { if (p.promise > 0) { if (res.fat && res.fat[p.id] !== undefined) p.promise--; else { p.promise = 0; p.mor = clamp(p.mor - 15, 20, 100); news(G, { kind: 'info', title: p.name + ' se siente engañado', text: 'Le prometiste minutos y no ha jugado. Su moral baja.' }); } } });
    // lesiones: más probables cuanto más cansado acabó el jugador
    for (var id2 in (res.fat || {})) if (L[id2] && !(L[id2].inj > 0)) {
      var q = L[id2], ch = 0.018 + res.fat[id2] * 0.045;
      if (Math.random() < ch) { var grave = Math.random() < 0.15, wk = grave ? ri(5, 9) : ri(1, 3); q.inj = wk; news(G, { kind: 'inj', title: 'Lesión: ' + q.name, text: (grave ? 'Lesión seria' : 'Molestias musculares') + '. Estará de baja ' + wk + (wk === 1 ? ' semana.' : ' semanas.') }); }
    }
    if (G.mode !== 'career') return;
    // patrocinador: prima por victoria
    if (G.bonus) { if (win) { u.budget += G.bonus.amt; news(G, { kind: 'money', title: 'Prima cobrada', text: 'El patrocinador paga ' + fmtE(G.bonus.amt) + ' por la victoria.' }); } else news(G, { kind: 'info', title: 'Sin prima', text: 'No se ganó el partido: el patrocinador no paga la prima.' }); G.bonus = null; }
    // confianza de la directiva según el resultado y lo que se esperaba
    var rv = rivalId ? club(G.world, rivalId) : null, exp = rv ? clamp(0.5 + (teamRating(u) - teamRating(rv)) / 28, 0.12, 0.88) : 0.5, act = win ? 1 : lose ? 0 : 0.5;
    var b0 = G.board == null ? 60 : G.board; G.board = clamp(Math.round(b0 + (act - exp) * 12), 0, 100);
    if (b0 >= 30 && G.board < 30) news(G, { kind: 'board', title: 'La directiva está preocupada', text: 'Los resultados no acompañan. Si la confianza sigue bajando, podrías perder el puesto.' });
    if (b0 < 75 && G.board >= 75) news(G, { kind: 'board', title: 'La directiva, encantada', text: 'El presidente destaca el buen momento del equipo.' });
    if (G.board <= 8 && !G.fired) {
      var S = G.season, cand = shuffle(S.leagueIds.filter(function (cid) { var c = club(G.world, cid); return cid !== G.user && c && !c.custom && c.level <= u.level + 2; })).slice(0, 3);
      G.fired = { offers: cand }; news(G, { kind: 'board', title: 'Destituido', text: 'La directiva de ' + u.name + ' ha decidido prescindir de ti.' });
    }
  }
  // sucesos de la semana (solo carrera): peticiones de jugadores, ofertas por tus figuras y patrocinadores
  function weekEvents(G) {
    var u = userClub(G); u.squad.forEach(function (p) { if (p.inj > 0) { p.inj--; if (p.inj === 0) news(G, { kind: 'inj', title: p.name + ' recibe el alta', text: 'Ya está disponible para jugar.' }); } });
    if ((G.news || []).some(function (n) { return n.choices && !n.done; }) || Math.random() > 0.32) return;
    var r = Math.random(), lu = lineupIds(u);
    if (r < 0.4) {   // un suplente pide minutos
      var bench = u.squad.filter(function (p) { return lu.indexOf(p.id) < 0 && p.pos !== 'POR' && !(p.inj > 0) && !p.promise && ovr(p) >= 45; }).sort(function (a, b) { return ovr(b) - ovr(a); });
      if (bench.length) { var p = bench[0]; news(G, { kind: 'player', pid: p.id, title: p.name + ' pide más minutos', text: 'Cree que merece jugar más. ¿Qué le dices?', choices: [{ k: 'promise', l: 'Prometerle minutos' }, { k: 'earn', l: 'Que se lo gane entrenando' }] }); return; }
    }
    if (r < 0.72) {   // oferta por uno de tus mejores jugadores
      var best = u.squad.filter(function (p) { return !(p.inj > 0); }).sort(function (a, b) { return ovr(b) - ovr(a); }).slice(0, 3), buyers = G.world.clubs.filter(function (c) { return c.id !== G.user && !c.custom && c.level >= u.level - 2; });
      if (best.length && buyers.length && u.squad.length >= 13) { var bp = pick(best), by = pick(buyers), amt = Math.round(bp.value * rnd(1.15, 1.7) / 1000) * 1000;
        news(G, { kind: 'offer', pid: bp.id, buyer: by.id, amt: amt, title: by.name + ' quiere fichar a ' + bp.name, text: 'Ofrecen ' + fmtE(amt) + ' (valor de mercado ' + fmtE(bp.value) + ').', choices: [{ k: 'accept', l: 'Aceptar la oferta' }, { k: 'reject', l: 'Rechazar' }] }); return; }
    }
    if (!G.bonus) { var amt2 = Math.round(u.level * rnd(250, 450) / 100) * 100; news(G, { kind: 'sponsor', amt: amt2, title: 'Propuesta de un patrocinador', text: 'Pagaría ' + fmtE(amt2) + ' si ganas el próximo partido. Si aceptas y no ganas, a la directiva no le gustará.', choices: [{ k: 'accept', l: 'Aceptar el reto' }, { k: 'reject', l: 'No, gracias' }] }); }
  }
  function newsChoice(G, id, k) {
    var n = (G.news || []).filter(function (x) { return x.id === id; })[0]; if (!n || n.done) return null; var u = userClub(G), p = n.pid ? u.squad.filter(function (r) { return r.id === n.pid; })[0] : null; n.done = true;
    if (n.kind === 'player' && p) { if (k === 'promise') { p.mor = clamp(p.mor + 10, 20, 100); p.promise = 3; n.res = 'Le has prometido minutos en los próximos 3 partidos. Ponlo en la convocatoria.'; } else { p.mor = clamp(p.mor - 10, 20, 100); n.res = 'No le ha gustado: su moral baja.'; } }
    else if (n.kind === 'offer' && p) {
      if (k === 'accept') { u.budget += n.amt; u.squad.splice(u.squad.indexOf(p), 1); u.lineup = (u.lineup || []).filter(function (i) { return i !== p.id; }); var bc = club(G.world, n.buyer); if (bc) bc.squad.push(p); n.res = 'Traspaso cerrado: ingresas ' + fmtE(n.amt) + '.'; if (u.squad.length < 13) { var rp = genPlayer(G.world, p.pos, u.level - 10, u.region || 'es', ri(18, 20)); u.squad.push(rp); n.res += ' Sube ' + rp.name + ' del filial para cubrir la plaza.'; } }
      else { if (Math.random() < 0.4) { p.mor = clamp(p.mor - 6, 20, 100); n.res = 'Rechazada. A ' + p.name + ' le hacía ilusión el cambio: su moral baja un poco.'; } else n.res = 'Oferta rechazada.'; }
    } else if (n.kind === 'sponsor') { if (k === 'accept') { G.bonus = { amt: n.amt }; n.res = 'Aceptado: prima de ' + fmtE(n.amt) + ' si ganas el próximo partido.'; } else n.res = 'Propuesta rechazada.'; }
    else if (!p) n.res = 'El jugador ya no está en el club.';
    return n.res;
  }
  // partido simulado (sin 3D): mismas consecuencias de directiva, prima y lesiones, sin notas individuales
  function simUserAfter(G, gf, gc, rivalId) { var fat = {}; WP.lineupOf(userClub(G)).forEach(function (r) { fat[r.id] = 0.45; }); afterUserMatch(G, { fat: fat }, rivalId, gf > gc, gf < gc); }
  function unreadNews(G) { return (G.news || []).filter(function (n) { return !n.read || (n.choices && !n.done); }).length; }
  // la cantera: cada temporada suben 1 o 2 juveniles con mucho margen de mejora
  function youthIntake(G) {
    var u = userClub(G), n = Math.random() < 0.55 ? 1 : 2, names = [];
    for (var i = 0; i < n; i++) { var pos = pick(['BOY', 'CEN', 'LAT', 'EXT', 'DEF', 'LAT', 'EXT']), p = genPlayer(G.world, pos, u.level - 15, u.region || 'es', ri(16, 17)); p.pot = clamp(Math.round(ovr(p) + ri(14, 32)), 40, 95); p.youth = true; p.contract = 3; setValue(p); u.squad.push(p); names.push(p.name + ' (' + pos + ', ' + p.age + ' años, potencial ' + p.pot + ')'); }
    news(G, { kind: 'youth', title: 'Suben de la cantera', text: names.join(' · ') });
  }
  function acceptFired(G, clubId) { takeJob(G, clubId); G.fired = null; G.board = 55; news(G, { kind: 'board', title: 'Nuevo banquillo', text: 'Firmas por ' + userClub(G).name + '. La nueva directiva confía en ti.' }); }
  function resolveEvent(G, userRes) {
    var S = G.season, ev = nextEvent(G); if (!ev) return null; var out = { label: ev.label, results: [] }, u = userClub(G);
    if (ev.t === 'L') {
      ev.round.forEach(function (m) {
        var isU = m.h === G.user || m.a === G.user;
        if (isU && userRes) { var uh = m.h === G.user; m.hg = uh ? userRes.u : userRes.r; m.ag = uh ? userRes.r : userRes.u; applyUser(G, userRes, uh ? m.a : m.h); }
        else { var r = simQuick(club(G.world, m.h), club(G.world, m.a)); m.hg = r.hg; m.ag = r.ag; if (isU) simUserAfter(G, m.h === G.user ? r.hg : r.ag, m.h === G.user ? r.ag : r.hg, m.h === G.user ? m.a : m.h); }
        if (isU && m.h === G.user) u.budget += u.level * 120;
        out.results.push({ h: m.h, a: m.a, hg: m.hg, ag: m.ag });
      });
    } else {
      var cup = S.cup, r0 = cup.rounds[cup.rounds.length - 1];
      r0.ties.forEach(function (t) {
        var isU = t.a === G.user || t.b === G.user;
        if (isU && userRes) { var ua = t.a === G.user; t.hg = ua ? userRes.u : userRes.r; t.ag = ua ? userRes.r : userRes.u; if (userRes.pens) t.pens = ua ? userRes.pens : [userRes.pens[1], userRes.pens[0]]; applyUser(G, userRes, ua ? t.b : t.a); }
        else { var r = simQuick(club(G.world, t.a), club(G.world, t.b)); t.hg = r.hg; t.ag = r.ag; if (isU) simUserAfter(G, t.a === G.user ? r.hg : r.ag, t.a === G.user ? r.ag : r.hg, t.a === G.user ? t.b : t.a); }
        if (t.hg === t.ag && !t.pens) t.pens = quickPens(club(G.world, t.a), club(G.world, t.b));
        t.w = t.hg > t.ag ? t.a : t.hg < t.ag ? t.b : (t.pens[0] > t.pens[1] ? t.a : t.b);
        out.results.push({ h: t.a, a: t.b, hg: t.hg, ag: t.ag, pens: t.pens });
      });
      cupFinish(cup, G.world);
    }
    S.pos++; G.last = out; weekTick(G); if (G.mode === 'career') weekEvents(G); else userClub(G).squad.forEach(function (p) { if (p.inj > 0) p.inj--; }); if (S.pos >= S.cal.length) S.done = true; return out;
  }

  // ---------------- semana: entrenamiento y finanzas ----------------
  function bump(p, k, pr) { var f = p.age < 24 ? 1.6 : p.age < 30 ? 1 : 0.4; if (Math.random() < pr * f * (p.pot > ovr(p) ? 1 : 0.3)) p.a[k] = Math.min(99, p.a[k] + 1); }
  function trainWeek(c, focus) {
    c.squad.forEach(function (p) {
      if (focus === 'recuperacion') { p.fit = Math.min(100, (p.fit == null ? 100 : p.fit) + 15); p.mor = Math.min(100, p.mor + 2); return; }
      p.fit = Math.max(40, (p.fit == null ? 100 : p.fit) - 3);
      if (focus === 'fisico') { bump(p, 'sta', 0.12); bump(p, 'str', 0.1); } else if (focus === 'natacion') { bump(p, 'spd', 0.12); bump(p, 'sta', 0.1); }
      else if (focus === 'lanzamiento') bump(p, 'sho', 0.16); else if (focus === 'pase') bump(p, 'pas', 0.16); else if (focus === 'defensa') bump(p, 'def', 0.16);
      else if (focus === 'porteros') { if (p.pos === 'POR') bump(p, 'gk', 0.25); } else if (focus === 'tactica') { bump(p, 'pas', 0.06); bump(p, 'sho', 0.06); bump(p, 'def', 0.06); p.mor = Math.min(100, p.mor + 2); }
      setValue(p);
    });
  }
  function weekTick(G) {
    G.world.clubs.forEach(function (c) { c.squad.forEach(function (p) { p.fit = Math.min(100, (p.fit == null ? 100 : p.fit) + 10); p.mor = Math.round((p.mor == null ? 70 : p.mor) + (70 - (p.mor == null ? 70 : p.mor)) * 0.1); }); });
    if (G.mode !== 'career') return;
    var u = userClub(G); trainWeek(u, G.train);
    var wages = Math.round(u.squad.reduce(function (s, p) { return s + p.wage; }, 0) / 26), income = u.level * 170; u.budget += income - wages; G.fin = { income: income, wages: wages };
    if (G.season.pos % 6 === 0) G.market = genMarket(G);
  }

  // ---------------- mercado ----------------
  var POSL = ['POR', 'BOY', 'CEN', 'LAT', 'EXT', 'DEF'];
  function genMarket(G) {
    var u = userClub(G), W = G.world, list = [], i;
    for (i = 0; i < 8; i++) { var p = genPlayer(W, pick(POSL), u.level + ri(-12, 6), u.region || 'es', ri(20, 35)); list.push({ kind: 'free', p: p, fee: Math.round(p.value * 0.15 / 1000) * 1000, from: null }); }
    for (i = 0; i < 4; i++) { var y = genPlayer(W, pick(POSL), u.level - 14, u.region || 'es', ri(17, 20)); y.pot = clamp(y.pot + ri(8, 18), 40, 97); setValue(y); list.push({ kind: 'free', p: y, fee: Math.round(y.value * 0.25 / 1000) * 1000, from: null, young: true }); }
    var others = shuffle(W.clubs.filter(function (c) { return c.id !== G.user && !c.custom && c.squad.length > 13; }));
    for (i = 0; i < 10 && i < others.length; i++) { var c = others[i], pl = pick(c.squad.filter(function (r) { return r.pos !== 'POR' || c.squad.filter(function (q) { return q.pos === 'POR'; }).length > 2; })); if (pl) list.push({ kind: 'club', p: pl, fee: Math.round(pl.value * 1.25 / 1000) * 1000, from: c.id }); }
    return list;
  }
  function buy(G, idx) {
    var e = G.market[idx], u = userClub(G); if (!e) return 'No disponible'; if (u.budget < e.fee) return 'Presupuesto insuficiente'; if (u.squad.length >= 18) return 'Plantilla completa (máx. 18)';
    if (e.kind === 'club') { var src = club(G.world, e.from); if (!src || src.squad.indexOf(e.p) < 0) return 'Ya no está disponible'; src.squad.splice(src.squad.indexOf(e.p), 1); src.budget += e.fee; src.squad.push(genPlayer(G.world, e.p.pos, src.level - 6, src.region || 'es', ri(18, 22))); src.lineup = []; }
    u.budget -= e.fee; e.p.contract = 3; u.squad.push(e.p); G.market.splice(idx, 1); return 'Fichado: ' + e.p.name;
  }
  function sell(G, pid) {
    var u = userClub(G), p = u.squad.filter(function (r) { return r.id === pid; })[0]; if (!p) return 'No encontrado'; if (u.squad.length <= 13) return 'Mínimo 13 jugadores';
    if (p.pos === 'POR' && u.squad.filter(function (r) { return r.pos === 'POR'; }).length <= 2) return 'Necesitas al menos 2 porteros';
    u.squad.splice(u.squad.indexOf(p), 1); u.lineup = (u.lineup || []).filter(function (i) { return i !== pid; }); if (u.lineup.length !== 7) u.lineup = []; u.budget += Math.round(p.value * 0.8); return 'Vendido: ' + p.name + ' (+' + fmtE(Math.round(p.value * 0.8)) + ')';
  }
  function renew(G, pid) {
    var u = userClub(G), p = u.squad.filter(function (r) { return r.id === pid; })[0]; if (!p) return 'No encontrado'; var cost = Math.round(p.wage * 0.6 / 1000) * 1000; if (u.budget < cost) return 'Presupuesto insuficiente';
    u.budget -= cost; p.contract += 2; p.wage = Math.round(p.wage * 1.1 / 1000) * 1000; return 'Renovado ' + p.name + ' (−' + fmtE(cost) + ')';
  }
  function fmtE(n) { return (Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' €'; }

  // ---------------- fin de temporada (carrera) ----------------
  function objectiveFor(G) { var ids = G.season.leagueIds, sorted = ids.map(function (id) { return club(G.world, id); }).sort(function (a, b) { return b.level - a.level; }), rk = sorted.findIndex(function (c) { return c.id === G.user; }) + 1; return Math.max(1, Math.min(ids.length - 1, rk - 1)); }
  function progress(G, c) {
    var keep = [];
    c.squad.forEach(function (p) {
      p.age++; p.contract--;
      var o = ovr(p), keys = ['sho', 'pas', 'def', 'spd', 'str', 'sta'];
      if (p.age <= 24) keys.forEach(function (k) { if (Math.random() < 0.5 && p.pot > o) p.a[k] = Math.min(99, p.a[k] + ri(0, 3)); });
      else if (p.age <= 29) keys.forEach(function (k) { if (Math.random() < 0.25) p.a[k] = clamp(p.a[k] + ri(-1, 1), 10, 99); });
      else keys.forEach(function (k) { if (Math.random() < (p.age >= 33 ? 0.7 : 0.45)) p.a[k] = Math.max(10, p.a[k] - ri(0, 2)); });
      if (p.pos === 'POR') p.a.gk = clamp(p.a.gk + (p.age <= 27 ? ri(0, 2) : p.age >= 33 ? -ri(0, 3) : ri(-1, 1)), 10, 99);
      if (p.age >= 36 || (p.age >= 33 && Math.random() < 0.35)) { keep.push(genPlayer(G.world, p.pos, c.level - 6, c.region || 'es', ri(17, 20), p.hand)); }
      else { if (c.id !== G.user && p.contract <= 0) p.contract = 2; setValue(p); keep.push(p); }
    });
    c.squad = keep; c.lineup = []; c.level = clamp(c.level + ri(-1, 1), 30, 95);
  }
  function endSeason(G) {
    var S = G.season, st = standings(S), n = st.length, pos = st.findIndex(function (x) { return x.id === G.user; }) + 1, u = userClub(G), champ = st[0].id, cupW = S.cup ? S.cup.winner : null;
    var obj = objectiveFor(G), met = pos <= obj, prize = Math.round((n - pos + 1) * u.level * 500 + (champ === G.user ? 20000 : 0) + (cupW === G.user ? 10000 : 0));
    u.budget += prize; G.coach.rep = clamp(Math.round(G.coach.rep + (obj - pos) * 1.5 + (champ === G.user ? 8 : 0) + (cupW === G.user ? 4 : 0)), 10, 100);
    G.history.push({ season: S.n, year: S.year, club: u.name, pos: pos, n: n, champ: club(G.world, champ).name, cup: cupW ? club(G.world, cupW).name : null, obj: obj, met: met });
    G.world.clubs.forEach(function (c) { progress(G, c); });
    var expiring = u.squad.filter(function (p) { return p.contract <= 0; }).map(function (p) { return p.id; });
    var cand = G.world.clubs.filter(function (c) { return c.id !== G.user && !c.custom && c.level >= u.level - 3 && c.level <= G.coach.rep + 12; }), offers = [];
    if (pos <= 4 || Math.random() < 0.5) offers = shuffle(cand).slice(0, 3).map(function (c) { return c.id; });
    G.summary = { pos: pos, n: n, champ: champ, cupW: cupW, prize: prize, obj: obj, met: met, expiring: expiring, offers: offers, renewed: [] };
    return G.summary;
  }
  function newSeasonCareer(G) {
    var u = userClub(G), sm = G.summary || {}, drop = (sm.expiring || []).filter(function (id) { return (sm.renewed || []).indexOf(id) < 0; });
    u.squad = u.squad.filter(function (p) { return drop.indexOf(p.id) < 0; }); u.lineup = [];
    while (u.squad.length < 13) { var need = POSL.filter(function (ps) { return u.squad.filter(function (r) { return r.pos === ps; }).length < (ps === 'POR' ? 2 : 1); })[0] || pick(POSL); u.squad.push(genPlayer(G.world, need, u.level - 8, u.region || 'es', ri(18, 22))); }
    G.summary = null; G.season = makeSeason(G, G.season.n + 1, G.season.year + 1); G.market = genMarket(G); G.last = null; youthIntake(G); G.board = clamp((G.board == null ? 60 : G.board) + (sm.met ? 12 : -12), 15, 90);
  }
  function takeJob(G, clubId) {
    var c = club(G.world, clubId); if (!c) return; G.user = clubId; G.leagueKey = c.league === 'custom' ? G.leagueKey : c.league;
    if (G.summary) { G.summary.expiring = c.squad.filter(function (p) { return p.contract <= 0; }).map(function (p) { return p.id; }); G.summary.renewed = []; G.summary.offers = []; }
  }
  function topScorers(G, n) {
    var ids = G.season.cup && G.mode === 'cup' ? G.season.cup.ids : G.season.leagueIds, list = [];
    ids.forEach(function (id) { var c = club(G.world, id); c.squad.forEach(function (p) { if (p.goals > 0) list.push({ p: p, c: c }); }); });
    return list.sort(function (a, b) { return b.p.goals - a.p.goals; }).slice(0, n || 10);
  }
  function lineupIds(c) { return WP.lineupOf(c).map(function (r) { return r.id; }); }
  function setLineup(c, ids) { c.lineup = ids; if (!WP.validLineup(c)) { c.lineup = []; return false; } return true; }

  function save(G) { store('wm3d_g_' + G.mode, G); }
  function load(mode) { return store('wm3d_g_' + mode); }
  function wipe(mode) { try { localStorage.removeItem('wm3d_g_' + mode); } catch (e) {} }

  return { REAL: REAL, LEAGUES: LEAGUES, TRAIN: TRAIN, POS_NAME: POS_NAME, ovr: ovr, newWorld: newWorld, club: club, customs: customs, saveCustoms: saveCustoms, newCustom: newCustom, genSquad: genSquad, genPlayer: genPlayer, setValue: setValue,
    news: news, newsChoice: newsChoice, unreadNews: unreadNews, acceptFired: acceptFired, crest: crest, crestImgs: crestImgs, setCrestImg: setCrestImg, hexs: hexs, standings: standings, teamRating: teamRating, newGame: newGame, userClub: userClub, nextEvent: nextEvent, resolveEvent: resolveEvent, genMarket: genMarket, buy: buy, sell: sell, renew: renew, fmtE: fmtE,
    endSeason: endSeason, newSeasonCareer: newSeasonCareer, takeJob: takeJob, topScorers: topScorers, lineupIds: lineupIds, setLineup: setLineup, objectiveFor: objectiveFor, save: save, load: load, wipe: wipe, quickPens: quickPens, simQuick: simQuick, makeSeason: makeSeason, leagueIds: leagueIds };
})();
if (typeof module !== 'undefined') module.exports = M;
