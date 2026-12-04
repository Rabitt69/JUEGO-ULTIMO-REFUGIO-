// ===== BLOQUE: CONFIGURACIÓN · JUGADOR =====

export const PLAYER = {
  maxHealth: 100,
  maxArmor: 50,
  armorAbsorb: 0.65,      // fracción del daño que absorbe la armadura
  walkSpeed: 5.5,
  runSpeed: 9,
  eyeHeight: 1.7,
  fov: 75,                // campo de visión normal; al correr se abre hasta sprintFov
  sprintFov: 81,
  crouchEye: 1.05,        // altura de los ojos agachado
  crouchSpeed: 0.5,       // fracción de la velocidad al andar agachado
  jumpSpeed: 6.4,         // m/s hacia arriba al saltar (≈ 1,1 m de altura)
  gravity: 19,
  stepHeight: 0.35,       // desnivel que se sube sin saltar (bordillos, escalones)
  radius: 0.45,           // radio de colisión
  start: { x: 0, z: 12 },
  bounds: { minX: -5.8, maxX: 5.8, minZ: -112, maxZ: 13 },
};
