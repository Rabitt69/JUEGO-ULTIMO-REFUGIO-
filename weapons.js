// ===== CONFIGURACIÓN · ARMAS FPS =====
// Orden fijo: 1 Pistola · 2 AK-47 · 3 SAPS-12 · 4 .50 CAL · 5 Cuchillo.
export const RELOAD_MS = 1100;

export const WEAPONS = [
  { name: 'PISTOLA',  mag: 12, damage: 34,  rate: 330,  reserve: 48 },
  { name: 'AK-47',    mag: 30, damage: 23,  rate: 115,  reserve: 150 },
  // Escopeta: mucho daño a corta distancia. range = metros hasta los que impacta el disparo directo; splash = daño en área
  // sobre los enemigos cercanos al frente (alcance y fracción del daño). Un infectado normal cae de un tiro.
  { name: 'SAPS-12',  mag: 8,  damage: 78,  rate: 620,  reserve: 48, range: 12, splash: { range: 6, factor: 0.17 } },
  { name: '.50 CAL',  mag: 5,  damage: 100, rate: 1000, reserve: 25 },
  { name: 'CUCHILLO', mag: 0, damage: 72, rate: 1050, reserve: 0, melee: true },
];

export const INITIAL_UNLOCKED = [true, false, false, false, true];
export const UNLOCK_WAVE = [1, 2, 3, 4, 1];
