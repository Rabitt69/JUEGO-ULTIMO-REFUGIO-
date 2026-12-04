// ===== BLOQUE: SISTEMAS · LUCES CON PARPADEO (faroles rotos, fogatas) =====
import { state } from '../core/state.js';

export function updateLamps(t) {
  for (const l of state.lamps) {
    const s = l.seed;
    if (l.flicker) {
      l.light.intensity = l.base * (0.78 + 0.22 * Math.sin(t * 17 + s) * Math.sin(t * 7.3 + s * 2) + (Math.random() - 0.5) * 0.18);
    } else if (l.broken) {
      const on = Math.sin(t * 3.1 + s * 5) + Math.sin(t * 11 + s) > 0.9;
      l.light.intensity = on ? l.base * (0.6 + Math.random() * 0.4) : l.base * 0.05;
    }
  }
}
