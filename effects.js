// ===== BLOQUE: SISTEMAS · EFECTOS (salpicaduras de sangre / ácido) =====
import * as THREE from 'three';
import { scene } from '../core/engine.js';

const COLORS = { blood: 0x9a1010, acid: 0x9ae03a, dust: 0x8a8272 };
const mats = Object.fromEntries(Object.entries(COLORS).map(([k, c]) => [k, new THREE.MeshBasicMaterial({ color: c })]));
const geo = new THREE.BoxGeometry(1, 1, 1);
const pool = [];
const MAX = 90;
for (let i = 0; i < MAX; i++) {
  const m = new THREE.Mesh(geo, mats.blood);
  m.visible = false;
  scene.add(m);
  pool.push({ m, v: new THREE.Vector3(), life: 0 });
}
let cursor = 0;

export function burst(pos, kind = 'blood', n = 8, speed = 3) {
  for (let i = 0; i < n; i++) {
    const p = pool[cursor++ % MAX];
    p.m.material = mats[kind];
    p.m.position.copy(pos);
    p.m.scale.setScalar(0.03 + Math.random() * 0.05);
    p.v.set((Math.random() - 0.5) * speed, Math.random() * speed * 0.8, (Math.random() - 0.5) * speed);
    p.life = 0.5 + Math.random() * 0.5;
    p.m.visible = true;
  }
}

export function updateEffects(dt) {
  for (const p of pool) {
    if (!p.m.visible) continue;
    p.life -= dt;
    if (p.life <= 0 || p.m.position.y < 0.02) { p.m.visible = false; continue; }
    p.v.y -= 9 * dt;
    p.m.position.addScaledVector(p.v, dt);
  }
}
