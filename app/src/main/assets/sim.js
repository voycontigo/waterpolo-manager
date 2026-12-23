// Motor de partido de waterpolo (sin gráficos). Metros y segundos de simulación; reloj mostrado = sim * K.
var WP = (function () {
  var K = 2, HL = 15, HW = 10, PERIOD = 480 / K, SHOT = 30 / K, EXCL = 20 / K;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function dist(a, b) { var dx = a.x - b.x, dz = a.z - b.z; return Math.sqrt(dx * dx + dz * dz); }
  function segDist(px, pz, ax, az, bx, bz) {
    var dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz; if (l2 < 1e-6) return Math.hypot(px - ax, pz - az);
    var t = clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1); return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
  }

  // ---- gorros: cada equipo tiene 2 alternativas y se elige la combinación más distinta posible ----
  function cdist(a, b) {
    var r1 = (a >> 16) & 255, g1 = (a >> 8) & 255, b1 = a & 255, r2 = (b >> 16) & 255, g2 = (b >> 8) & 255, b2 = b & 255, rm = (r1 + r2) / 2, dr = r1 - r2, dg = g1 - g2, db = b1 - b2;
    return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db);
  }
  function lum(c) { return 0.299 * ((c >> 16) & 255) + 0.587 * ((c >> 8) & 255) + 0.114 * (c & 255); }
  var GK_RED = 0xe02020;
  function redPen(c) { return Math.max(0, 220 - cdist(c, GK_RED)) * 3; }      // los gorros de campo no deben parecerse al rojo de los porteros
  function capOptions(club) {
    var c1 = club.c1 !== undefined ? club.c1 : club.color, c2 = club.c2;
    if (c2 === undefined || cdist(c1, c2) < 150) c2 = lum(c1) > 140 ? 0x1e3a8a : 0xffffff;
    return [c1, c2];
  }
  function chooseCaps(club0, club1) {
    var A = capOptions(club0), B = capOptions(club1), best = null, bs = -1e9;
    for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) {
      var sc = cdist(A[i], B[j]) - redPen(A[i]) - redPen(B[j]) - (i ? 12 : 0) - (j ? 12 : 0);
      if (sc > bs) { bs = sc; best = [A[i], B[j]]; }
    }
    if (cdist(best[0], best[1]) < 200) {            // última salvaguarda: nunca dos gorros parecidos
      var pool = [0xffffff, 0x1e3a8a, 0x111827, 0xfacc15, 0x16a34a], pick1 = best[1], pd = -1;
      pool.forEach(function (c) { var d = cdist(best[0], c) - redPen(c); if (d > pd) { pd = d; pick1 = c; } }); best = [best[0], pick1];
    }
    return best;
  }
  var NAMES = ['Marc','Pau','Joan','Álex','Dani','Sergi','Iván','Hugo','Luka','Nikola','Marko','Andrea','Tomás','Rafa','Biel','Ferran','Jan','Oriol'];
  var SURN = ['Ribas','Soler','Vidal','Costa','Petrović','Rossi','Molina','Pons','Kovač','Ferrer','Bosch','Serra','Horvat','Conti','Gil','Mas','Vega','Roca'];
  var ROLES13 = ['POR','BOY','CEN','LAT','LAT','EXT','EXT','POR','BOY','LAT','EXT','DEF','CEN'];
  // lateralidad: izquierda del ataque = diestros, derecha = zurdos
  var HANDS = ['D','D','D','D','Z','D','Z','D','D','Z','D','D','Z'];
  var CLUBS = [
    { name: 'CN Rubí', level: 52, color: 0xffffff }, { name: 'CN Terrassa', level: 60, color: 0x1e3a8a },
    { name: 'CN Sabadell', level: 56, color: 0xdc2626 }, { name: 'CN Mataró', level: 48, color: 0x16a34a },
    { name: 'CN Atlètic', level: 66, color: 0xf59e0b }, { name: 'CN Barceloneta', level: 74, color: 0x7c3aed },
    { name: 'CN Mediterrani', level: 70, color: 0x0ea5e9 }, { name: 'CN Catalunya', level: 64, color: 0x111827 }
  ];

  function mkAttr(role, lvl) {
    function r(b) { return clamp(Math.round(lvl + b + rnd(-9, 9)), 15, 99); }
    return { sho: r(role === 'LAT' || role === 'EXT' ? 8 : role === 'BOY' ? 4 : 0), pas: r(role === 'CEN' ? 10 : 0), def: r(role === 'DEF' ? 12 : 0),
      spd: r(role === 'EXT' ? 10 : 0), str: r(role === 'BOY' ? 12 : 0), sta: r(0), gk: role === 'POR' ? r(14) : Math.round(rnd(5, 20)) };
  }

  var W_OVR = { POR: { gk: .70, sta: .10, spd: .10, pas: .10 }, BOY: { str: .30, sho: .25, pas: .15, def: .15, sta: .15 }, CEN: { pas: .30, sho: .20, def: .10, spd: .15, sta: .25 },
    LAT: { sho: .30, str: .20, sta: .20, pas: .15, spd: .15 }, EXT: { spd: .30, sho: .25, pas: .15, sta: .15, str: .15 }, DEF: { def: .35, str: .20, spd: .15, sta: .15, pas: .15 } };
  function ovr(r) { var w = W_OVR[r.pos] || W_OVR.DEF, s = 0, k; for (k in w) s += (r.a[k] || 0) * w[k]; return s; }
  function validLineup(club) {
    var ids = club.lineup; if (!ids || ids.length !== 7) return false; var sq = {}; club.squad.forEach(function (r) { sq[r.id] = r; });
    var gk = 0; for (var i = 0; i < 7; i++) { if (!sq[ids[i]] || sq[ids[i]].inj > 0) return false; if (sq[ids[i]].pos === 'POR') gk++; } return gk === 1;
  }
  function autoLineup(squad) {
    var fitP = squad.filter(function (r) { return !(r.inj > 0); }); if (fitP.filter(function (r) { return r.pos === 'POR'; }).length < 1 || fitP.length < 7) fitP = squad;   // los lesionados no juegan
    var by = fitP.slice().sort(function (a, b) { return ovr(b) - ovr(a); }), used = {}, out = [];
    function take(role, n) { by.forEach(function (r) { if (n > 0 && !used[r.id] && r.pos === role) { used[r.id] = 1; out.push(r); n--; } }); }
    take('POR', 1); take('BOY', 1); take('CEN', 1); take('LAT', 2); take('EXT', 2);
    by.forEach(function (r) { if (out.length < 7 && !used[r.id] && r.pos !== 'POR') { used[r.id] = 1; out.push(r); } });
    return out;
  }
  function lineupOf(club) { if (validLineup(club)) { var m = {}; club.squad.forEach(function (r) { m[r.id] = r; }); return club.lineup.map(function (i) { return m[i]; }).sort(function (a, b) { return (b.pos === 'POR' ? 1 : 0) - (a.pos === 'POR' ? 1 : 0); }); } return autoLineup(club.squad); }
  function matchSquad(club) {
    var L = lineupOf(club), used = {}; L.forEach(function (r) { used[r.id] = 1; });
    var rest = club.squad.filter(function (r) { return !used[r.id] && !(r.inj > 0); }).sort(function (a, b) { return ovr(b) - ovr(a); }), bench = rest.slice(0, 6);
    if (!bench.some(function (r) { return r.pos === 'POR'; })) { var g = rest.filter(function (r) { return r.pos === 'POR'; })[0]; if (g && bench.length) bench[bench.length - 1] = g; }
    return { field: L, bench: bench };
  }
  function simPlayer(rec, idx, i, boost) {
    var fb = rec.form ? clamp((rec.form - 6.5) * 1.6, -3, 3) : 0;   // la forma reciente (notas de los últimos partidos) da un pequeño empujón
    var a = {}; for (var k in rec.a) a[k] = clamp(rec.a[k] + (boost || 0) + fb, 1, 99);
    return { team: idx, id: idx * 20 + i, num: 0, role: rec.pos, name: rec.name, a: a, rec: rec, hand: rec.hand || 'D', mor: rec.mor == null ? 70 : rec.mor,
      x: 0, z: 0, vx: 0, vz: 0, head: idx === 0 ? Math.PI / 2 : -Math.PI / 2, fat: clamp((100 - (rec.fit == null ? 100 : rec.fit)) / 100 * 0.6, 0, 0.6), excl: 0, out: false, onField: false, fouls: 0, goals: 0, mv: 0, played: false, exc: 0, fouledOut: false, sub: null, waitFor: null, wall: false };
  }
  // Estilo de juego habitual de cada club (cuando no tiene tácticas guardadas): sirve para estudiar al rival antes del partido.
  var STYLES = [['individual', 'posicional'], ['zona', 'exterior'], ['presion', 'contraataque'], ['individual', 'boya'], ['zona', 'circulacion'], ['conservadora', 'contraataque'], ['individual', 'exterior'], ['presion', 'boya'], ['conservadora', 'circulacion']];
  function ppOf(club) { var id = String(club.id || club.name || ''), h = 7; for (var i = 0; i < id.length; i++) h = (h * 17 + id.charCodeAt(i)) >>> 0; return h % 3 === 0 ? '33' : '42'; }
  function styleOf(club) { var id = String(club.id || club.name || ''), h = 0; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return STYLES[h % STYLES.length]; }
  var TNAME = { '42': '4-2', '33': '3-3', individual: 'individual', zona: 'zona', presion: 'presión alta', conservadora: 'conservadora', posicional: 'posicional', contraataque: 'contraataque', boya: 'juego de boya', circulacion: 'circulación', exterior: 'tiro exterior' };
  // Qué funciona contra qué (resumen de los efectos de las tácticas, comprobado con simulaciones)
  var TACINFO = {
    attVsDef: { individual: { good: ['boya', 'contraataque'], bad: ['exterior'] }, zona: { good: ['exterior', 'contraataque'], bad: ['boya'] },
      presion: { good: ['circulacion', 'boya'], bad: ['exterior', 'contraataque'] }, conservadora: { good: ['exterior', 'boya'], bad: ['contraataque'] } },
    defVsAtt: { posicional: { good: ['conservadora', 'zona'], bad: [] }, contraataque: { good: ['conservadora'], bad: ['individual'] }, boya: { good: ['zona'], bad: ['individual'] },
      circulacion: { good: ['conservadora', 'zona'], bad: ['presion'] }, exterior: { good: ['individual', 'presion'], bad: ['conservadora', 'zona'] } }
  };
  function makeTeam(club, idx, boost) {
    var t = { idx: idx, name: club.name, color: club.c1 !== undefined ? club.c1 : club.color, color2: club.c2, level: club.level, club: club, players: [], field: [], bench: [], def: (club.tactics && club.tactics.def) || styleOf(club)[0], att: (club.tactics && club.tactics.att) || styleOf(club)[1], pp: (club.tactics && club.tactics.pp) || ppOf(club), ppLog: { '42': { n: 0, g: 0 }, '33': { n: 0, g: 0 } },
      timeouts: 2, subs: 0, stats: { shots: 0, goals: 0, saves: 0, excl: 0, turnovers: 0, passes: 0, possT: 0, counters: 0, cGoals: 0, supGoals: 0, exclDrawn: 0, pens: 0, penGoals: 0 }, tacLog: {}, goalie: null, slotOf: {}, slotSig: '', marks: {}, zone: {}, queue: [], cPos: 8, cCnt: 1.2 };
    if (club.squad) {
      var ms = matchSquad(club), i = 0, nums = [], gkBench = ms.bench.filter(function (r) { return r.pos === 'POR'; })[0];
      for (i = 2; i <= (gkBench ? 12 : 13); i++) nums.push(i);
      ms.field.forEach(function (r, k) { var p = simPlayer(r, idx, k, boost); p.onField = true; p.played = true; p.num = r.pos === 'POR' && k === 0 ? 1 : nums.shift(); t.field.push(p); });
      ms.bench.forEach(function (r, k) { var p = simPlayer(r, idx, 7 + k, boost); p.num = r === gkBench ? 13 : nums.shift(); t.bench.push(p); });
      t.players = t.field.concat(t.bench); t.goalie = t.field[0]; return t;
    }
    for (var i2 = 0; i2 < 13; i2++) {
      var role = ROLES13[i2];
      t.players.push({ team: idx, id: idx * 20 + i2, num: i2 + 1, role: role, name: NAMES[Math.floor(Math.random() * NAMES.length)] + ' ' + SURN[Math.floor(Math.random() * SURN.length)],
        a: mkAttr(role, club.level), x: 0, z: 0, vx: 0, vz: 0, head: idx === 0 ? Math.PI / 2 : -Math.PI / 2, fat: 0, excl: 0, out: false, onField: false, fouls: 0, goals: 0, hand: HANDS[i2], mv: 0, mor: 70, played: false, exc: 0, fouledOut: false, sub: null, waitFor: null, wall: false });
    }
    for (var j = 0; j < 13; j++) { var p2 = t.players[j]; if (j < 7) { p2.onField = true; p2.played = true; t.field.push(p2); } else t.bench.push(p2); }
    t.goalie = t.field[0];
    return t;
  }

  // ---- formaciones (marco de ataque: la portería rival está en x'=+15; mundo x = dir * x') ----
  var SLOT_ORDER = ['BOY', 'EXTL', 'EXTR', 'LATL', 'LATR', 'CEN'];
  var SLOT_ROLE = { BOY: ['BOY'], EXTL: ['EXT'], EXTR: ['EXT'], LATL: ['LAT', 'DEF'], LATR: ['LAT', 'DEF'], CEN: ['CEN'] };
  var SET = { BOY: [12.4, 0], EXTL: [12.9, -6.0], EXTR: [12.9, 6.0], LATL: [9.4, -4.6], LATR: [9.4, 4.6], CEN: [8.2, 0] };
  var MANUP = { EXTL: [12.9, -6.3], BOY: [12.7, -2.2], CEN: [12.7, 2.2], EXTR: [12.9, 6.3], LATL: [9.2, -3.2], LATR: [9.2, 3.2] };
  // Superioridad 6×5: 4-2 (dos postes en la línea de 2 m y cuatro tiradores en la de 5 m) o 3-3 (tres en 2 m y tres en 5 m)
  var PP = {
    '42': { BOY: [12.9, -1.7], CEN: [12.9, 1.7], EXTL: [10.3, -6.0], LATL: [9.7, -2.4], LATR: [9.7, 2.4], EXTR: [10.3, 6.0] },
    '33': { EXTL: [12.9, -4.6], BOY: [12.9, 0], EXTR: [12.9, 4.6], LATL: [9.9, -4.3], CEN: [9.5, 0], LATR: [9.9, 4.3] }
  };
  var ADJ = { EXTL: ['LATL', 'BOY'], LATL: ['EXTL', 'CEN', 'BOY'], CEN: ['LATL', 'LATR', 'BOY'], LATR: ['CEN', 'EXTR', 'BOY'], EXTR: ['LATR', 'BOY'], BOY: ['EXTL', 'EXTR', 'LATL', 'LATR', 'CEN'] };
  var ZONE = [[3.0, 0], [4.4, -3.4], [4.4, 3.4], [5.6, -6.2], [5.6, 6.2], [7.6, 0]];

  function Match(c0, c1, opts) {
    opts = opts || {}; this.opts = opts; this.K = K; this.qLen = (opts.minutes || 8) * 60; this.PERIOD = this.qLen / K;
    this.t = [makeTeam(c0, 0, 0), makeTeam(c1, 1, opts.boost || 0)];
    var caps = chooseCaps(c0, c1); this.t[0].clubColor = this.t[0].color; this.t[1].clubColor = this.t[1].color;
    this.t[0].color = caps[0]; this.t[1].color = caps[1];
    this.score = [0, 0]; this.time = 0; this.period = 1; this.finished = false;
    this.ball = { x: 0, y: 0.15, z: 0, owner: null, fl: null };
    this.poss = Math.random() < 0.5 ? 0 : 1; this.lastPoss = -1;
    this.possT = 0; this.decT = 0.6; this.phase = 'trans'; this.transT = 0; this.passCount = 0; this.counter = false;
    this.window = null; this.aiTT = 5; this.breakActive = false; this.timeoutOn = false; this.manualBreaks = !!opts.manualBreaks;
    this.log = []; this.pauseT = 0; this.markT = 0; this.slotT = 0; this._lastAI = -1;
    this.startQuarter();
  }
  var P = Match.prototype;
  P.ev = function (type, team, text, extra) { var e = { type: type, team: team, text: text, time: this.time * K, period: this.period }; if (extra) for (var k in extra) e[k] = extra[k]; this.log.push(e); if (this.onEvent) this.onEvent(e); };
  P.dir = function (t) { return t === 0 ? 1 : -1; };
  P.active = function (t) { return this.t[t].field.filter(function (p) { return !p.out; }); };
  P.mates = function (t) { return this.active(t).filter(function (p) { return p.role !== 'POR'; }); };

  // asignación de huecos de la formación a los jugadores activos
  P.assignSlots = function (t) {
    var tm = this.t[t], act = this.mates(t), sig = act.map(function (p) { return p.id; }).join(',');
    if (sig === tm.slotSig) return; tm.slotSig = sig; tm.slotOf = {};
    var taken = {};
    SLOT_ORDER.forEach(function (s) {
      var want = (s === 'EXTL' || s === 'LATL') ? 'D' : (s === 'EXTR' || s === 'LATR') ? 'Z' : null;
      var cs = act.filter(function (p) { return !taken[p.id] && SLOT_ROLE[s].indexOf(p.role) >= 0; });
      if (want) cs.sort(function (a, b) { return (b.hand === want ? 1 : 0) - (a.hand === want ? 1 : 0); });
      var cand = cs[0];
      if (!cand) cand = act.filter(function (p) { return !taken[p.id]; }).sort(function (a, b) { return (b.a.sho + b.a.str) - (a.a.sho + a.a.str); })[0];
      if (cand) { taken[cand.id] = 1; tm.slotOf[cand.id] = s; }
    });
  };
  P.manUp = function (t) { return this.active(t).length === 7 && this.active(1 - t).length <= 6; };
  P.slotPos = function (p, t) {
    var tm = this.t[t], d = this.dir(t), s = tm.slotOf[p.id] || 'CEN';
    var table = this.manUp(t) ? (PP[tm.pp] || PP['42']) : SET, b = table[s] || SET.CEN, x = b[0], z = b[1];
    if (tm.att === 'boya' && s === 'BOY') x += 0.5;
    if (tm.att === 'exterior' && (s === 'LATL' || s === 'LATR')) { x -= 1.2; z *= 1.2; }
    if (tm.att === 'circulacion') z *= 1.1;
    if (tm.att === 'contraataque') x += 0.6;
    var ph = this.time * 0.8 + p.id;
    if (s === 'BOY') { x += Math.sin(ph) * 0.25; z += Math.cos(ph * 1.3) * 0.5; } else { x += Math.sin(ph) * 0.4; z += Math.cos(ph * 1.2) * 0.35; }
    return { x: d * x, z: d * z, slot: s };
  };

  // marcajes y zona de los defensores
  P.updateMarks = function (t) {
    var tm = this.t[t], at = this.mates(1 - t), df = this.mates(t), d = this.dir(t), g = { x: -d * HL, z: 0 };
    tm.marks = {}; tm.zone = {};
    var pairs = [], i, j;
    if (tm.def === 'individual' || tm.def === 'presion') {
      for (i = 0; i < df.length; i++) for (j = 0; j < at.length; j++) pairs.push([dist(df[i], at[j]), df[i], at[j]]);
    } else {
      var push = tm.def === 'conservadora' ? -0.8 : 0, slots = ZONE.map(function (s) { return { x: g.x + d * (s[0] + push), z: s[1] }; });
      for (i = 0; i < df.length; i++) for (j = 0; j < slots.length; j++) pairs.push([dist(df[i], slots[j]), df[i], slots[j]]);
    }
    pairs.sort(function (a, b) { return a[0] - b[0]; });
    var usedD = {}, usedA = [];
    pairs.forEach(function (pr) { var k = pr[2].id !== undefined ? 'a' + pr[2].id : 's' + pr[2].x + ',' + pr[2].z; if (usedD[pr[1].id] || usedA.indexOf(k) >= 0) return; usedD[pr[1].id] = 1; usedA.push(k); if (pr[2].id !== undefined) tm.marks[pr[1].id] = pr[2]; else tm.zone[pr[1].id] = pr[2]; });
  };
  P.defendTarget = function (p, t) {
    var tm = this.t[t], d = this.dir(t), g = { x: -d * HL, z: 0 }, o = this.ball.owner, off = tm.def === 'presion' ? 0.55 : tm.def === 'conservadora' ? 1.6 : 0.9;
    var m = tm.marks[p.id], z = tm.zone[p.id], tg;
    if (m) {
      var sl = this.t[1 - t].slotOf[m.id], offm = off; if (tm.def === 'individual' && sl !== 'BOY') offm = 1.7;   // el marcaje al perímetro es más holgado: los defensas ayudan sobre la boya
      var vx = g.x - m.x, vz = g.z - m.z, l = Math.hypot(vx, vz) || 1; tg = { x: m.x + vx / l * offm, z: m.z + vz / l * offm };
    } else if (z) { var bz0 = this.ball.z || 0; tg = { x: z.x, z: z.z + clamp(bz0 * 0.35, -2.2, 2.2) }; }   // la zona bascula hacia el lado del balón
    else tg = { x: g.x + d * 4.5, z: 0 };
    if (tm.def === 'presion' && m && o && m !== o) { var bx = o.x - tg.x, bz = o.z - tg.z, bl = Math.hypot(bx, bz) || 1; tg.x += bx / bl * 0.6; tg.z += bz / bl * 0.6; }   // presión: marcaje pegado y negando la línea de pase
    // el defensor más cercano al poseedor sale a taparle
    if (o && o.team !== t && !(tm.def === 'individual' && !m)) {
      var dd = dist(p, o);
      var threatR = Math.hypot(g.x - o.x, g.z - o.z) < 9.5 ? 6.5 : 3.8;
      if (dd < threatR && this.nearestTo(t, o) === p) { var vx2 = g.x - o.x, vz2 = g.z - o.z, l2 = Math.hypot(vx2, vz2) || 1; tg = { x: o.x + vx2 / l2 * 0.75, z: o.z + vz2 / l2 * 0.75 }; }
    }
    return tg;
  };
  // Repliegue en transición: cada defensor vuelve a colocarse por delante (lado de su portería) de la posición donde acabará su marca.
  P.retreatTarget = function (p, t) {
    var tm = this.t[t], d = this.dir(t), g = { x: -d * HL, z: 0 }, o = this.ball.owner;
    if (o && o.team !== t && Math.hypot(g.x - o.x, g.z - o.z) < 9.5) return this.defendTarget(p, t);
    var m = tm.marks[p.id];
    if (m) {
      var rn = this.counter && this.runners ? this.runners.ids : null, s2 = (rn && rn[m.id] !== undefined) ? { x: m.x, z: m.z } : this.slotPos(m, 1 - t);
      if ((m.x - s2.x) * (-d) > 0) s2 = { x: m.x, z: m.z };
      var vx = g.x - s2.x, vz = g.z - s2.z, l = Math.hypot(vx, vz) || 1; return { x: s2.x + vx / l * 1.0, z: s2.z + vz / l * 1.0 };
    }
    var z = tm.zone[p.id]; if (z) return { x: z.x, z: z.z };
    return { x: g.x + d * 4.5, z: 0 };
  };
  P.nearestTo = function (t, o) { var b = 99, bp = null; this.mates(t).forEach(function (q) { var d = dist(q, o); if (d < b) { b = d; bp = q; } }); return bp; };
  P.nearestDef = function (p, team) { var b = 99, bp = null; this.mates(1 - team).forEach(function (q) { var d = dist(p, q); if (d < b) { b = d; bp = q; } }); return { d: b, p: bp }; };
  P.laneOpen = function (a, b, team) { var m = 9, self = this; this.mates(1 - team).forEach(function (q) { var d = segDist(q.x, q.z, a.x, a.z, b.x, b.z); if (d < m) m = d; }); return m; };

  P.kickoff = function (team) {
    this.ball.fl = null; this.ball.owner = null;
    var selfK = this; [0, 1].forEach(function (t) { selfK.t[t].field.slice().forEach(function (q) { if (q.out) selfK.release(q, true); }); });   // tras gol termina la exclusión
    for (var t = 0; t < 2; t++) { this.assignSlots(t); this.t[t].slotSig = ''; this.assignSlots(t); }
    this.updateMarks(0); this.updateMarks(1);
    // Saque tras gol: cada equipo en su campo. El que saca (normalmente el boya) en el centro exacto, los extremos en la línea de medio campo
    // abiertos a las bandas y el resto algo más atrasados. El equipo que ha marcado espera en su mitad.
    var self = this, d = this.dir(team), tmK = this.t[team], ks = this.mates(team), kicker = null;
    ks.forEach(function (p) { if (tmK.slotOf[p.id] === 'BOY') kicker = p; });
    if (!kicker) ks.forEach(function (p) { if (!kicker && p.role === 'CEN') kicker = p; });
    if (!kicker) kicker = ks[0];
    var others = ks.filter(function (p) { return p !== kicker; });
    var spots = { EXTL: null, EXTR: null };
    others.forEach(function (p) {
      var sl = tmK.slotOf[p.id], sz = self.slotPos(p, team).z, side = sz >= 0 ? 1 : -1;
      if (sl === 'EXTL' || sl === 'EXTR') { p.x = -d * 0.6; p.z = side * 7.6; }
      else if (sl === 'CEN') { p.x = -d * 5.2; p.z = 0; }
      else { p.x = -d * 3.4; p.z = side * 4.2; }
    });
    // evita que dos jugadores queden en el mismo sitio
    others.forEach(function (p, i) { others.forEach(function (q, j) { if (j > i && Math.hypot(p.x - q.x, p.z - q.z) < 1.2) { q.z += q.z >= 0 ? 1.6 : -1.6; q.x -= d * 1.2; } }); });
    var dD = -d, defs = this.mates(1 - team).slice().sort(function (a, b) { return a.z - b.z; }), zs = [-7.2, -4, -1.3, 1.3, 4, 7.2], off = (6 - defs.length) >> 1;
    defs.forEach(function (p, i) { var z = zs[Math.min(zs.length - 1, i + off)]; p.x = -dD * (3.0 + Math.abs(z) * 0.12 + (i % 2) * 1.4); p.z = z; });
    for (t = 0; t < 2; t++) {
      var dt2 = this.dir(t);
      this.active(t).forEach(function (p) { p.vx = p.vz = 0; p.mv = 0; p.sprint = false; if (p.role === 'POR') { p.x = -dt2 * (HL - 0.7); p.z = 0; } p.head = dt2 > 0 ? Math.PI / 2 : -Math.PI / 2; });
    }
    kicker.x = 0; kicker.z = 0; this.ball.x = 0; this.ball.z = 0; this.lastPoss = -1; this.setOwner(kicker); this.kickT = kicker; this.decT = rnd(0.6, 1.1);
  };

  // Salida de cada cuarto: balón en el centro, equipos en línea sobre su línea de gol (de punta a punta) y sprint tras el pitido.
  // El entrenador rival estudia tu táctica al empezar cada cuarto y, a veces (más en dificultad alta), la contrarresta.
  P.aiAdapt = function () {
    if (this.opts.aiBoth) return;
    var me = this.t[1], you = this.t[0], pr = clamp(0.3 + (this.opts.boost || 0) * 0.04, 0.2, 0.75);
    if (Math.random() < pr) { var gd = TACINFO.defVsAtt[you.att]; if (gd && gd.good.length && gd.good.indexOf(me.def) < 0) this.setTactic(1, 'def', gd.good[Math.floor(Math.random() * gd.good.length)]); }
    if (Math.random() < pr) { var ga = TACINFO.attVsDef[you.def]; if (ga && ga.good.length && ga.good.indexOf(me.att) < 0) this.setTactic(1, 'att', ga.good[Math.floor(Math.random() * ga.good.length)]); }
  };
  P.startQuarter = function () {
    if (this.period > 1) this.aiAdapt();
    if (this.period > 1 && !this.opts.aiBoth) { var lg = this.t[1].ppLog[this.t[1].pp]; if (lg && lg.n >= 3 && lg.g / lg.n < 0.25 && Math.random() < 0.5) this.setTactic(1, 'pp', this.t[1].pp === '42' ? '33' : '42'); }
    this.ball.owner = null; this.ball.fl = null; this.ball.x = 0; this.ball.z = 0; this.ball.y = 0.17;
    this.runners = null; this.counter = false; this.sirenDone = false; this.phase = 'start'; this.startWait = 1.4; this.startT = 0; this.lastPoss = -1; this.poss = -1; this.possT = 0; this.passCount = 0; this.counter = false; this.decT = 0.6;
    for (var t = 0; t < 2; t++) {
      var d = this.dir(t), tm = this.t[t]; this.assignSlots(t);
      var fp = this.mates(t).sort(function (a, b) { return (b.a.spd * (1 - 0.3 * b.fat)) - (a.a.spd * (1 - 0.3 * a.fat)); });
      var zs = [], pairs = [1.2, 4.4, 7.6]; pairs.forEach(function (z) { var sg = Math.random() < 0.5 ? 1 : -1; zs.push(sg * z, -sg * z); });
      fp.forEach(function (p, i) { p.sprint = i < 2; p.x = -d * (HL - 0.7); p.z = zs[i] === undefined ? 0 : zs[i]; p.vx = p.vz = 0; p.head = d > 0 ? Math.PI / 2 : -Math.PI / 2; p.mv = 0; });
      this.active(t).forEach(function (p) { if (p.role === 'POR') { p.x = -d * (HL - 0.7); p.z = 0; p.vx = p.vz = 0; p.head = d > 0 ? Math.PI / 2 : -Math.PI / 2; p.sprint = false; } });
    }
  };
  P.ballRace = function () {
    var best = null, bd = 99, self = this;
    [0, 1].forEach(function (t) { self.mates(t).forEach(function (p) { var dd = Math.hypot(p.x - self.ball.x, p.z - self.ball.z); if (dd < bd) { bd = dd; best = p; } }); });
    if (best && (bd < 0.85 || this.startT > 14)) { this.ball.x = best.x; this.ball.z = best.z; this.ev('salida', best.team, best.name + ' gana el balón de la salida'); this.setOwner(best); }
  };
  P.setOwner = function (p) {
    this.ball.owner = p; this.ball.fl = null; this.poss = p.team; this.decT = rnd(0.5, 0.9); p.gotT = this.time; p.fakeN = 0; p.fakeT = 0; p.freeT = false;
    if (p.team !== this.lastPoss) {
      if (this.phase !== 'start' || true) { var tl = this.t[p.team].tacLog, tk0 = this.t[p.team].att + '|' + this.t[1 - p.team].def; tl[tk0] = tl[tk0] || { p: 0, g: 0 }; tl[tk0].p++; this.curTac = tk0; }
      this.lastPoss = p.team; this.phase = 'trans'; this.transT = 0; this.possT = 0; this.passCount = 0; this.counter = false; this.counterChecks = 0; this.counterT = 0; this.runners = null; var tk = this.t[p.team]; var tko = this.t[1 - p.team], tdk = TDEF[tk.def] || TDEF.individual, mk2 = TMATCH[tk.att + '|' + tko.def] || {}; tk.tok = Math.min(2, (tk.tok === undefined ? 0.6 : tk.tok) + (tk.att === 'contraataque' ? 0.24 : (tk.att === 'posicional' || tk.att === 'circulacion') ? 0.12 : 0.15) * tdk.cnt * (mk2.cntOpp || 1) * (tko.att === 'contraataque' ? 1.15 : tko.att === 'circulacion' ? 0.88 : 1));   // 'fichas' de contraataque: fijan la frecuencia media
      // al recuperar la posesión (o al encajar gol y sacar), vuelven los excluidos de ese equipo
      var self = this, frc = this.time - (this.penEndT == null ? -99 : this.penEndT) < 2.5; this.t[p.team].field.slice().forEach(function (q) { if (q.out) self.release(q, frc); });
    }
  };

  P.resumeBreak = function () { if (!this.breakActive) return; this.breakActive = false; this.pauseT = 1.0; this.startQuarter(); };
  P.endTimeout = function () { this.timeoutOn = false; this.window = null; };
  P.step = function (dt) {
    if (this.finished) return;
    if (this.pkMode) { this.stepPK(dt); return; }
    if (this.breakActive || this.timeoutOn) return;
    if (this.pauseT > 0) { this.pauseT -= dt; if (this.pauseT <= 0 && (this.window === 'gol' || this.window === 'periodo')) this.window = null; return; }
    if (this.pen) { this.stepPen(dt); return; }
    this.time += dt;
    if (this.poss >= 0 && this.pauseT <= 0) this.t[this.poss].stats.possT += dt;
    if (this.time >= this.period * this.PERIOD && !this.ball.fl) {
      this.ev('periodo', -1, 'Fin del cuarto ' + this.period);
      if (this.period >= 4) {
        if (this.score[0] === this.score[1] && this.opts.noTie && !this.pkMode) { this.startShootout(); return; }
        this.finished = true; this.ev('final', -1, 'Final del partido'); return;
      }
      this.period++; var selfP = this; [0, 1].forEach(function (tt) { selfP.t[tt].field.slice().forEach(function (q) { if (q.out) selfP.release(q, true); }); selfP.t[tt].players.forEach(function (q) { q.fat = Math.max(0, q.fat - 0.15); }); });
      this.window = 'periodo'; this.runWindow();
      if (this.manualBreaks) { this.breakActive = true; this.ev('descanso', -1, 'Descanso tras el cuarto ' + (this.period - 1) + ': puedes hacer cambios y ajustar tácticas'); }
      else { this.pauseT = 1.5; this.startQuarter(); }
      return;
    }
    this.possT += dt; this.transT += dt; this.markT -= dt; this.slotT -= dt;
    if (this.counter && this.phase === 'trans') { this.counterT += dt; if (this.counterT > 6) { this.counter = false; this.runners = null; } }
    this.aiTT -= dt; if (this.aiTT <= 0) { this.aiTT = 1; this.aiTimeout(1); if (this.opts.aiBoth) this.aiTimeout(0); }
    if (this.phase === 'start') {
      if (this.startWait > 0) { this.startWait -= dt; if (this.startWait <= 0) this.ev('pitido', -1, '¡Pitido! Comienza el cuarto ' + this.period); }
      else { this.startT += dt; this.ballRace(); }
    }
    this.fatigueAndExcl(dt); this.offBallFouls(dt);
    if (this.slotT <= 0) { this.slotT = 0.3; this.assignSlots(0); this.assignSlots(1); }
    if (this.markT <= 0) { this.markT = 0.5; this.updateMarks(0); this.updateMarks(1); }
    if (this.ball.fl) this.updateFlight(dt);
    this.updatePlayers(dt);
    if (this.ball.owner && !this.ball.fl) this.ownerLogic(dt);
    this.opponentAI();
  };

  P.fatigueAndExcl = function (dt) {
    for (var t = 0; t < 2; t++) {
      var tm = this.t[t];
      var selfF = this;
      tm.field.slice().forEach(function (p) {
        p.mins = (p.mins || 0) + dt;
        if (p.out) { p.excl -= dt; p.fat = Math.max(0, p.fat - dt * 0.003); if (p.excl <= 0) selfF.release(p); return; }
        var sp = Math.hypot(p.vx, p.vz);
        var tmul = selfF.poss === t ? (TATT[tm.att] || TATT.posicional).fat : selfF.poss === 1 - t ? (TDEF[tm.def] || TDEF.individual).fat : 1;
        p.fat = clamp(p.fat + dt * (0.0008 + sp * 0.0010) * (1.5 - p.a.sta / 100) * tmul, 0, 1);
      });
      tm.bench.forEach(function (p) { p.fat = clamp(p.fat - dt * 0.004, 0, 1); });
    }
  };

  P.speedOf = function (p) {
    var s = (2.0 + p.a.spd / 100 * 1.6) * (1 - 0.24 * p.fat);
    if (this.ball.owner === p) s *= 0.82;
    else if (this.phase === 'trans' && this.poss >= 0) {
      var rn = this.counter && this.runners ? this.runners.ids : null;
      if (this.poss === p.team) s *= (rn && rn[p.id] !== undefined) ? 1.12 : 0.92;   // sin contraataque el equipo sube a ritmo de colocación
      else { var mk = this.t[p.team].marks[p.id]; s *= (rn && mk && rn[mk.id] !== undefined) ? 0.86 : (TDEF[this.t[p.team].def] || TDEF.individual).back; }   // repliegue: los defensores vuelven a toda velocidad, salvo el sorprendido por el contraataque
    }
    return s;
  };

  P.updatePlayers = function (dt) {
    var self = this;
    for (var t = 0; t < 2; t++) {
      var d = this.dir(t), hasBall = this.poss === t, tm = this.t[t];
      this.active(t).forEach(function (p) {
        var tg, sp;
        if (self.kickT && self.ball.owner === self.kickT && p.role !== 'POR') { tg = { x: p.x, z: p.z }; sp = 0; }   // saque tras gol: todos quietos hasta el primer pase
        else if (p.role === 'POR') { tg = { x: -d * (HL - 0.7), z: clamp(self.ball.z * 0.28, -1.3, 1.3) }; sp = 1.5; }
        else if (self.phase === 'start') {
          if (self.startWait > 0) { tg = { x: p.x, z: p.z }; sp = 0; }
          else if (p.sprint) { tg = { x: self.ball.x, z: self.ball.z }; sp = self.speedOf(p) * 1.35; }
          else { tg = { x: p.x + d * 7, z: p.z * 0.85 }; sp = self.speedOf(p) * 1.1; }
        } else {
          if (hasBall) {
            tg = self.slotPos(p, t);
            if (p.driveT > 0) { p.driveT -= dt; if (p === self.ball.owner) tg = { x: d * (HL - 4.2), z: p.z * 0.55 }; else p.driveT = 0; }
            else if (p !== self.ball.owner && self.phase === 'set') {     // desmarque: se aleja del defensor que le marca de cerca
              var nd2 = self.nearestDef(p, t);
              if (nd2.p && nd2.d < 1.3) { var vx = p.x - nd2.p.x, vz = p.z - nd2.p.z, l2 = Math.hypot(vx, vz) || 1, kk = tm.slotOf[p.id] === 'BOY' ? 0.5 : 1.0; tg = { x: tg.x + vx / l2 * kk, z: tg.z + vz / l2 * kk }; }
            }
            if (p === self.kickT && p === self.ball.owner) tg = { x: p.x, z: p.z };
            else if (p === self.ball.owner && self.phase === 'trans') { tg = { x: Math.max(Math.min(p.x + d * 3, d * 10), tg.x * d < p.x * d ? tg.x : p.x) , z: tg.z * 0.8 + p.z * 0.2 }; if ((p.x + d * 3) * d > tg.x * d) tg.x = tg.x; }
            if (self.counter && self.phase === 'trans' && self.runners && p !== self.ball.owner) {
              if (self.runners.ids[p.id] !== undefined) tg = { x: d * (HL - 5.8), z: self.runners.ids[p.id] };
              else tg = self.defendTarget(p, t);      // el resto se queda atrás para defender si el tiro falla
            }
          } else tg = (self.phase === 'trans' && self.poss >= 0) ? self.retreatTarget(p, t) : self.defendTarget(p, t);
          sp = self.speedOf(p);
        }
        var dx = tg.x - p.x, dz = tg.z - p.z, l = Math.sqrt(dx * dx + dz * dz), want = Math.min(sp, l * 1.6);
        var tvx = l > 0.05 ? dx / l * want : 0, tvz = l > 0.05 ? dz / l * want : 0;
        var acc = self.phase === 'start' ? 6 : 4; p.vx += (tvx - p.vx) * Math.min(1, dt * acc); p.vz += (tvz - p.vz) * Math.min(1, dt * acc);
        p.x = clamp(p.x + p.vx * dt, -HL + 0.3, HL - 0.3); p.z = clamp(p.z + p.vz * dt, -HW + 0.4, HW - 0.4);
        var sv = Math.hypot(p.vx, p.vz);
        var ow = self.ball.owner, th;
        if (sv > 0.3) th = Math.atan2(p.vx, p.vz);
        else if (p.role === 'POR') th = d > 0 ? Math.PI / 2 : -Math.PI / 2;
        else if (ow === p) th = Math.atan2(d * HL - p.x, -p.z);
        else if (ow) th = Math.atan2(ow.x - p.x, ow.z - p.z);
        else th = p.head;
        var dd = th - p.head; while (dd > Math.PI) dd -= 2 * Math.PI; while (dd < -Math.PI) dd += 2 * Math.PI; p.head += dd * Math.min(1, dt * 5);
      });
    }
    var all = this.active(0).concat(this.active(1));
    for (var a = 0; a < all.length; a++) for (var b = a + 1; b < all.length; b++) {
      var A = all[a], B = all[b], dx = B.x - A.x, dz = B.z - A.z, dd2 = dx * dx + dz * dz;
      if (dd2 < 0.55 && dd2 > 0.0001) { var dd1 = Math.sqrt(dd2), push = (0.74 - dd1) * 0.5; A.x -= dx / dd1 * push; A.z -= dz / dd1 * push; B.x += dx / dd1 * push; B.z += dz / dd1 * push; }
    }
    // excluidos: nadan hasta su sitio en la zona de expulsión; primero se apartan hacia el lateral (sin cruzar la jugada) y luego siguen pegados a la corchera
    for (var t2 = 0; t2 < 2; t2++) { var k2 = 0, self2 = this; this.t[t2].field.forEach(function (p) { if (p.out) {
      var w = self2.wallPos(t2, k2++);
      if (p.atWall) { p.x = w.x; p.z = w.z; p.vx = p.vz = 0; p.head = 0; if (p.relPending && !self2.pen) { self2.release(p); return; } }
      else {
        var tx = Math.abs(p.z - w.z) > 0.7 ? p.x + Math.max(-0.5, Math.min(0.5, w.x - p.x)) : w.x, tz = w.z;   // fase 1: hacia el lateral; fase 2: a lo largo del lateral
        var ddx = tx - p.x, ddz = tz - p.z, dd = Math.hypot(ddx, ddz), vmax = 2.0 * (1 - 0.25 * p.fat);
        if (Math.hypot(w.x - p.x, w.z - p.z) < 0.25) { p.atWall = true; p.x = w.x; p.z = w.z; p.vx = p.vz = 0; p.head = 0; if (p.relPending) self2.release(p); }
        else { var vx = ddx / dd * vmax, vz = ddz / dd * vmax; p.vx += (vx - p.vx) * Math.min(1, dt * 4); p.vz += (vz - p.vz) * Math.min(1, dt * 4); p.x += p.vx * dt; p.z += p.vz * dt; p.head = Math.atan2(p.vx, p.vz); }
      }
      if (p.sub) { var w2 = self2.wallPos(t2, k2++); p.sub.x = w2.x; p.sub.z = w2.z; p.sub.head = 0; } } }); }
    var o = this.ball.owner;
    this.t[0].players.concat(this.t[1].players).forEach(function (q) { if (q !== o) q.mv += (0 - q.mv) * Math.min(1, dt * 3); });
    if (o && !this.ball.fl) {
      var spo = Math.hypot(o.vx, o.vz); o.mv += ((spo > 0.9 ? 1 : 0) - o.mv) * Math.min(1, dt * 3);
      var fx = Math.sin(o.head), fz = Math.cos(o.head), rx = -Math.cos(o.head), rz = Math.sin(o.head), side = (o.hand === 'Z' ? -1 : 1) * 0.34, m = o.mv;
      var hx = o.x + fx * 0.42 + rx * side, hz = o.z + fz * 0.42 + rz * side, qx = o.x + fx * 0.85, qz = o.z + fz * 0.85;
      this.ball.x = hx * (1 - m) + qx * m; this.ball.z = hz * (1 - m) + qz * m; this.ball.y = 1.0 * (1 - m) + 0.17 * m;
    }
  };

  // ---------------- decisiones del poseedor ----------------
  P.ownerLogic = function (dt) {
    var o = this.ball.owner, team = o.team, tm = this.t[team], opp = this.t[1 - team];
    if (o.role === 'POR') { this.decT -= dt; if (this.decT <= 0) this.outlet(o); return; }
    if (this.kickT) {
      if (this.kickT !== o) this.kickT = null;
      else {
        this.decT -= dt; if (this.decT > 0) return;
        var kd = this.dir(team), self = this, best = null, bs = -99;
        this.mates(team).forEach(function (q) { if (q === o || q.role === 'POR') return; var dd = dist(q, o); if (dd < 2.5 || dd > 11) return;
          var sl = self.t[team].slotOf[q.id], sc = Math.min(3, self.laneOpen(o, q, team)) * 0.6 + Math.min(4, self.nearestDef(q, team).d) * 0.3 - Math.max(0, (q.x - o.x) * kd - 3) * 0.4 + (sl === 'CEN' ? -0.6 : 0) + Math.random() * 2.5; if (sc > bs) { bs = sc; best = q; } });
        this.kickT = null; if (best) { this.doPass(o, best, true); return; }
      }
    }
    var nd = this.nearestDef(o, team), slot = tm.slotOf[o.id];
    if (o.freeT) {
      // golpe franco: sin amagos. Fuera de 5 m puede tirar directo, de un solo movimiento; dentro de 5 m tiene que pasar
      this.decT -= dt; if (this.decT > 0) return; o.freeT = false;
      var dgF = Math.hypot(this.dir(team) * HL - o.x, o.z), pF = this.shotProbAt(o, o.x, o.z, Math.max(nd.d, 1.6), 'falta'), bF = null, bvF = 0, selfF2 = this;
      this.mates(team).forEach(function (q) { if (q === o) return; var v0 = selfF2.passProb(o, q) * selfF2.shotProbAt(q, q.x, q.z, selfF2.nearestDef(q, team).d, null); if (v0 > bvF) { bvF = v0; bF = q; } });
      if (dgF > 5 && dgF < 9.5 && pF > 0.2 && (pF > bvF * 1.05 || Math.random() < 0.18 * (o.a.sho / 75))) { o.direct = true; this.doShot(o, dgF, 'directo'); return; }
      this.doPass(o, bF || this.pickTarget(o, slot), true); return;
    }
    if (o.fakeT > 0) { o.fakeT -= dt; if (o.fakeT > 0) return; this.decT = rnd(0.05, 0.25); }   // amago en curso: el balón no sale
    if (!this.sirenDone && this.phase !== 'start' && (this.period * this.PERIOD - this.time) * this.K <= 3) {   // últimos 3 s del cuarto: lanzamiento a ver si cuela
      this.sirenDone = true; this.doShot(o, Math.hypot(this.dir(team) * HL - o.x, o.z), 'sirena'); return;
    }
    var penLate = this.penPlan && this.penPlan[team].length && this.time - this.penPlan[team][0] > 12;
    if ((slot === 'BOY' || penLate) && this.phase === 'set' && nd.p && nd.d < (penLate ? 2.2 : 1.5) && !o.out) {   // el boya recibe, se gira para chutar y el defensor se lo impide: penalti
      var since = this.time - (o.gotT || 0), dxg = Math.abs(o.x - this.dir(team) * HL);
      if (dxg < 6.8 && since > 0.5 && since < 5 && this.penDue(team) && Math.random() < 0.8 * dt) { if (this.startPenalty(nd.p, o)) { this.penPlan[team].shift(); return; } }
    }
    if (nd.p && nd.d < 1.1) {
      var tfx = this.tac(team);
      if (Math.random() < 0.0296 * tfx.excl * dt * (1 + nd.p.fat) * (slot === 'BOY' ? 1.8 : 1)) { this.foul(nd.p, o); return; }
      if (this.possT > 1 && Math.random() < 0.025 * tfx.steal * dt * (nd.p.a.def / 70) * (1.1 - o.a.pas / 200)) { this.turnover(nd.p, 'Robo de ' + nd.p.name); return; }
    }
    if (Math.random() < 0.012 * dt) { this.attackFoul(o); return; }
    this.decT -= dt; if (this.decT > 0) return;
    this.decT = rnd(0.8, 1.4) * (this.counter ? 0.65 : 1);
    this.decide(o, nd);
  };

  P.checkSetup = function (team) {
    var self = this, mates = this.mates(team), ready = 0;
    mates.forEach(function (p) { var s = self.slotPos(p, team); if (dist(p, s) < 4.2) ready++; });
    if (ready >= Math.ceil(mates.length * 0.65) || this.transT > 6) { this.phase = 'set'; this.passCount = 0; }
  };
  // ¿hay oportunidad de contraataque? Se exige que haya un compañero por delante y pocos rivales por detrás del balón;
  // después un control de frecuencia mantiene los contraataques en torno al 15 % de las posesiones.
  // Candidatos a correr el contraataque: compañeros por delante del portador con pocos rivales entre ellos y la portería.
  P.counterRunners = function (o) {
    var team = o.team, d = this.dir(team), tm = this.t[team], cont = tm.att === 'contraataque', self = this, foes = this.mates(1 - team);
    return this.mates(team).filter(function (q) {
      if (q === o || (q.x - o.x) * d < 1.0) return false;
      var back = foes.filter(function (r) { return (r.x - q.x) * d > -0.5; }).length;
      return back <= (cont ? 4 : 3) && self.nearestDef(q, team).d > (cont ? 1.5 : 1.8);
    }).sort(function (a, b) { return (b.x - a.x) * d; });
  };
  // ¿hay oportunidad de contraataque? Después un control de frecuencia lo mantiene en torno al 15 % de las posesiones.
  P.counterOpp = function (o) {
    var tm = this.t[o.team];
    if (this.possT > 5 || (tm.tok === undefined ? 0.6 : tm.tok) < 1 || !this.counterRunners(o).length) return false;
    return Math.random() < 0.92;
  };
  // En el contraataque participan 1, 2 o como mucho 3 jugadores (con el portador); el resto se queda atrás defendiendo por si el tiro falla.
  P.beginCounter = function (o) {
    var team = o.team, tm = this.t[team], cand = this.counterRunners(o), r = Math.random();
    var total = r < 0.35 ? 1 : r < 0.8 ? 2 : 3; if (tm.att === 'contraataque') total = Math.min(3, total + 1);
    var nRun = Math.max(1, Math.min(cand.length, o.role === 'POR' ? total : total - 1)), ids = {};
    for (var i = 0; i < nRun; i++) ids[cand[i].id] = (i % 2 ? 1 : -1) * 3.2;
    this.counter = true; this.counterT = 0; this.runners = { ids: ids }; tm.tok -= 1; tm.stats.counters++;
  };
  // ---------- efectos de las tácticas (leves: la calidad y el cansancio pesan más) ----------
  // Defensa: excl = faltas/exclusiones propias, steal = robos, fat = desgaste, cnt = contraataques propios tras recuperar,
  //          back = velocidad de repliegue, perim/inside = calidad de tiro que concede desde fuera / desde la boya.
  var TDEF = {
    individual:   { excl: 1.00, steal: 1.00, fat: 1.05, cnt: 1.00, back: 1.10, perim: 0.95, inside: 1.05 },
    zona:         { excl: 0.74, steal: 0.92, fat: 0.95, cnt: 1.35, back: 1.10, perim: 1.04, inside: 0.84 },
    presion:      { excl: 1.35, steal: 1.35, fat: 1.20, cnt: 1.20, back: 1.04, perim: 0.95, inside: 1.02 },
    conservadora: { excl: 0.58, steal: 0.70, fat: 0.88, cnt: 0.70, back: 1.16, perim: 1.02, inside: 0.89 }
  };
  // Ataque: draw = exclusiones que provoca, to = pérdidas, fat = desgaste, perim/inside = calidad de tiro propia.
  var TATT = {
    posicional:   { draw: 1.00, to: 1.00, fat: 1.00, perim: 1.00, inside: 1.00 },
    contraataque: { draw: 0.95, to: 1.12, fat: 1.15, perim: 0.98, inside: 1.00 },
    boya:         { draw: 1.25, to: 1.05, fat: 1.05, perim: 0.96, inside: 1.06 },
    circulacion:  { draw: 0.95, to: 0.85, fat: 0.90, perim: 1.03, inside: 1.00 },
    exterior:     { draw: 0.85, to: 0.95, fat: 0.95, perim: 1.07, inside: 0.95 }
  };
  // Cruces concretos ataque × defensa (multiplicadores extra)
  var TMATCH = {
    'boya|individual': { draw: 1.20, inside: 1.05 }, 'boya|zona': { draw: 0.85, inside: 0.90, to: 1.12 },
    'exterior|zona': { perim: 1.12 }, 'exterior|individual': { perim: 0.92 }, 'exterior|presion': { perim: 0.94 },
    'circulacion|zona': { perim: 1.04, inside: 1.03 }, 'circulacion|presion': { to: 1.25 },
    'contraataque|presion': { cntOpp: 1.30 }, 'contraataque|conservadora': { cntOpp: 0.60 },
    'posicional|conservadora': { perim: 1.03 }, 'boya|conservadora': { inside: 1.04 }
  };
  P.tac = function (attTeam) {           // efectos combinados cuando 'attTeam' ataca
    var a = TATT[this.t[attTeam].att] || TATT.posicional, d = TDEF[this.t[1 - attTeam].def] || TDEF.individual, m = TMATCH[this.t[attTeam].att + '|' + this.t[1 - attTeam].def] || {};
    return { excl: d.excl * a.draw * (m.draw || 1), steal: d.steal * a.to * (m.to || 1), perim: d.perim * a.perim * (m.perim || 1), inside: d.inside * a.inside * (m.inside || 1), cntOpp: m.cntOpp || 1 };
  };
  P.shotProbAt = function (p, x, z, nearD, why) {
    var team = p.team, tm = this.t[team], opp = this.t[1 - team], d = this.dir(team), gk = opp.goalie, gv = gk && !gk.out ? gk.a.gk : 25;
    var dg = Math.hypot(d * HL - x, z), sup = this.active(team).length - this.active(1 - team).length, slot = tm.slotOf[p.id];
    var q = (p.a.sho * 0.7 + p.a.str * 0.1 + 20) * (1 - 0.36 * p.fat) * (0.94 + 0.06 * (p.mor == null ? 70 : p.mor) / 100);
    var pg = 0.37 + (q - 60) / 230 - (gv - 55) / 260 + 0.09 * clamp(sup, -1, 2);
    if (slot === 'BOY' && dg < 4.2) pg += 0.05; else if (slot === 'EXTL' || slot === 'EXTR') pg -= 0.01;
    pg += clamp((6.5 - dg) * 0.018, -0.08, 0.08);                                        // cuanto más cerca de la portería, mejor
    var ang = Math.abs(z) / Math.max(1, HL - Math.abs(x)); pg -= clamp((ang - 1.2) * 0.04, 0, 0.05);   // ángulo muy cerrado
    if (nearD > 2.2) pg += 0.07; else if (nearD < 1.0) pg -= 0.10; else if (nearD < 1.5) pg -= 0.05;
    if (why === 'counter') pg += 0.15;
    if (why === 'directo') pg += 0.03;   // tiro directo de golpe franco: pilla a la defensa sin colocar
    var fk = p.fakeAt != null ? this.time - p.fakeAt : 99;
    if (fk < 1.3 && why !== 'counter' && why !== 'directo') pg += (p.fakeOk ? 0.1 : 0) * (p.a.sho / 75);   // el portero ha picado (o no) con el amago
    if (why !== 'counter') { var tf = this.tac(team); pg *= (slot === 'BOY' && dg < 5) ? tf.inside : tf.perim; }
    if (sup > 0 && why !== 'counter') {   // 4-2: castiga desde los postes; 3-3: más espacio para el tiro cruzado desde 5 m
      var inside = dg < 4.5; if (tm.pp === '33') pg *= inside ? 0.97 : 1.07; else pg *= inside ? 1.07 : 0.99;
    }
    return clamp(pg, 0.03, 0.85);
  };
  P.passProb = function (o, tg) {
    var team = o.team, dd = dist(o, tg), lane = this.laneOpen(o, tg, team), open = Math.min(this.nearestDef(tg, team).d, 3), ds = this.mates(1 - team), dsum = 0, i;
    for (i = 0; i < ds.length; i++) dsum += ds[i].a.def; dsum /= Math.max(1, ds.length);
    var fk2 = o.fakeAt != null && this.time - o.fakeAt < 1.3 && o.fakeOk ? 0.05 : 0;   // tras un amago la defensa se cierra sobre el tirador y se abre el pase
    return clamp(0.81 + fk2 + o.a.pas / 300 + open * 0.04 - (dsum - 50) * 0.0015 - o.fat * 0.18 - (lane < 0.8 ? 0.16 : 0) - dd * 0.003, 0.42, 0.97);
  };
  P.laneToGoal = function (o) { var d = this.dir(o.team), m = 9; this.mates(1 - o.team).forEach(function (q) { var dd = segDist(q.x, q.z, o.x, o.z, d * HL, 0); if (dd < m) m = dd; }); return m; };
  P.shootThreshold = function (tm, slot) {
    var sup = this.active(tm.idx).length - this.active(1 - tm.idx).length, t = slot === 'BOY' ? 0.24 : 0.21;
    if (tm.att === 'exterior' && slot !== 'BOY') t -= 0.04; if (tm.att === 'circulacion') t += 0.05; if (sup > 0) t -= 0.03; return t;
  };
  P.decide = function (o, nd) {
    var team = o.team, tm = this.t[team], d = this.dir(team), self = this;
    var dg = Math.hypot(d * HL - o.x, o.z), left = SHOT - this.possT, slot = tm.slotOf[o.id] || 'CEN';
    var pNow = this.shotProbAt(o, o.x, o.z, nd.d, this.counter ? 'counter' : null);
    if (this.phase === 'trans') { this.checkSetup(team); if (this.phase === 'trans' && !this.counter && this.counterChecks < 2) { this.counterChecks++; if (this.counterOpp(o)) this.beginCounter(o); } }
    // 1) solo ante la portería (sin defensa cerca): lanza ya (en transición, si es un contraataque real)
    var freeShot = (nd.d > 2.3 && dg < 9.5 && pNow >= 0.28) || (dg < 6 && nd.d > 1.8 && pNow >= 0.36);
    if (freeShot && (this.phase === 'set' || this.counter)) { this.doShot(o, dg, this.counter ? 'counter' : slot); return; }
    if (this.phase === 'trans') {
      if (this.phase === 'trans') {
        if (this.counter) {
          if (dg < 8.8 && nd.d > 1.8 && Math.random() < 0.6) { this.doShot(o, dg, 'counter'); return; }
          var f = this.forwardTarget(o); if (f && Math.random() < 0.65) { this.doPass(o, f); return; }
        } else if (o.x * d < 0 || dg > 12) {
          var f2 = this.forwardTarget(o); if (f2 && Math.random() < 0.4) { this.doPass(o, f2); return; }
        }
        return;
      }
    }
    // 2) valor de cada pase = prob. de completarlo × prob. de gol desde la posición del compañero
    var best = null, bv = 0;
    this.mates(team).forEach(function (q) {
      if (q === o) return;
      var qd = self.nearestDef(q, team).d, v = self.passProb(o, q) * self.shotProbAt(q, q.x, q.z, qd, null) * 0.9, s2 = tm.slotOf[q.id];
      if (s2 === 'BOY' && tm.att === 'boya') v *= 1.15; if (tm.att === 'circulacion') v *= 0.9;
      if (self.manUp(team)) v *= 1 + Math.min(0.35, Math.abs(q.z - o.z) / 22) + (qd > 2 ? 0.12 : 0);   // superioridad: pase rápido al lado débil, al hombre libre
      if (v > bv) { bv = v; best = q; }
    });
    // 3) ¿tirar? (si pasar no mejora la ocasión, o se acaba el reloj)
    var thr = this.shootThreshold(tm, slot) + (this.passCount >= 2 ? 0 : 0.08);
    if (this.manUp(team) && this.passCount < 3 && pNow < 0.5 && left > SHOT * 0.35) thr += 0.12;   // en 6×5 se busca el tiro tras 3-4 pases rápidos
    if (left < SHOT * 0.2) { this.doShot(o, dg, 'forzado'); return; }
    if (this.passCount >= 2 && pNow >= thr && pNow >= bv * 0.95) {
      if (slot === 'BOY' && nd.d < 1.6 && Math.random() < 0.55) { if (best && Math.random() < 0.6) this.doPass(o, best); return; }   // la boya presionada intenta sacar falta o abrir el balón
      if (this.tryFake(o, nd, dg, slot)) return;
      this.doShot(o, dg, slot); return;
    }
    // 4) pase que mejora claramente la ocasión (a veces tras amagar el tiro para fijar al defensor)
    if (best && bv > pNow * 1.1 && bv > 0.12) { if (pNow > 0.14 && dg < 10 && Math.random() < 0.3 && this.tryFake(o, nd, dg, slot)) return; this.doPass(o, best); return; }
    // 5) penetrar hacia la portería si el camino está libre
    if (nd.d > 2.2 && dg > 4.5 && dg < 11 && this.laneToGoal(o) > 1.8 && Math.random() < 0.55) { o.driveT = 1.6; return; }
    // 6) circular el balón con paciencia
    this.doPass(o, this.pickTarget(o, slot));
  };
  // Amago de tiro: arma el brazo como si fuera a lanzar y frena. Si el portero o el defensor pican, mejora el tiro o el pase siguiente.
  P.tryFake = function (o, nd, dg, slot) {
    if (this.counter || o.freeT || this.phase !== 'set' || (o.fakeN || 0) >= 2 || dg > 10.5 || (SHOT - this.possT) < SHOT * 0.22) return false;
    var pf = 0.42 + (o.a.sho - 70) / 200 - (o.fakeN || 0) * 0.18; if (slot === 'BOY') pf -= 0.15;
    if (Math.random() > pf) return false;
    var gk = this.t[1 - o.team].goalie, gv = gk && !gk.out ? gk.a.gk : 40;
    o.fakeN = (o.fakeN || 0) + 1; o.fakeAt = this.time + 0.42; o.fakeT = 0.42; o.fakeOk = Math.random() < 0.55 + (o.a.sho - gv) / 160; o.fakes = (o.fakes || 0) + 1;
    if (o.fakeOk && Math.random() < 0.3) this.ev('amago', o.team, o.name + ' amaga el lanzamiento… ¡el portero pica!');
    return true;
  };
  P.forwardTarget = function (o) {
    var team = o.team, d = this.dir(team), self = this, best = null, bw = 0;
    var rn = this.counter && this.runners ? this.runners.ids : null;
    this.mates(team).forEach(function (q) {
      if (q === o) return; var fwd = (q.x - o.x) * d; if (fwd < 3) return; if (rn && rn[q.id] === undefined) return;
      var w = fwd * (1 + Math.min(self.nearestDef(q, team).d, 4)) * (self.laneOpen(o, q, team) > 1.2 ? 1 : 0.3);
      if (w > bw) { bw = w; best = q; }
    });
    return best;
  };

  P.pickTarget = function (o, slot) {
    var team = o.team, tm = this.t[team], self = this, mates = this.mates(team).filter(function (q) { return q !== o; });
    var cand = mates.filter(function (q) { var s = tm.slotOf[q.id]; return !slot || !ADJ[slot] || ADJ[slot].indexOf(s) >= 0; });
    if (!cand.length) cand = mates;
    if (!cand.length) return null;
    var ws = cand.map(function (q) {
      var s = tm.slotOf[q.id], open = Math.min(self.nearestDef(q, team).d, 4), lane = self.laneOpen(o, q, team);
      var w = 1 + open * 0.8; w *= lane < 0.7 ? 0.3 : lane < 1.4 ? 0.7 : 1;
      if (s === 'BOY') w *= tm.att === 'boya' ? 2.6 : tm.att === 'circulacion' ? 0.5 : 1.3;
      else if (tm.att === 'circulacion') w *= 1.3;
      if (tm.att === 'exterior' && (s === 'LATL' || s === 'LATR' || s === 'EXTL' || s === 'EXTR')) w *= 1.2;
      return w;
    });
    var sum = ws.reduce(function (a, b) { return a + b; }, 0), r = Math.random() * sum, k = 0;
    for (; k < ws.length - 1; k++) { r -= ws[k]; if (r <= 0) break; }
    return cand[k];
  };

  P.outlet = function (o) {
    var team = o.team, tg = this.forwardTarget(o) || this.mates(team)[0];
    if (tg) this.doPass(o, tg, true);
  };

  P.doPass = function (o, tg, safe) {
    if (!tg) return;
    var team = o.team, dd = dist(o, tg), pc = this.passProb(o, tg);
    if (safe) pc = 0.94;
    this.t[team].stats.passes++; this.passCount++; this.lastPass = { from: o, t: this.time };
    var lead = Math.max(0.35, dd / 11), ok = Math.random() < pc, fl = { sx: this.ball.x, sz: this.ball.z, sy: this.ball.y, tx: tg.x + tg.vx * lead * 0.6, tz: tg.z + tg.vz * lead * 0.6, t: 0, dur: Math.max(0.35, dd / 11), kind: 'pass', to: tg, from: o, ok: ok };
    if (!ok) { var ic = this.nearestDef(tg, team).p; fl.ic = ic; if (ic) { fl.tx = (tg.x + ic.x) / 2; fl.tz = (tg.z + ic.z) / 2; } }
    this.ball.owner = null; this.ball.fl = fl; this.ball.y = 0.2;
  };

  P.doShot = function (o, dg, why) {
    var team = o.team, opp = this.t[1 - team], d = this.dir(team), tm = this.t[team];
    var gk = opp.goalie, gv = gk && !gk.out ? gk.a.gk : 25, nd = this.nearestDef(o, team);
    var sup = this.active(team).length - this.active(1 - team).length, slot = tm.slotOf[o.id];
    var pg = this.shotProbAt(o, o.x, o.z, nd.d, why); if (why === 'forzado') pg -= 0.09;
    if (why === 'sirena') { pg = clamp(pg - 0.1, 0.04, 0.4); if (dg > 12) pg *= 0.5; if (Math.random() < 0.1) pg = Math.min(0.9, pg + 0.3); this.ev('sirena', team, '¡Lanzamiento sobre la bocina de ' + o.name + '!'); }
    pg = clamp(pg, 0.05, 0.85);
    var r = Math.random(), res = r < pg ? 'gol' : r < pg + (1 - pg) * 0.5 ? 'parada' : nd.d < 1.3 && Math.random() < 0.4 ? 'bloqueo' : 'fuera';
    tm.stats.shots++;
    var tx = d * (HL + 0.1), tz = (Math.random() < 0.5 ? -1 : 1) * rnd(0.5, 1.35), ty = rnd(0.3, 0.85);
    if (res === 'parada') { tx = d * (HL - 0.9); tz = gk.z + rnd(-0.5, 0.5); }
    if (res === 'fuera') { tz = (Math.random() < 0.5 ? -1 : 1) * rnd(2, 3.4); ty = rnd(0.5, 1.4); }
    if (res === 'bloqueo') { tx = o.x + d * 0.8; tz = o.z + rnd(-0.6, 0.6); ty = 0.4; }
    var st = this.shotType(o, dg, nd.d, why, slot), dur = Math.max(0.3, dg / 16) * st.speed;
    if (st.k === 'vaselina' && res === 'gol') ty = rnd(0.7, 0.9);
    o.shots = (o.shots || 0) + 1; this.ev('tiro', team, o.name + ' lanza');
    this.ball.owner = null; this.ball.y = 0.3;
    this.ball.fl = { sx: this.ball.x, sz: this.ball.z, sy: this.ball.y, tx: tx, tz: tz, ty: ty, t: 0, dur: dur, kind: 'shot', res: res, from: o, st: st.k, arc: st.arc, bounce: st.bounce, sup: sup > 0 };
  };

  // Tipo de lanzamiento según la situación: cambia la trayectoria y lo que cuenta el narrador
  P.shotType = function (o, dg, nd, why, slot) {
    var r = Math.random(), k = 'potente';
    if (why === 'counter') k = r < 0.4 ? 'vaselina' : r < 0.7 ? 'colocado' : 'potente';
    else if (slot === 'BOY' && dg < 4.5) k = r < 0.35 ? 'reves' : r < 0.6 ? 'giro' : r < 0.8 ? 'dejada' : 'potente';
    else if (dg < 5) k = r < 0.35 ? 'dejada' : r < 0.6 ? 'colocado' : 'potente';
    else if (why === 'sirena') k = 'lejano';
    else if (why === 'directo') k = 'directo';
    else k = r < 0.45 ? 'potente' : r < 0.65 ? 'bote' : r < 0.8 ? 'rosca' : r < 0.92 ? 'colocado' : 'vaselina';
    var spd = { potente: 0.72, bote: 0.9, rosca: 0.95, colocado: 1.0, vaselina: 1.5, dejada: 1.2, reves: 0.85, giro: 0.8, lejano: 0.9, directo: 0.74 }[k];
    return { k: k, speed: spd, arc: k === 'vaselina' ? 1.25 : k === 'dejada' ? 0.55 : k === 'potente' ? 0.12 : 0.3, bounce: k === 'bote' };
  };
  // Narración tipo comentarista (texto)
  var NARR = {
    gol: {
      potente: ['¡Cañonazo de {n}! Imparable', '¡GOL! {n} la cuelga con un latigazo', '¡Misil de {n} a la escuadra!'],
      bote: ['¡GOL! {n} hace botar el balón y engaña al portero', '¡Tiro con bote de {n} y dentro!'],
      rosca: ['¡Golazo con rosca de {n}!', '¡GOL! {n} le pone efecto y el balón se cuela por el palo'],
      colocado: ['¡GOL! {n} la coloca junto al poste', '¡Tiro colocado de {n} y gol!'],
      vaselina: ['¡Vaselina de {n} por encima del portero!', '¡Qué delicadeza! {n} marca de vaselina'],
      dejada: ['¡GOL! {n} se la deja muerta al portero', '¡Dejada sutil de {n} y dentro!'],
      reves: ['¡GOL de revés de {n}! Ni lo vio venir', '¡Revés del boya {n} y gol!'],
      giro: ['¡{n} se gira en la boya y marca!', '¡Giro y gol de {n} desde los 2 metros!'],
      directo: ['¡GOL de lanzamiento directo de {n} tras la falta!', '¡{n} saca la falta y la clava de un solo movimiento!'],
      lejano: ['¡GOL sobre la bocina de {n} desde lejos!', '¡Increíble! {n} marca desde su campo con el tiempo cumplido']
    },
    parada: ['¡Paradón de {g}!', '{g} detiene el tiro de {n}', '¡Reflejos de {g}! Saca la mano a tiempo', '{g} blocaje seguro ante {n}', '¡{g} se estira y despeja!'],
    fuera: ['{n} lo intenta pero se va fuera', 'Tiro desviado de {n}', '¡Al poste! {n} rozó el gol', '{n} dispara alto'],
    bloqueo: ['¡Brazo salvador! La defensa bloquea a {n}', 'Tiro de {n} bloqueado por la defensa']
  };
  P.narr = function (kind, f, asg) {
    var n = f.from.name, opp = this.t[1 - f.from.team], g = opp.goalie ? opp.goalie.name : 'el portero', list = kind === 'gol' ? (NARR.gol[f.st] || NARR.gol.potente) : NARR[kind];
    var s = list[Math.floor(Math.random() * list.length)].replace(/\{n\}/g, n).replace(/\{g\}/g, g);
    if (kind === 'gol') { if (f.sup) s += ' · en superioridad'; else if (this.counter) s += ' · al contraataque'; if (asg) s += ' (asist. ' + asg.name + ')'; }
    else if (f.st === 'directo') s += ' (lanzamiento directo de falta)';
    return s;
  };
  P.updateFlight = function (dt) {
    var f = this.ball.fl; f.t += dt; var u = Math.min(1, f.t / f.dur), b = this.ball;
    b.x = f.sx + (f.tx - f.sx) * u; b.z = f.sz + (f.tz - f.sz) * u;
    var sy = f.sy === undefined ? 0.3 : f.sy;
    if (f.kind === 'shot' && f.bounce) { var ub = 0.62; b.y = u < ub ? Math.max(0.06, sy * (1 - u / ub) + Math.sin(u / ub * Math.PI) * 0.12) : 0.06 + (f.ty - 0.06) * ((u - ub) / (1 - ub)) + Math.sin((u - ub) / (1 - ub) * Math.PI) * 0.15; }   // tiro con bote en el agua
    else b.y = f.kind === 'shot' ? sy + (f.ty - sy) * u + Math.sin(u * Math.PI) * (f.arc || 0.3) : sy + (0.5 - sy) * u + Math.sin(u * Math.PI) * 0.55;
    if (u < 1) return;
    b.fl = null;
    if (f.kind === 'pass') {
      if (f.ok) this.setOwner(f.to); else this.turnover(f.ic || this.nearestDef(f.to, f.from.team).p, 'Pase interceptado');
      return;
    }
    var team = f.from.team, opp = this.t[1 - team];
    if (f.res === 'gol') {
      this.score[team]++; this.t[team].stats.goals++; f.from.goals++; var asg = this.statGoal(f.from, team);
      this.ev('gol', team, this.narr('gol', f, asg), { scorer: f.from, assist: asg });
      this.pauseT = 3; this.window = 'gol'; this.runWindow(); this.kickoff(1 - team);
    } else if (f.res === 'parada') { opp.stats.saves++; if (opp.goalie) opp.goalie.saves = (opp.goalie.saves || 0) + 1; this.ev('parada', 1 - team, this.narr('parada', f)); this.takeBall(opp.goalie); }
    else if (f.res === 'bloqueo') { var bl = this.nearestDef(f.from, team).p; this.ev('bloqueo', 1 - team, this.narr('bloqueo', f)); if (bl) this.takeBall(bl); else this.takeBall(opp.goalie); }
    else { this.ev('fuera', team, this.narr('fuera', f)); this.takeBall(opp.goalie); }
  };
  // estadísticas de cada gol: asistencia, superioridad, contraataque, portero y táctica en uso
  P.statGoal = function (scorer, team) {
    var st = this.t[team].stats, lp = this.lastPass, ast = null, og = this.t[1 - team].goalie;
    if (lp && lp.from.team === team && lp.from !== scorer && this.time - lp.t < 6) { ast = lp.from; ast.assists = (ast.assists || 0) + 1; }
    if (this.active(team).length > this.active(1 - team).length) { st.supGoals++; var pl1 = this.t[team].ppLog[this.t[team].pp]; if (pl1) pl1.g++; }
    if (this.counter) st.cGoals++;
    if (og) og.conceded = (og.conceded || 0) + 1;
    var tl = this.t[team].tacLog, k = this.t[team].att + '|' + this.t[1 - team].def; tl[k] = tl[k] || { p: 0, g: 0 }; tl[k].g++;
    this.lastPass = null; return ast;
  };
  // nota del jugador (0-10) a partir de lo que ha hecho en el partido
  P.rating = function (p) {
    if (!p.played && !p.onField) return null;
    var mins = (p.mins || 0) * K / 60, r;
    if (p.role === 'POR') r = 6 + (p.saves || 0) * 0.32 - (p.conceded || 0) * 0.22 + (p.steals || 0) * 0.1;
    else r = 6 + (p.goals || 0) * 0.65 + (p.assists || 0) * 0.4 + (p.drawn || 0) * 0.3 + (p.steals || 0) * 0.25 - (p.exc || 0) * 0.3 - Math.max(0, (p.shots || 0) - (p.goals || 0)) * 0.12;
    if (mins < 4) r = 6 + (r - 6) * 0.6;
    return clamp(Math.round(r * 10) / 10, 3, 10);
  };
  P.takeBall = function (p) { this.ball.x = p.x; this.ball.z = p.z; this.setOwner(p); };
  P.turnover = function (p, text) {
    if (!p) p = this.mates(1 - this.poss)[0];
    this.t[p.team].stats.turnovers++; p.steals = (p.steals || 0) + 1; this.ev('perdida', p.team, text); this.ball.x = p.x; this.ball.z = p.z; this.setOwner(p);
  };

  P.attackFoul = function (o) { this.ev('falta', o.team, 'Falta en ataque de ' + o.name); var p = this.nearestDef(o, o.team).p; if (p) this.takeBall(p); };

  // Expulsa temporalmente a `def` (20 s, hasta gol rival o recuperación). Devuelve false si no es posible (ya hay 2 excluidos, es el portero...).
  P.exclude = function (def, att) {
    var tm = this.t[att.team], outNow = this.t[def.team].field.filter(function (p) { return p.out; }).length;
    if (def.out || this.t[def.team].goalie === def || outNow >= 2) return false;
    def.out = true; def.atWall = false; def.relPending = false; def.excl = EXCL; def.exc = (def.exc || 0) + 1; this.t[def.team].stats.excl++; att.drawn = (att.drawn || 0) + 1; tm.stats.exclDrawn++; var pl0 = tm.ppLog[tm.pp] || (tm.ppLog[tm.pp] = { n: 0, g: 0 }); pl0.n++; this.t[def.team].slotSig = ''; tm.slotSig = '';
    this.ev('exclusion', def.team, 'Exclusión de ' + def.name + ' (' + def.exc + '.ª) · ' + tm.name + ' en superioridad');
    if (def.exc >= 3) {
      def.fouledOut = true; this.ev('expulsion', def.team, def.name + ' suma 3 exclusiones: no puede volver al partido');
      var rc = this.bestSub(def.team, def); if (rc) this.planSub(def.team, def, rc);
    } else if (def.team === 0 && def.exc >= 2) this.ev('aviso', 0, def.name + ' ya lleva 2 exclusiones: ¿cambio? (Tácticas)');
    return true;
  };
  // Faltas sin balón (agarrones a la boya, hundir al marcado...): el juego sigue con el atacante con superioridad.
  P.offBallFouls = function (dt) {
    if (this.phase !== 'set' || !this.ball.owner || this.ball.fl) return;
    var at = this.poss, dt2 = 1 - at, tmD = this.t[dt2], tmA = this.t[at], press = this.tac(at).excl, self = this;
    tmD.field.slice().forEach(function (p) {
      if (p.out || p.role === 'POR') return; var m = tmD.marks[p.id]; if (!m || m === self.ball.owner) return;
      var dd = dist(p, m); if (dd > 1.25) return; var sl = tmA.slotOf[m.id], rate = (sl === 'BOY' ? 0.02 : 0.004) * 1.3 * press * (1 + p.fat);
      if (Math.random() < rate * dt && self.exclude(p, m)) { self.possT = 0; self.decT = Math.max(self.decT, 0.4); }
    });
  };
  P.foul = function (def, att) {
    var d = this.dir(att.team), tm = this.t[att.team], slot = tm.slotOf[att.id];
    def.fouls++;
    if (Math.random() < (slot === 'BOY' ? 0.80 : 0.55) && this.exclude(def, att)) { this.possT = 0; }       // la exclusión devuelve al atacante todo el reloj de posesión
    else { this.ev('falta', def.team, 'Falta de ' + def.name); this.possT = Math.min(this.possT, SHOT - 20 / K); }
    this.setOwner(att); this.decT = 0.5; att.freeT = true; att.fakeN = 0;   // golpe franco: se pone en juego con un pase o, fuera de 5 m, con un tiro directo
  };

  // acciones del entrenador
  P.setTactic = function (team, kind, v) { this.t[team][kind] = v; this.ev('tactica', team, this.t[team].name + ': ' + (kind === 'def' ? 'defensa' : kind === 'pp' ? 'superioridad' : 'ataque') + ' → ' + (TNAME[v] || v)); this.markT = 0; };
  P.doSub = function (team, outP, inP) {
    var tm = this.t[team], i = tm.field.indexOf(outP), j = tm.bench.indexOf(inP); if (i < 0 || j < 0) return false;
    inP.x = team === 0 ? -9.7 : 9.7; inP.z = -(HW - 0.7); inP.vx = inP.vz = 0; inP.head = outP.head; inP.played = true; inP.out = false; inP.excl = 0; outP.out = false; outP.excl = 0;
    tm.field[i] = inP; tm.bench[j] = outP; inP.onField = true; outP.onField = false; if (outP === tm.goalie) tm.goalie = inP;
    if (this.ball.owner === outP) this.ball.owner = inP;
    tm.subs++; tm.slotSig = ''; this.ev('cambio', team, 'Cambio en ' + tm.name + ': entra ' + inP.name + ', sale ' + outP.name); return true;
  };
  // Cambios solo tras un gol, en el descanso entre cuartos, en tiempos muertos o durante una exclusión (el suplente espera en la pared).
  P.substitute = function (team, outP, inP) {
    var tm = this.t[team]; if (!outP || !inP || (outP.role === 'POR') !== (inP.role === 'POR') || inP.fouledOut || inP.waitFor) return false;
    var i = tm.field.indexOf(outP), j = tm.bench.indexOf(inP); if (i < 0 || j < 0) return false;
    if (outP.out) return this.planSub(team, outP, inP);
    if (this.window) return this.doSub(team, outP, inP);
    tm.queue = tm.queue.filter(function (q) { return q.out !== outP && q.inn !== inP; });
    if (tm.queue.length >= 6) return false;
    tm.queue.push({ out: outP, inn: inP });
    this.ev('cambio', team, 'Cambio solicitado en ' + tm.name + ': entrará ' + inP.name + ' por ' + outP.name + ' tras el próximo gol, descanso o tiempo muerto');
    return 'queued';
  };
  P.cancelQueue = function (team) { this.t[team].queue = []; };
  P.executeQueued = function (team) {
    var tm = this.t[team], q = tm.queue, self = this; tm.queue = [];
    q.forEach(function (e) { if (tm.field.indexOf(e.out) < 0 || tm.bench.indexOf(e.inn) < 0 || e.inn.fouledOut || e.inn.waitFor) return; if (e.out.out) self.planSub(team, e.out, e.inn); else self.doSub(team, e.out, e.inn); });
  };
  P.aiWindow = function (team) {
    var tm = this.t[team], thr = this.window === 'periodo' ? 0.38 : this.window === 'tiempo' ? 0.42 : 0.52, nMax = this.window === 'periodo' ? 3 : this.window === 'tiempo' ? 3 : 2, self = this;
    tm.field.filter(function (p) { return p.role !== 'POR' && !p.out && p.fat > thr; }).sort(function (a, b) { return b.fat - a.fat; }).slice(0, nMax).forEach(function (p) {
      var c = self.bestSub(team, p); if (c && c.fat > p.fat - 0.15) return;
      if (c && !tm.queue.some(function (q) { return q.out === p || q.inn === c; })) tm.queue.push({ out: p, inn: c });
    });
  };
  // La IA pide tiempo muerto con posesión cuando varios jugadores están agotados y tiene suplentes frescos.
  P.aiTimeout = function (team) {
    var tm = this.t[team]; if (tm.timeouts <= 0 || this.timeoutOn || this.breakActive || this.phase !== 'set' || this.poss !== team || this.pauseT > 0 || this.ball.fl) return;
    if (this.time - (this._aiTO === undefined ? -99 : this._aiTO) < 40) return;
    if ((this.period * this.PERIOD - this.time) * this.K < 45) return;
    var tired = tm.field.filter(function (p) { return p.role !== 'POR' && !p.out && p.fat > 0.62; }).length, fresh = tm.bench.filter(function (p) { return !p.fouledOut && !p.waitFor && p.role !== 'POR' && p.fat < 0.4; }).length;
    if (tired < 2 || fresh < 2) return;
    tm.timeouts--; this._aiTO = this.time; tm.field.forEach(function (p) { p.fat = Math.max(0, p.fat - 0.15); });
    this.ev('tiempo', team, 'Tiempo muerto de ' + tm.name + ': cambios por cansancio'); this.window = 'tiempo'; this.runWindow(); this.window = null; this.pauseT = 2;
  };
  P.runWindow = function () { this.aiWindow(1); if (this.opts.aiBoth) this.aiWindow(0); this.executeQueued(0); this.executeQueued(1); };
  P.wallPos = function (team, idx) { var d = this.dir(team); return { x: -d * (HL - 1.2) + d * 0.95 * idx, z: -(HW - 0.45) }; };
  P.bestSub = function (team, outP) {
    var tm = this.t[team], isGk = outP.role === 'POR';
    var c = tm.bench.filter(function (p) { return !p.fouledOut && !p.waitFor && ((p.role === 'POR') === isGk); }).sort(function (a, b) { return ((b.role === outP.role ? 20 : 0) - b.fat * 50 + b.a.sta * 0.1) - ((a.role === outP.role ? 20 : 0) - a.fat * 50 + a.a.sta * 0.1); });
    return c[0] || null;
  };
  P.planSub = function (team, outP, inP) {
    var tm = this.t[team]; if (!outP.out || tm.bench.indexOf(inP) < 0 || inP.fouledOut || inP.waitFor || (outP.role === 'POR') !== (inP.role === 'POR')) return false;
    if (outP.sub) { outP.sub.wall = false; outP.sub.waitFor = null; }
    outP.sub = inP; inP.waitFor = outP; inP.wall = true; var w = this.wallPos(team, 0); inP.x = w.x; inP.z = w.z;
    this.ev('cambio', team, 'Cambio preparado en ' + tm.name + ': ' + inP.name + ' espera junto a ' + outP.name + ' y entrará cuando vuelva'); return true;
  };
  P.swapIn = function (tm, outP, inP) {
    var i = tm.field.indexOf(outP), j = tm.bench.indexOf(inP); if (i < 0 || j < 0) return;
    inP.wall = false; inP.waitFor = null; inP.out = false; inP.excl = 0; inP.onField = true; inP.played = true; inP.vx = inP.vz = 0; inP.head = 0;
    outP.onField = false; outP.wall = false; outP.out = false; outP.excl = 0; outP.sub = null;
    tm.field[i] = inP; tm.bench[j] = outP; tm.slotSig = ''; tm.subs++; if (outP === tm.goalie) tm.goalie = inP;
    this.ev('cambio', tm.idx, 'Entra ' + inP.name + ' por ' + outP.name + (outP.fouledOut ? ' (expulsado definitivamente)' : ''));
  };
  P.release = function (p, force) {
    if (!p.out) return; if ((!p.atWall || this.pen) && !force) { p.relPending = true; return; }   // solo puede volver a entrar tras llegar a la zona de reentrada
    p.relPending = false; var tm = this.t[p.team]; p.out = false; p.excl = 0; tm.slotSig = '';
    if (p.sub) { var inP = p.sub; p.sub = null; this.swapIn(tm, p, inP); }
    else if (p.fouledOut) { var c = this.bestSub(p.team, p); if (c) this.swapIn(tm, p, c); }
  };
  P.autoSub = function (team) {
    var tm = this.t[team];
    var tired = tm.field.filter(function (p) { return p.role !== 'POR' && !p.out; }).sort(function (a, b) { return b.fat - a.fat; })[0];
    if (!tired) return false;
    var c = this.bestSub(team, tired); return c ? this.substitute(team, tired, c) : false;
  };
  P.timeout = function (team) {
    var tm = this.t[team]; if (tm.timeouts <= 0 || this.timeoutOn || this.breakActive || this.phase === 'start' || this.poss !== team || this.pauseT > 0 || this.ball.fl) return false;
    tm.timeouts--; tm.field.forEach(function (p) { p.fat = Math.max(0, p.fat - 0.15); });
    this.timeoutOn = true; this.window = 'tiempo'; this.ev('tiempo', team, 'Tiempo muerto de ' + tm.name + ': cambios y tácticas permitidos'); this.runWindow(); return true;
  };
  P.aiExcl = function () {
    var tm = this.t[1], remain = 1 - this.time / (4 * this.PERIOD), self = this;
    tm.field.forEach(function (p) { if (p.out && !p.sub && !p.fouledOut && ((p.exc >= 2 && remain > 0.35) || p.fat > 0.6)) { var c = self.bestSub(1, p); if (c) self.planSub(1, p, c); } });
  };
  P.opponentAI = function () {
    this.aiExcl();
    if (Math.floor(this.time) === this._lastAI || this.time < 1 || Math.floor(this.time) % 10 !== 0) return;
    this._lastAI = Math.floor(this.time);
    var tm = this.t[1], diff = this.score[1] - this.score[0], late = this.period >= 3;
    if (diff < -1 && late) { if (tm.def !== 'presion') this.setTactic(1, 'def', 'presion'); if (tm.att !== 'contraataque') this.setTactic(1, 'att', 'contraataque'); }
    else if (diff > 1 && late) { if (tm.def !== 'conservadora') this.setTactic(1, 'def', 'conservadora'); if (tm.att !== 'circulacion') this.setTactic(1, 'att', 'circulacion'); }
  };
  // ---------- tanda de penaltis visible: 5 por equipo y, si sigue el empate, muerte súbita por pares ----------
  P.startShootout = function () {
    var self = this; this.pkMode = true;
    this.pk = { score: [0, 0], taken: [0, 0], marks: [[], []], idx: 0, first: Math.random() < 0.5 ? 0 : 1, cur: null, done: false, endT: 0, shooters: [[], []], slot: {} };
    this.ball.owner = null; this.ball.fl = null; this.ball.x = 0; this.ball.z = 0; this.ball.y = 0.17; this.phase = 'pk'; this.poss = -1; this.window = null;
    [0, 1].forEach(function (t) {
      var tm = self.t[t], d = self.dir(t); tm.field.slice().forEach(function (p) { if (p.out) self.release(p, true); });
      var list = tm.field.filter(function (p) { return p.role !== 'POR'; }).sort(function (a, b) { return b.a.sho - a.a.sho; }); self.pk.shooters[t] = list;
      list.forEach(function (p, i) { self.pk.slot[p.id] = { x: d * (HL - 2.2 - 1.3 * i), z: t === 0 ? 9.2 : -9.2 }; p.x = self.pk.slot[p.id].x; p.z = self.pk.slot[p.id].z; p.vx = p.vz = 0; p.mv = 0; p.sprint = false; });
      tm.goalie.x = -d * (HL - 0.7); tm.goalie.z = 0; tm.goalie.vx = tm.goalie.vz = 0; tm.goalie.head = d > 0 ? -Math.PI / 2 : Math.PI / 2;
    });
    this.ev('penaltis', -1, 'Empate al final del partido: tanda de penaltis (5 lanzamientos por equipo)');
  };
  P.pkMove = function (p, tx, tz, sp, dt) {
    var dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz);
    if (l < 0.05) { p.vx = p.vz = 0; return true; }
    var st = Math.min(l, sp * dt); p.x += dx / l * st; p.z += dz / l * st; p.vx = dx / l * sp; p.vz = dz / l * sp; p.head = Math.atan2(dx, dz); return false;
  };
  P.stepPK = function (dt) {
    var pk = this.pk, self = this, i;
    // los jugadores en línea miran hacia el lanzamiento
    [0, 1].forEach(function (t) { self.t[t].field.forEach(function (p) { if (p.role === 'POR' || (pk.cur && p === pk.cur.shooter)) return; var s = pk.slot[p.id]; if (!s) return; var back = self.pkMove(p, s.x, s.z, 3.0, dt); if (back) p.head = Math.atan2((pk.cur ? pk.cur.d * HL : 0) - p.x, -p.z); }); });
    if (pk.done) { pk.endT += dt; if (pk.endT > 2.2) { this.finished = true; this.ev('final', -1, 'Final del partido: ' + this.t[0].name + ' ' + pk.score[0] + ' – ' + pk.score[1] + ' ' + this.t[1].name + ' (penaltis)'); } return; }
    if (!pk.cur) {
      var team = (pk.first + pk.idx) % 2, d = this.dir(team), list = pk.shooters[team], shooter = list[pk.taken[team] % list.length], gk = this.t[1 - team].goalie;
      var pg = clamp(0.72 + (shooter.a.sho - gk.a.gk) / 300, 0.45, 0.9), r = Math.random(), res = r < pg ? 'gol' : (Math.random() < 0.65 ? 'parada' : 'fuera');
      var tz = (Math.random() < 0.5 ? -1 : 1) * rnd(0.7, 1.3), gz = res === 'parada' ? tz : (res === 'gol' ? (Math.random() < 0.65 ? -Math.sign(tz) * 1.0 : 0) : rnd(-0.8, 0.8));
      pk.cur = { team: team, d: d, shooter: shooter, gk: gk, res: res, tz: tz, ty: rnd(0.4, 0.8), gz: gz, t: 0, ph: 'setup' };
      this.ev('pk', team, 'Penalti ' + (pk.taken[team] + 1) + (pk.taken[team] >= 5 ? ' (muerte súbita)' : '') + ': ' + shooter.name + ' (' + this.t[team].name + ')');
    }
    var c = pk.cur, sx = c.d * (HL - 5);
    c.t += dt;
    if (c.ph === 'setup') {
      this.ball.owner = c.shooter;
      var arrived = this.pkMove(c.shooter, sx, 0, 3.2, dt); this.pkMove(c.gk, -c.d * -1 * (HL - 0.7) * 0 + c.d * (HL - 0.7), 0, 2.0, dt);
      if (arrived) { c.shooter.head = c.d > 0 ? Math.PI / 2 : -Math.PI / 2; c.shooter.mv = Math.min(1, c.shooter.mv + dt * 3); }
      var spo = 0; var fx = Math.sin(c.shooter.head), fz = Math.cos(c.shooter.head), rx = -Math.cos(c.shooter.head), rz = Math.sin(c.shooter.head), sd = (c.shooter.hand === 'Z' ? -1 : 1) * 0.34;
      this.ball.x = c.shooter.x + fx * 0.42 + rx * sd; this.ball.z = c.shooter.z + fz * 0.42 + rz * sd; this.ball.y = 1.0;
      if (arrived && c.t > 2.2) { c.ph = 'windup'; c.t = 0; }
    } else if (c.ph === 'windup') {
      c.shooter.mv = 0; this.ball.y = 1.0 + 0.25 * Math.sin(c.t * 3);
      if (c.t > 0.9) { c.ph = 'shot'; c.t = 0; var gx = c.d * (HL + 0.1); this.ball.owner = null; c.fl = { kind: 'shot', res: c.res, from: c.shooter, sx: this.ball.x, sz: this.ball.z, sy: this.ball.y, tx: c.res === 'parada' ? c.d * (HL - 0.9) : gx, tz: c.res === 'fuera' ? (c.tz > 0 ? 2.8 : -2.8) : (c.res === 'parada' ? c.gz : c.tz), ty: c.res === 'fuera' ? 1.2 : c.ty, dur: 0.5, t: 0 }; this.ball.fl = c.fl; }
    } else if (c.ph === 'shot') {
      var f = c.fl; f.t += dt; var u = Math.min(1, f.t / f.dur), b = this.ball; b.x = f.sx + (f.tx - f.sx) * u; b.z = f.sz + (f.tz - f.sz) * u; b.y = f.sy + (f.ty - f.sy) * u + Math.sin(u * Math.PI) * 0.3;
      this.pkMove(c.gk, c.d * (HL - 0.7), c.gz, 3.2, dt);
      if (u >= 1) {
        this.ball.fl = null; c.ph = 'result'; c.t = 0; pk.marks[c.team].push(c.res === 'gol'); pk.taken[c.team]++;
        if (c.res === 'gol') { pk.score[c.team]++; this.ev('pk', c.team, '¡GOL de ' + c.shooter.name + '!'); this.ev('gol', c.team, '¡Penalti marcado por ' + c.shooter.name + '!', { scorer: c.shooter, pk: true }); }
        else if (c.res === 'parada') { this.ev('pk', 1 - c.team, 'Parada de ' + c.gk.name); }
        else this.ev('pk', c.team, c.shooter.name + ' falla el penalti (fuera)');
      }
    } else if (c.ph === 'result') {
      if (c.t > 1.8) {
        pk.idx++; pk.cur = null; this.ball.x = 0; this.ball.z = 0; this.ball.y = 0.17; c.gk.x = c.d * (HL - 0.7); c.gk.z = 0;
        var a = pk.taken[0], b2 = pk.taken[1];
        if (a === b2 && a >= 5 && pk.score[0] !== pk.score[1]) { pk.done = true; pk.endT = 0; this.ev('pk', -1, (pk.score[0] > pk.score[1] ? this.t[0].name : this.t[1].name) + ' gana la tanda de penaltis ' + Math.max(pk.score[0], pk.score[1]) + '–' + Math.min(pk.score[0], pk.score[1])); }
        else if (pk.idx >= 60) { pk.done = true; pk.score[Math.random() < 0.5 ? 0 : 1]++; }
      }
    }
  };

  // ---------------- penalti en juego ----------------
  // El defensor que lo provoca queda excluido (cuenta como exclusión). Si hay gol vuelve al agua; si se falla y el atacante conserva la pelota sigue su exclusión;
  // si el defensor recupera, vuelve directamente (lo hace setOwner).
  P.startPenalty = function (def, att) {
    if (this.pen || !this.exclude(def, att)) return false;
    var team = att.team, tm = this.t[team], opts = tm.field.filter(function (p) { return p.role !== 'POR' && !p.out && !p.fouledOut; });
    this.pen = { team: team, d: this.dir(team), def: def, att: att, gk: this.t[1 - team].goalie, options: opts, shooter: null, ph: 'choose', t: 0, auto: team !== 0 || !!this.opts.aiBoth || !this.opts.userPens, res: null };
    this.penCount = (this.penCount || 0) + 1;
    this.penLayout(); tm.stats.pens++;
    this.ev('penalti', team, 'Penalti a favor de ' + tm.name + ' por falta de ' + def.name, { pen: true });
    return true;
  };
  // Plan de penaltis del partido (independiente de la duración elegida): 1-3 en total, repartidos entre ambos equipos en momentos al azar.
  P.penDue = function (team) {
    if (!this.penPlan) {
      var r = Math.random(), n = r < 0.15 ? 1 : r < 0.6 ? 2 : 3, tot = 4 * this.PERIOD, plan = [[], []], teams = [];
      for (var i = 0; i < n; i++) teams.push(i === 1 ? 1 - teams[0] : (Math.random() < 0.5 ? 0 : 1));
      teams.forEach(function (t) { plan[t].push(tot * (0.05 + Math.random() * 0.82)); });
      plan[0].sort(function (a, b) { return a - b; }); plan[1].sort(function (a, b) { return a - b; }); this.penPlan = plan;
    }
    return this.penPlan[team].length > 0 && this.time >= this.penPlan[team][0];
  };
  // Posiciones durante el penalti: 2-3 defensores en la línea de 5 m para el rechace y el resto repartidos por el campo esperando un contraataque;
  // en el ataque 1-2 acompañan al lanzador en la línea y el resto vigila a los defensores adelantados.
  P.penLayout = function () {
    var c = this.pen, d = c.d, line = HL - 5, sh = c.shooter || c.att, self = this;
    var defs = this.t[1 - c.team].field.filter(function (p) { return p.role !== 'POR' && !p.out && p.onField; });
    var atts = this.t[c.team].field.filter(function (p) { return p.role !== 'POR' && !p.out && p.onField && p !== sh; });
    var byLine = function (a, b) { return Math.abs(a.x - d * line) + Math.abs(a.z) * 0.3 - (Math.abs(b.x - d * line) + Math.abs(b.z) * 0.3); };
    if (c.nLine === undefined) { c.nLine = Math.min(defs.length, Math.random() < 0.5 ? 2 : 3); c.nHelp = Math.min(atts.length, Math.random() < 0.5 ? 1 : 2); }
    c.spot = {};
    var lineZ = [[-2.6, 2.6], [-4.4, 0, 4.4]][c.nLine === 3 ? 1 : 0] || [-2.6];
    var ds = defs.slice().sort(byLine), lineD = ds.slice(0, c.nLine), midD = ds.slice(c.nLine);
    lineD.sort(function (a, b) { return a.z - b.z; }).forEach(function (p, i) { c.spot[p.id] = { p: p, x: d * (line - 0.4), z: lineZ[i] !== undefined ? lineZ[i] : (i - 1) * 2.5 }; });
    var midP = [[d * (HL - 11.5), -5.5], [d * (HL - 12.5), 4.5], [d * (HL - 15.5), -1.0], [d * (HL - 14), 7.5]];
    midD.sort(function (a, b) { return a.z - b.z; }).forEach(function (p, i) { var q = midP[i % midP.length]; c.spot[p.id] = { p: p, x: q[0], z: q[1] }; });
    var as = atts.slice().sort(byLine), helpA = as.slice(0, c.nHelp), rest = as.slice(c.nHelp);
    var helpZ = c.nHelp === 1 ? [Math.random() < 0.5 ? -3.6 : 3.6] : [-3.6, 3.6];
    helpA.forEach(function (p, i) { c.spot[p.id] = { p: p, x: d * (line - 0.9), z: helpZ[i] }; });
    var targets = midD.map(function (p) { return c.spot[p.id]; }), used = {};
    rest.forEach(function (p) {
      var best = -1, bd = 99; targets.forEach(function (t, i) { if (used[i]) return; var dd = Math.hypot(p.x - t.x, p.z - t.z); if (dd < bd) { bd = dd; best = i; } });
      if (best >= 0) { used[best] = 1; var t = targets[best]; c.spot[p.id] = { p: p, x: t.x - d * 1.3, z: t.z * 0.9, fast: true }; }
      else c.spot[p.id] = { p: p, x: d * (HL - 8.5), z: p.z > 0 ? 5.5 : -5.5 };
    });
  };
  P.penBest = function () {
    var c = this.pen; return c.options.slice().sort(function (a, b) { return b.a.sho * (1 - 0.3 * b.fat) - a.a.sho * (1 - 0.3 * a.fat); })[0];
  };
  P.penTake = function (id) {
    var c = this.pen; if (!c || c.ph !== 'choose') return false;
    var p = c.options.filter(function (q) { return String(q.id) === String(id); })[0] || (id === undefined || id === null ? this.penBest() : null); if (!p) return false;
    c.shooter = p; c.ph = 'setup'; c.t = 0; this.penLayout(); this.ev('pk', c.team, 'Lanzará el penalti ' + p.name);
    var gk = c.gk, pg = clamp(0.72 + (p.a.sho * (1 - 0.15 * p.fat) - gk.a.gk) / 260, 0.45, 0.9), r = Math.random();
    c.res = r < pg ? 'gol' : (Math.random() < 0.65 ? 'parada' : 'fuera');
    c.tz = (Math.random() < 0.5 ? -1 : 1) * rnd(0.7, 1.3); c.ty = rnd(0.4, 0.8);
    c.gz = c.res === 'parada' ? c.tz : (c.res === 'gol' ? (Math.random() < 0.65 ? -Math.sign(c.tz) * 1.0 : 0) : rnd(-0.8, 0.8));
    return true;
  };
  P.stepPen = function (dt) {
    var c = this.pen, self = this, gk = c.gk, sx = c.d * (HL - 5);
    if (c.ph === 'choose') { c.t += dt; if (c.auto && c.t > 1.4) this.penTake(this.penBest().id); }
    var sh = c.shooter, keep = [gk]; if (sh) keep.push(sh);
    Object.keys(c.spot).forEach(function (id) { var p = c.spot[id].p; if (p !== sh && !p.out && p.onField) keep.push(p); });
    var saved = keep.map(function (p) { return [p, p.x, p.z]; });
    this.updatePlayers(dt);
    saved.forEach(function (e) { e[0].x = e[1]; e[0].z = e[2]; });
    // colocación reglamentaria: nadie pasa la línea de 5 m hasta el lanzamiento
    Object.keys(c.spot).forEach(function (id) {
      var sp = c.spot[id], p = sp.p; if (p === sh || p.out || !p.onField) return;
      var there = self.pkMove(p, sp.x, sp.z, sp.fast ? 3.0 : 2.4, dt);
      if ((p.x - c.d * (HL - 5)) * c.d > 0) p.x = c.d * (HL - 5);
      if (there) { p.vx = p.vz = 0; p.head = Math.atan2(self.ball.x - p.x, self.ball.z - p.z); }
    });
    c.t += dt;
    if (c.ph === 'choose') { gk.vx = gk.vz = 0; return; }
    if (c.ph === 'setup') {
      this.ball.owner = sh;
      var arrived = this.pkMove(sh, sx, 0, 3.2, dt); this.pkMove(gk, c.d * (HL - 0.7), 0, 2.0, dt);
      if (arrived) { sh.head = c.d > 0 ? Math.PI / 2 : -Math.PI / 2; sh.mv = Math.max(0, (sh.mv || 0) - dt * 3); } else sh.mv = 1;   // llega nadando con el balón y se pone vertical con él en la mano
      this.penBall(sh, 1.0);
      if (arrived && c.t > 2.4) { c.ph = 'windup'; c.t = 0; }
    } else if (c.ph === 'windup') {
      sh.mv = 0; this.pkMove(gk, c.d * (HL - 0.7), 0, 2.0, dt); this.penBall(sh, 1.0 + 0.25 * Math.sin(c.t * 3));
      if (c.t > 0.9) {
        c.ph = 'shot'; c.t = 0; this.ball.owner = null; this.t[c.team].stats.shots++;
        c.fl = { sx: this.ball.x, sz: this.ball.z, sy: this.ball.y, tx: c.res === 'parada' ? c.d * (HL - 0.9) : c.d * (HL + 0.1), tz: c.res === 'fuera' ? (c.tz > 0 ? 2.8 : -2.8) : (c.res === 'parada' ? c.gz : c.tz), ty: c.res === 'fuera' ? 1.6 : c.ty, t: 0, dur: 0.5 };
      }
    } else if (c.ph === 'shot') {
      var f = c.fl; f.t += dt; var u = Math.min(1, f.t / f.dur), b = this.ball; b.x = f.sx + (f.tx - f.sx) * u; b.z = f.sz + (f.tz - f.sz) * u; b.y = f.sy + (f.ty - f.sy) * u + Math.sin(u * Math.PI) * 0.3;
      this.pkMove(gk, c.d * (HL - 0.7), c.gz, 3.2, dt);
      if (u >= 1) this.endPenalty();
    }
  };
  P.penBall = function (sh, y) {
    var fx = Math.sin(sh.head), fz = Math.cos(sh.head), rx = -Math.cos(sh.head), rz = Math.sin(sh.head), sd = (sh.hand === 'Z' ? -1 : 1) * 0.34;
    this.ball.x = sh.x + fx * 0.42 + rx * sd; this.ball.z = sh.z + fz * 0.42 + rz * sd; this.ball.y = y;
  };
  P.endPenalty = function () {
    var c = this.pen, team = c.team, opp = this.t[1 - team], sh = c.shooter; this.pen = null; this.penEndT = this.time; this.ball.fl = null; sh.mv = 0;
    c.gk.x = c.d * (HL - 0.7); c.gk.z = 0;
    if (c.res === 'gol') {
      this.score[team]++; this.t[team].stats.goals++; sh.goals++; this.t[team].stats.penGoals++; this.lastPass = null; this.statGoal(sh, team);
      sh.shots = (sh.shots || 0) + 1;
      this.ev('gol', team, '¡GOL de penalti de ' + sh.name + '!', { scorer: sh, pen: true });
      this.pauseT = 3; this.window = 'gol'; this.runWindow(); this.kickoff(1 - team);      // kickoff devuelve al agua a los excluidos del equipo que encaja
      return;
    }
    this.pauseT = 1.0;
    if (c.res === 'parada') {
      opp.stats.saves++; c.gk.saves = (c.gk.saves || 0) + 1; sh.shots = (sh.shots || 0) + 1; this.ev('parada', 1 - team, 'Parada de ' + c.gk.name);
      if (Math.random() < 0.45) {   // rechace para el ataque: sigue la exclusión
        var best = null, bd = 99; this.mates(team).forEach(function (q) { var dd = Math.hypot(q.x - c.d * (HL - 1), q.z); if (q.role !== 'POR' && q !== sh && dd < bd) { bd = dd; best = q; } });
        if (best) { this.ev('rechace', team, 'Rechace: ' + tmName(this, team) + ' recupera la pelota'); this.ball.x = best.x; this.ball.z = best.z; this.setOwner(best); this.possT = 0; this.phase = 'set'; return; }
      }
    } else this.ev('fuera', team, 'Penalti fuera de ' + sh.name);
    this.takeBall(c.gk);   // recupera el defensor: el excluido vuelve directamente (setOwner)
  };
  function tmName(m, t) { return m.t[t].name; }
  P.shootout = function () {
    var res = [0, 0], sh = [0, 1].map(function (t) { return this.t[t].players.filter(function (p) { return p.role !== 'POR'; }).sort(function (a, b) { return b.a.sho - a.a.sho; }); }, this), gk = [this.t[0].goalie, this.t[1].goalie];
    function shot(t, i) { var s = sh[t][i % sh[t].length], g = gk[1 - t], p = clamp(0.70 + (s.a.sho - g.a.gk) / 300, 0.45, 0.9); return Math.random() < p ? 1 : 0; }
    var i; for (i = 0; i < 5; i++) { res[0] += shot(0, i); res[1] += shot(1, i); }
    i = 5; while (res[0] === res[1] && i < 30) { res[0] += shot(0, i); res[1] += shot(1, i); i++; }
    if (res[0] === res[1]) res[Math.random() < 0.5 ? 0 : 1]++;
    return res;
  };
  P.phaseLabel = function () {
    if (this.finished) return 'Final';
    if (this.pkMode) return 'Tanda de penaltis'; if (this.breakActive) return 'Descanso entre cuartos'; if (this.timeoutOn) return 'Tiempo muerto';
    if (this.phase === 'start') return this.startWait > 0 ? 'Cuarto ' + this.period + ': preparados para la salida' : 'Salida: sprint por el balón';
    if (this.poss < 0) return '';
    var t = this.poss, n = this.t[t].name, sup = this.active(t).length - this.active(1 - t).length;
    if (this.pauseT > 0) return 'Saque';
    if (this.phase === 'trans') return n + ': ' + (this.counter ? 'contraataque' : 'transición al campo rival');
    return n + ': ' + (sup > 0 ? 'ataque en superioridad ' + this.active(t).length + 'x' + this.active(1 - t).length : 'ataque posicional');
  };

  return { chooseCaps: chooseCaps, capOptions: capOptions, cdist: cdist, Match: Match, CLUBS: CLUBS, K: K, PERIOD: PERIOD, HL: HL, HW: HW, ovr: ovr, autoLineup: autoLineup, lineupOf: lineupOf, validLineup: validLineup, matchSquad: matchSquad, TACINFO: TACINFO, TNAME: TNAME, styleOf: styleOf };
})();
if (typeof module !== 'undefined') module.exports = WP;
