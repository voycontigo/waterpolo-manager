// Pantallas y modos de juego: partido rápido, liga, copa y carrera de entrenador.
var UI = (function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var G = null, Q = null, ED = null, F = {}, tab = 'resumen', sub = 'tabla', selPid = null, msg = '', menuMode = null;
  var H = {}, C = {};
  var POSR = ['POR', 'BOY', 'CEN', 'LAT', 'EXT', 'DEF'];
  var ATTR = [['Lanzamiento', 'sho'], ['Pase', 'pas'], ['Defensa', 'def'], ['Velocidad', 'spd'], ['Fuerza', 'str'], ['Resistencia', 'sta'], ['Portero', 'gk']];
  var DEFS = [['individual', 'Individual'], ['zona', 'Zona'], ['presion', 'Presión alta'], ['conservadora', 'Conservadora']];
  var ATTS = [['posicional', 'Posicional'], ['contraataque', 'Contraataque'], ['boya', 'Juego de boya'], ['circulacion', 'Circulación'], ['exterior', 'Tiro exterior']];

  function esc(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function da(o) { var s = ''; for (var k in o) s += ' data-' + k + '="' + esc(o[k]) + '"'; return s; }
  function btn(label, a, d, cls) { return '<button class="btn ' + (cls || '') + '" data-a="' + a + '"' + da(d || {}) + '>' + label + '</button>'; }
  function img(c, s) { var u = M.crest(c, s * 2); return u ? '<img class="cr" width="' + s + '" height="' + s + '" src="' + u + '">' : '<span class="cr" style="display:inline-block;width:' + s + 'px;height:' + s + 'px;border-radius:50%;background:' + M.hexs(c.c1) + '"></span>'; }
  function sel(k, list, val, extra) { return '<select data-c="f" data-k="' + k + '"' + (extra || '') + '>' + list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; }
  function show(html, keep) { var el = $('scr'), top = keep ? el.scrollTop : 0; el.innerHTML = html; if (el.style) el.style.padding = html.indexOf('class="mm"') >= 0 ? '0' : ''; $('screen').style.display = 'flex'; if (el.scrollTop !== undefined) el.scrollTop = top; }
  function bar(v, inv) { v = Math.max(0, Math.min(100, Math.round(v))); var c = (inv ? 100 - v : v) > 66 ? '#40c070' : (inv ? 100 - v : v) > 38 ? '#e0b040' : '#e05050'; return '<span class="bar"><i style="width:' + v + '%;background:' + c + '"></i></span>'; }
  function ovrR(p) { return Math.round(M.ovr(p)); }
  function note() { var m = msg; msg = ''; return m ? '<div class="note">' + esc(m) + '</div>' : ''; }
  function save() { if (G) M.save(G); }
  function modeName(m) { return m === 'league' ? 'Liga' : m === 'cup' ? 'Copa' : m === 'career' ? 'Carrera de entrenador' : 'Partido rápido'; }

  // ---------- menú principal ----------
  var VER = 'v0.42', cur = 'menu';
  var MODES = [
    { m: 'quick', cls: 'q', ic: '⚡', t: 'Partido rápido', d: 'Un partido ya, con los clubes que quieras' },
    { m: 'league', cls: 'l', ic: '🏆', t: 'Liga', d: 'Una temporada completa contra todos' },
    { m: 'cup', cls: 'c', ic: '🥇', t: 'Copa', d: 'Eliminatorias a partido único' },
    { m: 'career', cls: 'k', ic: '🧑‍💼', t: 'Carrera', d: 'Dirige un club durante años' }];
  function seg(k, list, val, act) { return '<div class="seg">' + list.map(function (o) { return '<button class="btn ' + (String(o[0]) === String(val) ? 'on' : '') + '" data-a="' + (act || 'set') + '" data-k="' + k + '" data-v="' + esc(o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
  function S_menu() {
    cur = 'menu'; G = null; ED = null; F = {};
    var items = MODES.map(function (x, n) {
      var sv = x.m === 'quick' ? null : M.load(x.m), chip = '';
      if (sv) { var u = M.club(sv.world, sv.user); chip = '<span class="mchip">Continuar · ' + esc(u.name) + ' · T' + sv.season.n + '</span>'; }
      return '<button class="mi ' + x.cls + '" data-a="' + (x.m === 'quick' ? 'quick' : 'mode') + '" data-m="' + x.m + '"><span class="mn">0' + (n + 1) + '</span><span class="mt"><b>' + x.t + '</b><small>' + x.d + '</small>' + chip + '</span><span class="ma">›</span></button>';
    }).join('');
    show('<div class="mm"><div class="mm-bg"><i></i><i></i><i></i></div><div class="mm-l">' + (window.LOGO ? '<img class="mlogo" alt="H2O POLO MANAGER" src="' + window.LOGO + '">' : '<div class="logo">H2O POLO<small>MANAGER</small></div>') + '<div class="mtag">Gestiona · Entrena · Compite</div></div>' +
      '<div class="mm-r">' + items + '<div class="mm-foot"><span><button class="mlink" data-a="clubs">Mis clubes <b>' + M.customs().length + '</b></button> <button class="mlink" data-a="settings" style="margin-left:14px">Ajustes</button></span><span class="ver">' + VER + '</span></div></div></div>');
  }
  H.menu = S_menu;
  H.mode = function (d) {
    var sv = M.load(d.m); if (!sv) { H.setup(d); return; }
    cur = 'modesave'; var u = M.club(sv.world, sv.user);
    show('<div class="menu2"><div class="hero"><div class="logo" style="font-size:28px">' + modeName(d.m) + '</div></div><div class="cards two">' +
      '<button class="mc k" data-a="cont" data-m="' + d.m + '"><span class="ic">' + img(u, 64) + '</span><b>Continuar</b><small>' + esc(u.name) + ' · Temporada ' + sv.season.n + '</small></button>' +
      '<button class="mc l" data-a="setup" data-m="' + d.m + '"><span class="ic">➕</span><b>Nueva partida</b><small>Empezar desde cero (se pierde el guardado)</small></button></div>' +
      '<div class="bar2">' + btn('← Menú', 'menu', {}) + '</div><div class="wv"></div></div>');
  };
  H.cont = function (d) { G = M.load(d.m); tab = 'resumen'; sub = 'tabla'; S_hub(); };
  H.setup = function (d) { F = { mode: d.m, league: 'esp', minutes: '5', boost: '0', double: '1', cupSize: '8', coach: 'Entrenador', sel: [null, null] }; S_pick(); };
  H.quick = function () { H.setup({ m: 'quick' }); };

  // ---------- selección de equipos (escudos) ----------
  function qWorld() { if (!Q) Q = M.newWorld(M.customs()); return Q; }
  function need() { return F.mode === 'quick' ? 2 : 1; }
  function S_pick(keep) {
    cur = 'pick'; var W = qWorld(), mode = F.mode, n = need(), byLeague = mode === 'league' || mode === 'career';
    var title = { quick: 'Elige los dos equipos', league: 'Elige tu equipo para la liga', cup: 'Elige tu equipo para la copa', career: 'Elige el club que vas a dirigir' }[mode];
    function card(c) { var i = F.sel.indexOf(c.id); return '<div class="tm ' + (i === 0 ? 'p1' : i === 1 ? 'p2' : '') + '" data-a="pick" data-id="' + c.id + '">' + (i >= 0 && i < n ? '<span class="badge">J' + (i + 1) + '</span>' : '') + img(c, 56) + '<b>' + esc(c.name) + '</b><small>Nivel ' + c.level + '</small></div>'; }
    function group(label, list) { return list.length ? '<h3 class="gh">' + label + '</h3><div class="tgrid">' + list.map(card).join('') + '</div>' : ''; }
    var real = W.clubs.filter(function (c) { return !c.custom; }), customs = W.clubs.filter(function (c) { return c.custom; });
    var h = '<div class="hdr"><b>' + title + '</b><span class="sp"></span>' + btn('← Menú', 'menu', {}) + '</div>' + note();
    if (byLeague) h += '<div class="seg lg">' + Object.keys(M.LEAGUES).map(function (k) { return '<button class="btn ' + (F.league === k ? 'on' : '') + '" data-a="tabLeague" data-l="' + k + '">' + M.LEAGUES[k] + '</button>'; }).join('') + '</div>' + group(M.LEAGUES[F.league], real.filter(function (c) { return c.league === F.league; }));
    else Object.keys(M.LEAGUES).forEach(function (k) { h += group(M.LEAGUES[k], real.filter(function (c) { return c.league === k; })); });
    h += group('Mis clubes ★', customs) + '<div class="row">' + btn('➕ Crear club nuevo', 'newClub', { back: 'pick' }) + '</div>';
    function slot(i, cls, lbl) { var c = F.sel[i] ? M.club(W, F.sel[i]) : null; return '<div class="slot ' + cls + '">' + (c ? img(c, 28) + ' <b>' + esc(c.name) + '</b>' : '<small>' + lbl + '</small>') + '</div>'; }
    var ready = F.sel.slice(0, n).every(Boolean);
    h += '<div class="pickbar">' + slot(0, 'p1', n === 2 ? 'Jugador 1 · toca un equipo' : 'Toca tu equipo') + (n === 2 ? slot(1, 'p2', 'Jugador 2 · toca otro equipo') : '') + btn('Reiniciar', 'pickReset', {}) + '<button class="btn big" data-a="pickOk"' + (ready ? '' : ' disabled') + '>Confirmar ▶</button></div>';
    show(h, keep);
  }
  H.pick = function (d) {
    var s = F.sel, i = s.indexOf(d.id), n = need();
    if (i >= 0) s[i] = null; else if (n === 1) s[0] = d.id; else if (!s[0]) s[0] = d.id; else if (!s[1]) s[1] = d.id; else s[1] = d.id;
    S_pick(true);
  };
  H.tabLeague = function (d) { F.league = d.l; var c = F.sel[0] ? M.club(qWorld(), F.sel[0]) : null; if (c && !c.custom && c.league !== F.league) F.sel[0] = null; S_pick(true); };
  H.pickReset = function () { F.sel = [null, null]; S_pick(true); };
  H.pickOk = function () { if (!F.sel.slice(0, need()).every(Boolean)) return; F.club = F.sel[0]; F.rival = F.sel[1]; S_options(); };

  // ---------- opciones (botones) ----------
  function S_options(keep) {
    cur = 'opts'; var W = qWorld(), A = M.club(W, F.club), B = F.mode === 'quick' ? M.club(W, F.rival) : null, mode = F.mode;
    var h = '<div class="hdr"><b>' + (mode === 'quick' ? 'Opciones del partido' : 'Opciones de ' + modeName(mode).toLowerCase()) + '</b><span class="sp"></span>' + btn('← Cambiar equipo', 'optsBack', {}) + '</div>' +
      '<div class="vsbar"><div class="side p1">' + img(A, 46) + '<b>' + esc(A.name) + '</b></div>' + (B ? '<span class="vs">VS</span><div class="side p2"><b>' + esc(B.name) + '</b>' + img(B, 46) + '</div>' : '') + '</div>';
    if (mode === 'career') h += '<h3 class="gh">Tu nombre de entrenador</h3><input type="text" data-c="f" data-k="coach" value="' + esc(F.coach) + '" maxlength="24">';
    if (mode === 'league' || mode === 'career') h += '<h3 class="gh">Formato de liga</h3>' + seg('double', [['1', 'Ida y vuelta'], ['0', 'Solo ida']], F.double);
    if (mode === 'cup') h += '<h3 class="gh">Equipos en la copa</h3>' + seg('cupSize', [['8', '8 equipos'], ['12', '12 equipos'], ['16', '16 equipos']], F.cupSize);
    h += '<h3 class="gh">Duración de cada cuarto</h3>' + seg('minutes', [['3', '3 min · corto'], ['5', '5 min · medio'], ['8', '8 min · reglamentario']], F.minutes) +
      '<h3 class="gh">Dificultad</h3>' + seg('boost', [['-8', '🙂 Fácil'], ['0', '⚖️ Normal'], ['8', '🔥 Difícil']], F.boost) +
      '<div class="row">' + btn(mode === 'quick' ? '▶ Jugar' : '▶ Empezar', 'optsOk', {}, 'big') + '</div>';
    show(h, keep);
  }
  C.f = function (v, d) { F[d.k] = v; };
  H.set = function (d) { F[d.k] = d.v; S_options(true); };
  H.optsBack = function () { S_pick(); };
  H.optsOk = function () { if (F.mode === 'quick') H.quickGo(); else H.start(); };
  H.quickGo = function () {
    var W = qWorld(), A = M.club(W, F.club), B = M.club(W, F.rival); if (!A || !B || A === B) { msg = 'Elige dos clubes distintos'; S_pick(); return; }
    startMatch({ user: A, rival: B, minutes: +F.minutes, boost: +F.boost, title: 'Partido rápido', noTie: false, okText: 'Volver', onFinish: function () { S_options(); }, onAbort: function () { S_options(); } });
  };
  function startMatch(cfg) { if (window.Game) Game.play(cfg); }
  H.start = function () {
    G = M.newGame(F.mode, { userId: F.club, customs: M.customs(), league: F.league, minutes: +F.minutes, boost: +F.boost, double: F.double === '1', coach: F.coach, cupSize: +F.cupSize });
    M.save(G); tab = 'resumen'; sub = 'tabla'; S_hub();
  };

  // ---------- hub ----------
  function tabsFor(mode) {
    if (mode === 'league') return [['resumen', 'Partido'], ['tabla', 'Clasificación'], ['cal', 'Calendario'], ['gol', 'Goleadores'], ['plantilla', 'Plantilla'], ['alin', 'Alineación']];
    if (mode === 'cup') return [['resumen', 'Partido'], ['cuadro', 'Cuadro'], ['plantilla', 'Plantilla'], ['alin', 'Alineación']];
    return [['resumen', 'Resumen'], ['noticias', 'Noticias'], ['plantilla', 'Plantilla'], ['alin', 'Alineación'], ['entreno', 'Entreno'], ['mercado', 'Mercado'], ['comp', 'Competición'], ['club', 'Club']];
  }
  function S_hub(keep) {
    if (!G) { S_menu(); return; }
    if (G.season.done) { S_seasonEnd(); return; }
    if (G.fired) { S_fired(); return; }
    cur = 'hub'; var u = M.userClub(G), S = G.season, tabs = tabsFor(G.mode);
    if (!tabs.some(function (t) { return t[0] === tab; })) tab = 'resumen';
    var status = G.mode === 'league' ? 'Temporada ' + S.n + ' · jornada ' + Math.min(S.pos + 1, S.cal.length) + '/' + S.cal.length : G.mode === 'cup' ? 'Copa · ' + (S.cup.rounds[S.cup.rounds.length - 1].name) : 'Temporada ' + S.n + ' · semana ' + (S.pos + 1) + '/' + S.cal.length;
    var h = '<div class="hdr">' + img(u, 34) + '<div><b>' + esc(u.name) + '</b><br><small>' + status + '</small></div><span class="sp"></span>' + (G.mode === 'career' ? '<div class="bud">' + M.fmtE(u.budget) + '</div>' : '') + btn('☰', 'hubMenu', {}) + '</div>' +
      '<div class="tabs">' + tabs.map(function (t) { var nn = t[0] === 'noticias' ? M.unreadNews(G) : 0; return '<button class="tab ' + (t[0] === tab ? 'on' : '') + '" data-a="tab" data-t="' + t[0] + '">' + t[1] + (nn ? ' <span class="nbad">' + nn + '</span>' : '') + '</button>'; }).join('') + '</div><div class="pane">' + note() + (V[tab] ? V[tab]() : '') + '</div>' + carTut();
    show(h, keep);
  }
  function S_fired() {
    cur = 'fired'; var u = M.userClub(G), of = G.fired.offers || [];
    show('<div class="menu"><h1>Destituido</h1><div class="card2"><p>La directiva de <b>' + esc(u.name) + '</b> ha perdido la confianza en tu trabajo y ha decidido cesarte.</p>' +
      (of.length ? '<h3>Clubes que te quieren en su banquillo</h3>' + of.map(function (id) { var c = M.club(G.world, id); return '<div class="pl">' + img(c, 26) + '<span class="nm">' + esc(c.name) + ' · nivel ' + c.level + '</span>' + btn('Firmar', 'firedJob', { id: id }) + '</div>'; }).join('') : '<p>Nadie te ofrece trabajo ahora mismo.</p>') +
      '</div><div class="row">' + (of.length ? '' : btn('Terminar la carrera', 'wipeExit', {})) + '</div></div>');
  }
  H.firedJob = function (d) { M.acceptFired(G, d.id); save(); tab = 'noticias'; S_hub(); };
  // ---------- noticias: lesiones, peticiones de jugadores, ofertas, patrocinadores, directiva y cantera ----------
  var NIC = { inj: '🩹', player: '🗣️', offer: '💼', sponsor: '🤝', board: '🏛️', youth: '🌱', money: '💶', info: 'ℹ️' };
  function V_noticias() {
    var l = G.news || [], h = l.length ? '' : '<p>No hay noticias todavía.</p>';
    l.forEach(function (n) {
      var pend = n.choices && !n.done;
      h += '<div class="news' + (pend ? ' pend' : '') + (n.read ? '' : ' unread') + '"><div class="nh"><span class="ni">' + (NIC[n.kind] || 'ℹ️') + '</span><b>' + esc(n.title) + '</b><small>T' + n.sn + ' · sem. ' + n.wk + '</small></div><div class="nt">' + esc(n.text) + '</div>' +
        (pend ? '<div class="row">' + n.choices.map(function (c) { return btn(c.l, 'newsC', { id: n.id, k: c.k }); }).join('') + '</div>' : n.res ? '<div class="nr">' + esc(n.res) + '</div>' : '') + '</div>';
    });
    l.forEach(function (n) { n.read = true; });
    return h;
  }
  H.newsC = function (d) { var r = M.newsChoice(G, d.id, d.k); if (r) msg = r; save(); S_hub(true); };
  // ---------- ajustes ----------
  H.settings = function () {
    cur = 'settings'; var st = window.Game && Game.settings ? Game.settings() : { q: 'alta', speed: 1, snd: true, rep: true, intro: true };
    function seg2(k, list, val) { return '<div class="seg">' + list.map(function (o) { return '<button class="btn ' + (String(o[0]) === String(val) ? 'on' : '') + '" data-a="setOpt" data-k="' + k + '" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
    var yn = [['1', 'Sí'], ['0', 'No']];
    show('<div class="form"><h2>Ajustes</h2>' + note() + '<div class="setg">' +
      '<b>Calidad gráfica<small>Baja si el partido no va fluido</small></b>' + seg2('q', [['alta', 'Alta'], ['media', 'Media'], ['baja', 'Baja']], st.q) +
      '<b>Velocidad al empezar<small>La de cada partido nuevo</small></b>' + seg2('speed', [[1, '1x'], [2, '2x'], [4, '4x']], st.speed) +
      '<b>Sonido</b>' + seg2('snd', yn, st.snd ? '1' : '0') +
      '<b>Repeticiones de gol</b>' + seg2('rep', yn, st.rep ? '1' : '0') +
      '<b>Presentación de equipos</b>' + seg2('intro', yn, st.intro ? '1' : '0') +
      '<b>Tutoriales<small>Vuelve a mostrar las explicaciones</small></b><div>' + btn('Ver de nuevo', 'tutReset', {}) + '</div>' +
      '</div><div class="row">' + btn('← Menú', 'menu', {}) + '</div></div>');
  };
  H.setOpt = function (d) { var v = d.v; if (d.k === 'snd' || d.k === 'rep' || d.k === 'intro') v = d.v === '1'; if (window.Game && Game.setSetting) Game.setSetting(d.k, v); H.settings(); };
  H.tutReset = function () { if (window.Game && Game.resetTutorials) Game.resetTutorials(); msg = 'Los tutoriales se mostrarán de nuevo'; H.settings(); };
  // ---------- tutorial de la carrera (primera vez) ----------
  function carTut() {
    var seen = true; try { seen = localStorage.getItem('wm3d_tut_car') === '1'; } catch (e) {}
    if (seen || G.mode !== 'career') return '';
    return '<div class="ov" style="display:flex;z-index:20"><div class="card tutc"><small>Tu carrera de entrenador</small><h2>Cómo funciona</h2>' +
      '<p><b>Resumen:</b> el próximo partido, el informe del ojeador sobre el rival y la confianza de la directiva. Si baja demasiado, te destituyen.</p>' +
      '<p><b>Noticias:</b> lesiones, jugadores que piden minutos, ofertas por tus figuras y patrocinadores. Algunas esperan tu decisión.</p>' +
      '<p><b>Alineación:</b> titulares, suplentes y tácticas iniciales. Los lesionados no pueden jugar. <b>Entreno</b> y <b>Mercado</b> te ayudan a mejorar la plantilla, y cada temporada sube gente de la cantera.</p>' +
      '<div class="row" style="justify-content:flex-end">' + btn('Entendido', 'tutCarOk', {}, 'big') + '</div></div></div>';
  }
  H.tutCarOk = function () { try { localStorage.setItem('wm3d_tut_car', '1'); } catch (e) {} S_hub(); };
  H.tab = function (d) { tab = d.t; selPid = null; S_hub(); };
  H.sub = function (d) { sub = d.s; S_hub(true); };
  H.hubMenu = function () { cur = 'hubmenu'; show('<div class="menu"><h2>Menú</h2><div class="mgrid">' + btn('▶ Seguir jugando', 'hub', {}, 'big') + btn('💾 Guardar y salir', 'saveExit', {}) + '</div></div>'); };
  H.hub = function () { S_hub(); };
  H.saveExit = function () { save(); S_menu(); };

  var V = {}; V.noticias = V_noticias;
  function row2(x, y) { return '<div class="kv"><span>' + x + '</span><b>' + y + '</b></div>'; }
  function resultLine(r) { var A = M.club(G.world, r.h), B = M.club(G.world, r.a), me = r.h === G.user || r.a === G.user; return '<div class="rl ' + (me ? 'me' : '') + '"><span>' + esc(A.name) + '</span><b>' + r.hg + ' – ' + r.ag + (r.pens ? ' <small>(pen. ' + r.pens[0] + '–' + r.pens[1] + ')</small>' : '') + '</b><span>' + esc(B.name) + '</span></div>'; }
  V.resumen = function () {
    var ev = M.nextEvent(G), u = M.userClub(G), h = '';
    var userGame = ev.t === 'L' ? ev.userMatch : ev.userTie;
    h += '<div class="card2"><h3>' + esc(ev.label) + '</h3>';
    if (userGame) {
      var sc0 = scoutRival(); if (sc0) h += scoutHtml(sc0);
      var hid = ev.t === 'L' ? userGame.h : userGame.a, aid = ev.t === 'L' ? userGame.a : userGame.b, A = M.club(G.world, hid), B = M.club(G.world, aid);
      h += '<div class="fx">' + img(A, 52) + '<div><b>' + esc(A.name) + '</b><small>nivel ' + A.level + ' · media ' + Math.round(M.teamRating(A)) + '</small></div><span class="vs">vs</span><div><b>' + esc(B.name) + '</b><small>nivel ' + B.level + ' · media ' + Math.round(M.teamRating(B)) + '</small></div>' + img(B, 52) + '</div>' +
        '<div class="row">' + btn('▶ Jugar en 3D', 'play3d', {}, 'big') + btn('⏩ Simular', 'sim', {}) + '</div>';
    } else h += '<p>' + (ev.t === 'C' ? 'Tu club no juega en esta ronda de copa.' : 'Descansas esta jornada.') + '</p><div class="row">' + btn('⏩ Continuar', 'sim', {}, 'big') + '</div>';
    h += '</div>';
    if (G.last) h += '<div class="card2"><h3>Resultados · ' + esc(G.last.label) + '</h3>' + G.last.results.map(resultLine).join('') + '</div>';
    if (G.mode === 'career') {
      var st = M.standings(G.season), pos = st.findIndex(function (x) { return x.id === G.user; }) + 1;
      var bd = G.board == null ? 60 : G.board, pendN = (G.news || []).filter(function (n) { return n.choices && !n.done; });
      if (pendN.length) h += '<div class="card2 alert"><b>Tienes ' + pendN.length + ' decisión(es) pendiente(s)</b><br>' + esc(pendN[0].title) + ' ' + btn('Ver noticias', 'tab', { t: 'noticias' }) + '</div>';
      h += '<div class="card2"><h3>Directiva</h3>' + row2('Confianza', bar(bd, false) + ' ' + bd + '%') + row2('Objetivo', 'Terminar entre los ' + M.objectiveFor(G) + ' primeros') + row2('Posición actual', pos + 'º de ' + st.length) + row2('Reputación como entrenador', G.coach.rep) + row2('Entrenamiento semanal', (M.TRAIN.filter(function (t) { return t.k === G.train; })[0] || {}).n) + '</div>';
    }
    return h;
  };
  H.play3d = function () {
    var ev = M.nextEvent(G), g = ev.t === 'L' ? ev.userMatch : ev.userTie; if (!g) return;
    var rid = ev.t === 'L' ? (g.h === G.user ? g.a : g.h) : (g.a === G.user ? g.b : g.a), u = M.userClub(G), r = M.club(G.world, rid);
    startMatch({ user: u, rival: r, minutes: G.opts.minutes, boost: G.opts.boost, noTie: ev.t === 'C', title: ev.label, okText: 'Continuar', onFinish: function (res) { M.resolveEvent(G, res); if (G.mode === 'cup') tab = 'cuadro'; save(); S_hub(); }, onAbort: function () { S_hub(); } });
  };
  H.sim = function () { M.resolveEvent(G, null); if (G.mode === 'cup') tab = 'cuadro'; save(); S_hub(); };

  V.tabla = function () {
    var st = M.standings(G.season), h = '<table class="t"><tr><th></th><th></th><th>Equipo</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>GF</th><th>GC</th><th>Pts</th></tr>';
    st.forEach(function (x, i) { var c = M.club(G.world, x.id); h += '<tr class="' + (x.id === G.user ? 'me' : '') + '"><td>' + (i + 1) + '</td><td>' + img(c, 18) + '</td><td class="l">' + esc(c.name) + '</td><td>' + x.pj + '</td><td>' + x.g + '</td><td>' + x.e + '</td><td>' + x.p + '</td><td>' + x.gf + '</td><td>' + x.gc + '</td><td><b>' + x.pts + '</b></td></tr>'; });
    return h + '</table>';
  };
  V.cal = function () {
    var h = ''; G.season.rounds.forEach(function (rd, i) {
      h += '<div class="card2"><h3>Jornada ' + (i + 1) + '</h3>' + rd.map(function (m) { var A = M.club(G.world, m.h), B = M.club(G.world, m.a), me = m.h === G.user || m.a === G.user; return '<div class="rl ' + (me ? 'me' : '') + '"><span>' + esc(A.name) + '</span><b>' + (m.hg == null ? '–' : m.hg + ' – ' + m.ag) + '</b><span>' + esc(B.name) + '</span></div>'; }).join('') + '</div>';
    });
    return h;
  };
  V.gol = function () {
    var l = M.topScorers(G, 12); if (!l.length) return '<p>Aún no hay goles.</p>';
    return '<table class="t"><tr><th>#</th><th>Jugador</th><th>Club</th><th>Goles</th></tr>' + l.map(function (x, i) { return '<tr class="' + (x.c.id === G.user ? 'me' : '') + '"><td>' + (i + 1) + '</td><td class="l">' + esc(x.p.name) + '</td><td class="l">' + esc(x.c.name) + '</td><td><b>' + x.p.goals + '</b></td></tr>'; }).join('') + '</table>';
  };
  // Cuadro del torneo: una columna por ronda; los equipos van avanzando y las rondas futuras aparecen como huecos por sortear.
  V.cuadro = function () {
    var cup = G.season.cup, rounds = cup.rounds.map(function (r) { return { name: r.name, ties: r.ties, byes: r.byes, future: false }; });
    if (!cup.winner) {
      var last = cup.rounds[cup.rounds.length - 1], n = last.byes.length + last.ties.length;
      while (n > 1) { var N = 1; while (N < n) N *= 2; var cnt = n / 2; rounds.push({ name: cupNameUi(N), ties: new Array(cnt).fill(null), byes: [], future: true }); n = cnt; }
    }
    function row(id, hg, other, w, pens, pk) {
      var c = id ? M.club(G.world, id) : null, me = id === G.user;
      return '<div class="tr ' + (w === true ? 'w' : w === false ? 'l' : '') + (me ? ' me' : '') + '">' + (c ? img(c, 18) : '<span class="cr" style="width:18px;height:18px;display:inline-block"></span>') + '<span class="nm">' + (c ? esc(c.name) : '—') + '</span>' + (hg != null ? '<b>' + hg + (pk != null ? '<small> (' + pk + ')</small>' : '') + '</b>' : '') + (w === true ? '<span class="ok">✔</span>' : '') + '</div>';
    }
    var h = '';
    var champ = cup.winner ? M.club(G.world, cup.winner) : null;
    if (champ) h += '<div class="card2 win">' + img(champ, 40) + ' 🏆 Campeón: <b>' + esc(champ.name) + '</b></div>';
    else {
      var alive = false, cur = cup.rounds[cup.rounds.length - 1];
      cup.rounds.forEach(function (r) { r.ties.forEach(function (t) { if (t.w == null && (t.a === G.user || t.b === G.user)) alive = true; }); if (r.byes.indexOf(G.user) >= 0 && r === cur) alive = true; });
      var out = cup.rounds.some(function (r) { return r.ties.some(function (t) { return t.w != null && (t.a === G.user || t.b === G.user) && t.w !== G.user; }); });
      h += '<div class="small" style="margin-bottom:6px">' + (out ? '❌ Tu equipo ha sido eliminado.' : alive ? '✅ Tu equipo sigue en la copa: ' + esc(cur.name) + '.' : 'Tu equipo sigue en la copa.') + '</div>';
    }
    h += '<div class="bk">' + rounds.map(function (r) {
      var col = '<div class="rd"><h4>' + esc(r.name) + '</h4>';
      if (r.byes && r.byes.length) col += '<div class="bye">Pasan directos: ' + r.byes.map(function (id) { var c = M.club(G.world, id); return img(c, 16) + ' ' + esc(c.name.replace(/^CN |^Real /, '')); }).join(' · ') + '</div>';
      col += r.ties.map(function (t) {
        if (!t) return '<div class="tie ph">Por sortear</div>';
        var done = t.w != null, me = t.a === G.user || t.b === G.user;
        return '<div class="tie ' + (me ? 'me' : '') + '">' + row(t.a, t.hg, t.b, done ? t.w === t.a : null, null, t.pens ? t.pens[0] : null) + row(t.b, t.ag, t.a, done ? t.w === t.b : null, null, t.pens ? t.pens[1] : null) + '</div>';
      }).join('');
      return col + '</div>';
    }).join('') + '</div>';
    return h;
  };
  function cupNameUi(N) { return N === 2 ? 'Final' : N === 4 ? 'Semifinales' : N === 8 ? 'Cuartos de final' : N === 16 ? 'Octavos de final' : 'Ronda previa'; }
  V.comp = function () {
    var subs = [['tabla', 'Clasificación'], ['cal', 'Calendario'], ['cuadro', 'Copa'], ['gol', 'Goleadores']];
    return '<div class="subtabs">' + subs.map(function (s) { return '<button class="btn ' + (sub === s[0] ? 'on' : '') + '" data-a="sub" data-s="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div>' + (V[sub] ? V[sub]() : '');
  };

  // ---------- plantilla y fichas ----------
  function formTxt(p) { if (!p.form) return '<span class="small">—</span>'; var c = p.form >= 7.5 ? '#4ade80' : p.form >= 6.5 ? '#e2e8f0' : p.form >= 5.5 ? '#fbbf24' : '#f87171'; return '<b style="color:' + c + '">' + p.form.toFixed(1) + '</b>' + (p.youth ? ' <span class="small">🌱</span>' : ''); }
  function sortedSquad(u) { return u.squad.slice().sort(function (a, b) { return POSR.indexOf(a.pos) - POSR.indexOf(b.pos) || M.ovr(b) - M.ovr(a); }); }
  V.plantilla = function () {
    var u = M.userClub(G), L = M.lineupIds(u), car = G.mode === 'career';
    var h = '<p class="small">Toca un jugador para ver su ficha y cambiarle el nombre. ★ = titular.</p><table class="t"><tr><th></th><th>Nombre</th><th>Pos</th><th>Edad</th><th>Med</th><th>Físico</th><th>Forma</th><th>Moral</th>' + (car ? '<th>Contr.</th><th>Valor</th>' : '') + '</tr>';
    sortedSquad(u).forEach(function (p) { h += '<tr data-a="player" data-id="' + p.id + '" class="clk"><td>' + (L.indexOf(p.id) >= 0 ? '★' : '') + '</td><td class="l">' + esc(p.name) + '</td><td>' + p.pos + ' ' + p.hand + '</td><td>' + p.age + '</td><td><b>' + ovrR(p) + '</b></td><td>' + (p.inj > 0 ? '<span class="injb">🩹 ' + p.inj + ' sem</span>' : bar(p.fit, false)) + '</td><td>' + formTxt(p) + '</td><td>' + Math.round(p.mor) + '</td>' + (car ? '<td>' + p.contract + 'a</td><td>' + M.fmtE(p.value) + '</td>' : '') + '</tr>'; });
    return h + '</table>';
  };
  H.player = function (d) { selPid = d.id; S_player(); };
  function S_player() {
    cur = 'player'; var u = M.userClub(G), p = u.squad.filter(function (r) { return r.id === selPid; })[0]; if (!p) { S_hub(); return; } var car = G.mode === 'career';
    var h = '<div class="hdr">' + img(u, 30) + '<div><b>Ficha de jugador</b></div><span class="sp"></span>' + btn('← Volver', 'hub', {}) + '</div><div class="pane">' + note() +
      '<div class="cols2"><div class="card2"><label>Nombre (editable)</label><input type="text" data-c="rename" data-id="' + p.id + '" value="' + esc(p.name) + '" maxlength="28">' +
      row2('Posición', M.POS_NAME[p.pos]) + row2('Mano', p.hand === 'D' ? 'Diestro' : 'Zurdo') + row2('Edad', p.age) + row2('Media', ovrR(p)) + (car ? row2('Potencial', p.pot) + row2('Valor', M.fmtE(p.value)) + row2('Salario/año', M.fmtE(p.wage)) + row2('Contrato', p.contract + ' año(s)') : '') + row2('Estado físico', p.inj > 0 ? '🩹 Lesionado ' + p.inj + ' sem.' : Math.round(p.fit) + '%') + row2('Forma (últimas notas)', p.formL && p.formL.length ? p.formL.map(function (x) { return x.toFixed(1); }).join(' · ') : '—') + row2('Moral', Math.round(p.mor)) + row2('Goles temporada', p.goals || 0) + row2('Partidos', p.games || 0) +
      (car ? '<div class="row">' + btn('Renovar', 'renew', { id: p.id }) + btn('Vender', 'sell', { id: p.id }) + '</div>' : '') + '</div>' +
      '<div class="card2"><h3>Atributos</h3>' + ATTR.filter(function (a) { return a[1] !== 'gk' || p.pos === 'POR'; }).map(function (a) { return '<div class="kv"><span>' + a[0] + '</span><span>' + bar(p.a[a[1]], false) + ' <b>' + p.a[a[1]] + '</b></span></div>'; }).join('') + '</div></div></div>';
    show(h);
  }
  C.rename = function (v, d) { var u = M.userClub(G), p = u.squad.filter(function (r) { return r.id === d.id; })[0]; if (p) { p.name = v.slice(0, 28) || 'Jugador'; } };
  H.renew = function (d) { msg = M.renew(G, d.id); save(); S_player(); };
  H.sell = function (d) { msg = M.sell(G, d.id); save(); if (msg.indexOf('Vendido') === 0) S_hub(); else S_player(); };

  // ---------- informe del próximo rival: su estilo habitual y qué le hace daño ----------
  function tn(l, v) { var o = l.filter(function (x) { return x[0] === v; })[0]; return o ? o[1] : v; }
  function scoutRival() {
    try { var ev = M.nextEvent(G), g = ev && (ev.t === 'L' ? ev.userMatch : ev.userTie); if (!g) return null;
      var rid = ev.t === 'L' ? (g.h === G.user ? g.a : g.h) : (g.a === G.user ? g.b : g.a), r = M.club(G.world, rid), st = r.tactics ? [r.tactics.def, r.tactics.att] : WP.styleOf(r);
      return { r: r, def: st[0], att: st[1] }; } catch (e) { return null; }
  }
  // informe del ojeador: racha, goleadores, boya, portero y lesionados del rival
  function scoutDetail(r) {
    var sq = r.squad || [], h = '', S = G.season;
    var form = []; (S.rounds || []).forEach(function (rd) { rd.forEach(function (m) { if (m.hg == null) return; if (m.h === r.id) form.push(m.hg > m.ag ? 'V' : m.hg < m.ag ? 'D' : 'E'); else if (m.a === r.id) form.push(m.ag > m.hg ? 'V' : m.ag < m.hg ? 'D' : 'E'); }); });
    form = form.slice(-5);
    if (form.length) h += '<br>Racha: ' + form.map(function (f) { return '<span class="fr ' + f + '">' + f + '</span>'; }).join('');
    var sc = sq.filter(function (p) { return p.pos !== 'POR'; }).sort(function (a, b) { return (b.goals || 0) - (a.goals || 0) || b.a.sho - a.a.sho; }).slice(0, 2);
    if (sc.length) h += '<br>Peligro: ' + sc.map(function (p) { return '<b>' + esc(p.name) + '</b> (' + (p.goals ? p.goals + ' goles' : 'tiro ' + p.a.sho) + ')'; }).join(', ');
    var by = sq.filter(function (p) { return p.pos === 'BOY'; }).sort(function (a, b) { return b.a.str - a.a.str; })[0], gk = sq.filter(function (p) { return p.pos === 'POR'; }).sort(function (a, b) { return b.a.gk - a.a.gk; })[0];
    if (by) h += '<br>Boya: <b>' + esc(by.name) + '</b> (fuerza ' + by.a.str + ')'; if (gk) h += ' · Portero: <b>' + esc(gk.name) + '</b> (' + gk.a.gk + ')';
    var inj = sq.filter(function (p) { return p.inj > 0; }); if (inj.length) h += '<br>Bajas: ' + inj.map(function (p) { return esc(p.name); }).join(', ');
    return h;
  }
  function scoutHtml(sc) {
    var ga = WP.TACINFO.attVsDef[sc.def] || { good: [] }, gd = WP.TACINFO.defVsAtt[sc.att] || { good: [] };
    return '<div class="scout2"><b>Próximo rival: ' + esc(sc.r.name) + '</b><br>Suele defender en <i>' + tn(DEFS, sc.def).toLowerCase() + '</i> y atacar con <i>' + tn(ATTS, sc.att).toLowerCase() + '</i>.' +
      '<br>Te conviene atacar con ' + ga.good.map(function (v) { return '<b>' + tn(ATTS, v) + '</b>'; }).join(' o ') + ' y defender en ' + gd.good.map(function (v) { return '<b>' + tn(DEFS, v) + '</b>'; }).join(' o ') + '.' + scoutDetail(sc.r) + '</div>';
  }
  // ---------- alineación y tácticas ----------
  V.alin = function () {
    var u = M.userClub(G), ms = WP.matchSquad(u), startIds = ms.field.map(function (r) { return r.id; }), benchIds = ms.bench.map(function (r) { return r.id; }), rest = u.squad.filter(function (r) { return startIds.indexOf(r.id) < 0 && benchIds.indexOf(r.id) < 0; });
    function list(arr, tag) { return arr.map(function (p) { return '<div class="pl ' + (selPid === p.id ? 'sel' : '') + '" data-a="lu" data-id="' + p.id + '"><b>' + p.pos + '</b><span class="nm">' + esc(p.name) + (p.promise > 0 ? ' <span class="small" title="Le prometiste minutos">🤝</span>' : '') + '</span><small>' + ovrR(p) + '</small>' + (p.inj > 0 ? '<span class="injb">🩹 ' + p.inj + ' sem</span>' : bar(p.fit, false)) + '</div>'; }).join(''); }
    var tac = u.tactics || { def: WP.styleOf(u)[0], att: WP.styleOf(u)[1] }, sc = scoutRival();
    function opts(l, cur, k) { var info = sc ? (k === 'att' ? WP.TACINFO.attVsDef[sc.def] : WP.TACINFO.defVsAtt[sc.att]) : null; return l.map(function (o) { var mk = info && info.good.indexOf(o[0]) >= 0 ? ' good' : info && info.bad.indexOf(o[0]) >= 0 ? ' bad' : ''; return '<button class="btn ' + (cur === o[0] ? 'on' : '') + mk + '" data-a="tac" data-k="' + k + '" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join(''); }
    return '<p class="small">Toca un jugador y luego otro de distinta lista para intercambiarlos. Debe haber exactamente 1 portero entre los 7 titulares.</p><div class="cols3"><div><h3>Titulares (7)</h3>' + list(ms.field) + '</div><div><h3>Banquillo (6)</h3>' + list(ms.bench) + (rest.length ? '<h3>No convocados</h3>' + list(rest) : '') + '</div>' +
      '<div><h3>Tácticas iniciales</h3>' + (sc ? scoutHtml(sc) : '') + '<b>Defensa</b><div class="opt">' + opts(DEFS, tac.def, 'def') + '</div><b>Ataque</b><div class="opt">' + opts(ATTS, tac.att, 'att') + '</div>' + '<b>Superioridad 6×5</b><div class="opt">' + opts([['42', '4-2'], ['33', '3-3']], tac.pp || '42', 'pp') + '</div>' + btn('Alineación automática', 'luAuto', {}) + '</div></div>';
  };
  H.lu = function (d) {
    var u = M.userClub(G), ms = WP.matchSquad(u), starters = ms.field.map(function (r) { return r.id; });
    if (!selPid) { selPid = d.id; S_hub(true); return; }
    if (selPid === d.id) { selPid = null; S_hub(true); return; }
    var pa = u.squad.filter(function (r) { return r.id === selPid; })[0], pb = u.squad.filter(function (r) { return r.id === d.id; })[0];
    if ((pa && pa.inj > 0 && starters.indexOf(d.id) >= 0) || (pb && pb.inj > 0 && starters.indexOf(selPid) >= 0)) { msg = 'Un jugador lesionado no puede ser titular'; selPid = null; S_hub(true); return; }
    var aS = starters.indexOf(selPid) >= 0, bS = starters.indexOf(d.id) >= 0;
    if (aS === bS) { selPid = d.id; S_hub(true); return; }                  // misma lista: cambia la selección
    var ids = starters.map(function (i) { return i === selPid ? d.id : i === d.id ? selPid : i; });
    var old = u.lineup; if (!M.setLineup(u, ids)) { u.lineup = old; msg = 'Alineación no válida: necesitas exactamente 1 portero.'; } else if (!aS || !bS) { /* ok */ }
    selPid = null; save(); S_hub(true);
  };
  H.luAuto = function () { M.userClub(G).lineup = []; selPid = null; save(); S_hub(true); };
  H.tac = function (d) { var u = M.userClub(G); u.tactics = u.tactics || { def: 'individual', att: 'posicional' }; u.tactics[d.k] = d.v; save(); S_hub(true); };

  // ---------- entrenamiento, mercado, club (carrera) ----------
  V.entreno = function () {
    return '<p class="small">El enfoque elegido se aplica cada semana a toda la plantilla. Los jóvenes con potencial progresan más.</p>' + M.TRAIN.map(function (t) { return '<div class="pl ' + (G.train === t.k ? 'sel' : '') + '" data-a="train" data-k="' + t.k + '"><b>' + t.n + '</b><span class="nm">' + t.d + '</span></div>'; }).join('');
  };
  H.train = function (d) { G.train = d.k; save(); S_hub(true); };
  V.mercado = function () {
    var u = M.userClub(G), h = '<div class="subtabs">' + [['free', 'Libres y promesas'], ['club', 'Otros clubes'], ['sell', 'Vender']].map(function (s) { return '<button class="btn ' + (G.mtab === s[0] ? 'on' : '') + '" data-a="mtab" data-s="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '<span class="sp"></span><small>Plantilla ' + u.squad.length + '/18 · ' + M.fmtE(u.budget) + '</small></div>';
    if (G.mtab === 'sell') {
      h += '<table class="t"><tr><th>Nombre</th><th>Pos</th><th>Edad</th><th>Med</th><th>Precio</th><th></th></tr>' + sortedSquad(u).map(function (p) { return '<tr><td class="l">' + esc(p.name) + '</td><td>' + p.pos + '</td><td>' + p.age + '</td><td>' + ovrR(p) + '</td><td>' + M.fmtE(Math.round(p.value * 0.8)) + '</td><td>' + btn('Vender', 'sell', { id: p.id }) + '</td></tr>'; }).join('') + '</table>';
    } else {
      var kind = G.mtab === 'club' ? 'club' : 'free';
      h += '<table class="t"><tr><th>Nombre</th><th>Pos</th><th>Edad</th><th>Med</th><th>Pot</th><th>Coste</th><th></th></tr>' + G.market.map(function (e, i) { return e.kind !== kind ? '' : '<tr><td class="l">' + esc(e.p.name) + (e.young ? ' 🌱' : '') + '<br><small>' + (e.from ? esc(M.club(G.world, e.from).name) : 'Libre') + '</small></td><td>' + e.p.pos + ' ' + e.p.hand + '</td><td>' + e.p.age + '</td><td>' + ovrR(e.p) + '</td><td>' + e.p.pot + '</td><td>' + M.fmtE(e.fee) + '</td><td>' + btn('Fichar', 'buy', { i: i }) + '</td></tr>'; }).join('') + '</table>';
    }
    return h;
  };
  H.mtab = function (d) { G.mtab = d.s; S_hub(true); };
  H.buy = function (d) { msg = M.buy(G, +d.i); save(); S_hub(true); };
  V.club = function () {
    var u = M.userClub(G), wages = Math.round(u.squad.reduce(function (s, p) { return s + p.wage; }, 0) / 26), fin = G.fin || { income: u.level * 170, wages: wages };
    var h = '<div class="cols2"><div class="card2"><h3>Finanzas</h3>' + row2('Presupuesto', M.fmtE(u.budget)) + row2('Ingresos/semana', M.fmtE(fin.income)) + row2('Salarios/semana', M.fmtE(wages)) + row2('Reputación del club', u.level) + row2('Reputación del entrenador', G.coach.rep) + row2('Entrenador', esc(G.coach.name)) +
      (u.custom ? btn('✏️ Editar nombre y escudo', 'editWorld', {}) : '') + '</div><div class="card2"><h3>Historial</h3>' + (G.history.length ? G.history.slice().reverse().map(function (x) { return '<div class="kv"><span>' + x.year + ' · ' + esc(x.club) + '</span><b>' + x.pos + 'º/' + x.n + (x.met ? ' ✔' : ' ✖') + '</b></div><small>Campeón: ' + esc(x.champ) + (x.cup ? ' · Copa: ' + esc(x.cup) : '') + '</small>'; }).join('') : '<p class="small">Aún no hay temporadas completadas.</p>') + '</div></div>';
    return h;
  };
  H.editWorld = function () { var u = M.userClub(G); ED = { club: u, isNew: false, world: true, back: function () { ED = null; save(); S_hub(); } }; S_editor(); };

  // ---------- fin de temporada ----------
  function S_seasonEnd() {
    cur = 'end'; var S = G.season, st = M.standings(S), h;
    if (G.mode !== 'career') {
      var champ = G.mode === 'cup' ? S.cup.winner : st[0].id, pos = G.mode === 'league' ? st.findIndex(function (x) { return x.id === G.user; }) + 1 : null, c = M.club(G.world, champ);
      h = '<div class="menu"><h1>' + (G.mode === 'cup' ? '🥇 Copa finalizada' : '🏆 Liga finalizada') + '</h1><div class="card2">' + img(c, 52) + '<h3>Campeón: ' + esc(c.name) + '</h3>' + (pos ? '<p>Tu posición final: ' + pos + 'º de ' + st.length + '</p>' : '<p>' + (champ === G.user ? '¡Has ganado la copa!' : 'Has quedado eliminado.') + '</p>') + '</div>' + (G.mode === 'cup' ? V.cuadro() : '') + '<div class="mgrid">' + btn('Volver al menú', 'wipeExit', {}, 'big') + '</div></div>';
      show(h); return;
    }
    if (!G.summary) { M.endSeason(G); save(); }
    var sm = G.summary, u = M.userClub(G), cp = M.club(G.world, sm.champ);
    h = '<div class="hdr">' + img(u, 34) + '<div><b>Fin de temporada ' + S.year + '</b><br><small>' + esc(u.name) + '</small></div><span class="sp"></span><div class="bud">' + M.fmtE(u.budget) + '</div></div><div class="pane">' + note() +
      '<div class="cols2"><div class="card2"><h3>Resultado</h3>' + row2('Posición final', sm.pos + 'º de ' + sm.n) + row2('Campeón de liga', esc(cp.name)) + row2('Campeón de copa', sm.cupW ? esc(M.club(G.world, sm.cupW).name) : '—') + row2('Objetivo de la directiva', 'top ' + sm.obj + (sm.met ? ' ✔ cumplido' : ' ✖ no cumplido')) + row2('Premios', M.fmtE(sm.prize)) + row2('Reputación del entrenador', G.coach.rep) + '</div>' +
      '<div class="card2"><h3>Contratos que vencen</h3>' + (sm.expiring.length ? sm.expiring.map(function (id) { var p = u.squad.filter(function (r) { return r.id === id; })[0]; if (!p) return ''; var done = sm.renewed.indexOf(id) >= 0; return '<div class="pl"><b>' + p.pos + '</b><span class="nm">' + esc(p.name) + ' · ' + ovrR(p) + '</span>' + (done ? '<small>Renovado ✔</small>' : btn('Renovar ' + M.fmtE(Math.round(p.wage * 0.6 / 1000) * 1000), 'renewEnd', { id: id })) + '</div>'; }).join('') + '<p class="small">Los que no renueves se marchan.</p>' : '<p class="small">Ninguno.</p>') + '</div></div>' +
      '<div class="card2"><h3>Ofertas de otros clubes</h3>' + (sm.offers.length ? sm.offers.map(function (id) { var c = M.club(G.world, id); return '<div class="pl">' + img(c, 24) + '<span class="nm">' + esc(c.name) + ' · nivel ' + c.level + '</span>' + btn('Aceptar', 'job', { id: id }) + '</div>'; }).join('') : '<p class="small">No hay ofertas este año.</p>') + '</div>' +
      '<div class="row">' + btn('▶ Empezar nueva temporada', 'nextSeason', {}, 'big') + '</div></div>';
    show(h);
  }
  H.renewEnd = function (d) { var m = M.renew(G, d.id); if (m.indexOf('Renovado') === 0) G.summary.renewed.push(d.id); msg = m; save(); S_seasonEnd(); };
  H.job = function (d) { M.takeJob(G, d.id); msg = 'Ahora diriges a ' + M.userClub(G).name; save(); S_seasonEnd(); };
  H.nextSeason = function () { M.newSeasonCareer(G); save(); tab = 'resumen'; S_hub(); };
  H.wipeExit = function () { if (G) M.wipe(G.mode); S_menu(); };

  // ---------- mis clubes y editor ----------
  H.clubs = function () { S_clubs(); };
  function S_clubs() {
    cur = 'clubs'; var l = M.customs();
    show('<div class="form"><h2>🛡️ Mis clubes</h2>' + note() + (l.length ? l.map(function (c) { return '<div class="pl">' + img(c, 30) + '<span class="nm"><b>' + esc(c.name) + '</b> · nivel ' + c.level + '</span>' + btn('Editar', 'edit', { id: c.id }) + btn('Borrar', 'del', { id: c.id }) + '</div>'; }).join('') : '<p>Aún no has creado ningún club.</p>') +
      '<div class="row">' + btn('➕ Crear club nuevo', 'newClub', { back: 'clubs' }, 'big') + btn('Escudos de los clubes', 'crests', {}) + btn('← Menú', 'menu', {}) + '</div></div>');
  }
  // ---- escudos con imagen: el usuario elige una imagen de su móvil para cualquier club (real o propio)
  var crestFor = null;
  function crestClubs() {
    var l = M.REAL.map(function (r) { return { id: 'r_' + r.s, name: r.n, short: r.s, shape: r.sh, icon: r.ic, c1: r.c1, c2: r.c2, lg: r.l }; });
    return l.concat(M.customs().map(function (c) { return { id: c.id, name: c.name, short: c.short, shape: c.shape, icon: c.icon, c1: c.c1, c2: c.c2, lg: 'mine' }; }));
  }
  H.crests = function () {
    cur = 'crests'; var imgs = M.crestImgs(), n = Object.keys(imgs).length;
    var rows = crestClubs().map(function (c) {
      var has = !!imgs[c.id];
      return '<div class="pl">' + img(c, 34) + '<span class="nm"><b>' + esc(c.name) + '</b>' + (has ? ' <small style="color:#38bdf8">· imagen propia</small>' : '') + '</span>' + btn(has ? 'Cambiar' : 'Elegir imagen', 'crestPick', { id: c.id }) + (has ? btn('Quitar', 'crestDel', { id: c.id }) : '') + '</div>';
    }).join('');
    show('<div class="form"><h2>Escudos de los clubes</h2>' + note() + '<p style="opacity:.75;font-size:13px;margin:0 0 8px">Elige una imagen de tu móvil para el escudo de cualquier club. Se guarda solo en este dispositivo. Se recorta el fondo y se ajusta al mismo tamaño que los demás. ' + n + ' con imagen propia.</p>' +
      '<input type="file" id="crestFile" accept="image/*" style="display:none">' + rows + '<div class="row">' + btn('← Mis clubes', 'clubs', {}) + btn('Menú', 'menu', {}) + '</div></div>', true);
    var f = $('crestFile'); if (f && f.addEventListener) f.addEventListener('change', function () { var file = f.files && f.files[0]; if (file && crestFor) loadCrest(file, crestFor); });
  };
  H.crestPick = function (d) { crestFor = d.id; var f = $('crestFile'); if (f && f.click) f.click(); };
  H.crestDel = function (d) { M.setCrestImg(d.id, null); msg = 'Escudo restaurado'; H.crests(); };
  // Normaliza un escudo: quita el fondo liso (transparente o de color uniforme que toca los bordes), recorta al contenido
  // y lo centra en un cuadrado fijo con el mismo margen, para que todos los escudos se vean del mismo tamaño.
  function normCrest(im) {
    var MAXS = 400, k0 = Math.min(1, MAXS / Math.max(im.width, im.height)), w = Math.max(1, Math.round(im.width * k0)), h = Math.max(1, Math.round(im.height * k0));
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h; var x = cv.getContext('2d'); x.drawImage(im, 0, 0, w, h);
    var data = x.getImageData(0, 0, w, h), px = data.data, N = w * h, bg = new Uint8Array(N);
    function at(i) { return [px[i * 4], px[i * 4 + 1], px[i * 4 + 2], px[i * 4 + 3]]; }
    // color de fondo: el más repetido en las esquinas (si son opacas y parecidas)
    var cs = [at(0), at(w - 1), at(N - w), at(N - 1)], ref = cs[0], simC = cs.filter(function (c) { return Math.abs(c[0] - ref[0]) + Math.abs(c[1] - ref[1]) + Math.abs(c[2] - ref[2]) < 60 && c[3] > 200; }).length;
    var solid = simC >= 3;
    function isBg(i) { var a = px[i * 4 + 3]; if (a < 24) return true; if (!solid) return false; return Math.abs(px[i * 4] - ref[0]) + Math.abs(px[i * 4 + 1] - ref[1]) + Math.abs(px[i * 4 + 2] - ref[2]) < 48; }
    var st = []; for (var xx = 0; xx < w; xx++) { st.push(xx, N - w + xx); } for (var yy = 0; yy < h; yy++) { st.push(yy * w, yy * w + w - 1); }
    while (st.length) { var q = st.pop(); if (bg[q] || !isBg(q)) continue; bg[q] = 1; var qx = q % w; if (qx > 0) st.push(q - 1); if (qx < w - 1) st.push(q + 1); if (q >= w) st.push(q - w); if (q < N - w) st.push(q + w); }
    var x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (var i = 0; i < N; i++) { if (bg[i]) { px[i * 4 + 3] = 0; continue; } var cx = i % w, cy = (i / w) | 0; if (cx < x0) x0 = cx; if (cx > x1) x1 = cx; if (cy < y0) y0 = cy; if (cy > y1) y1 = cy; }
    x.putImageData(data, 0, 0);
    if (x1 < 0) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; }
    var S = 160, PAD = 8, bw = x1 - x0 + 1, bh = y1 - y0 + 1, k = (S - PAD * 2) / Math.max(bw, bh), dw = bw * k, dh = bh * k;
    var out = document.createElement('canvas'); out.width = out.height = S; var o = out.getContext('2d'); o.imageSmoothingQuality = 'high';
    o.drawImage(cv, x0, y0, bw, bh, (S - dw) / 2, (S - dh) / 2, dw, dh);
    return out.toDataURL('image/png');
  }
  function loadCrest(file, id) {
    var rd = new FileReader();
    rd.onload = function () {
      var im = new Image();
      im.onload = function () { var url; try { url = normCrest(im); } catch (e) { url = null; } var ok = url && M.setCrestImg(id, url); msg = ok ? 'Escudo guardado' : 'No se ha podido guardar la imagen'; H.crests(); };
      im.onerror = function () { msg = 'No se ha podido leer la imagen'; H.crests(); };
      im.src = rd.result;
    };
    rd.readAsDataURL(file);
  }
  // los escudos subidos con versiones anteriores se normalizan una vez
  function migrateCrests() {
    try { if (typeof localStorage === 'undefined' || localStorage.getItem('wm3d_crestnorm') === '1' || typeof Image === 'undefined') return; } catch (e) { return; }
    var imgs = M.crestImgs(), ids = Object.keys(imgs), left = ids.length;
    if (!left) { try { localStorage.setItem('wm3d_crestnorm', '1'); } catch (e) {} return; }
    ids.forEach(function (id) { var im = new Image(); im.onload = function () { try { M.setCrestImg(id, normCrest(im)); } catch (e) {} if (--left === 0) { try { localStorage.setItem('wm3d_crestnorm', '1'); } catch (e) {} if (cur === 'menu' || cur === 'crests') (cur === 'menu' ? S_menu : H.crests)(); } }; im.onerror = function () { --left; }; im.src = imgs[id]; });
  }
  setTimeout(migrateCrests, 300);
  H.newClub = function (d) {
    var back = d.back === 'pick' ? function () { S_pick(); } : S_clubs, c = M.newCustom({ name: 'Mi Club', short: 'MIC', level: 50 });
    ED = { club: c, isNew: true, back: function () { ED = null; back(); }, onSaved: function (club) { if (d.back === 'pick') { var n = need(); if (!F.sel[0]) F.sel[0] = club.id; else if (n === 2 && !F.sel[1]) F.sel[1] = club.id; else F.sel[0] = club.id; } } }; S_editor();
  };
  H.edit = function (d) { var c = M.customs().filter(function (x) { return x.id === d.id; })[0]; if (!c) return; ED = { club: JSON.parse(JSON.stringify(c)), isNew: false, back: function () { ED = null; S_clubs(); } }; S_editor(); };
  H.del = function (d) { M.saveCustoms(M.customs().filter(function (x) { return x.id !== d.id; })); Q = null; msg = 'Club eliminado'; S_clubs(); };
  var SHAPES = [['escudo', 'Escudo'], ['circulo', 'Círculo'], ['rombo', 'Rombo'], ['hexagono', 'Hexágono']], ICONS = [['olas', 'Olas'], ['estrella', 'Estrella'], ['balon', 'Balón'], ['rayo', 'Rayo'], ['corona', 'Corona'], ['letras', 'Solo siglas']];
  var PAL = ['#ffffff', '#111827', '#dc2626', '#f97316', '#facc15', '#16a34a', '#0ea5e9', '#1d4fb8', '#1e3a8a', '#7c3aed', '#db2777', '#a50044', '#64748b', '#78350f', '#14b8a6', '#84cc16'];
  function palette(k, cur) { return '<div class="pal">' + PAL.map(function (p) { return '<span class="sw2' + (M.hexs(cur) === p ? ' on' : '') + '" data-a="pickc" data-k="' + k + '" data-v="' + p + '" style="background:' + p + '"></span>'; }).join('') + '</div>'; }
  H.pickc = function (d) { ED.club[d.k] = parseInt(d.v.replace('#', ''), 16); S_editor(true); };
  function S_editor(keep) {
    cur = 'ed'; var c = ED.club;
    function selE(k, list, v) { return '<select data-c="ed" data-k="' + k + '">' + list.map(function (o) { return '<option value="' + o[0] + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; }
    var h = '<div class="hdr"><b>' + (ED.isNew ? 'Crear club' : 'Editar club') + '</b><span class="sp"></span>' + btn('Guardar', 'edSave', {}, 'big') + btn('Cancelar', 'edCancel', {}) + '</div><div class="pane">' + note() +
      '<div class="cols2"><div class="card2"><div class="prev">' + img(c, 96).replace('class="cr"', 'class="cr" id="edPrev"') + '</div>' +
      '<label>Nombre del club</label><input type="text" data-c="ed" data-k="name" value="' + esc(c.name) + '" maxlength="30">' +
      '<label>Siglas (3 letras)</label><input type="text" data-c="ed" data-k="short" value="' + esc(c.short) + '" maxlength="3">' +
      '<label>Color principal</label>' + palette('c1', c.c1) + '<label>Color secundario</label>' + palette('c2', c.c2) +
      '<label>Forma del escudo</label>' + seg('shape', SHAPES, c.shape, 'edset') + '<label>Emblema</label>' + seg('icon', ICONS, c.icon, 'edset') +
      (ED.isNew ? '<label>Nivel inicial (regenera los jugadores)</label>' + seg('level', [[35, 'Modesto'], [50, 'Medio'], [65, 'Fuerte']], c.level, 'edset') : '') + '</div>' +
      '<div class="card2"><h3>Jugadores (puedes cambiar los nombres)</h3>' + c.squad.slice().sort(function (a, b) { return POSR.indexOf(a.pos) - POSR.indexOf(b.pos); }).map(function (p) { return '<div class="pl"><b>' + p.pos + '</b><input type="text" data-c="edp" data-id="' + p.id + '" value="' + esc(p.name) + '" maxlength="28"><small>' + ovrR(p) + '</small></div>'; }).join('') + btn('🎲 Regenerar jugadores', 'edRegen', {}) + '</div></div></div>';
    show(h, keep);
  }
  C.ed = function (v, d) {
    var c = ED.club;
    if (d.k === 'c1' || d.k === 'c2') c[d.k] = parseInt(String(v).replace('#', ''), 16) || 0;
    else if (d.k === 'level') { var lv = +v; if (c.level !== lv) { c.level = lv; c.budget = lv * 8000; c.squad = M.genSquad({ nextId: Date.now() % 1000000, pre: 'q' }, lv, 'es'); S_editor(true); return; } }
    else if (d.k === 'short') c.short = String(v).toUpperCase().slice(0, 3);
    else c[d.k] = d.k === 'name' ? v.slice(0, 30) : v;
    var im = $('edPrev'); if (im && d.k !== 'name') im.src = M.crest(c, 192);
  };
  C.edp = function (v, d) { var p = ED.club.squad.filter(function (r) { return r.id === d.id; })[0]; if (p) p.name = v.slice(0, 28) || 'Jugador'; };
  H.edset = function (d) {
    var c = ED.club;
    if (d.k === 'level') { var lv = +d.v; if (c.level !== lv) { c.level = lv; c.budget = lv * 8000; c.squad = M.genSquad({ nextId: Date.now() % 1000000, pre: 'q' }, lv, 'es'); c.lineup = []; } } else c[d.k] = d.v;
    S_editor(true);
  };
  H.edRegen = function () { var c = ED.club; c.squad = M.genSquad({ nextId: Date.now() % 1000000, pre: 'q' }, c.level, 'es'); c.lineup = []; S_editor(true); };
  H.edSave = function () {
    var c = ED.club; if (!String(c.name).trim()) { msg = 'Pon un nombre al club'; S_editor(true); return; }
    if (!ED.world) { var l = M.customs(), i = l.findIndex(function (x) { return x.id === c.id; }); if (i >= 0) l[i] = c; else l.push(c); M.saveCustoms(l); Q = null; }
    var cb = ED.onSaved; if (cb) cb(c); ED.back();
  };
  H.edCancel = function () { ED.back(); };

  function back() {
    if (ED) { ED.back(); return; }
    if (cur === 'opts') { S_pick(); return; }
    if (cur === 'player') { S_hub(); return; }
    if (cur === 'hubmenu' && G) { S_hub(); return; }
    if (cur === 'hub' && G) { H.hubMenu(); return; }
    S_menu();
  }

  // ---------- eventos ----------
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('click', function (e) { var el = e.target; while (el && el !== document && !(el.dataset && el.dataset.a)) el = el.parentNode; if (!el || !el.dataset) return; var f = H[el.dataset.a]; if (f) f(el.dataset, el); });
    var onIn = function (e) { var el = e.target; if (el && el.dataset && el.dataset.c && C[el.dataset.c]) C[el.dataset.c](el.value, el.dataset, el); };
    document.addEventListener('input', onIn); document.addEventListener('change', function (e) { onIn(e); save(); if (ED && ED.world) { /* nombre/escudo del club en carrera */ } });
  }
  S_menu();
  return { back: back, H: H, C: C, state: function () { return { G: G, F: F, ED: ED }; }, setG: function (g) { G = g; } };
})();
if (typeof module !== 'undefined') module.exports = UI;
