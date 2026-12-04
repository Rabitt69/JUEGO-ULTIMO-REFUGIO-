// ===== SISTEMA · COLECCIONABLES =====
// Desactivado a pedido: ya no se generan ni se recogen coleccionables.
import { state } from '../core/state.js';
import { showMessage, updateCollectibleHud } from '../ui/hud.js';

export const COLLECTIBLE_DEFS = [];

export async function preloadCollectibleModels(onProgress) {
  onProgress?.();
  return { failed: [] };
}

export function clearCollectibles() {
  state.collectibles = [];
  updateCollectibleHud({ zombie: 0, mutant: 0, strider: 0 });
}

export function spawnCollectibles(_zoneIndex) {
  clearCollectibles();
}

export function collectNearest() {
  showMessage('NO HAY COLECCIONABLES EN ESTA VERSIÓN.');
}

export function updateCollectibles(_dt) {}
