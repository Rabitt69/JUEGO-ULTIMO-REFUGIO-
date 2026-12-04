// ===== BLOQUE: SISTEMAS · ESTADÍSTICAS CON MEJORAS =====
// Única fuente de verdad de las estadísticas reales de cada arma y del jugador: combate, HUD y movimiento
// leen de aquí en vez de leer config/weapons.js o config/player.js directamente.
import { state } from '../core/state.js';
import { WEAPONS, RELOAD_MS } from '../config/weapons.js';
import { PLAYER } from '../config/player.js';
import { WEAPON_UPGRADES, PLAYER_UPGRADES, AMMO_CAP_MULT } from '../config/shop.js';

// Estadísticas del arma i con unos niveles dados (la tienda las usa para mostrar "ahora → siguiente nivel")
export function weaponStatsAt(i, u) {
  const w = WEAPONS[i], U = WEAPON_UPGRADES;
  return {
    damage: w.damage * (1 + U.damage.per * u.damage),
    mag: Math.round(w.mag * (1 + U.mag.per * u.mag)),
    rate: w.rate * (1 - U.rate.per * u.rate),
    reloadMs: RELOAD_MS * (1 - U.reload.per * u.reload),
    maxReserve: Math.round(w.reserve * AMMO_CAP_MULT * (1 + U.reserve.per * u.reserve)),
  };
}

export const weaponStats = (i) => weaponStatsAt(i, state.upgrades.weapons[i]);

export const maxHealth = () => PLAYER.maxHealth + PLAYER_UPGRADES.health.per * state.upgrades.player.health;
export const maxArmor = () => PLAYER.maxArmor + PLAYER_UPGRADES.armor.per * state.upgrades.player.armor;
export const speedMult = () => 1 + PLAYER_UPGRADES.speed.per * state.upgrades.player.speed;
export const bountyMult = () => 1 + PLAYER_UPGRADES.bounty.per * state.upgrades.player.bounty;
