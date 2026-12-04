// ===== BLOQUE: SISTEMAS · FLUJO DE PARTIDA =====
import { controls } from '../core/engine.js';
import { state } from '../core/state.js';
import { hideHud } from '../ui/hud.js';
import { showEndScreen } from '../ui/screens.js';
import { sfxGameOver } from './audio.js';

export function endGame(win) {
  if (state.gameOver) return;
  state.gameOver = true;       // antes de unlock(): el menú de pausa no debe aparecer
  controls.unlock();
  hideHud();
  sfxGameOver(win);
  showEndScreen(win);
}
