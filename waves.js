// ===== BLOQUE: CONFIGURACIÓN · OLEADAS =====

export const TOTAL_WAVES = 8;
export const WAVE_COUNTS = [5, 8, 12, 13, 25, 22, 20, 1];

// El mapa no cambia durante la partida: todas las oleadas se juegan en el mapa seleccionado.
export function zoneIndexForWave(wave, selectedMap = 0) { return selectedMap; }

// Tipo de enemigo según la oleada y su posición en ella
//  · oleada 2+: corredores · oleada 3+: escupidores · oleada 4+: mutantes · oleada 8: infectado alfa
export function enemyTypeFor(wave, i) {
  if (wave === TOTAL_WAVES && i === 0) return 'boss';
  if (wave >= 4 && i % 7 === 0) return 'heavy';
  if (wave >= 3 && i % 6 === 5) return 'spitter';
  if (wave >= 2 && i % 4 === 3) return 'runner';
  return 'common';
}

// Distancias para elegir puntos de aparición alrededor del jugador.
export const SPAWN = { xRange: 11, minDist: 16, maxDist: 34, zFar: -100 };
// El jefe aparece a `dist` metros del jugador (entre la niebla)
export const BOSS_SPAWN = { x: 0, dist: 40 };

// Los mapas son partidas independientes; no existe transición automática entre escenarios.
export const isLastWaveOfZone = () => false;

// Recompensa al terminar una oleada
// interval = segundos de descanso antes de cada oleada (E la adelanta; la tienda pausa la cuenta atrás)
export const BETWEEN_WAVES = { health: 12, armor: 8, ammoFraction: 0.5, interval: 30 };
// Bonificación en créditos al completar cada oleada: base + porOleada × número de oleada
export const WAVE_BONUS = { base: 40, perWave: 10 };   // ammoFraction: reserva gratis (fracción de la inicial); el resto se compra
