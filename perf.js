// ===== BLOQUE: UI · PANEL DE RENDIMIENTO (tecla F3) — RNF-02 =====
// Muestra en milisegundos el tiempo de cada cuadro y la reacción del juego: desde que haces clic hasta que se dibuja el
// siguiente cuadro, y el tiempo que tarda cada infectado en golpear tras entrar en contacto.
import { $ } from '../core/dom.js';
import { state } from '../core/state.js';
import { ENEMY_TYPES } from '../config/enemies.js';

let on = false, acc = 0, frames = 0, worst = 0, sum = 0, pendingInput = null, reaction = null;

export function togglePerf(renderer) {
  on = !on;
  $('perf').style.display = on ? 'block' : 'none';
  if (renderer) renderer.info.autoReset = !on;      // con el panel abierto se cuentan las llamadas de los dos dibujos (mundo + arma)
  acc = frames = worst = sum = 0;
}

// Se llama al recibir un clic (marca de tiempo del evento del navegador)
export function markInput(ts) { pendingInput = ts; }

// Se llama al final de cada cuadro, ya dibujado
export function perfFrame(dt, renderer) {
  if (pendingInput !== null) { reaction = performance.now() - pendingInput; pendingInput = null; }
  if (!on) return;
  frames++; sum += dt; worst = Math.max(worst, dt); acc += dt;
  if (acc < 0.5) return;
  const r = renderer.info.render;
  const hit = Object.values(ENEMY_TYPES).map((t) => `${t.name.toLowerCase()} ${Math.round(t.atkDur * t.hitAt * 1000)}`).join(' · ');
  $('perf').textContent =
    `FPS ${Math.round(frames / sum)}  ·  cuadro ${((sum / frames) * 1000).toFixed(1)} ms (peor ${(worst * 1000).toFixed(1)} ms)\n` +
    `Dibujo: ${Math.round(r.calls / frames)} llamadas · ${Math.round(r.triangles / frames / 1000)}k triángulos por cuadro\n` +
    `Infectados vivos: ${state.enemies.filter((e) => !e.dead).length}\n` +
    `Reacción (clic → cuadro dibujado): ${reaction === null ? '—' : reaction.toFixed(1) + ' ms'}\n` +
    `Golpe del infectado tras el contacto (ms): ${hit}`;
  renderer.info.reset();
  acc = frames = worst = sum = 0;
}
