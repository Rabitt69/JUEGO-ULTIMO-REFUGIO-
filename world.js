// ===== BLOQUE: MUNDO · REGISTRO DE OBJETOS =====
import * as THREE from 'three';
import { scene } from '../core/engine.js';
import { state } from '../core/state.js';

// Añade un objeto a la escena. Si es sólido, guarda su caja de colisión (AABB).
export function addProp(object, { solid = false } = {}) {
  scene.add(object);
  state.props.push(object);
  if (solid) {
    object.updateMatrixWorld(true);
    state.obstacles.push({ object, box: new THREE.Box3().setFromObject(object) });
  }
  return object;
}

// Elimina todo el escenario actual (liberando geometrías)
export function clearWorld() {
  for (const obj of state.props) {
    scene.remove(obj);
    // El escenario GLB reutiliza geometrías, materiales y texturas de su plantilla precargada.
    if (obj.userData?.keepAssets) continue;
    obj.traverse((o) => {
      if (o.isInstancedMesh && typeof o.dispose === 'function') o.dispose();
      if (o.geometry) o.geometry.dispose();
      if (o.userData?.disposeMap) { o.userData.disposeMap.dispose(); o.material?.dispose?.(); }
    });
  }
  state.props = [];
  state.obstacles = [];
  state.lamps = [];
}
