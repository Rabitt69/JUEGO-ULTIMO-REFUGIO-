// ===== MODELO · OBJETOS DE ESCENA (cajas, barreras, sacos, contenedores, vallas, tiendas...) =====
import * as THREE from 'three';
import { mats, texMat } from '../../core/materials.js';
import { state } from '../../core/state.js';
import { box, cylinder, cone, sphere, makeInstances } from '../primitives.js';

const std = (color, roughness = 0.9, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const cached = {};
const once = (k, fn) => (cached[k] ??= fn());

// --- Caja de madera con refuerzos ---
export function createCrate(x, z, rot = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  g.add(box(0, 0.6, 0, 1.2, 1.2, 1.2, mats.wood, true, 1.2));
  for (const y of [0.08, 0.6, 1.12]) g.add(box(0, y, 0, 1.25, 0.1, 1.25, mats.woodDark, false, 1));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(sx * 0.6, 0.6, sz * 0.6, 0.1, 1.2, 0.1, mats.woodDark, false, 1));
  return g;
}

// --- Barrera de hormigón tipo "New Jersey" ---
export function createBarrier(x, z, width = 6, rot = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  g.add(box(0, 0.18, 0, width, 0.36, 0.62, mats.concrete, true, 2));
  g.add(box(0, 0.6, 0, width, 0.5, 0.36, mats.concrete, true, 2));
  g.add(box(0, 0.98, 0, width, 0.28, 0.24, mats.concrete, true, 2));
  // franjas de aviso
  for (let i = -Math.floor(width / 2) + 0.5; i < width / 2; i += 1) g.add(box(i, 0.6, 0.185, 0.45, 0.22, 0.01, std(i % 2 ? 0xc9a227 : 0x222222, 0.7), false));
  return g;
}

// --- Muro de sacos de arena (instancias) ---
export function createSandbags(x, z, width = 4, rows = 3, rot = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  const list = [];
  for (let r = 0; r < rows; r++) {
    const n = Math.floor(width / 0.55) - (r % 2 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      list.push({
        x: -width / 2 + 0.3 + i * 0.55 + (r % 2 ? 0.27 : 0) + (Math.random() - 0.5) * 0.04,
        y: 0.13 + r * 0.24, z: (Math.random() - 0.5) * 0.06,
        sx: 0.5, sy: 0.24, sz: 0.34, ry: (Math.random() - 0.5) * 0.15, color: pick([0xffffff, 0xe6dcc4, 0xd2c6a6]),
      });
    }
  }
  const geo = once('bag', () => new THREE.BoxGeometry(1, 1, 1, 2, 2, 2));
  g.add(makeInstances(geo, mats.sand, list));
  return g;
}
const pick = (a) => a[(Math.random() * a.length) | 0];

// --- Contenedor de basura ---
export function createDumpster(x, z, rot = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  const m = once('dump', () => texMat('metal', { color: 0x3f7a52, metal: 0.3, rough: 0.7 }));
  g.add(box(0, 0.75, 0, 1.9, 1.1, 1.0, m, true, 1.5));
  const lid = box(0, 1.35, 0.25, 1.95, 0.08, 0.6, mats.dark);
  lid.rotation.x = -0.3;
  g.add(lid);
  for (const sx of [-0.8, 0.8]) g.add(cylinder(sx, 0.12, 0.35, 0.1, 0.1, 0.12, mats.dark, 8));
  return g;
}

// --- Barril (con fuego opcional) ---
export function createBarrel(x, z, fire = false) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const m = once('barrel', () => texMat('metal', { color: 0x5a6a8a, metal: 0.4, rough: 0.6 }));
  g.add(cylinder(0, 0.5, 0, 0.3, 0.3, 1, m, 12));
  g.add(cylinder(0, 0.8, 0, 0.32, 0.32, 0.06, mats.dark, 12));
  g.add(cylinder(0, 0.25, 0, 0.32, 0.32, 0.06, mats.dark, 12));
  if (fire) {
    const flame = cone(0, 1.2, 0, 0.22, 0.5, mats.ember, 6);
    flame.castShadow = false;
    g.add(flame);
    const light = new THREE.PointLight(0xff8a3a, 14, 12, 2);
    light.position.set(0, 1.5, 0);
    g.add(light);
    state.lamps.push({ light, base: 14, broken: false, flicker: true, seed: Math.random() * 10 });
  }
  return g;
}

export function createCone(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = Math.random() * 6;
  const o = once('cone', () => std(0xe0561c, 0.7));
  g.add(box(0, 0.025, 0, 0.4, 0.05, 0.4, mats.dark, false));
  g.add(cone(0, 0.3, 0, 0.16, 0.55, o, 10));
  g.add(cylinder(0, 0.3, 0, 0.1, 0.12, 0.08, once('conew', () => std(0xe8e8e0, 0.7)), 10));
  return g;
}

export function createStopSign(x, z, rot = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  g.add(cylinder(0, 1.2, 0, 0.04, 0.04, 2.4, mats.metal, 6));
  const s = cylinder(0, 2.3, 0.05, 0.38, 0.38, 0.04, once('stop', () => std(0xa82a22, 0.6)), 8);
  s.rotation.x = Math.PI / 2;
  s.rotation.y = Math.PI / 8;
  g.add(s);
  return g;
}

// --- Valla de madera (postes + barras + listones en instancias). Eje largo en Z ---
export function createFence(x, z, length = 10, side = 1) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const list = [];
  for (let d = -length / 2; d <= length / 2; d += 0.22) {
    list.push({ x: 0, y: 0.45 + (Math.random() - 0.5) * 0.04, z: d, sx: 0.04, sy: 0.9 - Math.random() * 0.12, sz: 0.1, rz: (Math.random() - 0.5) * 0.06 });
  }
  g.add(makeInstances(once('picket', () => new THREE.BoxGeometry(1, 1, 1)), mats.woodDark, list));
  for (const y of [0.25, 0.7]) g.add(box(side * 0.05, y, 0, 0.05, 0.06, length, mats.woodDark, false));
  for (let d = -length / 2; d <= length / 2; d += 2.5) g.add(box(side * 0.05, 0.5, d, 0.1, 1.0, 0.1, mats.woodDark));
  return g;
}

export function createMailbox(x, z, rot = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  g.add(box(0, 0.5, 0, 0.07, 1, 0.07, mats.woodDark));
  g.add(box(0, 1.08, 0, 0.26, 0.2, 0.4, once('mail', () => std(0x2f4b73, 0.5, { metalness: 0.4 }))));
  return g;
}

export function createBench(x, z, rot = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  g.add(box(0, 0.45, 0, 1.6, 0.06, 0.45, mats.wood, true, 1));
  g.add(box(0, 0.78, -0.2, 1.6, 0.4, 0.05, mats.wood, true, 1));
  for (const sx of [-0.7, 0.7]) g.add(box(sx, 0.22, 0, 0.06, 0.44, 0.4, mats.metal));
  return g;
}

// --- Tienda de campaña abandonada ---
export function createTent(x, z, rot = 0, y = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rot;
  const fabric = once('tent', () => std(0x5b6b3d, 0.95, { side: THREE.DoubleSide }));
  const geo = new THREE.ConeGeometry(1, 1, 4, 1, false).rotateY(Math.PI / 4);
  const t = new THREE.Mesh(geo, fabric);
  t.scale.set(1.6, 1.6, 1.9);
  t.position.y = 0.8;
  t.castShadow = true;
  g.add(t);
  g.add(box(0, 0.5, 0.95, 0.8, 0.9, 0.04, mats.dark, false));
  return g;
}

export function createCampfire(x, z, y = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = sphere(Math.cos(a) * 0.55, 0.1, Math.sin(a) * 0.55, 0.16, mats.rock, 1, 0.7, 1, 6);
    g.add(r);
  }
  for (let i = 0; i < 3; i++) {
    const l = cylinder(0, 0.16, 0, 0.06, 0.06, 0.9, mats.bark, 5);
    l.rotation.z = Math.PI / 2; l.rotation.y = i * 1.05;
    g.add(l);
  }
  g.add(cylinder(0, 0.08, 0, 0.35, 0.4, 0.04, once('ash', () => std(0x1a1816, 1)), 8));
  const ember = cone(0, 0.28, 0, 0.14, 0.3, mats.ember, 6);
  ember.castShadow = false;
  g.add(ember);
  const light = new THREE.PointLight(0xff8a3a, 10, 9, 2);
  light.position.set(0, 0.7, 0);
  g.add(light);
  state.lamps.push({ light, base: 10, broken: false, flicker: true, seed: Math.random() * 10 });
  return g;
}

// --- Escombros: tablones y trozos de hormigón ---
export function createRubble(x, z, n = 8, spread = 1.6) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  for (let i = 0; i < n; i++) {
    const concrete = Math.random() > 0.45;
    const s = 0.2 + Math.random() * 0.45;
    const m = concrete ? box(0, s * 0.3, 0, s * 1.4, s * 0.7, s, mats.concreteD, true, 1) : box(0, 0.05, 0, 1.0 + Math.random(), 0.06, 0.18, mats.woodDark, true, 1);
    m.position.set((Math.random() - 0.5) * spread, concrete ? s * 0.3 : 0.05 + Math.random() * 0.12, (Math.random() - 0.5) * spread);
    m.rotation.set(Math.random() * 0.3, Math.random() * 6, Math.random() * 0.3);
    g.add(m);
  }
  return g;
}

export function createTires(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const geo = once('tire', () => new THREE.TorusGeometry(0.28, 0.12, 8, 14));
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Mesh(geo, mats.tire);
    t.rotation.x = Math.PI / 2;
    t.position.set((Math.random() - 0.5) * 0.06, 0.12 + i * 0.24, (Math.random() - 0.5) * 0.06);
    t.castShadow = true;
    g.add(t);
  }
  return g;
}

// --- Autobús escolar volcado/abandonado (bloquea parte de la calle) ---
export function createBus(x, z, rot = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  const paint = once('bus', () => texMat('metal', { color: 0xd8b13a, metal: 0.25, rough: 0.7, bump: 0.5 }));
  g.add(box(0, 1.55, 0, 2.5, 2.2, 10, paint, true, 2));
  g.add(box(0, 0.6, 0, 2.52, 0.8, 10.02, mats.dark, false));                       // faldón
  for (const s of [-1, 1]) {
    g.add(box(s * 1.26, 1.9, 0.2, 0.04, 0.7, 8.6, mats.winDark, false));            // ventanas
    for (let i = 0; i < 9; i++) g.add(box(s * 1.27, 1.9, -4 + i * 1.0, 0.05, 0.75, 0.08, paint, false));
    for (const zz of [-3, 3]) {
      const w = cylinder(s * 1.1, 0.5, zz, 0.5, 0.5, 0.3, mats.tire, 14);
      w.rotation.z = Math.PI / 2;
      g.add(w);
    }
  }
  g.add(box(0, 1.2, 5.05, 2.3, 1.1, 0.04, mats.winDark, false));                    // parabrisas
  return g;
}
