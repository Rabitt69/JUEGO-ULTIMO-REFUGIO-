// ===== BLOQUE: UI · HUD =====
import { $ } from '../core/dom.js';
import { state } from '../core/state.js';
import { WEAPONS } from '../config/weapons.js';
import { ZONES } from '../config/zones.js';
import { TOTAL_WAVES } from '../config/waves.js';
import { maxHealth, maxArmor } from '../systems/upgrades.js';

export function updateHud() {
  $('healthBar').style.width = (state.health / maxHealth()) * 100 + '%';
  $('healthText').textContent = Math.ceil(state.health);
  $('armorBar').style.width = (state.armor / maxArmor()) * 100 + '%';
  $('armorText').textContent = Math.ceil(state.armor);
  $('waveLabel').textContent = `OLEADA ${state.wave} / ${TOTAL_WAVES}`;
  $('zoneLabel').textContent = ZONES[state.zoneIndex].name;
  const a = state.ammo[state.currentWeapon];
  $('ammo').textContent = WEAPONS[state.currentWeapon].melee ? '∞' : `${a.mag} / ${a.reserve}`;
  $('moneyText').textContent = state.money;
  $('weaponName').textContent = WEAPONS[state.currentWeapon].name;
}

export function showMessage(text) {
  $('message').textContent = text;
  state.messageTimer = 2.5;
}

export function tickMessage(dt) {
  if (state.messageTimer > 0) {
    state.messageTimer -= dt;
    if (state.messageTimer <= 0) $('message').textContent = '';
  }
}

export const fadeScreen = (on) => { $('fade').style.opacity = on ? 1 : 0; };
export const setObjective = (text) => { $('objective').textContent = text; };
export const setHint = (text) => { $('interactHint').textContent = text; };
export const showHud = () => { $('hud').style.display = 'block'; };
export const hideHud = () => { $('hud').style.display = 'none'; };

export function flashHitmarker() {
  $('hitmarker').style.opacity = 1;
  setTimeout(() => { $('hitmarker').style.opacity = 0; }, 90);
}

// --- Barra de vida del jefe ---
export function showBossBar(name) { $('bossName').textContent = name; $('bossBar').style.display = 'block'; }
export const setBossBar = (frac) => { $('bossFill').style.width = Math.max(0, frac) * 100 + '%'; };
export const hideBossBar = () => { $('bossBar').style.display = 'none'; };

// --- Destello al recibir daño ---
let dmgTimer = null;
export function flashDamage(kind = 'hit') {
  const el = $('damage');
  el.className = kind;
  el.style.opacity = 1;
  clearTimeout(dmgTimer);
  dmgTimer = setTimeout(() => { el.style.opacity = 0; }, 260);
}
export function setHitmarkerKind(head) {
  $('hitmarker').classList.toggle('head', !!head);
}


// Panel persistente de hallazgos y aviso temporal al recoger una figura.
export function updateCollectibleHud(_counts = { zombie: 0, mutant: 0, strider: 0 }) {
  const panel = $('collectiblePanel');
  if (panel) panel.classList.remove('visible');
  const toast = $('collectibleToast');
  if (toast) toast.classList.remove('visible');
}
let collectibleToastTimer = null;
export function showCollectibleNotice(_name, _count, _total = 3) {
  const toast = $('collectibleToast');
  if (!toast) return;
  toast.classList.remove('visible');
  clearTimeout(collectibleToastTimer);
}
