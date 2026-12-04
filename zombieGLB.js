// ===== MODELO · ZOMBIS IMPORTADOS (.glb) =====
// preloadZombieModels() descarga y prepara una "plantilla" por tipo de enemigo (ver config/models.js).
// createZombieGLB(tipo) clona la plantilla (con su esqueleto) y devuelve { group, rig }, el mismo formato
// que createZombie() de zombie.js. Si el tipo no tiene plantilla, o algo falla, devuelve null y el
// juego usa el zombi procedural.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { ENEMY_TYPES } from '../../config/enemies.js';
import { ZOMBIE_MODELS, MODEL_DIR } from '../../config/models.js';
import { ZOMBIE_SKIN_MODELS } from '../../config/zombieSkins.js';
import { getSelectedZombieSkin } from '../../systems/zombieSkins.js';
import { targetWeights } from './zombieGLBAnim.js';

const templates = new Map();                       // tipo → plantilla lista para clonar
const HEAD_BONE = /^(mixamorig|Bip01_)?head(_\d+)*$/i;   // hueso de la cabeza (no "HeadTop_End"); Mixamo y Valve (Tank)
const tmpV = new THREE.Vector3();
const hA = new THREE.Vector3(), hB = new THREE.Vector3(), hP = new THREE.Vector3();
const SKIP_BONE = /(thumb|index|middle|ring|pinky|finger|toe|eye|jaw|hair|tongue|jiggle)/i;   // dedos, pies y cara: no cuentan para el impacto
const TORSO_BONE = /(hips|pelvis|spine|chest)/i;

// ---------- Utilidades de clips ----------
// Elimina el desplazamiento del clip (root motion) en el plano: el cuerpo se queda en su sitio y el juego lo mueve.
function stripRootMotion(clip) {
  for (const tr of clip.tracks) {
    if (!/\.position$/.test(tr.name) || !/(hips?|pelvis)/i.test(tr.name)) continue;
    const v = tr.values;
    for (let i = 0; i < v.length; i += 3) { v[i] = v[0]; v[i + 2] = v[2]; }
  }
}

// Recorta un clip entre t0 y t1 (segundos). Las pistas sin fotogramas en el tramo conservan su valor más cercano.
function sliceClip(src, name, t0, t1) {
  const tracks = [];
  for (const tr of src.tracks) {
    const vs = tr.getValueSize(), T = tr.times, V = tr.values;
    const times = [], values = [];
    for (let i = 0; i < T.length; i++) {
      if (T[i] < t0 - 1e-6 || T[i] > t1 + 1e-6) continue;
      times.push(T[i] - t0);
      for (let k = 0; k < vs; k++) values.push(V[i * vs + k]);
    }
    if (!times.length) {
      let j = 0;
      while (j < T.length - 1 && T[j + 1] <= t0) j++;
      times.push(0);
      for (let k = 0; k < vs; k++) values.push(V[j * vs + k]);
    }
    tracks.push(new tr.constructor(tr.name, times, values));
  }
  return new THREE.AnimationClip(name, t1 - t0, tracks);
}

// ---------- Zona de impacto ----------
// La malla de un cuerpo con esqueleto no sirve para el rayo del disparo: se calcula en la pose de reposo, que no
// coincide con la animada (el traje NBQ, por ejemplo, queda ~33 cm desplazado). En su lugar se usan cápsulas
// que siguen a los huesos animados: la cabeza, el torso (cadera-columna-cuello) y cada tramo de brazos y piernas.
function buildHitSegments(model, H) {
  const segs = [];
  const isBone = (o) => o.isBone;
  model.traverse((b) => {
    if (!isBone(b) || SKIP_BONE.test(b.name)) return;
    if (HEAD_BONE.test(b.name)) {
      const top = b.children.find((c) => isBone(c) && /(top|end)/i.test(c.name));
      segs.push({ a: b, b: top ?? null, r: 0.072 * H, head: true, lift: top ? 0 : 0.07 * H });
      return;
    }
    if (/end$|end_\d+$/i.test(b.name)) return;
    const kids = b.children.filter((c) => isBone(c) && !SKIP_BONE.test(c.name) && !/end$|end_\d+$/i.test(c.name));
    for (const k of kids) {
      // el último tramo de la columna hacia el cuello es estrecho (si no, taparía la cabeza)
      const r = (/neck/i.test(k.name) || /neck/i.test(b.name) ? 0.05 : TORSO_BONE.test(b.name) ? 0.095 : 0.052) * H;
      segs.push({ a: b, b: k, r, head: false, lift: 0 });
    }
    if (!kids.length && /(hand|foot)/i.test(b.name)) segs.push({ a: b, b: null, r: 0.045 * H, head: false, lift: 0 });
  });
  return segs;
}

// Primera cápsula que corta el rayo. Cada cápsula se aproxima con esferas a lo largo del hueso.
// La cabeza tiene prioridad: si el rayo la atraviesa cuenta como headshot aunque el cuello o el torso queden un poco antes.
function rayVsSegments(segs, origin, dir) {
  let best = null, head = null;
  for (const s of segs) {
    hA.setFromMatrixPosition(s.a.matrixWorld);
    if (s.b) hB.setFromMatrixPosition(s.b.matrixWorld); else hB.copy(hA);
    hA.y += s.lift; hB.y += s.lift;
    const len = hA.distanceTo(hB);
    const n = Math.max(1, Math.ceil(len / (s.r * 1.1)));
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      hP.set(hA.x + (hB.x - hA.x) * f, hA.y + (hB.y - hA.y) * f, hA.z + (hB.z - hA.z) * f);
      const ox = hP.x - origin.x, oy = hP.y - origin.y, oz = hP.z - origin.z;
      const tca = ox * dir.x + oy * dir.y + oz * dir.z;
      if (tca < 0) continue;
      const d2 = ox * ox + oy * oy + oz * oz - tca * tca, r2 = s.r * s.r;
      if (d2 > r2) continue;
      const t = tca - Math.sqrt(r2 - d2);
      const h = { dist: Math.max(t, 0), head: s.head };
      if (s.head) { if (!head || h.dist < head.dist) head = h; }
      else if (!best || h.dist < best.dist) best = h;
    }
  }
  if (head && (!best || head.dist <= best.dist + 0.3)) return head;
  return best;
}

// ---------- Preparación de una plantilla ----------
function prepareTemplate(type, spec, gltf, templateKey = type) {
  const scene = gltf.scene;
  // Algunos assets vienen exportados con un eje vertical distinto al estándar Y-up de glTF.
  if (spec.rotationX) scene.rotation.x = spec.rotationX;
  if (spec.rotationY) scene.rotation.y = spec.rotationY;
  if (spec.rotationZ) scene.rotation.z = spec.rotationZ;

  scene.traverse((o) => {
    if (!o.isMesh) return;
    // Materiales: sin entorno HDR los metales salen negros, así que se reducen a mate
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      m.metalness = 0;
      m.metalnessMap = null;
      m.roughness = Math.max(m.roughness ?? 1, 0.6);
      if (m.specularIntensity !== undefined) m.specularIntensity = Math.min(m.specularIntensity, 0.4);
      m.needsUpdate = true;
    }
    // El cuerpo se deforma mucho respecto a la pose de reposo (cabeza adelantada, brazos al atacar):
    // se agranda el volumen que usa el rayo del disparo para que no descarte impactos válidos.
    if (o.isSkinnedMesh) {
      const g = o.geometry;
      g.computeBoundingBox();
      g.computeBoundingSphere();
      const size = g.boundingBox.getSize(new THREE.Vector3());
      g.boundingBox.expandByScalar(Math.max(size.x, size.y, size.z) * 0.35);
      g.boundingSphere.radius *= 1.5;
    }
  });

  // Normaliza el tamaño: cada modelo viene en unidades distintas.
  // En SkinnedMesh hay que actualizar primero las matrices del esqueleto: de lo contrario,
  // la caja de límites puede usar la pose de bind y calcular mal el centro/punto de apoyo.
  const updateSkinnedMatrices = () => {
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      if (o.isSkinnedMesh && o.skeleton) o.skeleton.update();
    });
    scene.updateMatrixWorld(true);
  };
  updateSkinnedMatrices();
  let box = new THREE.Box3().setFromObject(scene, true);

  // Algunos GLB exportados conservan traslaciones enormes en sus nodos padre.
  // Calcula el centro en coordenadas locales del propio GLB y recentra X/Z sin
  // confundir coordenadas mundiales con locales (causaba que algunos modelos aparecieran desplazados).
  if (spec.centerXZ && !box.isEmpty()) {
    // `scene.position` está en el espacio del padre (el mismo en el que se midió la caja), así que se
    // resta el centro tal cual. Convertirlo a coordenadas locales invertía el desplazamiento cuando el
    // modelo tenía rotationY (Parasite Zombie, giro de 180°) y lo enviaba a ~110 m: salía invisible.
    const centerWorld = box.getCenter(new THREE.Vector3());
    scene.position.x -= centerWorld.x;
    scene.position.z -= centerWorld.z;
    updateSkinnedMatrices();
    box = new THREE.Box3().setFromObject(scene, true);
  }

  let h = box.max.y - box.min.y;
  let minYLocal = box.min.y;
  if (!Number.isFinite(h) || h < 1e-4) {
    updateSkinnedMatrices();
    box = new THREE.Box3().setFromObject(scene);
    h = box.max.y - box.min.y;
    minYLocal = box.min.y;
  }
  if (!Number.isFinite(h) || h < 1e-4) {
    h = spec.height;
    minYLocal = 0;
    box = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3(0, h, 0));
  }

  // Convierte el punto inferior medido en mundo a coordenadas locales del modelo.
  // Así el pie del mutante queda sobre el suelo aunque el GLB tenga nodos padre desplazados.
  if (!box.isEmpty() && !spec.sourceBox) {
    const centerAfter = box.getCenter(new THREE.Vector3());
    const bottomWorld = new THREE.Vector3(centerAfter.x, box.min.y, centerAfter.z);
    minYLocal = scene.worldToLocal(bottomWorld).y;
  }

  // Altura explícita (modelos cuya pose de reposo no representa la animada, como el Tank): sustituye a la medida
  if (spec.sourceBox) {
    h = spec.sourceBox.height;
    minYLocal = spec.sourceBox.minY;
    box = new THREE.Box3(new THREE.Vector3(0, spec.sourceBox.minY, 0), new THREE.Vector3(0, spec.sourceBox.minY + h, 0));
  }
  const scale = spec.height / h;

  // Clips: copias propias (se recortan / se les quita el avance sin tocar el original)
  const clips = {}, dur = {};
  for (const [key, def] of Object.entries(spec.clips)) {
    const src = THREE.AnimationClip.findByName(gltf.animations, def.name) ?? gltf.animations[0];
    if (!src) continue;
    let clip = src.clone();
    if (def.stripRoot) stripRootMotion(clip);
    if (def.from !== undefined) clip = sliceClip(clip, key, def.from, Math.min(def.to, src.duration));
    clips[key] = clip;
    dur[key] = Math.max(0.05, clip.duration);
  }

  templates.set(templateKey, {
    spec, scene, clips, dur, scale,
    offsetY: -minYLocal * scale,                               // apoya los pies en el suelo, en coordenadas locales
    G: (spec.walkRate ?? 1) / ENEMY_TYPES[type].speed,          // velocidad del paso por m/s recorrido
  });
}

// ---------- Carga ----------
// onProgress(hechos, total). Devuelve { failed: [tipos que no se pudieron cargar] } (nunca rechaza).
export async function preloadZombieModels(onProgress) {
  const loader = new GLTFLoader();
  const files = new Map();
  const jobs = [];

  for (const [type, spec] of Object.entries(ZOMBIE_MODELS)) {
    jobs.push({ type, key: type, spec });
  }
  for (const [type, variants] of Object.entries(ZOMBIE_SKIN_MODELS)) {
    for (const [skinId, spec] of Object.entries(variants)) {
      jobs.push({ type, key: `${type}:${skinId}`, spec });
    }
  }

  const failed = [];
  let done = 0;
  await Promise.all(jobs.map(async ({ type, key, spec }) => {
    if (spec.enabled === false) { onProgress?.(++done, jobs.length); return; }
    try {
      if (!files.has(spec.file)) files.set(spec.file, loader.loadAsync(MODEL_DIR + spec.file));
      prepareTemplate(type, spec, await files.get(spec.file), key);
    } catch (err) {
      console.warn(`[ÚLTIMO REFUGIO] No se pudo cargar ${spec.file} (${key}); se usará el modelo de respaldo.`, err);
      failed.push(key);
    }
    onProgress?.(++done, jobs.length);
  }));
  return { failed };
}

export const hasZombieModel = (type) => {
  const selected = getSelectedZombieSkin(type);
  return templates.has(`${type}:${selected}`) || templates.has(type);
};

// ---------- Creación de un zombi ----------
export function createZombieGLB(type) {
  const T = templates.get(type);
  if (!T) return null;
  try {
    return build(type, T);
  } catch (err) {
    console.warn(`[ÚLTIMO REFUGIO] Falló el modelo GLB de "${type}"; se usará el zombi básico.`, err);
    return null;
  }
}

function build(type, T) {
  const cfg = ENEMY_TYPES[type], S = T.spec;

  // root (escala del tipo) → tilt (pivote en los pies: caída, levantarse, abalanzarse) → holder (normaliza tamaño) → modelo
  const root = new THREE.Group();
  root.scale.setScalar(cfg.scale);
  const tilt = new THREE.Group();
  root.add(tilt);
  const jitter = cfg.boss ? 1 : 0.95 + Math.random() * 0.1;     // ligera variación de altura
  const holder = new THREE.Group();
  holder.scale.setScalar(T.scale * jitter);
  holder.position.y = T.offsetY * jitter;
  tilt.add(holder);
  const model = SkeletonUtils.clone(T.scene);
  holder.add(model);

  // Materiales propios de cada zombi (parpadean al recibir un tiro) y variación de color
  const tint = S.tints ? S.tints[(Math.random() * S.tints.length) | 0] : null;
  const flash = [];
  let headBone = null;
  const own = (m) => {
    const c = m.clone();
    if (tint) c.color.setRGB(c.color.r * tint[0], c.color.g * tint[1], c.color.b * tint[2]);
    flash.push(c);
    return c;
  };
  model.traverse((o) => {
    if (o.isBone && !headBone && HEAD_BONE.test(o.name)) headBone = o;
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    o.frustumCulled = false;                                    // el volumen de reposo no refleja la pose animada
    if (o.isSkinnedMesh) {                                      // volumen fijo y holgado para el rayo del disparo (ver prepareTemplate)
      o.boundingBox = o.geometry.boundingBox.clone();
      o.boundingSphere = o.geometry.boundingSphere.clone();
    }
    o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material);
  });

  // Mixer: cada clip se controla a mano (timeScale 0), ver zombieGLBAnim.js
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const key of Object.keys(T.clips)) {
    const a = mixer.clipAction(T.clips[key]);
    a.setLoop(THREE.LoopRepeat, Infinity);
    a.timeScale = 0;
    a.play();
    actions[key] = a;
  }

  // Cabeza: esfera alrededor del hueso (los disparos que caen dentro cuentan como headshot)
  const H = S.height * cfg.scale;
  const headR = 0.09 * H, headLift = 0.05 * H;
  const isHead = (pt) => {
    if (!headBone) return pt.y - root.position.y > 0.84 * H;
    headBone.getWorldPosition(tmpV);
    tmpV.y += headLift;
    return pt.distanceTo(tmpV) < headR;
  };

  // Zona de impacto sobre los huesos (si el modelo no tuviera huesos, una cápsula vertical en su posición)
  const segs = buildHitSegments(model, H * (S.hitScale ?? 1));   // hitScale: modelos más corpulentos que un humano
  const hitTest = (origin, dir) => {
    root.updateMatrixWorld(true);
    let best = segs.length ? rayVsSegments(segs, origin, dir) : null;
    if (!segs.length) {
      const px = root.position.x, pz = root.position.z;
      const tca = (px - origin.x) * dir.x + (pz - origin.z) * dir.z;
      if (tca > 0 && Math.hypot(origin.x + dir.x * tca - px, origin.z + dir.z * tca - pz) < 0.25 * H) {
        const y = origin.y + dir.y * tca - root.position.y;
        if (y > 0 && y < H) best = { dist: tca, head: y > 0.84 * H };
      }
    }
    if (!best) return null;
    const point = new THREE.Vector3(
      origin.x + dir.x * best.dist,
      origin.y + dir.y * best.dist,
      origin.z + dir.z * best.dist,
    );
    // En rigs con nombres de huesos no convencionales (p. ej. rigs con nombres de huesos no estándar),
    // clasifica el impacto alto usando la altura del modelo como referencia.
    const headHit = best.head || (!headBone && point.y - root.position.y > 0.8 * H);
    return { dist: best.dist, head: headHit, point };
  };

  const rig = {
    kind: 'glb', root, tilt, spec: S, mixer, actions, dur: T.dur, G: T.G,
    w: { walk: 0, idle: 0, pose: 0, attack: 0, down: 0 },
    downT: 0, wasDead: false,
    flash, style: { k: 1 },
    v: 0, mv: 0, lastX: NaN, lastZ: NaN, stunP: 0,
    walkT: Math.random() * (T.dur.walk || 1), poseT: Math.random() * 2, step: Math.random() * 6,
    isHead, hitTest,
    dispose() { mixer.stopAllAction(); mixer.uncacheRoot(model); },
  };
  Object.assign(rig.w, targetWeights(rig, 0, 0));
  for (const k in actions) actions[k].weight = rig.w[k];

  root.userData.isZombie = true;
  return { group: root, rig };
}
