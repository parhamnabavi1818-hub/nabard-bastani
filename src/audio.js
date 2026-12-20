/* کارزار — صدا: همه با Web Audio ساخته می‌شوند (بدون فایل)
 * موسیقی: سنتور (Karplus-Strong) در دستگاه چهارگاه + ریتم تنبک ۶/۸ ؛ نقاره در آغاز و پایان نبرد
 */
(function (root) {
  'use strict';
  var ac = null, master, sfx, mus, noiseBuf, verb, comp;
  var muted = false, musicOn = true;
  try { muted = localStorage.getItem('kz_mute') === '1'; musicOn = localStorage.getItem('kz_music') !== '0'; } catch (e) {}
  var MUSV = 0.3;
  function ensure() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return true; }
    var C = root.AudioContext || root.webkitAudioContext; if (!C) return false;
    ac = new C();
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.85; master.connect(ac.destination);
    comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(master);
    sfx = ac.createGain(); sfx.gain.value = 0.8; sfx.connect(comp);
    mus = ac.createGain(); mus.gain.value = musicOn ? MUSV : 0; mus.connect(comp);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    verb = ac.createConvolver(); var L = ac.sampleRate * 2, ir = ac.createBuffer(2, L, ac.sampleRate);
    for (var c = 0; c < 2; c++) { var ch = ir.getChannelData(c); for (i = 0; i < L; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3); }
    verb.buffer = ir; var vg = ac.createGain(); vg.gain.value = 0.2; verb.connect(vg); vg.connect(comp);
    return true;
  }
  function now() { return ac.currentTime; }
  function env(g, t, a, p, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function noise(t, dur, f, q, type, peak, bus, rev) {
    var s = ac.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = 0.8 + Math.random() * 0.4;
    var fl = ac.createBiquadFilter(); fl.type = type || 'bandpass'; fl.frequency.value = f; fl.Q.value = q || 1;
    var g = ac.createGain(); env(g, t, 0.004, peak, dur);
    s.connect(fl); fl.connect(g); g.connect(bus || sfx); if (rev) g.connect(verb); s.start(t, Math.random()); s.stop(t + dur + 0.05);
    return fl;
  }
  function tone(t, f0, f1, dur, type, peak, bus, rev) {
    var o = ac.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    var g = ac.createGain(); env(g, t, 0.005, peak, dur);
    o.connect(g); g.connect(bus || sfx); if (rev) g.connect(verb); o.start(t); o.stop(t + dur + 0.05);
  }
  // محدودیت: هر صدا حداکثر چند بار در ثانیه (در شلوغی نبرد گوش خسته نشود)
  var last = {};
  function gate(n, gap) { var t = now(); if (last[n] && t - last[n] < gap) return false; last[n] = t; return true; }

  var SFX = {
    ui: function () { var t = now(); tone(t, 700, 1050, 0.06, 'sine', 0.12); },
    pick: function () { var t = now(); tone(t, 520, 780, 0.07, 'triangle', 0.12); },
    deny: function () { var t = now(); tone(t, 220, 160, 0.14, 'square', 0.06); },
    deploy: function () { var t = now(); tone(t, 160, 70, 0.18, 'sine', 0.5); noise(t, 0.2, 500, 0.8, 'lowpass', 0.35); tone(t + 0.02, 880, 1320, 0.12, 'triangle', 0.06, null, true); },
    sword: function () { if (!gate('sword', 0.07)) return; var t = now(); noise(t, 0.05, 4200, 4, 'bandpass', 0.25); tone(t, 2400 + Math.random() * 600, 1800, 0.12, 'square', 0.035, null, true); },
    blunt: function () { if (!gate('blunt', 0.08)) return; var t = now(); tone(t, 150, 60, 0.16, 'sine', 0.55); noise(t, 0.08, 900, 1, 'lowpass', 0.4); },
    bow: function () { if (!gate('bow', 0.06)) return; var t = now(); tone(t, 320, 180, 0.08, 'triangle', 0.12); var f = noise(t, 0.18, 1500, 2, 'bandpass', 0.12); f.frequency.exponentialRampToValueAtTime(3500, t + 0.16); },
    thunk: function () { if (!gate('thunk', 0.06)) return; var t = now(); noise(t, 0.05, 1200, 2, 'bandpass', 0.25); tone(t, 260, 120, 0.06, 'triangle', 0.12); },
    fire: function () { if (!gate('fire', 0.1)) return; var t = now(); var f = noise(t, 0.35, 700, 0.7, 'lowpass', 0.35); f.frequency.exponentialRampToValueAtTime(2200, t + 0.3); },
    boom: function () { var t = now(); tone(t, 110, 35, 0.6, 'sine', 0.9); noise(t, 0.8, 600, 0.6, 'lowpass', 0.7, null, true); noise(t, 0.25, 2500, 0.8, 'bandpass', 0.3); },
    volley: function () { var t = now(); for (var i = 0; i < 7; i++) noise(t + i * 0.025, 0.08, 1800 + Math.random() * 1500, 3, 'bandpass', 0.12); },
    stone: function () { if (!gate('stone', 0.15)) return; var t = now(); tone(t, 90, 40, 0.35, 'sine', 0.7); noise(t, 0.3, 400, 0.8, 'lowpass', 0.5); },
    heal: function () { if (!gate('heal', 0.25)) return; var t = now(); [1047, 1319, 1568].forEach(function (f, i) { tone(t + i * 0.06, f, f, 0.3, 'sine', 0.05, null, true); }); },
    die: function () { if (!gate('die', 0.09)) return; var t = now(); noise(t, 0.22, 500, 0.8, 'lowpass', 0.25); tone(t, 300, 110, 0.18, 'triangle', 0.08); },
    roar: function () { var t = now(); var f = noise(t, 0.7, 300, 1.2, 'bandpass', 0.5, null, true); f.frequency.exponentialRampToValueAtTime(900, t + 0.5); tone(t, 90, 70, 0.6, 'sawtooth', 0.12); },
    trumpet: function () { var t = now(); tone(t, 233, 233, 0.5, 'sawtooth', 0.08, null, true); tone(t + 0.02, 349, 349, 0.45, 'sawtooth', 0.05, null, true); },
    collapse: function () {
      var t = now(); tone(t, 80, 30, 1.2, 'sine', 0.9); noise(t, 1.6, 350, 0.5, 'lowpass', 0.8, null, true);
      for (var i = 0; i < 12; i++) noise(t + 0.1 + Math.random() * 0.9, 0.08, 800 + Math.random() * 1500, 2, 'bandpass', 0.2);
    },
    wake: function () { var t = now(); tone(t, 196, 196, 0.5, 'sawtooth', 0.07, null, true); tone(t + 0.18, 262, 262, 0.6, 'sawtooth', 0.07, null, true); },
    tick: function () { var t = now(); tone(t, 1200, 1200, 0.05, 'square', 0.05); },
    full: function () { var t = now(); tone(t, 1568, 1568, 0.12, 'triangle', 0.05); },
    charge: function () { var t = now(); noise(t, 0.4, 900, 1.5, 'bandpass', 0.3); tone(t, 330, 660, 0.3, 'sawtooth', 0.06); },
    gong: function () { var t = now(); [110, 165, 247, 331].forEach(function (f, i) { tone(t, f, f * 0.99, 2.4 - i * 0.4, 'sine', 0.22 / (i + 1), null, true); }); },
    // نقاره: کرنا + دهل
    naqare: function (win) {
      var t = now(), seq = win === false ? [[196, 0.4], [185, 0.4], [165, 0.9]] : [[262, 0.22], [262, 0.22], [330, 0.22], [392, 0.6], [330, 0.22], [392, 0.9]];
      var tt = t;
      seq.forEach(function (n) {
        [1, 1.005].forEach(function (d) {
          var o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = n[0] * d;
          var fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 1800;
          var g = ac.createGain(); g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.09, tt + 0.03); g.gain.setValueAtTime(0.09, tt + n[1] * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, tt + n[1]);
          o.connect(fl); fl.connect(g); g.connect(sfx); g.connect(verb); o.start(tt); o.stop(tt + n[1] + 0.05);
        });
        tone(tt, 90, 50, 0.25, 'sine', 0.5); noise(tt, 0.12, 300, 1, 'lowpass', 0.3);
        tt += n[1];
      });
    }
  };

  // ---------- سنتور + تنبک ----------
  var ks = {};
  function ksBuf(freq) {
    var key = Math.round(freq * 10); if (ks[key]) return ks[key];
    var sr = ac.sampleRate, N = Math.round(sr / freq), len = Math.floor(sr * 2.0);
    var buf = ac.createBuffer(1, len, sr), out = buf.getChannelData(0), ring = new Float32Array(N), idx = 0, prev = 0;
    for (var i = 0; i < N; i++) ring[i] = Math.random() * 2 - 1;
    for (i = 0; i < len; i++) { var cur = ring[idx], nx = ring[(idx + 1) % N]; ring[idx] = 0.4982 * (cur + nx); out[i] = cur * 0.6 + prev * 0.4; prev = cur; idx = (idx + 1) % N; }
    return (ks[key] = buf);
  }
  function pluck(t, f, v) {
    [1, 1.004].forEach(function (d, k) {
      var s = ac.createBufferSource(); s.buffer = ksBuf(f * d);
      var g = ac.createGain(); g.gain.value = v * (k ? 0.7 : 1);
      s.connect(g); g.connect(mus); g.connect(verb); s.start(t);
    });
  }
  function tom(t, v) { tone(t, 95, 55, 0.28, 'sine', 0.55 * v, mus); noise(t, 0.06, 220, 1, 'lowpass', 0.25 * v, mus); }
  function bak(t, v) { noise(t, 0.05, 1900, 2.5, 'bandpass', 0.32 * v, mus); tone(t, 620, 400, 0.04, 'triangle', 0.06 * v, mus); }
  function riz(t, v) { for (var i = 0; i < 3; i++) noise(t + i * 0.035, 0.03, 2600, 3, 'bandpass', 0.12 * v, mus); }
  // چهارگاه روی «دو»: دو، رِکُرن، می، فا، سل، لاکُرن، سی، دو
  var C4 = 261.63;
  function cents(c) { return C4 * Math.pow(2, c / 1200); }
  var CH = { '-3': cents(-500), '-2': cents(-350), '-1': cents(-100), 0: cents(0), 1: cents(150), 2: cents(400), 3: cents(500), 4: cents(700), 5: cents(850), 6: cents(1100), 7: cents(1200), 8: cents(1350), 9: cents(1600) };
  var TUNE = [
    [4, 1], [5, 0.5], [4, 0.5], [3, 1], [2, 0.5], [3, 0.5], [4, 1.5], [2, 0.5], [1, 0.5], [0, 1.5],
    [2, 0.5], [3, 0.5], [4, 0.5], [5, 1], [6, 0.5], [7, 1.5], [6, 0.5], [5, 0.5], [4, 1.5],
    [7, 0.5], [8, 0.5], [7, 0.5], [6, 1], [5, 0.5], [4, 1], [3, 0.5], [2, 0.5], [3, 0.5], [4, 1.5],
    [3, 0.5], [2, 0.5], [1, 0.5], [2, 1], [1, 0.5], [0, 1], [-1, 0.5], [0, 2]
  ];
  // تنبک ۶/۸: تم — بک بک | تم بک —
  var RH = [[0, 'tom'], [1, 'riz'], [2, 'bak'], [3, 'tom'], [4, 'bak'], [5, 'bak']];
  var timer = null, mT = 0, mI = 0, bT = 0, bI = 0, intense = 0, mode = 'battle';
  function start(m) {
    mode = m || 'battle';
    if (!ensure()) return; if (timer) return;
    mT = bT = now() + 0.25; mI = bI = 0;
    timer = setInterval(function () {
      if (!ac) return;
      var beat = intense ? 0.29 : 0.34, ahead = now() + 0.5;
      while (mT < ahead) {
        var n = TUNE[mI % TUNE.length], f = CH[n[0]];
        pluck(mT, f, mode === 'menu' ? 0.3 : 0.26);
        if (n[1] >= 1.5) for (var r = 1; r < 5; r++) pluck(mT + r * beat * 0.33, f, 0.16 - r * 0.02);
        if (mI % 10 === 0) pluck(mT, CH['-3'], 0.22);
        mT += n[1] * beat; mI++;
      }
      while (bT < ahead) {
        var hit = RH[bI % 6], v = mode === 'menu' ? 0.45 : (intense ? 1 : 0.8);
        if (hit[1] === 'tom') tom(bT, v); else if (hit[1] === 'bak') bak(bT, v); else if (intense || bI % 12 === 1) riz(bT, v);
        bT += beat * 0.5; bI++;
      }
    }, 110);
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }

  // اپ اندروید وقتی پشت صحنه می‌رود صدا را می‌خواباند (MainActivity.onPause)
  root.KZ_PAUSE = function (p) { if (!ac) return; try { if (p) ac.suspend(); else ac.resume(); } catch (e) { } };
  if (root.document) root.document.addEventListener("visibilitychange", function () { root.KZ_PAUSE(root.document.hidden); });
  root.SND = {
    ensure: ensure,
    play: function (n, a) { if (!ac || muted) return; var f = SFX[n]; if (f) try { f(a); } catch (e) {} },
    music: function (m) { stop(); if (musicOn) start(m); },
    stopMusic: stop,
    intense: function (v) { intense = v ? 1 : 0; },
    setMuted: function (m) { muted = m; try { localStorage.setItem('kz_mute', m ? '1' : '0'); } catch (e) {} if (master) master.gain.setTargetAtTime(m ? 0 : 0.85, now(), 0.05); },
    isMuted: function () { return muted; },
    setMusic: function (on) { musicOn = on; try { localStorage.setItem('kz_music', on ? '1' : '0'); } catch (e) {} if (mus) mus.gain.setTargetAtTime(on ? MUSV : 0, now(), 0.1); if (on && !timer) start(mode); },
    isMusic: function () { return musicOn; },
    // صدای ویژه‌ی هر کارت (ساخته‌شده در استودیو): sfx/<کارت>-dep.ogg و -atk.ogg
    card: function (key, kind) {
      if (!ac || muted) return false; var n = key + '-' + kind, b = CARD[n];
      if (b === undefined) { loadCard(n); return false; } if (!b) return false;
      var t = now(), lim = kind === 'atk' ? 0.09 : 0.05; if (cardLast[n] && t - cardLast[n] < lim) return true; cardLast[n] = t;
      var s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = kind === 'atk' ? 0.94 + Math.random() * 0.12 : 1;
      var g = ac.createGain(); g.gain.value = kind === 'atk' ? 0.55 : 0.9; s.connect(g); g.connect(sfx); s.start(t); return true;
    },
    preloadCards: function (keys) { if (!ensure()) return; keys.forEach(function (k) { loadCard(k + '-dep'); loadCard(k + '-atk'); }); }
  };
  var CARD = {}, cardLast = {};
  function loadCard(n) {
    if (CARD[n] !== undefined || !ac) return; CARD[n] = null;
    var get = function (ext) { return fetch('sfx/' + n + '.' + ext).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (ab) { return ac.decodeAudioData(ab); }); };
    // OGG کوچک‌تر است؛ اگر دستگاه نتوانست بازش کند، MP3
    get('ogg').catch(function () { return get('mp3'); }).then(function (b) { CARD[n] = b; }).catch(function () { CARD[n] = false; });
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
