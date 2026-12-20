// کارزار سه‌بعدی — نوار کارت‌ها، فرّ، زمان، درفش‌ها، کشیدن کارت روی میدان سه‌بعدی
import * as THREE from 'three';
import { makeUnit, LOOK, ASSETS } from './units.js';
import { TEAM, toX, toZ } from './world.js';
import * as ART from './artimg.js';
import { SPELL_IMG } from './spells.js';
const KZ = globalThis.KZ;
export const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);

// ---------- تصویر کارت‌ها: رندر مدل سه‌بعدی ----------
let pr = null, procBuilder = null; const portraits = {};
export function setProcBuilder(fn) { procBuilder = fn; }
const PW = 300, PH = 360;
const RAR = [['#3cc8bf', '#0b4248', '#a8fff2'], ['#ffb43c', '#6a2c06', '#ffe9a8'], ['#b47aff', '#250a52', '#efd2ff'], ['#ff7a3c', '#3e0a2a', '#ffd6a0']];
function bgCanvas(key) {
  const c = KZ.CARDS[key], rc = RAR[c.rar || 0], cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const g = cv.getContext('2d');
  let gr = g.createRadialGradient(150, 150, 8, 150, 190, 270); gr.addColorStop(0, rc[0]); gr.addColorStop(1, rc[1]); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
  // پرتوهای نور
  g.save(); g.translate(150, 150); g.fillStyle = 'rgba(255,255,255,.07)';
  for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.beginPath(); g.moveTo(0, 0); g.lineTo(-22, -320); g.lineTo(22, -320); g.closePath(); g.fill(); }
  g.restore();
  // نقش کاشی ریز در پس‌زمینه
  g.globalAlpha = 0.09; g.strokeStyle = '#fff'; g.lineWidth = 1.5;
  for (let y = 0; y < PH + 30; y += 30) for (let x = (y / 30 % 2) * 15; x < PW + 30; x += 30) { g.beginPath(); for (let k = 0; k < 8; k++) { const ang = k * Math.PI / 4, rr = k % 2 ? 6 : 12; g.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr); } g.closePath(); g.stroke(); }
  g.globalAlpha = 1;
  // طاق جناغی ایرانی پشت پهلوان
  const arch = (m, w) => { g.beginPath(); g.moveTo(m, PH); g.lineTo(m, 150); g.bezierCurveTo(m, 85, 150 - 20, 60, 150, 34 + (m - 34) * 0.6); g.bezierCurveTo(150 + 20, 60, PW - m, 85, PW - m, 150); g.lineTo(PW - m, PH); };
  arch(34); g.fillStyle = 'rgba(255,255,255,.07)'; g.fill(); g.strokeStyle = 'rgba(255,236,190,.45)'; g.lineWidth = 5; g.stroke();
  arch(48); g.strokeStyle = 'rgba(255,236,190,.22)'; g.lineWidth = 2.5; g.stroke();
  // درخشش پشت سر
  gr = g.createRadialGradient(150, 165, 0, 150, 165, 125); gr.addColorStop(0, rc[2] + 'cc'); gr.addColorStop(0.5, rc[2] + '44'); gr.addColorStop(1, rc[2] + '00'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
  // سایه‌ی زمین
  gr = g.createRadialGradient(150, 335, 0, 150, 335, 110); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.scale(1, 0.32); g.translate(0, 335 / 0.32 - 335); g.fillStyle = gr; g.fillRect(0, 200, PW, 300); g.restore();
  return cv;
}
function spellIcon(g, key) {
  g.save(); g.translate(150, 182); g.scale(2, 2);
  if (key === 'atash') { const r = g.createRadialGradient(0, 0, 4, 0, 0, 52); r.addColorStop(0, '#fffbe0'); r.addColorStop(0.35, '#ffc23d'); r.addColorStop(0.75, '#ef5a1c'); r.addColorStop(1, 'rgba(160,20,10,0)'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 52, 0, 7); g.fill(); }
  else if (key === 'baran') { g.strokeStyle = '#6b4422'; g.lineWidth = 5; for (let i = 0; i < 9; i++) { const x = -42 + (i % 3) * 38 + ((i / 3) | 0) * 8, y = -45 + ((i / 3) | 0) * 34; g.beginPath(); g.moveTo(x - 14, y - 22); g.lineTo(x + 14, y + 22); g.stroke(); g.fillStyle = '#e6edf2'; g.beginPath(); g.moveTo(x + 18, y + 28); g.lineTo(x + 8, y + 22); g.lineTo(x + 16, y + 14); g.fill(); } }
  else if (key === 'tir') { g.rotate(-0.6); const gr = g.createLinearGradient(-60, 0, 60, 0); gr.addColorStop(0, 'rgba(255,230,140,0)'); gr.addColorStop(1, 'rgba(255,230,140,.9)'); g.fillStyle = gr; g.fillRect(-70, -10, 120, 20); g.fillStyle = '#7b4b22'; g.fillRect(-55, -4, 100, 8); g.fillStyle = '#fff7d0'; g.beginPath(); g.moveTo(66, 0); g.lineTo(40, -14); g.lineTo(40, 14); g.closePath(); g.fill(); g.fillStyle = '#14a6a0'; g.beginPath(); g.moveTo(-55, 0); g.lineTo(-70, -12); g.lineTo(-60, 0); g.lineTo(-70, 12); g.closePath(); g.fill(); }
  else if (key === 'khashm') { const r = g.createRadialGradient(0, 0, 4, 0, 0, 58); r.addColorStop(0, '#fff0d0'); r.addColorStop(0.4, '#ff5a3a'); r.addColorStop(1, 'rgba(120,10,10,0)'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '900 54px Vazirmatn'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⚡', 0, 4); }
  else if (key === 'gerdbad') { g.strokeStyle = '#e8f4f8'; for (let i = 0; i < 6; i++) { g.lineWidth = 7 - i; g.beginPath(); g.ellipse(0, -40 + i * 15, 46 - i * 6, 10 - i, 0, 0, 6.3); g.stroke(); } }
  else if (key === 'yakh') { g.fillStyle = 'rgba(160,230,255,.35)'; g.beginPath(); g.arc(0, 0, 56, 0, 7); g.fill(); g.strokeStyle = '#e8fbff'; g.lineWidth = 6; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -48); g.moveTo(0, -30); g.lineTo(-12, -42); g.moveTo(0, -30); g.lineTo(12, -42); g.stroke(); g.restore(); } }
  else { g.fillStyle = 'rgba(160,255,170,.35)'; g.beginPath(); g.arc(0, 8, 56, 0, 7); g.fill(); g.fillStyle = '#c9f7ff'; g.strokeStyle = '#1d1310'; g.lineWidth = 3; g.beginPath(); g.moveTo(-10, -45); g.lineTo(-10, -22); g.quadraticCurveTo(-36, -8, -32, 18); g.quadraticCurveTo(-28, 44, 0, 44); g.quadraticCurveTo(28, 44, 32, 18); g.quadraticCurveTo(36, -8, 10, -22); g.lineTo(10, -45); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#3fd36a'; g.fillRect(-30, 5, 60, 36); g.fillStyle = '#8a5a32'; g.fillRect(-13, -56, 26, 12); }
  g.restore();
}
export function portrait(key) {
  if (portraits[key]) return portraits[key];
  const cv = bgCanvas(key), g = cv.getContext('2d'), c = KZ.CARDS[key], rc = RAR[c.rar || 0];
  if (ART.has('cards', key)) { g.drawImage(ART.get('cards', key), 0, 0, PW, PH); }
  else if (c.kind === 'spell') { if (SPELL_IMG[key]) g.drawImage(SPELL_IMG[key], 0, 0, PW, PH); else spellIcon(g, key); }
  else {
    if (!pr) {
      pr = { r: new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), s: new THREE.Scene(), c: new THREE.PerspectiveCamera(28, PW / PH, 0.1, 100) };
      pr.r.setSize(PW, PH); pr.r.outputColorSpace = THREE.SRGBColorSpace; pr.r.toneMapping = THREE.NeutralToneMapping; pr.r.toneMappingExposure = 0.95;
      pr.s.add(new THREE.HemisphereLight('#fff4e0', '#4a3020', 1.05));
      const key1 = new THREE.DirectionalLight('#fff2dc', 2.0); key1.position.set(3, 4, 6); pr.s.add(key1);
      pr.rim = new THREE.DirectionalLight('#aef', 3.6); pr.rim.position.set(-4, 3, -5); pr.s.add(pr.rim);
      const rim2 = new THREE.DirectionalLight('#ffd9a0', 2.2); rim2.position.set(5, 2, -4); pr.s.add(rim2);
    }
    pr.rim.color.set(rc[2]);
    let obj, u = null;
    if (LOOK[key] && !LOOK[key].proc && (u = makeUnit(key, 0))) {
      obj = u.root; obj.children.forEach(ch => { if (ch.geometry && ch.geometry.type === 'RingGeometry') ch.visible = false; });
      // ژست حمله برای تصویر پرتحرک‌تر
      const atk = u.acts[(c.range || 0) > 2 ? 'ranged' : 'melee'] || u.acts.idle;
      if (atk) { atk.reset().play(); u.mixer.update(atk.getClip().duration * 0.38); }
      if (u.rider && u.rider.acts.melee) { u.rider.acts.melee.reset().play(); u.rider.mixer.update(u.rider.acts.melee.getClip().duration * 0.38); }
    }
    else { obj = (LOOK[key] && LOOK[key].proc && procBuilder) ? procBuilder(key) : new THREE.Group(); }
    pr.s.add(obj); obj.rotation.y = -0.5; obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
    const tall = c.kind !== 'building' && !c.fly && size.y > size.x * 0.9;
    const r = tall ? Math.max(size.y * 0.78, size.x * 1.05) : Math.max(size.y, size.x * 0.95) || 1;
    const ty = tall ? ctr.y + size.y * 0.12 : ctr.y;
    pr.c.position.set(ctr.x, ty + r * 0.12, ctr.z + r * 2.25); pr.c.lookAt(ctr.x, ty, ctr.z);
    pr.r.render(pr.s, pr.c);
    if ((c.count || 1) > 1) { g.save(); g.filter = 'brightness(.8)'; g.drawImage(pr.r.domElement, -80, 26, PW, PH); g.drawImage(pr.r.domElement, 80, 26, PW, PH); g.restore(); }
    g.drawImage(pr.r.domElement, 0, 0, PW, PH);
    pr.s.remove(obj);
  }
  // نور بالای کارت و تیرگی پایین برای خوانایی نام
  let vg = g.createLinearGradient(0, 0, 0, 90); vg.addColorStop(0, 'rgba(255,255,255,.18)'); vg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = vg; g.fillRect(0, 0, PW, 90);
  vg = g.createLinearGradient(0, 230, 0, PH); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = vg; g.fillRect(0, 0, PW, PH);
  return (portraits[key] = cv);
}

// ---------- HUD ----------
export function createHUD(ctx) {
  const { scene, camera, getBattle, onPlay, dom } = ctx;
  const S = () => (ctx.side ? ctx.side() : 0), PL = () => (ctx.pl ? ctx.pl() : S()), pendK = () => (ctx.pending ? ctx.pending() : null);
  const $ = id => document.getElementById(id);
  const hand = $('hand'), next = $('next'), farrFill = $('farrFill'), farrNum = $('farrNum'), timer = $('timer');
  for (let i = 0; i < 4; i++) { const d = document.createElement('div'); d.className = 'card'; hand.appendChild(d); }
  let lastSig = '', lastF = -1, lastSec = -1, drag = null, sel = -1;
  function cardHTML(key, small) { const c = KZ.CARDS[key]; return '<canvas width="300" height="360"></canvas><b class="cost">' + fa(c.cost) + '</b>' + (small ? '' : '<i class="nm">' + c.fa + '</i><div class="cool"></div>'); }
  const lastHand = [];
  // کارت تازه از جای «بعدی» به دست می‌لغزد
  function deal(el, nr) { const r = el.getBoundingClientRect(); el.style.setProperty('--dx', (nr.left - r.left) + 'px'); el.style.setProperty('--dy', (nr.top - r.top) + 'px'); el.classList.remove('deal'); void el.offsetWidth; el.classList.add('deal'); }
  // کارتِ در حال کشیدن زیر انگشت
  let ghostEl = null;
  function ghostShow(slot, x, y, small) {
    const src = hand.children[slot] && hand.children[slot].querySelector('canvas'); if (!src) return;
    if (!ghostEl) { ghostEl = document.createElement('canvas'); ghostEl.className = 'dragcard'; ghostEl.width = src.width; ghostEl.height = src.height; ghostEl.getContext('2d').drawImage(src, 0, 0); document.body.appendChild(ghostEl); }
    const r = hand.children[slot].getBoundingClientRect(), w = r.width * (small ? 0.42 : 1.08), hh = r.height * (small ? 0.42 : 1.08);
    ghostEl.style.cssText = 'left:' + (x - w / 2) + 'px;top:' + (y - hh * (small ? 1.6 : 0.7)) + 'px;width:' + w + 'px;height:' + hh + 'px;opacity:' + (small ? 0.85 : 1);
  }
  function ghostHide() { if (ghostEl) { ghostEl.remove(); ghostEl = null; } }
  function paint(el, key, small) { el.innerHTML = cardHTML(key, small); el.querySelector('canvas').getContext('2d').drawImage(portrait(key), 0, 0); el.className = 'card rar' + (KZ.CARDS[key].rar || 0) + (small ? ' next' : ''); }

  // پیش‌نمایش جای‌گذاری
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  const zone = new THREE.Mesh(new THREE.PlaneGeometry(KZ.AW, KZ.P1 + 0.5), new THREE.MeshBasicMaterial({ color: '#d03030', transparent: true, opacity: 0.22, depthWrite: false }));
  zone.rotation.x = -Math.PI / 2; zone.position.set(0, 0.15, toZ((KZ.P1 + 0.5) / 2)); zone.visible = false; scene.add(zone);
  const pockets = [0, 1].map(l => { const m = new THREE.Mesh(new THREE.PlaneGeometry(9, KZ.P0 - 0.5 - 11), new THREE.MeshBasicMaterial({ color: '#40d080', transparent: true, opacity: 0.25, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(l ? 4.5 : -4.5, 0.16, toZ((11 + KZ.P0 - 0.5) / 2)); m.visible = false; scene.add(m); return m; });
  const rangeRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1, 64), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
  rangeRing.rotation.x = -Math.PI / 2; rangeRing.position.y = 0.17; rangeRing.visible = false; scene.add(rangeRing);
  let ghost = null, ghostKey = null;
  function setGhost(key) {
    if (ghostKey === key) return; if (ghost) scene.remove(ghost); ghost = null; ghostKey = key;
    if (!key) return; const c = KZ.CARDS[key]; if (c.kind === 'spell' || !LOOK[key] || LOOK[key].proc) return;
    ghost = new THREE.Group(); const f = { 1: [[0, 0]], 3: [[0, -0.55], [-0.55, 0.35], [0.55, 0.35]], 4: [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]] }[c.count || 1];
    for (const o of f) { const u = makeUnit(key, 0); if (!u) continue; u.root.position.set(o[0], 0, o[1]); u.root.rotation.y = Math.PI; u.root.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.55; m.castShadow = false; } }); ghost.add(u.root); }
    scene.add(ghost);
  }
  function worldAt(clientX, clientY) {
    const r = dom.getBoundingClientRect(); const nd = new THREE.Vector2((clientX - r.left) / r.width * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(nd, camera); if (!ray.ray.intersectPlane(plane, hit)) return null;
    return { x: hit.x + KZ.AW / 2, y: hit.z + KZ.AH / 2 };
  }
  function showPreview(key, w, ok) {
    const c = KZ.CARDS[key], B = getBattle();
    zone.visible = c.kind !== 'spell';
    pockets.forEach((m, l) => { m.visible = c.kind === 'unit' && B.towers[1 - S()][l].hp <= 0; if (m.userData.z0 == null) m.userData.z0 = m.position.z; m.position.z = S() ? -m.userData.z0 : m.userData.z0; });
    if (zone.userData.z0 == null) zone.userData.z0 = zone.position.z; zone.position.z = S() ? -zone.userData.z0 : zone.userData.z0;
    const rad = c.kind === 'spell' ? c.radius : (c.kind === 'building' || c.range > 3 ? c.range : 0);
    rangeRing.visible = !!rad; if (rad) { rangeRing.scale.setScalar(rad); rangeRing.position.x = toX(w.x); rangeRing.position.z = toZ(w.y); rangeRing.material.color.set(ok ? '#ffffff' : '#ff6060'); }
    setGhost(key); if (ghost) { ghost.position.set(toX(w.x), 0, toZ(w.y)); ghost.visible = true; ghost.traverse(m => { if (m.isMesh) m.material.opacity = ok ? 0.6 : 0.25; }); }
  }
  function hidePreview() { zone.visible = false; pockets.forEach(m => m.visible = false); rangeRing.visible = false; if (ghost) ghost.visible = false; }
  function snap(key, w) {
    const c = KZ.CARDS[key];
    if (c.kind === 'spell') return { x: Math.max(0.5, Math.min(KZ.AW - 0.5, w.x)), y: Math.max(0.5, Math.min(KZ.AH - 0.5, w.y)) };
    return { x: Math.max(0.5, Math.min(KZ.AW - 0.5, Math.round(w.x * 2) / 2)), y: Math.max(0.5, Math.min(KZ.AH - 0.5, Math.round(w.y * 2) / 2)) };
  }
  // کارت از دست تا نقطه‌ی میدان پرواز می‌کند و کوچک و محو می‌شود
  function flyCard(el, p) {
    try {
      const src = el && el.querySelector('canvas'); if (!src || !el.animate) return;
      const r = el.getBoundingClientRect(), dr = dom.getBoundingClientRect();
      const v = new THREE.Vector3(p.x - KZ.AW / 2, 0.3, p.y - KZ.AH / 2).project(camera);
      const tx = dr.left + (v.x + 1) / 2 * dr.width, ty = dr.top + (1 - v.y) / 2 * dr.height;
      const f = document.createElement('canvas'); f.width = src.width; f.height = src.height; f.getContext('2d').drawImage(src, 0, 0);
      f.className = 'flycard'; Object.assign(f.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); document.body.appendChild(f);
      const dx = tx - (r.left + r.width / 2), dy = ty - (r.top + r.height / 2);
      f.animate([{ transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1 }, { transform: 'translate(' + dx * 0.55 + 'px,' + (dy * 0.55 - 40) + 'px) scale(.75) rotate(-8deg)', opacity: 1, offset: 0.55 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.22) rotate(0deg)', opacity: 0 }], { duration: 300, easing: 'cubic-bezier(.3,.7,.4,1)' }).onfinish = () => f.remove();
    } catch (e) { }
  }
  function tryPlay(slot, p) {
    const B = getBattle(); if (!B || B.over || ctx.locked()) return false;
    const key = B.hand[PL()][slot], c = KZ.CARDS[key], pk = pendK();
    if (pk && pk.keys.has(key)) { ctx.sfx && ctx.sfx('deny'); return false; }
    if (B.farr[PL()] - (pk ? pk.cost * KZ.FU : 0) < c.cost * KZ.FU) { ctx.sfx && ctx.sfx('deny'); const el = hand.children[slot]; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); return false; }
    if (!B.canPlace(S(), key, p.x, p.y)) { ctx.sfx && ctx.sfx('deny'); ctx.toast && ctx.toast('فقط در نیمه‌ی خودت!'); return false; }
    flyCard(hand.children[slot], p); try { if (navigator.vibrate && localStorage.getItem('kz_vib') !== '0') navigator.vibrate(18); } catch (e) { } onPlay([S(), slot, Math.round(p.x * 10), Math.round(p.y * 10)]); sel = -1; return true;
  }
  hand.addEventListener('pointerdown', ev => {
    const el = ev.target.closest('.card'); if (!el) return; const slot = [...hand.children].indexOf(el); const B = getBattle(); if (!B || slot < 0) return;
    drag = { slot, key: B.hand[PL()][slot], sx: ev.clientX, sy: ev.clientY, moved: false, over: false, p: null, pid: ev.pointerId }; ctx.sfx && ctx.sfx('pick'); ev.preventDefault();
  });
  addEventListener('pointermove', ev => {
    if (!drag || ev.pointerId !== drag.pid) return;
    if (Math.abs(ev.clientX - drag.sx) + Math.abs(ev.clientY - drag.sy) > 8) drag.moved = true;
    const top = hand.getBoundingClientRect().top; drag.over = drag.moved && ev.clientY < top - 6;
    ghostShow(drag.slot, ev.clientX, ev.clientY, drag.over);
    if (!drag.over) { hidePreview(); return; }
    const w = worldAt(ev.clientX, ev.clientY - (ev.pointerType === 'touch' ? 40 : 0)); if (!w) return;
    drag.p = snap(drag.key, w); const B = getBattle();
    showPreview(drag.key, drag.p, B.canPlace(S(), drag.key, drag.p.x, drag.p.y) && B.farr[PL()] >= KZ.CARDS[drag.key].cost * KZ.FU);
  });
  addEventListener('pointerup', ev => {
    if (!drag || ev.pointerId !== drag.pid) return; const d = drag; drag = null; hidePreview(); ghostHide();
    if (d.over && d.p) tryPlay(d.slot, d.p); else if (!d.moved) sel = sel === d.slot ? -1 : d.slot;
  });
  dom.addEventListener('pointerdown', ev => {
    if (sel < 0 || drag) return; const B = getBattle(); if (!B) return; const w = worldAt(ev.clientX, ev.clientY); if (!w) return;
    tryPlay(sel, snap(B.hand[PL()][sel], w));
  });
  addEventListener('keydown', ev => { if (ev.key >= '1' && ev.key <= '4') sel = +ev.key - 1; });

  return {
    tryPlay,
    update() {
      const B = getBattle(); if (!B) return;
      const sig = B.hand[PL()].join() + '|' + B.queue[PL()][0];
      if (sig !== lastSig) {
        lastSig = sig; const nr = next.getBoundingClientRect();
        for (let i = 0; i < 4; i++) { const el = hand.children[i], k = B.hand[PL()][i]; if (lastHand[i] === k) continue; paint(el, k); if (lastHand[i] !== undefined) deal(el, nr); lastHand[i] = k; }
        paint(next, B.queue[PL()][0], true); next.classList.remove('pop'); void next.offsetWidth; next.classList.add('pop');
      }
      const f = B.farr[PL()] / KZ.FU;
      for (let i = 0; i < 4; i++) { const el = hand.children[i], cost = KZ.CARDS[B.hand[PL()][i]].cost, ok = f >= cost; el.classList.toggle('off', !ok); { const pk = pendK(); el.classList.toggle('pend', !!(pk && pk.keys.has(B.hand[PL()][i]))); } el.classList.toggle('sel', sel === i || (drag && drag.slot === i)); const cl = el.querySelector('.cool'); if (cl) cl.style.height = ok ? '0%' : (100 - Math.min(100, f / cost * 100)) + '%'; }
      if (Math.abs(f - lastF) > 0.01) { lastF = f; farrFill.style.width = (f / KZ.FMAX * 100) + '%'; farrNum.textContent = fa(Math.floor(f)); $('farr').classList.toggle('dbl', B.isDouble()); }
      const sec = Math.ceil(B.timeLeft() / KZ.TPS);
      if (sec !== lastSec) { lastSec = sec; timer.textContent = fa(Math.floor(sec / 60)) + ':' + fa(('0' + sec % 60).slice(-2)); timer.classList.toggle('ot', B.ot); timer.classList.toggle('low', sec <= 10 || B.ot); }
      document.querySelectorAll('#crMe i').forEach((e, k) => e.classList.toggle('on', B.crowns[S()] > k));
      document.querySelectorAll('#crFoe i').forEach((e, k) => e.classList.toggle('on', B.crowns[1 - S()] > k));
    },
    reset() { lastSig = ''; lastF = -1; lastSec = -1; sel = -1; drag = null; hidePreview(); }
  };
}
