// ===== BLOQUE: SISTEMAS · JUGADOR (movimiento, colisiones, daño) =====
import * as THREE from 'three';
import { camera, controls } from '../core/engine.js';
import { state } from '../core/state.js';
import { PLAYER } from '../config/player.js';
import { keys } from '../core/keys.js';
import { updateHud } from '../ui/hud.js';
import { endGame } from './game.js';
import { sfxHurt, sfxJump, sfxLand } from './audio.js';
import { motion } from '../core/motion.js';
import { speedMult } from './upgrades.js';
import { DIFFICULTIES } from '../config/difficulty.js';
import { getMapGroundHeight, getMapBounds } from '../world/zones/selectableMaps.js';
import { hasCollision, pushOut } from '../world/collisionGrid.js';

// ---------- Colisiones ----------
// Los obstáculos más bajos que `stepHeight` por encima de los pies se pisan (bordillos); los más altos bloquean,
// salvo que se salten y se llegue por encima: entonces se puede aterrizar sobre ellos (cajas, sacos de arena...).
const climbable = (box, feetY) => box.max.y <= feetY + PLAYER.stepHeight;

// Colisión círculo (jugador) contra cajas (obstáculos): se empuja por el eje de menor penetración.
function resolveCollisions() {
  const r = PLAYER.radius;
  const p = camera.position;
  for (const { box } of state.obstacles) {
    if (climbable(box, motion.feetY)) continue;
    if (p.x > box.min.x - r && p.x < box.max.x + r && p.z > box.min.z - r && p.z < box.max.z + r) {
      const left = p.x - (box.min.x - r);
      const right = box.max.x + r - p.x;
      const front = p.z - (box.min.z - r);
      const back = box.max.z + r - p.z;
      const m = Math.min(left, right, front, back);
      if (m === left) p.x = box.min.x - r;
      else if (m === right) p.x = box.max.x + r;
      else if (m === front) p.z = box.min.z - r;
      else p.z = box.max.z + r;
    }
  }
  // Mapas GLB (fábrica y metro): paredes, maquinaria, columnas y tren, según la cuadrícula de colisión del escenario.
  if (hasCollision(state.zoneIndex)) pushOut(state.zoneIndex, p, r);
}

// Altura del apoyo bajo los pies: 0 (suelo) o la tapa de la caja sobre la que se está
function supportHeight(x, z, feetY) {
  const m = PLAYER.radius * 0.5;
  let g = getMapGroundHeight(state.zoneIndex, x, z);
  for (const { box } of state.obstacles) {
    if (x > box.min.x - m && x < box.max.x + m && z > box.min.z - m && z < box.max.z + m && climbable(box, feetY)) g = Math.max(g, box.max.y);
  }
  return g;
}

// ---------- Movimiento ----------
// Estado que leen el audio (pasos) y otros sistemas
export { motion };

export function movePlayer(dt) {
  const m = motion;
  const p = camera.position;
  // (una tecla nunca pulsada vale undefined: se convierte a 0/1 explícitamente para no producir NaN)
  const down = (a, b) => (keys[a] || keys[b] ? 1 : 0);
  const fIn = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown');
  const sIn = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft');
  const len = Math.hypot(fIn, sIn) || 1;                          // las diagonales no son más rápidas

  // Agacharse (C): baja los ojos, se camina más despacio y no se puede correr
  m.crouch += ((keys.KeyC ? 1 : 0) - m.crouch) * Math.min(1, dt * 10);
  m.crouching = m.crouch > 0.5;
  m.sprinting = !!(keys.ShiftLeft || keys.ShiftRight) && fIn > 0 && !m.crouching;

  // Velocidad con inercia: arranca y frena con suavidad; en el aire casi no se puede corregir
  let speed = m.sprinting ? PLAYER.runSpeed : PLAYER.walkSpeed;
  if (m.crouching) speed = PLAYER.walkSpeed * PLAYER.crouchSpeed;
  speed *= speedMult();
  const k = Math.min(1, dt * (m.grounded ? 12 : 2.5));
  m.vf += ((fIn / len) * speed - m.vf) * k;
  m.vr += ((sIn / len) * speed - m.vr) * k;
  const x0 = p.x, z0 = p.z;
  if (Math.abs(m.vf) > 0.01) controls.moveForward(m.vf * dt);
  if (Math.abs(m.vr) > 0.01) controls.moveRight(m.vr * dt);
  // El desplazamiento de un fotograma se reparte en pasos cortos, cada uno con su colisión: así, ni a 9 m/s ni con
  // pocos FPS se puede atravesar una pared fina de los mapas GLB.
  if (hasCollision(state.zoneIndex)) {
    const mx = p.x - x0, mz = p.z - z0;
    const steps = Math.min(8, Math.ceil(Math.hypot(mx, mz) / 0.12));
    if (steps > 1) {
      p.x = x0; p.z = z0;                                         // se recorre desde el punto de partida, resolviendo cada paso
      for (let i = 0; i < steps; i++) {
        p.x += mx / steps;
        p.z += mz / steps;
        pushOut(state.zoneIndex, p, PLAYER.radius);
      }
    }
  }

  // Salto (Espacio) y gravedad
  if (keys.Space && m.grounded && !m.crouching) {
    m.vy = PLAYER.jumpSpeed;
    m.grounded = false;
    sfxJump();
  }
  const support = supportHeight(p.x, p.z, m.feetY);
  if (!m.grounded) {
    m.vy -= PLAYER.gravity * dt;
    m.feetY += m.vy * dt;
    if (m.feetY <= support && m.vy <= 0) {                        // aterriza (en el suelo o sobre una caja)
      const impact = -m.vy;
      m.feetY = support; m.vy = 0; m.grounded = true;
      if (impact > 3) { m.landDip = Math.min(0.18, impact * 0.02); sfxLand(impact); }
    }
  } else if (support < m.feetY - 0.01) {
    m.grounded = false;                                           // se acabó la caja: cae
    m.vy = 0;
  } else {
    m.feetY = support;                                            // sigue el suelo / sube bordillos
  }

  // Cámara: ojos a su altura (de pie o agachado) + rebote al andar + hundimiento al aterrizar
  const hSpeed = Math.hypot(m.vf, m.vr);
  if (m.grounded && hSpeed > 0.5) m.bobT += dt * hSpeed * 1.7;
  const bob = m.grounded ? Math.sin(m.bobT * 2) * 0.022 * Math.min(1, hSpeed / 5) * (1 - 0.6 * m.crouch) : 0;
  m.landDip *= Math.exp(-dt * 9);
  const eye = PLAYER.eyeHeight + (PLAYER.crouchEye - PLAYER.eyeHeight) * m.crouch;
  p.y = m.feetY + eye + bob - m.landDip;

  // Al correr se abre el campo de visión (sensación de velocidad)
  const fovTarget = m.sprinting && hSpeed > PLAYER.walkSpeed ? PLAYER.sprintFov : PLAYER.fov;
  m.fov += (fovTarget - m.fov) * Math.min(1, dt * 6);
  if (Math.abs(camera.fov - m.fov) > 0.05) { camera.fov = m.fov; camera.updateProjectionMatrix(); }

  const b = getMapBounds(state.zoneIndex);
  p.x = THREE.MathUtils.clamp(p.x, b.minX, b.maxX);
  p.z = THREE.MathUtils.clamp(p.z, b.minZ, b.maxZ);
  resolveCollisions();
}

export function damagePlayer(amount) {
  if (state.gameOver) return;
  amount *= DIFFICULTIES[state.difficulty].zombieDamage;   // única diferencia entre dificultades
  const absorbed = Math.min(state.armor, amount * PLAYER.armorAbsorb);
  state.armor -= absorbed;
  state.health -= amount - absorbed;
  sfxHurt(state.health);
  if (state.health <= 0) {
    state.health = 0;
    updateHud();
    endGame(false);
    return;
  }
  updateHud();
}
