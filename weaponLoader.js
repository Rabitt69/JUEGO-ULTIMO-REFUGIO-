// ===== MODELO · CARGA DE PAQUETES FPS (.glb) =====
// Cada archivo incluye el arma y, cuando corresponde, las manos/brazos animados.
// Los modelos se mantienen como una sola escena para conservar sus esqueletos y clips.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { WEAPON_MODELS, WEAPON_DIR, WEAPON_MATERIAL } from '../../config/weaponModels.js';
import { buildSMG } from './smg.js';

const ready = new Map();

function tuneMaterials(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m) continue;
      if (m.metalness !== undefined) m.metalness = Math.min(m.metalness, WEAPON_MATERIAL.maxMetalness);
      if (m.roughness !== undefined) m.roughness = Math.max(m.roughness, WEAPON_MATERIAL.minRoughness);
      m.envMapIntensity = WEAPON_MATERIAL.envIntensity;
      m.needsUpdate = true;
    }
  });
}

function buildKnifeFallback() {
  const group = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0xb8c2ca, metalness: 0.55, roughness: 0.38 });
  const grip = new THREE.MeshStandardMaterial({ color: 0x292b30, roughness: 0.82 });
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.028, 0.34), steel);
  blade.position.z = -0.14;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.10, 4), steel);
  tip.rotation.x = -Math.PI / 2;
  tip.position.z = -0.36;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.045, 0.18), grip);
  handle.position.z = 0.12;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.045), grip);
  guard.position.z = 0.015;
  group.add(blade, tip, handle, guard);
  return group;
}

function centerModel(model) {
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  if (!box.isEmpty()) {
    const center = box.getCenter(new THREE.Vector3());
    model.position.sub(center);
    model.updateMatrixWorld(true);
  }
}

function buildActions(model, clips, mapping) {
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const [key, wanted] of Object.entries(mapping ?? {})) {
    const clip = clips.find((c) => c.name === wanted || c.name.includes(wanted));
    if (clip) actions[key] = mixer.clipAction(clip);
  }
  return { mixer, actions };
}

export async function preloadWeaponModels(onProgress) {
  const loader = new GLTFLoader();
  const failed = [];
  let done = 0;

  await Promise.all(WEAPON_MODELS.map(async (spec, i) => {
    try {
      const gltf = await loader.loadAsync(WEAPON_DIR + spec.file);
      tuneMaterials(gltf.scene);

      const group = new THREE.Group();
      const model = gltf.scene;
      model.scale.setScalar(spec.scale ?? 1);
      model.rotation.set(...(spec.rot ?? [0, 0, 0]));
      group.add(model);
      // Anclaje por los "ojos" del rig: ese punto queda en el origen del viewmodel, de modo que
      // brazos y arma se ven desde la perspectiva del jugador (no centrados enfrente de la cámara).
      if (spec.eye) {
        model.position.set(...spec.eye).multiplyScalar(model.scale.x).applyEuler(model.rotation).negate();
        model.updateMatrixWorld(true);
      } else {
        centerModel(model);
      }

      const { mixer, actions } = buildActions(model, gltf.animations ?? [], spec.animations);
      ready.set(i, {
        group,
        mixer,
        actions,
        flashPos: new THREE.Vector3(...(spec.flashPos ?? [0.02, 0.02, -0.4])),
      });
    } catch (err) {
      console.warn(`[ÚLTIMO REFUGIO] No se pudo cargar el modelo FPS ${i + 1} (${spec.file}).`, err);
      failed.push(i);
      const group = new THREE.Group();
      const fallback = spec.melee ? buildKnifeFallback() : buildSMG();
      if (!spec.melee) fallback.scale.setScalar(0.35);
      group.add(fallback);
      centerModel(fallback);
      ready.set(i, {
        group,
        mixer: null,
        actions: {},
        flashPos: new THREE.Vector3(0.02, 0.02, -0.4),
      });
    }
    onProgress?.(++done, WEAPON_MODELS.length);
  }));

  return { failed };
}

export const createWeaponModel = (i) => ready.get(i) ?? null;
