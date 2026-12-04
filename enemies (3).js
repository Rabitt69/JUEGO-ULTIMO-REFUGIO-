// ===== BLOQUE: SISTEMAS · ENEMIGOS (creación, IA, ataques, proyectiles, muerte) =====
import * as THREE from 'three';
import { scene, camera } from '../core/engine.js';
import { state } from '../core/state.js';
import { SPAWN_POINTS } from '../config/spawnPoints.js';
import { ENEMY_TYPES } from '../config/enemies.js';
import { AUDIO } from '../config/audio.js';
import { bountyMult } from './upgrades.js';
import { buildZombie, animateAny } from '../models/characters/zombieFactory.js';
import { bloodTexture } from '../core/textures.js';
import { showMessage, showBossBar, setBossBar, hideBossBar, flashDamage, updateHud } from '../ui/hud.js';
import { damagePlayer } from './player.js';
import { burst } from './effects.js';
import { sfxVoice, sfxBossRoar, sfxAttack, sfxDeath, sfxSpit, sfxAcid } from './audio.js';
import { touchBar, disposeBar, updateBars } from './healthBars.js';
import { getMapGroundHeight, getMapBounds } from '../world/zones/selectableMaps.js';
import { hasCollision, pushOut, snapToWalkable, lineClear, updateFlow, flowDirection } from '../world/collisionGrid.js';

const rand = (a, b) => a + Math.random() * (b - a);
const poolMat = new THREE.MeshStandardMaterial({
  map: bloodTexture('pool'), transparent: true, depthWrite: false, roughness: 0.3,
  polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
});
const poolGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const projGeo = new THREE.SphereGeometry(0.16, 10, 8);
const projMat = new THREE.MeshStandardMaterial({ color: 0x9ae03a, emissive: 0x6ab820, emissiveIntensity: 1.2, roughness: 0.2 });
const tmp = new THREE.Vector3();
const floorHeight = (x, z) => getMapGroundHeight(state.zoneIndex, x, z);
const steerOut = { x: 0, z: 0, routed: false };     // resultado de steer(): hacia dónde avanzar y si va rodeando un obstáculo

export function spawnEnemy(x, z, type = 'common', { delay, rise } = {}) {
  const cfg = ENEMY_TYPES[type];
  const radius = 0.42 * Math.pow(cfg.scale, 0.8);
  // En fábrica y metro nadie aparece dentro de una pared, una máquina o un hueco cerrado.
  if (hasCollision(state.zoneIndex)) ({ x, z } = snapToWalkable(state.zoneIndex, x, z, radius));
  const { group, rig } = buildZombie(type);
  group.position.set(x, floorHeight(x, z), z);
  group.rotation.y = 0;                           // mirando hacia el jugador (+z)
  scene.add(group);
  const enemy = {
    group, rig, type, cfg,
    hp: cfg.hp, maxHp: cfg.hp, speed: cfg.speed * rand(0.92, 1.1), damage: cfg.damage,
    cooldown: cfg.cooldown, reward: cfg.reward, dead: false,
    seed: Math.random() * 100, time: Math.random() * 10, gait: Math.random() * 6, moveBlend: 0,
    atkT: -1, atkHit: false, cd: rand(0.2, 1), hitT: 0, stun: 0, roar: 0, enrage: 0, dieT: 0, corpseT: 0,
    wake: delay ?? rand(0, cfg.boss ? 0 : 4.5),      // tiempo tumbado antes de levantarse (escalonado: no se levantan todos a la vez)
    voiceT: rand(2, 7), woke: false,                 // próximo gruñido · ya se ha empezado a levantar
    rise: 1, riseDur: cfg.boss ? 2.6 : rand(1.0, 1.5), standing: false,
    charge: 0, chargeCd: rand(5, 8), phase2: false, radius, los: true, losT: 0,
  };
  if (rise === false) { enemy.wake = 0; enemy.rise = 0; enemy.standing = true; }
  group.userData.enemy = enemy;
  state.enemies.push(enemy);
  animateAny(enemy, 0);
  if (cfg.boss) { enemy.phase = 0; enemy.baseHp = enemy.maxHp; enemy.baseSpeed = enemy.speed; enemy.baseDamage = enemy.damage; advanceBossPhase(enemy, 1); setBossBar(1); }
  return enemy;
}

// Fases del encuentro ficticio; cada grupo se genera una sola vez.
const BOSS_PHASES = [null, {speed:1, damage:1, count:12, name:'NORMAL'}, {speed:1.5, damage:1, count:20, name:'FURIA'}, {speed:2.5, damage:2.5, count:30, name:'EXTREMA'}];
function advanceBossPhase(e, target) {
  while (e.phase < target) {
    const phase = ++e.phase;
    const spec = BOSS_PHASES[phase];
    e.maxHp = e.baseHp * phase;
    e.hp = e.maxHp;
    setBossBar(1);
    e.speed = e.baseSpeed * spec.speed;
    e.damage = e.baseDamage * spec.damage;
    e.enrage = phase - 1;
    showBossBar(`${e.cfg.name} · FASE ${phase}/3 · ${spec.name}`);
    const fill = document.getElementById('bossFill');
    if (fill) fill.style.background = ['','#899966','#dc8c37','#c84242'][phase];
    showMessage(`FASE ${phase}/3 · ${spec.name} · ${spec.count} INFECTADOS`);
    const points = SPAWN_POINTS[state.zoneIndex] ?? [];
    const bounds = getMapBounds(state.zoneIndex);
    for (let k = 0; k < spec.count; k++) {
      const p = points[k % points.length] ?? e.group.position;
      const x = THREE.MathUtils.clamp(p.x + rand(-1,1), bounds.minX+1, bounds.maxX-1);
      const z = THREE.MathUtils.clamp(p.z + rand(-1,1), bounds.minZ+1, bounds.maxZ-1);
      spawnEnemy(x, z, 'common', {delay: k * 0.35});
    }
  }
}

export function clearEnemies() {
  for (const e of state.enemies) disposeEnemy(e);
  state.enemies = [];
  for (const p of state.projectiles) scene.remove(p.mesh);
  state.projectiles = [];
  hideBossBar();
}

function disposeEnemy(e) {
  scene.remove(e.group);
  disposeBar(e);
  e.group.traverse((o) => { if (o.isMesh && o.material && o.userData.own) o.material.dispose(); });
  for (const m of e.rig.flash) m.dispose();
  e.rig.dispose?.();                                // modelos .glb: libera el mixer
}

export const aliveEnemies = () => state.enemies.filter((e) => !e.dead || e.reviveTimer > 0);

// Resta vida; si muere, empieza la animación de caída y da recompensa. Devuelve true si murió.
export function damageEnemy(enemy, amount) {
  if (enemy.dead) return false;
  enemy.hp -= amount;
  enemy.hitT = 1;
  if (enemy.cfg.boss) {
    const frac = Math.max(0, enemy.hp / enemy.maxHp);
    setBossBar(frac);
  }
  touchBar(enemy);                                   // barra de vida sobre la cabeza (se ve la reducción de salud)
  if (enemy.hp > 0) return false;
  if (enemy.cfg.boss && enemy.phase < 3) {
    enemy.hp = 0;
    enemy.dead = true;
    enemy.atkT = -1;
    enemy.dieT = 0;
    enemy.reviveTimer = 10;
    showBossBar(`DESCANSO · FASE ${enemy.phase + 1}/3 EN 10 s`);
    showMessage('DESCANSO · 10 SEGUNDOS');
    return false;
  }
  enemy.dead = true;
  enemy.atkT = -1;
  enemy.dieT = 0;
  const pool = new THREE.Mesh(poolGeo, poolMat);
  pool.scale.setScalar(1.3 * enemy.cfg.scale);
  pool.position.y = 0.045;
  pool.rotation.y = Math.random() * 6;
  enemy.group.add(pool);
  enemy.pool = pool;
  if (enemy.cfg.boss) hideBossBar();
  sfxDeath(enemy.type, enemy.group.position);
  state.kills++;
  const gain = Math.round(enemy.reward * bountyMult());
  state.money += gain;
  showMessage(`+${gain} CRÉDITOS`);
  updateHud();
  return true;
}

// ---------- Proyectiles de ácido ----------
function spitAcid(e) {
  const mesh = new THREE.Mesh(projGeo, projMat);
  const s = e.cfg.scale;
  mesh.position.set(e.group.position.x + Math.sin(e.group.rotation.y) * 0.4 * s, e.group.position.y + 1.55 * s, e.group.position.z + Math.cos(e.group.rotation.y) * 0.4 * s);
  scene.add(mesh);
  const target = tmp.set(camera.position.x, camera.position.y - 0.2, camera.position.z);
  const vel = target.clone().sub(mesh.position).normalize().multiplyScalar(13);
  state.projectiles.push({ mesh, vel, life: 3, damage: e.damage });
  burst(mesh.position, 'acid', 6, 2.5);
  sfxSpit(mesh.position);
}

function updateProjectiles(dt) {
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    p.life -= dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    const hit = p.mesh.position.distanceTo(camera.position) < 0.85;
    if (hit) { damagePlayer(p.damage); flashDamage('acid'); }
    const floorY = floorHeight(p.mesh.position.x, p.mesh.position.z);
    if (hit || p.life <= 0 || p.mesh.position.y < floorY + 0.05) sfxAcid(p.mesh.position);
    if (hit || p.life <= 0 || p.mesh.position.y < floorY + 0.05) {
      burst(p.mesh.position, 'acid', 8, 3);
      scene.remove(p.mesh);
      state.projectiles.splice(i, 1);
    }
  }
}

// ---------- Colisiones de los zombis contra el escenario y entre sí ----------
function collide(e, p, dt) {
  const r = e.radius;
  for (const { box } of state.obstacles) {
    if (p.x > box.min.x - r && p.x < box.max.x + r && p.z > box.min.z - r && p.z < box.max.z + r) {
      const left = p.x - (box.min.x - r), right = box.max.x + r - p.x;
      const front = p.z - (box.min.z - r), back = box.max.z + r - p.z;
      const m = Math.min(left, right, front, back);
      const cx = (box.min.x + box.max.x) / 2;
      const slide = Math.sign(p.x - cx || 1) * e.speed * dt * 1.4;   // se desliza hacia el borde para rodear
      if (m === left) p.x = box.min.x - r;
      else if (m === right) p.x = box.max.x + r;
      else if (m === front) { p.z = box.min.z - r; p.x += slide; }
      else { p.z = box.max.z + r; p.x += slide; }
    }
  }
  for (const o of state.enemies) {
    if (o === e || o.dead || !o.standing) continue;
    const op = o.group.position;
    const dx = p.x - op.x, dz = p.z - op.z, d = Math.hypot(dx, dz), min = r + o.radius;
    if (d > 0.001 && d < min) { const k = (min - d) * 0.5 / d; p.x += dx * k; p.z += dz * k; }
  }
  const bounds = getMapBounds(state.zoneIndex);
  p.x = THREE.MathUtils.clamp(p.x, bounds.minX + 0.6, bounds.maxX - 0.6);
  // Mapas GLB: paredes, maquinaria, columnas, tren (deslizan por ellas en vez de atravesarlas)
  if (hasCollision(state.zoneIndex)) pushOut(state.zoneIndex, p, r);
}

// Dirección de avance hacia el jugador. Con vía libre es la recta; si hay una pared o una máquina en medio
// (mapas GLB), se sigue el campo de flujo, que rodea los obstáculos. Devuelve steerOut {x, z, routed}.
function steer(e, p, nx, nz, dt) {
  steerOut.x = nx; steerOut.z = nz; steerOut.routed = false;
  if (!hasCollision(state.zoneIndex)) return steerOut;
  e.losT -= dt;
  if (e.losT <= 0) {                                  // la comprobación de vía libre se reparte en el tiempo
    e.losT = 0.12 + Math.random() * 0.08;
    e.los = lineClear(state.zoneIndex, p.x, p.z, camera.position.x, camera.position.z, 0.3);
  }
  if (!e.los && flowDirection(state.zoneIndex, p.x, p.z, steerOut)) steerOut.routed = true;
  else { steerOut.x = nx; steerOut.z = nz; }
  return steerOut;
}

// ---------- IA ----------
export function updateEnemies(dt) {
  state.time += dt;
  const restingBoss = state.enemies.find(e => e.reviveTimer > 0);
  if (restingBoss) {
    const e = restingBoss;
    e.dieT = Math.min(1, e.dieT + dt / 1.1);
    animateAny(e, dt);
    e.reviveTimer = Math.max(0, e.reviveTimer - dt);
    if (e.reviveTimer > 0) {
      showBossBar(`DESCANSO · FASE ${e.phase + 1}/3 EN ${Math.ceil(e.reviveTimer)} s`);
      return;
    }
    e.dead = false;
    e.dieT = 0;
    e.corpseT = 0;
    e.rise = 1;
    e.wake = 0;
    e.woke = false;
    e.standing = false;
    e.hitT = 0;
    e.moveBlend = 0;
    e.group.position.y = floorHeight(e.group.position.x, e.group.position.z);
    advanceBossPhase(e, e.phase + 1);
    return;
  }
  updateProjectiles(dt);
  updateBars(dt, state.enemies);
  if (hasCollision(state.zoneIndex) && state.enemies.length) updateFlow(state.zoneIndex, camera.position.x, camera.position.z, dt);
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    e.time += dt;
    const g = e.group, p = g.position;
    if (!e.dead && state.zoneIndex !== 0) p.y = floorHeight(p.x, p.z);

    // Cadáver: se queda un momento y se hunde
    if (e.dead) {
      e.dieT = Math.min(1, e.dieT + dt / 1.1);
      e.corpseT += dt;
      if (e.corpseT > (e.cfg.boss ? 8 : 4)) {
        p.y -= dt * 0.35;
        if (p.y < -0.9) { disposeEnemy(e); state.enemies.splice(i, 1); continue; }
      }
      animateAny(e, dt);
      continue;
    }

    e.hitT = Math.max(0, e.hitT - dt * 4);
    e.stun = Math.max(0, e.stun - dt);
    e.roar = Math.max(0, e.roar - dt * 0.7);

    // Tumbado → levantándose
    if (!e.standing) {
      if (e.wake > 0) e.wake -= dt;
      else {
        if (!e.woke) { e.woke = true; sfxVoice(e.type, p, e.cfg.boss ? 'roar' : 'rise'); }
        e.rise = Math.max(0, e.rise - dt / e.riseDur);
        if (e.rise <= 0) { e.standing = true; if (e.cfg.boss) { e.roar = 1; sfxBossRoar(p); } }
      }
      e.moveBlend = 0;
      if (e.cfg.boss && e.wake <= 0 && e.rise > 0.5) { /* levantándose despacio */ }
      animateAny(e, dt);
      continue;
    }

    const dx = camera.position.x - p.x, dz = camera.position.z - p.z;
    const dist = Math.hypot(dx, dz) || 0.001;
    const nx = dx / dist, nz = dz / dist;
    // Giro suave hacia el jugador (o hacia donde avanza, si está rodeando un obstáculo)
    const sd = steer(e, p, nx, nz, dt);
    const want = sd.routed && e.atkT < 0 ? Math.atan2(sd.x, sd.z) : Math.atan2(dx, dz);
    let da = want - g.rotation.y;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    g.rotation.y += da * Math.min(1, dt * (e.type === 'runner' ? 10 : 5));

    const cfg = e.cfg;
    let move = 0;
    e.cd -= dt;

    // Gruñidos de vez en cuando (solo si están a tiro de oído)
    e.voiceT -= dt;
    if (e.voiceT <= 0) {
      e.voiceT = rand(cfg.boss ? 5 : 4, cfg.boss ? 9 : 10);
      if (dist < AUDIO.hearRange) sfxVoice(e.type, p, 'idle');
    }

    // --- Jefe: enfurecerse a mitad de vida y cargar ---
    if (cfg.boss) {
      setBossBar(e.hp / e.maxHp);
      e.chargeCd -= dt;
      if (e.charge <= 0 && e.chargeCd <= 0 && dist > 7 && e.atkT < 0 && e.roar <= 0) { e.charge = 1.3; e.chargeCd = rand(7, 10); e.roar = 0.6; sfxBossRoar(p); }
    }

    if (e.atkT >= 0) {
      // Atacando: no se mueve
      e.atkT += dt / cfg.atkDur;
      if (!e.atkHit && e.atkT >= cfg.hitAt) {
        e.atkHit = true;
        if (cfg.ranged && dist > cfg.range + 0.5) spitAcid(e);
        else if (dist <= cfg.range + 0.8) { damagePlayer(e.damage); flashDamage(); sfxAttack(e.type, p); }
        else sfxAttack(e.type, p);
      }
      if (e.atkT >= 1) { e.atkT = -1; e.cd = e.cooldown * rand(0.85, 1.15); }
    } else if (e.stun > 0 || e.roar > 0.4) {
      // aturdido o rugiendo
    } else {
      const speedMul = e.charge > 0 ? 3 : (e.type === 'common' ? 0.8 + 0.4 * Math.max(0, Math.sin(e.time * 1.1 + e.seed)) : 1);
      const rangedHold = cfg.ranged && dist < cfg.keep && dist > cfg.range + 2.2;
      if (e.charge > 0) {
        e.charge -= dt;
        if (e.charge <= 0) e.stun = 1.4;           // se queda aturdido tras embestir
      }
      if (cfg.ranged && dist <= cfg.keep && dist > cfg.range + 0.3 && !sd.routed) {
        // Escupidor a distancia: se detiene y escupe (solo si ve al jugador)
        if (e.cd <= 0) { e.atkT = 0; e.atkHit = false; }
      } else if (dist > cfg.range * 0.85 || sd.routed) {
        move = e.speed * speedMul;
      } else if (e.cd <= 0) {
        e.atkT = 0; e.atkHit = false;
      }
      if (rangedHold && !sd.routed) move = 0;
      if (move > 0) {
        p.x += sd.x * move * dt;
        p.z += sd.z * move * dt;
        collide(e, p, dt);
        if (state.zoneIndex !== 0) p.y = floorHeight(p.x, p.z);
      }
      e.moveSpeed = move;
    }

    // Fase de la zancada según la velocidad real
    const target = move > 0 ? 1 : 0;
    e.moveBlend += (target - e.moveBlend) * Math.min(1, dt * 8);
    if (move > 0) e.gait += dt * move * e.rig.style.k;
    animateAny(e, dt);
  }
}
