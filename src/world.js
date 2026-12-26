// کارزار سه‌بعدی — جهان: باغ ایرانی، حوض، پل‌ها، برج‌ها و ارگ ایرانی (ساخته‌شده با کد)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon, toonify, addOutline } from './style3d.js';
import * as ART from './artimg.js';

export const TEAM = [
  { main: '#14a6a0', dark: '#0a5a5e', light: '#8ff0e6' },
  { main: '#c8393a', dark: '#6c1a1b', light: '#ffab98' }
];
const KZ = globalThis.KZ;
export const toX = x => x - KZ.AW / 2, toZ = y => y - KZ.AH / 2;

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function rnd(seed) { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- بافت‌ها ----------
export const TEX = {};
function imgTex(name, rep) { const t = new THREE.Texture(ART.get('tex', name)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8; t.needsUpdate = true; return t; }
function makeTextures() {
  TEX.brick = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#b06e3e'; g.fillRect(0, 0, w, h); const R = rnd(3);
    for (let y = 0, r = 0; y < h; y += 16, r++) for (let x = (r % 2) * 16 - 16; x < w; x += 32) {
      const v = 0.85 + R() * 0.3; g.fillStyle = `rgb(${190 * v | 0},${118 * v | 0},${70 * v | 0})`; g.fillRect(x + 1, y + 1, 30, 14);
    }
    g.fillStyle = 'rgba(80,40,15,.18)'; for (let i = 0; i < 400; i++) g.fillRect(R() * w, R() * h, 2, 2);
  }, [2, 2]);
  TEX.tile = canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#137c8b'; g.fillRect(0, 0, w, h);
    for (let x = 16; x < w; x += 32) {
      g.fillStyle = '#f4ecd4'; g.beginPath(); g.moveTo(x, 8); g.lineTo(x + 12, 32); g.lineTo(x, 56); g.lineTo(x - 12, 32); g.closePath(); g.fill();
      g.fillStyle = '#1f4f9c'; g.beginPath(); g.arc(x, 32, 5, 0, 7); g.fill();
      g.fillStyle = '#e9b949'; g.beginPath(); g.arc(x + 16, 32, 4, 0, 7); g.fill();
    }
    g.fillStyle = '#e9b949'; g.fillRect(0, 0, w, 4); g.fillRect(0, h - 4, w, 4);
  }, [4, 1]);
  TEX.stone = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#d8ccb0'; g.fillRect(0, 0, w, h); const R = rnd(9);
    for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 48) { const v = 0.9 + R() * 0.15; g.fillStyle = `rgb(${216 * v | 0},${204 * v | 0},${176 * v | 0})`; g.fillRect(x + 2, y + 2, 44, 28); }
  }, [1, 1]);
  if (ART.has('tex', 'tile')) TEX.tile = imgTex('tile', [4, 1]);
  if (ART.has('tex', 'stone')) TEX.stone = imgTex('stone', [1, 1]);
  TEX.dome = canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7fe8e4'); gr.addColorStop(1, '#0d6f7a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3;
    for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.fillStyle = 'rgba(233,185,73,.9)'; for (let y = 24; y < h; y += 48) for (let x = 16; x < w; x += 32) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  }, [1, 1]);
}

function waterTex() {
  return canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#26c2cf'); gr.addColorStop(0.5, '#1aa7bb'); gr.addColorStop(1, '#24bccb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const R = rnd(5); g.lineJoin = 'round';
    for (let i = 0; i < 60; i++) {
      const x = R() * w, y = R() * h, r = 9 + R() * 15, pts = []; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + R() * 0.4, rr = r * (0.7 + R() * 0.5); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      g.strokeStyle = 'rgba(225,255,255,' + (0.25 + R() * 0.3) + ')'; g.lineWidth = 1.6 + R() * 2;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(x + dx + p[0], y + dy + p[1]) : g.moveTo(x + dx + p[0], y + dy + p[1])); g.closePath(); g.stroke(); }
    }
  }, [3, 0.6]);
}
// ---------- زمین باغ (نقاشی‌شده با کد) ----------
function rrect(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
function paintGrass(g, W, H, R, dark) {
  const base = dark ? ['#3f8a2e', '#46932f'] : ['#5db53a', '#66bf41'];
  for (let y = 0; y < H; y += 128) { g.fillStyle = base[(y / 128) % 2]; g.fillRect(0, y, W, 128); }
  for (let i = 0; i < W * H / 9000; i++) {
    const x = R() * W, y = R() * H, r = 30 + R() * 110, lt = R() < 0.55;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, lt ? 'rgba(190,240,110,.17)' : 'rgba(20,80,20,.15)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  g.lineCap = 'round';
  for (let i = 0; i < W * H / 170; i++) {
    const x = R() * W, y = R() * H, l = 4 + R() * 8, a = -1.57 + (R() - 0.5) * 1.0, c = R();
    g.strokeStyle = c < 0.4 ? 'rgba(30,95,25,.45)' : c < 0.82 ? 'rgba(125,205,70,.5)' : 'rgba(210,248,145,.6)';
    g.lineWidth = 1.5 + R() * 1.2; g.beginPath(); g.moveTo(x, y);
    g.quadraticCurveTo(x + 2.5, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let i = 0; i < W * H / 9000; i++) {
    const x = R() * W, y = R() * H, col = ['#fff8e8', '#ffe066', '#ffc0dc', '#ffffff'][(R() * 4) | 0];
    g.fillStyle = col; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.26) * 2.6, y + Math.sin(k * 1.26) * 2.6, 1.9, 0, 7); g.fill(); }
    g.fillStyle = '#e9a020'; g.beginPath(); g.arc(x, y, 1.4, 0, 7); g.fill();
  }
}
// تصویر بافت (هوش مصنوعی) را آینه‌ای ۲×۲ می‌کند تا درز تکرار دیده نشود
function mirrorPat(g, img, scale) {
  const w = img.width, h = img.height, c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const x = c.getContext('2d');
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { x.save(); x.translate(sx < 0 ? w * 2 : 0, sy < 0 ? h * 2 : 0); x.scale(sx, sy); x.drawImage(img, 0, 0); x.restore(); }
  const p = g.createPattern(c, 'repeat'); if (p.setTransform) p.setTransform(new DOMMatrix().scale(scale)); return p;
}

// نقشه‌ی نرمال از روی همان نقاشی زمین: آجرها، لبه‌ها و چمن زیر آفتاب برجسته دیده می‌شوند
function normalFromCanvas(src, strength) {
  const w = src.width, h = src.height, sd = src.getContext('2d').getImageData(0, 0, w, h).data, H = new Float32Array(w * h);
  for (let i = 0, j = 0; i < H.length; i++, j += 4) H[i] = (sd[j] * 0.3 + sd[j + 1] * 0.59 + sd[j + 2] * 0.11) / 255;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const cx = c.getContext('2d'), out = cx.createImageData(w, h), o = out.data;
  for (let y = 0; y < h; y++) {
    const y0 = y > 0 ? y - 1 : y, y1 = y < h - 1 ? y + 1 : y;
    for (let x = 0; x < w; x++) {
      const x0 = x > 0 ? x - 1 : x, x1 = x < w - 1 ? x + 1 : x;
      const dx = (H[y0 * w + x1] + 2 * H[y * w + x1] + H[y1 * w + x1]) - (H[y0 * w + x0] + 2 * H[y * w + x0] + H[y1 * w + x0]);
      const dy = (H[y1 * w + x0] + 2 * H[y1 * w + x] + H[y1 * w + x1]) - (H[y0 * w + x0] + 2 * H[y0 * w + x] + H[y0 * w + x1]);
      let nx = -dx * strength, ny = dy * strength, nz = 1; const l = 1 / Math.hypot(nx, ny, nz); nx *= l; ny *= l; nz *= l;
      const k = (y * w + x) * 4; o[k] = (nx * 0.5 + 0.5) * 255; o[k + 1] = (ny * 0.5 + 0.5) * 255; o[k + 2] = (nz * 0.5 + 0.5) * 255; o[k + 3] = 255;
    }
  }
  cx.putImageData(out, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t;
}
function groundTexture() {
  const S = 96, k = S / 64, W = KZ.AW * S, H = KZ.AH * S; // وضوح ۱٫۵ برابر برای زمین تیز
  return canvasTex(W, H, (g) => {
    const R = rnd(1405);
    if (ART.has('tex', 'grass')) {
      // چمن نقاشی‌شده: پایه‌ی یکدست، لکه‌های بزرگ نور و سایه، بافت برگ خیلی ملایم؛ گل فقط چند دسته کنار دیوار و باغچه
      g.fillStyle = '#5e9c42'; g.fillRect(0, 0, W, H);
      const R2 = rnd(77), soft = (x, y, r, c) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
      g.globalAlpha = 0.34; g.fillStyle = mirrorPat(g, ART.get('tex', 'grass'), 0.95 * k); g.fillRect(0, 0, W, H); g.globalAlpha = 1;
      g.fillStyle = 'rgba(92,156,66,.40)'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 70; i++) soft(R2() * W, R2() * H, (1.2 + R2() * 2.4) * S, R2() < 0.55 ? 'rgba(156,196,92,.30)' : 'rgba(34,98,62,.30)');
      g.lineCap = 'round';
      for (let c = 0; c < 420; c++) { // دسته‌های چمن: چند تیغه‌ی کشیده با ته تیره و نوک روشن
        const cx = R2() * W, cy = R2() * H, n = 5 + (R2() * 5 | 0), up = R2() < 0.5;
        for (let b = 0; b < n; b++) { const x = cx + (R2() - 0.5) * 34 * k, y = cy + (R2() - 0.5) * 16 * k, l = (9 + R2() * 11) * k, dx = (R2() - 0.5) * 12 * k; g.strokeStyle = up ? 'rgba(172,208,108,.36)' : 'rgba(34,92,48,.30)'; g.lineWidth = (2 + R2() * 1.6) * k; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dx * 0.2, y - l * 0.6, x + dx, y - l); g.stroke(); }
      }
      const spots = []; for (let i = 0; i < 26; i++) { const e = R2(); spots.push(e < 0.7 ? [(R2() < 0.5 ? 0.35 + R2() * 0.6 : KZ.AW - 0.95 + R2() * 0.6), R2() * KZ.AH] : [R2() * KZ.AW, R2() < 0.5 ? 0.5 + R2() * 1.2 : KZ.AH - 1.7 + R2() * 1.2]); }
      for (const [sx, sy] of spots) { const col = ['#ffffff', '#ffe27a', '#ffb7d2'][(R2() * 3) | 0]; for (let q = 0; q < 5; q++) { const x = (sx + (R2() - 0.5) * 0.9) * S, y = (sy + (R2() - 0.5) * 0.9) * S, r = (2.6 + R2() * 1.2) * k; g.fillStyle = 'rgba(20,70,20,.35)'; g.beginPath(); g.arc(x + 1.5 * k, y + 2.5 * k, r * 2, 0, 7); g.fill(); g.fillStyle = col; for (let m = 0; m < 5; m++) { g.beginPath(); g.arc(x + Math.cos(m * 1.257) * r, y + Math.sin(m * 1.257) * r, r * 0.82, 0, 7); g.fill(); } g.fillStyle = '#f0a020'; g.beginPath(); g.arc(x, y, r * 0.6, 0, 7); g.fill(); } }
    }
    else paintGrass(g, W, H, R);
    const B = KZ.BR, rects = [[B[0] - 1, 4.5, 2, KZ.AH - 9], [B[1] - 1, 4.5, 2, KZ.AH - 9], [B[0] - 1, 5.6, B[1] - B[0] + 2, 1.8], [B[0] - 1, KZ.AH - 7.4, B[1] - B[0] + 2, 1.8], [8, 0.3, 2, 5.8], [8, KZ.AH - 6.1, 2, 5.8]];
    // سایه‌ی نرم دور مسیر روی چمن
    g.save(); g.shadowColor = 'rgba(15,45,8,.6)'; g.shadowBlur = 26 * k; g.fillStyle = '#7a6040';
    for (const [x, y, w, h] of rects) { rrect(g, (x - 0.14) * S, (y - 0.14) * S, (w + 0.28) * S, (h + 0.28) * S, 12); g.fill(); }
    g.restore();
    // لبه‌ی سنگی کرم
    for (const [x, y, w, h] of rects) { g.fillStyle = '#efe2c2'; rrect(g, (x - 0.14) * S, (y - 0.14) * S, (w + 0.28) * S, (h + 0.28) * S, 12); g.fill(); g.strokeStyle = 'rgba(120,90,50,.45)'; g.lineWidth = 2; g.stroke(); }
    // آجرفرش حصیری با رنگ‌های گرم متنوع و لبه‌ی برجسته
    for (const [x, y, w, h] of rects) {
      g.save(); rrect(g, x * S, y * S, w * S, h * S, 6); g.clip();
      g.fillStyle = '#8c5530'; g.fillRect(x * S, y * S, w * S, h * S);
      const q = S / 2;
      if (ART.has('tex', 'path')) { g.fillStyle = mirrorPat(g, ART.get('tex', 'path'), 0.27 * k); g.fillRect(x * S, y * S, w * S, h * S); g.fillStyle = 'rgba(240,214,170,.34)'; g.fillRect(x * S, y * S, w * S, h * S); } else for (let yy = Math.floor(y * 2) / 2; yy < y + h; yy += 0.5) for (let xx = Math.floor(x * 2) / 2; xx < x + w; xx += 0.5) {
        const hz = ((Math.round(xx * 2) + Math.round(yy * 2)) % 2) === 0, px = xx * S, py = yy * S;
        for (let k = 0; k < 2; k++) {
          const v = 0.82 + R() * 0.3, bx = hz ? px + 1.5 : px + k * q / 2 + 1.5, by = hz ? py + k * q / 2 + 1.5 : py + 1.5, bw = hz ? q - 3 : q / 2 - 3, bh = hz ? q / 2 - 3 : q - 3;
          g.fillStyle = `rgb(${226 * v | 0},${150 * v | 0},${92 * v | 0})`; rrect(g, bx, by, bw, bh, 3); g.fill();
          g.fillStyle = 'rgba(255,235,200,.28)'; g.fillRect(bx + 1, by + 1, bw - 2, 2.2);
          g.fillStyle = 'rgba(70,30,10,.22)'; g.fillRect(bx + 1, by + bh - 2.4, bw - 2, 2.2);
        }
      }
      // سایش وسط مسیر
      const cx = (x + w / 2) * S, cy = (y + h / 2) * S, wr = Math.max(w, h) * S * 0.6;
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, wr); gr.addColorStop(0, 'rgba(255,230,180,.16)'); gr.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = gr; g.fillRect(x * S, y * S, w * S, h * S);
      g.restore();
    }
    // جای باغچه‌ها (زیر بوته‌های سه‌بعدی): خاک تیره
    for (const [x, y, w, h] of BEDS) { g.save(); g.shadowColor = 'rgba(10,30,5,.6)'; g.shadowBlur = 18; g.fillStyle = '#4a3420'; rrect(g, (x - 0.12) * S, (y - 0.12) * S, (w + 0.24) * S, (h + 0.24) * S, 10); g.fill(); g.restore(); }
    g.setLineDash([14, 10]); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 3; g.strokeRect(0.15 * S, (KZ.P1 + 0.55) * S, (KZ.AW - 0.3) * S, (KZ.AH - KZ.P1 - 0.7) * S); g.setLineDash([]);
  });
}
const BEDS = [[5.6, 9, 2.4, 3.2], [10, 9, 2.4, 3.2], [5.6, 32 - 12.2, 2.4, 3.2], [10, 32 - 12.2, 2.4, 3.2]];
// باغچه‌ی برجسته: لبه‌ی سنگی، پرچین کوتاه، بوته و گل‌های رنگی (همه با نمونه‌سازی برای سرعت)
function buildBeds(scene) {
  const curbs = new THREE.Group(), R = rnd(77);
  // برگ: کره‌ی ناصاف با رنگ رأس (ته تیره، سر روشن) → حجم نرم بی‌نیاز به بافت
  const leaf = new THREE.IcosahedronGeometry(1, 2);
  { const p = leaf.attributes.position, v = new THREE.Vector3(), c = []; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const h = Math.sin(v.x * 9.3 + v.y * 4.1) * Math.cos(v.z * 8.7 - v.y * 5.9); v.multiplyScalar(0.92 + 0.12 * h); p.setXYZ(i, v.x, v.y, v.z); const t = Math.min(1, Math.max(0, v.y * 0.55 + 0.45 + h * 0.18)); c.push(0.34 + 0.66 * t, 0.40 + 0.60 * t, 0.42 + 0.5 * t); } leaf.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); leaf.computeVertexNormals(); }
  // گل سرخ: گوی کوچک با دو حلقه گلبرگ (رنگ رأس: دل تیره‌تر)
  const rose = new THREE.SphereGeometry(1, 10, 7); { const p = rose.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), w = 1 + 0.16 * Math.sin(a * 5 + r * 6); p.setXYZ(i, x * w, y * 0.72 - (r < 0.4 ? 0.12 : 0), z * w); const t = Math.min(1, r * 0.6 + 0.45); c.push(t, t * 0.92, t * 0.95); } rose.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); rose.computeVertexNormals(); }
  const leafM = toon(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true }), 1), roseM = toon(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true }), 1);
  const nL = BEDS.length * 110, nR = BEDS.length * 90, L = new THREE.InstancedMesh(leaf, leafM, nL), F = new THREE.InstancedMesh(rose, roseM, nR);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler(), col = new THREE.Color(); let il = 0, ir = 0;
  const put = (x, y, z, sx, sy, sz, h, st, l) => { if (il >= nL) return; m4.compose(v.set(x, y, z), q.setFromEuler(e.set(0, R() * 6.28, 0)), s.set(sx, sy, sz)); L.setMatrixAt(il, m4); L.setColorAt(il++, col.setHSL(h, st, l)); };
  BEDS.forEach(([x, y, w, h], bi) => {
    const cx = toX(x + w / 2), cz = toZ(y + h / 2);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(w + 0.34, 0.26, h + 0.34), M.rim); curb.position.set(cx, 0.1, cz); curbs.add(curb);
    const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.1, h + 0.36), M.tile); band.position.set(cx, 0.1, cz); curbs.add(band);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.06, h + 0.04), M.soil); soil.position.set(cx, 0.22, cz); curbs.add(soil);
    // پرچین شمشاد کوتاه و یکدست دور باغچه
    const nx = 8, nz = 11, hw = w / 2 - 0.16, hh = h / 2 - 0.16;
    for (let i = 0; i < nx; i++) for (const k of [-1, 1]) put(cx - hw + 2 * hw * i / (nx - 1), 0.34, cz + k * hh, 0.21, 0.2, 0.19, 0.33 + R() * 0.02, 0.5, 0.27 + R() * 0.03);
    for (let i = 1; i < nz - 1; i++) for (const k of [-1, 1]) put(cx + k * hw, 0.34, cz - hh + 2 * hh * i / (nz - 1), 0.19, 0.2, 0.21, 0.33 + R() * 0.02, 0.5, 0.27 + R() * 0.03);
    // نقش باغ ایرانی: ردیف‌های منظم گل؛ حلقه‌ی بیرونی یک رنگ، میانه رنگ دیگر
    const outer = bi % 3 === 0 ? '#ff5d8f' : '#f0304e', inner = bi % 3 === 0 ? '#ffe9ef' : '#ffc93c', gx = 4, gz = 6;
    for (let a = 0; a < gx; a++) for (let b = 0; b < gz; b++) {
      const px = cx + (a - (gx - 1) / 2) * 0.46 + (R() - 0.5) * 0.07, pz = cz + (b - (gz - 1) / 2) * 0.46 + (R() - 0.5) * 0.07, edge = a === 0 || b === 0 || a === gx - 1 || b === gz - 1, up = edge ? 0 : 0.09;
      put(px, 0.34 + up, pz, 0.27, 0.23, 0.27, 0.27 + R() * 0.03, 0.55, 0.36 + R() * 0.05);
      const n = 2 + (R() < 0.6 ? 1 : 0), a0 = R() * 6.28;
      for (let k = 0; k < n && ir < nR; k++) { const an = a0 + k * 6.28 / n, r = 0.12; m4.compose(v.set(px + Math.cos(an) * r, 0.53 + up + R() * 0.03, pz + Math.sin(an) * r), q.setFromEuler(e.set((R() - 0.5) * 0.5, R() * 6.28, (R() - 0.5) * 0.5)), s.setScalar(0.082 + R() * 0.022)); F.setMatrixAt(ir, m4); F.setColorAt(ir++, col.set(edge ? outer : inner).multiplyScalar(0.92 + R() * 0.12)); }
    }
  });
  L.count = il; F.count = ir; L.castShadow = true; L.receiveShadow = true;
  stylize(shadowAll(curbs)); scene.add(curbs, L, F);
}

// ---------- سازه‌ها ----------
const M = {};
function mats() {
  M.brick = new THREE.MeshStandardMaterial({ map: TEX.brick, roughness: 0.9 });
  M.tile = new THREE.MeshStandardMaterial({ map: TEX.tile, roughness: 0.4, metalness: 0.05 });
  M.stone = new THREE.MeshStandardMaterial({ map: TEX.stone, roughness: 0.85 });
  M.dome = new THREE.MeshStandardMaterial({ map: TEX.dome, roughness: 0.25, metalness: 0.15 });
  M.gold = new THREE.MeshStandardMaterial({ color: '#e9b949', roughness: 0.3, metalness: 0.8 });
  M.wood = new THREE.MeshStandardMaterial({ color: '#5a3a1c', roughness: 0.9 });
  M.dark = new THREE.MeshStandardMaterial({ color: '#2a1608', roughness: 1 });
  M.rim = new THREE.MeshStandardMaterial({ color: '#efe4c8', roughness: 0.7 });
  { // سرو: بافت شاخ‌وبرگ لایه‌لایه (کپه‌های نوک‌دار با سایه‌روشن) + نقشه‌ی برجستگی
    const R = rnd(31), cyTex = canvasTex(128, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4aa552'); gr.addColorStop(0.55, '#2c7d3a'); gr.addColorStop(1, '#17502a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 190; i++) {
        const x = R() * w, y = R() * h, r = 11 + R() * 9, t = y / h, l = 0.85 - t * 0.35 + (R() - 0.5) * 0.18;
        for (const dx of [-w, 0, w]) {
          const cx = x + dx, rg = g.createRadialGradient(cx - r * 0.3, y - r * 0.45, r * 0.1, cx, y, r);
          rg.addColorStop(0, `hsl(${100 + R() * 18},${58 + R() * 12}%,${Math.round(56 * l + 8)}%)`); rg.addColorStop(0.6, `hsl(120,52%,${Math.round(32 * l + 4)}%)`); rg.addColorStop(1, 'rgba(14,52,26,0.4)');
          g.fillStyle = rg; g.beginPath(); g.moveTo(cx - r, y - r * 0.2); g.quadraticCurveTo(cx - r * 0.6, y - r * 1.1, cx, y - r * 1.25); g.quadraticCurveTo(cx + r * 0.6, y - r * 1.1, cx + r, y - r * 0.2); g.quadraticCurveTo(cx, y + r * 0.75, cx - r, y - r * 0.2); g.fill();
        }
      }
    }, [1, 1.5]);
    const cm = toon(new THREE.MeshStandardMaterial({ color: '#ffffff', map: cyTex }), 1.0);
    try { cm.normalMap = normalFromCanvas(cyTex.image, 2.6); cm.normalMap.wrapS = cm.normalMap.wrapT = THREE.RepeatWrapping; cm.normalMap.repeat.set(1, 1.5); cm.normalScale.set(1.2, 1.2); cm.needsUpdate = true; } catch (e) { }
    M.cypress = cm;
  }
  M.soil = new THREE.MeshStandardMaterial({ color: '#4a3420', roughness: 1 });
  M.team = TEAM.map(t => new THREE.MeshStandardMaterial({ color: t.main, roughness: 0.6, side: THREE.DoubleSide }));
}
function shadowAll(o) { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; }
export function stylize(o, w) { toonify(o, 1.12); return o; }   // دورخط سیاه از سازه‌ها برداشته شد: شکل را نور و سایه می‌سازد

function crenels(r, y, n, size) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const b = new THREE.Mesh(new THREE.BoxGeometry(size, size * 1.1, size * 0.7), M.brick); b.position.set(Math.cos(a) * r, y, Math.sin(a) * r); b.rotation.y = -a; g.add(b); }
  return g;
}
export function makeFlag(side, h) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, h, 6), M.wood); pole.position.y = h / 2; g.add(pole);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), M.gold); ball.position.y = h; g.add(ball);
  const geo = new THREE.PlaneGeometry(0.8, 0.45, 8, 2); geo.translate(0.4, 0, 0);
  const cloth = new THREE.Mesh(geo, M.team[side]); cloth.position.y = h - 0.3; g.add(cloth);
  g.userData.cloth = cloth; g.userData.base = geo.attributes.position.array.slice();
  return g;
}
export function waveFlag(f, t) {
  const p = f.userData.cloth.geometry.attributes.position, b = f.userData.base;
  for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.array[i * 3 + 2] = Math.sin(t * 5 + x * 5) * 0.08 * x; }
  p.needsUpdate = true;
}

// ---------- بناهای KayKit (CC0، Kay Lousberg) با رنگ‌آمیزی ایرانی: سنگ گرم کاهگلی، آبیِ تیم ← فیروزه‌ای ----------
let KK = null;
export function setKK(a) { if (/[?&]old=1/.test(location.search)) return; KK = a && a.kk_tower_A_blue ? a : null; }
const kkMats = new Map();
function kkMat(src) {
  if (kkMats.has(src.name)) return kkMats.get(src.name);
  let m = src;
  if (src.map && src.map.image) {
    const img = src.map.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i], gg = p[i + 1], b = p[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
      if (b > r + 25 && b >= gg) { const l = (r + gg + b) / 3; p[i] = l * 0.25; p[i + 1] = Math.min(255, l * 1.25 + 30); p[i + 2] = Math.min(255, l * 1.1 + 20); } // آبی → فیروزه‌ای
      else if (mx - mn < 22) { p[i] = Math.min(255, r * 1.12 + 46); p[i + 1] = Math.min(255, gg * 1.06 + 34); p[i + 2] = Math.min(255, b * 0.9 + 18); } // سنگ خاکستری → سنگ روشن گرم
    }
    g.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.wrapS = src.map.wrapS; t.wrapT = src.map.wrapT; t.magFilter = src.map.magFilter; t.minFilter = src.map.minFilter;
    m = src.clone(); m.map = t;
  }
  kkMats.set(src.name, m); return m;
}
export function kkObj(key) {
  const a = KK && KK[key]; if (!a) return null;
  const o = a.scene.clone(true); o.traverse(c => { if (c.isMesh) c.material = kkMat(c.material); }); return o;
}
export function hasKK() { return !!KK; }
// ---------- سازه‌های نقاشی‌گونه (Hunyuan3D-2 از روی طرح مفهومی): models/b_tower.glb و b_citadel.glb ----------
let BLD = null;
export function setBLD(a) { if (/[?&]old=1/.test(location.search)) return; BLD = a && a.b_tower && a.b_citadel ? a : null; }
const bldMats = new Map();
// سپاه سرخ: کاشی و گنبد فیروزه‌ای بافت → لاجوردی/سرخ؛ سپاه فیروزه‌ای دست‌نخورده
function bldMat(src, side, kashi) {
  const key = src.uuid + '|' + side + (kashi ? '|k' : ''); if (bldMats.has(key)) return bldMats.get(key);
  const m = src.clone(); m.roughness = 0.78; m.metalness = 0.02;
  if (side && src.map && src.map.image) {
    const img = src.map.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const r = p[i], gg = p[i + 1], b = p[i + 2];
      if (gg > r + 18 && b > r + 10) { const l = (gg + b) / 2, k = Math.min(1, (Math.min(gg, b) - r) / 60); p[i] = r + (Math.min(255, l * 1.12) - r) * k; p[i + 1] = gg + (l * 0.28 - gg) * k; p[i + 2] = b + (l * 0.3 - b) * k; }
    }
    g.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = src.map.flipY; t.anisotropy = 8; m.map = t;
  }
  if (m.map) { m.map.anisotropy = 8; if (m.emissive) { m.emissive.setScalar(1); m.emissiveMap = m.map; m.emissiveIntensity = 0.1; } }
  if (!kashi) { // درخت و سنگ: سبز شاداب به‌جای زیتونی کدر
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 c = pow(diffuseColor.rgb, vec3(0.74)); float gr = smoothstep(-0.02, 0.08, c.g - c.b) * smoothstep(0.10, 0.0, c.r - c.g); float lt = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(c * vec3(1.04, 1.0, 0.95), mix(vec3(0.05, 0.20, 0.10), vec3(0.36, 0.62, 0.20), smoothstep(0.15, 0.85, lt)), gr * 0.85); diffuseColor.rgb = clamp(c, 0.0, 1.0); }`); };
    m.customProgramCacheKey = () => 'nat1'; m.needsUpdate = true;
  }
  if (kashi) { // گنبد و کاشی سپاه: شبکه‌ی لوزی کاشی با بند زرین (به‌جای سطح صاف پلاستیکی)
    const red = side ? 1 : 0;
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKW;').replace('#include <project_vertex>', '#include <project_vertex>\nvKW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKW;').replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 c0 = diffuseColor.rgb; float tm0 = 1.0 - ${red ? 'step(1.8 * c0.g, c0.r) * step(1.8 * c0.b, c0.r) * step(0.18, c0.r)' : 'step(c0.r + 0.06, c0.g) * step(c0.r + 0.03, c0.b)'}; diffuseColor.rgb = mix(c0, clamp(pow(c0, vec3(0.70)) * vec3(1.10, 0.97, 0.84), 0.0, 1.0), tm0); vec3 c = c0; float tm = ${red ? 'step(1.8 * c.g, c.r) * step(1.8 * c.b, c.r) * step(0.18, c.r)' : 'step(c.r + 0.06, c.g) * step(c.r + 0.03, c.b)'};
  vec2 q = vec2(vKW.x + vKW.z, vKW.y * 1.7) * 2.4; float l = min(abs(fract(q.x + q.y) - 0.5), abs(fract(q.x - q.y) - 0.5));
  float ln = 1.0 - smoothstep(0.025, 0.06, l); vec2 cc = fract(vec2(q.x + q.y, q.x - q.y)) - 0.5; float dot0 = 1.0 - smoothstep(0.1, 0.32, length(cc));
  vec3 gold = vec3(0.93, 0.76, 0.36); c = mix(c * 0.86, c * 1.1 + 0.03, dot0); c = mix(c, gold * 0.92, ln * 0.6);
  diffuseColor.rgb = mix(diffuseColor.rgb, c, tm); }`);
    };
    m.customProgramCacheKey = () => 'kashi' + red; m.needsUpdate = true;
  }
  bldMats.set(key, m); return m;
}
// سازه‌ی نقاشی‌گونه‌ی دیگر (مثل سربازخانه) با همان رنگ‌آمیزی سپاه؛ اگر مدلش نیامده null
export function bldBuilding(key, side) { return BLD && BLD[key] ? bldObj(key, side) : null; }
function bldObj(key, side) { const o = BLD[key].scene.clone(true); o.traverse(c => { if (c.isMesh) { c.material = bldMat(c.material, side, 1); c.castShadow = true; c.receiveShadow = true; } }); return o; }
// بلندترین سطح تخت نزدیک نقطه (برای جای کماندار روی بام)
function flatTop(o, x, z) {
  o.updateMatrixWorld(true); const rc = new THREE.Raycaster(new THREE.Vector3(x, 40, z), new THREE.Vector3(0, -1, 0));
  const h = rc.intersectObject(o, true).find(h => h.face && Math.abs(h.face.normal.clone().transformDirection(h.object.matrixWorld).y) > 0.7);
  return h ? h.point.y : null;
}
// گنبد برج از دوربین بالا مثل کاسه دیده می‌شد و کماندار را می‌پوشاند: وجه‌های گنبد (بالای کنگره و درون حلقه‌ی دیوار) حذف و کف سنگی جایش
const domeCut = new Map(); let capMat = null;
function cutDome(o, yK, rK) {
  const box = new THREE.Box3().setFromObject(o), H = box.max.y - box.min.y, cy = box.min.y + H * yK, cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2, R = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2 * rK;
  o.traverse(m => {
    if (!m.isMesh || !m.geometry.index) return; let g = domeCut.get(m.geometry.uuid);
    if (!g) {
      g = m.geometry.clone(); const p = g.attributes.position, idx = g.index.array, keep = [];
      for (let i = 0; i < idx.length; i += 3) { let dome = true; for (let k = 0; k < 3 && dome; k++) { const v = idx[i + k]; dome = p.getY(v) > cy && Math.hypot(p.getX(v) - cx, p.getZ(v) - cz) < R; } if (!dome) keep.push(idx[i], idx[i + 1], idx[i + 2]); }
      g.setIndex(keep); domeCut.set(m.geometry.uuid, g);
    }
    m.geometry = g;
  });
  return { box, H, cx, cz, half: Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2 };
}
function bTower(side) {
  const g = new THREE.Group(), o = bldObj('b_tower', side), c = cutDome(o, 0.62, 0.54);
  const S = 3.3 / (c.half * 2); o.scale.setScalar(S); o.rotation.y = side ? Math.PI : 0; g.add(o);
  const f = side ? -1 : 1, H = c.H * S, capY = c.box.min.y * S + H * 0.655, pr = c.half * 0.62 * S;
  if (!capMat) { capMat = M.stone.clone(); capMat.color = new THREE.Color('#e8d4ae'); capMat.roughness = 0.9; }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr, 0.08, 20), capMat); cap.position.set(0, capY - 0.04, 0); cap.receiveShadow = true; g.add(cap);
  g.userData.topY = capY; g.userData.archerAt = new THREE.Vector3(0, capY, 0.12 * f);
  const flag = makeFlag(side, 1.2); flag.position.set(-pr * 0.75, capY, -pr * 0.6 * f); g.add(flag); g.userData.flag = flag;
  return g;
}
function bCitadel(side) {
  const g = new THREE.Group(), o = bldObj('b_citadel', side);
  const b = new THREE.Box3().setFromObject(o), sz = b.getSize(new THREE.Vector3()), S = 4.5 / Math.max(sz.x, sz.z);
  o.scale.setScalar(S); o.rotation.y = side ? Math.PI : 0; g.add(o);
  const H = sz.y * S; g.userData.topY = H * 0.45; g.userData.kkH = H;
  const flag = makeFlag(side, 1.5); flag.position.set(0, H - 0.05, 0); g.add(flag); g.userData.flag = flag;
  return g;
}
// ---------- طبیعت نقاشی‌گونه (Hunyuan3D-2 از طرح‌های مفهومی): models/t_*.glb، همه با نمونه‌سازی (یک فراخوان رسم برای هر نوع) ----------
const DECOS = [];
// فقط درخت و سنگی که در قاب همین دوربین است رسم شود (دوربین نبرد ثابت است)
export function cullDeco(camera, bar) { // bar: سهم نوار کارت‌ها از پایین صفحه
  const lo = -1.02 + 2 * (bar || 0);
  camera.updateMatrixWorld(); camera.updateProjectionMatrix(); const v = new THREE.Vector3();
  for (const im of DECOS) {
    const A = im.userData.all, T = im.instanceMatrix.array; let n = 0;
    im.userData.spots.forEach(([x, z, h], i) => {
      let see = false; for (const [dx, dy] of [[0, 0], [0, h], [-h * 0.6, h * 0.6], [h * 0.6, h * 0.6]]) { v.set(x + dx, dy, z).project(camera); if (v.z < 1 && Math.abs(v.x) < 1.04 && v.y < 1 && v.y > lo) { see = true; break; } }
      if (see) { for (let k = 0; k < 16; k++) T[n * 16 + k] = A[i * 16 + k]; n++; }
    });
    im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true;
  }
}
// ادغام سازه‌های ثابت هم‌ماده در یک هندسه: صدها فراخوان رسم → چند ده
export function plainGeo(src) { let g = src.index ? src.toNonIndexed() : src.clone(); for (const a in g.attributes) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); g.morphAttributes = {}; for (const a in g.attributes) if (!(g.attributes[a].array instanceof Float32Array) || g.attributes[a].isInterleavedBufferAttribute) { const A = g.attributes[a], n = A.itemSize, f = new Float32Array(A.count * n); for (let i = 0; i < A.count; i++) for (let j = 0; j < n; j++) f[i * n + j] = A.getComponent(i, j); g.setAttribute(a, new THREE.BufferAttribute(f, n)); } return g; }
function mergeStatic(scene, skip) {
  scene.updateMatrixWorld(true); const by = new Map();
  scene.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || skip.has(o) || skip.has(o.parent) || !o.visible || Array.isArray(o.material) || o.material.transparent || o.children.length || !o.userData || o.userData.live) return; if (!o.geometry.attributes.uv || !o.geometry.attributes.normal) return; const k = o.material.uuid + (o.receiveShadow ? 1 : 0); if (!by.has(k)) by.set(k, []); by.get(k).push(o); });
  for (const L of by.values()) {
    if (L.length < 2) continue;
    const gs = L.map(o => plainGeo(o.geometry).applyMatrix4(o.matrixWorld));
    let m; try { m = mergeGeometries(gs); } catch (e) { m = null; } if (!m) continue;
    const M0 = new THREE.Mesh(m, L[0].material); M0.receiveShadow = L[0].receiveShadow; for (const o of L) o.parent.remove(o); scene.add(M0);
  }
}
function decoInst(scene, a, list) {
  if (!a || !list.length) return;
  const src = a.scene; src.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(src), H = Math.max(0.01, box.max.y - box.min.y);
  const off = new THREE.Matrix4().makeTranslation(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  src.traverse(me => {
    if (!me.isMesh) return;
    const im = new THREE.InstancedMesh(me.geometry, bldMat(me.material, 0), list.length);
    list.forEach(([x, z, h, ry], i) => { const k = h / H; m4.compose(v.set(x, 0, z), q.setFromEuler(e.set(0, ry, 0)), s.set(k, k, k)).multiply(off).multiply(me.matrixWorld); im.setMatrixAt(i, m4); });
    im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.userData.all = im.instanceMatrix.array.slice(); im.userData.spots = list.map(([x, z, h]) => [x, z, h]); DECOS.push(im); scene.add(im);
  });
}
function hasDeco(a) { return !!(a && a.t_chenar && !/[?&]old=1/.test(location.search)); }
function buildDeco(scene, a) {
  const AW = KZ.AW, AH = KZ.AH, R = rnd(1405), L = { t_chenar: [], t_pome: [], t_rocks: [], t_pillar: [], t_tent: [] };
  // دو ردیف درخت پشت دیوارها: ردیف نزدیک انار و چنار جوان، ردیف دور چنار کهن
  for (let z = -AH / 2 - 6; z <= AH / 2 + 6; z += 2.7) for (const sx of [-1, 1]) for (let r = 0; r < 2; r++) {
    const x = sx * (AW / 2 + 2.9 + r * 2.7 + R() * 0.8), zz = z + R() * 1.2 + r * 1.3;
    if (r === 0 && R() < 0.4) L.t_pome.push([x, zz, 2.1 + R() * 0.5, R() * 6.28]); else L.t_chenar.push([x, zz, 3.6 + R() * 1.1 + r * 0.6, R() * 6.28]);
  }
  for (let i = 0; i < 9; i++) { const sx = R() < 0.5 ? -1 : 1; L.t_rocks.push([sx * (AW / 2 + 2.2 + R() * 0.6), -AH / 2 + 2 + R() * (AH - 4), 0.55 + R() * 0.3, R() * 6.28]); }
  for (const sx of [-1, 1]) for (let z = -AH / 2; z <= AH / 2 + 0.01; z += 4) L.t_pillar.push([sx * (AW / 2 + 0.6), z, 1.55, sx < 0 ? Math.PI / 2 : -Math.PI / 2]);
  // دو سر میدان (پشت ارگ‌ها): ردیف چنار کهن با چند انار جلو، تا بالای صفحه باغ ببیند نه جنگل کارتونی
  for (const sz of [-1, 1]) for (let r = 0; r < 3; r++) for (let x = -AW / 2 - 7 + (r % 2) * 1.4; x <= AW / 2 + 7; x += 2.9) {
    const z = sz * (AH / 2 + 2.6 + r * 2.5 + R() * 0.8), xx = x + R() * 0.9;
    if (r === 0 && Math.abs(xx) < 2.2) continue;   // راه ارگ باز بماند
    if (r === 0 && R() < 0.45) L.t_pome.push([xx, z, 2.0 + R() * 0.5, R() * 6.28]); else L.t_chenar.push([xx, z, 3.4 + R() * 1.2 + r * 0.5, R() * 6.28]);
  }
  L.t_tent.push([-AW / 2 - 3.4, 4, 2.4, 0.5], [AW / 2 + 3.4, -6, 2.4, 2.7]);
  for (const k in L) if (a[k]) decoInst(scene, a[k], L[k]);
  return !!a.t_pillar;
}

export function makeTower(side) {
  if (BLD) return bTower(side);
  if (KK) return kkTower(side);
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.6, 0.35, 20), M.stone); base.position.y = 0.17; g.add(base);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.22, 2.6, 20), M.brick); body.position.y = 1.65; g.add(body);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.13, 1.13, 0.36, 20, 1, true), M.tile); band.position.y = 2.2; g.add(band);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.1, 0.35, 20), M.brick); top.position.y = 3.1; g.add(top);
  g.add(crenels(1.2, 3.42, 12, 0.32));
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.9, 0.2), M.dark); door.position.set(0, 0.75, side ? -1.13 : 1.13); g.add(door);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 6, 12, Math.PI), M.tile); arch.position.set(0, 1.2, side ? -1.18 : 1.18); g.add(arch);
  const flag = makeFlag(side, 1.4); flag.position.set(0.9, 3.25, 0); g.add(flag); g.userData.flag = flag;
  g.userData.topY = 3.3;
  return stylize(shadowAll(g));
}
function domeGeo(r, h) {
  const pts = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24; const y = t * h; let rr = r * Math.sin(Math.PI * (0.5 + t * 0.62)) * (1 + 0.18 * Math.sin(t * Math.PI)); if (t > 0.86) rr *= (1 - t) / 0.14 * 0.55; pts.push(new THREE.Vector2(Math.max(0.001, rr), y)); }
  return new THREE.LatheGeometry(pts, 28);
}
function kkTower(side) {
  const g = new THREE.Group(), o = kkObj('kk_tower_A_' + (side ? 'red' : 'blue'));
  const top = []; o.traverse(c => { if (/_top_/.test(c.name)) top.push(c); }); top.forEach(c => c.parent.remove(c));
  const S = 2.25; o.scale.setScalar(S); o.rotation.y = side ? Math.PI : 0; g.add(o);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.7, 0.22, 8), M.stone); base.position.y = 0.06; g.add(base);
  const flag = makeFlag(side, 1.3); flag.position.set(0.95, 1.5 * S - 0.1, 0); g.add(flag); g.userData.flag = flag;
  g.userData.topY = 1.5 * S - 0.02;
  return stylize(shadowAll(g));
}
function kkCitadel(side) {
  const g = new THREE.Group(), o = kkObj('kk_castle_' + (side ? 'red' : 'blue'));
  const b = new THREE.Box3().setFromObject(o), sz = b.getSize(new THREE.Vector3()), S = 4.1 / Math.max(sz.x, sz.z);
  o.scale.set(S, S * 0.82, S); o.rotation.y = side ? Math.PI : 0; g.add(o);
  const base = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.25, 4.3), M.stone); base.position.y = 0.06; g.add(base);
  const flag = makeFlag(side, 1.6); flag.position.set(1.9, 2.2, 1.6 * (side ? -1 : 1)); g.add(flag); g.userData.flag = flag;
  g.userData.topY = sz.y * S * 0.42; g.userData.kkH = sz.y * S;
  return stylize(shadowAll(g));
}
export function makeCitadel(side) {
  if (BLD) return bCitadel(side);
  if (KK) return kkCitadel(side);
  const g = new THREE.Group(); const f = side ? -1 : 1;
  const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.35, 4.0), M.stone); base.position.y = 0.17; g.add(base);
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.5, 2.3, 3.3), M.brick); body.position.y = 1.5; g.add(body);
  const band = new THREE.Mesh(new THREE.BoxGeometry(3.56, 0.34, 3.36), M.tile); band.position.y = 2.45; g.add(band);
  // ایوان کاشی
  const iw = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.4, 0.25), M.tile); iw.position.set(0, 1.55, f * 1.7); g.add(iw);
  const shape = new THREE.Shape(); shape.moveTo(-0.5, 0); shape.lineTo(-0.5, 1.0); shape.quadraticCurveTo(-0.48, 1.55, 0, 1.75); shape.quadraticCurveTo(0.48, 1.55, 0.5, 1.0); shape.lineTo(0.5, 0); shape.closePath();
  const gate = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false }), M.dark); gate.position.set(0, 0.35, f * 1.84 - (side ? 0.08 : 0)); g.add(gate); g.userData.gate = gate;
  // برجک‌های گوشه
  for (const sx of [-1.7, 1.7]) for (const sz of [-1.5, 1.5]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 3.1, 12), M.brick); t.position.set(sx, 1.9, sz); g.add(t);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.6, 12), M.dome); c.position.set(sx, 3.75, sz); g.add(c);
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 12, 1, true), M.tile); tb.position.set(sx, 3.2, sz); g.add(tb);
  }
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.6, 24), M.rim); drum.position.y = 2.95; g.add(drum);
  const dband = new THREE.Mesh(new THREE.CylinderGeometry(1.17, 1.17, 0.22, 24, 1, true), M.tile); dband.position.y = 3.0; g.add(dband);
  const dome = new THREE.Mesh(domeGeo(1.15, 2.1), M.dome); dome.position.y = 3.25; g.add(dome);
  const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.6, 6), M.gold); fin.position.y = 5.55; g.add(fin);
  const fb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), M.gold); fb.position.y = 5.5; g.add(fb);
  const flag = makeFlag(side, 1.6); flag.position.set(1.7, 3.95, 1.5 * f); g.add(flag); g.userData.flag = flag;
  g.userData.topY = 2.7;
  return stylize(shadowAll(g));
}
export function makeRubble(side, big) {
  const g = new THREE.Group(), R = rnd(big ? 7 : 3);
  for (let i = 0; i < (big ? 26 : 16); i++) {
    const s = 0.2 + R() * 0.35, m = R() < 0.2 ? M.tile : M.brick;
    const b = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.7, s), m);
    const a = R() * 6.28, r = R() * (big ? 1.8 : 1.2); b.position.set(Math.cos(a) * r, s * 0.3 + R() * 0.3, Math.sin(a) * r); b.rotation.set(R(), R(), R()); g.add(b);
  }
  const f = makeFlag(side, 1.0); f.rotation.z = 1.1; f.position.set(0.3, 0.2, 0.2); g.add(f);
  return shadowAll(g);
}

// ---------- صحنه‌ی باغ ----------
export const BAKE_W = 32, BAKE_H = 48; let BAKING = false; export function setBaking(v) { BAKING = v; }
export function buildArena(scene, assets) {
  makeTextures(); mats(); setKK(assets); setBLD(assets);
  const AW = KZ.AW, AH = KZ.AH;
  // زمین بیرون: باغ تیره
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (g, w, h) => paintGrass(g, w, h, rnd(31), true), [14, 14]), roughness: 1 }));
  outer.rotation.x = -Math.PI / 2; outer.position.y = -0.05; outer.receiveShadow = true; scene.add(outer);
  // حاشیه‌ی سنگی و دیوار کوتاه
  const border = new THREE.Mesh(new THREE.BoxGeometry(AW + 1.0, 0.2, AH + 1.0), M.stone); border.position.y = -0.12; border.receiveShadow = true; scene.add(border);
  const gtex = groundTexture(), gmat = new THREE.MeshStandardMaterial({ map: gtex, roughness: 0.95 });
  try { gmat.normalMap = normalFromCanvas(gtex.image, 2.2); gmat.normalScale.set(0.55, 0.55); } catch (e) { }
  // نور پخته (tools: public/bake.html): سایه‌ی نرم آفتاب و سایه‌ی کنج‌ها، از پیش حساب‌شده؛ برای گوشی رایگان است
  const LM = !BAKING && ART.has('tex', 'lm') ? ART.get('tex', 'lm') : null;
  if (LM) {
    const c = gtex.image, g = c.getContext('2d'), px = LM.width / BAKE_W, py = LM.height / BAKE_H; g.globalCompositeOperation = 'multiply';
    g.drawImage(LM, (BAKE_W - AW) / 2 * px, (BAKE_H - AH) / 2 * py, AW * px, AH * py, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; gtex.needsUpdate = true;
    const lt = new THREE.Texture(LM); lt.needsUpdate = true; lt.colorSpace = THREE.NoColorSpace;
    const lp = new THREE.Mesh(new THREE.PlaneGeometry(BAKE_W, BAKE_H), new THREE.MeshBasicMaterial({ map: lt, transparent: true, blending: THREE.MultiplyBlending, premultipliedAlpha: true, depthWrite: false, toneMapped: false, fog: false })); lp.rotation.x = -Math.PI / 2; lp.position.y = -0.03; lp.renderOrder = -1; scene.add(lp);
  }
  for (const [y0, y1] of [[0, KZ.P0], [KZ.P1, AH]]) {
    const geo = new THREE.PlaneGeometry(AW, y1 - y0); const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (y0 + (1 - uv.getY(i)) * (y1 - y0)) / AH);
    const gm = new THREE.Mesh(geo, gmat); gm.rotation.x = -Math.PI / 2; gm.position.set(0, 0.06, toZ((y0 + y1) / 2)); gm.receiveShadow = true; scene.add(gm);
  }
  { // دیوار بلند دو طرف: آجر تکرارشونده، کمربند کاشی، کنگره‌ی پله‌ای
    const WL = AH + 1, wx = AW / 2 + 0.6;
    const wTex = TEX.brick.clone(); wTex.wrapS = wTex.wrapT = THREE.RepeatWrapping; wTex.repeat.set(Math.round(WL / 0.75), 1); wTex.needsUpdate = true;
    const wMat = new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.9 });
    const tTex = TEX.tile.clone(); tTex.wrapS = THREE.RepeatWrapping; tTex.repeat.set(Math.round(WL / 0.55), 1); tTex.needsUpdate = true;
    const tMat = new THREE.MeshStandardMaterial({ map: tTex, roughness: 0.4, metalness: 0.05 });
    const ms = new THREE.Shape(); // نیم‌رخ کنگره: پله‌پله با نوک تیز
    ms.moveTo(-0.26, 0); ms.lineTo(0.26, 0); ms.lineTo(0.26, 0.16); ms.lineTo(0.15, 0.16); ms.lineTo(0.15, 0.3); ms.lineTo(-0.15, 0.3); ms.lineTo(-0.15, 0.16); ms.lineTo(-0.26, 0.16); ms.closePath();
    const mGeo = new THREE.ExtrudeGeometry(ms, { depth: 0.34, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 }); mGeo.translate(0, 0, -0.17);
    const mz = []; for (let z = -WL / 2 + 0.3; z <= WL / 2 - 0.3; z += 0.8) { const pz = Math.round(z / 4) * 4; if (Math.abs(z - pz) > 0.5 || Math.abs(pz) > AH / 2 + 0.01) mz.push(z); }
    const merl = new THREE.InstancedMesh(mGeo, new THREE.MeshStandardMaterial({ color: "#dcb988", roughness: 0.85 }), mz.length * 2 + 2 * Math.ceil((AW + 1) / 0.46)); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2); let k = 0;
    for (const sx of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, WL), wMat); wall.position.set(sx * wx, 0.3, 0); shadowAll(wall); scene.add(wall);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, WL + 0.02), tMat); band.position.set(sx * wx, 0.42, 0); scene.add(band);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, WL + 0.04), M.rim); plinth.position.set(sx * wx, 0.0, 0); scene.add(plinth);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, WL + 0.1), M.rim); cap.position.set(sx * wx, 0.69, 0); shadowAll(cap); scene.add(stylize(cap, 0.002));
      for (const z of mz) { m4.compose(new THREE.Vector3(sx * wx, 0.73, z), q, new THREE.Vector3(1, 1, 1)); merl.setMatrixAt(k++, m4); }
    }
    { // دیوار دو سر باغ (پشت ارگ‌ها) با همان آجر، کاشی و کنگره
      const EL = 2 * wx - 0.5, ez = WL / 2 - 0.25;
      const w2 = wTex.clone(); w2.repeat.set(Math.round(EL / 0.75), 1); w2.needsUpdate = true; const t2 = tTex.clone(); t2.repeat.set(Math.round(EL / 0.55), 1); t2.needsUpdate = true;
      const wM2 = new THREE.MeshStandardMaterial({ map: w2, roughness: 0.9 }), tM2 = new THREE.MeshStandardMaterial({ map: t2, roughness: 0.4, metalness: 0.05 }), q0 = new THREE.Quaternion();
      for (const sz of [-1, 1]) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(EL, 0.7, 0.5), wM2); wall.position.set(0, 0.3, sz * ez); shadowAll(wall); scene.add(wall);
        const band = new THREE.Mesh(new THREE.BoxGeometry(EL + 0.02, 0.16, 0.54), tM2); band.position.set(0, 0.42, sz * ez); scene.add(band);
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(EL + 0.04, 0.1, 0.6), M.rim); plinth.position.set(0, 0.0, sz * ez); scene.add(plinth);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(EL + 0.1, 0.08, 0.6), M.rim); cap.position.set(0, 0.69, sz * ez); shadowAll(cap); scene.add(stylize(cap, 0.002));
        for (let x = -EL / 2 + 0.5; x <= EL / 2 - 0.5; x += 0.8) { m4.compose(new THREE.Vector3(x, 0.73, sz * ez), q0, new THREE.Vector3(1, 1, 1)); merl.setMatrixAt(k++, m4); }
      }
    }
    merl.count = k; merl.castShadow = true; scene.add(merl);
  }
  buildBeds(scene);
  const DECO = hasDeco(assets), decoPillars = DECO && buildDeco(scene, assets);
  if (!decoPillars) for (const sx of [-1, 1]) for (let z = -AH / 2; z <= AH / 2 + 0.01; z += 4) {
    const px = new THREE.Group(); px.position.set(sx * (AW / 2 + 0.6), 0, z);
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.15, 0.72), M.brick); col.position.y = 0.55; px.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 0.86), M.rim); cap.position.y = 1.18; px.add(cap);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.2, 0.76), M.tile); band.position.y = 0.85; px.add(band);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), M.gold); ball.position.y = 1.38; px.add(ball);
    scene.add(stylize(shadowAll(px)));
  }
  // حوض
  const P0 = KZ.P0, P1 = KZ.P1, pz = toZ((P0 + P1) / 2), pd = P1 - P0;
  const rimTex = TEX.tile ? TEX.tile.clone() : null; if (rimTex) { rimTex.repeat.set(Math.round((AW + 1.2) / 0.9), 1); rimTex.needsUpdate = true; }
  const rimMat = new THREE.MeshStandardMaterial({ map: rimTex, roughness: 0.4 });
  for (const s of [-1, 1]) { const rim = new THREE.Mesh(new THREE.BoxGeometry(AW + 1.2, 0.25, 0.3), rimMat); rim.position.set(0, 0.12, pz + s * (pd / 2 + 0.12)); shadowAll(rim); scene.add(rim); }
  const basin = new THREE.Mesh(new THREE.BoxGeometry(AW + 1.0, 0.1, pd), new THREE.MeshStandardMaterial({ color: '#0b4d5c' })); basin.position.set(0, -0.12, pz); scene.add(basin);
  const wtex = waterTex(), wtex2 = wtex.clone(); wtex2.repeat.set(4.3, 0.75); wtex2.needsUpdate = true;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(AW + 1, pd, 60, 8), new THREE.MeshStandardMaterial({ map: wtex, color: '#ffffff', roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.93 }));
  const glint = new THREE.Mesh(new THREE.PlaneGeometry(AW + 1, pd), new THREE.MeshBasicMaterial({ map: wtex2, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  glint.position.z = 0.012; water.add(glint); water.userData.tex = [wtex, wtex2];
  water.rotation.x = -Math.PI / 2; water.position.set(0, 0.075, pz); water.receiveShadow = true; scene.add(water);
  // فواره‌ها: حوضچه‌ی هشت‌گوش سنگی با نوار کاشی، آب فیروزه‌ای، پایه و کاسه‌ی زرین
  const fountains = [];
  const fPool = new THREE.MeshStandardMaterial({ color: '#2aa9bb', emissive: '#0a4652', emissiveIntensity: 0.2, roughness: 0.08, metalness: 0.1 });
  for (const fx of [6.5, 9, 11.5]) {
    const g = new THREE.Group(); g.position.set(toX(fx), 0, pz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 0.2, 8), M.rim); base.position.y = 0.06; base.rotation.y = Math.PI / 8; g.add(base);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.455, 0.455, 0.07, 8, 1, true), M.tile); band.position.y = 0.11; band.rotation.y = Math.PI / 8; g.add(band);
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.02, 8), fPool); pool.position.y = 0.165; pool.rotation.y = Math.PI / 8; g.add(pool);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 0.3, 10), M.rim); stem.position.y = 0.3; g.add(stem);
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.gold); bowl.position.y = 0.47; g.add(bowl);
    const bw = new THREE.Mesh(new THREE.CircleGeometry(0.135, 14), fPool); bw.rotation.x = -Math.PI / 2; bw.position.y = 0.465; g.add(bw);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), M.gold); tip.position.y = 0.53; g.add(tip);
    scene.add(stylize(shadowAll(g), 0.0024)); fountains.push(new THREE.Vector3(toX(fx), 0.55, pz));
  }
  // نیلوفر آبی: برگ با رگه و لبه‌ی روشن (بافت کشیده‌شده)، گل چندگلبرگی صورتی-سپید با میانه‌ی زرد
  { const RL = rnd(12);
    const padTex = (c0, c1) => canvasTex(128, 128, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); gr.addColorStop(0, c1); gr.addColorStop(0.85, c0); gr.addColorStop(1, '#1d5a24'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(210,245,170,.45)'; g.lineWidth = 1.4; for (let k = 0; k < 13; k++) { const a = k / 13 * 6.283; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(a) * w * 0.47, h / 2 + Math.sin(a) * h * 0.47); g.stroke(); }
    });
    const padMs = [['#2f7f36', '#4fa84a'], ['#3a8c3a', '#63b553'], ['#2b7440', '#4c9f5a']].map(([a, b]) => toon(new THREE.MeshStandardMaterial({ map: padTex(a, b), roughness: 0.45 }), 1.05));
    const pad = new THREE.CircleGeometry(0.3, 20, 0.35, 5.75);
    const petal = new THREE.SphereGeometry(0.05, 8, 6); petal.scale(0.75, 0.32, 1.7); petal.translate(0, 0, 0.07);
    const petM = [toon(new THREE.MeshStandardMaterial({ color: '#ffd3e6', roughness: 0.5 }), 1), toon(new THREE.MeshStandardMaterial({ color: '#ff8fbf', roughness: 0.5 }), 1)];
    const midM = new THREE.MeshStandardMaterial({ color: '#ffd24a', emissive: '#a06a00', emissiveIntensity: 0.3 });
    const flower = () => { const f = new THREE.Group();
      for (let r = 0; r < 2; r++) for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(petal, petM[r]); m.rotation.order = 'YXZ'; m.rotation.y = (k + r * 0.5) / 8 * Math.PI * 2; m.rotation.x = -(0.35 + r * 0.45); m.scale.setScalar(1 - r * 0.25); f.add(m); }
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), midM); c.position.y = 0.03; f.add(c); return f; };
    for (let i = 0; i < 14; i++) {
      const x = 0.8 + RL() * (AW - 1.6); if (KZ.BR.some(b => Math.abs(x - b) < 2.1) || [6.5, 9, 11.5].some(b => Math.abs(x - b) < 0.75)) continue;
      const p = new THREE.Mesh(pad, padMs[(RL() * 3) | 0]); p.rotation.x = -Math.PI / 2; p.rotation.z = RL() * 6.28; const sc = 0.7 + RL() * 0.6; p.scale.setScalar(sc);
      p.position.set(toX(x), 0.1, pz + (RL() - 0.5) * (pd - 0.9)); p.receiveShadow = true; scene.add(p);
      if (RL() < 0.45) { const f = flower(); f.position.set(p.position.x + (RL() - 0.5) * 0.1, 0.12, p.position.z + (RL() - 0.5) * 0.1); f.rotation.y = RL() * 6; f.scale.setScalar(0.9 + RL() * 0.4); scene.add(shadowAll(f)); }
    }
  }
  // پل‌ها: کوهان نرم، کف آجری مثل راه‌ها، جان‌پناه با نوار کاشی، پایه‌های کوتاه با گوی زرین و دهانه‌ی طاق‌دار رو به آب
  const bTex = (() => { const img = ART.has('tex', 'path') ? ART.get('tex', 'path') : null; return canvasTex(256, 512, (g, w, h) => { if (img) { g.fillStyle = mirrorPat(g, img, 0.34); g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#fff2e0'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; } else { g.fillStyle = '#d8bf93'; g.fillRect(0, 0, w, h); }
    g.fillStyle = 'rgba(110,70,35,.35)'; g.fillRect(0, 0, 12, h); g.fillRect(w - 12, 0, 12, h); }); })();
  const deckM = new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.85 });
  const hump = (geo, len, amp) => { const P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const z = P.getZ(i); P.setY(i, P.getY(i) + amp * Math.cos(Math.min(1, Math.abs(z) / (len / 2)) * Math.PI / 2)); } geo.computeVertexNormals(); return geo; };
  for (const bx of KZ.BR) {
    const L = pd + 1.0, W = KZ.BRW * 2 + 0.3, bxw = toX(bx), g = new THREE.Group(); g.position.set(bxw, 0, pz);
    const deck = new THREE.Mesh(hump(new THREE.BoxGeometry(W, 0.22, L, 1, 1, 16), L, 0.1), deckM); deck.position.y = 0.12; g.add(deck);
    for (const s of [-1, 1]) {
      const wallShape = new THREE.Shape(); wallShape.moveTo(-L / 2, 0); wallShape.lineTo(L / 2, 0); wallShape.lineTo(L / 2, 0.5); wallShape.lineTo(-L / 2, 0.5); wallShape.lineTo(-L / 2, 0);
      const arch = new THREE.Path(); const ar = Math.min(0.55, pd * 0.32); arch.moveTo(-ar, -0.01); arch.lineTo(-ar, 0.02); arch.absarc(0, 0.02, ar, Math.PI, 0, true); arch.lineTo(ar, -0.01); arch.lineTo(-ar, -0.01); wallShape.holes.push(arch);
      const side = new THREE.Mesh(new THREE.ExtrudeGeometry(wallShape, { depth: 0.16, bevelEnabled: false, curveSegments: 10 }), M.brick); side.rotation.y = Math.PI / 2; side.position.set(s * (W / 2 - 0.08) - 0.08, -0.22, 0); g.add(side);
      const rail = new THREE.Mesh(hump(new THREE.BoxGeometry(0.2, 0.3, L, 1, 1, 16), L, 0.1), M.rim); rail.position.set(s * (KZ.BRW + 0.1), 0.38, 0); g.add(rail);
      const band = new THREE.Mesh(hump(new THREE.BoxGeometry(0.22, 0.08, L, 1, 1, 16), L, 0.1), M.tile); band.position.set(s * (KZ.BRW + 0.1), 0.56, 0); g.add(band);
      for (const k of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.62, 8), M.rim); post.position.set(s * (KZ.BRW + 0.1), 0.42, k * (L / 2 - 0.05)); g.add(post);
        const pb = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.09, 8), M.tile); pb.position.set(s * (KZ.BRW + 0.1), 0.62, k * (L / 2 - 0.05)); g.add(pb);
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), M.gold); ball.position.set(s * (KZ.BRW + 0.1), 0.76, k * (L / 2 - 0.05)); g.add(ball);
      }
    }
    scene.add(stylize(shadowAll(g), 0.0026));
  }
  // سروها و درخت‌ها بیرون زمین
  const R = rnd(7);
  const cyPts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; cyPts.push(new THREE.Vector2(Math.max(0.001, 0.62 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.8) * (1 - t * 0.55)), t * 3.6)); } const cyGeo = new THREE.LatheGeometry(cyPts, 14); { const P = cyGeo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), k = 1 + 0.07 * Math.sin(y * 8) + 0.05 * Math.sin(a * 6) * Math.cos(y * 5); P.setX(i, x * k); P.setZ(i, z * k); } cyGeo.computeVertexNormals(); } cyGeo.translate(0, 0.15, 0);
  const cyMesh = new THREE.InstancedMesh(cyGeo, M.cypress, 80); let n = 0; const m4 = new THREE.Matrix4();
  for (let z = -AH / 2 - 2; z <= AH / 2 + 2; z += 2.2) for (const sx of [-1, 1]) {
    const s = 0.85 + R() * 0.35; m4.compose(new THREE.Vector3(sx * (AW / 2 + 1.7 + R() * 0.3), 0, z + R() * 0.4), new THREE.Quaternion(), new THREE.Vector3(s, s, s)); if (n < 80) { cyMesh.setColorAt(n, new THREE.Color().setHSL(0.30 + R() * 0.05, 0.25 + R() * 0.2, 0.78 + R() * 0.22)); cyMesh.setMatrixAt(n++, m4); }
  }
  cyMesh.count = n; cyMesh.castShadow = true; scene.add(cyMesh);
  if (assets) {
    const place = (k, x, z, s, ry) => { const a = assets[k]; if (!a) return; const o = a.scene.clone(); o.position.set(x, 0, z); o.scale.setScalar(s); o.rotation.y = ry || 0; shadowAll(o); stylize(o, 0.0025); scene.add(o); };
    if (!KK) for (let i = 0; i < 18; i++) { const sx = R() < 0.5 ? -1 : 1; place(R() < 0.5 ? 'tree1' : 'tree2', sx * (AW / 2 + 4 + R() * 6), -AH / 2 + R() * AH, 1.4 + R() * 0.8, R() * 6); }
    if (!KK) for (let i = 0; i < 8; i++) { const sx = R() < 0.5 ? -1 : 1; place('rock1', sx * (AW / 2 + 3 + R() * 7), -AH / 2 + R() * AH, 0.6 + R() * 0.5, R() * 6); }
    if (!KK) place('mountain', 0, -AH / 2 - 30, 7, 0); place('mountain', -24, -AH / 2 - 22, 5, 1); place('mountain', 24, -AH / 2 - 24, 5.5, 2);
    if (!KK) place('market', -AW / 2 - 6, 8, 1.4, Math.PI / 2); place('logs', AW / 2 + 3.5, 12, 1, 0.3);
    if (KK) { // طبیعت KayKit: جنگل انبوه دو طرف، تپه و کوه پشت میدان
      const kp = (k, x, z, sc, ry) => { const o = kkObj(k); if (!o) return; o.position.set(x, 0, z); o.scale.setScalar(sc); o.rotation.y = ry; shadowAll(o); stylize(o, 0.0022); scene.add(o); };
      const RK = rnd(77), TR = ['kk_trees_B_large', 'kk_trees_A_medium', 'kk_trees_B_large', 'kk_tree_single_A'];
      if (!DECO) for (let z = -AH / 2 - 6; z <= AH / 2 + 6; z += 2.6) for (const sx of [-1, 1]) for (let r = 0; r < 3; r++) kp(TR[(RK() * 4) | 0], sx * (AW / 2 + 3.4 + r * 2.4 + RK() * 0.8), z + RK() * 1.6, 1.7 + RK() * 0.7, RK() * 6.28);
      if (!DECO) for (let i = 0; i < 10; i++) { const sx = RK() < 0.5 ? -1 : 1; kp(RK() < 0.5 ? 'kk_rock_single_A' : 'kk_rock_single_C', sx * (AW / 2 + 2.6 + RK() * 1.2), -AH / 2 + RK() * AH, 1.2 + RK() * 0.8, RK() * 6.28); }
      if (!DECO) for (let x = -26; x <= 26; x += 6.5) kp('kk_trees_B_large', x + RK() * 2, -AH / 2 - 4.5 - RK() * 3, 2.6 + RK(), RK() * 6.28);
      if (!DECO) for (let x = -26; x <= 26; x += 6.5) kp('kk_trees_B_large', x + RK() * 2, AH / 2 + 4.5 + RK() * 3, 2.6 + RK(), RK() * 6.28);
      kp('kk_mountain_A_grass_trees', 0, -AH / 2 - 22, 9, 0.4); kp('kk_mountain_A_grass_trees', -20, -AH / 2 - 17, 7, 2.1); kp('kk_mountain_A_grass_trees', 20, -AH / 2 - 18, 7.5, 4);
      // چادر و بشکه‌ی KayKit از دوربین بالا جعبه‌ی زرد و سبز دیده می‌شد؛ چادر شاهانه‌ی نقاشی‌گونه (t_tent) جایش می‌آید
    }
  }
  if (LM) scene.traverse(o => { if (o.isMesh) o.castShadow = false; });   // سایه‌ی سازه‌های ثابت پخته است؛ سایه‌ی زنده فقط برای یگان‌ها و برج‌ها
  if (LM) mergeStatic(scene, new Set([water]));
  return { water, fountains };
}
