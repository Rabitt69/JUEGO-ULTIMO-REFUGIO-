// ===== BLOQUE: NÚCLEO · ESTADO DE MOVIMIENTO DEL JUGADOR =====
// Se guarda aparte (y no en systems/player.js) para que el mundo pueda reiniciarlo al cambiar de zona
// sin importar el sistema del jugador.
export const motion = {
  feetY: 0,            // altura de los pies sobre el suelo (0 = carretera; más si está sobre una caja)
  vy: 0,               // velocidad vertical
  grounded: true,
  crouch: 0,           // 0 de pie … 1 agachado
  crouching: false,
  sprinting: false,
  vf: 0, vr: 0,        // velocidad horizontal suavizada (adelante / derecha), en m/s
  landDip: 0,          // hundimiento de la cámara al aterrizar
  bobT: 0,
  fov: 75,             // campo de visión actual (se abre al correr)
};

export function resetMotion() {
  Object.assign(motion, { feetY: 0, vy: 0, grounded: true, crouch: 0, crouching: false, sprinting: false, vf: 0, vr: 0, landDip: 0 });
}
