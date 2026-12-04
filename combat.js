// ===== BLOQUE: SISTEMAS · COMBATE (disparo, recarga, cambio de arma) =====
import * as THREE from 'three';
import { camera } from '../core/engine.js';
import { state } from '../core/state.js';
import { WEAPONS } from '../config/weapons.js';
import { weaponStats } from './upgrades.js';
import { showMessage, updateHud, flashHitmarker, setHitmarkerKind } from '../ui/hud.js';
import { burst } from './effects.js';
import { damageEnemy } from './enemies.js';
import { checkWaveEnd } from './waves.js';
import { sfxShot, sfxDry, sfxReload, sfxCancelReload, sfxSwitch, sfxHit } from './audio.js';
import { fireWeapon, reloadAnim, cancelReloadAnim, equipWeapon } from './weaponView.js';
import { aimRay } from './cameraRig.js';
import { lineClear } from '../world/collisionGrid.js';

// ¿Llega el disparo hasta el punto sin atravesar paredes del mapa? (el jugador y el impacto se miran en planta)
const shotClear = (p) => lineClear(state.zoneIndex, camera.position.x, camera.position.z, p.x, p.z, 0.02);

const raycaster = new THREE.Raycaster();
const toEnemy = new THREE.Vector3();
const aim = new THREE.Vector3();
let reloadTimer = null;

export function reload() {
  if (WEAPONS[state.currentWeapon]?.melee) return;
  const S = weaponStats(state.currentWeapon);
  const a = state.ammo[state.currentWeapon];
  if (state.reloading || a.mag >= S.mag || a.reserve <= 0) return;
  state.reloading = true;
  showMessage('RECARGANDO...');
  reloadAnim(S.reloadMs);
  sfxReload(state.currentWeapon, S.reloadMs);
  reloadTimer = setTimeout(() => {
    const take = Math.min(S.mag - a.mag, a.reserve);
    a.mag += take;
    a.reserve -= take;
    state.reloading = false;
    updateHud();
  }, S.reloadMs);
}

export function switchWeapon(n) {
  if (!state.unlocked[n] || n === state.currentWeapon) return;
  clearTimeout(reloadTimer);
  state.reloading = false;
  cancelReloadAnim();
  sfxCancelReload();
  state.currentWeapon = n;
  equipWeapon(n);
  sfxSwitch();
  updateHud();
}

function enemyFromObject(obj) {
  while (obj) {
    if (obj.userData.enemy) return obj.userData.enemy;
    obj = obj.parent;
  }
  return null;
}

// Ataque cuerpo a cuerpo del cuchillo: alcance corto, sin munición y sin mecánicas reales.
// El daño solo se aplica a enemigos registrados en la lógica del videojuego.
function meleeAttack(weapon, stats) {
  const now = performance.now();
  if (now - state.lastShot < stats.rate || state.reloading) return;
  state.lastShot = now;
  fireWeapon();

  const maxRange = 2.35;
  raycaster.far = maxRange;
  aimRay(raycaster);
  const alive = state.enemies.filter((e) => !e.dead);
  const hits = raycaster.intersectObjects(
    alive.filter((e) => e.rig.kind !== 'glb').map((e) => e.group), true
  );
  let best = null;
  if (hits.length) {
    const enemy = enemyFromObject(hits[0].object);
    if (enemy) best = {
      enemy, dist: hits[0].distance, point: hits[0].point,
      head: hits[0].object.userData.part === 'head',
    };
  }
  for (const enemy of alive) {
    if (enemy.rig.kind !== 'glb') continue;
    const hit = enemy.rig.hitTest(raycaster.ray.origin, raycaster.ray.direction);
    if (hit && hit.dist <= maxRange && (!best || hit.dist < best.dist)) {
      best = { enemy, dist: hit.dist, point: hit.point, head: hit.head };
    }
  }
  raycaster.far = Infinity;
  if (best && !shotClear(best.point)) best = null;

  if (best) {
    const { enemy, point, head } = best;
    const killed = damageEnemy(enemy, stats.damage * (head ? 1.25 : 1));
    burst(point, enemy.type === 'spitter' ? 'acid' : 'blood', killed ? 14 : 6, killed ? 3.8 : 2.4);
    sfxHit({ pos: point, head, acid: enemy.type === 'spitter' });
    setHitmarkerKind(head);
    flashHitmarker();
    checkWaveEnd();
  }
}

export function shoot() {
  const w = WEAPONS[state.currentWeapon];
  const S = weaponStats(state.currentWeapon);            // estadísticas con las mejoras compradas
  if (w.melee) { meleeAttack(w, S); return; }
  const a = state.ammo[state.currentWeapon];
  const now = performance.now();
  if (now - state.lastShot < S.rate || state.reloading) return;
  state.lastShot = now;
  if (a.mag <= 0) { showMessage('SIN MUNICIÓN — PULSA R'); sfxDry(); return; }
  a.mag--;
  updateHud();
  sfxShot(state.currentWeapon);
  fireWeapon();

  // Impacto directo
  aimRay(raycaster);                                  // desde el centro de la cámara en primera persona
  // Zombis procedurales: rayo contra sus mallas. Zombis .glb: cápsulas sobre los huesos animados (rig.hitTest),
  // porque la malla de un cuerpo con esqueleto no coincide con la pose que se ve y fallaban los disparos.
  const alive = state.enemies.filter((e) => !e.dead);
  const hits = raycaster.intersectObjects(alive.filter((e) => e.rig.kind !== 'glb').map((e) => e.group), true);
  let best = null;
  if (hits.length) {
    const enemy = enemyFromObject(hits[0].object);
    if (enemy) best = { enemy, dist: hits[0].distance, point: hits[0].point, head: hits[0].object.userData.part === 'head' };
  }
  for (const e of alive) {
    if (e.rig.kind !== 'glb') continue;
    const h = e.rig.hitTest(raycaster.ray.origin, raycaster.ray.direction);
    if (h && (!best || h.dist < best.dist)) best = { enemy: e, dist: h.dist, point: h.point, head: h.head };
  }
  if (best && !shotClear(best.point)) best = null;   // pared de por medio: la bala se pierde
  if (best && w.range && best.dist > w.range) best = null;   // fuera del alcance del arma (escopeta): no impacta
  if (best) {
    const { enemy, point, head } = best;
    const killed = damageEnemy(enemy, S.damage * (w.hitMultiplier ?? 1) * (head ? 2.2 : 1));
    burst(point, enemy.type === 'spitter' ? 'acid' : 'blood', killed ? 18 : 7, killed ? 4.5 : 3);
    sfxHit({ pos: point, head, acid: enemy.type === 'spitter' });
    setHitmarkerKind(head);
    flashHitmarker();
  }

  // Daño en área (escopeta): enemigos cercanos y por delante del jugador
  if (w.splash) {
    camera.getWorldDirection(aim);
    for (const e of state.enemies) {
      if (e.dead || !shotClear(e.group.position)) continue;
      toEnemy.copy(e.group.position).sub(camera.position);
      if (toEnemy.length() < w.splash.range && toEnemy.normalize().dot(aim) > 0.5) {
        damageEnemy(e, S.damage * w.splash.factor);
      }
    }
  }
  checkWaveEnd();
}
