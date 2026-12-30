import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CATS } from './store.js';

const ORDER = ['pc', 'pg', 'card', 'fish', 'bac'];
const A = new URL('../assets/', import.meta.url).href;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = v => v * v * (3 - 2 * v);
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = a => a[Math.floor(rnd() * a.length)];

function paint(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const grain = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rnd() > .5 ? '255,240,210' : '20,8,2'},${rnd() * a})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 26, 1 + rnd() * 2); } };
const softGlow = () => paint(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.32)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });

function screen(kind, i) {
  return paint(256, kind === 'phone' ? 480 : 192, (g, w, h) => {
    const sky = [['#ff8f4d', '#4b1f5e'], ['#ffd36b', '#d8432b'], ['#45d6d0', '#0c3f66'], ['#ff6f91', '#5a1748'], ['#9be15d', '#0d5e52'], ['#7ab8ff', '#222a72']][i % 6];
    const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, sky[0]); l.addColorStop(1, sky[1]); g.fillStyle = l; g.fillRect(0, 0, w, h);
    if (kind === 'phone') {
      g.fillStyle = 'rgba(30,6,10,.55)'; g.fillRect(18, 130, w - 36, 210);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const x = 58 + c * 70, y = 168 + r * 67; g.fillStyle = '#fff3d6'; g.fillRect(x - 30, y - 29, 60, 58); g.fillStyle = ['#e24a2e', '#e9a93a', '#1f9a8c', '#c0457c'][(r * 2 + c + i) % 4]; g.beginPath(); if ((r + c + i) % 2) g.arc(x, y, 19, 0, 7); else { g.moveTo(x, y - 21); g.lineTo(x + 19, y); g.lineTo(x, y + 21); g.lineTo(x - 19, y); } g.fill(); }
      g.fillStyle = '#ffe9b8'; g.font = '46px "ZCOOL XiaoWei",serif'; g.textAlign = 'center'; g.fillText(['灯笼转转', '糖画小龙', '芒果派对'][i % 3], w / 2, 88); g.beginPath(); g.arc(w / 2, 402, 34, 0, 7); g.fillStyle = '#ff8a3c'; g.fill();
    } else {
      g.fillStyle = '#1a1330'; g.beginPath(); g.moveTo(w * .46, h * .45); g.lineTo(w * .54, h * .45); g.lineTo(w, h); g.lineTo(0, h); g.fill();
      g.fillStyle = '#ffe9b8'; for (let k = 0; k < 6; k++) { const u = (k + .4) / 6, y = h * (.45 + .55 * u * u); g.fillRect(w / 2 - 1 - u * 4, y, 2 + u * 8, 3 + u * 14); }
      g.fillStyle = '#ff4e3a'; g.fillRect(w * (.36 + i * .1), h * .74, 46, 20); g.fillStyle = '#ffd9c9'; g.fillRect(w * (.36 + i * .1) + 9, h * .69, 28, 11);
      g.fillStyle = 'rgba(255,255,255,.9)'; g.font = '700 18px sans-serif'; g.fillText(`${128 + i * 37} km/h`, 12, 24);
    }
  });
}
const signArt = (zh, th, color) => paint(1024, 260, (g, w, h) => {
  g.fillStyle = '#2b130a'; g.fillRect(0, 0, w, h); g.fillStyle = color; g.globalAlpha = .55; g.fillRect(22, 22, w - 44, h - 44); g.globalAlpha = 1; grain(g, w, h, 900, .13);
  g.strokeStyle = '#d9a448'; g.lineWidth = 9; g.strokeRect(24, 24, w - 48, h - 48); g.lineWidth = 2; g.strokeRect(40, 40, w - 80, h - 80);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 8; g.shadowOffsetY = 5; g.fillStyle = '#ffe7b4';
  g.font = '130px "ZCOOL XiaoWei",serif'; g.fillText(zh, w / 2, th ? 108 : 138); if (th) { g.font = '500 46px "Noto Sans Thai",sans-serif'; g.fillText(th, w / 2, 202); }
});
const cloth = color => paint(1024, 512, (g, w, h) => {
  for (let i = 0; i < 12; i++) { const x = i * w / 12, s = w / 12; g.fillStyle = i % 2 ? '#d9c6a0' : color; g.fillRect(x, 0, s, h - 46); g.beginPath(); g.ellipse(x + s / 2, h - 46, s / 2, 44, 0, 0, Math.PI); g.fill(); }
  g.globalCompositeOperation = 'source-atop'; grain(g, w, h, 1600, .1); const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(30,14,6,.5)'); l.addColorStop(.25, 'rgba(30,14,6,.08)'); l.addColorStop(1, 'rgba(30,14,6,.3)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
});
const paper = () => paint(256, 256, (g, w, h) => {
  const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#7a7a7a'); l.addColorStop(.35, '#d8d8d8'); l.addColorStop(.62, '#ffffff'); l.addColorStop(1, '#8a8a8a'); g.fillStyle = l; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 22; i++) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, i * h / 22, w, 2); } for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * .07})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 20, 2 + rnd() * 9); }
});
const windowArt = () => paint(256, 320, (g, w, h) => {
  const l = g.createRadialGradient(w * .5, h * .25, 10, w * .5, h * .4, h * .75); l.addColorStop(0, '#ffe0a0'); l.addColorStop(.5, '#e08a3a'); l.addColorStop(1, '#5a2410'); g.fillStyle = l; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(90,30,12,.5)'; for (let i = 0; i < 5; i++) { g.fillRect(i * 13, 0, 7, h); g.fillRect(w - i * 13 - 7, 0, 7, h); } g.fillStyle = 'rgba(30,10,4,.55)'; g.fillRect(60, h * .7, 50, h * .3); g.fillRect(140, h * .62, 30, h * .38);
});
const shopArt = () => paint(512, 384, (g, w, h) => {
  const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#ffd690'); l.addColorStop(.5, '#b8652a'); l.addColorStop(1, '#2a1008'); g.fillStyle = l; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 3; r++) { g.fillStyle = '#4a2010'; g.fillRect(20, 110 + r * 80, w - 40, 9); for (let x = 30; x < w - 40;) { const s = 12 + rnd() * 26, t = 22 + rnd() * 42; g.fillStyle = `hsl(${pick([12, 28, 42, 160, 190])},${35 + rnd() * 30}%,${20 + rnd() * 30}%)`; g.fillRect(x, 110 + r * 80 - t, s, t); x += s + 5; } }
  g.filter = 'blur(5px)'; g.drawImage(g.canvas, 0, 0); g.filter = 'none';
});
const vert = (txt, bg) => paint(160, 640, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); grain(g, w, h, 200, .1); g.strokeStyle = '#ffe2a6'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#fff0cc'; g.font = '112px "ZCOOL XiaoWei",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; [...txt].forEach((c, i) => g.fillText(c, w / 2, h * (i + .5) / txt.length * .9 + h * .05)); });

// box with texture coordinates in metres, so real materials keep their real size
function boxGeo(sx, sy, sz, uv = .5) {
  const g = new THREE.BoxGeometry(sx, sy, sz), u = g.attributes.uv, d = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]], o = rnd();
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; u.setXY(k, u.getX(k) * d[f][0] * uv + o, u.getY(k) * d[f][1] * uv + o); }
  return g;
}

export async function buildStreet(canvas, { calm = false, film = false } = {}) {
  const man = new THREE.LoadingManager(), tl = new THREE.TextureLoader(man), gl = new GLTFLoader(man);
  const T = (n, k, s) => { const t = tl.load(`${A}tex/${n}_${k}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (s) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const pbr = (n, o = {}) => { const r = T(n, 'r'); return new THREE.MeshStandardMaterial({ map: T(n, 'd', 1), normalMap: T(n, 'n'), roughnessMap: r, ...o }); };
  const names = ['television_02', 'tea_set_01', 'chinese_stool', 'plastic_monobloc_chair_01', 'exterior_aircon_unit', 'wicker_basket_02', 'food_lychee_01', 'food_lime_01', 'potted_plant_04', 'wooden_stool_02', 'utility_box_01', 'plastic_crate_02', 'sungka_board'];
  const [hdr, ...mods] = await Promise.all([new RGBELoader().loadAsync(A + 'tex/street.hdr'), ...names.map(n => gl.loadAsync(`${A}models/${n}.gltf`))]);
  const M = Object.fromEntries(names.map((n, i) => [n, mods[i].scene]));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: film });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = paint(16, 512, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#06121f'); l.addColorStop(.55, '#0f2d40'); l.addColorStop(1, '#1c4450'); g.fillStyle = l; g.fillRect(0, 0, w, h); }); scene.fog = new THREE.FogExp2('#143442', .021);
  const pm = new THREE.PMREMGenerator(renderer); hdr.mapping = THREE.EquirectangularReflectionMapping; scene.environment = pm.fromEquirectangular(hdr).texture; hdr.dispose();
  const cam = new THREE.PerspectiveCamera(48, 1, .1, 120);
  scene.add(new THREE.HemisphereLight('#6fb0d0', '#1c2228', 1.15));
  const moon = new THREE.DirectionalLight('#8fc4ee', .75); moon.position.set(-6, 20, 8); scene.add(moon);

  const E = .42, mats = {
    plasterA: pbr('blue_plaster_weathered', { envMapIntensity: E }), plasterB: pbr('red_plaster_weathered', { envMapIntensity: E }), plasterC: pbr('damaged_plaster', { envMapIntensity: E }),
    wood: pbr('weathered_brown_planks', { envMapIntensity: .6 }), woodDark: pbr('weathered_brown_planks', { color: '#6b4a38', envMapIntensity: .5 }), shutter: pbr('corrugated_iron_02', { color: '#a9b4b0', metalness: .5, envMapIntensity: .6 }),
    roof: pbr('clay_roof_tiles_02', { color: '#b99c8c', side: THREE.DoubleSide, envMapIntensity: .6 }), roofGreen: pbr('clay_roof_tiles_02', { color: '#4f9a86', side: THREE.DoubleSide, envMapIntensity: .9 }),
    lacquer: new THREE.MeshStandardMaterial({ color: '#8c1c12', roughness: .34, envMapIntensity: .9 }), gold: new THREE.MeshStandardMaterial({ color: '#c8923c', roughness: .38, metalness: .85, envMapIntensity: 1.6 }),
    stone: pbr('damaged_plaster', { color: '#9a9a92', envMapIntensity: .5 }), black: new THREE.MeshStandardMaterial({ color: '#14110f', roughness: .5, metalness: .3 }), glass: new THREE.MeshStandardMaterial({ color: '#0a1a22', roughness: .08, metalness: .2, envMapIntensity: 1.3 }),
    lit: new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: windowArt(), emissiveIntensity: 1.25 }), shop: new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: shopArt(), emissiveIntensity: 1.1 }),
  };
  const bags = new Map();
  // collect static parts by material, then merge each bag into one mesh
  const put = (mat, geo, x, y, z, ry = 0, rx = 0, rz = 0, parent) => { const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)); geo = geo.index ? geo.toNonIndexed() : geo; geo.applyMatrix4(m); if (parent) geo.applyMatrix4(parent); if (!bags.has(mat)) bags.set(mat, []); bags.get(mat).push(geo); };
  const box = (mat, x, y, z, sx, sy, sz, p, ry = 0, rx = 0, rz = 0) => put(mats[mat] || mat, boxGeo(sx, sy, sz), x, y, z, ry, rx, rz, p);
  const cyl = (mat, x, y, z, r, h, p, r2 = r) => put(mats[mat] || mat, new THREE.CylinderGeometry(r2, r, h, 20), x, y, z, 0, 0, 0, p);
  const model = (n, x, y, z, s, ry, parent = scene) => { const o = M[n].clone(true); o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = ry; o.traverse(c => { if (c.isMesh) { c.castShadow = c.receiveShadow = true; c.material.envMapIntensity = .7; } }); parent.add(o); return o; };

  const lan = [], bulbs = [];
  const lantern = (x, y, z, c, s = .3, stall = -1) => lan.push({ x, y, z, c: new THREE.Color(c), s, stall, ph: rnd() * 6 });
  const wire = (a, b, sag, r = .012) => { const c = new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, .5).setY((a.y + b.y) / 2 - sag * 2), b); put(mats.black, new THREE.TubeGeometry(c, 18, r, 4), 0, 0, 0); return c; };
  function slopeRoof(mat, w, d, h, lift, p, both = true) { // curved eaves
    for (const sgn of both ? [1, -1] : [1]) { const g = new THREE.PlaneGeometry(1, 1, 24, 8), a = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < a.count; i++) { const s = a.getX(i) * 2, v = .5 - a.getY(i); a.setXYZ(i, s * w / 2 * (1 + v * .05), h * (1 - v) * (1 - v * .35) + Math.pow(Math.abs(s), 3) * lift * (.4 + v * .6), sgn * v * d); u.setXY(i, s * w * .28, v * d * .55); } g.computeVertexNormals(); put(mats[mat], g, 0, 0, 0, 0, 0, 0, p); }
  }

  // ---- shophouses
  const words = ['茶', '面馆', '灯笼', '糖水铺', '书局', '米线', '钟表', '花店', '豆花'], bgs = ['#7d1c12', '#0f4a48', '#8a4a12', '#33204e'];
  for (const side of [-1, 1]) for (let i = 0; i < 12; i++) {
    const w = 5.9, z = 7 - i * 6, H = 3.2, fl = 2 + (rnd() > .45 ? 1 : 0), h = 3.4 + (fl - 1) * H, P = new THREE.Matrix4().makeRotationY(-side * Math.PI / 2).setPosition(side * 7.9, 0, z), wall = pick(['plasterA', 'plasterB', 'plasterC']);
    box(wall, 0, h / 2, -2, w, h, 4, P); box('stone', 0, h + .12, -1.85, w + .2, .26, 4.2, P); for (const x of [-w / 2, w / 2]) box('stone', x, h / 2, .1, .34, h, .34, P);
    if (rnd() > .42) { box(mats.shop, 0, 1.55, .02, 0, 0, 0, P); put(mats.shop, new THREE.PlaneGeometry(4.5, 2.7), 0, 1.45, .03, 0, 0, 0, P); for (const x of [-2.3, -.75, .75, 2.3]) box('woodDark', x, 1.45, .08, .1, 2.8, .12, P); } else { box('shutter', 0, 1.4, .06, 4.5, 2.8, .06, P); box('black', 0, 2.88, .1, 4.7, .2, .26, P); }
    if (rnd() > .3) { const pp = P.clone().multiply(new THREE.Matrix4().makeTranslation(0, 3.05, .05)); slopeRoof('roof', w - .3, 1.2, .5, 0, pp, false); }
    for (let f = 1; f < fl; f++) {
      const y = 3.4 + (f - 1) * H + 1.5; box('stone', 0, y - 1.42, .1, w, .16, .3, P);
      for (const x of [-1.75, 0, 1.75]) { const on = rnd() > .5; put(on ? mats.lit : mats.glass, new THREE.PlaneGeometry(.92, 1.6), x, y, .03, 0, 0, 0, P); box('wood', x, y + .85, .06, 1.12, .1, .14, P); box('wood', x, y - .85, .09, 1.16, .1, .2, P); for (const e of [-.5, 0, .5]) box('wood', x + e, y, .06, e ? .09 : .05, 1.7, .1, P); box('wood', x, y + .2, .06, .92, .05, .08, P); if (rnd() > .35) for (const e of [-1, 1]) box('woodDark', x + e * .74, y, .12, .4, 1.62, .05, P, e * .35); }
      if (rnd() > .6) { box('stone', 0, y - 1.28, .6, w * .8, .12, 1, P); for (let k = 0; k < 15; k++) box('black', -2.2 + k * .315, y - .8, 1.05, .03, .85, .03, P); box('black', 0, y - .38, 1.05, w * .8, .05, .06, P); }
    }
    const roofP = P.clone().multiply(new THREE.Matrix4().makeTranslation(0, h + .2, -1.8)); slopeRoof('roof', w + .3, 2.6, 1.15, .12, roofP);
    if (rnd() > .35) { const o = model('exterior_aircon_unit', side * 7.62, 3.6 + rnd() * .5, z + pick([-1, 1]) * 2.2, 1, -side * Math.PI / 2); o.children.slice(1).forEach(c => { c.visible = false; }); o.children[0]?.position.set(0, 0, 0); }
    if (rnd() > .3) { const t = pick(words), m = new THREE.MeshStandardMaterial({ map: vert(t, pick(bgs)), roughness: .55, emissiveIntensity: .55, emissive: '#fff' }); m.emissiveMap = m.map; const sg = new THREE.Mesh(new THREE.BoxGeometry(.74, 2.3, .14), [mats.black, mats.black, mats.black, mats.black, m, m]); sg.position.set(side * 7.1, 4.6, z + 2.6); scene.add(sg); box('black', side * 7.4, 5.6, z + 2.6, .9, .05, .05); }
    if (rnd() > .6) model('utility_box_01', side * 7.45, .14, z - 2.6, 1.1, -side * Math.PI / 2);
    box('stone', side * 7.3, .07, z, 1.5, .14, 6);
  }
  for (let i = 0; i < 16; i++) { const z = 5 - i * 4.4 + rnd(); wire(V(-7.8, 7 + rnd() * 2, z), V(7.8, 6.6 + rnd() * 2.4, z - 3 + rnd() * 6), .5 + rnd() * .5, .014); }

  // ---- gate
  const G = new THREE.Matrix4().makeTranslation(0, 0, 3);
  for (const [x, h, r] of [[-3.3, 5.6, .27], [3.3, 5.6, .27], [-5.5, 4.3, .2], [5.5, 4.3, .2]]) { cyl('lacquer', x, h / 2 + .3, 0, r, h, G); cyl('stone', x, .22, 0, r * 2, .44, G, r * 1.5); cyl('gold', x, .5, 0, r * 1.18, .12, G); cyl('gold', x, h - .1, 0, r * 1.15, .16, G); }
  const beam = new THREE.MeshStandardMaterial({ roughness: .5, envMapIntensity: .8, map: paint(1024, 96, (g, w, h) => { g.fillStyle = '#0f4f4c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { const x = i * 64 + 32; g.fillStyle = i % 2 ? '#a3281a' : '#1d6f8c'; g.beginPath(); g.moveTo(x - 28, 48); g.lineTo(x, 14); g.lineTo(x + 28, 48); g.lineTo(x, 82); g.fill(); g.strokeStyle = '#e2b04e'; g.lineWidth = 4; g.stroke(); g.beginPath(); g.arc(x, 48, 9, 0, 7); g.fillStyle = '#f2d590'; g.fill(); } g.fillStyle = '#d29a3e'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6); grain(g, w, h, 500, .12); }) });
  const plain = (m, x, y, z, a, b, c) => put(m, new THREE.BoxGeometry(a, b, c), x, y, z, 0, 0, 0, G);
  plain(beam, 0, 4.35, 0, 7.4, .5, .4); plain(beam, 0, 5.9, 0, 8, .46, .5); for (const x of [-4.5, 4.5]) { plain(beam, x, 3.65, 0, 2.4, .4, .34); slopeRoof('roofGreen', 3.3, .95, .6, .28, G.clone().multiply(new THREE.Matrix4().makeTranslation(x, 4.55, 0))); }
  for (let i = 0; i < 11; i++) for (const zz of [-.42, .42]) { box('gold', -3.75 + i * .75, 6.24, zz, .2, .22, .4, G); box('lacquer', -3.75 + i * .75, 6.42, zz * 1.4, .34, .14, .5, G); }
  slopeRoof('roofGreen', 9.6, 1.55, 1.15, .62, G.clone().multiply(new THREE.Matrix4().makeTranslation(0, 6.5, 0))); box('gold', 0, 7.72, 0, 7.6, .16, .22, G);
  const gs = signArt('灯 市', '', '#7a140c'), gm = new THREE.MeshStandardMaterial({ map: gs, emissiveMap: gs, emissive: '#fff', emissiveIntensity: .75, roughness: .5 }); const gsign = new THREE.Mesh(new THREE.BoxGeometry(3.7, .98, .22), [mats.gold, mats.gold, mats.gold, mats.gold, gm, gm]); gsign.position.set(0, 5.13, 3.16); scene.add(gsign);
  for (const x of [-2.45, 2.45]) lantern(x, 3.55, 3.1, '#ff4a22', .46); for (const x of [-4.5, 4.5]) lantern(x, 3.05, 3.1, '#ff6a2c', .3);

  // ---- lantern strings across the street
  const tones = ['#ff5a24', '#ff7a30', '#ff4220', '#ff9a48'];
  for (let r = 0; r < 14; r++) { const z = .4 - r * 4.4, c = wire(V(-7.7, 6.5, z), V(7.7, 6.5, z - (r % 3 - 1) * .8), .62, .016); for (let i = 0; i < 9; i++) { const p = c.getPoint((i + .7) / 9.4); lantern(p.x, p.y - .42, p.z, tones[(i * 2 + r) % 4], .23 + rnd() * .1); } }

  // ---- stalls
  const bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.1, 1.4) });
  const fishes = [], tileFace = c => paint(96, 128, g => { g.fillStyle = '#f3ead6'; g.fillRect(0, 0, 96, 128); g.fillStyle = c === '發' ? '#14694a' : c === '萬' || c === '中' ? '#b02a1c' : '#1b2f4c'; g.font = '84px "ZCOOL XiaoWei",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, 48, 68); });
  const pile = (n, x, z, y, count, s, g) => { for (let i = 0; i < count; i++) { const a = i * 2.4, r = .017 * Math.sqrt(i) * s * 1.25; const o = model(n, x + Math.cos(a) * r, y - r * .42, z + Math.sin(a) * r, s, rnd() * 6, g); o.rotation.z = rnd() * 2; } };
  const stand = (g, x, z, fruit) => { const b = model('wicker_basket_02', x, 0, z, 2.6, rnd() * 6, g); b.children.slice(1).forEach(c => { c.visible = false; }); pile(fruit, x, z, .52, 22, 2.3, g); };
  const goods = {
    pc(g) { [-1.08, 0, 1.08].forEach((x, i) => { model('television_02', x, 1.24, .02, 2.05, (1 - i) * .1, g); const s = new THREE.Mesh(new THREE.PlaneGeometry(.57, .44), new THREE.MeshBasicMaterial({ map: screen('tv', i), color: new THREE.Color(1.5, 1.5, 1.5) })); s.position.set(x + (1 - i) * .025, 1.73, .285); s.rotation.y = (1 - i) * .1; g.add(s); g.userData.scr.push(s.material); }); model('plastic_monobloc_chair_01', -.75, 0, 1.55, 1.1, 2.7, g); model('plastic_monobloc_chair_01', .85, 0, 1.7, 1.1, 3.6, g); },
    pg(g) { for (let i = 0; i < 6; i++) { const p = new THREE.Group(), m = new THREE.MeshBasicMaterial({ map: screen('phone', i), color: new THREE.Color(1.35, 1.35, 1.35) }); p.position.set(-1.3 + i * .52, 1.62, .02 + (i % 2) * .16); p.rotation.set(-.2, (2.5 - i) * .07, 0); const s = new THREE.Shape(); const w = .2, h = .38, r = .05; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); const b = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .02, bevelSize: .008, bevelThickness: .008, bevelSegments: 2 }), mats.black); b.castShadow = true; const f = new THREE.Mesh(new THREE.PlaneGeometry(.37, .7), m); f.position.z = .03; const st = new THREE.Mesh(new THREE.BoxGeometry(.24, .05, .22), mats.wood); st.position.set(0, -.39, .02); p.add(b, f, st); g.add(p); g.userData.scr.push(m); } model('potted_plant_04', -1.5, 1.24, -.3, 1.7, 1, g); model('potted_plant_04', 1.52, 1.24, -.3, 1.6, 2, g); model('wooden_stool_02', -.7, 0, 1.5, 2.7, .3, g); model('wooden_stool_02', .8, 0, 1.6, 2.7, -.4, g); },
    card(g) { const ivory = new THREE.MeshStandardMaterial({ color: '#efe4cb', roughness: .3 }), jade = new THREE.MeshStandardMaterial({ color: '#0f6a4c', roughness: .3 }); ['中', '發', '東', '南', '西', '北', '萬', '中', '發'].forEach((c, i) => { const m = new THREE.Group(), a = new THREE.Mesh(new THREE.BoxGeometry(.25, .34, .11), [ivory, ivory, ivory, ivory, new THREE.MeshStandardMaterial({ map: tileFace(c), roughness: .3 }), ivory]), b = new THREE.Mesh(new THREE.BoxGeometry(.25, .34, .05), jade); b.position.z = -.08; m.add(a, b); m.position.set(-1.16 + i * .29, 1.42, .2); m.rotation.y = (4 - i) * .02; g.add(m); a.castShadow = true; }); for (let i = 0; i < 16; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(.25, .15, .34), i % 2 ? jade : ivory); t.position.set(-1 + (i % 8) * .285, 1.32 + Math.floor(i / 8) * .155, -.24); t.castShadow = true; g.add(t); } model('sungka_board', 1.42, 1.25, .0, 1.5, .4, g); model('chinese_stool', -.8, 0, 1.45, 1.05, .3, g); model('chinese_stool', .7, 0, 1.6, 1.05, -.2, g); },
    fish(g) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(2.6, .92, .72), new THREE.MeshStandardMaterial({ color: '#0f7f86', emissive: '#0a6a72', emissiveIntensity: .8, transparent: true, opacity: .34, roughness: .03, depthWrite: false, envMapIntensity: 1.6 })); w.position.set(0, 1.73, 0); g.add(w); g.userData.tank = w.material;
      const back = new THREE.Mesh(new THREE.PlaneGeometry(2.56, .9), new THREE.MeshBasicMaterial({ map: paint(512, 180, (c, W, H) => { const l = c.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#3fd0cc'); l.addColorStop(.6, '#0f6470'); l.addColorStop(1, '#0a3038'); c.fillStyle = l; c.fillRect(0, 0, W, H); for (let i = 0; i < 34; i++) { c.strokeStyle = `hsl(${120 + rnd() * 50},45%,${14 + rnd() * 18}%)`; c.lineWidth = 3 + rnd() * 4; const x = rnd() * W; c.beginPath(); c.moveTo(x, H); c.quadraticCurveTo(x + 20 * (rnd() - .5), H * .7, x + 40 * (rnd() - .5), H * (.25 + rnd() * .5)); c.stroke(); } }) })); back.position.set(0, 1.73, -.34); g.add(back); g.userData.scr.push(back.material);
      for (const y of [1.25, 2.2]) for (const [z, x, a, b] of [[.36, 0, 2.68, .05], [-.36, 0, 2.68, .05]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(a, .05, b), mats.black); f.position.set(x, y, z); g.add(f); } for (const x of [-1.32, 1.32]) for (const z of [-.36, .36]) { const f = new THREE.Mesh(new THREE.BoxGeometry(.05, .96, .05), mats.black); f.position.set(x, 1.73, z); g.add(f); }
      const tail = new THREE.Shape(); tail.moveTo(0, 0); tail.quadraticCurveTo(.1, .12, .2, .13); tail.quadraticCurveTo(.13, 0, .2, -.13); tail.quadraticCurveTo(.1, -.12, 0, 0);
      for (let i = 0; i < 11; i++) { const m = new THREE.MeshStandardMaterial({ color: ['#a83a0c', '#8f7f66', '#a01f0a', '#a8661a'][i % 4], roughness: .35, emissive: ['#ff6a1f', '#a08e70', '#ff3f1c', '#ffae3d'][i % 4], emissiveIntensity: .1, side: THREE.DoubleSide }), f = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 10), m), t = new THREE.Mesh(new THREE.ShapeGeometry(tail), m), d = new THREE.Mesh(new THREE.ShapeGeometry(tail), m); b.scale.set(1, .52, .3); t.position.x = .1; d.position.set(-.06, .04, 0); d.rotation.z = 1; d.scale.setScalar(.5); f.add(b, t, d); f.userData = { x: -.78 + (i * .618 % 1) * 1.56, y: 1.44 + (i * .23 % .56), z: -.2 + (i % 4) * .13, p: i * 1.9, v: .22 + (i % 5) * .06 }; g.add(f); fishes.push(f); }
      model('plastic_crate_02', -.95, 0, 1.25, 1.5, .2, g); model('plastic_crate_02', -.9, .37, 1.25, 1.5, -.1, g); model('plastic_monobloc_chair_01', .8, 0, 1.6, 1.1, 3.4, g);
    },
    bac(g) { const felt = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, .07, 56), new THREE.MeshStandardMaterial({ color: '#0d4a38', roughness: .95 })); felt.scale.z = .42; felt.position.y = 1.29; felt.receiveShadow = true; const rim = new THREE.Mesh(new THREE.TorusGeometry(1.4, .055, 12, 64), mats.lacquer); rim.rotation.x = Math.PI / 2; rim.scale.y = .42; rim.position.y = 1.33; rim.castShadow = true; g.add(felt, rim); [['8', '#a5261a', '♥'], ['K', '#15120f', '♠'], ['3', '#15120f', '♣'], ['6', '#a5261a', '♦']].forEach(([n, c, s], i) => { const f = paint(180, 256, (k, w, h) => { k.fillStyle = '#a8a090'; k.fillRect(0, 0, w, h); k.fillStyle = c; k.font = '700 58px serif'; k.fillText(n, 14, 58); k.font = '110px serif'; k.textAlign = 'center'; k.fillText(s, w / 2, 176); }), m = new THREE.Mesh(new THREE.BoxGeometry(.29, .41, .008), new THREE.MeshStandardMaterial({ map: f, roughness: .45 })); m.position.set([-.62, -.3, .3, .62][i], 1.48, .22); m.rotation.set(-.62, 0, 0); m.castShadow = true; g.add(m); }); model('tea_set_01', -.05, 1.33, -.2, 1.35, .5, g); model('chinese_stool', -.85, 0, 1.5, 1.05, .2, g); model('chinese_stool', .85, 0, 1.55, 1.05, -.3, g); },
  };
  const stalls = ORDER.map((id, i) => {
    const side = i % 2 ? -1 : 1, z = -7 - i * 10, g = new THREE.Group(), c = CATS[id]; g.position.set(side * 5, 0, z); g.rotation.y = -side * .95; g.updateMatrixWorld(true); scene.add(g); const P = g.matrixWorld.clone(); g.userData.scr = [];
    box('wood', 0, 1.2, 0, 3.6, .09, 1.15, P); for (let k = 0; k < 5; k++) box('wood', 0, .17 + k * .235, .48, 3.3, .21, .05, P, 0, 0, (rnd() - .5) * .006); for (const x of [-1.62, 1.62]) box('woodDark', x, .6, 0, .09, 1.15, .95, P);
    for (const x of [-1.72, 1.72]) for (const zz of [-.95, .6]) box('woodDark', x, 1.72, zz, .11, 3.45, .11, P); box('woodDark', 0, 3.38, .6, 3.6, .11, .11, P); box('woodDark', 0, 3.38, -.95, 3.6, .11, .11, P); box('woodDark', 0, 1.7, -1.02, 3.5, 3.3, .05, P); for (const y of [2.35, 2.75]) box('wood', 0, y, -.82, 3.3, .05, .32, P);
    for (let k = 0; k < 13; k++) { const r = .06 + rnd() * .05, hh = .12 + rnd() * .16; put(new THREE.MeshStandardMaterial({ color: pick(['#b9502d', '#d9b15b', '#2e7b72', '#e8dcc0', '#6a2e2a']), roughness: .35 }), new THREE.CylinderGeometry(r, r * .9, hh, 14), -1.5 + k * .25, (k % 2 ? 2.375 : 2.775) + hh / 2, -.8, 0, 0, 0, P); }
    // skirt cloth under the counter and sagging awning
    const sk = new THREE.PlaneGeometry(3.3, .62, 60, 4), sa = sk.attributes.position; for (let k = 0; k < sa.count; k++) sa.setZ(k, Math.sin(sa.getX(k) * 9) * .035 * (.5 - sa.getY(k) / .62)); sk.computeVertexNormals(); const skm = new THREE.Mesh(sk, new THREE.MeshStandardMaterial({ color: new THREE.Color(c.color).multiplyScalar(.42), roughness: .92, side: THREE.DoubleSide, envMapIntensity: .4 })); skm.position.set(0, .87, .56); g.add(skm);
    const aw = new THREE.PlaneGeometry(4.3, 2.15, 48, 14), a = aw.attributes.position; for (let k = 0; k < a.count; k++) { const x = a.getX(k), v = .5 - a.getY(k) / 2.15; a.setXYZ(k, x, 3.62 - v * .95 - Math.sin(v * 3.1) * .1 - (v > .86 ? (v - .86) * 1.5 : 0) + Math.cos(x * 8.8) * .018 * v, -.75 + Math.min(v, .87) * 2.35); } aw.computeVertexNormals(); const awm = new THREE.Mesh(aw, new THREE.MeshStandardMaterial({ map: cloth(c.color), alphaTest: .5, side: THREE.DoubleSide, roughness: .94, envMapIntensity: .35 })); awm.castShadow = awm.receiveShadow = true; g.add(awm);
    const st = signArt(c.zh, c.th, c.color), sm = new THREE.MeshStandardMaterial({ map: st, emissiveMap: st, emissive: '#fff', emissiveIntensity: .2, roughness: .55, envMapIntensity: .5 }), sign = new THREE.Mesh(new THREE.BoxGeometry(3.3, .84, .12), [mats.woodDark, mats.woodDark, mats.woodDark, mats.woodDark, sm, mats.woodDark]); sign.position.set(0, 4.12, .3); g.add(sign); for (const x of [-1.2, 1.2]) box('woodDark', x, 3.75, .22, .08, .9, .08, P); for (const x of [-.95, .95]) { box('black', x, 4.68, .55, .03, .03, .5, P); cyl('black', x, 4.64, .82, .1, .1, P, .04); }
    goods[id](g); if (id !== 'fish') stand(g, id === 'pc' ? 1.98 : -2.05, .95, i % 2 ? 'food_lime_01' : 'food_lychee_01'); 
    const w = v => v.applyMatrix4(P); const curve = new THREE.QuadraticBezierCurve3(V(-1.95, 2.62, 1.28), V(0, 2.3, 1.36), V(1.95, 2.62, 1.28)); for (let k = 0; k < 11; k++) bulbs.push(w(curve.getPoint((k + .5) / 11))); put(mats.black, new THREE.TubeGeometry(curve, 16, .008, 4), 0, 0, 0, 0, 0, 0, P);
    for (const x of [-2.12, 2.12]) { const p = w(V(x, 2.2, 1.2)); lantern(p.x, p.y, p.z, id === 'fish' || id === 'pc' ? '#ff7a30' : '#ff4a24', .29, i); const q = w(V(x * .93, 3.3, .8)); wire(q, V(p.x, p.y + .3, p.z), 0, .008); }
    return { side, z, g, sm, on: 0, pos: w(V(0, 2.95, 2.5)), aim: w(V(0, 1.1, 0)), top: w(V(0, 4.6, 1.9)) };
  });
  // fruit carts between the stalls
  for (let i = 0; i < 6; i++) { const side = i % 2 ? 1 : -1, z = -4.5 - i * 9.6, g = new THREE.Group(); g.position.set(side * 6, .14, z); g.rotation.y = -side * 1.35; g.updateMatrixWorld(true); scene.add(g); const P = g.matrixWorld.clone(); box('wood', 0, .86, 0, 2.2, .08, .95, P); box('woodDark', 0, .5, 0, 2, .6, .8, P); for (const x of [-1.05, 1.05]) box('woodDark', x, 1.3, -.4, .07, 2.6, .07, P); const cm = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.5, 10, 6), new THREE.MeshStandardMaterial({ map: cloth(pick(['#8c2a1c', '#1b5f5a', '#a86a1c'])), alphaTest: .5, side: THREE.DoubleSide, roughness: .95, envMapIntensity: .3 })); cm.rotation.x = -1.2; cm.position.set(0, 2.55, .15); g.add(cm); for (let k = 0; k < 3; k++) { const x = -.7 + k * .7; const b = model('plastic_crate_02', x, .9, 0, 1.15, 0, g); pile(k % 2 ? 'food_lime_01' : 'food_lychee_01', x, 0, 1.16, 14, 2.4, g); } const p = V(0, 2.1, .5).applyMatrix4(P); lantern(p.x, p.y, p.z, '#ff8a3c', .2); }

  for (const [m, gs] of bags) { const list = gs.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; }); const mesh = new THREE.Mesh(mergeGeometries(list), m); mesh.castShadow = m !== mats.shop && m !== mats.lit; mesh.receiveShadow = true; scene.add(mesh); }

  // ---- instanced lanterns
  const sky0 = lan.length; for (let i = 0; i < 110; i++) lantern((rnd() - .5) * 40, 3 + rnd() * 26, -66 - rnd() * 24, tones[i % 4], .22 + rnd() * .4, -2);
  const prof = []; for (let i = 0; i <= 26; i++) { const u = i / 26, a = u * Math.PI; prof.push(new THREE.Vector2(Math.max(.34, Math.pow(Math.sin(a), .72)) * (1 + (i % 2 ? .014 : -.014)), -Math.cos(a) * .86)); }
  const pt = paper(), LM = new THREE.MeshBasicMaterial({ map: pt }), body = new THREE.InstancedMesh(new THREE.LatheGeometry(prof, 26), LM, lan.length), capG = mergeGeometries([new THREE.CylinderGeometry(.36, .36, .14, 16).translate(0, .88, 0), new THREE.CylinderGeometry(.36, .36, .14, 16).translate(0, -.88, 0), new THREE.CylinderGeometry(.02, .02, .4, 4).translate(0, 1.12, 0), new THREE.CylinderGeometry(.05, .13, .72, 10).translate(0, -1.3, 0)]), cap = new THREE.InstancedMesh(capG, mats.gold, lan.length), bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(.036, 10, 8), bulbM, bulbs.length);
  const m4 = new THREE.Matrix4(); bulbs.forEach((b, i) => bulb.setMatrixAt(i, m4.makeTranslation(b.x, b.y, b.z))); body.frustumCulled = cap.frustumCulled = bulb.frustumCulled = false; scene.add(body, cap, bulb);
  const glow = softGlow(), gp = new Float32Array(lan.length * 3), gc = new Float32Array(lan.length * 3), gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('color', new THREE.BufferAttribute(gc, 3));
  const pts = new THREE.Points(gg, new THREE.PointsMaterial({ map: glow, size: 2, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .16, fog: true })); pts.frustumCulled = false; scene.add(pts);

  // ---- light: two shadow spots leapfrog between stalls, warm street fill, gate
  const spots = [0, 1].map(() => { const s = new THREE.SpotLight('#ffb978', 0, 13, 1.12, .75, 1.5); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -.0006; s.shadow.normalBias = .03; s.shadow.radius = 5; s.shadow.autoUpdate = false; s.userData.at = -1; scene.add(s, s.target); return s; });
  const signL = [0, 1].map(() => { const p = new THREE.PointLight('#ffd09a', 0, 5, 1.6); scene.add(p); return p; });
  const fill = [0, 1, 2].map(() => { const p = new THREE.PointLight('#ff8a48', 13, 15, 1.5); scene.add(p); return p; });
  for (const x of [-2.2, 2.2]) { const p = new THREE.PointLight('#ff8a4c', 15, 11, 1.6); p.position.set(x, 3.3, 5.2); scene.add(p); } const up = new THREE.PointLight('#ffb070', 13, 11, 1.4); up.position.set(0, 7.4, 8); scene.add(up);

  // ---- wet stone with real planar reflection
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), vcam = new THREE.PerspectiveCamera(), tm = new THREE.Matrix4(), gmat = pbr('brick_pavement_03', { color: '#8f8a84', envMapIntensity: .35 }), wet = { value: 1 };
  for (const k of ['map', 'normalMap', 'roughnessMap']) gmat[k].repeat.set(26, 48); gmat.normalScale.set(1.1, 1.1);
  gmat.onBeforeCompile = s => { Object.assign(s.uniforms, { tRef: { value: rt.texture }, tMat: { value: tm }, wet });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 tMat; varying vec4 vRef; varying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wq=modelMatrix*vec4(transformed,1.); vW=wq.xyz; vRef=tMat*wq;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tRef; uniform float wet; varying vec4 vRef; varying vec3 vW;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <opaque_fragment>', `float pud=smoothstep(.42,.66,n2(vW.xz*.55)*.65+n2(vW.xz*1.7)*.35);
vec3 vn=normalize(vNormal); vec2 bend=(normal.xy-vn.xy)*mix(.075,.012,pud); vec2 ruv=vRef.xy/vRef.w+bend; float bl=mix(.011,.0025,pud);
vec3 rc=vec3(0.); for(int i=-3;i<=3;i++){ rc+=texture2D(tRef,ruv+vec2(bl*.35*float(i),bl*float(i))).rgb; rc+=texture2D(tRef,ruv+vec2(-bl*.35*float(i),bl*1.6*float(i))).rgb; } rc/=14.;
float fr=pow(1.-clamp(dot(normalize(vViewPosition),vn),0.,1.),3.2); outgoingLight*=mix(1.,.55,pud*wet); outgoingLight+=min(rc,vec3(3.))*wet*mix(.13+.5*fr,.3+.62*fr,pud);
#include <opaque_fragment>`); };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 110), gmat); ground.rotation.x = -Math.PI / 2; ground.position.z = -30; ground.receiveShadow = true; scene.add(ground);
  // steam
  const steam = []; for (let i = 0; i < 26; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ffcf9c', transparent: true, opacity: 0, depthWrite: false })), s = stalls[i % 5]; m.userData = { x: s.side * 4.9 + rnd() * 1.6 - .8, z: s.z + rnd() * 1.4 - .4, t: rnd() }; scene.add(m); steam.push(m); }

  const comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .3, .7, 1.25); comp.addPass(new RenderPass(scene, cam)); comp.addPass(bloom); comp.addPass(new OutputPass());

  let keys, ratio = Math.min(devicePixelRatio, 1.75);
  const size = (w = canvas.clientWidth, h = canvas.clientHeight) => {
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); comp.setPixelRatio(ratio); comp.setSize(w, h); rt.setSize(Math.round(w * ratio * .6), Math.round(h * ratio * .6)); cam.aspect = w / h; const tall = cam.aspect < .8; cam.fov = tall ? 58 : 48; cam.updateProjectionMatrix();
    keys = [{ p: V(0, 1.7, tall ? 21 : 16.5), l: V(0, tall ? 2.9 : 3.35, 0) }]; stalls.forEach(s => { const nx = -s.side * Math.sin(.95), nz = Math.cos(.95), d = tall ? 7.6 : 6.3, o = tall ? 0 : 1.75; keys.push({ p: V(s.side * 5 + nx * d, 1.95, s.z + nz * d), l: V(s.side * 5 - s.side * o * nz, tall ? 1.35 : 2.25, s.z - o * Math.sin(.95)) }); }); keys.push({ p: V(0, 3, -50), l: V(0, 10, -75) });
  };
  size();
  const look = V(0, 0, 0), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = V(0, 0, 0), pv = V(0, 0, 0), col = new THREE.Color(), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); let mx = 0, my = 0;
  function renderAt(p, t, snap) {
    const k = clamp(p) * 6, i = Math.min(5, Math.floor(k)), f = smooth(clamp((k - i - .16) / .68));
    cam.position.lerpVectors(keys[i].p, keys[i + 1].p, f); look.lerpVectors(keys[i].l, keys[i + 1].l, f); cam.position.y += Math.sin(k * 14) * .03 * Math.sin(f * Math.PI); cam.position.x += mx * .45; cam.position.y -= my * .2; cam.lookAt(look); cam.updateMatrixWorld();
    stalls.forEach((s, n) => { const near = clamp(1.25 - Math.abs(k - n - 1) * 1.5); s.on = snap ? near : s.on + (near - s.on) * .1; s.sm.emissiveIntensity = .14 + s.on * .4; s.g.userData.scr.forEach(m => m.color.setScalar(.35 + s.on * .75)); });
    spots.forEach((s, j) => { let b = j; for (let n = j; n < 5; n += 2) if (Math.abs(k - n - 1) < Math.abs(k - b - 1)) b = n; const st = stalls[b]; if (s.userData.at !== b) { s.userData.at = b; s.position.copy(st.pos); s.target.position.copy(st.aim); s.target.updateMatrixWorld(); s.shadow.needsUpdate = true; signL[j].position.copy(st.top); } s.intensity = st.on * 27; signL[j].intensity = .3 + st.on * 1.6; });
    fill.forEach((l, n) => l.position.set(Math.sin(n * 2 + 1) * 1.6, 4.3, cam.position.z - 5 - n * 9));
    lan.forEach((l, n) => { const a = Math.sin(t * 1.05 + l.ph) * .09, b = l.stall < 0 ? 1.2 + Math.sin(t * 1.7 + l.ph) * .07 : .35 + stalls[l.stall].on * .8; pv.set(l.x + a * .4, l.stall === -2 ? 3 + (l.y - 3 + t * .4) % 26 : l.y, l.z); q.setFromEuler(e.set(0, l.ph, a)); m4.compose(pv, q, sc.set(l.s, l.s, l.s)); body.setMatrixAt(n, m4); cap.setMatrixAt(n, m4); body.setColorAt(n, col.copy(l.c).multiplyScalar(b * 1.5)); gp.set([pv.x, pv.y, pv.z], n * 3); gc.set([l.c.r * b, l.c.g * b, l.c.b * b], n * 3); });
    body.instanceMatrix.needsUpdate = cap.instanceMatrix.needsUpdate = body.instanceColor.needsUpdate = gg.attributes.position.needsUpdate = gg.attributes.color.needsUpdate = true;
    fishes.forEach(o => { const u = o.userData, a = t * u.v + u.p; o.position.set(u.x + Math.sin(a) * .4, u.y + Math.sin(a * 2.3) * .03, u.z); o.rotation.y = (Math.cos(a) > 0 ? Math.PI : 0) + Math.sin(t * 5 + u.p) * .16; });
    steam.forEach(m => { const u = (m.userData.t + t * .06) % 1; m.position.set(m.userData.x + Math.sin(u * 5 + m.userData.t * 9) * .3, 1.5 + u * 3.2, m.userData.z); m.scale.setScalar(.7 + u * 2.6); m.material.opacity = Math.sin(u * Math.PI) * .045; });
    // mirror camera under the ground
    vcam.fov = cam.fov; vcam.aspect = cam.aspect; vcam.near = cam.near; vcam.far = cam.far; vcam.updateProjectionMatrix(); vcam.position.set(cam.position.x, -cam.position.y, cam.position.z); vcam.up.set(0, -1, 0); vcam.lookAt(look.x, -look.y, look.z); vcam.updateMatrixWorld(); tm.copy(bias).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
    ground.visible = false; steam.forEach(m => { m.visible = false; }); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, vcam); renderer.setRenderTarget(null); ground.visible = true; steam.forEach(m => { m.visible = true; });
    comp.render();
  }
  if (film) return { renderAt, size: (w, h, r) => { ratio = r; size(w, h); } };

  // time real frames (readPixels waits for the graphics card) before anyone sees the live version
  const gx = renderer.getContext(), px1 = new Uint8Array(4), timed = p => { const a = performance.now(); renderAt(p, 0, true); gx.readPixels(0, 0, 1, 1, gx.RGBA, gx.UNSIGNED_BYTE, px1); return performance.now() - a; };
  timed(0); const ms = Math.max(timed(0), timed(1 / 6));
  let prog = 0, cur = 0, live = true, stop = false, n = 0, slow = 0, onSlow = () => {}; const clock = new THREE.Clock(); let T0 = 0;
  const rs = () => size(); addEventListener('resize', rs); const pmv = ev => { mx = ev.clientX / innerWidth - .5; my = ev.clientY / innerHeight - .5; }; if (!calm) addEventListener('pointermove', pmv);
  new IntersectionObserver(([x]) => { live = x.isIntersecting; clock.getDelta(); }).observe(canvas);
  const frame = () => {
    if (stop) return; requestAnimationFrame(frame); if (!live) return; const raw = clock.getDelta(), dt = Math.min(raw, .05); if (!calm) T0 += dt;
    if (++n > 2) { slow = raw > .8 ? slow + 21 : raw > .25 ? slow + 7 : raw > .036 ? slow + 1 : Math.max(0, slow - 1); if (slow > 20) { slow = 0; if (ratio > 1) { ratio = 1; size(); } else return onSlow(); } }
    cur += (prog - cur) * (calm ? 1 : 1 - Math.exp(-dt * 6)); renderAt(cur, T0);
  };
  return { ms, start: () => { cur = prog; clock.getDelta(); frame(); }, set: v => { prog = v; }, onSlow: f => { onSlow = f; }, dispose: () => { stop = true; removeEventListener('resize', rs); removeEventListener('pointermove', pmv); comp.dispose(); renderer.dispose(); renderer.forceContextLoss(); } };
}
