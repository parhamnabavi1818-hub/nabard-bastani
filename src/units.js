// کارزار سه‌بعدی — یگان‌ها: مدل، رنگ سپاه، سلاح در دست، و ماشین حالت انیمیشن
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TEAM, plainGeo } from './world.js';
import { toon, toonify, addOutline, addTeamRim } from './style3d.js';
import { makeProp2 } from './props2.js';

const SKIN = '#d9a07a', SKIN2 = '#b97d58';
// h: قد (خانه) | fly: ارتفاع پرواز | mats: رنگ‌آمیزی بر پایه‌ی نام ماده | props: سلاح‌ها
export const LOOK = {
  ayyar: { model: 'ayyar', h: 1.79, hq: 1, rig: 'human', mats: { Skin: SKIN, Main: '#5a4433', Details: 'team', Grey: '#3a2e26', Face: null }, props: { R: 'dagger' } },
  kamandar: { model: 'kamandar', h: 1.95, hq: 1, rig: 'human', mats: { Skin: SKIN, Main: 'team', Black: '#3b2a20', DarkGreen: '#e8dcc0', Helmet: '#e8dcc0', Face: null }, props: { L: 'bow' } },
  kaveh: { model: 'kaveh', h: 2.2, hq: 1, banner: 'derafsh', rig: 'human', mats: { Skin: SKIN2, Shirt: 'team', Vest: '#7a4a25', Pants: '#3b2c22', Hat: 'teamDark', Face: null }, props: { R: 'hammer' } },
  arash: { model: 'arash', h: 2.2, hq: 1, rig: 'human', mats: { Skin: SKIN, Clothes: 'team', Belt: '#5a3a1c', Gold: '#e9b949', Hat: '#efe2c4', Face: null }, props: { L: 'bigbow' } },
  gordafarid: { model: 'gordafarid', h: 2.27, hq: 1, cape: 'team', capeW: 0.28, capeL: 0.44, rig: 'human', mats: { Skin: SKIN, Armor: '#d9dee4', Armor_Dark: '#5b636c', Detail: '#e9b949', Red: 'team', Hair: '#2a170d' }, props: { R: 'sword', L: 'shield' } },
  rostam: { model: 'rostam', h: 2.84, hq: 1, cape: 'team', capeW: 0.34, capeL: 0.5, rig: 'human', mats: { Skin: SKIN2, Armor: '#d98a2b', Armor_Dark: '#5a3418', Detail: '#2a1608', Red: 'team' }, props: { R: 'gorz' }, propK: 0.5 },
  div: { model: 'yeti', h: 3.81, rig: 'monster', tint: null, props: {} },
  divcheh: { model: 'goblin', h: 1.4, rig: 'human', mats: { Skin: '#6f8f4a', Face: null }, props: { R: 'spear' } },
  zanbur: { model: 'armabee', h: 1.01, rig: 'fly', fly: 1.5, props: {} },
  pahlavan: { model: 'viking', h: 1.96, hq: 1, rig: 'human', mats: { Skin: SKIN2, Light: '#efe2c4', Main: 'team', Pants: '#2a1d16', Hair: '#1a0f08', Face: null }, props: { R: 'mil', L: 'shield' } },
  gav: { model: 'bull', h: 2.13, rig: 'animal', props: {}, ring: 1.4 },
  savar: { model: 'horse', h: 2.24, rig: 'animal', rider: 'knight', props: {}, ring: 1.4 },
  pari: { model: 'witch', h: 1.79, hq: 1, rig: 'human', mats: { Skin: SKIN, Face: null }, tintAll: '#9fd8f0', props: { R: 'staff' } },
  hakim: { model: 'wizard', h: 1.9, hq: 1, rig: 'human', mats: { Skin: SKIN, Clothes: 'team', Hat: 'teamDark', Belt: '#5a3a1c', Gold: '#e9b949', Hair: '#e8e8e8', Face: null }, props: { R: 'staff' } },
  knight: { model: 'knight', h: 1.68, rig: 'human', mats: { Skin: SKIN }, props: { R: 'sword' } },
  simorgh: { build: 'simorgh', h: 2.43, fly: 1.7, ring: 1.4 },
  azhdaha: { model: 'dragon', h: 2.6, rig: 'fly', fly: 1.6, tint: null, props: {} },
  borj: { proc: 'borj' }, manjanigh: { proc: 'manjanigh' }, sarbaz: { proc: 'sarbaz' }
};
// قهرمان‌های واقعی (Hunyuan3D-2 از روی کارت + حرکت Mixamo): models/<key>_hy.glb؛ رنگ‌آمیزی/شنل کارتونی ندارند
export const REAL = { gordafarid: { propK: 0.68 }, rostam: { propK: 0.5 }, kaveh: { propK: 0.6 }, pahlavan: { propK: 0.6 }, ayyar: { propK: 0.6, lift: 1.38, sat: 1.55, scarf: { r: 0.08, t: 0.015, y: 0.085, z: -0.004, tail: 0.2, tilt: -0.12 } }, arash: { propK: 0.6 }, kamandar: { propK: 0.6 }, hakim: { propK: 0.6, propRotM: { staff: [1, 0, 0] } }, pari: { propK: 0.6, propRotM: { staff: [1, 0, 0] } } };
for (const k in REAL) Object.assign(LOOK[k], { model: k + '_hy', real: 1, hq: 0, cape: null, mats: null, tintAll: null }, REAL[k]);
for (const k in LOOK) if (LOOK[k].h) LOOK[k].h *= REAL[k] ? 1.36 : 1.04;   // قهرمان واقعی درشت‌تر: از دوربین بالا بدن و سلاح خوانده شود
for (const k in LOOK) if (LOOK[k].h) LOOK[k].h *= 1.15;   // یگان‌ها درشت‌تر برای حضور بیشتر در میدان
// چرخش سلاح روی دست Mixamo (ضریب ۹۰ درجه دور x,y,z) — با public/proptest.html آزموده می‌شود
const MIXROT = { sword: [0, 0, -1], dagger: [0, 0, -1], hammer: [0, 0, -1], mil: [0, 0, -1], staff: [0, 0, -1], gorz: [0, 0, -1], shield: [0, 0, 0], bow: [0, 1, 0], bigbow: [0, 1, 0] };
const CLIPS = {
  human: { idle: 'Idle', move: 'Run', walk: 'Walk', melee: 'SwordSlash', ranged: 'Shoot_OneHanded', death: 'Death', win: 'Victory' },
  monster: { idle: 'Idle', move: 'Walk', walk: 'Walk', melee: 'Punch', ranged: 'Punch', death: 'Death', win: 'Yes' },
  fly: { idle: 'Flying_Idle', move: 'Fast_Flying', walk: 'Flying_Idle', melee: 'Headbutt', ranged: 'Punch', death: 'Death', win: 'Yes' },
  animal: { idle: 'Idle', move: 'Gallop', walk: 'Walk', melee: 'Attack_Headbutt', ranged: 'Attack_Kick', death: 'Death', win: 'Idle_2' }
};

export const ASSETS = {};
export const MISSING = [];
const PACK = (window.KZ_PACK || /[?&]pack=1/.test(location.search)) && typeof DecompressionStream === 'function';
export async function loadAssets(list, onProgress) {
  const L = new GLTFLoader(); let done = 0;
  // هر مدل تا ۴ بار تلاش می‌شود (شبکه‌ی ناپایدار موبایل)؛ اگر نشد، بازی بدون آن ادامه می‌دهد
  const one = async k => {
    for (let t = 0; t < 4; t++) {
      try {
        if (PACK) { // نسخه‌ی فشرده: glb کوانتش‌شده + gzip، باز شدن در خود مرورگر
          const r = await fetch('models/' + k + '.glbz' + (t ? '?r=' + t : '')); if (!r.ok) throw new Error('HTTP ' + r.status);
          const buf = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
          ASSETS[k] = await L.parseAsync(buf, ''); return;
        }
        ASSETS[k] = await L.loadAsync('models/' + k + '.glb' + (t ? '?r=' + t : '')); return;
      }
      catch (e) { console.warn('model fail', k, t, e && e.message); await new Promise(z => setTimeout(z, 600 * (t + 1))); }
    }
    MISSING.push(k);
  };
  await Promise.all(list.map(k => one(k).then(() => { onProgress && onProgress(++done / list.length); })));
  // اندازه‌ی هر مدل (برای هم‌قد کردن)
  for (const k in ASSETS) { const g = ASSETS[k]; const b = new THREE.Box3().setFromObject(g.scene); g.size = b.getSize(new THREE.Vector3()); g.minY = b.min.y; }
}

// ---------- سلاح‌ها (کم‌چندضلعی، هم‌سبک مدل‌ها) ----------
const PM = {};
function pm(c, o) { return PM[c] || (PM[c] = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6, flatShading: true }, o || {}))); }
// سلاح یک‌تکه: قطعه‌های هم‌جنس (رنگ و براقی یکسان) در یک هندسه؛ حاصل برای همه‌ی یگان‌ها مشترک است
const PROPC = new Map();
export function makeProp(kind, side, hq) {
  const key = kind + '|' + side + '|' + (hq ? 1 : 0); let tpl = PROPC.get(key);
  if (!tpl) { tpl = packProp(makeProp1(kind, side, hq)); PROPC.set(key, tpl); }
  const g = tpl.clone(true); g.userData = Object.assign({}, tpl.userData); return g;
}
function packProp(g) {
  let live = false; g.traverse(o => { if (o !== g && (o.isSprite || o.isLight || o.isInstancedMesh)) live = true; }); if (live) return g;
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map();
  g.traverse(o => { if (!o.isMesh || Array.isArray(o.material) || !o.geometry.attributes.uv || !o.geometry.attributes.normal || o.userData.outline) return; const m = o.material, k = [m.type, m.color && m.color.getHexString(), m.roughness, m.metalness, m.emissive && m.emissive.getHexString(), m.emissiveIntensity, m.map && m.map.uuid, m.transparent, m.opacity, m.side, m.blending].join('|'); if (!by.has(k)) by.set(k, []); by.get(k).push(o); });
  for (const L of by.values()) { if (L.length < 2) continue; let m = null; try { m = mergeGeometries(L.map(o => plainGeo(o.geometry).applyMatrix4(inv.clone().multiply(o.matrixWorld)))); } catch (e) { } if (!m) continue; const M0 = new THREE.Mesh(m, L[0].material); M0.castShadow = L.some(o => o.castShadow); for (const o of L) if (o.children.length) { return g; } for (const o of L) o.parent.remove(o); g.add(M0); }
  let best = null, bn = 0; g.traverse(o => { if (o.isMesh && o.castShadow) { o.geometry.computeBoundingSphere(); const r = o.geometry.boundingSphere.radius; if (r > bn) { bn = r; best = o; } } }); g.traverse(o => { if (o.isMesh) o.castShadow = o === best; });   // سایه فقط از بزرگ‌ترین قطعه
  return g;
}
function makeProp1(kind, side, hq) {
  if (hq) { const p2 = makeProp2(kind, side); if (p2) return p2; }   // قهرمان واقعی: سلاح پرجزئیات
  const g = new THREE.Group(), tm = TEAM[side];
  const add = (geo, mat, x, y, z, rx, ry, rz) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.rotation.set(rx || 0, ry || 0, rz || 0); m.castShadow = true; g.add(m); return m; };
  switch (kind) {
    case 'sword': add(new THREE.BoxGeometry(0.06, 0.7, 0.02), pm('#dfe7ee', { metalness: 0.8, roughness: 0.25 }), 0, 0.42); add(new THREE.BoxGeometry(0.22, 0.04, 0.05), pm('#e9b949', { metalness: 0.7 }), 0, 0.08); add(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 6), pm('#5a3a1c'), 0, 0); break;
    case 'dagger': add(new THREE.BoxGeometry(0.05, 0.32, 0.02), pm('#e6edf2', { metalness: 0.8, roughness: 0.3 }), 0, 0.2); add(new THREE.BoxGeometry(0.14, 0.03, 0.04), pm('#e9b949', { metalness: 0.7 }), 0, 0.04); break;
    case 'hammer': add(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6), pm('#7a4a25'), 0, 0.25); add(new THREE.BoxGeometry(0.32, 0.18, 0.18), pm('#5d6670', { metalness: 0.6, roughness: 0.4 }), 0, 0.6); break;
    case 'gorz': { // گرز گاوسر پرجزئیات برای مدل‌های واقعی: سر فولادی تراش‌خورده، پره‌ها، گل‌میخ‌ها، شاخ‌ها و دسته‌ی چرم‌پیچ
      const steel = pm('#c9d0d8', { metalness: 0.45, roughness: 0.32 }), dark = pm('#5c636b', { metalness: 0.4, roughness: 0.45 }), gold = pm('#d9a441', { metalness: 0.5, roughness: 0.35 });
      const leather = pm('#4a2c18', { roughness: 0.8 }), wood = pm('#6b4422', { roughness: 0.7 }), horn = pm('#e8dcc0', { roughness: 0.5 });
      add(new THREE.CylinderGeometry(0.028, 0.032, 0.82, 10), wood, 0, 0.32);
      for (let i = 0; i < 7; i++) add(new THREE.TorusGeometry(0.034, 0.009, 5, 12), leather, 0, -0.02 + i * 0.035, 0, Math.PI / 2);
      add(new THREE.SphereGeometry(0.045, 10, 8), gold, 0, -0.07);
      add(new THREE.CylinderGeometry(0.045, 0.04, 0.05, 12), gold, 0, 0.72);
      const prof = [[0, 0], [0.07, 0.01], [0.13, 0.06], [0.16, 0.13], [0.15, 0.2], [0.11, 0.26], [0.05, 0.3], [0, 0.31]].map(p => new THREE.Vector2(p[0], p[1]));
      add(new THREE.LatheGeometry(prof, 16), steel, 0, 0.74);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const f = add(new THREE.BoxGeometry(0.03, 0.2, 0.09), dark, Math.cos(a) * 0.145, 0.87, Math.sin(a) * 0.145); f.rotation.y = -a; }
      for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * Math.PI * 2, y = 0.8 + r * 0.14, rr = r ? 0.13 : 0.15; add(new THREE.SphereGeometry(0.026, 8, 6), gold, Math.cos(a) * rr, y, Math.sin(a) * rr); }
      for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.12, 0.98, 0), new THREE.Vector3(s * 0.22, 1.04, 0), new THREE.Vector3(s * 0.26, 1.16, 0.02), new THREE.Vector3(s * 0.21, 1.25, 0.04)]); add(new THREE.TubeGeometry(c, 12, 0.026, 6), horn); }
      add(new THREE.ConeGeometry(0.03, 0.09, 8), steel, 0, 1.09);
      break;
    }
    case 'mace': // گرز گاوسر
      add(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 6), pm('#6b4422'), 0, 0.3);
      add(new THREE.SphereGeometry(0.16, 8, 6), pm('#9aa3ad', { metalness: 0.7, roughness: 0.35 }), 0, 0.76);
      add(new THREE.ConeGeometry(0.04, 0.22, 6), pm('#efe6cf'), -0.14, 0.88, 0, 0, 0, 0.7); add(new THREE.ConeGeometry(0.04, 0.22, 6), pm('#efe6cf'), 0.14, 0.88, 0, 0, 0, -0.7); break;
    case 'bow': case 'bigbow': {
      const L = kind === 'bigbow' ? 0.65 : 0.5;
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -L, 0), new THREE.Vector3(0, 0, 0.32), new THREE.Vector3(0, L, 0));
      add(new THREE.TubeGeometry(curve, 10, 0.025, 5), pm(kind === 'bigbow' ? '#5b3517' : '#7b4b22'));
      add(new THREE.CylinderGeometry(0.005, 0.005, L * 2, 3), pm('#f4ecd6'));
      break;
    }
    case 'spear': add(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 5), pm('#7a4a25'), 0, 0.3); add(new THREE.ConeGeometry(0.05, 0.16, 5), pm('#cfd6dc', { metalness: 0.7 }), 0, 0.82); break;
    case 'mil': add(new THREE.CylinderGeometry(0.05, 0.12, 0.7, 8), pm('#8a5a32'), 0, 0.35); add(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 6), pm('#5a3a1c'), 0, -0.02); add(new THREE.TorusGeometry(0.11, 0.02, 5, 10), pm('#e9b949', { metalness: 0.7 }), 0, 0.55, 0, Math.PI / 2); break;
    case 'staff': add(new THREE.CylinderGeometry(0.025, 0.03, 1.1, 6), pm('#5a3a1c'), 0, 0.35); add(new THREE.OctahedronGeometry(0.1), pm(side ? '#ff7a4a' : '#7ff0ff', { emissive: side ? '#ff5a20' : '#40d8ff', emissiveIntensity: 0.8 }), 0, 0.95); break;
    case 'shield': add(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 14), pm(tm.main), 0, 0, 0, Math.PI / 2); add(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 10), pm('#e9b949', { metalness: 0.7 }), 0, 0, 0, Math.PI / 2); add(new THREE.TorusGeometry(0.28, 0.025, 6, 16), pm('#e9b949', { metalness: 0.7 })); break;
  }
  return g;
}

// ---------- ساخت یک نمونه ----------
const matCache = {};
function recolor(obj, look, side, key) {
  obj.traverse(c => {
    if (!c.isMesh) return; c.castShadow = true; c.receiveShadow = false;
    const ms = Array.isArray(c.material) ? c.material : [c.material];
    const out = ms.map(m => {
      const vc = !!(c.geometry && c.geometry.attributes.color); // سایه‌ی محیطی پخته‌شده در استودیو (رنگ رأس)
      const ck = key + '|' + side + '|' + m.name + (vc ? '|vc' : '');
      if (matCache[ck]) return matCache[ck];
      const nm = m.clone();
      let v = look.mats && look.mats[m.name];
      if (v === 'team') v = TEAM[side].main; else if (v === 'teamDark') v = TEAM[side].dark;
      if (v) nm.color = new THREE.Color(v);
      else if (look.tintAll && m.name !== 'Face') nm.color = new THREE.Color(look.tintAll).multiply(new THREE.Color(m.color).offsetHSL(0, 0, 0.35));
      else if (look.tint && m.map) { nm.color = new THREE.Color(look.tint); }
      nm.roughness = Math.min(1, (nm.roughness ?? 0.8)); nm.metalness = Math.min(nm.metalness ?? 0, 0.3); nm.vertexColors = vc;
      return (matCache[ck] = nm);
    });
    c.material = Array.isArray(c.material) ? out : out[0];
  });
}
// ---------- سیمرغ: پرنده‌ی اسطوره‌ای ساخته‌شده با کد (دم طاووسی، تاج زرین، بال‌زنی) ----------
function featherShape(len, wid) {
  const s = new THREE.Shape(); s.moveTo(0, 0);
  s.bezierCurveTo(wid, len * 0.25, wid * 0.9, len * 0.8, 0, len);
  s.bezierCurveTo(-wid * 0.9, len * 0.8, -wid, len * 0.25, 0, 0);
  return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false });
}
function wingGeo(sideSign) {
  const s = new THREE.Shape(); const k = sideSign;
  s.moveTo(0, 0); s.lineTo(1.5 * k, 0.35); s.lineTo(1.75 * k, 0.1);
  for (let i = 0; i < 5; i++) { const x = (1.75 - i * 0.36) * k; s.quadraticCurveTo((x - 0.18 * k), -0.55 + i * 0.05, x - 0.36 * k, -0.15); }
  s.lineTo(0, -0.2); s.lineTo(0, 0);
  return new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
}
function buildSimorgh(key, side, look) {
  const T = (c) => toon(new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide }), 1.15);
  const gold = T('#f2a93a'), cream = T('#ffe2a8'), teal = T('#16b3a8'), crimson = T('#d8384a'), purple = T('#7a3fc8'), dark = T('#2a1408'), beakM = T('#e8b030'), team = T(TEAM[side].main), white = T('#ffffff');
  const root = new THREE.Group(), model = new THREE.Group(), bird = new THREE.Group(); model.add(bird); root.add(model);
  const add = (geo, mat, x, y, z, sx, sy, sz, p) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (sx) m.scale.set(sx, sy, sz); m.castShadow = true; (p || bird).add(m); return m; };
  const sph = new THREE.SphereGeometry(1, 18, 14);
  add(sph, gold, 0, 0, 0, 0.5, 0.45, 0.78);                 // تن
  add(sph, cream, 0, -0.08, 0.32, 0.38, 0.36, 0.42);        // سینه
  add(new THREE.TorusGeometry(0.36, 0.05, 6, 20), team, 0, 0.05, 0.34, 1, 1, 0.6).rotation.x = 0.3; // گردن‌بند سپاه
  const neck = add(new THREE.CylinderGeometry(0.16, 0.24, 0.6, 12), gold, 0, 0.38, 0.5); neck.rotation.x = 0.55;
  const head = new THREE.Group(); head.position.set(0, 0.7, 0.72); bird.add(head);
  add(sph, gold, 0, 0, 0, 0.26, 0.25, 0.3, head);
  const beak = add(new THREE.ConeGeometry(0.09, 0.32, 8), beakM, 0, -0.04, 0.36, 1, 1, 1, head); beak.rotation.x = Math.PI / 2 + 0.25;
  for (const sx of [-1, 1]) { add(sph, white, sx * 0.17, 0.06, 0.15, 0.075, 0.085, 0.06, head); add(sph, dark, sx * 0.19, 0.06, 0.19, 0.045, 0.055, 0.035, head); add(new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), teal, sx * 0.17, 0.12, 0.12, 0.09, 0.05, 0.08, head); }
  // تاج زرین با گوی‌های فیروزه‌ای
  const fg = featherShape(0.5, 0.07);
  for (let i = 0; i < 5; i++) { const f = add(fg, gold, (i - 2) * 0.05, 0.16, -0.05, 1, 1, 1, head); f.rotation.set(-0.5 - Math.abs(i - 2) * 0.12, 0, (i - 2) * 0.35); const b = add(sph, i % 2 ? teal : team, 0, 0.5, 0.02, 0.06, 0.06, 0.06, f); }
  // بال‌ها
  const wings = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(sx * 0.35, 0.22, 0.05); bird.add(pivot);
    const w1 = add(wingGeo(sx), teal, 0, 0, 0, 1, 1, 1, pivot); w1.rotation.x = Math.PI / 2;
    const w2 = add(wingGeo(sx), crimson, 0.05 * sx, 0.04, 0.12, 0.72, 0.8, 1, pivot); w2.rotation.x = Math.PI / 2;
    const w3 = add(wingGeo(sx), gold, 0.03 * sx, 0.08, 0.16, 0.45, 0.6, 1, pivot); w3.rotation.x = Math.PI / 2;
    wings.push({ p: pivot, s: sx });
  }
  // دم طاووسی: پرهای بلند با چشم‌های رنگی
  const tail = new THREE.Group(); tail.position.set(0, 0.05, -0.6); bird.add(tail);
  const tf = featherShape(1.9, 0.2), eyeG = new THREE.CircleGeometry(0.14, 16), eyeG2 = new THREE.CircleGeometry(0.08, 14), eyeG3 = new THREE.CircleGeometry(0.04, 10);
  const feathers = [];
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.25, hold = new THREE.Group(); hold.rotation.set(-0.62 + Math.abs(i - 4) * 0.04, 0, a); tail.add(hold);
    const f = add(tf, i % 2 ? teal : T('#1d8fd0'), 0, 0, 0, 1, 1, 1, hold);
    for (const [g, m, z] of [[eyeG, gold, 0.035], [eyeG2, purple, 0.04], [eyeG3, dark, 0.045]]) { add(g, m, 0, 1.6, z, 1, 1, 1, hold); add(g, m, 0, 1.6, -0.005, 1, 1, 1, hold).rotation.y = Math.PI; }
    feathers.push({ h: hold, a, i });
  }
  // پاهای جمع‌شده
  for (const sx of [-1, 1]) { const l = add(new THREE.CylinderGeometry(0.04, 0.03, 0.3, 6), beakM, sx * 0.15, -0.45, 0.05); l.rotation.x = 0.6; }
  // اندازه و جای پرواز
  const s = look.h / 2.1; model.scale.setScalar(s); bird.position.y = 0.55;
  toonify(model, 1); addOutline(model, 0.002);
  model.position.y += look.fly || 0;
  // انیمیشن ساختگی سازگار با mixer
  const mixer = { t: Math.random() * 6, timeScale: 1, update(dt) {
    this.t += dt * this.timeScale; const t = this.t, fl = Math.sin(t * 6.5);
    for (const w of wings) { w.p.rotation.z = w.s * (fl * 0.65 + 0.15); w.p.rotation.y = w.s * fl * 0.12; }
    bird.position.y = 0.55 - fl * 0.06; bird.rotation.x = 0.08 + Math.sin(t * 6.5 + 1) * 0.04;
    for (const f of feathers) f.h.rotation.z = f.a * (1 + Math.sin(t * 2) * 0.12) + Math.sin(t * 3 + f.i) * 0.03;
    head.rotation.y = Math.sin(t * 0.9) * 0.25;
  } };
  mixer.update(0);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 24), new THREE.MeshBasicMaterial({ color: TEAM[side].main, transparent: true, opacity: 0.75, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; ring.scale.setScalar(look.ring || 1.4); root.add(ring);
  const u = { root, model, mixer, acts: {}, cur: null, look, key, side, dying: 0, fly: look.fly || 0, rider: null, props: [] };
  const st = makeStatus(look.h); root.add(st); u.status = st;
  return u;
}

// ---------- شنل پهلوانی: آویخته از استخوان سینه، با رنگ سپاه؛ ایستاده آرام موج می‌خورد، در دویدن به عقب باز می‌شود ----------
function addCape(u, look, side) {
  const model = u.model; model.updateMatrixWorld(true);
  let torso = null, neck = null; model.traverse(o => { if (o.isBone && (o.name === 'Torso' || o.name === 'mixamorigSpine2')) torso = o; if (o.isBone && (o.name === 'Neck' || o.name === 'mixamorigNeck')) neck = o; });
  if (!torso || !neck) return;
  const h = look.h, w = h * (look.capeW || 0.3), len = h * (look.capeL || 0.46), NX = 4, NY = 7;
  const g = new THREE.PlaneGeometry(w, len, NX, NY); g.translate(0, -len / 2, 0);
  const p = g.attributes.position, base = p.array.slice();
  const vc = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const row = Math.round(-base[i * 3 + 1] / len * NY); let t = row / NY; if (row === NY - 1) t = 0.9; base[i * 3 + 1] = -t * len; // ردیف آخر باریک: حاشیه‌ی زرین
    const x = base[i * 3], k = (2 * x / w); base[i * 3 + 2] = -0.05 * h * t - 0.04 * h * (1 - k * k) * (1 - t * 0.4); base[i * 3] = x * (0.52 + 0.6 * t);
    const sh = 0.62 + 0.38 * Math.min(1, t * 1.6); vc[i * 3] = vc[i * 3 + 1] = vc[i * 3 + 2] = sh; // بالای شنل در سایه‌ی شانه
  }
  p.array.set(base); g.setAttribute('color', new THREE.BufferAttribute(vc, 3)); g.computeVertexNormals();
  g.clearGroups(); g.addGroup(0, (NY - 1) * NX * 6, 0); g.addGroup((NY - 1) * NX * 6, NX * 6, 1);
  const col = look.cape === 'team' ? TEAM[side].main : (look.mats && look.mats.Red) || TEAM[side].main;
  const cape = new THREE.Mesh(g, [new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.85, vertexColors: true }), new THREE.MeshStandardMaterial({ color: '#f0c050', emissive: '#6a4a08', emissiveIntensity: 0.4, side: THREE.DoubleSide, roughness: 0.4, vertexColors: true })]);
  const tp = new THREE.Vector3(), np = new THREE.Vector3(); torso.getWorldPosition(tp); neck.getWorldPosition(np);
  const want = new THREE.Matrix4().compose(new THREE.Vector3(tp.x, np.y - 0.03 * h, tp.z - 0.1 * h), model.getWorldQuaternion(new THREE.Quaternion()), new THREE.Vector3(1, 1, 1));
  cape.matrix.copy(torso.matrixWorld).invert().multiply(want); cape.matrix.decompose(cape.position, cape.quaternion, cape.scale);
  cape.castShadow = true; torso.add(cape);
  let tm = Math.random() * 10, flare = 0; const ph = Math.random() * 6;
  const upd = u.mixer.update.bind(u.mixer);
  u.mixer.update = dt => {
    upd(dt); tm += dt; const run = u.cur === 'move' ? 1 : 0; flare += (run - flare) * Math.min(1, dt * 4);
    for (let i = 0; i < p.count; i++) {
      const t = -base[i * 3 + 1] / len, wv = Math.sin(tm * (2.4 + flare * 3) + t * 2.6 + base[i * 3] * 3 + ph);
      p.array[i * 3 + 2] = base[i * 3 + 2] - t * t * h * (0.03 + flare * 0.2) - wv * t * h * (0.018 + flare * 0.03);
      p.array[i * 3 + 1] = base[i * 3 + 1] + t * t * h * flare * 0.1;
    }
    p.needsUpdate = true; g.computeVertexNormals();
    return u.mixer;
  };
  u.cape = cape;
}

// ---------- درفش کاویانی بر پشت کاوه: نیزه، میله‌ی افقی، پرچم ارغوانی-سرخ با ستاره‌ی زرین و نوارهای آویخته ----------
let derafshTex = null;
function derafshTexture() {
  if (derafshTex) return derafshTex;
  const c = document.createElement('canvas'); c.width = 256; c.height = 320; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, '#6e1a5c'); gr.addColorStop(1, '#a8203a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 320);
  g.strokeStyle = '#f0c050'; g.lineWidth = 14; g.strokeRect(7, 7, 242, 306); g.lineWidth = 3; g.strokeRect(22, 22, 212, 276);
  g.save(); g.translate(128, 150); g.fillStyle = '#f6d36a'; g.strokeStyle = '#8a5a10'; g.lineWidth = 4;   // ستاره‌ی چهارپر
  for (const rot of [0, Math.PI / 4]) { g.save(); g.rotate(rot); g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.lineTo(Math.cos(a) * (rot ? 62 : 92), Math.sin(a) * (rot ? 62 : 92)); g.lineTo(Math.cos(a + Math.PI / 4) * 24, Math.sin(a + Math.PI / 4) * 24); } g.closePath(); g.fill(); g.stroke(); g.restore(); }
  g.fillStyle = '#c0182c'; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(-5, -5, 5, 0, 7); g.fill(); g.restore();
  for (const [x, y] of [[44, 44], [212, 44], [44, 276], [212, 276]]) { g.fillStyle = '#2a8ad8'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = '#f0c050'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  derafshTex = new THREE.CanvasTexture(c); derafshTex.colorSpace = THREE.SRGBColorSpace; derafshTex.anisotropy = 4; return derafshTex;
}
// سربند عیار: نوار رنگ سپاه دور سر با گره زرین و دو دنباله‌ی موّاج پشت سر (از دوربین بالا سپاه را نشان می‌دهد)
function addScarf(u, look, side) {
  const model = u.model, sc = look.scarf; model.updateMatrixWorld(true);
  let head = null; model.traverse(o => { if (o.isBone && (o.name === 'Head' || o.name === 'mixamorigHead')) head = o; });
  if (!head) return;
  const h = look.h, grp = new THREE.Group(), R = sc.r * h;
  const cloth = new THREE.MeshStandardMaterial({ color: TEAM[side].main, emissive: TEAM[side].dark, emissiveIntensity: 0.35, roughness: 0.65, side: THREE.DoubleSide });
  const gold = new THREE.MeshStandardMaterial({ color: '#f0c050', metalness: 0.35, roughness: 0.35, emissive: '#5a3a06', emissiveIntensity: 0.3 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(R, sc.t * h, 6, 22), cloth); band.rotation.x = Math.PI / 2; band.scale.set(1.05, 1.02, 1.7); grp.add(band);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(sc.t * h * 1.7, 8, 6), gold); knot.position.set(0, 0, -R * 1.1); grp.add(knot);
  const tails = [], TL = sc.tail * h, TW = sc.t * h * 3.2;
  for (let i = 0; i < 2; i++) {
    const tg = new THREE.PlaneGeometry(TW, TL, 1, 6); tg.translate(0, -TL / 2, 0);
    const tm = new THREE.Mesh(tg, cloth); tm.position.set((i - 0.5) * TW * 1.1, 0, -R * 1.15); tm.rotation.set(-0.75, (i - 0.5) * 0.6, (i - 0.5) * 0.5); grp.add(tm);
    tails.push({ m: tm, base: tg.attributes.position.array.slice(), ph: i * 1.9 });
  }
  const hp = new THREE.Vector3(); head.getWorldPosition(hp);
  const want = new THREE.Matrix4().compose(new THREE.Vector3(hp.x, hp.y + sc.y * h, hp.z + (sc.z || 0) * h), model.getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), sc.tilt || 0)), new THREE.Vector3(1, 1, 1));
  grp.matrix.copy(head.matrixWorld).invert().multiply(want); grp.matrix.decompose(grp.position, grp.quaternion, grp.scale);
  band.castShadow = true; head.add(grp);   // فقط نوار سایه می‌اندازد (سبک برای گوشی)
  let tm = Math.random() * 10, flare = 0; const upd = u.mixer.update.bind(u.mixer);
  u.mixer.update = dt => {
    upd(dt); tm += dt; flare += ((u.cur === 'move' ? 1 : 0) - flare) * Math.min(1, dt * 3);
    for (const r of tails) { const a = r.m.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const t = -r.base[i * 3 + 1] / TL; a.array[i * 3 + 2] = r.base[i * 3 + 2] - Math.sin(tm * (3 + flare * 3) + t * 3 + r.ph) * t * h * (0.025 + flare * 0.03) - t * t * h * flare * 0.1; a.array[i * 3] = r.base[i * 3] + Math.sin(tm * 2.3 + r.ph) * t * h * 0.015; } a.needsUpdate = true; }
    return u.mixer;
  };
}
function addBanner(u, look, side) {
  const model = u.model; model.updateMatrixWorld(true);
  let torso = null, neck = null; model.traverse(o => { if (o.isBone && (o.name === 'Torso' || o.name === 'mixamorigSpine2')) torso = o; if (o.isBone && (o.name === 'Neck' || o.name === 'mixamorigNeck')) neck = o; });
  if (!torso || !neck) return;
  const h = look.h, grp = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#6b4422', roughness: 0.7 }), gold = new THREE.MeshStandardMaterial({ color: '#f0c050', metalness: 0.3, roughness: 0.35, emissive: '#5a3a06', emissiveIntensity: 0.3 });
  const poleH = h * 1.05, pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * h, 0.022 * h, poleH, 8), wood); pole.position.y = poleH / 2 - h * 0.35; grp.add(pole);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.035 * h, 0.1 * h, 6), gold); tip.position.y = poleH - h * 0.35 + 0.05 * h; grp.add(tip);
  const fw = h * 0.36, fh = h * 0.44, topY = poleH - h * 0.42;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * h, 0.012 * h, fw * 1.15, 6), gold); bar.rotation.z = Math.PI / 2; bar.position.y = topY; grp.add(bar);
  const fg = new THREE.PlaneGeometry(fw, fh, 6, 6); fg.translate(0, -fh / 2, 0); const fp = fg.attributes.position, fbase = fp.array.slice();
  const flag = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: derafshTexture(), side: THREE.DoubleSide, roughness: 0.8 })); flag.position.y = topY; grp.add(flag);
  const ribbons = [], rcol = ['#c0182c', '#f0c050', '#7a2a9a'];
  for (let i = 0; i < 3; i++) { const rg = new THREE.PlaneGeometry(fw * 0.12, fh * 0.55, 1, 5); rg.translate(0, -fh * 0.275, 0); const r = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: rcol[i], side: THREE.DoubleSide, roughness: 0.7 })); r.position.set((i - 1) * fw * 0.32, topY - fh, 0); grp.add(r); ribbons.push({ m: r, base: rg.attributes.position.array.slice(), ph: i * 1.7 }); }
  const tp = new THREE.Vector3(), np = new THREE.Vector3(); torso.getWorldPosition(tp); neck.getWorldPosition(np);
  const want = new THREE.Matrix4().compose(new THREE.Vector3(tp.x + 0.06 * h, np.y - 0.1 * h, tp.z - 0.13 * h), model.getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.08)), new THREE.Vector3(1, 1, 1));
  grp.matrix.copy(torso.matrixWorld).invert().multiply(want); grp.matrix.decompose(grp.position, grp.quaternion, grp.scale);
  grp.traverse(o => { if (o.isMesh) o.castShadow = true; }); torso.add(grp);
  let tm = Math.random() * 10, flare = 0; const upd = u.mixer.update.bind(u.mixer);
  u.mixer.update = dt => {
    upd(dt); tm += dt; flare += ((u.cur === 'move' ? 1 : 0) - flare) * Math.min(1, dt * 3);
    for (let i = 0; i < fp.count; i++) { const t = -fbase[i * 3 + 1] / fh, s = (fbase[i * 3] / fw + 0.5); fp.array[i * 3 + 2] = fbase[i * 3 + 2] - Math.sin(tm * (2.2 + flare * 2.5) + t * 2.4 + s * 2) * h * (0.02 + 0.03 * flare) * (0.3 + t) - t * t * h * flare * 0.12; }
    fp.needsUpdate = true; fg.computeVertexNormals();
    for (const r of ribbons) { const a = r.m.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const t = -r.base[i * 3 + 1] / (fh * 0.55); a.array[i * 3 + 2] = r.base[i * 3 + 2] - Math.sin(tm * 3.2 + t * 3 + r.ph) * t * h * 0.05 - t * h * flare * 0.12; a.array[i * 3] = r.base[i * 3] + Math.sin(tm * 2.1 + r.ph) * t * h * 0.02; } a.needsUpdate = true; }
    return u.mixer;
  };
}
const RIMMED = new WeakSet();
// مدل واقعی: ماده‌ی جدا برای هر سپاه (پیش‌تر مشترک بود و نور لبه‌ی سپاه اول روی هر دو می‌نشست)
const REALM = new Map();
function teamTex(src) {   // سپاه سرخ: پارچه و کاشی فیروزه‌ای بافت → سرخ لاکی
  const img = src.image; if (!img || !img.width) return src;
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i], gg = p[i + 1], b = p[i + 2];
    if (gg > r + 14 && b > r + 6 && Math.abs(gg - b) < 70) { const l = (gg + b) / 2, k = Math.min(1, (Math.min(gg, b) - r) / 45); p[i] = r + (Math.min(255, l * 1.18 + 12) - r) * k; p[i + 1] = gg + (l * 0.26 - gg) * k; p[i + 2] = b + (l * 0.27 - b) * k; }
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = src.flipY; t.anisotropy = 8; return t;
}
function realMat(src, side, look) {
  const lift = (look && look.lift) || 1.1, sat = ((look && look.sat) || 1.32).toFixed(2);
  const key = src.uuid + '|' + side + '|' + lift + '|' + sat; if (REALM.has(key)) return REALM.get(key);
  const m = src.clone(); m.map = side ? teamTex(src.map) : src.map; m.map.anisotropy = 8;
  m.roughness = 0.6; m.metalness = 0.05; if (m.color) m.color.setScalar(lift);
  if (m.emissive) { m.emissive.setScalar(1); m.emissiveMap = m.map; m.emissiveIntensity = 0.3; }
  const c = new THREE.Color(TEAM[side].main), v = `vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)})`;
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n{ float lu = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)); diffuseColor.rgb = clamp(mix(vec3(lu), diffuseColor.rgb, ' + sat + ') * 1.04 + (diffuseColor.rgb - 0.25) * 0.08, 0.0, 1.0); }')
      .replace('#include <opaque_fragment>', `vec3 rimV = normalize(vViewPosition); float rimF = pow(1.0 - clamp(dot(normal, rimV), 0.0, 1.0), 2.4); outgoingLight += mix(vec3(1.0, 0.95, 0.85), ${v}, 0.75) * rimF * 0.95;\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'real2' + v + sat; m.needsUpdate = true;
  REALM.set(key, m); return m;
}
// clone خود three قلاب سایه‌زن (نور لبه، رنگ سیر) را کپی نمی‌کند؛ بی‌آن رنگ واحد پس از جداشدن ماده عوض می‌شود
export function cloneMat(m) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; return c; }
// برق ضربه: واحدِ ضربه‌خورده یک لحظه روشن می‌شود. ماده‌ها فقط برای همان واحد و فقط بار نخست ضربه جدا می‌شوند (برنامه‌ی سایه‌زن مشترک می‌ماند)
const HIT_W = new THREE.Color('#fff4e0');
export function hitGlow(v, dt) {
  if (!v.hitM) {
    v.hitM = [];
    v.model.traverse(o => {
      if (!o.isMesh || !o.material || o.userData.outline || o.material.side === THREE.BackSide) return;
      const cl = m => { if (!m.emissive) return m; const c = cloneMat(m); c.userData.e0 = m.emissiveIntensity; c.userData.c0 = m.emissive.clone(); c.userData.real = !!m.emissiveMap; v.hitM.push(c); return c; };
      o.material = Array.isArray(o.material) ? o.material.map(cl) : cl(o.material);
    });
  }
  v.hitK = Math.max(0, v.hitK - dt * 7); const k = v.hitK * v.hitK;
  for (const m of v.hitM) {
    if (m.userData.real) m.emissiveIntensity = m.userData.e0 + k * 2.0;
    else { m.emissive.copy(m.userData.c0).lerp(HIT_W, k * 0.42); m.emissiveIntensity = m.userData.e0 + (1 - m.userData.e0) * k; }
  }
}
export function makeUnit(key, side) {
  const uRef = {};
  const look = LOOK[key]; if (!look || look.proc) return null;
  if (look.build === 'simorgh') return buildSimorgh(key, side, look);
  const g = ASSETS[look.model]; if (!g) return null;
  const root = new THREE.Group();
  const model = SkeletonUtils.clone(g.scene);
  const s = look.h / g.size.y; model.scale.setScalar(s); model.position.y = -g.minY * s;
  recolor(model, look, side, key);
  root.add(model);
  // انیمیشن
  // مدل‌های واقعی‌سازی‌شده (ساخت استودیو) انیمیشن‌های پخته‌شده‌ی روی اسکلت خودشان را دارند
  const ownClips = g.animations.length && g.animations.some(c => c.name === 'Run');   // مدل‌هایی که انیمیشن خودشان را دارند (Mixamo/واقعی)
  const clips = (look.real && g.animations.length) || ownClips ? g.animations : look.rig === 'human' ? (ASSETS.anim_human ? ASSETS.anim_human.animations : []) : g.animations;
  const mixer = new THREE.AnimationMixer(model);
  const C = CLIPS[look.rig], acts = {};
  for (const k in C) { const clip = clips.find(c => c.name === C[k]); if (clip) acts[k] = mixer.clipAction(clip); }
  ['melee', 'ranged', 'death', 'win'].forEach(k => { if (acts[k]) { acts[k].setLoop(THREE.LoopOnce); acts[k].clampWhenFinished = true; } });
  // سلاح در مشت
  model.updateMatrixWorld(true);
  const ws = new THREE.Vector3(), propList = [];
  for (const hand in (look.props || {})) {
    let bone = null; model.traverse(o => { if (o.isBone && (o.name === 'Fist.' + hand || o.name === 'Fist' + hand || o.name === (hand === 'R' ? 'mixamorigRightHand' : 'mixamorigLeftHand'))) bone = o; }); // GLTFLoader نقطه را از نام استخوان حذف می‌کند
    if (!bone) continue;
    const p = makeProp(look.props[hand], side, look.real || look.hq); bone.getWorldScale(ws); p.scale.setScalar(1 / ws.x * (look.h / 1.5) * (look.props[hand] === 'shield' ? 1.15 : 1.45) * (look.propK || (look.hq && !look.real ? 0.58 : 1))); // سلاح درشت‌تر تا از دوربین بالا دیده شود
    if (hand === 'L' && look.props[hand] !== 'shield') p.rotation.set(0, Math.PI / 2, 0);
    if (look.props[hand] === 'shield') p.position.set(0, 0, 0);
    if (bone.name.startsWith('mixamorig')) {   // اسکلت Mixamo: محور Y استخوان دست به سمت انگشت‌هاست → سلاح در راستای شست
      const r = (look.propRotM && look.propRotM[look.props[hand]]) || MIXROT[look.props[hand]] || [0, 0, hand === 'R' ? -1 : 1];
      p.rotation.set(r[0] * Math.PI / 2, r[1] * Math.PI / 2, r[2] * Math.PI / 2);
    }
    bone.add(p); p.userData.kind = look.props[hand]; propList.push(p);
  }
  if (look.banner) addBanner({ model, mixer, get cur() { const U = uRef.u; return U && U.cur && U.cur === U.acts.move ? 'move' : ''; } }, look, side);
  if (look.scarf) addScarf({ model, mixer, get cur() { const U = uRef.u; return U && U.cur && U.cur === U.acts.move ? 'move' : ''; } }, look, side);
  if (look.cape) addCape({ model, mixer, get cur() { const U = uRef.u; return U && U.cur && U.cur === U.acts.move ? 'move' : ''; } }, look, side);
  // سبک کارتونی و دورخط
  if (!look.real) toonify(model, 1.3); else model.traverse(o => { if (!o.isMesh || !o.material) return; o.material = Array.isArray(o.material) ? o.material.map(m => m.map ? realMat(m, side, look) : m) : o.material.map ? realMat(o.material, side, look) : o.material; });   // هر سپاه ماده‌ی خودش: رنگ سپاه روی لباس، نور لبه، رنگ سیرتر
  if (!look.real) addOutline(model, look.ol || 0.0022);   // مدل واقعی: خط دور کارتونی روی سطح ناصاف، صورت را خط‌خطی می‌کند
  // سوار روی اسب
  let rider = null;
  if (look.rider) {
    rider = makeUnit(look.rider, side);
    if (rider) {
      rider.root.children.forEach(ch => { if (ch.geometry && ch.geometry.type === 'RingGeometry') ch.visible = false; if (ch.userData && ch.userData.ice) ch.visible = false; });
      rider.root.position.set(0, look.h * 0.62, -0.05); root.add(rider.root);
    }
  }
  // حلقه‌ی رنگ سپاه زیر پا
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 24), new THREE.MeshBasicMaterial({ color: TEAM[side].main, transparent: true, opacity: 0.75, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; ring.scale.setScalar(look.ring || Math.max(0.8, Math.min(1.6, look.h / 1.5)));
  root.add(ring);
  if (look.fly) model.position.y += look.fly;
  const u = { root, model, mixer, acts, cur: null, look, key, side, dying: 0, tvar: 0.92 + Math.random() * 0.16, fly: look.fly || 0, rider, props: propList }; uRef.u = u; { const cs = globalThis.KZ && globalThis.KZ.CARDS && globalThis.KZ.CARDS[key]; if (cs && cs.speed) u.speedK = Math.max(0.65, Math.min(1.7, cs.speed / 1.2)); }
  const st = makeStatus(look.h); root.add(st); u.status = st;
  play(u, 'idle', 0);
  return u;
}
// ---------- قهرمان شخصی: مدل بر پایه‌ی گونه، با رنگ شنل و جنس زره‌ی انتخابی؛ تاج زرین شناور بالای سر ----------
const HERO_BASE = {
  yal: { model: 'knight', h: 2.6, cape: 'own', rig: 'human', mats: { Skin: SKIN, Armor: 'arm', Armor_Dark: '#3a3f47', Detail: '#e9b949', Red: 'cape' }, props: { R: 'sword', L: 'shield' } },
  kaman: { model: 'gordafarid', h: 2.55, cape: 'own', rig: 'human', mats: { Skin: SKIN, Armor: 'arm', Armor_Dark: '#3a3f47', Detail: '#e9b949', Red: 'cape', Hair: '#2a170d' }, props: { L: 'bigbow' } },
  gorz: { model: 'viking', h: 2.75, rig: 'human', mats: { Skin: SKIN2, Light: 'arm', Main: 'cape', Pants: '#2a1d16', Hair: '#1a0f08', Face: null }, props: { R: 'mace' } }
};
for (const k in HERO_BASE) LOOK['h_' + k] = HERO_BASE[k];   // برای قد نوار جان
const crownMat = new THREE.MeshStandardMaterial({ color: '#ffd24a', emissive: '#c98a10', emissiveIntensity: 0.55, metalness: 0.6, roughness: 0.3 });
function makeCrown() {
  const g = new THREE.Group();
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.12, 10, 1, true), crownMat); band.material.side = THREE.DoubleSide; g.add(band);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, c = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 5), crownMat); c.position.set(Math.cos(a) * 0.185, 0.13, Math.sin(a) * 0.185); g.add(c); }
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), new THREE.MeshStandardMaterial({ color: '#ff4060', emissive: '#a01030', emissiveIntensity: 0.6 })); gem.position.set(0, 0.03, 0.2); g.add(gem);
  return g;
}
// cfg: {t, c: رنگ شنل (رشته‌ی رنگ), a: رنگ زره}
export function makeHero(cfg, side) {
  const base = HERO_BASE[cfg.t] || HERO_BASE.yal, key = 'hero|' + cfg.t + '|' + cfg.c + '|' + cfg.a;
  if (!LOOK[key]) { const mats = {}; for (const m in base.mats) { const v = base.mats[m]; mats[m] = v === 'arm' ? cfg.a : v === 'cape' ? cfg.c : v; } LOOK[key] = Object.assign({}, base, { mats }); }
  const u = makeUnit(key, side); if (!u) return null;
  u.root.children.forEach(ch => { if (ch.geometry && ch.geometry.type === 'RingGeometry') { ch.material = ch.material.clone(); ch.material.color.set('#ffd24a'); ch.scale.multiplyScalar(1.25); } });
  const cr = makeCrown(); cr.position.y = base.h + 0.55; u.root.add(cr); u.crown = cr; u.hero = 1;
  return u;
}
export function play(u, name, fade) {
  const a = u.acts[name] || (name === 'walk' ? u.acts.move : null) || u.acts.idle; if (!a || u.cur === a) { if (a && (name === 'melee' || name === 'ranged')) { a.reset().play(); } return; }
  a.reset(); a.enabled = true; a.setEffectiveWeight(1); if (name === 'move' || name === 'walk') a.timeScale = (u.speedK || 1) * (u.tvar || 1); if (name === 'idle') a.timeScale = u.tvar || 1; if (name === 'idle' || name === 'move' || name === 'walk') a.time = Math.random() * a.getClip().duration; a.play();   // گام و نفسِ هر یار جدا: گروه هم‌زمان مثل مهره‌ی تکراری دیده نشود
  if (u.cur) u.cur.crossFadeTo(a, fade == null ? 0.15 : fade, false);
  u.cur = a;
}

// نشانه‌های وضعیت: یخ‌زدگی، کندی، خشم
const STM = {};
function makeStatus(h) {
  const g = new THREE.Group();
  STM.ice = STM.ice || new THREE.MeshStandardMaterial({ color: '#bfefff', transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.2, emissive: '#5fc8ff', emissiveIntensity: 0.3 });
  const ice = new THREE.Group();
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.25 + (i % 3) * 0.08), STM.ice); const a = i / 6 * Math.PI * 2; c.position.set(Math.cos(a) * 0.35, 0.25 + (i % 2) * h * 0.35, Math.sin(a) * 0.35); c.scale.y = 1.8; ice.add(c); }
  ice.visible = false; g.add(ice); g.userData.ice = ice;
  const mk = (col, r0, r1, y) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 24), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.visible = false; g.add(m); return m; };
  g.userData.slow = mk('#7fd8ff', 0.45, 0.6, 0.1); g.userData.rage = mk('#ff4a3a', 0.45, 0.68, 0.11);
  return g;
}
