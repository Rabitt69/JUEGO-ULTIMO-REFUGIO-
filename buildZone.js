// ===== MUNDO · CONSTRUCCIÓN DEL MAPA SELECCIONADO =====
import { camera, setSky, setSkyVisible, sun, hemi, scene } from '../core/engine.js';
import { MAP_DEFS } from '../config/maps.js';
import { state } from '../core/state.js';
import { ZONES } from '../config/zones.js';
import { PLAYER } from '../config/player.js';
import { clearWorld } from './world.js';
import { resetMotion, motion } from '../core/motion.js';
import { buildTerrain } from './terrain.js';
import { buildForest } from './zones/forest.js';
import { buildSelectableMap, getMapGroundHeight, getMapSpawn } from './zones/selectableMaps.js';
import { warmCollision } from './collisionGrid.js';
import { spawnCollectibles } from '../systems/collectibles.js';
import { clearStriderEasterEgg, spawnStriderEasterEgg } from '../systems/striderEasterEgg.js';

import { spawnMerchant } from "../systems/merchant.js";

export function buildZone(index) {
  const safeIndex = Math.max(0, Math.min(ZONES.length - 1, Number(index) || 0));
  clearStriderEasterEgg();
  clearWorld();
  state.zoneIndex = safeIndex;
  state.selectedMap = safeIndex;
  const zone = ZONES[safeIndex];

  if (safeIndex === 0) {
    buildTerrain(zone);
    buildForest();
  } else {
    const built = buildSelectableMap(safeIndex);
    if (!built) {
      console.warn(`[ÚLTIMO REFUGIO] El mapa ${zone.name} todavía no está cargado.`);
      return false;
    }
  }

  warmCollision(safeIndex);

  const backdrop = MAP_DEFS[safeIndex]?.backdrop;
  setSkyVisible(backdrop === undefined);
  setSky(backdrop ?? zone.sky);
  scene.fog.density = zone.fogDensity;
  sun.intensity = zone.sun;
  hemi.intensity = zone.hemi;

  const spawn = safeIndex === 0 ? PLAYER.start : getMapSpawn(safeIndex);
  camera.position.set(spawn.x, PLAYER.eyeHeight, spawn.z);
  camera.rotation.set(0, 0, 0);
  resetMotion();
  motion.feetY = getMapGroundHeight(safeIndex, spawn.x, spawn.z);
  camera.position.y = motion.feetY + PLAYER.eyeHeight;

  spawnMerchant(safeIndex, spawn);
  spawnCollectibles(safeIndex);
  if (safeIndex === 0) spawnStriderEasterEgg(safeIndex);
  return true;
}
