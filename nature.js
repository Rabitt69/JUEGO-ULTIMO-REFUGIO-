// ===== MODELO · NATURALEZA (pinos, árboles secos, arbustos, rocas, hierba, troncos) =====
// Los elementos repetidos se dibujan con instancias: cientos de árboles cuestan solo unas pocas llamadas.
import * as THREE from 'three';
import { mats } from '../../core/materials.js';
import { cylinder, makeInstances } from '../primitives.js';

const trunkGeo = new THREE.CylinderGeometry(0.62, 1, 1, 7).translate(0, 0.5, 0);
const crownGeo = new THREE.ConeGeometry(1, 1, 9).translate(0, 0.5, 0);
const bushGeo = new THREE.IcosahedronGeometry(1, 1);
const rockGeo = new THREE.DodecahedronGeometry(1, 0);
const tuftGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);

const PINE_TINTS = [0xffffff, 0xe3f0da, 0xc9dcc0, 0xf0f5d4, 0xd4e4cc];
const pick = (arr) => arr[(Math.random() * arr.length) | 0];

// list: [{ x, y, z, h }]  (y = altura del terreno)
export function createPines(list) {
  const g = new THREE.Group();
  const trunks = [], crowns = [];
  for (const t of list) {
    const H = t.h ?? 8 + Math.random() * 5;
    const tr = 0.22 + H * 0.018;
    const ry = Math.random() * 6.28;
    trunks.push({ x: t.x, y: t.y - 0.2, z: t.z, sx: tr, sy: H * 0.9, sz: tr, ry });
    const tint = pick(PINE_TINTS);
    const layers = 4;
    for (let k = 0; k < layers; k++) {
      const R = (1.2 + H * 0.17) * (1 - k * 0.2);
      const hc = H * 0.3;
      crowns.push({
        x: t.x, y: t.y + H * 0.2 + k * H * 0.17, z: t.z,
        sx: R, sy: hc, sz: R, ry: ry + k, rx: (Math.random() - 0.5) * 0.06, rz: (Math.random() - 0.5) * 0.06, color: tint,
      });
    }
    crowns.push({ x: t.x, y: t.y + H * 0.88, z: t.z, sx: 0.5, sy: H * 0.2, sz: 0.5, ry, color: tint });
  }
  g.add(makeInstances(trunkGeo, mats.bark, trunks));
  g.add(makeInstances(crownGeo, mats.foliage, crowns));
  return g;
}

export function createDeadTree(x, z, y = 0, s = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = Math.random() * 6.28;
  g.scale.setScalar(s);
  const H = 5 + Math.random() * 3;
  g.add(cylinder(0, H / 2, 0, 0.1, 0.3, H, mats.barkDead, 7));
  const n = 5 + ((Math.random() * 3) | 0);
  for (let i = 0; i < n; i++) {
    const L = 1.2 + Math.random() * 1.8;
    const b = cylinder(0, 0, 0, 0.025, 0.09, L, mats.barkDead, 5);
    const pivot = new THREE.Group();
    pivot.position.y = H * (0.35 + (i / n) * 0.6);
    pivot.rotation.y = i * 2.4 + Math.random();
    pivot.rotation.z = 0.7 + Math.random() * 0.5;
    b.position.y = L / 2;
    pivot.add(b);
    g.add(pivot);
  }
  return g;
}

export function createBushes(list) {
  return makeInstances(bushGeo, mats.foliage, list.map((b) => ({
    x: b.x, y: b.y + 0.3 * b.s, z: b.z, sx: b.s * 1.2, sy: b.s * 0.75, sz: b.s * 1.2, ry: Math.random() * 6, color: pick(PINE_TINTS),
  })));
}

export function createRocks(list) {
  return makeInstances(rockGeo, mats.rock, list.map((r) => ({
    x: r.x, y: r.y + 0.25 * r.s, z: r.z, sx: r.s * (0.9 + Math.random() * 0.6), sy: r.s * (0.55 + Math.random() * 0.4), sz: r.s * (0.9 + Math.random() * 0.5),
    ry: Math.random() * 6, rx: (Math.random() - 0.5) * 0.5, rz: (Math.random() - 0.5) * 0.5,
  })));
}

// Matas de hierba formadas por dos planos cruzados
export function createTufts(list) {
  const g = new THREE.Group();
  const a = [], b = [];
  for (const t of list) {
    const base = { x: t.x, y: t.y, z: t.z, s: t.s, ry: Math.random() * 3 };
    a.push(base);
    b.push({ ...base, ry: base.ry + Math.PI / 2 });
  }
  g.add(makeInstances(tuftGeo, mats.tuft, a, { cast: false }));
  g.add(makeInstances(tuftGeo, mats.tuft, b, { cast: false }));
  return g;
}

export function createLog(x, z, rot = 0, len = 4) {
  const g = new THREE.Group();
  g.position.set(x, 0.32, z);
  g.rotation.y = rot;
  const log = cylinder(0, 0, 0, 0.32, 0.36, len, mats.bark, 8);
  log.rotation.z = Math.PI / 2;
  g.add(log);
  return g;
}
