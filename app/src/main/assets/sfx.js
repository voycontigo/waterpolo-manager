// Sonido sintetizado (Web Audio): ambiente de cada escenario, público que reacciona, silbato, bocina y balón.
// No usa archivos de audio: todo se genera al vuelo, así la APK no crece.
var SFX = (function () {
  'use strict';
  var A = null, master, dry, wet, conv, amb = {}, kind = 'indoor', muted = false, ready = false, lastT = {};
  try { muted = localStorage.getItem('wm3d_mute') === '1'; } catch (e) {}
  function now() { return A ? A.currentTime : 0; }
  function noiseBuf(sec, color) {
    var n = Math.floor(A.sampleRate * sec), b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0), l = 0, b0 = 0, b1 = 0, b2 = 0;
    for (var i = 0; i < n; i++) {
      var w = Math.random() * 2 - 1;
      if (color === 'pink') { b0 = 0.997 * b0 + w * 0.029591; b1 = 0.985 * b1 + w * 0.032534; b2 = 0.95 * b2 + w * 0.048056; d[i] = (b0 + b1 + b2 + w * 0.05) * 1.6; }
      else if (color === 'brown') { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; }
      else d[i] = w;
    }
    return b;
  }
  function impulse(sec, decay) {
    var n = Math.floor(A.sampleRate * sec), b = A.createBuffer(2, n, A.sampleRate);
    for (var c = 0; c < 2; c++) { var d = b.getChannelData(c); for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
    return b;
  }
  var NB = {};
  function nb(k) { if (!NB[k]) NB[k] = noiseBuf(k === 'white' ? 2 : 4, k); return NB[k]; }
  function init() {
    if (A) return true;
    try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; }
    master = A.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(A.destination);
    dry = A.createGain(); dry.connect(master);
    conv = A.createConvolver(); conv.buffer = impulse(2.4, 2.6); wet = A.createGain(); wet.gain.value = 0.35; conv.connect(wet); wet.connect(master);
    // ambiente: público (ruido rosa filtrado), agua de los nadadores, olas, viento y grillos
    amb.crowd = loop(nb('pink'), 'bandpass', 700, 0.6, 0.0);
    amb.crowdHi = loop(nb('pink'), 'bandpass', 1700, 1.2, 0.0);
    amb.water = loop(nb('white'), 'bandpass', 1400, 0.8, 0.0);
    amb.waves = loop(nb('brown'), 'lowpass', 520, 0.7, 0.0);
    amb.wind = loop(nb('brown'), 'lowpass', 260, 0.7, 0.0);
    ready = true; setScene(kind); return true;
  }
  function loop(buf, ftype, freq, q, vol) {
    var s = A.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = 0.9 + Math.random() * 0.2;
    var f = A.createBiquadFilter(); f.type = ftype; f.frequency.value = freq; f.Q.value = q;
    var g = A.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(dry); g.connect(conv); s.start();
    return { g: g, f: f, base: vol };
  }
  function out(node, rev) { node.connect(dry); if (rev) node.connect(conv); }
  function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function throttle(k, gap) { var t = Date.now(); if (lastT[k] && t - lastT[k] < gap) return true; lastT[k] = t; return false; }
  // ---------- ambiente por escenario
  var SC = { indoor: { crowd: 0.11, rev: 0.42, waves: 0, wind: 0, crickets: false }, outdoor: { crowd: 0.085, rev: 0.08, waves: 0, wind: 0.05, crickets: false },
    beach: { crowd: 0.07, rev: 0.04, waves: 0.16, wind: 0.07, crickets: false }, night: { crowd: 0.09, rev: 0.12, waves: 0, wind: 0.03, crickets: true } };
  function setScene(k) {
    kind = SC[k] ? k : 'indoor'; if (!ready) return; var c = SC[kind], t = now();
    wet.gain.setTargetAtTime(c.rev, t, 0.3); amb.waves.base = c.waves; amb.wind.base = c.wind; amb.crowd.base = c.crowd; amb.crowdHi.base = c.crowd * 0.35;
    amb.waves.g.gain.setTargetAtTime(c.waves, t, 0.5); amb.wind.g.gain.setTargetAtTime(c.wind, t, 0.5);
  }
  // llamado en cada fotograma: excitación del público (0..3), movimiento en el agua (0..1), partido activo
  var lastUpd = 0, cricketT = 0, waveT = 0;
  function update(excite, swim, active) {
    if (!ready) return; var t = now(); if (t - lastUpd < 0.05) return; lastUpd = t;
    var on = active ? 1 : 0.35, ex = Math.min(3, Math.max(0, excite));
    amb.crowd.g.gain.setTargetAtTime(amb.crowd.base * on * (1 + ex * 1.6), t, 0.25);
    amb.crowdHi.g.gain.setTargetAtTime(amb.crowdHi.base * on * (1 + ex * 3.2), t, 0.25);
    amb.crowd.f.frequency.setTargetAtTime(650 + ex * 260, t, 0.3);
    amb.water.g.gain.setTargetAtTime(active ? 0.012 + Math.min(1, swim) * 0.05 : 0, t, 0.2);
    if (amb.waves.base > 0) { waveT += 0.05; amb.waves.g.gain.setTargetAtTime(amb.waves.base * (0.45 + 0.55 * Math.pow(Math.max(0, Math.sin(waveT * 0.85)), 2)), t, 0.4); }
    if (SC[kind].crickets && active) { cricketT -= 0.05; if (cricketT <= 0) { cricketT = 0.4 + Math.random() * 1.6; cricket(); } }
  }
  function cricket() {
    var t = now(), f = 4300 + Math.random() * 500;
    for (var i = 0; i < 3; i++) { var o = A.createOscillator(), g = A.createGain(); o.frequency.value = f; o.connect(g); env(g, t + i * 0.06, 0.005, 0.006, 0.04); out(g, false); o.start(t + i * 0.06); o.stop(t + i * 0.06 + 0.06); }
  }
  // ---------- efectos
  function whistle(long) {
    if (!ready || throttle('wh', 300)) return; var t = now(), d = long ? 0.85 : 0.32;
    [2850, 3120].forEach(function (f) {
      var o = A.createOscillator(), lfo = A.createOscillator(), lg = A.createGain(), g = A.createGain(); o.type = 'sine'; o.frequency.value = f; lfo.frequency.value = 32; lg.gain.value = 90;
      lfo.connect(lg); lg.connect(o.frequency); o.connect(g); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.02); g.gain.setValueAtTime(0.07, t + d - 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      out(g, true); o.start(t); lfo.start(t); o.stop(t + d + 0.02); lfo.stop(t + d + 0.02);
    });
  }
  function horn(long) {
    if (!ready || throttle('hn', 500)) return; var t = now(), d = long ? 1.5 : 0.7, lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; var g = A.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.03); g.gain.setValueAtTime(0.12, t + d - 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    [196, 247, 294].forEach(function (f) { var o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(t); o.stop(t + d + 0.05); });
    lp.connect(g); out(g, true);
  }
  function noiseHit(freq, q, vol, dur, rev, type) {
    var t = now(), s = A.createBufferSource(); s.buffer = nb('white'); var f = A.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q; var g = A.createGain();
    s.connect(f); f.connect(g); env(g, t, 0.005, vol, dur); out(g, rev); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  function splash(v) { if (!ready || throttle('sp', 60)) return; v = v || 0.5; noiseHit(1100 + Math.random() * 900, 0.9, 0.05 + v * 0.12, 0.12 + v * 0.25, false); }
  function shot() { if (!ready) return; noiseHit(2400, 0.7, 0.06, 0.12, false); }
  function net() { if (!ready) return; noiseHit(900, 0.6, 0.16, 0.35, true); noiseHit(3000, 1.5, 0.05, 0.25, false); }
  function save() { if (!ready) return; var t = now(), o = A.createOscillator(), g = A.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.15); o.connect(g); env(g, t, 0.004, 0.28, 0.18); out(g, true); o.start(t); o.stop(t + 0.25); splash(0.7); }
  function post() {
    if (!ready) return; var t = now();
    [620, 1490, 2930, 4100].forEach(function (f, i) { var o = A.createOscillator(), g = A.createGain(); o.type = 'sine'; o.frequency.value = f * (0.99 + Math.random() * 0.02); o.connect(g); env(g, t, 0.002, 0.09 / (i + 1), 0.9 - i * 0.15); out(g, true); o.start(t); o.stop(t + 1); });
  }
  // reacciones del público: rugido de gol, "uuuh" y pitos
  function roar(big) {
    if (!ready) return; var t = now(), d = big ? 3.4 : 2.0;
    [[600, 0.7], [1300, 1.0], [2600, 1.4]].forEach(function (b, i) {
      var s = A.createBufferSource(); s.buffer = nb('pink'); var f = A.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(b[0] * 0.8, t); f.frequency.linearRampToValueAtTime(b[0] * 1.15, t + 0.6); f.Q.value = b[1];
      var g = A.createGain(), pk = (big ? 0.5 : 0.25) / (i + 1); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + 0.25); g.gain.setTargetAtTime(pk * 0.6, t + 0.8, 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(f); f.connect(g); out(g, true); s.start(t, Math.random() * 2); s.stop(t + d + 0.1);
    });
    if (big) for (var i = 0; i < 6; i++) crowdWhistle(t + 0.3 + Math.random() * 1.5, true);
  }
  function ooh() {
    if (!ready || throttle('oh', 900)) return; var t = now(), s = A.createBufferSource(); s.buffer = nb('pink');
    var f1 = A.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 4; f1.frequency.setValueAtTime(420, t); f1.frequency.linearRampToValueAtTime(330, t + 1.1);
    var g = A.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
    s.connect(f1); f1.connect(g); out(g, true); s.start(t, Math.random() * 2); s.stop(t + 1.4);
  }
  function crowdWhistle(t0, happy) {
    var t = t0 || now(), o = A.createOscillator(), g = A.createGain(), f = 1800 + Math.random() * 1400; o.type = 'sine';
    o.frequency.setValueAtTime(f, t); if (happy) o.frequency.linearRampToValueAtTime(f * 1.25, t + 0.18); else o.frequency.linearRampToValueAtTime(f * 0.7, t + 0.4);
    o.connect(g); env(g, t, 0.02, 0.025, happy ? 0.25 : 0.45); out(g, true); o.start(t); o.stop(t + 0.6);
  }
  function boo() { if (!ready || throttle('bo', 1500)) return; var t = now(); for (var i = 0; i < 7; i++) crowdWhistle(t + Math.random() * 0.8, false); }
  // grito de equipo ("¡eh!" de 7 voces): ruido con formantes de vocal y un poco de tono
  function shout(power) {
    if (!ready) return; var t = now(), d = 0.22 + power * 0.35;
    [[700, 6], [1250, 7], [2500, 8]].forEach(function (fm, i) {
      var s = A.createBufferSource(); s.buffer = nb('pink'); var f = A.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fm[0]; f.Q.value = fm[1];
      var g = A.createGain(); env(g, t, 0.02, (0.35 + power * 0.45) / (i + 1), d); s.connect(f); f.connect(g); out(g, true); s.start(t, Math.random() * 2); s.stop(t + d + 0.1);
    });
    for (var v = 0; v < 5; v++) { var o = A.createOscillator(), og = A.createGain(), lp = A.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(150 + Math.random() * 70, t); o.frequency.linearRampToValueAtTime(130 + Math.random() * 40, t + d);
      lp.type = 'bandpass'; lp.frequency.value = 750; lp.Q.value = 2; o.connect(lp); lp.connect(og); env(og, t + Math.random() * 0.03, 0.02, 0.03 + power * 0.03, d); out(og, true); o.start(t); o.stop(t + d + 0.1); }
  }
  function tick() { if (!ready) return; var t = now(), o = A.createOscillator(), g = A.createGain(); o.frequency.value = 1100; o.connect(g); env(g, t, 0.003, 0.05, 0.08); out(g, false); o.start(t); o.stop(t + 0.1); }
  function setMuted(m) { muted = !!m; try { localStorage.setItem('wm3d_mute', muted ? '1' : '0'); } catch (e) {} if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, now(), 0.05); }
  function unlock() { init(); if (A && A.state === 'suspended' && A.resume) A.resume(); }
  if (typeof document !== 'undefined' && document.addEventListener) ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) { document.addEventListener(ev, unlock, { passive: true }); });
  return { init: init, unlock: unlock, setScene: setScene, update: update, whistle: whistle, horn: horn, splash: splash, shot: shot, net: net, save: save, post: post, roar: roar, ooh: ooh, shout: shout, boo: boo, tick: tick,
    setMuted: setMuted, isMuted: function () { return muted; }, pause: function () { if (A && A.suspend) A.suspend(); }, resume: function () { if (A && A.resume) A.resume(); } };
})();
if (typeof module !== 'undefined') module.exports = SFX;
