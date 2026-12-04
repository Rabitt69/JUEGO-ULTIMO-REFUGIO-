// ===== BLOQUE: CONFIGURACIÓN · TIENDA Y MEJORAS =====
// Se abre con la tecla B entre oleadas. Los créditos se ganan eliminando infectados (reward en config/enemies.js).
// Hasta la oleada 7 se reúnen unos 2.200 créditos: no alcanza para todo, hay que elegir.

// --- Suministros ---
export const SUPPLIES = {
  health: { name: 'BOTIQUÍN', desc: 'Recupera vida', amount: 40, price: 40 },
  armor:  { name: 'CHALECO',  desc: 'Recupera armadura', amount: 25, price: 45 },
};

// Precio de un cargador completo (base) de cada arma, en el orden de WEAPONS. Se cobra por bala: price * balas / mag.
export const AMMO_PRICE = [20, 28, 38, 48, 0];
// La reserva máxima de cada arma es esta cantidad de veces su reserva inicial
export const AMMO_CAP_MULT = 2;

// --- Mejoras de arma (cada una con 3 niveles). costs = precio de cada nivel antes del factor de la arma ---
export const WEAPON_UPGRADES = {
  damage:  { name: 'DAÑO',     desc: '+12 % de daño por nivel',           per: 0.12, max: 3, costs: [80, 140, 220] },
  mag:     { name: 'CARGADOR', desc: '+20 % de capacidad por nivel',      per: 0.20, max: 3, costs: [50, 90, 150], ranged: true },
  rate:    { name: 'CADENCIA', desc: '-8 % de tiempo entre disparos',     per: 0.08, max: 3, costs: [70, 120, 190] },
  reload:  { name: 'RECARGA',  desc: '-15 % de tiempo de recarga',        per: 0.15, max: 3, costs: [50, 90, 150], ranged: true },
  reserve: { name: 'RESERVA',  desc: '+25 % de munición máxima por nivel', per: 0.25, max: 3, costs: [40, 70, 120], ranged: true },
};
// Las armas mejores cuestan más de mejorar (orden de WEAPONS)
export const WEAPON_PRICE_MULT = [1, 1.15, 1.3, 1.5, 0];

// --- Mejoras del personaje ---
export const PLAYER_UPGRADES = {
  health: { name: 'VIDA MÁXIMA',     desc: '+20 de vida máxima por nivel',       per: 20,   max: 3, costs: [80, 140, 220] },
  armor:  { name: 'ARMADURA MÁXIMA', desc: '+15 de armadura máxima por nivel',   per: 15,   max: 3, costs: [70, 120, 190] },
  speed:  { name: 'AGILIDAD',        desc: '+6 % de velocidad al andar y correr', per: 0.06, max: 3, costs: [60, 110, 180] },
  bounty: { name: 'BOTÍN',           desc: '+15 % de créditos por cada baja',    per: 0.15, max: 3, costs: [120, 200, 300] },
};
