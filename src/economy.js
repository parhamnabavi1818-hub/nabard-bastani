/* کارزار — اقتصاد: سکه، گوهر، صندوقچه‌ها، ارتقای کارت، سطح پهلوان، جاده‌ی جام، فروشگاه، مأموریت‌ها
 * منطق «خالص» است (فقط داده ⇒ داده) تا بعداً عیناً روی سرور اجرا شود و اقتصاد هم ضدتقلب شود.
 * تصادف فقط با بذر (rng قطعی موتور) — یک صندوقچه با یک بذر همیشه همان محتوا را می‌دهد.
 */
(function (root) {
  'use strict';
  var KZ = root.KZ;

  var ARENAS = [
    { fa: 'باغ ارم', t: 0, color: '#3fa34d' }, { fa: 'باغ فین', t: 100, color: '#2f8fb5' }, { fa: 'باغ دولت‌آباد', t: 300, color: '#c27a45' },
    { fa: 'باغ شاهزاده', t: 600, color: '#8a55c9' }, { fa: 'باغ عفیف‌آباد', t: 1000, color: '#d9a23a' }, { fa: 'باغ گلشن', t: 1500, color: '#d6455a' },
    { fa: 'باغ جهان‌نما', t: 2000, color: '#14a6a0' }, { fa: 'باغ پهلوان‌پور', t: 2500, color: '#6c7a89' }, { fa: 'باغ تخت', t: 3200, color: '#e9b949' }
  ];
  function arenaOf(t) { var a = 0; for (var i = 0; i < ARENAS.length; i++) if (t >= ARENAS[i].t) a = i; return a; }

  // صندوقچه‌ها: زمان باز شدن (ثانیه)، تعداد کارت و سکه در باغ اول، ضریب هر باغ، تضمین کمیاب/حماسی/افسانه‌ای
  var CHESTS = {
    choobi: { fa: 'صندوقچه‌ی چوبی', time: 15 * 60, cards: 4, gold: [12, 20], rare: 0, epic: 0, leg: 0, gems: 0, color: '#9a6a3c', gemCost: 0 },
    noqre: { fa: 'صندوقچه‌ی نقره‌ای', time: 3 * 3600, cards: 8, gold: [30, 45], rare: 1, epic: 0, leg: 0, gems: 0, color: '#b8c4cc', gemCost: 30 },
    tala: { fa: 'صندوقچه‌ی زرین', time: 8 * 3600, cards: 20, gold: [80, 120], rare: 2, epic: 0, leg: 0, gems: 0, color: '#e9b949', gemCost: 90 },
    gohar: { fa: 'صندوقچه‌ی گوهرنشان', time: 12 * 3600, cards: 40, gold: [200, 300], rare: 8, epic: 2, leg: 0, gems: 2, color: '#8a55c9', gemCost: 300 },
    shahi: { fa: 'صندوقچه‌ی شاهانه', time: 24 * 3600, cards: 1, gold: [0, 0], rare: 0, epic: 0, leg: 1, gems: 0, color: '#ff8a3d', gemCost: 500 },
    darafsh: { fa: 'صندوقچه‌ی درفش', time: 0, cards: 12, gold: [60, 90], rare: 2, epic: 0, leg: 0, gems: 4, color: '#14a6a0', gemCost: 0 },
    rayegan: { fa: 'صندوقچه‌ی رایگان', time: 0, cards: 3, gold: [10, 16], rare: 0, epic: 0, leg: 0, gems: 0, color: '#6fbf5a', gemCost: 0 }
  };
  // چرخه‌ی صندوقچه‌ی پیروزی (۴۰ تایی، بعد تکرار): بیشتر نقره‌ای، گاهی زرین، کمتر گوهرنشان و شاهانه
  var CYCLE = ('nnntnnntnnnnntngnnntnnnntnnnntnnnntnnnsg').split('').map(function (c) { return { n: 'noqre', t: 'tala', g: 'gohar', s: 'shahi' }[c]; });
  var ARENA_MULT = [1, 1.25, 1.5, 1.8, 2.1, 2.5, 2.9, 3.4, 4];

  // کارت لازم برای رفتن از سطح L به L+1 (اندیس L−1) بر اساس کمیابی
  var NEED = [
    [2, 4, 10, 20, 50, 100, 200, 400, 800, 1000],
    [2, 4, 10, 20, 50, 100, 200, 300, 400, 500],
    [2, 4, 8, 15, 30, 50, 80, 120, 160, 200],
    [1, 2, 4, 8, 12, 18, 25, 32, 40, 50]
  ];
  var GOLD = [5, 20, 50, 150, 400, 1000, 2000, 4000, 8000, 20000];
  var XPUP = [4, 5, 6, 10, 25, 50, 100, 200, 400, 600];
  // سطح پهلوان (سطح برج‌ها)
  var KING_XP = [20, 50, 100, 200, 400, 800, 1500, 3000, 5000, 8000, 12000, 18000];
  var KMAX = 13;
  var RAR_FA = ['معمولی', 'کمیاب', 'حماسی', 'افسانه‌ای'], RAR_COL = ['#9fd8d0', '#f0c85a', '#c89cf2', '#ff9a5a'];

  function rar(key) { return KZ.CARDS[key].rar || 0; }
  function poolBy(arena, r) {
    return KZ.ORDER.filter(function (k) { return rar(k) === r && (KZ.UNLOCK[k] || 0) <= ARENAS[arena].t; });
  }

  // ---------- نیم‌رخ تازه ----------
  function newProfile(now) {
    var cards = {};
    KZ.ORDER.forEach(function (k) { if ((KZ.UNLOCK[k] || 0) === 0) cards[k] = { lv: 1, n: 0 }; });
    return {
      v: 1, name: '', t: 0, best: 0, gold: 300, gems: 100, xp: 0, king: 1,
      cards: cards, deck: KZ.START_DECK.slice(), decks: [KZ.START_DECK.slice()], deckIx: 0,
      slots: [null, null, null, null], unlocking: -1, cycle: 0, chestSeed: (now % 100000) | 0,
      free: { at: now, n: 1 }, crown: { day: dayKey(now), n: 0, claimed: false },
      road: {}, quests: null, shop: null, stats: { games: 0, wins: 0, losses: 0, draws: 0, crowns: 0, towers: 0, threeCrown: 0 },
      seen: {}, created: now, hero: { t: 'yal', c: 0, a: 0 }
    };
  }
  // ---------- قهرمان شخصی: گونه (توانایی)، رنگ شنل، جنس زره (با سطح پهلوان باز می‌شود) ----------
  var HERO_COL = [{ fa: 'لاجوردی', c: '#2f5fd0' }, { fa: 'سرخ', c: '#c0392b' }, { fa: 'زمردی', c: '#1e9e6a' }, { fa: 'ارغوانی', c: '#7b3fb0' }, { fa: 'زعفرانی', c: '#e08a1e' }, { fa: 'شبرنگ', c: '#2a2a33' }, { fa: 'زرنگار (ویژه‌ی فصل)', c: '#d8a51e', ss: 1 }];
  var HERO_ARM = [{ fa: 'مفرغ', c: '#b87333', k: 1 }, { fa: 'سیمین', c: '#d9dee4', k: 2 }, { fa: 'زرین', c: '#f0c040', k: 4 }, { fa: 'پولاد سیاه', c: '#4a4f57', k: 6 }];
  function heroOf(P) { var h = P && P.hero; if (!h || !KZ.HEROES[h.t]) return { t: 'yal', c: 0, a: 0 }; return { t: h.t, c: Math.max(0, Math.min(HERO_COL.length - 1, h.c | 0)), a: Math.max(0, Math.min(HERO_ARM.length - 1, h.a | 0)) }; }
  function setHero(P, h) {
    if (!h || !KZ.HEROES[h.t]) return false; var c = h.c | 0, a = h.a | 0;
    if (c < 0 || c >= HERO_COL.length || a < 0 || a >= HERO_ARM.length || (P.king || 1) < HERO_ARM[a].k) return false;
    if (HERO_COL[c].ss && !(P.unl && P.unl['cape' + c])) return false;
    P.hero = { t: h.t, c: c, a: a }; return true;
  }
  function botHero(seed, king) { var a = 0; for (var i = HERO_ARM.length - 1; i >= 0; i--) if ((king || 1) >= HERO_ARM[i].k && ((seed >>> 11) % 3)) { a = i; break; } return { t: KZ.HKEYS[(seed >>> 2) % KZ.HKEYS.length], c: (seed >>> 6) % 6, a: a }; }
  // گزینه‌های نبرد برای هر دو سو (موتور فقط گونه را می‌خواند؛ رنگ‌ها برای نمایش)
  function heroOpts(h0, h1) { var o = {}; if (h0) { o.h0 = h0.t; o.hc0 = [h0.c, h0.a]; } if (h1) { o.h1 = h1.t; o.hc1 = [h1.c, h1.a]; } return o; }
  function dayKey(ms) { var d = new Date(ms + 3.5 * 3600000); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); }

  // ---------- صندوقچه ----------
  function chestContents(type, arena, seed) {
    var C = CHESTS[type], m = ARENA_MULT[arena] || 1, R = KZ.rng(seed | 0);
    var out = { gold: 0, gems: C.gems, cards: [] };
    out.gold = Math.round((C.gold[0] + R() * (C.gold[1] - C.gold[0])) * m);
    var total = Math.round(C.cards * m), add = function (k, n) { if (!k || n <= 0) return; for (var i = 0; i < out.cards.length; i++) if (out.cards[i].k === k) { out.cards[i].n += n; return; } out.cards.push({ k: k, n: n }); };
    var pick = function (r) { var p = poolBy(arena, r); if (!p.length) p = poolBy(arena, Math.max(0, r - 1)); return p[Math.floor(R() * p.length)]; };
    // تضمین‌ها
    var leg = C.leg, epic = Math.round(C.epic * m * 0.7) || C.epic, rare = Math.round(C.rare * m);
    // شانس بی‌تضمین
    if (!leg && R() < (type === 'gohar' ? 0.06 : type === 'tala' ? 0.015 : type === 'noqre' ? 0.004 : 0)) leg = 1;
    if (!epic && R() < (type === 'tala' ? 0.25 : type === 'noqre' ? 0.08 : type === 'darafsh' ? 0.15 : 0)) epic = 1;
    var left = total - leg - epic - rare;
    if (leg) add(pick(3), leg);
    if (epic) { var ek = pick(2); add(ek, epic); }
    if (rare) { var a = pick(1), b = pick(1), h = Math.ceil(rare / 2); add(a, h); add(b, rare - h); }
    // معمولی‌ها در ۲ یا ۳ دسته
    if (left > 0) { var g = left > 12 ? 3 : left > 3 ? 2 : 1, each = Math.floor(left / g); for (var i = 0; i < g; i++) add(pick(0), i === g - 1 ? left - each * (g - 1) : each); }
    out.cards.sort(function (x, y) { return rar(x.k) - rar(y.k) || y.n - x.n; });
    return out;
  }
  function applyContents(P, c) {
    P.gold += c.gold; P.gems += c.gems; var fresh = [];
    c.cards.forEach(function (x) { if (!P.cards[x.k]) { P.cards[x.k] = { lv: 1, n: x.n - 1 }; fresh.push(x.k); } else P.cards[x.k].n += x.n; });
    return fresh;
  }
  function nextChestType(P) { var t = CYCLE[P.cycle % CYCLE.length]; return t; }
  // پیروزی: صندوقچه در اولین جای خالی
  function awardWinChest(P) {
    var i = P.slots.indexOf(null); if (i < 0) return -1;
    var t = nextChestType(P); P.cycle++;
    P.slots[i] = { type: t, arena: arenaOf(P.t), seed: (P.chestSeed = (Math.imul(P.chestSeed + 1, 2654435761) >>> 0) % 2147483647), start: 0, end: 0 };
    return i;
  }
  function startUnlock(P, i, now) {
    var s = P.slots[i]; if (!s || s.end) return false;
    if (P.slots.some(function (x) { return x && x.end && x.end > now; })) return false;
    s.start = now; s.end = now + CHESTS[s.type].time * 1000; return true;
  }
  function chestState(s, now) { if (!s) return 'empty'; if (!s.end) return 'locked'; return now >= s.end ? 'ready' : 'unlocking'; }
  function gemsToOpen(s, now) { var left = s.end ? Math.max(0, s.end - now) / 1000 : CHESTS[s.type].time; return Math.max(1, Math.ceil(left / 360)); }
  function openSlot(P, i, now, useGems) {
    var s = P.slots[i]; if (!s) return null;
    var st = chestState(s, now);
    if (st !== 'ready') { if (!useGems) return null; var g = gemsToOpen(s, now); if (P.gems < g) return { err: 'گوهر کافی نیست' }; P.gems -= g; }
    var c = chestContents(s.type, s.arena, s.seed); var fresh = applyContents(P, c);
    P.slots[i] = null; return { type: s.type, c: c, fresh: fresh };
  }
  // صندوقچه‌ی رایگان: هر ۴ ساعت یکی، حداکثر ۲ در انبار
  var FREE_EVERY = 4 * 3600 * 1000;
  function freeState(P, now) { var n = P.free.n + Math.floor((now - P.free.at) / FREE_EVERY); if (n >= 2) return { n: 2, next: 0 }; return { n: n, next: P.free.at + (Math.floor((now - P.free.at) / FREE_EVERY) + 1) * FREE_EVERY - now }; }
  function openFree(P, now) {
    var fs = freeState(P, now); if (fs.n < 1) return null;
    var base = fs.n >= 2 ? now : P.free.at + Math.floor((now - P.free.at) / FREE_EVERY) * FREE_EVERY;
    P.free = { at: base, n: fs.n - 1 };
    var c = chestContents('rayegan', arenaOf(P.t), (P.chestSeed = (Math.imul(P.chestSeed + 7, 2654435761) >>> 0) % 2147483647));
    return { type: 'rayegan', c: c, fresh: applyContents(P, c) };
  }
  // صندوقچه‌ی درفش: با ۱۰ درفش در روز
  function crownState(P, now) { if (P.crown.day !== dayKey(now)) P.crown = { day: dayKey(now), n: 0, claimed: false }; return P.crown; }
  function openCrown(P, now) {
    var cs = crownState(P, now); if (cs.claimed || cs.n < 10) return null; cs.claimed = true;
    var c = chestContents('darafsh', arenaOf(P.t), (P.chestSeed = (Math.imul(P.chestSeed + 13, 2654435761) >>> 0) % 2147483647));
    return { type: 'darafsh', c: c, fresh: applyContents(P, c) };
  }

  // ---------- ارتقا ----------
  function upgradeInfo(P, key) {
    var c = P.cards[key]; if (!c) return null;
    var r = rar(key), L = c.lv;
    if (L >= KZ.MAXLV) return { max: true, lv: L, n: c.n };
    return { lv: L, n: c.n, need: NEED[r][L - 1], gold: GOLD[L - 1] * (r === 3 ? 2 : 1), xp: XPUP[L - 1], can: c.n >= NEED[r][L - 1] && P.gold >= GOLD[L - 1] * (r === 3 ? 2 : 1) };
  }
  function upgrade(P, key) {
    var u = upgradeInfo(P, key); if (!u || u.max || !u.can) return false;
    var c = P.cards[key]; c.n -= u.need; c.lv++; P.gold -= u.gold; P.ups = (P.ups | 0) + 1; addXP(P, u.xp); return true;
  }
  // تجربه‌ی هر نبرد: سطح حساب با بازی کردن بالا می‌رود و جان برج‌ها با سطح زیاد می‌شود
  function battleXP(P, r) { var c = (r && r.c && r.c[0]) | 0, x = r.w === 0 ? 12 + c * 3 : r.w === -1 ? 6 + c : 4 + c * 2, k0 = P.king; var up = addXP(P, x); return { xp: x, up: up, king: P.king, from: k0 }; }
  function addXP(P, x) {
    P.xp += x; var up = false;
    while (P.king < KMAX && P.xp >= KING_XP[P.king - 1]) { P.xp -= KING_XP[P.king - 1]; P.king++; up = true; P.gems += 10 + P.king * 2; }
    return up;
  }
  function deckLevels(P, deck) { var o = {}; (deck || P.deck).forEach(function (k) { o[k] = P.cards[k] ? P.cards[k].lv : 1; }); return o; }
  // سطح حریف ماشینی در هر باغ (کارت‌ها و برج‌ها) — نزدیک به سطح معمول بازیکن همان باغ
  function botLevels(arena, king) { var lv = Math.max(1, Math.min(KZ.MAXLV, 1 + Math.floor(arena * 1.1))); return { cards: lv, tower: Math.max(1, Math.min(KMAX, Math.round((lv + king) / 2))) }; }

  // ---------- جاده‌ی جام ----------
  var ROAD = [
    { t: 20, r: { gold: 100 } }, { t: 50, r: { chest: 'noqre' } }, { t: 100, r: { gems: 20 }, arena: 1 }, { t: 150, r: { gold: 250 } }, { t: 200, r: { chest: 'tala' } },
    { t: 300, r: { gems: 30 }, arena: 2 }, { t: 400, r: { gold: 500 } }, { t: 500, r: { chest: 'tala' } }, { t: 600, r: { gems: 50 }, arena: 3 }, { t: 800, r: { chest: 'gohar' } },
    { t: 1000, r: { gems: 60 }, arena: 4 }, { t: 1250, r: { gold: 1500 } }, { t: 1500, r: { chest: 'gohar' }, arena: 5 }, { t: 1750, r: { gems: 80 } }, { t: 2000, r: { chest: 'shahi' }, arena: 6 },
    { t: 2250, r: { gold: 3000 } }, { t: 2500, r: { chest: 'gohar' }, arena: 7 }, { t: 2850, r: { gems: 120 } }, { t: 3200, r: { chest: 'shahi' }, arena: 8 }
  ];
  function claimRoad(P, i) {
    var R = ROAD[i]; if (!R || P.best < R.t || P.road[i]) return null;
    P.road[i] = 1; var res = { r: R.r };
    if (R.r.gold) P.gold += R.r.gold; if (R.r.gems) P.gems += R.r.gems;
    if (R.r.chest) { var c = chestContents(R.r.chest, Math.max(arenaOf(R.t), 0), (P.chestSeed = (Math.imul(P.chestSeed + 19, 2654435761) >>> 0) % 2147483647)); res.open = { type: R.r.chest, c: c, fresh: applyContents(P, c) }; }
    return res;
  }

  // ---------- مسیر فصل: هر ۲۸ روز؛ امتیاز از نبرد (۵ + برد ۱۵ + هر درفش ۱۰) و مأموریت (۱۰) ----------
  var SEASON_LEN = 28 * 86400000, SEASON_EPOCH = Date.UTC(2026, 10, 27, 20, 30); // شنبه ۸ آذر ۱۴۰۵، ساعت ۰ تهران
  var SEASON_NAMES = ['یلدا', 'سده', 'اسفندگان', 'نوروز', 'اردیبهشتگان', 'خردادگان', 'تیرگان', 'امردادگان', 'شهریورگان', 'مهرگان', 'آبانگان', 'آذرگان', 'دی‌گان'];
  var PASS_N = 35, PASS_PTS = 90, PASS_BANK = 150, PASS_BANK_GOLD = 120;
  function seasonOf(now) { var id = Math.max(0, Math.floor((now - SEASON_EPOCH) / SEASON_LEN)); return { id: id, fa: 'فصل ' + SEASON_NAMES[id % SEASON_NAMES.length], start: SEASON_EPOCH + id * SEASON_LEN, end: SEASON_EPOCH + (id + 1) * SEASON_LEN }; }
  // پاداش پله‌ی t (۱..۳۵) در مسیر رایگان
  function passReward(t) {
    if (t === PASS_N) return { cape: 6, chest: 'shahi' };
    if (t % 10 === 0) return { chest: 'gohar' };
    if (t % 5 === 0) return { chest: 'tala' };
    switch (t % 4) {
      case 1: return { gold: 40 + t * 6 };
      case 2: return { chest: 'noqre' };
      case 3: return { gems: 4 + Math.floor(t / 5) * 2 };
      default: return { card: t < 20 ? 1 : 2, n: t < 20 ? 6 : 2 };
    }
  }
  function grantPass(P, rw, seed) {
    var res = { r: rw };
    if (rw.gold) P.gold += rw.gold; if (rw.gems) P.gems += rw.gems;
    if (rw.cape) { P.unl = P.unl || {}; P.unl['cape' + rw.cape] = 1; }
    if (rw.card != null) { var pool = poolBy(arenaOf(P.t), rw.card); if (!pool.length) pool = poolBy(arenaOf(P.t), 0); var R = KZ.rng(seed | 0), k = pool[Math.floor(R() * pool.length)]; var c = { gold: 0, gems: 0, cards: [{ k: k, n: rw.n }] }; res.open = { type: 'noqre', c: c, fresh: applyContents(P, c), card: 1 }; }
    if (rw.chest) { var cc = chestContents(rw.chest, arenaOf(P.t), seed); res.open = { type: rw.chest, c: cc, fresh: applyContents(P, cc) }; }
    return res;
  }
  function passSeed(P, t) { return (Math.imul((P.chestSeed | 0) + t * 31 + 3, 2654435761) >>> 0) % 2147483647; }
  function passState(P, now) {
    var S = seasonOf(now);
    if (!P.ss || P.ss.id !== S.id) {
      if (P.ss) { // پایان فصل: پله‌های رسیده‌ی برداشته‌نشده خودکار داده می‌شوند
        var got = 0, reach = Math.min(PASS_N, Math.floor(P.ss.pts / PASS_PTS));
        for (var t = 1; t <= reach; t++) if (!P.ss.cl[t]) { grantPass(P, passReward(t), passSeed(P, t + P.ss.id * 100)); got++; }
        var bk = Math.max(0, Math.floor((P.ss.pts - PASS_N * PASS_PTS) / PASS_BANK)) - (P.ss.bk | 0); if (bk > 0) P.gold += bk * PASS_BANK_GOLD;
        P.ssLast = { id: P.ss.id, pts: P.ss.pts, auto: got, tier: reach };
      }
      P.ss = { id: S.id, pts: 0, cl: {}, bk: 0 };
    }
    var st = P.ss, tier = Math.min(PASS_N, Math.floor(st.pts / PASS_PTS));
    return { S: S, pts: st.pts, tier: tier, inTier: tier >= PASS_N ? (st.pts - PASS_N * PASS_PTS) % PASS_BANK : st.pts % PASS_PTS, per: tier >= PASS_N ? PASS_BANK : PASS_PTS, cl: st.cl,
      bank: Math.max(0, Math.floor((st.pts - PASS_N * PASS_PTS) / PASS_BANK)) - (st.bk | 0) };
  }
  function passAdd(P, pts, now) { passState(P, now); P.ss.pts += pts; return pts; }
  function claimPass(P, t, now) {
    var st = passState(P, now);
    if (t === 0) { if (st.bank < 1) return null; P.ss.bk = (P.ss.bk | 0) + st.bank; var g = st.bank * PASS_BANK_GOLD; P.gold += g; return { r: { gold: g } }; }
    if (!(t >= 1 && t <= PASS_N) || t > st.tier || P.ss.cl[t]) return null;
    P.ss.cl[t] = 1; return grantPass(P, passReward(t), passSeed(P, t + P.ss.id * 100));
  }
  // ---------- نتیجه‌ی نبرد ----------
  function trophyDelta(won, draw, t) { if (draw) return 0; var a = arenaOf(t); return won ? 30 - Math.min(4, a) : -(a === 0 ? 10 : 18 + Math.min(6, a)); }
  function battleReward(P, r, stat, now) {
    var won = r.w === 0, draw = r.w === -1, out = { won: won, draw: draw };
    var d = trophyDelta(won, draw, P.t); var oldA = arenaOf(P.t);
    P.t = Math.max(0, P.t + d); if (P.t > P.best) P.best = P.t; out.dt = d;
    out.arenaUp = arenaOf(P.t) > oldA;
    P.stats.games++; if (won) P.stats.wins++; else if (draw) P.stats.draws++; else P.stats.losses++;
    P.stats.crowns += r.c[0]; P.stats.towers += r.c[0]; if (r.c[0] === 3) P.stats.threeCrown++;
    var cs = crownState(P, now); cs.n = Math.min(10, cs.n + r.c[0]); out.crowns = cs.n;
    if (won) { out.gold = Math.round((5 + 2 * arenaOf(P.t)) * (1 + r.c[0] * 0.15)); P.gold += out.gold; out.slot = awardWinChest(P); }
    questProgress(P, { games: 1, wins: won ? 1 : 0, crowns: r.c[0], dmg: stat ? Math.round(stat.dmg) : 0, spent: stat ? stat.spent : 0 }, now);
    out.sp = passAdd(P, 5 + (won ? 15 : 0) + r.c[0] * 10, now);
    return out;
  }

  // ---------- مأموریت‌های روزانه ----------
  var QUESTS = [
    { id: 'games', fa: '{n} نبرد انجام بده', n: [3, 5], gold: 60, gems: 0 },
    { id: 'wins', fa: '{n} نبرد را ببر', n: [1, 3], gold: 80, gems: 5 },
    { id: 'crowns', fa: '{n} درفش بگیر', n: [4, 8], gold: 70, gems: 3 },
    { id: 'dmg', fa: '{n} آسیب بزن', n: [6000, 12000], gold: 60, gems: 0 },
    { id: 'spent', fa: '{n} فرّ خرج کن', n: [60, 120], gold: 60, gems: 2 }
  ];
  function dailyQuests(P, now) {
    var d = dayKey(now); if (P.quests && P.quests.day === d) return P.quests;
    var R = KZ.rng(d ^ (P.chestSeed | 0)), ids = QUESTS.slice(), list = [];
    for (var i = 0; i < 3; i++) { var j = Math.floor(R() * ids.length), q = ids.splice(j, 1)[0], n = q.n[0] + Math.floor(R() * (q.n[1] - q.n[0] + 1)); if (q.id === 'dmg' || q.id === 'spent') n = Math.round(n / 10) * 10; list.push({ id: q.id, need: n, have: 0, done: false, claimed: false, gold: q.gold, gems: q.gems }); }
    P.quests = { day: d, list: list }; return P.quests;
  }
  function questProgress(P, add, now) { var Q = dailyQuests(P, now); Q.list.forEach(function (q) { if (q.claimed) return; q.have = Math.min(q.need, q.have + (add[q.id] || 0)); q.done = q.have >= q.need; }); }
  function questText(q) { var t = QUESTS.filter(function (x) { return x.id === q.id; })[0]; return t.fa.replace('{n}', faNum(q.need)); }
  function claimQuest(P, i, now) { var q = dailyQuests(P, now).list[i]; if (!q || !q.done || q.claimed) return false; q.claimed = true; P.gold += q.gold; P.gems += q.gems; addXP(P, 5); passAdd(P, 10, now); return true; }

  // ---------- فروشگاه روزانه ----------
  function shopToday(P, now) {
    var d = dayKey(now); if (P.shop && P.shop.day === d) return P.shop;
    var R = KZ.rng(d * 7 + (P.chestSeed | 0)), a = arenaOf(P.t), items = [];
    items.push({ kind: 'free', gold: 50 + a * 20, bought: false });
    for (var i = 0; i < 4; i++) {
      var r = i < 2 ? 0 : (i === 2 ? 1 : (R() < 0.5 ? 2 : 1)), pool = poolBy(a, r).filter(function (x) { return !items.some(function (it) { return it.k === x; }); }); if (!pool.length) continue;
      var k = pool[Math.floor(R() * pool.length)], n = [20, 6, 2, 1][r], price = [10, 100, 1000, 40000][r];
      items.push({ kind: 'card', k: k, n: n, price: n * price / ([20, 6, 2, 1][r]) * ([20, 6, 2, 1][r] === n ? 1 : 1) | 0, bought: false });
    }
    items.forEach(function (it) { if (it.kind === 'card') it.price = it.n * [10, 100, 1000, 40000][rar(it.k)] / (rar(it.k) === 0 ? 2 : 1); });
    P.shop = { day: d, items: items }; return P.shop;
  }
  function buyShop(P, i) {
    var it = P.shop && P.shop.items[i]; if (!it || it.bought) return false;
    if (it.kind === 'free') { P.gold += it.gold; it.bought = true; return true; }
    if (P.gold < it.price) return false; P.gold -= it.price; it.bought = true;
    if (!P.cards[it.k]) P.cards[it.k] = { lv: 1, n: it.n - 1 }; else P.cards[it.k].n += it.n; return true;
  }
  var GEM_CHESTS = [{ type: 'tala', gems: 160 }, { type: 'gohar', gems: 500 }, { type: 'shahi', gems: 800 }];
  var GOLD_PACKS = [{ gold: 1000, gems: 60 }, { gold: 10000, gems: 500 }, { gold: 100000, gems: 4500 }];
  function buyGemChest(P, i, now) { var g = GEM_CHESTS[i]; if (!g || P.gems < g.gems) return null; P.gems -= g.gems; var c = chestContents(g.type, arenaOf(P.t), (P.chestSeed = (Math.imul(P.chestSeed + 23, 2654435761) >>> 0) % 2147483647)); return { type: g.type, c: c, fresh: applyContents(P, c) }; }
  function buyGold(P, i) { var g = GOLD_PACKS[i]; if (!g || P.gems < g.gems) return false; P.gems -= g.gems; P.gold += g.gold; return true; }

  // ---------- رویداد هفتگی (هفته از شنبه، به وقت تهران) ----------
  // جام کم و زیاد نمی‌شود؛ تا ۳ برد در روز جایزه دارد؛ هر هفته قانون عوض می‌شود
  var EVENTS = [
    { id: 'farr3', fa: 'نبرد سه‌برابر فرّ', desc: 'فرّ از آغاز تا پایان سه‌برابر پر می‌شود؛ نبردی تند و پرهیجان!', opt: { fm: 3 }, color: '#8a55c9' },
    { id: 'rain', fa: 'باران فرّ', desc: 'با ۱۰ فرّ آغاز کن و فرّ دوبرابر پر می‌شود.', opt: { f0: 10, fm: 2 }, color: '#14a6a0' },
    { id: 'bakht', fa: 'سپاه بخت', desc: 'در هر نبرد، سپاهی تصادفی از کارت‌های خودت می‌گیری.', opt: {}, rnd: 1, color: '#d9822b' },
    { id: 'sudden', fa: 'مرگ ناگهانی', desc: 'نخستین درفش، برنده‌ی نبرد است! یک لغزش کافی است.', opt: { sd: 1 }, color: '#c0392b' },
    { id: 'steel', fa: 'برج‌های پولادین', desc: 'جان همه‌ی برج‌ها ۱٫۶ برابر است و فرّ دوبرابر؛ نبرد یورش‌های بزرگ.', opt: { thp: 1.6, fm: 2 }, color: '#6c7a89' },
    { id: 'mirror', fa: 'سپاه آینه‌ای', desc: 'حریف با همان سپاه تو می‌جنگد؛ فقط مهارت تعیین می‌کند!', opt: {}, mirror: 1, color: '#2f8fd0' }
  ]; // ترتیب: هفته‌ی کنونی (نمایه‌ی ۱) همان «باران فرّ» بماند
  var EV_WINS = 3;
  function tehDay(ms) { return Math.floor((ms + 3.5 * 3600000) / 86400000); }
  function eventOf(now) { var d = tehDay(now), w = Math.floor((d + 5) / 7), e = EVENTS[((w % EVENTS.length) + EVENTS.length) % EVENTS.length]; return { ev: e, week: w, ends: ((w + 1) * 7 - 5) * 86400000 - 3.5 * 3600000 }; }
  function eventState(P, now) { var d = dayKey(now); if (!P.evd || P.evd.day !== d) P.evd = { day: d, w: 0, g: 0 }; return P.evd; }
  function eventDeck(P, seed) { var own = KZ.ORDER.filter(function (k) { return P.cards[k]; }), R = KZ.rng(seed >>> 0), out = []; while (out.length < 8 && own.length) out.push(own.splice(Math.floor(R() * own.length), 1)[0]); return out.length === 8 ? out : P.deck.slice(); }
  function eventReward(P, r, now) {
    var won = r.w === 0, st = eventState(P, now), out = { won: won, draw: r.w === -1, dt: 0, event: 1 };
    st.g++; P.stats.games++; if (won) P.stats.wins++; else if (r.w === -1) P.stats.draws++; else P.stats.losses++;
    if (won && st.w < EV_WINS) { st.w++; out.gold = 25 + 10 * arenaOf(P.t) + r.c[0] * 5; P.gold += out.gold; if (st.w === EV_WINS) { out.gems = 10; P.gems += 10; } }
    out.evWins = st.w;
    questProgress(P, { games: 1, wins: won ? 1 : 0, crowns: r.c[0] }, now);
    out.sp = passAdd(P, 5 + (won ? 15 : 0) + r.c[0] * 10, now);
    return out;
  }
  // ---------- ۲ در برابر ۲ (با یار رایانه‌ای): بی‌جام؛ سه برد نخست هر روز سکه می‌دهد ----------
  var DUO_WINS = 3;
  function duoState(P, now) { var d = dayKey(now); if (!P.dud || P.dud.day !== d) P.dud = { day: d, w: 0, g: 0 }; return P.dud; }
  function duoReward(P, r, now) {
    var won = r.w === 0, st = duoState(P, now), out = { won: won, draw: r.w === -1, dt: 0, duo: 1 };
    st.g++; P.stats.games++; if (won) P.stats.wins++; else if (r.w === -1) P.stats.draws++; else P.stats.losses++;
    if (won && st.w < DUO_WINS) { st.w++; out.gold = 20 + 8 * arenaOf(P.t) + r.c[0] * 4; P.gold += out.gold; }
    out.duoWins = st.w;
    questProgress(P, { games: 1, wins: won ? 1 : 0, crowns: r.c[0] }, now);
    out.sp = passAdd(P, 5 + (won ? 15 : 0) + r.c[0] * 10, now);
    return out;
  }
  // ---------- نبرد گزینشی: ۸ دور، در هر دور از دو کارت یکی برای تو و دیگری برای حریف ----------
  var DRAFT_LV = 6, DRAFT_WINS = 3;
  function draftPairs(seed) {
    var R = KZ.rng((seed ^ 0xD8AF7) >>> 0), L = KZ.ORDER.slice();
    for (var i = L.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = L[i]; L[i] = L[j]; L[j] = t; }
    var out = []; for (i = 0; i < 8; i++) out.push([L[i * 2], L[i * 2 + 1]]); return out;
  }
  function draftDecks(seed, picks) {
    if (!Array.isArray(picks) || picks.length !== 8) return null; var P2 = draftPairs(seed), a = [], b = [];
    for (var i = 0; i < 8; i++) { var k = picks[i]; if (k !== 0 && k !== 1) return null; a.push(P2[i][k]); b.push(P2[i][1 - k]); }
    return [a, b];
  }
  function draftState(P, now) { var d = dayKey(now); if (!P.drd || P.drd.day !== d) P.drd = { day: d, w: 0, g: 0 }; return P.drd; }
  function draftReward(P, r, now) {
    var won = r.w === 0, st = draftState(P, now), out = { won: won, draw: r.w === -1, dt: 0, draft: 1 };
    st.g++; P.stats.games++; if (won) P.stats.wins++; else if (r.w === -1) P.stats.draws++; else P.stats.losses++;
    P.drs = P.drs || { cur: 0, best: 0 }; if (won) { P.drs.cur++; if (P.drs.cur > P.drs.best) P.drs.best = P.drs.cur; } else P.drs.cur = 0; out.streak = P.drs.cur;
    if (won && st.w < DRAFT_WINS) { st.w++; out.gold = 30 + 10 * arenaOf(P.t) + r.c[0] * 5; P.gold += out.gold; if (st.w === DRAFT_WINS) { out.gems = 8; P.gems += 8; } }
    out.draftWins = st.w;
    questProgress(P, { games: 1, wins: won ? 1 : 0, crowns: r.c[0] }, now);
    out.sp = passAdd(P, 5 + (won ? 15 : 0) + r.c[0] * 10, now);
    return out;
  }
  // ---------- صندوقچه‌ی قبیله: درفش‌های هفته‌ی همه‌ی یاران ⇒ پله؛ پایان هفته هر یارِ سهیم پاداش پله را می‌گیرد ----------
  var CCHEST_T = [20, 50, 100, 170, 260, 370, 500, 650, 820, 1000];
  function cchestTier(n) { var t = 0; for (var i = 0; i < CCHEST_T.length; i++) if (n >= CCHEST_T[i]) t = i + 1; return t; }
  function cchestReward(t) { return { gold: 60 * t, gems: t >= 5 ? t - 3 : 0, chest: t <= 3 ? 'noqre' : t <= 6 ? 'tala' : t <= 9 ? 'gohar' : 'shahi' }; }
  // هفته‌ی قبیله (از شنبه به وقت تهران) — همان شمارش سرور
  function clanWk(now) { return Math.floor((now + 3.5 * 3600000 + 5 * 86400000) / (7 * 86400000)); }

  // ---------- جام پهلوانی: ۱۲ برد پیش از ۳ باخت؛ هر روز یک ورود رایگان، بعد ۱۰ گوهر ----------
  var CH_WIN = 12, CH_LOSS = 3, CH_GEMS = 10, CH_LV = 9;
  function chState(P, now) {
    var d = dayKey(now); if (!P.ch) P.ch = { on: 0, w: 0, l: 0, best: 0, runs: 0, top: 0 };
    if (P.ch.fd !== d) { P.ch.fd = d; P.ch.free = 1; } return P.ch;
  }
  function chEnter(P, now) {
    var c = chState(P, now); if (c.on) return { err: 'یک جام نیمه‌کاره داری' };
    if (c.free) c.free = 0; else { if (P.gems < CH_GEMS) return { err: 'ورود دوباره ' + faNum(CH_GEMS) + ' گوهر می‌خواهد' }; P.gems -= CH_GEMS; }
    c.on = 1; c.w = 0; c.l = 0; c.runs = (c.runs | 0) + 1; return { ok: 1 };
  }
  // پاداش پایان جام بر پایه‌ی شمار بردها
  function chReward(w) {
    return { gold: 20 + w * w * 10, gems: w >= 6 ? (w - 5) * 3 : 0, chest: w >= CH_WIN ? 'shahi' : w >= 9 ? 'gohar' : w >= 6 ? 'tala' : w >= 3 ? 'noqre' : null };
  }
  // دشواری حریف با هر سه برد یک پله بالا می‌رود (نسبت به باغ خودت)
  function chFoe(P, w) { var a = arenaOf(P.t), bl = botLevels(a, P.king), up = Math.floor(w / 3); return { cards: Math.min(CH_LV, bl.cards + up), tower: Math.min(CH_LV, bl.tower + up), lvl: Math.min(5, KZ.lvlOf(P.t) + 1 + up) }; }
  function chLevels(P, deck) { var o = deckLevels(P, deck); for (var k in o) o[k] = Math.min(CH_LV, o[k]); return o; }
  function chEnd(P, now) {
    var c = chState(P, now); if (!c.on) return null;
    var w = c.w, rw = chReward(w), res = { w: w, l: c.l, r: rw };
    P.gold += rw.gold; P.gems += rw.gems;
    if (rw.chest) { var cc = chestContents(rw.chest, arenaOf(P.t), (P.chestSeed = (Math.imul(P.chestSeed + 29, 2654435761) >>> 0) % 2147483647)); res.open = { type: rw.chest, c: { gold: cc.gold + rw.gold, gems: cc.gems + rw.gems, cards: cc.cards }, fresh: applyContents(P, cc) }; }
    if (w > (c.best | 0)) c.best = w; if (w >= CH_WIN) c.top = (c.top | 0) + 1;
    chMonth(P, now); if (w > (c.mb | 0)) c.mb = w; res.mb = c.mb; res.badge = chBadge(c.mb);
    c.on = 0; c.last = { w: w, l: c.l, at: now }; return res;
  }
  function chResult(P, r, now) {
    var c = chState(P, now), won = r.w === 0, out = { won: won, draw: r.w === -1, dt: 0, ch: 1 };
    P.stats.games++; if (won) P.stats.wins++; else if (r.w === -1) P.stats.draws++; else P.stats.losses++;
    if (c.on) { if (won) c.w++; else c.l++; c.g = (c.g | 0) + 1; } // مساوی هم باخت است
    out.chW = c.w; out.chL = c.l;
    questProgress(P, { games: 1, wins: won ? 1 : 0, crowns: r.c[0] }, now);
    out.sp = passAdd(P, 5 + (won ? 15 : 0) + r.c[0] * 10, now);
    if (c.on && (c.w >= CH_WIN || c.l >= CH_LOSS)) out.chEnd = chEnd(P, now);
    return out;
  }

  // ---------- دسته‌های سپاه: ۵ سپاه ذخیره ----------
  var DECK_N = 5;
  function deckSync(P) { if (!Array.isArray(P.decks)) P.decks = []; while (P.decks.length < DECK_N) P.decks.push(null); P.decks.length = DECK_N; var ix = Math.max(0, Math.min(DECK_N - 1, P.deckIx | 0)); P.deckIx = ix; P.decks[ix] = P.deck.slice(); }
  function deckSel(P, ix) {
    ix = ix | 0; if (ix < 0 || ix >= DECK_N) return false; deckSync(P);
    var d = P.decks[ix]; if (d && KZ.validDeck(d) && d.every(function (k) { return P.cards[k]; })) P.deck = d.slice(); else P.decks[ix] = P.deck.slice();
    P.deckIx = ix; return true;
  }

  // ---------- بازارچه‌ی قبیله: خرید کارت با «مهر» (از اهدا و صندوقچه‌ی قبیله) ----------
  var MEHR_DON = [1, 5], CSHOP_N = [10, 3, 1, 1], CSHOP_COST = [6, 14, 30, 140];
  function clanShop(P, wk) {
    var R = KZ.rng(((wk * 2654435761) ^ ((P.created || 7) % 1000003)) >>> 0), own = function (r) { return KZ.ORDER.filter(function (k) { return P.cards[k] && rar(k) === r; }); }, items = [], used = {};
    var want = [0, 0, 1, 1, 2, 3];
    for (var i = 0; i < want.length; i++) {
      var r = want[i], pool = own(r).filter(function (k) { return !used[k]; }); if (!pool.length && r === 3) { r = 2; pool = own(2).filter(function (k) { return !used[k]; }); } if (!pool.length) continue;
      var k = pool[Math.floor(R() * pool.length)]; used[k] = 1; items.push({ k: k, n: CSHOP_N[r], cost: CSHOP_COST[r] });
    }
    if (!P.csh || P.csh.wk !== wk) P.csh = { wk: wk, b: {} };
    items.forEach(function (it, j) { it.bought = !!P.csh.b[j]; });
    return items;
  }
  function buyClanShop(P, wk, i) {
    var L = clanShop(P, wk), it = L[i | 0]; if (!it) return { err: 'این کالا نیست' };
    if (it.bought) return { err: 'این هفته خریده‌ای' }; if ((P.mehr | 0) < it.cost) return { err: 'مهر کافی نداری' };
    P.mehr -= it.cost; P.csh.b[i | 0] = 1; var c = { gold: 0, gems: 0, cards: [{ k: it.k, n: it.n }] }; applyContents(P, c); return { ok: 1, it: it };
  }

  // ---------- ماه خورشیدی (به وقت تهران) برای فصل جام پهلوانی ----------
  var JM_FA = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  function jalali(ms) {
    var d = new Date(ms + 3.5 * 3600000), gy = d.getUTCFullYear(), gm = d.getUTCMonth() + 1, gd = d.getUTCDate();
    var gdm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334], gy2 = gm > 2 ? gy + 1 : gy;
    var days = 355666 + 365 * gy + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + gdm[gm - 1];
    var jy = -1595 + 33 * Math.floor(days / 12053); days %= 12053; jy += 4 * Math.floor(days / 1461); days %= 1461;
    if (days > 365) { jy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
    var jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30), jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
    return { y: jy, m: jm, d: jd };
  }
  function monthKey(ms) { var j = jalali(ms); return j.y * 100 + j.m; }
  function monthFa(mk) { return JM_FA[(mk % 100) - 1] + ' ' + faNum(Math.floor(mk / 100)); }
  // پایان ماه: هر ماه در «جام پهلوانی» یک نشان، بر پایه‌ی بهترین جام همان ماه
  var CH_BADGES = [{ n: 3, k: 1, fa: 'مفرغین', ic: '🥉', col: '#c98a4b' }, { n: 6, k: 2, fa: 'سیمین', ic: '🥈', col: '#dfe6ee' }, { n: 9, k: 3, fa: 'زرین', ic: '🥇', col: '#ffd36b' }, { n: 12, k: 4, fa: 'پهلوان', ic: '🏆', col: '#ff9a5a' }];
  function chBadge(w) { var b = null; for (var i = 0; i < CH_BADGES.length; i++) if ((w | 0) >= CH_BADGES[i].n) b = CH_BADGES[i]; return b; }
  function chMonth(P, now) {
    var c = chState(P, now), mk = monthKey(now); if (c.mk === mk) return c;
    if (c.mk && chBadge(c.mb)) { if (!Array.isArray(P.chb)) P.chb = []; P.chb.push({ m: c.mk, b: c.mb | 0 }); if (P.chb.length > 24) P.chb = P.chb.slice(-24); }
    c.mk = mk; c.mb = 0; return c;
  }
  // قاب قهرمان: نخستین تالار هفته‌ی پیش، این هفته قاب زرین دارد
  function isChamp(P, now) { return !!(P && P.chc && P.chc.wk === clanWk(now) - 1); }

  // ---------- راه پهلوان: گام‌های نخستین برای تازه‌واردها ----------
  var GUIDE = [
    { id: 'name', fa: 'برای خودت نام پهلوانی بگذار', ic: '✍️', r: { gold: 50 } },
    { id: 'l2', fa: 'درس دوم: دفاع از برج', ic: '🛡️', r: { gold: 80 } },
    { id: 'l3', fa: 'درس سوم: قهرمان و فرّ', ic: '⚡', r: { gems: 10 } },
    { id: 'win', fa: 'سه نبرد را ببر', ic: '⚔', r: { chest: 'noqre' } },
    { id: 'up', fa: 'یک کارت را ارتقا بده', ic: '⬆️', r: { gold: 100 } },
    { id: 'clan', fa: 'به یک قبیله بپیوند', ic: '🏰', r: { gems: 15 } },
    { id: 'fr', fa: 'یک نبرد دوستانه با یار قبیله', ic: '🤺', r: { gold: 150 } },
    { id: 'ch', fa: 'یک نبرد در جام پهلوانی', ic: '🏆', r: { chest: 'tala' } }
  ];
  var GUIDE_ALL = { gems: 30 };
  function guideHas(P, id) {
    switch (id) {
      case 'name': return !!P.name;
      case 'l2': return !!((P.les | 0) & 4);
      case 'l3': return !!((P.les | 0) & 8);
      case 'win': return ((P.stats && P.stats.wins) | 0) >= 3;
      case 'up': return (P.ups | 0) > 0;
      case 'clan': return !!P.clan;
      case 'fr': return (P.frn | 0) > 0;
      case 'ch': return !!(P.ch && (P.ch.g | 0) > 0);
    }
    return false;
  }
  function guideState(P) {
    var got = P.gd | 0, list = GUIDE.map(function (g, i) { return { i: i, id: g.id, fa: g.fa, ic: g.ic, r: g.r, have: guideHas(P, g.id), got: !!(got & (1 << i)) }; });
    var n = list.filter(function (x) { return x.got; }).length;
    return { list: list, n: n, all: n === GUIDE.length, done: !!P.gdAll, next: list.filter(function (x) { return !x.got; })[0] || null };
  }
  function lessonDone(P, n) { n = n | 0; if (n !== 2 && n !== 3) return false; P.les = (P.les | 0) | (1 << n); return true; }
  function claimGuide(P, i, now) {
    var g = GUIDE[i | 0]; if (!g) return { err: 'این گام نیست' };
    var bit = 1 << (i | 0); if ((P.gd | 0) & bit) return { err: 'این پاداش را گرفته‌ای' };
    if (!guideHas(P, g.id)) return { err: 'این گام هنوز انجام نشده' };
    P.gd = (P.gd | 0) | bit; var res = { r: g.r };
    if (g.r.gold) P.gold += g.r.gold; if (g.r.gems) P.gems += g.r.gems;
    if (g.r.chest) { var c = chestContents(g.r.chest, arenaOf(P.t), (P.chestSeed = (Math.imul(P.chestSeed + 31, 2654435761) >>> 0) % 2147483647)); res.open = { type: g.r.chest, c: c, fresh: applyContents(P, c) }; }
    if (!P.gdAll && guideState(P).all) { P.gdAll = 1; P.gems += GUIDE_ALL.gems; res.all = GUIDE_ALL; }
    return res;
  }

  // ---------- جنگ قبیله‌ها: پنجشنبه و جمعه (به وقت تهران)؛ هر یار روزی ۴ یورش ----------
  var WAR_N = 4, WAR_DAYS = [5, 6]; // شنبه = ۰
  function weekDay(now) { return ((tehDay(now) + 5) % 7 + 7) % 7; }
  function warOn(now) { return WAR_DAYS.indexOf(weekDay(now)) >= 0; }
  function warId(now) { return clanWk(now); }
  function warStart(now) { var wk = clanWk(now); return (wk * 7 - 5 + 5) * 86400000 - 3.5 * 3600000; } // پنجشنبه‌ی همین هفته ساعت ۰ تهران
  function warEnd(now) { return warStart(now) + 2 * 86400000; }
  function warState(P, now) { var d = dayKey(now); if (!P.wrd || P.wrd.day !== d) P.wrd = { day: d, n: 0, pts: 0 }; return P.wrd; }
  function warPts(r) { var won = r.w === 0; return (won ? 3 : 0) + (r.c[0] | 0); }
  function warReward(P, r, now) {
    var won = r.w === 0, out = { won: won, draw: r.w === -1, dt: 0, war: 1 };
    P.stats.games++; if (won) P.stats.wins++; else if (r.w === -1) P.stats.draws++; else P.stats.losses++;
    P.stats.crowns += r.c[0]; if (r.c[0] === 3) P.stats.threeCrown++;
    var st = warState(P, now), pts = warPts(r); st.pts += pts; out.pts = pts; out.left = Math.max(0, WAR_N - st.n);
    P.wpt = (P.wpt | 0) + pts;
    if (won) { P.gold += 10 + r.c[0] * 5; out.gold = 10 + r.c[0] * 5; }
    questProgress(P, { games: 1, wins: won ? 1 : 0, crowns: r.c[0] }, now);
    out.sp = passAdd(P, 5 + (won ? 15 : 0) + r.c[0] * 10, now);
    return out;
  }
  // پاداش جنگ بر پایه‌ی رتبه‌ی قبیله (برای یارانی که دست‌کم یک یورش زده‌اند)
  var WAR_TIERS = [{ to: 1, fa: 'نخست', gold: 400, gems: 40, chest: 'gohar', wt: 100 }, { to: 3, fa: 'سه قبیله‌ی برتر', gold: 300, gems: 25, chest: 'tala', wt: 70 }, { to: 10, fa: 'ده قبیله‌ی برتر', gold: 200, gems: 15, chest: 'tala', wt: 45 }, { to: 1e9, fa: 'همراه جنگ', gold: 120, gems: 5, chest: 'noqre', wt: 25 }];
  function warTier(rank) { for (var i = 0; i < WAR_TIERS.length; i++) if (rank <= WAR_TIERS[i].to) return WAR_TIERS[i]; return WAR_TIERS[WAR_TIERS.length - 1]; }
  function warClaim(P, wp, rank, now) {
    var t = warTier(rank), res = { rank: rank, t: t };
    P.gold += t.gold; P.gems += t.gems; P.wrc = wp;
    var c = chestContents(t.chest, arenaOf(P.t), (P.chestSeed = (Math.imul(P.chestSeed + 37, 2654435761) >>> 0) % 2147483647));
    res.open = { type: t.chest, c: { gold: c.gold + t.gold, gems: c.gems + t.gems, cards: c.cards }, fresh: applyContents(P, c) };
    return res;
  }

  // ---------- آمار سپاه: نرخ برد هر کارت و هر سپاه (۱۲ سپاه اخیر) ----------
  function deckSig(deck) { return deck.slice().sort().join(','); }
  function deckStat(P, deck, won, now) {
    if (!Array.isArray(deck) || deck.length !== 8) return;
    if (!P.cst) P.cst = {}; deck.forEach(function (k) { var a = P.cst[k] || (P.cst[k] = [0, 0]); a[0]++; if (won) a[1]++; });
    if (!P.dst) P.dst = {}; var sg = deckSig(deck), d = P.dst[sg] || (P.dst[sg] = [0, 0, 0]); d[0]++; if (won) d[1]++; d[2] = now;
    var ks = Object.keys(P.dst); if (ks.length > 12) { ks.sort(function (a, b) { return P.dst[a][2] - P.dst[b][2]; }); delete P.dst[ks[0]]; }
  }

  function faNum(n) { return String(n).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }); }
  function fmtTime(ms) { var s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return faNum(h ? h + ' ساعت ' + (m ? m + ' دقیقه' : '') : m ? m + ' دقیقه' + (m < 10 && ss ? ' ' + ss + ' ثانیه' : '') : ss + ' ثانیه').trim(); }

  root.ECO = {
    ARENAS: ARENAS, CHESTS: CHESTS, CYCLE: CYCLE, NEED: NEED, GOLD: GOLD, KING_XP: KING_XP, KMAX: KMAX, RAR_FA: RAR_FA, RAR_COL: RAR_COL, ROAD: ROAD, GEM_CHESTS: GEM_CHESTS, GOLD_PACKS: GOLD_PACKS,
    arenaOf: arenaOf, newProfile: newProfile, HERO_COL: HERO_COL, DRAFT_LV: DRAFT_LV, DRAFT_WINS: DRAFT_WINS, draftPairs: draftPairs, draftDecks: draftDecks, draftState: draftState, draftReward: draftReward, CCHEST_T: CCHEST_T, cchestTier: cchestTier, cchestReward: cchestReward, DUO_WINS: DUO_WINS, duoState: duoState, duoReward: duoReward, seasonOf: seasonOf, passReward: passReward, passState: passState, passAdd: passAdd, claimPass: claimPass, PASS_N: PASS_N, PASS_PTS: PASS_PTS, PASS_BANK: PASS_BANK, PASS_BANK_GOLD: PASS_BANK_GOLD, HERO_ARM: HERO_ARM, heroOf: heroOf, setHero: setHero, botHero: botHero, heroOpts: heroOpts, dayKey: dayKey, chestContents: chestContents, applyContents: applyContents, awardWinChest: awardWinChest,
    startUnlock: startUnlock, chestState: chestState, gemsToOpen: gemsToOpen, openSlot: openSlot, freeState: freeState, openFree: openFree, crownState: crownState, openCrown: openCrown,
    upgradeInfo: upgradeInfo, upgrade: upgrade, addXP: addXP, deckLevels: deckLevels, botLevels: botLevels, claimRoad: claimRoad, battleReward: battleReward, battleXP: battleXP, trophyDelta: trophyDelta,
    dailyQuests: dailyQuests, questText: questText, claimQuest: claimQuest, shopToday: shopToday, buyShop: buyShop, buyGemChest: buyGemChest, buyGold: buyGold, faNum: faNum, fmtTime: fmtTime,
    EVENTS: EVENTS, EV_WINS: EV_WINS, eventOf: eventOf, eventState: eventState, eventDeck: eventDeck, eventReward: eventReward,
    clanWk: clanWk, CH_WIN: CH_WIN, CH_LOSS: CH_LOSS, CH_GEMS: CH_GEMS, CH_LV: CH_LV, chState: chState, chEnter: chEnter, chReward: chReward, chFoe: chFoe, chLevels: chLevels, chEnd: chEnd, chResult: chResult,
    DECK_N: DECK_N, deckSync: deckSync, deckSig: deckSig, deckStat: deckStat, WAR_N: WAR_N, weekDay: weekDay, warOn: warOn, warId: warId, warStart: warStart, warEnd: warEnd, warState: warState, warPts: warPts, warReward: warReward, WAR_TIERS: WAR_TIERS, warTier: warTier, warClaim: warClaim, jalali: jalali, monthKey: monthKey, monthFa: monthFa, CH_BADGES: CH_BADGES, chBadge: chBadge, chMonth: chMonth, isChamp: isChamp, GUIDE: GUIDE, GUIDE_ALL: GUIDE_ALL, guideHas: guideHas, guideState: guideState, lessonDone: lessonDone, claimGuide: claimGuide, deckSel: deckSel, MEHR_DON: MEHR_DON, clanShop: clanShop, buyClanShop: buyClanShop
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
