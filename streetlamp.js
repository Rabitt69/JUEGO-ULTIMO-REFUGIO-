// ===== MODELO · FAROL (poste + luz puntual con parpadeo) =====
import * as THREE from 'three';
import { mats } from '../../core/materials.js';
import { state } from '../../core/state.js';
import { box, cylinder } from '../primitives.js';

const bulbOn = new THREE.MeshBasicMaterial({ color: 0xffe0a0 });
const bulbOff = new THREE.MeshBasicMaterial({ color: 0x222222 });

// side: +1 / -1 (hacia dónde sale el brazo). light: si lleva luz real (cuestan rendimiento). broken: parpadea.
export function createStreetLamp(x, z, { side = 1, light = false, broken = false } = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.add(cylinder(0, 0.15, 0, 0.18, 0.2, 0.3, mats.concreteD, 8));
  g.add(cylinder(0, 3, 0, 0.06, 0.09, 6, mats.metal, 8));
  const arm = box(-side * 0.55, 5.9, 0, 1.2, 0.08, 0.08, mats.metal, true);
  g.add(arm);
  g.add(box(-side * 1.1, 5.82, 0, 0.5, 0.12, 0.25, mats.dark, true));
  g.add(box(-side * 1.1, 5.72, 0, 0.36, 0.06, 0.18, light && !broken ? bulbOn : bulbOff, false));
  if (light) {
    const l = new THREE.PointLight(0xffd69a, 70, 22, 2);
    l.position.set(-side * 1.1, 5.4, 0);
    g.add(l);
    state.lamps.push({ light: l, base: 70, broken, flicker: false, seed: Math.random() * 10 });
  }
  return g;
}
