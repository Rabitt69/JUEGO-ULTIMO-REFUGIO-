// ===== MODELO · AUTO ABANDONADO =====
import * as THREE from 'three';
import { mats } from '../../core/materials.js';
import { box, cylinder, makeInstances } from '../primitives.js';

const COLORS = [0x5a6262, 0x7a3a30, 0x2f4a5e, 0x8a8a7e, 0x3d4a38, 0xa09060];
const paints = {};
const paintMat = (c) => (paints[c] ??= new THREE.MeshStandardMaterial({ color: c, metalness: 0.55, roughness: 0.5 }));
const glass = new THREE.MeshStandardMaterial({ color: 0x1c282e, metalness: 0.5, roughness: 0.15 });

export function createCar(x, z, rot = 0, { flat = true } = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  const paint = paintMat(COLORS[(Math.random() * COLORS.length) | 0]);

  g.add(box(0, 0.62, 0, 1.9, 0.55, 4.2, paint, true));                       // chasis
  g.add(box(0, 1.0, 1.3, 1.86, 0.18, 1.5, paint, true));                     // capó
  g.add(box(0, 1.05, -1.5, 1.86, 0.2, 1.1, paint, true));                    // maletero
  g.add(box(0, 1.28, -0.15, 1.7, 0.6, 2.0, glass, true));                    // cabina (cristal)
  g.add(box(0, 1.6, -0.15, 1.78, 0.08, 1.8, paint, true));                   // techo
  for (const sx of [-0.86, 0.86]) for (const sz of [-0.9, 0.55]) g.add(box(sx, 1.28, sz, 0.06, 0.6, 0.1, paint, false)); // pilares
  g.add(box(0, 0.35, 2.12, 1.9, 0.2, 0.15, mats.dark, false));              // parachoques
  g.add(box(0, 0.35, -2.12, 1.9, 0.2, 0.15, mats.dark, false));
  for (const sx of [-0.7, 0.7]) g.add(box(sx, 0.78, 2.12, 0.34, 0.14, 0.05, new THREE.MeshBasicMaterial({ color: 0x9a9a80 }), false));

  for (const xx of [-0.95, 0.95]) {
    for (const zz of [-1.35, 1.35]) {
      const wheel = cylinder(xx, 0.34, zz, 0.34, 0.34, 0.24, mats.tire, 14);
      wheel.rotation.z = Math.PI / 2;
      g.add(wheel);
      const hub = cylinder(xx + Math.sign(xx) * 0.1, 0.34, zz, 0.17, 0.17, 0.06, mats.metal, 8);
      hub.rotation.z = Math.PI / 2;
      g.add(hub);
    }
  }
  // Algo de suciedad/óxido en el capó
  g.add(box(0.3, 1.095, 1.3, 0.8, 0.01, 0.7, mats.rust, false, 1));
  return g;
}
