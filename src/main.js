// کارزار سه‌بعدی — حلقه‌ی اصلی: صحنه، دوربین، همگام‌سازی با موتور قطعی، گلوله‌ها، جلوه‌ها و نوار جان
import * as THREE from 'three';
import { PHONE, WEAK } from './look.js';
import { buildArena, makeTower, makeCitadel, makeRubble, waveFlag, toX, toZ, TEAM, makeFlag, stylize, bldBuilding, cullDeco } from './world.js';
import { loadAssets, makeUnit, makeHero, play, ASSETS, LOOK, hitGlow, cloneMat } from './units.js';
import { createHUD, portrait, fa, setProcBuilder } from './hud.js';
import * as META from './meta.js';
import { loadArt, has as hasArt } from './artimg.js';
import { loadSpellArt } from './spells.js';
import { createGfx } from './gfx.js';
const SND = globalThis.SND;

const KZ = globalThis.KZ;
const cv = document.getElementById('gl'), ov = document.getElementById('ov'), octx = ov.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.debug.checkShaderErrors = /^(localhost|127\.)/.test(location.hostname) && /[?&]shaders=1/.test(location.search);   // بررسی خطای سایه‌زن، نخ اصلی را وسط نبرد نگه می‌داشت
const scene = new THREE.Scene();
scene.background = new THREE.Color('#8ec9f0'); scene.fog = new THREE.Fog('#9fd0f2', 50, 110);
const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 200);
// نور: آفتاب عصر + آسمان
const hemi = new THREE.HemisphereLight('#fff6e6', '#6a8f45', 1.55); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0d6', 2.9); sun.position.set(-12, 26, 10); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 22, bottom: -22, near: 1, far: 80 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
scene.add(sun); scene.add(sun.target);

let W = 0, H = 0, dpr = 1, world = null;
// گوشی: وضوح کمتر از همان آغاز؛ اگر نبرد کمتر از ۴۲ فریم در ثانیه بود، باز هم پایین می‌آید (تا ۱)
// گوشی ضعیف (هسته یا حافظه‌ی کم): از کیفیت سبک‌تر آغاز کن؛ کیفیت با نرخ فریم خودکار پایین‌تر هم می‌رود
const AUTO_DPR = PHONE ? (WEAK ? 1.5 : 2.4) : 2;
let dprCap = AUTO_DPR, fpsN = 0, fpsT = 0, lowQ = 0, slowN = 0;
// کیفیت انتخابی مالک (kz_qpick) ماندگار است؛ پایین‌آمدن خودکار فقط برای همان نشست است و ذخیره نمی‌شود.
// پاک‌سازی یک‌باره: نسخه‌های قبلی افت‌های خودکار را ذخیره می‌کردند و گوشی (مثلاً آیفون در حالت کم‌مصرف با سقف ۳۰ فریم) برای همیشه «کم» می‌ماند
let QPICK = (() => { try { if (!localStorage.getItem('kz_clean2')) { if (!localStorage.getItem('kz_qpick')) ['kz_dpr', 'kz_gfx', 'kz_noshadow'].forEach(k => localStorage.removeItem(k)); localStorage.setItem('kz_clean2', '1'); } return !!localStorage.getItem('kz_qpick'); } catch (e) { return false; } })();
let battleT0 = 0;
try { const q = +localStorage.getItem('kz_dpr'); if (q >= 0.7 && q <= 2) dprCap = q === 2 ? 3 : q; } catch (e) { }
function setShadows(on) { if (typeof GFX !== 'undefined') GFX.setShadows(on); renderer.shadowMap.enabled = on; sun.castShadow = on; if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } scene.traverse(o => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => m.needsUpdate = true); } }); }
try { if (localStorage.getItem('kz_noshadow') === '1') { lowQ = 2; setTimeout(() => setShadows(false), 0); } } catch (e) { }
// گوشی واقعاً ضعیف (نه آیفون) در حالت «خودکار»: بی‌سایه‌ی زنده؛ سایه‌ی نرم زیر یگان‌ها می‌ماند. بقیه‌ی گوشی‌ها سایه و وضوح کامل دارند
if (WEAK && PHONE && !QPICK && lowQ < 2) { lowQ = 2; setTimeout(() => setShadows(false), 0); }
if (PHONE) sun.shadow.mapSize.set(1536, 1536);
// لایه‌ی گرافیک پیشرفته (gfx.js): پله‌ی ۲ درخشش + رنگ‌بندی، پله‌ی ۱ فقط رنگ‌بندی، پله‌ی ۰ کشیدن مستقیم
const GFX = createGfx({ renderer, scene, camera, sun, weak: WEAK });
function gfxTier() { return 0; }   // رنگ‌پردازی حالا درون سایه‌زن‌هاست (look.js)؛ گذر جدا لازم نیست
// افت خودکار فقط وقتی واقعاً کمک کند: اگر پس از یک پله نرخ فریم بالا نرفت (مثلاً سقف ۳۰ فریم حالت کم‌مصرف آیفون)، کیفیت برمی‌گردد و دیگر دست نمی‌خورد
let perfStep = 0, perfPrev = 0, perfUndo = null, perfLock = false;
function perfTick(dt) {
  if (mode !== 'battle' || document.hidden) { fpsN = fpsT = 0; battleT0 = 0; return; }
  if (QPICK || perfLock) return;   // مالک خودش کیفیت را برگزیده: دست نزن
  if (!battleT0) battleT0 = performance.now(); if (performance.now() - battleT0 < 5000) return;   // چند ثانیه‌ی آغاز (ساخت سایه‌زن‌ها) سنجیده نمی‌شود
  fpsN++; fpsT += dt; if (fpsT < 2) return;
  const fps = fpsN / fpsT; fpsN = fpsT = 0;
  if (perfUndo && fps < perfPrev * 1.1) { perfUndo(); perfUndo = null; perfLock = true; return; }
  perfUndo = null;
  if (fps >= 48) { slowN = 0; return; }
  if (++slowN < 2) return; slowN = 0; perfPrev = fps;
  const old = dprCap;
  // فقط وضوح کم می‌شود: خاموش‌کردن سایه وسط نبرد همه‌ی سایه‌زن‌ها را از نو می‌ساخت و خودش ۲ ثانیه مکث می‌داد
  const floor = fps < 28 ? 0.9 : 1.25; if (dprCap <= floor) return;
  dprCap = Math.max(floor, +(dprCap * 0.8).toFixed(2)); resize(); perfUndo = () => { dprCap = old; resize(); };
}
const TILT = (/^(localhost|127\.)/.test(location.hostname) && +new URLSearchParams(location.search).get('tilt')) || 0.95;   // آزمون محلی زاویه‌ی دوربین: ?tilt=
function resize() {
  W = innerWidth; H = innerHeight; dpr = Math.min(dprCap, devicePixelRatio || 1);
  renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); if (typeof GFX !== 'undefined') GFX.resize();
  ov.width = W * dpr; ov.height = H * dpr; ov.style.width = W + 'px'; ov.style.height = H + 'px';
  camera.aspect = W / H;
  // دوربین طوری که کل میدان دیده شود (عمودی و افقی)
  const bar = (document.getElementById('bar') && !document.getElementById('bar').classList.contains('hide')) ? document.getElementById('bar').offsetHeight : 0;
  const vis = (H - bar) / H;
  const needH = 35, needW = 19, tilt = TILT; // تمایل دوربین (رادیان از افق)
  const vfov = camera.fov * Math.PI / 180;
  const dh = needH * Math.sin(tilt) / (2 * Math.tan(vfov * vis / 2)) * 1.0;
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
  const dw = needW / (2 * Math.tan(hfov / 2));
  const d = Math.max(dh, dw) + 2;
  camera.position.set(0, Math.sin(tilt) * d, Math.cos(tilt) * d + 1.5);
  const lz = 1.5 + (bar ? (bar / H) * 6 : 0);
  if (scene.fog) { scene.fog.near = d * 1.12; scene.fog.far = d * 2.7; }   // مه فقط روی دوردست، نه روی نیمه‌ی حریف
  if (ME === 1) { camera.position.z = -camera.position.z; camera.lookAt(0, 0, -lz); } else camera.lookAt(0, 0, lz);
  cullDeco(camera, bar / H);
  camera.updateProjectionMatrix();
}

// ---------- وضعیت نبرد ----------
let frameN = 0;
let ME = 0, PL = 0, PVP = null; // PL: شماره‌ی بازیکن من (در ۲ در برابر ۲ یار من ۲ است)
// نبرد دوستانه: سمت من (۰ پایین، ۱ بالا) و وضعیت هم‌گامی
let B = null, mode = 'demo', acc = 0, alpha = 0, lastT = 0, tNow = 0;
const V = new Map();          // id ⇒ نمای یگان
const towerV = [[], []];
const projV = new Map(), fx = [];
let pendingInputs = [];
const sprites = makeSprites();

function makeSprites() {
  const tex = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 64; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  return {
    glow: tex(g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,230,1)'); r.addColorStop(0.3, 'rgba(255,190,80,.9)'); r.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }),
    smoke: tex(g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }),
    spark: tex(g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(32, 0); g.lineTo(38, 26); g.lineTo(64, 32); g.lineTo(38, 38); g.lineTo(32, 64); g.lineTo(26, 38); g.lineTo(0, 32); g.lineTo(26, 26); g.closePath(); g.fill(); }),
    heal: tex(g => { g.fillStyle = '#9dfc8a'; g.fillRect(24, 8, 16, 48); g.fillRect(8, 24, 48, 16); })
  };
}
function spr(tex, color, size, additive) {
  const m = new THREE.SpriteMaterial({ map: tex, color: color || '#fff', transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  const s = new THREE.Sprite(m); s.scale.setScalar(size); return s;
}
function addFx(o, life, upd) { scene.add(o); fx.push({ o, life, age: 0, upd }); }
function burst(x, y, z, n, color, speed, size, life, tex, additive, grav) {
  for (let i = 0; i < n; i++) {
    const s = spr(tex || sprites.spark, color, size * (0.6 + Math.random() * 0.6), additive); s.position.set(x, y, z);
    const v = new THREE.Vector3((Math.random() - 0.5) * speed, Math.random() * speed * 0.9, (Math.random() - 0.5) * speed);
    addFx(s, life * (0.6 + Math.random() * 0.6), (f, dt, k) => { s.position.addScaledVector(v, dt); v.y -= (grav ?? 9) * dt; s.material.opacity = 1 - k; });
  }
}
function smoke(x, z, n, size, color) {
  for (let i = 0; i < n; i++) {
    const s = spr(sprites.smoke, color || '#8a7a6a', size * (0.5 + Math.random() * 0.6)); s.position.set(x + (Math.random() - 0.5) * size, 0.3, z + (Math.random() - 0.5) * size);
    const vy = 0.6 + Math.random() * 0.8, sc = s.scale.x;
    addFx(s, 1 + Math.random() * 0.8, (f, dt, k) => { s.position.y += vy * dt; s.scale.setScalar(sc * (1 + k * 1.4)); s.material.opacity = 0.6 * (1 - k); });
  }
}
function ringFx(x, z, r, color, life) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.12, z);
  addFx(m, life || 0.5, (f, dt, k) => { m.scale.setScalar(r * (0.3 + k * 0.7)); m.material.opacity = 1 - k; });
}
let shake = 0;
const headY = k => { const l = LOOK[k]; return l ? (l.h || 2.6) + (l.fly || 0) : 2.6; };
const pops = [];   // عددهای آسیب شناور
// ضربه‌های پشت‌سرهم به یک هدف در یک عدد جمع می‌شوند (به‌جای عددهای روی هم)
function pop(x, y, z, txt, col, big, id, amt) {
  if (id != null) { const q = pops.find(p => p.id === id && p.t < 0.55 && p.n === 1); if (q) { q.sum += amt; q.txt = fa(Math.round(q.sum)); q.t = 0.05; if (q.sum >= 300) { q.big = true; q.col = '#ffc24a'; } return; } }
  // ضربه‌ی گروهی: چند یگان کنار هم با یک مقدار = یک عدد با «×۴»، نه چهار عدد روی هم
  if (amt) { const q = pops.find(p => p.t < 0.12 && p.sum === amt && Math.abs(p.x - x) < 2.6 && Math.abs(p.z - z) < 2.6); if (q) { q.n++; q.txt = fa(Math.round(amt)) + ' ×' + fa(q.n); return; } }
  if (pops.length > 24) pops.shift(); pops.push({ x, y, z, txt, col, big, t: 0, id, sum: amt || 0, n: 1, off: 0 });
}
// هر عدد یک بار روی بوم خودش کشیده می‌شود: محوشدن تمیز (بدون قهوه‌ای‌شدن) و سبک‌تر برای گوشی
function popArt(p) {
  const fs = (p.big ? 19 : 15) * (W / 420), key = p.txt + p.col + fs + dpr; if (p.key === key) return p; p.key = key;
  const c = p.cv || (p.cv = document.createElement('canvas')), g = c.getContext('2d'), font = '900 ' + fs + 'px Estedad, Vazirmatn, sans-serif';
  g.font = font; p.w = g.measureText(p.txt).width + 8; p.h = fs * 1.5; c.width = Math.ceil(p.w * dpr); c.height = Math.ceil(p.h * dpr);
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.direction = 'rtl';
  g.lineWidth = 3.4; g.strokeStyle = '#2a1006'; g.strokeText(p.txt, p.w / 2, p.h / 2);
  const gr = g.createLinearGradient(0, p.h * 0.2, 0, p.h * 0.8); gr.addColorStop(0, p.big ? '#fff2b8' : '#ffffff'); gr.addColorStop(1, p.big ? '#ff9e2c' : '#f0dfc4'); g.fillStyle = p.col === '#ffffff' || p.big ? gr : p.col; g.fillText(p.txt, p.w / 2, p.h / 2);
  return p;
}
const beamGeo = new THREE.CylinderGeometry(0.55, 0.9, 7, 20, 1, true); beamGeo.translate(0, 3.5, 0);
function beam(x, z, color) {
  const m = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(x, 0, z); addFx(m, 0.45, (f, dt, k) => { m.scale.set(1 - k * 0.6, 1 - k * 0.3, 1 - k * 0.6); m.material.opacity = 0.55 * (1 - k); });
}
const chunkGeo = new THREE.BoxGeometry(0.32, 0.22, 0.32);
let chunkMats = null;
function debris(x, z, n, y0) {
  if (!chunkMats) chunkMats = ['#d9b88a', '#b99468', '#8f7350', '#efe4c8'].map(c => new THREE.MeshToonMaterial({ color: c }));
  for (let i = 0; i < n; i++) {
    const o = new THREE.Mesh(chunkGeo, chunkMats[i % 4]); o.castShadow = true; o.position.set(x + (Math.random() - 0.5), y0 || 2, z + (Math.random() - 0.5));
    o.scale.set(0.35 + Math.random() * 0.6, 0.3 + Math.random() * 0.5, 0.35 + Math.random() * 0.6);
    const v = new THREE.Vector3((Math.random() - 0.5) * 9, 4 + Math.random() * 6, (Math.random() - 0.5) * 9), w = new THREE.Vector3(Math.random() * 8, Math.random() * 8, 0);
    addFx(o, 1.6, (f, dt, k) => { if (o.position.y > 0.12) { o.position.addScaledVector(v, dt); v.y -= 20 * dt; o.rotation.x += w.x * dt; o.rotation.y += w.y * dt; } else { o.position.y = 0.12; v.multiplyScalar(0.8); } if (k > 0.75) o.scale.multiplyScalar(0.9); });
  }
}
// گرم‌کردن: سایه‌زن همه‌ی یگان‌ها در منو و پشت صحنه ساخته می‌شود تا نخستین ورود هر یگان به نبرد پرش نداشته باشد
const WARM = [];   // نگه‌داشتن ماده‌ها تا سایه‌زن‌های آماده آزاد نشوند
async function warmUp() {
  if (!renderer.compileAsync) return;
  for (const k of KZ.ORDER) {
    const g = new THREE.Group(); try { if (!LOOK[k] || LOOK[k].proc) continue; for (const s of [0, 1]) { const u = makeUnit(k, s); if (u) { if (u.status) u.status.traverse(o => { o.visible = true; }); g.add(u.root); } } await renderer.compileAsync(g, camera, scene);
      g.traverse(o => { if (o.isMesh && !Array.isArray(o.material) && !o.material.transparent) { o.material = cloneMat(o.material); o.material.transparent = true; } }); WARM.push(g); await renderer.compileAsync(g, camera, scene); } catch (e) { }   // دور دوم: حالت محوشدن هنگام مرگ
    await new Promise(r => setTimeout(r, 60));
  }
}
function flash(x, y, z, size, color, life) { const s = spr(sprites.glow, color || '#fff3c0', size, true); s.position.set(x, y, z); addFx(s, life || 0.3, (f, dt, k) => { s.scale.setScalar(size * (0.6 + k * 0.8)); s.material.opacity = 1 - k; }); }

// ---------- همگام‌سازی ----------
function newBattle(seed, opt) {
  for (const v of V.values()) scene.remove(v.root); V.clear();
  for (const p of projV.values()) scene.remove(p); projV.clear();
  for (const s of [0, 1]) for (const t of towerV[s]) { scene.remove(t.g); if (t.rubble) scene.remove(t.rubble); }
  B = new KZ.Battle(seed, opt); curOpt = JSON.parse(JSON.stringify(opt || {})); MVP = {};
  heroCfg = [0, 1].map(s => heroCfgOf(B.hero && B.hero[s], opt['hc' + s]));
  for (const s of [0, 1]) towerV[s] = B.towers[s].map(e => {
    const g = e.key === 'citadel' ? makeCitadel(s) : makeTower(s);
    g.position.set(toX(e.x), 0, toZ(e.y)); scene.add(g);
    // کماندار روی برج؛ روی ارگ، قهرمان شخصی کنار کماندار نشسته است
    const hc = e.key === 'citadel' && heroCfg[s], hero = hc ? makeHero(hc, s) : null;
    const archer = makeUnit('kamandar', s); if (archer) { if (g.userData.archerAt) archer.root.position.copy(g.userData.archerAt); else archer.root.position.set(hero ? 0.8 : 0, g.userData.topY, 0); archer.root.scale.setScalar(0.62); archer.root.rotation.y = s ? 0 : Math.PI; g.add(archer.root); }
    if (hero) { const p = perchOf(g, ME === 1 ? -1 : 1); hero.root.position.copy(p); hero.root.scale.setScalar(0.78); hero.root.rotation.y = s ? 0 : Math.PI; g.add(hero.root); g.userData.perch = p; }
    return { e, g, archer, hero, rubble: null };
  });
  acc = 0;
}
// جای نشستن قهرمان: بلندترین بام تخت در نیمه‌ی رو به دوربین ارگ (با پرتو از بالا)
const rayc = new THREE.Raycaster(), RDOWN = new THREE.Vector3(0, -1, 0);
function perchOf(g, cz) {
  g.updateMatrixWorld(true); let best = null;
  for (const dz of [1.15, 0.95, 0.75]) {
    rayc.set(new THREE.Vector3(g.position.x, 40, g.position.z + dz * cz), RDOWN);
    const hit = rayc.intersectObject(g, true).find(h => h.face && h.face.normal && Math.abs(h.face.normal.clone().transformDirection(h.object.matrixWorld).y) > 0.8);
    if (hit && (!best || hit.point.y > best.y + 0.05)) best = new THREE.Vector3(0, hit.point.y - g.position.y, dz * cz);
  }
  return best || new THREE.Vector3(0, g.userData.topY, 0);
}
// قهرمان شخصی: رنگ‌ها از گزینه‌های نبرد (hc = [رنگ شنل، جنس زره])
let heroCfg = [null, null];
function heroCfgOf(h, hc) {
  if (!h) return null; const E = globalThis.ECO, c = (hc && hc[0]) | 0, a = (hc && hc[1]) | 0;
  return { t: h.k, c: E ? E.HERO_COL[Math.min(E.HERO_COL.length - 1, c)].c : '#2f5fd0', a: E ? E.HERO_ARM[Math.min(E.HERO_ARM.length - 1, a)].c : '#b87333' };
}
function viewFor(e) {
  let v = V.get(e.id);
  if (v) return v;
  if (e.c.kind === 'tower') return null;
  if (e.c.kind === 'building') v = makeBuilding(e); else { const u = e.c.hero ? makeHero(heroCfg[e.side] || { t: e.c.hk, c: '#2f5fd0', a: '#b87333' }, e.side) : makeUnit(e.key, e.side); if (!u) return null; v = u; }
  v.key = e.key; v.root.position.set(toX(e.x), 0, toZ(e.y));
  if (e.c.kind !== 'building') GFX.attachBlob(v.root, Math.max(0.7, (e.r || 0.4) * 2.1));
  scene.add(v.root); V.set(e.id, v);
  return v;
}
function makeBuilding(e) {
  const root = new THREE.Group();
  if (e.key === 'borj') {
    const t = makeTower(e.side); t.scale.setScalar(0.62); root.add(t);
    const a = makeUnit('kamandar', e.side); if (a) { a.root.position.y = t.userData.topY * 0.62; a.root.scale.setScalar(0.55); root.add(a.root); }
    return { root, mixer: a && a.mixer, acts: a ? a.acts : {}, archer: a, building: 1 };
  }
  if (e.key === 'sarbaz' && ASSETS.b_sarbaz) {   // سربازخانه‌ی نقاشی‌گونه (Hunyuan3D-2 از طرح مفهومی)
    const o = bldBuilding('b_sarbaz', e.side);
    if (o) {
      const sz = ASSETS.b_sarbaz.size, sc = 2.5 / Math.max(sz.x, sz.z); o.scale.setScalar(sc); o.position.y = -ASSETS.b_sarbaz.minY * sc; root.add(o);
      const flag = makeFlag(e.side, 1.2); flag.position.set(0.95, sz.y * sc * 0.55, 0.55); root.add(flag); // نمای دروازه‌دار رو به دوربین، برای هر دو سپاه
      return { root, building: 1, flag };
    }
  }
  if (e.key === 'sarbaz' && ASSETS.barracks) {
    const o = ASSETS.barracks.scene.clone(); const sz = ASSETS.barracks.size; const sc = 2.2 / Math.max(sz.x, sz.z); o.scale.setScalar(sc); o.position.y = -ASSETS.barracks.minY * sc;
    o.traverse(c => { if (c.isMesh) { c.castShadow = true; if (c.material && c.material.name === 'Main') { c.material = c.material.clone(); c.material.color.set(TEAM[e.side].main); } } });
    stylize(o, 0.0028); root.add(o); const flag = makeFlag(e.side, 1.3); flag.position.set(0.9, 0.6, 0.6); root.add(flag); root.rotation.y = e.side ? Math.PI : 0;
    return { root, building: 1, flag };
  }
  // منجنیق
  const wood = new THREE.MeshStandardMaterial({ color: '#7a4a25', roughness: 0.9, flatShading: true });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 1.2), wood); base.position.y = 0.35; root.add(base);
  for (const sx of [-0.7, 0.7]) for (const sz of [-0.5, 0.5]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 10), new THREE.MeshStandardMaterial({ color: '#4a3020' })); w.rotation.x = Math.PI / 2; w.rotation.z = Math.PI / 2; w.position.set(sx, 0.22, sz); root.add(w); }
  for (const sx of [-0.45, 0.45]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.12), wood); p.position.set(sx, 0.95, 0); root.add(p); }
  const arm = new THREE.Group(); arm.position.set(0, 1.45, 0); root.add(arm);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.9), wood); beam.position.z = -0.3; arm.add(beam);
  const cup = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), wood); cup.rotation.x = Math.PI; cup.position.z = -1.2; arm.add(cup);
  const flag = makeFlag(e.side, 0.9); flag.position.set(0.7, 0.4, 0.5); root.add(flag);
  root.traverse(c => { if (c.isMesh) c.castShadow = true; });
  stylize(root, 0.003);
  root.rotation.y = e.side ? Math.PI : 0;
  return { root, arm, building: 1, flag };
}
const lerp = (a, b, t) => a + (b - a) * t;
function syncEntities(dt) {
  const alive = new Set();
  for (const e of B.ents) {
    if (e.c.kind === 'tower') continue;
    alive.add(e.id);
    const v = viewFor(e); if (!v) continue;
    const x = toX(lerp(e.px, e.x, alpha)), z = toZ(lerp(e.py, e.y, alpha));
    const moved = Math.hypot(e.x - e.px, e.y - e.py) > 0.004;
    v.root.position.x = x; v.root.position.z = z;
    if (v.building) {
      if (v.arm) { const k = e.swing < 99 ? Math.min(1, e.swing / 6) : 1; v.arm.rotation.x = e.swing < 99 ? (k < 0.3 ? -1.2 + k / 0.3 * 2.0 : 0.8 - (k - 0.3) * 2.8) : -1.2; }
      if (v.flag) waveFlag(v.flag, tNow);
      if (v.archer) { v.archer.mixer.update(dt); if (e.swing === 0 && !v.lastSw) play(v.archer, 'ranged'); else if (e.swing > 12) play(v.archer, 'idle'); v.lastSw = e.swing === 0; }
      // ساخته‌شدن
      v.root.scale.setScalar(e.dep > 0 ? Math.max(0.05, 1 - e.dep / 10) : 1);
      continue;
    }
    // رو به جهت حرکت
    const ang = Math.atan2(e.dirx, e.diry);
    let d = ang - v.root.rotation.y; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    v.root.rotation.y += d * Math.min(1, dt * 10);
    // انیمیشن
    if (e.swing === 0 && v.lastSwing !== B.tick) { v.lastSwing = B.tick; play(v, e.c.proj ? 'ranged' : 'melee', 0.05); v.atkUntil = tNow + 0.6; }
    if (moved) v.mvT = tNow; const going = tNow - (v.mvT ?? -9) < 0.3; // ایستادن‌های یک‌تیکی انیمیشن را عوض نکند
    if (!(e.swing === 0) && tNow > (v.atkUntil || 0)) play(v, e.dep > 0 ? 'idle' : (going ? (e.c.speed < 1 ? 'walk' : 'move') : 'idle'), 0.25);
    if (v.acts.move && v.cur === v.acts.move) v.acts.move.timeScale = Math.max(0.7, (e.c.speed || 1) * 0.85) * (e.chg >= 3 ? 1.6 : 1);
    // قهرمان: پرش از بام ارگ و فرود با لرزه
    if (v.hero) {
      if (v.crown) { v.crown.rotation.y += dt * 1.6; v.crown.position.y = v.look.h + 0.55 + Math.sin(tNow * 2.4) * 0.08; }
      if (e.dep > 0) {
        const tw = towerV[e.side][2], k = Math.max(0, Math.min(1, 1 - (e.dep - alpha) / 16)), top = tw ? tw.g.userData.topY : 3;
        const pp = tw && tw.g.userData.perch;
        if (tw) { v.root.position.x = lerp(tw.g.position.x + (pp ? pp.x : 0), x, k); v.root.position.z = lerp(tw.g.position.z + (pp ? pp.z : 0), z, k); }
        v.root.position.y = (pp ? pp.y : top) * (1 - k) + Math.sin(k * Math.PI) * 2.4; v.landed = 0;
      } else if (!v.landed) {
        v.landed = 1; v.root.position.y = 0; shake = Math.max(shake, 0.6);
        ringFx(x, z, 2.6, '#ffd24a', 0.6); smoke(x, z, 14, 1.4, '#e6d6b0'); burst(x, 0.4, z, 22, '#ffe08a', 6, 0.3, 0.7, sprites.spark, true, 6); flash(x, 1.2, z, 3, '#fff0b0', 0.3);
        if (SND) SND.play('stone');
      }
    }
    // پدیدار شدن
    const sp = e.dep > 0 && !v.hero ? 1 - e.dep / KZ.TPS : 1;
    { const bs = (v.baseScale || (v.baseScale = v.model.scale.x)) * (0.6 + 0.4 * Math.min(1, sp * 1.5)), sq = v.flashT > 0 ? Math.sin(v.flashT / 0.16 * Math.PI) * 0.14 : 0; v.model.scale.set(bs * (1 + sq * 0.55), bs * (1 - sq), bs * (1 + sq * 0.55)); }
    if (v.fly) v.model.position.y = (v.baseY || (v.baseY = v.model.position.y)) + Math.sin(tNow * 2 + e.id) * 0.12;
    // فرود از بالا با جهش و گرد و خاک (به‌جای پدیدار شدن ساده)
    if (!v.hero && !v.building) { if (e.dep > 0 && !v.dropped) { const k = Math.min(1, sp / 0.3); v.root.position.y = 2.4 * (1 - k * k); if (k >= 1) { v.dropped = 1; v.root.position.y = 0; v.flashT = 0.16; smoke(v.root.position.x, v.root.position.z, 5, 0.7, '#efe4cc'); ringFx(v.root.position.x, v.root.position.z, 0.9, TEAM[v.side] ? TEAM[v.side].light : '#fff', 0.3); } } else if (v.root.position.y !== 0) v.root.position.y = 0; }
    v.mixer.update(dt);
    if (v.status) { const su = v.status.userData; su.ice.visible = e.stun > 0; su.slow.visible = e.slow > 0 && !(e.stun > 0); su.rage.visible = e.rage > 0; if (su.rage.visible) su.rage.scale.setScalar(1 + Math.sin(tNow * 10) * 0.08); if (e.stun > 0) v.mixer.timeScale = 0; else v.mixer.timeScale = e.slow > 0 ? 0.6 : (e.rage > 0 ? 1.35 : 1); }
    if (v.props) for (const p of v.props) if (p.userData.kind === 'shield') p.visible = e.sh > 0;
    if (v.rider) { v.rider.mixer.update(dt * (e.stun > 0 ? 0 : 1)); if (e.swing === 0) play(v.rider, 'melee', 0.05); else if (e.swing > 14) play(v.rider, 'idle'); }
    if (e.c.jump) { const yy = lerp(e.py, e.y, alpha), onBridge = Math.min(Math.abs(e.x - KZ.BR[0]), Math.abs(e.x - KZ.BR[1])) < KZ.BRW; v.model.position.y = (v.baseY0 ?? (v.baseY0 = v.model.position.y)) + (!onBridge && yy > 14.3 && yy < 17.7 ? Math.sin((yy - 14.3) / 3.4 * Math.PI) * 1.4 : 0); }
    // درخشش ضربه
    v.flashT = Math.max(0, (v.flashT || 0) - dt);
    if (v.hitK > 0) hitGlow(v, dt);
  }
  // مرده‌ها: انیمیشن مرگ و محو شدن
  for (const [id, v] of V) {
    if (alive.has(id)) continue;
    if (!v.dying) { v.dying = 1; if (v.acts && v.acts.death) play(v, 'death', 0.05); if (!v.building && v.root && TEAM[v.side]) GFX.soul(v.root.position.x, v.root.position.z, TEAM[v.side].light, v.key === 'rostam' || v.key === 'div' || v.key === 'azhdaha' || v.key === 'simorgh' || !!v.hero); if (v.status) v.status.visible = false; }
    v.dying += dt;
    if (v.mixer) v.mixer.update(dt);
    if (v.dying > 1.3 || v.building) { scene.remove(v.root); V.delete(id); if (v.fadeM) for (const m of v.fadeM) m.dispose(); if (v.hitM) for (const m of v.hitM) m.dispose(); }
    else if (v.dying > 0.8) {
      if (!v.fadeM) { v.fadeM = []; v.root.traverse(o => { if (!o.isMesh) return; if (o.userData.outline || (o.material && o.material.side === THREE.BackSide)) { o.visible = false; return; } const arr = Array.isArray(o.material), cl = (arr ? o.material : [o.material]).map(m => { const c = cloneMat(m); c.transparent = true; v.fadeM.push(c); return c; }); o.material = arr ? cl : cl[0]; }); }
      const k = Math.min(1, (v.dying - 0.8) / 0.5); for (const m of v.fadeM) m.opacity = 1 - k; v.root.position.y = -k * 0.25;
    }
  }
  // برج‌ها
  for (const s of [0, 1]) for (const t of towerV[s]) {
    waveFlag(t.g.userData.flag, tNow + s);
    if (t.archer) { t.archer.mixer.update(dt); if (t.e.swing === 0) play(t.archer, 'ranged', 0.05); else if (t.e.swing > 14) play(t.archer, 'idle'); }
    if (t.hero) { const st = B.hero && B.hero[s] ? B.hero[s].st : 0; t.hero.root.visible = st === 0 && t.e.hp > 0; if (t.hero.root.visible) { t.hero.mixer.update(dt); if (t.hero.crown) t.hero.crown.rotation.y += dt * 1.6; if (t.hero.cheer > tNow) play(t.hero, 'win', 0.2); else play(t.hero, 'idle', 0.3); } }
    if (t.e.hp <= 0 && !t.rubble) {
      t.rubble = makeRubble(s, t.e.key === 'citadel'); t.rubble.position.copy(t.g.position); scene.add(t.rubble); scene.remove(t.g);
    }
    if (t.e.key === 'citadel' && t.g.userData.gate) t.g.userData.gate.material = t.e.sleep ? GATE_SHUT : GATE_OPEN;
  }
}
const GATE_SHUT = new THREE.MeshStandardMaterial({ color: '#5a3a20' }), GATE_OPEN = new THREE.MeshStandardMaterial({ color: '#ffb35a', emissive: '#ff8a2a', emissiveIntensity: 0.9 });

// گلوله‌ها
// تیر: چوب روشن، پیکان آهنی و پر رنگ سپاه (پرها ضربدری)
const arrowGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.72, 5); arrowGeo.rotateX(Math.PI / 2);
const arrowMat = new THREE.MeshStandardMaterial({ color: '#c08a52', roughness: 0.7 });
const arrowHeadGeo = new THREE.ConeGeometry(0.065, 0.17, 5); arrowHeadGeo.rotateX(Math.PI / 2); arrowHeadGeo.translate(0, 0, 0.42);
const arrowHeadMat = new THREE.MeshStandardMaterial({ color: '#4a4a52', metalness: 0.7, roughness: 0.35 });
const fletchGeo = (() => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.2, 0); sh.lineTo(0.16, 0.08); sh.lineTo(0.03, 0.08); sh.closePath(); const g = new THREE.ShapeGeometry(sh); g.rotateY(Math.PI / 2); g.translate(0, 0.012, -0.18); const g2 = g.clone(); g2.rotateZ(Math.PI); const g3 = g.clone(); g3.rotateZ(Math.PI / 2); const g4 = g.clone(); g4.rotateZ(-Math.PI / 2); return [g, g2, g3, g4]; })();
const fletchMat = [0, 1].map(s => new THREE.MeshBasicMaterial({ color: TEAM[s].light, side: THREE.DoubleSide }));
function makeArrow(side, k) {
  const o = new THREE.Mesh(arrowGeo, arrowMat); o.userData.arrow = true;
  o.add(new THREE.Mesh(arrowHeadGeo, k === 'bolt' ? new THREE.MeshStandardMaterial({ color: '#bff4ff', emissive: '#7fd8ff', emissiveIntensity: 0.8 }) : arrowHeadMat));
  if (k === 'spear') o.scale.set(1.3, 1.3, 1.5); else for (const g of fletchGeo) o.add(new THREE.Mesh(g, fletchMat[side ? 1 : 0]));
  return o;
}
// گلوله‌ی آتش: هسته‌ی سفید داغ، شعله‌ی نارنجی و هاله‌ی سرخ
function makeFireShot(k) {
  const o = spr(sprites.glow, '#ffb040', k === 'fireb' ? 0.95 : 0.75, true);
  const halo = spr(sprites.glow, '#ff5a1a', 1.9, true); halo.material.opacity = 0.45; o.add(halo);
  const core = spr(sprites.glow, '#fffbe8', 0.45, true); o.add(core); o.userData.fire = true;
  return o;
}
const stoneGeo = new THREE.DodecahedronGeometry(0.18), stoneMat = new THREE.MeshStandardMaterial({ color: '#8f877c', flatShading: true });
function syncProj() {
  const live = new Set();
  for (const p of B.proj) {
    live.add(p.id);
    let o = projV.get(p.id);
    if (!o) {
      if (p.k === 'fire' || p.k === 'fireb') o = makeFireShot(p.k);
      else if (p.k === 'feather') o = spr(sprites.glow, '#ffe08a', 0.5, true);
      else if (p.k === 'ice') { o = spr(sprites.spark, '#d8f6ff', 0.55, true); o.add(spr(sprites.glow, '#7fd8ff', 1.6, true)); }
      else if (p.k === 'stone') { o = new THREE.Mesh(stoneGeo, stoneMat); o.castShadow = true; o.userData.spin = 6 + Math.random() * 4; }
      else { o = makeArrow(p.side, p.k); if (p.k === 'bigarrow') o.scale.set(1.5, 1.5, 1.4); o.add(GFX.trail(p.k === 'bigarrow' ? '#ffd870' : p.k === 'bolt' ? '#9fe8ff' : '#fff1d0')); }
      scene.add(o); projV.set(p.id, o);
    }
    const x = lerp(p.px, p.x, alpha), y = lerp(p.py, p.y, alpha);
    const dx = p.tx - x, dy = p.ty - y, rem = Math.hypot(dx, dy), prog = p.d0 > 0 ? Math.max(0, Math.min(1, 1 - rem / p.d0)) : 1;
    const arc = p.lob ? p.d0 * 0.45 : (p.k === 'arrow' || p.k === 'bolt' || p.k === 'bigarrow' ? p.d0 * 0.1 : 0.3);
    const h = p.z * (1 - prog) + 0.6 * prog + Math.sin(prog * Math.PI) * arc;
    const nx = toX(x), nz = toZ(y);
    if (o.userData.arrow) { const prev = o.position.clone(); o.position.set(nx, h, nz); if (prev.lengthSq() > 0) o.lookAt(nx * 2 - prev.x, h * 2 - prev.y, nz * 2 - prev.z); }
    else o.position.set(nx, h, nz);
    if (o.userData.spin) { o.rotation.x += o.userData.spin * 0.016; o.rotation.z += o.userData.spin * 0.011; }
    if (o.userData.fire) { const fl = 1 + Math.sin(tNow * 31 + p.id) * 0.12; o.children[0].scale.setScalar(1.9 * fl); }
    if (o.userData.fire && Math.random() < 0.35) { const sm = spr(sprites.smoke, '#6a5a50', 0.35); sm.position.copy(o.position); addFx(sm, 0.6, (f, dt, k) => { sm.position.y += dt * 0.7; sm.scale.setScalar(0.35 + k * 0.6); sm.material.opacity = 0.4 * (1 - k); }); }
    if ((p.k === 'fire' || p.k === 'fireb') && Math.random() < 0.6) { const s = spr(sprites.glow, '#ff9a3a', 0.35, true); s.position.copy(o.position); addFx(s, 0.3, (f, dt, k) => { s.material.opacity = 1 - k; s.scale.setScalar(0.35 * (1 - k)); }); }
  }
  for (const [id, o] of projV) if (!live.has(id)) { scene.remove(o); projV.delete(id); }
}
// جادوها
const spellV = new Map();
function syncSpells() {
  const live = new Set();
  for (const s of B.spells) {
    live.add(s.id);
    let o = spellV.get(s.id);
    if (!o) {
      o = new THREE.Group();
      const R0 = s.c.radius || 1; const circ = new THREE.Mesh(new THREE.RingGeometry(R0 - 0.08, R0, 48), new THREE.MeshBasicMaterial({ color: s.k === 'nushdaru' ? '#9dfc8a' : s.k === 'yakh' ? '#9fe8ff' : s.k === 'khashm' ? '#ff5a3a' : TEAM[s.side].light, transparent: true, opacity: 0.7, depthWrite: false }));
      circ.rotation.x = -Math.PI / 2; circ.position.y = 0.1; o.add(circ);
      if (s.k === 'atash') { o.ball = GFX.fireball(); scene.add(o.ball); }
      if (s.k === 'gerdbad') o.add(GFX.tornado(R0)); else if (s.k === 'khashm') o.add(GFX.aura('rage', R0)); else if (s.k === 'nushdaru') o.add(GFX.aura('heal', R0));
      o.position.set(toX(s.x), 0, toZ(s.y)); scene.add(o); spellV.set(s.id, o);
    }
    if (s.k === 'atash') {
      const pr = Math.min(1, (s.t + alpha) / s.T), x = lerp(s.sx, s.x, pr), y = lerp(s.sy, s.y, pr), h = Math.sin(pr * Math.PI) * 6 + (1 - pr) * 3;
      o.ball.position.set(toX(x), h + 0.5, toZ(y));
      GFX.fireTrail(o.ball.position);
    } else if (s.k === 'tir') {
      if (!o.arrow) { o.arrow = new THREE.Group(); const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), new THREE.MeshStandardMaterial({ color: '#f5d77a', emissive: '#e9b949', emissiveIntensity: 0.6 })); sh.rotation.x = Math.PI / 2; o.arrow.add(sh); const hd = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 6), new THREE.MeshStandardMaterial({ color: '#fff7d0', emissive: '#ffd36b', emissiveIntensity: 1 })); hd.rotation.x = s.dir < 0 ? -Math.PI / 2 : Math.PI / 2; hd.position.z = s.dir * 1.3; o.arrow.add(hd); scene.add(o.arrow); o.children[0].visible = false; }
      const yy = s.y + s.dir * s.c.lspeed / KZ.TPS * alpha; o.arrow.position.set(toX(s.x), 0.9, toZ(yy));
      const t = spr(sprites.glow, '#ffe08a', 1.1, true); t.position.copy(o.arrow.position); addFx(t, 0.4, (f, dt, k) => { t.material.opacity = (1 - k) * 0.8; t.scale.setScalar(1.1 * (1 - k * 0.6)); });
    } else if (s.k === 'gerdbad') {
      for (let i = 0; i < 1; i++) { const a = tNow * 6 + i * 2.1 + Math.random(), r = Math.random() * s.c.radius, p = spr(sprites.smoke, '#d8e8f0', 0.5 + Math.random() * 0.5); p.position.set(toX(s.x) + Math.cos(a) * r, 0.3 + Math.random() * 2.5, toZ(s.y) + Math.sin(a) * r); const a0 = a, r0 = r, cx = toX(s.x), cz = toZ(s.y); addFx(p, 0.7, (f, dt, k) => { const aa = a0 + k * 4, rr = r0 * (1 - k); p.position.x = cx + Math.cos(aa) * rr; p.position.z = cz + Math.sin(aa) * rr; p.position.y += dt * 1.5; p.material.opacity = 0.6 * (1 - k); }); }
    } else if (s.k === 'khashm' && Math.random() < 0.5) {
      const a = Math.random() * 6.28, r = Math.random() * s.c.radius, p = spr(sprites.glow, '#ff5a3a', 0.4, true); p.position.set(toX(s.x) + Math.cos(a) * r, 0.2, toZ(s.y) + Math.sin(a) * r); addFx(p, 0.8, (f, dt, k) => { p.position.y += dt * 2; p.material.opacity = 1 - k; });
    } else if (s.k === 'nushdaru' && Math.random() < 0.7) {
      const a = Math.random() * 6.28, r = Math.random() * s.c.radius, p = spr(sprites.heal, '#9dfc8a', 0.25); p.position.set(toX(s.x) + Math.cos(a) * r, 0.3, toZ(s.y) + Math.sin(a) * r);
      addFx(p, 0.9, (f, dt, k) => { p.position.y += dt * 1.6; p.material.opacity = 1 - k; });
    }
  }
  for (const [id, o] of spellV) if (!live.has(id)) { scene.remove(o); if (o.ball) scene.remove(o.ball); if (o.arrow) scene.remove(o.arrow); spellV.delete(id); }
}
function sound(e) {
  if (!SND) return;
  switch (e.e) {
    case 'play': SND.card(e.k, 'dep'); if (KZ.CARDS[e.k].kind !== 'spell') SND.play('deploy'); if (e.k === 'azhdaha' || e.k === 'simorgh' || e.k === 'div') SND.play('roar'); if (e.k === 'rostam') SND.play('trumpet'); if (e.k === 'atash') SND.play('fire'); if (e.k === 'tir') SND.play('bow'); if (e.k === 'gav' || e.k === 'savar') SND.play('charge'); break;
    case 'melee': if (!SND.card(e.k, 'atk')) SND.play(e.k === 'kaveh' || e.k === 'rostam' || e.k === 'div' || e.k === 'gav' || e.k === 'pahlavan' ? 'blunt' : 'sword'); break;
    case 'shoot': if (!SND.card(e.k, 'atk')) SND.play(e.p === 'fire' || e.p === 'fireb' ? 'fire' : (e.p === 'stone' ? 'thunk' : 'bow')); break;
    case 'impact': if (e.k === 'stone') SND.play('stone'); else if (e.k === 'arrow' || e.k === 'bigarrow' || e.k === 'bolt') SND.play('thunk'); break;
    case 'heal': SND.play('heal'); break; case 'die': SND.play('die'); break;
    case 'tower': SND.play('collapse'); break; case 'wake': SND.play('wake'); break; case 'boom': SND.play('boom'); break;
    case 'volley': SND.play('volley'); break; case 'freeze': SND.play('heal'); SND.play('volley'); break; case 'stomp': SND.play('stone'); break; case 'shieldBreak': SND.play('thunk'); break; case 'charge': SND.play('charge'); break;
    case 'ot': SND.play('gong'); SND.intense(1); toast('وقت اضافه! هر کس زودتر برجی بزند برنده است'); break;
  }
}
// پهلوان این نبرد: قهرمانی از سپاه خودم که بیشترین فرّ رویش خرج شده و پرتره‌ی واقعی دارد (فقط نمایشی)
const WIN_ART = new Set(['rostam', 'gordafarid', 'kaveh', 'pahlavan', 'ayyar', 'arash', 'kamandar', 'hakim', 'pari']); let MVP = {};
function mvpKey(side) { let best = '', bv = 0; for (const k in MVP[side] || {}) if (WIN_ART.has(k) && MVP[side][k] > bv) { bv = MVP[side][k]; best = k; } return best; }
function onEvents(ev) {
  for (const e of ev) {
    if (e.e === 'play' && KZ.CARDS[e.k]) { const m = MVP[e.side] || (MVP[e.side] = {}); m[e.k] = (m[e.k] || 0) + KZ.CARDS[e.k].cost; }
    if (mode === 'battle' || mode === 'replay') sound(e);
    switch (e.e) {
      case 'play': if (KZ.CARDS[e.k].kind !== 'spell' && mode !== 'demo') GFX.deploy(toX(e.x), toZ(e.y), TEAM[e.side].light, Math.max(0.8, (KZ.CARDS[e.k].r || 0.5) * 1.6)); if (KZ.CARDS[e.k].kind !== 'spell') { ringFx(toX(e.x), toZ(e.y), 1.8, TEAM[e.side].light, 0.6); beam(toX(e.x), toZ(e.y), TEAM[e.side].light); smoke(toX(e.x), toZ(e.y), 8, 0.9, '#e6d6b0'); burst(toX(e.x), 0.3, toZ(e.y), 10, TEAM[e.side].light, 4, 0.2, 0.5, sprites.spark, true, 6); } break;
      case 'melee': burst(toX(e.x), 0.8, toZ(e.y), e.k === 'rostam' || e.k === 'kaveh' ? 10 : 5, '#fff3c0', 3, 0.22, 0.35, sprites.spark, true, 4); if (e.k === 'rostam') { // ضربه‌ی گرز رستم: موج زمین، گرد و خاک، سنگریزه، نور زرین
        const X = toX(e.x), Z = toZ(e.y); ringFx(X, Z, 2.4, '#ffe2a0', 0.45); setTimeout(() => ringFx(X, Z, 1.4, '#fff6d8', 0.3), 70); smoke(X, Z, 9, 1.1, '#d8c4a0'); debris(X, Z, 6, 0.5); GFX.light(X, 1.2, Z, '#ffd27a', 5, 6, 0.4); flash(X, 0.9, Z, 2.2, '#fff0c0', 0.22); shake = Math.max(shake, 0.35);
      } else if (e.k === 'div' || e.k === 'gav') { const X = toX(e.x), Z = toZ(e.y); ringFx(X, Z, 1.8, e.k === 'div' ? '#d8f4ff' : '#f0e0c0', 0.4); smoke(X, Z, 6, 1, '#d8c8b0'); shake = Math.max(shake, 0.2); }
      else if (e.k === 'kaveh') { const X = toX(e.x), Z = toZ(e.y); burst(X, 0.9, Z, 8, '#ffb050', 4, 0.16, 0.4, sprites.spark, true, 6); GFX.light(X, 1, Z, '#ff9a40', 2.5, 4, 0.25); } break;
      case 'impact':
        if (e.k === 'stone') GFX.light(toX(e.x), 1.2, toZ(e.y), '#ffd09a', 3, 5, 0.35); else if (e.k === 'fire' || e.k === 'fireb') GFX.light(toX(e.x), 1, toZ(e.y), '#ff9a40', 2.4, 4, 0.3);
        if (e.k === 'stone') { smoke(toX(e.x), toZ(e.y), 8, 1.2, '#a08a70'); ringFx(toX(e.x), toZ(e.y), 1.6, '#ffe0b0', 0.4); shake = Math.max(shake, 0.3); }
        else if (e.k === 'fire' || e.k === 'fireb') burst(toX(e.x), 0.6, toZ(e.y), 8, '#ffb03a', 3, 0.4, 0.4, sprites.glow, true, -1);
        else burst(toX(e.x), 0.5, toZ(e.y), 3, '#e8d9b0', 2, 0.15, 0.25, sprites.spark, false, 6);
        break;
      case 'hit': { const v = V.get(e.id); if (v) { v.flashT = 0.16; if (!v.building && !v.dying && tNow - (v.hitAt ?? -9) > 0.35) { v.hitK = 1; v.hitAt = tNow; } } if (mode !== 'demo' && e.a > 0 && (e.bld || e.a >= 150)) pop(toX(e.x) + (Math.random() - 0.5) * 0.8, e.bld ? 2 : headY(v && v.key) + 0.7, toZ(e.y), fa(Math.round(e.a)), e.a >= 300 ? '#ffc24a' : '#ffffff', e.a >= 300, e.id, e.a); if (e.a >= 80) flash(toX(e.x), e.bld ? 2 : 1.1, toZ(e.y), e.a >= 300 ? 1.6 : 0.9, '#fff6d0', 0.18); } break;
      case 'die': if (e.k !== 'tower' && e.k !== 'citadel') { smoke(toX(e.x), toZ(e.y), 7, 0.9, '#e8e0d0'); burst(toX(e.x), 0.8, toZ(e.y), 8, '#d8c8ff', 2, 0.22, 0.8, sprites.spark, true, -2.5); } break;
      case 'tower': { if (mode === 'battle') GFX.flash(0.8); GFX.light(toX(e.x), 2.5, toZ(e.y), '#ffb060', 9, 11, 0.8); const tw = towerV[1 - e.side] && towerV[1 - e.side][2]; if (tw && tw.hero) tw.hero.cheer = tNow + 2.5; if (mode === 'battle' && !e.citadel) botEmote(e.side === 1 ? [2, 3, 6] : [1, 0, 7], 0.6); }
        debris(toX(e.x), toZ(e.y), 22, 2.5); flash(toX(e.x), 2.5, toZ(e.y), 6, '#ffd890', 0.5); ringFx(toX(e.x), toZ(e.y), 4, '#fff0c0', 0.7); shake = 1.2; smoke(toX(e.x), toZ(e.y), 26, 2.5, '#7a6a5a'); burst(toX(e.x), 1.5, toZ(e.y), 30, '#c27a45', 7, 0.35, 1.2, sprites.smoke, false, 9); break;
      case 'freeze': GFX.iceBurst(toX(e.x), toZ(e.y), e.r || 3, KZ.CARDS.yakh.freeze || 3); GFX.light(toX(e.x), 1.5, toZ(e.y), '#9fe8ff', 6, (e.r || 2) * 3 + 3, 0.6); ringFx(toX(e.x), toZ(e.y), e.r, '#bff4ff', 0.6); burst(toX(e.x), 0.6, toZ(e.y), 24, '#cff6ff', 5, 0.35, 0.8, sprites.spark, true, 2); break;
      case 'stomp': GFX.light(toX(e.x), 1, toZ(e.y), '#ffe0b0', 2.5, 5, 0.35); shake = Math.max(shake, 0.5); ringFx(toX(e.x), toZ(e.y), e.r, '#f0e8d8', 0.5); smoke(toX(e.x), toZ(e.y), 10, 1.6, '#d8d0c0'); break;
      case 'shieldBreak': burst(toX(e.x), 1.0, toZ(e.y), 10, '#c08a50', 4, 0.25, 0.6, sprites.spark, false, 9); break;
      case 'spawn': ringFx(toX(e.x), toZ(e.y), 0.9, TEAM[e.side].light, 0.4); break;
      case 'boom': GFX.fireImpact(toX(e.x), toZ(e.y), e.r || 2.5); GFX.light(toX(e.x), 1.6, toZ(e.y), '#ffb050', 10, (e.r || 2) * 3.5 + 4, 0.55); flash(toX(e.x), 1, toZ(e.y), e.r * 2.6, '#ffc060', 0.4); debris(toX(e.x), toZ(e.y), 5, 0.4); shake = Math.max(shake, 0.7); ringFx(toX(e.x), toZ(e.y), e.r, '#ffd27a', 0.5); burst(toX(e.x), 0.5, toZ(e.y), 26, '#ffb03a', 7, 0.7, 0.7, sprites.glow, true, -2); smoke(toX(e.x), toZ(e.y), 12, 2, '#5a4a40'); break;
      case 'heroOut': if (mode === 'battle') { if (e.side === 1) botEmote([7, 3], 0.35, 1400); toast(e.side === ME ? '⚔ قهرمانت از بام ارگ به میدان پرید!' : 'قهرمان حریف به میدان آمد!'); if (SND) SND.play('trumpet'); } break;
      case 'heroDown': if (mode === 'battle') toast(e.side === ME ? 'قهرمانت افتاد؛ ' + fa(KZ.HERO_BACK / KZ.TPS) + ' ثانیه دیگر به بام برمی‌گردد' : 'قهرمان حریف از پا افتاد!'); break;
      case 'heroBack': { const tw = towerV[e.side][2]; if (tw) { const p = tw.g.position, pp = tw.g.userData.perch || { x: 0, y: tw.g.userData.topY, z: 0 }; flash(p.x + pp.x, pp.y + 1, p.z + pp.z, 3, '#ffe08a', 0.5); burst(p.x + pp.x, pp.y + 0.5, p.z + pp.z, 14, '#ffe08a', 3, 0.25, 0.7, sprites.spark, true, -2); } } break;
      case 'heroAb': {
        const hx = toX(e.x), hz = toZ(e.y);
        if (SND) SND.play(e.k === 'kaman' ? 'bow' : e.k === 'gorz' ? 'boom' : 'charge');
        if (e.k === 'yal') { ringFx(hx, hz, e.r, '#ffe2a0', 0.45); ringFx(hx, hz, e.r * 0.6, '#ffffff', 0.3); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; burst(hx + Math.cos(a) * e.r * 0.8, 0.9, hz + Math.sin(a) * e.r * 0.8, 1, '#fff3c0', 2, 0.3, 0.35, sprites.spark, true, 0); } shake = Math.max(shake, 0.4); }
        else if (e.k === 'gorz') { ringFx(hx, hz, e.r, '#f0d8a8', 0.6); ringFx(hx, hz, e.r * 0.5, '#fff', 0.35); debris(hx, hz, 12, 0.3); smoke(hx, hz, 16, 1.8, '#c8b8a0'); flash(hx, 0.8, hz, e.r * 2, '#ffd890', 0.3); shake = Math.max(shake, 1.0); }
        else { flash(hx, 1.6, hz, 2.4, '#ffe08a', 0.5); burst(hx, 1.2, hz, 20, '#ffd24a', 4, 0.3, 0.8, sprites.glow, true, -3); }
        const tw = towerV[e.side][2]; if (tw && tw.hero) tw.hero.cheer = tNow + 1.2;
        break;
      }
      case 'volley': for (let i = 0; i < 16; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * e.r, o = new THREE.Mesh(arrowGeo, arrowMat); o.rotation.x = Math.PI / 2; o.position.set(toX(e.x) + Math.cos(a) * r, 6 + Math.random() * 2, toZ(e.y) + Math.sin(a) * r * 0.9); addFx(o, 0.35, (f, dt) => { o.position.y = Math.max(0.2, o.position.y - dt * 22); }); } break;
    }
  }
}

// ---------- نوار جان (لایه‌ی دوبعدی) ----------
const v3 = new THREE.Vector3();
function pill(x, y, w, h) { const r = Math.min(h / 2, w / 2); octx.beginPath(); octx.moveTo(x + r, y); octx.arcTo(x + w, y, x + w, y + h, r); octx.arcTo(x + w, y + h, x, y + h, r); octx.arcTo(x, y + h, x, y, r); octx.arcTo(x, y, x + w, y, r); octx.closePath(); }
const barLag = new WeakMap(); // جانِ تازه‌ازدست‌رفته چند لحظه روشن می‌ماند
function drawOverlay(dt) {
  octx.setTransform(dpr, 0, 0, dpr, 0, 0); octx.clearRect(0, 0, W, H);
  if (!B) return;
  const bar = (x, y, z, w, h, frac, side, num, ent) => {
    v3.set(x, y, z).project(camera); const sx = (v3.x + 1) / 2 * W, sy = (1 - v3.y) / 2 * H, L = sx - w / 2; frac = Math.max(0, Math.min(1, frac));
    let lag = barLag.get(ent); lag = lag === undefined || lag < frac ? frac : Math.max(frac, lag - dt * (0.25 + (lag - frac) * 2)); barLag.set(ent, lag);
    octx.fillStyle = 'rgba(24,12,6,.88)'; pill(L - 1.5, sy - 1.5, w + 3, h + 3); octx.fill();
    if (lag > frac + 0.004) { octx.fillStyle = '#fff0c8'; pill(L, sy, w * lag, h); octx.fill(); }
    if (frac > 0) { octx.fillStyle = side !== ME ? '#f4513f' : '#27cbb8'; pill(L, sy, w * frac, h); octx.fill(); octx.fillStyle = 'rgba(255,255,255,.38)'; pill(L + 1, sy + h * 0.12, Math.max(0, w * frac - 2), h * 0.32); octx.fill(); }
    if (num) { octx.font = '800 ' + Math.max(10, h * 1.25) + 'px Vazirmatn, sans-serif'; octx.textAlign = 'center'; octx.lineJoin = 'round'; octx.lineWidth = 3; octx.strokeStyle = 'rgba(0,0,0,.75)'; octx.strokeText(num, sx, sy - 3); octx.fillStyle = '#fff'; octx.fillText(num, sx, sy - 3); }
  };
  const unitPx = W / 22;
  for (const s of [0, 1]) for (const t of towerV[s]) {
    if (t.e.hp <= 0) continue;
    const big = t.e.key === 'citadel';
    bar(t.g.position.x, big ? 6.1 : 4.2, t.g.position.z, unitPx * (big ? 3.0 : 2.2), Math.max(6, unitPx * 0.28), t.e.hp / t.e.max, s, fa(Math.ceil(t.e.hp)), t.e);
  }
  for (const e of B.ents) {
    if (e.c.kind === 'tower' || (e.hp >= e.max && e.c.kind !== 'building')) continue;
    const v = V.get(e.id); if (!v) continue;
    const hh = headY(e.key);
    bar(v.root.position.x, hh + 0.35, v.root.position.z, unitPx * Math.max(0.9, e.r * 1.6), Math.max(3, unitPx * 0.13), e.hp / e.max, e.side, null, e);
  }
  // عددهای ضربه: بالای سر، با جاخالی از هم
  const put = [];
  for (let i = 0; i < pops.length; i++) {
    const p = pops[i]; p.t += dt; if (p.t > 0.85) { pops.splice(i--, 1); continue; }
    popArt(p); v3.set(p.x, p.y + (1 - Math.pow(1 - Math.min(1, p.t / 0.85), 2)) * 1.1, p.z).project(camera);
    const sx = (v3.x + 1) / 2 * W, sy = (1 - v3.y) / 2 * H, hh = p.h * 0.72; let want = 0;
    for (const q of put) if (Math.abs(q.x - sx) < (q.w + p.w) / 2 - 4 && Math.abs(q.y - (sy - want)) < hh) want = sy - q.y + hh;
    p.off = p.t <= dt * 1.5 ? want : p.off + (want - p.off) * Math.min(1, dt * 14);
    const y = sy - p.off, sc = p.t < 0.1 ? 0.7 + p.t / 0.1 * 0.5 : Math.max(1, 1.2 - (p.t - 0.1) * 2); put.push({ x: sx, y, w: p.w });
    octx.globalAlpha = p.t > 0.62 ? Math.max(0, 1 - (p.t - 0.62) / 0.23) : 1; octx.drawImage(p.cv, sx - p.w * sc / 2, y - p.h * sc / 2, p.w * sc, p.h * sc); octx.globalAlpha = 1;
  }
}

// ---------- حلقه ----------
let water = null, fountains = [];
// فقط برای آزمون محلی: ?spd=4 زمان را تندتر می‌کند (روی میزبان واقعی همیشه ۱)
const DEVSPD = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? Math.max(1, Math.min(8, +(new URLSearchParams(location.search).get('spd') || 1))) : 1;
function frame(ts) {
  requestAnimationFrame(frame);
  const t = ts / 1000, dt = Math.min(0.1 * DEVSPD, lastT ? t - lastT : 0.016); lastT = t; tNow = t; perfTick(dt);
  if (countdown > 0) { const pc = Math.ceil(countdown); countdown -= dt; const el = document.getElementById('cd'); el.textContent = countdown > 0 && countdown <= 3 ? fa(Math.ceil(countdown)) : ''; if (Math.ceil(countdown) !== pc && pc <= 3 && SND) SND.play(countdown > 0 ? 'tick' : 'naqare'); }
  else if (B && !B.over) {
    acc += dt * (RP ? (RP.paused ? 0 : RP.speed) : 1); let n = 0;
    if (RP && RP.live && !RP.paused) { const lag = RP.live.h - B.tick; RP.speed = lag > 6 * KZ.TPS ? 4 : lag > 2 * KZ.TPS ? 1.6 : 1; }
    while (acc >= 1 / KZ.TPS && n < 8 * DEVSPD) {
      if (RP && RP.live && B.tick > RP.live.h) { acc = Math.min(acc, 1 / KZ.TPS); break; } // تماشا: جلوتر از حرکت‌های رسیده نرو
      if (PVP && B.tick > PVP.oh) { acc = Math.min(acc, 1 / KZ.TPS); pvpWait(dt); break; } // منتظر حرکت‌های حریف
      acc -= 1 / KZ.TPS; n++; let inp = null;
      if (PVP) pvpApply(B.tick); else if (RP) inp = rpInputs(B.tick); else if (pendingInputs.length) inp = pendingInputs.splice(0);
      B.step(inp); onEvents(B.ev); if (allyEl) allyTick(B.ev); if (B.over) break;
    }
    if (PVP && B.tick <= PVP.oh) pvpWait(0);
    alpha = Math.min(1, acc * KZ.TPS);
  } else if (B && B.over && mode === 'demo' && !restartAt) restartAt = t + 3;
  if (restartAt && t > restartAt) { restartAt = 0; startDemo(); }
  if (mode === 'battle' && B && B.over && !B._fin) { B._fin = 1; if (curMatch && curMatch.tut) tutEnd(); else finish(); }
  if (TUT) tutTick(dt);
  if (B) { syncEntities(dt); syncProj(); syncSpells(); if (mode === 'battle' && hud) { hud.update(); heroBtnUpdate(); emoUpdate(); } else { if (emoBtn) emoBtn.classList.add('hide'); if (heroBtn) heroBtn.classList.add('hide'); if (mode === 'replay' && hud) { hud.update(); rpTick(); } } }
  for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.age += dt; const k = f.age / f.life; if (k >= 1) { scene.remove(f.o); fx.splice(i, 1); continue; } f.upd(f, dt, k); }
  if (water && water.userData.tex) { water.userData.tex[0].offset.set(t * 0.012, Math.sin(t * 0.35) * 0.03); water.userData.tex[1].offset.set(-t * 0.017, t * 0.009); }
  if (water) { const p = water.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sin(x * 1.3 + t * 1.6) * 0.03 + Math.cos(y * 2.1 + t * 1.2) * 0.02); } p.needsUpdate = true; water.geometry.computeVertexNormals(); }
  if (Math.random() < 0.5) for (const f of fountains) { const s = spr(sprites.smoke, '#e8f8ff', 0.18); s.position.copy(f); const v = new THREE.Vector3((Math.random() - 0.5) * 0.6, 2.4 + Math.random() * 0.6, (Math.random() - 0.5) * 0.6); addFx(s, 1, (fx, dt2) => { s.position.addScaledVector(v, dt2); v.y -= 5 * dt2; if (s.position.y < 0) s.material.opacity = 0; }); }
  const sh = shake; shake = Math.max(0, shake - dt * 2.5);
  if (camBase) { camera.position.copy(camBase); camera.position.x += (Math.random() - 0.5) * sh * 0.35; camera.position.y += (Math.random() - 0.5) * sh * 0.25; }
  // پشت منوها (سپاه، فروشگاه…) صحنه کم‌تر کشیده می‌شود تا لمس‌ها و پیمایش روان بمانند
  frameN++; const covered = mode === 'demo' && document.querySelector('.page.dim:not(.hide)');
  if (covered && frameN % 6) return;
  GFX.update(dt, towerV);
  GFX.render();
  drawOverlay(dt);
}
let restartAt = 0, countdown = 0, hud = null;
// ---------- پیش‌نمایش سه‌بعدی قهرمان در نیم‌رخ (بوم جدا، فقط تا وقتی پنجره باز است) ----------
function heroPreview(cv) {
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setSize(cv.clientWidth, cv.clientHeight, false);
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.15;
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#fff4dc', '#5a3a22', 2.0));
  const dl = new THREE.DirectionalLight('#ffffff', 2.4); dl.position.set(3, 6, 5); sc.add(dl); const rim = new THREE.DirectionalLight('#9fd8ff', 1.4); rim.position.set(-4, 3, -4); sc.add(rim);
  const cam = new THREE.PerspectiveCamera(28, cv.clientWidth / cv.clientHeight, 0.1, 60); cam.position.set(0, 2.3, 8.4); cam.lookAt(0, 1.55, 0);
  const ped = new THREE.Group(); sc.add(ped);
  const stone = new THREE.MeshStandardMaterial({ color: '#d8b880', roughness: 0.8, flatShading: true }), tq = new THREE.MeshStandardMaterial({ color: '#13a3b0', roughness: 0.5 });
  const p1 = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.5, 0.32, 8), stone); p1.position.y = -0.16; ped.add(p1);
  const p2 = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.08, 8), tq); p2.position.y = -0.02; ped.add(p2);
  let u = null, raf = 0, last = performance.now(), live = true, spin = 0;
  function set(cfg, act) {
    if (u) ped.remove(u.root); u = cfg.unit ? makeUnit(cfg.unit, 0) : makeHero(cfg, 0); if (!u) return;
    u.root.children.forEach(ch => { if (ch.geometry && ch.geometry.type === 'RingGeometry') ch.visible = false; });
    ped.add(u.root); spin = 0.9;
    if (act) { play(u, act, 0.1); setTimeout(() => { if (u) play(u, 'idle', 0.3); }, 1300); }
  }
  function loop(t) {
    if (!live) return; raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000); last = t;
    spin = Math.max(0, spin - dt); ped.rotation.y += dt * (0.45 + spin * 3);
    if (u) { u.mixer.update(dt); if (u.crown) { u.crown.rotation.y += dt * 1.6; u.crown.position.y = u.look.h + 0.55 + Math.sin(t / 420) * 0.08; } }
    const w = cv.clientWidth, h = cv.clientHeight; if (w && (cv.width !== Math.round(w * r.getPixelRatio()))) { r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    r.render(sc, cam);
  }
  raf = requestAnimationFrame(loop);
  return { set, dispose() { live = false; cancelAnimationFrame(raf); r.dispose(); try { r.forceContextLoss(); } catch (e) { } } };
}
// ---------- شکلک‌های نبرد (نمایشی؛ در نبرد دوستانه از راه همان هم‌گامی) ----------
const EMO = [['👍', 'آفرین!'], ['😂', 'ها ها ها!'], ['😢', 'ای وای!'], ['😡', 'خشمگینم!'], ['🤝', 'درود پهلوان!'], ['🤔', 'حساب‌شده بود!'], ['😱', 'نه!!'], ['🔥', 'آتشینم!']];
let emoBtn = null, emoAt = 0;
function emoMake() {
  emoBtn = document.createElement('div'); emoBtn.id = 'emoBox'; emoBtn.className = 'hide';
  emoBtn.innerHTML = '<button class="emoT" aria-label="شکلک">💬</button><div class="emoG">' + EMO.map((e, i) => '<button data-e="' + i + '"><i>' + e[0] + '</i><small>' + e[1] + '</small></button>').join('') + '</div>';
  emoBtn.querySelector('.emoT').addEventListener('pointerdown', ev => { ev.preventDefault(); emoBtn.classList.toggle('open'); if (SND) SND.play('pick'); });
  emoBtn.querySelector('.emoG').addEventListener('pointerdown', ev => {
    const b = ev.target.closest('button'); if (!b) return; ev.preventDefault(); emoBtn.classList.remove('open');
    if (performance.now() - emoAt < 2500) return; emoAt = performance.now();
    const id = +b.dataset.e; showEmote(ME, id);
    if (PVP) { PVP.em = [id, (PVP.em ? PVP.em[1] : 0) + 1]; pvpSync(); } else botReply(id);
  });
  document.body.appendChild(emoBtn);
}
function showEmote(side, id, who) {
  const e = EMO[id] || EMO[0], tw = towerV[side] && towerV[side][2]; if (!tw || !camera) return;
  const p = tw.g.position.clone(); p.y += 6; p.project(camera); const r = cv.getBoundingClientRect();
  const x = r.left + (p.x + 1) / 2 * r.width, y = r.top + (1 - p.y) / 2 * r.height;
  document.querySelectorAll('.emoB.s' + side + (who ? '.who' : ':not(.who)')).forEach(o => o.remove());
  const b = document.createElement('div'); b.className = 'emoB s' + (side === ME ? 'me' : 'foe') + ' s' + side + (who ? ' who' : ''); b.innerHTML = '<i>' + e[0] + '</i><small>' + (who ? who.replace(/[<>&]/g, '') + ': ' : '') + e[1] + '</small>';
  b.style.left = (x + (who ? 90 : 0)) + 'px'; b.style.top = Math.max(60, Math.min(innerHeight - 260, y)) + 'px'; document.body.appendChild(b);
  if (SND) SND.play('pick'); setTimeout(() => b.remove(), 2600);
}
// حریف رایانه‌ای هم گاهی واکنش نشان می‌دهد
function botEmote(ids, chance, delay) { if (PVP || mode !== 'battle' || Math.random() > chance) return; setTimeout(() => { if (mode === 'battle' && B && !B.over) showEmote(1, ids[Math.floor(Math.random() * ids.length)]); }, delay || 900); }
function botReply(id) { botEmote(id === 1 || id === 7 ? [3, 5, 1] : id === 4 ? [4] : [1, 5, 4, 7], 0.55, 1300); }
function emoUpdate() { if (!emoBtn) emoMake(); const on = mode === 'battle' && !(curMatch && curMatch.tut); emoBtn.classList.toggle('hide', !on); if (!on) emoBtn.classList.remove('open'); const bar = $('bar'); if (bar) { const b = (innerHeight - bar.getBoundingClientRect().top + 14) + 'px'; if (emoBtn.style.bottom !== b) emoBtn.style.bottom = b; } }
// ---------- بازپخش نبرد: موتور قطعی است، پس بذر + گزینه‌ها + حرکت‌ها = همان نبرد ----------
let curOpt = null, RP = null;
const RP_KEY = 'kz3_rp';
function replays() { try { return JSON.parse(localStorage.getItem(RP_KEY) || '[]'); } catch (e) { return []; } }
function saveReplay(rec) { try { const L = replays(); L.unshift(rec); localStorage.setItem(RP_KEY, JSON.stringify(L.slice(0, 12))); } catch (e) { } }
function rpInputs(t) {
  const R = RP.rec;
  if (!R.pvp) { const o = []; for (const q of R.inp) if (q[0] === t) o.push(q); return o.length ? o : null; }
  const pm = R.coop ? R.pl : R.me, po = R.coop ? (R.pl === 0 ? 2 : 0) : 1 - R.me;
  const lists = [[pm, R.inp.m], [po, R.inp.t]].sort((a, b) => a[0] - b[0]);
  for (const [pl, L] of lists) for (const q of L) if (q[0] === t) { if (q[1] === '!h') B.heroAbility(pl % 2, pl); else B.playKey(pl, q[1], q[2], q[3]); }
  return null;
}
function startReplay(rec) {
  pvpStop(); if (ME === 1) { TEAM.reverse(); ME = 0; }
  if (rec.me === 1) { TEAM.reverse(); ME = 1; } PL = rec.pl != null ? rec.pl : ME;
  document.querySelectorAll('#profile,#result').forEach(e => { if (e.id === 'profile') e.remove(); else e.classList.add('hide'); });
  mode = 'replay'; curMatch = null; document.body.classList.add('inbattle');
  $('hudTop').classList.remove('hide'); $('bar').classList.add('hide');
  RP = { rec, speed: 1, paused: false, drag: false, endShown: false };
  newBattle(rec.seed, rec.opt);
  $('meName').textContent = rec.names[0]; $('foeName').textContent = rec.names[1];
  hud.reset(); countdown = 0; rpUI(); resize(); camBase = camera.position.clone();
  if (SND) { SND.ensure(); SND.music('battle'); }
}
function rpSeek(tick) {
  newBattle(RP.rec.seed, RP.rec.opt); hud.reset();
  while (B.tick < tick && !B.over) { const inp = rpInputs(B.tick); B.step(inp); }
  acc = 0; RP.endShown = false; const e = $('rpEnd'); if (e) e.remove();
}
function rpUI() {
  let el = $('rpBar'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'rpBar';
  el.innerHTML = '<div class="rpt">📼 بازپخش · <span id="rpWhen"></span></div><div class="rpc"><button id="rpX" title="خروج">✕</button><button id="rpRe" title="از اول">⏮</button><button id="rpPl">⏸</button><div class="rpsp"><button data-s="1" class="on">۱×</button><button data-s="2">۲×</button><button data-s="4">۴×</button></div></div><input type="range" id="rpSk" min="0" max="' + (KZ.MATCH + KZ.OT) + '" value="0"><div class="rptm"><span id="rpNow">۰:۰۰</span><span id="rpAll"></span></div>';
  document.body.appendChild(el);
  const R = RP.rec, d = new Date(R.ts); $('rpWhen').textContent = (R.pvp ? '⚔ دوستانه' : R.ev ? '⚡ رویداد' : '🏆 نبرد') + ' · ' + d.toLocaleDateString('fa-IR') + ' ' + d.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
  $('rpAll').textContent = mmss(R.ticks || R.res.ticks); $('rpSk').max = R.ticks || R.res.ticks;
  if (R.live) { $('rpWhen').innerHTML = '<b style="color:#ff6b5a">● زنده</b> · ' + (R.coop ? '🤝 ' : '⚔ ') + R.names[0].replace(/[<>&]/g, '') + (R.coop ? '' : ' در برابر ' + R.names[1].replace(/[<>&]/g, '')); ['rpRe', 'rpSk', 'rpAll', 'rpNow'].forEach(i => { const e = $(i); if (e) e.style.display = 'none'; }); el.querySelectorAll('.rpsp').forEach(e => e.style.display = 'none'); el.querySelector('#rpPl').style.display = 'none'; }
  $('rpX').onclick = rpExit; $('rpRe').onclick = () => { rpSeek(0); RP.paused = false; $('rpPl').textContent = '⏸'; };
  $('rpPl').onclick = () => { RP.paused = !RP.paused; $('rpPl').textContent = RP.paused ? '▶' : '⏸'; if (!RP.paused && B.over) { rpSeek(0); } };
  el.querySelectorAll('.rpsp button').forEach(b => b.onclick = () => { RP.speed = +b.dataset.s; el.querySelectorAll('.rpsp button').forEach(x => x.classList.toggle('on', x === b)); if (SND) SND.play('ui'); });
  const sk = $('rpSk'); sk.oninput = () => { RP.drag = true; $('rpNow').textContent = mmss(+sk.value); }; sk.onchange = () => { RP.drag = false; rpSeek(+sk.value); };
}
function mmss(t) { const s = Math.floor(t / KZ.TPS); return fa(Math.floor(s / 60)) + ':' + fa(('0' + s % 60).slice(-2)); }
function rpTick() {
  if (!RP) return; const sk = $('rpSk'); if (sk && !RP.drag) { sk.value = B.tick; $('rpNow').textContent = mmss(B.tick); }
  if (B.over && !RP.endShown) {
    RP.endShown = true; const r = B.result(), won = r.w === ME, o = document.createElement('div'); o.id = 'rpEnd';
    const RL = RP.rec.live, lb = RL ? (r.w === -1 ? '🤝 مساوی' : RP.rec.coop ? (r.w === 0 ? '🏆 یاران پیروز شدند' : 'سرداران رایانه‌ای بردند') : '🏆 ' + String(RP.rec.names[r.w]).replace(/[<>&]/g, '') + ' پیروز شد') : (won ? 'پیروزی' : r.w === -1 ? 'مساوی' : 'شکست');
    o.innerHTML = '<div class="rpeb"><b class="' + (RL ? 'w' : won ? 'w' : r.w === -1 ? '' : 'l') + '">' + lb + '</b><span>' + fa(r.c[ME]) + ' — ' + fa(r.c[1 - ME]) + '</span><div><button class="big" id="rpAgain" style="font-size:17px">⏮ دوباره</button><button class="sec" id="rpOut">خروج</button></div></div>';
    document.body.appendChild(o); $('rpAgain').onclick = () => { o.remove(); rpSeek(0); RP.paused = false; $('rpPl').textContent = '⏸'; }; $('rpOut').onclick = rpExit;
  }
}
function rpExit() { if (RP && RP.live) clearInterval(RP.live.timer); RP = null; PL = 0; ['rpBar', 'rpEnd'].forEach(i => { const e = $(i); if (e) e.remove(); }); showMenu(); }
export function replayList() { return replays(); }
// ---------- ۲ در برابر ۲: نوار یار (نام، فرّ، آخرین کارت) ----------
let allyEl = null, allyLastK = '';
function allyPl() { return PL === 0 ? 2 : 0; }
function allyShow(m) {
  allyHide(); if (!B || B.np !== 4) return;
  allyEl = document.createElement('div'); allyEl.id = 'allyBox';
  const nm = m.duo && m.names ? m.names[1 - m.slot] : 'یار رایانه‌ای';
  allyEl.innerHTML = '<div class="aln"><span>🤝</span><b>' + String(nm).replace(/[<>&]/g, '') + '</b></div><div class="alf"><i></i><em></em></div><div class="alc"></div>';
  document.body.appendChild(allyEl); allyLastK = '';
}
function allyHide() { if (allyEl) { allyEl.remove(); allyEl = null; } }
function allyTick(ev) {
  if (!allyEl || !B || B.np !== 4) return; const ap = allyPl(), f = B.farr[ap] / KZ.FU;
  allyEl.querySelector('.alf i').style.width = (f / KZ.FMAX * 100) + '%'; allyEl.querySelector('.alf em').textContent = fa(Math.floor(f));
  if (ev) for (const e of ev) if (e.e === 'play' && e.pl === ap && e.k !== allyLastK) {
    allyLastK = e.k; const c = allyEl.querySelector('.alc'); c.innerHTML = ''; const cv2 = document.createElement('canvas'); cv2.width = 60; cv2.height = 72; try { cv2.getContext('2d').drawImage(portrait(e.k), 0, 0, 60, 72); } catch (er) { } c.appendChild(cv2); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
  }
}
// ---------- دکمه‌ی توانایی قهرمان ----------
let heroBtn = null, heroSig = '';
function heroBtnMake() {
  heroBtn = document.createElement('button'); heroBtn.id = 'heroBtn'; heroBtn.className = 'hide';
  heroBtn.innerHTML = '<span class="hring"></span><span class="hic"></span><b class="hcost"></b><small class="hst"></small>';
  heroBtn.addEventListener('pointerdown', ev => {
    ev.preventDefault(); if (!B || B.over || countdown > 0 || mode !== 'battle') return;
    const h = B.hero && B.hero[ME]; if (!h) return;
    const ab = KZ.HEROES[h.k].ab, pk = PVP ? pvpPending() : null;
    if (h.st === 0) { toast('قهرمانت روی بام ارگ است؛ وقتی ارگ بیدار شود پایین می‌پرد'); return; }
    if (h.st === 2) { toast('قهرمانت ' + fa(Math.ceil(h.t / KZ.TPS)) + ' ثانیه دیگر برمی‌گردد'); return; }
    if (pk && pk.keys.has('!h')) return;
    if (!B.heroReady(ME) || B.farr[PL] - (pk ? pk.cost * KZ.FU : 0) < ab.cost * KZ.FU) { if (SND) SND.play('deny'); heroBtn.classList.remove('shake'); void heroBtn.offsetWidth; heroBtn.classList.add('shake'); return; }
    try { if (navigator.vibrate && localStorage.getItem('kz_vib') !== '0') navigator.vibrate([20, 30, 40]); } catch (e) { }
    heroBtn.classList.remove('fire'); void heroBtn.offsetWidth; heroBtn.classList.add('fire');
    if (PVP) pvpIssue([ME, 9, 0, 0]); else pendingInputs.push([0, 9, 0, 0]);
  });
  document.body.appendChild(heroBtn);
}
function heroBtnUpdate() {
  if (!heroBtn) heroBtnMake();
  const h = B && B.hero && B.hero[ME];
  if (!h || (curMatch && curMatch.tut && !curMatch.les)) { heroBtn.classList.add('hide'); return; }
  const ab = KZ.HEROES[h.k].ab, f = B.farr[PL] / KZ.FU, cd = h.cd / (ab.cd * KZ.TPS), ready = B.heroReady(ME), pend = PVP && pvpPending().keys.has('!h');
  const st = h.st === 0 ? 'perch' : h.st === 2 ? 'down' : pend ? 'pend' : h.cd > 0 ? 'cool' : !ready ? 'cool' : f < ab.cost ? 'poor' : 'ready';
  const sig = h.k + st;
  if (sig !== heroSig) {
    heroSig = sig; heroBtn.className = st;
    heroBtn.querySelector('.hic').textContent = ab.ic; heroBtn.querySelector('.hcost').textContent = fa(ab.cost);
    heroBtn.title = ab.fa + ' — ' + ab.desc;
  }
  heroBtn.style.setProperty('--p', st === 'cool' ? Math.max(0, Math.min(1, cd)) : st === 'down' ? h.t / KZ.HERO_BACK : st === 'poor' ? 1 - f / ab.cost : 0);
  heroBtn.querySelector('.hst').textContent = st === 'perch' ? 'روی بام' : st === 'down' ? fa(Math.ceil(h.t / KZ.TPS)) : st === 'cool' && h.cd > 0 ? fa(Math.ceil(h.cd / KZ.TPS)) : ab.fa;
  const bar = $('bar'); if (bar) { const b = (innerHeight - bar.getBoundingClientRect().top + 10) + 'px'; if (heroBtn.style.bottom !== b) heroBtn.style.bottom = b; }
}
const $ = id => document.getElementById(id);
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 2200); }
function showMenu() {
  try { GFX.setMood(globalThis.ECO.arenaOf((META.profile() || {}).t || 0)); } catch (e) { }
  pvpStop(); if (ME === 1) { TEAM.reverse(); ME = 0; } PL = 0; allyHide();
  mode = 'demo'; document.body.classList.remove('inbattle');
  $('hudTop').classList.add('hide'); $('bar').classList.add('hide'); $('result').classList.add('hide');
  resize(); camBase = camera.position.clone(); if (!B || B.over || B.ai[0] === null) startDemo();
  META.show('battle'); if (SND) SND.music('menu');
}
let curMatch = null;
// m: {seed, opt, deck, token} از سرور، یا {practice, deck, opt} بی‌اتصال
function startBattle(m) {
  if (SND) { SND.ensure(); SND.music('battle'); SND.intense(0); if (SND.preloadCards) SND.preloadCards(Object.keys(KZ.CARDS)); }
  document.body.classList.add('inbattle');
  $('result').classList.add('hide'); $('hudTop').classList.remove('hide'); $('bar').classList.remove('hide');
  const qd = (new URLSearchParams(location.search).get('deck') || '').split(',').filter(Boolean);
  if (KZ.validDeck(qd) && m.practice) m.deck = qd;
  mode = 'battle'; curMatch = m;
  const seed = m.seed != null ? m.seed : (Math.random() * 4294967296) >>> 0;
  newBattle(seed, Object.assign({}, m.opt, { deck0: m.deck }));
  $('foeName').textContent = m.pvp && !m.duo ? m.names[1 - ME] : (m.opt.duo ? '۲ سردار: ' + BOTN[(B.seed >>> 3) % BOTN.length] + ' و ' + BOTN[(B.seed >>> 5) % BOTN.length] : BOTN[(B.seed >>> 3) % BOTN.length] + ' | سطح ' + fa(m.opt.lv1 || 1));
  allyShow(m);
  $('meName').textContent = META.profile().name || 'تو';
  hud.reset(); hud.update(); countdown = showVS(m) ? 3 + VS_T : 3; resize(); camBase = camera.position.clone(); setTimeout(() => { resize(); camBase = camera.position.clone(); }, 50);
}
// ---------- صفحه‌ی «رودررو» پیش از نبرد ----------
const VS_T = 2.6;
function showVS(m) {
  if (m.tut || (/[?&]auto=1/.test(location.search) && !/[?&]vs=1/.test(location.search))) return false;
  const P = META.profile() || {}, seed = B.seed >>> 0, a = globalThis.ECO ? globalThis.ECO.arenaOf(P.t || 0) : 0;
  const foeT = Math.max(0, (P.t || 0) + ((seed >>> 5) % 61) - 30), foeLv = (m.opt && m.opt.tlv1) || 1, meLv = P.king || 1;
  const clans = ['قبیله‌ی شیرسنگی', 'یاران کاوه', 'دلاوران البرز', 'سواران پارس', 'نگهبانان دماوند', 'فرزندان آرش'];
  let el = $('vs'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'vs';
  el.innerHTML = '<div class="vh top"><div class="vin"><div class="vav"><img src="art/ui/av' + (1 + (seed >>> 9) % 4) + '.jpg" alt=""><b>' + fa(foeLv) + '</b></div><div class="vtx"><b>' + (m.pvp && !m.duo ? m.names[1 - ME] : m.opt && m.opt.duo ? BOTN[(seed >>> 3) % BOTN.length] + ' و ' + BOTN[(seed >>> 5) % BOTN.length] : BOTN[(seed >>> 3) % BOTN.length]) + '</b><span>' + (m.pvp && !m.duo ? '⚔ نبرد دوستانه' : m.opt && m.opt.duo ? '🤝 ۲ در برابر ۲' : m.war ? '⚔ جنگ قبیله‌ها' : m.ch ? '🏆 جام پهلوانی' : '🛡️ ' + clans[(seed >>> 7) % clans.length]) + '</span></div><div class="vtr">🏆 ' + fa(foeT) + '</div></div><div class="vdeck">' + '<i class="vback"></i>'.repeat(8) + '</div></div>'
    + '<div class="vh bot"><div class="vdeck me"></div><div class="vin"><div class="vav"><img src="art/ui/av' + (1 + ((P.av || 0) % 4)) + '.jpg" alt=""><b>' + fa(meLv) + '</b></div><div class="vtx"><b>' + (P.name || 'تو') + (m.opt && m.opt.duo ? ' و ' + (m.duo && m.names ? m.names[1 - m.slot] : 'یار رایانه‌ای') : '') + '</b><span>' + (m.practice ? 'نبرد تمرینی' : '🛡️ ' + (P.clanN || 'بی‌قبیله')) + '</span></div><div class="vtr">🏆 ' + fa(P.t || 0) + '</div></div></div>'
    + '<div class="vmid"><div class="vem"><span>⚔</span></div><div class="var">' + (globalThis.ECO ? globalThis.ECO.ARENAS[a].fa : '') + '</div></div>';
  const dk = el.querySelector('.vdeck.me');
  (m.deck || []).forEach((k, i) => { const c = document.createElement('canvas'); c.width = 100; c.height = 120; try { c.getContext('2d').drawImage(portrait(k), 0, 0, 100, 120); } catch (e) { } c.style.animationDelay = (0.55 + i * 0.05) + 's'; dk.appendChild(c); });
  el.querySelectorAll('.vback').forEach((b, i) => b.style.animationDelay = (0.55 + i * 0.05) + 's');
  document.body.appendChild(el);
  if (SND) { setTimeout(() => SND.play('stone'), 380); setTimeout(() => SND.play('wake'), 700); }
  setTimeout(() => el.classList.add('out'), (VS_T - 0.45) * 1000);
  setTimeout(() => { el.remove(); if (mode === 'battle') countdown = Math.min(countdown, 3); }, VS_T * 1000);
  return true;
}
const BOTN = ['سردار بهرام', 'پهلوان کیان', 'گُرد بردیا', 'سپهبد آرتین', 'پهلوان سیاوش', 'سردار مهرداد', 'گُرد پوریا', 'بانو آذرگون', 'بانو مهرآفرین', 'سردار تیرداد'];
// ---------- نبرد دوستانه: هم‌گامی گام‌به‌گام ----------
// هر حرکت برای «تیک کنونی + D» زمان‌بندی می‌شود؛ تا حرکت‌های حریف برای یک تیک نرسیده، آن تیک اجرا نمی‌شود.
const PVP_D = 36; // ۱٫۸ ثانیه (پشت انیمیشن پایین آمدن پهلوان پنهان می‌شود)
function startPvp(j, r) {
  const duo = j.cfg && j.cfg.mode === 'duo';
  if (ME === 1) TEAM.reverse(); ME = duo ? 0 : j.side; if (ME === 1) TEAM.reverse(); PL = duo ? (j.side ? 2 : 0) : ME;
  PVP = { r, pt: j.pt, mine: [], theirs: [], oh: -1, ohAt: performance.now(), busy: 0, end: 0, ring: new Map(), timer: setInterval(pvpSync, 220), waitT: 0 };
  startBattle({ pvp: true, duo, seed: j.cfg.seed, opt: j.cfg.opt, deck: j.cfg.opt.deck0, names: j.cfg.names, slot: j.side });
  $('meName').textContent = j.cfg.names[j.side]; if (duo) $('foeName').textContent = 'دو سردار رایانه‌ای';
  pvpSync();
}
function pvpStop() { if (PVP) { clearInterval(PVP.timer); for (const o of PVP.ring.values()) scene.remove(o); PVP = null; } const w = $('pvpWait'); if (w) w.remove(); }
function pvpIssue(q) {
  const key = q[1] === 9 ? '!h' : B.hand[PL][q[1]]; if (!key) return;
  const t = B.tick + PVP_D, inp = [t, key, q[2], q[3]]; PVP.mine.push(inp);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 28), new THREE.MeshBasicMaterial({ color: '#9ff3e6', transparent: true, opacity: 0.85, depthWrite: false }));
  if (key !== '!h') { ring.rotation.x = -Math.PI / 2; ring.position.set(toX(q[2] / 10), 0.2, toZ(q[3] / 10)); scene.add(ring); PVP.ring.set(inp, ring); }
  pvpSync();
}
function pvpPending() { const keys = new Set(), r = { keys, cost: 0 }; for (const q of PVP.mine) if (q[0] >= B.tick) { keys.add(q[1]); r.cost += q[1] === '!h' ? (B.hero && B.hero[ME] ? KZ.HEROES[B.hero[ME].k].ab.cost : 0) : KZ.CARDS[q[1]].cost; } return r; }
// بازیکنِ هر فهرست حرکت: در ۱ در برابر ۱ همان سو؛ در ۲ در برابر ۲ من PL و دوستم بازیکن دیگرِ پایین
function pvpPl(mine) { if (curMatch && curMatch.duo) return mine ? PL : (PL === 0 ? 2 : 0); return mine ? ME : 1 - ME; }
function pvpApply(t) {
  const lists = [[pvpPl(true), PVP.mine, 1], [pvpPl(false), PVP.theirs, 0]].sort((a, b) => a[0] - b[0]); // ترتیب ثابت: بازیکن کوچک‌تر نخست
  for (const [pl, L, mine] of lists) for (const q of L) if (q[0] === t) {
    if (q[1] === '!h') B.heroAbility(pl % 2, pl); else B.playKey(pl, q[1], q[2], q[3]);
    if (mine) { const o = PVP.ring.get(q); if (o) { scene.remove(o); PVP.ring.delete(q); } }
  }
}
async function pvpSync() {
  if (!PVP || PVP.busy >= 2) return; const P = PVP; P.busy++; // تا دو درخواست هم‌پوشان، تا تأخیر شبکه نصف شود
  try {
    const j = await META.pvpSync(P.pt, P.mine, B ? B.tick + PVP_D - 1 : PVP_D - 1, P.end, P.em || null);
    if (j && PVP === P) {
      if (j.em && j.em[1] > (P.emSeen || 0)) { P.emSeen = j.em[1]; showEmote(curMatch && curMatch.duo ? ME : 1 - ME, j.em[0], curMatch && curMatch.duo ? curMatch.names[1 - curMatch.slot] : null); } if ((j.in || []).length >= P.theirs.length) P.theirs = j.in || []; if (j.h > P.oh) { P.oh = j.h; P.ohAt = performance.now(); } }
  } catch (e) { }
  P.busy--;
}
function pvpWait(dt) {
  let w = $('pvpWait'); const late = PVP && B && B.tick > PVP.oh && performance.now() - PVP.ohAt > 700;
  if (late && !w) { w = document.createElement('div'); w.id = 'pvpWait'; w.textContent = '⏳ در انتظار حریف…'; document.body.appendChild(w); }
  if (!late && w) w.remove();
  if (late && PVP && B && !B.over && performance.now() - PVP.ohAt > 40000) { // حریف ۴۰ ثانیه هیچ پیشرفتی نفرستاد
    toast('ارتباط حریف قطع شد'); const P = PVP; pvpStop(); B.over = true; B._fin = 1; showMenu();
  }
}
// ---------- نمایش گشوده شدن باغ تازه ----------
function arenaShow(a) {
  const E = globalThis.ECO, A = E.ARENAS[a], lo = a > 0 ? E.ARENAS[a - 1].t : -1;
  const fresh = KZ.ORDER.filter(k => { const u = (KZ.UNLOCK && KZ.UNLOCK[k]) || 0; return u > lo && u <= A.t; });
  const el = document.createElement('div'); el.id = 'arenaUp'; el.style.setProperty('--ac', A.color);
  el.innerHTML = '<div class="aurays"></div><div class="aubox"><div class="auk">باغ تازه گشوده شد!</div><div class="aun">' + fa(a + 1) + '</div><div class="aurib"><b>' + A.fa + '</b></div>'
    + '<div class="aut">از 🏆 ' + fa(A.t) + ' جام</div>' + (fresh.length ? '<div class="aunew">پهلوانان تازه</div><div class="aucards"></div>' : '') + '<button class="big aubtn">ادامه</button></div>';
  const cc = el.querySelector('.aucards');
  fresh.forEach((k, i) => { const c = document.createElement('canvas'); c.width = 150; c.height = 180; try { c.getContext('2d').drawImage(portrait(k), 0, 0, 150, 180); } catch (e) { } c.style.animationDelay = (1.1 + i * 0.18) + 's'; cc.appendChild(c); });
  document.body.appendChild(el); confetti(el);
  if (SND) { SND.play('naqare', true); setTimeout(() => SND.play('wake'), 900); }
  el.querySelector('.aubtn').onclick = () => { el.classList.add('bye'); setTimeout(() => el.remove(), 400); };
}


// ---------- تماشای زنده‌ی نبرد دوستانه‌ی قبیله (بازپخشِ رو به جلو با حرکت‌های دو سو) ----------
function startWatch(j, r) {
  const duo = j.cfg && j.cfg.mode === 'duo';
  const rec = { v: 1, ts: Date.now(), seed: j.cfg.seed, opt: j.cfg.opt, me: 0, pl: 0, pvp: true, coop: duo, live: 1, inp: { m: (j.i0 || []).slice(), t: (j.i1 || []).slice() }, res: { ticks: KZ.MATCH }, ticks: KZ.MATCH, names: duo ? [j.names[0] + ' و ' + j.names[1], 'دو سردار رایانه‌ای'] : j.names.slice() };
  startReplay(rec);
  RP.live = { r, h: Math.min(j.h0, j.h1), done: !!(j.e0 && j.e1), at: performance.now(), lastH: -1, timer: setInterval(watchPoll, 1500) };
  if (RP.live.done) RP.live.h = 1e9;
}
async function watchPoll() {
  const L = RP && RP.live; if (!L || L.done || L.busy) return; L.busy = 1;
  try {
    const j = await META.pvpWatch(L.r); if (!RP || RP.live !== L) return;
    const R = RP.rec; if ((j.i0 || []).length >= R.inp.m.length) R.inp.m = j.i0; if ((j.i1 || []).length >= R.inp.t.length) R.inp.t = j.i1;
    const h = Math.min(j.h0, j.h1); if (h > L.h) { L.h = h; L.at = performance.now(); }
    if (j.e0 && j.e1) { L.done = true; L.h = 1e9; }
    if (!L.done && performance.now() - L.at > 40000) { L.done = true; toast('ارتباط بازیکن‌ها قطع شد؛ تماشا پایان یافت'); }
  } catch (e) { if (e.st === 410 || e.st === 403 || e.st === 404) { L.done = true; L.h = 1e9; } }
  finally { L.busy = 0; }
}

// ---------- دکمه‌ی برگشت گوشی (اپ اندروید): پنجره‌ها و صفحه‌ها پیش از رفتن به پس‌زمینه ----------
window.KZ_BACK = () => {
  const mods = [['#pvpOut', '.pno'], ['#pvpAsk', '.pno'], ['#clMod', '.cmx,.cmn,.chok'], ['#chView', '.chx'], ['#settings', '.sx'], ['#profile', '.pfx'], ['#road', '.close'], ['#draft', '.drx'], ['#arenaUp', '.aubtn'], ['#updBar', '.ux']];
  for (const [s, b] of mods) { const els = document.querySelectorAll(s); if (!els.length) continue; const e = els[els.length - 1], x = e.querySelector(b); if (x) x.click(); else e.remove(); return true; }
  if (mode === 'replay' && RP) { rpExit(); return true; }
  const res = $('result'); if (res && !res.classList.contains('hide')) { $('btnHome').click(); return true; }
  if (document.body.classList.contains('inbattle') || mode === 'tutend') return true; // وسط نبرد بیرون نپر
  if (META.currentTab && META.currentTab() !== 'battle') { META.show('battle'); return true; }
  return false;
};
// ---------- درس‌های دوم و سوم (راه پهلوان) ----------
function startLesson(n) {
  const E = globalThis.ECO, P0 = META.profile() || {};
  if (n === 2) startBattle({ practice: true, tut: true, les: 2, deck: KZ.START_DECK.slice(), opt: { lvl: 0, lv0: 2, lv1: 1, tlv0: 2, tlv1: 1, botDeck: 0 } });
  else startBattle({ practice: true, tut: true, les: 3, deck: (KZ.validDeck(P0.deck) ? P0.deck : KZ.START_DECK).slice(), opt: Object.assign({ lvl: 1, lv0: 2, lv1: 1, tlv0: 2, tlv1: 1, botDeck: 0 }, E.heroOpts(E.heroOf(P0), null)) });
  TUT = { les: n, s: 0, t: 0, ai: null, hideAt: 0 };
}
function lesScr(x, y) { const dr = cv.getBoundingClientRect(), v = new THREE.Vector3(toX(x), 0, toZ(y)).project(camera); return [dr.left + (v.x + 1) / 2 * dr.width, dr.top + (1 - v.y) / 2 * dr.height]; }
function lesCard(slot) { const c = document.querySelectorAll('#hand .card')[slot]; if (!c) return null; const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
// کارتی را برای درس در دست بیاور (جابه‌جایی با صف؛ فقط در نبرد تمرینی)
function lesForce(pl, key, slot) {
  const h = B.hand[pl], q = B.queue[pl]; let i = h.indexOf(key); if (i >= 0) return i;
  const qi = q.indexOf(key); if (qi < 0) return -1; const old = h[slot]; h[slot] = key; q[qi] = old; return slot;
}
function lesFoes() { return B.ents.filter(e => e.side === 1 && e.c && e.c.kind === 'unit' && e.hp > 0); }
function lesSay(html, at, hold) { tutBubble(html, at || 'top'); TUT.hideAt = hold === 0 ? 0 : TUT.t + (hold || 7); }
function lesTick(dt) {
  const T = TUT, FU = KZ.FU;
  if (T.hideAt && T.t > T.hideAt) { T.hideAt = 0; const el = $('tut'); if (el) el.querySelector('.tb').classList.remove('in'); }
  if (T.les === 2) {
    if (T.s === 0) { T.ai = B.ai[1]; B.ai[1] = null; T.s = 1; T.t = 0; lesSay('درس دوم: <b>دفاع از برج</b>.<br>هر پهلوان دشمن را می‌شود با کارت درست، کم‌هزینه نگه داشت. چشمت به لاین چپ باشد…', 'low', 0); }
    else if (T.s === 1 && T.t > 4) {
      B.farr[1] = 10 * FU; lesForce(1, 'gordafarid', 0); B.playKey(1, 'gordafarid', 35, 110);
      const i = lesForce(0, 'kaveh', 0); B.farr[0] = Math.max(B.farr[0], 6 * FU); T.s = 2; T.t = 0; T.p0 = B.stat[0].played;
      lesSay('<b>گردآفرید</b> دشمن به سوی برج چپ تو می‌آید! <b>کاوه‌ی آهنگر</b> را بکش و درست <b>جلوی برجت</b> رها کن.', 'top', 0);
      const c = lesCard(i < 0 ? 0 : i); if (c) tutHand(c, lesScr(3.5, 21.5));
    }
    else if (T.s === 2 && B.stat[0].played > T.p0) { tutHand(null); T.s = 3; T.t = 0; lesSay('آفرین! برجت هم از پشت تیر می‌اندازد. <b>پهلوان سنگین</b> را با پهلوان سنگین نگه دار تا برج و کمانداران کارش را بسازند.'); }
    else if (T.s === 2 && T.t > 14) { tutHand(null); T.s = 3; T.t = 0; lesSay('برجت خودش هم می‌جنگد؛ اما بهتر است پهلوانی جلویش بگذاری.'); }
    else if (T.s === 3 && (lesFoes().length === 0 || T.t > 22)) {
      B.farr[1] = 10 * FU; lesForce(1, 'ayyar', 0); B.playKey(1, 'ayyar', 40, 105); lesForce(1, 'kamandar', 1); B.playKey(1, 'kamandar', 30, 95);
      const i = lesForce(0, 'baran', 1); B.farr[0] = Math.max(B.farr[0], 7 * FU); T.slot = i < 0 ? 1 : i; T.s = 4; T.t = 0; T.p0 = B.stat[0].played; T.ht = 0;
      lesSay('یک <b>گروه انبوه</b> می‌آید! طلسم <b>باران تیر</b> را بکش و درست <b>روی سرشان</b> بینداز.', 'top', 0);
    }
    else if (T.s === 4) {
      T.ht -= dt; if (T.ht <= 0) { T.ht = 0.4; const f = lesFoes(); if (f.length) { const cx = f.reduce((a, e) => a + e.x, 0) / f.length, cy = f.reduce((a, e) => a + e.y, 0) / f.length, c = lesCard(B.hand[0].indexOf('baran') >= 0 ? B.hand[0].indexOf('baran') : T.slot); if (c) tutHand(c, lesScr(cx, cy + 1)); } }
      const last = B.played[0][B.played[0].length - 1];
      if (B.stat[0].played > T.p0 && last && KZ.CARDS[last].kind === 'spell') { tutHand(null); T.s = 5; T.t = 0; lesSay('عالی! طلسم روی <b>گروه‌ها</b> کارسازترین است؛ روی یک پهلوان تنها حیف است.'); }
      else if (T.t > 25) { tutHand(null); T.s = 5; T.t = 0; lesSay('طلسم‌ها را برای گروه‌ها نگه دار؛ یک باران تیر چند پهلوان را با هم می‌اندازد.'); }
    }
    else if (T.s === 5 && T.t > 6) { T.s = 6; T.t = 0; B.ai[1] = T.ai; lesSay('حالا <b>پاتک</b> کن! پهلوانانی که از دفاع زنده مانده‌اند را با یک کارت تازه همراهی کن تا به برج دشمن برسند. یک برج بگیر!'); }
    else if (T.s === 6 && (B.crowns[0] >= 1 || T.t > 90)) { T.s = 7; tutEnd(); }
    return;
  }
  // درس سوم: قهرمان و فرّ
  if (T.s === 0) { T.ai = B.ai[1]; B.ai[1] = null; T.s = 1; T.t = 0; lesSay('درس سوم: <b>قهرمان و فرّ</b>.<br>قهرمانت روی بام ارگ نشسته؛ وقتی ارگ بیدار شود (برجی بیفتد یا ارگ ضربه بخورد) پایین می‌پرد و می‌جنگد. در این درس ارگ را زودتر بیدار می‌کنیم تا او را ببینی!', 'low', 0); }
  else if (T.s === 1 && T.t > 6) { T.s = 2; T.t = 0; B.ai[1] = T.ai; const ct = B.towers[0][2]; if (ct.sleep) { ct.sleep = false; B.ev.push({ e: 'wake', side: 0 }); } lesSay('فرّ تا <b>۱۰</b> پر می‌شود. وقتی پر است، فرّ <b>هدر</b> می‌رود؛ پس همیشه چیزی در راه داشته باش.', 'low'); }
  if (T.s < 2) return;
  const full = B.farr[0] >= 10 * FU; T.fullT = full ? (T.fullT || 0) + dt : 0;
  if (!T.fw && T.fullT > 1.5) { T.fw = 1; const s = [0, 1, 2, 3].find(i => B.canPlay(0, i)); lesSay('فرّت <b>پر</b> است و دارد هدر می‌رود! یک کارت بینداز.'); const c = lesCard(s == null ? 0 : s); if (c) { tutHand(c, lesScr(9, 24)); T.hOff = T.t + 4; } }
  const h = B.hero && B.hero[0], ab = h && KZ.HEROES[h.k] ? KZ.HEROES[h.k].ab : null;
  if (!T.hw && ab && B.heroReady(0) && B.farr[0] >= ab.cost * FU) {
    T.hw = 1; T.hwT = T.t; lesSay('قهرمانت <b>آماده</b> است! دکمه‌ی گرد <b>' + ab.ic + '</b> کنار کارت‌ها را بزن تا توان «' + ab.fa + '» را به کار گیرد.');
    const hb = $('heroBtn'); if (hb) { const r = hb.getBoundingClientRect(), p = [r.left + r.width / 2, r.top + r.height / 2]; tutHand([p[0] + 40, p[1] + 60], p); T.hOff = T.t + 6; }
  }
  if (T.hw && !T.hu && h && h.cd > 0) { T.hu = 1; tutHand(null); lesSay('آفرین! هر توان قهرمان پس از کاربرد چند ثانیه آماده‌سازی می‌خواهد و فرّ هم می‌گیرد؛ بهترین زمانش وقتی است که دشمنان دور او جمع شده‌اند.'); }
  if (T.hOff && T.t > T.hOff) { T.hOff = 0; if (!(T.hw && !T.hu)) tutHand(null); }
  if (!T.ct && B.crowns[0] >= 1) { T.ct = 1; lesSay('یک برج گرفتی! حالا راه <b>برج شاه</b> باز است؛ برج شاه همه‌ی درفش‌ها را با هم می‌دهد.'); }
  if (!T.lt && B.crowns[1] >= 1) { T.lt = 1; lesSay('برجت افتاد؛ نگران نباش. برج شاه را نگه دار و در لاین دیگر پاتک کن.'); }
  if (!T.dm && !B.ot && B.timeLeft() <= 60 * KZ.TPS) { T.dm = 1; lesSay('<b>دقیقه‌ی پایانی!</b> فرّ دو برابر تند پر می‌شود؛ حالا وقت یورش است.'); }
}
// ---------- آموزش ورود ----------
let TUT = null;
function tutBubble(html, at) {
  let el = $('tut'); if (!el) { el = document.createElement('div'); el.id = 'tut'; el.innerHTML = '<div class="tb"><div class="tav"></div><div class="tt"></div></div><div class="thand">👆</div><button class="tskip">رد کردن آموزش</button>'; document.body.appendChild(el); el.querySelector('.tskip').onclick = () => tutEnd(true); }
  el.querySelector('.tt').innerHTML = html; el.className = at || ''; el.querySelector('.tb').classList.remove('in'); void el.offsetWidth; el.querySelector('.tb').classList.add('in');
  if (SND) SND.play('pick');
}
function tutHand(from, to) {
  const h = document.querySelector('#tut .thand'); if (!h) return;
  if (!from) { h.style.display = 'none'; return; }
  h.style.display = 'block'; h.style.setProperty('--fx', from[0] + 'px'); h.style.setProperty('--fy', from[1] + 'px'); h.style.setProperty('--tx', to[0] + 'px'); h.style.setProperty('--ty', to[1] + 'px');
}
function startTutorial() {
  const lv = 1;
  startBattle({ practice: true, tut: true, deck: KZ.START_DECK.slice(), opt: { lvl: 0, lv0: lv, lv1: lv, tlv0: 1, tlv1: 1, botDeck: 0 } });
  TUT = { s: 0, t: 0, ai: null };
}
function tutTick(dt) {
  if (!B || mode !== 'battle' || countdown > 0) return;
  const T = TUT; T.t += dt; if (T.les) return lesTick(dt);
  if (T.s === 0) { T.ai = B.ai[1]; B.ai[1] = null; T.s = 1; T.t = 0; tutBubble('به <b>نبرد باستانی</b> خوش آمدی، پهلوان!<br>نوار طلایی پایین «<b>فرّ</b>» توست؛ هر کارت مقداری فرّ می‌خواهد و فرّ کم‌کم پر می‌شود.', 'low'); }
  else if (T.s === 1 && T.t > 4.5) {
    T.s = 2; T.played = B.played ? B.played[0] : 0; tutBubble('یک کارت را <b>بکش</b> و در نیمه‌ی خودت (پایین میدان) <b>رها کن</b>.', 'top');
    const c = document.querySelector('#hand .card').getBoundingClientRect(), dr = cv.getBoundingClientRect();
    const v = new THREE.Vector3(toX(6), 0, toZ(26)).project(camera);
    tutHand([c.left + c.width / 2, c.top + c.height / 2], [dr.left + (v.x + 1) / 2 * dr.width, dr.top + (1 - v.y) / 2 * dr.height]);
  }
  else if (T.s === 2 && B.played[0].length > 0) { T.s = 3; T.t = 0; tutHand(null); tutBubble('آفرین! پهلوانت <b>خودش</b> به سوی نزدیک‌ترین برج دشمن می‌رود و می‌جنگد.', 'top'); }
  else if (T.s === 3 && T.t > 4) { T.s = 4; T.t = 0; B.ai[1] = T.ai; tutBubble('حالا دشمن هم پهلوان می‌فرستد! با کارت‌هایت جلویشان را بگیر. <b>طلسم‌ها</b> (گوی آتش، باران تیر) را روی گروه دشمن بینداز.', 'top'); }
  else if (T.s === 4 && T.t > 6) { T.s = 5; T.t = 0; tutBubble('هدف: <b>برج‌های دشمن</b> را بگیر. هر برج یک درفش؛ برج شاه (وسط) همه‌ی درفش‌ها را می‌دهد!', 'top'); }
  else if (T.s === 5 && T.t > 5) { T.s = 6; const el = $('tut'); if (el) el.querySelector('.tb').classList.remove('in'); }
  else if (T.s === 6 && (B.crowns[0] >= 1 || T.t > 95)) { T.s = 7; tutEnd(); }
}
function tutEnd(skipped) {
  if (!TUT && !skipped) return; const les = TUT && TUT.les || (curMatch && curMatch.les) || 0; TUT = null; const el = $('tut'); if (el) el.remove();
  if (les) return lesEnd(les, skipped);
  if (B) { B.over = true; B._fin = 1; } mode = 'tutend';
  $('hudTop').classList.add('hide'); $('bar').classList.add('hide');
  if (SND) { SND.stopMusic(); if (!skipped) SND.play('naqare', true); }
  const done = document.createElement('div'); done.id = 'tutDone';
  done.innerHTML = '<div class="td"><div class="tdk">' + (skipped ? 'آماده‌ی کارزار!' : 'آفرین، پهلوان!') + '</div><div class="tdt">' + (skipped ? 'هر وقت خواستی از نبرد تمرینی شروع کن.' : 'آموزش تمام شد. حالا یک نام پهلوانی برای خودت برگزین.') + '</div></div>';
  document.body.appendChild(done); if (!skipped) confetti(done);
  setTimeout(() => { done.remove(); nameScreen(); }, skipped ? 900 : 2300);
}
function lesEnd(n, skipped) {
  if (B) { B.over = true; B._fin = 1; } mode = 'tutend';
  $('hudTop').classList.add('hide'); $('bar').classList.add('hide');
  if (SND) { SND.stopMusic(); if (!skipped) SND.play('naqare', true); }
  const won = B && B.winner === 0, done = document.createElement('div'); done.id = 'tutDone';
  done.innerHTML = '<div class="td"><div class="tdk">' + (skipped ? 'درس نیمه‌کاره ماند' : 'درس ' + (n === 2 ? 'دوم' : 'سوم') + ' تمام شد!') + '</div><div class="tdt">' + (skipped ? 'هر وقت خواستی از «راه پهلوان» دوباره ببینش.' : (n === 2 ? 'دفاع درست، پاتک را آسان می‌کند.' : (won ? 'پیروز شدی! ' : '') + 'قهرمان و فرّ را خوب به کار بگیر.') + ' پاداشت در «راه پهلوان» آماده است.') + '</div></div>';
  document.body.appendChild(done); if (!skipped) confetti(done);
  const fin = () => { done.remove(); showMenu(); META.refresh(); if (!skipped) setTimeout(() => META.openGuide(), 400); };
  if (skipped) return setTimeout(fin, 900);
  Promise.all([META.lessonDone(n), new Promise(z => setTimeout(z, 2300))]).then(fin, fin);
}
function nameScreen() {
  const P = META.profile() || {}, el = document.createElement('div'); el.id = 'nameScr';
  el.innerHTML = '<div class="nbox"><div class="nk">نام پهلوانی‌ات چیست؟</div><div class="nt">با این نام در جدول بزرگان دیده می‌شوی و دوستانت تو را برای نبرد پیدا می‌کنند.</div><input id="nmIn" maxlength="16" placeholder="مثلاً: آرش کمانگیر" autocomplete="off"><div class="nerr" id="nmErr"></div><button class="big" id="nmOk">ثبت نام</button></div>';
  document.body.appendChild(el); const inp = el.querySelector('#nmIn'); inp.value = P.name || ''; setTimeout(() => inp.focus(), 300);
  const go = async () => {
    const n = inp.value.trim(), e = el.querySelector('#nmErr'); if (n.length < 2) { e.textContent = 'دست‌کم دو نویسه بنویس'; return; }
    const b = el.querySelector('#nmOk'); b.disabled = true; e.textContent = '';
    try {
      if (META.isOnline()) await META.setName(n); else e.textContent = 'اتصال نیست؛ نام بعداً ثبت می‌شود';
      const gift = await META.tutorialDone();
      el.classList.add('bye'); setTimeout(() => el.remove(), 350);
      toast('خوش آمدی ' + n + '!' + (gift ? ' ' + fa(gift) + ' سکه هدیه گرفتی' : '')); showMenu(); META.refresh();
    } catch (x) { e.textContent = x.message || 'ثبت نشد'; b.disabled = false; }
  };
  el.querySelector('#nmOk').onclick = go; inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') go(); });
}
function crownsHTML(n) { let s = ''; for (let i = 0; i < 3; i++) s += '<i class="' + (i < n ? 'on' : '') + '" style="animation-delay:' + (0.3 + i * 0.25) + 's"></i>'; return s; }
// تجربه‌ی نبرد و جشن بالا رفتن سطح (جان برج‌ها با سطح زیاد می‌شود)
function kingXP(kx) {
  const g = $('rGain'); if (g) { const s = document.createElement('span'); s.className = 'rxp'; s.textContent = '⭐ +' + fa(kx.xp) + ' تجربه'; g.appendChild(s); }
  if (!kx.up) return;
  const hp = k => Math.round(1500 * Math.pow(1.1, Math.max(0, k - 1))), cp = k => Math.round(2600 * Math.pow(1.1, Math.max(0, k - 1)));
  const el = document.createElement('div'); el.id = 'kingUp';
  el.innerHTML = '<div class="kubox"><div class="kurays"></div><div class="kulv">' + fa(kx.king) + '</div><div class="kut">سطح تازه!</div><div class="kus">برج‌هایت نیرومندتر شدند</div><div class="kurow"><span>🏰 برج کناری</span><b>' + fa(hp(kx.from)) + ' ← ' + fa(hp(kx.king)) + '</b></div><div class="kurow"><span>👑 ارگ</span><b>' + fa(cp(kx.from)) + ' ← ' + fa(cp(kx.king)) + '</b></div><button class="big" id="kuOk">عالی!</button></div>';
  document.body.appendChild(el); if (SND) SND.play('naqare', true); confetti(el);
  el.querySelector('#kuOk').onclick = () => el.remove();
}
function confetti(host) {
  const cols = ['#ffd36b', '#14a6a0', '#ff5a4a', '#ffffff', '#9dfc8a', '#c98cff'];
  for (let k = 0; k < 70; k++) { const p = document.createElement('i'); p.className = 'conf'; p.style.cssText = 'left:' + (Math.random() * 100) + '%;background:' + cols[k % 6] + ';animation-delay:' + (Math.random() * 1.2) + 's;animation-duration:' + (2.2 + Math.random() * 1.6) + 's;--sw:' + ((Math.random() - 0.5) * 160) + 'px'; host.appendChild(p); setTimeout(() => p.remove(), 5200); }
}
function finish() {
  const r = B.result(), won = r.w === ME; if (SND) { SND.intense(0); setTimeout(() => { SND.stopMusic(); SND.play('naqare', won); }, 500); }
  for (const v of V.values()) if (v.side === r.w && v.acts && v.acts.win) play(v, 'win');
  const log = B.log.slice(), m = curMatch;
  if (m && !m.tut) { const P0 = META.profile() || {}; saveReplay({ v: 1, ts: Date.now(), seed: B.seed, opt: curOpt, me: ME, pl: PL, duo: !!(curOpt && curOpt.duo), coop: !!(m.duo && PVP), pvp: !!PVP, ev: m.ev || null, inp: PVP ? { m: PVP.mine.map(q => q.slice()), t: PVP.theirs.map(q => q.slice()) } : log, res: r, ticks: r.ticks, names: [m.pvp ? m.names[m.duo ? m.slot : ME] : (P0.name || 'تو'), m.pvp && !m.duo ? m.names[1 - ME] : $('foeName').textContent.split(' | ')[0]] }); }
  if (PVP) { PVP.end = 1; pvpSync(); META.pvpResult(PVP.r, r); setTimeout(pvpStop, 2500); }
  const verify = META.battleEnded(r, log, m, p => { $('rGain').innerHTML = '<span>⏳ در حال ثبت نتیجه… ' + fa(p) + '٪</span>'; });
  setTimeout(() => {
    $('hudTop').classList.add('hide'); $('bar').classList.add('hide');
    $('rTitle').textContent = won ? 'پیروزی!' : r.w === 1 - ME ? 'شکست' : 'مساوی'; $('rTitle').className = 'rt' + (won ? '' : ' lose');
    $('rcMe').innerHTML = crownsHTML(r.c[ME]); $('rcFoe').innerHTML = crownsHTML(r.c[1 - ME]);
    $('btnAgain').textContent = '⚔ نبرد دوباره'; $('rTrophy').innerHTML = ''; $('rGain').innerHTML = m.pvp ? '<span style="color:#9ff3e6">' + (m.duo ? '🤝 ۲ در برابر ۲ همراه ' + m.names[1 - m.slot] : '⚔ نبرد دوستانه با ' + m.names[1 - ME]) + ' — بدون جام و جایزه</span>' : m.token ? '<span>⏳ در حال ثبت نتیجه…</span>' : '<span style="color:#ffb4a4">نبرد تمرینی بود؛ جام و جایزه ندارد</span>';
    { const mk = won ? mvpKey(ME) : ''; $('rHeroN').textContent = mk && KZ.CARDS[mk] ? '⭐ پهلوان این نبرد: ' + KZ.CARDS[mk].fa : '';
      const hi = $('rHero'), src = won ? 'art/ui/win_' + (mk || 'rostam') + '.webp' : r.w === 1 - ME ? 'art/ui/win_div.webp' : ''; hi.style.animation = 'none'; hi.offsetWidth; hi.style.animation = ''; if (src) hi.src = src; else hi.removeAttribute('src'); }
    $('result').classList.remove('hide'); $('result').classList.toggle('win', won); if (won) confetti($('result'));
    verify.then(rw => {
      if (rw.practice) return;
      if (rw.kx) setTimeout(() => kingXP(rw.kx), 900);
      if (rw.error) { $('rGain').innerHTML = '<span style="color:#ffb4a4">نتیجه ثبت نشد: ' + rw.error + '</span>'; return; }
      if (rw.ch) { $('rTrophy').innerHTML = ''; const E2 = globalThis.ECO; let pips = '<span class="rch">'; for (let i = 0; i < E2.CH_WIN; i++) pips += '<i class="' + (i < rw.chW ? 'on' : '') + '"></i>'; pips += '</span><span class="rch l">'; for (let i = 0; i < E2.CH_LOSS; i++) pips += '<b>' + (i < rw.chL ? '✖' : '❤') + '</b>'; pips += '</span>';
        let g = '<span>🏆 جام پهلوانی: ' + fa(rw.chW) + ' برد · ' + fa(rw.chL) + ' باخت</span>' + pips; if (rw.sp) g += '<span>🏵️ +' + fa(rw.sp) + ' نشان فصل</span>'; if (rw.clan) g += '<span>🛡️ صندوقچه‌ی قبیله: ' + fa(rw.clan.wc) + ' درفش</span>';
        $('rGain').innerHTML = g; $('btnAgain').textContent = rw.chEnd ? '🏆 جام پهلوانی' : '⚔ نبرد بعدی جام'; META.refresh(); if (rw.chEnd) setTimeout(() => META.chEndShow(rw.chEnd), 1300); return; }
      if (rw.war) { $('rTrophy').innerHTML = ''; let g = '<span>⚔ جنگ قبیله: +' + fa(rw.pts) + ' امتیاز</span><span>یورش‌های مانده‌ی امروز: ' + fa(rw.left) + '</span>'; if (rw.cwar) g += '<span>🛡️ قبیله: ' + fa(rw.cwar.pts) + ' امتیاز · رتبه‌ی ' + fa(rw.cwar.rank) + '</span>'; if (rw.gold) g += '<span><span class="coin"></span>+' + fa(rw.gold) + '</span>'; if (rw.sp) g += '<span>🏵️ +' + fa(rw.sp) + ' نشان فصل</span>'; $('rGain').innerHTML = g; $('btnAgain').textContent = rw.left ? '⚔ یورش بعدی' : '⚔ جنگ قبیله‌ها'; META.refresh(); return; }
      if (rw.draft) { $('rTrophy').innerHTML = ''; let g = '<span>🃏 گزینشی: ' + fa(rw.draftWins) + ' از ' + fa(globalThis.ECO.DRAFT_WINS) + ' برد پاداش‌دار امروز</span>' + (rw.streak ? '<span>🔥 رشته‌ی برد: ' + fa(rw.streak) + '</span>' : ''); if (rw.gold) g += '<span><span class="coin"></span>+' + fa(rw.gold) + '</span>'; if (rw.gems) g += '<span>💎 +' + fa(rw.gems) + '</span>'; if (rw.sp) g += '<span>🏵️ +' + fa(rw.sp) + ' نشان فصل</span>'; if (rw.clan) g += '<span>🛡️ صندوقچه‌ی قبیله: ' + fa(rw.clan.wc) + ' درفش</span>'; $('rGain').innerHTML = g; META.refresh(); return; }
      if (rw.duo) { $('rTrophy').innerHTML = ''; let g = '<span>🤝 ۲ در برابر ۲: ' + fa(rw.duoWins) + ' از ' + fa(globalThis.ECO.DUO_WINS) + ' برد پاداش‌دار امروز</span>'; if (rw.gold) g += '<span><span class="coin"></span>+' + fa(rw.gold) + '</span>'; if (rw.sp) g += '<span>🏵️ +' + fa(rw.sp) + ' نشان فصل</span>'; $('rGain').innerHTML = g; META.refresh(); return; }
      if (rw.event) { $('rTrophy').innerHTML = ''; let g = '<span>⚡ رویداد: ' + fa(rw.evWins) + ' از ' + fa(globalThis.ECO.EV_WINS) + ' برد امروز</span>'; if (rw.gold) g += '<span><span class="coin"></span>+' + fa(rw.gold) + '</span>'; if (rw.gems) g += '<span>💎 +' + fa(rw.gems) + '</span>'; if (rw.sp) g += '<span>🏵️ +' + fa(rw.sp) + ' نشان فصل</span>'; $('rGain').innerHTML = g; META.refresh(); return; }
      const d = rw.dt, p = META.profile(), C = globalThis.ECO.CHESTS;
      $('rTrophy').className = 'rtro ' + (d > 0 ? 'up' : d < 0 ? 'down' : ''); $('rTrophy').innerHTML = '<span class="cup"></span>' + (d > 0 ? '+' : d < 0 ? '−' : '') + fa(Math.abs(d));
      let g = '';
      if (rw.gold) g += '<span><span class="coin"></span>+' + fa(rw.gold) + '</span>';
      if (won) g += rw.slot >= 0 && p.slots[rw.slot] ? '<span>🎁 ' + C[p.slots[rw.slot].type].fa + '</span>' : '<span style="color:#ffb4a4">جای صندوقچه پر است!</span>';
      g += '<span>درفش امروز: ' + fa(rw.crowns) + '/۱۰</span>'; if (rw.sp) g += '<span>🏵️ +' + fa(rw.sp) + ' نشان فصل</span>'; if (rw.clan) g += '<span>🛡️ صندوقچه‌ی قبیله: ' + fa(rw.clan.wc) + ' درفش</span>';
      $('rGain').innerHTML = g;
      if (rw.arenaUp) setTimeout(() => arenaShow(globalThis.ECO.arenaOf(p.t)), 1400);
      META.refresh();
    });
  }, 2600);
}
let camBase = null;
// فقط برای عکس‌های فروشگاه روی میزبان محلی: نبرد تمرینی که هوش برای هر دو سو بازی می‌کند
if (/^(localhost|127.0.0.1)$/.test(location.hostname)) window.__KZ = { gfx: GFX, B: () => B, battle: () => { const P0 = META.profile() || {}; startBattle({ practice: true, deck: (P0.deck || KZ.START_DECK).slice(), opt: Object.assign({ lvl: 4, ai0: 4, lv0: 7, lv1: 7, tlv0: 7, tlv1: 7, botDeck: 3 }, globalThis.ECO.heroOpts(globalThis.ECO.heroOf(P0), globalThis.ECO.botHero(7, 7))) }); }, meta: META };
function startDemo() {
  mode = 'demo';
  const dd = KZ.BOT, r1 = Math.floor(Math.random() * dd.length), r2 = (r1 + 1 + Math.floor(Math.random() * (dd.length - 1))) % dd.length;
  newBattle((Math.random() * 4294967296) >>> 0, { lvl: 5, ai0: 5, deck0: dd[r1], deck1: dd[r2] });
  const skip = +(new URLSearchParams(location.search).get('skip') || 0);
  for (let i = 0; i < skip * KZ.TPS; i++) { B.step(null); }
}

export async function boot() {
  const need = ['anim_human', 'gordafarid', 'yeti', 'dragon', 'goblin', 'armabee', 'viking', 'bull', 'horse', 'knight', 'barracks', 'b_tower', 'b_citadel', 'b_sarbaz', 't_chenar', 't_pome', 't_rocks', 't_pillar', 't_tent', 'kk_trees_B_large', 'kk_trees_A_medium', 'kk_tree_single_A', 'kk_rock_single_A', 'kk_rock_single_C', 'kk_hills_B_trees', 'kk_mountain_A_grass_trees', 'kk_tent', 'kk_barrel', 'kk_tower_A_blue', 'kk_tower_A_red', 'kk_castle_blue', 'kk_castle_red'];
  for (const k in LOOK) if (LOOK[k].real && !need.includes(LOOK[k].model)) need.push(LOOK[k].model);   // قهرمان‌های واقعی (_hy)
  const lb = document.getElementById('loadbar');
  await Promise.all([loadArt(), loadSpellArt()]);
  await loadAssets(need, p => { if (lb) lb.style.width = (p * 100) + '%'; });
  const w = buildArena(scene, ASSETS); water = w.water; fountains = w.fountains; GFX.water(water, { br: KZ.BR.map(toX), brw: KZ.BRW + 0.15 });
  resize(); camBase = camera.position.clone(); GFX.setTier(gfxTier()); try { GFX.setMood(globalThis.ECO.arenaOf((META.profile() || {}).t || 0)); } catch (e) { GFX.setMood(0); }
  addEventListener('resize', () => { resize(); camBase = camera.position.clone(); });
  $('hudTop').insertAdjacentHTML('beforeend', '<button id="setBtn2" aria-label="تنظیمات">⚙️</button>'); $('setBtn2').onclick = () => META.openSettings();
  hud = createHUD({ scene, camera, dom: cv, getBattle: () => B, onPlay: q => (PVP ? pvpIssue(q) : pendingInputs.push(q)), side: () => ME, pl: () => PL, pending: () => PVP ? pvpPending() : null, locked: () => countdown > 0, sfx: n => SND && SND.play(n), toast });
  setProcBuilder(k => makeBuilding({ key: k, side: 0 }).root);
  for (const k of KZ.ORDER) portrait(k);
  META.init({ replays, startReplay, startWatch, heroPreview, startBattle, startPvp, startLesson, portrait, sfx: n => SND && SND.play(n), toast, setQuality: v => { const ns = !!(v && v < 1); try { if (v) { localStorage.setItem('kz_dpr', v); localStorage.setItem('kz_qpick', '1'); } else { localStorage.removeItem('kz_dpr'); localStorage.removeItem('kz_qpick'); } QPICK = !!v; localStorage.setItem('kz_noshadow', ns ? '1' : '0'); } catch (e) { } dprCap = v === 2 ? 3 : v || AUTO_DPR; perfLock = false; perfUndo = null; if (ns !== (lowQ === 2)) setShadows(!ns); lowQ = ns ? 2 : v === 1 ? 1 : 0; slowN = 0; const gt = !v ? null : v >= 1.5 ? (WEAK && v < 2 ? 1 : 2) : v >= 1 ? 1 : 0; try { if (gt === null) localStorage.removeItem('kz_gfx'); else localStorage.setItem('kz_gfx', gt); } catch (e) { } GFX.setTier(gfxTier()); resize(); } });
  $('btnAgain').onclick = () => curMatch && curMatch.war ? META.warAgain() : curMatch && curMatch.ch ? META.chAgain() : curMatch && curMatch.draft ? META.startDraft() : curMatch && curMatch.duo && !curMatch.pvp ? META.startMatch(false, true) : META.startMatch(curMatch && curMatch.ev ? true : undefined); $('btnHome').onclick = showMenu; $('btnReplay').onclick = () => { const L = replays(); if (L[0]) startReplay(L[0]); };
  startDemo(); showMenu(); setTimeout(warmUp, 600);
  if (!/[?&](auto|notut)=1/.test(location.search)) META.tutorialNeed().then(k => { if (k === 'full') startTutorial(); else if (k === 'name') nameScreen(); else if (k === 'done') META.tutorialDone(); });
  if (/[?&]auto=1/.test(location.search)) setTimeout(() => META.startMatch(), 800);
  if (SND) addEventListener('pointerdown', function u() { SND.ensure(); if (mode === 'demo') SND.music('menu'); removeEventListener('pointerdown', u); });
  document.getElementById('loading').classList.add('done');
  try { if (window.KZApp && KZApp.ready) KZApp.ready(); } catch (e) { } // اسپلش بومی کنار برود
  requestAnimationFrame(frame);
  window.__kz = { META, ECO: globalThis.ECO, get B() { return B; }, V, scene, camera, renderer, ready: true, play: q => pendingInputs.push(q), get mode() { return mode; }, get countdown() { return countdown; }, arenaShow, get hud() { return hud; }, get me() { return ME; }, get pvp() { return PVP; }, heroPreview };
}
