// ===== MODELO · EDIFICIOS (ciudad), CASAS (pueblo) y CASA FAMILIAR =====
import * as THREE from 'three';
import { mats, texMat } from '../../core/materials.js';
import { windowTexture } from '../../core/textures.js';
import { state } from '../../core/state.js';
import { box, cylinder, makeInstances } from '../primitives.js';

const cache = {};
const once = (k, fn) => (cache[k] ??= fn());
const pick = (a) => a[(Math.random() * a.length) | 0];

const winGeo = once('winGeo', () => new THREE.PlaneGeometry(1, 1));
const winMat = (kind) => once('win_' + kind, () => new THREE.MeshStandardMaterial({
  map: windowTexture(kind), roughness: 0.25, metalness: 0.2,
  ...(kind === 'lit' ? { emissive: 0xffffff, emissiveMap: windowTexture(kind), emissiveIntensity: 0.9 } : {}),
}));

// Ventanas en una cara. Se agrupan por tipo en InstancedMesh.
// face: ángulo Y de la cara (0 = +z, PI/2 = +x, -PI/2 = -x, PI = -z); lista de [u, y, kind]
function addWindows(g, items, face, offset, ww, wh) {
  const byKind = {};
  for (const [u, y, kind] of items) (byKind[kind] ??= []).push([u, y]);
  for (const kind in byKind) {
    const list = byKind[kind].map(([u, y]) => {
      const c = Math.cos(face), s = Math.sin(face);
      return { x: u * c + offset * s, y, z: -u * s + offset * c, sx: ww, sy: wh, sz: 1, ry: face };
    });
    const m = makeInstances(winGeo, winMat(kind), list, { cast: false });
    g.add(m);
  }
}

// --- Edificio de ciudad ---
// style: 'brick' | 'plaster' | 'concrete'. Las fachadas con ventanas miran a la calle (+x o -x) y a +z.
export function createBuilding(x, z, w, h, d, { style = 'brick', color = 0xffffff, shop = false } = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const toRoad = x < 0 ? Math.PI / 2 : -Math.PI / 2;     // cara hacia la calle
  const wall = once(`wall_${style}_${color}`, () => texMat(style, { color, rough: 0.95, bump: 1.2 }));
  g.add(box(0, h / 2, 0, w, h, d, wall, true, 4));

  // Cornisa, base y parapeto
  g.add(box(0, h + 0.15, 0, w + 0.3, 0.3, d + 0.3, mats.concrete, true, 2));
  g.add(box(0, 0.35, 0, w + 0.12, 0.7, d + 0.12, mats.concreteD, false, 2));
  for (const [sx, sz, lx, lz] of [[1, 0, 1, 0], [-1, 0, 1, 0], [0, 1, 0, 1], [0, -1, 0, 1]]) {
    g.add(box(sx * (w / 2), h + 0.55, sz * (d / 2), lx ? 0.25 : w, 0.6, lz ? 0.25 : d, mats.concrete, false, 2));
  }
  // Elementos del tejado
  if (Math.random() > 0.3) g.add(box((Math.random() - 0.5) * (w - 3), h + 1.2, (Math.random() - 0.5) * (d - 3), 1.8, 1.2, 1.4, mats.metal, true, 1));
  if (Math.random() > 0.5) {
    const tank = cylinder(w / 3, h + 1.9, d / 4, 0.9, 0.9, 1.6, mats.woodDark, 10);
    g.add(tank);
    for (const sx of [-0.55, 0.55]) for (const sz of [-0.55, 0.55]) g.add(box(w / 3 + sx, h + 0.8, d / 4 + sz, 0.1, 1, 0.1, mats.metal, false));
  }

  // Ventanas: cara a la calle y cara +z
  const floors = Math.floor((h - 2) / 3.2);
  const faceRoad = [], faceFront = [];
  const cols = Math.max(2, Math.floor(d / 3));
  for (let f = 0; f < floors; f++) {
    const y = 2.4 + f * 3.2 + (shop ? 1.0 : 0);
    for (let c = 0; c < cols; c++) {
      const u = -d / 2 + (c + 0.5) * (d / cols);
      faceRoad.push([u, y, windowKind(f, shop)]);
    }
    const colsF = Math.max(2, Math.floor(w / 3));
    for (let c = 0; c < colsF; c++) faceFront.push([-w / 2 + (c + 0.5) * (w / colsF), y, windowKind(f, shop)]);
  }
  // Planta baja
  if (shop) {
    for (let c = 0; c < cols; c++) faceRoad.push([-d / 2 + (c + 0.5) * (d / cols), 1.6, 'shop']);
    const aw = box(toRoad > 0 ? w / 2 + 0.9 : -w / 2 - 0.9, 3.0, 0, 2.2, 0.14, d - 0.6,
      once('awning' + color, () => new THREE.MeshStandardMaterial({ color: pick([0x7a2a26, 0x2a4a5e, 0x3c5a34]), roughness: 0.9 })), true);
    aw.rotation.z = toRoad > 0 ? -0.12 : 0.12;
    g.add(aw);
  }
  addWindows(g, faceRoad, toRoad, (toRoad > 0 ? w : w) / 2 + 0.03, 1.3, 1.65);
  addWindows(g, faceFront, 0, d / 2 + 0.03, 1.3, 1.65);

  // Puerta en la cara de la calle
  const dx = toRoad > 0 ? w / 2 + 0.04 : -w / 2 - 0.04;
  g.add(box(dx, 1.25, (Math.random() - 0.5) * (d - 4), 0.1, 2.5, 1.4, mats.woodDark, false, 1));
  return g;
}

function windowKind(floor, shop) {
  const r = Math.random();
  if (r < 0.52) return 'dark';
  if (r < 0.8) return 'board';
  if (r < 0.9) return 'lit';
  return 'dark';
}

// --- Casa de pueblo con tejado a dos aguas ---
// rot = giro Y; la fachada principal (puerta) queda en +x local. w = profundidad (cruza el tejado), d = largo de fachada.
export function createGableHouse(x, z, { w = 8, d = 9, h = 3.4, rot = 0, wall = 'siding', color = 0xffffff, roofColor = 0x8a7a6e, lit = false, porch = true } = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  const wallMat = once(`hwall_${wall}_${color}`, () => texMat(wall, { color, rough: 0.9, bump: 1.2 }));
  g.add(box(0, h / 2 + 0.3, 0, w, h, d, wallMat, true, 2.5));
  g.add(box(0, 0.2, 0, w + 0.2, 0.5, d + 0.2, mats.concreteD, false, 2));    // cimientos

  // Tejado
  const rise = w * 0.3;
  const a = Math.atan(rise / (w / 2));
  const slope = (w / 2 + 0.5) / Math.cos(a);
  const roofMat = once(`roof_${roofColor}`, () => texMat('roof', { color: roofColor, rough: 0.95, bump: 1.6 }));
  for (const s of [-1, 1]) {
    const slab = box(s * (w / 4 + 0.1), h + 0.3 + rise / 2 + 0.12, 0, slope, 0.2, d + 0.9, roofMat, true, 1.6);
    slab.rotation.z = -s * a;
    g.add(slab);
  }
  // Frontones triangulares
  const shape = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, rise)]);
  const gableMat = once(`gable_${wall}_${color}`, () => texMat(wall, { color, rough: 0.9, repeat: 0.4 }));
  for (const s of [-1, 1]) {
    const gm = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false }), gableMat);
    gm.position.set(0, h + 0.3, s * (d / 2) - (s > 0 ? 0.08 : 0));
    gm.castShadow = true;
    g.add(gm);
  }
  // Chimenea
  g.add(box(-w / 4, h + rise + 0.8, d / 4, 0.9, 2.4, 0.9, once('brickc', () => texMat('brick', { color: 0xc0a090 })), true, 1));

  // Ventanas y puerta en la fachada (+x local)
  const items = [];
  const cols = Math.max(2, Math.floor(d / 3.4));
  for (let c = 0; c < cols; c++) {
    if (c === Math.floor(cols / 2) && cols > 2) continue;       // hueco de la puerta
    items.push([-d / 2 + (c + 0.5) * (d / cols), 2.1, lit && Math.random() > 0.35 ? 'lit' : pick(['dark', 'dark', 'board'])]);
  }
  addWindows(g, items, Math.PI / 2, w / 2 + 0.03, 1.2, 1.5);
  addWindows(g, [[0, 2.1, 'dark']], -Math.PI / 2, w / 2 + 0.03, 1.2, 1.5);
  const doorZ = cols > 2 ? (Math.floor(cols / 2) + 0.5) * (d / cols) - d / 2 : 0;
  g.add(box(w / 2 + 0.05, 1.45, doorZ, 0.1, 2.3, 1.1, mats.woodDark, false, 1));

  if (porch) {
    g.add(box(w / 2 + 0.9, 0.3, doorZ, 1.8, 0.2, 3, mats.wood, true, 1));
    for (const s of [-1, 1]) g.add(box(w / 2 + 1.7, 1.5, doorZ + s * 1.3, 0.14, 2.4, 0.14, mats.woodDark, true, 1));
    g.add(box(w / 2 + 0.9, 2.75, doorZ, 1.9, 0.14, 3.2, roofMat, true, 1.6));
  }
  return g;
}

// --- La casa familiar: grande, con luces cálidas, mira hacia +z ---
export function createHouse(x, z) {
  const g = createGableHouse(x, z, { w: 9, d: 13, h: 3.8, rot: -Math.PI / 2, color: 0xe4d8be, roofColor: 0x6a5a52, lit: true });
  // Luz cálida de bienvenida junto a la puerta + farol
  const light = new THREE.PointLight(0xffc880, 55, 24, 2);
  light.position.set(5.6, 2.4, 0);        // local +x = hacia el jugador: la luz queda delante de la puerta
  g.add(light);
  state.lamps.push({ light, base: 55, flicker: true, seed: 3 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd890 }));
  bulb.position.copy(light.position).add(new THREE.Vector3(-0.4, 0.4, 1.2));
  g.add(bulb);
  return g;
}
