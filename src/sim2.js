/* کارزار — موتور قطعیِ نبرد، نسخه‌ی ۲
 * نسبت به نسخه‌ی ۱: سطح کارت‌ها، ۲۶ کارت، وضعیت‌ها (یخ‌زدگی، کندی، خشم)، پس‌زدن، سپر، پرش از حوض،
 * آسیب پس از مرگ، بنای سربازساز، جادوی خطی (تیر آرش)، گردباد، و هوش حریف نسل دوم.
 * قطعی: فقط + − × ÷ sqrt floor round؛ توان سطح با ضرب پیاپی ساخته می‌شود.
 */
(function (root) {
  'use strict';
  var VERSION = 7, TPS = 20;
  var AW = 18, AH = 32, P0 = 15, P1 = 17;
  var BR = [3.5, 14.5], BRW = 1.3;
  var MATCH = 180 * TPS, DOUBLE_AT = 120 * TPS, OT = 60 * TPS;
  var FU = 56, FMAX = 10, MAXIN = 400, MAXLV = 11;
  var LVM = [1, 1]; for (var li = 2; li <= 16; li++) LVM[li] = LVM[li - 1] * 1.1;

  function rng(a) {
    var f = function () { var x = f.s = (f.s + 0x6D2B79F5) | 0; var t = Math.imul(x ^ x >>> 15, 1 | x); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    f.s = a | 0; return f;
  }
  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  // ---------- کارت‌ها (مقادیر سطح ۱) ----------
  // rar: ۰ معمولی ۱ کمیاب ۲ حماسی ۳ افسانه‌ای
  var CARDS = {
    ayyar: { fa: 'عیاران', cost: 2, kind: 'unit', count: 4, hp: 95, dmg: 58, hit: 1.0, range: 0.6, speed: 2.4, r: 0.33, tgt: 'ground', rar: 0, desc: 'چهار جوانمرد چابک با دشنه؛ پهلوان‌های سنگین را از پا درمی‌آورند.' },
    divcheh: { fa: 'دیوچه‌های نیزه‌انداز', cost: 2, kind: 'unit', count: 3, hp: 80, dmg: 42, hit: 1.2, range: 4.5, speed: 1.8, r: 0.32, tgt: 'any', proj: 'spear', rar: 0, desc: 'سه دیوچه که از دور نیزه پرتاب می‌کنند؛ به پرنده‌ها هم می‌زنند.' },
    kamandar: { fa: 'کمانداران پارس', cost: 3, kind: 'unit', count: 3, hp: 165, dmg: 48, hit: 1.1, range: 5.5, speed: 1.15, r: 0.38, tgt: 'any', proj: 'arrow', rar: 0, desc: 'سه کماندار برای زمینی و هوایی.' },
    kaveh: { fa: 'کاوه‌ی آهنگر', cost: 3, kind: 'unit', count: 1, hp: 830, dmg: 120, hit: 1.4, range: 0.9, speed: 1.25, r: 0.5, tgt: 'ground', splash: 1.3, rar: 0, desc: 'پتکش چند دشمن نزدیک به هم را با هم می‌کوبد.' },
    zanbur: { fa: 'زنبوران', cost: 3, kind: 'unit', count: 4, fly: 1, hp: 96, dmg: 46, hit: 0.9, range: 0.6, speed: 2.4, r: 0.3, tgt: 'any', rar: 0, desc: 'چهار زنبور پرنده و تند؛ از روی حوض می‌گذرند.' },
    pahlavan: { fa: 'پهلوان زورخانه', cost: 3, kind: 'unit', count: 1, hp: 650, shield: 320, dmg: 105, hit: 1.2, range: 0.9, speed: 1.3, r: 0.5, tgt: 'ground', kb: 1.1, rar: 1, desc: 'با سپر چوبی و میل زورخانه؛ هر ضربه دشمن را عقب می‌راند.' },
    arash: { fa: 'آرش کمانگیر', cost: 4, kind: 'unit', count: 1, hp: 370, dmg: 170, hit: 1.5, range: 7.0, speed: 1.1, r: 0.42, tgt: 'any', proj: 'bigarrow', rar: 1, desc: 'بُرد تیرش از همه بیشتر است.' },
    gordafarid: { fa: 'گردآفرید', cost: 4, kind: 'unit', count: 1, hp: 980, dmg: 150, hit: 1.0, range: 0.9, speed: 1.5, r: 0.48, tgt: 'ground', charge: 1, rar: 1, desc: 'پس از سه خانه تاختن «یورش» می‌برد: سرعت و ضربه‌ی اول دو برابر.' },
    gav: { fa: 'گاو جنگی', cost: 4, kind: 'unit', count: 1, hp: 1450, dmg: 215, hit: 1.5, range: 0.9, speed: 2.2, r: 0.62, tgt: 'building', jump: 1, mass: 6, rar: 1, desc: 'فقط به بنا می‌زند و از روی حوض می‌پرد.' },
    savar: { fa: 'سوار پارسی', cost: 4, kind: 'unit', count: 1, hp: 1050, dmg: 165, hit: 1.3, range: 1.0, speed: 2, r: 0.62, tgt: 'ground', charge: 1, mass: 5, rar: 1, desc: 'سواره‌ی تیزتک؛ با تاخت، ضربه‌ی دوبرابر می‌زند.' },
    azhdaha: { fa: 'اژدها', cost: 4, kind: 'unit', count: 1, fly: 1, hp: 790, dmg: 105, hit: 1.6, range: 3.0, speed: 1.4, r: 0.65, tgt: 'any', splash: 1.2, proj: 'fire', rar: 2, desc: 'پرنده‌ی آتش‌افکن؛ گروه‌ها را با هم می‌سوزاند.' },
    pari: { fa: 'پری یخ', cost: 4, kind: 'unit', count: 1, hp: 520, dmg: 75, hit: 1.2, range: 5.5, speed: 1.2, r: 0.42, tgt: 'any', proj: 'ice', slow: 2.0, rar: 2, desc: 'تیر یخش دشمن را دو ثانیه کند می‌کند.' },
    hakim: { fa: 'حکیم آتش', cost: 5, kind: 'unit', count: 1, hp: 600, dmg: 175, hit: 1.6, range: 5.5, speed: 1.05, r: 0.42, tgt: 'any', splash: 1.4, proj: 'fire', rar: 2, desc: 'گوی آتشش گروه دشمنان را با هم می‌سوزاند.' },
    simorgh: { fa: 'سیمرغ', cost: 5, kind: 'unit', count: 1, fly: 1, hp: 800, dmg: 82, hit: 1.5, range: 3.0, speed: 1.6, r: 0.7, tgt: 'any', splash: 1.4, proj: 'feather', heal: { r: 3.0, amt: 32 }, rar: 2, desc: 'با بال‌هایش ضربه می‌زند و یاران اطرافش را درمان می‌کند.' },
    div: { fa: 'دیو سپید', cost: 6, kind: 'unit', count: 1, hp: 3500, dmg: 200, hit: 1.6, range: 1.0, speed: 0.7, r: 0.95, tgt: 'building', mass: 14, deathDmg: { r: 2.2, dmg: 220 }, rar: 2, desc: 'فقط به بنا می‌زند؛ وقتی می‌افتد، زمین اطرافش را می‌لرزاند.' },
    rostam: { fa: 'رستم', cost: 6, kind: 'unit', count: 1, hp: 2050, dmg: 195, hit: 1.5, range: 1.1, speed: 0.85, r: 0.72, tgt: 'ground', splash: 1.3, kb: 0.6, mass: 9, rar: 3, desc: 'جهان‌پهلوان با گرز گاوسر؛ هر ضربه دشمنان دورش را درهم می‌کوبد.' },
    borj: { fa: 'برج دیده‌بانی', cost: 4, kind: 'building', hp: 1100, dmg: 82, hit: 0.9, range: 6.5, r: 0.9, tgt: 'any', proj: 'arrow', life: 35, rar: 1, desc: 'بنای پدافندی ۳۵ ثانیه‌ای؛ برج‌کوب‌ها را به سمت خودش می‌کشد.' },
    manjanigh: { fa: 'منجنیق', cost: 5, kind: 'building', hp: 900, dmg: 228, hit: 4.5, range: 11.0, minr: 3.0, r: 0.9, tgt: 'ground', splash: 1.6, proj: 'stone', life: 40, rar: 2, desc: 'سنگ‌انداز دوربرد.' },
    sarbaz: { fa: 'سربازخانه', cost: 5, kind: 'building', hp: 1200, r: 1.0, life: 40, spawn: { key: 'ayyar', n: 2, every: 4.2, first: 1 }, tgt: 'none', rar: 1, desc: 'هر چند ثانیه یک عیار به میدان می‌فرستد.' },
    tir: { fa: 'تیر آرش', cost: 2, kind: 'spell', line: 1, dmg: 200, width: 1.3, len: 13, lspeed: 14, kb: 1.2, rar: 1, desc: 'تیری که در یک خط بلند پیش می‌رود، به همه می‌خورد و عقبشان می‌راند.' },
    khashm: { fa: 'خشم', cost: 2, kind: 'spell', radius: 4.0, rage: 6.0, rar: 2, desc: 'یاران آن ناحیه شش ثانیه تندتر می‌دوند و تندتر می‌زنند.' },
    baran: { fa: 'باران تیر', cost: 3, kind: 'spell', radius: 3.8, dmg: 75, waves: 3, rar: 1, desc: 'سه موج تیر روی یک ناحیه‌ی بزرگ.' },
    nushdaru: { fa: 'نوشدارو', cost: 3, kind: 'spell', radius: 3.2, heal: 130, pulses: 5, rar: 2, desc: 'یاران آن ناحیه در ۲٫۵ ثانیه تا ۵۵۰ جان می‌گیرند.' },
    gerdbad: { fa: 'گردباد', cost: 3, kind: 'spell', radius: 4.5, pull: 2.2, dur: 2.0, dmg: 35, rar: 2, desc: 'دشمنان را دو ثانیه به سمت مرکز می‌کشد.' },
    atash: { fa: 'گوی آتش', cost: 4, kind: 'spell', radius: 2.5, dmg: 410, kb: 0.8, rar: 1, desc: 'از ارگ پرتاب می‌شود؛ همه‌ی دشمنان ناحیه را می‌سوزاند و عقب می‌راند.' },
    yakh: { fa: 'طلسم یخ', cost: 4, kind: 'spell', radius: 3.0, freeze: 3.0, dmg: 110, rar: 2, desc: 'همه‌ی دشمنان و برج‌های آن ناحیه سه ثانیه یخ می‌زنند.' }
  };
  var ORDER = ['ayyar', 'divcheh', 'kamandar', 'kaveh', 'zanbur', 'tir', 'pahlavan', 'arash', 'gordafarid', 'baran', 'atash', 'borj', 'gav', 'savar', 'sarbaz', 'khashm', 'azhdaha', 'pari', 'hakim', 'simorgh', 'nushdaru', 'gerdbad', 'yakh', 'manjanigh', 'div', 'rostam'];
  var START_DECK = ['ayyar', 'kamandar', 'kaveh', 'arash', 'gordafarid', 'tir', 'baran', 'atash'];
  var TW = {
    tower: { fa: 'برج', kind: 'tower', hp: 1500, r: 1.3, range: 7.0, dmg: 55, hit: 0.8, tgt: 'any', proj: 'bolt' },
    citadel: { fa: 'ارگ', kind: 'tower', hp: 2600, r: 1.9, range: 7.5, dmg: 70, hit: 1.0, tgt: 'any', proj: 'fireb' }
  };
  var PSPD = { arrow: 15, bigarrow: 18, feather: 12, fire: 9, stone: 7, bolt: 13, fireb: 11, spear: 13, ice: 12 };
  function prep(c) {
    c.hitT = Math.round((c.hit || 1) * TPS); c.spd = (c.speed || 0) / TPS;
    c.sight = Math.max(5.5, (c.range || 1) + 1); c.mass = c.mass || (c.r ? c.r * c.r * 4 : 1);
    c.wind = Math.max(2, Math.round(c.hitT * 0.4));
    c.dps = c.dmg ? c.dmg * (c.count || 1) / (c.hit || 1) * (c.splash ? 1.6 : 1) : 0;
  }
  var k; for (k in CARDS) { CARDS[k].key = k; prep(CARDS[k]); }
  for (k in TW) { TW[k].key = k; prep(TW[k]); }
  // ---------- قهرمان شخصی: روی بام ارگ می‌نشیند؛ وقتی ارگ بیدار شود پایین می‌پرد ----------
  // ab: توانایی ویژه (با دکمه، هزینه‌ی فرّ، زمان بازگشت)
  var HEROES = {
    yal: { fa: 'یلِ شمشیرزن', hp: 1320, dmg: 158, hit: 1.1, range: 0.9, speed: 1.35, r: 0.5, tgt: 'ground', mass: 6,
      ab: { fa: 'چرخش شمشیر', ic: '🌀', cost: 2, cd: 10, r: 2.5, x: 2.2, kb: 1.2, desc: 'می‌چرخد و همه‌ی دشمنان زمینی دورش را با ضربه‌ای دوبرابر می‌زند و عقب می‌راند.' },
      desc: 'جنگجوی تن‌به‌تن با شمشیر و سپر؛ سخت‌جان و پرضربه.' },
    kaman: { fa: 'بانوی کمان', hp: 630, dmg: 97, hit: 1.0, range: 5.8, speed: 1.25, r: 0.42, tgt: 'any', proj: 'bigarrow',
      ab: { fa: 'تیر سه‌گانه', ic: '🏹', cost: 2, cd: 10, dur: 5, desc: 'پنج ثانیه دو برابر تندتر تیر می‌اندازد و هر تیر به سه دشمن می‌خورد.' },
      desc: 'کماندار دوربرد؛ به زمینی و پرنده می‌زند.' },
    gorz: { fa: 'گرزدار پولادین', hp: 1780, dmg: 188, hit: 1.6, range: 1.0, speed: 1.0, r: 0.6, tgt: 'ground', splash: 1.1, mass: 8,
      ab: { fa: 'لرزه‌ی زمین', ic: '💥', cost: 3, cd: 12, r: 3.0, stun: 2.0, x: 0.8, desc: 'گرز را به زمین می‌کوبد؛ دشمنان و برج‌های نزدیک دو ثانیه بی‌حرکت می‌شوند.' },
      desc: 'کوه پولاد با گرز سنگین؛ چند دشمن را با هم می‌کوبد و عقب نمی‌رود.' }
  };
  var HKEYS = ['yal', 'kaman', 'gorz'], HCARD = {}, HERO_BACK = 25 * TPS;
  for (k in HEROES) { var hc = {}; for (var hk2 in HEROES[k]) hc[hk2] = HEROES[k][hk2]; hc.kind = 'unit'; hc.hero = 1; hc.cost = 5; hc.count = 1; hc.key = 'h_' + k; hc.hk = k; prep(hc); HCARD[hc.key] = hc; HEROES[k].key = k; }

  // جام لازم برای آزاد شدن (باغ‌ها)
  // ۱۵ کارت آغازین برای سپاه‌های گوناگون از نخستین روز؛ بقیه در باغ‌ها یکی‌دو تا آزاد می‌شوند
  var UNLOCK = { ayyar: 0, kamandar: 0, kaveh: 0, arash: 0, gordafarid: 0, tir: 0, baran: 0, atash: 0, divcheh: 0, zanbur: 0, pahlavan: 0, borj: 0, gav: 0, savar: 0, khashm: 0, sarbaz: 100, pari: 100, azhdaha: 300, nushdaru: 300, hakim: 600, simorgh: 600, gerdbad: 1000, yakh: 1000, manjanigh: 1500, div: 1500, rostam: 2000 };
  var ARENA_T = [0, 100, 300, 600, 1000, 1500, 2000, 2500, 3200];
  function arenaOf(t) { var a = 0; for (var i = 0; i < ARENA_T.length; i++) if (t >= ARENA_T[i]) a = i; return a; }

  var BOT = [
    ['ayyar', 'kamandar', 'kaveh', 'arash', 'gordafarid', 'tir', 'baran', 'atash'],
    ['ayyar', 'kamandar', 'pahlavan', 'zanbur', 'gordafarid', 'tir', 'borj', 'atash'],
    ['ayyar', 'divcheh', 'gav', 'savar', 'kamandar', 'tir', 'khashm', 'atash'],
    ['gav', 'ayyar', 'sarbaz', 'pari', 'divcheh', 'tir', 'baran', 'atash'],
    ['div', 'azhdaha', 'hakim', 'ayyar', 'divcheh', 'tir', 'nushdaru', 'atash'],
    ['rostam', 'simorgh', 'pari', 'zanbur', 'pahlavan', 'tir', 'yakh', 'gerdbad'],
    ['div', 'savar', 'hakim', 'azhdaha', 'ayyar', 'tir', 'khashm', 'atash'],
    ['gav', 'manjanigh', 'pari', 'pahlavan', 'divcheh', 'tir', 'yakh', 'atash'],
    ['rostam', 'div', 'simorgh', 'hakim', 'ayyar', 'tir', 'gerdbad', 'yakh']
  ];
  // سطح هوش: سرعت فکر، دقت، آستانه‌ی یورش
  var LV = [
    { think: 60, jit: 40, push: 10, smart: 0.1, noise: 2.6, read: 0, match: 0, sup: 0, spl: 0 },
    { think: 46, jit: 30, push: 10, smart: 0.4, noise: 1.8, read: 0, match: 1, sup: 0, spl: 0 },
    { think: 34, jit: 22, push: 9, smart: 0.6, noise: 1.2, read: 0, match: 1, sup: 1, spl: 0 },
    { think: 26, jit: 16, push: 9, smart: 0.6, noise: 0.8, read: 0, match: 1, sup: 1, spl: 1, splk: 2.2, pd: 7 },
    { think: 20, jit: 12, push: 9, smart: 0.6, noise: 0.45, read: 0, match: 1, sup: 1, spl: 1, splk: 2.2, pd: 6, tbl: 1 },
    { think: 14, jit: 8, push: 9, smart: 0.6, noise: 0.2, read: 0, match: 1, sup: 1, spl: 1, splk: 2.2, pd: 5, tbl: 2 } // آزمون ۱۶۰۰ نبرد: «تنبیه» و انتخاب کاملاً قطعی زیان داشت؛ طلسم سخت‌گیرتر و یورش زودتر در فرّ دوبرابر سود
  ];
  function lvlOf(trophies) { return Math.max(0, Math.min(5, Math.floor(arenaOf(trophies | 0) * 0.7))); }
  function unlockedAt(key, trophies) { return (UNLOCK[key] || 0) <= (trophies | 0); }
  function validDeck(deck, trophies) {
    if (!Array.isArray(deck) || deck.length !== 8) return false;
    var seen = {};
    for (var i = 0; i < 8; i++) { var d = deck[i]; if (!CARDS[d] || seen[d]) return false; if (trophies != null && !unlockedAt(d, trophies)) return false; seen[d] = 1; }
    return true;
  }
  function lvOf(levels, key) { if (typeof levels === 'number') return Math.max(1, Math.min(MAXLV, levels | 0)); if (levels && levels[key]) return Math.max(1, Math.min(MAXLV, levels[key] | 0)); return 1; }

  // ---------- نبرد ----------
  function Battle(seed, opt) {
    opt = opt || {};
    this.seed = seed >>> 0; this.tick = 0; this.nid = 0;
    this.ents = []; this.sides = [[], []]; this.byId = {}; this.proj = []; this.spells = []; this.ev = [];
    var f0 = Math.max(0, Math.min(FMAX, (opt.f0 == null ? 5 : opt.f0) | 0));
    // ۲ در برابر ۲: بازیکن p در سوی p % 2 است (۰ و ۲ پایین، ۱ و ۳ بالا)؛ هر بازیکن فرّ و دست جدا دارد، برج‌ها مشترک‌اند
    this.np = opt.duo ? 4 : 2; this.farr = []; for (var pp = 0; pp < this.np; pp++) this.farr.push(f0 * FU); this.fm = Math.max(1, Math.min(3, (opt.fm || 1) | 0)); this.sd = opt.sd ? 1 : 0;
    this.crowns = [0, 0]; this.over = false; this.winner = -1; this.ot = false;
    this.towers = [[], []];
    this.lvl = Math.max(0, Math.min(5, opt.lvl | 0));
    this.levels = [opt.lv0 || 1, opt.lv1 || 1]; if (this.np === 4) this.levels.push(opt.lv2 || opt.lv0 || 1, opt.lv3 || opt.lv1 || 1);
    this.towerLv = [opt.tlv0 || 1, opt.tlv1 || 1];
    for (var s = 0; s < 2; s++) {
      var y1 = s === 0 ? 25.5 : AH - 25.5, yc = s === 0 ? 29 : AH - 29;
      this.towers[s].push(this.mk(s, TW.tower, BR[0], y1, this.towerLv[s]), this.mk(s, TW.tower, BR[1], y1, this.towerLv[s]), this.mk(s, TW.citadel, 9, yc, this.towerLv[s]));
      this.towers[s][2].sleep = true;
      if (this.np === 4) for (var ti = 0; ti < 3; ti++) { var tw0 = this.towers[s][ti]; tw0.hp = tw0.max = Math.round(tw0.max * 0.65); }
      if (opt.thp) for (var tj = 0; tj < 3; tj++) { var tw1 = this.towers[s][tj]; tw1.hp = tw1.max = Math.round(tw1.max * Math.max(0.5, Math.min(3, +opt.thp))); } // رویداد: برج‌های پرجان // ۲ در برابر ۲: دو برابر فرّ ⇒ برج‌ها کم‌جان‌تر تا نبرد به مساوی نکشد
    }
    var bd = opt.botDeck != null ? opt.botDeck : this.lvl;
    var decks = [(opt.deck0 || START_DECK).slice(), (opt.deck1 || BOT[Math.min(BOT.length - 1, bd)]).slice()];
    if (this.np === 4) decks.push((opt.deck2 || BOT[(bd + 3) % BOT.length]).slice(), (opt.deck3 || BOT[(bd + 1) % BOT.length]).slice());
    this.decks = decks.map(function (d) { return d.slice(); });
    this.hand = []; this.queue = [];
    for (s = 0; s < this.np; s++) {
      var R = rng((this.seed ^ [0x51ED, 0xA11CE, 0x2D0E, 0x3B1D][s]) >>> 0), d = decks[s];
      for (var i = d.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t; }
      this.hand.push(d.slice(0, 4)); this.queue.push(d.slice(4));
    }
    this.hero = [null, null];
    for (s = 0; s < 2; s++) { var hk = opt['h' + s]; if (HEROES[hk]) this.hero[s] = { k: hk, st: 0, id: 0, t: 0, cd: 0 }; }
    this.ai = [opt.ai0 != null ? new AI(this, 0, opt.ai0) : null, opt.noAI ? null : new AI(this, 1, this.lvl)];
    if (this.np === 4) { var hum = opt.hum || [0]; this.ai.push(hum.indexOf(2) >= 0 ? null : new AI(this, 2, opt.allyLvl != null ? opt.allyLvl : Math.max(2, this.lvl)), hum.indexOf(3) >= 0 ? null : new AI(this, 3, this.lvl)); }
    this.log = [];
    this.played = [[], []];
    this.stat = [{ played: 0, spent: 0, dmg: 0 }, { played: 0, spent: 0, dmg: 0 }];
  }
  var B = Battle.prototype;

  B.mk = function (side, c, x, y, lv) {
    var m = LVM[lv || 1];
    var e = { id: ++this.nid, side: side, key: c.key, c: c, lv: lv || 1, x: x, y: y, px: x, py: y,
      hp: Math.round((c.hp || 1) * m), max: Math.round((c.hp || 1) * m), dmg: Math.round((c.dmg || 0) * m), sh: Math.round((c.shield || 0) * m), shMax: Math.round((c.shield || 0) * m),
      r: c.r || 0.4, fly: !!c.fly, bld: c.kind === 'building' || c.kind === 'tower', tgt: 0, cd: 0, lock: false,
      dep: c.kind === 'tower' ? 0 : TPS, walk: 0, swing: 99, dirx: 0, diry: side ? 1 : -1, chg: 0,
      stun: 0, slow: 0, rage: 0, spc: 0, born: this.tick };
    this.ents.push(e); this.byId[e.id] = e;
    return e;
  };
  B.timeLeft = function () { return this.ot ? Math.max(0, MATCH + OT - this.tick) : Math.max(0, MATCH - this.tick); };
  B.isDouble = function () { return this.tick >= DOUBLE_AT; };
  B.isTriple = function () { return this.ot; };
  B.farrOf = function (s) { return this.farr[s] / FU; };

  B.canPlace = function (side, key, x, y) {
    var c = CARDS[key]; if (!c) return false;
    if (x < 0.5 || x > AW - 0.5 || y < 0.5 || y > AH - 0.5) return false;
    if (c.kind === 'spell') return true;
    var own = side === 0 ? y >= P1 + 0.5 : y <= P0 - 0.5;
    if (!own && c.kind === 'unit') {
      var et = this.towers[1 - side][x < 9 ? 0 : 1];
      if (et.hp <= 0) own = side === 0 ? (y >= 11 && y <= P0 - 0.5) : (y <= AH - 11 && y >= P1 + 0.5);
    }
    if (!own) return false;
    var rr = c.kind === 'building' ? c.r : 0.2;
    for (var s = 0; s < 2; s++) for (var i = 0; i < 3; i++) {
      var t = this.towers[s][i]; if (t.hp <= 0) continue;
      var dx = t.x - x, dy = t.y - y; if (dx * dx + dy * dy < (t.r + rr) * (t.r + rr)) return false;
    }
    if (c.kind === 'building') for (i = 0; i < this.ents.length; i++) { var o = this.ents[i]; if (o.c.kind !== 'building' || o.hp <= 0) continue; dx = o.x - x; dy = o.y - y; if (dx * dx + dy * dy < (o.r + rr) * (o.r + rr)) return false; }
    return true;
  };
  // نبرد دوستانه: حرکت با نام کارت (نه جای دست) تا اگر دست عوض شد، همان کارت یا هیچ
  B.playKey = function (pl, key, x, y) { var s = this.hand[pl].indexOf(key); if (s < 0) return false; return this.play(pl, s, x, y); };
  B.canPlay = function (pl, slot) { var key = this.hand[pl][slot]; return !!key && this.farr[pl] >= CARDS[key].cost * FU; };

  // pl: بازیکن (در ۱ در برابر ۱ همان سو)
  B.play = function (pl, slot, x10, y10) {
    if (this.over || slot < 0 || slot > 3 || (slot | 0) !== slot || !this.hand[pl]) return false;
    var side = pl % 2, key = this.hand[pl][slot], c = CARDS[key]; if (!c) return false;
    var x = x10 / 10, y = y10 / 10;
    if (this.farr[pl] < c.cost * FU || !this.canPlace(side, key, x, y)) return false;
    this.farr[pl] -= c.cost * FU;
    this.hand[pl][slot] = this.queue[pl].shift(); this.queue[pl].push(key);
    this.stat[side].played++; this.stat[side].spent += c.cost;
    this.played[side].push(key); if (this.played[side].length > 8) this.played[side].shift();
    if (pl === 0) this.log.push([this.tick, slot, x10, y10]);
    this.spawn(side, c, x, y, lvOf(this.levels[pl], key));
    this.ev.push({ e: 'play', side: side, pl: pl, k: key, x: x, y: y });
    return true;
  };

  var FORM = { 1: [[0, 0]], 3: [[0, -0.55], [-0.55, 0.35], [0.55, 0.35]], 4: [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]] };
  B.spawn = function (side, c, x, y, lv) {
    var m = LVM[lv];
    if (c.kind === 'spell') {
      var sp = { k: c.key, c: c, side: side, x: x, y: y, t: 0, id: ++this.nid, lv: lv, dmg: Math.round((c.dmg || 0) * m), heal: Math.round((c.heal || 0) * m) };
      if (c.key === 'atash') { var ct = this.towers[side][2]; sp.sx = ct.x; sp.sy = ct.y; var dx = x - ct.x, dy = y - ct.y; sp.T = Math.max(6, Math.round(Math.sqrt(dx * dx + dy * dy) / 12 * TPS)); }
      if (c.line) { sp.dir = side === 0 ? -1 : 1; sp.y0 = y; sp.hit = {}; sp.dist = 0; }
      this.spells.push(sp); return;
    }
    var f = FORM[c.count || 1] || FORM[1];
    for (var i = 0; i < f.length; i++) {
      var ox = f[i][0], oy = side === 0 ? f[i][1] : -f[i][1];
      var e = this.mk(side, c, Math.max(0.5, Math.min(AW - 0.5, x + ox)), y + oy, lv);
      if (c.kind === 'building') { e.dep = TPS / 2; if (c.spawn) e.spc = Math.round(c.spawn.first * TPS); }
    }
  };
  B.spawnUnit = function (side, key, x, y, lv) {
    var e = this.mk(side, CARDS[key], Math.max(0.5, Math.min(AW - 0.5, x)), Math.max(0.5, Math.min(AH - 0.5, y)), lv);
    e.dep = 6; this.ev.push({ e: 'spawn', side: side, k: key, x: e.x, y: e.y }); return e;
  };

  B.inRange = function (e, t) {
    var dx = t.x - e.x, dy = t.y - e.y, d = Math.sqrt(dx * dx + dy * dy) - t.r - (e.c.kind === 'unit' ? e.r : 0);
    if (e.c.minr && d < e.c.minr) return false;
    return d <= e.c.range + 0.05;
  };
  B.seek = function (e) {
    var c = e.c, best = null, bd = 1e9, tg = c.tgt, bOnly = tg === 'building', anyT = tg === 'any', mobile = c.kind === 'unit';
    if (tg === 'none') return null;
    var lim = mobile ? (bOnly ? 1e9 : c.sight) : c.range, minr = !mobile && c.minr ? c.minr : 0;
    var L = this.sides[1 - e.side], ex = e.x, ey = e.y, i, o, dx, dy, d2, rr, d, skip = null;
    // برج خطِ خود یگان افتاده ⇒ مستقیم به سوی ارگ شاه، نه برج خط دیگر (تا سه‌درفشی شدنی باشد)
    if (mobile) { var T = this.towers[1 - e.side]; if (e.ln == null) e.ln = ex < 9 ? 0 : 1; if (T[e.ln].hp <= 0 && T[2].hp > 0) skip = T[1 - e.ln]; }
    for (i = 0; i < L.length; i++) {
      o = L[i];
      if (o.hp <= 0 || (o.fly && !anyT) || (bOnly && !o.bld) || (bOnly && o === skip)) continue;
      dx = o.x - ex; dy = o.y - ey; d2 = dx * dx + dy * dy; rr = lim + o.r;
      if (d2 > rr * rr) continue;
      d = Math.sqrt(d2) - o.r;
      if (minr && d < minr) continue;
      if (d < bd - 1e-9) { bd = d; best = o; }
    }
    if (!best && mobile) {
      for (i = 0; i < L.length; i++) {
        o = L[i]; if (o.hp <= 0 || !o.bld || o === skip) continue;
        dx = o.x - ex; dy = o.y - ey; d2 = dx * dx + dy * dy;
        if (d2 < bd - 1e-9) { bd = d2; best = o; }
      }
    }
    return best;
  };
  B.wp = function (e, tx, ty) {
    if (e.fly || e.c.jump) return [tx, ty];
    var eTop = e.y < 16, tTop = ty < 16;
    if (eTop === tTop) return [tx, ty];
    var b = (Math.abs(e.x - BR[0]) + Math.abs(tx - BR[0]) <= Math.abs(e.x - BR[1]) + Math.abs(tx - BR[1])) ? BR[0] : BR[1];
    var inPool = e.y > P0 - 0.6 && e.y < P1 + 0.6;
    if (!inPool && Math.abs(e.x - b) > 0.45) return [b, eTop ? P0 - 0.5 : P1 + 0.5];
    if (inPool && Math.abs(e.x - b) > BRW) b = Math.abs(e.x - BR[0]) < Math.abs(e.x - BR[1]) ? BR[0] : BR[1];
    return [b, tTop ? P0 - 1.2 : P1 + 1.2];
  };

  B.damage = function (side, o, amt, spell, src) {
    if (o.hp <= 0) return;
    if (spell && o.bld) amt = Math.round(amt * 0.35);
    if (o.sh > 0) { var a = amt < o.sh ? amt : o.sh; o.sh -= a; amt -= a; if (o.sh <= 0) this.ev.push({ e: 'shieldBreak', id: o.id, x: o.x, y: o.y }); }
    o.hp -= amt; this.stat[side].dmg += amt;
    if (o.sleep) { o.sleep = false; this.ev.push({ e: 'wake', side: o.side }); }
    this.ev.push({ e: 'hit', x: o.x, y: o.y, id: o.id, bld: o.bld, a: amt });
  };
  B.knock = function (o, fx, fy, dist) {
    if (o.bld || o.hp <= 0 || o.c.mass >= 8) return;
    var dx = o.x - fx, dy = o.y - fy, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 1e-6) { dx = 0; dy = o.side === 0 ? 1 : -1; d = 1; }
    var f = dist * (o.c.mass > 3 ? 3 / o.c.mass : 1);
    o.x += dx / d * f; o.y += dy / d * f;
    this.ev.push({ e: 'knock', id: o.id });
  };
  B.area = function (side, x, y, r, dmg, air, spell, kb, slow, freeze) {
    for (var i = 0; i < this.ents.length; i++) {
      var o = this.ents[i];
      if (o.side === side || o.hp <= 0 || (o.fly && !air)) continue;
      var dx = o.x - x, dy = o.y - y, rr = r + o.r * 0.5;
      if (dx * dx + dy * dy <= rr * rr) {
        if (dmg) this.damage(side, o, dmg, spell);
        if (kb) this.knock(o, x, y, kb);
        if (slow && !o.bld) o.slow = Math.max(o.slow, slow);
        if (freeze) { o.stun = Math.max(o.stun, freeze); if (o.cd < o.c.wind) o.cd = o.c.wind; }
      }
    }
  };
  B.healArea = function (side, x, y, r, amt) {
    for (var i = 0; i < this.ents.length; i++) {
      var o = this.ents[i];
      if (o.side !== side || o.hp <= 0 || o.c.kind !== 'unit' || o.hp >= o.max) continue;
      var dx = o.x - x, dy = o.y - y;
      if (dx * dx + dy * dy <= r * r) { o.hp = Math.min(o.max, o.hp + amt); this.ev.push({ e: 'heal', id: o.id, x: o.x, y: o.y }); }
    }
  };
  B.attack = function (e, t) {
    var c = e.c, dmg = e.dmg;
    e.swing = 0;
    var dx = t.x - e.x, dy = t.y - e.y, d = Math.sqrt(dx * dx + dy * dy) || 1; e.dirx = dx / d; e.diry = dy / d;
    if (c.charge) { if (e.chg >= 3) { dmg *= 2; this.ev.push({ e: 'charge', id: e.id, x: t.x, y: t.y }); } e.chg = 0; }
    if (c.proj) {
      var z = e.fly ? 1.7 : (c.kind === 'tower' ? (c.key === 'citadel' ? 3.0 : 2.6) : (c.kind === 'building' ? 1.6 : 0.9));
      this.proj.push({ k: c.proj, side: e.side, x: e.x, y: e.y, px: e.x, py: e.y, z: z, tgt: t.id, tx: t.x, ty: t.y, spd: PSPD[c.proj] / TPS,
        dmg: dmg, splash: c.splash || 0, air: c.tgt === 'any', lob: c.proj === 'stone', d0: d, id: ++this.nid, slow: c.slow ? Math.round(c.slow * TPS) : 0 });
      this.ev.push({ e: 'shoot', id: e.id, k: e.key, p: c.proj });
      if (e.ab > 0) { // تیر سه‌گانه‌ی قهرمان: دو هدف دیگر در بُرد
        var L2 = this.sides[1 - e.side], ex1 = null, ex2 = null, d1 = 1e9, d2 = 1e9;
        for (var qi = 0; qi < L2.length; qi++) { var o2 = L2[qi]; if (o2 === t || o2.hp <= 0 || !this.inRange(e, o2)) continue; var ddx = o2.x - e.x, ddy = o2.y - e.y, dd2 = ddx * ddx + ddy * ddy; if (dd2 < d1) { ex2 = ex1; d2 = d1; ex1 = o2; d1 = dd2; } else if (dd2 < d2) { ex2 = o2; d2 = dd2; } }
        var xs = [ex1, ex2]; for (qi = 0; qi < 2; qi++) if (xs[qi]) this.proj.push({ k: c.proj, side: e.side, x: e.x, y: e.y, px: e.x, py: e.y, z: z, tgt: xs[qi].id, tx: xs[qi].x, ty: xs[qi].y, spd: PSPD[c.proj] / TPS, dmg: dmg, splash: 0, air: true, lob: false, d0: Math.sqrt(qi ? d2 : d1), id: ++this.nid, slow: 0 });
      }
    } else {
      if (c.splash) this.area(e.side, t.x, t.y, c.splash, dmg, false, false, c.kb ? c.kb : 0);
      else { this.damage(e.side, t, dmg, false); if (c.kb) this.knock(t, e.x, e.y, c.kb); }
      this.ev.push({ e: 'melee', id: e.id, k: e.key, x: t.x, y: t.y });
    }
  };
  function mult(e) { return (e.slow > 0 ? 0.65 : 1) * (e.rage > 0 ? 1.35 : 1); }

  B.upd = function (e) {
    var c = e.c;
    if (e.swing < 99) e.swing++;
    if (e.slow > 0) e.slow--; if (e.rage > 0) e.rage--; if (e.ab > 0) e.ab--;
    if (e.dep > 0) { e.dep--; return; }
    if (c.kind === 'building') { e.hp -= e.max / (c.life * TPS); if (e.hp <= 0) { e.hp = 0; return; } }
    if (e.stun > 0) { e.stun--; return; }
    var ms = mult(e);
    if (e.cd > 0) { e.cd -= ms; if (e.cd < 0) e.cd = 0; }
    if (e.sleep) return;
    if (e.hero) return this.updHero(e, ms);
    if (c.spawn) {
      e.spc -= ms;
      if (e.spc <= 0) { e.spc += Math.round(c.spawn.every * TPS); for (var n = 0; n < c.spawn.n; n++) this.spawnUnit(e.side, c.spawn.key, e.x + (n - (c.spawn.n - 1) / 2) * 0.6, e.y + (e.side === 0 ? -1.2 : 1.2), e.lv); }
      return;
    }
    if (c.heal && (this.tick + e.id) % 10 === 0) this.healArea(e.side, e.x, e.y, c.heal.r, Math.round(c.heal.amt * LVM[e.lv]) / 2);
    var mobile = c.kind === 'unit';
    var t = e.tgt ? this.byId[e.tgt] : null;
    if (t && t.hp <= 0) t = null;
    if (t && !mobile && !this.inRange(e, t)) t = null;
    if (t && mobile && !e.lock && (this.tick + e.id) % 4 === 0) { var nt = this.seek(e); if (nt) t = nt; }
    if (!t) t = this.seek(e);
    e.tgt = t ? t.id : 0;
    if (!t) { e.lock = false; return; }
    if (this.inRange(e, t)) {
      e.lock = true;
      if (e.cd <= 0) { this.attack(e, t); e.cd = e.ab > 0 ? Math.round(c.hitT / 2) : c.hitT; }
    } else {
      e.lock = false;
      if (!mobile) return;
      if (e.cd < c.wind) e.cd = c.wind;
      var w = this.wp(e, t.x, t.y), dx = w[0] - e.x, dy = w[1] - e.y, d = Math.sqrt(dx * dx + dy * dy);
      var sp = c.spd * ms * (c.charge && e.chg >= 3 ? 2 : 1);
      if (d > 1e-6) {
        var m = sp < d ? sp : d;
        e.x += dx / d * m; e.y += dy / d * m; e.dirx = dx / d; e.diry = dy / d; e.walk += m;
        if (c.charge) e.chg += m;
      }
    }
  };

  B.separate = function () {
    var L = [], S = [], i, j, a, b, dx, dy, d2, mn, d, ov, wa;
    for (i = 0; i < this.ents.length; i++) { a = this.ents[i]; if (a.hp <= 0) continue; if (a.c.kind === 'unit') L.push(a); else S.push(a); }
    for (i = 0; i < L.length; i++) {
      a = L[i];
      for (j = i + 1; j < L.length; j++) {
        b = L[j]; if (a.fly !== b.fly) continue;
        dx = b.x - a.x; mn = a.r + b.r; if (dx > mn || dx < -mn) continue;
        dy = b.y - a.y; if (dy > mn || dy < -mn) continue; d2 = dx * dx + dy * dy;
        if (d2 >= mn * mn) continue;
        if (d2 < 1e-8) { dx = ((a.id + b.id) % 2 ? 0.01 : -0.01); dy = 0.005; d2 = dx * dx + dy * dy; }
        d = Math.sqrt(d2); ov = (mn - d) * 0.5;
        wa = b.c.mass / (a.c.mass + b.c.mass);
        a.x -= dx / d * ov * wa; a.y -= dy / d * ov * wa;
        b.x += dx / d * ov * (1 - wa); b.y += dy / d * ov * (1 - wa);
      }
    }
    for (i = 0; i < L.length; i++) {
      a = L[i];
      if (!a.fly) for (j = 0; j < S.length; j++) {
        b = S[j]; dx = a.x - b.x; mn = a.r + b.r * 0.92; if (dx > mn || dx < -mn) continue;
        dy = a.y - b.y; if (dy > mn || dy < -mn) continue; d2 = dx * dx + dy * dy;
        if (d2 >= mn * mn) continue;
        if (d2 < 1e-8) { dx = 0; dy = a.side ? -0.01 : 0.01; d2 = 1e-4; }
        d = Math.sqrt(d2); a.x = b.x + dx / d * mn; a.y = b.y + dy / d * mn;
      }
      if (a.x < a.r) a.x = a.r; if (a.x > AW - a.r) a.x = AW - a.r;
      if (a.y < a.r) a.y = a.r; if (a.y > AH - a.r) a.y = AH - a.r;
      if (!a.fly && !a.c.jump && a.y > P0 - a.r * 0.5 && a.y < P1 + a.r * 0.5) {
        var nb = Math.abs(a.x - BR[0]) < Math.abs(a.x - BR[1]) ? BR[0] : BR[1];
        var lim = BRW - a.r * 0.5; if (lim < 0.15) lim = 0.15;
        if (Math.abs(a.x - nb) < BRW + 0.4) { if (a.x < nb - lim) a.x = nb - lim; if (a.x > nb + lim) a.x = nb + lim; }
        else a.y = a.py < 16 ? P0 - a.r * 0.5 : P1 + a.r * 0.5;
      }
    }
  };
  B.stepProj = function () {
    var keep = [];
    for (var i = 0; i < this.proj.length; i++) {
      var p = this.proj[i], t = this.byId[p.tgt];
      p.px = p.x; p.py = p.y;
      if (!p.lob && t && t.hp > 0) { p.tx = t.x; p.ty = t.y; }
      var dx = p.tx - p.x, dy = p.ty - p.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d <= p.spd) {
        p.x = p.tx; p.y = p.ty;
        if (p.lob) this.area(p.side, p.tx, p.ty, p.splash, p.dmg, false, false);
        else if (t && t.hp > 0) {
          if (p.splash) this.area(p.side, t.x, t.y, p.splash, p.dmg, p.air, false, 0, p.slow);
          else { this.damage(p.side, t, p.dmg, false); if (p.slow && !t.bld) t.slow = Math.max(t.slow, p.slow); }
        }
        this.ev.push({ e: 'impact', k: p.k, x: p.tx, y: p.ty, side: p.side });
      } else { p.x += dx / d * p.spd; p.y += dy / d * p.spd; keep.push(p); }
    }
    this.proj = keep;
  };
  B.stepSpells = function () {
    var keep = [];
    for (var i = 0; i < this.spells.length; i++) {
      var s = this.spells[i], c = s.c, done = false, j, o, dx, dy;
      s.t++;
      switch (s.k) {
        case 'atash':
          if (s.t >= s.T) { this.area(s.side, s.x, s.y, c.radius, s.dmg, true, true, c.kb); this.ev.push({ e: 'boom', x: s.x, y: s.y, r: c.radius }); done = true; }
          break;
        case 'baran':
          if (s.t === 12 || s.t === 18 || s.t === 24) { this.area(s.side, s.x, s.y, c.radius, s.dmg, true, true); this.ev.push({ e: 'volley', x: s.x, y: s.y, r: c.radius }); }
          if (s.t >= 24) done = true;
          break;
        case 'nushdaru':
          if (s.t % 10 === 1) this.healArea(s.side, s.x, s.y, c.radius, s.heal);
          if (s.t >= 10 * (c.pulses - 1) + 1) done = true;
          break;
        case 'yakh':
          if (s.t === 4) { this.area(s.side, s.x, s.y, c.radius, s.dmg, true, true, 0, 0, Math.round(c.freeze * TPS)); this.ev.push({ e: 'freeze', x: s.x, y: s.y, r: c.radius }); }
          if (s.t >= 4) done = true;
          break;
        case 'khashm':
          if (s.t % 5 === 1) for (j = 0; j < this.ents.length; j++) { o = this.ents[j]; if (o.side !== s.side || o.c.kind === 'tower' || o.hp <= 0) continue; dx = o.x - s.x; dy = o.y - s.y; if (dx * dx + dy * dy <= c.radius * c.radius) o.rage = Math.max(o.rage, Math.round(c.rage * TPS)); }
          if (s.t >= 41) done = true;
          break;
        case 'gerdbad':
          for (j = 0; j < this.ents.length; j++) {
            o = this.ents[j]; if (o.side === s.side || o.bld || o.hp <= 0) continue;
            dx = s.x - o.x; dy = s.y - o.y; var d2 = dx * dx + dy * dy, R2 = c.radius * c.radius;
            if (d2 > R2 || d2 < 0.04) continue;
            var dd = Math.sqrt(d2), f = c.pull / TPS * (o.c.mass > 4 ? 4 / o.c.mass : 1); if (f > dd) f = dd;
            o.x += dx / dd * f; o.y += dy / dd * f;
          }
          if (s.t % 10 === 0) this.area(s.side, s.x, s.y, c.radius, s.dmg, true, true);
          if (s.t >= Math.round(c.dur * TPS)) done = true;
          break;
        case 'tir':
          var step = c.lspeed / TPS, ny = s.y + s.dir * step, hw = c.width / 2;
          for (j = 0; j < this.ents.length; j++) {
            o = this.ents[j]; if (o.side === s.side || o.hp <= 0 || s.hit[o.id]) continue;
            var ylo = s.dir > 0 ? s.y : ny, yhi = s.dir > 0 ? ny : s.y;
            if (o.y + o.r < ylo || o.y - o.r > yhi) continue;
            if (Math.abs(o.x - s.x) > hw + o.r) continue;
            s.hit[o.id] = 1; this.damage(s.side, o, s.dmg, true);
            if (!o.bld) { o.y += s.dir * c.kb * (o.c.mass > 3 ? 3 / o.c.mass : 1); this.ev.push({ e: 'knock', id: o.id }); }
          }
          s.py = s.y; s.y = ny; s.dist += step;
          if (s.dist >= c.len || s.y < 0 || s.y > AH) done = true;
          break;
      }
      if (!done) keep.push(s);
    }
    this.spells = keep;
  };

  B.step = function (inputs) {
    this.ev = [];
    if (this.over) return;
    if (inputs) for (var i = 0; i < inputs.length; i++) { var q = inputs[i]; if (q[1] === 9) this.heroAbility(0); else this.play(0, q[1], q[2], q[3]); }
    for (var ai = 0; ai < this.ai.length; ai++) if (this.ai[ai]) this.ai[ai].tick();
    if (this.hero) for (var hs = 0; hs < this.ai.length; hs++) if (this.ai[hs]) this.aiHero(hs % 2, hs);
    var rate = (this.ot ? 3 : (this.tick >= DOUBLE_AT ? 2 : 1)) * (this.fm || 1);
    for (var s = 0; s < this.farr.length; s++) { this.farr[s] += rate; if (this.farr[s] > FMAX * FU) this.farr[s] = FMAX * FU; }
    var list = this.ents.slice();
    this.sides = [[], []];
    for (i = 0; i < list.length; i++) this.sides[list[i].side].push(list[i]);
    for (i = 0; i < list.length; i++) { var e = list[i]; e.px = e.x; e.py = e.y; if (e.hp > 0) this.upd(e); }
    this.separate();
    this.stepProj();
    this.stepSpells();
    // مرگ‌ها (ممکن است آسیب پس از مرگ زنجیره بسازد)
    for (var pass = 0; pass < 3; pass++) {
      var alive = [], died = [];
      for (i = 0; i < this.ents.length; i++) { e = this.ents[i]; if (e.hp > 0) alive.push(e); else died.push(e); }
      if (!died.length) break;
      this.ents = alive;
      for (i = 0; i < died.length; i++) {
        e = died[i]; delete this.byId[e.id];
        this.ev.push({ e: 'die', id: e.id, k: e.key, side: e.side, x: e.x, y: e.y, fly: e.fly });
        if (e.c.deathDmg) { this.area(e.side, e.x, e.y, e.c.deathDmg.r, Math.round(e.c.deathDmg.dmg * LVM[e.lv]), false, false, 0.8); this.ev.push({ e: 'stomp', x: e.x, y: e.y, r: e.c.deathDmg.r }); }
        if (e.key === 'tower') {
          this.crowns[1 - e.side]++;
          var ct = this.towers[e.side][2]; if (ct.sleep) { ct.sleep = false; this.ev.push({ e: 'wake', side: e.side }); }
          this.ev.push({ e: 'tower', side: e.side, x: e.x, y: e.y });
          if (this.sd && !this.over) this.end(1 - e.side); // رویداد مرگ ناگهانی: نخستین درفش می‌برد
        } else if (e.key === 'citadel') {
          this.crowns[1 - e.side] = 3; this.ev.push({ e: 'tower', side: e.side, x: e.x, y: e.y, citadel: 1 });
          this.end(1 - e.side);
        }
      }
    }
    this.heroTick();
    this.tick++;
    if (this.over) return;
    if (!this.ot && this.tick >= MATCH) {
      if (this.crowns[0] !== this.crowns[1]) this.end(this.crowns[0] > this.crowns[1] ? 0 : 1);
      else { this.ot = true; this.ev.push({ e: 'ot' }); }
    } else if (this.ot) {
      if (this.crowns[0] !== this.crowns[1]) this.end(this.crowns[0] > this.crowns[1] ? 0 : 1);
      else if (this.tick >= MATCH + OT) { var m0 = this.minTower(0), m1 = this.minTower(1); this.end(m0 > m1 + 1e-9 ? 0 : m1 > m0 + 1e-9 ? 1 : -1); }
    }
  };
  // ---------- قهرمان ----------
  B.heroTick = function () {
    if (!this.hero) return;
    for (var s = 0; s < 2; s++) {
      var h = this.hero[s]; if (!h) continue;
      if (h.cd > 0) h.cd--;
      var ct = this.towers[s][2]; if (ct.hp <= 0) continue;
      if (h.st === 1) { var e = this.byId[h.id]; if (!e || e.hp <= 0) { h.st = 2; h.t = HERO_BACK; h.id = 0; this.ev.push({ e: 'heroDown', side: s }); } }
      else if (h.st === 2) { if (--h.t <= 0) { h.st = 0; this.ev.push({ e: 'heroBack', side: s }); } }
      else if (!ct.sleep) this.heroOut(s);
    }
  };
  B.heroOut = function (s) {
    var h = this.hero[s], ct = this.towers[s][2], c = HCARD['h_' + h.k];
    var e = this.mk(s, c, ct.x, ct.y + (s === 0 ? -2.7 : 2.7), this.towerLv[s]); e.dep = 16; e.hero = 1; e.ab = 0;
    h.st = 1; h.id = e.id;
    this.ev.push({ e: 'heroOut', side: s, id: e.id, k: h.k, x: e.x, y: e.y });
  };
  // قهرمان نگهبان است: فقط با دشمنانِ نیمه‌ی خودش (یا در بُرد) می‌جنگد و سپس به جلوی ارگ برمی‌گردد
  B.updHero = function (e, ms) {
    var c = e.c, s = e.side, me = this, own = function (o) { return s === 0 ? o.y >= 14.5 : o.y <= AH - 14.5; };
    var t = e.tgt ? this.byId[e.tgt] : null;
    if (t && (t.hp <= 0 || !(own(t) || this.inRange(e, t)))) t = null;
    if (!t || (!e.lock && (this.tick + e.id) % 4 === 0)) {
      var L = this.sides[1 - s], best = null, bd = 1e9;
      for (var i = 0; i < L.length; i++) {
        var o = L[i]; if (o.hp <= 0 || (o.fly && c.tgt !== 'any')) continue;
        var inR = me.inRange(e, o); if (!inR && (!own(o) || o.c.kind === 'tower')) continue;
        var dx = o.x - e.x, dy = o.y - e.y, d = dx * dx + dy * dy; if (d < bd - 1e-9) { bd = d; best = o; }
      }
      if (best) t = best;
    }
    e.tgt = t ? t.id : 0;
    if (t && this.inRange(e, t)) { e.lock = true; if (e.cd <= 0) { this.attack(e, t); e.cd = e.ab > 0 ? Math.round(c.hitT / 2) : c.hitT; } return; }
    e.lock = false; if (e.cd < c.wind) e.cd = c.wind;
    var ct = this.towers[s][2], tx = ct.x, ty = ct.y + (s === 0 ? -2.7 : 2.7);
    if (t) { var w = this.wp(e, t.x, t.y); tx = w[0]; ty = w[1]; }
    var ddx = tx - e.x, ddy = ty - e.y, dd = Math.sqrt(ddx * ddx + ddy * ddy), sp = c.spd * ms;
    if (dd > 0.05) { var m = sp < dd ? sp : dd; e.x += ddx / dd * m; e.y += ddy / dd * m; e.dirx = ddx / dd; e.diry = ddy / dd; e.walk += m; }
    else { e.dirx = 0; e.diry = s ? 1 : -1; }
  };
  B.heroReady = function (side) {
    var h = this.hero && this.hero[side]; if (!h || h.st !== 1 || h.cd > 0 || this.over) return false;
    var e = this.byId[h.id]; return !!(e && e.hp > 0 && e.dep <= 0 && !(e.stun > 0));
  };
  B.heroAbility = function (side, pl) {
    if (pl == null) pl = side; if (pl % 2 !== side || pl >= this.farr.length) return false;
    if (!this.heroReady(side)) return false;
    var h = this.hero[side], e = this.byId[h.id], ab = HEROES[h.k].ab;
    if (this.farr[pl] < ab.cost * FU) return false;
    this.farr[pl] -= ab.cost * FU; h.cd = Math.round(ab.cd * TPS);
    if (h.k === 'yal') this.area(side, e.x, e.y, ab.r, Math.round(e.dmg * ab.x), false, false, ab.kb);
    else if (h.k === 'kaman') { e.ab = Math.round(ab.dur * TPS); e.cd = 0; }
    else this.area(side, e.x, e.y, ab.r, Math.round(e.dmg * ab.x), false, false, 0, 0, Math.round(ab.stun * TPS));
    e.swing = 0;
    if (pl === 0) this.log.push([this.tick, 9, 0, 0]);
    this.ev.push({ e: 'heroAb', side: side, pl: pl, k: h.k, id: e.id, x: e.x, y: e.y, r: ab.r || 0 });
    return true;
  };
  // هوش حریف: وقتی چند دشمن نزدیک قهرمان است یا یک تانک در بُرد است
  B.aiHero = function (s, pl) {
    if (pl == null) pl = s;
    if ((this.tick + pl * 7) % 10 || !this.heroReady(s)) return;
    var h = this.hero[s], e = this.byId[h.id], ab = HEROES[h.k].ab; if (this.farr[pl] < (ab.cost + 1) * FU) return;
    var R = h.k === 'kaman' ? e.c.range + 0.4 : ab.r, n = 0, big = 0;
    for (var i = 0; i < this.ents.length; i++) {
      var o = this.ents[i]; if (o.side === s || o.hp <= 0 || o.c.kind === 'tower' || (o.fly && h.k !== 'kaman')) continue;
      var dx = o.x - e.x, dy = o.y - e.y; if (dx * dx + dy * dy > R * R) continue;
      n++; if (o.max > 900) big++;
    }
    if (n >= 3 || big || (n >= 2 && h.k === 'kaman')) { if (this.heroAbility(s, pl) && pl === 0) this.log.pop(); }
  };
  B.minTower = function (s) { var m = 1; for (var i = 0; i < 3; i++) { var t = this.towers[s][i]; var r = t.hp > 0 ? t.hp / t.max : 0; if (r < m) m = r; } return m; };
  B.end = function (w) { this.over = true; this.winner = w; this.ev.push({ e: 'end', w: w }); };
  B.result = function () { return { w: this.winner, c: this.crowns.slice(), ticks: this.tick }; };

  // ---------- هوش حریف نسل دوم ----------
  // ارزیابی تحلیلی رویارویی: چه کسی زودتر دیگری را از پا درمی‌آورد؟ (بدون شبیه‌سازی؛ ارزان و قطعی)
  function canHitT(a, bFly, bBld) { var t = a.tgt; if (t === 'none') return false; if (bFly && t !== 'any') return false; if (t === 'building' && !bBld) return false; return true; }
  function groupInfo(T) {
    var g = { hp: 0, n: 0, fly: 0, gnd: 0, small: 0, dps: 0, dpsAir: 0, val: 0, bOnly: 0, tank: 0, ranged: 0, x: 0, y: 0 };
    for (var i = 0; i < T.length; i++) {
      var e = T[i], c = e.c; g.hp += e.hp + e.sh; g.n++; if (e.fly) g.fly++; else g.gnd++; if (e.max < 260) g.small++;
      var d = c.dmg ? e.dmg / (c.hit || 1) * (c.splash ? 1.5 : 1) : 0; g.dps += d; if (c.tgt === 'any') g.dpsAir += d;
      g.val += c.cost / (c.count || 1) * (0.35 + 0.65 * e.hp / e.max); if (c.tgt === 'building') g.bOnly++; if (e.max > 1500) g.tank++; if (c.range > 3) g.ranged++;
      g.x += e.x; g.y += e.y;
    }
    if (g.n) { g.x /= g.n; g.y /= g.n; }
    return g;
  }
  function matchup(c, lv, g) {
    // c: کارت مدافع؛ g: گروه مهاجم. خروجی: امتیاز مثبت = مدافع می‌برد
    var m = LVM[lv], n = c.count || 1, hp = (c.hp + (c.shield || 0)) * m * n;
    var hitsAll = (g.fly === 0 || c.tgt === 'any');
    if (c.tgt === 'building') return -9;
    if (!hitsAll && g.gnd === 0) return -9;
    var myDps = c.dmg * m * n / (c.hit || 1);
    if (c.splash && g.n > 1) myDps *= Math.min(g.n, 3) * 0.75;
    if (n > 1 && g.tank) myDps *= 1.15;                         // چندتایی‌ها دور تانک جمع می‌شوند
    var hpTarget = hitsAll ? g.hp : g.hp * g.gnd / g.n;
    var tKill = hpTarget / Math.max(1, myDps);
    var foeDps = c.fly ? g.dpsAir : g.dps;
    if (g.bOnly === g.n) foeDps = 0;                            // برج‌کوب‌ها به یگان نمی‌زنند
    if (n > 1 && g.small < g.n && foeDps > 0) foeDps *= 0.8;
    var tDie = hp / Math.max(1, foeDps);
    var rangeAdv = c.range > 3 && !g.ranged ? 1.5 : 0;
    return (tDie + rangeAdv) / Math.max(0.3, tKill);
  }
  // جدول آزموده‌ی مدافع در برابر مهاجم (tools/counters.mjs، نبردهای کوچک با همین موتور): سطح ۴ و ۵ آن را با فرمول تحلیلی می‌آمیزند
  var CT = {"ayyar":{"ayyar":-1.1,"divcheh":-1.5,"kamandar":-2.4,"kaveh":-1.2,"zanbur":-2,"tir":-1.1,"pahlavan":-1.1,"arash":-3.1,"gordafarid":-2.3,"baran":-2.1,"atash":-3.1,"borj":-1.7,"gav":-3.6,"savar":-2.5,"sarbaz":-1.7,"azhdaha":-1.9,"pari":-3.5,"hakim":-4,"simorgh":-1.8,"gerdbad":-2.1,"yakh":-3.1,"manjanigh":-2.2,"div":-3.7,"rostam":-2.1},"divcheh":{"ayyar":-1.2,"divcheh":-1,"kamandar":-1.4,"kaveh":-1.4,"zanbur":-2,"tir":-1.5,"pahlavan":-1.1,"arash":-2.1,"gordafarid":-2.2,"baran":-2.6,"atash":-3.6,"borj":-1.9,"gav":-3.5,"savar":-2.2,"sarbaz":-1.9,"azhdaha":-2.1,"pari":-2.3,"hakim":-2.6,"simorgh":-2.1,"gerdbad":-2.6,"yakh":-3.6,"manjanigh":-2.4,"div":-3.8,"rostam":-2.4},"kamandar":{"ayyar":-0.9,"divcheh":-1,"kamandar":-1.2,"kaveh":-0.8,"zanbur":-1.8,"tir":-0.6,"pahlavan":-0.8,"arash":-1.8,"gordafarid":-1.6,"baran":-1.8,"atash":-2.8,"borj":-1.9,"gav":-3.5,"savar":-1.5,"sarbaz":-1.4,"azhdaha":-1.8,"pari":-2.4,"hakim":-1.9,"simorgh":-1.9,"gerdbad":-2.2,"yakh":-2.8,"manjanigh":-1.7,"div":-3.8,"rostam":-1.8},"kaveh":{"ayyar":-2.1,"divcheh":-1.6,"kamandar":-1.8,"kaveh":-0.3,"zanbur":0.4,"tir":-1.4,"pahlavan":0.7,"arash":-2.4,"gordafarid":-0.4,"baran":-2.1,"atash":-2.6,"borj":-0.4,"gav":-3.4,"savar":-0.5,"sarbaz":-1.5,"azhdaha":-0.2,"pari":-2.2,"hakim":-2.9,"simorgh":-0.9,"gerdbad":-2.1,"yakh":-3,"manjanigh":-1.9,"div":-2.9,"rostam":-0.9},"zanbur":{"ayyar":-1.8,"divcheh":-1.6,"kamandar":-2.4,"kaveh":-2.9,"zanbur":-2.3,"tir":-1.3,"pahlavan":-2.6,"arash":-3.2,"gordafarid":-3.7,"baran":-2.3,"atash":-3.3,"borj":-1.8,"gav":-4,"savar":-4.2,"sarbaz":-1.9,"azhdaha":-2.4,"pari":-3.4,"hakim":-4,"simorgh":-2.4,"gerdbad":-2.3,"yakh":-3.3,"manjanigh":-3.3,"div":-4.4,"rostam":-5.1},"pahlavan":{"ayyar":-0.2,"divcheh":-0.8,"kamandar":-1,"kaveh":0.8,"zanbur":1.3,"tir":-0.9,"pahlavan":1.1,"arash":-2.2,"gordafarid":0.5,"baran":-2,"atash":-2.4,"borj":0.4,"gav":-2.5,"savar":0.4,"sarbaz":0.8,"azhdaha":0.4,"pari":-1.9,"hakim":-2.7,"simorgh":-0.4,"gerdbad":-1.9,"yakh":-3.2,"manjanigh":-1.7,"div":-2.4,"rostam":0.1},"arash":{"ayyar":4.3,"divcheh":4.6,"kamandar":4.2,"kaveh":2.8,"zanbur":3.7,"tir":0.2,"pahlavan":4.3,"arash":3.1,"gordafarid":3.8,"baran":-0.6,"atash":2.1,"borj":2.6,"gav":-0.8,"savar":3.1,"sarbaz":2.5,"azhdaha":2.4,"pari":3.1,"hakim":2.7,"simorgh":1.5,"gerdbad":-1.5,"yakh":-1.4,"manjanigh":1.5,"div":-0.9,"rostam":3.4},"gordafarid":{"ayyar":0.4,"divcheh":-0.7,"kamandar":-0.5,"kaveh":0.8,"zanbur":2.2,"tir":-1.2,"pahlavan":2.6,"arash":-3,"gordafarid":2.3,"baran":-2.2,"atash":-2,"borj":2.8,"gav":-0.5,"savar":1.9,"sarbaz":3.3,"azhdaha":0.7,"pari":-1.8,"hakim":-2.8,"simorgh":0,"gerdbad":-2.3,"yakh":-2.6,"manjanigh":-0.9,"div":-0.6,"rostam":2.8},"gav":{"ayyar":3.6,"divcheh":0.3,"kamandar":0.1,"kaveh":1.8,"zanbur":3.2,"tir":-1.5,"pahlavan":2.7,"arash":-1.1,"gordafarid":2.7,"baran":-2.4,"atash":-2.9,"borj":2.5,"gav":3.5,"savar":5.2,"sarbaz":3.4,"azhdaha":0.5,"pari":-0.6,"hakim":-1.8,"simorgh":-0.4,"gerdbad":-1.8,"yakh":-2.3,"manjanigh":-1.2,"div":2.7,"rostam":4.5},"savar":{"ayyar":1.3,"divcheh":-0.3,"kamandar":-1.3,"kaveh":1.2,"zanbur":1.6,"tir":-1.4,"pahlavan":1.5,"arash":-3,"gordafarid":1.7,"baran":-2.3,"atash":-2,"borj":2.7,"gav":-0.4,"savar":2,"sarbaz":2.8,"azhdaha":1,"pari":-1.7,"hakim":-3,"simorgh":0,"gerdbad":-2.4,"yakh":-2.2,"manjanigh":-1.6,"div":-0.5,"rostam":2.5},"azhdaha":{"ayyar":-2,"divcheh":-2,"kamandar":-2.8,"kaveh":-3,"zanbur":-1.7,"tir":-1.5,"pahlavan":-2.9,"arash":-2.9,"gordafarid":-3.3,"baran":-2.5,"atash":-2.9,"borj":-1,"gav":-3.5,"savar":-3.3,"sarbaz":-2.1,"azhdaha":-1.3,"pari":-3.2,"hakim":-3.7,"simorgh":-2,"gerdbad":-2.7,"yakh":-3.4,"manjanigh":-2.8,"div":-3.7,"rostam":-4},"pari":{"ayyar":-0.3,"divcheh":-0.3,"kamandar":-0.3,"kaveh":-0.7,"zanbur":-1,"tir":-1.1,"pahlavan":-0.6,"arash":-1.6,"gordafarid":-0.9,"baran":-2.1,"atash":-2.5,"borj":-1.2,"gav":-3.7,"savar":-1,"sarbaz":-0.7,"azhdaha":-1.6,"pari":-1.4,"hakim":-1.6,"simorgh":-1.8,"gerdbad":-1.9,"yakh":-3.1,"manjanigh":-2.1,"div":-3.7,"rostam":-1.2},"hakim":{"ayyar":-0.9,"divcheh":-0.7,"kamandar":-1,"kaveh":-0.3,"zanbur":-1.6,"tir":-1.3,"pahlavan":0.3,"arash":-1,"gordafarid":-0.5,"baran":-1.6,"atash":-1.9,"borj":-0.9,"gav":-4.3,"savar":-0.5,"sarbaz":-0.2,"azhdaha":-1.1,"pari":-1.4,"hakim":-1.4,"simorgh":-1.5,"gerdbad":-1.9,"yakh":-3.1,"manjanigh":-1.6,"div":-4.1,"rostam":-0.7},"simorgh":{"ayyar":-1.4,"divcheh":-1.9,"kamandar":-2,"kaveh":-2.4,"zanbur":-0.4,"tir":-0.7,"pahlavan":-2.2,"arash":-1.9,"gordafarid":-2.5,"baran":-1.6,"atash":-1.3,"borj":1.1,"gav":-2.6,"savar":-2.6,"sarbaz":-1.2,"azhdaha":0,"pari":-2.8,"hakim":-2.9,"simorgh":-0.9,"gerdbad":-2,"yakh":-2.6,"manjanigh":-2.4,"div":-3.1,"rostam":-3.3},"div":{"ayyar":1.8,"divcheh":0.4,"kamandar":0.4,"kaveh":-0.1,"zanbur":1.1,"tir":-1.7,"pahlavan":-0.2,"arash":-0.3,"gordafarid":0.2,"baran":-2.6,"atash":-3.3,"borj":-1.1,"gav":-0.9,"savar":0.8,"sarbaz":-0.3,"azhdaha":-0.8,"pari":-0.1,"hakim":-0.6,"simorgh":-1.4,"gerdbad":-2.8,"yakh":-3.2,"manjanigh":-2.8,"div":-1.7,"rostam":-0.1},"rostam":{"ayyar":-2.1,"divcheh":-1.3,"kamandar":-2.2,"kaveh":-0.2,"zanbur":2.8,"tir":-1.5,"pahlavan":-0.4,"arash":-2.5,"gordafarid":-0.6,"baran":-2.3,"atash":-2.8,"borj":-0.1,"gav":-2.9,"savar":-0.8,"sarbaz":-1.5,"azhdaha":-0.2,"pari":-1.6,"hakim":-2.3,"simorgh":-0.8,"gerdbad":-2.6,"yakh":-2.4,"manjanigh":-2.6,"div":-3,"rostam":-0.7}};
  function AI(b, pl, lvl) {
    this.b = b; this.pl = pl; this.side = pl % 2; this.lvl = lvl | 0; this.P = LV[lvl] || LV[0];
    this.r = rng((b.seed ^ [0xFACE, 0xBEEF, 0xC0DE, 0xD00D][pl]) >>> 0);
    this.next = 50 + Math.floor(this.r() * 40);
    this.mode = 0;   // ۰ دفاع/انتظار، ۱ یورش
  }
  var AP = AI.prototype;
  AP.Y = function (y) { return this.side === 1 ? y : AH - y; };
  AP.put = function (slot, x, yp) {
    var b = this.b, x10 = Math.round(Math.max(0.6, Math.min(AW - 0.6, x)) * 10), y10 = Math.round(Math.max(0.6, Math.min(AH - 0.6, this.Y(yp))) * 10);
    if (this.pl === 0) { var ok = b.play(0, slot, x10, y10); if (ok) b.log.pop(); return ok; }
    return b.play(this.pl, slot, x10, y10);
  };
  AP.lv = function (key) { return lvOf(this.b.levels[this.pl], key); };
  AP.tick = function () {
    var b = this.b, P = this.P; if (b.tick < this.next) return;
    this.next = b.tick + P.think + Math.floor(this.r() * P.jit);
    var me = this.side, foe = 1 - me, f = b.farr[this.pl] / FU, ff = b.farr[foe] / FU;
    var th = [[], []], val = [0, 0], own = [0, 0], ownU = [[], []], i, e, yp, L;
    for (i = 0; i < b.ents.length; i++) {
      e = b.ents[i]; if (e.c.kind !== 'unit' || e.hp <= 0) continue;
      yp = this.Y(e.y); L = e.x < 9 ? 0 : 1;
      var v = e.c.cost / (e.c.count || 1) * (0.35 + 0.65 * e.hp / e.max);
      if (e.side === foe) { if (yp > 21) continue; th[L].push(e); val[L] += v; }
      else { if (yp < 19) own[L] += v; ownU[L].push(e); }
    }
    var need = [0, 0];
    for (L = 0; L < 2; L++) need[L] = val[L] - own[L] * 0.9 - (b.towers[me][L].hp > 0 ? 1.6 : 0.6);
    var Ln = need[0] >= need[1] ? 0 : 1;
    if (th[Ln].length && need[Ln] > 0.3) {
      if (this.defend(th[Ln], Ln, f, need[Ln])) return;
      var deep = 99; for (i = 0; i < th[Ln].length; i++) deep = Math.min(deep, this.Y(th[Ln][i].y));
      if (deep < 15) return;
    }
    if (P.spl && this.spellValue(f)) return;
    if (P.sup && this.support(f, ff)) return;
    // تنبیه: حریف فرّ ندارد ⇒ حمله در خط مقابل
    var punish = P.read > 0.5 && ff < 3 && f >= 5;
    var pushAt = b.tick >= DOUBLE_AT ? Math.min(P.push, P.pd || 7) : P.push;
    if (f >= pushAt || punish) this.push(f, punish);
  };
  AP.place = function (slot, c, g, L) {
    var P = this.P, nz = (this.r() - 0.5) * P.noise, cx = g.x, cy = this.Y(g.y);
    if (c.kind === 'spell') return this.put(slot, cx + nz, cy - 0.8 + nz * 0.5);
    if (c.kind === 'building') {
      // برج‌کوب‌ها را به وسط بکش
      return this.put(slot, 9 + (L ? 1.4 : -1.4), 10.2) || this.put(slot, 9 + (L ? 3 : -3), 9.5);
    }
    var yp;
    if (c.range > 3) yp = Math.max(1.5, Math.min(11.5, cy - 4.5));
    else if (g.bOnly === g.n && c.tgt !== 'building') yp = Math.max(1.5, Math.min(14.2, cy - 1.2));     // جلوی برج‌کوب
    else yp = Math.max(1.5, Math.min(14.2, cy - 2.4));
    var xx = Math.max(1, Math.min(17, cx + nz));
    // کشاندن برج‌کوب با یگان: کمی به سمت وسط
    if (g.bOnly === g.n) xx = Math.max(1, Math.min(17, cx + (L ? -2.2 : 2.2)));
    return this.put(slot, xx, yp) || this.put(slot, L ? 13 : 5, 9) || this.put(slot, 9, 8);
  };
  AP.defend = function (T, L, f, need) {
    var b = this.b, P = this.P, hand = b.hand[this.pl], g = groupInfo(T), best = -1, bs = -2.5, i, key, c;
    for (i = 0; i < 4; i++) {
      key = hand[i]; c = CARDS[key]; if (!c || c.cost > f) continue;
      var s = 0;
      if (c.kind === 'spell') {
        if (key === 'nushdaru' || key === 'khashm') continue;
        var cnt = 0, v = 0, rad = c.radius || 1.5, lv = this.lv(key), dmg = (c.dmg || 0) * LVM[lv] * (c.waves || 1);
        for (var j = 0; j < T.length; j++) { var dx = T[j].x - g.x, dy = T[j].y - g.y; if (dx * dx + dy * dy <= rad * rad) { cnt++; var kill = T[j].hp + T[j].sh <= dmg; v += T[j].c.cost / (T[j].c.count || 1) * (kill ? 1 : 0.4); } }
        if (key === 'yakh' || key === 'gerdbad') v *= 0.7;
        if (key === 'tir') v = g.small >= 2 ? v * 1.2 : v * 0.6;
        s = v - c.cost * 0.85 + (cnt >= 3 ? 1 : 0);
        if (s < 0.3) s = -9;
      } else {
        var mu = P.match ? matchup(c, this.lv(key), g) : 1 + this.r() * 2;
        s = Math.min(4, mu) * 1.6;
        if (c.kind === 'building' && g.bOnly) s += 3;
        s -= Math.max(0, c.cost - need - 1.2) * 0.8;
        s -= c.cost * 0.25;
      }
      if (P.tbl) { var tw = 0, ts = 0; for (var tj = 0; tj < T.length; tj++) { var tu = T[tj], row = CT[tu.key]; if (!row || row[key] == null) continue; var tv = tu.c.cost / (tu.c.count || 1) * (0.35 + 0.65 * tu.hp / tu.max); ts += row[key] * tv; tw += tv; }
        if (tw > 0) { var tsc = ts / tw; s = s * 0.5 + tsc * P.tbl; } }
      s += (this.r() - 0.5) * (1 - P.smart) * 8;
      if (s > bs) { bs = s; best = i; }
    }
    if (best < 0) return false;
    return this.place(best, CARDS[hand[best]], g, L);
  };
  AP.spellValue = function (f) {
    var b = this.b, hand = b.hand[this.pl], foe = 1 - this.side;
    for (var i = 0; i < 4; i++) {
      var key = hand[i], c = CARDS[key]; if (c.kind !== 'spell' || c.cost > f || !c.dmg) continue;
      var lv = this.lv(key), dmg = c.dmg * LVM[lv] * (c.waves || 1), rad = c.radius || 1.2;
      // پایان دادن به برج
      for (var j = 0; j < 3; j++) { var t = b.towers[foe][j]; if (t.hp > 0 && t.hp <= dmg * 0.35 && (j < 2 || !t.sleep || b.crowns[this.side] > 0)) return this.put(i, t.x, this.Y(t.y) + (c.line ? (this.side ? -6 : -6) : 0)); }
      // دسته‌ی ارزشمند دشمن کنار برجش (مثلاً کمانداران پشت تانک)
      if (key === 'tir' || key === 'gerdbad') continue;
      if (key === 'yakh') { for (j = 0; j < 3; j++) { var tw = b.towers[foe][j]; if (tw.hp <= 0) continue; var near = 0; for (var q2 = 0; q2 < b.ents.length; q2++) { var u2 = b.ents[q2]; if (u2.side !== this.side || u2.c.kind !== 'unit') continue; var ddx = u2.x - tw.x, ddy = u2.y - tw.y; if (ddx * ddx + ddy * ddy < 9) near += u2.c.cost / (u2.c.count || 1); } if (near >= 3.5) return this.put(i, tw.x, this.Y(tw.y) + (this.side ? 1 : 1)); } continue; }
      var best = null, bv = 0;
      for (j = 0; j < b.ents.length; j++) {
        var e = b.ents[j]; if (e.side !== foe || e.c.kind !== 'unit' || e.dep > 0) continue;
        var v = 0;
        for (var q = 0; q < b.ents.length; q++) { var o = b.ents[q]; if (o.side !== foe || o.hp <= 0) continue; var dx = o.x - e.x, dy = o.y - e.y; if (dx * dx + dy * dy > rad * rad) continue; v += o.c.kind === 'tower' ? dmg * 0.35 / 400 : o.c.cost / (o.c.count || 1) * (o.hp + o.sh <= dmg ? 1 : 0.35); }
        if (v > bv) { bv = v; best = e; }
      }
      if (best && bv >= c.cost * (this.P.splk || 1) + 1.2 && this.r() < 0.4 + this.P.smart * 0.6) return this.put(i, best.x, this.Y(best.y));
    }
    return false;
  };
  AP.support = function (f, ff) {
    var b = this.b, hand = b.hand[this.pl], tank = null, i;
    if (f < 3) return false;
    for (i = 0; i < b.ents.length; i++) {
      var e = b.ents[i]; if (e.side !== this.side || e.c.kind !== 'unit' || e.max < 800) continue;
      var yp = this.Y(e.y); if (yp > 9 && yp < 25 && e.hp > e.max * 0.35) { tank = e; break; }
    }
    if (!tank) return false;
    var typ = this.Y(tank.y), best = -1, bs = -1;
    for (i = 0; i < 4; i++) {
      var key = hand[i], c = CARDS[key]; if (!c || c.cost > f) continue;
      var s = 0;
      if (key === 'nushdaru') s = (typ > 17 && tank.hp < tank.max * 0.6) ? 5 : -9;
      else if (key === 'khashm') s = typ > 18 ? 4.5 : -9;
      else if (c.kind === 'spell' || c.kind === 'building') s = -9;
      else if (c.range > 2 || c.fly) s = 3;
      else if (c.hp > 1400) s = -1;
      else s = 1.2;
      if (ff < 3) s += 1;
      s += this.r() * 1.5;
      if (s > bs) { bs = s; best = i; }
    }
    if (best < 0 || bs < 1.5) return false;
    var cc = CARDS[hand[best]];
    if (cc.kind === 'spell') return this.put(best, tank.x, typ + 0.8);
    return this.put(best, tank.x, Math.min(14.2, typ - 1.8)) || this.put(best, tank.x, 13.5);
  };
  AP.push = function (f, punish) {
    var b = this.b, hand = b.hand[this.pl], foe = b.towers[1 - this.side], foeSide = 1 - this.side;
    var L;
    // خطی که حریف در آن یگان کمتری دارد یا برجش ضعیف‌تر است
    var fu = [0, 0]; for (var i = 0; i < b.ents.length; i++) { var e = b.ents[i]; if (e.side === foeSide && e.c.kind === 'unit') fu[e.x < 9 ? 0 : 1] += e.c.cost / (e.c.count || 1); }
    if (foe[0].hp <= 0 && foe[1].hp > 0) L = 0; else if (foe[1].hp <= 0 && foe[0].hp > 0) L = 1;
    else { var sc0 = foe[0].hp + fu[0] * 150, sc1 = foe[1].hp + fu[1] * 150; L = sc0 < sc1 - 120 ? 0 : sc1 < sc0 - 120 ? 1 : (this.r() < 0.5 ? 0 : 1); }
    var lx = BR[L];
    var order = ['div', 'rostam', 'gav', 'savar', 'gordafarid', 'pahlavan', 'sarbaz', 'manjanigh'];
    for (var o = 0; o < order.length; o++) for (i = 0; i < 4; i++) {
      if (hand[i] !== order[o] || CARDS[hand[i]].cost > f) continue;
      var c = CARDS[hand[i]];
      if (c.kind === 'building') { if (hand[i] === 'manjanigh') return this.put(i, 9 + (L ? 2 : -2), 11.5); return this.put(i, lx + (L ? -1.5 : 1.5), 12.5); }
      if (c.jump || punish) return this.put(i, lx, 14.2);
      if (hand[i] === 'div' || hand[i] === 'rostam') return this.put(i, lx + (L ? -1.2 : 1.2), 9.5);
      return this.put(i, lx, 14.0);
    }
    if (f >= 9.5 || punish) {
      var cheap = -1, cc = 99;
      for (i = 0; i < 4; i++) { var cd = CARDS[hand[i]]; if (cd.kind === 'unit' && cd.cost < cc) { cc = cd.cost; cheap = i; } }
      if (cheap >= 0) return this.put(cheap, lx + (L ? -1.5 : 1.5), punish ? 13.5 : 3.0);
    }
    return false;
  };

  // ---------- عکس فوری و بازپخش ----------
  function entOut(e) { var o = {}; for (var kk in e) if (kk !== 'c') o[kk] = e[kk]; return o; }
  B.snap = function () {
    return JSON.stringify({ v: VERSION, seed: this.seed, tick: this.tick, nid: this.nid, lvl: this.lvl, levels: this.levels, towerLv: this.towerLv,
      ents: this.ents.map(entOut), towers: this.towers.map(function (a) { return a.map(entOut); }),
      proj: this.proj, spells: this.spells.map(entOut), decks: this.decks, played: this.played,
      farr: this.farr, fm: this.fm || 1, sd: this.sd || 0, crowns: this.crowns, over: this.over, winner: this.winner, ot: this.ot,
      hand: this.hand, queue: this.queue, logN: this.log.length, stat: this.stat, hero: this.hero || null,
      ai: this.ai.map(function (a) { return a ? { side: a.side, pl: a.pl, lvl: a.lvl, s: a.r.s, next: a.next, mode: a.mode } : null; }), np: this.np || 2 });
  };
  function entIn(o) { o.c = CARDS[o.key] || TW[o.key] || HCARD[o.key]; return o; }
  function restore(str) {
    var o = JSON.parse(str); if (o.v !== VERSION) return null;
    var b = Object.create(B), i;
    for (var kk in o) if (kk !== 'ents' && kk !== 'towers' && kk !== 'spells' && kk !== 'ai' && kk !== 'logN' && kk !== 'v') b[kk] = o[kk];
    b.ents = o.ents.map(entIn); b.byId = {};
    for (i = 0; i < b.ents.length; i++) b.byId[b.ents[i].id] = b.ents[i];
    b.towers = o.towers.map(function (a) { return a.map(function (t) { return b.byId[t.id] || entIn(t); }); });
    b.spells = o.spells.map(function (sp) { sp.c = CARDS[sp.k]; return sp; });
    b.ev = []; b.sides = [[], []];
    b.log = []; for (i = 0; i < o.logN; i++) b.log.push(0);
    b.ai = o.ai.map(function (a) { if (!a) return null; var x = Object.create(AP); x.b = b; x.side = a.side; x.pl = a.pl != null ? a.pl : a.side; x.lvl = a.lvl; x.P = LV[a.lvl] || LV[0]; x.r = rng(a.s); x.next = a.next; x.mode = a.mode; return x; });
    return b;
  }
  function validInputs(inputs) {
    if (!Array.isArray(inputs) || inputs.length > MAXIN) return false;
    var last = -1;
    for (var i = 0; i < inputs.length; i++) {
      var q = inputs[i];
      if (!Array.isArray(q) || q.length !== 4) return false;
      for (var j = 0; j < 4; j++) if (typeof q[j] !== 'number' || q[j] % 1 !== 0) return false;
      if (q[0] < last || q[0] < 0) return false;
      last = q[0];
    }
    return true;
  }
  function chunk(b, inputs, budget) {
    var k2 = 0; while (k2 < inputs.length && inputs[k2][0] < b.tick) k2++;
    if (b.log.length !== k2) return { bad: 1 };
    var work = 0;
    while (!b.over && b.tick <= MATCH + OT + 2 && work < budget) {
      var cur = [];
      while (k2 < inputs.length && inputs[k2][0] === b.tick) cur.push(inputs[k2++]);
      b.step(cur);
      if (b.log.length < k2) return { bad: 1 };
      var n = b.ents.length; work += n + b.proj.length + n * n / 12 + 2;
    }
    if (b.over || b.tick > MATCH + OT + 2) { if (k2 < inputs.length) return { bad: 1 }; return { done: 1, res: b.result() }; }
    return { done: 0, tick: b.tick };
  }
  function replay(seed, opt, deck, inputs) {
    if (!validDeck(deck) || !validInputs(inputs)) return null;
    var o = {}; for (var kk in opt) o[kk] = opt[kk]; o.deck0 = deck;
    var b = new Battle(seed, o), r;
    do { r = chunk(b, inputs, 1e12); } while (!r.bad && !r.done);
    if (r.bad) return null;
    r.res.accepted = b.log.length; r.res.sent = inputs.length; r.res.stat = b.stat;
    return r.res;
  }

  root.KZ = {
    VERSION: VERSION, TPS: TPS, AW: AW, AH: AH, P0: P0, P1: P1, BR: BR, BRW: BRW, MATCH: MATCH, OT: OT, DOUBLE_AT: DOUBLE_AT, FU: FU, FMAX: FMAX, MAXLV: MAXLV, LVM: LVM,
    CARDS: CARDS, HEROES: HEROES, HKEYS: HKEYS, HCARD: HCARD, HERO_BACK: HERO_BACK, LV: LV, ORDER: ORDER, START_DECK: START_DECK, UNLOCK: UNLOCK, ARENA_T: ARENA_T, arenaOf: arenaOf, TW: TW, BOT: BOT, PSPD: PSPD,
    Battle: Battle, replay: replay, restore: restore, chunk: chunk, validInputs: validInputs, matchup: matchup, groupInfo: groupInfo,
    rng: rng, hashStr: hashStr, lvlOf: lvlOf, unlockedAt: unlockedAt, validDeck: validDeck, lvOf: lvOf
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
