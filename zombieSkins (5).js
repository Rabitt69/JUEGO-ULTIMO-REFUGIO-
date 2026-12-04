// ===== SISTEMA · DESBLOQUEO Y SELECCIÓN DE MODELOS DE INFECTADOS =====
// Simplificado: ya no hay coleccionables ni selector de skins activo.

export function getSavedCollectibleCounts() {
  return { zombie: 0, strider: 0, mutant: 0 };
}

export function hasFoundCollectible(_id) {
  return false;
}

export function getSelectedZombieSkin(_type) {
  return 'default';
}

export function isZombieSkinUnlocked(_type, skinId) {
  return skinId === 'default';
}

export function recordCollectible(_id) {
  return { found: false, unlocked: false, unlockedName: '' };
}

export function selectZombieSkin(_type, skinId) {
  return skinId === 'default';
}

export function renderZombieSkinSelector() {
  const container = document.getElementById('zombieSkinSelector');
  if (!container) return;
  container.innerHTML = '';
  container.style.display = 'none';
}
