// ===== BLOQUE: NÚCLEO · TECLAS PULSADAS =====
export const keys = {};

export function clearKeys() {
  for (const k of Object.keys(keys)) keys[k] = false;
}
