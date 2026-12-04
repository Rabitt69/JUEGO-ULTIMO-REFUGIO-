// ===== ÚLTIMO REFUGIO · PUNTO DE ENTRADA =====
// Este archivo solo une los bloques; la lógica vive en config/, core/, models/, world/, systems/, ui/ e input/.
import { scene, camera, renderer, controls, clock, updateEnvironment } from './core/engine.js';
import { $ } from './core/dom.js';
import { state } from './core/state.js';
import { buildZone } from './world/buildZone.js';
import { preloadSelectableMaps, isSelectableMapReady } from './world/zones/selectableMaps.js';
import { movePlayer } from './systems/player.js';
import { updateEnemies } from './systems/enemies.js';
import { updateEffects } from './systems/effects.js';
import { updateLamps } from './systems/lights.js';
import { spawnWave, updateWaveTimer } from './systems/waves.js';
import { motion } from './core/motion.js';
import { initInput } from './input/input.js';
import { clearKeys } from './core/keys.js';
import { updateHud, tickMessage, showHud, setHint } from './ui/hud.js';
import { showMenu, hideMenu, setMenuHint, renderMapSelector, setMapAvailability } from './ui/screens.js';
import { preloadZombieModels } from './models/characters/zombieGLB.js';
import { preloadWeaponModels } from './models/weapons/weaponLoader.js';
import { perfFrame } from './ui/perf.js';
import { openCredits, closeCredits } from './ui/credits.js';
import { initWeaponView, updateWeaponView, renderFrame } from './systems/weaponView.js';
import { initAudio, resumeAudio, pauseAudio, updateAudio } from './systems/audio.js';
import { keys } from './core/keys.js';
import { ZOMBIE_MODELS } from './config/models.js';
import { DIFFICULTIES } from './config/difficulty.js';
import { WEAPON_MODELS } from './config/weaponModels.js';
import { COLLECTIBLE_DEFS, preloadCollectibleModels, updateCollectibles } from './systems/collectibles.js';
import { ZOMBIE_SKIN_MODELS } from './config/zombieSkins.js';
import { renderZombieSkinSelector } from './systems/zombieSkins.js';
import { preloadStriderEasterEgg, updateStriderEasterEgg } from './systems/striderEasterEgg.js';

import { nearMerchant, updateMerchant } from "./systems/merchant.js";
// --- Bucle principal ---
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (state.started && !state.gameOver && controls.isLocked) {
    if (!state.transition) movePlayer(dt);
    if (state.waveActive || state.enemies.length) updateEnemies(dt);
    tickMessage(dt);
    const moving = !!(keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight);
    updateWeaponView(dt);
    updateCollectibles(dt);
    updateMerchant(dt);
    updateStriderEasterEgg(dt);
    updateAudio(dt, { moving: moving && motion.grounded, running: motion.sprinting, health: state.health });
    updateWaveTimer(dt);
    const hint = nearMerchant() ? "B: comerciar con el mercader" : "";
    if (state.waveActive) setHint(hint);
    else if (hint) setHint(`Siguiente oleada en ${Math.ceil(state.waveTimer)} s · E: iniciar · ${hint}`);
  }
  updateEffects(dt);
  updateLamps(clock.elapsedTime);
  updateEnvironment();
  renderFrame();                 // mundo + arma en primera persona
  perfFrame(dt, renderer);
}

// --- Inicio / pausa ---
function startCampaign() {
  initAudio();                   // el navegador solo permite audio tras un clic
  if (!state.started) {
    state.started = true;
    showHud();
    buildZone(state.selectedMap);
    spawnWave();
  }
  setMenuHint('');
  controls.lock();
}

controls.addEventListener('lock', () => { hideMenu(); showHud(); resumeAudio(); });
controls.addEventListener('unlock', () => {
  clearKeys();
  if (state.shopOpen) return;            // la tienda abre con el ratón libre: no es una pausa
  pauseAudio();
  if (state.started && !state.gameOver) showMenu({ paused: true });
});
document.addEventListener('pointerlockerror', () => {
  setMenuHint('No se pudo capturar el ratón. Espera un segundo y pulsa de nuevo.');
  // Si falla al volver de la tienda, se muestra el menú de pausa para poder continuar con un clic
  if (state.started && !state.gameOver && !controls.isLocked) showMenu({ paused: true, hint: 'No se pudo capturar el ratón. Pulsa CONTINUAR.' });
});

document.querySelectorAll('#mapSelector [data-map]').forEach((button) => {
  button.addEventListener('click', () => {
    if (button.disabled || state.started) return;
    const index = Number(button.dataset.map);
    if (!isSelectableMapReady(index)) return;
    state.selectedMap = index;
    buildZone(index);
    renderMapSelector();
    setMenuHint(`Mapa seleccionado: ${['Bosque', 'Fábrica abandonada', 'Estación de metro'][index]}.`);
  });
});
$('startBtn').addEventListener('click', startCampaign);
$('restartBtn').addEventListener('click', () => location.reload());

$('creditsBtn').addEventListener('click', openCredits);
$('creditsClose').addEventListener('click', closeCredits);

// --- Dificultad (solo antes de empezar): cambia únicamente el daño que los infectados hacen al jugador ---
document.querySelectorAll('#difficulty [data-diff]').forEach((b) => b.addEventListener('click', () => {
  state.difficulty = b.dataset.diff;
  document.querySelectorAll('#difficulty [data-diff]').forEach((o) => o.classList.toggle('on', o === b));
  $('diffNote').textContent = `Los infectados hacen ×${DIFFICULTIES[state.difficulty].zombieDamage} de daño.`;
}));

// --- Carga de los modelos 3D (zombis y armas, .glb) mientras se ve el menú ---
// Si alguno falla, ese enemigo/arma usa su aspecto básico y el juego sigue funcionando.
const startBtn = $('startBtn');
startBtn.disabled = true;
startBtn.textContent = 'CARGANDO MODELOS…';
const SKIN_MODEL_COUNT = Object.values(ZOMBIE_SKIN_MODELS).reduce((sum, variants) => sum + Object.keys(variants).length, 0);
const TOTAL_MODELS = Object.keys(ZOMBIE_MODELS).length + SKIN_MODEL_COUNT + WEAPON_MODELS.length + COLLECTIBLE_DEFS.filter((d) => d.file).length + 3;
let loaded = 0;
const tick = () => setMenuHint(`Cargando modelos 3D… ${++loaded}/${TOTAL_MODELS}`);
setMenuHint(`Cargando modelos 3D… 0/${TOTAL_MODELS}`);
const zp = preloadZombieModels(tick);
const wp = preloadWeaponModels(tick);
const cp = preloadCollectibleModels(tick);
const sp = preloadStriderEasterEgg(tick);
const mapsP = preloadSelectableMaps(tick);
Promise.all([zp, wp, cp, sp, mapsP]).then(([z, w, c, s, maps]) => {
  buildZone(state.selectedMap);
  setMapAvailability(1, isSelectableMapReady(1));
  setMapAvailability(2, isSelectableMapReady(2));
  renderMapSelector();
  initWeaponView();
  startBtn.disabled = false;
  startBtn.textContent = 'INICIAR PARTIDA';
  const badModels = z.failed.length + w.failed.length + c.failed.length + (s.failed ? 1 : 0);
  const badMaps = maps.failed.length;
  setMenuHint(badMaps
    ? `No se pudieron cargar ${badMaps} mapa(s). Esos mapas quedaron deshabilitados.`
    : badModels ? `No se pudieron cargar ${badModels} modelo(s) de personaje o equipo.` : '');
});

// --- Arranque ---
buildZone(0);
renderZombieSkinSelector();
updateHud();
setHint('');
initInput();
animate();
window.__ULTIMO_REFUGIO_OK = true;   // avisa a index.html de que todo cargó
