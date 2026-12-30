import * as THREE from '../vendor/three.module.min.js';
import { CATS } from './store.js';

const ORDER = ['pc', 'pg', 'card', 'fish', 'bac'];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = v => v * v * (3 - 2 * v);
const rnd = (() => { let a = 7; return () => ((a = (a * 16807) % 2147483647) / 2147483647); })();

function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const glowTex = () => tex(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.25, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
});
const signTex = (zh, th, color) => tex(1024, 256, (g, w, h) => {
  g.fillStyle = color; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(48,14,4,.42)'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#fff1d6'; g.lineWidth = 8; g.strokeRect(20, 20, w - 40, h - 40);
  g.fillStyle = '#fff6e4'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '128px "ZCOOL XiaoWei", serif'; g.fillText(zh, w / 2, th ? 104 : 134);
  if (th) { g.font = '500 48px "Noto Sans Thai", sans-serif'; g.fillText(th, w / 2, 200); }
});
const awningTex = color => tex(512, 256, (g, w, h) => {
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? '#f6e3c2' : color;
    g.fillRect(i * 64, 0, 64, h - 32); g.beginPath(); g.arc(i * 64 + 32, h - 32, 32, 0, Math.PI); g.fill();
  }
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, 'rgba(0,20,28,.45)'); s.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = s; g.fillRect(0, 0, w, h);
});
const frontTex = color => tex(512, 160, (g, w, h) => {
  g.fillStyle = color; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,12,4,.5)'; g.lineWidth = 7;
  for (let x = 0; x < 8; x++) { g.strokeRect(x * 64 + 8, 12, 48, h - 24); g.beginPath(); g.moveTo(x * 64 + 32, 36); g.lineTo(x * 64 + 50, h / 2); g.lineTo(x * 64 + 32, h - 36); g.lineTo(x * 64 + 14, h / 2); g.closePath(); g.stroke(); }
});
const houseTex = () => tex(512, 512, (g) => {
  g.fillStyle = '#0c2a33'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
    const lit = rnd() > .62;
    g.fillStyle = lit ? ['#f3a455', '#ffc37a', '#c9713a'][Math.floor(rnd() * 3)] : '#123843';
    g.fillRect(24 + x * 98, 26 + y * 98, 62, 60);
    g.fillStyle = '#0c2a33'; g.fillRect(53 + x * 98, 26 + y * 98, 4, 60); g.fillRect(24 + x * 98, 52 + y * 98, 62, 4);
  }
});
const screenTex = (a, b) => tex(128, 128, (g) => {
  const l = g.createLinearGradient(0, 0, 128, 128); l.addColorStop(0, a); l.addColorStop(1, b); g.fillStyle = l; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(28 + i * 36, 64, 13, 0, 7); g.fill(); }
});
const tileTex = ch => tex(96, 128, (g) => {
  g.fillStyle = '#fbf3e0'; g.fillRect(0, 0, 96, 128); g.fillStyle = ch === '發' ? '#1d7a55' : '#c23a28';
  g.font = '84px "ZCOOL XiaoWei", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 48, 68);
});

export function startStreet(canvas, { calm }) {
  const small = innerWidth < 760;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0a2630'); scene.fog = new THREE.Fog('#0a2630', 12, 58);
  const cam = new THREE.PerspectiveCamera(50, 1, .1, 90);
  scene.add(new THREE.HemisphereLight('#6fb2bf', '#3a2418', 1.5));
  const world = new THREE.Group(); scene.add(world);
  const glow = glowTex(), box = new THREE.BoxGeometry(1, 1, 1);
  const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  const add = (p, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); p.add(m); return m; };
  const wood = lam('#6b4127'), dark = lam('#2a2320'), red = lam('#a5301f'), gold = lam('#e0a64a', { emissive: '#5b3508' }), cream = lam('#f4e4c4');

  // houses on both sides
  const wall = [houseTex(), houseTex(), houseTex()];
  for (let i = 0; i < 22; i++) {
    const side = i % 2 ? 1 : -1, h = 7 + rnd() * 6;
    add(world, box, new THREE.MeshBasicMaterial({ map: wall[i % 3] }), side * (10.4 + rnd()), h / 2, 6 - Math.floor(i / 2) * 7, 5, h, 6.4);
  }
  // gate
  const gate = new THREE.Group(); gate.position.z = 3; world.add(gate);
  for (const x of [-3.4, 3.4]) { add(gate, new THREE.CylinderGeometry(.24, .28, 5.4, 14), red, x, 2.7, 0); add(gate, box, gold, x, .2, 0, .8, .4, .8); }
  add(gate, box, red, 0, 4.6, 0, 8.2, .3, .4); add(gate, box, gold, 0, 5.65, 0, 8.6, .12, .6);
  add(gate, box, new THREE.MeshBasicMaterial({ map: signTex('灯 市', '', '#8f2618') }), 0, 5.1, .1, 3.6, .9, .3);
  const roof = new THREE.Shape(); roof.moveTo(-5.2, .75); roof.quadraticCurveTo(-3.6, 0, 0, 0); roof.quadraticCurveTo(3.6, 0, 5.2, .75); roof.quadraticCurveTo(3, .75, 2.2, 1.3); roof.lineTo(-2.2, 1.3); roof.quadraticCurveTo(-3, .75, -5.2, .75);
  add(gate, new THREE.ExtrudeGeometry(roof, { depth: 1.2, bevelEnabled: false }), lam('#1d6a6a', { emissive: '#06282b' }), 0, 5.7, -.6);

  for (const x of [-4.9, 4.9]) add(gate, new THREE.CylinderGeometry(.16, .2, 4, 12), red, x, 2, 0);
  for (const x of [-4.15, 4.15]) { add(gate, box, red, x, 3.7, 0, 2, .22, .3); add(gate, box, lam('#1d6a6a', { emissive: '#06282b' }), x, 4.15, 0, 2.3, .22, .9); }
  for (let i = 0; i < 9; i++) add(gate, box, gold, -4 + i, 5.42, .1, .34, .3, .5);
  for (const x of [-4, 4]) { const l = new THREE.PointLight('#ff9a55', 42, 12, 1.5); l.position.set(x * .6, 3.2, 3.2); gate.add(l); }

  // lanterns: instanced bodies + additive glow points
  const lan = [];
  const lantern = (x, y, z, c, s = .3, stall = -1) => lan.push({ x, y, z, c: new THREE.Color(c), s, stall, ph: rnd() * 6 });
  const tones = ['#ff7a2e', '#ff9a3f', '#f2502f', '#ffb85c'];
  for (let r = 0; r < 15; r++) {
    const z = 1 - r * 4.3;
    for (let i = 0; i < 7; i++) { const u = i / 6 * 2 - 1; lantern(u * 5.6, 4.7 + u * u * 1.2 + (r % 2) * .3, z, tones[(i + r) % 4], .2 + rnd() * .09); }
    const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 6 - 1; pts.push(new THREE.Vector3(u * 5.6, 5.02 + u * u * 1.2 + (r % 2) * .3, z)); }
    world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#1c1512' })));
  }
  lantern(-2.7, 3.9, 3.1, '#ff5a30', .42); lantern(2.7, 3.9, 3.1, '#ff5a30', .42);

  // five stalls
  const goods = {
    pc(g) { [-1.05, 0, 1.05].forEach((x, i) => { add(g, box, dark, x, 1.62, 0, .9, .64, .08); add(g, new THREE.PlaneGeometry(.8, .54), new THREE.MeshBasicMaterial({ map: screenTex(['#1ec8d8', '#ff7a45', '#7bd66a'][i], '#17346b') }), x, 1.62, .05); add(g, box, dark, x, 1.24, 0, .12, .2, .1); }); },
    pg(g) { for (let i = 0; i < 6; i++) { const p = new THREE.Group(); p.position.set(-1.25 + i * .5, 1.52, .05 + (i % 2) * .22); p.rotation.set(-.14, (i - 2.5) * -.09, 0); add(p, box, dark, 0, 0, 0, .36, .7, .05); add(p, new THREE.PlaneGeometry(.31, .62), new THREE.MeshBasicMaterial({ map: screenTex(['#ff9d2e', '#ff4f6d', '#2ec5b6'][i % 3], '#6a1f2f') }), 0, 0, .03); g.add(p); } },
    card(g) { ['中', '發', '東', '南', '中', '發', '萬'].forEach((c, i) => { const m = add(g, box, [cream, cream, cream, cream, new THREE.MeshBasicMaterial({ map: tileTex(c) }), lam('#1d7a55')], -1.2 + i * .4, 1.42, .1 + Math.sin(i) * .08, .34, .46, .2); m.rotation.y = (i - 3) * -.05; }); },
    fish(g) {
      add(g, box, new THREE.MeshBasicMaterial({ color: '#1fb9ad', transparent: true, opacity: .42, depthWrite: false }), 0, 1.72, 0, 2.7, 1, .8);
      const sh = new THREE.Shape(); sh.moveTo(-.2, 0); sh.quadraticCurveTo(0, .15, .16, 0); sh.lineTo(.3, .12); sh.lineTo(.3, -.12); sh.lineTo(.16, 0); sh.quadraticCurveTo(0, -.15, -.2, 0);
      g.userData.fish = []; for (let i = 0; i < 9; i++) g.userData.fish.push(add(g, new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: ['#ff8a3c', '#fff0cf', '#ff5638'][i % 3], side: THREE.DoubleSide }), 0, 1.4 + (i % 4) * .2, -.2 + (i % 3) * .22));
    },
    bac(g) {
      add(g, new THREE.CylinderGeometry(1.35, 1.35, .1, 40), lam('#176a55', { emissive: '#06281f' }), 0, 1.27, 0, 1, 1, .5); add(g, new THREE.TorusGeometry(1.35, .06, 8, 48), gold, 0, 1.33, 0, 1, .5, 1).rotation.x = Math.PI / 2;
      [-.7, -.35, .35, .7].forEach((x, i) => { const m = add(g, box, cream, x, 1.52, .1, .28, .4, .015); m.rotation.x = -.3; add(m, new THREE.CircleGeometry(.2, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? '#c23a28' : '#1b2a30' }), 0, 0, .7, 1.1, .8, 1); });
    },
  };
  const stalls = ORDER.map((id, i) => {
    const side = i % 2 ? -1 : 1, z = -7 - i * 10, g = new THREE.Group(), cat = CATS[id];
    g.position.set(side * 5, 0, z); g.rotation.y = -side * .95; world.add(g);
    add(g, box, wood, 0, .6, 0, 3.4, 1.2, 1); add(g, box, lam('#ffffff', { map: frontTex(cat.color) }), 0, .62, .52, 3.1, .85, .04);
    add(g, box, dark, 0, 1.7, -1.1, 3.6, 3.4, .1);
    for (const x of [-1.7, 1.7]) add(g, box, wood, x, 1.7, .55, .1, 3.4, .1);
    const aw = add(g, new THREE.PlaneGeometry(4, 1.9), lam('#ffffff', { map: awningTex(cat.color), transparent: true, alphaTest: .4, side: THREE.DoubleSide }), 0, 2.98, .55); aw.rotation.x = -1.02;
    const sign = new THREE.MeshBasicMaterial({ map: signTex(cat.zh, cat.th, cat.color), toneMapped: false });
    add(g, box, [wood, wood, wood, wood, sign, wood], 0, 3.95, .1, 3.3, .84, .14);
    const items = new THREE.Group(); g.add(items); goods[id](items);
    const light = new THREE.PointLight('#ffb066', 0, 9, 1.6); light.position.set(0, 2.5, 1.5); g.add(light);
    g.updateMatrixWorld(true);
    for (const x of [-1.9, 1.9]) { const p = new THREE.Vector3(x, 2.35, 1.1).applyMatrix4(g.matrixWorld); lantern(p.x, p.y, p.z, cat.color, .3, i); }
    return { side, z, light, sign, items, on: 0 };
  });
  // small dark carts fill the gaps
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1, g = new THREE.Group(); g.position.set(side * 5.6, 0, -7 - i * 5.1 - (i % 2 ? 0 : .2)); 
    if (stalls.some(s => s.side === side && Math.abs(s.z - g.position.z) < 4)) continue;
    g.rotation.y = -side * 1.4; world.add(g); add(g, box, wood, 0, .5, 0, 2, 1, .9); const a = add(g, new THREE.PlaneGeometry(2.6, 1.4), lam('#fff', { map: awningTex(['#1f7a78', '#b5432c'][i % 2]), transparent: true, alphaTest: .4, side: THREE.DoubleSide }), 0, 2.4, .3); a.rotation.x = -1; add(g, box, wood, -1, 1.3, 0, .08, 2.5, .08); add(g, box, wood, 1, 1.3, 0, .08, 2.5, .08);
  }

  // the street ends in the sky: released lanterns
  for (let i = 0; i < (small ? 46 : 90); i++) lantern((rnd() - .5) * 34, 3 + rnd() * 24, -68 - rnd() * 16, tones[i % 4], .22 + rnd() * .38, -2);
  const body = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshBasicMaterial(), lan.length);
  const cap = new THREE.InstancedMesh(new THREE.CylinderGeometry(.45, .45, 2.1, 12), lam('#c98b35', { emissive: '#4a2c08' }), lan.length);
  body.frustumCulled = cap.frustumCulled = false; world.add(body, cap);
  const gp = new Float32Array(lan.length * 3), gc = new Float32Array(lan.length * 3), gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('color', new THREE.BufferAttribute(gc, 3));
  const gm = new THREE.PointsMaterial({ map: glow, size: 2.3, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .5 });
  const pts = new THREE.Points(gg, gm); pts.frustumCulled = false; world.add(pts);

  // wet street: a mirrored world under a see-through ground
  const mirror = new THREE.Group(); mirror.scale.y = -1; scene.add(mirror);
  if (!small) world.children.forEach(o => { if (o.isInstancedMesh || o.isPoints) return; const c = o.clone(); c.traverse(n => { if (n.isPointLight) n.visible = false; }); mirror.add(c); });
  for (const o of [body, pts]) { const c = o.isPoints ? new THREE.Points(gg, gm) : new THREE.InstancedMesh(body.geometry, body.material, lan.length); if (c.isInstancedMesh) { c.instanceMatrix = body.instanceMatrix; mirror.userData.body = c; } c.frustumCulled = false; mirror.add(c); }
  const ground = add(scene, new THREE.PlaneGeometry(60, 110), new THREE.MeshBasicMaterial({ transparent: true, opacity: .84, map: tex(512, 512, (g) => { g.fillStyle = '#0d2b33'; g.fillRect(0, 0, 512, 512); g.strokeStyle = 'rgba(2,12,16,.55)'; g.lineWidth = 3; for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) { g.fillStyle = `rgba(120,170,175,${rnd() * .07})`; const X = x * 128 - (y % 2) * 64; g.fillRect(X, y * 64, 128, 64); g.strokeRect(X, y * 64, 128, 64); } }) }), 0, 0, -30);
  ground.rotation.x = -Math.PI / 2; ground.material.map.wrapS = ground.material.map.wrapT = THREE.RepeatWrapping; ground.material.map.repeat.set(16, 30);

  // steam
  const steam = []; for (let i = 0; i < (small ? 8 : 18); i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ffdcb0', transparent: true, opacity: .1, depthWrite: false })); const s = stalls[i % 5]; m.userData = { x: s.side * 4.4 + rnd() * 1.4 - .7, z: s.z + rnd() * 2, t: rnd() }; scene.add(m); steam.push(m); }

  // camera path: gate, five stops, end of street
  const V = (x, y, z) => new THREE.Vector3(x, y, z); let keys;
  const build = () => {
    const tall = cam.aspect < .8;
    keys = [{ p: V(0, 1.75, tall ? 20 : 15.5), l: V(0, tall ? 2.2 : 3.2, 0) }];
    stalls.forEach(s => {
      const nx = -s.side * Math.sin(.95), nz = Math.cos(.95), d = tall ? 7.4 : 6.4, cx = s.side * 5, side = tall ? 0 : 1.75;
      keys.push({ p: V(cx + nx * d, 2.1, s.z + nz * d), l: V(cx - s.side * side * nz, tall ? 1.35 : 2.2, s.z - side * Math.sin(.95)) });
    });
    keys.push({ p: V(0, 3.2, -52), l: V(0, 11, -75) });
  };
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = cam.aspect < .8 ? 58 : 48; cam.updateProjectionMatrix(); build(); };
  size(); addEventListener('resize', size);

  let slow = 0, seen = 0, level = 0, prog = 0, cur = 0, mx = 0, my = 0, live = true; const look = V(0, 0, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = V(0, 0, 0), pv = V(0, 0, 0), col = new THREE.Color();
  if (matchMedia('(pointer:fine)').matches) addEventListener('pointermove', ev => { mx = ev.clientX / innerWidth - .5; my = ev.clientY / innerHeight - .5; });
  new IntersectionObserver(([x]) => { live = x.isIntersecting; }).observe(canvas);
  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame); if (!live) return;
    const raw = clock.getDelta();
    // weak graphics: first lower the resolution, then drop the reflection and steam
    if (++seen > 20 && level < 3 && raw < .5) { slow = raw > .034 ? slow + 1 : Math.max(0, slow - 1); if (slow > 14) { slow = 0; level++; renderer.setPixelRatio([1, .75, .55][level - 1]); size(); if (level > 1) { mirror.visible = false; ground.material.opacity = 1; steam.forEach(m => { m.visible = false; }); } } }
    const dt = Math.min(raw, .05), T = calm ? 0 : clock.elapsedTime;
    cur += (prog - cur) * (calm ? 1 : 1 - Math.exp(-dt * 6));
    const k = clamp(cur) * 6, i = Math.min(5, Math.floor(k)), f = smooth(clamp((k - i - .16) / .68));
    cam.position.lerpVectors(keys[i].p, keys[i + 1].p, f); look.lerpVectors(keys[i].l, keys[i + 1].l, f);
    if (!calm) { cam.position.y += Math.sin(k * 14) * .035 * Math.sin(f * Math.PI); cam.position.x += mx * .5; cam.position.y -= my * .25; }
    cam.lookAt(look);
    stalls.forEach((s, n) => {
      const near = clamp(1.25 - Math.abs(k - (n + 1)) * 1.5); s.on += (near - s.on) * (calm ? 1 : .09);
      s.light.intensity = s.on * 34; s.sign.color.setScalar(Math.min(1, .3 + s.on * .75));
      s.items.children.forEach(o => { const mt = Array.isArray(o.material) ? o.material[4] : o.material; if (mt && mt.isMeshBasicMaterial && !mt.transparent && mt.map) mt.color.setScalar(.3 + s.on * .8); });
      (s.items.userData.fish || []).forEach((o, j) => { const a = T * (.35 + j * .05) + j * 1.7; o.position.x = Math.sin(a) * 1.1; o.scale.x = Math.cos(a) > 0 ? -1 : 1; });
    });
    lan.forEach((l, n) => {
      const a = Math.sin(T * 1.1 + l.ph) * .11, b = l.stall < 0 ? .85 + Math.sin(T * 2 + l.ph) * .06 : .15 + stalls[l.stall].on;
      pv.set(l.x + a * .5, l.stall === -2 ? 3 + (l.y - 3 + T * .35) % 24 : l.y, l.z); q.setFromEuler(e.set(0, 0, a)); body.setMatrixAt(n, m4.compose(pv, q, sc.set(l.s, l.s * .86, l.s))); cap.setMatrixAt(n, m4.compose(pv, q, sc.set(l.s, l.s, l.s)));
      body.setColorAt(n, col.copy(l.c).multiplyScalar(b * 1.25)); gp.set([pv.x, pv.y, pv.z], n * 3); gc.set([l.c.r * b, l.c.g * b, l.c.b * b], n * 3);
    });
    body.instanceMatrix.needsUpdate = cap.instanceMatrix.needsUpdate = body.instanceColor.needsUpdate = gg.attributes.position.needsUpdate = gg.attributes.color.needsUpdate = true;
    mirror.userData.body.instanceColor = body.instanceColor;
    steam.forEach(m => { const u = (m.userData.t + T * .07) % 1; m.position.set(m.userData.x + Math.sin(u * 5) * .3, 1.4 + u * 3, m.userData.z); m.scale.setScalar(.8 + u * 2.4); m.material.opacity = Math.sin(u * Math.PI) * .09; });
    renderer.render(scene, cam);
  }
  frame();
  return { set: v => { prog = v; } };
}
