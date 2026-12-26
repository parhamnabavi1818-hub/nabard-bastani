// نبرد باستانی — لایه‌ی گرافیک پیشرفته: درخشش (bloom)، رنگ‌بندی سینمایی و قاب تاریک لبه، آسمان گرادیانی، سایه‌ی ابرهای روان،
// نور پشتی، دود و آتش برج‌های آسیب‌دیده، پروانه و گلبرگ و برق آب، و سایه‌ی نرم زیر یگان‌ها وقتی سایه‌ی واقعی خاموش است.
// همه چیز پله‌دار است: tier 2 = درخشش + رنگ‌بندی، tier 1 = فقط رنگ‌بندی، tier 0 = کشیدن مستقیم (گوشی ضعیف).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';


const TiltShader = {
  uniforms: { tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uAmt: { value: 2.2 }, uCenter: { value: 0.5 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: [
    'uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uAmt, uCenter; varying vec2 vUv;',
    'void main(){',
    '  float d = smoothstep(0.30, 0.47, vUv.y - uCenter);',          // نوار میانی تیز، بالا و پایین نرم
    '  vec4 c = texture2D(tDiffuse, vUv); if (d < 0.01) { gl_FragColor = c; return; }',
    '  vec2 px = uAmt * d / uRes; vec4 acc = c; float w = 1.0;',
    '  for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996; float r = sqrt(float(i) + 0.5) / 3.5; vec2 o = vec2(cos(a), sin(a)) * r * px * 3.0; acc += texture2D(tDiffuse, vUv + o); w += 1.0; }',
    '  gl_FragColor = acc / w;',
    '}'].join('\n')
};
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uVig: { value: 0.16 }, uSat: { value: 1.2 }, uCon: { value: 1.09 }, uWarm: { value: new THREE.Vector3(1.03, 1.0, 0.95) }, uRes: { value: new THREE.Vector2(1, 1) }, uFlash: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: [
    'uniform sampler2D tDiffuse; uniform float uVig, uSat, uCon, uFlash; uniform vec3 uWarm; uniform vec2 uRes; varying vec2 vUv;',
    'void main(){',
    '  vec4 c = texture2D(tDiffuse, vUv); vec3 col = c.rgb;',
    '  float l = dot(col, vec3(0.299, 0.587, 0.114));',
    '  col = mix(vec3(l), col, uSat);',                                  // اشباع
    '  col = (col - 0.5) * uCon + 0.5;',                                 // کنتراست
    '  col *= uWarm;',                                                   // گرمای عصر
    '  float ll = dot(col, vec3(0.299, 0.587, 0.114));',
    '  col += (1.0 - smoothstep(0.0, 0.45, ll)) * vec3(-0.02, 0.012, 0.03) + smoothstep(0.55, 1.0, ll) * vec3(0.03, 0.012, -0.025);',  // سایه‌ی فیروزه‌ای، روشنی طلایی
    '  vec2 p = vUv - 0.5; p.x *= uRes.x / uRes.y;',
    '  float v = smoothstep(0.95, 0.25, length(p));',                    // قاب تاریک لبه‌ها
    '  col *= mix(1.0 - uVig, 1.0, v);',
    '  col += uFlash * vec3(1.0, 0.95, 0.85);',                          // برق کوتاه هنگام فروریختن برج
    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), c.a);',
    '}'].join('\n')
};

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function rng(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export function createGfx({ renderer, scene, camera, sun, weak }) {
  const G = { tier: 0, shadows: true, t: 0 };
  // ---------- نور پشتی سرد: پهلوان‌ها از پس‌زمینه جدا می‌شوند ----------
  sun.position.set(-13, 24, 11); sun.color.set('#fff0d6'); sun.intensity = 3.0;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 20, bottom: -20 }); sun.shadow.camera.updateProjectionMatrix();
  scene.traverse(o => { if (o.isHemisphereLight) { o.color.set('#dbe8ff'); o.groundColor.set('#7d8a58'); o.intensity = 1.35; } });
  const rim = new THREE.DirectionalLight('#a8dcff', 0.85); rim.position.set(9, 16, -20); scene.add(rim); scene.add(rim.target);
  // ---------- آسمان گرادیانی با هاله‌ی خورشید ----------
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#5aa7e6') }, mid: { value: new THREE.Color('#a9d8f5') }, hor: { value: new THREE.Color('#ffe2b0') }, sunDir: { value: sun.position.clone().normalize() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top, mid, hor, sunDir; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.18 ? mix(mid, top, smoothstep(0.18, 0.75, h)) : mix(hor, mid, smoothstep(-0.05, 0.18, h)); float s = max(dot(vP, sunDir), 0.0); c += vec3(1.0, 0.85, 0.6) * (pow(s, 40.0) * 0.6 + pow(s, 6.0) * 0.12); gl_FragColor = vec4(c, 1.0); }'
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(160, 32, 16), skyMat); sky.renderOrder = -10; scene.add(sky);
  scene.background = null;
  // ---------- سایه‌ی ابرهای روان روی زمین ----------
  const cloudTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); const r = rng(77);
    for (let i = 0; i < 22; i++) { const x = r() * w, y = r() * h, rad = 20 + r() * 46; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad); gr.addColorStop(0, 'rgba(70,82,110,0.62)'); gr.addColorStop(0.55, 'rgba(70,82,110,0.35)'); gr.addColorStop(1, 'rgba(70,82,110,0)'); g.fillStyle = gr; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2); } }
  });
  cloudTex.wrapS = cloudTex.wrapT = THREE.RepeatWrapping; cloudTex.repeat.set(1.4, 1.4); cloudTex.colorSpace = THREE.NoColorSpace;
  const cloudMat = new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, blending: THREE.MultiplyBlending, premultipliedAlpha: true, depthWrite: false, opacity: 1 });
  const clouds = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), cloudMat); clouds.rotation.x = -Math.PI / 2; clouds.position.y = 0.2; clouds.renderOrder = 2; clouds.visible = false; // سایه‌ی ابر خاموش: روی گوشی مثل پرش تصویر دیده می‌شد
  // ---------- بافت‌های ذره ----------
  const soft = canvasTex(64, 64, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
  const smokeT = canvasTex(64, 64, (g, w) => { const r = rng(5); for (let i = 0; i < 9; i++) { const x = 18 + r() * 28, y = 18 + r() * 28, rad = 10 + r() * 14, gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); } });
  const flameT = canvasTex(64, 96, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * 0.68, 2, w / 2, h * 0.6, h * 0.5); gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.3, 'rgba(255,190,70,0.95)'); gr.addColorStop(0.65, 'rgba(240,90,30,0.6)'); gr.addColorStop(1, 'rgba(200,40,10,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, 4); g.quadraticCurveTo(w * 0.95, h * 0.55, w / 2, h - 4); g.quadraticCurveTo(w * 0.05, h * 0.55, w / 2, 4); g.fill(); });
  const flyT = canvasTex(64, 32, (g) => { for (const s of [-1, 1]) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(32 + s * 14, 12, 14, 10, s * 0.4, 0, 7); g.fill(); g.beginPath(); g.ellipse(32 + s * 10, 23, 8, 6, -s * 0.5, 0, 7); g.fill(); } g.fillStyle = '#3a2a1a'; g.fillRect(30, 6, 4, 22); });
  // ---------- ذره‌های سبک خود لایه (جدا از جلوه‌های نبرد) ----------
  const parts = [];
  function spr(tex, color, size, add, op) { const m = new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: op ?? 1 }); const s = new THREE.Sprite(m); s.scale.setScalar(size); scene.add(s); return s; }
  function emit(o, life, upd) { parts.push({ o, life, age: 0, upd }); if (parts.length > (weak ? 140 : 320)) { const p = parts.shift(); scene.remove(p.o); p.o.material.dispose(); } }
  // ---------- پروانه‌ها، گلبرگ‌ها و برق آب ----------
  const AW = 18, AH = 32, toZ = y => y - AH / 2;
  const flies = [], flyCols = ['#ffd36b', '#ff9ac8', '#9fe8ff', '#ffffff', '#c9a0ff'];
  for (let i = 0; i < (weak ? 3 : 7); i++) { const s = spr(flyT, flyCols[i % flyCols.length], 0.42); flies.push({ s, cx: (i % 2 ? 1 : -1) * (2.5 + (i * 1.7) % 4), cz: toZ(4 + (i * 4.3) % 24), ph: i * 1.9, sp: 0.25 + (i % 3) * 0.08 }); }
  const motesN = weak ? 50 : 140, mg = new THREE.BufferGeometry(), mp = new Float32Array(motesN * 3), mr = rng(9);
  for (let i = 0; i < motesN; i++) { mp[i * 3] = (mr() - 0.5) * 30; mp[i * 3 + 1] = 0.6 + mr() * 6; mp[i * 3 + 2] = (mr() - 0.5) * 44; }
  mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ map: soft, color: '#fff3d0', size: 0.16, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  scene.add(motes);
  const poolZ = toZ((15 + 17) / 2);
  // دسته‌های چمن سه‌بعدی با باد (فقط بیرون مسیرها: باغ بیرونی و کنار دیوارها)
  const bladeGeo = (() => { const g = new THREE.BufferGeometry(), v = [], c = []; for (let b = 0; b < 5; b++) { const a = b * 1.256, x = Math.cos(a) * 0.09, z = Math.sin(a) * 0.09, h = 0.32 + (b % 3) * 0.1, lean = 0.12; v.push(x - 0.035, 0, z, x + 0.035, 0, z, x + Math.cos(a) * lean, h, z + Math.sin(a) * lean); c.push(0.55, 0.55, 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('tip', new THREE.Float32BufferAttribute(c.flatMap((q, i) => i % 3 === 2 ? [1] : [0]), 1)); g.computeVertexNormals(); return g; })();
  const grassMat = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  const windU = { value: 0 };
  grassMat.onBeforeCompile = sh => { sh.uniforms.uWind = windU; sh.vertexShader = 'uniform float uWind; attribute float tip;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 wp = instanceMatrix * vec4(0.0,0.0,0.0,1.0); float sw = sin(uWind * 1.7 + wp.x * 0.6 + wp.z * 0.4) * 0.09 + sin(uWind * 3.1 + wp.z) * 0.03; transformed.x += sw * tip; transformed.z += sw * 0.5 * tip;'); };
  const nG = weak ? 900 : 2600, grass = new THREE.InstancedMesh(bladeGeo, grassMat, nG), gr2 = rng(41), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), sc4 = new THREE.Vector3(), p4 = new THREE.Vector3(), col4 = new THREE.Color();
  let gi = 0;
  while (gi < nG) {
    const x = (gr2() - 0.5) * 46, z = (gr2() - 0.5) * 66, inX = Math.abs(x) < AW / 2 + 1.2, inZ = Math.abs(z) < AH / 2 + 1.2;
    const nearWall = inZ && Math.abs(x) > AW / 2 - 0.85 && Math.abs(x) < AW / 2 - 0.15 && Math.abs(z - poolZ) > 1.5;
    if ((inX && inZ) && !nearWall) continue;
    if (!(inX && inZ) && Math.abs(x) < AW / 2 + 1.6 && Math.abs(z) < AH / 2 + 1.6) continue; // دیوار دور میدان
    p4.set(x, 0.05, z); q4.setFromAxisAngle(new THREE.Vector3(0, 1, 0), gr2() * 6.28); const s = 0.7 + gr2() * 0.9; sc4.set(s, s * (0.8 + gr2() * 0.5), s);
    m4.compose(p4, q4, sc4); grass.setMatrixAt(gi, m4); col4.setHSL(0.24 + gr2() * 0.07, 0.55 + gr2() * 0.2, 0.32 + gr2() * 0.14); grass.setColorAt(gi, col4); gi++;
  }
  grass.instanceMatrix.needsUpdate = true; if (grass.instanceColor) grass.instanceColor.needsUpdate = true; grass.frustumCulled = false; grass.receiveShadow = true; scene.add(grass);
  // ---------- سایه‌ی نرم زیر یگان‌ها (وقتی سایه‌ی واقعی خاموش است) ----------
  const blobGeo = new THREE.CircleGeometry(0.55, 20); blobGeo.rotateX(-Math.PI / 2);
  const blobMat = new THREE.MeshBasicMaterial({ map: soft, color: '#000000', transparent: true, opacity: 0.32, depthWrite: false });
  const blobs = new Set();
  const aoMat = new THREE.MeshBasicMaterial({ map: soft, color: '#0a1a10', transparent: true, opacity: 0.42, depthWrite: false });
  G.attachBlob = (root, r) => { const b = new THREE.Mesh(blobGeo, blobMat); b.position.y = 0.09; b.scale.setScalar(r || 1); b.visible = !G.shadows; b.renderOrder = 1; root.add(b); blobs.add(b); return b; };
  G.setShadows = on => { G.shadows = on; for (const b of blobs) b.visible = !on; };
  // ---------- پس‌پردازش ----------
  let composer = null, bloom = null, grade = null, tiltP = null, flashV = 0;
  function buildComposer() {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: renderer.capabilities.isWebGL2 ? 4 : 0 });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.55, 0.86); composer.addPass(bloom);
    composer.addPass(new OutputPass());
    grade = new ShaderPass(GradeShader); composer.addPass(grade);
    tiltP = new ShaderPass(TiltShader); tiltP.enabled = false; // تیلت‌شیفت کنار رفت: تصویر تیز و تمیز
  }
  G.setTier = (t) => {
    G.tier = t;
    if (t > 0 && !composer) { try { buildComposer(); } catch (e) { G.tier = 0; } }
    if (bloom) bloom.enabled = G.tier >= 2; if (tiltP) tiltP.enabled = false;
    G.resize();
  };
  G.resize = () => {
    if (!composer) return;
    const s = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio();
    composer.setPixelRatio(pr); composer.setSize(s.x, s.y);
    if (bloom) bloom.resolution.set(s.x * pr * 0.5, s.y * pr * 0.5);
    if (grade) grade.uniforms.uRes.value.set(s.x, s.y); if (tiltP) tiltP.uniforms.uRes.value.set(s.x * pr, s.y * pr);
  };
  G.flash = (v) => { flashV = Math.max(flashV, v); };
  // ---------- دود و آتش برج‌ها ----------
  const towerState = new Map();
  function towerFx(dt, towers) {
    for (const s of [0, 1]) for (const t of (towers[s] || [])) {
      if (!t || !t.g || !t.e) continue;
      if (!t.g.userData.ao) { const ao = new THREE.Mesh(blobGeo, aoMat); ao.position.y = 0.075; ao.scale.setScalar(t.e.key === 'citadel' ? 5.2 : 3.6); ao.renderOrder = 1; t.g.add(ao); t.g.userData.ao = ao; }
      const r = t.e.max ? Math.max(0, t.e.hp) / t.e.max : 1; if (r <= 0 || r >= 0.6) continue;
      let st = towerState.get(t); if (!st) { st = { sm: 0, em: 0 }; towerState.set(t, st); }
      const top = (t.g.userData.topY || 3) + 0.25, p0 = t.g.position, cd = new THREE.Vector3(camera.position.x - p0.x, 0, camera.position.z - p0.z).normalize().multiplyScalar(0.75), p = p0.clone().add(cd);
      st.sm -= dt; if (st.sm <= 0) { st.sm = (weak ? 0.5 : 0.22) + r * 0.4; const sz = 0.9 + (0.6 - r) * 2.2, s2 = spr(smokeT, r < 0.3 ? '#3a302a' : '#6f665c', sz, false, 0.9); s2.position.set(p.x + (Math.random() - 0.5) * 0.6, top, p.z + (Math.random() - 0.5) * 0.6); const vx = 0.35 + Math.random() * 0.25, vy = 1 + Math.random() * 0.6; emit(s2, 2.6, (q, d, k) => { q.o.position.x += vx * d; q.o.position.y += vy * d; q.o.scale.setScalar(sz * (1 + k * 1.8)); q.o.material.opacity = 0.9 * (1 - k * k); }); }
      if (r < 0.32) { st.em -= dt; if (st.em <= 0) { st.em = weak ? 0.18 : 0.07; const f = spr(flameT, '#ffffff', 0.7 + Math.random() * 0.5, true); f.position.set(p.x + (Math.random() - 0.5) * 0.9, top - 0.15, p.z + (Math.random() - 0.5) * 0.9); f.renderOrder = 5; const v = new THREE.Vector3((Math.random() - 0.5) * 0.4, 1.4 + Math.random(), (Math.random() - 0.5) * 0.4); emit(f, 0.55, (q, d, k) => { q.o.position.addScaledVector(v, d); q.o.material.opacity = 1 - k; q.o.scale.y = q.o.scale.x * (1.4 - k * 0.6); });
        if (Math.random() < 0.5) { const e = spr(soft, '#ffb050', 0.14, true); e.position.copy(f.position); const ve = new THREE.Vector3((Math.random() - 0.5) * 1.2, 2 + Math.random() * 2, (Math.random() - 0.5) * 1.2); emit(e, 1.4, (q, d, k) => { q.o.position.addScaledVector(ve, d); ve.y -= 0.6 * d; q.o.material.opacity = 1 - k; }); } } }
    }
  }
  // ---------- هر فریم ----------
  G.update = (dt, towers) => {
    G.t += dt; const t = G.t;
    cloudTex.offset.set(t * 0.006, t * 0.0025); windU.value = t;
    for (const f of flies) { const a = t * f.sp + f.ph; f.s.position.set(f.cx + Math.sin(a) * 2.2 + Math.sin(a * 2.3) * 0.6, 1.3 + Math.sin(a * 1.7) * 0.5, f.cz + Math.cos(a * 0.8) * 1.8); f.s.scale.x = 0.42 * (0.35 + Math.abs(Math.sin(t * 14 + f.ph)) * 0.65); }
    const pa = mg.attributes.position; for (let i = 0; i < motesN; i++) { let x = pa.getX(i) + dt * 0.35, y = pa.getY(i) + Math.sin(t * 0.7 + i) * dt * 0.15; if (x > 15) x = -15; pa.setX(i, x); pa.setY(i, y); } pa.needsUpdate = true;
    if (Math.random() < (weak ? 0.15 : 0.45)) { const s = spr(soft, '#ffffff', 0.22, true); s.position.set((Math.random() - 0.5) * 17, 0.16, poolZ + (Math.random() - 0.5) * 1.6); emit(s, 0.6, (q, d, k) => { q.o.material.opacity = Math.sin(k * Math.PI); }); }
    if (towers) towerFx(dt, towers);
    lightsTick(dt); waterU.uT.value = t; spellsTick(dt);
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.age += dt; const k = p.age / p.life; if (k >= 1) { scene.remove(p.o); p.o.material.dispose(); parts.splice(i, 1); continue; } p.upd(p, dt, k); }
    for (const b of blobs) if (!b.parent) blobs.delete(b);
    if (flashV > 0) { flashV = Math.max(0, flashV - dt * 3); if (!grade && G.expo) renderer.toneMappingExposure = G.expo * (1 + flashV * 0.35); }
    if (grade) grade.uniforms.uFlash.value = flashV * 0.35;
  };

  // ---------- نور لحظه‌ای انفجارها (سه نور ثابت در صحنه تا شیدر از نو ساخته نشود) ----------
  const flashLights = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ffb050', 0, 8, 1.6); l.position.set(0, -50, 0); scene.add(l); return { l, t: 0, life: 1, max: 0 }; });
  G.light = (x, y, z, color, intensity, dist, life) => {
    const f = flashLights.reduce((a, b) => (a.t / a.life >= b.t / b.life ? a : b)); // کهنه‌ترین
    f.l.position.set(x, y, z); f.l.color.set(color); f.l.distance = dist || 8; f.max = intensity * (weak ? 0.7 : 1); f.life = life || 0.45; f.t = 0;
  };
  function lightsTick(dt) { for (const f of flashLights) { if (f.t >= f.life) { f.l.intensity = 0; continue; } f.t += dt; const k = f.t / f.life; f.l.intensity = f.max * (k < 0.12 ? k / 0.12 : Math.pow(1 - (k - 0.12) / 0.88, 1.6)); } }
  // ---------- دنباله‌ی نورانی تیرها ----------
  const trailGeo = (() => { const g = new THREE.PlaneGeometry(0.07, 1.3); g.translate(0, -0.65, 0); g.rotateX(-Math.PI / 2); return g; })();
  const trailMats = {};
  G.trail = (color) => {
    const m = trailMats[color] || (trailMats[color] = new THREE.MeshBasicMaterial({ map: soft, color, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const g = new THREE.Group(); const a = new THREE.Mesh(trailGeo, m), b = new THREE.Mesh(trailGeo, m); b.rotation.z = Math.PI / 2; g.add(a, b); g.rotation.y = Math.PI; return g;
  };
  // ---------- نشان فرود: ستاره‌ی هشت‌پر (خاتم) زیر پای پهلوان ----------
  const glyphT = canvasTex(256, 256, (g, w) => {
    const c = w / 2; g.translate(c, c); g.strokeStyle = '#ffffff'; g.lineJoin = 'round';
    g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 112, 0, 7); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 98, 0, 7); g.stroke();
    for (const rot of [0, Math.PI / 4]) { g.save(); g.rotate(rot); g.lineWidth = 7; g.strokeRect(-62, -62, 124, 124); g.restore(); }
    g.lineWidth = 3; for (let i = 0; i < 16; i++) { g.save(); g.rotate(i * Math.PI / 8); g.beginPath(); g.moveTo(0, -100); g.lineTo(0, -112); g.stroke(); g.restore(); }
    g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.stroke();
  });
  const glyphGeo = new THREE.PlaneGeometry(1, 1); glyphGeo.rotateX(-Math.PI / 2);
  G.deploy = (x, z, color, r) => {
    const m = new THREE.Mesh(glyphGeo, new THREE.MeshBasicMaterial({ map: glyphT, color, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false }));
    const R = (r || 1.4) * 2.2; m.position.set(x, 0.13, z); m.renderOrder = 3; scene.add(m);
    emit(m, 0.75, (q, d, k) => { q.o.rotation.y += d * 2.2; q.o.scale.setScalar(R * (0.55 + 0.45 * Math.min(1, k * 3))); q.o.material.opacity = 0.95 * (1 - k); });
  };
  // ---------- حال‌وهوای هر باغ ----------
  const MOODS = [
    { n: 'ارم', top: '#5aa7e6', mid: '#a9d8f5', hor: '#ffe2b0', sun: '#ffe0b0', si: 3.2, warm: [1.03, 1.0, 0.95], fog: '#a9d6f0', hemi: 1.35 },
    { n: 'فین', top: '#3f9fd8', mid: '#9fe0f0', hor: '#d8f6ff', sun: '#fff6e8', si: 3.3, warm: [0.98, 1.01, 1.03], fog: '#b6e6f2', hemi: 1.45 },
    { n: 'دولت‌آباد', top: '#6a8fd0', mid: '#f0c890', hor: '#ffbf70', sun: '#ffc890', si: 3.0, warm: [1.07, 1.0, 0.9], fog: '#e8c8a0', hemi: 1.25 },
    { n: 'شاهزاده', top: '#4a4fa0', mid: '#c89ad8', hor: '#ffb0a0', sun: '#ffc0b0', si: 2.6, warm: [1.04, 0.96, 1.05], fog: '#c8a8d0', hemi: 1.1, expo: 0.88 },
    { n: 'عفیف‌آباد', top: '#4a70b8', mid: '#f0a870', hor: '#ff9050', sun: '#ffb070', si: 3.0, warm: [1.09, 0.99, 0.88], fog: '#e8b088', hemi: 1.2, expo: 0.95 },
    { n: 'گلشن', top: '#6080c8', mid: '#f0b0c8', hor: '#ffd0d8', sun: '#ffd8d0', si: 3.0, warm: [1.05, 0.98, 1.0], fog: '#f0c8d0', hemi: 1.3 },
    { n: 'جهان‌نما', top: '#2a8090', mid: '#90d8d0', hor: '#e8ffe8', sun: '#f0fff0', si: 3.1, warm: [0.97, 1.02, 1.0], fog: '#a8dcd4', hemi: 1.4 },
    { n: 'پهلوان‌پور', top: '#506078', mid: '#a8b8c8', hor: '#e0d8c8', sun: '#e8e0d0', si: 2.7, warm: [1.0, 1.0, 1.02], fog: '#b8c0c8', hemi: 1.35 },
    { n: 'تخت', top: '#0c1230', mid: '#26346a', hor: '#a07850', sun: '#b8c8ff', si: 1.5, warm: [0.88, 0.95, 1.16], fog: '#28345a', hemi: 0.85, expo: 0.82 }
  ];
  G.mood = -1;
  G.setMood = (i) => {
    i = Math.max(0, Math.min(MOODS.length - 1, i | 0)); if (i === G.mood) return; G.mood = i; const M = MOODS[i];
    skyMat.uniforms.top.value.set(M.top); skyMat.uniforms.mid.value.set(M.mid); skyMat.uniforms.hor.value.set(M.hor);
    sun.color.set(M.sun); sun.color.r *= M.warm[0]; sun.color.g *= M.warm[1]; sun.color.b *= M.warm[2]; sun.intensity = M.si * 1.12; G.expo = 1.1 * (M.expo || 1); renderer.toneMappingExposure = G.expo; if (scene.fog) scene.fog.color.set(M.fog);
    scene.traverse(o => { if (o.isHemisphereLight) o.intensity = M.hemi * 0.92; });
    GradeShader.uniforms.uWarm.value.set(M.warm[0], M.warm[1], M.warm[2]); if (grade) grade.uniforms.uWarm.value.set(M.warm[0], M.warm[1], M.warm[2]);
    motes.material.color.set(i === 8 ? '#bfe0ff' : '#fff3d0'); motes.material.size = i === 8 ? 0.22 : 0.16; // شب باغ تخت: کرم‌شب‌تاب
    if (G.onMood) G.onMood(i, M);
    // بازتاب آسمان (buildEnv) خاموش ماند: روی مواد فلزی برخی مدل‌ها یگان را تیره می‌کرد
  };
  // ---------- بازتاب آسمان روی سنگ، کاشی و آب ----------
  let pmrem = null, envRT = null;
  function buildEnv() {
    try {
      if (!pmrem) pmrem = new THREE.PMREMGenerator(renderer);
      const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), skyMat));
      const old = envRT; envRT = pmrem.fromScene(es, 0.04); scene.environment = envRT.texture; if (old) old.dispose();
      if ('environmentIntensity' in scene) scene.environmentIntensity = weak ? 0.25 : 0.4;
    } catch (e) { }
  }

  // ---------- آب جوی: شیدر زنده با نور ته آب، کف کنار دیواره و پایه‌ی پل‌ها، بازتاب آسمان ----------
  const waterU = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    uT: { value: 0 }, uShallow: { value: new THREE.Color('#3fd6d6') }, uDeep: { value: new THREE.Color('#0f7896') }, uSky: { value: new THREE.Color('#a9d8f5') },
    uTint: { value: new THREE.Vector3(1, 1, 1) }, uBr: { value: new THREE.Vector2(-5.5, 5.5) }, uBrW: { value: 1.3 }, uQ: { value: weak ? 0 : 1 }
  }]);
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterU, fog: true, transparent: true, depthWrite: false,
    vertexShader: [
      'varying vec2 vUv; varying vec3 vW;', '#include <fog_pars_vertex>',
      'void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;', '#include <fog_vertex>', '}'].join('\n'),
    fragmentShader: [
      'uniform float uT, uBrW, uQ; uniform vec3 uShallow, uDeep, uSky, uTint; uniform vec2 uBr; varying vec2 vUv; varying vec3 vW;', '#include <fog_pars_fragment>',
      'float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
      'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }',
      'float caus(vec2 p, float t){ vec2 q = p + vec2(vn(p * 0.8 + t * 0.3), vn(p * 0.8 - t * 0.25)) * 1.6; vec2 i = floor(q), f = fract(q); float d1 = 8.0, d2 = 8.0;',
      '  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 o = vec2(h21(i + g), h21(i + g + 17.3)); o = 0.5 + 0.45 * sin(t * 0.9 + 6.2831 * o); float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }',
      '  return 1.0 - smoothstep(0.0, 0.13, d2 - d1); }',
      'void main(){',
      '  float t = uT, edge = min(vUv.y, 1.0 - vUv.y), depth = smoothstep(0.0, 0.5, edge);',
      '  vec3 col = mix(uShallow, uDeep, depth * 0.85);',
      '  vec2 p = vW.xz * 1.25; float c = caus(p + vec2(t * 0.15, 0.0), t) * 0.5;',
      '  if (uQ > 0.5) c += caus(p * 1.7 - vec2(0.0, t * 0.1), t * 1.3) * 0.28;',
      '  col += c * mix(vec3(0.8, 1.0, 1.0), uSky, 0.3) * (0.55 + 0.45 * (1.0 - depth));',
      '  float st = vn(vec2(vW.x * 0.6 - t * 0.5, vW.z * 4.0)); col += smoothstep(0.72, 0.95, st) * 0.1;',
      '  vec3 V = normalize(cameraPosition - vW); float fr = pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0); col = mix(col, uSky, 0.16 + fr * 0.4);',
      '  float n = vn(vW.xz * 5.0 + vec2(t * 0.8, -t * 0.6));',
      '  float bankF = smoothstep(0.12, 0.0, edge + (n - 0.5) * 0.05);',
      '  float bd = min(abs(vW.x - uBr.x), abs(vW.x - uBr.y)) - uBrW; float brF = smoothstep(0.5, 0.0, bd + (n - 0.5) * 0.25) * step(-0.05, bd);',
      '  float foam = max(bankF, brF * 0.9) * smoothstep(0.35, 0.6, n + 0.25); col = mix(col, vec3(0.95, 1.0, 1.0), foam * 0.85);',
      '  float gl = h21(floor(vW.xz * 14.0) + floor(t * 3.0)); col += step(0.986, gl) * 0.6 * smoothstep(0.4, 0.9, c + 0.4);',
      '  col *= uTint; gl_FragColor = vec4(col, 0.95);',
      '  #include <tonemapping_fragment>', '  #include <colorspace_fragment>', '  #include <fog_fragment>', '}'].join('\n')
  });
  G.water = (mesh, o) => {
    if (!mesh) return; o = o || {};
    if (o.br) waterU.uBr.value.set(o.br[0], o.br[1]); if (o.brw) waterU.uBrW.value = o.brw;
    mesh.material = waterMat; mesh.receiveShadow = false; mesh.renderOrder = 1;
    for (const ch of mesh.children) ch.visible = false; // برق قدیمی جای خود را به نور ته آب داد
    G.waterMesh = mesh; applyWaterMood();
  };
  function applyWaterMood() {
    const M = MOODS[Math.max(0, G.mood)]; waterU.uSky.value.set(M.mid);
    const nt = G.mood === 8; waterU.uTint.value.set(M.warm[0], M.warm[1], M.warm[2]).multiplyScalar(nt ? 0.62 : 1);
    waterU.uShallow.value.set(nt ? '#2a8aa8' : '#3fd6d6'); waterU.uDeep.value.set(nt ? '#0a3050' : '#0f7896');
  }
  G.onMood = applyWaterMood;
  // ---------- روح پهلوان: غبار زرین که مارپیچ بالا می‌رود + ستون نور ----------
  const beamT = canvasTex(16, 128, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const beamGeo = new THREE.CylinderGeometry(0.32, 0.5, 3.2, 14, 1, true); beamGeo.translate(0, 1.6, 0);
  G.soul = (x, z, color, big) => {
    const n = weak ? 6 : big ? 18 : 11;
    for (let i = 0; i < n; i++) {
      const s = spr(soft, i % 3 ? color : '#fff4c8', 0.14 + Math.random() * 0.14, true), a = Math.random() * 6.28, r = 0.15 + Math.random() * 0.35, up = 1.6 + Math.random() * 1.6, h0 = 0.3 + Math.random() * 0.8;
      s.position.set(x + Math.cos(a) * r, h0, z + Math.sin(a) * r);
      emit(s, 1.1 + Math.random() * 0.5, (q, d, k) => { const aa = a + k * 4, rr = r * (1 + k); q.o.position.set(x + Math.cos(aa) * rr, h0 + k * up, z + Math.sin(aa) * rr); q.o.material.opacity = Math.sin(Math.min(1, k * 1.15) * Math.PI); });
    }
    const b = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ map: beamT, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    b.position.set(x, 0.05, z); b.scale.setScalar(big ? 1.5 : 1); scene.add(b);
    const s0 = big ? 1.5 : 1; emit(b, 0.8, (q, d, k) => { q.o.material.opacity = 0.5 * Math.sin(k * Math.PI); q.o.scale.set(s0 * (1 - k * 0.6), s0 * (1 + k * 0.5), s0 * (1 - k * 0.6)); });
  };

  // =================== جلوه‌های افسون (سه‌بعدی، با شیدر) ===================
  const anims = new Set();            // { o, tick(dt,t), life?, age }
  const inScene = o => { let p = o; while (p) { if (p === scene) return true; p = p.parent; } return false; };
  function track(o, tick, life) { anims.add({ o, tick, life, age: 0 }); return o; }
  const NOISE = [
    'float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }',
    'float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),',
    '             mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }',
    'float fbm(vec3 p){ return n3(p) * 0.55 + n3(p * 2.1) * 0.3 + n3(p * 4.3) * 0.15; }'].join('\n');
  const spellT = { value: 0 };
  // ---- گوی آتش: هسته‌ی شعله‌ور با نویز متحرک + هاله ----
  const fireMat = new THREE.ShaderMaterial({
    uniforms: { uT: spellT }, transparent: false, depthWrite: true, toneMapped: false,
    vertexShader: ['uniform float uT; varying vec3 vN, vP, vV;', NOISE,
      'void main(){ vec3 p = position; float d = fbm(p * 2.5 + vec3(0.0, -uT * 3.0, 0.0)); p += normal * (d - 0.45) * 0.35;',
      '  vec4 wp = modelMatrix * vec4(p, 1.0); vP = p; vN = normalize(normalMatrix * normal); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }'].join('\n'),
    fragmentShader: ['uniform float uT; varying vec3 vN, vP, vV;', NOISE,
      'void main(){ float fr = 1.0 - abs(dot(normalize(vN), vV)); float n = fbm(vP * 3.0 + vec3(0.0, -uT * 4.0, uT));',
      '  vec3 c = mix(vec3(1.0, 0.93, 0.62), vec3(1.0, 0.55, 0.08), smoothstep(0.1, 0.6, fr + n * 0.35)); c = mix(c, vec3(0.8, 0.16, 0.03), smoothstep(0.6, 1.0, fr + n * 0.3));',
      '  gl_FragColor = vec4(c * 1.25, 1.0); }'].join('\n')
  });
  const fireGeo = new THREE.IcosahedronGeometry(0.55, 3);
  G.fireball = () => {
    const g = new THREE.Group(); const core = new THREE.Mesh(fireGeo, fireMat); core.renderOrder = 5; g.add(core);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#ffb040', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 })); halo.scale.setScalar(2.6); halo.renderOrder = 6; g.add(halo);
    return track(g, (dt) => { g.rotation.y += dt * 3; g.rotation.x += dt * 1.7; });
  };
  G.fireTrail = (p) => {
    const f = spr(flameT, '#ffffff', 0.9 + Math.random() * 0.4, true); f.position.copy(p); f.position.x += (Math.random() - 0.5) * 0.3; f.position.z += (Math.random() - 0.5) * 0.3;
    emit(f, 0.32, (q, d, k) => { q.o.material.opacity = 1 - k; q.o.scale.setScalar((0.9 + 0.3) * (1 - k * 0.6)); q.o.position.y += d * 0.6; });
    if (Math.random() < 0.6) { const s = spr(smokeT, '#5a4a40', 0.7, false, 0.7); s.position.copy(p); emit(s, 1.1, (q, d, k) => { q.o.position.y += d * 0.8; q.o.scale.setScalar(0.7 + k * 1.6); q.o.material.opacity = 0.55 * (1 - k); }); }
    if (Math.random() < 0.7) { const e = spr(soft, '#ffc050', 0.12, true); e.position.copy(p); const v = new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 1.5, (Math.random() - 0.5) * 2); emit(e, 0.7, (q, d, k) => { q.o.position.addScaledVector(v, d); v.y -= 3 * d; q.o.material.opacity = 1 - k; }); }
  };
  // ---- نشان سوختگی زمین، موج آتش، ستون‌های شعله ----
  const scorchT = canvasTex(256, 256, (g, w) => { const c = w / 2, r = rng(3); g.translate(c, c); for (let i = 0; i < 18; i++) { const a = r() * 6.28, rr = 40 + r() * 70, gr = g.createRadialGradient(Math.cos(a) * rr * 0.3, Math.sin(a) * rr * 0.3, 0, 0, 0, rr + 30); gr.addColorStop(0, 'rgba(48,28,14,0.16)'); gr.addColorStop(1, 'rgba(48,28,14,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 128, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,120,30,0.5)'; for (let i = 0; i < 40; i++) { const a = r() * 6.28, rr = r() * 70; g.fillRect(Math.cos(a) * rr, Math.sin(a) * rr, 3, 3); } });
  const decalGeo = new THREE.PlaneGeometry(1, 1); decalGeo.rotateX(-Math.PI / 2);
  const ringGeo = new THREE.TorusGeometry(1, 0.08, 6, 48); ringGeo.rotateX(Math.PI / 2);
  G.fireImpact = (x, z, r) => {
    const sc = new THREE.Mesh(decalGeo, new THREE.MeshBasicMaterial({ map: scorchT, transparent: true, depthWrite: false, opacity: 0.85 })); sc.position.set(x, 0.09, z); sc.scale.setScalar(r * 2.3); sc.renderOrder = 1; scene.add(sc);
    emit(sc, 6, (q, d, k) => { q.o.material.opacity = 0.9 * (1 - Math.max(0, (k - 0.6) / 0.4)); });
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#ffb040', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); ring.position.set(x, 0.25, z); scene.add(ring);
    emit(ring, 0.5, (q, d, k) => { q.o.scale.set(r * (0.2 + k * 1.1), 1 + k * 2, r * (0.2 + k * 1.1)); q.o.material.opacity = 1 - k; });
    const n = weak ? 8 : 16;
    for (let i = 0; i < n; i++) { const a = i / n * 6.28 + Math.random() * 0.4, rr = r * (0.2 + Math.random() * 0.7), f = spr(flameT, '#ffffff', 1.5 + Math.random() * 1.2, true); f.renderOrder = 6; f.position.set(x + Math.cos(a) * rr, 0.5, z + Math.sin(a) * rr); const h0 = 1.4 + Math.random() * 1.2; emit(f, 0.55 + Math.random() * 0.3, (q, d, k) => { q.o.scale.set(q.o.scale.x, h0 * (1 - k * 0.5) * 1.5, 1); q.o.position.y = 0.4 + k * 1.2; q.o.material.opacity = 1 - k; }); }
    for (let i = 0; i < (weak ? 3 : 6); i++) { const s = spr(smokeT, '#6a5a4c', 1.2, false, 0.6); s.position.set(x + (Math.random() - 0.5) * r, 0.6, z + (Math.random() - 0.5) * r); const vy = 1.2 + Math.random(); emit(s, 2.2, (q, d, k) => { q.o.position.y += vy * d; q.o.scale.setScalar(1.2 + k * 2.8); q.o.material.opacity = 0.5 * (1 - k); }); }
    const fl = spr(soft, '#fff0c0', r * 2.4, true); fl.position.set(x, 1, z); fl.renderOrder = 7; emit(fl, 0.35, (q, d, k) => { q.o.scale.setScalar(r * (2.4 + k * 1.2)); q.o.material.opacity = 1 - k; });
    for (let i = 0; i < (weak ? 10 : 22); i++) { const e = spr(soft, i % 3 ? '#ffb040' : '#fff3c0', 0.16, true); e.position.set(x, 0.6, z); const v = new THREE.Vector3((Math.random() - 0.5) * 7, 3 + Math.random() * 4, (Math.random() - 0.5) * 7); emit(e, 0.9 + Math.random() * 0.4, (q, d, k) => { q.o.position.addScaledVector(v, d); v.y -= 9 * d; q.o.material.opacity = 1 - k; }); }
  };
  // ---- طلسم یخ: قندیل‌های بلوری که از زمین می‌رویند، یخ‌زدگی زمین، شکستن ----
  const frostT = canvasTex(256, 256, (g, w) => { const c = w / 2, r = rng(11); g.translate(c, c); const gr = g.createRadialGradient(0, 0, 10, 0, 0, 128); gr.addColorStop(0, 'rgba(235,252,255,0.92)'); gr.addColorStop(0.7, 'rgba(150,220,255,0.6)'); gr.addColorStop(1, 'rgba(170,230,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 128, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2; for (let i = 0; i < 28; i++) { const a = r() * 6.28; let px = 0, py = 0; g.beginPath(); g.moveTo(0, 0); for (let s = 0; s < 6; s++) { px += Math.cos(a + (r() - 0.5) * 0.8) * 18; py += Math.sin(a + (r() - 0.5) * 0.8) * 18; g.lineTo(px, py); } g.stroke(); } });
  const shardGeo = new THREE.ConeGeometry(0.26, 1, 5); shardGeo.translate(0, 0.5, 0);
  const shardMat = new THREE.MeshStandardMaterial({ color: '#bff2ff', emissive: '#3ab8e8', emissiveIntensity: 0.55, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.88, flatShading: true });
  G.iceBurst = (x, z, r, dur) => {
    const fr = new THREE.Mesh(decalGeo, new THREE.MeshBasicMaterial({ map: frostT, transparent: true, depthWrite: false, opacity: 0 })); fr.position.set(x, 0.1, z); fr.scale.setScalar(r * 2.2); fr.renderOrder = 1; scene.add(fr);
    const L = dur + 0.6; emit(fr, L, (q, d, k) => { const t = k * L; q.o.material.opacity = Math.min(1, t * 6) * (t > dur ? 1 - (t - dur) / 0.6 : 1) * 0.95; });
    const n = Math.round((weak ? 14 : 28) * r / 2.5), im = new THREE.InstancedMesh(shardGeo, shardMat.clone(), n), M4 = new THREE.Matrix4(), info = [];
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, rr = Math.sqrt(Math.random()) * r * 0.92; info.push({ p: new THREE.Vector3(x + Math.cos(a) * rr, 0, z + Math.sin(a) * rr), q: new THREE.Quaternion().setFromEuler(new THREE.Euler((Math.random() - 0.5) * 0.7, Math.random() * 6, (Math.random() - 0.5) * 0.7)), h: 0.7 + Math.random() * 1.5 * (1 - rr / r * 0.5), dl: Math.random() * 0.12 }); }
    im.castShadow = true; scene.add(im);
    const S = new THREE.Vector3();
    emit(im, L, (q, d, k) => { const t = k * L; for (let i = 0; i < n; i++) { const f = info[i], g0 = Math.min(1, Math.max(0, (t - f.dl) / 0.14)), e = g0 < 1 ? 1 - Math.pow(1 - g0, 3) : 1, out = t > dur ? 1 - (t - dur) / 0.6 : 1; S.set(e * out, f.h * e * (0.3 + 0.7 * out), e * out); M4.compose(f.p, f.q, S); im.setMatrixAt(i, M4); } im.instanceMatrix.needsUpdate = true; im.material.opacity = 0.88 * (t > dur ? 1 - (t - dur) / 0.6 : 1); });
    setTimeout(() => { for (let i = 0; i < (weak ? 8 : 16); i++) { const s = spr(soft, '#e8fbff', 0.14, true); s.position.set(x + (Math.random() - 0.5) * r * 1.6, 0.4 + Math.random(), z + (Math.random() - 0.5) * r * 1.6); const v = new THREE.Vector3((Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3); emit(s, 0.7, (q, d, k) => { q.o.position.addScaledVector(v, d); v.y -= 6 * d; q.o.material.opacity = 1 - k; }); } }, dur * 1000);
  };
  // ---- گردباد: قیف نیمه‌شفاف با رگه‌های چرخان (دو لایه‌ی خلاف هم) + خرده‌ریزه‌های چرخان ----
  function funnelMat(speed, col, alpha) {
    return new THREE.ShaderMaterial({ uniforms: { uT: spellT, uS: { value: speed }, uC: { value: new THREE.Color(col) }, uA: { value: alpha } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; uniform float uT; void main(){ vUv = uv; vec3 p = position; p.x += sin(uT * 2.0 + p.y * 0.9) * 0.18 * uv.y; p.z += cos(uT * 1.7 + p.y * 0.8) * 0.18 * uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
      fragmentShader: ['uniform float uT, uS, uA; uniform vec3 uC; varying vec2 vUv;', NOISE, 'void main(){ float s = fbm(vec3(vUv.x * 7.0 - uT * uS + vUv.y * 3.0, vUv.y * 5.0 - uT * 1.2, 0.0)); float st = smoothstep(0.36, 0.68, s); float a = st * smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.82, 1.0, vUv.y)) * uA; gl_FragColor = vec4(uC * (0.85 + st * 0.3), a); }'].join('\n') });
  }
  G.tornado = (r) => {
    const g = new THREE.Group(), H = 4.6;
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, 0.3, H, 32, 14, true), funnelMat(3.2, '#f2f8fa', 1.0)); outer.position.y = H / 2; g.add(outer);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, 0.18, H * 0.92, 24, 10, true), funnelMat(-4.5, '#a8bcc6', 0.85)); inner.position.y = H * 0.46; g.add(inner);
    const deb = []; const cols = ['#4f8a2e', '#7a5a3a', '#6aa83a', '#8a8070'];
    for (let i = 0; i < (weak ? 8 : 16); i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.1), new THREE.MeshStandardMaterial({ color: cols[i % 4] })); g.add(m); deb.push({ m, a: Math.random() * 6.28, y: Math.random() * H * 0.8, sp: 2 + Math.random() * 2 }); }
    const base = new THREE.Mesh(decalGeo, new THREE.MeshBasicMaterial({ map: smokeT, color: '#cfc4b0', transparent: true, depthWrite: false, opacity: 0.6 })); base.position.y = 0.12; base.scale.setScalar(r * 1.8); g.add(base);
    return track(g, (dt, t) => { outer.rotation.y -= dt * 2.5; inner.rotation.y += dt * 3.5; base.rotation.y += dt * 1.5; for (const d of deb) { d.a += dt * d.sp; d.y += dt * 1.4; if (d.y > H * 0.9) d.y = 0.2; const rr = 0.3 + (r * 0.7 - 0.3) * (d.y / H); d.m.position.set(Math.cos(d.a) * rr, d.y, Math.sin(d.a) * rr); d.m.rotation.x += dt * 6; d.m.rotation.z += dt * 5; } });
  };
  // ---- هاله‌ی نوشدارو و خشم: نقش گردان روی زمین + ستون نور ملایم ----
  const auraTex = {};
  function auraT(kind) {
    if (auraTex[kind]) return auraTex[kind];
    return (auraTex[kind] = canvasTex(512, 512, (g, w) => {
      const c = w / 2; g.translate(c, c); const col = kind === 'heal' ? '200,255,190' : '255,170,120';
      g.strokeStyle = 'rgba(' + col + ',0.95)'; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, 238, 0, 7); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 214, 0, 7); g.stroke();
      for (let i = 0; i < 24; i++) { g.save(); g.rotate(i * Math.PI / 12); g.fillStyle = 'rgba(' + col + ',0.9)'; if (kind === 'heal') { g.beginPath(); g.ellipse(0, -196, 9, 18, 0, 0, 7); g.fill(); } else { g.beginPath(); g.moveTo(-9, -186); g.quadraticCurveTo(0, -222, 9, -186); g.quadraticCurveTo(0, -200, -9, -186); g.fill(); } g.restore(); }
      for (const rot of [0, Math.PI / 4]) { g.save(); g.rotate(rot); g.lineWidth = 5; g.strokeRect(-110, -110, 220, 220); g.restore(); }
      g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 60, 0, 7); g.stroke();
    }));
  }
  const auraBeamT = canvasTex(16, 128, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  G.aura = (kind, r) => {
    const g = new THREE.Group(), col = kind === 'heal' ? '#9dfc8a' : '#ff6a3a';
    const d = new THREE.Mesh(decalGeo, new THREE.MeshBasicMaterial({ map: auraT(kind), color: kind === 'heal' ? '#e8fff0' : '#ff5020', transparent: true, depthWrite: false, opacity: 0, toneMapped: false })); d.position.y = 0.11; d.scale.setScalar(r * 2); d.renderOrder = 2; g.add(d);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r, 2.6, 40, 1, true), new THREE.MeshBasicMaterial({ map: auraBeamT, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: 0 })); b.position.y = 1.3; g.add(b);
    let age = 0; return track(g, (dt, t) => { age += dt; const fin = Math.min(1, age * 3); d.rotation.y += dt * (kind === 'heal' ? 0.5 : -0.9); d.material.opacity = fin * (0.75 + Math.sin(t * 4) * 0.15); b.material.opacity = fin * (0.35 + Math.sin(t * 3) * 0.1); });
  };
  function spellsTick(dt) { spellT.value = G.t; for (const a of anims) { if (!inScene(a.o)) { anims.delete(a); continue; } a.tick(dt, G.t); } }
  G.setEnv = on => { scene.environment = on && envRT ? envRT.texture : null; };
  G.debug = () => ({ parts: parts.length, towers: towerState.size, blobs: blobs.size, tier: G.tier, t: G.t });
  G.render = () => { if (G.tier > 0 && composer) composer.render(); else renderer.render(scene, camera); };
  return G;
}
