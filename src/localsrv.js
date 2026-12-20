// ساخته‌شده با tools/build-local.mjs — دستی ویرایش نکن
(function () {
var env = { CFG: { secret: (function () { var s = null; try { s = localStorage.getItem('kz3_lsec'); } catch (e) { }
  if (!s || s.length < 32) { var a = new Uint8Array(32); crypto.getRandomValues(a); s = Array.prototype.map.call(a, function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''); try { localStorage.setItem('kz3_lsec', s); } catch (e) { } }
  return s; })() } };
function addEventListener() { }
function cfg() {
  var e = (typeof env !== 'undefined' && env) ? env : (globalThis.env || {});
  var c = e.CFG || e.cfg || {};
  if (typeof c === 'string') { try { c = JSON.parse(c); } catch (x) { c = {}; } }
  if (!c.secret) c.secret = 'karzar3d-dev-secret-change-me';
  return c;
}
var enc = new TextEncoder();
function b64u(buf) { var s = typeof buf === 'string' ? buf : String.fromCharCode.apply(null, new Uint8Array(buf)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function unb64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return atob(s); }
var keyCache = {};
async function hmac(alg, secret, data) {
  var k = alg + secret;
  if (!keyCache[k]) keyCache[k] = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: { name: alg } }, false, ['sign']);
  return crypto.subtle.sign('HMAC', keyCache[k], enc.encode(data));
}
function json(o, status, extra) {
  var h = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*' };
  if (extra) for (var k in extra) h[k] = extra[k];
  return new Response(JSON.stringify(o), { status: status || 200, headers: h });
}
function err(msg, status) { return json({ error: msg }, status || 400); }

var MEM = {};
// فضای ابری آروان سازگار با S3: امضای نسخه‌ی ۴ (پیش‌فرض) با بازگشت خودکار به نسخه‌ی ۲
var S3MODE = null; // حالتی که کار کرد، در همین نمونه‌ی لبه به خاطر سپرده می‌شود
function hex(buf) { var a = new Uint8Array(buf), s = ''; for (var i = 0; i < a.length; i++) s += (a[i] < 16 ? '0' : '') + a[i].toString(16); return s; }
async function sha256hex(str) { return hex(await crypto.subtle.digest('SHA-256', enc.encode(str))); }
async function hmacRaw(key, data) {
  var k = await crypto.subtle.importKey('raw', typeof key === 'string' ? enc.encode(key) : key, { name: 'HMAC', hash: { name: 'SHA-256' } }, false, ['sign']);
  return crypto.subtle.sign('HMAC', k, enc.encode(data));
}
function S3(c) { this.c = c; this.host = c.bucket + '.' + (c.endpoint || 's3.ir-central1.arvanstorage.ir'); }
S3.prototype.url = function (key) { return 'https://' + this.host + '/' + key; };
S3.prototype.regionGuess = function () { var m = /s3\.([a-z0-9-]+)\./.exec(this.c.endpoint || 's3.ir-central1.'); return this.c.region || (m ? m[1] : 'us-east-1'); };
S3.prototype.headersV4 = async function (method, key, body, region) {
  var now = new Date(), amz = now.toISOString().replace(/[:-]|\.\d{3}/g, ''), day = amz.slice(0, 8);
  var ph = await sha256hex(body || '');
  var uri = '/' + key.split('/').map(encodeURIComponent).join('/');
  var canon = method + '\n' + uri + '\n\nhost:' + this.host + '\nx-amz-content-sha256:' + ph + '\nx-amz-date:' + amz + '\n\nhost;x-amz-content-sha256;x-amz-date\n' + ph;
  var scope = day + '/' + region + '/s3/aws4_request';
  var sts = 'AWS4-HMAC-SHA256\n' + amz + '\n' + scope + '\n' + await sha256hex(canon);
  var k = await hmacRaw('AWS4' + this.c.secret, day); k = await hmacRaw(k, region); k = await hmacRaw(k, 's3'); k = await hmacRaw(k, 'aws4_request');
  var sig = hex(await hmacRaw(k, sts));
  return { 'x-amz-date': amz, 'x-amz-content-sha256': ph, 'Authorization': 'AWS4-HMAC-SHA256 Credential=' + this.c.access + '/' + scope + ', SignedHeaders=host;x-amz-content-sha256;x-amz-date, Signature=' + sig };
};
S3.prototype.headersV2 = async function (method, key, type) {
  var date = new Date().toUTCString();
  var sts = method + '\n\n' + (type || '') + '\n' + date + '\n/' + this.c.bucket + '/' + key;
  var sig = await hmac('SHA-1', this.c.secret, sts);
  return { 'Date': date, 'Authorization': 'AWS ' + this.c.access + ':' + btoa(String.fromCharCode.apply(null, new Uint8Array(sig))) };
};
S3.prototype.req = async function (method, key, body) {
  var type = body ? 'application/json' : '';
  var modes = S3MODE ? [S3MODE] : ['v4:' + this.regionGuess(), 'v4:default', 'v4:us-east-1', 'v2'];
  var last = null;
  for (var i = 0; i < modes.length; i++) {
    var m = modes[i], h = m === 'v2' ? await this.headersV2(method, key, type) : await this.headersV4(method, key, body, m.slice(3));
    if (type) h['Content-Type'] = type;
    var r = await fetch(this.url(key), { method: method, headers: h, body: body || undefined });
    if (r.status === 403 || r.status === 400) { last = r; if (!S3MODE) continue; }
    if (r.ok || r.status === 404) S3MODE = m;
    return r;
  }
  return last;
};
S3.prototype.get = async function (key) {
  var r = await this.req('GET', key);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('s3 get ' + r.status);
  return r.json();
};
S3.prototype.put = async function (key, obj) {
  var r = await this.req('PUT', key, JSON.stringify(obj));
  if (!r.ok) throw new Error('s3 put ' + r.status);
};
var MemStore = { get: async function (k) { return MEM[k] ? JSON.parse(MEM[k]) : null; }, put: async function (k, o) { MEM[k] = JSON.stringify(o); } };
function db() { var c = cfg(); return (c.s3 && c.s3.bucket && c.s3.access) ? new S3(c.s3) : MemStore; }

// ---------- محدودیت نرخ ----------
var RL = {}, rlCount = 0;
function limited(ip, kind, max) {
  if (!ip) return false;
  var k = kind + ip, now = Date.now(), e = RL[k];
  if (++rlCount > 20000) { RL = {}; rlCount = 0; e = null; }
  if (!e || now - e.t > 60000) { RL[k] = { t: now, n: 1 }; return false; }
  e.n++; return e.n > max;
}
// ---------- توکن نبرد ----------
async function makeToken(o) {
  var p = b64u(JSON.stringify(o));
  return p + '.' + b64u(await hmac('SHA-256', cfg().secret, p));
}
async function readToken(tok) {
  if (typeof tok !== 'string' || tok.length > 600) return null;
  var i = tok.indexOf('.'); if (i < 0) return null;
  var p = tok.slice(0, i), sig = tok.slice(i + 1), good = b64u(await hmac('SHA-256', cfg().secret, p));
  if (good.length !== sig.length) return null;
  var diff = 0; for (var k = 0; k < good.length; k++) diff |= good.charCodeAt(k) ^ sig.charCodeAt(k);
  if (diff) return null;
  try { return JSON.parse(unb64u(p)); } catch (e) { return null; }
}
var BAD = ['کیر', 'کون', 'کس ', 'کص', 'جنده', 'گاییدم', 'سکس', 'fuck', 'sex', 'porn', 'ننت', 'خارکس', 'کسکش', 'حرومزاده'];
function cleanName(n) {
  n = String(n || '').replace(/[<>"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  if (n.length < 2) return null;
  if (/https?:|www\.|@|\.ir\b|\.com\b|t\.me/i.test(n)) return null;
  var low = n.toLowerCase() + ' ';
  for (var i = 0; i < BAD.length; i++) if (low.indexOf(BAD[i]) >= 0) return null;
  return n;
}
function pidOf(s) { var p = String(s || '').replace(/[^0-9a-f]/g, '').slice(0, 16); return p.length >= 8 ? p : null; }
async function signSnap(r, ih, snap) { return b64u(await hmac('SHA-256', cfg().secret, 'snap|' + r + '|' + ih + '|' + snap)); }
function same(x, y) { if (typeof x !== 'string' || x.length !== y.length) return false; var d = 0; for (var i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i); return d === 0; }

// بارگذاری فایل عمومی (فایل‌های بازی و مدل‌ها) — بدنه هش نمی‌شود تا پردازش لبه کم بماند
S3.prototype.putPublic = async function (key, bytes, type, cache) {
  var region = S3MODE && S3MODE.indexOf('v4:') === 0 ? S3MODE.slice(3) : this.regionGuess();
  var now = new Date(), amz = now.toISOString().replace(/[:-]|\.\d{3}/g, ''), day = amz.slice(0, 8), ph = 'UNSIGNED-PAYLOAD';
  var uri = '/' + key.split('/').map(encodeURIComponent).join('/');
  var canon = 'PUT\n' + uri + '\n\nhost:' + this.host + '\nx-amz-acl:public-read\nx-amz-content-sha256:' + ph + '\nx-amz-date:' + amz + '\n\nhost;x-amz-acl;x-amz-content-sha256;x-amz-date\n' + ph;
  var scope = day + '/' + region + '/s3/aws4_request';
  var sts = 'AWS4-HMAC-SHA256\n' + amz + '\n' + scope + '\n' + await sha256hex(canon);
  var k = await hmacRaw('AWS4' + this.c.secret, day); k = await hmacRaw(k, region); k = await hmacRaw(k, 's3'); k = await hmacRaw(k, 'aws4_request');
  var sig = hex(await hmacRaw(k, sts));
  var r = await fetch(this.url(key), { method: 'PUT', body: bytes, headers: { 'x-amz-date': amz, 'x-amz-content-sha256': ph, 'x-amz-acl': 'public-read', 'content-type': type || 'application/octet-stream', 'cache-control': cache || 'public, max-age=86400', 'Authorization': 'AWS4-HMAC-SHA256 Credential=' + this.c.access + '/' + scope + ', SignedHeaders=host;x-amz-acl;x-amz-content-sha256;x-amz-date, Signature=' + sig } });
  return r.status;
};

// تشخیص: هر روش امضا را جدا می‌آزماید و فقط کد خطای S3 را برمی‌گرداند (نه کلیدها)
S3.prototype.diag = async function () {
  var out = [], key = 'k3/diag.json', modes = ['v4:' + this.regionGuess(), 'v4:default', 'v4:us-east-1', 'v2'];
  for (var i = 0; i < modes.length; i++) {
    var m = modes[i], h = m === 'v2' ? await this.headersV2('GET', key, '') : await this.headersV4('GET', key, '', m.slice(3));
    try { var r = await fetch(this.url(key), { headers: h }), t = await r.text(); var code = (/<Code>([^<]+)<\/Code>/.exec(t) || [])[1] || ''; out.push(m + ':' + r.status + (code ? ':' + code : '')); } catch (e) { out.push(m + ':ERR:' + String(e.message || e).slice(0, 60)); }
  }
  var c = this.c; out.push('bucket=' + c.bucket, 'endpoint=' + (c.endpoint || ''), 'accessLen=' + String(c.access || '').length, 'secretLen=' + String(c.secret || '').length, 'accessAscii=' + /^[!-~]+$/.test(c.access || ''), 'secretAscii=' + /^[!-~]+$/.test(c.secret || ''));
  return out;
};

;
/* کارزار (بازی کامل) — سرور روی پردازش لبه‌ی آروان‌کلاد
 * نیم‌رخ بازیکن، جام، صندوقچه، ارتقا، فروشگاه و مأموریت‌ها «روی سرور» نگه داشته می‌شوند (تقلب‌ناپذیر).
 * همان کد اقتصاد (economy.js) و موتور نبرد (sim2.js) که در بازی اجرا می‌شود، اینجا هم اجرا می‌شود.
 * هر نبرد با بازپخش تکه‌تکه و وضعیت میانیِ امضاشده تأیید می‌شود.
 * ذخیره: فضای ابری آروان (S3) — برای هر کار فقط یک نوشتن.
 */
var K = globalThis.KZ, E = globalThis.ECO;
var PROFILE_PREFIX = 'k3/p/';
var CLIENT_PATH = 'game/b2/index.html';   // هر نسخه‌ی تازه در پوشه‌ی تازه (کش مرورگر قدیمی مزاحم نشود)

function skOf(s) { s = String(s || ''); return /^[0-9a-f]{32}$/.test(s) ? s : null; }
async function pidFromSk(sk) { return (await sha256hex('k3|' + sk)).slice(0, 20); }
async function loadP(D, pid) { return await D.get(PROFILE_PREFIX + pid + '.json'); }
async function saveP(D, pid, P) { P.rev = (P.rev || 0) + 1; P.saved = Date.now(); await D.put(PROFILE_PREFIX + pid + '.json', P); }
// آنچه به مرورگر برمی‌گردد (داده‌ی داخلی سرور حذف می‌شود)
function pub(P) { var o = {}; for (var k in P) if (k !== 'used' && k !== 'open') o[k] = P[k]; o.now = Date.now(); return o; }

async function readBody(req) { try { return await req.json(); } catch (e) { return null; } }
async function auth(body, create) {
  var sk = skOf(body && body.sk); if (!sk) return { err: err('کلید حساب نامعتبر', 401) };
  var pid = await pidFromSk(sk), D = db(), P = await loadP(D, pid);
  if (!P) { if (!create) return { err: err('حساب پیدا نشد', 404) }; P = E.newProfile(Date.now()); P.used = []; P.isNew = true; }
  if (!P.used) P.used = [];
  return { pid: pid, D: D, P: P };
}

// ---------- کارهای اقتصادی ----------
function doAct(P, a, b, now) {
  var r;
  switch (a) {
    case 'unlock': return E.startUnlock(P, b.i | 0, now) ? { ok: 1 } : { error: 'الان نمی‌شود' };
    case 'open': r = E.openSlot(P, b.i | 0, now, !!b.gems); return r && !r.err ? { open: r } : { error: (r && r.err) || 'هنوز آماده نیست' };
    case 'free': r = E.openFree(P, now); return r ? { open: r } : { error: 'هنوز آماده نیست' };
    case 'crown': r = E.openCrown(P, now); return r ? { open: r } : { error: 'هنوز آماده نیست' };
    case 'upgrade': return K.CARDS[b.k] && E.upgrade(P, b.k) ? { ok: 1 } : { error: 'ارتقا ممکن نیست' };
    case 'shop': E.shopToday(P, now); return E.buyShop(P, b.i | 0) ? { ok: 1 } : { error: 'خرید ممکن نیست' };
    case 'gemChest': r = E.buyGemChest(P, b.i | 0, now); return r ? { open: r } : { error: 'گوهر کافی نیست' };
    case 'gold': return E.buyGold(P, b.i | 0) ? { ok: 1 } : { error: 'گوهر کافی نیست' };
    case 'quest': return E.claimQuest(P, b.i | 0, now) ? { ok: 1 } : { error: 'هنوز کامل نشده' };
    case 'road': r = E.claimRoad(P, b.i | 0); return r ? { road: r } : { error: 'هنوز نرسیده‌ای' };
    case 'av': if ((b.av | 0) < 0 || (b.av | 0) > 3) return { error: 'چهره نامعتبر' }; P.av = b.av | 0; return { ok: 1 };
    case 'pass': r = E.claimPass(P, b.t | 0, now); return r ? { pass: r } : { error: 'این پله هنوز باز نشده یا گرفته شده' };
    case 'hero': return E.setHero(P, b.hero) ? { ok: 1 } : { error: 'این قهرمان یا زره هنوز برایت باز نیست' };
    case 'deck':
      if (!K.validDeck(b.deck) || b.deck.some(function (k) { return !P.cards[k]; })) return { error: 'سپاه نامعتبر' };
      P.deck = b.deck.slice(); E.deckSync(P); return { ok: 1 };
    case 'deckSel': return E.deckSel(P, b.ix) ? { ok: 1 } : { error: 'دسته‌ی نامعتبر' };
    case 'chJoin': r = E.chEnter(P, now); return r.ok ? { ok: 1 } : { error: r.err };
    case 'chQuit': r = E.chEnd(P, now); return r ? { chEnd: r } : { error: 'جامی در جریان نیست' };
    case 'guide': r = E.claimGuide(P, b.i | 0, now); return r.err ? { error: r.err } : { guide: r };
    case 'lesson': if (!P.tut) return { error: 'اول آموزش نخست را ببین' }; return E.lessonDone(P, b.n) ? { ok: 1 } : { error: 'درس نامعتبر' };
  }
  return { error: 'کار ناشناخته' };
}
async function handleHello(req, ip) {
  if (limited(ip, 'h', 30)) return err('کمی آهسته‌تر!', 429);
  var b = await readBody(req), A = await auth(b, true); if (A.err) return A.err;
  var P = A.P, now = Date.now(), wasNew = P.isNew; delete P.isNew;
  E.dailyQuests(P, now); E.shopToday(P, now); E.crownState(P, now); var ss0 = P.ss && P.ss.id; E.passState(P, now); var rolled = ss0 != null && ss0 !== P.ss.id;
  var mk0 = P.ch && P.ch.mk; E.chMonth(P, now); if (mk0 && mk0 !== P.ch.mk) rolled = true;
  // نبرد نیمه‌کاره‌ی قدیمی = شکست (فرار پیش از باخت)
  var abandoned = settleOpen(P, now, 40 * 60000);
  K.ORDER.forEach(function (k) { if (!P.cards[k] && (K.UNLOCK[k] || 0) === 0) { P.cards[k] = { lv: 1, n: 0 }; rolled = true; } }); // کارت‌های آغازین تازه برای همه
  if (wasNew || abandoned || rolled) await saveP(A.D, A.pid, P);
  if (wasNew) await bumpStats(A.D, true);
  var chEnd = P.chPend || null; if (chEnd) { delete P.chPend; await saveP(A.D, A.pid, P); try { await chBoard(A.D, A.pid, P, chEnd, now); } catch (e) { } }
  var champ = null; try { champ = await champCheck(A.D, A.pid, P, now); } catch (e) { }
  return json({ p: pub(P), isNew: !!wasNew, abandoned: abandoned, chEnd: chEnd, champ: champ });
}
// ---------- نام یکتا (برای نبرد با دوستان) ----------
function nameKey(n) { return n.toLowerCase().replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\s‌_.\-]+/g, ''); }
async function sha8(s) { return (await sha256hex(s)).slice(0, 24); }
async function setUniqueName(A, raw) {
  var n = cleanName(raw); if (!n) return { error: 'این نام قابل قبول نیست (۲ تا ۱۶ نویسه، بی‌پیوند)' };
  var key = 'k3/n/' + (await sha8(nameKey(n))) + '.json', cur = await A.D.get(key);
  if (cur && cur.p && cur.p !== A.pid) return { error: 'این نام را پهلوان دیگری گرفته؛ نام دیگری بنویس' };
  if (A.P.name && nameKey(A.P.name) !== nameKey(n)) { var old = 'k3/n/' + (await sha8(nameKey(A.P.name))) + '.json', oc = await A.D.get(old); if (oc && oc.p === A.pid) await A.D.put(old, { p: null }); }
  await A.D.put(key, { p: A.pid, n: n }); A.P.name = n; return { ok: 1, name: n };
}

// ---------- نبرد دوستانه (هم‌گامی گام‌به‌گام: هر دو کلاینت یک موتور قطعی را اجرا می‌کنند؛ لبه فقط حرکت‌ها را جابه‌جا می‌کند) ----------
function roomKey(r) { return 'k3/pvp/' + String(r || '').replace(/[^a-z0-9]/g, '').slice(0, 24); }

var onCache = {};
async function touchOn(D, pid, P, now) { if (onCache[pid] && now - onCache[pid] < 30000) return; onCache[pid] = now; await D.put('k3/on/' + pid + '.json', { t: now, n: P.name || '', k: P.king | 0, tr: P.t | 0 }); }
function partyView(pt) { return { hn: pt.hn, m: (pt.m || []).map(function (x) { return { n: x.n, ok: x.ok | 0 }; }), t: pt.t }; }
async function findByName(D, n) { var c = cleanName(n); if (!c) return null; var x = await D.get('k3/n/' + (await sha8(nameKey(c))) + '.json'); return x && x.p ? x : null; }
function roomCfg(R) {
  if (R.mode === 'duo') { // من و دوستم (هر دو پایین) در برابر دو حریف رایانه‌ای
    var lvA = R.lvl | 0, bot = E.botLevels(R.ar | 0, Math.round((R.ta + (R.tb || R.ta)) / 2));
    var od = { duo: 1, hum: [0, 2], lvl: lvA, botDeck: Math.min(K.BOT.length - 1, R.ar | 0), deck0: R.da, deck2: R.db, lv0: R.la, lv2: R.lb, lv1: bot.cards, lv3: bot.cards, tlv0: Math.round((R.ta + (R.tb || R.ta)) / 2), tlv1: bot.tower }, hd = E.heroOpts(R.ha, E.botHero(R.seed >>> 0, bot.tower)); for (var k2 in hd) od[k2] = hd[k2];
    return { seed: R.seed, opt: od, names: [R.an, R.bn], mode: 'duo' };
  }
  var o = { lvl: 0, noAI: 1, deck0: R.da, deck1: R.db, lv0: R.la, lv1: R.lb, tlv0: R.ta, tlv1: R.tb }, ho = E.heroOpts(R.ha, R.hb); for (var k in ho) o[k] = ho[k]; return { seed: R.seed, opt: o, names: [R.an, R.bn] };
}
async function handlePvp(req, ip, op) {
  var b = await readBody(req); if (!b) return err('bad json');
  if (op === 'sync') { // بی‌خواندن نیم‌رخ: فقط توکن امضاشده‌ی اتاق
    if (limited(ip, 'q', 900)) return err('کمی آهسته‌تر!', 429);
    var tk = await readToken(b.pt); if (!tk || !tk.r || (tk.s !== 0 && tk.s !== 1)) return err('توکن نامعتبر', 403);
    if (Date.now() - tk.t > 30 * 60000) return err('این نبرد تمام شده', 410);
    var mine = b.in;
    if (!Array.isArray(mine) || mine.length > 300 || !mine.every(function (q) { return Array.isArray(q) && q.length === 4 && (q[0] | 0) === q[0] && typeof q[1] === 'string' && (K.CARDS[q[1]] || q[1] === '!h') && (q[2] | 0) === q[2] && (q[3] | 0) === q[3]; })) return err('ورودی نامعتبر', 422);
    var D0 = db(), base = roomKey(tk.r);
    var both = await Promise.all([D0.put(base + '-' + tk.s + '.json', { in: mine, h: b.h | 0, end: b.end | 0, t: Date.now(), em: Array.isArray(b.em) && b.em.length === 2 ? [Math.abs(b.em[0] | 0) % 8, b.em[1] | 0] : null }), D0.get(base + '-' + (1 - tk.s) + '.json')]), o = both[1]; // نوشتن و خواندن هم‌زمان
    return json({ in: o ? o.in : [], h: o ? o.h : -1, end: o ? (o.end | 0) : 0, ago: o ? Date.now() - o.t : -1, em: o ? o.em || null : null });
  }
  if (limited(ip, 'p', 120)) return err('کمی آهسته‌تر!', 429);
  if ((op === 'invite' || op === 'accept') && oldClient(b)) return err(OLD_MSG, 426);
  var A = await auth(b, false); if (A.err) return A.err;
  var D = A.D, P = A.P, now = Date.now();
  if (op === 'invite') {
    if (!P.name) return err('اول برای خودت نام پهلوانی بگذار', 409);
    var f = await findByName(D, b.to); if (!f) return err('پهلوانی با این نام پیدا نشد', 404);
    if (f.p === A.pid) return err('نمی‌شود با خودت نبرد کنی!', 409);
    var rb = new Uint32Array(2); crypto.getRandomValues(rb); var r = rb[0].toString(36) + rb[1].toString(36);
    await D.put(roomKey(r) + '.json', { a: A.pid, an: P.name, b: f.p, bn: f.n, seed: rb[0] >>> 0, da: P.deck.slice(), la: E.deckLevels(P, P.deck), ta: P.king, ha: E.heroOf(P), mode: b.mode === 'duo' ? 'duo' : '1v1', lvl: K.lvlOf(P.t), ar: E.arenaOf(P.t), st: 'wait', t: now });
    var ib = (await D.get('k3/inbox/' + f.p + '.json')) || { list: [] };
    ib.list = ib.list.filter(function (x) { return now - x.t < 120000 && x.from !== P.name; }).slice(-4); ib.list.push({ r: r, from: P.name, t: now, mode: b.mode === 'duo' ? 'duo' : '1v1' });
    await D.put('k3/inbox/' + f.p + '.json', ib);
    return json({ ok: 1, r: r, to: f.n });
  }
  if (op === 'watch') { // تماشای زنده‌ی نبرد دوستانه‌ی قبیله: فقط خواندن حرکت‌های دو سو
    var Rw = await D.get(roomKey(b.r) + '.json'); if (!Rw) return err('این نبرد پیدا نشد', 404);
    if (!Rw.cl || P.clan !== Rw.cl) return err('فقط یاران همین قبیله می‌توانند تماشا کنند', 403);
    if (Rw.st !== 'go') return err('نبرد هنوز آغاز نشده', 409);
    if (now - (Rw.t0 || now) > 12 * 60000) return err('این نبرد تمام شده', 410);
    var wb = roomKey(b.r), sd = await Promise.all([D.get(wb + '-0.json'), D.get(wb + '-1.json')]), s0 = sd[0], s1 = sd[1];
    return json({ cfg: roomCfg(Rw), names: [Rw.an, Rw.bn], i0: s0 ? s0.in : [], i1: s1 ? s1.in : [], h0: s0 ? s0.h : -1, h1: s1 ? s1.h : -1, e0: s0 ? s0.end | 0 : 0, e1: s1 ? s1.end | 0 : 0, t0: Rw.t0 || 0, res: Rw.res || null, now: now });
  }
  if (op === 'inbox') { await touchOn(D, A.pid, P, now); var ib2 = (await D.get('k3/inbox/' + A.pid + '.json')) || { list: [] }; return json({ list: ib2.list.filter(function (x) { return now - x.t < 120000; }) }); }

  // ---------- دوستان، وضعیت آنلاین و گروه (پارتی دو نفره) ----------
  if (op === 'friends') {
    await touchOn(D, A.pid, P, now);
    var fl = (await D.get('k3/fr/' + A.pid + '.json')) || { list: [] };
    var ons = await Promise.all(fl.list.map(function (f) { return D.get('k3/on/' + f.p + '.json'); }));
    var myParty = await D.get('k3/party/' + A.pid + '.json');
    return json({ list: fl.list.map(function (f, i) { var o = ons[i]; return { n: f.n, on: !!(o && now - o.t < 70000), ago: o ? now - o.t : -1, k: o ? o.k | 0 : 0, tr: o ? o.tr | 0 : 0 }; }), party: myParty && now - myParty.t < 600000 ? partyView(myParty) : null });
  }
  if (op === 'fadd') {
    await touchOn(D, A.pid, P, now);
    if (!P.name) return err('اول برای خودت نام پهلوانی بگذار', 409);
    var fa1 = await findByName(D, b.to); if (!fa1) return err('پهلوانی با این نام پیدا نشد', 404);
    if (fa1.p === A.pid) return err('نمی‌شود خودت را دوست کنی!', 409);
    var mine = (await D.get('k3/fr/' + A.pid + '.json')) || { list: [] }, theirs = (await D.get('k3/fr/' + fa1.p + '.json')) || { list: [] };
    if (mine.list.length >= 60) return err('فهرست دوستانت پر است (۶۰)', 409);
    if (!mine.list.some(function (x) { return x.p === fa1.p; })) mine.list.push({ p: fa1.p, n: fa1.n, t: now });
    if (!theirs.list.some(function (x) { return x.p === A.pid; }) && theirs.list.length < 60) theirs.list.push({ p: A.pid, n: P.name, t: now });
    await Promise.all([D.put('k3/fr/' + A.pid + '.json', mine), D.put('k3/fr/' + fa1.p + '.json', theirs)]);
    var ibf = (await D.get('k3/inbox/' + fa1.p + '.json')) || { list: [] }; ibf.list = ibf.list.filter(function (x) { return now - x.t < 120000; }).slice(-4); ibf.list.push({ r: 'f' + now.toString(36), kind: 'friend', from: P.name, t: now }); await D.put('k3/inbox/' + fa1.p + '.json', ibf);
    return json({ ok: 1, n: fa1.n });
  }
  if (op === 'fdel') {
    var md = (await D.get('k3/fr/' + A.pid + '.json')) || { list: [] }, nk = nameKey(String(b.n || ''));
    md.list = md.list.filter(function (x) { return nameKey(x.n) !== nk; }); await D.put('k3/fr/' + A.pid + '.json', md); return json({ ok: 1 });
  }
  if (op === 'pinv') { // دعوت دوست به گروه؛ میزبان بعد حالت نبرد را انتخاب می‌کند
    await touchOn(D, A.pid, P, now);
    var fr2 = (await D.get('k3/fr/' + A.pid + '.json')) || { list: [] }, nk2 = nameKey(String(b.to || '')), fx = fr2.list.filter(function (x) { return nameKey(x.n) === nk2; })[0];
    if (!fx) return err('اول او را به دوستانت اضافه کن', 404);
    var pty = { h: A.pid, hn: P.name, m: [{ p: fx.p, n: fx.n, ok: 0 }], t: now };
    await D.put('k3/party/' + A.pid + '.json', pty);
    var ibp = (await D.get('k3/inbox/' + fx.p + '.json')) || { list: [] }; ibp.list = ibp.list.filter(function (x) { return now - x.t < 120000 && !(x.kind === 'party' && x.from === P.name); }).slice(-4); ibp.list.push({ r: 'p' + now.toString(36), kind: 'party', from: P.name, t: now }); await D.put('k3/inbox/' + fx.p + '.json', ibp);
    return json({ ok: 1, party: partyView(pty) });
  }
  if (op === 'pjoin' || op === 'pstate' || op === 'pleave') {
    var hp = A.pid; if (b.h) { var hf = await findByName(D, b.h); if (!hf) return err('گروه پیدا نشد', 404); hp = hf.p; }
    var pk = 'k3/party/' + hp + '.json', pt = await D.get(pk);
    if (!pt || now - pt.t > 600000) return op === 'pleave' ? json({ ok: 1 }) : err('این گروه دیگر باز نیست', 410);
    var me = pt.m.filter(function (x) { return x.p === A.pid; })[0];
    if (hp !== A.pid && !me) return err('در این گروه نیستی', 403);
    if (op === 'pjoin') { me.ok = 1; pt.t = now; await D.put(pk, pt); }
    if (op === 'pleave') { if (hp === A.pid) await D.put(pk, { t: 0, m: [] }); else { pt.m = pt.m.filter(function (x) { return x.p !== A.pid; }); await D.put(pk, pt); } return json({ ok: 1 }); }
    await touchOn(D, A.pid, P, now);
    return json({ party: partyView(pt), host: hp === A.pid });
  }

  var R = await D.get(roomKey(b.r) + '.json'); if (!R) return err('این نبرد پیدا نشد', 404);
  if (op === 'accept' && R.cl && !R.b && R.a !== A.pid) { // فراخوان باز قبیله: نخستین یاری که بپذیرد
    if (P.clan !== R.cl) return err('این فراخوان برای قبیله‌ی دیگری است', 403);
    if (!P.name) return err('اول برای خودت نام پهلوانی بگذار', 409);
    if (R.st !== 'wait' || now - R.t > (R.ttl || 120000)) return err('این فراخوان دیگر باز نیست', 410);
    R.b = A.pid; R.bn = P.name; await D.put(roomKey(b.r) + '.json', R);
    var R2 = await D.get(roomKey(b.r) + '.json'); if (!R2 || R2.b !== A.pid) return err('یار دیگری زودتر پذیرفت', 409);
    R = R2; try { await fightMark(D, R, function (x) { x.ac = P.name; }); } catch (e) { }
  }
  var side = R.a === A.pid ? 0 : R.b === A.pid ? 1 : -1; var lateAcc = op === 'accept' && R.cl && R.b; if (side < 0) return err(lateAcc ? 'یار دیگری زودتر پذیرفت' : 'این نبرد مال تو نیست', lateAcc ? 409 : 403);
  if (op === 'res') { // هر دو سو نتیجه را می‌فرستند؛ اگر یکی بود، در گفت‌وگوی قبیله نوشته می‌شود
    if (R.st !== 'go') return err('این نبرد آغاز نشده', 409);
    var w = b.w === 0 || b.w === 1 ? b.w : -1, cc = Array.isArray(b.c) ? [Math.max(0, Math.min(3, b.c[0] | 0)), Math.max(0, Math.min(3, b.c[1] | 0))] : [0, 0];
    R.res = R.res || {}; if (R.res[side]) return json({ ok: 1, dup: 1 });
    R.res[side] = { w: w, c: cc }; await D.put(roomKey(b.r) + '.json', R);
    if (R.cl) { P.frn = (P.frn | 0) + 1; await saveP(D, A.pid, P); }
    var R3 = await D.get(roomKey(b.r) + '.json'), o0 = R3 && R3.res && R3.res[0], o1 = R3 && R3.res && R3.res[1];
    if (R.cl && o0 && o1 && o0.w === o1.w && o0.c[0] === o1.c[0] && o0.c[1] === o1.c[1] && !R3.posted) { R3.posted = 1; await D.put(roomKey(b.r) + '.json', R3); try { await fightMark(D, R3, function (x) { x.res = { w: o0.w, c: o0.c }; }); } catch (e) { } }
    return json({ ok: 1, p: pub(P) });
  }
  if (op === 'accept') {
    if (side !== 1) return err('فقط دعوت‌شده می‌تواند بپذیرد', 403);
    if (R.st === 'wait') { if (now - R.t > (R.ttl || 120000)) return err('این دعوت منقضی شده', 410); R.db = P.deck.slice(); R.lb = E.deckLevels(P, P.deck); R.tb = P.king; R.hb = E.heroOf(P); R.st = 'go'; R.t0 = now; await D.put(roomKey(b.r) + '.json', R); }
  } else if (op === 'cancel') { if (R.st === 'wait') { R.st = 'off'; await D.put(roomKey(b.r) + '.json', R); if (R.cl && side === 0) { try { await fightMark(D, R, function (x) { x.off = 1; }); } catch (e) { } } } }
  if ((op === 'accept' || op === 'cancel') && side === 1) { var ib3 = (await D.get('k3/inbox/' + A.pid + '.json')) || { list: [] }; ib3.list = ib3.list.filter(function (x) { return x.r !== b.r; }); await D.put('k3/inbox/' + A.pid + '.json', ib3); }
  var out = { st: R.st, side: side };
  if (R.st === 'go') { out.cfg = roomCfg(R); out.pt = await makeToken({ r: String(b.r), s: side, p: A.pid.slice(0, 12), t: R.t0 || now }); }
  return json(out);
}
async function fightMark(D, R, fn) { // به‌روزرسانی پیام فراخوان در گفت‌وگوی قبیله
  var C = await D.get(clanKey(R.cl)); if (!C || !C.chat) return;
  var hit = false; C.chat.forEach(function (x) { if (x.k === 'f' && x.r === R.r) { fn(x); hit = true; } });
  if (hit) { C.seq = (C.seq || 0) + 1; await D.put(clanKey(C.id), C); }
}

// ---------- جنگ قبیله‌ها ----------
var WAR_IX = 'k3/war.json';
function warRoll(ix, id) { // آغاز جنگ تازه: فهرست جنگ پیش (مرتب) نگه داشته می‌شود
  if (!ix) return { id: id, list: [], rolled: 1 };
  if (ix.id === id) return ix;
  var pl = ix.id === id - 1 ? (ix.list || []).slice().sort(function (a, b) { return b.pts - a.pts || a.at - b.at; }) : (ix.prev && ix.prev.id === id - 1 ? ix.prev.list : null);
  return { id: id, list: [], prev: pl ? { id: id - 1, list: pl } : null, rolled: 1 };
}
async function warAdd(D, P, pid, pts, now) {
  var C = await D.get(clanKey(P.clan)); if (!C || C.dead || !C.m || !C.m[pid]) return null;
  var id = E.warId(now), s = C.m[pid].s; warClanRoll(C, now);
  if (!C.war) C.war = { id: id, pts: 0, by: {}, n: {} };
  C.war.pts += pts; C.war.by[s] = (C.war.by[s] | 0) + pts; C.war.n[s] = (C.war.n[s] | 0) + 1;
  if (pts >= 6) sysMsg(C, P.name + ' در جنگ سه‌درفشی برد! ⚔ +' + String(pts).replace(/[0-9]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }), now);
  await D.put(clanKey(C.id), C);
  var ix = warRoll(await D.get(WAR_IX), id); delete ix.rolled;
  ix.list = (ix.list || []).filter(function (x) { return x.id !== C.id; }); ix.list.push({ id: C.id, name: C.name, badge: C.badge, pts: C.war.pts, at: now, n: Object.keys(C.war.by).length });
  ix.list.sort(function (a, b) { return b.pts - a.pts || a.at - b.at; }); ix.list = ix.list.slice(0, 200);
  await D.put(WAR_IX, ix);
  var rank = 0; for (var i = 0; i < ix.list.length; i++) if (ix.list[i].id === C.id) rank = i + 1;
  return { pts: C.war.pts, mine: C.war.by[s], rank: rank, n: ix.list.length };
}
function warClanRoll(C, now) { // جنگ هفته‌ی پیش ⇒ warPrev (رتبه با نخستین خواندن فهرست جنگ ثبت می‌شود)
  var id = E.warId(now); if (C.war && C.war.id !== id) { C.warPrev = C.war.id === id - 1 ? C.war : null; C.war = null; return true; }
  if (C.warPrev && C.warPrev.id < id - 1) { C.warPrev = null; return true; }
  return false;
}
async function warFinal(D, C, now) { // رتبه‌ی نهایی جنگ پیش و نشان جنگ قبیله
  var wp = C.warPrev; if (!wp || wp.done) return false;
  var ix = warRoll(await D.get(WAR_IX), E.warId(now)); if (ix.rolled && ix.prev) { delete ix.rolled; await D.put(WAR_IX, ix); }
  var L = ix.prev && ix.prev.id === wp.id ? ix.prev.list : null, rank = 0;
  if (L) for (var i = 0; i < L.length; i++) if (L[i].id === C.id) rank = i + 1;
  if (!rank) rank = (L ? L.length : 0) + 1;
  var t = E.warTier(rank); wp.rank = rank; wp.of = L ? L.length : rank; wp.done = 1; C.wt = (C.wt | 0) + t.wt;
  C.warHist = (C.warHist || []).concat([{ id: wp.id, pts: wp.pts | 0, rank: rank, of: wp.of, n: Object.keys(wp.by || {}).length, wt: t.wt }]).slice(-10); // تاریخچه‌ی جنگ
  sysMsg(C, 'جنگ قبیله‌ها تمام شد: رتبه‌ی ' + String(rank).replace(/[0-9]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }) + ' · +' + String(t.wt).replace(/[0-9]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }) + ' نشان جنگ 🛡️ — یاران جنگنده پاداششان را بگیرند', now);
  return true;
}
// ---------- قبیله ----------
var FIGHT_TTL = 180000, CLAN_IX = 'k3/clans.json', CLAN_MAX = 50, CLAN_COST = 500, REQ_EVERY = 4 * 3600000, DON_GOLD = [10, 50], DON_XP = [1, 5], DON_NEED = [8, 2], DON_PER = [4, 1];
var ROLE_FA = ['یار', 'ریش‌سفید', 'سردار'];
function clanKey(id) { return 'k3/c/' + String(id || '').replace(/[^a-z0-9]/g, '').slice(0, 16) + '.json'; }
function cleanText(t, max) {
  t = String(t || '').replace(/[<>"`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, max); if (!t) return null;
  if (/https?:|www\.|t\.me|@\w|\.ir\b|\.com\b|[0-9۰-۹٠-٩]{7,}/i.test(t)) return null;
  var low = ' ' + t.toLowerCase() + ' '; for (var i = 0; i < BAD.length; i++) if (low.indexOf(BAD[i]) >= 0) return null; return t;
}
function wkKey(now) { return E.clanWk(now); }
function cpub(C, mePid) {
  var ms = [], tt = 0; for (var p in C.m) { var x = C.m[p]; tt += x.t; ms.push({ s: x.s, n: x.n, t: x.t, kg: x.kg, r: x.r, dn: x.dn, at: x.at, cf: x.cf | 0, cb: x.cb | 0, me: p === mePid ? 1 : 0 }); }
  ms.sort(function (a, b) { return b.t - a.t; });
  var mine = null; for (var q in C.m) if (q === mePid) mine = C.m[q].s;
  return { id: C.id, name: C.name, desc: C.desc, badge: C.badge, minT: C.minT, n: ms.length, tt: tt, members: ms, chat: C.chat.slice(-50), seq: C.seq,
    wc: C.wc | 0, wk: C.wk, myc: mine && C.wm ? C.wm[mine] | 0 : 0, wt: C.wt | 0, wh: C.warHist || [], war: C.war ? { id: C.war.id, pts: C.war.pts, mine: mine ? C.war.by[mine] | 0 : 0, n: Object.keys(C.war.by).length, top: warTop(C) } : null, warPrev: C.warPrev ? { id: C.warPrev.id, pts: C.warPrev.pts, rank: C.warPrev.rank || 0, of: C.warPrev.of || 0, done: !!C.warPrev.done, mine: mine && C.warPrev.by ? (C.warPrev.by[mine] != null ? C.warPrev.by[mine] | 0 : -1) : -1 } : null, prev: C.prev ? { wk: C.prev.wk, wc: C.prev.wc, mine: mine && C.prev.who ? C.prev.who[mine] | 0 : 0 } : null };
}
async function clanIndex(D, C, dead) {
  var ix = (await D.get(CLAN_IX)) || { list: [] }, tt = 0, n = 0; if (C.m) for (var p in C.m) { tt += C.m[p].t; n++; }
  ix.list = ix.list.filter(function (x) { return x.id !== C.id; });
  if (!dead && n) ix.list.push({ id: C.id, name: C.name, badge: C.badge, minT: C.minT, n: n, tt: tt, wc: C.wc | 0, wk: C.wk, wt: C.wt | 0 });
  ix.list.sort(function (a, b) { return b.tt - a.tt; }); ix.list = ix.list.slice(0, 300); await D.put(CLAN_IX, ix);
}
function warTop(C) { var o = [], by = C.war.by; for (var s in by) { var nm = '؟'; for (var p in C.m) if (C.m[p].s === s) nm = C.m[p].n; o.push({ n: nm, p: by[s], k: C.war.n[s] | 0 }); } return o.sort(function (a, b) { return b.p - a.p; }).slice(0, 10); }
function clanWeek(C, now) { // آغاز هفته‌ی تازه: صندوقچه‌ی هفته‌ی پیش کنار گذاشته می‌شود
  var wk = wkKey(now); if (C.wk === wk) return false;
  C.prev = { wk: C.wk, wc: C.wc | 0, who: C.wm || {} }; C.wk = wk; C.wc = 0; C.wm = {}; for (var w in C.m) C.m[w].dn = 0; return true;
}
async function clanAddCrowns(D, P, pid, n, now) {
  var C = await D.get(clanKey(P.clan)); if (!C || C.dead || !C.m || !C.m[pid]) return null;
  clanWeek(C, now); var s = C.m[pid].s, t0 = E.cchestTier(C.wc | 0); C.wc = (C.wc | 0) + n; C.wm = C.wm || {}; C.wm[s] = (C.wm[s] | 0) + n;
  var t1 = E.cchestTier(C.wc); if (t1 > t0) sysMsg(C, 'صندوقچه‌ی قبیله به پله‌ی ' + String(t1).replace(/[0-9]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }) + ' رسید! 🎁', now);
  var ix = now - (C.ixAt || 0) > 120000 || t1 > t0; if (ix) C.ixAt = now;
  await D.put(clanKey(C.id), C); if (ix) await clanIndex(D, C);
  return { wc: C.wc, tier: t1 };
}
function memberOf(P, pid, now, r) { return { s: pid.slice(0, 12), n: P.name, t: P.t, kg: P.king, r: r || 0, dn: 0, jt: now, at: now, lc: 0 }; }
function sysMsg(C, m, now) { C.seq = (C.seq || 0) + 1; C.chat.push({ id: C.seq, k: 's', m: m, ts: now }); if (C.chat.length > 60) C.chat = C.chat.slice(-60); }
async function handleClan(req, ip, op) {
  if (limited(ip, 'c', 150)) return err('کمی آهسته‌تر!', 429);
  var b = await readBody(req); if (!b) return err('bad json');
  var A = await auth(b, false); if (A.err) return A.err;
  var D = A.D, P = A.P, pid = A.pid, now = Date.now(), C = null, dirtyP = false, dirtyWk = false;
  if (op === 'rp') { var rr = await D.get('k3/rp/' + String(b.rid || '').replace(/[^a-z0-9]/g, '').slice(0, 20) + '.json'); return rr ? json({ rp: rr }) : err('این بازپخش پیدا نشد', 404); }
  if (op === 'list') {
    var ix = (await D.get(CLAN_IX)) || { list: [] }, q = String(b.q || '').trim().slice(0, 20), L = ix.list;
    if (q) L = L.filter(function (x) { return x.name.indexOf(q) >= 0; });
    var wkNow = wkKey(now), war = ix.list.filter(function (x) { return x.wk === wkNow && x.wc > 0; }).sort(function (a, b2) { return b2.wc - a.wc; }).slice(0, 20);
    if (b.war) return json({ war: war, wk: wkNow, mine: P.clan || null });
    return json({ list: L.slice(0, 40), mine: P.clan || null });
  }
  if (op === 'create' || op === 'join') {
    if (!P.name) return err('اول در تنظیمات برای خودت نام پهلوانی بگذار', 409);
    if (P.clan) { var old = await D.get(clanKey(P.clan)); if (old && old.m && old.m[pid]) { if (!(op === 'join' && old.id === String(b.id))) return err('اول از قبیله‌ی کنونی‌ات بیرون بیا', 409); } else { P.clan = null; P.clanN = null; } }
  }
  if (op === 'create') {
    var name = cleanText(b.name, 20); if (!name || name.length < 3) return err('نام قبیله ۳ تا ۲۰ نویسه و بی‌پیوند', 422);
    var desc = b.desc ? cleanText(b.desc, 90) : ''; if (desc === null) return err('متن معرفی قابل قبول نیست', 422);
    if (P.gold < CLAN_COST) return err('ساختن قبیله ' + CLAN_COST + ' سکه می‌خواهد', 409);
    var rb = new Uint32Array(2); crypto.getRandomValues(rb); var id = (rb[0].toString(36) + rb[1].toString(36)).slice(0, 10);
    C = { id: id, name: name, desc: desc, badge: Math.max(0, Math.min(11, b.badge | 0)), minT: Math.max(0, Math.min(3000, (b.minT | 0) - (b.minT | 0) % 100)), m: {}, chat: [], seq: 0, wk: wkKey(now), created: now };
    C.m[pid] = memberOf(P, pid, now, 2); sysMsg(C, P.name + ' قبیله را بنیان گذاشت', now);
    P.gold -= CLAN_COST; P.clan = id; P.clanN = name; await D.put(clanKey(id), C); await clanIndex(D, C); await saveP(D, pid, P);
    return json({ clan: cpub(C, pid), p: pub(P) });
  }
  var cid = op === 'join' ? b.id : P.clan; if (!cid) return json({ clan: null, p: pub(P) });
  C = await D.get(clanKey(cid));
  if (!C || C.dead) { if (P.clan) { P.clan = null; P.clanN = null; await saveP(D, pid, P); } return op === 'join' ? err('این قبیله پیدا نشد', 404) : json({ clan: null, p: pub(P) }); }
  if (clanWeek(C, now)) dirtyWk = true;
  if (warClanRoll(C, now)) dirtyWk = true;
  { var wid = E.warId(now); // یادآوری جنگ در گفت‌وگو: چهارشنبه «فردا جنگ» و آغاز جنگ
    if (E.weekDay(now) === 4 && C.warPre !== wid) { C.warPre = wid; sysMsg(C, '⚔ فردا (پنجشنبه) جنگ قبیله‌ها آغاز می‌شود! هر یار روزی ۴ یورش دارد؛ سپاهتان را آماده کنید.', now); dirtyWk = true; }
    if (E.warOn(now) && C.warAnn !== wid) { C.warAnn = wid; sysMsg(C, '🔥 جنگ قبیله‌ها آغاز شد! از «جنگ قبیله» در صفحه‌ی نبرد یورش بزنید؛ هر برد ۳ و هر درفش ۱ امتیاز.', now); dirtyWk = true; } }
  if (C.warPrev && !C.warPrev.done) { try { if (await warFinal(D, C, now)) dirtyWk = true; } catch (e) { } }
  var me = C.m[pid];
  if (op === 'join') {
    if (me) { P.clan = C.id; P.clanN = C.name; await saveP(D, pid, P); return json({ clan: cpub(C, pid), p: pub(P) }); }
    if (Object.keys(C.m).length >= CLAN_MAX) return err('این قبیله پر است', 409);
    if (P.t < C.minT) return err('این قبیله دست‌کم ' + C.minT + ' جام می‌خواهد', 409);
    C.m[pid] = memberOf(P, pid, now, 0); sysMsg(C, P.name + ' به قبیله پیوست', now); P.clan = C.id; P.clanN = C.name;
    await D.put(clanKey(C.id), C); await clanIndex(D, C); await saveP(D, pid, P); return json({ clan: cpub(C, pid), p: pub(P) });
  }
  if (!me) { P.clan = null; P.clanN = null; await saveP(D, pid, P); return json({ clan: null, kicked: 1, p: pub(P) }); }
  var dirtyC = dirtyWk;
  var cf = E.isChamp(P, now) ? 1 : 0, cbg = (E.chBadge(P.ch && P.ch.mb) || {}).k || 0;
  if (me.n !== P.name || me.t !== P.t || me.kg !== P.king || (me.cf | 0) !== cf || (me.cb | 0) !== cbg || now - me.at > 600000) { me.n = P.name; me.t = P.t; me.kg = P.king; me.cf = cf; me.cb = cbg; me.at = now; dirtyC = true; }
  var fightR;
  if (op === 'leave') {
    delete C.m[pid]; sysMsg(C, P.name + ' از قبیله رفت', now);
    var rest = Object.keys(C.m);
    if (!rest.length) C.dead = 1;
    else if (me.r === 2) { rest.sort(function (x, y) { return (C.m[y].r - C.m[x].r) || (C.m[y].t - C.m[x].t); }); C.m[rest[0]].r = 2; sysMsg(C, C.m[rest[0]].n + ' سردار تازه‌ی قبیله شد', now); }
    P.clan = null; P.clanN = null; await D.put(clanKey(C.id), C); await clanIndex(D, C, C.dead); await saveP(D, pid, P);
    if (C.dead) { try { var wx0 = await D.get(WAR_IX); if (wx0 && wx0.list && wx0.list.some(function (x) { return x.id === C.id; })) { wx0.list = wx0.list.filter(function (x) { return x.id !== C.id; }); await D.put(WAR_IX, wx0); } } catch (e) { } } // قبیله‌ی بسته از رده‌بندی جنگ بیرون
    return json({ clan: null, p: pub(P) });
  }
  if (op === 'chat') {
    var m = cleanText(b.m, 120); if (!m) return err('این پیام فرستاده نمی‌شود (بی‌پیوند، بی‌شماره، بی‌ناسزا)', 422);
    if (now - (me.lc || 0) < 2500) return err('کمی آهسته‌تر!', 429);
    me.lc = now; C.seq++; C.chat.push({ id: C.seq, k: 'm', s: me.s, n: P.name, m: m, ts: now }); if (C.chat.length > 60) C.chat = C.chat.slice(-60); dirtyC = true;
  } else if (op === 'req') {
    var k = String(b.k || ''), card = K.CARDS[k]; if (!card || !P.cards[k] || (card.rar || 0) > 1) return err('فقط کارت معمولی یا کمیابی که داری را می‌شود خواست', 422);
    if (now - (P.creq || 0) < REQ_EVERY) return err('درخواست بعدی: ' + E.fmtTime(REQ_EVERY - (now - (P.creq || 0))), 409);
    C.chat = C.chat.filter(function (x) { return !(x.k === 'r' && x.s === me.s); });
    C.seq++; C.chat.push({ id: C.seq, k: 'r', s: me.s, n: P.name, card: k, need: DON_NEED[card.rar || 0], got: 0, by: {}, ts: now }); if (C.chat.length > 60) C.chat = C.chat.slice(-60);
    P.creq = now; dirtyP = true; dirtyC = true;
  } else if (op === 'give') {
    var R = null; for (var i = 0; i < C.chat.length; i++) if (C.chat[i].id === (b.id | 0) && C.chat[i].k === 'r') R = C.chat[i];
    if (!R) return err('این درخواست دیگر نیست', 404);
    if (R.s === me.s) return err('به خودت نمی‌شود اهدا کرد', 409);
    if (R.got >= R.need) return err('این درخواست پر شده', 409);
    var rr = K.CARDS[R.card].rar || 0; if ((R.by[me.s] | 0) >= DON_PER[rr]) return err('سهم اهدای تو برای این درخواست تمام شد', 409);
    if (!P.cards[R.card] || P.cards[R.card].n < 1) return err('از این کارت اضافه نداری', 409);
    var rp = null; for (var q2 in C.m) if (C.m[q2].s === R.s) rp = q2; if (!rp) return err('درخواست‌کننده دیگر در قبیله نیست', 404);
    var P2 = await loadP(D, rp); if (!P2) return err('حساب گیرنده پیدا نشد', 404);
    P.cards[R.card].n--; P.gold += DON_GOLD[rr]; E.addXP(P, DON_XP[rr]); P.mehr = (P.mehr | 0) + E.MEHR_DON[rr];
    if (P2.cards[R.card]) P2.cards[R.card].n++; else P2.cards[R.card] = { lv: 1, n: 0 };
    R.got++; R.by[me.s] = (R.by[me.s] | 0) + 1; me.dn = (me.dn | 0) + 1; dirtyP = true; dirtyC = true;
    await saveP(D, rp, P2);
  } else if (op === 'kick' || op === 'promote') {
    var tp = null; for (var q3 in C.m) if (C.m[q3].s === String(b.s || '')) tp = q3;
    if (!tp || tp === pid) return err('این یار پیدا نشد', 404);
    var T = C.m[tp];
    if (op === 'kick') { if (me.r < 1 || T.r >= me.r) return err('اجازه‌ی این کار را نداری', 403); delete C.m[tp]; sysMsg(C, T.n + ' از قبیله بیرون رانده شد', now); await clanIndex(D, C); }
    else { if (me.r < 2) return err('فقط سردار می‌تواند', 403); T.r = T.r === 1 ? 0 : 1; sysMsg(C, T.n + (T.r ? ' ریش‌سفید شد' : ' دیگر ریش‌سفید نیست'), now); }
    dirtyC = true;
  } else if (op === 'edit') {
    if (me.r < 2) return err('فقط سردار می‌تواند', 403);
    var d2 = b.desc != null ? cleanText(b.desc, 90) : C.desc; if (d2 === null) return err('متن معرفی قابل قبول نیست', 422);
    C.desc = d2 || ''; if (b.badge != null) C.badge = Math.max(0, Math.min(11, b.badge | 0)); if (b.minT != null) C.minT = Math.max(0, Math.min(3000, (b.minT | 0) - (b.minT | 0) % 100)); dirtyC = true; await clanIndex(D, C);
  } else if (op === 'chest') { // پاداش صندوقچه‌ی قبیله‌ی هفته‌ی گذشته
    var pv = C.prev, tier = pv ? E.cchestTier(pv.wc) : 0;
    if (!pv || !tier) return err('هفته‌ی گذشته صندوقچه‌ای باز نشد', 409);
    if (!(pv.who && pv.who[me.s])) return err('هفته‌ی گذشته درفشی برای قبیله نگرفتی', 409);
    if (P.cwc === pv.wk) return err('این صندوقچه را گرفته‌ای', 409);
    var rw = E.cchestReward(tier); P.gold += rw.gold; P.gems += rw.gems; P.cwc = pv.wk; P.mehr = (P.mehr | 0) + tier * 2;
    var cc = E.chestContents(rw.chest, E.arenaOf(P.t), (P.chestSeed = (Math.imul(P.chestSeed + 23, 2654435761) >>> 0) % 2147483647));
    var openR = { type: rw.chest, c: { gold: cc.gold + rw.gold, gems: cc.gems + rw.gems, cards: cc.cards }, fresh: E.applyContents(P, cc) }; dirtyP = true;
    if (dirtyC) await D.put(clanKey(C.id), C); await saveP(D, pid, P);
    return json({ clan: cpub(C, pid), open: openR, tier: tier, p: pub(P) });
  } else if (op === 'share') { // فرستادن بازپخش به گفت‌وگو
    var rs = b.rp, raw = JSON.stringify(rs || null);
    if (!rs || raw.length > 30000 || typeof rs.seed !== 'number' || !rs.opt || !rs.res || !Array.isArray(rs.names)) return err('بازپخش نامعتبر', 422);
    if (now - (me.lp || 0) < 60000) return err('هر دقیقه یک بازپخش', 429);
    var rb2 = new Uint32Array(2); crypto.getRandomValues(rb2); var rid = rb2[0].toString(36) + rb2[1].toString(36);
    await D.put('k3/rp/' + rid + '.json', rs); me.lp = now;
    var nm = (rs.names || []).map(function (x) { return cleanText(x, 24) || '؟'; }), mm = rs.me || 0;
    C.seq++; C.chat.push({ id: C.seq, k: 'p', s: me.s, n: P.name, rid: rid, t: nm[0] + ' در برابر ' + nm[1], w: rs.res.w === mm ? 1 : rs.res.w === -1 ? 0 : -1, c: [rs.res.c[mm] | 0, rs.res.c[1 - mm] | 0], md: rs.duo ? 'duo' : rs.pvp ? 'pvp' : rs.opt && rs.opt.lv0 === E.DRAFT_LV && rs.opt.deck1 ? 'draft' : '', ts: now });
    if (C.chat.length > 60) C.chat = C.chat.slice(-60); dirtyC = true;
  } else if (op === 'buy') { // بازارچه‌ی قبیله
    var br = E.buyClanShop(P, E.clanWk(now), b.i | 0); if (br.err) return err(br.err, 409); dirtyP = true;
  } else if (op === 'deck') { // فرستادن سپاه به گفت‌وگو تا یاران کپی کنند
    var dk = b.deck; if (!K.validDeck(dk) || dk.some(function (k) { return !P.cards[k]; })) return err('سپاه نامعتبر', 422);
    if (now - (me.lc || 0) < 2500) return err('کمی آهسته‌تر!', 429);
    me.lc = now; C.seq++; C.chat.push({ id: C.seq, k: 'd', s: me.s, n: P.name, deck: dk.slice(), lv: Math.round(dk.reduce(function (a, k) { return a + P.cards[k].lv; }, 0) / 8), ts: now }); if (C.chat.length > 60) C.chat = C.chat.slice(-60); dirtyC = true;
  } else if (op === 'warclaim') { // پاداش جنگ هفته‌ی پیش برای یارانی که یورش زده‌اند
    var wp = C.warPrev; if (!wp || !wp.done) return err('پاداش جنگی آماده نیست', 409);
    if (!(wp.by && wp.by[me.s] != null)) return err('در جنگ پیش یورشی نزدی', 409);
    if (P.wrc === wp.id) return err('این پاداش را گرفته‌ای', 409);
    var wr = E.warClaim(P, wp.id, wp.rank, now); if (dirtyC) await D.put(clanKey(C.id), C); await saveP(D, pid, P);
    return json({ clan: cpub(C, pid), war: wr, p: pub(P) });
  } else if (op === 'wars') { // رده‌بندی جنگ کنونی و پیشین
    var wx = warRoll(await D.get(WAR_IX), E.warId(now)), cur = wx.rolled ? [] : (wx.list || []);
    if (dirtyC) await D.put(clanKey(C.id), C);
    return json({ clan: cpub(C, pid), wars: { id: E.warId(now), on: E.warOn(now), start: E.warStart(now), end: E.warEnd(now), list: cur.slice(0, 30), prev: wx.prev ? { id: wx.prev.id, list: wx.prev.list.slice(0, 10) } : null }, now: now });
  } else if (op === 'fight' && oldClient(b)) { return err(OLD_MSG, 426);
  } else if (op === 'fight') { // فراخوان نبرد دوستانه در گفت‌وگو: هر یار می‌تواند بپذیرد
    if (now - (me.lf || 0) < 15000) return err('هر ۱۵ ثانیه یک فراخوان', 429);
    var fmd = b.mode === 'duo' ? 'duo' : '1v1', rb3 = new Uint32Array(2); crypto.getRandomValues(rb3); fightR = rb3[0].toString(36) + rb3[1].toString(36);
    await D.put(roomKey(fightR) + '.json', { r: fightR, a: pid, an: P.name, b: null, bn: null, cl: C.id, seed: rb3[0] >>> 0, da: P.deck.slice(), la: E.deckLevels(P, P.deck), ta: P.king, ha: E.heroOf(P), mode: fmd, lvl: K.lvlOf(P.t), ar: E.arenaOf(P.t), st: 'wait', t: now, ttl: FIGHT_TTL });
    C.chat.forEach(function (x) { if (x.k === 'f' && x.s === me.s && !x.ac) x.off = 1; });
    me.lf = now; C.seq++; C.chat.push({ id: C.seq, k: 'f', s: me.s, n: P.name, r: fightR, md: fmd, ts: now }); if (C.chat.length > 60) C.chat = C.chat.slice(-60); dirtyC = true;
  } else if (op !== 'get') return err('کار ناشناخته', 400);
  if (dirtyC) await D.put(clanKey(C.id), C);
  if (dirtyP) await saveP(D, pid, P);
  return json({ clan: cpub(C, pid), p: dirtyP ? pub(P) : undefined, creq: P.creq || 0, now: now, bought: op === 'buy' ? br.it : undefined, r: fightR });
}
async function handleAct(req, ip) {
  if (limited(ip, 'a', 90)) return err('کمی آهسته‌تر!', 429);
  var b = await readBody(req), A = await auth(b, false); if (A.err) return A.err;
  var now = Date.now(), act = String(b.a || ''), res;
  if (act === 'name') res = await setUniqueName(A, b.name);
  else if (act === 'tut') { if (!A.P.tut) { A.P.tut = 1; A.P.gold += 100; res = { ok: 1, gift: 100 }; } else res = { ok: 1 }; }
  else res = doAct(A.P, act, b, now);
  if (res.error) return json({ error: res.error, p: pub(A.P) }, 409);
  await saveP(A.D, A.pid, A.P);
  if (res.chEnd) { try { await chBoard(A.D, A.pid, A.P, res.chEnd, now); } catch (e) { } }
  res.p = pub(A.P); return json(res);
}

// ---------- نبرد ----------
function settleOpen(P, now, maxAge) {
  if (!P.open) return false;
  if (now - P.open.t < maxAge) return false;
  if (!P.open.e) E.battleReward(P, { w: 1, c: [0, 1] }, null, now); else if (P.open.e === 'ch') { var cr0 = E.chResult(P, { w: 1, c: [0, 1] }, now); if (cr0.chEnd) P.chPend = cr0.chEnd; } P.used.push(P.open.r); if (P.used.length > 40) P.used = P.used.slice(-40);
  P.open = null; return true;
}
var OLD_MSG = 'نبرد باستانی به‌روز شده؛ برای نبرد، نسخه‌ی تازه را نصب کن (یا صفحه را از نو باز کن)';
function oldClient(b) { return !b || b.sv !== K.VERSION; }
async function handleMatch(req, ip) {
  if (limited(ip, 'm', 30)) return err('کمی آهسته‌تر!', 429);
  var b = await readBody(req); if (oldClient(b)) return err(OLD_MSG, 426); var A = await auth(b, false); if (A.err) return A.err;
  var P = A.P, now = Date.now();
  // اگر نبرد قبلی تمام نشده بود ⇒ شکست
  var abandoned = false; if (P.open && !(P.open.t > now - 8 * 60000 && b.retry)) { abandoned = settleOpen(P, now, 0); }
  var deck = P.deck; if (!K.validDeck(deck) || deck.some(function (k) { return !P.cards[k]; })) return err('سپاه نامعتبر', 422);
  var a = E.arenaOf(P.t), bl = E.botLevels(a, P.king), rb = new Uint32Array(2); crypto.getRandomValues(rb);
  var EV = b.ev && !b.duo && !b.ch && !b.war ? E.eventOf(now) : null; if (EV && EV.ev.rnd) deck = E.eventDeck(P, rb[1]);
  var opt = { lvl: K.lvlOf(P.t), lv0: E.deckLevels(P, deck), lv1: bl.cards, tlv0: P.king, tlv1: bl.tower, botDeck: Math.min(K.BOT.length - 1, a) };
  if (EV) for (var ok in EV.ev.opt) opt[ok] = EV.ev.opt[ok];
  if (EV && EV.ev.mirror) { opt.deck1 = deck.slice(); opt.lv1 = bl.cards; }
  var ho = E.heroOpts(E.heroOf(P), E.botHero(rb[0] >>> 0, bl.tower)); for (var hk in ho) opt[hk] = ho[hk];
  if (b.draft) { // نبرد گزینشی: سطح یکسان برای هر دو؛ سپاه پس از گزینش با draftgo ساخته می‌شود
    opt.lv0 = opt.lv1 = E.DRAFT_LV; opt.tlv0 = opt.tlv1 = E.DRAFT_LV; opt.lvl = Math.max(3, opt.lvl); delete opt.botDeck;
    if (abandoned) await saveP(A.D, A.pid, P);
    var dseed = rb[0] >>> 0, dtok = await makeToken({ s: dseed, p: A.pid, t: now, r: rb[1].toString(36), o: opt, dr: 1 });
    return json({ draft: 1, seed: dseed, pairs: E.draftPairs(dseed), dtoken: dtok, opt: opt, abandoned: abandoned, p: pub(P) });
  }
  if (b.ch) { // جام پهلوانی: سطح کارت‌ها حداکثر ۹، حریف با هر سه برد سخت‌تر
    var cs = E.chState(P, now); if (!cs.on) { if (abandoned) await saveP(A.D, A.pid, P); return err('اول وارد جام پهلوانی شو', 409); }
    var cf = E.chFoe(P, cs.w); opt.lv0 = E.chLevels(P, deck); opt.tlv0 = Math.min(E.CH_LV, P.king); opt.lv1 = cf.cards; opt.tlv1 = cf.tower; opt.lvl = cf.lvl; opt.botDeck = Math.min(K.BOT.length - 1, (rb[1] >>> 3) % K.BOT.length);
    var hc = E.heroOpts(E.heroOf(P), E.botHero(rb[0] >>> 0, cf.tower)); for (var hk2 in hc) opt[hk2] = hc[hk2];
  }
  if (b.war && !b.duo && !b.ch) { // جنگ قبیله‌ها: یورش با سپاه خودت؛ یورش همان آغاز نبرد شمرده می‌شود
    if (!P.clan) { if (abandoned) await saveP(A.D, A.pid, P); return err('برای جنگ باید در قبیله باشی', 409); }
    if (!E.warOn(now)) { if (abandoned) await saveP(A.D, A.pid, P); return err('جنگ قبیله‌ها پنجشنبه و جمعه است', 409); }
    var ws = E.warState(P, now); if (ws.n >= E.WAR_N) { if (abandoned) await saveP(A.D, A.pid, P); return err('یورش‌های امروز تمام شد؛ فردا دوباره', 409); }
    ws.n++; opt.lvl = Math.min(5, opt.lvl + 1); opt.botDeck = Math.min(K.BOT.length - 1, (rb[1] >>> 5) % K.BOT.length);
  }
  if (b.duo) { opt.duo = 1; opt.hum = [0]; opt.lv2 = bl.cards; opt.lv3 = bl.cards; opt.allyLvl = Math.max(2, opt.lvl); }
  var seed = rb[0] >>> 0, r = rb[1].toString(36);
  P.open = { r: r, t: now }; if (EV) P.open.e = EV.ev.id; if (b.duo) P.open.e = 'duo'; if (b.ch) P.open.e = 'ch'; var isWar = b.war && !b.duo && !b.ch; if (isWar) P.open.e = 'war';
  await saveP(A.D, A.pid, P);
  var tk0 = { s: seed, p: A.pid, t: now, r: r, o: opt, d: deck }; if (EV) tk0.e = EV.ev.id; if (b.duo) tk0.du = 1; if (b.ch) tk0.ch = 1; if (isWar) tk0.wr = 1;
  var tok = await makeToken(tk0);
  return json({ seed: seed, opt: opt, deck: deck, token: tok, abandoned: abandoned, ev: EV ? EV.ev.id : null, duo: b.duo ? 1 : 0, ch: b.ch ? 1 : 0, war: isWar ? 1 : 0, p: pub(P) });
}
async function handleDraftGo(req, ip) {
  if (limited(ip, 'm', 30)) return err('کمی آهسته‌تر!', 429);
  var b = await readBody(req), tk = await readToken(b && b.dtoken); if (!tk || !tk.dr) return err('توکن نامعتبر', 403);
  var A = await auth(b, false); if (A.err) return A.err; if (A.pid !== tk.p) return err('حساب با نبرد نمی‌خواند', 403);
  var now = Date.now(); if (now - tk.t > 10 * 60000) return err('زمان گزینش گذشت', 410);
  var dk = E.draftDecks(tk.s, b.picks); if (!dk) return err('گزینش نامعتبر', 422);
  var P = A.P; if (P.used.indexOf(tk.r) >= 0) return err('این گزینش قبلاً به نبرد رفته', 409);
  if (P.open && P.open.r === tk.r) return err('این نبرد گزینشی پیش‌تر آغاز شده', 409);
  if (P.open) settleOpen(P, now, 0);
  var opt = {}; for (var k in tk.o) opt[k] = tk.o[k]; opt.deck1 = dk[1];
  P.open = { r: tk.r, t: now, e: 'draft' }; await saveP(A.D, A.pid, P);
  var tok = await makeToken({ s: tk.s, p: A.pid, t: now, r: tk.r, o: opt, d: dk[0], dr: 1 });
  return json({ seed: tk.s, opt: opt, deck: dk[0], token: tok, draft: 1, p: pub(P) });
}
async function handleSubmit(req, ip) {
  if (limited(ip, 'v', 300)) return err('کمی آهسته‌تر!', 429);
  var b = await readBody(req); if (!b) return err('bad json');
  var tk = await readToken(b.token); if (!tk) return err('توکن نامعتبر', 403);
  var sk = skOf(b.sk); if (!sk || (await pidFromSk(sk)) !== tk.p) return err('حساب با نبرد نمی‌خواند', 403);
  var now = Date.now();
  if (now - tk.t > 40 * 60000) return err('این نبرد خیلی قدیمی شده', 403);
  if (!K.validInputs(b.inputs)) return err('ورودی نامعتبر', 422);
  var ih = (await sha256hex(JSON.stringify(b.inputs))).slice(0, 32), bt, c = cfg();
  var opt = {}; for (var k in tk.o) opt[k] = tk.o[k]; opt.deck0 = tk.d;
  if (b.snap) {
    if (!same(b.sig, await signSnap(tk.r, ih, b.snap))) return err('وضعیت میانی دست‌کاری شده', 403);
    bt = K.restore(b.snap); if (!bt || bt.seed !== tk.s) return err('وضعیت نامعتبر', 403);
  } else bt = new K.Battle(tk.s, opt);
  var bud = Math.max(1500, Math.min(8000, (b.bud | 0) || c.budget || 2600)); // کلاینت اندازه‌ی تکه را پیشنهاد می‌دهد و اگر لبه نکشید کمش می‌کند
  var r = K.chunk(bt, b.inputs, bud);
  if (r.bad) return err('حرکتی غیرمجاز در نبرد بود', 422);
  if (!r.done) { var sn = bt.snap(); return json({ cont: 1, snap: sn, sig: await signSnap(tk.r, ih, sn), p: Math.min(99, Math.round(r.tick / K.MATCH * 100)) }); }
  var sum = r.res;
  if (sum.w !== b.w || !Array.isArray(b.c) || sum.c[0] !== b.c[0] || sum.c[1] !== b.c[1]) return err('نتیجه با بازپخش لبه نمی‌خواند', 422);
  if (now - tk.t < sum.ticks / K.TPS * 1000 * 0.9 + 1500) return err('این نبرد خیلی سریع تمام شد!', 422);
  var D = db(), P = await loadP(D, tk.p); if (!P) return err('حساب پیدا نشد', 404);
  if (!P.used) P.used = [];
  if (P.used.indexOf(tk.r) >= 0) return err('این نبرد قبلاً ثبت شده', 409);
  P.used.push(tk.r); if (P.used.length > 40) P.used = P.used.slice(-40);
  if (P.open && P.open.r === tk.r) P.open = null;
  var reward = tk.wr ? E.warReward(P, sum, now) : tk.ch ? E.chResult(P, sum, now) : tk.dr ? E.draftReward(P, sum, now) : tk.du ? E.duoReward(P, sum, now) : tk.e ? E.eventReward(P, sum, now) : E.battleReward(P, sum, bt.stat[0], now);
  try { reward.kx = E.battleXP(P, sum); } catch (e) { } // تجربه و سطح حساب
  var old = P.t - reward.dt;
  if (!tk.dr) E.deckStat(P, tk.d, sum.w === 0, now); // آمار سپاه (گزینشی سپاه خودت نیست)
  await saveP(D, tk.p, P);
  if (P.name && (P.t !== old)) await updateBoard(D, tk.p, P);
  await bumpStats(D, false);
  if (P.clan && sum.c[0] > 0) { try { reward.clan = await clanAddCrowns(D, P, tk.p, sum.c[0], now); } catch (e) { } }
  if (reward.chEnd) { try { await chBoard(D, tk.p, P, reward.chEnd, now); } catch (e) { } }
  if (tk.wr && P.clan) { try { reward.cwar = await warAdd(D, P, tk.p, reward.pts, now); } catch (e) { } }
  return json({ ok: 1, reward: reward, verified: true, ticks: sum.ticks, p: pub(P) });
}
async function handleForfeit(req, ip) {
  var b = await readBody(req), tk = await readToken(b && b.token); if (!tk) return err('توکن نامعتبر', 403);
  var A = await auth(b, false); if (A.err) return A.err; if (A.pid !== tk.p) return err('حساب با نبرد نمی‌خواند', 403);
  var P = A.P; if (P.used.indexOf(tk.r) >= 0) return err('ثبت شده', 409);
  P.used.push(tk.r); if (P.open && P.open.r === tk.r) P.open = null;
  if (!tk.dr) E.deckStat(P, tk.d, false, Date.now());
  var reward = tk.wr ? E.warReward(P, { w: 1, c: [0, 3] }, Date.now()) : tk.ch ? E.chResult(P, { w: 1, c: [0, 3] }, Date.now()) : tk.dr ? E.draftReward(P, { w: 1, c: [0, 3] }, Date.now()) : tk.du ? E.duoReward(P, { w: 1, c: [0, 3] }, Date.now()) : tk.e ? E.eventReward(P, { w: 1, c: [0, 3] }, Date.now()) : E.battleReward(P, { w: 1, c: [0, 3] }, null, Date.now());
  await saveP(A.D, A.pid, P); if (reward.chEnd) { try { await chBoard(A.D, A.pid, P, reward.chEnd, Date.now()); } catch (e) { } }
  if (tk.wr && P.clan) { try { reward.cwar = await warAdd(A.D, P, A.pid, 0, Date.now()); } catch (e) { } }
  return json({ ok: 1, reward: reward, p: pub(P) });
}
// تالار هفتگی جام پهلوانی (بهترین جام هر پهلوان در هفته)
function chRoll(bd, wk) { // آغاز هفته‌ی تازه‌ی تالار: نخستین هفته‌ی پیش، قهرمان می‌شود
  if (!bd) return { wk: wk, list: [], rolled: 1 };
  if (bd.wk === wk) return bd;
  var top = bd.wk === wk - 1 && bd.list && bd.list[0], prev = top ? { wk: bd.wk, top: { p: top.p, n: top.n, w: top.w, l: top.l } } : null;
  return { wk: wk, list: [], prev: prev, rolled: 1 };
}
async function champCheck(D, pid, P, now) {
  var wk = E.clanWk(now); if (P.chcw === wk) return null;
  var bd = await D.get('k3/chtop.json'), r = chRoll(bd, wk);
  if (r.rolled && bd) { delete r.rolled; await D.put('k3/chtop.json', r); boardCache.at = 0; }
  P.chcw = wk; var won = r.prev && r.prev.top && r.prev.top.p === pid.slice(0, 10) && r.prev.wk === wk - 1;
  if (won) { P.chc = { wk: r.prev.wk, w: r.prev.top.w }; P.chcN = (P.chcN | 0) + 1; }
  await saveP(D, pid, P); return won ? P.chc : null;
}
async function chBoard(D, pid, P, res, now) {
  if (!P.name || res.w < 3) return;
  var wk = E.clanWk(now), bd = chRoll(await D.get('k3/chtop.json'), wk); delete bd.rolled;
  var id = pid.slice(0, 10), old = bd.list.filter(function (x) { return x.p === id; })[0];
  if (old && (old.w > res.w || (old.w === res.w && old.l <= res.l))) return;
  bd.list = bd.list.filter(function (x) { return x.p !== id; }); bd.list.push({ p: id, n: P.name, w: res.w, l: res.l, at: now, k: P.king, b: (E.chBadge(P.ch && P.ch.mb) || {}).k || 0, cf: E.isChamp(P, now) ? 1 : 0 });
  bd.list.sort(function (a, b) { return b.w - a.w || a.l - b.l || a.at - b.at; }); bd.list = bd.list.slice(0, 30);
  await D.put('k3/chtop.json', bd); boardCache.at = 0;
}

// ---------- تالار افتخار و آمار ----------
var boardCache = { at: 0, data: null };
async function updateBoard(D, pid, P) {
  var bd = (await D.get('k3/top.json')) || { top: [] }, id = pid.slice(0, 10);
  var list = bd.top.filter(function (e) { return e.p !== id; });
  list.push({ n: P.name, t: P.t, p: id, k: P.king, w: P.stats.wins });
  list.sort(function (a, b) { return b.t - a.t || b.w - a.w; });
  bd.top = list.slice(0, 100); await D.put('k3/top.json', bd); boardCache.at = 0;
}
var statsPending = { players: 0, games: 0, at: Date.now() };
async function bumpStats(D, newPlayer) {
  // آمار جمعی را دسته‌ای می‌نویسیم تا درخواست‌های فضای ابری کم بماند
  if (newPlayer) statsPending.players++; else statsPending.games++;
  if (Date.now() - statsPending.at < 60000 && statsPending.players + statsPending.games < 20) return;
  var s = (await D.get('k3/stats.json')) || { players: 0, games: 0 };
  s.players += statsPending.players; s.games += statsPending.games; statsPending = { players: 0, games: 0, at: Date.now() };
  await D.put('k3/stats.json', s);
}
async function handleBoard() {
  if (boardCache.data && Date.now() - boardCache.at < 15000) return json(boardCache.data);
  var D = db(), r = await Promise.all([D.get('k3/top.json'), D.get('k3/stats.json'), D.get('k3/chtop.json')]), cb = r[2] ? chRoll(r[2], E.clanWk(Date.now())) : { list: [] }, ct = cb.list, pv = cb.prev && cb.prev.top ? { n: cb.prev.top.n, w: cb.prev.top.w, l: cb.prev.top.l } : null;
  boardCache = { at: Date.now(), data: { top: ((r[0] && r[0].top) || []).slice(0, 50), players: (r[1] && r[1].players) || 0, games: (r[1] && r[1].games) || 0, ch: ct.map(function (x) { return { n: x.n, w: x.w, l: x.l, k: x.k, b: x.b | 0, cf: x.cf | 0 }; }), chPrev: pv } };
  return json(boardCache.data);
}

// ---------- بارگذاری فایل‌های بازی در فضای ابری (فقط مدیر؛ امضا با رمز سرور) ----------
async function handleAdminPut(req, url) {
  var key = String(url.searchParams.get('key') || '');
  if (!/^game\/[A-Za-z0-9_.\/-]+$/.test(key) || key.indexOf('..') >= 0) return err('کلید نامعتبر', 400);
  var good = b64u(await hmac('SHA-256', cfg().secret, 'admin|' + key));
  if (!same(req.headers.get('x-admin') || '', good)) return err('اجازه نیست', 403);
  var D = db(); if (D === MemStore) return err('فضای ابری وصل نیست (CFG)', 503);
  var cc = req.headers.get('x-cache'); if (cc && !/^(no-cache|public, max-age=\d+)$/.test(cc)) cc = null;
  var st = await D.putPublic(key, await req.arrayBuffer(), req.headers.get('content-type'), cc);
  return json({ ok: st >= 200 && st < 300, status: st, key: key });
}
// ---------- مسیریاب ----------
function cors(r) { r.headers.set('access-control-allow-origin', '*'); r.headers.set('access-control-allow-headers', 'content-type'); r.headers.set('access-control-allow-methods', 'GET,POST,OPTIONS'); return r; }
async function handleRequest(request) {
  var url = new URL(request.url), path = url.pathname;
  var ip = request.headers.get('x-real-ip') || request.headers.get('ar-real-ip') || (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || null;
  try {
    if (request.method === 'OPTIONS') return cors(new Response(null, { status: 204 }));
    var P = request.method === 'POST';
    if (path === '/api/v2/hello' && P) return cors(await handleHello(request, ip));
    if (path === '/api/v2/act' && P) return cors(await handleAct(request, ip));
    if (path.indexOf('/api/v2/clan/') === 0 && P) return cors(await handleClan(request, ip, path.slice(13)));
    if (path.indexOf('/api/v2/pvp/') === 0 && P) return cors(await handlePvp(request, ip, path.slice(12)));
    if (path === '/api/v2/draftgo' && P) return cors(await handleDraftGo(request, ip));
    if (path === '/api/v2/match' && P) return cors(await handleMatch(request, ip));
    if (path === '/api/v2/submit' && P) return cors(await handleSubmit(request, ip));
    if (path === '/api/v2/forfeit' && P) return cors(await handleForfeit(request, ip));
    if (path === '/api/v2/board') return cors(await handleBoard());
    if (path === '/api/v2/admin/put' && P) return await handleAdminPut(request, url);
    if (path === '/api/v2/health') {
      var hs = { ok: true, v: K.VERSION, store: db() === MemStore ? 'memory' : 's3', time: Date.now() };
      if (hs.store === 's3' && url.searchParams.get('deep') === '1') { try { await db().get('k3/stats.json'); hs.s3 = 'ok'; hs.sig = S3MODE; } catch (e) { hs.s3 = String(e.message || e); } }
      if (hs.store === 's3' && url.searchParams.get('diag') === '1') hs.diag = await db().diag();
      return cors(json(hs));
    }
    if (path === '/' || path === '/index.html' || path === '/play') { var c0 = cfg(); if (c0.s3 && c0.s3.bucket) return Response.redirect('https://' + c0.s3.bucket + '.' + (c0.s3.endpoint || 's3.ir-central1.arvanstorage.ir') + '/' + CLIENT_PATH, 302); return new Response('کارزار — سرور بازی (فضای ابری هنوز وصل نشده)', { headers: { 'content-type': 'text/plain; charset=utf-8' } }); }
    return cors(new Response('پیدا نشد', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } }));
  } catch (e) {
    return cors(json({ error: 'خطای لبه', detail: String(e && e.message || e).slice(0, 200) }, 500));
  }
}
addEventListener('fetch', function (event) { event.respondWith(handleRequest(event.request)); });

;
var LSK = 'kz3_srv';
try { var saved = JSON.parse(localStorage.getItem(LSK) || '{}'); for (var sk0 in saved) MEM[sk0] = saved[sk0]; } catch (e) { }
function persist() {
  try { var o = {}, rp = []; for (var k in MEM) { if (k.indexOf('k3/rp/') === 0) rp.push(k); else o[k] = MEM[k]; }
    rp.slice(-8).forEach(function (k) { o[k] = MEM[k]; }); localStorage.setItem(LSK, JSON.stringify(o)); } catch (e) { }
}
var put0 = MemStore.put; MemStore.put = async function (k, o) { await put0(k, o); persist(); };
globalThis.KZ_LOCAL = function (req) { return handleRequest(req); };
})();
