// کارزار — صفحه‌های بیرون از نبرد: نوار بالا، پنج زبانه، صندوقچه‌ها، مجموعه، فروشگاه، جاده‌ی جام، مأموریت‌ها
import * as ART from './artimg.js';
import { chestSVG } from './chests.js';
const KZ = globalThis.KZ, ECO = globalThis.ECO, fa = ECO.faNum;
const $ = id => document.getElementById(id);
let P = null, API = null, tab = 'battle', pick = null;
const KEY = 'kz3_p1';
// ---------- ارتباط با سرور (لبه‌ی آروان) ----------
let online = false, sk = null, offset = 0, connP = null;
const APIBASE = (globalThis.KZ_API || '') + '/api/v2/';
// بی‌سرور: همان کد سرور داخل خود بازی (src/localsrv.js)؛ ذخیره روی همین دستگاه
const LOCAL = globalThis.KZ_API === 'local' || (/^(localhost|127\.)/.test(location.hostname) && /[?&]local=1/.test(location.search));
let localP = null;
function localSrv() { return localP || (localP = globalThis.KZ_LOCAL ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'src/localsrv.js' + (window.KZ_BUNDLE ? '?v=' + window.KZ_BUNDLE : ''); s.onload = () => globalThis.KZ_LOCAL ? ok() : no(new Error('localsrv: بارگذاری ناقص')); s.onerror = () => no(new Error('localsrv: فایل سرور درون‌بازی باز نشد')); document.head.appendChild(s); }).catch(e => { localP = null; throw e; })); }
async function apiFetch(p, o) { if (LOCAL) { await localSrv(); return globalThis.KZ_LOCAL(new Request('https://local.kz/api/v2/' + p, o)); } return fetch(APIBASE + p, o); }
export function isLocal() { return LOCAL; }
try { if (window.KZApp && KZApp.store) window.KZ_STORE = KZApp.store() || window.KZ_STORE || ''; } catch (e) { } // پرچم فروشگاه از خود اپ (پس از به‌روزرسانی هم می‌ماند)
const now = () => Date.now() + offset;
export function isOnline() { return online; }
async function post(p, b) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await apiFetch(p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ sk, sv: KZ.VERSION }, b || {})), signal: ctl.signal });
    const j = await r.json().catch(() => ({}));
    if (r.status === 426) updNotice(window.KZApp ? 'check' : 'web', '');
    if (!r.ok) { const e = new Error(j.error || 'خطای سرور'); e.j = j; e.st = r.status; throw e; }
    return j;
  } finally { clearTimeout(to); }
}
function setP(p) { if (!p) return; offset = p.now - Date.now(); delete p.now; P = p; save(); }
async function act(a, b) {
  if (!online) { toast('برای این کار اتصال به سرور لازم است'); throw new Error('offline'); }
  try { const j = await post('act', Object.assign({ a }, b || {})); setP(j.p); refresh(); return j; }
  catch (e) { if (e.j && e.j.p) setP(e.j.p); if (e.message !== 'offline') toast(e.message); refresh(); throw e; }
}
async function connect() {
  try { sk = localStorage.getItem('kz3_sk'); } catch (e) { }
  if (!sk || !/^[0-9a-f]{32}$/.test(sk)) { const a = new Uint8Array(16); crypto.getRandomValues(a); sk = [...a].map(v => ('0' + v.toString(16)).slice(-2)).join(''); try { localStorage.setItem('kz3_sk', sk); } catch (e) { } }
  try { const j = await post('hello', {}); setP(j.p); online = true; if (j.abandoned) toast('نبرد نیمه‌کاره‌ی قبلی شکست حساب شد'); if (j.chEnd) setTimeout(() => chEndShow(j.chEnd), 1200); if (j.champ) setTimeout(() => champShow(j.champ), j.chEnd ? 4000 : 1600); }
  catch (e) {
    connErr = ((e && (e.name === 'AbortError' ? 'زمان پاسخ تمام شد' : e.message)) || String(e)) + (e && e.st ? ' [' + e.st + ']' : '');
    if (LOCAL && (connTry = (connTry || 0) + 1) < 3) return setTimeout(connect, 1500 * connTry);   // سرور درون‌بازی: دوباره
    online = false; toast('بی‌اتصال: فقط نبرد تمرینی (بی‌جایزه)');
  }
  if (online) { connErr = ''; connTry = 0; }
  refresh();
}
let connErr = '', connTry = 0;
export function retryConnect() { connTry = 0; return connect(); }

export function profile() { return P; }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { } }
function load() {
  try { P = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { P = null; }
  if (!P || P.v !== 1) P = ECO.newProfile(now());
  // کارت‌های تازه‌ای که با به‌روزرسانی بازی آزاد شده‌اند
  KZ.ORDER.forEach(k => { if (!P.cards[k] && (KZ.UNLOCK[k] || 0) === 0) P.cards[k] = { lv: 1, n: 0 }; });
  if (!KZ.validDeck(P.deck) || P.deck.some(k => !P.cards[k])) P.deck = KZ.START_DECK.filter(k => P.cards[k]).concat(KZ.ORDER.filter(k => P.cards[k])).filter((v, i, a) => a.indexOf(v) === i).slice(0, 8);
  save();
}
const sfx = n => API && API.sfx && API.sfx(n);
function toast(t) { API.toast(t); }
function chestHTML(type, big) { const c = ECO.CHESTS[type]; if (ART.has('chests', type)) return `<div class="chest img${big ? ' big' : ''}"><img src="art/chests/${type}.png" alt=""></div>`; return `<div class="chest svg${big ? ' big' : ''}">${chestSVG(type)}</div>`; }
function cardEl(key, extra) {
  const c = KZ.CARDS[key], d = document.createElement('div'); d.className = 'card rar' + (c.rar || 0);
  d.innerHTML = '<canvas width="300" height="360"></canvas><b class="cost">' + fa(c.cost) + '</b><i class="nm">' + c.fa + '</i>' + (extra || '');
  d.querySelector('canvas').getContext('2d').drawImage(API.portrait(key), 0, 0); return d;
}

// ---------- ساختار ----------
function build() {
  const ui = document.createElement('div'); ui.id = 'metaRoot';
  ui.innerHTML = `
  <div id="topbar"><div id="king"><div class="kb" id="kLv">۱</div><div class="kx"><b id="pName2">پهلوان</b><div class="xpbar"><i id="kXp"></i></div></div></div>
    <div class="cur"><span class="chip"><span class="coin"></span><b id="cGold">۰</b></span><span class="chip"><span class="gem"></span><b id="cGems">۰</b></span><button id="setBtn" aria-label="تنظیمات">⚙️</button></div></div>
  <div id="pg-shop" class="page dim hide"><div class="wrap"><h2>فروشگاه</h2><h3>پیشنهاد امروز</h3><div class="shopgrid" id="shopDaily"></div>
    <h3>صندوقچه‌ها</h3><div class="shopgrid" id="shopChests"></div><h3>سکه</h3><div class="shopgrid" id="shopGold"></div></div></div>
  <div id="pg-cards" class="page dim hide"><div class="wrap"><h2>سپاه من <small id="avg2" style="font-size:13px;color:#9ff3e6"></small></h2>
    <div class="dsub" id="deckHint">هشت کارت برای نبرد. برای جابه‌جایی، کارتی از گنجینه را بزن و «به سپاه» را انتخاب کن.</div>
    <div class="dtabs" id="dTabs"></div><div class="deck8" id="deck8"></div><div class="dacts"><button id="dShare">📤 به قبیله</button><button id="dCode">🔗 کد سپاه</button><button id="dStat">📊 آمار</button></div><h3>گنجینه‌ی پهلوانان <small id="collN" style="color:#cdb98f"></small></h3><div class="coll" id="coll"></div></div></div>
  <div id="pg-battle" class="page"><div class="wrap" style="width:100%">
    <div class="arenaBan" id="arenaBan"><div class="an" id="arenaName">باغ ارم</div><div class="at"><span class="cup"></span><b id="tVal2">۰</b></div></div>
    <div id="guideBan" class="hide"><div class="gbh"><span class="gbk">🧭</span><b>راه پهلوان</b><span class="gbbar"><i id="gbFill"></i></span><span class="gbn" id="gbN"></span></div><div class="gbs"><span class="gbi" id="gbIc"></span><span class="gbt" id="gbT"></span><span class="gbr" id="gbR"></span><button class="gbgo" id="gbGo">برو</button><span class="gbhand">👆</span></div></div>
    <!-- صفحه‌ی اصلی خلوت: کناره‌ها دکمه‌های گرد، پایین دکمه‌ی بزرگ نبرد و جای صندوقچه‌ها، حالت‌ها در برگه‌ی جدا -->
    <div class="sideL"><button id="freeBtn" class="mini"><div class="mini-chest">${chestHTML('rayegan')}</div><div class="mt"><b>رایگان</b><small id="freeTxt"></small></div></button><button id="crownBtn" class="mini"><div class="mini-chest">${chestHTML('darafsh')}</div><div class="mt"><b>درفش</b><div class="prog"><i id="crownProg"></i></div><small id="crownTxt"></small></div></button><button id="heroBan" class="mini"><span class="hbi" id="hbIc">🌀</span><div class="mt"><b id="hbName">یل شمشیرزن</b><small>قهرمان من · آراستن</small></div></button></div>
    <div class="sideR"><button id="passMini" class="mini"><span class="pmk">🏵️</span><div class="mt"><b id="pmName">مسیر فصل</b><span class="pmbar"><i id="pmFill"></i><b id="pmTxt"></b></span></div><span class="pmt2" id="pmTier">۰</span></button><button id="friendsBtn" class="mini fr"><span class="pmk">👥</span><div class="mt"><b>دوستان</b><small id="frOn">آنلاین</small></div><i class="frDot hide" id="frDot"></i></button></div>
    <div class="bsec"><div class="playRow"><button class="modeBtn" id="modeBtn"><span>🎯</span><small>حالت‌ها</small></button><button class="big" id="btnPlay2"><span>⚔</span> به کارزار</button></div></div>
    <div class="slots" id="slots"></div>
    <div id="modeSheet" class="msheet hide"><div class="msbox"><div class="msh"><b>حالت نبرد</b><button class="msx" id="modeX">✕</button></div>
      <div class="modes"><button id="chBan" class="mode mch"><span class="mi">🏆</span><b>جام پهلوانی</b><small class="cbp" id="chPips"></small><span class="mtag" id="chGo">ورود</span></button><button id="btnDuo" class="mode mdu"><span class="mi">🤝</span><b>۲ در برابر ۲</b><small>با یار</small></button><button id="btnDraft" class="mode mdr"><span class="mi">🃏</span><b>گزینشی</b><small>سطح برابر</small></button><button id="btnWar" class="mode mwr"><span class="mi">⚔</span><b>جنگ قبیله</b><small id="warTxt">پنجشنبه</small><span class="mtag hide" id="warTag"></span></button></div></div></div>
    </div></div></div>
  <div id="pg-events" class="page dim hide"><div class="wrap"><div id="passCard"></div><div id="evCard"></div><h2>مأموریت‌های امروز</h2><div id="quests"></div>
    <h3>رویدادهای هفته‌های بعد</h3><div id="evNext" class="soon"></div></div></div>
  <div id="pg-clan" class="page dim hide"><div class="wrap">${location.host === "karzar.app" ? "" : `<a class="apkdl" href="../karzar.apk" download="karzar.apk"><span class="ai">📱</span><span><b>نبرد باستانی برای اندروید</b><small>دانلود مستقیم، حدود ۵ مگابایت؛ اجرای روان‌تر روی گوشی</small></span></a>`}<div id="clanArea"></div><div class="fbox"><div class="fk">⚔ نبرد دوستانه</div><div class="ft">نام پهلوانی دوستت را بنویس تا دعوتش کنی. بدون جام و جایزه، فقط برای افتخار!</div><div class="fr"><input id="fName" maxlength="16" placeholder="نام دوستت"><button id="fGo">دعوت</button></div><div class="fme" id="fMe"></div></div>
    <h3>آمار من</h3><div id="myStats" class="dsub"></div></div></div>
  <div id="nav"><button data-t="shop"><span class="ic">🛒</span>فروشگاه<i class="dot"></i></button><button data-t="cards"><span class="ic">🃏</span>سپاه<i class="dot"></i></button><button data-t="battle" class="on"><span class="ic">⚔️</span>نبرد<i class="dot"></i></button><button data-t="events"><span class="ic">📜</span>مأموریت<i class="dot"></i></button><button data-t="clan"><span class="ic">🛡️</span>قبیله<i class="dot"></i></button></div>`;
  document.body.appendChild(ui);
  $('nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { sfx('ui'); show(b.dataset.t); } });
  $('btnPlay2').onclick = () => { sfx('ui'); startMatch(); };
  $('modeBtn').onclick = () => { sfx('ui'); $('modeSheet').classList.remove('hide'); };
  $('modeX').onclick = () => $('modeSheet').classList.add('hide');
  $('modeSheet').addEventListener('click', e => { if (e.target.id === 'modeSheet' || e.target.closest('.mode')) $('modeSheet').classList.add('hide'); });
  $('friendsBtn').onclick = () => { sfx('ui'); openFriends(); };
  $('btnDuo').onclick = () => { sfx('ui'); duoMenu(); };
  $('btnDraft').onclick = () => { sfx('ui'); startDraft(); };
  $('btnWar').onclick = () => { sfx('ui'); openWar(); };
  $('freeBtn').onclick = () => { if (ECO.freeState(P, now()).n < 1) return toast('صندوقچه‌ی رایگان بعدی: ' + ECO.fmtTime(ECO.freeState(P, now()).next)); act('free').then(j => openAnim(j.open)).catch(() => { }); };
  $('crownBtn').onclick = () => { const cs = ECO.crownState(P, now()); if (cs.claimed || cs.n < 10) return toast(cs.claimed ? 'صندوقچه‌ی درفش امروز را گرفته‌ای؛ فردا دوباره' : 'با گرفتن ۱۰ درفش در نبردها باز می‌شود'); act('crown').then(j => openAnim(j.open)).catch(() => { }); };
  $('arenaBan').onclick = () => { sfx('ui'); showRoad(); };
  $('setBtn').onclick = () => { sfx('ui'); openSettings(); };
  $('fGo').onclick = () => { const n = $('fName').value.trim(); if (n.length < 2) return toast('نام دوستت را بنویس'); sfx('ui'); pvpInvite(n); };
  $('king').onclick = () => { sfx('ui'); openProfile(); };
  $('heroBan').onclick = () => { sfx('ui'); openProfile(true); };
  $('passMini').onclick = () => { sfx('ui'); openPass(); };
  $('chBan').onclick = () => { sfx('ui'); openChallenge(); };
  $('guideBan').onclick = e => { if (e.target.closest('#gbGo')) return; sfx('ui'); openGuide(); };
  $('gbGo').onclick = () => guideGo();
  $('dTabs').onclick = e => { const b = e.target.closest('button'); if (!b || +b.dataset.i === (P.deckIx | 0)) return; sfx('ui'); pick = null; act('deckSel', { ix: +b.dataset.i }).then(() => { sfx('deploy'); toast('دسته‌ی ' + fa(+b.dataset.i + 1)); }).catch(() => { }); };
  $('dShare').onclick = async () => { if (!online || !P.clan) return toast('برای فرستادن سپاه باید در قبیله باشی'); try { await clanPost('deck', { deck: P.deck }); CL = null; sfx('naqare'); toast('سپاهت در گفت‌وگوی قبیله گذاشته شد'); } catch (e) { toast(e.message || 'نشد'); } };
  $('dCode').onclick = () => { sfx('ui'); deckCode(); };
  $('dStat').onclick = () => { sfx('ui'); openDeckStats(); };
}
export async function startMatch(ev, duo, ch, war) {
  if (connP) await connP;
  if (ch && !online) return toast('جام پهلوانی اتصال به سرور می‌خواهد');
  if (war && !online) return toast('جنگ قبیله‌ها اتصال به سرور می‌خواهد');
  if (!online) {
    const a = ECO.arenaOf(P.t), bl = ECO.botLevels(a, P.king), E = ev ? ECO.eventOf(now()).ev : null;
    toast('بی‌اتصال: نبرد تمرینی، بدون جام و جایزه');
    const opt = Object.assign({ lvl: KZ.lvlOf(P.t), lv0: ECO.deckLevels(P), lv1: bl.cards, tlv0: P.king, tlv1: bl.tower, botDeck: Math.min(KZ.BOT.length - 1, a) }, ECO.heroOpts(ECO.heroOf(P), ECO.botHero((Math.random() * 4e9) >>> 0, bl.tower)), E && !duo ? E.opt : {}, duo ? { duo: 1, hum: [0], lv2: bl.cards, lv3: bl.cards, allyLvl: Math.max(2, KZ.lvlOf(P.t)) } : {});
    return API.startBattle({ practice: true, duo: !!duo, deck: E && E.rnd && !duo ? ECO.eventDeck(P, (Math.random() * 4e9) >>> 0) : P.deck, opt, ev: E && !duo ? E.id : null });
  }
  try { const j = await post('match', war ? { war: 1 } : ch ? { ch: 1 } : duo ? { duo: 1 } : ev ? { ev: 1 } : {}); setP(j.p); if (j.abandoned) toast('نبرد نیمه‌کاره‌ی قبلی شکست حساب شد'); API.startBattle({ seed: j.seed, opt: j.opt, deck: j.deck, token: j.token, ev: j.ev || null, duo: !!j.duo, ch: !!j.ch, war: !!j.war }); }
  catch (e) { toast(e.message || 'اتصال برقرار نشد'); if (!e.st && !ch && !war) { online = false; startMatch(ev, duo); } }
}
function botFor() { const a = ECO.arenaOf(P.t), bl = ECO.botLevels(a, P.king); return { lvl: KZ.lvlOf(P.t), deck: Math.min(KZ.BOT.length - 1, a), cards: bl.cards, tower: bl.tower }; }
export function currentTab() { return tab; }
export function show(t) {
  const was = tab; tab = t; ['shop', 'cards', 'battle', 'events', 'clan'].forEach(x => $('pg-' + x).classList.toggle('hide', x !== t));
  if (t === 'clan' && was !== 'clan') setTimeout(clanShow, 0);
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  slideIn(t); refresh();
}
// ---------- موشن: پرواز سکه و گوهر به نوار بالا ----------
const shown = { g: null, m: null }; let curPend = false, lastTap = null;
addEventListener('pointerdown', e => { lastTap = [e.clientX, e.clientY, performance.now()]; }, true);
function curBusy() { return document.body.classList.contains('inbattle') || document.getElementById('opener') || document.getElementById('arenaUp'); }
const tgt = { g: 0, m: 0 }; let curT = 0;
function curAnim(k, v) {
  const el = $(k === 'g' ? 'cGold' : 'cGems'); tgt[k] = v;
  if (shown[k] == null || v <= shown[k]) { shown[k] = v; el.textContent = fa(v); return; }
  clearTimeout(curT); curT = setTimeout(curTry, 90); // پنجره‌ی صندوقچه ممکن است همین الان باز شود
}
function curTry() {
  if (curBusy()) { curPend = true; return; }
  curPend = false;
  const src = lastTap && performance.now() - lastTap[2] < 5000 ? lastTap : [innerWidth / 2, innerHeight * 0.45];
  ['g', 'm'].forEach((k, j) => {
    const v = tgt[k], from = shown[k]; if (v <= from) return; shown[k] = v; const el = $(k === 'g' ? 'cGold' : 'cGems');
    setTimeout(() => flyCur(k, v - from, src, () => { const chip = el.parentElement; chip.classList.remove('bump'); void chip.offsetWidth; chip.classList.add('bump'); countRange(el, from, v); }), j * 250);
  });
}
function countRange(el, a, b) { const t0 = performance.now(), dur = 600; const f = t => { const q = Math.min(1, (t - t0) / dur); el.textContent = fa(Math.round(a + (b - a) * q * (2 - q))); if (q < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
function flyCur(k, n, src, done) {
  const icon = $(k === 'g' ? 'cGold' : 'cGems').parentElement.querySelector(k === 'g' ? '.coin' : '.gem'); if (!icon) return done();
  const tr = icon.getBoundingClientRect(), tx = tr.left + tr.width / 2, ty = tr.top + tr.height / 2, cnt = Math.min(14, 4 + Math.round(Math.sqrt(n) / 2));
  let left = cnt;
  for (let i = 0; i < cnt; i++) {
    const c = document.createElement('span'); c.className = (k === 'g' ? 'coin' : 'gem') + ' flyc'; document.body.appendChild(c);
    const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 50, mx = src[0] + Math.cos(a) * r, my = src[1] + Math.sin(a) * r * 0.8;
    c.style.left = src[0] + 'px'; c.style.top = src[1] + 'px';
    c.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }, { transform: `translate(calc(-50% + ${mx - src[0]}px),calc(-50% + ${my - src[1]}px)) scale(1.25)`, opacity: 1, offset: 0.3 },
      { transform: `translate(calc(-50% + ${mx - src[0]}px),calc(-50% + ${my - src[1] - 10}px)) scale(1.1)`, opacity: 1, offset: 0.42 },
      { transform: `translate(calc(-50% + ${tx - src[0]}px),calc(-50% + ${ty - src[1]}px)) scale(.7)`, opacity: 1 }],
      { duration: 900 + Math.random() * 200, delay: i * 45, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'both' }).onfinish = () => { c.remove(); if (i % 3 === 0) sfx('pick'); if (--left === 0) done(); };
  }
}
// جابه‌جایی نرم صفحه‌ها: صفحه‌ی تازه از سمت زبانه‌اش می‌لغزد
const TABS = ['shop', 'cards', 'battle', 'events', 'clan'];
let prevTab = 'battle';
function slideIn(t) {
  const el = $('pg-' + t); if (!el || t === prevTab) { prevTab = t; return; }
  const dir = TABS.indexOf(t) > TABS.indexOf(prevTab) ? 'slL' : 'slR'; prevTab = t;
  el.classList.remove('slL', 'slR'); void el.offsetWidth; el.classList.add(dir);
  setTimeout(() => el.classList.remove(dir), 400);
}
// هر ثانیه فقط متن زمان‌ها عوض می‌شود؛ صفحه فقط وقتی وضعیت واقعاً تغییر کرده از نو ساخته می‌شود (کلیک‌ها گم نمی‌شوند)
let lastSig = '';
function lightTick(T) {
  if (tab === 'battle') {
    const fs = ECO.freeState(P, T); $('freeTxt').textContent = fs.n > 0 ? (fs.n > 1 ? 'دو صندوقچه آماده!' : 'آماده‌ی باز کردن!') : ECO.fmtTime(fs.next);
    document.querySelectorAll('#slots .tm[data-end]').forEach(e => { e.textContent = ECO.fmtTime(+e.dataset.end - T); });
    document.querySelectorAll('#slots .gc[data-i]').forEach(e => { const s = P.slots[+e.dataset.i]; if (s) e.lastChild.textContent = fa(ECO.gemsToOpen(s, T)); });
  }
  if (tab === 'events') { const x = document.querySelector('#evCard .evt'); if (x) { const X = ECO.eventOf(T), h = Math.floor((X.ends - T) / 3600000), d = Math.floor(h / 24); x.textContent = (d ? fa(d) + ' روز' + (h % 24 ? ' و ' + fa(h % 24) + ' ساعت' : '') : ECO.fmtTime(X.ends - T)) + ' مانده'; } }
}
export function refresh(light) {
  if (!P) return; const T = now();
  const sig = tab + '|' + JSON.stringify(P) + '|' + P.slots.map(s => ECO.chestState(s, T)).join() + '|' + ECO.freeState(P, T).n + '|' + ECO.dayKey(T);
  if (light && sig === lastSig && !curPend) { lightTick(T); return; }
  lastSig = sig;
  $('kLv').textContent = fa(P.king); $('kXp').style.width = (P.king >= ECO.KMAX ? 100 : P.xp / ECO.KING_XP[P.king - 1] * 100) + '%';
  $('pName2').textContent = P.name || 'پهلوان بی‌نام'; $('king').classList.toggle('champ', ECO.isChamp(P, T));
  { const H = ECO.heroOf(P), HD = KZ.HEROES[H.t]; $('hbName').textContent = HD.fa; $('hbIc').textContent = HD.ab.ic; $('heroBan').style.setProperty('--hc', ECO.HERO_COL[H.c].c); }
  curAnim('g', P.gold); curAnim('m', P.gems);
  const a = ECO.arenaOf(P.t); $('arenaName').textContent = ECO.ARENAS[a].fa; $('tVal2').textContent = fa(P.t);
  // نشانه‌ی قرمز روی زبانه‌ها
  const canUp = P.deck.some(k => { const u = ECO.upgradeInfo(P, k); return u && u.can; }) || Object.keys(P.cards).some(k => { const u = ECO.upgradeInfo(P, k); return u && u.can; });
  const Q = ECO.dailyQuests(P, T), qDone = Q.list.some(q => q.done && !q.claimed);
  const sh = ECO.shopToday(P, T), shopFree = sh.items.some(i => i.kind === 'free' && !i.bought);
  const roadReady = ECO.ROAD.some((r, i) => P.best >= r.t && !P.road[i]);
  const evLeft = !(P.evd && P.evd.day === ECO.dayKey(T) && P.evd.w >= ECO.EV_WINS); setDot('cards', canUp); setDot('events', qDone || evLeft || passInfo(T).claim > 0); setDot('shop', shopFree);
  $('arenaBan').style.filter = roadReady ? 'drop-shadow(0 0 10px #ffd36b)' : '';
  if (tab === 'battle') renderBattle(T);
  if (tab === 'cards') renderCards();
  if (tab === 'shop') renderShop(T);
  if (tab === 'events') renderQuests(T);
  if (tab === 'clan') renderStats();
}
function setDot(t, on) { const b = document.querySelector('#nav button[data-t="' + t + '"]'); if (b) b.classList.toggle('alert', !!on); }

// ---------- نبرد و صندوقچه‌ها ----------
function renderBattle(now) {
  renderPassMini(now); renderChBan(now); renderGuide(); renderWar(now);
  const fs = ECO.freeState(P, now); $('freeTxt').textContent = fs.n > 0 ? (fs.n > 1 ? 'دو صندوقچه آماده!' : 'آماده‌ی باز کردن!') : ECO.fmtTime(fs.next);
  $('freeBtn').classList.toggle('ready', fs.n > 0);
  const cs = ECO.crownState(P, now); $('crownProg').style.width = (cs.n * 10) + '%'; $('crownTxt').textContent = cs.claimed ? 'فردا دوباره' : fa(cs.n) + ' از ۱۰ درفش';
  $('crownBtn').classList.toggle('ready', !cs.claimed && cs.n >= 10);
  const el = $('slots'); el.innerHTML = '';
  const seen = prevSlots; prevSlots = P.slots.map(s => s ? s.type + (s.seed || '') : ''); 
  P.slots.forEach((s, i) => {
    const d = document.createElement('div'), st = ECO.chestState(s, now); d.className = 'slot' + (s ? ' full' : '') + (st === 'ready' ? ' ready' : '') + (st === 'unlocking' ? ' unl' : '') + (s && seen && !seen[i] && !curBusy() ? ' arrive' : '');
    if (!s) d.innerHTML = '<span>جای صندوقچه</span><small style="font-size:9.5px;opacity:.7">با پیروزی پر می‌شود</small>';
    else {
      const C = ECO.CHESTS[s.type];
      d.innerHTML = chestHTML(s.type) + `<div class="st">${C.fa.replace('صندوقچه‌ی ', '')}</div>` +
        (st === 'locked' ? `<div class="tm">${ECO.fmtTime(C.time * 1000)}</div>` : st === 'unlocking' ? `<div class="tm" data-end="${s.end}">${ECO.fmtTime(s.end - now)}</div><div class="gc" data-i="${i}"><span class="gem" style="width:11px;height:11px"></span>${fa(ECO.gemsToOpen(s, now))}</div>` : '<div class="st" style="color:#9dfc8a">باز کن!</div>');
      d.onclick = () => slotClick(i);
    }
    el.appendChild(d);
  });
}
let prevSlots = null;
function slotClick(i) {
  const t = now(), s = P.slots[i], st = ECO.chestState(s, t);
  if (st === 'ready') { act('open', { i }).then(j => openAnim(j.open)).catch(() => { }); return; }
  if (st === 'locked') {
    const busy = P.slots.some(x => x && x.end && x.end > t);
    if (!busy) { act('unlock', { i }).then(() => { sfx('pick'); toast('باز شدن «' + ECO.CHESTS[s.type].fa + '» شروع شد'); }).catch(() => { }); }
    else { const g = ECO.gemsToOpen(s, t); confirmGems(g, () => act('open', { i, gems: 1 }).then(j => openAnim(j.open)).catch(() => { }), 'یک صندوقچه‌ی دیگر در حال باز شدن است. با گوهر همین حالا باز شود؟'); }
    return;
  }
  if (st === 'unlocking') { const g = ECO.gemsToOpen(s, t); confirmGems(g, () => act('open', { i, gems: 1 }).then(j => openAnim(j.open)).catch(() => { }), 'همین حالا باز شود؟'); }
}
function confirmGems(g, yes, msg) {
  const m = document.createElement('div'); m.id = 'cardModal';
  m.innerHTML = `<div class="box"><div class="ds" style="font-size:15px;text-align:center">${msg}</div><div class="btns"><button class="big green" id="gy"><span class="gem" style="width:15px;height:15px"></span> ${fa(g)}</button><button class="sec" id="gn">نه</button></div></div>`;
  document.body.appendChild(m); m.querySelector('#gn').onclick = () => m.remove(); m.onclick = e => { if (e.target === m) m.remove(); };
  m.querySelector('#gy').onclick = () => { m.remove(); if (P.gems < g) { toast('گوهر کافی نیست'); return; } yes(); };
}

// ---------- انیمیشن باز کردن صندوقچه ----------
// جرقه‌ها و کاغذرنگی‌های پراکنده
function sparks(host, n, cols, y) {
  for (let k = 0; k < n; k++) {
    const p = document.createElement('i'); p.className = 'cfx'; const a = Math.random() * 6.283, d = 120 + Math.random() * 220;
    p.style.cssText = `--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 80}px;--r:${Math.random() * 720 - 360}deg;background:${cols[k % cols.length]};top:${y || 55}%;animation-delay:${Math.random() * 0.08}s;${Math.random() < 0.5 ? 'border-radius:50%;width:9px;height:9px' : ''}`;
    host.appendChild(p); setTimeout(() => p.remove(), 1300);
  }
}
const RAR_GLOW = ['#9ff3e6', '#ffc94a', '#c98cff', '#ff9a4a'];
export function openAnim(r, done) {
  if (!r) return; sfx('wake');
  const C = ECO.CHESTS[r.type], items = r.c.cards.slice();
  const o = document.createElement('div'); o.id = 'opener'; o.style.setProperty('--rc', C.color);
  o.innerHTML = `<div class="rays"></div><div class="flash"></div><div class="ot">${C.fa}</div><div class="rev" id="rev"></div>
    <div class="chestBox drop" id="cbox">${chestHTML(r.type, true)}<b class="badge" id="cbadge">${fa(items.length)}</b></div><div class="left" id="left"></div><div class="tap">برای ادامه بزن</div>`;
  document.body.appendChild(o);
  const chest = o.querySelector('.chest'), box = $('cbox'), flash = o.querySelector('.flash');
  setTimeout(() => { box.classList.remove('drop'); chest.classList.add('shake'); sfx('stone'); }, 520);
  const boom = (col) => { flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go'); sparks(o, 26, [col, '#fff6c8', '#ffd36b', '#ffffff']); };
  let i = -1, stage = 0, lock = false;
  const next = () => {
    if (lock) return;
    if (stage === 0) {
      chest.classList.remove('shake'); chest.classList.add('open'); box.classList.add('opened'); sfx('naqare'); boom(C.color); stage = 1; lock = true;
      setTimeout(() => { lock = false; if (r.c.gold) { $('rev').innerHTML = `<div class="goldGain pop2"><span class="coin" style="width:40px;height:40px"></span><b id="gnum">+۰</b></div>` + (r.c.gems ? `<div class="goldGain pop2" style="animation-delay:.15s"><span class="gem" style="width:28px;height:28px"></span>+${fa(r.c.gems)}</div>` : ''); sfx('pick'); countUp($('gnum'), r.c.gold, '+'); } else next(); }, 450);
      return;
    }
    i++;
    if (i < items.length) {
      const x = items[i], c = KZ.CARDS[x.k], isNew = r.fresh.includes(x.k), rar = c.rar || 0;
      o.style.setProperty('--rg', RAR_GLOW[rar]); o.classList.toggle('hiRar', rar >= 2);
      const rev = $('rev'); rev.innerHTML = '';
      const fl = document.createElement('div'); fl.className = 'flip' + (rar >= 2 ? ' slow' : '');
      fl.innerHTML = '<div class="in"><div class="face back"><span></span></div><div class="face front"></div></div>'; fl.querySelector('.front').appendChild(cardEl(x.k)); rev.appendChild(fl);
      rev.insertAdjacentHTML('beforeend', `<div class="cnt">×<b>${fa(1)}</b></div><div class="rarTag" style="--c:${ECO.RAR_COL[rar]}">${ECO.RAR_FA[rar]}</div>` + (isNew ? '<div class="new">پهلوان تازه!</div>' : ''));
      $('cbadge').textContent = fa(items.length - i - 1); box.classList.toggle('empty', items.length - i - 1 === 0);
      box.classList.remove('puff'); void box.offsetWidth; box.classList.add('puff');
      lock = true; setTimeout(() => { lock = false; }, rar >= 2 ? 650 : 300);
      setTimeout(() => { countUp(rev.querySelector('.cnt b'), x.n); if (rar >= 2) boom(RAR_GLOW[rar]); sfx(rar >= 2 ? 'naqare' : 'deploy'); }, rar >= 2 ? 620 : 330);
      return;
    }
    if (i === items.length) {
      o.classList.remove('hiRar'); o.style.setProperty('--rg', '#ffd36b'); box.style.display = 'none';
      $('rev').innerHTML = ''; o.querySelector('.ot').textContent = 'به دست آوردی';
      const sum = document.createElement('div'); sum.className = 'sum';
      items.forEach((x, k) => { const w = document.createElement('div'); w.style.cssText = 'position:relative;animation-delay:' + (k * 0.06) + 's'; w.className = 'pop2'; w.appendChild(cardEl(x.k)); w.insertAdjacentHTML('beforeend', `<div class="n">×${fa(x.n)}</div>`); sum.appendChild(w); });
      if (r.c.gold) sum.insertAdjacentHTML('afterbegin', `<div class="sumGold pop2"><span class="coin" style="width:30px;height:30px"></span>+${fa(r.c.gold)}</div>`);
      $('rev').appendChild(sum); $('left').textContent = ''; return;
    }
    o.classList.add('bye'); setTimeout(() => { o.remove(); refresh(); }, 260); if (done) done();
  };
  o.addEventListener('click', next);
}
function countUp(el, n, pre) {
  if (!el) return; const t0 = performance.now(), dur = Math.min(700, 250 + n * 8);
  const f = (t) => { const k = Math.min(1, (t - t0) / dur); el.textContent = (pre || '') + fa(Math.max(1, Math.round(n * k * (2 - k)))); if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}

// ---------- مجموعه ----------
function ccard(key, inDeck) {
  const has = P.cards[key], w = document.createElement('div'); w.className = 'ccard' + (!has ? ' locked' : '') + (inDeck ? ' indeck' : '') + (pick === key ? ' pick' : '');
  w.appendChild(cardEl(key));
  if (!has) { const a = ECO.ARENAS.findIndex(x => x.t >= (KZ.UNLOCK[key] || 0)); w.insertAdjacentHTML('beforeend', `<div class="lk2">🔒<br>${ECO.ARENAS[Math.max(0, a)].fa}</div>`); }
  else {
    const u = ECO.upgradeInfo(P, key);
    w.insertAdjacentHTML('beforeend', `<div class="lvl">سطح ${fa(has.lv)}</div>` + (u.max ? '<div class="bar can"><i style="width:100%"></i><span>بیشینه</span></div>' : `<div class="bar${u.n >= u.need ? ' can' : ''}"><i style="width:${Math.min(100, u.n / u.need * 100)}%"></i><span>${fa(u.n)}/${fa(u.need)}</span></div>`) + (u.can ? '<div class="up">⬆</div>' : ''));
  }
  w.onclick = () => { sfx('ui'); if (pick && P.deck.includes(key)) { const d = P.deck.slice(); d[d.indexOf(key)] = pick; pick = null; act('deck', { deck: d }).then(() => sfx('deploy')).catch(() => { }); return; } cardModal(key); };
  return w;
}
function renderCards() {
  const ix = P.deckIx | 0; $('dTabs').innerHTML = '<span>دسته</span>' + Array.from({ length: ECO.DECK_N }, (_, i) => '<button data-i="' + i + '" class="' + (i === ix ? 'on' : '') + (P.decks && P.decks[i] ? '' : ' empty') + '">' + fa(i + 1) + '</button>').join('');
  const d8 = $('deck8'); d8.innerHTML = ''; d8.classList.toggle('swap', !!pick);
  P.deck.forEach(k => d8.appendChild(ccard(k, false)));
  const co = $('coll'); co.innerHTML = '';
  const order = KZ.ORDER.slice().sort((a, b) => (!!P.cards[b] - !!P.cards[a]) || (KZ.UNLOCK[a] || 0) - (KZ.UNLOCK[b] || 0));
  order.forEach(k => co.appendChild(ccard(k, P.deck.includes(k))));
  $('avg2').textContent = 'میانگین فرّ: ' + fa((P.deck.reduce((s, k) => s + KZ.CARDS[k].cost, 0) / 8).toFixed(1)).replace('.', '٫');
  $('collN').textContent = fa(Object.keys(P.cards).length) + ' از ' + fa(KZ.ORDER.length);
  $('deckHint').textContent = pick ? 'حالا کارتی از سپاه را بزن تا «' + KZ.CARDS[pick].fa + '» جایش بیاید' : 'هشت کارت برای نبرد. برای جابه‌جایی، کارتی از گنجینه را بزن و «به سپاه» را انتخاب کن.';
}
function statRows(key, lv) {
  const c = KZ.CARDS[key], m = KZ.LVM[lv], m2 = KZ.LVM[lv + 1] || m, rows = [];
  const row = (t, v, v2) => rows.push(`<tr><td>${t}</td><td>${fa(v)}${v2 != null && v2 !== v ? '<span class="plus">+' + fa(v2 - v) + '</span>' : ''}</td></tr>`);
  if (c.hp) row('جان', Math.round(c.hp * m), Math.round(c.hp * m2));
  if (c.shield) row('سپر', Math.round(c.shield * m), Math.round(c.shield * m2));
  if (c.dmg) row(c.kind === 'spell' ? 'آسیب' : 'ضربه', Math.round(c.dmg * m * (c.waves || 1)), Math.round(c.dmg * m2 * (c.waves || 1)));
  if (c.heal && typeof c.heal === 'number') row('درمان', Math.round(c.heal * m * c.pulses), Math.round(c.heal * m2 * c.pulses));
  if (c.hit && c.kind !== 'spell') rows.push(`<tr><td>سرعت ضربه</td><td>${fa(c.hit)} ثانیه</td></tr>`);
  if (c.range) rows.push(`<tr><td>برد</td><td>${c.range > 2 ? fa(c.range) : 'نزدیک'}</td></tr>`);
  if (c.speed) rows.push(`<tr><td>سرعت حرکت</td><td class="spd">${c.speed >= 2.2 ? '⚡⚡ خیلی تند' : c.speed >= 1.7 ? '⚡ تند' : c.speed >= 1.3 ? 'میانه' : c.speed >= 1 ? '🐢 کند' : '🐢🐢 خیلی کند'}</td></tr>`);
  if (c.count > 1) rows.push(`<tr><td>تعداد</td><td>${fa(c.count)}</td></tr>`);
  if (c.tgt && c.tgt !== 'none') rows.push(`<tr><td>هدف</td><td>${{ ground: 'زمینی', any: 'زمینی و هوایی', building: 'فقط بنا' }[c.tgt]}</td></tr>`);
  if (c.radius) rows.push(`<tr><td>شعاع</td><td>${fa(c.radius)}</td></tr>`);
  if (c.life) rows.push(`<tr><td>عمر</td><td>${fa(c.life)} ثانیه</td></tr>`);
  return rows.join('');
}
function cardModal(key) {
  const c = KZ.CARDS[key], has = P.cards[key], u = has && ECO.upgradeInfo(P, key);
  const m = document.createElement('div'); m.id = 'cardModal';
  m.innerHTML = `<div class="box"><button class="close">✕</button><div class="hd"><div id="cmc"></div><div><div class="nm2">${c.fa}</div><div class="rr" style="color:${ECO.RAR_COL[c.rar || 0]}">${ECO.RAR_FA[c.rar || 0]}${has ? ' | سطح ' + fa(has.lv) : ''}</div><div style="font-size:12px;color:#e9b949;margin-top:4px">${fa(c.cost)} فرّ</div></div></div>
    <div class="ds">${c.desc}</div><table>${statRows(key, has ? has.lv : 1)}</table>
    <div class="btns">${!has ? `<div class="soon" style="padding:8px">در ${ECO.ARENAS[Math.max(0, ECO.ARENAS.findIndex(x => x.t >= (KZ.UNLOCK[key] || 0)))].fa} آزاد می‌شود</div>` :
      (u.max ? '' : `<button class="big green${u.can ? '' : ' dis'}" id="cmUp">ارتقا <span class="coin" style="width:15px;height:15px;display:inline-block;vertical-align:middle"></span> ${fa(u.gold)}</button>`) + (P.deck.includes(key) ? '' : '<button class="sec" id="cmUse">به سپاه</button>')}</div>
    ${has && !u.max && !u.can ? `<div style="text-align:center;font-size:11.5px;color:#cdb98f;margin-top:6px">${u.n < u.need ? 'کارت لازم: ' + fa(u.need - u.n) + ' دیگر' : 'سکه‌ی کافی نداری'}</div>` : ''}</div>`;
  document.body.appendChild(m);
  m.querySelector('#cmc').appendChild(cardEl(key));
  m.querySelector('.close').onclick = () => m.remove(); m.onclick = e => { if (e.target === m) m.remove(); };
  const up = m.querySelector('#cmUp'); if (up) up.onclick = () => { up.classList.add('dis'); act('upgrade', { k: key }).then(() => { sfx('naqare'); m.remove(); toast(c.fa + ' به سطح ' + fa(P.cards[key].lv) + ' رسید!'); cardModal(key); }).catch(() => m.remove()); };
  const use = m.querySelector('#cmUse'); if (use) use.onclick = () => { pick = key; m.remove(); sfx('pick'); renderCards(); };
}

// ---------- فروشگاه ----------
function renderShop(now) {
  const sh = ECO.shopToday(P, now), d = $('shopDaily'); d.innerHTML = '';
  sh.items.forEach((it, i) => {
    const e = document.createElement('div'); e.className = 'sitem' + (it.bought ? ' sold' : '');
    if (it.kind === 'free') e.innerHTML = `<div style="font-size:34px">🎁</div><b>هدیه‌ی روزانه</b><div class="pr"><span class="coin" style="width:14px;height:14px"></span>${fa(it.gold)}</div><small>رایگان</small>`;
    else { e.appendChild(cardEl(it.k)); e.insertAdjacentHTML('beforeend', `<b>×${fa(it.n)}</b><div class="pr"><span class="coin" style="width:14px;height:14px"></span>${fa(it.price)}</div>`); }
    e.onclick = () => { if (it.kind !== 'free' && P.gold < it.price) return toast('سکه‌ی کافی نداری'); act('shop', { i }).then(() => sfx('naqare')).catch(() => { }); };
    d.appendChild(e);
  });
  const c = $('shopChests'); c.innerHTML = '';
  ECO.GEM_CHESTS.forEach((g, i) => { const e = document.createElement('div'); e.className = 'sitem'; e.innerHTML = chestHTML(g.type) + `<b>${ECO.CHESTS[g.type].fa}</b><div class="pr"><span class="gem" style="width:12px;height:12px"></span>${fa(g.gems)}</div>`; e.onclick = () => confirmGems(g.gems, () => act('gemChest', { i }).then(j => openAnim(j.open)).catch(() => { }), ECO.CHESTS[g.type].fa + ' خریده شود؟'); c.appendChild(e); });
  const gd = $('shopGold'); gd.innerHTML = '';
  ECO.GOLD_PACKS.forEach((g, i) => { const e = document.createElement('div'); e.className = 'sitem'; e.innerHTML = `<div style="font-size:30px">${['💰', '💰💰', '🏺'][i]}</div><b><span class="coin" style="width:13px;height:13px;display:inline-block"></span> ${fa(g.gold)}</b><div class="pr"><span class="gem" style="width:12px;height:12px"></span>${fa(g.gems)}</div>`; e.onclick = () => confirmGems(g.gems, () => act('gold', { i }).then(() => sfx('naqare')).catch(() => { }), fa(g.gold) + ' سکه خریده شود؟'); gd.appendChild(e); });
}
// ---------- مأموریت‌ها ----------
function left(ms) { const h = Math.floor(ms / 3600000), d = Math.floor(h / 24); return d ? fa(d) + ' روز' + (h % 24 ? ' و ' + fa(h % 24) + ' ساعت' : '') : ECO.fmtTime(ms); }
function renderEvent(T) {
  const X = ECO.eventOf(T), E = X.ev, st = P.evd && P.evd.day === ECO.dayKey(T) ? P.evd : { w: 0 }, el = $('evCard'); if (!el) return;
  el.innerHTML = `<div class="evc" style="--ec:${E.color}"><div class="evh"><span class="evb">⚡ رویداد هفته</span><span class="evt">${left(X.ends - T)} مانده</span></div><div class="evn">${E.fa}</div><div class="evd">${E.desc}</div><div class="evp">${[0, 1, 2].map(i => `<i class="${i < st.w ? 'on' : ''}">✦</i>`).join('')}<span>${fa(st.w)} از ${fa(ECO.EV_WINS)} برد امروز — هر برد سکه، برد سوم ۱۰ گوهر</span></div><div class="evs">بدون کم و زیاد شدن جام</div><button class="big evgo">⚔ نبرد رویداد</button></div>`;
  el.querySelector('.evgo').onclick = () => { sfx('ui'); startMatch(true); };
  const nx = $('evNext'); if (nx) nx.innerHTML = [1, 2].map(k => { const Y = ECO.eventOf(X.ends + (k - 1) * 7 * 86400000 + 3600000).ev; return `<div style="margin:6px 0"><b style="color:${Y.color};font-size:15px">${Y.fa}</b> — ${Y.desc}</div>`; }).join('');
}
// ---------- مسیر فصل ----------
function passIcon(rw, big) {
  const sz = big ? 34 : 24;
  if (rw.cape != null) return `<span class="prw cape"><i style="--sw:${ECO.HERO_COL[rw.cape].c}"></i><small>شنل زرنگار</small></span>`;
  if (rw.chest) return `<span class="prw">${chestHTML(rw.chest)}<small>${ECO.CHESTS[rw.chest].fa.replace('صندوقچه‌ی ', '')}</small></span>`;
  if (rw.gold) return `<span class="prw"><span class="coin" style="width:${sz}px;height:${sz}px"></span><small>${fa(rw.gold)} سکه</small></span>`;
  if (rw.gems) return `<span class="prw"><span class="gem" style="width:${sz - 4}px;height:${sz - 4}px"></span><small>${fa(rw.gems)} گوهر</small></span>`;
  if (rw.card != null) return `<span class="prw card${rw.card}"><b>🂠</b><small>${fa(rw.n)} کارت ${ECO.RAR_FA[rw.card]}</small></span>`;
  return '';
}
function passInfo(T) { const st = ECO.passState(P, T); let claim = 0; for (let t = 1; t <= st.tier; t++) if (!st.cl[t]) claim++; return Object.assign(st, { claim: claim + (st.bank > 0 ? 1 : 0) }); }
function renderPassMini(T) {
  const st = passInfo(T); $('pmName').textContent = 'مسیر فصل'; $('passMini').title = st.S.fa + ' · ' + left(st.S.end - T) + ' مانده';
  $('pmFill').style.width = (st.inTier / st.per * 100) + '%'; $('pmTxt').textContent = fa(st.inTier) + '/' + fa(st.per);
  $('pmTier').textContent = st.tier >= ECO.PASS_N ? '★' : fa(st.tier); $('passMini').classList.toggle('ready', st.claim > 0);
}
function renderPassCard(T) {
  const st = passInfo(T), el = $('passCard'); if (!el) return;
  const nx = st.tier < ECO.PASS_N ? ECO.passReward(st.tier + 1) : null;
  el.innerHTML = `<div class="pcard"><div class="pch"><span class="pcs">🏵️ ${st.S.fa}</span><span class="pct">${left(st.S.end - T)} مانده</span></div>
    <div class="pcrow"><div class="pctier"><b>${st.tier >= ECO.PASS_N ? '★' : fa(st.tier)}</b><small>پله</small></div><div class="pcprog"><div class="prog lg"><i style="width:${st.inTier / st.per * 100}%"></i></div><small>${fa(st.inTier)} از ${fa(st.per)} نشان تا ${nx ? 'پله‌ی ' + fa(st.tier + 1) : 'پاداش افزوده'}</small></div>${nx ? '<div class="pcnext">' + passIcon(nx) + '</div>' : ''}</div>
    <div class="pchow">نشان از هر نبرد: ۵ · پیروزی +۱۵ · هر درفش +۱۰ · هر مأموریت +۱۰</div>
    <button class="big pcgo">${st.claim ? '🎁 ' + fa(st.claim) + ' پاداش آماده' : 'دیدن مسیر'}</button></div>`;
  el.querySelector('.pcgo').onclick = () => { sfx('ui'); openPass(); };
}
export function openPass() {
  let el = document.getElementById('passView'); if (el) el.remove();
  const T = now(), st = passInfo(T);
  el = document.createElement('div'); el.id = 'passView';
  let h = `<div class="pvh"><button class="pvx">✕</button><div class="pvt">🏵️ مسیر ${st.S.fa}</div><div class="pvs">${left(st.S.end - T)} مانده · ${fa(st.pts)} نشان</div>
    <div class="pvsub">پله‌ها با نشان باز می‌شوند. پاداش‌های گرفته‌نشده در پایان فصل خودکار به تو می‌رسند.</div></div><div class="pvl">`;
  for (let t = 1; t <= ECO.PASS_N; t++) {
    const rw = ECO.passReward(t), got = st.cl[t], reach = t <= st.tier, cur = t === st.tier + 1;
    h += `<div class="pvi${reach ? ' reach' : ''}${got ? ' got' : ''}${cur ? ' cur' : ''}${t % 5 === 0 ? ' mile' : ''}" data-t="${t}"><div class="pvn">${fa(t)}</div><div class="pvr">${passIcon(rw, true)}</div>
      <div class="pva">${got ? '<span class="ok">✓</span>' : reach ? '<button class="pvc" data-t="' + t + '">بگیر</button>' : cur ? '<div class="prog"><i style="width:' + (st.inTier / st.per * 100) + '%"></i></div>' : '🔒'}</div></div>`;
  }
  h += `<div class="pvi bank${st.bank > 0 ? ' reach' : ''}"><div class="pvn">★</div><div class="pvr"><span class="prw"><span class="coin" style="width:30px;height:30px"></span><small>صندوق افزوده: هر ${fa(ECO.PASS_BANK)} نشان پس از پله‌ی آخر = ${fa(ECO.PASS_BANK_GOLD)} سکه</small></span></div><div class="pva">${st.bank > 0 ? '<button class="pvc" data-t="0">×' + fa(st.bank) + ' بگیر</button>' : '🔒'}</div></div>`;
  h += '</div>'; el.innerHTML = h; document.body.appendChild(el);
  el.querySelector('.pvx').onclick = () => { el.classList.add('bye'); setTimeout(() => el.remove(), 250); refresh(); };
  const cur = el.querySelector('.pvi.cur') || el.querySelector('.pvi.reach:not(.got)'); if (cur) setTimeout(() => cur.scrollIntoView({ block: 'center', behavior: 'smooth' }), 200);
  el.querySelectorAll('.pvc').forEach(b => b.onclick = () => {
    b.disabled = true; act('pass', { t: +b.dataset.t }).then(j => {
      sfx('naqare'); const o = j.pass && j.pass.open;
      if (o) { el.remove(); openAnim(o, openPass); } else { if (j.pass && j.pass.r && j.pass.r.cape != null) toast('شنل زرنگار برای قهرمانت باز شد!'); openPass(); }
    }).catch(() => { b.disabled = false; });
  });
}
function renderQuests(now) {
  renderEvent(now); renderPassCard(now);
  const Q = ECO.dailyQuests(P, now), el = $('quests'); el.innerHTML = '';
  Q.list.forEach((q, i) => {
    const d = document.createElement('div'); d.className = 'quest';
    d.innerHTML = `<div class="qt">${ECO.questText(q)}<div class="prog"><i style="width:${q.have / q.need * 100}%"></i></div><small style="color:#cdb98f">${fa(q.have)} / ${fa(q.need)} — جایزه: ${fa(q.gold)} سکه${q.gems ? ' و ' + fa(q.gems) + ' گوهر' : ''}</small></div><button ${q.done && !q.claimed ? '' : 'disabled'}>${q.claimed ? 'گرفتی' : 'بگیر'}</button>`;
    d.querySelector('button').onclick = () => act('quest', { i }).then(() => sfx('naqare')).catch(() => { });
    el.appendChild(d);
  });
}
// ---------- قبیله ----------
const BADGES = [['🦁', '#c27a45'], ['🦅', '#2f8fb5'], ['🐉', '#3fa34d'], ['🌙', '#4a3a9a'], ['☀️', '#d9a23a'], ['⚔️', '#8a3a3a'], ['🏹', '#14a6a0'], ['🛡️', '#6c7a89'], ['🔥', '#d6455a'], ['🌹', '#b03a6a'], ['🐎', '#7a5a2a'], ['👑', '#a8761c']];
const ROLE = ['یار', 'ریش‌سفید', 'سردار'];
function badgeHTML(i, big) { const b = BADGES[i | 0] || BADGES[0]; return `<span class="cbadge${big ? ' big' : ''}" style="--bc:${b[1]}"><i>${b[0]}</i></span>`; }
const esc = t => String(t == null ? '' : t).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
let CL = null, clSeq = -1, clMemSig = '', clTab = 'chat', clCreq = 0, clBusy = false, clLast = 0;
async function clanPost(op, b) { const j = await post('clan/' + op, b || {}); if (j.p) setP(j.p); if (j.creq != null) clCreq = j.creq; return j; }
function clanShow() {
  const el = $('clanArea'); if (!el) return;
  if (!online) { el.innerHTML = '<h2>قبیله</h2><div class="soon">برای قبیله اتصال به سرور لازم است</div>'; return; }
  if (CL) return clanRender(true);
  if (P.clan) { el.innerHTML = '<h2>قبیله</h2><div class="soon">در حال آوردن قبیله…</div>'; clanLoad(); return; }
  clanListView();
}
async function clanLoad() { try { const j = await clanPost('get'); CL = j.clan; if (j.kicked) toast('از قبیله بیرون رانده شدی'); clSeq = -1; clMemSig = ''; if (CL) clanRender(true); else clanListView(); } catch (e) { const el = $('clanArea'); if (el) el.innerHTML = '<div class="soon">' + esc(e.message || 'نشد') + '</div>'; } }
async function clanListView(q) {
  const el = $('clanArea'); CL = null;
  el.innerHTML = `<h2>قبیله</h2><div class="clsub">به قبیله‌ای بپیوند تا کارت بخواهی و ببخشی، با یارانت گفت‌وگو کنی و نبرد دوستانه کنی.</div>
    <div class="clsearch"><input id="clQ" maxlength="20" placeholder="جست‌وجوی نام قبیله" value="${esc(q || '')}"><button id="clQb">🔍</button></div><div id="clList" class="soon">…</div>
    <button class="big" id="clNew" style="font-size:18px">🛡️ ساختن قبیله‌ی تازه <small style="font-size:13px">(${fa(500)} سکه)</small></button>`;
  $('clQb').onclick = () => clanListView($('clQ').value.trim()); $('clQ').onkeydown = e => { if (e.key === 'Enter') clanListView($('clQ').value.trim()); };
  $('clNew').onclick = () => { sfx('ui'); clanCreate(); };
  try {
    const j = await clanPost('list', { q: q || '' }), L = j.list || [], box = $('clList'); if (!box) return;
    if (!L.length) { box.innerHTML = q ? 'قبیله‌ای با این نام پیدا نشد' : 'هنوز قبیله‌ای نیست؛ اولین قبیله را تو بساز!'; return; }
    box.className = 'cllist'; box.innerHTML = L.map(c => `<div class="clrow">${badgeHTML(c.badge)}<div class="cli"><b>${esc(c.name)}</b><small>👥 ${fa(c.n)}/۵۰ · 🏆 ${fa(c.tt)}${c.wt ? ' · 🛡️ ' + fa(c.wt) : ''}${c.minT ? ' · حداقل ' + fa(c.minT) : ''}</small></div><button class="sec" data-id="${esc(c.id)}" ${P.t < c.minT || c.n >= 50 ? 'disabled' : ''}>${c.n >= 50 ? 'پر' : 'پیوستن'}</button></div>`).join('');
    box.querySelectorAll('button[data-id]').forEach(b => b.onclick = async () => { b.disabled = true; try { const r = await clanPost('join', { id: b.dataset.id }); CL = r.clan; sfx('naqare'); clSeq = -1; clMemSig = ''; clanRender(true); refresh(); } catch (e) { toast(e.message || 'نشد'); b.disabled = false; } });
  } catch (e) { const box = $('clList'); if (box) box.textContent = e.message || 'نشد'; }
}
function clanCreate() {
  const m = document.createElement('div'); m.id = 'clMod'; let bd = 0;
  m.innerHTML = `<div class="cmbox"><div class="cmh">🛡️ قبیله‌ی تازه<button class="cmx">✕</button></div>
    <label>نام قبیله</label><input id="cmN" maxlength="20" placeholder="مثلاً یاران دماوند">
    <label>معرفی کوتاه</label><input id="cmD" maxlength="90" placeholder="هر روز نبرد، هر روز اهدا!">
    <label>نشان</label><div class="cmb">${BADGES.map((b, i) => '<button data-b="' + i + '" class="' + (i ? '' : 'on') + '">' + badgeHTML(i) + '</button>').join('')}</div>
    <label>کمترین جام برای پیوستن</label><div class="seg2" id="cmT">${[0, 100, 300, 600, 1000, 1500].map((t, i) => '<button data-t="' + t + '" class="' + (i ? '' : 'on') + '">' + fa(t) + '</button>').join('')}</div>
    <button class="big" id="cmGo">بساز (${fa(500)} سکه)</button><small id="cmMsg"></small></div>`;
  document.body.appendChild(m);
  m.querySelector('.cmx').onclick = () => m.remove();
  m.querySelectorAll('.cmb button').forEach(b => b.onclick = () => { bd = +b.dataset.b; m.querySelectorAll('.cmb button').forEach(x => x.classList.toggle('on', x === b)); sfx('ui'); });
  m.querySelectorAll('#cmT button').forEach(b => b.onclick = () => { m.querySelectorAll('#cmT button').forEach(x => x.classList.toggle('on', x === b)); sfx('ui'); });
  m.querySelector('#cmGo').onclick = async () => {
    const msg = m.querySelector('#cmMsg'), mt = +m.querySelector('#cmT button.on').dataset.t;
    try { const j = await clanPost('create', { name: m.querySelector('#cmN').value.trim(), desc: m.querySelector('#cmD').value.trim(), badge: bd, minT: mt }); m.remove(); CL = j.clan; clSeq = -1; clMemSig = ''; sfx('naqare'); clanRender(true); refresh(); }
    catch (e) { msg.style.color = '#ffb4a4'; msg.textContent = e.message || 'نشد'; }
  };
}
function clanRender(full) {
  const el = $('clanArea'); if (!el || !CL) return;
  const me = CL.members.find(x => x.me) || { r: 0 };
  if (full || !el.querySelector('.clhead')) {
    el.innerHTML = `<div class="clhead">${badgeHTML(CL.badge, true)}<div class="clhi"><b>${esc(CL.name)}</b><small>${esc(CL.desc || '')}</small><span>👥 ${fa(CL.n)}/۵۰ · 🏆 ${fa(CL.tt)}${CL.wt ? ' · 🛡️ ' + fa(CL.wt) : ''}${CL.minT ? ' · حداقل ' + fa(CL.minT) : ''}</span></div>
      <div class="clhb">${me.r === 2 ? '<button class="clEdit" title="ویرایش">⚙️</button>' : ''}<button class="clLeave">ترک</button></div></div>
      <div class="clchest" id="clChest"></div>
      <div class="cltabs"><button data-v="chat" class="${clTab === 'chat' ? 'on' : ''}">💬 گفت‌وگو</button><button data-v="mem" class="${clTab === 'mem' ? 'on' : ''}">👥 یاران</button><button data-v="shop" class="${clTab === 'shop' ? 'on' : ''}">🏪 بازارچه</button></div>
      <div id="clBody"></div>`;
    el.querySelector('.clLeave').onclick = () => confirmBox('از قبیله‌ی «' + esc(CL.name) + '» بیرون می‌روی؟', async () => { try { await clanPost('leave'); CL = null; clanListView(); refresh(); } catch (e) { } });
    const ed = el.querySelector('.clEdit'); if (ed) ed.onclick = clanEdit;
    el.querySelector('#clChest').onclick = e => { if (e.target.closest('.ccgo')) clanChestClaim(); else if (e.target.closest('.ccwar')) clanWar(); };
    el.querySelectorAll('.cltabs button').forEach(b => b.onclick = () => { clTab = b.dataset.v; sfx('ui'); el.querySelectorAll('.cltabs button').forEach(x => x.classList.toggle('on', x === b)); clSeq = -1; clMemSig = ''; clanBody(); });
  } else { const sp = el.querySelector('.clhi span'); if (sp) sp.innerHTML = '👥 ' + fa(CL.n) + '/۵۰ · 🏆 ' + fa(CL.tt) + (CL.wt ? ' · 🛡️ ' + fa(CL.wt) : '') + (CL.minT ? ' · حداقل ' + fa(CL.minT) : ''); }
  clanChestRender();
  clanBody();
}
function clanChestRender() {
  const box = $('clChest'); if (!box || !CL) return;
  const T = ECO.CCHEST_T, wc = CL.wc | 0, t = ECO.cchestTier(wc), nx = T[t] || T[T.length - 1], pv = CL.prev, pt = pv ? ECO.cchestTier(pv.wc) : 0;
  const can = pv && pt > 0 && pv.mine > 0 && P.cwc !== pv.wk;
  const sig = [wc, CL.myc, can, pt].join(); if (box.dataset.sig === sig) return; box.dataset.sig = sig;
  box.innerHTML = `<div class="cch"><span class="cci">🎁</span><div class="cct"><b>صندوقچه‌ی قبیله · پله‌ی ${fa(t)} از ۱۰</b><small>درفش‌های این هفته: ${fa(wc)}${t < 10 ? ' / ' + fa(nx) : ''} · سهم تو: ${fa(CL.myc | 0)}</small></div><button class="ccwar">🏆 رده‌بندی</button></div>
    <div class="ccpips">${T.map((x, i) => '<i class="' + (i < t ? 'on' : '') + '" title="' + fa(x) + '"></i>').join('')}</div>
    ${can ? '<button class="big ccgo" style="font-size:16px;margin-top:6px">🎁 صندوقچه‌ی هفته‌ی پیش (پله‌ی ' + fa(pt) + ') را بگیر</button>' : '<small class="ccnote">هر درفشی که یاران در نبردها بگیرند صندوقچه را پر می‌کند. پایان هفته، هر یارِ سهیم پاداش پله‌ی رسیده را می‌گیرد.</small>'}`;
}
async function clanChestClaim() { try { const j = await clanPost('chest'); CL = j.clan; sfx('naqare'); openAnim(j.open, () => clanRender(true)); } catch (e) { toast(e.message || 'نشد'); } }
async function clanWar() {
  const md = document.createElement('div'); md.id = 'clMod'; md.innerHTML = '<div class="cmbox"><div class="cmh">🏆 نبرد قبیله‌ها — این هفته<button class="cmx">✕</button></div><div class="cmsub">قبیله‌ها با درفش‌هایی که یارانشان در هفته می‌گیرند رده‌بندی می‌شوند.</div><div id="warL" class="soon">…</div></div>';
  document.body.appendChild(md); md.querySelector('.cmx').onclick = () => md.remove();
  try { const j = await clanPost('list', { war: 1 }), L = j.war || [], box = md.querySelector('#warL'); box.className = 'warl';
    box.innerHTML = L.length ? L.map((c, i) => `<div class="warr${CL && c.id === CL.id ? ' me' : ''}"><span class="wrk">${i < 3 ? ['🥇', '🥈', '🥉'][i] : fa(i + 1)}</span>${badgeHTML(c.badge)}<b>${esc(c.name)}</b><span class="wrc">${fa(c.wc)} درفش</span></div>`).join('') : '<div class="soon">هنوز قبیله‌ای این هفته درفش نگرفته</div>';
  } catch (e) { }
}
function confirmBox(msg, yes) {
  const o = document.createElement('div'); o.id = 'clMod'; o.innerHTML = '<div class="cmbox"><div class="cmq">' + msg + '</div><div class="cmrow"><button class="big cmy" style="font-size:18px">آری</button><button class="sec cmn">نه</button></div></div>';
  document.body.appendChild(o); o.querySelector('.cmn').onclick = () => o.remove(); o.querySelector('.cmy').onclick = () => { o.remove(); yes(); };
}
function clanEdit() {
  const m = document.createElement('div'); m.id = 'clMod'; let bd = CL.badge | 0;
  m.innerHTML = `<div class="cmbox"><div class="cmh">⚙️ ویرایش قبیله<button class="cmx">✕</button></div><label>معرفی کوتاه</label><input id="cmD" maxlength="90" value="${esc(CL.desc || '')}">
    <label>نشان</label><div class="cmb">${BADGES.map((b, i) => '<button data-b="' + i + '" class="' + (i === bd ? 'on' : '') + '">' + badgeHTML(i) + '</button>').join('')}</div>
    <label>کمترین جام</label><div class="seg2" id="cmT">${[0, 100, 300, 600, 1000, 1500].map(t => '<button data-t="' + t + '" class="' + (t === (CL.minT | 0) ? 'on' : '') + '">' + fa(t) + '</button>').join('')}</div><button class="big" id="cmGo">ثبت</button><small id="cmMsg"></small></div>`;
  document.body.appendChild(m); m.querySelector('.cmx').onclick = () => m.remove();
  m.querySelectorAll('.cmb button').forEach(b => b.onclick = () => { bd = +b.dataset.b; m.querySelectorAll('.cmb button').forEach(x => x.classList.toggle('on', x === b)); });
  m.querySelectorAll('#cmT button').forEach(b => b.onclick = () => m.querySelectorAll('#cmT button').forEach(x => x.classList.toggle('on', x === b)));
  m.querySelector('#cmGo').onclick = async () => { const t = m.querySelector('#cmT button.on'); try { const j = await clanPost('edit', { desc: m.querySelector('#cmD').value.trim(), badge: bd, minT: t ? +t.dataset.t : 0 }); CL = j.clan; m.remove(); clanRender(true); } catch (e) { m.querySelector('#cmMsg').textContent = e.message || 'نشد'; } };
}
function hm(ts) { const d = new Date(ts + 3.5 * 3600000); return fa(('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2)); }
function clanBody() {
  const body = $('clBody'); if (!body || !CL) return;
  const me = CL.members.find(x => x.me) || { r: 0, s: '' };
  if (clTab === 'shop') return clanShopRender(body);
  if (clTab === 'mem') {
    const sig = JSON.stringify(CL.members); if (sig === clMemSig && body.querySelector('.clmem')) return; clMemSig = sig;
    body.innerHTML = '<div class="clmem">' + CL.members.map((x, i) => `<div class="cmrow2${x.me ? ' me' : ''}"><span class="rk">${fa(i + 1)}</span><span class="kb2">${fa(x.kg || 1)}</span><div class="mi"><b>${x.cf ? '<i class="mcf" title="قهرمان تالار هفته">👑</i>' : ''}${esc(x.n)}${x.cb ? '<i class="mcb" title="نشان ' + badgeOf(x.cb).fa + ' این ماه">' + badgeOf(x.cb).ic + '</i>' : ''}</b><small>${ROLE[x.r]} · اهدای هفته: ${fa(x.dn || 0)}${Date.now() - x.at < 15 * 60000 ? ' · <i class="on">● آنلاین</i>' : ''}</small></div><span class="mt">🏆 ${fa(x.t)}</span>
      ${x.me ? '' : '<button class="mb fr" data-n="' + esc(x.n) + '" title="نبرد دوستانه">⚔</button><button class="mb du" data-n="' + esc(x.n) + '" title="۲ در برابر ۲ با هم">🤝</button>' + (me.r === 2 ? '<button class="mb pr" data-s="' + x.s + '" title="ریش‌سفید">' + (x.r === 1 ? '⬇' : '⬆') + '</button>' : '') + (me.r >= 1 && x.r < me.r ? '<button class="mb kk" data-s="' + x.s + '" data-n="' + esc(x.n) + '" title="بیرون کردن">✖</button>' : '')}</div>`).join('') + '</div>';
    body.querySelectorAll('.fr').forEach(b => b.onclick = () => { sfx('ui'); pvpInvite(b.dataset.n); });
    body.querySelectorAll('.du').forEach(b => b.onclick = () => { sfx('ui'); pvpInvite(b.dataset.n, 'duo'); });
    body.querySelectorAll('.pr').forEach(b => b.onclick = async () => { try { const j = await clanPost('promote', { s: b.dataset.s }); CL = j.clan; clMemSig = ''; clanBody(); } catch (e) { } });
    body.querySelectorAll('.kk').forEach(b => b.onclick = () => confirmBox(esc(b.dataset.n) + ' را از قبیله بیرون می‌کنی؟', async () => { try { const j = await clanPost('kick', { s: b.dataset.s }); CL = j.clan; clMemSig = ''; clanRender(); } catch (e) { } }));
    return;
  }
  if (!body.querySelector('.clfeed')) {
    body.innerHTML = `<div class="clfeed" id="clFeed"></div><div class="clin"><button class="clreq clfight" id="clFight" title="فراخوان نبرد دوستانه">⚔</button><button class="clreq" id="clReq">🃏</button><input id="clMsg" maxlength="120" placeholder="پیام به یاران…"><button class="clsend" id="clSend">➤</button></div><small class="clnote" id="clNote"></small>`;
    const send = async () => { const i = $('clMsg'), m = i.value.trim(); if (!m || clBusy) return; clBusy = true; try { const j = await clanPost('chat', { m }); i.value = ''; CL = j.clan; clanBody(); } catch (e) { toast(e.message || 'نشد'); } clBusy = false; };
    $('clSend').onclick = send; $('clMsg').onkeydown = e => { if (e.key === 'Enter') send(); };
    $('clReq').onclick = clanReqPick; $('clFight').onclick = () => { sfx('ui'); fightMenu(); }; clSeq = -1;
  }
  const left2 = 4 * 3600000 - (now() - (clCreq || P.creq || 0)); $('clNote').textContent = left2 > 0 ? 'درخواست کارت بعدی: ' + ECO.fmtTime(left2) : 'می‌توانی کارت بخواهی (🃏)';
  const feed = $('clFeed'); if (CL.seq === clSeq && feed.childElementCount) { clanReqUpdate(); return; }
  const atBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 40 || clSeq < 0; clSeq = CL.seq;
  feed.innerHTML = CL.chat.map(m => {
    if (m.k === 's') return `<div class="cfs">${esc(m.m)} · ${hm(m.ts)}</div>`;
    const mine = m.s === me.s;
    if (m.k === 'm') return `<div class="cfm${mine ? ' mine' : ''}"><b>${esc(m.n)}</b><span>${esc(m.m)}</span><small>${hm(m.ts)}</small></div>`;
    if (m.k === 'p') return `<div class="cfp${mine ? ' mine' : ''}"><span class="cpi">📼</span><div class="cpt"><small>${esc(m.n)} بازپخشی گذاشت${m.md === 'duo' ? ' · ۲ در برابر ۲' : m.md === 'pvp' ? ' · دوستانه' : m.md === 'draft' ? ' · گزینشی' : ''}</small><b>${esc(m.t)}</b><span class="${m.w > 0 ? 'w' : m.w < 0 ? 'l' : ''}">${m.w > 0 ? 'برد' : m.w < 0 ? 'باخت' : 'مساوی'} · 👑 ${fa(m.c[0])}–${fa(m.c[1])}</span></div><button class="cpgo" data-rid="${esc(m.rid)}">▶</button></div>`;
    if (m.k === 'd') { const miss = m.deck.filter(k => !P.cards[k]).length, avg = (m.deck.reduce((a, k) => a + KZ.CARDS[k].cost, 0) / 8).toFixed(1); return `<div class="cfd${mine ? ' mine' : ''}" data-id="${m.id}"><small>${esc(m.n)} سپاهش را گذاشت · میانگین فرّ ${fa(avg).replace('.', '٫')} · سطح ${fa(m.lv)}</small><div class="cdk"></div>${mine ? '' : '<button class="cdcp"' + (miss ? ' disabled' : '') + '>' + (miss ? fa(miss) + ' کارتش را نداری' : '📋 کپی در دسته‌ی ' + fa((P.deckIx | 0) + 1)) + '</button>'}</div>`; }
    if (m.k === 'f') { const open = !m.ac && !m.off && now() - m.ts < 180000, md = m.md === 'duo' ? '🤝 ۲ در برابر ۲ با هم' : '⚔ ۱ در برابر ۱'; const st = m.ac ? (m.res ? fightRes(m) : '⚔ ' + esc(m.ac) + ' پذیرفت؛ نبرد در جریان است') : m.off ? 'فراخوان لغو شد' : !open ? 'کسی نپذیرفت؛ فراخوان بسته شد' : mine ? 'در انتظار یک یار…' : 'نبرد دوستانه؟'; return `<div class="cff${mine ? ' mine' : ''}${open ? ' open' : ''}${m.res ? ' done' : ''}"><span class="cfi">${m.md === 'duo' ? '🤝' : '⚔'}</span><div class="cft"><small>${esc(m.n)} فرا می‌خواند · ${md} · ${hm(m.ts)}</small><b>${st}</b></div>${open && !mine ? '<button class="cfgo" data-r="' + esc(m.r) + '">بپذیر</button>' : ''}${m.ac && !m.res && !mine && m.ac !== P.name && now() - m.ts < 10 * 60000 ? '<button class="cfgo cfw" data-r="' + esc(m.r) + '">👁 تماشا</button>' : ''}</div>`; }
    if (m.k !== 'r') return '';
    return `<div class="cfr${mine ? ' mine' : ''}" data-id="${m.id}"><div class="crc"></div><div class="cri"><b>${esc(m.n)}</b> کارت <b>${esc(KZ.CARDS[m.card].fa)}</b> می‌خواهد<div class="prog"><i style="width:${m.got / m.need * 100}%"></i></div><small>${fa(m.got)} / ${fa(m.need)}</small></div><div class="crb"></div></div>`;
  }).join('');
  feed.querySelectorAll('.cfgo:not(.cfw)').forEach(b => b.onclick = () => fightAccept(b.dataset.r, b));
  feed.querySelectorAll('.cfw').forEach(b => b.onclick = () => watchFight(b.dataset.r, b));
  feed.querySelectorAll('.cpgo').forEach(b => b.onclick = async () => { b.disabled = true; try { const j = await clanPost('rp', { rid: b.dataset.rid }); API.startReplay(j.rp); } catch (e) { b.disabled = false; } });
  feed.querySelectorAll('.cfd').forEach(d => { const m = CL.chat.find(x => x.id === +d.dataset.id), box = d.querySelector('.cdk'); m.deck.forEach(k => { const c = cardEl(k); if (!P.cards[k]) c.classList.add('miss'); box.appendChild(c); }); const b = d.querySelector('.cdcp'); if (b) b.onclick = () => { b.disabled = true; act('deck', { deck: m.deck }).then(() => { sfx('deploy'); toast('سپاه ' + m.n + ' در دسته‌ی ' + fa((P.deckIx | 0) + 1) + ' نشست'); }).catch(() => { b.disabled = false; }); }; });
  feed.querySelectorAll('.cfr').forEach(d => { const m = CL.chat.find(x => x.id === +d.dataset.id); d.querySelector('.crc').appendChild(cardEl(m.card)); });
  clanReqUpdate();
  if (atBottom) feed.scrollTop = feed.scrollHeight;
}
function clanReqUpdate() {
  const me = CL.members.find(x => x.me) || { s: '' };
  document.querySelectorAll('#clFeed .cfr').forEach(d => {
    const m = CL.chat.find(x => x.id === +d.dataset.id); if (!m) return; const b = d.querySelector('.crb'), rr = KZ.CARDS[m.card].rar || 0, have = P.cards[m.card] ? P.cards[m.card].n : 0;
    if (m.s === me.s) { b.innerHTML = m.got >= m.need ? '<span class="ok">✓</span>' : ''; return; }
    const mineN = (m.by && m.by[me.s]) | 0, can = m.got < m.need && have > 0 && mineN < (rr ? 1 : 4);
    b.innerHTML = m.got >= m.need ? '<span class="ok">✓ پر شد</span>' : `<button class="cgive" ${can ? '' : 'disabled'}>اهدا<small>+${fa(rr ? 50 : 10)} سکه · +${fa(rr ? 5 : 1)} مهر</small></button><small class="ch">داری: ${fa(have)}</small>`;
    const g = b.querySelector('.cgive'); if (g) g.onclick = async () => { g.disabled = true; try { const j = await clanPost('give', { id: m.id }); CL = j.clan; sfx('pick'); clSeq = -1; clanBody(); refresh(); } catch (e) { g.disabled = false; } };
  });
}
function clanReqPick() {
  const left2 = 4 * 3600000 - (now() - (clCreq || P.creq || 0)); if (left2 > 0) return toast('درخواست بعدی: ' + ECO.fmtTime(left2));
  const ks = Object.keys(P.cards).filter(k => (KZ.CARDS[k].rar || 0) <= 1).sort((a, b) => (P.deck.includes(b) - P.deck.includes(a)) || ((KZ.CARDS[a].rar || 0) - (KZ.CARDS[b].rar || 0)));
  const m = document.createElement('div'); m.id = 'clMod';
  m.innerHTML = `<div class="cmbox"><div class="cmh">🃏 کدام کارت را می‌خواهی؟<button class="cmx">✕</button></div><div class="cmsub">معمولی: تا ۸ کارت · کمیاب: تا ۲ کارت. هر ۴ ساعت یک درخواست.</div><div class="cmcards"></div></div>`;
  const box = m.querySelector('.cmcards'); ks.forEach(k => { const w = document.createElement('button'); w.className = 'cmc'; w.appendChild(cardEl(k)); w.insertAdjacentHTML('beforeend', '<small>' + fa(P.cards[k].n) + ' داری</small>'); w.onclick = async () => { m.remove(); try { const j = await clanPost('req', { k }); CL = j.clan; sfx('naqare'); clSeq = -1; clanBody(); } catch (e) { } }; box.appendChild(w); });
  document.body.appendChild(m); m.querySelector('.cmx').onclick = () => m.remove();
}
async function clanPoll() {
  if (tab !== 'clan' || !CL || !online || document.hidden || document.body.classList.contains('inbattle') || Date.now() - clLast < 3500) return;
  clLast = Date.now();
  try { const j = await clanPost('get'); if (!j.clan) { CL = null; if (j.kicked) toast('از قبیله بیرون رانده شدی'); clanListView(); return; } const nm = j.clan.n !== CL.n; CL = j.clan; clanRender(nm); clanChestRender(); } catch (e) { }
}
function renderStats() {
  const fm = $('fMe'); if (fm) fm.innerHTML = P.name ? 'نام تو برای دوستانت: <b>' + P.name.replace(/[<>&]/g, '') + '</b>' : 'اول در ⚙️ تنظیمات برای خودت نام بگذار';
  const s = P.stats; $('myStats').innerHTML = `نبردها: <b>${fa(s.games)}</b> | پیروزی: <b>${fa(s.wins)}</b> | شکست: <b>${fa(s.losses)}</b><br>درفش‌ها: <b>${fa(s.crowns)}</b> | پیروزی سه‌درفشی: <b>${fa(s.threeCrown)}</b><br>بهترین جام: <b>${fa(P.best)}</b> | سطح پهلوان: <b>${fa(P.king)}</b>`;
}
// ---------- بازارچه‌ی قبیله ----------
function clanShopRender(body) {
  const T = now(), wk = ECO.clanWk(T), L = ECO.clanShop(P, wk), nx = ((wk + 1) * 7 - 5) * 86400000 - 3.5 * 3600000;
  const sig = 'shop|' + wk + '|' + (P.mehr | 0) + '|' + JSON.stringify(P.csh || {}); if (body.dataset.sig === sig && body.querySelector('.cshop')) return; body.dataset.sig = sig;
  body.innerHTML = `<div class="cshop"><div class="csh"><span class="mehr">🎖️ <b>${fa(P.mehr | 0)}</b> مهر</span><small>کالاهای تازه: ${left(nx - T)} دیگر</small></div>
    <div class="csn">با هر اهدای کارت معمولی ۱ مهر و کمیاب ۵ مهر می‌گیری؛ صندوقچه‌ی قبیله هم مهر می‌دهد. هر کالا هفته‌ای یک بار.</div><div class="csg"></div></div>`;
  const g = body.querySelector('.csg');
  if (!L.length) g.innerHTML = '<div class="soon">کارتی برای فروش نیست</div>';
  L.forEach((it, i) => { const e = document.createElement('button'); e.className = 'csi' + (it.bought ? ' sold' : '') + ((P.mehr | 0) < it.cost ? ' poor' : ''); e.appendChild(cardEl(it.k)); e.insertAdjacentHTML('beforeend', `<b>×${fa(it.n)}</b><span class="pr">${it.bought ? '✓ خریدی' : '🎖️ ' + fa(it.cost)}</span>`);
    e.onclick = async () => { if (it.bought) return; if ((P.mehr | 0) < it.cost) return toast('مهر کافی نداری؛ با اهدا به یاران مهر بگیر'); e.disabled = true; try { const j = await clanPost('buy', { i }); CL = j.clan; sfx('naqare'); toast(fa(it.n) + ' کارت ' + KZ.CARDS[it.k].fa + ' گرفتی'); body.dataset.sig = ''; clanBody(); refresh(); } catch (er) { e.disabled = false; toast(er.message || 'نشد'); } };
    g.appendChild(e); });
}

// ---------- آمار سپاه ----------
function miniCard(k) { const c = document.createElement('canvas'); c.width = 60; c.height = 72; c.className = 'dsmini rar' + (KZ.CARDS[k].rar || 0); try { c.getContext('2d').drawImage(API.portrait(k), 0, 0, 60, 72); } catch (e) { } c.title = KZ.CARDS[k].fa; return c; }
function openDeckStats() {
  document.querySelectorAll('#clMod').forEach(x => x.remove());
  const cs = P.cst || {}, ds = P.dst || {}, sg = ECO.deckSig(P.deck), cur = ds[sg], pct = a => a && a[0] ? Math.round(a[1] / a[0] * 100) : 0;
  const cards = Object.keys(cs).filter(k => KZ.CARDS[k] && cs[k][0] > 0).sort((a, b) => cs[b][0] - cs[a][0] || pct(cs[b]) - pct(cs[a]));
  const decks = Object.keys(ds).filter(s => s.split(',').every(k => KZ.CARDS[k])).sort((a, b) => ds[b][2] - ds[a][2]);
  const col = p => p >= 60 ? '#9dfc8a' : p >= 45 ? '#ffe27a' : '#ffb4a4';
  const m = document.createElement('div'); m.id = 'clMod';
  m.innerHTML = '<div class="cmbox dsv"><div class="cmh">📊 آمار سپاه<button class="cmx">✕</button></div>'
    + '<div class="dscur">' + (cur ? 'سپاه کنونی: <b>' + fa(cur[0]) + '</b> نبرد · <b style="color:' + col(pct(cur)) + '">' + fa(pct(cur)) + '٪</b> برد' : 'هنوز با این سپاه نجنگیده‌ای؛ آمار هر نبرد (جز گزینشی) اینجا جمع می‌شود.') + '</div>'
    + (decks.length ? '<h3>🗂️ سپاه‌های اخیر</h3><div class="dslist" id="dsList"></div>' : '')
    + (cards.length ? '<h3>🃏 کارت‌ها</h3><div class="dscards">' + cards.map(k => { const p = pct(cs[k]); return '<div class="dsc"><span class="dsn">' + KZ.CARDS[k].fa + '</span><span class="dsb"><i style="width:' + p + '%;background:' + col(p) + '"></i></span><b style="color:' + col(p) + '">' + fa(p) + '٪</b><small>' + fa(cs[k][0]) + ' نبرد</small></div>'; }).join('') + '</div>' : '')
    + '</div>';
  document.body.appendChild(m); m.querySelector('.cmx').onclick = () => m.remove(); m.onclick = e => { if (e.target === m) m.remove(); };
  const L = m.querySelector('#dsList');
  if (L) decks.forEach(s => {
    const d = ds[s], keys = s.split(','), own = keys.every(k => P.cards[k]), me = s === sg, row = document.createElement('div'); row.className = 'dsr' + (me ? ' me' : '');
    const ic = document.createElement('div'); ic.className = 'dsi'; keys.forEach(k => ic.appendChild(miniCard(k))); row.appendChild(ic);
    row.insertAdjacentHTML('beforeend', '<div class="dss"><b style="color:' + col(pct(d)) + '">' + fa(pct(d)) + '٪</b><small>' + fa(d[0]) + ' نبرد</small>' + (me ? '<i>کنونی</i>' : own ? '<button>به‌کار گیر</button>' : '<i>کارت کم</i>') + '</div>');
    const b = row.querySelector('button'); if (b) b.onclick = () => { b.disabled = true; act('deck', { deck: keys }).then(() => { sfx('deploy'); toast('سپاه در دسته‌ی ' + fa((P.deckIx | 0) + 1) + ' نشست'); m.remove(); }).catch(() => { b.disabled = false; }); };
    L.appendChild(row);
  });
}
// ---------- کد سپاه (کپی و چسباندن) ----------
function deckCode() {
  const code = 'KZ-' + P.deck.map(k => KZ.ORDER.indexOf(k).toString(36)).join('.');
  const m = document.createElement('div'); m.id = 'clMod';
  m.innerHTML = `<div class="cmbox"><div class="cmh">🔗 کد سپاه<button class="cmx">✕</button></div><div class="cmsub">این کد را برای دوستانت بفرست تا همین سپاه را بسازند، یا کد سپاه دیگری را بچسبان.</div>
    <div class="dcode"><input id="dcMine" readonly value="${code}"><button id="dcCopy">📋 کپی</button></div>
    <label>چسباندن کد</label><div class="dcode"><input id="dcIn" placeholder="KZ-…" maxlength="60"><button id="dcGo">بساز</button></div><small id="dcMsg"></small></div>`;
  document.body.appendChild(m); m.querySelector('.cmx').onclick = () => m.remove(); m.onclick = e => { if (e.target === m) m.remove(); };
  m.querySelector('#dcCopy').onclick = async () => { const i = m.querySelector('#dcMine'); i.select(); let okc = false; try { await navigator.clipboard.writeText(code); okc = true; } catch (e) { try { okc = document.execCommand('copy'); } catch (e2) { } } toast(okc ? 'کد سپاه کپی شد' : 'کد را نگه دار و کپی کن'); };
  m.querySelector('#dcGo').onclick = () => {
    const msg = m.querySelector('#dcMsg'), raw = m.querySelector('#dcIn').value.trim().replace(/^KZ-/i, ''), dk = raw.split('.').map(x => KZ.ORDER[parseInt(x, 36)]);
    if (!KZ.validDeck(dk)) { msg.style.color = '#ffb4a4'; msg.textContent = 'این کد درست نیست'; return; }
    const miss = dk.filter(k => !P.cards[k]); if (miss.length) { msg.style.color = '#ffb4a4'; msg.textContent = 'این کارت‌ها را هنوز نداری: ' + miss.map(k => KZ.CARDS[k].fa).join('، '); return; }
    act('deck', { deck: dk }).then(() => { m.remove(); sfx('deploy'); toast('سپاه در دسته‌ی ' + fa((P.deckIx | 0) + 1) + ' نشست'); }).catch(() => { });
  };
}
// ---------- جام پهلوانی ----------
function chInfo(T) { const c = P.ch || {}, d = ECO.dayKey(T); return { on: !!c.on, w: c.on ? c.w | 0 : 0, l: c.on ? c.l | 0 : 0, free: c.fd !== d || !!c.free, best: c.best | 0, top: c.top | 0 }; }
function chPipsHTML(w, l, big) { let h = '<span class="chw">'; for (let i = 0; i < ECO.CH_WIN; i++) h += '<i class="' + (i < w ? 'on' : '') + '"></i>'; h += '</span><span class="chl">'; for (let i = 0; i < ECO.CH_LOSS; i++) h += '<i class="' + (i < l ? 'x' : '') + '">' + (i < l ? '✖' : '❤') + '</i>'; return h + '</span>'; }
function renderChBan(T) { const c = chInfo(T); $('chPips').innerHTML = c.on ? fa(c.w) + ' برد · ' + '❤'.repeat(Math.max(0, ECO.CH_LOSS - c.l)) + '<i style="opacity:.35;font-style:normal">' + '❤'.repeat(Math.min(ECO.CH_LOSS, c.l)) + '</i>' : '۱۲ برد پیش از ۳ باخت'; $('chGo').textContent = c.on ? 'ادامه' : c.free ? 'رایگان' : '💎 ' + fa(ECO.CH_GEMS); $('chBan').classList.toggle('ready', c.on || c.free); }
function chRwHTML(w) { const r = ECO.chReward(w); return `<span class="crc"><span class="coin" style="width:14px;height:14px"></span>${fa(r.gold)}</span>${r.gems ? '<span class="crc"><span class="gem" style="width:11px;height:11px"></span>' + fa(r.gems) + '</span>' : ''}${r.chest ? '<span class="crch">' + chestHTML(r.chest) + '</span>' : ''}`; }
export function openChallenge() {
  let el = document.getElementById('chView'); if (el) el.remove();
  const T = now(), c = chInfo(T); el = document.createElement('div'); el.id = 'chView';
  let lad = ''; for (let w = 0; w <= ECO.CH_WIN; w++) lad += `<div class="cst${w === c.w && c.on ? ' cur' : ''}${w < c.w && c.on ? ' past' : ''}${w === ECO.CH_WIN ? ' top' : ''}"><b>${fa(w)}</b><div class="cr">${chRwHTML(w)}</div></div>`;
  el.innerHTML = `<div class="chbox"><div class="chh"><button class="chx">✕</button><span class="chk">🏆</span><div><b>جام پهلوانی</b><small>۱۲ برد پیش از ۳ باخت · سطح کارت‌ها حداکثر ${fa(ECO.CH_LV)} · هر سه برد، حریف سخت‌تر</small></div></div>
    <div class="chst">${chPipsHTML(c.w, c.l, 1)}</div>
    <div class="chmsg">${c.on ? fa(c.w) + ' برد و ' + fa(c.l) + ' باخت — پاداش کنونی:' : 'هر چه بیشتر ببری، پاداش پایان جام بزرگ‌تر است. مساوی یا رها کردن نبرد = باخت.'}</div>
    ${c.on ? '<div class="chnow">' + chRwHTML(c.w) + '</div>' : ''}
    <div class="chlad">${lad}</div>
    <div class="chbt">${c.on ? '<button class="big chgo">⚔ نبرد ' + fa(c.w + c.l + 1) + '</button><button class="sec chq">پایان و گرفتن پاداش</button>' : '<button class="big chin">' + (c.free ? '🏆 ورود رایگان امروز' : '🏆 ورود با ' + fa(ECO.CH_GEMS) + ' گوهر') + '</button>'}</div>
    <div class="chme">بهترین تو: ${fa(c.best)} برد${c.top ? ' · ' + fa(c.top) + ' بار قهرمان جام 👑' : ''}</div>${chMonthHTML(T)}
    <h3>🏛️ تالار این هفته</h3><div class="chtop soon">…</div></div>`;
  document.body.appendChild(el);
  const close = () => el.remove();
  el.querySelector('.chx').onclick = close; el.onclick = e => { if (e.target === el) close(); };
  const cur = el.querySelector('.cst.cur'); if (cur) setTimeout(() => cur.scrollIntoView({ inline: 'center', block: 'nearest' }), 50);
  const go = el.querySelector('.chgo'); if (go) go.onclick = () => { close(); startMatch(false, false, true); };
  const q = el.querySelector('.chq'); if (q) q.onclick = () => confirmBox('جام را با ' + fa(c.w) + ' برد تمام می‌کنی و پاداشش را می‌گیری؟', () => act('chQuit').then(j => { close(); chEndShow(j.chEnd); }).catch(() => { }));
  const inb = el.querySelector('.chin'); if (inb) inb.onclick = () => { if (!online) return toast('جام پهلوانی اتصال به سرور می‌خواهد'); const doIt = () => act('chJoin').then(() => { sfx('naqare'); openChallenge(); }).catch(() => { }); if (c.free) doIt(); else confirmGems(ECO.CH_GEMS, doIt, 'ورود دوباره به جام پهلوانی؟'); };
  apiFetch('board').then(r => r.json()).then(j => { const box = el.querySelector('.chtop'); if (!box) return; const L = j.ch || []; box.className = 'chtop'; const pv = j.chPrev ? '<div class="ctp">👑 قهرمان هفته‌ی پیش: <b>' + esc(j.chPrev.n) + '</b> · ' + fa(j.chPrev.w) + ' برد</div>' : ''; box.innerHTML = pv + (L.length ? L.slice(0, 15).map((x, i) => { const bg = badgeOf(x.b); return `<div class="ctr${x.n === P.name ? ' me' : ''}${x.cf ? ' cf' : ''}"><span class="rk">${i < 3 ? ['🥇', '🥈', '🥉'][i] : fa(i + 1)}</span><b>${x.cf ? '👑 ' : ''}${esc(x.n)}</b>${bg ? '<i class="cbg" title="نشان ' + bg.fa + ' این ماه">' + bg.ic + '</i>' : ''}<span class="cw">${fa(x.w)} برد · ${fa(x.l)} باخت</span></div>`; }).join('') : '<div class="soon">هنوز کسی این هفته به ۳ برد نرسیده؛ نخستین نام تالار تو باش!</div>'); }).catch(() => { const box = el.querySelector('.chtop'); if (box) box.textContent = 'تالار در دسترس نیست'; });
}
export function chEndShow(r) {
  if (!r) return; refresh();
  const m = document.createElement('div'); m.id = 'clMod';
  m.innerHTML = `<div class="cmbox chend"><div class="chcup">${r.w >= ECO.CH_WIN ? '👑' : '🏆'}</div><b class="chet">${r.w >= ECO.CH_WIN ? 'قهرمان جام پهلوانی!' : 'پایان جام پهلوانی'}</b><div class="cmsub">${fa(r.w)} برد و ${fa(r.l)} باخت</div><div class="chnow">${chRwHTML(r.w)}</div>${r.badge ? '<div class="chbadge" style="--bc:' + r.badge.col + '">' + r.badge.ic + ' نشان ' + r.badge.fa + ' این ماه' + (r.mb > r.w ? '' : ' — بهترین جامت در این ماه') + '</div>' : ''}<button class="big chok">${r.open ? '🎁 باز کردن پاداش' : 'باشه'}</button></div>`;
  document.body.appendChild(m); sfx('naqare');
  m.querySelector('.chok').onclick = () => { m.remove(); if (r.open) openAnim(r.open); };
}
export function chAgain() { const c = chInfo(now()); if (c.on) startMatch(false, false, true); else openChallenge(); }

// ---------- راه پهلوان ----------
function rwTxt(r) { return r.gold ? '<span class="coin" style="width:13px;height:13px"></span>' + fa(r.gold) : r.gems ? '<span class="gem" style="width:11px;height:11px"></span>' + fa(r.gems) : '🎁 ' + ECO.CHESTS[r.chest].fa; }
function rwPlain(r) { return r.gold ? fa(r.gold) + ' سکه' : r.gems ? fa(r.gems) + ' گوهر' : ECO.CHESTS[r.chest].fa; }
function renderGuide() {
  const el = $('guideBan'); if (!el) return; const G = ECO.guideState(P), hide = !P.tut || !!P.gdAll || !G.next;
  el.classList.toggle('hide', hide); if (hide) return;
  const s = G.next; $('gbN').textContent = fa(G.n) + ' از ' + fa(G.list.length); $('gbFill').style.width = (G.n / G.list.length * 100) + '%';
  $('gbIc').textContent = s.ic; $('gbT').textContent = s.fa; $('gbR').innerHTML = rwTxt(s.r);
  $('gbGo').textContent = s.have ? '🎁 بگیر' : 'برو'; el.classList.toggle('ready', s.have); el.classList.toggle('newbie', ((P.stats && P.stats.games) | 0) < 8);
}
function guideClaim(i, after) {
  return act('guide', { i }).then(j => {
    sfx('naqare'); const g = j.guide, fin = () => { if (g.all) { toast('راه پهلوان را به پایان رساندی! +' + fa(g.all.gems) + ' گوهر'); sfx('naqare'); } after && after(); };
    if (g.open) openAnim(g.open, fin); else { toast('پاداش گام: ' + rwPlain(g.r)); fin(); }
  }).catch(() => { });
}
function guideGo(s) {
  s = s || ECO.guideState(P).next; if (!s) return;
  if (s.have) return guideClaim(s.i);
  sfx('ui');
  switch (s.id) {
    case 'name': return openSettings();
    case 'l2': return API.startLesson(2);
    case 'l3': return API.startLesson(3);
    case 'win': return startMatch();
    case 'up': show('cards'); return toast('کارتی که نشانه‌ی ارتقا دارد را بزن و «ارتقا» را برگزین');
    case 'clan': show('clan'); return toast(P.clan ? 'در قبیله‌ای؛ بازگرد و پاداش را بگیر' : 'یک قبیله را برگزین و «پیوستن» را بزن');
    case 'fr': clTab = 'chat'; show('clan'); return toast(P.clan ? 'در گفت‌وگوی قبیله دکمه‌ی ⚔ را بزن تا یاران را به نبرد دوستانه فرا بخوانی' : 'نخست به یک قبیله بپیوند');
    case 'ch': return openChallenge();
  }
}
export function openGuide() {
  document.querySelectorAll('#clMod').forEach(x => x.remove());
  const G = ECO.guideState(P), m = document.createElement('div'); m.id = 'clMod';
  m.innerHTML = '<div class="cmbox gdv"><div class="cmh">🧭 راه پهلوان<button class="cmx">✕</button></div><div class="cmsub">گام‌های نخستین هر پهلوان. هر گام پاداشی دارد و پایان راه ' + fa(ECO.GUIDE_ALL.gems) + ' گوهر.</div><div class="gdbar"><i style="width:' + (G.n / G.list.length * 100) + '%"></i><b>' + fa(G.n) + ' از ' + fa(G.list.length) + '</b></div><div class="gdl">'
    + G.list.map(s => '<div class="gds' + (s.got ? ' got' : s.have ? ' have' : '') + (G.next && G.next.i === s.i ? ' nx' : '') + '"><span class="gi">' + (s.got ? '✓' : s.ic) + '</span><span class="gt">' + s.fa + '</span><span class="gr">' + rwTxt(s.r) + '</span>' + (s.got ? '' : '<button data-i="' + s.i + '">' + (s.have ? '🎁 بگیر' : 'برو') + '</button>') + '</div>').join('') + '</div></div>';
  document.body.appendChild(m); m.querySelector('.cmx').onclick = () => m.remove(); m.onclick = e => { if (e.target === m) m.remove(); };
  m.querySelectorAll('button[data-i]').forEach(b => b.onclick = () => { const s = G.list[+b.dataset.i]; m.remove(); if (s.have) guideClaim(s.i, openGuide); else guideGo(s); });
}
export function lessonDone(n) {
  try { localStorage.setItem('kz3_les' + n, '1'); } catch (e) { }
  if (!online) return Promise.resolve(null);
  return act('lesson', { n }).then(() => { refresh(); return 1; }).catch(() => null);
}
// ---------- قهرمان هفته و نشان ماه ----------
function badgeOf(k) { return k ? ECO.CH_BADGES[k - 1] : null; }
function champShow(c) {
  const m = document.createElement('div'); m.id = 'clMod';
  m.innerHTML = '<div class="cmbox chend champ"><div class="chcup">👑</div><b class="chet">قهرمان تالار هفته!</b><div class="cmsub">با ' + fa(c.w) + ' برد، نخستین نام تالار جام پهلوانی هفته‌ی پیش شدی. تا پایان این هفته، قاب زرین قهرمان دور چهره‌ات می‌درخشد و یارانت آن را می‌بینند.</div><button class="big chok">باشه</button></div>';
  document.body.appendChild(m); sfx('naqare'); m.querySelector('.chok').onclick = () => m.remove();
}
function chMonthHTML(T) {
  const c = P.ch || {}, mk = ECO.monthKey(T), mb = c.mk === mk ? c.mb | 0 : 0, b = ECO.chBadge(mb), nx = ECO.CH_BADGES.find(x => x.n > mb);
  const j = ECO.jalali(T), dl = (j.m <= 6 ? 31 : j.m < 12 ? 30 : 29) - j.d + 1;
  return '<div class="chmon"><span class="cmi" style="--bc:' + (b ? b.col : '#6b5a44') + '">' + (b ? b.ic : '🎖️') + '</span><div><b>نشان ' + ECO.monthFa(mk) + ': ' + (b ? b.fa : 'هنوز نه') + '</b><small>بهترین جام این ماه: ' + fa(mb) + ' برد' + (nx ? ' · نشان ' + nx.fa + ' با ' + fa(nx.n) + ' برد' : ' · بالاترین نشان!') + ' · ' + fa(dl) + ' روز مانده</small></div></div>';
}

// ---------- جنگ قبیله‌ها ----------
function warLeft(T) { const w = P.wrd && P.wrd.day === ECO.dayKey(T) ? P.wrd : { n: 0, pts: 0 }; return { left: Math.max(0, ECO.WAR_N - (w.n | 0)), pts: w.pts | 0 }; }
function renderWar(T) {
  const b = $('btnWar'); if (!b) return; const on = ECO.warOn(T), tag = $('warTag'), tx = $('warTxt'), wl = warLeft(T);
  b.classList.toggle('off', !on || !P.clan);
  if (!P.clan) { tx.textContent = 'نیاز به قبیله'; tag.classList.add('hide'); b.classList.remove('ready'); return; }
  if (on) { tx.textContent = 'تا پایان ' + left(ECO.warEnd(T) - T); tag.textContent = wl.left ? '⚔ ' + fa(wl.left) + ' یورش' : '✓ فردا'; tag.classList.remove('hide'); b.classList.toggle('ready', wl.left > 0); }
  else { tx.textContent = 'آغاز: ' + left(ECO.warStart(T) - T); tag.classList.add('hide'); b.classList.remove('ready'); }
}
export async function openWar() {
  document.querySelectorAll('#clMod').forEach(x => x.remove());
  const T = now(), on = ECO.warOn(T), wl = warLeft(T), m = document.createElement('div'); m.id = 'clMod';
  const tiers = ECO.WAR_TIERS.map(t => '<div class="wtr"><b>' + (t.to === 1 ? '🥇 نخست' : t.to === 3 ? '🥈 دوم و سوم' : t.to === 10 ? '🥉 تا دهم' : '🛡️ همه‌ی جنگنده‌ها') + '</b><span><span class="coin" style="width:12px;height:12px"></span>' + fa(t.gold) + ' · <span class="gem" style="width:10px;height:10px"></span>' + fa(t.gems) + ' · ' + ECO.CHESTS[t.chest].fa + '</span></div>').join('');
  m.innerHTML = '<div class="cmbox warv"><div class="cmh">⚔ جنگ قبیله‌ها<button class="cmx">✕</button></div>'
    + '<div class="cmsub">پنجشنبه و جمعه، هر یار روزی ' + fa(ECO.WAR_N) + ' یورش دارد. هر برد ۳ امتیاز و هر درفش ۱ امتیاز برای قبیله. پایان جمعه، قبیله‌ها بر پایه‌ی امتیاز رده‌بندی می‌شوند و هر یاری که یورش زده پاداش می‌گیرد.</div>'
    + '<div class="wst" id="warSt">' + (on ? '🔥 جنگ در جریان است · تا پایان ' + left(ECO.warEnd(T) - T) : '⏳ جنگ بعدی تا ' + left(ECO.warStart(T) - T) + ' دیگر') + '</div>'
    + '<div class="wme" id="warMe"></div><div class="wbt" id="warBt"></div>'
    + '<h3>🏆 رده‌بندی جنگ این هفته</h3><div class="wlist" id="warList"><div class="soon">…</div></div><div id="warPrev"></div>'
    + '<div id="warHist"></div><details class="wtiers"><summary>پاداش رتبه‌ها</summary>' + tiers + '</details></div>';
  document.body.appendChild(m); m.querySelector('.cmx').onclick = () => m.remove(); m.onclick = e => { if (e.target === m) m.remove(); };
  const bt = m.querySelector('#warBt');
  if (!P.clan) { bt.innerHTML = '<button class="big" id="warJoin">🛡️ پیوستن به یک قبیله</button>'; m.querySelector('#warJoin').onclick = () => { m.remove(); show('clan'); }; }
  else if (on) { bt.innerHTML = '<button class="big" id="warGo"' + (wl.left ? '' : ' disabled') + '>' + (wl.left ? '⚔ یورش (' + fa(wl.left) + ' از ' + fa(ECO.WAR_N) + ' مانده)' : 'یورش‌های امروز تمام شد') + '</button>'; const g = m.querySelector('#warGo'); if (g) g.onclick = () => { m.remove(); startMatch(false, false, false, true); }; }
  if (!online) { m.querySelector('#warList').innerHTML = '<div class="soon">اتصال نیست</div>'; return; }
  if (!P.clan) { m.querySelector('#warList').innerHTML = '<div class="soon">برای دیدن جنگ به قبیله بپیوند</div>'; return; }
  try {
    const j = await clanPost('wars'); if (j.clan) CL = j.clan; const W = j.wars, C = j.clan || {};
    const me = m.querySelector('#warMe');
    if (C.war) me.innerHTML = '<div class="wcl"><b>' + esc(C.name) + '</b><span>⚔ ' + fa(C.war.pts) + ' امتیاز · ' + fa(C.war.n) + ' یار جنگنده · سهم تو ' + fa(C.war.mine) + '</span></div>' + (C.war.top && C.war.top.length ? '<div class="wtop">' + C.war.top.map(x => '<span>' + esc(x.n) + ' <b>' + fa(x.p) + '</b></span>').join('') + '</div>' : '');
    else me.innerHTML = '<div class="wcl"><b>' + esc(C.name || '') + '</b><span>' + (on ? 'هنوز یورشی نزده‌اید؛ نخستین یورش را تو بزن!' : 'نشان جنگ قبیله: 🛡️ ' + fa(C.wt || 0)) + '</span></div>';
    const L = W.list || []; m.querySelector('#warList').innerHTML = L.length ? L.slice(0, 15).map((x, i) => '<div class="ctr' + (x.id === C.id ? ' me' : '') + '"><span class="rk">' + (i < 3 ? ['🥇', '🥈', '🥉'][i] : fa(i + 1)) + '</span><b>' + esc(x.name) + '</b><span class="cw">⚔ ' + fa(x.pts) + ' · ' + fa(x.n) + ' یار</span></div>').join('') : '<div class="soon">' + (on ? 'هنوز هیچ قبیله‌ای امتیاز نگرفته' : 'جنگ این هفته هنوز آغاز نشده') + '</div>';
    const wh = (C.wh || []).slice().reverse(); if (wh.length) m.querySelector('#warHist').innerHTML = '<h3>📜 تاریخچه‌ی جنگ قبیله · 🛡️ ' + fa(C.wt || 0) + ' نشان</h3><div class="wlist">' + wh.map(h => { const j = ECO.jalali(h.id * 7 * 86400000 - 12600000 + 43200000); return '<div class="ctr"><span class="rk">' + (h.rank === 1 ? '🥇' : h.rank <= 3 ? '🥈' : h.rank <= 10 ? '🥉' : '🛡️') + '</span><b>' + fa(j.d) + ' ' + ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'][j.m - 1] + '</b><span class="cw">رتبه‌ی ' + fa(h.rank) + ' از ' + fa(h.of) + ' · ⚔ ' + fa(h.pts) + ' · ' + fa(h.n) + ' جنگنده · +' + fa(h.wt) + '🛡️</span></div>'; }).join('') + '</div>';
    const wp = C.warPrev, pv = m.querySelector('#warPrev');
    if (wp && wp.done) {
      const t = ECO.warTier(wp.rank), can = wp.mine >= 0 && P.wrc !== wp.id;
      pv.innerHTML = '<div class="wpv"><b>جنگ هفته‌ی پیش: رتبه‌ی ' + fa(wp.rank) + ' از ' + fa(wp.of || wp.rank) + ' · ' + fa(wp.pts) + ' امتیاز</b><small>' + t.fa + (wp.mine >= 0 ? ' · سهم تو ' + fa(wp.mine) : ' · تو یورش نزدی') + '</small>' + (can ? '<button class="big" id="warClaim">🎁 گرفتن پاداش جنگ</button>' : P.wrc === wp.id ? '<small>✓ پاداشت را گرفته‌ای</small>' : '') + '</div>';
      const cb = pv.querySelector('#warClaim'); if (cb) cb.onclick = async () => { cb.disabled = true; try { const r = await clanPost('warclaim'); if (r.clan) CL = r.clan; m.remove(); sfx('naqare'); openAnim(r.war.open); refresh(); } catch (e) { cb.disabled = false; toast(e.message || 'نشد'); } };
    } else if (W.prev && W.prev.list && W.prev.list.length) pv.innerHTML = '<div class="wpv"><b>برنده‌ی جنگ پیش: ' + esc(W.prev.list[0].name) + ' · ⚔ ' + fa(W.prev.list[0].pts) + '</b></div>';
  } catch (e) { m.querySelector('#warList').innerHTML = '<div class="soon">' + esc(e.message || 'نشد') + '</div>'; }
}
export function warAgain() { const wl = warLeft(now()); if (wl.left && ECO.warOn(now())) startMatch(false, false, false, true); else openWar(); }

// ---------- به‌روزرسانی: اپ اندروید خودش فایل‌های تازه را می‌گیرد؛ نسخه‌ی وب با تازه کردن صفحه ----------
let updShown = '', updPend = null;
function updNotice(kind, arg) {
  if (document.body.classList.contains('inbattle')) { updPend = [kind, arg]; return; }
  if (updShown === kind + arg) return; updShown = kind + arg;
  let el = document.getElementById('updBar'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'updBar';
  const ST = window.KZ_STORE, stN = ST === 'myket' ? 'مایکت' : 'کافه‌بازار';
  const t = kind === 'ready' ? ['⬇ نسخه‌ی تازه‌ی نبرد باستانی آماده است', 'به‌روزرسانی'] : kind === 'app' ? (ST ? ['نسخه‌ی تازه‌ی نبرد باستانی در ' + stN + ' آمده؛ برای ادامه‌ی نبردها به‌روزش کن', 'به‌روزرسانی'] : ['نسخه‌ی تازه‌ی اپ نبرد باستانی آمده؛ برای ادامه‌ی نبردها نصبش کن', 'دانلود']) : ['نسخه‌ی تازه‌ی نبرد باستانی آمده', 'تازه کردن'];
  el.innerHTML = '<span>' + t[0] + '</span><button class="ub">' + t[1] + '</button><button class="ux">✕</button>';
  document.body.appendChild(el); sfx('wake');
  el.querySelector('.ux').onclick = () => el.remove();
  el.querySelector('.ub').onclick = () => {
    if (kind === 'ready' && window.KZApp) { el.querySelector('.ub').disabled = true; KZApp.apply(); }
    else if (kind === 'app' && window.KZApp) { if (window.KZ_STORE && KZApp.openStore) KZApp.openStore(); else KZApp.openUrl(arg); }
    else if (kind === 'check' && window.KZApp) { KZApp.check(); toast('در حال گرفتن نسخه‌ی تازه…'); el.remove(); }
    else location.reload();
  };
}
function updInit() {
  window.KZ_UPDATE = (k, a) => updNotice(k, a);
  if (window.KZApp) { try { KZApp.booted(); const s = KZApp.state(); if (s) { const i = s.indexOf('|'); updNotice(s.slice(0, i), s.slice(i + 1)); } } catch (e) { } }
  else if (window.KZ_BUNDLE) { // نسخه‌ی وب: هر ۱۰ دقیقه نگاه به bundle.json
    const chk = () => fetch('bundle.json?t=' + Date.now()).then(r => r.ok ? r.json() : null).then(j => { if (j && j.v && j.v !== window.KZ_BUNDLE) updNotice('web', j.v); }).catch(() => { });
    setTimeout(chk, 20000); setInterval(chk, 600000);
  }
  setInterval(() => { if (updPend && !document.body.classList.contains('inbattle')) { const p = updPend; updPend = null; updNotice(p[0], p[1]); } }, 2000);
}
export function appVersion() { try { return (window.KZApp ? KZApp.version() : (window.KZ_BUNDLE || 'dev')) + (window.KZ_STORE ? ' · ' + window.KZ_STORE : ''); } catch (e) { return ''; } }
// ---------- جاده‌ی جام ----------
function showRoad() {
  const r = document.createElement('div'); r.id = 'road';
  let h = `<button class="close" style="position:fixed;top:14px;left:14px;z-index:2;font-size:24px">✕</button><div class="me">جام تو: ${fa(P.t)} | بهترین: ${fa(P.best)}</div>`;
  let ai = 0;
  h += `<div class="arenaRow" style="background:${ECO.ARENAS[0].color}">${ECO.ARENAS[0].fa}</div>`;
  ECO.ROAD.forEach((m, i) => {
    if (m.arena) h += `<div class="arenaRow" style="background:${ECO.ARENAS[m.arena].color}">${ECO.ARENAS[m.arena].fa}<div style="font:700 12px Vazirmatn;margin-top:4px">پهلوانان تازه: ${KZ.ORDER.filter(k => (KZ.UNLOCK[k] || 0) === ECO.ARENAS[m.arena].t).map(k => KZ.CARDS[k].fa).join('، ') || '—'}</div></div>`;
    const reached = P.best >= m.t, cl = P.road[i];
    const rw = m.r.gold ? `<span class="coin" style="width:14px;height:14px;display:inline-block;vertical-align:middle"></span> ${fa(m.r.gold)} سکه` : m.r.gems ? `<span class="gem" style="width:12px;height:12px;display:inline-block;vertical-align:middle"></span> ${fa(m.r.gems)} گوهر` : ECO.CHESTS[m.r.chest].fa;
    h += `<div class="ms${reached ? ' reached' : ''}${cl ? ' claimed' : ''}"><div class="tt"><span class="cup"></span>${fa(m.t)}</div><div class="rw">${rw}</div>${reached && !cl ? `<button class="sec" data-i="${i}" style="flex:none;padding:6px 12px">بگیر</button>` : cl ? '✓' : '🔒'}</div>`;
  });
  r.innerHTML = h; document.body.appendChild(r);
  r.querySelector('.close').onclick = () => { r.remove(); refresh(); };
  r.querySelectorAll('button[data-i]').forEach(b => b.onclick = () => act('road', { i: +b.dataset.i }).then(j => { sfx('naqare'); r.remove(); if (j.road && j.road.open) openAnim(j.road.open, showRoad); else showRoad(); }).catch(() => { }));
}

// ---------- پایان نبرد ----------
export async function battleEnded(result, log, match, onProgress) {
  if (!match || !match.token) return { practice: true, dt: 0 };
  let bud = 5200; try { bud = +localStorage.getItem('kz_bud') || 5200; } catch (e) { }
  const body = { token: match.token, inputs: log, w: result.w, c: result.c, bud };
  let tries = 0;
  for (;;) {
    try {
      const j = await post('submit', body);
      if (j.cont) { tries = 0; body.snap = j.snap; body.sig = j.sig; onProgress && onProgress(j.p); continue; }
      setP(j.p); return Object.assign({ verified: true }, j.reward);
    } catch (e) {
      if (e.st >= 500 && body.bud > 2600) { body.bud = 2600; try { localStorage.setItem('kz_bud', '2600'); } catch (er) { } continue; } // لبه تکه‌ی بزرگ را نکشید
      if ((!e.st || e.st >= 500) && tries++ < 4) { await new Promise(z => setTimeout(z, 900)); continue; }
      return { error: e.message || 'تأیید نشد', dt: 0 };
    }
  }
}
export function setName(n) { return act('name', { name: n }); }
// ---------- نبرد دوستانه ----------
export function pvpSync(pt, inp, h, end, em) { return post('pvp/sync', { pt, in: inp, h, end, em }); }

// ---------- دوستان و گروه ----------
let FR = null, partyH = null;
const agoTxt = ms => { const m = Math.round(ms / 60000); return m < 60 ? fa(Math.max(1, m)) + ' دقیقه پیش' : m < 1440 ? fa(Math.round(m / 60)) + ' ساعت پیش' : fa(Math.round(m / 1440)) + ' روز پیش'; };
async function loadFriends() {
  try { FR = await post('pvp/friends', {}); } catch (e) { FR = FR || { list: [] }; }
  const n = (FR.list || []).filter(f => f.on).length, d = $('frDot'), o = $('frOn');
  if (d) d.classList.toggle('hide', !n); if (o) o.textContent = n ? fa(n) + ' آنلاین' : 'افزودن';
  return FR;
}
function partyPanel(el, pt, host, close) {
  if (!el) return; if (!pt || !pt.m || !pt.m.length) { el.innerHTML = ''; return; }
  const mem = pt.m[0], ready = !!mem.ok;
  el.innerHTML = '<div class="pty"><div class="pth">🛡️ گروه من</div><div class="ptm"><span class="ptc me">' + esc(pt.hn) + ' <small>میزبان</small></span><span class="ptc ' + (ready ? 'ok' : 'wait') + '">' + esc(mem.n) + ' <small>' + (ready ? 'آماده' : 'منتظر پذیرش…') + '</small></span></div>'
    + (host ? (ready ? '<div class="ptmodes"><button class="big" data-m="1v1">⚔ نبرد دوستانه ۱ به ۱</button><button class="big" data-m="duo">🤝 ۲ در برابر ۲ با هم</button></div>' : '<div class="cmsub">وقتی دوستت بپذیرد، حالت نبرد را انتخاب می‌کنی.</div>') : '<div class="cmsub">میزبان دارد حالت نبرد را انتخاب می‌کند…</div>')
    + '<button class="ptleave">ترک گروه</button></div>';
  el.querySelectorAll('.ptmodes button').forEach(b => b.onclick = () => { sfx('naqare'); close && close(); pvpInvite(mem.n, b.dataset.m); });
  el.querySelector('.ptleave').onclick = async () => { try { await post('pvp/pleave', host ? {} : { h: pt.hn }); } catch (e) { } partyH = null; el.innerHTML = ''; if (!host && close) close(); };
}
export async function openFriends() {
  if (!online) return toast('برای دوستان اتصال لازم است');
  if (!P.name) return toast('اول در تنظیمات برای خودت نام بگذار');
  const md = document.createElement('div'); md.id = 'clMod';
  md.innerHTML = '<div class="cmbox frbox"><div class="cmh">👥 دوستان<button class="cmx">✕</button></div>'
    + '<div class="clin" style="margin-top:0"><input id="frN" maxlength="16" placeholder="نام پهلوانی دوستت را بنویس"><button class="clsend" id="frAdd">＋</button></div>'
    + '<div id="frParty"></div><div id="frList" class="frlist"><div class="cmsub">در حال بارگذاری…</div></div></div>';
  document.body.appendChild(md);
  let iv = 0; const close = () => { md.remove(); clearInterval(iv); };
  md.querySelector('.cmx').onclick = close; md.onclick = e => { if (e.target === md) close(); };
  const render = F => {
    const L = (F.list || []).slice().sort((a, b) => (b.on - a.on) || (b.tr - a.tr));
    md.querySelector('#frList').innerHTML = L.length ? L.map(f => '<div class="fr ' + (f.on ? 'on' : '') + '"><i class="fd"></i><div class="fn"><b>' + esc(f.n) + '</b><small>' + (f.on ? 'آنلاین' : f.ago > 0 ? 'آخرین بار ' + agoTxt(f.ago) : 'آفلاین') + (f.tr ? ' · 🏆 ' + fa(f.tr) : '') + (f.k ? ' · سطح ' + fa(f.k) : '') + '</small></div>' + (f.on ? '<button class="frinv" data-n="' + esc(f.n) + '">دعوت به گروه</button>' : '') + '<button class="frdel" data-n="' + esc(f.n) + '" aria-label="حذف">✕</button></div>').join('')
      : '<div class="cmsub">هنوز دوستی نداری. نام پهلوانی دوستت را بالا بنویس و ＋ را بزن.</div>';
    md.querySelectorAll('.frinv').forEach(b => b.onclick = async () => { b.disabled = true; try { const j = await post('pvp/pinv', { to: b.dataset.n }); sfx('ui'); toast('دعوت گروه برای ' + b.dataset.n + ' فرستاده شد'); partyPanel(md.querySelector('#frParty'), j.party, true, close); } catch (e) { toast(e.message || 'نشد'); b.disabled = false; } });
    md.querySelectorAll('.frdel').forEach(b => b.onclick = async () => { if (!confirm(b.dataset.n + ' از دوستانت حذف شود؟')) return; try { await post('pvp/fdel', { n: b.dataset.n }); render(await loadFriends()); } catch (e) { } });
    partyPanel(md.querySelector('#frParty'), F.party, true, close);
  };
  md.querySelector('#frAdd').onclick = async () => { const n = md.querySelector('#frN').value.trim(); if (n.length < 2) return toast('نام دوستت را بنویس'); try { const j = await post('pvp/fadd', { to: n }); sfx('ui'); toast(j.n + ' به دوستانت اضافه شد'); md.querySelector('#frN').value = ''; render(await loadFriends()); } catch (e) { toast(e.message || 'نشد'); } };
  render(await loadFriends());
  iv = setInterval(async () => { if (!document.body.contains(md)) return clearInterval(iv); render(await loadFriends()); }, 5000);
}
function partyLobby(host) { // عضو گروه: منتظر انتخاب میزبان؛ دعوت نبرد میزبان خودکار پذیرفته می‌شود
  partyH = host; let el = $('partyLob'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'partyLob'; el.className = 'plob';
  el.innerHTML = '<div class="cmbox frbox"><div class="cmh">🛡️ گروه ' + esc(host) + '<button class="cmx">✕</button></div><div id="plBody"></div></div>';
  document.body.appendChild(el);
  const close = () => { el.remove(); clearInterval(iv); };
  el.querySelector('.cmx').onclick = () => { post('pvp/pleave', { h: host }).catch(() => { }); partyH = null; close(); };
  const tick = async () => { try { const j = await post('pvp/pstate', { h: host }); partyPanel(el.querySelector('#plBody'), j.party, false, close); } catch (e) { toast(e.message || 'گروه بسته شد'); partyH = null; close(); } };
  tick(); const iv = setInterval(() => { if (!document.body.contains(el)) return clearInterval(iv); tick(); }, 3000);
}
let pvpSeen = new Set(), pvpBusy = false;
async function pvpInboxPoll() {
  if (!online || pvpBusy || document.body.classList.contains('inbattle') || document.getElementById('pvpAsk') || document.getElementById('pvpOut')) return;
  try {
    const j = await post('pvp/inbox', {});
    const inv = (j.list || []).filter(x => !pvpSeen.has(x.r)).pop(); if (!inv) return; pvpSeen.add(inv.r);
    if (inv.kind === 'friend') { toast('👥 ' + inv.from + ' تو را به دوستانش افزود'); loadFriends(); return; }
    if (!inv.kind && partyH && inv.from === partyH) { try { const a = await post('pvp/accept', { r: inv.r }); const pl = $('partyLob'); if (pl) pl.remove(); if (a.st === 'go') { sfx('naqare'); API.startPvp(a, inv.r); } } catch (e) { toast(e.message || 'نشد'); } return; }
    if (inv.kind === 'party') {
      const pe = document.createElement('div'); pe.id = 'pvpAsk';
      pe.innerHTML = '<div class="pbox"><div class="pk">🛡️ دعوت به گروه</div><div class="pt"><b>' + esc(inv.from) + '</b> تو را به گروهش دعوت کرده تا با هم نبرد کنید.</div><div class="pb"><button class="big pyes">پیوستن به گروه</button><button class="pno">نه، بعداً</button></div></div>';
      document.body.appendChild(pe); sfx('wake');
      pe.querySelector('.pno').onclick = () => pe.remove();
      pe.querySelector('.pyes').onclick = async () => { try { await post('pvp/pjoin', { h: inv.from }); pe.remove(); partyLobby(inv.from); } catch (e) { pe.remove(); toast(e.message || 'گروه بسته شد'); } };
      return;
    }
    const el = document.createElement('div'); el.id = 'pvpAsk';
    el.innerHTML = '<div class="pbox"><div class="pk">⚔ دعوت به نبرد دوستانه</div><div class="pt"><b>' + inv.from.replace(/[<>&]/g, '') + '</b> ' + (inv.mode === 'duo' ? 'تو را برای <b>۲ در برابر ۲</b> فرا خوانده تا با هم در برابر رایانه بجنگید!' : 'تو را به نبرد دوستانه فرا خوانده!') + '</div><div class="pb"><button class="big pyes">بپذیر</button><button class="pno">نه، بعداً</button></div></div>';
    document.body.appendChild(el); sfx('wake');
    el.querySelector('.pno').onclick = () => { el.remove(); post('pvp/cancel', { r: inv.r }).catch(() => { }); };
    el.querySelector('.pyes').onclick = async () => {
      el.querySelector('.pyes').disabled = true;
      try { const a = await post('pvp/accept', { r: inv.r }); el.remove(); if (a.st === 'go') API.startPvp(a, inv.r); else toast('این دعوت دیگر معتبر نیست'); }
      catch (e) { el.remove(); toast(e.message || 'نشد'); }
    };
  } catch (e) { }
}

// ---------- فراخوان نبرد دوستانه در قبیله ----------
function fightMenu() {
  if (!online) return toast('نبرد دوستانه اتصال می‌خواهد');
  const m = document.createElement('div'); m.id = 'clMod';
  m.innerHTML = '<div class="cmbox"><div class="cmh">⚔ فراخوان نبرد دوستانه<button class="cmx">✕</button></div><div class="cmsub">فراخوانت در گفت‌وگو گذاشته می‌شود و نخستین یاری که بپذیرد، با تو می‌جنگد. بی‌جام؛ تا ۳ دقیقه باز می‌ماند.</div>'
    + '<button class="big" data-m="1v1" style="font-size:17px;margin-top:6px">⚔ ۱ در برابر ۱</button><button class="big" data-m="duo" style="font-size:17px;margin-top:8px;background:linear-gradient(#2fb8a8,#17807a)">🤝 ۲ در برابر ۲ (با هم در برابر رایانه)</button></div>';
  document.body.appendChild(m); m.querySelector('.cmx').onclick = () => m.remove(); m.onclick = e => { if (e.target === m) m.remove(); };
  m.querySelectorAll('button[data-m]').forEach(b => b.onclick = async () => {
    m.remove(); let j; try { j = await clanPost('fight', { mode: b.dataset.m }); } catch (e) { return toast(e.message || 'نشد'); }
    CL = j.clan; clSeq = -1; clanBody(); sfx('naqare');
    pvpWaitRoom(j.r, 'فراخوانت در گفت‌وگوی قبیله است. نخستین یاری که بپذیرد، نبرد آغاز می‌شود.', 180000, 'یاری نپذیرفت؛ فراخوان بسته شد');
  });
}
function fightRes(m) {
  const r = m.res, sc = ' · 👑 ' + fa(r.c[0]) + '–' + fa(r.c[1]);
  if (m.md === 'duo') return (r.w === 0 ? '🏆 هر دو پیروز شدند' : r.w === 1 ? 'سرداران رایانه‌ای بردند' : 'مساوی') + sc;
  return (r.w === -1 ? '🤝 مساوی' : '🏆 ' + esc(r.w === 0 ? m.n : m.ac) + ' پیروز شد') + sc;
}
async function fightAccept(r, btn) {
  if (btn) btn.disabled = true;
  try { const a = await post('pvp/accept', { r }); if (a.st === 'go') { sfx('naqare'); API.startPvp(a, r); } else toast('این فراخوان دیگر باز نیست'); }
  catch (e) { toast(e.message || 'نشد'); if (btn) btn.disabled = false; clSeq = -1; clLast = 0; }
}
export function pvpWatch(r) { return post('pvp/watch', { r }); }
async function watchFight(r, btn) {
  if (btn) btn.disabled = true;
  try { const j = await post('pvp/watch', { r }); sfx('naqare'); API.startWatch(j, r); }
  catch (e) { toast(e.message || 'نشد'); if (btn) btn.disabled = false; }
}
export function pvpResult(r, res) {
  if (!online || !r || !res) return;
  post('pvp/res', { r, w: res.w, c: res.c }).then(j => { if (j && j.p) { setP(j.p); refresh(); } }).catch(() => { });
}
// ---------- نبرد گزینشی ----------
export async function startDraft() {
  if (connP) await connP;
  let D;
  if (online) { try { D = await post('match', { draft: 1 }); setP(D.p); if (D.abandoned) toast('نبرد نیمه‌کاره‌ی قبلی شکست حساب شد'); } catch (e) { return toast(e.message || 'نشد'); } }
  else { const seed = (Math.random() * 4e9) >>> 0, bl = ECO.botLevels(ECO.arenaOf(P.t), P.king); D = { seed, pairs: ECO.draftPairs(seed), opt: Object.assign({ lvl: Math.max(3, KZ.lvlOf(P.t)), lv0: ECO.DRAFT_LV, lv1: ECO.DRAFT_LV, tlv0: ECO.DRAFT_LV, tlv1: ECO.DRAFT_LV }, ECO.heroOpts(ECO.heroOf(P), ECO.botHero(seed, bl.tower))), offline: 1 }; }
  const st = P.drd && P.drd.day === ECO.dayKey(now()) ? P.drd : { w: 0 };
  const el = document.createElement('div'); el.id = 'draft';
  el.innerHTML = `<div class="drh"><button class="drx">✕</button><b>🃏 نبرد گزینشی</b><small>در هر دور یکی را برگزین؛ دیگری به سپاه حریف می‌رود. هر دو سطح ${fa(ECO.DRAFT_LV)}. بی‌جام؛ امروز ${fa(st.w)} از ${fa(ECO.DRAFT_WINS)} برد پاداش‌دار${P.drs && P.drs.best ? ' · بهترین رشته‌ی برد: ' + fa(P.drs.best) : ''}</small></div>
    <div class="drrow foe"><span>سپاه حریف</span><div class="drslots" id="drFoe">${'<span class="ds"></span>'.repeat(8)}</div></div>
    <div class="drmid"><div class="drround" id="drRound"></div><div class="drpair" id="drPair"></div><div class="drtime"><i id="drTime"></i></div></div>
    <div class="drrow me"><span>سپاه تو</span><div class="drslots" id="drMe">${'<span class="ds"></span>'.repeat(8)}</div></div>`;
  document.body.appendChild(el);
  const picks = []; let tmr = 0, t0 = 0, done = false;
  const close = () => { done = true; clearInterval(tmr); el.classList.add('bye'); setTimeout(() => el.remove(), 250); };
  el.querySelector('.drx').onclick = close;
  const slot = (id, i, k, flip) => { const s = el.querySelectorAll('#' + id + ' > .ds')[i]; s.innerHTML = ''; const c = cardEl(k); s.appendChild(c); s.classList.add('on'); if (flip) s.classList.add('foec'); };
  const round = () => {
    const i = picks.length;
    if (i >= 8) return finish();
    el.querySelector('#drRound').textContent = 'دور ' + fa(i + 1) + ' از ۸ — یکی را برگزین';
    const box = el.querySelector('#drPair'); box.innerHTML = '';
    D.pairs[i].forEach((k, j) => {
      const b = document.createElement('button'); b.className = 'drc'; b.style.animationDelay = (j * 0.08) + 's'; b.appendChild(cardEl(k));
      const c = KZ.CARDS[k]; b.insertAdjacentHTML('beforeend', `<div class="drd"><b>${c.fa}</b><small>${c.desc || ''}</small></div>`);
      b.onclick = () => pick(j); box.appendChild(b);
    });
    t0 = performance.now(); sfx('pick');
  };
  const pick = (j) => {
    if (done || picks.length >= 8) return; const i = picks.length, pr = D.pairs[i]; picks.push(j); sfx('deploy');
    const bs = el.querySelectorAll('#drPair .drc'); bs[j].classList.add('chosen'); bs[1 - j].classList.add('gone');
    slot('drMe', i, pr[j]); slot('drFoe', i, pr[1 - j], true);
    setTimeout(round, 380);
  };
  tmr = setInterval(() => { if (done || picks.length >= 8) return; const left = 1 - (performance.now() - t0) / 12000; el.querySelector('#drTime').style.width = Math.max(0, left * 100) + '%'; if (left <= 0) pick(Math.random() < 0.5 ? 0 : 1); }, 100);
  const finish = async () => {
    clearInterval(tmr); el.querySelector('#drRound').textContent = 'سپاه‌ها آماده‌اند!'; el.querySelector('#drPair').innerHTML = '<div class="drgo">⚔</div>'; sfx('naqare');
    await new Promise(z => setTimeout(z, 1100)); if (done) return;
    if (D.offline) { const dk = ECO.draftDecks(D.seed, picks); close(); return API.startBattle({ practice: true, draft: 1, seed: D.seed, deck: dk[0], opt: Object.assign({}, D.opt, { deck1: dk[1] }) }); }
    try { const g = await post('draftgo', { dtoken: D.dtoken, picks }); setP(g.p); close(); API.startBattle({ seed: g.seed, opt: g.opt, deck: g.deck, token: g.token, draft: 1 }); }
    catch (e) { toast(e.message || 'نشد'); close(); }
  };
  round();
}
// ---------- ۲ در برابر ۲ ----------
function duoMenu() {
  const T = now(), st = P.dud && P.dud.day === ECO.dayKey(T) ? P.dud : { w: 0 };
  const md = document.createElement('div'); md.id = 'clMod';
  md.innerHTML = `<div class="cmbox duob"><div class="cmh">🤝 ۲ در برابر ۲<button class="cmx">✕</button></div>
    <div class="cmsub">تو و یارت در برابر دو سردار. هر کدام فرّ و کارت‌های خودتان را دارید و برج‌ها مشترک است. بدون جام؛ سه برد نخست هر روز سکه می‌دهد (امروز ${fa(st.w)} از ${fa(ECO.DUO_WINS)}).</div>
    <button class="big" id="duoAi" style="font-size:18px">🤖 با یار رایانه‌ای</button>
    <div class="cmsub" style="margin-top:6px">یا دوستت را صدا کن تا با هم در برابر رایانه بجنگید:</div>
    <div class="clin" style="margin-top:0"><input id="duoN" maxlength="16" placeholder="نام پهلوانی دوستت"><button class="clsend" id="duoGo">➤</button></div></div>`;
  document.body.appendChild(md); md.querySelector('.cmx').onclick = () => md.remove();
  md.querySelector('#duoAi').onclick = () => { md.remove(); startMatch(false, true); };
  md.querySelector('#duoGo').onclick = () => { const n = md.querySelector('#duoN').value.trim(); if (n.length < 2) return toast('نام دوستت را بنویس'); md.remove(); pvpInvite(n, 'duo'); };
}
export async function pvpInvite(name, mode) {
  if (!online) return toast('برای نبرد دوستانه اتصال لازم است');
  if (!P.name) return toast('اول در تنظیمات برای خودت نام بگذار');
  let j; try { j = await post('pvp/invite', { to: name, mode: mode || '1v1' }); } catch (e) { return toast(e.message || 'دعوت نشد'); }
  pvpWaitRoom(j.r, 'دعوت برای <b>' + j.to.replace(/[<>&]/g, '') + '</b> فرستاده شد. وقتی بپذیرد، نبرد آغاز می‌شود.', 120000, 'پاسخی نیامد؛ دعوت منقضی شد');
}
async function pvpWaitRoom(r, html, ttl, expMsg) {
  const j = { r };
  pvpBusy = true; const el = document.createElement('div'); el.id = 'pvpOut'; const t0 = Date.now();
  el.innerHTML = '<div class="pbox"><div class="pk">⏳ منتظر پاسخ</div><div class="pt">' + html + '</div><div class="pspin"></div><small class="pleft"></small><button class="pno">لغو</button></div>';
  document.body.appendChild(el);
  let stop = false; const end = (msg) => { stop = true; pvpBusy = false; el.remove(); if (msg) toast(msg); };
  el.querySelector('.pno').onclick = () => { post('pvp/cancel', { r: j.r }).catch(() => { }); end(); };
  while (!stop) {
    await new Promise(z => setTimeout(z, 1500)); if (stop) return;
    const lf = ttl - (Date.now() - t0), pl = el.querySelector('.pleft'); if (pl) pl.textContent = ECO.fmtTime(lf);
    if (lf <= 0) { post('pvp/cancel', { r: j.r }).catch(() => { }); clSeq = -1; return end(expMsg); }
    try { const s = await post('pvp/room', { r: j.r }); if (s.st === 'go') { end(); sfx('naqare'); return API.startPvp(s, j.r); } if (s.st === 'off') return end('دعوت پذیرفته نشد'); } catch (e) { }
  }
}
// ---------- نیم‌رخ و قهرمان ----------
export function openProfile(toHero) {
  if (document.getElementById('profile')) return;
  const H = ECO.heroOf(P), cur = { t: H.t, c: H.c, a: H.a }, el = document.createElement('div'); el.id = 'profile';
  const s = P.stats || {}, wr = s.games ? Math.round(s.wins / s.games * 100) : 0, A = ECO.ARENAS[ECO.arenaOf(P.t)];
  const esc = t => String(t || '').replace(/[<>&]/g, '');
  el.innerHTML = `<div class="pfbox">
    <div class="pfh"><button class="pfx" aria-label="بستن">✕</button>
      <div class="pfav${ECO.isChamp(P, now()) ? ' champ' : ''}"><img src="art/ui/av${1 + ((P.av || 0) % 4)}.jpg" alt=""><b>${fa(P.king)}</b></div>
      <div class="pfn"><b>${esc(P.name) || 'پهلوان بی‌نام'}</b><span>🏆 ${fa(P.t)} · ${A.fa}</span><span>🛡️ ${esc(P.clanN || 'بی‌قبیله')}</span></div></div>
    <div class="pfavs">${[0, 1, 2, 3].map(i => `<button data-av="${i}" class="${(P.av || 0) % 4 === i ? 'on' : ''}"><img src="art/ui/av${i + 1}.jpg" alt=""></button>`).join('')}</div>
    <div class="pfst"><div><b>${fa(s.games || 0)}</b><small>نبرد</small></div><div><b>${fa(s.wins || 0)}</b><small>پیروزی</small></div><div><b>${fa(wr)}٪</b><small>نرخ برد</small></div><div><b>${fa(s.threeCrown || 0)}</b><small>سه‌درفشی</small></div><div><b>${fa(P.best || 0)}</b><small>بهترین جام</small></div></div>
    <div class="pfbg"><div class="pfk2">🏆 نشان‌های جام پهلوانی${P.chcN ? ' · ' + fa(P.chcN) + ' بار قهرمان هفته 👑' : ''}</div>${chMonthHTML(now())}<div class="pfbgl">${(P.chb || []).slice().reverse().map(x => { const b = ECO.chBadge(x.b); return b ? '<span class="pbg" style="--bc:' + b.col + '" title="' + b.fa + '"><i>' + b.ic + '</i><small>' + ECO.monthFa(x.m) + '</small><b>' + fa(x.b) + ' برد</b></span>' : ''; }).join('') || '<small class="pfnone">نشان ماه‌های گذشته اینجا می‌ماند؛ با ۳ برد در یک جام، نخستین نشانت را بگیر.</small>'}</div></div>
    <div class="pfrp"><div class="pfk2">📼 نبردهای اخیر</div><div id="pfRp"></div></div>
    <div class="pfhero" id="pfHero">
      <div class="pfk">⚜ قهرمان من</div>
      <div class="pfsub">قهرمانت روی بام ارگ می‌نشیند. وقتی ارگ بیدار شود (برجی بیفتد یا ارگ ضربه بخورد) پایین می‌پرد و می‌جنگد؛ اگر بیفتد، ۲۵ ثانیه بعد به بام برمی‌گردد.</div>
      <div class="pfstage"><canvas id="pfCv"></canvas><div class="pflv">سطح ${fa(P.king)}</div></div>
      <div class="pftypes" id="pfTypes"></div>
      <div class="pfinfo" id="pfInfo"></div>
      <div class="pfrow"><span>رنگ شنل</span><div class="sw" id="pfCol"></div></div>
      <div class="pfrow"><span>زره</span><div class="sw" id="pfArm"></div></div>
      <button class="big" id="pfSave">ثبت قهرمان</button><small id="pfMsg"></small>
    </div></div>`;
  document.body.appendChild(el);
  { const L = (API.replays && API.replays()) || [], box = el.querySelector('#pfRp');
    if (!L.length) box.innerHTML = '<div class="pfsub" style="text-align:center">هنوز نبردی ثبت نشده؛ بعد از هر نبرد، بازپخشش اینجا می‌ماند.</div>';
    else box.innerHTML = L.map((r, i) => { const me = r.me || 0, w = r.res.w === me, dr = r.res.w === -1, d = new Date(r.ts); return `<div class="rpi ${w ? 'w' : dr ? 'd' : 'l'}"><span class="rpr">${w ? 'برد' : dr ? 'مساوی' : 'باخت'}</span><div class="rpm"><b>${esc(r.names[1] || 'حریف')}</b><small>${r.pvp ? '⚔ دوستانه' : r.ev ? '⚡ رویداد' : '🏆'} · 👑 ${fa(r.res.c[me])}–${fa(r.res.c[1 - me])} · ${d.toLocaleDateString('fa-IR', { month: 'short', day: 'numeric' })} ${d.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}</small></div>${P.clan ? '<button class="rpsh" data-i="' + i + '" title="فرستادن به قبیله">📤</button>' : ''}<button class="rpgo" data-i="${i}">▶</button></div>`; }).join('');
    box.querySelectorAll('.rpsh').forEach(b => b.onclick = async () => { b.disabled = true; try { await clanPost('share', { rp: L[+b.dataset.i] }); toast('بازپخش در گفت‌وگوی قبیله گذاشته شد 📼'); sfx('pick'); CL = null; } catch (e) { toast(e.message || 'نشد'); b.disabled = false; } });
    box.querySelectorAll('.rpgo').forEach(b => b.onclick = () => { if (pv) pv.dispose(); pv = null; el.remove(); API.startReplay(L[+b.dataset.i]); }); }
  let pv = null; try { pv = API.heroPreview && API.heroPreview(el.querySelector('#pfCv')); } catch (e) { pv = null; }
  const close = () => { el.classList.add('bye'); if (pv) pv.dispose(); pv = null; setTimeout(() => el.remove(), 250); refresh(); };
  el.querySelector('.pfx').onclick = close; el.addEventListener('pointerdown', e => { if (e.target === el) close(); });
  const cfg = () => ({ t: cur.t, c: ECO.HERO_COL[cur.c].c, a: ECO.HERO_ARM[cur.a].c });
  const draw = (act) => {
    el.querySelector('#pfTypes').innerHTML = KZ.HKEYS.map(k => { const D = KZ.HEROES[k]; return `<button data-t="${k}" class="${k === cur.t ? 'on' : ''}"><i>${D.ab.ic}</i><b>${D.fa}</b></button>`; }).join('');
    const D = KZ.HEROES[cur.t], m = KZ.LVM[P.king] || 1;
    el.querySelector('#pfInfo').innerHTML = `<div class="pfd">${D.desc}</div><div class="pfnum"><span>❤️ جان <b>${fa(Math.round(D.hp * m))}</b></span><span>⚔ ضربه <b>${fa(Math.round(D.dmg * m))}</b></span><span>📏 بُرد <b>${D.range > 2 ? fa(D.range) : 'نزدیک'}</b></span></div>
      <div class="pfab"><i>${D.ab.ic}</i><div><b>${D.ab.fa}</b> <span class="pfc">${fa(D.ab.cost)} فرّ</span><br><small>${D.ab.desc} بازگشت توانایی: ${fa(D.ab.cd)} ثانیه.</small></div></div>`;
    el.querySelector('#pfCol').innerHTML = ECO.HERO_COL.map((x, i) => `<button data-c="${i}" title="${x.fa}" class="${i === cur.c ? 'on' : ''}" style="--sw:${x.c}"></button>`).join('');
    el.querySelector('#pfArm').innerHTML = ECO.HERO_ARM.map((x, i) => { const lock = P.king < x.k; return `<button data-a="${i}" title="${x.fa}" class="${i === cur.a ? 'on' : ''}${lock ? ' lock' : ''}" style="--sw:${x.c}">${lock ? '<em>🔒' + fa(x.k) + '</em>' : ''}</button>`; }).join('');
    const same = cur.t === H.t && cur.c === H.c && cur.a === H.a; el.querySelector('#pfSave').disabled = same; el.querySelector('#pfSave').textContent = same ? '✓ قهرمان کنونی' : 'ثبت قهرمان';
    if (pv) pv.set(cfg(), act);
  };
  draw();
  el.querySelector('#pfTypes').onclick = e => { const b = e.target.closest('button'); if (!b) return; sfx('pick'); cur.t = b.dataset.t; draw(cur.t === 'kaman' ? 'ranged' : 'melee'); };
  el.querySelector('#pfCol').onclick = e => { const b = e.target.closest('button'); if (!b) return; sfx('ui'); cur.c = +b.dataset.c; draw(); };
  el.querySelector('#pfArm').onclick = e => { const b = e.target.closest('button'); if (!b) return; const x = ECO.HERO_ARM[+b.dataset.a]; if (P.king < x.k) { toast('زره‌ی ' + x.fa + ' در سطح پهلوانی ' + fa(x.k) + ' باز می‌شود'); return; } sfx('ui'); cur.a = +b.dataset.a; draw('win'); };
  el.querySelector('.pfavs').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.av; sfx('ui'); el.querySelectorAll('.pfavs button').forEach(x => x.classList.toggle('on', x === b)); el.querySelector('.pfav img').src = 'art/ui/av' + (i + 1) + '.jpg'; P.av = i; save(); if (online) act('av', { av: i }).catch(() => { }); };
  el.querySelector('#pfSave').onclick = async () => {
    const msg = el.querySelector('#pfMsg'), h = { t: cur.t, c: cur.c, a: cur.a };
    if (!online) { if (ECO.setHero(P, h)) { save(); msg.textContent = 'ثبت شد (بی‌اتصال)'; } return; }
    try { await act('hero', { hero: h }); sfx('naqare'); msg.style.color = '#9dfc8a'; msg.textContent = 'قهرمانت آماده‌ی نبرد است!'; H.t = h.t; H.c = h.c; H.a = h.a; draw('win'); }
    catch (e) { msg.style.color = '#ffb4a4'; msg.textContent = e.message || 'ثبت نشد'; }
  };
  if (toHero) setTimeout(() => { const x = el.querySelector('#pfHero'); if (x) x.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120);
}
// ---------- تنظیمات ----------
export function openSettings() {
  const S = globalThis.SND, q = (() => { try { return +localStorage.getItem('kz_dpr') || 0; } catch (e) { return 0; } })();
  const lvl = q === 0 ? 'auto' : q >= 1.8 ? 'high' : q >= 1.3 ? 'mid' : q >= 1 ? 'low' : 'xlow';
  const el = document.createElement('div'); el.id = 'settings';
  const tg = (id, on, t, ic) => `<div class="srow"><span>${ic} ${t}</span><button class="tog${on ? ' on' : ''}" id="${id}"><i></i></button></div>`;
  el.innerHTML = `<div class="sbox"><div class="sh">تنظیمات<button class="sx" aria-label="بستن">✕</button></div>
    ${tg('sMus', S ? S.isMusic() : true, 'موسیقی بازی', '🎵')}${tg('sSfx', S ? !S.isMuted() : true, 'صدای جلوه‌ها', '🔊')}${tg('sVib', localStorage.getItem('kz_vib') !== '0', 'لرزش گوشی', '📳')}
    <div class="srow col"><span>🎨 کیفیت تصویر</span><div class="seg" id="sQ">${[['auto', 'خودکار'], ['high', 'بالا'], ['mid', 'متوسط'], ['low', 'کم'], ['xlow', 'خیلی کم']].map(([k, t]) => `<button data-q="${k}" class="${k === lvl ? 'on' : ''}">${t}</button>`).join('')}</div></div>
    <div class="srow col"><span>✏️ نام پهلوانی</span><div class="snm"><input id="sName" maxlength="16" value="${(P && P.name) || ''}"><button id="sNameOk">ثبت</button></div><small id="sNameMsg"></small></div>
    <div class="srow"><span>🔒 حریم خصوصی</span><button class="sec" id="sPriv" style="flex:none;padding:5px 12px">دیدن</button></div>
    <div class="srow" style="opacity:.65;font-size:11.5px"><span>🔖 نسخه</span><span dir="ltr">${appVersion()}</span></div>
    <div class="sfoot">نبرد باستانی — نسخه‌ی ${globalThis.KZ_VER || '۱.۰'} | سرور: ${online ? '<b style="color:#9dfc8a">وصل</b>' : '<b style="color:#ffb4a4">بی‌اتصال</b>' + (connErr ? '<div dir="auto" style="font-size:11px;opacity:.8">' + esc(connErr) + '</div>' : '')}</div></div>`;
  document.body.appendChild(el);
  const close = () => { el.classList.add('bye'); setTimeout(() => el.remove(), 250); };
  el.querySelector('.sx').onclick = close; el.addEventListener('pointerdown', e => { if (e.target === el) close(); });
  const flip = (id, fn) => { const b = el.querySelector('#' + id); b.onclick = () => { b.classList.toggle('on'); fn(b.classList.contains('on')); sfx('ui'); }; };
  flip('sMus', on => { if (S) { S.ensure(); S.setMusic(on); if (on) S.music(document.body.classList.contains('inbattle') ? 'battle' : 'menu'); } });
  flip('sSfx', on => { if (S) S.setMuted(!on); });
  flip('sVib', on => { try { localStorage.setItem('kz_vib', on ? '1' : '0'); } catch (e) { } if (on && navigator.vibrate) navigator.vibrate(30); });
  el.querySelector('#sPriv').onclick = () => { const m = document.createElement('div'); m.id = 'clMod'; m.innerHTML = '<div class="cmbox" style="width:min(94vw,560px);height:80vh;padding:8px"><div class="cmh">🔒 حریم خصوصی<button class="cmx">✕</button></div><iframe src="privacy.html" style="flex:1;border:0;border-radius:12px;background:#1b0f0a"></iframe></div>'; document.body.appendChild(m); m.querySelector('.cmx').onclick = () => m.remove(); };
  el.querySelectorAll('#sQ button').forEach(b => b.onclick = () => { el.querySelectorAll('#sQ button').forEach(x => x.classList.toggle('on', x === b)); const v = { auto: 0, high: 2, mid: 1.5, low: 1, xlow: 0.75 }[b.dataset.q]; API.setQuality && API.setQuality(v); sfx('ui'); });
  el.querySelector('#sNameOk').onclick = async () => { const n = el.querySelector('#sName').value.trim(), msg = el.querySelector('#sNameMsg'); if (!online) { msg.textContent = 'اتصال نیست'; return; } try { await setName(n); msg.style.color = '#9dfc8a'; msg.textContent = 'نام ثبت شد'; refresh(); } catch (e) { msg.style.color = '#ffb4a4'; msg.textContent = e.message || 'ثبت نشد'; } };
}
// آموزش: بازیکن تازه پیش از هر چیز یک نبرد راهنما و سپس انتخاب نام دارد
export async function tutorialNeed() {
  if (connP) await connP;
  let local = false; try { local = localStorage.getItem('kz3_tut') === '1'; } catch (e) { }
  if (!P || P.tut || local) return null;
  return (P.stats && P.stats.games > 0) ? (P.name ? 'done' : 'name') : 'full';
}
export async function tutorialDone() {
  try { localStorage.setItem('kz3_tut', '1'); } catch (e) { }
  if (!online) return null;
  try { const j = await act('tut', {}); return j.gift || 0; } catch (e) { return null; }
}
export function init(api) {
  API = api; load(); build(); show('battle'); connP = connect(); updInit();
  setInterval(() => { if (!document.body.classList.contains('inbattle')) refresh(true); }, 1000);
  setInterval(pvpInboxPoll, 5000); setInterval(clanPoll, 1000); setTimeout(() => { if (online && P.name) loadFriends(); }, 4000); setInterval(() => { if (online && P.name && !document.body.classList.contains('inbattle')) loadFriends(); }, 30000);
  return P;
}
