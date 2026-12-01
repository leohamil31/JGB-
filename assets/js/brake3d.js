/* ================= 3D · THREE.JS ================= */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const root = document.documentElement;
const canvas = document.getElementById('gl');
const stageEl = document.getElementById('stage');
const btn = document.getElementById('explodeBtn');
const btnLbl = document.getElementById('explodeLbl');
const labelEls = {};
document.querySelectorAll('#labels .lbl').forEach((el) => { labelEls[el.dataset.part] = el; });

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const lite = coarse || innerWidth < 900 || (navigator.hardwareConcurrency || 8) <= 2;
const TAU = Math.PI * 2, D = THREE.MathUtils.degToRad;
const SEG = lite ? 64 : 112;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) { root.classList.add('no-gl'); throw e; }
const DPR = Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 1.75);
renderer.setPixelRatio(DPR);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.setClearColor(0x000000, 0);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x09090a, 13, 30);
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
camera.position.set(0, 0, 10);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-5, 7, 8); scene.add(key);
const rim = new THREE.DirectionalLight(0xff2a1a, 3.4); rim.position.set(7, 2, -5); scene.add(rim);
const rim2 = new THREE.DirectionalLight(0xff3b2a, 1.3); rim2.position.set(-6, -4, -3); scene.add(rim2);
const under = new THREE.PointLight(0xff2a1a, 22, 16, 2); under.position.set(2.5, -2.6, 3); scene.add(under);
scene.add(new THREE.HemisphereLight(0x3a3d42, 0x000000, 0.45));

/* ---------- texturas procedurais ---------- */
function latheCanvas() {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const x = c.getContext('2d');
  x.fillStyle = '#e6e6e6'; x.fillRect(0, 0, 1024, 1024);
  for (let r = 1; r < 512; r += 1.4) {
    const v = (205 + Math.random() * 50) | 0;
    x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = 1.1;
    x.beginPath(); x.arc(512, 512, r, 0, TAU); x.stroke();
  }
  return c;
}
const lathe = latheCanvas();
const fitTex = (R, color) => {
  const t = new THREE.CanvasTexture(lathe);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.repeat.set(1 / (2 * R), 1 / (2 * R)); t.offset.set(0.5, 0.5);
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
};
function decalTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 192;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const draw = () => {
    const x = c.getContext('2d'); x.clearRect(0, 0, 512, 192);
    x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = 'italic 800 150px "Inter Tight", "Arial Black", Arial, sans-serif';
    x.fillText('JGB', 256, 100); t.needsUpdate = true;
  };
  draw();
  if (document.fonts) document.fonts.load('800 150px "Inter Tight"').then(draw).catch(() => {});
  return t;
}
function shadowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(12,13,14,.55)'); g.addColorStop(.5, 'rgba(12,13,14,.18)'); g.addColorStop(1, 'rgba(12,13,14,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/* ---------- materiais físicos ---------- */
const M = {
  rotor: new THREE.MeshPhysicalMaterial({ color: 0xb7bcc1, metalness: 1, roughness: 0.42, map: fitTex(1.6, true), roughnessMap: fitTex(1.6, false) }),
  hat: new THREE.MeshPhysicalMaterial({ color: 0x9ea3a8, metalness: 1, roughness: 0.36, map: fitTex(0.9, true), roughnessMap: fitTex(0.9, false), side: THREE.DoubleSide }),
  cast: new THREE.MeshPhysicalMaterial({ color: 0x3d4146, metalness: 0.75, roughness: 0.6 }),
  steel: new THREE.MeshPhysicalMaterial({ color: 0xc6cacf, metalness: 1, roughness: 0.26 }),
  chrome: new THREE.MeshPhysicalMaterial({ color: 0xf4f5f6, metalness: 1, roughness: 0.07 }),
  chromeHex: new THREE.MeshPhysicalMaterial({ color: 0xf4f5f6, metalness: 1, roughness: 0.08, flatShading: true }),
  paint: new THREE.MeshPhysicalMaterial({ color: 0xb3140d, metalness: 0.05, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 }),
  friction: new THREE.MeshStandardMaterial({ color: 0x2e2724, metalness: 0, roughness: 0.95 }),
  plate: new THREE.MeshPhysicalMaterial({ color: 0x8f959b, metalness: 0.9, roughness: 0.5 }),
  brass: new THREE.MeshPhysicalMaterial({ color: 0xc9a24a, metalness: 1, roughness: 0.3 }),
  graphite: new THREE.MeshPhysicalMaterial({ color: 0x2b2e33, metalness: 0.5, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
  blackChrome: new THREE.MeshPhysicalMaterial({ color: 0x1b1c1f, metalness: 1, roughness: 0.16, clearcoat: 0.6, clearcoatRoughness: 0.1 })
};

/* ---------- geometria ---------- */
function ring(rO, rI, holes) {
  const s = new THREE.Shape(); s.absarc(0, 0, rO, 0, TAU, false);
  if (rI) { const h = new THREE.Path(); h.absarc(0, 0, rI, 0, TAU, true); s.holes.push(h); }
  (holes || []).forEach(([x, y, r]) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, TAU, true); s.holes.push(p); });
  return s;
}
function hexShape(r, hole) {
  const s = new THREE.Shape();
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  s.closePath();
  if (hole) { const h = new THREE.Path(); h.absarc(0, 0, hole, 0, TAU, true); s.holes.push(h); }
  return s;
}
function arcBand(r1, r2, a0, a1) {
  const s = new THREE.Shape(); s.absarc(0, 0, r2, a0, a1, false); s.absarc(0, 0, r1, a1, a0, true); s.closePath(); return s;
}
function extrude(shape, depth, bevel, segs) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: segs || SEG });
  g.translate(0, 0, -depth / 2);
  return g;
}
const cyl = (r1, r2, h, seg = SEG, open = false) => new THREE.CylinderGeometry(r1, r2, h, seg, 1, open).rotateX(Math.PI / 2);
const add = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };

/* ---------- conjunto de freio ---------- */
const brakeRoot = new THREE.Group(); scene.add(brakeRoot);
const tiltG = new THREE.Group(); brakeRoot.add(tiltG);
const spinG = new THREE.Group(); tiltG.add(spinG);
const hubG = new THREE.Group(), rotorG = new THREE.Group(), nutsG = new THREE.Group();
const calG = new THREE.Group(), padOG = new THREE.Group(), padIG = new THREE.Group();
spinG.add(hubG, rotorG, nutsG); tiltG.add(calG, padOG, padIG);

// disco ventilado com furação
const drill = [];
for (let g = 0; g < 6; g++) for (let k = 0; k < 3; k++) {
  const a = D(g * 60 + k * 11 + 8), r = 1.06 + k * 0.17;
  drill.push([Math.cos(a) * r, Math.sin(a) * r, 0.052]);
}
const plateGeo = extrude(ring(1.6, 0.86, drill), 0.07, 0.012);
add(plateGeo, M.rotor, rotorG, 0, 0, 0.065);
add(plateGeo, M.rotor, rotorG, 0, 0, -0.065);
const vanes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.034, 0.05), M.cast, 30);
const dm = new THREE.Object3D();
for (let i = 0; i < 30; i++) { const a = i / 30 * TAU + D(4); dm.position.set(Math.cos(a) * 1.24, Math.sin(a) * 1.24, 0); dm.rotation.set(0, 0, a); dm.updateMatrix(); vanes.setMatrixAt(i, dm.matrix); }
rotorG.add(vanes);
// chapéu (hat)
add(cyl(0.86, 0.86, 0.44, SEG, true), M.hat, rotorG, 0, 0, 0.33);
const studPos = [0, 1, 2, 3, 4].map((i) => { const a = D(90 + i * 72); return [Math.cos(a) * 0.52, Math.sin(a) * 0.52]; });
add(extrude(ring(0.88, 0.3, studPos.map(([x, y]) => [x, y, 0.075])), 0.05, 0.015), M.hat, rotorG, 0, 0, 0.575);
add(new THREE.TorusGeometry(0.87, 0.022, 10, SEG), M.hat, rotorG, 0, 0, 0.115);

// cubo + prisioneiros
add(cyl(0.72, 0.72, 0.1), M.cast, hubG, 0, 0, -0.17);
add(cyl(0.44, 0.5, 0.6, 48), M.cast, hubG, 0, 0, -0.52);
add(cyl(0.27, 0.27, 0.92, 48), M.steel, hubG, 0, 0, 0.25);
add(cyl(0.25, 0.25, 0.06, 48), M.chrome, hubG, 0, 0, 0.74);
studPos.forEach(([x, y]) => { add(cyl(0.05, 0.05, 1.05, 16), M.steel, hubG, x, y, 0.31); add(cyl(0.032, 0.05, 0.04, 16), M.steel, hubG, x, y, 0.855); });

// porcas cromadas
const nutHex = cyl(0.135, 0.135, 0.17, 6), nutSeat = cyl(0.13, 0.095, 0.06, 32), nutTop = cyl(0.1, 0.135, 0.03, 6);
studPos.forEach(([x, y]) => {
  add(nutSeat, M.chrome, nutsG, x, y, 0.645);
  add(nutHex, M.chromeHex, nutsG, x, y, 0.76).rotation.z = D(15);
  add(nutTop, M.chromeHex, nutsG, x, y, 0.86).rotation.z = D(15);
});

// pinça (caliper) pintada com verniz
const tc = D(125);
const calHalf = extrude(arcBand(1.04, 1.78, tc - D(30), tc + D(30)), 0.24, 0.06, 40);
add(calHalf, M.paint, calG, 0, 0, 0.39);
add(calHalf, M.paint, calG, 0, 0, -0.39);
add(extrude(arcBand(1.68, 1.88, tc - D(26), tc + D(26)), 0.62, 0.05, 40), M.paint, calG);
const decal = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.25), new THREE.MeshPhysicalMaterial({ map: decalTex(), transparent: true, roughness: 0.3, clearcoat: 1, depthWrite: false }));
decal.position.set(Math.cos(tc) * 1.41, Math.sin(tc) * 1.41, 0.574); decal.rotation.z = tc - Math.PI / 2; calG.add(decal);
[-21, 21].forEach((dd) => { const a = tc + D(dd); add(cyl(0.075, 0.075, 0.06, 6), M.chromeHex, calG, Math.cos(a) * 1.41, Math.sin(a) * 1.41, 0.6); });
add(cyl(0.035, 0.045, 0.12, 16), M.brass, calG, Math.cos(tc + D(9)) * 1.7, Math.sin(tc + D(9)) * 1.7, 0.62);

// pastilhas
const fricGeo = extrude(arcBand(1.07, 1.56, tc - D(25), tc + D(25)), 0.05, 0.008, 40);
const backGeo = extrude(arcBand(1.03, 1.6, tc - D(27), tc + D(27)), 0.025, 0.006, 40);
add(fricGeo, M.friction, padOG, 0, 0, 0.145); add(backGeo, M.plate, padOG, 0, 0, 0.197);
add(fricGeo, M.friction, padIG, 0, 0, -0.145); add(backGeo, M.plate, padIG, 0, 0, -0.197);

// sombra de contato
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.1), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false, opacity: 0.55 }));
shadow.position.set(0, -2.35, -0.8); brakeRoot.add(shadow);

// área de hover (invisível)
const hit = new THREE.Mesh(new THREE.SphereGeometry(2.05, 16, 12), new THREE.MeshBasicMaterial({ visible: false }));
tiltG.add(hit);

/* ---------- peças (montar / desmontar) ---------- */
const rad = new THREE.Vector3(Math.cos(tc), Math.sin(tc), 0);
const parts = [
  { key: 'nuts', g: nutsG, off: new THREE.Vector3(0, 0, 2.2), order: 0 },
  { key: 'cal', g: calG, off: rad.clone().multiplyScalar(1.1).setZ(0.45), order: 1 },
  { key: 'padO', g: padOG, off: rad.clone().multiplyScalar(0.7).setZ(1.35), order: 2 },
  { key: 'padI', g: padIG, off: rad.clone().multiplyScalar(0.7).setZ(-1.35), order: 3 },
  { key: 'hub', g: hubG, off: new THREE.Vector3(0, 0, -2.1), order: 4 }
];
const START = reduce ? 0 : 2.6;
parts.forEach((p) => { p.p = START; p.goal = START; p.target = START; p.at = 0; });
const anchors = {
  nuts: new THREE.Vector3(0, 0.98, 0.76 + 2.2),
  cal: new THREE.Vector3(Math.cos(tc) * 2.51, Math.sin(tc) * 2.51 + 0.62, 1.02),
  padO: new THREE.Vector3(Math.cos(tc) * 2.01, Math.sin(tc) * 2.01 + 0.45, 1.5),
  rotor: new THREE.Vector3(-1.25, -1.5, 0.12),
  hub: new THREE.Vector3(0, -1.0, -2.3)
};

let exploded = false, pinned = false, hovered = false, leaveT = 0;
let view = 0, viewT = 0, lab = 0, labT = 0, labTimer = 0;
let spin = 0, spinBoost = 0, introS = reduce ? 1 : 0.82;
const clock = () => performance.now() / 1000;
const partBy = {}; parts.forEach((p) => { partBy[p.key] = p; p.focus = 0; });

function setExplode(on) {
  if (on === exploded) return;
  exploded = on;
  const t = clock();
  parts.forEach((p) => { p.target = on ? 1 : 0; p.at = t + (on ? p.order * 0.06 : (4 - p.order) * 0.05); });
  viewT = on ? 1 : 0;
  clearTimeout(labTimer);
  if (on) labTimer = setTimeout(() => { labT = 1; }, 380); else labT = 0;
  btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  btnLbl.textContent = on ? 'Montar o freio' : 'Ver as peças';
}
btn.addEventListener('click', () => { pinned = !exploded; setExplode(pinned); });

function assemble() {
  const t = clock();
  exploded = false; pinned = false; viewT = 0; labT = 0;
  btn.setAttribute('aria-pressed', 'false'); btnLbl.textContent = 'Ver as peças';
  parts.forEach((p) => { if (!reduce) { p.p = 2.6; p.goal = 2.6; } p.target = 0; p.at = t + 0.12 + (4 - p.order) * 0.09; });
  if (!reduce) { spinBoost = 7; introS = 0.82; }
}
window.addEventListener('jgb:assemble', assemble);
if (window.__jgbAssemble) assemble();

/* ---------- objetos 3D do fundo ---------- */
const bg = [];
if (!lite) {
  class Helix extends THREE.Curve { getPoint(t, v = new THREE.Vector3()) { const a = t * TAU * 6; return v.set(Math.cos(a) * 0.42, (t - 0.5) * 1.9, Math.sin(a) * 0.42); } }
  const G = {
    spring: [new THREE.TubeGeometry(new Helix(), 420, 0.055, 14, false), M.paint],
    nut: [extrude(hexShape(0.38, 0.19), 0.26, 0.03, 32), M.blackChrome],
    washer: [extrude(ring(0.42, 0.2), 0.06, 0.014, 64), M.steel],
    ball: [new THREE.SphereGeometry(0.3, 48, 32), M.chrome],
    rotor: [extrude(ring(0.75, 0.38, [0, 1, 2, 3, 4, 5].map((i) => [Math.cos(i * TAU / 6) * 0.57, Math.sin(i * TAU / 6) * 0.57, 0.04])), 0.09, 0.012, 64), M.steel],
    cal: [extrude(arcBand(0.5, 0.95, -0.55, 0.55), 0.3, 0.06, 32), M.paint],
    torus: [new THREE.TorusGeometry(0.5, 0.085, 24, 96), M.blackChrome]
  };
  // [posição na página (0–1), lado, profundidade z, paralaxe, tipo, escala, afastamento da borda]
  const conf = [
    [0.035, -1, -10, 0.5, 'torus', 1.3, 1.04], [0.06, 1, -11, 0.35, 'nut', 1.1, 1.02],
    [0.15, -1, -5, 0.5, 'spring', 1.0, 1.0], [0.21, 1, -7, 0.42, 'cal', 1.0, 1.0], [0.28, -1, -8, 0.38, 'nut', 1.3, 1.0],
    [0.35, 1, -5.5, 0.55, 'ball', 0.9, 0.98], [0.42, -1, -6.5, 0.45, 'rotor', 1.1, 1.0], [0.5, 1, -8, 0.36, 'spring', 0.9, 1.0],
    [0.57, -1, -6, 0.5, 'cal', 0.9, 1.0], [0.64, 1, -7, 0.44, 'torus', 1.0, 0.99], [0.71, -1, -8.5, 0.4, 'washer', 1.3, 1.0],
    [0.78, 1, -5.5, 0.5, 'nut', 1.1, 0.98], [0.85, -1, -7, 0.45, 'ball', 1.0, 0.98], [0.92, 1, -6, 0.5, 'rotor', 1.0, 1.0]
  ];
  conf.forEach(([frac, side, z, f, type, s, edge], i) => {
    const [geo, mat] = G[type];
    const m = new THREE.Mesh(geo, mat); m.scale.setScalar(s);
    m.rotation.set(Math.random() * TAU, Math.random() * TAU, 0);
    scene.add(m);
    bg.push({ m, frac, side, z, f, spinX: (Math.random() - 0.5) * 0.3, spinY: (Math.random() - 0.5) * 0.4, jitter: edge });
  });
}

/* ---------- interação ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), v3 = new THREE.Vector3();
let nx = 0, ny = 0, px = -1, py = -1, mouse = false;
addEventListener('pointermove', (e) => {
  nx = e.clientX / innerWidth * 2 - 1; ny = e.clientY / innerHeight * 2 - 1;
  px = e.clientX; py = e.clientY; mouse = e.pointerType === 'mouse';
}, { passive: true });
document.addEventListener('mouseleave', () => { px = -1; });

function checkHover() {
  if (!mouse || px < 0) return;
  ndc.set(px / innerWidth * 2 - 1, -(py / innerHeight * 2 - 1));
  ray.setFromCamera(ndc, camera);
  const h = ray.intersectObject(hit, false).length > 0;
  if (h === hovered) return;
  hovered = h; clearTimeout(leaveT);
  if (h) setExplode(true);
  else leaveT = setTimeout(() => setExplode(pinned), 320);
}

/* ---------- layout ---------- */
let W = 0, Hh = 0, docH = 1;
function resize(e) {
  if (e && e.type === 'resize' && coarse && innerWidth === W && Math.abs(innerHeight - Hh) < 160) return;
  W = innerWidth; Hh = innerHeight;
  renderer.setSize(W, Hh, false);
  canvas.style.width = W + 'px'; canvas.style.height = Hh + 'px';
  camera.aspect = W / Hh; camera.updateProjectionMatrix();
  docH = Math.max(document.documentElement.scrollHeight, Hh);
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(() => resize(), 250)); addEventListener('load', () => resize()); resize();

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
let rx = 0.2, ry = 0.42, last = clock(), base = 1;
let lastDraw = 0, lastScroll = 0, lowRes = false, stageVisible = true;
addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
// sabe se o freio do início está na tela sem medir nada durante a rolagem
if ('IntersectionObserver' in window) {
  new IntersectionObserver((en) => { stageVisible = en[0].isIntersecting; }, { rootMargin: '80px 0px 0px 0px' }).observe(stageEl);
}

const smooth = (a, b, x) => { const u = Math.min(Math.max((x - a) / (b - a), 0), 1); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
const STEP_PARTS = [['nuts', 'hub'], ['rotor'], ['padO'], ['cal']];
const labOp = {}; for (const key in labelEls) labOp[key] = 0;

function frame() {
  requestAnimationFrame(frame);
  if (document.hidden) { last = clock(); return; }
  // economia: fora do início o freio não aparece, só as peças do fundo.
  // celular → o 3D some suavemente e para de desenhar (rolagem lisa); computador → ~30 fps.
  const nowMs = performance.now();
  if (!stageVisible) {
    if (lite) {
      // celular: peças do fundo só se mexem enquanto a pessoa rola (parado = não desenha)
      if (nowMs - lastScroll > 700) { last = clock(); return; }
      if (!lowRes) { lowRes = true; renderer.setPixelRatio(1); renderer.setSize(W, Hh, false); }
    } else if (nowMs - lastDraw < 32) return;
  } else if (lowRes) { lowRes = false; renderer.setPixelRatio(DPR); renderer.setSize(W, Hh, false); }
  lastDraw = nowMs;
  const t = clock(), dt = Math.min(t - last, 0.05); last = t;
  const halfH = Math.tan(D(camera.fov / 2)) * camera.position.z, halfW = halfH * camera.aspect, upp = 2 * halfH / Hh;

  // âncora: coluna do freio no início (k/sp ficaram da antiga seção "Por dentro do freio" e valem 0)
  const hr = stageEl.getBoundingClientRect();
  const k = 0, sp = 0;
  const L = hr.left, T = hr.top, Wd = hr.width, Ht = hr.height;
  const cx = L + Wd / 2, cy = T + Ht * 0.46;
  const bob = reduce ? 0 : Math.sin(t * 1.1) * 0.05;
  brakeRoot.position.set((cx / W * 2 - 1) * halfW, -(cy / Hh * 2 - 1) * halfH + bob, 0);
  base = Math.min(Wd, Ht * 0.92) * upp / 4.5;

  const inStory = k > 0.02;
  const exS = k * smooth(0.03, 0.2, sp);                       // a rolagem desmonta o freio
  const step = sp < 0.25 ? 0 : sp < 0.5 ? 1 : sp < 0.75 ? 2 : 3;
  if (inStory && hovered) { hovered = false; clearTimeout(leaveT); setExplode(pinned); }

  introS = damp(introS, 1, 2.4, dt);
  view = damp(view, viewT, 4, dt);
  const vEff = Math.max(view * (1 - k), exS);
  brakeRoot.scale.setScalar(base * introS * (1 - vEff * 0.2));
  const hs = Math.min(Math.max(-hr.top / Math.max(hr.height, 1), 0), 1.2) * (1 - k);

  // peças: hover/botão no início; rolagem na seção do freio (com destaque da peça da etapa)
  parts.forEach((p) => {
    if (t >= p.at) p.goal = p.target;
    let goal = p.goal;
    if (inStory) {
      const act = step === 1 ? (p.key !== 'rotor' ? 0.6 : 0) : (STEP_PARTS[step].includes(p.key) ? 1 : 0);
      p.focus = damp(p.focus, act * smooth(0.5, 1, exS), 5, dt);
      goal = lerp(goal, exS + p.focus * 0.4, k);
    } else p.focus = damp(p.focus, 0, 5, dt);
    p.p = damp(p.p, goal, goal > p.p ? 5.5 : 4.6, dt);
    p.g.position.copy(p.off).multiplyScalar(p.p);
  });

  // rotação: base 3/4 + mouse + rolagem + vista explodida
  const mx = reduce ? 0 : nx * (1 - k * 0.6), my = reduce ? 0 : ny * (1 - k * 0.6);
  ry = damp(ry, 0.42 + vEff * 0.62 + mx * 0.22 - hs * 0.5 + k * (sp - 0.5) * 0.5, 4, dt);
  rx = damp(rx, 0.2 + vEff * 0.1 + my * 0.14 + hs * 0.35, 4, dt);
  tiltG.rotation.set(rx, ry, 0);
  spin = damp(spin, (exploded && !inStory) || reduce || exS > 0.05 ? 0 : 0.85, 2.5, dt);
  spinBoost *= Math.exp(-dt * 1.6);
  spinG.rotation.z -= (spin + spinBoost) * dt;
  hit.scale.setScalar(1 + view * 0.45);
  shadow.material.opacity = 0.8 * (1 - vEff * 0.5) * Math.min(1, introS);

  // fundo: peças flutuando com paralaxe de rolagem e mouse
  const sy = window.scrollY;
  bg.forEach((o) => {
    const dz = (camera.position.z - o.z) / camera.position.z;
    const anchor = o.frac * docH;
    const narrow = W < 1320 ? 1.06 : 1;
    o.m.position.set(o.side * halfW * dz * o.jitter * narrow + mx * 0.35 / dz, (sy + Hh / 2 - anchor) * upp * dz * o.f - my * 0.25 / dz, o.z);
    if (!reduce) { o.m.rotation.x += o.spinX * dt; o.m.rotation.y += o.spinY * dt; }
  });

  if (!inStory && hr.bottom > 0 && hr.top < Hh) checkHover(); else if (hovered && !inStory) { hovered = false; setExplode(pinned); }

  // rótulos: todos no hover; só o da etapa atual na seção do freio
  lab = damp(lab, labT, labT ? 6 : 12, dt);
  scene.updateMatrixWorld();
  for (const key in labelEls) {
    const el = labelEls[key];
    let target = lab * (1 - k);
    if (k > 0.5) target = smooth(0.6, 0.95, exS) * (STEP_PARTS[step].includes(key) ? 1 : 0);
    labOp[key] = damp(labOp[key], target, target > labOp[key] ? 7 : 12, dt);
    const o = labOp[key];
    if (o < 0.01) { if (el.style.opacity !== '0') el.style.opacity = '0'; continue; }
    v3.copy(anchors[key]);
    if (partBy[key]) v3.addScaledVector(partBy[key].off, partBy[key].p - 1);
    tiltG.localToWorld(v3); v3.project(camera);
    const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * Hh;
    el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) scale(${(0.92 + 0.08 * o).toFixed(3)})`;
    el.style.opacity = o.toFixed(3);
  }

  renderer.render(scene, camera);
  if (!root.classList.contains('gl-ok')) {
    root.classList.add('gl-ok'); root.classList.remove('no-gl');
    window.__jgbReady = true; window.dispatchEvent(new Event('jgb:ready'));   // libera a cortina da abertura
  }
}
// compila os shaders agora (por trás da logo), para o primeiro quadro não engasgar quando a cortina subir
try { renderer.compile(scene, camera); } catch (e) {}
requestAnimationFrame(frame);
