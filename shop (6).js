// ===== BLOQUE: SISTEMAS · COMPRAS =====
// Lógica de la tienda sin interfaz. Cada compra devuelve { ok, msg } y descuenta los créditos solo si se realiza.
import { state } from '../core/state.js';
import { WEAPONS, UNLOCK_WAVE } from '../config/weapons.js';
import { SUPPLIES, AMMO_PRICE, WEAPON_UPGRADES, WEAPON_PRICE_MULT, PLAYER_UPGRADES } from '../config/shop.js';
import { weaponStats, maxHealth, maxArmor } from './upgrades.js';

const no = (msg) => ({ ok: false, msg });
const yes = (msg) => ({ ok: true, msg });
const round5 = (n) => Math.round(n / 5) * 5;
const canPay = (price) => state.money >= price;

// ---------- Precios ----------
// Munición: se cobra por bala; "bullets" = balas a comprar (limitadas por el espacio libre en la reserva)
export const ammoRoom = (i) => Math.max(0, weaponStats(i).maxReserve - state.ammo[i].reserve);
export const ammoCost = (i, bullets) => WEAPONS[i]?.melee ? 0 : Math.ceil((AMMO_PRICE[i] * bullets) / WEAPONS[i].mag);
export const packBullets = (i) => Math.min(WEAPONS[i].mag, ammoRoom(i));

export function weaponUpgradeCost(i, key) {
  const lvl = state.upgrades.weapons[i][key];
  return lvl >= WEAPON_UPGRADES[key].max ? null : round5(WEAPON_UPGRADES[key].costs[lvl] * WEAPON_PRICE_MULT[i]);
}
export function playerUpgradeCost(key) {
  const lvl = state.upgrades.player[key];
  return lvl >= PLAYER_UPGRADES[key].max ? null : PLAYER_UPGRADES[key].costs[lvl];
}

// ---------- Compras ----------
function pay(price) { state.money -= price; }

// Munición: un cargador (pack) o toda la reserva (all)
export function buyAmmo(i, all = false) {
  if (WEAPONS[i]?.melee) return no('EL CUCHILLO NO USA MUNICIÓN');
  if (!state.unlocked[i]) return no('ARMA NO DESBLOQUEADA');
  const bullets = all ? ammoRoom(i) : packBullets(i);
  if (bullets <= 0) return no('MUNICIÓN AL MÁXIMO');
  const price = ammoCost(i, bullets);
  if (!canPay(price)) return no('CRÉDITOS INSUFICIENTES');
  pay(price);
  state.ammo[i].reserve += bullets;
  return yes(`+${bullets} BALAS · ${WEAPONS[i].name}`);
}

function buyRestore(kind) {
  const s = SUPPLIES[kind];
  const cur = state[kind], max = kind === 'health' ? maxHealth() : maxArmor();
  if (cur >= max) return no(kind === 'health' ? 'VIDA COMPLETA' : 'ARMADURA COMPLETA');
  if (!canPay(s.price)) return no('CRÉDITOS INSUFICIENTES');
  pay(s.price);
  state[kind] = Math.min(max, cur + s.amount);
  return yes(`${s.name} USADO`);
}
export const buyHealth = () => buyRestore('health');
export const buyArmor = () => buyRestore('armor');

export function buyWeaponUpgrade(i, key) {
  if (WEAPONS[i]?.melee) return no('EL CUCHILLO NO TIENE MEJORAS DE TIENDA');
  if (!state.unlocked[i]) return no('ARMA NO DESBLOQUEADA');
  const price = weaponUpgradeCost(i, key);
  if (price === null) return no('NIVEL MÁXIMO');
  if (!canPay(price)) return no('CRÉDITOS INSUFICIENTES');
  pay(price);
  state.upgrades.weapons[i][key]++;
  return yes(`${WEAPONS[i].name}: ${WEAPON_UPGRADES[key].name} NIVEL ${state.upgrades.weapons[i][key]}`);
}

export function buyPlayerUpgrade(key) {
  const price = playerUpgradeCost(key);
  if (price === null) return no('NIVEL MÁXIMO');
  if (!canPay(price)) return no('CRÉDITOS INSUFICIENTES');
  pay(price);
  state.upgrades.player[key]++;
  // Subir el máximo de vida / armadura también da esa cantidad de inmediato
  if (key === 'health') state.health += PLAYER_UPGRADES.health.per;
  if (key === 'armor') state.armor += PLAYER_UPGRADES.armor.per;
  return yes(`${PLAYER_UPGRADES[key].name} NIVEL ${state.upgrades.player[key]}`);
}

export const unlockCost = i => [0,100,220,600,0][i];
export const availableWave = i => UNLOCK_WAVE[i];
export function buyUnlock(i) {
 if (!WEAPONS[i] || state.unlocked[i]) return no('YA DISPONIBLE');
 if (state.wave < availableWave(i)) return no('AÚN BLOQUEADO');
 const price=unlockCost(i); if (!canPay(price)) return no('CRÉDITOS INSUFICIENTES');
 pay(price); state.unlocked[i]=true; return yes('AÑADIDO AL INVENTARIO');
}
