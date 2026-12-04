// ===== BLOQUE: UI · TIENDA =====
// Interfaz de compra: suministros (botiquín, chaleco, munición), mejoras por arma y mejoras del personaje.
// La lógica de precios y compras vive en systems/shop.js; aquí solo se dibuja y se recogen los clics.
import { $ } from '../core/dom.js';
import { controls } from '../core/engine.js';
import { state } from '../core/state.js';
import { WEAPONS, UNLOCK_WAVE } from '../config/weapons.js';
import { SUPPLIES, WEAPON_UPGRADES, PLAYER_UPGRADES } from '../config/shop.js';
import { weaponStatsAt, weaponStats, maxHealth, maxArmor } from '../systems/upgrades.js';
import {
  ammoRoom, ammoCost, packBullets, weaponUpgradeCost, playerUpgradeCost,
  buyAmmo, buyHealth, buyArmor, buyWeaponUpgrade, buyPlayerUpgrade,
} from '../systems/shop.js';
import { sfxBuy, sfxDenied, sfxShopToggle } from '../systems/audio.js';
import { updateHud, showMessage } from './hud.js';
import { nearMerchant } from '../systems/merchant.js';
import { buyUnlock, unlockCost, availableWave } from '../systems/shop.js';

let tab = 'catalog';
let selWeapon = 0;

// ---------- Ayudas de dibujo ----------
const WEAPON_ICON = ['🔫', '💥', '🎯', '🚀', '🔪'];
const WEAPON_IMAGE = [
  'assets/ui/weapons/pistol.png',
  'assets/ui/weapons/ak47.png',
  'assets/ui/weapons/shotgun.png',
  'assets/ui/weapons/sniper.png',
  'assets/ui/weapons/knife.png',
];
const UP_ICON = { damage: '💢', mag: '📦', rate: '⚡', reload: '🔄', reserve: '🎒', health: '❤', armor: '🛡', speed: '👟', bounty: '💰' };
const ico = (c, img) => img ? `<span class="ico img" style="background-image:url('${img}')"></span>` : `<span class="ico">${c}</span>`;
const weaponSupplyThumb = (i, name) => `<span class="supply-weapon"><span class="ammo-thumb"><img src="${WEAPON_IMAGE[i]}" alt="${name}" loading="lazy"></span><span>${name}</span></span>`;

const pips = (lvl, max) => '●'.repeat(lvl) + '<i>' + '○'.repeat(max - lvl) + '</i>';

// Botón de compra: verde si alcanza el dinero, gris si no, "MÁXIMO" si ya no se puede mejorar más
function buyButton(data, price, label = 'COMPRAR') {
  const attrs = Object.entries(data).map(([k, v]) => `data-${k}="${v}"`).join(' ');
  if (price === null) return `<button class="buy max" ${attrs}>NIVEL MÁXIMO</button>`;
  const cls = state.money >= price ? 'can' : 'no';
  return `<button class="buy ${cls}" ${attrs}>${label} · ${price}</button>`;
}

// Cómo se muestra cada estadística de arma
const WEAPON_STAT = {
  damage:  { field: 'damage',     fmt: (v) => Math.round(v) },
  mag:     { field: 'mag',        fmt: (v) => v },
  rate:    { field: 'rate',       fmt: (v) => `${Math.round(v)} ms` },
  reload:  { field: 'reloadMs',   fmt: (v) => `${(v / 1000).toFixed(2)} s` },
  reserve: { field: 'maxReserve', fmt: (v) => v },
};

// ---------- Pestañas ----------
function suppliesTab() {
  const card = (kind, cur, max) => {
    const s = SUPPLIES[kind], full = cur >= max;
    return `<div class="card"><div class="card-top">${ico('', kind === 'health' ? 'assets/ui/botiquin.webp' : 'assets/ui/chaleco.webp')}<h4>${s.name}</h4></div><p>${s.desc} (+${s.amount}).</p>
      <div class="now">${kind === 'health' ? 'Vida' : 'Armadura'} <em>${Math.ceil(cur)} / ${max}</em></div>
      ${full ? '<button class="buy max" data-act="' + kind + '">COMPLETO</button>' : buyButton({ act: kind }, s.price)}</div>`;
  };
  let html = `<h3>RECUPERACIÓN</h3><div class="shop-grid">${card('health', state.health, maxHealth())}${card('armor', state.armor, maxArmor())}</div>`;
  html += '<h3>MUNICIÓN</h3>';
  WEAPONS.forEach((w, i) => {
    if (w.melee) return; // el cuchillo no usa munición
    if (!state.unlocked[i]) {
      html += `<div class="ammo-row locked"><b>${weaponSupplyThumb(i, w.name)}</b><div><small>BLOQUEADA · se desbloquea en la oleada ${UNLOCK_WAVE[i]}</small></div><span></span><span></span></div>`;
      return;
    }
    const S = weaponStats(i), a = state.ammo[i], room = ammoRoom(i), pack = packBullets(i);
    html += `<div class="ammo-row"><b>${weaponSupplyThumb(i, w.name)}</b>
      <div><div class="ammo-bar"><i style="width:${Math.min(100, (a.reserve / S.maxReserve) * 100)}%"></i></div>
        <small>RESERVA ${a.reserve} / ${S.maxReserve} · cargador ${a.mag} / ${S.mag}</small></div>
      ${room > 0 ? buyButton({ act: 'ammo', w: i }, ammoCost(i, pack), `+${pack} BALAS`) : '<button class="buy max" data-act="ammo" data-w="' + i + '">LLENO</button>'}
      ${room > pack ? buyButton({ act: 'ammo', w: i, all: 1 }, ammoCost(i, room), 'LLENAR') : '<span></span>'}</div>`;
  });
  return html;
}

function catalogTab() {
  return '<h3>ARSENAL DISPONIBLE</h3><div class="shop-grid weapon-shop-grid">' + WEAPONS.map((w, i) => {
    const owned = state.unlocked[i], locked = !owned && state.wave < availableWave(i);
    const tag = owned ? '<span class="tag ok">EN INVENTARIO</span>' : locked ? `<span class="tag lock">OLEADA ${UNLOCK_WAVE[i]}</span>` : '<span class="tag available">DISPONIBLE</span>';
    const S = weaponStats(i);
    const stats = `<div class="statline"><span class="tag">DAÑO ${Math.round(S.damage)}</span>${w.melee ? '<span class="tag">CUERPO A CUERPO</span>' : `<span class="tag">CARGADOR ${S.mag}</span>`}${w.range ? `<span class="tag">ALCANCE ${w.range} m</span>` : ''}</div>`;
    const action = owned ? '<div class="weapon-owned-note">YA LA TIENES EN TU INVENTARIO</div>' : locked ? `<p class="weapon-lock-note">Disponible desde la oleada ${UNLOCK_WAVE[i]}.</p>` : buyButton({ act: 'unlock', w: i }, unlockCost(i), 'COMPRAR ARMA');
    return `<div class="card weapon-card ${owned ? 'owned' : ''} ${locked ? 'locked' : ''}">
      <div class="weapon-preview"><img src="${WEAPON_IMAGE[i]}" alt="${w.name}" loading="lazy"></div>
      <div class="weapon-card-title"><h4>${w.name}</h4>${tag}</div>
      ${stats}${action}
    </div>`;
  }).join('') + '</div>';
}
function weaponsTab() {
  const open = WEAPONS.map((w, i) => i).filter((i) => state.unlocked[i] && !WEAPONS[i].melee);
  if (!open.includes(selWeapon)) selWeapon = open[0] ?? 0;
  const i = selWeapon, u = state.upgrades.weapons[i];
  let html = '<div class="chips">' + open.map((k) => `<button data-sel="${k}" class="${k === i ? 'on' : ''}">${WEAPONS[k].name}</button>`).join('') + '</div>';
  html += '<div class="shop-grid">';
  for (const [key, def] of Object.entries(WEAPON_UPGRADES)) {
      const st = WEAPON_STAT[key], lvl = u[key];
    const cur = st.fmt(weaponStatsAt(i, u)[st.field]);
    const next = lvl < def.max ? st.fmt(weaponStatsAt(i, { ...u, [key]: lvl + 1 })[st.field]) : null;
    html += `<div class="card ${next === null ? 'maxed' : ''}"><div class="card-top">${ico(UP_ICON[key])}<h4>${def.name}</h4></div><span class="pips">${pips(lvl, def.max)}</span>
      <p>${def.desc}.</p>
      <div class="now"><em>${cur}</em>${next === null ? '' : ` → <em>${next}</em>`}</div>
      ${buyButton({ act: 'wup', w: i, key }, weaponUpgradeCost(i, key), 'MEJORAR')}</div>`;
  }
  return html + '</div>';
}

function playerTab() {
  const fmt = {
    health: (l) => `${maxHealth() + PLAYER_UPGRADES.health.per * (l - state.upgrades.player.health)} de vida`,
    armor:  (l) => `${maxArmor() + PLAYER_UPGRADES.armor.per * (l - state.upgrades.player.armor)} de armadura`,
    speed:  (l) => `+${Math.round(PLAYER_UPGRADES.speed.per * l * 100)} % de velocidad`,
    bounty: (l) => `+${Math.round(PLAYER_UPGRADES.bounty.per * l * 100)} % de créditos`,
  };
  let html = '<div class="shop-grid">';
  for (const [key, def] of Object.entries(PLAYER_UPGRADES)) {
    const lvl = state.upgrades.player[key];
    html += `<div class="card ${lvl >= def.max ? 'maxed' : ''}"><div class="card-top">${ico(UP_ICON[key])}<h4>${def.name}</h4></div><span class="pips">${pips(lvl, def.max)}</span>
      <p>${def.desc}.</p>
      <div class="now"><em>${fmt[key](lvl)}</em>${lvl < def.max ? ` → <em>${fmt[key](lvl + 1)}</em>` : ''}</div>
      ${buyButton({ act: 'pup', key }, playerUpgradeCost(key), 'MEJORAR')}</div>`;
  }
  return html + '</div>';
}

// ---------- Dibujo ----------
function render() {
  $('shopMoney').textContent = state.money;
  document.querySelectorAll('#shopTabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  $('shopBody').innerHTML = tab === 'catalog' ? catalogTab() : tab === 'supplies' ? suppliesTab() : tab === 'weapons' ? weaponsTab() : playerTab();
}

function say(text, good) {
  const el = $('shopMsg');
  el.textContent = text;
  el.className = good ? 'ok' : 'bad';
}

// ---------- Clics ----------
function perform(d) {
  if (!state.shopOpen || !nearMerchant()) return {ok:false,msg:'ACÉRCATE AL MERCADER'};
  switch (d.act) {
    case 'unlock': return buyUnlock(Number(d.w));
    case 'ammo': return buyAmmo(Number(d.w), !!d.all);
    case 'health': return buyHealth();
    case 'armor': return buyArmor();
    case 'wup': return buyWeaponUpgrade(Number(d.w), d.key);
    case 'pup': return buyPlayerUpgrade(d.key);
  }
  return null;
}

$('shop').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'shopClose') { closeShop(); return; }
  if (b.dataset.tab) { tab = b.dataset.tab; say('', true); render(); return; }
  if (b.dataset.sel !== undefined) { selWeapon = Number(b.dataset.sel); render(); return; }
  if (!b.dataset.act) return;
  const r = perform(b.dataset);
  if (!r) return;
  say(r.msg, r.ok);
  (r.ok ? sfxBuy : sfxDenied)();
  if (r.ok) updateHud();
  render();
});

// ---------- Abrir / cerrar ----------
// La tienda abre con el ratón libre: el juego queda en pausa mientras se compra
export function openShop() {
  if (state.shopOpen) return;
  if (!nearMerchant()) { showMessage('ACÉRCATE AL MERCADER PARA COMPRAR'); return; }
  state.shopOpen = true;
  selWeapon = state.unlocked[state.currentWeapon] && !WEAPONS[state.currentWeapon].melee ? state.currentWeapon : 0;
  say('', true);
  render();
  $('shop').classList.remove('hidden');
  sfxShopToggle(true);
  controls.unlock();
}

// relock = false cuando se sale con Esc (se muestra el menú de pausa en su lugar)
export function closeShop({ relock = true } = {}) {
  if (!state.shopOpen) return;
  state.shopOpen = false;
  $('shop').classList.add('hidden');
  sfxShopToggle(false);
  updateHud();
  if (relock) controls.lock();
}
