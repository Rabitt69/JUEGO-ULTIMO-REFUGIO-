// ===== BLOQUE: ENTRADA · TECLADO Y RATÓN =====
import { controls } from '../core/engine.js';
import { state } from '../core/state.js';
import { reload, shoot, switchWeapon } from '../systems/combat.js';
import { nextWave } from '../systems/waves.js';
import { keys, clearKeys } from '../core/keys.js';
import { toggleMute } from '../systems/audio.js';
import { showMessage } from '../ui/hud.js';
import { showMenu } from '../ui/screens.js';
import { openShop, closeShop } from '../ui/shop.js';
import { togglePerf, markInput } from '../ui/perf.js';
import { renderer } from '../core/engine.js';
import { collectNearest } from '../systems/collectibles.js';

export function initInput() {
  addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'F3') { e.preventDefault(); togglePerf(renderer); return; }      // panel de rendimiento
    // Con la tienda abierta el ratón está libre: B la cierra y Esc sale al menú de pausa
    if (state.shopOpen) {
      if (e.code === 'KeyB' && !e.repeat) closeShop();
      else if (e.code === 'Escape') { closeShop({ relock: false }); showMenu({ paused: true }); }
      return;
    }
    if (!controls.isLocked) return;
    if (e.code === 'KeyR') reload();
    if (e.code === 'KeyE') nextWave();
    if (e.code === 'KeyF') collectNearest();
    if (e.code === 'KeyB' && state.started && !state.gameOver) {
      if (!e.repeat) openShop();
    }
    if (e.code === 'KeyM') showMessage(toggleMute() ? 'SONIDO: SILENCIADO' : 'SONIDO: ACTIVADO');
    if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3' || e.code === 'Digit4' || e.code === 'Digit5') switchWeapon(Number(e.code.slice(5)) - 1);
  });
  addEventListener('keyup', (e) => { keys[e.code] = false; });
  addEventListener('blur', clearKeys);
  addEventListener('mousedown', (e) => {
    if (e.button === 0 && controls.isLocked && state.started && !state.gameOver && !state.transition) { markInput(e.timeStamp); shoot(); }
  });
}
