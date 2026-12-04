// ===== BLOQUE: SISTEMAS · OLEADAS =====
import { camera } from '../core/engine.js';
import { state } from '../core/state.js';
import { WEAPONS } from '../config/weapons.js';
import { ZONES } from '../config/zones.js';
import { SPAWN_POINTS } from '../config/spawnPoints.js';
import { maxHealth, maxArmor } from './upgrades.js';
import { TOTAL_WAVES, WAVE_COUNTS, SPAWN, BOSS_SPAWN, BETWEEN_WAVES, WAVE_BONUS, zoneIndexForWave, enemyTypeFor } from '../config/waves.js';
import { buildZone } from '../world/buildZone.js';
import { getMapBounds } from '../world/zones/selectableMaps.js';
import { hasCollision, isFree } from '../world/collisionGrid.js';
import { spawnEnemy, clearEnemies, aliveEnemies } from './enemies.js';
import { endGame } from './game.js';
import { sfxWaveStart, sfxWaveClear } from './audio.js';
import { showMessage, updateHud, setObjective, setHint } from '../ui/hud.js';

// Los infectados aparecen delante del jugador (donde esté en ese momento), entre minDist y maxDist metros.
// Si ya queda poco camino por delante, aparecen detrás de él para no salir dentro de la casa del final.
function spawnZ(minDist, maxDist) {
  const d = minDist + Math.random() * (maxDist - minDist);
  const bounds = getMapBounds(state.zoneIndex);
  const z = camera.position.z - d;
  return z >= bounds.minZ + 1 ? z : Math.min(camera.position.z + d, bounds.maxZ - 1);
}

// Punto de aparición: uno de los puntos concretos de la zona (config/spawnPoints.js) que quede a distancia útil del jugador
// y no esté dentro de un obstáculo; con un pequeño desvío para que no salgan todos en el mismo píxel.
// Si no hay ninguno disponible (jugador junto al final del camino...) se usa un punto aleatorio delante de él.
const blocked = (x, z) => state.obstacles.some(({ box }) => x > box.min.x - 0.7 && x < box.max.x + 0.7 && z > box.min.z - 0.7 && z < box.max.z + 0.7)
  || (hasCollision(state.zoneIndex) && !isFree(state.zoneIndex, x, z, 0.45));   // mapas GLB: tampoco dentro de paredes o maquinaria
export function pickSpawn() {
  const cx = camera.position.x, cz = camera.position.z;
  const ok = (SPAWN_POINTS[state.zoneIndex] ?? []).filter((p) => {
    const d = Math.hypot(p.x - cx, p.z - cz);
    return d >= SPAWN.minDist && d <= SPAWN.maxDist + 10 && !blocked(p.x, p.z);
  });
  if (!ok.length) {
    const bounds = getMapBounds(state.zoneIndex);
    const x = bounds.minX + 1 + Math.random() * Math.max(1, bounds.maxX - bounds.minX - 2);
    return { x, z: spawnZ(SPAWN.minDist, SPAWN.maxDist), point: null };
  }
  const p = ok[Math.floor(Math.random() * ok.length)];
  return { x: p.x + (Math.random() - 0.5) * 1.6, z: p.z + (Math.random() - 0.5) * 1.6, point: p };
}

export function spawnWave() {
  clearEnemies();
  state.waveActive = true;
  state.kills = 0;
  const count = WAVE_COUNTS[state.wave - 1];
  for (let i = 0; i < count; i++) {
    const type = enemyTypeFor(state.wave, i);
    if (type === 'boss') { spawnEnemy(BOSS_SPAWN.x, spawnZ(BOSS_SPAWN.dist, BOSS_SPAWN.dist + 4), 'boss'); continue; }
    const s = pickSpawn();
    spawnEnemy(s.x, s.z, type);
  }
  if (state.wave === TOTAL_WAVES) {
    setObjective('Derrota al infectado final');
    showMessage('FASE 1/3 · NORMAL · 12 INFECTADOS');
  } else {
    setObjective(`Elimina a los infectados: ${count}`);
    showMessage(`OLEADA ${state.wave} — ${ZONES[state.zoneIndex].name}`);
  }
  setHint('');
  sfxWaveStart(state.wave === TOTAL_WAVES);
}

// Se llama tras cada baja
export function checkWaveEnd() {
  if (!state.waveActive) return;
  const alive = aliveEnemies().length;
  if (alive > 0) {
    setObjective(`Elimina a los infectados: ${alive}`);
    return;
  }
  state.waveActive = false;
  sfxWaveClear();
  if (state.wave === TOTAL_WAVES) {
    showMessage(`OLEADA ${state.wave} COMPLETADA`);
    setTimeout(() => endGame(true), 2500);
    return;
  }
  // Bonificación por completar la oleada (además de los créditos de cada baja)
  const bonus = WAVE_BONUS.base + WAVE_BONUS.perWave * state.wave;
  state.money += bonus;
  showMessage(`OLEADA ${state.wave} COMPLETADA · +${bonus} CRÉDITOS DE BONIFICACIÓN`);
  state.waveTimer = BETWEEN_WAVES.interval;
  setObjective('Mapa despejado por ahora. Prepárate para la siguiente oleada.');
  // Pequeño descanso entre oleadas
  state.health = Math.min(maxHealth(), state.health + BETWEEN_WAVES.health);
  state.armor = Math.min(maxArmor(), state.armor + BETWEEN_WAVES.armor);
  // Un poco de munición gratis para no quedar atascado; el resto se compra en la tienda (B)
  WEAPONS.forEach((w, i) => { if (state.unlocked[i]) state.ammo[i].reserve = Math.max(state.ammo[i].reserve, Math.round(w.reserve * BETWEEN_WAVES.ammoFraction)); });
  updateHud();
}

// Cuenta atrás entre oleadas (se llama cada fotograma; la tienda pausa el juego y por tanto la cuenta)
export function updateWaveTimer(dt) {
  if (state.waveTimer <= 0 || state.waveActive || state.gameOver || state.transition) return;
  state.waveTimer -= dt;
  if (state.waveTimer <= 0) { state.waveTimer = 0; startNextWave(); return; }
  setHint(`Siguiente oleada en ${Math.ceil(state.waveTimer)} s  ·  E: empezar ya  ·  Busca al mercader`);
}

// Empieza la siguiente oleada (por la cuenta atrás o con la tecla E)
function startNextWave() {
  state.waveTimer = 0;
  if (!state.waveReady) state.wave++;
  state.waveReady = false;
  const zone = zoneIndexForWave(state.wave, state.selectedMap);
  if (zone !== state.zoneIndex) buildZone(zone);
  spawnWave();
  updateHud();
}

// Tecla E: adelanta la siguiente oleada
export function nextWave() {
  if (!state.started || state.waveActive || state.gameOver || state.transition) return;
  if (state.waveTimer <= 0 && !state.waveReady) return;       // no hay nada que adelantar
  startNextWave();
}
