// ===== SISTEMA · PUNTERÍA DESDE LA CÁMARA FPS =====
import * as THREE from 'three';
import { camera } from '../core/engine.js';

const center = new THREE.Vector2(0, 0);

export function aimRay(raycaster) {
  raycaster.setFromCamera(center, camera);
}
