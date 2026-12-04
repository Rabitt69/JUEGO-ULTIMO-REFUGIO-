// ===== CONFIGURACIÓN · MODELOS FPS =====
// Orden de selección: 1 Pistola · 2 AK-47 · 3 SAPS-12 · 4 .50 CAL · 5 Cuchillo.
// Los GLB incluyen brazos/manos y el arma, y miran hacia +Z (hacia la cámara), por eso se giran 180°.
// Cada modelo se ancla por el punto de "ojos" (eye, en unidades del modelo): ese punto queda en el
// origen del viewmodel, así los brazos salen desde abajo como si el jugador sostuviera el arma.
//   scale -> normaliza cada paquete a tamaño real (~1.6 m de altura de ojos)
//   eye   -> hueso de la cabeza del rig (en el 50 CAL, un punto detrás/encima del arma)
//   pos   -> desplazamiento del viewmodel respecto a la cámara [derecha, arriba, adelante(-z)]
//   flashPos -> boca del cañón relativa a los ojos
// Ajuste en vivo desde la consola del navegador: tuneWeapon(dx, dy, dz)
export const WEAPON_DIR = 'assets/models/weapons/';

export const WEAPON_MODELS = [
  {
    file: 'fps_character_animation_pack_pistol.glb',
    scale: 0.3383, eye: [0, 4.723, 0.065],
    rot: [0, Math.PI, 0],
    pos: [0.08, -0.03, -0.04],
    kick: 0.025, kickRot: 0.08, flash: 0.14, flashColor: 0xffc880,
    flashPos: [0, -0.10, -0.50],
    animations: {
      idle: 'RIG_UE5_Comando_Aim_Idle',
      walk: 'RIG_UE5_Comando_Aim_Walk',
      run: 'RIG_UE5_Comando_Run',
      fire: 'RIG_UE5_Comando_Aim_Fire',
      reload: 'RIG_UE5_Comando_Reload',
      equip: 'RIG_UE5_Comando_Equip',
    },
  },
  {
    file: 'fps_character_animation_pack_ak-47.glb',
    scale: 1, eye: [0, 1.598, 0.022],
    rot: [0, Math.PI, 0],
    pos: [0.09, -0.04, -0.04],
    kick: 0.028, kickRot: 0.055, flash: 0.19, flashColor: 0xffc880,
    flashPos: [0, -0.06, -0.88],
    animations: {
      idle: 'RIG_UE5_Comando_AK_Idle_Aim',
      walk: 'RIG_UE5_Comando_AK_Walk_Aim',
      run: 'RIG_UE5_Comando_AK__Run',
      fire: 'RIG_UE5_Comando_AK_Aim_Fire',
      reload: 'RIG_UE5_Comando_AK_Reload',
      equip: 'RIG_UE5_Comando_AK_Equip',
    },
  },
  {
    file: 'fps_character_animation_pack_saps-12.glb',
    scale: 0.4136, eye: [-0.013, 3.864, 0.053],
    rot: [0, Math.PI, 0],
    pos: [0.05, 0.0, -0.06],
    kick: 0.065, kickRot: 0.15, flash: 0.30, flashColor: 0xffb060,
    flashPos: [0.05, -0.22, -0.72],
    animations: {
      idle: 'RIG_UE5_Comando_Idle',
      walk: 'RIG_UE5_Comando_Walk',
      run: 'RIG_UE5_Comando_Run',
      fire: 'RIG_UE5_Comando_Fire',
      reload: 'RIG_UE5_Comando_Reload',
      equip: 'RIG_UE5_Comando_Equip',
    },
  },
  {
    file: 'fps_50cal.glb',
    scale: 0.0085, eye: [0, 30, -30],
    rot: [0, Math.PI, 0],
    pos: [0.06, -0.01, 0],
    kick: 0.095, kickRot: 0.20, flash: 0.36, flashColor: 0xffc070,
    flashPos: [0, -0.19, -0.95],
    animations: {},
  },
  {
    file: 'knife_animated.glb',
    scale: 0.012,
    rot: [0, Math.PI, 0],
    pos: [0.18, -0.24, -0.58],
    kick: 0.035, kickRot: 0.30, flash: 0, flashColor: 0xffffff,
    flashPos: [0, 0, 0],
    melee: true,
    animations: {
      attack: 'allanims',
    },
  },
];

export const WEAPON_MATERIAL = { maxMetalness: 0.65, minRoughness: 0.35, envIntensity: 0.55 };
