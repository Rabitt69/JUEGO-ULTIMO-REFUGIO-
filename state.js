// ===== BLOQUE: NÚCLEO · ESTADO GLOBAL DEL JUEGO =====
import { WEAPONS, INITIAL_UNLOCKED } from '../config/weapons.js';
import { PLAYER } from '../config/player.js';
import { DEFAULT_DIFFICULTY } from '../config/difficulty.js';

export const state = {
  // Flujo
  started: false,
  gameOver: false,
  waveActive: false,
  zoneIndex: 0,
  selectedMap: 0,
  wave: 1,
  time: 0,

  // Jugador
  health: PLAYER.maxHealth,
  armor: PLAYER.maxArmor,
  kills: 0,
  money: 0,

  // Armas (munición por arma)
  currentWeapon: 0,
  unlocked: [...INITIAL_UNLOCKED],
  ammo: WEAPONS.map((w) => ({ mag: w.mag, reserve: w.reserve })),
  reloading: false,
  lastShot: 0,

  difficulty: DEFAULT_DIFFICULTY,

  // Flujo de oleadas dentro del mapa seleccionado
  transition: false,
  waveTimer: 0,
  waveReady: false,

  // Tienda y mejoras (niveles comprados)
  shopOpen: false,
  upgrades: {
    weapons: WEAPONS.map(() => ({ damage: 0, mag: 0, rate: 0, reload: 0, reserve: 0 })),
    player: { health: 0, armor: 0, speed: 0, bounty: 0 },
  },

  // Mundo
  enemies: [],
  collectibles: [], // figuras pequeñas que el jugador puede recoger
  collectibleCounts: { zombie: 0, strider: 0, mutant: 0 }, // hallazgos únicos por tipo de mapa
  projectiles: [],  // escupitajos de ácido
  props: [],
  obstacles: [],    // { object, box } para colisiones
  lamps: [],        // luces con parpadeo

  // UI
  messageTimer: 0,
};
