// ===== UI · MENÚ, PAUSA Y PANTALLAS =====
import { $ } from '../core/dom.js';
import { state } from '../core/state.js';
import { renderZombieSkinSelector } from '../systems/zombieSkins.js';

export function renderMapSelector() {
  document.querySelectorAll('#mapSelector [data-map]').forEach((button) => {
    const index = Number(button.dataset.map);
    const selected = index === state.selectedMap;
    button.classList.toggle('selected', selected);
    const status = button.querySelector('em');
    if (status) status.textContent = button.disabled ? 'NO DISPONIBLE' : selected ? 'SELECCIONADO' : 'SELECCIONAR';
  });
}

export function setMapAvailability(index, available) {
  const button = document.querySelector(`#mapSelector [data-map="${index}"]`);
  if (!button) return;
  button.disabled = !available;
  const status = button.querySelector('em');
  if (status && !available) status.textContent = 'NO DISPONIBLE';
}

export function showMenu({ paused = false, hint = '' } = {}) {
  $('startBtn').textContent = paused ? 'CONTINUAR' : 'INICIAR PARTIDA';
  $('menuHint').textContent = hint || (paused ? 'Juego en pausa.' : '');
  $('difficulty').style.display = state.started ? 'none' : 'block';
  $('mapSelector').style.display = state.started ? 'none' : 'block';
  renderMapSelector();
  renderZombieSkinSelector();
  $('menu').classList.remove('hidden');
}

export const hideMenu = () => $('menu').classList.add('hidden');
export const setMenuHint = (text) => { $('menuHint').textContent = text; };

export function showEndScreen(win) {
  $('endScreen').classList.remove('hidden');
  $('endTitle').textContent = win ? 'OLEADAS COMPLETADAS' : 'PARTIDA TERMINADA';
  $('endText').textContent = win
    ? 'Has sobrevivido a todas las oleadas de este mapa.'
    : 'Tu superviviente se ha quedado sin vida. Puedes elegir otro mapa e intentarlo de nuevo.';
}
