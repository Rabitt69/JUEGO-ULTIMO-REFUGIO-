// ===== BLOQUE: SISTEMAS · BARRAS DE VIDA DE LOS INFECTADOS =====
// Al recibir daño, cada infectado muestra unos segundos una barra de vida sobre la cabeza (verde → amarillo → roja).
// Permite comprobar a simple vista que los disparos y los golpes reducen su salud. El jefe usa su barra grande del HUD.
import * as THREE from 'three';
import { scene, camera } from '../core/engine.js';

const geo = new THREE.PlaneGeometry(1, 1);
const backMat = new THREE.MeshBasicMaterial({ color: 0x0c0f0e, transparent: true, opacity: 0.8, depthTest: false, depthWrite: false, fog: false });
const SHOW_SECONDS = 3;

function create(e) {
  const w = 0.95 * Math.min(1.6, e.cfg.scale);
  const g = new THREE.Group();
  const back = new THREE.Mesh(geo, backMat);
  back.scale.set(w + 0.05, 0.13, 1);
  back.renderOrder = 20;
  const mat = new THREE.MeshBasicMaterial({ color: 0x58d26b, depthTest: false, depthWrite: false, fog: false });
  const fill = new THREE.Mesh(geo, mat);
  fill.renderOrder = 21;
  fill.position.z = 0.002;
  g.add(back, fill);
  scene.add(g);
  const height = (e.rig.spec?.height ?? 1.8) * e.cfg.scale;
  return { g, fill, mat, w, y: height + 0.5 };
}

// Se llama cada vez que el infectado recibe daño
export function touchBar(e) {
  if (e.cfg.boss || e.dead) return;
  if (!e.bar) e.bar = create(e);
  e.barT = SHOW_SECONDS;
  const k = Math.max(0, e.hp / e.maxHp);
  e.bar.fill.scale.set(e.bar.w * k, 0.08, 1);
  e.bar.fill.position.x = -(e.bar.w - e.bar.w * k) / 2;
  e.bar.mat.color.setHex(k > 0.5 ? 0x58d26b : k > 0.25 ? 0xe3c34a : 0xd8523f);
  e.bar.g.visible = true;
}

export function disposeBar(e) {
  if (!e.bar) return;
  scene.remove(e.bar.g);
  e.bar.mat.dispose();
  e.bar = null;
}

// Cada fotograma: la barra sigue al infectado, mira a la cámara y se oculta pasados unos segundos
export function updateBars(dt, enemies) {
  for (const e of enemies) {
    if (!e.bar) continue;
    e.barT -= dt;
    if (e.dead || e.barT <= 0) { e.bar.g.visible = false; if (e.dead) disposeBar(e); continue; }
    const p = e.group.position;
    e.bar.g.position.set(p.x, p.y + e.bar.y, p.z);
    e.bar.g.quaternion.copy(camera.quaternion);
  }
}
