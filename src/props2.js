// نبرد باستانی — سلاح‌های پرجزئیات برای قهرمان‌های واقعی‌شده
// شمشیر خمیده‌ی ایرانی، خنجر، سپر گرد با ستاره‌ی هشت‌پر، کمان کامپوزیت، پتک آهنگری، میل زورخانه، عصای بلور
// هر سلاح یک بار برای هر سپاه ساخته می‌شود و بعد کپی (هندسه و ماده مشترک) → سبک برای گوشی
import * as THREE from 'three';
import { TEAM } from './world.js';

// ---------- بافت‌های رویه‌ای (یک بار) ----------
const TX = {};
function canvasTex(key, w, h, draw, rep) {
  if (TX[key]) return TX[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return (TX[key] = t);
}
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(12345);
const woodTex = () => canvasTex('wood', 64, 256, (g, w, h) => {
  g.fillStyle = '#8a5a30'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 46; i++) { g.strokeStyle = `rgba(${60 + rnd() * 30 | 0},${32 + rnd() * 18 | 0},${14 + rnd() * 10 | 0},${0.25 + rnd() * 0.35})`; g.lineWidth = 0.6 + rnd() * 1.8; const x = rnd() * w; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y * 0.05 + i) * 2.5 + (rnd() - 0.5) * 1.5, y); g.stroke(); }
  for (let i = 0; i < 3; i++) { const y = rnd() * h, x = rnd() * w; g.fillStyle = 'rgba(50,26,10,0.45)'; g.beginPath(); g.ellipse(x, y, 3, 7, 0, 0, 7); g.fill(); }
}, [1, 1]);
const leatherTex = () => canvasTex('leather', 64, 64, (g, w, h) => {
  g.fillStyle = '#5a3520'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) { g.save(); g.translate(0, i * 16); g.fillStyle = 'rgba(25,12,5,0.55)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 10); g.lineTo(w, 12); g.lineTo(0, 2); g.fill(); g.fillStyle = 'rgba(255,220,180,0.10)'; g.fillRect(0, 4, w, 3); g.restore(); }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.15})`; g.fillRect(rnd() * w, rnd() * h, 1, 1); }
}, [1, 3]);
const steelTex = () => canvasTex('steel', 128, 32, (g, w, h) => {
  g.fillStyle = '#c9d1d8'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 140; i++) { const y = rnd() * h; g.strokeStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '70,80,90'},${0.06 + rnd() * 0.12})`; g.lineWidth = 0.5; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (rnd() - 0.5)); g.stroke(); }
});
// نقش سپر: رنگ سپاه، ستاره‌ی هشت‌پر (خاتم) طلایی، نوار حاشیه با گل‌میخ‌های نقاشی
function shieldTex(side) {
  const tm = TEAM[side];
  return canvasTex('shield' + side, 512, 512, (g, w) => {
    const c = w / 2, base = new THREE.Color(tm.main), dark = base.clone().multiplyScalar(0.55), lite = base.clone().lerp(new THREE.Color('#ffffff'), 0.25);
    const gr = g.createRadialGradient(c, c * 0.9, 20, c, c, c); gr.addColorStop(0, '#' + lite.getHexString()); gr.addColorStop(0.75, '#' + base.getHexString()); gr.addColorStop(1, '#' + dark.getHexString());
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
    g.strokeStyle = '#e9b949'; g.lineWidth = 14; g.beginPath(); g.arc(c, c, c - 34, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(60,30,8,0.6)'; g.lineWidth = 3; g.beginPath(); g.arc(c, c, c - 44, 0, 7); g.stroke(); g.beginPath(); g.arc(c, c, c - 24, 0, 7); g.stroke();
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; g.fillStyle = '#f3d27a'; g.beginPath(); g.arc(c + Math.cos(a) * (c - 34), c + Math.sin(a) * (c - 34), 4, 0, 7); g.fill(); }
    // ستاره‌ی هشت‌پر: دو مربع روی هم
    const star = (r, fill, stroke) => { g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.72 : r; const x = c + Math.cos(a) * rr, y = c + Math.sin(a) * rr; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 6; g.stroke(); } };
    star(168, '#e9b949', '#7a4a14'); star(118, '#' + base.getHexString(), '#f6dc8c');
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.strokeStyle = 'rgba(122,74,20,0.8)'; g.lineWidth = 4; g.beginPath(); g.moveTo(c + Math.cos(a) * 60, c + Math.sin(a) * 60); g.lineTo(c + Math.cos(a) * 150, c + Math.sin(a) * 150); g.stroke(); }
    // ساییدگی نبرد
    for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(255,255,255,${0.05 + rnd() * 0.12})`; g.lineWidth = 1 + rnd() * 2; const x = rnd() * w, y = rnd() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 40, y + (rnd() - 0.5) * 12); g.stroke(); }
  });
}

// ---------- ماده‌ها ----------
const MAT = {};
const mat = (k, f) => MAT[k] || (MAT[k] = f());
const M = {
  steel: () => mat('steel', () => new THREE.MeshStandardMaterial({ color: '#b8c1c9', map: steelTex(), metalness: 0.78, roughness: 0.34 })),
  edge: () => mat('edge', () => new THREE.MeshStandardMaterial({ color: '#f7fbff', metalness: 0.9, roughness: 0.15 })),
  iron: () => mat('iron', () => new THREE.MeshStandardMaterial({ color: '#6c737b', metalness: 0.7, roughness: 0.48 })),
  gold: () => mat('gold', () => new THREE.MeshStandardMaterial({ color: '#e0ad48', metalness: 0.85, roughness: 0.3 })),
  leather: () => mat('leather', () => new THREE.MeshStandardMaterial({ map: leatherTex(), roughness: 0.78 })),
  wood: () => mat('wood', () => new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.62 })),
  lacquer: () => mat('lacquer', () => new THREE.MeshStandardMaterial({ color: '#4a2a14', roughness: 0.35, metalness: 0.1 })),
  bone: () => mat('bone', () => new THREE.MeshStandardMaterial({ color: '#efe4c8', roughness: 0.45 })),
  string: () => mat('string', () => new THREE.MeshStandardMaterial({ color: '#f4ecd6', roughness: 0.8 })),
  team: s => mat('team' + s, () => new THREE.MeshStandardMaterial({ color: TEAM[s].main, roughness: 0.5, metalness: 0.1 })),
  paint: s => mat('paint' + s, () => new THREE.MeshStandardMaterial({ map: shieldTex(s), roughness: 0.55, metalness: 0.15 })),
  gem: s => mat('gem' + s, () => new THREE.MeshStandardMaterial({ color: s ? '#ffb08a' : '#a8f4ff', emissive: s ? '#ff5a20' : '#38d6ff', emissiveIntensity: 1.1, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.92 }))
};

// تیغه‌ی خمیده: ستون فقرات (spine) و پهنای کاهنده، اکسترود با پخ
function curvedBlade(len, w0, curve, pow, thick) {
  const N = 22, sp = [], ed = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, x = curve * Math.pow(t, pow), y = len * t;
    const dx = curve * pow * Math.pow(Math.max(t, 1e-4), pow - 1), dy = len, l = Math.hypot(dx, dy);
    const w = t < 1 ? w0 * (1 - 0.55 * t) * Math.min(1, (1 - t) * 6 + 0.15) : 0;
    sp.push(new THREE.Vector2(x, y)); ed.push(new THREE.Vector2(x + dy / l * w, y - dx / l * w));
  }
  const s = new THREE.Shape([...sp, ...ed.slice(0, N).reverse()]);
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: thick * 0.45, bevelSize: thick * 0.4, bevelSegments: 1, curveSegments: 4 });
  g.translate(0, 0, -thick / 2); g.computeVertexNormals(); return g;
}

const B = {
  sword(add) {   // شمشیر خمیده‌ی ایرانی
    add(curvedBlade(0.72, 0.05, 0.13, 2.1, 0.012), M.steel(), -0.012, 0.09);
    add(new THREE.BoxGeometry(0.21, 0.026, 0.05), M.gold(), 0, 0.085);
    for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.021, 10, 8), M.gold(), s * 0.112, 0.085);
    add(new THREE.ConeGeometry(0.02, 0.06, 4), M.gold(), 0, 0.125);
    add(new THREE.CylinderGeometry(0.021, 0.024, 0.15, 12), M.leather(), 0, 0.0);
    add(new THREE.CylinderGeometry(0.02, 0.024, 0.06, 10), M.gold(), 0.012, -0.095, 0, 0, 0, 0.45);   // دسته‌ی خمیده‌ی تپانچه‌ای
    add(new THREE.SphereGeometry(0.026, 10, 8), M.gold(), 0.026, -0.125);
  },
  dagger(add) {   // خنجر خمیده‌ی عیار
    add(curvedBlade(0.3, 0.045, 0.085, 1.6, 0.01), M.steel(), -0.01, 0.055);
    add(new THREE.BoxGeometry(0.12, 0.022, 0.04), M.gold(), 0, 0.05);
    add(new THREE.CylinderGeometry(0.018, 0.022, 0.12, 10), M.bone(), 0, -0.01);
    for (const y of [-0.06, 0.035]) add(new THREE.CylinderGeometry(0.024, 0.024, 0.014, 10), M.gold(), 0, y);
    add(new THREE.SphereGeometry(0.028, 10, 8), M.gold(), 0, -0.08);
  },
  hammer(add) {   // پتک آهنگری کاوه
    add(new THREE.CylinderGeometry(0.026, 0.032, 0.74, 10), M.wood(), 0, 0.27);
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 10), M.leather(), 0, -0.02);
    add(new THREE.BoxGeometry(0.2, 0.12, 0.12), M.iron(), 0, 0.64);
    for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(0.072, 0.066, 0.07, 14), M.iron(), s * 0.125, 0.64, 0, 0, 0, Math.PI / 2); add(new THREE.CylinderGeometry(0.062, 0.062, 0.012, 14), M.steel(), s * 0.164, 0.64, 0, 0, 0, Math.PI / 2); }
    add(new THREE.BoxGeometry(0.06, 0.13, 0.13), M.steel(), 0, 0.64);
    add(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 10), M.iron(), 0, 0.565);
  },
  mil(add, s) {   // میل زورخانه: خراطی، نوارهای رنگ سپاه و طلا
    const prof = [[0.0, -0.1], [0.03, -0.1], [0.032, 0.0], [0.03, 0.08], [0.05, 0.16], [0.085, 0.3], [0.115, 0.46], [0.125, 0.56], [0.115, 0.64], [0.07, 0.69], [0, 0.7]].map(p => new THREE.Vector2(p[0], p[1]));
    add(new THREE.LatheGeometry(prof, 20), M.wood());
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 12), M.leather(), 0, -0.02);
    add(new THREE.TorusGeometry(0.069, 0.012, 6, 20), M.team(s), 0, 0.22, 0, Math.PI / 2);
    add(new THREE.TorusGeometry(0.108, 0.013, 6, 22), M.team(s), 0, 0.42, 0, Math.PI / 2);
    add(new THREE.TorusGeometry(0.098, 0.009, 6, 22), M.gold(), 0, 0.38, 0, Math.PI / 2);
    add(new THREE.TorusGeometry(0.12, 0.009, 6, 22), M.gold(), 0, 0.5, 0, Math.PI / 2);
  },
  staff(add, s) {   // عصای گره‌دار با بلور
    const pts = [[0, -0.12, 0], [0.012, 0.15, 0.01], [-0.01, 0.45, -0.008], [0.014, 0.75, 0.006], [0, 0.95, 0]].map(p => new THREE.Vector3(...p));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.024, 8), M.wood());
    for (const y of [0.3, 0.62]) add(new THREE.SphereGeometry(0.034, 8, 6), M.wood(), 0, y);
    add(new THREE.TorusGeometry(0.03, 0.008, 6, 14), M.gold(), 0, 0.93, 0, Math.PI / 2);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const c = new THREE.CatmullRomCurve3([new THREE.Vector3(Math.cos(a) * 0.02, 0.94, Math.sin(a) * 0.02), new THREE.Vector3(Math.cos(a) * 0.075, 1.0, Math.sin(a) * 0.075), new THREE.Vector3(Math.cos(a) * 0.05, 1.11, Math.sin(a) * 0.05)]); add(new THREE.TubeGeometry(c, 8, 0.011, 5), M.wood()); }
    const gem = add(new THREE.OctahedronGeometry(0.065, 0), M.gem(s), 0, 1.04); gem.scale.set(1, 1.5, 1); gem.userData.spin = 1;
  },
  shield(add, s) {   // سپر گرد: نقش خاتم، لبه‌ی فلزی، قبه‌ی فولادی، گل‌میخ
    const disk = new THREE.CylinderGeometry(0.28, 0.28, 0.036, 40, 1);
    add(disk, [M.wood(), M.paint(s), M.paint(s)], 0, 0, 0, Math.PI / 2);   // هر دو رو نقش‌دار (رو به هر سمتی که در دست باشد)
    add(new THREE.TorusGeometry(0.28, 0.02, 8, 48), M.steel());
    for (const z of [1, -1]) { const boss = add(new THREE.SphereGeometry(0.075, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.steel(), 0, 0, z * 0.018, z * Math.PI / 2); boss.scale.set(1, 0.6, 1); }
    add(new THREE.ConeGeometry(0.018, 0.05, 8), M.gold(), 0, 0, 0.06, Math.PI / 2);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add(new THREE.SphereGeometry(0.012, 8, 6), M.gold(), Math.cos(a) * 0.235, Math.sin(a) * 0.235, 0.02); }
  },
  bow(add, s, big) {   // کمان کامپوزیت ایرانی با سرهای برگشته
    const L = big ? 0.66 : 0.5;
    const P = [[0, -L * 1.04, -0.05], [0, -L, 0.0], [0, -L * 0.72, 0.12], [0, -L * 0.32, 0.19], [0, 0, 0.15], [0, L * 0.32, 0.19], [0, L * 0.72, 0.12], [0, L, 0.0], [0, L * 1.04, -0.05]].map(p => new THREE.Vector3(...p));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 48, 0.019, 7), M.lacquer());
    add(new THREE.CylinderGeometry(0.03, 0.03, 0.13, 12), M.leather(), 0, 0, 0.15);
    for (const y of [-0.075, 0.075]) add(new THREE.TorusGeometry(0.028, 0.007, 6, 14), M.gold(), 0, y, 0.15, Math.PI / 2);
    for (const k of [0.5, -0.5]) add(new THREE.TorusGeometry(0.021, 0.006, 6, 12), M.gold(), 0, k * L * 1.3, 0.165, Math.PI / 2);
    for (const sg of [-1, 1]) add(new THREE.SphereGeometry(0.02, 8, 6), M.bone(), 0, sg * L, 0.0);
    add(new THREE.CylinderGeometry(0.0045, 0.0045, L * 2, 4), M.string(), 0, 0, 0.0);
  }
};
B.bigbow = (add, s) => B.bow(add, s, true);

const TPL = {};
export function makeProp2(kind, side) {
  if (!B[kind]) return null;
  const key = kind + '|' + side;
  if (!TPL[key]) {
    const g = new THREE.Group();
    const add = (geo, m, x, y, z, rx, ry, rz) => { const o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.rotation.set(rx || 0, ry || 0, rz || 0); o.castShadow = true; g.add(o); return o; };
    B[kind](add, side); g.userData.hq = 1; TPL[key] = g;
  }
  return TPL[key].clone();
}
