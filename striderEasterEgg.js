// ===== SISTEMA · COLECCIONABLE Y PRESENCIA AMBIENTAL DEL STRIDER =====
// El Strider aparece como coleccionable y silueta ambiental exclusivamente en el bosque.
// Nunca pertenece a state.enemies: no ataca, no persigue, no colisiona y no recibe daño.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { scene, camera } from '../core/engine.js';
import { state } from '../core/state.js';
import { heightAt } from '../world/terrain.js';
import { hasFoundCollectible } from './zombieSkins.js';

const MODEL_URL = 'assets/models/easter-eggs/strider_easter_egg.glb';
const WALK_ANIMATION = /\|dog_strider$/i;
const TARGET_HEIGHT = 15.5;
const BACKGROUND_DISTANCE = 58;
const BACKGROUND_SIDE_OFFSET = 0.5;

let template = null;
let current = null;
let elapsed = 0;
const box = new THREE.Box3();
const size = new THREE.Vector3();
const center = new THREE.Vector3();

export async function preloadStriderEasterEgg(onProgress) {
  try {
    const gltf = await new GLTFLoader().loadAsync(MODEL_URL);
    const source = gltf.scene;

    // El GLB contiene cinco niveles LOD superpuestos. Se usa solo el LOD de mayor detalle.
    source.traverse((o) => {
      if (!o.isMesh) return;
      const meshName = o.geometry?.name || '';
      if (/_lod[1-5]_/i.test(meshName)) o.visible = false;
      o.castShadow = false;
      o.receiveShadow = false;
      o.frustumCulled = false;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m) continue;
        if ('metalness' in m) m.metalness = Math.min(m.metalness ?? 0, 0.25);
        if ('roughness' in m) m.roughness = Math.max(m.roughness ?? 1, 0.58);
        m.needsUpdate = true;
      }
    });

    source.updateMatrixWorld(true);
    box.setFromObject(source);
    box.getSize(size);
    box.getCenter(center);
    const h = Math.max(0.001, size.y);
    template = {
      scene: source,
      height: h,
      scale: TARGET_HEIGHT / h,
      offset: new THREE.Vector3(-center.x, -box.min.y, -center.z),
      clips: gltf.animations ?? [],
    };
    return { failed: false };
  } catch (err) {
    console.warn('[ÚLTIMO REFUGIO] No se pudo cargar el modelo del Strider.', err);
    return { failed: true };
  } finally {
    onProgress?.();
  }
}

// Devuelve la figura pequeña coleccionable exclusiva del bosque.
export function createStriderCollectibleModel(targetHeight = 0.72) {
  if (!template) return null;
  const model = SkeletonUtils.clone(template.scene);
  const holder = new THREE.Group();
  const scale = targetHeight / template.height;
  holder.scale.setScalar(scale);
  holder.position.copy(template.offset).multiplyScalar(scale);
  holder.add(model);
  return { holder, model };
}

export function clearStriderEasterEgg() {
  if (!current) return;
  scene.remove(current.root);
  current.mixer?.stopAllAction();
  current.mixer?.uncacheRoot(current.model);
  current = null;
  elapsed = 0;
}

export function spawnStriderEasterEgg(zoneIndex) {
  clearStriderEasterEgg();
  if (!template || !hasFoundCollectible('strider')) return;
  if (zoneIndex !== 0) return;

  const root = new THREE.Group();
  const holder = new THREE.Group();
  const model = SkeletonUtils.clone(template.scene);
  holder.scale.setScalar(template.scale);
  holder.position.copy(template.offset).multiplyScalar(template.scale);
  holder.add(model);
  root.add(holder);

  // La posición se mantiene delante y fuera del camino, a distancia constante de observación.
  const x = camera.position.x + BACKGROUND_SIDE_OFFSET;
  const z = camera.position.z - BACKGROUND_DISTANCE;
  root.position.set(x, heightAt(x, z), z);
  root.rotation.y = -Math.PI / 2;
  root.userData.isEasterEgg = true;
  root.userData.invulnerable = true;
  root.userData.isEnemy = false;
  root.userData.noCollision = true;

  const mixer = new THREE.AnimationMixer(model);
  const walkClip = template.clips.find((clip) => WALK_ANIMATION.test(clip.name));
  if (walkClip) {
    const action = mixer.clipAction(walkClip);
    action.setLoop(THREE.LoopRepeat, Infinity);
    action.timeScale = 0.58;
    action.play();
  }

  scene.add(root);
  current = { root, model, mixer, baseX: x, zoneIndex };
  elapsed = 0;
}

export function updateStriderEasterEgg(dt) {
  if (state.zoneIndex !== 0) { clearStriderEasterEgg(); return; }
  if (!current || !state.started || state.gameOver) return;
  current.mixer.update(dt);
  elapsed += dt;

  // Se mantiene como silueta lejana en el horizonte, sin entrar en el área de combate.
  const x = camera.position.x + BACKGROUND_SIDE_OFFSET + Math.sin(elapsed * 0.11) * 1.4;
  const z = camera.position.z - BACKGROUND_DISTANCE;
  current.root.position.set(x, heightAt(x, z), z);
}
