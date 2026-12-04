// ===== SISTEMA · ARMAS EN PRIMERA PERSONA =====
// Renderiza los paquetes FPS sobre la cámara y reproduce los clips de idle, movimiento,
// disparo, recarga y equipamiento cuando el GLB los incluye.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { renderer, scene, camera, sun, hemi } from '../core/engine.js';
import { state } from '../core/state.js';
import { WEAPON_MODELS } from '../config/weaponModels.js';
import { createWeaponModel } from '../models/weapons/weaponLoader.js';
import { motion } from '../core/motion.js';

const weaponScene = new THREE.Scene();
const weaponCam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.01, 10);
const wHemi = new THREE.HemisphereLight(0xb4c4cc, 0x3a3629, 1);
const wSun = new THREE.DirectionalLight(0xffe0b8, 1.5);
weaponScene.add(wHemi, wSun, wSun.target);

const views = [];
let cur = -1;
let recoil = 0, fireT = 99, drawT = 0, reloadT = -1, reloadDur = 1;
let sprint = 0, bobPhase = 0, speed = 0, clock = 0;
const last = new THREE.Vector3(NaN, 0, 0);
const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
const ss = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

function radialTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,235,1)');
  grad.addColorStop(0.25, 'rgba(255,200,110,0.85)');
  grad.addColorStop(1, 'rgba(255,120,30,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const flash = new THREE.Sprite(new THREE.SpriteMaterial({
  map: radialTexture(), blending: THREE.AdditiveBlending, transparent: true,
  depthTest: false, depthWrite: false, fog: false,
}));
flash.visible = false;
flash.renderOrder = 10;
const flashLight = new THREE.PointLight(0xffc070, 0, 2.5, 2);
let flashT = 0;

function actionFor(v, key) {
  return v?.actions?.[key] ?? null;
}

function playAction(v, key, { loop = false, duration = 0, speed = 1 } = {}) {
  const action = actionFor(v, key);
  if (!action) return false;

  if (v.activeAction && v.activeAction !== action) {
    v.activeAction.fadeOut(0.10);
  }
  action.reset();
  action.enabled = true;
  action.setEffectiveWeight(1);
  action.setEffectiveTimeScale(speed);
  action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
  action.clampWhenFinished = !loop;
  action.fadeIn(0.10).play();

  v.activeAction = action;
  v.animLock = loop ? 0 : (duration > 0 ? duration : action.getClip().duration / speed);
  v.mode = key;
  return true;
}

function playMovement(v) {
  if (!v || v.animLock > 0) return;
  const m = motion;
  const moving = Math.hypot(m.vf, m.vr) > 0.65;
  const want = m.sprinting && moving ? 'run' : moving ? 'walk' : 'idle';
  if (v.mode !== want) {
    if (!playAction(v, want, { loop: true })) {
      // Si el paquete no tiene clip de movimiento, mantiene el último estado disponible.
      v.mode = want;
    }
  }
}

export function initWeaponView() {
  const pmrem = new THREE.PMREMGenerator(renderer);
  weaponScene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  renderer.autoClear = false;

  WEAPON_MODELS.forEach((spec, i) => {
    const m = createWeaponModel(i);
    if (!m) { views[i] = null; return; }

    const root = new THREE.Group();
    root.add(m.group);
    root.visible = false;
    weaponScene.add(root);
    const v = {
      root, mixer: m.mixer, actions: m.actions, flashPos: m.flashPos, spec,
      activeAction: null, animLock: 0, mode: '',
    };
    views[i] = v;
    if (actionFor(v, 'idle')) playAction(v, 'idle', { loop: true });
  });

  equipWeapon(state.currentWeapon, false);
}

export function equipWeapon(i, animate = true) {
  if (cur >= 0 && views[cur]) views[cur].root.visible = false;
  cur = i;
  recoil = 0;
  fireT = 99;
  reloadT = -1;
  const v = views[i];
  if (!v) return;
  v.root.add(flash, flashLight);
  flash.position.copy(v.flashPos);
  flashLight.position.copy(v.flashPos);
  flash.visible = false;
  flashT = 0;
  v.animLock = 0;
  v.mode = '';
  v.activeAction = null;
  if (animate) {
    drawT = 1;
    if (!playAction(v, 'equip')) playMovement(v);
  } else {
    if (!playAction(v, 'idle', { loop: true })) playMovement(v);
  }
  const p = v.spec.pos;
  v.root.position.set(...p);
}

export function fireWeapon() {
  const v = views[cur];
  if (!v) return;
  recoil = 1;
  fireT = 0;
  if (v.spec.melee) {
    if (actionFor(v, 'attack')) playAction(v, 'attack', { speed: 4.5 });
    return;
  }
  if (actionFor(v, 'fire')) playAction(v, 'fire');
  flashT = 0.06;
  flash.scale.setScalar(v.spec.flash * (0.8 + Math.random() * 0.5));
  flash.material.rotation = Math.random() * 6.28;
  flash.material.color.setHex(v.spec.flashColor);
  flash.visible = true;
}

export function reloadAnim(ms) {
  reloadT = 0;
  reloadDur = ms / 1000;
  const v = views[cur];
  if (!v) return;
  const reloadAction = actionFor(v, 'reload');
  if (reloadAction) {
    const scale = reloadAction.getClip().duration / Math.max(0.1, reloadDur);
    playAction(v, 'reload', { duration: reloadDur, speed: scale });
  }
}
export function cancelReloadAnim() {
  reloadT = -1;
  const v = views[cur];
  if (v) { v.animLock = 0; v.mode = ''; }
}

export function updateWeaponView(dt) {
  const v = views[cur];
  if (!v) return;
  v.root.visible = state.started && !state.gameOver;
  if (!v.root.visible || dt <= 0) return;
  const s = v.spec;
  clock += dt;

  if (Number.isFinite(last.x)) {
    const sp = Math.hypot(camera.position.x - last.x, camera.position.z - last.z) / dt;
    speed += (Math.min(sp, 12) - speed) * Math.min(1, dt * 8);
  }
  last.copy(camera.position);
  const mv = Math.min(1.3, speed / 5.5);
  sprint += ((motion.sprinting ? 1 : 0) - sprint) * Math.min(1, dt * 7);
  bobPhase += dt * speed * 1.6;

  recoil *= Math.exp(-dt * 13);
  fireT += dt;
  drawT = Math.max(0, drawT - dt / 0.42);
  if (reloadT >= 0) {
    reloadT += dt;
    if (reloadT >= reloadDur) reloadT = -1;
  }

  if (v.animLock > 0) {
    v.animLock -= dt;
    if (v.animLock <= 0) {
      v.animLock = 0;
      v.mode = '';
    }
  }
  if (v.mixer) v.mixer.update(dt);
  playMovement(v);

  const draw = ss(drawT);
  const breathe = Math.sin(clock * 1.7) * 0.0025;
  v.root.position.set(
    s.pos[0] + Math.sin(bobPhase) * 0.007 * mv - sprint * 0.025,
    s.pos[1] + Math.abs(Math.cos(bobPhase)) * 0.008 * mv + breathe - draw * 0.10 - sprint * 0.035,
    s.pos[2] + recoil * s.kick + draw * 0.035,
  );
  v.root.rotation.set(
    s.kickRot * recoil - draw * 0.22 - sprint * 0.12,
    s.yaw ?? 0,
    Math.sin(bobPhase * 0.5) * 0.01 * mv,
  );

  if (flashT > 0) {
    flashT -= dt;
    const k = Math.max(0, flashT / 0.06);
    flash.material.opacity = k;
    flashLight.intensity = 5 * k;
    if (flashT <= 0) { flash.visible = false; flashLight.intensity = 0; }
  }
}

export function renderFrame() {
  renderer.clear();
  renderer.render(scene, camera);
  const v = views[cur];
  if (!v || !v.root.visible || !state.started || state.gameOver) return;

  wHemi.color.copy(hemi.color);
  wHemi.groundColor.copy(hemi.groundColor);
  wHemi.intensity = hemi.intensity * 0.55;
  tmpV.copy(sun.position).sub(sun.target.position).normalize().applyQuaternion(tmpQ.copy(camera.quaternion).invert());
  wSun.position.copy(tmpV).multiplyScalar(5);
  wSun.color.copy(sun.color);
  wSun.intensity = sun.intensity * 0.7;
  renderer.clearDepth();
  renderer.render(weaponScene, weaponCam);
}

// Ajuste en vivo del arma actual desde la consola: tuneWeapon(0.02, 0, 0) mueve 2 cm a la derecha.
// Imprime el pos resultante para copiarlo a config/weaponModels.js.
window.tuneWeapon = (dx = 0, dy = 0, dz = 0) => {
  const p = WEAPON_MODELS[cur]?.pos;
  if (!p) return;
  p[0] += dx; p[1] += dy; p[2] += dz;
  console.log(`pos: [${p.map((n) => +n.toFixed(3)).join(', ')}]`);
};

addEventListener('resize', () => {
  weaponCam.aspect = innerWidth / innerHeight;
  weaponCam.updateProjectionMatrix();
});
